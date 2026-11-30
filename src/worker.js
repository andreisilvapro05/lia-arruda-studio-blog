// Lia Arruda Studio · Blog (Cloudflare Worker + D1)
// O site principal é servido pelos arquivos estáticos (pasta public).
// Este Worker só responde /blog, /blog/* e /sitemap.xml, gerando o HTML no servidor (bom para SEO).

const SITE = "Lia Arruda Studio";
const BLOG = "Diário do estúdio";
const BRAND = "Lia Arruda"; // sufixo curto do title, para caber em ~60 caracteres
const PER_PAGE = 12;
const WA = "https://wa.me/5511900000000?text=Oi%2C%20Lia!%20Vim%20pelo%20blog%20e%20quero%20saber%20sobre%20o%20Ensaio%20Editorial.";
const MESES = ["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    let path = url.pathname.replace(/\/+$/, "") || "/";
    try {
      if (path === "/sitemap.xml") return sitemap(env, url.origin);
      if (path === "/blog/feed.xml") return feed(env, url.origin);
      if (path === "/blog") return listing(env, url, {});
      let m;
      if ((m = path.match(/^\/blog\/pagina\/(\d+)$/))) return listing(env, url, { page: +m[1] });
      if ((m = path.match(/^\/blog\/categoria\/([a-z0-9-]+)(?:\/pagina\/(\d+))?$/))) return listing(env, url, { category: m[1], page: +(m[2] || 1) });
      if ((m = path.match(/^\/blog\/tag\/([a-z0-9-]+)(?:\/pagina\/(\d+))?$/))) return listing(env, url, { tag: m[1], page: +(m[2] || 1) });
      if ((m = path.match(/^\/blog\/autor\/([a-z0-9-]+)$/))) return author(env, url, m[1]);
      if (path === "/blog/busca") return search(env, url);
      if ((m = path.match(/^\/blog\/([a-z0-9-]+)$/))) return post(env, url, m[1]);
      return notFound(env, url);
    } catch (err) {
      console.error(err);
      return new Response("Erro ao carregar o blog.", { status: 500 });
    }
  },
};

