// Painel do blog em /admin: login por e-mail e senha, editor de posts e assistente de SEO.
// Os posts são salvos como arquivos Markdown no GitHub (content/posts). Nada de banco de dados.
// Segredos (wrangler secret put): GITHUB_TOKEN, ADMIN_EMAIL, ADMIN_PASSWORD_HASH, SESSION_SECRET

import { gh, b64, b64bytes, loadStore, clearStore, splitMd, joinMd, slugify } from "./content.js";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const enc = new TextEncoder();
const NOSTORE = { "cache-control": "no-store", "x-frame-options": "DENY", "x-robots-tag": "noindex, nofollow", "referrer-policy": "same-origin" };
const page = (body, status = 200, extra = {}) => new Response(body, { status, headers: { "content-type": "text/html; charset=utf-8", ...NOSTORE, ...extra } });
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", ...NOSTORE } });
const agoraSP = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 16).replace("T", " ");

/* ---------- senha e sessão ---------- */
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

// formato: pbkdf2$100000$<sal base64>$<hash base64>
async function checkPassword(password, stored) {
  const [alg, iter, salt, hash] = String(stored || "").split("$");
  if (alg !== "pbkdf2") return false;
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: fromB64(salt), iterations: +iter }, key, 256);
  const a = new Uint8Array(bits), b = fromB64(hash);
  if (a.length !== b.length) return false;
  let diff = 0; for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}
async function hmac(secret, data) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64u(await crypto.subtle.sign("HMAC", key, enc.encode(data)));
}
async function makeSession(env, email) {
  const payload = b64u(enc.encode(JSON.stringify({ e: email, x: Date.now() + 7 * 864e5 })));
  return `${payload}.${await hmac(env.SESSION_SECRET, payload)}`;
}
async function readSession(env, req) {
  const m = (req.headers.get("cookie") || "").match(/(?:^|;\s*)lia_sess=([^;]+)/);
  if (!m || !env.SESSION_SECRET) return null;
  const [payload, sig] = m[1].split(".");
  if (!payload || sig !== (await hmac(env.SESSION_SECRET, payload))) return null;
  const data = JSON.parse(new TextDecoder().decode(fromB64(payload.replace(/-/g, "+").replace(/_/g, "/"))));
  return data.x > Date.now() ? data : null;
}
const cookie = (v, maxAge) => `lia_sess=${v}; Path=/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;

/* ---------- roteador ---------- */
export async function admin(req, env, url) {
  const path = url.pathname.replace(/\/+$/, "") || "/admin";
  if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD_HASH || !env.SESSION_SECRET || !env.GITHUB_TOKEN)
    return page(shell("Painel não configurado", `<main class="auth"><h1>Painel ainda não configurado</h1><p>Faltam os segredos do painel na Cloudflare: GITHUB_TOKEN, ADMIN_EMAIL, ADMIN_PASSWORD_HASH e SESSION_SECRET. O passo a passo está no README do repositório.</p></main>`), 503);

  if (req.method === "POST" && req.headers.get("origin") !== url.origin) return json({ erro: "Origem inválida." }, 403);

  if (path === "/admin/entrar" && req.method === "POST") {
    const f = await req.formData();
    const email = String(f.get("email") || "").trim().toLowerCase();
    const ok = email === env.ADMIN_EMAIL.toLowerCase() && (await checkPassword(String(f.get("senha") || ""), env.ADMIN_PASSWORD_HASH));
    if (!ok) { await new Promise((r) => setTimeout(r, 900)); return page(login("E-mail ou senha incorretos. Confira e tente de novo."), 401); }
    return new Response(null, { status: 303, headers: { location: "/admin", "set-cookie": cookie(await makeSession(env, email), 7 * 86400), ...NOSTORE } });
  }
  if (path === "/admin/sair") return new Response(null, { status: 303, headers: { location: "/admin", "set-cookie": cookie("", 0), ...NOSTORE } });

  const sess = await readSession(env, req);
  if (!sess) return path.startsWith("/admin/api/") ? json({ erro: "Sua sessão expirou. Entre de novo." }, 401) : page(login());

  if (path === "/admin") return page(await dashboard(env, url));
  if (path === "/admin/novo") return page(await editor(env, null));
  let m;
  if ((m = path.match(/^\/admin\/editar\/([a-z0-9-]+)$/))) return page(await editor(env, m[1]));
  if (path === "/admin/api/salvar" && req.method === "POST") return save(req, env);
  if (path === "/admin/api/excluir" && req.method === "POST") return remove(req, env);
  if (path === "/admin/api/imagem" && req.method === "POST") return upload(req, env);
  return page(shell("Não encontrado", `<main class="auth"><h1>Página não encontrada</h1><p><a href="/admin">Voltar para os posts</a></p></main>`), 404);
}

/* ---------- API ---------- */
async function save(req, env) {
  const { original, data, body } = await req.json();
  const g = gh(env);
  const store = await loadStore(env, { force: true });
  const slug = slugify(data.slug || data.title);
  if (!data.title?.trim()) return json({ erro: "Escreva o título do post." }, 400);
  if (!slug) return json({ erro: "O endereço do post ficou vazio. Preencha o título." }, 400);
  if (slug !== original && store.posts.some((p) => p.slug === slug)) return json({ erro: `Já existe um post com o endereço /blog/${slug}. Mude o endereço.` }, 409);

  const old = original ? store.posts.find((p) => p.slug === original) : null;
  const fm = {
    title: data.title.trim(), slug, excerpt: (data.excerpt || "").trim(),
    cover: data.cover || "", cover_alt: (data.cover_alt || "").trim(),
    category: data.category, author: data.author,
    tags: String(data.tags || "").split(",").map((t) => t.trim()).filter(Boolean),
    focus_keyword: (data.focus_keyword || "").trim(),
    seo_title: (data.seo_title || "").trim(), seo_description: (data.seo_description || "").trim(),
    status: data.status === "draft" ? "draft" : "published",
    published_at: (data.published_at || agoraSP()).replace("T", " ").slice(0, 16),
    updated_at: old ? agoraSP() : (data.published_at || agoraSP()).replace("T", " ").slice(0, 16),
  };
  const path = `content/posts/${slug}.md`;
  const acao = !old ? "cria" : fm.status === "draft" ? "salva rascunho de" : "atualiza";
  const current = old && old.slug === slug ? old.sha : (await g.meta(path))?.sha;
  await g.put(path, b64(joinMd(fm, body || "")), `Blog: ${acao} "${fm.title}" (painel)`, current);
  if (old && old.slug !== slug) await g.del(`content/posts/${old.file}`, `Blog: renomeia "${fm.title}" para /blog/${slug} (painel)`, old.sha);
  clearStore();
  return json({ ok: true, slug, status: fm.status });
}

async function remove(req, env) {
  const { slug } = await req.json();
  const store = await loadStore(env, { force: true });
  const p = store.posts.find((x) => x.slug === slug);
  if (!p) return json({ erro: "Esse post não existe mais." }, 404);
  await gh(env).del(`content/posts/${p.file}`, `Blog: exclui "${p.title}" (painel)`, p.sha);
  clearStore();
  return json({ ok: true });
}

async function upload(req, env) {
  const f = (await req.formData()).get("arquivo");
  if (!f || typeof f === "string") return json({ erro: "Escolha uma imagem." }, 400);
  if (!/^image\/(webp|jpeg|png|avif|gif)$/.test(f.type)) return json({ erro: "Use uma imagem WEBP, JPG ou PNG." }, 400);
  if (f.size > 4 * 1024 * 1024) return json({ erro: "A imagem passou de 4 MB. Diminua antes de enviar." }, 400);
  const ext = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png", "image/avif": "avif", "image/gif": "gif" }[f.type];
  const name = `${new Date().toISOString().slice(0, 10)}-${slugify(f.name.replace(/\.[^.]+$/, "")).slice(0, 50) || "imagem"}-${Math.random().toString(36).slice(2, 6)}.${ext}`;
  await gh(env).put(`content/media/${name}`, b64bytes(await f.arrayBuffer()), `Blog: envia imagem ${name} (painel)`);
  return json({ ok: true, url: `/blog/media/${name}` });
}

/* ---------- telas ---------- */
function shell(title, body, script = "") {
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} · Painel do blog</title><meta name="robots" content="noindex, nofollow"><link rel="icon" href="/favicon.svg" type="image/svg+xml">
<style>${CSS}</style></head><body>${body}${script}</body></html>`;
}

