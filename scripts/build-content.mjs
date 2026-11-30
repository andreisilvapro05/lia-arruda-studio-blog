// Lê content/ (Markdown + JSON salvos pelo CMS no GitHub) e gera:
//  - src/generated/content.json  -> usado pelo Worker para montar o blog
//  - public/admin/posts-index.json -> usado pelo assistente de SEO do painel (links internos, palavra-chave repetida)
// Roda sozinho antes de cada deploy (wrangler.jsonc > build.command).

import { readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { parse as parseYaml } from "yaml";
import { marked } from "marked";

const slugify = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const dt = (v) => {
  if (!v) return "";
  if (v instanceof Date) return new Date(v.getTime() - 3 * 3600e3).toISOString().slice(0, 19).replace("T", " ");
  const s = String(v).replace("T", " ").replace(/(Z|[+-]\d\d:?\d\d)$/, "");
  return s.length === 16 ? s + ":00" : s.slice(0, 19);
};

const { categorias: cats } = JSON.parse(readFileSync("content/categorias.json", "utf8"));
const { autores: authors } = JSON.parse(readFileSync("content/autores.json", "utf8"));

const posts = readdirSync("content/posts").filter((f) => f.endsWith(".md")).map((file) => {
  const text = readFileSync(`content/posts/${file}`, "utf8");
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  const data = m ? parseYaml(m[1]) || {} : {};
  const body = m ? m[2] : text;
  const cat = cats.find((c) => c.slug === data.category) || cats[0];
  const au = authors.find((a) => a.slug === data.author) || authors[0];
  const published_at = dt(data.published_at) || "2026-01-01 09:00:00";
  return {
    file, slug: slugify(data.slug) || file.replace(/\.md$/, ""), title: data.title || "Sem título", excerpt: data.excerpt || "",
    content_html: marked.parse(body, { gfm: true }), body,
    cover: data.cover || "/assets/img/hero5-1500.webp", cover_alt: data.cover_alt || "",
    cat_slug: cat.slug, cat_name: cat.name, cat_tone: cat.tone || "#D8EBF9",
    author_slug: au.slug, tags: (data.tags || []).map((n) => ({ name: String(n), slug: slugify(n) })),
    seo_title: data.seo_title || "", seo_description: data.seo_description || "", focus_keyword: data.focus_keyword || "",
    status: data.status === "draft" ? "draft" : "published", published_at, updated_at: dt(data.updated_at) || published_at,
  };
}).sort((a, b) => (a.published_at < b.published_at ? 1 : -1));

const dupes = posts.map((p) => p.slug).filter((s, i, arr) => arr.indexOf(s) !== i);
if (dupes.length) { console.error(`Endereço repetido em mais de um post: ${dupes.join(", ")}`); process.exit(1); }

mkdirSync("src/generated", { recursive: true });
writeFileSync("src/generated/content.json", JSON.stringify({ cats, authors, posts }));
writeFileSync("public/admin/posts-index.json", JSON.stringify(posts.map((p) => ({ slug: p.slug, title: p.title, kw: p.focus_keyword, cat: p.cat_slug, tags: p.tags.map((t) => t.name), status: p.status }))));
console.log(`Blog: ${posts.length} posts, ${cats.length} categorias, ${authors.length} autores.`);