/* ---------------- utilidades ---------------- */
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const dataBR = (s) => { const d = new Date(s.replace(" ", "T") + "-03:00"); return `${d.getUTCDate()} de ${MESES[d.getUTCMonth()]} de ${d.getUTCFullYear()}`; };
const iso = (s) => s.replace(" ", "T") + "-03:00";
const minutos = (html) => Math.max(1, Math.round(html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length / 200));
const palavras = (html) => html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
const slugify = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function html(body, status = 200, extra = {}) {
  return new Response(body, { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=300", ...extra } });
}

const ARROW = '<span class="btn__ic" aria-hidden="true"><svg viewBox="0 0 16 16" width="16" height="16"><path d="M2.5 8h10.5M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';

/* ---------------- consultas ---------------- */
const BASE_SELECT = `SELECT p.*, c.name AS cat_name, c.slug AS cat_slug, c.tone AS cat_tone, a.name AS author_name, a.slug AS author_slug
  FROM posts p JOIN categories c ON c.id = p.category_id JOIN authors a ON a.id = p.author_id
  WHERE p.status = 'published' AND p.published_at <= datetime('now', '-3 hours')`;

async function queryPosts(env, { where = "", params = [], limit = PER_PAGE, offset = 0 }) {
  const { results } = await env.DB.prepare(`${BASE_SELECT} ${where} ORDER BY p.published_at DESC LIMIT ? OFFSET ?`).bind(...params, limit, offset).all();
  return results;
}
async function countPosts(env, { where = "", params = [] }) {
  const row = await env.DB.prepare(`SELECT COUNT(*) AS n FROM (${BASE_SELECT} ${where})`).bind(...params).first();
  return row.n;
}
async function sidebarData(env) {
  const [cats, latest, tags] = await env.DB.batch([
    env.DB.prepare(`SELECT c.slug, c.name, COUNT(p.id) AS n FROM categories c LEFT JOIN posts p ON p.category_id = c.id AND p.status='published' GROUP BY c.id ORDER BY c.name`),
    env.DB.prepare(`${BASE_SELECT} ORDER BY p.published_at DESC LIMIT 4`),
    env.DB.prepare(`SELECT t.slug, t.name, COUNT(pt.post_id) AS n FROM tags t JOIN post_tags pt ON pt.tag_id = t.id JOIN posts p ON p.id = pt.post_id AND p.status='published' GROUP BY t.id ORDER BY n DESC, t.name LIMIT 20`),
  ]);
  return { cats: cats.results, latest: latest.results, tags: tags.results };
}

/* ---------------- layout ---------------- */
function layout(o) {
  const title = esc(o.title);
  const desc = esc(o.description);
  const jsonld = (o.jsonld || []).map((j) => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, "\\u003c")}</script>`).join("\n");
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${desc}">
<meta name="robots" content="${o.robots || "index, follow, max-image-preview:large"}">
${o.canonical ? `<link rel="canonical" href="${esc(o.canonical)}">` : ""}
${o.prev ? `<link rel="prev" href="${esc(o.prev)}">` : ""}${o.next ? `<link rel="next" href="${esc(o.next)}">` : ""}
<link rel="alternate" type="application/rss+xml" title="${BLOG} · ${SITE}" href="${o.origin}/blog/feed.xml">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<meta name="theme-color" content="#F4F1E2">
<meta property="og:locale" content="pt_BR">
<meta property="og:site_name" content="${SITE}">
<meta property="og:type" content="${o.ogType || "website"}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${desc}">
${o.canonical ? `<meta property="og:url" content="${esc(o.canonical)}">` : ""}
<meta property="og:image" content="${esc(o.origin + (o.image || "/assets/img/hero5-1500.webp"))}">
${o.imageAlt ? `<meta property="og:image:alt" content="${esc(o.imageAlt)}">` : ""}
<meta name="twitter:card" content="summary_large_image">
${o.articleMeta || ""}
<link rel="preload" href="/assets/fonts/editorial-new-regular.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/creato-regular.woff2" as="font" type="font/woff2" crossorigin>
${o.preloadImage ? `<link rel="preload" as="image" href="${esc(o.preloadImage)}" fetchpriority="high">` : ""}
<link rel="stylesheet" href="/assets/css/style.css?v=7">
<link rel="stylesheet" href="/assets/css/blog.css?v=18">
${jsonld}
</head>
<body class="blog-page">
<a class="skip" href="#conteudo">Pular para o conteúdo</a>
<header class="top block--blue">
  <a class="wordmark" href="/" aria-label="${SITE}, início"><span class="wordmark__name">Lia Arruda</span> <span class="wordmark__studio">Studio</span></a>
  <nav class="top__nav" aria-label="Principal">
    <a href="/#galeria">Portfólio</a><a href="/#metodo">Método</a><a href="/#modalidades">Modalidades</a><a href="/blog" aria-current="${o.section === "blog" ? "page" : "false"}">Blog</a>
  </nav>
  <a class="btn btn--sm" href="${WA}">Agendar ${ARROW}</a>
</header>
<main id="conteudo">
${o.body}
</main>
<footer class="block block--brown foot blog-foot">
  <div class="foot__grid">
    <div class="foot__col"><p class="foot__h">Estúdio</p><address>Lia Arruda Studio<br>Rua Harmonia, 000, Vila Madalena<br>São Paulo, SP, 05435-000</address></div>
    <div class="foot__col"><p class="foot__h">Contato</p><p><a href="${WA}">WhatsApp (11) 90000-0000</a><br><a href="mailto:contato@liaarruda.studio">contato@liaarruda.studio</a></p></div>
    <nav class="foot__col" aria-label="Blog"><p class="foot__h">Blog</p><p><a href="/blog">Todos os artigos</a><br><a href="/blog/categoria/marca-pessoal">Marca pessoal</a><br><a href="/blog/categoria/preparacao">Preparação</a><br><a href="/blog/categoria/bastidores">Bastidores</a><br><a href="/blog/feed.xml">Feed RSS</a></p></nav>
    <nav class="foot__col" aria-label="Site"><p class="foot__h">Site</p><p><a href="/#galeria">Portfólio</a><br><a href="/#metodo">Método</a><br><a href="/#modalidades">Modalidades</a><br><a href="/#perguntas">Perguntas frequentes</a></p></nav>
  </div>
  <div class="foot__legal"><p>© 2026 Lia Arruda Studio · Fotógrafa de retrato editorial em São Paulo</p><p>CNPJ 00.000.000/0001-00</p></div>
</footer>
${o.script || ""}
</body>
</html>`;
}

function breadcrumb(items) {
  return `<nav class="crumbs" aria-label="Você está em"><ol>${items
    .map((it, i) => (i < items.length - 1 ? `<li><a href="${it.href}">${esc(it.name)}</a></li>` : `<li aria-current="page">${esc(it.name)}</li>`))
    .join("")}</ol></nav>`;
}
function breadcrumbLd(origin, items) {
  return { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: origin + it.href })) };
}

