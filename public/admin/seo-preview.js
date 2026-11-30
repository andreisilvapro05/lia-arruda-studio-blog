/* Assistente de SEO na prévia do Sveltia CMS.
   Nota = % das 12 regras da skill painel-de-edicao que passam (Ótimo ≥ 80, Pode melhorar ≥ 50, Precisa de atenção < 50).
   Os extras (descrição, FAQ, capa, cara de IA, palavra-chave repetida) aparecem à parte e não mudam a nota. */
(function (root) {
  var norm = function (s) { return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); };
  var slugify = function (s) { return norm(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); };
  var STOP = ["de", "da", "do", "das", "dos", "a", "o", "as", "os", "e", "em", "no", "na", "um", "uma", "para", "por", "com", "que"];
  var AI = ["transformar", "transforme", "jornada", "potencializ", "elevar", "desbloque", "alavanc", "revolucion", "no mundo atual", "cenario competitivo", "solucoes inovadoras", "estrategias personalizadas", "resultados excepcionais", "proximo nivel", "nao e apenas", "mais do que um"];
  var SITE = "lia-arruda-studio.fysilabdigital.workers.dev";

  function plain(md) { return String(md || "").replace(/!\[[^\]]*\]\([^)]*\)/g, " ").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[#>*_`]/g, " "); }
  function words(md) { return plain(md).split(/\s+/).filter(Boolean); }
  function paras(md) { return String(md || "").split(/\n\s*\n/).map(function (p) { return p.trim(); }).filter(function (p) { return p && !/^(#|-|\*|>|!\[|\d+\.|<)/.test(p); }); }
  function heads(md, lv) { var re = lv === 2 ? /^##\s+(.+)$/gm : /^#{2,3}\s+(.+)$/gm, out = [], m; while ((m = re.exec(md))) out.push(m[1]); return out; }
  function count(hay, needle) { if (!needle) return 0; var n = 0, i = 0; hay = norm(hay); while ((i = hay.indexOf(needle, i)) >= 0) { n++; i += needle.length; } return n; }

  function analyze(d, others) {
    others = others || [];
    var md = d.body || "", kw = norm(d.focus_keyword).trim();
    var T = (d.seo_title || d.title || "") + " | Lia Arruda", Tbase = d.seo_title || d.title || "", D = d.seo_description || d.excerpt || "", S = d.slug || slugify(d.title);
    var W = words(md).length, P = paras(md), H = heads(md, 3);
    var kwWords = slugify(d.focus_keyword).split("-").filter(function (w) { return w && STOP.indexOf(w) < 0; });
    var internal = (md.match(/\]\((\/blog\/|https?:\/\/[^)]*fysilabdigital\.workers\.dev)/g) || []).length;
    var external = (md.match(/\]\(https?:\/\/(?![^)]*fysilabdigital\.workers\.dev)/g) || []).length;
    var imgs = (md.match(/!\[([^\]]*)\]\(/g) || []);
    var imgAlt = imgs.filter(function (i) { return !/!\[\s*\]/.test(i); }).length + (d.cover && d.cover_alt ? 1 : 0);
    var times = count(plain(md), kw);
    var longP = P.filter(function (p) { return words(p).length > 120; }).length;
    var noKw = !kw;
    var R = [
      // SEO básico
      { g: "SEO básico", ok: !noKw && norm(T).indexOf(kw) >= 0, t: "Palavra-chave no título do Google", how: noKw ? "Preencha a palavra-chave principal primeiro." : "Coloque “" + d.focus_keyword + "” no título para o Google (ou no título do post).", why: "É o sinal mais forte para o Google entender o assunto." },
      { g: "SEO básico", ok: !noKw && norm(D).indexOf(kw) >= 0, t: "Palavra-chave na descrição", how: "Use a palavra-chave na descrição para o Google (ou no resumo).", why: "O Google destaca em negrito o que a pessoa buscou, e isso atrai o clique." },
      { g: "SEO básico", ok: !noKw && kwWords.every(function (w) { return S.indexOf(w) >= 0; }), t: "Palavra-chave no endereço", how: "Use as palavras principais no endereço. Sugestão: " + (slugify(d.focus_keyword) || "…") + ". Só antes de publicar.", why: "Endereço claro ajuda o Google e quem vê o link." },
      { g: "SEO básico", ok: !noKw && norm(plain(P[0] || "")).indexOf(kw) >= 0, t: "Palavra-chave no começo do texto", how: "Use a palavra-chave no primeiro parágrafo e responda a dúvida ali, logo de cara.", why: "Quem chega pelo Google confirma na hora que está no lugar certo, e o Google pode usar o trecho como destaque." },
      { g: "SEO básico", ok: W >= 600, t: "Tamanho do texto (" + W + " palavras)", how: W >= 600 ? "" : "Escreva pelo menos 600 palavras. Faltam " + (600 - W) + ".", why: "Textos mais completos respondem melhor a dúvida e costumam aparecer mais." },
      // Mais pontos
      { g: "Mais pontos", ok: !noKw && H.some(function (h) { return norm(h).indexOf(kw) >= 0; }), t: "Palavra-chave num intertítulo", how: "Use a palavra-chave (ou uma variação) em um Título 2 ou Título 3.", why: "Os intertítulos mostram ao Google como o texto está organizado." },
      { g: "Mais pontos", ok: !noKw && times >= 3 && times <= 6, t: "Quantas vezes a palavra-chave aparece (" + times + ")", how: times > 6 ? "Aparece demais. Troque algumas por sinônimos." : "Use de 3 a 6 vezes no texto, de forma natural.", why: "Pouco, o Google não liga o texto à busca; demais, parece texto forçado." },
      { g: "Mais pontos", ok: internal >= 1, t: "Link para outro post (" + internal + ")", how: "Coloque pelo menos um link para outro post do blog. Veja as sugestões abaixo.", why: "Leva o leitor a ficar mais no site e ajuda o Google a achar os outros posts." },
      { g: "Mais pontos", ok: external >= 1, t: "Link para uma fonte de fora (" + external + ")", how: "Cite uma fonte confiável de fora (pesquisa, matéria, site oficial) com link.", why: "Mostra que a informação tem base." },
      // Título e leitura
      { g: "Título e leitura", ok: Tbase.length > 0 && T.length >= 40 && T.length <= 60, t: "Tamanho do título do Google (" + T.length + " caracteres, com “| Lia Arruda”)", how: T.length > 60 ? "Passou de 60: o Google corta o fim. Encurte o título para o Google." : "Use de 40 a 60 caracteres no total, contando o “| Lia Arruda” que entra no fim.", why: "Título no tamanho certo aparece inteiro na busca." },
      { g: "Título e leitura", ok: P.length > 0 && longP === 0, t: "Parágrafos curtos", how: longP ? longP + " parágrafo(s) com mais de 120 palavras. Quebre em dois." : "Escreva o texto em parágrafos.", why: "No celular, bloco grande de texto faz a pessoa desistir." },
      { g: "Título e leitura", ok: imgAlt >= 1, t: "Imagem com descrição", how: "Preencha a descrição da imagem de capa ou de uma imagem do texto.", why: "O Google lê essa descrição e ela ajuda quem usa leitor de tela." },
    ];
    var passed = R.filter(function (r) { return r.ok; }).length;
    var score = Math.round(passed / R.length * 100);

    var X = [];
    X.push({ ok: D.length >= 120 && D.length <= 160, t: "Tamanho da descrição (" + D.length + " caracteres)", how: D.length > 160 ? "Passou de 160: o Google corta o fim." : "Use de 120 a 160 caracteres, com o benefício e um detalhe concreto (cidade, prazo, número)." });
    if (/^(nao|nunca|sem)\b/.test(norm(D).trim())) X.push({ ok: false, t: "Descrição começando com negativa", how: "Comece pelo que a pessoa ganha." });
    var faq = /^##\s+perguntas frequentes/im.test(norm(md)) && /^###\s+.+\?\s*$/m.test(md);
    X.push({ ok: faq, t: "Perguntas frequentes", how: "No fim, crie a parte “Perguntas frequentes” (Título 2) com 2 ou 3 perguntas reais de clientes em Título 3." });
    X.push({ ok: !!(d.cover && d.cover_alt), t: "Capa com descrição", how: "Envie a capa e descreva o que aparece nela." });
    var need = Math.max(1, Math.floor(W / 300)), h2 = heads(md, 2).length;
    X.push({ ok: h2 >= need, t: "Intertítulos (" + h2 + ")", how: "Um Título 2 a cada 300 palavras, mais ou menos." });
    X.push({ ok: !!d.updated_at, t: "Data de atualização", how: "Ao revisar o texto, mude a “Última atualização”. Ela aparece no post." });
    var ai = AI.filter(function (w) { return norm(md + " " + d.title + " " + D).indexOf(w) >= 0; });
    X.push({ ok: !ai.length, t: "Texto com cara de IA", how: ai.length ? "Troque por algo concreto: " + ai.map(function (w) { return "“" + w + "”"; }).join(", ") + "." : "" });
    var same = kw && others.filter(function (o) { return o.slug !== S && norm(o.kw) === kw; });
    if (same && same.length) X.push({ ok: false, t: "Palavra-chave já usada", how: "O post “" + same[0].title + "” já mira esta busca. Escolha uma variação para os dois não disputarem a mesma posição." });

    var cat = d.category, tags = (d.tags || []).map(norm);
    var links = others.filter(function (o) { return o.slug !== S && o.status !== "draft" && md.indexOf("/blog/" + o.slug) < 0; })
      .map(function (o) { return { o: o, s: (o.cat === cat ? 2 : 0) + o.tags.filter(function (t) { return tags.indexOf(norm(t)) >= 0; }).length * 2 }; })
      .sort(function (a, b) { return b.s - a.s; }).slice(0, 3).map(function (x) { return x.o; });

    return { score: score, passed: passed, total: R.length, label: score >= 80 ? "Ótimo" : score >= 50 ? "Pode melhorar" : "Precisa de atenção", rules: R, extras: X, T: T, D: D, S: S, words: W, links: links };
  }

  root.LiaSEO = { analyze: analyze, slugify: slugify };
  if (typeof module !== "undefined") module.exports = root.LiaSEO;
  if (typeof CMS === "undefined") return;

  /* ---------- prévia ---------- */
  var OTHERS = [];
  fetch("/admin/posts-index.json", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (j) { OTHERS = j; }).catch(function () {});

  var CSS = [
    "@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap');",
    ":root{--bg:#F4F4F5;--line:#E4E4E7;--ink:#18181B;--ink2:#52525B;--ink3:#8E8E96;--green:#5E9E3A;--yellow:#C99A0A;--red:#E0693D}",
    "body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.55 Inter,system-ui,sans-serif;letter-spacing:-.011em}",
    ".seo{margin:16px;background:#fff;border:1px solid var(--line);border-radius:14px;padding:18px}",
    ".seo__top{display:flex;gap:16px;align-items:center}",
    ".ring{width:72px;height:72px;border-radius:50%;display:grid;place-items:center;flex:none}",
    ".ring b{width:56px;height:56px;border-radius:50%;background:#fff;display:grid;place-items:center;font-size:20px;font-weight:600}",
    ".seo h2{margin:0;font-size:17px;font-weight:600;letter-spacing:-.035em}.muted{color:var(--ink2);margin:2px 0 0}.small{font-size:13px;color:var(--ink3)}",
    ".serp{margin-top:16px;border:1px solid var(--line);border-radius:10px;padding:12px 14px;font-family:Arial,sans-serif}",
    ".serp p{margin:0}.serp .u{font-size:13px;color:#202124}.serp .t{font-size:19px;color:#1a0dab;margin:3px 0;line-height:1.3}.serp .d{font-size:14px;color:#4d5156;line-height:1.55}",
    ".grp{margin:18px 0 8px;font-size:13px;font-weight:600}",
    ".list{list-style:none;margin:0;padding:0;display:grid;gap:8px}",
    ".list li{display:grid;grid-template-columns:20px 1fr;gap:10px;padding:10px 12px;border:1px solid var(--line);border-radius:10px}",
    ".list li.ok{background:#F6FBF2}.list li.no{background:#FFF7F3}",
    ".dot{width:20px;height:20px;border-radius:50%;display:grid;place-items:center;color:#fff;font-size:12px;font-weight:600}",
    ".ok .dot{background:var(--green)}.no .dot{background:var(--red)}",
    ".list b{display:block;font-weight:600}.list span{color:var(--ink2);font-size:14px}.list i{display:block;color:var(--ink3);font-style:normal;font-size:13px;margin-top:2px}",
    ".links a{color:var(--ink);font-weight:500}",
    ".post{margin:16px;background:#fff;border:1px solid var(--line);border-radius:14px;padding:24px;font-size:17px;line-height:1.7}",
    ".post h1{font-size:30px;line-height:1.1;letter-spacing:-.035em;margin:0 0 10px}.post h2{letter-spacing:-.03em;margin:1.4em 0 .4em}",
    ".post img{max-width:100%;border-radius:10px}.post blockquote{border-left:3px solid #B1C8EA;margin:1em 0;padding-left:14px;font-style:italic}",
    ".cover{width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:10px;margin:12px 0}",
  ].join("\n");
  CMS.registerPreviewStyle(CSS, { raw: true, collection: "posts" });

  function val(entry, k) { var v = entry.getIn(["data", k]); return v && v.toJS ? v.toJS() : v; }

  var Preview = createClass({
    render: function () {
      var e = this.props.entry, get = function (k) { return val(e, k); };
      var d = { title: get("title") || "", focus_keyword: get("focus_keyword") || "", excerpt: get("excerpt") || "", body: get("body") || "", cover: get("cover") || "", cover_alt: get("cover_alt") || "", seo_title: get("seo_title") || "", seo_description: get("seo_description") || "", slug: get("slug") || e.get("slug") || "", category: get("category"), tags: get("tags") || [], updated_at: get("updated_at") };
      var a = analyze(d, OTHERS);
      var color = a.score >= 80 ? "var(--green)" : a.score >= 50 ? "var(--yellow)" : "var(--red)";
      var asset = d.cover ? this.props.getAsset(d.cover) : null;
      var groups = {};
      a.rules.forEach(function (r) { (groups[r.g] = groups[r.g] || []).push(r); });
      function item(r, i) {
        return h("li", { key: i, className: r.ok ? "ok" : "no" }, h("span", { className: "dot" }, r.ok ? "✓" : "!"),
          h("div", {}, h("b", {}, r.t), !r.ok && r.how ? h("span", {}, r.how) : null, !r.ok && r.why ? h("i", {}, "Por quê: " + r.why) : null));
      }
      var pending = a.rules.filter(function (r) { return !r.ok; });
      return h("div", {},
        h("section", { className: "seo" },
          h("div", { className: "seo__top" },
            h("div", { className: "ring", style: { background: "conic-gradient(" + color + " " + a.score + "%, #E4E4E7 0)" } }, h("b", {}, a.score)),
            h("div", {}, h("h2", {}, "Assistente de SEO: " + a.label), h("p", { className: "muted" }, a.passed + " de " + a.total + " regras certas." + (pending.length ? " Comece por: " + pending[0].t.replace(/ \(.*\)$/, "") + "." : " O post está pronto para o Google.")), h("p", { className: "small" }, a.words + " palavras · " + Math.max(1, Math.round(a.words / 200)) + " min de leitura"))),
          h("div", { className: "serp", "aria-label": "Como aparece no Google" },
            h("p", { className: "u" }, SITE + " › blog › " + (a.S || "endereco-do-post")),
            h("p", { className: "t" }, a.T.length > 60 ? a.T.slice(0, 58) + "…" : a.T),
            h("p", { className: "d" }, a.D.length > 160 ? a.D.slice(0, 157) + "…" : a.D || "A descrição aparece aqui. Preencha a descrição para o Google ou o resumo.")),
          Object.keys(groups).map(function (g) { return h("div", { key: g }, h("p", { className: "grp" }, g), h("ul", { className: "list" }, groups[g].map(item))); }),
          h("p", { className: "grp" }, "Extras (não mudam a nota)"),
          h("ul", { className: "list" }, a.extras.map(function (r, i) { return item(r, "x" + i); })),
          a.links.length ? h("div", { className: "links" }, h("p", { className: "grp" }, "Posts para linkar no texto"),
            h("ul", { className: "list" }, a.links.map(function (o) { return h("li", { key: o.slug, className: "ok" }, h("span", { className: "dot", style: { background: "#4C78D8" } }, "↗"), h("div", {}, h("b", {}, o.title), h("span", {}, "Copie no texto: [" + o.title + "](/blog/" + o.slug + ")"))); }))) : null),
        h("article", { className: "post" },
          h("h1", {}, d.title || "Título do post"),
          d.excerpt ? h("p", { className: "muted" }, d.excerpt) : null,
          asset ? h("img", { className: "cover", src: asset.toString(), alt: d.cover_alt }) : null,
          this.props.widgetFor("body")));
    },
  });
  CMS.registerPreviewTemplate("posts", Preview);
})(typeof window !== "undefined" ? window : globalThis);