function login(erro = "") {
  return shell("Entrar", `<main class="auth">
  <p class="brand"><span class="brand__i">Lia Arruda</span> <span class="brand__s">Studio</span></p>
  <h1>Painel do blog</h1>
  <p class="muted">Entre com o e-mail e a senha que o estúdio recebeu.</p>
  ${erro ? `<p class="alert" role="alert">${esc(erro)}</p>` : ""}
  <form method="post" action="/admin/entrar" class="stack">
    <label>E-mail<input name="email" type="email" autocomplete="username" required autofocus></label>
    <label>Senha<input name="senha" type="password" autocomplete="current-password" required></label>
    <button class="btn">Entrar</button>
  </form>
</main>`);
}

function scoreOf(p, all) {
  // nota resumida para a lista (a versão completa roda no editor)
  const n = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const kw = n(p.focus_keyword); const words = p.body.split(/\s+/).filter(Boolean).length;
  const t = p.seo_title || p.title; const d = p.seo_description || p.excerpt;
  let s = 0;
  if (kw) s += 15; if (kw && n(t).includes(kw)) s += 15; if (t.length >= 30 && t.length <= 60) s += 15;
  if (d.length >= 120 && d.length <= 160) s += 15; if (kw && n(d).includes(kw)) s += 10;
  if (words >= 600) s += 15; else if (words >= 300) s += 8;
  if ((p.body.match(/\]\(\/blog\//g) || []).length >= 2) s += 10; if (p.cover_alt) s += 5;
  return s;
}

async function dashboard(env, url) {
  const store = await loadStore(env, { force: url.searchParams.has("atualizar") });
  const rows = store.posts.map((p) => {
    const sc = scoreOf(p, store.posts);
    const cls = sc >= 80 ? "ok" : sc >= 55 ? "mid" : "bad";
    return `<tr>
      <td><a class="t" href="/admin/editar/${p.slug}">${esc(p.title)}</a><span class="muted small">/blog/${esc(p.slug)}</span></td>
      <td>${p.status === "draft" ? '<span class="pill pill--draft">Rascunho</span>' : '<span class="pill">Publicado</span>'}</td>
      <td class="small">${esc(p.published_at.slice(0, 10).split("-").reverse().join("/"))}</td>
      <td><span class="score score--${cls}" title="Nota de SEO">${sc}</span></td>
      <td class="right"><a href="/admin/editar/${p.slug}">Editar</a>${p.status === "published" ? ` · <a href="/blog/${p.slug}" target="_blank" rel="noopener">Ver</a>` : ""}</td>
    </tr>`;
  }).join("");
  return shell("Posts", `${bar()}
<main class="wrap">
  <div class="head"><div><h1>Posts do blog</h1><p class="muted">${store.posts.length} posts. A nota de SEO vai de 0 a 100; abra o post para ver as sugestões.</p></div>
  <a class="btn" href="/admin/novo">Escrever novo post</a></div>
  <div class="tablewrap"><table><thead><tr><th>Título</th><th>Situação</th><th>Data</th><th>SEO</th><th></th></tr></thead><tbody>${rows || '<tr><td colspan="5">Nenhum post ainda. Comece pelo botão "Escrever novo post".</td></tr>'}</tbody></table></div>
  <p class="muted small">Depois de salvar, o post aparece no site em até 1 minuto.</p>
</main>`);
}

function bar() {
  return `<header class="bar"><a class="brand" href="/admin"><span class="brand__i">Lia Arruda</span> <span class="brand__s">Painel do blog</span></a><nav><a href="/blog" target="_blank" rel="noopener">Ver o blog</a><a href="/admin/sair">Sair</a></nav></header>`;
}

async function editor(env, slug) {
  const store = await loadStore(env, { force: true });
  const p = slug ? store.posts.find((x) => x.slug === slug) : null;
  if (slug && !p) return shell("Post não encontrado", `${bar()}<main class="wrap"><h1>Esse post não existe</h1><p><a href="/admin">Voltar para os posts</a></p></main>`);
  const d = p ? {
    title: p.title, slug: p.slug, excerpt: p.excerpt, cover: p.cover, cover_alt: p.cover_alt, category: p.cat_slug, author: p.author_slug,
    tags: p.tags.map((t) => t.name).join(", "), focus_keyword: p.focus_keyword, seo_title: p.seo_title, seo_description: p.seo_description,
    status: p.status, published_at: p.published_at.slice(0, 16).replace(" ", "T"), body: p.body,
  } : { title: "", slug: "", excerpt: "", cover: "", cover_alt: "", category: store.cats[0]?.slug, author: store.authors[0]?.slug, tags: "", focus_keyword: "", seo_title: "", seo_description: "", status: "draft", published_at: agoraSP().replace(" ", "T"), body: "" };
  const others = store.posts.filter((x) => x.slug !== slug).map((x) => ({ slug: x.slug, title: x.title, cat: x.cat_slug, tags: x.tags.map((t) => t.name), kw: x.focus_keyword }));
  const boot = { original: p ? p.slug : null, wasPublished: p?.status === "published", data: d, others, origin: "" };

  return shell(p ? `Editar: ${p.title}` : "Novo post", `${bar()}
<main class="ed">
  <form class="ed__form" id="f" autocomplete="off">
    <div class="ed__top">
      <a href="/admin" class="muted">← Todos os posts</a>
      <div class="ed__actions">
        ${p ? `<button type="button" class="link danger" id="del">Excluir</button>` : ""}
        <button type="button" class="btn btn--ghost" data-save="draft">Salvar rascunho</button>
        <button type="button" class="btn" data-save="published">Publicar</button>
      </div>
    </div>
    <p id="msg" class="toast" role="status" hidden></p>

    <label class="big">Título do post<input name="title" required placeholder="Ex.: O que vestir no ensaio de marca pessoal"></label>
    <label>Palavra-chave principal <span class="hint">O que a pessoa digita no Google para achar este post. Ex.: o que vestir no ensaio</span><input name="focus_keyword" placeholder="Ex.: o que vestir no ensaio"></label>

    <div class="field">
      <div class="tabs"><span class="lbl">Texto</span><button type="button" class="tab is-on" data-tab="write">Escrever</button><button type="button" class="tab" data-tab="preview">Prévia</button></div>
      <div class="toolbar" role="toolbar" aria-label="Formatação">
        <button type="button" data-md="h2" title="Intertítulo">Intertítulo</button>
        <button type="button" data-md="h3" title="Pergunta ou subtítulo">Subtítulo</button>
        <button type="button" data-md="b" title="Negrito"><b>N</b></button>
        <button type="button" data-md="ul" title="Lista">Lista</button>
        <button type="button" data-md="quote" title="Citação">Citação</button>
        <button type="button" data-md="link" title="Link">Link</button>
        <button type="button" data-md="img" title="Imagem no texto">Imagem</button>
        <button type="button" data-md="faq" title="Bloco de perguntas frequentes">Perguntas frequentes</button>
      </div>
      <textarea name="body" id="body" rows="22" placeholder="Comece pelo primeiro parágrafo. Use Intertítulo para dividir o texto em partes."></textarea>
      <div id="preview" class="preview prose" hidden></div>
      <p class="hint" id="wc"></p>
    </div>

    <label>Resumo <span class="hint">Aparece no card do blog e embaixo do título. 1 ou 2 frases.</span><textarea name="excerpt" rows="3"></textarea></label>

    <fieldset><legend>Imagem de capa</legend>
      <div class="cover"><img id="coverImg" alt=""><div class="stack">
        <label class="btn btn--ghost file">Enviar imagem<input type="file" id="coverFile" accept="image/*" hidden></label>
        <label>Endereço da imagem<input name="cover" placeholder="/assets/img/..."></label>
        <label>Descrição da imagem (texto alternativo) <span class="hint">Descreva o que aparece na foto, como para alguém que não pode ver.</span><input name="cover_alt"></label>
      </div></div>
    </fieldset>

    <div class="cols">
      <label>Categoria<select name="category">${store.cats.map((c) => `<option value="${esc(c.slug)}">${esc(c.name)}</option>`).join("")}</select></label>
      <label>Autor<select name="author">${store.authors.map((a) => `<option value="${esc(a.slug)}">${esc(a.name)}</option>`).join("")}</select></label>
    </div>
    <label>Tags <span class="hint">Separe por vírgula. Ex.: Roupa, LinkedIn</span><input name="tags"></label>

    <fieldset><legend>Como aparece no Google</legend>
      <div class="serp" aria-label="Prévia no Google"><p class="serp__url" id="serpUrl"></p><p class="serp__t" id="serpT"></p><p class="serp__d" id="serpD"></p></div>
      <label>Título para o Google <span class="count" data-for="seo_title"></span><span class="hint">Se ficar vazio, usamos o título do post.</span><input name="seo_title"></label>
      <label>Descrição para o Google <span class="count" data-for="seo_description"></span><span class="hint">Se ficar vazia, usamos o resumo.</span><textarea name="seo_description" rows="3"></textarea></label>
      <label>Endereço do post <span class="hint">Só letras minúsculas, números e hífen.</span><span class="slug"><span class="muted">/blog/</span><input name="slug"></span></label>
    </fieldset>

    <fieldset><legend>Publicação</legend>
      <div class="cols">
        <label>Situação<select name="status"><option value="published">Publicado</option><option value="draft">Rascunho (não aparece no site)</option></select></label>
        <label>Data de publicação <span class="hint">Data futura agenda o post.</span><input type="datetime-local" name="published_at"></label>
      </div>
    </fieldset>
  </form>

  <aside class="seo" aria-label="Assistente de SEO">
    <div class="seo__head"><div class="ring" id="ring"><span id="score">0</span></div><div><p class="seo__t">Assistente de SEO</p><p class="muted small" id="verdict"></p></div></div>
    <div id="checks"></div>
    <div class="seo__box"><p class="seo__h">Links internos sugeridos</p><p class="muted small">Clique para colocar o link no texto, onde o cursor estiver.</p><ul id="links" class="links"></ul></div>
  </aside>
</main>`, `<script>window.BOOT=${JSON.stringify(boot).replace(/</g, "\\u003c")}</script>
<script src="https://cdn.jsdelivr.net/npm/marked@18.4.0/lib/marked.umd.js"></script>
<script>${CLIENT}</script>`);
}

/* ---------- estilo do painel ---------- */
const CSS = `
@font-face{font-family:"PP Editorial New";src:url(/assets/fonts/editorial-new-regular.woff2) format("woff2");font-display:swap}
@font-face{font-family:"PP Editorial New";font-style:italic;src:url(/assets/fonts/editorial-new-italic.woff2) format("woff2");font-display:swap}
@font-face{font-family:"Creato Display";src:url(/assets/fonts/creato-regular.woff2) format("woff2");font-display:swap}
@font-face{font-family:"Creato Display";font-weight:700;src:url(/assets/fonts/creato-bold.woff2) format("woff2");font-display:swap}
:root{--cream:#F4F1E2;--paper:#FBFAF3;--brown:#362123;--earth:#513229;--blue:#D8EBF9;--blue-mid:#B1C8EA;--butter:#FCE6B7;--sage:#D7D4B1;--muted:#5E4A44;--rule:rgba(54,33,35,.18);--ok:#3F7A4A;--mid:#A86A12;--bad:#B03A2E;--serif:"PP Editorial New",Georgia,serif;--sans:"Creato Display","Helvetica Neue",Arial,sans-serif}
*{box-sizing:border-box}body{margin:0;background:var(--cream);color:var(--brown);font:16px/1.5 var(--sans)}
a{color:inherit}h1{font-family:var(--serif);font-weight:400;letter-spacing:-.04em;font-size:2.4rem;line-height:1;margin:0 0 8px}
.muted{color:var(--muted)}.small{font-size:.875rem}.right{text-align:right}
.bar{display:flex;justify-content:space-between;align-items:center;padding:14px 24px;background:var(--blue);border-bottom:1px solid var(--rule);position:sticky;top:0;z-index:5}
.bar nav{display:flex;gap:20px;font-weight:500}.bar nav a{text-decoration:none}
.brand{display:inline-flex;align-items:baseline;gap:8px;text-decoration:none;margin:0}.brand__i{font-family:var(--serif);font-style:italic;font-size:1.5rem;letter-spacing:-.05em}.brand__s{font-size:.75rem;letter-spacing:.12em;text-transform:uppercase}
.btn{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 20px;border-radius:999px;border:0;background:var(--earth);color:var(--cream);font:500 .9375rem var(--sans);cursor:pointer;text-decoration:none}
.btn:hover{background:var(--brown)}.btn--ghost{background:transparent;color:var(--brown);box-shadow:inset 0 0 0 1.5px var(--brown)}.btn--ghost:hover{background:var(--butter)}
.btn[disabled]{opacity:.5;cursor:wait}.link{background:none;border:0;font:inherit;cursor:pointer;text-decoration:underline}.danger{color:var(--bad)}
:focus-visible{outline:2px solid var(--earth);outline-offset:2px}
.auth{max-width:420px;margin:12vh auto;padding:32px;background:var(--paper);border:1px solid var(--rule);border-radius:16px}
.auth .brand{margin-bottom:20px}
.stack{display:grid;gap:14px}label{display:grid;gap:6px;font-weight:700;font-size:.9375rem}
input,select,textarea{font:400 1rem var(--sans);color:var(--brown);background:#fff;border:1px solid var(--rule);border-radius:10px;padding:11px 12px;width:100%}
textarea{resize:vertical;line-height:1.6}input:focus,select:focus,textarea:focus{outline:2px solid var(--blue-mid);border-color:var(--earth)}
.hint{font-weight:400;color:var(--muted);font-size:.8125rem}.alert{background:#F6DCD6;color:var(--bad);padding:10px 12px;border-radius:10px}
.wrap{max-width:1100px;margin:0 auto;padding:32px 24px}.head{display:flex;justify-content:space-between;align-items:end;gap:16px;flex-wrap:wrap;margin-bottom:20px}
.tablewrap{overflow-x:auto;background:var(--paper);border:1px solid var(--rule);border-radius:14px}
table{width:100%;border-collapse:collapse}th,td{padding:14px 16px;border-bottom:1px solid var(--rule);text-align:left;vertical-align:middle}th{font-size:.8125rem;color:var(--muted);font-weight:500}
tr:last-child td{border-bottom:0}td .t{display:block;font-family:var(--serif);font-size:1.2rem;letter-spacing:-.03em;text-decoration:none}td .t:hover{text-decoration:underline}
.pill{display:inline-block;padding:4px 10px;border-radius:999px;background:var(--sage);font-size:.8125rem}.pill--draft{background:var(--butter)}
.score{display:inline-grid;place-items:center;width:40px;height:40px;border-radius:50%;font-weight:700;color:#fff}.score--ok{background:var(--ok)}.score--mid{background:var(--mid)}.score--bad{background:var(--bad)}
.ed{display:grid;grid-template-columns:minmax(0,1fr) 360px;gap:32px;max-width:1320px;margin:0 auto;padding:24px}
@media(max-width:1000px){.ed{grid-template-columns:1fr}.seo{position:static!important;max-height:none!important}}
.ed__form{display:grid;gap:22px;min-width:0}.ed__top{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;position:sticky;top:64px;z-index:4;background:var(--cream);padding:8px 0}
.ed__actions{display:flex;gap:10px;align-items:center}
.big input{font-family:var(--serif);font-size:2rem;letter-spacing:-.04em;padding:10px 14px}
.field{display:grid;gap:8px}.tabs{display:flex;align-items:center;gap:6px}.lbl{font-weight:700;margin-right:auto}
.tab{border:0;background:transparent;padding:6px 12px;border-radius:999px;font:inherit;cursor:pointer}.tab.is-on{background:var(--brown);color:var(--cream)}
.toolbar{display:flex;flex-wrap:wrap;gap:6px}.toolbar button{border:1px solid var(--rule);background:var(--paper);border-radius:8px;padding:6px 10px;font:500 .875rem var(--sans);cursor:pointer;min-height:36px}.toolbar button:hover{background:var(--blue)}
#body{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:.95rem;min-height:420px}
.preview{background:#fff;border:1px solid var(--rule);border-radius:10px;padding:20px 24px;min-height:420px}
.prose{font-size:1.0625rem;line-height:1.7}.prose h2{font-family:var(--serif);font-weight:400;font-size:1.9rem;letter-spacing:-.04em;line-height:1.05;margin:1.4em 0 .4em}.prose h3{margin:1.2em 0 .3em}.prose blockquote{font-family:var(--serif);font-style:italic;font-size:1.4rem;border-left:3px solid var(--blue-mid);margin:1em 0;padding-left:16px}.prose img{max-width:100%;border-radius:10px}
fieldset{border:1px solid var(--rule);border-radius:14px;padding:18px;display:grid;gap:16px;background:var(--paper)}legend{font-weight:700;padding:0 6px}
.cols{display:grid;grid-template-columns:1fr 1fr;gap:16px}@media(max-width:640px){.cols{grid-template-columns:1fr}}
.cover{display:grid;grid-template-columns:200px 1fr;gap:16px;align-items:start}@media(max-width:640px){.cover{grid-template-columns:1fr}}
.cover img{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:10px;background:var(--sage)}.file{justify-self:start}
.slug{display:flex;align-items:center;gap:4px;font-weight:400}.count{float:right;font-weight:400;font-size:.8125rem}
.count.ok{color:var(--ok)}.count.mid{color:var(--mid)}.count.bad{color:var(--bad)}
.serp{background:#fff;border:1px solid var(--rule);border-radius:10px;padding:14px 16px;font-family:Arial,sans-serif}
.serp__url{margin:0;color:#202124;font-size:13px}.serp__t{margin:4px 0;color:#1a0dab;font-size:20px;line-height:1.3}.serp__d{margin:0;color:#4d5156;font-size:14px;line-height:1.58}
.toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:var(--brown);color:var(--cream);padding:12px 18px;border-radius:12px;z-index:9;max-width:90vw}.toast.err{background:var(--bad)}
.seo{position:sticky;top:76px;align-self:start;max-height:calc(100vh - 96px);overflow:auto;background:var(--paper);border:1px solid var(--rule);border-radius:16px;padding:18px}
.seo__head{display:flex;gap:14px;align-items:center;margin-bottom:12px}.seo__t{font-weight:700;margin:0}
.ring{--p:0;--c:var(--bad);width:64px;height:64px;border-radius:50%;display:grid;place-items:center;background:conic-gradient(var(--c) calc(var(--p)*1%),#E7E1CF 0);flex:none}
.ring span{width:50px;height:50px;border-radius:50%;background:var(--paper);display:grid;place-items:center;font-weight:700;font-size:1.1rem}
.grp{margin:14px 0 6px;font-size:.8125rem;font-weight:700;text-transform:none}.grp--bad{color:var(--bad)}.grp--mid{color:var(--mid)}.grp--ok{color:var(--ok)}
.chk{list-style:none;padding:0;margin:0;display:grid;gap:8px}.chk li{display:grid;grid-template-columns:12px 1fr;gap:10px;font-size:.875rem;line-height:1.45}
.chk li::before{content:"";width:10px;height:10px;border-radius:50%;margin-top:5px;background:var(--c)}.chk .bad{--c:var(--bad)}.chk .mid{--c:var(--mid)}.chk .ok{--c:var(--ok)}
.chk b{display:block}.chk button{margin-top:4px;border:0;background:var(--butter);border-radius:999px;padding:4px 10px;font:500 .8125rem var(--sans);cursor:pointer}
.seo__box{margin-top:18px;padding-top:14px;border-top:1px solid var(--rule)}.seo__h{font-weight:700;margin:0 0 4px}
.links{list-style:none;padding:0;margin:8px 0 0;display:grid;gap:6px}.links button{width:100%;text-align:left;border:1px solid var(--rule);background:#fff;border-radius:8px;padding:8px 10px;font:400 .875rem var(--sans);cursor:pointer}.links button:hover{background:var(--blue)}
details.okgrp summary{cursor:pointer}
`;

/* ---------- script do editor (assistente de SEO) ---------- */
const CLIENT = String.raw`
(function(){
var B=window.BOOT, f=document.getElementById("f"), body=document.getElementById("body");
var $=function(n){return f.elements[n]};
Object.keys(B.data).forEach(function(k){ if($(k)) $(k).value=B.data[k]||""; });
var slugTouched=!!B.original;
var norm=function(s){return String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase()};
var slugify=function(s){return norm(s).replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")};
var AI=["transformar","transforme","jornada","potencializ","elevar","eleve ","desbloque","alavanc","revolucion","no mundo atual","cenario competitivo","solucoes inovadoras","estrategias personalizadas","resultados excepcionais","proximo nivel","nao e apenas","mais do que um"];
var STOP=["de","da","do","das","dos","a","o","as","os","e","em","no","na","um","uma","para","por","com","que"];

function txt(md){return md.replace(/!\[[^\]]*\]\([^)]*\)/g," ").replace(/\[([^\]]*)\]\([^)]*\)/g,"$1").replace(/[#>*_\-\x60]/g," ")}
function words(md){return txt(md).split(/\s+/).filter(Boolean)}
function paras(md){return md.split(/\n\s*\n/).map(function(p){return p.trim()}).filter(function(p){return p && !/^(#|-|\*|>|!\[|\d+\.)/.test(p)})}
function h2s(md){return (md.match(/^##\s+.+$/gm)||[]).map(function(h){return h.replace(/^##\s+/,"")})}

function analyze(){
  var d={}; ["title","focus_keyword","excerpt","cover","cover_alt","seo_title","seo_description","slug","tags"].forEach(function(k){d[k]=$(k).value.trim()});
  var md=body.value, kw=norm(d.focus_keyword), W=words(md), nW=W.length, P=paras(md), H=h2s(md);
  var T=d.seo_title||d.title, D=d.seo_description||d.excerpt, S=d.slug||slugify(d.title);
  var R=[]; // [nivel, peso, titulo, explicacao, acao]
  function add(lv,w,t,x,a){R.push({lv:lv,w:w,t:t,x:x,a:a})}

  if(!kw) add("bad",12,"Defina a palavra-chave principal","Escreva a busca que você quer que leve as pessoas até este post. Sem ela, o assistente não consegue conferir o resto.");
  else {
    var kwc=(norm(txt(md)).match(new RegExp(kw.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),"g"))||[]).length;
    add(norm(d.title).includes(kw)?"ok":"bad",10,"Palavra-chave no título",norm(d.title).includes(kw)?"O título do post tem a palavra-chave.":"Coloque “"+d.focus_keyword+"” no título. É o sinal mais forte para o Google entender o assunto.");
    var pos=norm(T).indexOf(kw);
    add(pos>=0&&pos<=T.length*0.4?"ok":pos>=0?"mid":"bad",5,"Palavra-chave no começo do título do Google",pos<0?"O título que aparece no Google não tem a palavra-chave.":pos<=T.length*0.4?"Ela aparece logo no começo, ótimo.":"Ela aparece, mas no fim. Tente trazer para o começo.");
    add(norm(D).includes(kw)?"ok":"mid",5,"Palavra-chave na descrição",norm(D).includes(kw)?"A descrição do Google tem a palavra-chave (o Google destaca em negrito).":"Use a palavra-chave na descrição: o Google destaca em negrito o que a pessoa buscou.");
    var kwSlug=slugify(d.focus_keyword).split("-").filter(function(w){return STOP.indexOf(w)<0});
    var inSlug=kwSlug.every(function(w){return S.indexOf(w)>=0});
    add(inSlug?"ok":"mid",5,"Palavra-chave no endereço",inSlug?"O endereço do post tem as palavras principais.":"Coloque as palavras principais no endereço. Sugestão: /blog/"+slugify(d.focus_keyword),inSlug?null:{label:"Usar sugestão",fn:function(){$("slug").value=slugify(d.focus_keyword);slugTouched=true;run()}});
    var p1=norm(txt(P[0]||""));
    add(p1.includes(kw)?"ok":"bad",8,"Palavra-chave no primeiro parágrafo",p1.includes(kw)?"O primeiro parágrafo já diz do que o post trata.":"Use a palavra-chave no primeiro parágrafo. Quem chega pelo Google confirma logo que está no lugar certo.");
    var inH2=H.some(function(h){return norm(h).includes(kw)});
    add(inH2?"ok":"mid",5,"Palavra-chave em um intertítulo",inH2?"Um dos intertítulos repete o assunto.":"Use a palavra-chave (ou uma variação) em pelo menos um intertítulo.");
    var dens=nW?kwc*kw.split(" ").length/nW*100:0;
    add(dens>=0.5&&dens<=2.5?"ok":dens>2.5?"bad":"mid",4,"Frequência da palavra-chave",dens>2.5?"A palavra-chave aparece demais ("+dens.toFixed(1)+"%). Troque algumas por sinônimos: repetir demais parece texto forçado.":dens<0.5?"A palavra-chave aparece pouco ("+kwc+" vez"+(kwc===1?"":"es")+"). Use mais 1 ou 2 vezes, de forma natural.":"Aparece "+kwc+" vezes, na medida certa.");
  }
  add(T.length>=30&&T.length<=60?"ok":T.length===0?"bad":"mid",10,"Tamanho do título do Google ("+T.length+" caracteres)",T.length>60?"Passou de 60 caracteres: o Google corta o fim. Encurte no campo “Título para o Google”.":T.length<30?"Está curto. Use de 30 a 60 caracteres para aproveitar o espaço.":"Entre 30 e 60 caracteres, aparece inteiro.");
  add(D.length>=120&&D.length<=160?"ok":D.length===0?"bad":"mid",10,"Tamanho da descrição ("+D.length+" caracteres)",D.length>160?"Passou de 160 caracteres: o Google corta o fim.":D.length<120?"Use de 120 a 160 caracteres. Diga o benefício e um detalhe concreto (cidade, prazo, número).":"Tamanho certo.",(!d.seo_description&&d.excerpt)?null:null);
  if(/^(nao|nunca|sem)\b/.test(norm(D))) add("mid",2,"Descrição começando com negativa","Comece pelo que a pessoa ganha, não pelo que ela não deve fazer.");
  add(nW>=600?"ok":nW>=300?"mid":"bad",10,"Tamanho do texto ("+nW+" palavras)",nW>=600?"Texto com profundidade suficiente.":nW>=300?"Dá para publicar, mas posts com 600 palavras ou mais costumam responder melhor a dúvida.":"Texto curto. Escreva pelo menos 300 palavras; o ideal é passar de 600.");
  var need=Math.max(1,Math.floor(nW/300));
  add(H.length>=need?"ok":H.length?"mid":"bad",5,"Intertítulos ("+H.length+")",H.length>=need?"O texto está bem dividido.":"Divida o texto com intertítulos, um a cada 300 palavras mais ou menos. Ajuda quem lê no celular e o Google.");
  var longP=P.filter(function(p){return words(p).length>120}).length;
  add(longP?"mid":"ok",3,"Parágrafos curtos",longP?longP+" parágrafo(s) com mais de 120 palavras. Quebre em dois.":"Nenhum parágrafo longo demais.");
  var internal=(md.match(/\]\(\/blog\/[a-z0-9-]+/g)||[]).length;
  add(internal>=2?"ok":internal===1?"mid":"bad",7,"Links para outros posts ("+internal+")",internal>=2?"O post leva o leitor para outros artigos.":"Coloque 2 ou 3 links para outros posts do blog. Use as sugestões logo abaixo.");
  add(d.cover?"ok":"bad",4,"Imagem de capa",d.cover?"O post tem capa.":"Envie uma imagem de capa. Ela aparece no blog e quando o link é compartilhado.");
  add(d.cover_alt?"ok":"bad",4,"Descrição da imagem de capa",d.cover_alt?"A capa tem texto alternativo.":"Descreva o que aparece na foto. O Google lê esse texto e ele ajuda quem usa leitor de tela.");
  var imgs=(md.match(/!\[([^\]]*)\]\(/g)||[]), noAlt=imgs.filter(function(i){return /!\[\s*\]/.test(i)}).length;
  if(imgs.length) add(noAlt?"mid":"ok",2,"Imagens no texto",noAlt?noAlt+" imagem(ns) sem descrição. Escreva entre os colchetes: ![descrição](...)":"Todas as imagens do texto têm descrição.");
  add(d.excerpt?"ok":"mid",2,"Resumo",d.excerpt?"O post tem resumo.":"Escreva um resumo de 1 ou 2 frases. Ele aparece no card do blog.");
  var faq=/^##\s+perguntas frequentes/im.test(norm(md)) && /^###\s+.+\?\s*$/m.test(md);
  add(faq?"ok":"mid",3,"Perguntas frequentes",faq?"O post responde dúvidas comuns no fim.":"Acrescente 2 ou 3 perguntas que os clientes fazem, com o botão “Perguntas frequentes”. Ajuda o Google e as buscas por IA a entender o post.");
  var ai=AI.filter(function(w){return norm(md+" "+d.title+" "+D).includes(w)});
  add(ai.length?"mid":"ok",3,"Texto com cara de IA",ai.length?"Troque estas expressões por algo concreto: "+ai.map(function(w){return "“"+w.trim()+"”"}).join(", ")+".":"Nenhuma expressão genérica encontrada.");
  var dup=B.others.filter(function(o){return norm(o.title)===norm(d.title)}).length;
  if(dup) add("bad",3,"Título repetido","Já existe outro post com este título. O Google pode confundir os dois.");
  var kwDup=kw&&B.others.filter(function(o){return norm(o.kw)===kw});
  if(kwDup&&kwDup.length) add("mid",3,"Palavra-chave já usada","O post “"+kwDup[0].title+"” já mira a mesma busca. Escolha uma variação para os dois não disputarem a mesma posição.");
  if(B.wasPublished && B.original && S!==B.original) add("bad",3,"Endereço alterado","Mudar o endereço de um post publicado quebra os links que já apontam para ele. Só mude se for mesmo necessário.");

  var tot=0,got=0; R.forEach(function(r){tot+=r.w; got+=r.lv==="ok"?r.w:r.lv==="mid"?r.w*0.5:0});
  var sc=Math.round(got/tot*100);
  return {sc:sc,R:R,T:T,D:D,S:S,nW:nW};
}

function render(a){
  var ring=document.getElementById("ring");
  ring.style.setProperty("--p",a.sc); ring.style.setProperty("--c",a.sc>=80?"var(--ok)":a.sc>=55?"var(--mid)":"var(--bad)");
  document.getElementById("score").textContent=a.sc;
  document.getElementById("verdict").textContent=a.sc>=80?"Ótimo. O post está pronto para o Google.":a.sc>=55?"Bom, mas dá para melhorar. Veja os pontos em amarelo.":"Precisa de ajustes antes de publicar. Comece pelos pontos em vermelho.";
  var g={bad:[],mid:[],ok:[]}; a.R.forEach(function(r){g[r.lv].push(r)});
  var box=document.getElementById("checks"); box.innerHTML="";
  [["bad","Precisa ajustar"],["mid","Pode melhorar"],["ok","Tudo certo"]].forEach(function(p){
    if(!g[p[0]].length) return;
    var wrap=p[0]==="ok"?document.createElement("details"):document.createElement("div");
    if(p[0]==="ok") wrap.className="okgrp";
    var h=document.createElement(p[0]==="ok"?"summary":"p"); h.className="grp grp--"+p[0]; h.textContent=p[1]+" ("+g[p[0]].length+")"; wrap.appendChild(h);
    var ul=document.createElement("ul"); ul.className="chk";
    g[p[0]].forEach(function(r){var li=document.createElement("li"); li.className=r.lv; var div=document.createElement("div"); var b=document.createElement("b"); b.textContent=r.t; div.appendChild(b); div.appendChild(document.createTextNode(r.x)); if(r.a){var bt=document.createElement("button"); bt.type="button"; bt.textContent=r.a.label; bt.onclick=r.a.fn; div.appendChild(document.createElement("br")); div.appendChild(bt)} li.appendChild(div); ul.appendChild(li)});
    wrap.appendChild(ul); box.appendChild(wrap);
  });
  document.getElementById("serpUrl").textContent=location.host+" › blog › "+(a.S||"endereco-do-post");
  document.getElementById("serpT").textContent=(a.T.length>60?a.T.slice(0,58)+"…":a.T||"Título do post")+" | Lia Arruda";
  document.getElementById("serpD").textContent=a.D.length>160?a.D.slice(0,157)+"…":a.D||"A descrição aparece aqui. Escreva no campo “Descrição para o Google” ou no resumo.";
  document.querySelectorAll(".count").forEach(function(c){var v=$(c.dataset.for).value.length, lim=c.dataset.for==="seo_title"?[30,60]:[120,160]; c.textContent=v+"/"+lim[1]; c.className="count "+(v===0?"":v>=lim[0]&&v<=lim[1]?"ok":"mid")});
  document.getElementById("wc").textContent=a.nW+" palavras · cerca de "+Math.max(1,Math.round(a.nW/200))+" min de leitura";
}

function suggestLinks(){
  var d={kw:norm($("focus_keyword").value),cat:$("category").value,tags:$("tags").value.split(",").map(function(t){return norm(t.trim())}).filter(Boolean)};
  var md=body.value;
  var list=B.others.map(function(o){var s=(o.cat===d.cat?2:0)+o.tags.filter(function(t){return d.tags.indexOf(norm(t))>=0}).length*2+(d.kw&&d.kw.split(" ").some(function(w){return w.length>3&&norm(o.title).includes(w)})?1:0);return {o:o,s:s}})
    .filter(function(x){return md.indexOf("/blog/"+x.o.slug)<0}).sort(function(a,b){return b.s-a.s}).slice(0,4);
  var ul=document.getElementById("links"); ul.innerHTML="";
  list.forEach(function(x){var li=document.createElement("li"),b=document.createElement("button"); b.type="button"; b.textContent=x.o.title; b.onclick=function(){insert("["+x.o.title+"](/blog/"+x.o.slug+")")}; li.appendChild(b); ul.appendChild(li)});
  if(!list.length) ul.innerHTML='<li class="muted small">Todos os posts relacionados já têm link.</li>';
}

function insert(s,wrap){
  var a=body.selectionStart,b=body.selectionEnd,sel=body.value.slice(a,b);
  var out=wrap?wrap[0]+(sel||wrap[2]||"")+wrap[1]:s;
  body.setRangeText(out,a,b,"end"); body.focus(); run();
}
document.querySelectorAll("[data-md]").forEach(function(btn){btn.onclick=function(){
  var t=btn.dataset.md;
  if(t==="h2") insert(null,["\n\n## ","\n\n","Intertítulo"]);
  if(t==="h3") insert(null,["\n\n### ","\n\n","Subtítulo"]);
  if(t==="b") insert(null,["**","**","texto"]);
  if(t==="ul") insert(null,["\n\n- ","\n- \n\n","item"]);
  if(t==="quote") insert(null,["\n\n> ","\n\n","frase em destaque"]);
  if(t==="link"){var u=prompt("Endereço do link (ex.: /blog/outro-post ou https://...)"); if(u) insert(null,["[","]("+u+")","texto do link"])}
  if(t==="faq") insert("\n\n## Perguntas frequentes\n\n### Primeira pergunta que o cliente faz?\n\nResposta curta e direta.\n\n### Segunda pergunta?\n\nResposta.\n");
  if(t==="img") pick(function(url){var alt=prompt("Descreva o que aparece na imagem:")||""; insert("\n\n!["+alt+"]("+url+")\n\n")});
}});

function toast(m,err){var t=document.getElementById("msg"); t.textContent=m; t.className="toast"+(err?" err":""); t.hidden=false; clearTimeout(t._h); t._h=setTimeout(function(){t.hidden=true},err?7000:4000)}

// imagem: reduz para 1600px e converte para WEBP antes de enviar (página mais leve)
function shrink(file){return new Promise(function(res){
  if(!/^image\/(jpeg|png|webp)$/.test(file.type)) return res(file);
  var img=new Image(); img.onload=function(){var k=Math.min(1,1600/Math.max(img.width,img.height)),c=document.createElement("canvas"); c.width=Math.round(img.width*k); c.height=Math.round(img.height*k); c.getContext("2d").drawImage(img,0,0,c.width,c.height); c.toBlob(function(b){res(b?new File([b],file.name.replace(/\.\w+$/,"")+".webp",{type:"image/webp"}):file)},"image/webp",0.82)}; img.onerror=function(){res(file)}; img.src=URL.createObjectURL(file);
})}
function upload(file,cb){
  toast("Enviando imagem…");
  shrink(file).then(function(f2){var fd=new FormData(); fd.append("arquivo",f2); return fetch("/admin/api/imagem",{method:"POST",body:fd})}).then(function(r){return r.json()}).then(function(j){if(j.erro) return toast(j.erro,true); toast("Imagem enviada."); cb(j.url)}).catch(function(){toast("Não deu para enviar a imagem. Confira a internet e tente de novo.",true)});
}
function pick(cb){var i=document.createElement("input"); i.type="file"; i.accept="image/*"; i.onchange=function(){if(i.files[0]) upload(i.files[0],cb)}; i.click()}
document.getElementById("coverFile").onchange=function(e){if(e.target.files[0]) upload(e.target.files[0],function(u){$("cover").value=u; run(); if(!$("cover_alt").value) $("cover_alt").focus()})};

var tabs=document.querySelectorAll(".tab"), prev=document.getElementById("preview");
tabs.forEach(function(t){t.onclick=function(){tabs.forEach(function(x){x.classList.toggle("is-on",x===t)}); var p=t.dataset.tab==="preview"; prev.hidden=!p; body.hidden=p; document.querySelector(".toolbar").hidden=p; if(p) prev.innerHTML=window.marked?marked.parse(body.value):"<p>Prévia indisponível.</p>"}});

function run(){
  if(!slugTouched) $("slug").value=slugify($("title").value);
  var c=$("cover").value; var im=document.getElementById("coverImg"); if(c){im.src=c; im.hidden=false} else im.hidden=true;
  render(analyze()); suggestLinks();
}
$("slug").addEventListener("input",function(){slugTouched=true});
f.addEventListener("input",run); f.addEventListener("change",run);

var dirty=false; f.addEventListener("input",function(){dirty=true});
window.addEventListener("beforeunload",function(e){if(dirty){e.preventDefault();e.returnValue=""}});

document.querySelectorAll("[data-save]").forEach(function(btn){btn.onclick=function(){
  var st=btn.dataset.save; $("status").value=st;
  var a=analyze();
  if(st==="published" && a.sc<55 && !confirm("A nota de SEO está em "+a.sc+". Publicar mesmo assim?")) return;
  var data={}; Array.prototype.forEach.call(f.elements,function(el){if(el.name && el.name!=="body") data[el.name]=el.value});
  data.slug=$("slug").value||slugify(data.title);
  document.querySelectorAll("[data-save]").forEach(function(b){b.disabled=true});
  toast("Salvando…");
  fetch("/admin/api/salvar",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({original:B.original,data:data,body:body.value})})
   .then(function(r){return r.json()}).then(function(j){
     document.querySelectorAll("[data-save]").forEach(function(b){b.disabled=false});
     if(j.erro) return toast(j.erro,true);
     dirty=false;
     toast(j.status==="published"?"Publicado. Aparece no site em até 1 minuto.":"Rascunho salvo. Ele não aparece no site.");
     if(B.original!==j.slug){ setTimeout(function(){location.href="/admin/editar/"+j.slug},900) }
   }).catch(function(){document.querySelectorAll("[data-save]").forEach(function(b){b.disabled=false}); toast("Não deu para salvar. Confira a internet e tente de novo.",true)});
}});
var del=document.getElementById("del");
if(del) del.onclick=function(){ if(!confirm("Excluir este post? Ele sai do site e não dá para desfazer pelo painel.")) return;
  fetch("/admin/api/excluir",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({slug:B.original})}).then(function(r){return r.json()}).then(function(j){if(j.erro) return toast(j.erro,true); dirty=false; location.href="/admin"})};

run();
})();
`;