function card(p, { h = "h2", eager = false, big = false } = {}) {
  const src = big ? p.cover : p.cover.replace(/-(1000|1400|900)\.webp$/, (m, n) => (n === "900" ? "-500.webp" : n === "1400" ? "-800.webp" : "-600.webp"));
  return `<article class="pcard${big ? " pcard--big" : ""}">
  <div class="pcard__media">
    <a class="pcard__img" href="/blog/${p.slug}" tabindex="-1" aria-hidden="true"><img src="${esc(src)}" alt="" width="600" height="450" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></a>
    <a class="chip pcard__chip" href="/blog/categoria/${p.cat_slug}" style="--tone:${p.cat_tone}">${esc(p.cat_name)}</a>
  </div>
  <div class="pcard__body">
    <${h} class="pcard__t"><a href="/blog/${p.slug}">${esc(p.title)}</a></${h}>
    <p class="pcard__x">${esc(p.excerpt)}</p>
    <p class="meta"><time datetime="${iso(p.published_at)}">${dataBR(p.published_at)}</time> · ${minutos(p.content_html)} min de leitura</p>
    <a class="more" href="/blog/${p.slug}" aria-label="Ler o artigo: ${esc(p.title)}">Ler o artigo</a>
  </div>
</article>`;
}

function searchForm(q = "", id = "q") {
  return `<form class="sbox" action="/blog/busca" method="get" role="search">
  <label class="sr" for="${id}">Buscar no blog</label>
  <input id="${id}" name="q" type="search" value="${esc(q)}" placeholder="Buscar no blog" autocomplete="off" required minlength="2">
  <button type="submit" aria-label="Buscar"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M16 16l4.5 4.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>
</form>`;
}

function sidebar(sb, { currentSlug, noSearch } = {}) {
  return `<aside class="side" aria-label="Mais do blog">
  ${noSearch ? "" : `<section class="side__box">${searchForm("", "q-side")}</section>`}
  <section class="side__box"><h2 class="side__h">Categorias</h2><ul class="side__cats">${sb.cats
    .map((c) => `<li><a href="/blog/categoria/${c.slug}">${esc(c.name)}</a><span>${c.n}</span></li>`)
    .join("")}</ul></section>
  <section class="side__box"><h2 class="side__h">Últimos artigos</h2><ul class="side__latest">${sb.latest
    .filter((p) => p.slug !== currentSlug)
    .slice(0, 3)
    .map((p) => `<li><a href="/blog/${p.slug}"><img src="${esc(p.cover.replace(/-(1000|1400|900)\.webp$/, (m, n) => (n === "900" ? "-500.webp" : n === "1400" ? "-800.webp" : "-600.webp")))}" alt="" width="72" height="90" loading="lazy"><span>${esc(p.title)}<time datetime="${iso(p.published_at)}">${dataBR(p.published_at)}</time></span></a></li>`)
    .join("")}</ul></section>
  <section class="side__box"><h2 class="side__h">Tags</h2><ul class="tags">${sb.tags.map((t) => `<li><a href="/blog/tag/${t.slug}">${esc(t.name)}</a></li>`).join("")}</ul></section>
  <aside class="faq__cta side__ask" aria-labelledby="side-ask-t">
    <svg class="faq__swirl" viewBox="0 0 400 190" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M-20 150 C 40 146, 84 122, 98 88 C 112 52, 84 24, 60 38 C 34 54, 52 96, 102 92 C 190 84, 290 38, 430 -16" fill="none" stroke="var(--blue-mid)" stroke-width="7" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>
    <span class="faq__cta-sticker" aria-hidden="true"><img src="/assets/img/lia-retrato-500.webp" width="96" height="96" alt="" loading="lazy" decoding="async"></span>
    <span class="faq__cta-hi" aria-hidden="true">oi!</span>
    <span class="faq__cta-tag">responde em minutos <i aria-hidden="true">✷</i></span>
    <p class="faq__cta-title" id="side-ask-t"><span class="t-b">Ainda ficou</span> <span class="t-i">alguma dúvida?</span></p>
    <p class="faq__cta-text">Fale direto com a Lia no WhatsApp. Ela responde pessoalmente, em poucos minutos, de segunda a sábado.</p>
    <a class="faq__cta-btn" href="https://wa.me/5511900000000?text=Oi%2C%20Lia%21%20Vim%20pelo%20blog%20e%20tenho%20uma%20d%C3%BAvida%20sobre%20o%20ensaio.">
      <span class="faq__cta-pill">Tirar minha dúvida</span>
      <span class="faq__cta-ic" aria-hidden="true"><svg viewBox="0 0 16 16" width="18" height="18"><path d="M4 12L12 4M5.5 4H12v6.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
    </a>
  </aside>
</aside>`;
}

function pagination(base, page, pages) {
  if (pages <= 1) return "";
  const href = (n) => (n === 1 ? base : `${base}/pagina/${n}`);
  let out = `<nav class="pager" aria-label="Páginas">`;
  if (page > 1) out += `<a href="${href(page - 1)}" rel="prev">Anteriores</a>`;
  for (let n = 1; n <= pages; n++) out += n === page ? `<span aria-current="page">${n}</span>` : `<a href="${href(n)}">${n}</a>`;
  if (page < pages) out += `<a href="${href(page + 1)}" rel="next">Próximos</a>`;
  return out + `</nav>`;
}

