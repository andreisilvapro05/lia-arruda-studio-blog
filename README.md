# Lia Arruda Studio · site + blog na Cloudflare

Projeto de estudo: landing page de uma fotógrafa fictícia com um blog completo, hospedado na Cloudflare (Workers + banco D1).

**Site no ar:** https://lia-arruda-studio.fysilabdigital.workers.dev
**Blog:** https://lia-arruda-studio.fysilabdigital.workers.dev/blog

## O que o blog tem

| Página | Endereço |
|---|---|
| Lista de artigos (com destaque e paginação) | `/blog` |
| Categoria | `/blog/categoria/marca-pessoal` |
| Tag | `/blog/tag/pose` |
| Busca | `/blog/busca?q=roupa` |
| Post | `/blog/o-que-vestir-no-ensaio-de-marca-pessoal` |
| Autora | `/blog/autor/lia-arruda` |
| Feed RSS | `/blog/feed.xml` |
| Sitemap (gerado sozinho) | `/sitemap.xml` |

No post há breadcrumb, categoria, data de publicação e de atualização, tempo de leitura, sumário, tags, botões de compartilhar, caixa da autora, artigo anterior e próximo, "Leia também", perguntas frequentes e um bloco de material gratuito. A barra lateral traz busca, categorias com contagem, últimos artigos, tags e um CTA.

## SEO que vem pronto

- HTML gerado no servidor: o Google lê o texto sem precisar rodar JavaScript.
- Title e meta description próprios em cada página. O post aceita `seo_title` e `seo_description` separados do título.
- `canonical` em todas as páginas e `rel=prev/next` na paginação.
- Dados estruturados: `BlogPosting`, `BreadcrumbList`, `FAQPage` (quando o post tem a seção "Perguntas frequentes" com `h3` terminando em `?`), `Blog`/`CollectionPage` e `ProfilePage`.
- Open Graph e `article:published_time`/`modified_time`/`tag`.
- Busca e 404 com `noindex, follow`. Tags com menos de 2 posts ficam fora do sitemap.
- Um `h1` por página, imagens com `alt` descritivo, `width`/`height` e `loading="lazy"` abaixo da dobra.

## Estrutura

```
db/schema.sql     tabelas: authors, categories, tags, posts, post_tags
db/seed.sql       6 artigos de exemplo
src/worker.js     rotas do blog, sitemap e feed
public/           site estático (index.html, CSS, fontes, imagens)
wrangler.jsonc    configuração da Cloudflare
```

O Worker só responde `/blog/*` e `/sitemap.xml`. O resto vem direto da pasta `public`.

## Como rodar na sua conta

```bash
npm i -g wrangler          # ou use npx wrangler@4
wrangler login
wrangler d1 create meu-blog                         # copie o database_id para o wrangler.jsonc
wrangler d1 execute meu-blog --local --file db/schema.sql
wrangler d1 execute meu-blog --local --file db/seed.sql
wrangler dev                                        # http://localhost:8787/blog
```

Para publicar, rode os dois `execute` com `--remote` no lugar de `--local` e depois `wrangler deploy`. Troque também o `name` no `wrangler.jsonc`.

## Como publicar um artigo novo (por enquanto, via SQL)

```bash
wrangler d1 execute meu-blog --remote --command "INSERT INTO posts (slug,title,excerpt,content_html,cover,cover_alt,category_id,author_id,published_at,updated_at) VALUES ('meu-post','Título','Resumo','<p>Texto</p><h2>Seção</h2><p>...</p>','/assets/img/foto-1000.webp','Descrição da foto',1,1,'2026-12-01 09:00:00','2026-12-01 09:00:00')"
```

O próximo passo do projeto é um painel em `/admin` com login por e-mail e senha, para o cliente publicar sem SQL.

Conteúdo, nomes e contatos são fictícios.
