# Lia Arruda Studio · site + blog na Cloudflare

Projeto de estudo: landing page de uma fotógrafa fictícia com um blog completo, hospedado na Cloudflare (Workers), com o conteúdo em arquivos no GitHub e painel de edição em `/admin`.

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

## Painel do blog (CMS, sem banco de dados)

Endereço: `/admin` (Sveltia CMS, em português).

- Os posts são arquivos Markdown em `content/posts/*.md`. Categorias e autores ficam em `content/categorias.json` e `content/autores.json`. Imagens enviadas pelo painel vão para `public/assets/img/blog`, já reduzidas e em WEBP.
- Ao salvar, o painel faz um commit neste repositório. A Cloudflare refaz o site sozinha (Workers Builds), e o post aparece em cerca de 1 minuto.
- **Assistente de SEO na prévia** (`public/admin/seo-preview.js`): nota de 0 a 100 com as 12 regras da skill `painel-de-edicao`, prévia de como o post aparece no Google, extras (descrição, perguntas frequentes, capa, texto com cara de IA, palavra-chave repetida) e sugestões de posts para linkar.

### Como entrar

Login por **usuário e senha, sem conta no GitHub**, pelo [Sveltia CMS Additions](https://sveltiacms.app/en/docs/additions), um Worker separado na Cloudflare (`lia-arruda-painel-login`, plano grátis). O `config.yml` aponta para ele com `auth_type: additions` e `base_url`.

1. Primeira vez: em `/admin`, clique em "Usar Segredo de Administrador" e cole o `ADMIN_SECRET` do Worker. O assistente cria a conta de administrador e um app do GitHub; instale o app **só neste repositório**.
2. Em Administração > Usuários, crie o usuário do cliente (papel Editor). O painel mostra uma senha temporária; o cliente troca no primeiro acesso.

### Publicação automática

Na Cloudflare: Workers & Pages > lia-arruda-studio > Settings > Build > Connect, escolha este repositório e o branch `main`. O comando de deploy é o padrão (`npx wrangler deploy`), e ele já roda `npm run build`, que transforma os posts em JSON.

## Estrutura

```
content/          posts em Markdown, categorias e autores (o que o painel edita)
scripts/          build-content.mjs: Markdown -> JSON antes de cada deploy
public/admin/     painel (Sveltia CMS) + assistente de SEO
src/worker.js     rotas do blog, sitemap e feed
extras/           painel próprio com login por e-mail e senha (próxima etapa)
public/           site estático (index.html, CSS, fontes, imagens)
wrangler.jsonc    configuração da Cloudflare
```

O Worker só responde `/blog/*` e `/sitemap.xml`. O resto vem direto da pasta `public`.

## Como rodar na sua conta

```bash
npm install
npm run dev        # gera o JSON dos posts e abre http://localhost:8787/blog
npx wrangler deploy
```

Para publicar um post sem o painel, crie um arquivo em `content/posts/` copiando o formato de um existente.

Conteúdo, nomes e contatos são fictícios.