const LEAD = `<section class="lead block--brown" aria-labelledby="lead-h">
  <div><p class="lead__k">Material gratuito</p><h2 id="lead-h" class="lead__t">Checklist do ensaio: o que levar, o que vestir e o que fazer na véspera</h2>
  <p>Uma página para imprimir, a mesma que as clientes do estúdio recebem antes do set. Enviamos pelo WhatsApp.</p></div>
  <a class="btn btn--butter" href="https://wa.me/5511900000000?text=Oi%2C%20Lia!%20Quero%20receber%20o%20checklist%20do%20ensaio.">Quero o checklist ${ARROW}</a>
</section>`;

/* ---------------- páginas ---------------- */
async function listing(env, url, { category, tag, page = 1 }) {
  const origin = url.origin;
  if (page < 1) return notFound(env, url);
  let where = "", params = [], base = "/blog", h1 = BLOG, lede = "Notas de uma fotógrafa de retrato: como preparar o ensaio, como usar as fotos e como o estúdio trabalha por dentro.", crumbs = [{ name: "Início", href: "/" }, { name: "Blog", href: "/blog" }], titleTag, descTag, ldType = "Blog";
  if (category) {
    const c = await env.DB.prepare("SELECT * FROM categories WHERE slug = ?").bind(category).first();
    if (!c) return notFound(env, url);
    where = "AND c.slug = ?"; params = [category]; base = `/blog/categoria/${category}`;
    h1 = c.name; lede = c.description; crumbs.push({ name: c.name, href: base });
    titleTag = `${c.name}: artigos de fotografia | ${BRAND}`; descTag = c.description; ldType = "CollectionPage";
  }
  let tagRow;
  if (tag) {
    tagRow = await env.DB.prepare("SELECT * FROM tags WHERE slug = ?").bind(tag).first();
    if (!tagRow) return notFound(env, url);
    where = "AND p.id IN (SELECT pt.post_id FROM post_tags pt JOIN tags t ON t.id = pt.tag_id WHERE t.slug = ?)"; params = [tag]; base = `/blog/tag/${tag}`;
    h1 = `Tag: ${tagRow.name}`; lede = `Todos os artigos do blog marcados com ${tagRow.name}.`; crumbs.push({ name: tagRow.name, href: base });
    titleTag = `${tagRow.name}: artigos do blog | ${BRAND}`; descTag = `Artigos de Lia Arruda sobre ${tagRow.name.toLowerCase()}: retrato, ensaio de marca pessoal e bastidores do estúdio em São Paulo.`; ldType = "CollectionPage";
  }
  const total = await countPosts(env, { where, params });
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  if (page > pages) return notFound(env, url);
  const posts = await queryPosts(env, { where, params, offset: (page - 1) * PER_PAGE });
  const [catsRes, sb] = await Promise.all([env.DB.prepare(`SELECT slug, name FROM categories ORDER BY name`).all(), sidebarData(env)]);

  const isHome = !category && !tag && page === 1;
  const featured = null; // grade direta, sem destaque grande
  const rest = posts;
  const canonical = origin + (page === 1 ? base : `${base}/pagina/${page}`);
  const suffix = page > 1 ? ` (página ${page})` : "";

  const body = `
<section class="bhead">
  ${breadcrumb(crumbs)}
  <h1 class="bhead__t">${esc(h1)}</h1>
  <p class="bhead__lede">${esc(lede)}</p>
  <div class="bhead__tools">
    <nav class="catnav" aria-label="Categorias"><a href="/blog" ${!category && !tag ? 'aria-current="page"' : ""}>Todos</a>${catsRes.results.map((c) => `<a href="/blog/categoria/${c.slug}" ${c.slug === category ? 'aria-current="page"' : ""}>${esc(c.name)}</a>`).join("")}</nav>
    ${searchForm()}
  </div>
</section>
${featured ? `<section class="featured" aria-label="Artigo em destaque">${card(featured, { h: "h2", eager: true, big: true })}</section>` : ""}
<div class="bwrap">
  <section class="grid" aria-label="Artigos">${rest.length ? rest.map((p, i) => card(p, { eager: !featured && i < 2 })).join("") : `<p class="empty">Nenhum artigo publicado aqui ainda.</p>`}</section>
  ${sidebar(sb, { noSearch: true })}
</div>
${pagination(base, page, pages)}
${LEAD}`;

  const ld = [
    { "@context": "https://schema.org", "@type": ldType, name: h1 + suffix, url: canonical, description: lede, inLanguage: "pt-BR",
      publisher: { "@type": "Organization", name: SITE, url: origin + "/" },
      [ldType === "Blog" ? "blogPost" : "hasPart"]: posts.map((p) => ({ "@type": "BlogPosting", headline: p.title, url: `${origin}/blog/${p.slug}`, datePublished: iso(p.published_at) })) },
    breadcrumbLd(origin, crumbs),
  ];
  return html(layout({
    origin, section: "blog", canonical,
    title: (titleTag || `Blog de fotografia de retrato e marca pessoal | ${BRAND}`).replace(" |", suffix + " |"),
    description: descTag || "Dicas de uma fotógrafa de retrato em São Paulo: o que vestir no ensaio, foto para LinkedIn, como não travar na câmera e bastidores do estúdio.",
    prev: page > 1 ? origin + (page === 2 ? base : `${base}/pagina/${page - 1}`) : null,
    next: page < pages ? `${origin}${base}/pagina/${page + 1}` : null,
    preloadImage: featured ? featured.cover : null,
    jsonld: ld, body,
  }));
}

async function post(env, url, slug) {
  const origin = url.origin;
  const p = await env.DB.prepare(`${BASE_SELECT} AND p.slug = ?`).bind(slug).first();
  if (!p) return notFound(env, url);
  const [tagsRes, authorRow, related, prev, next, sb] = await Promise.all([
    env.DB.prepare(`SELECT t.slug, t.name FROM tags t JOIN post_tags pt ON pt.tag_id = t.id WHERE pt.post_id = ? ORDER BY t.name`).bind(p.id).all(),
    env.DB.prepare(`SELECT * FROM authors WHERE id = ?`).bind(p.author_id).first(),
    env.DB.prepare(`${BASE_SELECT} AND p.id != ? ORDER BY (p.category_id = ?) DESC, p.published_at DESC LIMIT 3`).bind(p.id, p.category_id).all().then((r) => r.results),
    env.DB.prepare(`${BASE_SELECT} AND p.published_at < ? ORDER BY p.published_at DESC LIMIT 1`).bind(p.published_at).first(),
    env.DB.prepare(`${BASE_SELECT} AND p.published_at > ? ORDER BY p.published_at ASC LIMIT 1`).bind(p.published_at).first(),
    sidebarData(env),
  ]);
  const tags = tagsRes.results;
  const canonical = `${origin}/blog/${p.slug}`;

  // índice: dá id aos h2
  const toc = [];
  const content = p.content_html.replace(/<h2>(.*?)<\/h2>/g, (_, t) => {
    const id = slugify(t.replace(/<[^>]+>/g, ""));
    toc.push({ id, t });
    return `<h2 id="${id}">${t}</h2>`;
  });
  const faq = [];
  const faqSec = content.split(/<h2[^>]*>Perguntas frequentes<\/h2>/i)[1];
  if (faqSec) for (const m of faqSec.split(/<h2/)[0].matchAll(/<h3>(.*?)<\/h3>\s*<p>(.*?)<\/p>/gs)) faq.push({ q: m[1].replace(/<[^>]+>/g, ""), a: m[2].replace(/<[^>]+>/g, "") });
  // CTAs ao longo do texto: um depois do 2º h2 e um no fim do texto (antes das perguntas frequentes)
  const CTA_MEIO = `<aside class="incta" aria-label="Agende uma conversa"><p class="incta__t">Quer que eu monte essa parte com você?</p><p>Na conversa de pauta, de 20 minutos e por vídeo, a gente decide roupa, lista de fotos e onde cada uma vai ser usada.</p><a class="btn btn--sm" href="${WA}">Marcar a conversa ${ARROW}</a></aside>`;
  const CTA_FIM = `<aside class="incta incta--fim" aria-label="Agende seu ensaio"><p class="incta__t">Pronta para fazer o seu ensaio?</p><p>Agenda de dezembro com 6 datas abertas. Responda no WhatsApp e eu mando os horários.</p><a class="btn btn--sm" href="${WA}">Ver datas no WhatsApp ${ARROW}</a></aside>`;
  let h2n = 0;
  let body2 = content.replace(/<h2 /g, (m) => (++h2n === 3 ? CTA_MEIO + m : m));
  if (h2n < 3) body2 = body2.replace(/(<\/p>)/, "$1" + CTA_MEIO);
  body2 = /<h2[^>]*>Perguntas frequentes/i.test(body2) ? body2.replace(/(<h2[^>]*>Perguntas frequentes)/i, CTA_FIM + "$1") : body2 + CTA_FIM;
  const updated = p.updated_at.slice(0, 10) !== p.published_at.slice(0, 10);
  const crumbs = [{ name: "Início", href: "/" }, { name: "Blog", href: "/blog" }, { name: p.cat_name, href: `/blog/categoria/${p.cat_slug}` }, { name: p.title, href: `/blog/${p.slug}` }];
  const share = encodeURIComponent(canonical);
  const shareT = encodeURIComponent(p.title);

  const body = `
<article class="post" itemscope itemtype="https://schema.org/BlogPosting">
  <div class="bwrap bwrap--post">
    <div class="post__main">
  <div class="post__top">
  <header class="post__head">
    ${breadcrumb(crumbs)}
    <a class="chip" href="/blog/categoria/${p.cat_slug}" style="--tone:${p.cat_tone}">${esc(p.cat_name)}</a>
    <h1 class="post__t" itemprop="headline">${esc(p.title)}</h1>
    <p class="post__lede" itemprop="description">${esc(p.excerpt)}</p>
    <div class="byline">
      <div class="byline__who">
        <img src="${esc(authorRow.avatar)}" alt="" width="56" height="56">
        <p><a href="/blog/autor/${authorRow.slug}" rel="author" itemprop="author">${esc(authorRow.name)}</a><span>${esc(authorRow.role)}</span></p>
      </div>
      <ul class="byline__meta">
        <li><time datetime="${iso(p.published_at)}" itemprop="datePublished">${dataBR(p.published_at)}</time><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M3.5 10h17M8 3v4M16 3v4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></li>
        ${updated ? `<li>Atualizado em <time datetime="${iso(p.updated_at)}" itemprop="dateModified">${dataBR(p.updated_at)}</time></li>` : ""}
        <li>${minutos(p.content_html)} min de leitura<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></li>
      </ul>
    </div>
  </header>
  <figure class="post__cover"><img src="${esc(p.cover)}" alt="${esc(p.cover_alt)}" width="1000" height="1250" fetchpriority="high" itemprop="image"></figure>
  </div>
      ${toc.length > 2 ? `<nav class="toc" aria-label="Neste artigo"><p class="toc__h">Neste artigo</p><ol>${toc.map((x) => `<li><a href="#${x.id}">${x.t}</a></li>`).join("")}</ol></nav>` : ""}
      <div class="prose" itemprop="articleBody">${body2}</div>
      ${tags.length ? `<div class="post__tags"><p class="sr">Tags</p><ul class="tags">${tags.map((t) => `<li><a href="/blog/tag/${t.slug}" rel="tag">${esc(t.name)}</a></li>`).join("")}</ul></div>` : ""}
      <div class="share"><p>Compartilhe</p>
        <a href="https://wa.me/?text=${shareT}%20${share}" target="_blank" rel="noopener">WhatsApp</a>
        <a href="https://www.linkedin.com/sharing/share-offsite/?url=${share}" target="_blank" rel="noopener">LinkedIn</a>
        <a href="https://www.pinterest.com/pin/create/button/?url=${share}&amp;media=${encodeURIComponent(origin + p.cover)}&amp;description=${shareT}" target="_blank" rel="noopener">Pinterest</a>
        <button type="button" class="js-copy" data-url="${esc(canonical)}">Copiar link</button>
      </div>
      <section class="authorbox" aria-label="Sobre a autora">
        <img src="${esc(authorRow.avatar)}" alt="Retrato de ${esc(authorRow.name)}" width="96" height="96" loading="lazy">
        <div><p class="authorbox__n"><a href="/blog/autor/${authorRow.slug}">${esc(authorRow.name)}</a></p><p class="authorbox__r">${esc(authorRow.role)}</p><p>${esc(authorRow.bio)}</p></div>
      </section>
      <nav class="prevnext" aria-label="Outros artigos">
        ${prev ? `<a class="prevnext__p" href="/blog/${prev.slug}"><span>Artigo anterior</span>${esc(prev.title)}</a>` : "<span></span>"}
        ${next ? `<a class="prevnext__n" href="/blog/${next.slug}"><span>Próximo artigo</span>${esc(next.title)}</a>` : ""}
      </nav>
    </div>
    ${sidebar(sb, { currentSlug: p.slug })}
  </div>
</article>
${LEAD}
${related.length ? `<section class="related" aria-labelledby="rel-h"><h2 id="rel-h" class="related__h">Leia também</h2><div class="grid grid--3">${related.map((r) => card(r, { h: "h3" })).join("")}</div></section>` : ""}`;

  const ld = [
    { "@context": "https://schema.org", "@type": "BlogPosting", headline: p.title, description: p.seo_description || p.excerpt,
      image: [origin + p.cover], datePublished: iso(p.published_at), dateModified: iso(p.updated_at),
      author: { "@type": "Person", name: authorRow.name, url: `${origin}/blog/autor/${authorRow.slug}`, jobTitle: authorRow.role },
      publisher: { "@type": "Organization", name: SITE, url: origin + "/", logo: { "@type": "ImageObject", url: origin + "/favicon.svg" } },
      mainEntityOfPage: { "@type": "WebPage", "@id": canonical }, articleSection: p.cat_name, keywords: tags.map((t) => t.name).join(", "),
      wordCount: palavras(p.content_html), inLanguage: "pt-BR" },
    breadcrumbLd(origin, crumbs),
  ];
  if (faq.length) ld.push({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) });
  const articleMeta = `<meta property="article:published_time" content="${iso(p.published_at)}">
<meta property="article:modified_time" content="${iso(p.updated_at)}">
<meta property="article:section" content="${esc(p.cat_name)}">
${tags.map((t) => `<meta property="article:tag" content="${esc(t.name)}">`).join("\n")}`;
  const dock = `<div class="progress" aria-hidden="true"><span></span></div><div class="bdock" aria-hidden="true"><a class="btn btn--block" href="${WA}" tabindex="-1">Marcar a conversa de pauta ${ARROW}</a></div>`;
  const script = dock + `<script>(function(){var b=document.querySelector(".progress span"),d=document.querySelector(".bdock"),a=document.querySelector(".prose"),h=document.querySelector(".post__head");function u(){var r=a.getBoundingClientRect(),t=r.height-innerHeight*.6,p=Math.min(1,Math.max(0,-r.top/(t>0?t:1)));b.style.transform="scaleX("+p+")";var on=h.getBoundingClientRect().bottom<0&&document.querySelector(".lead").getBoundingClientRect().top>innerHeight;d.classList.toggle("is-on",on);d.setAttribute("aria-hidden",!on);d.querySelector("a").tabIndex=on?0:-1}addEventListener("scroll",u,{passive:true});addEventListener("resize",u);u()})();</script><script>document.querySelectorAll(".js-copy").forEach(function(b){b.addEventListener("click",function(){navigator.clipboard.writeText(b.dataset.url).then(function(){b.textContent="Link copiado";setTimeout(function(){b.textContent="Copiar link"},2000)})})});</script>`;
  return html(layout({
    origin, section: "blog", canonical, ogType: "article",
    title: `${p.seo_title || p.title} | ${BRAND}`, description: p.seo_description || p.excerpt,
    image: p.cover, imageAlt: p.cover_alt, preloadImage: p.cover, articleMeta, jsonld: ld, body, script,
  }));
}

async function author(env, url, slug) {
  const origin = url.origin;
  const a = await env.DB.prepare("SELECT * FROM authors WHERE slug = ?").bind(slug).first();
  if (!a) return notFound(env, url);
  const posts = await queryPosts(env, { where: "AND a.slug = ?", params: [slug], limit: 50 });
  const crumbs = [{ name: "Início", href: "/" }, { name: "Blog", href: "/blog" }, { name: a.name, href: `/blog/autor/${slug}` }];
  const body = `
<section class="bhead bhead--author">
  ${breadcrumb(crumbs)}
  <div class="authorhead"><img src="${esc(a.avatar)}" alt="Retrato de ${esc(a.name)}" width="140" height="140"><div><h1 class="bhead__t">${esc(a.name)}</h1><p class="authorbox__r">${esc(a.role)}</p><p class="bhead__lede">${esc(a.bio)}</p></div></div>
</section>
<section class="grid grid--3 grid--pad" aria-label="Artigos de ${esc(a.name)}">${posts.map((p) => card(p)).join("")}</section>`;
  return html(layout({
    origin, section: "blog", canonical: `${origin}/blog/autor/${slug}`,
    title: `${a.name}, ${a.role.toLowerCase()} | ${SITE}`, description: a.bio.length > 158 ? a.bio.slice(0, a.bio.lastIndexOf(" ", 155)) + "…" : a.bio, image: a.avatar,
    jsonld: [{ "@context": "https://schema.org", "@type": "ProfilePage", mainEntity: { "@type": "Person", name: a.name, jobTitle: a.role, description: a.bio, image: origin + a.avatar, worksFor: { "@type": "Organization", name: SITE } } }, breadcrumbLd(origin, crumbs)],
    body,
  }));
}

async function search(env, url) {
  const origin = url.origin;
  const q = (url.searchParams.get("q") || "").trim().slice(0, 80);
  let posts = [];
  if (q.length >= 2) {
    const like = `%${q.replace(/[%_]/g, "")}%`;
    posts = await queryPosts(env, { where: "AND (p.title LIKE ? OR p.excerpt LIKE ? OR p.content_html LIKE ? OR c.name LIKE ?)", params: [like, like, like, like], limit: 30 });
  }
  const sb = await sidebarData(env);
  const crumbs = [{ name: "Início", href: "/" }, { name: "Blog", href: "/blog" }, { name: "Busca", href: "/blog/busca" }];
  const body = `
<section class="bhead">
  ${breadcrumb(crumbs)}
  <h1 class="bhead__t">${q ? `Resultados para “${esc(q)}”` : "Buscar no blog"}</h1>
  <p class="bhead__lede" role="status">${q.length < 2 ? "Digite pelo menos duas letras: roupa, LinkedIn, pose, edição." : posts.length ? `${posts.length} ${posts.length === 1 ? "artigo encontrado" : "artigos encontrados"}.` : "Nenhum artigo com esse termo. Tente uma palavra mais curta ou veja as categorias ao lado."}</p>
  <div class="bhead__tools">${searchForm(q, "q-main")}</div>
</section>
<div class="bwrap">
  <section class="grid" aria-label="Resultados">${posts.map((p) => card(p)).join("")}</section>
  ${sidebar(sb, { noSearch: true })}
</div>`;
  return html(layout({
    origin, section: "blog", canonical: `${origin}/blog/busca`, robots: "noindex, follow",
    title: q ? `Busca: ${q} | ${SITE}` : `Buscar no blog | ${SITE}`, description: "Busque artigos do blog da Lia Arruda Studio.", body,
  }), 200, { "cache-control": "no-store" });
}

async function notFound(env, url) {
  const latest = await queryPosts(env, { limit: 3 }).catch(() => []);
  const body = `
<section class="bhead">
  <h1 class="bhead__t">Página não encontrada</h1>
  <p class="bhead__lede">O endereço <strong>${esc(url.pathname)}</strong> não existe ou o artigo saiu do ar. Tente a busca ou comece pelos artigos mais recentes.</p>
  <div class="bhead__tools">${searchForm("", "q-404")}<a class="btn btn--sm" href="/blog">Ver todos os artigos ${ARROW}</a></div>
</section>
<section class="grid grid--3 grid--pad" aria-label="Artigos recentes">${latest.map((p) => card(p)).join("")}</section>`;
  return html(layout({ origin: url.origin, section: "blog", robots: "noindex, follow", title: `Página não encontrada | ${SITE}`, description: "Esta página não existe.", body }), 404, { "cache-control": "no-store" });
}

/* ---------------- sitemap e feed ---------------- */
async function sitemap(env, origin) {
  const [posts, cats, tags, last] = await env.DB.batch([
    env.DB.prepare(`SELECT slug, updated_at FROM posts WHERE status='published' AND published_at <= datetime('now','-3 hours') ORDER BY published_at DESC`),
    env.DB.prepare(`SELECT c.slug, MAX(p.updated_at) AS u FROM categories c JOIN posts p ON p.category_id = c.id AND p.status='published' GROUP BY c.id`),
    env.DB.prepare(`SELECT t.slug, MAX(p.updated_at) AS u, COUNT(*) AS n FROM tags t JOIN post_tags pt ON pt.tag_id = t.id JOIN posts p ON p.id = pt.post_id AND p.status='published' GROUP BY t.id HAVING n >= 2`),
    env.DB.prepare(`SELECT MAX(updated_at) AS u FROM posts WHERE status='published'`),
  ]);
  const u = (loc, mod) => `<url><loc>${origin}${loc}</loc>${mod ? `<lastmod>${mod.slice(0, 10)}</lastmod>` : ""}</url>`;
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${u("/", "2026-11-30")}
${u("/blog", last.results[0]?.u)}
${posts.results.map((p) => u(`/blog/${p.slug}`, p.updated_at)).join("\n")}
${cats.results.map((c) => u(`/blog/categoria/${c.slug}`, c.u)).join("\n")}
${tags.results.map((t) => u(`/blog/tag/${t.slug}`, t.u)).join("\n")}
${u("/blog/autor/lia-arruda")}
</urlset>`;
  return new Response(xml, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600" } });
}

async function feed(env, origin) {
  const posts = await queryPosts(env, { limit: 20 });
  const rfc = (s) => new Date(iso(s)).toUTCString();
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>${BLOG} · ${SITE}</title>
<link>${origin}/blog</link>
<atom:link href="${origin}/blog/feed.xml" rel="self" type="application/rss+xml"/>
<description>Notas de uma fotógrafa de retrato em São Paulo.</description>
<language>pt-BR</language>
${posts.length ? `<lastBuildDate>${rfc(posts[0].updated_at)}</lastBuildDate>` : ""}
${posts.map((p) => `<item><title>${esc(p.title)}</title><link>${origin}/blog/${p.slug}</link><guid isPermaLink="true">${origin}/blog/${p.slug}</guid><pubDate>${rfc(p.published_at)}</pubDate><category>${esc(p.cat_name)}</category><description>${esc(p.excerpt)}</description></item>`).join("\n")}
</channel>
</rss>`;
  return new Response(xml, { headers: { "content-type": "application/rss+xml; charset=utf-8", "cache-control": "public, max-age=900" } });
}
