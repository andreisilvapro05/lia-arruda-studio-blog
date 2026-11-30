---
name: blog-karine-sackt
description: Blog da Karine Sackt (Fysi Lab Digital). Criar um blog completo com SEO dentro de um site (Cloudflare Workers + D1, ou adaptar para outro host), seguindo as normas da Karine/Fysi. Use quando pedirem "criar um blog", "adicionar blog no site", "página de artigos", "página de categorias", "busca do blog", "post com últimos artigos e tags", "blog com SEO", ou quando um site de cliente precisar de blog. Depois do blog no ar, a skill conduz as etapas de finalização, nesta ordem: mapa de calor (Microsoft Clarity), otimização de títulos e descrições, e SEO de negócio local.
---

# Blog Karine Sackt: criação de blog com SEO

Referência pronta (código completo): https://github.com/andreisilvapro05/lia-arruda-studio-blog
Copie a estrutura dela em vez de começar do zero.

## Regras de trabalho

- Execute sem parar para perguntar. Só pergunte o que não dá para desfazer ou muda o escopo: o domínio final, a conta do GitHub e se o blog substitui um projeto já publicado.
- Nunca publique por cima de outro projeto. Antes de `wrangler deploy`, confira o `name` do `wrangler.jsonc` da pasta atual. Nunca rode o wrangler na pasta home, que pode ter o `wrangler.jsonc` de outro site.
- O blog segue o visual do site: os mesmos tokens de cor, as mesmas fontes, o mesmo cabeçalho e rodapé. Combine com a skill `landing-sem-cara-de-ia` para a copy dos posts e o visual.
- Teste local (`wrangler dev`) e tire print no desktop (1366) e no celular (390) antes de publicar. Confira se nada vaza na lateral (`scrollWidth === innerWidth`).

## 1. Arquitetura

**Padrão atual (sem banco):** posts em Markdown no GitHub (`content/posts`), painel Sveltia CMS em `/admin` e Workers Builds publicando a cada commit. `scripts/build-content.mjs` gera o JSON que o Worker lê. Use banco (D1) só se o cliente precisar de algo que arquivo não resolve.

**Painel com assistente de SEO:** `public/admin/seo-preview.js` registra uma prévia (`CMS.registerPreviewTemplate`, React 19 via `h`/`createClass`) com nota de 0 a 100 pelas 12 regras da skill `painel-de-edicao` (Ótimo ≥ 80, Pode melhorar ≥ 50, Precisa de atenção < 50), cada uma com "como fazer" e "por quê" em português simples, mais prévia do Google, extras que não mudam a nota e posts sugeridos para linkar. O tamanho do título conta o sufixo da marca que vai para o `<title>`. Visual do painel no padrão Fysi (cinza `#F4F4F5`, Inter, cards brancos).

**Versão anterior (referência):**

- **Cloudflare Workers + D1** (padrão): o Worker gera o HTML no servidor e só responde `/blog`, `/blog/*` e `/sitemap.xml` (`run_worker_first`). O resto do site sai da pasta `public` como arquivo estático.
- Tabelas: `authors`, `categories` (com `tone` = cor da etiqueta), `tags`, `posts` (com `seo_title`, `seo_description`, `status`, `featured`, `published_at`, `updated_at`) e `post_tags`.
- O banco já fica pronto para um painel `/admin` depois.
- Imagens do blog precisam estar na pasta publicada. A pasta de deploy costuma ter só as fotos da home: copie as capas e as versões menores (600/800) que os cards usam.

## 2. Páginas obrigatórias

| Página | Rota | O que precisa ter |
|---|---|---|
| Lista | `/blog`, `/blog/pagina/N` | h1, texto de apoio, filtro de categorias em pílula, busca, post em destaque (o mais recente), grade de cards, barra lateral, paginação |
| Categoria | `/blog/categoria/slug` | h1 com o nome, descrição própria, mesma grade |
| Tag | `/blog/tag/slug` | igual à categoria |
| Busca | `/blog/busca?q=` | contagem de resultados (`role="status"`), mensagem útil quando vazio, `noindex, follow` |
| Post | `/blog/slug` | ver abaixo |
| Autor | `/blog/autor/slug` | foto, cargo, biografia, artigos |
| 404 | qualquer rota inválida | status 404 de verdade, busca e últimos artigos |
| Feed | `/blog/feed.xml` | RSS 2.0 |
| Sitemap | `/sitemap.xml` | gerado do banco, com `lastmod` |

**Lista em grade, não em lista:** sem post em destaque gigante. Todos os posts entram direto na grade, 3 por linha com a lateral (4 a partir de 1440px, 2 no tablet, 1 no celular), 12 por página, e o cabeçalho da lista é compacto (h1 de até cerca de 60px) para os posts aparecerem na primeira tela. A busca aparece uma vez só: no topo da lista, não repetida na lateral.

**Card de post:** miniatura 4:3 (nunca vertical grande), categoria em pílula **sobre a foto** no canto superior esquerdo, título, resumo cortado em 3 linhas, etiqueta da categoria colorida, título (h2 na lista, h3 em "Leia também"), resumo, data por extenso, tempo de leitura e o link "Ler o artigo".

**Post:** breadcrumb, etiqueta da categoria, h1, linha de apoio, autor com foto, data de publicação e de atualização (só quando forem diferentes), tempo de leitura, capa, sumário (quando há 3 ou mais h2), texto, perguntas frequentes, tags, compartilhar (WhatsApp, LinkedIn, Pinterest, copiar link), caixa do autor, artigo anterior e próximo, bloco de material gratuito, "Leia também" (mesma categoria primeiro).

**Barra lateral:** busca, categorias com contagem, 3 últimos artigos com miniatura, tags e um CTA na cor de destaque.

**Material gratuito (captação de contato):** bloco escuro na lista e no fim do post. A oferta precisa ser concreta, por exemplo "Checklist do ensaio", e o botão diz o que acontece ("Quero o checklist", e a entrega é pelo WhatsApp).

Referência de mercado conferida: escoladeseo.com/blog. Ela tem material gratuito, perguntas frequentes no post e "Leia mais". O nosso padrão cobre isso e acrescenta sumário, relacionados, tags e barra lateral.

## 2.1 CTAs ao longo do conteúdo (obrigatório)

Um post nunca termina só com o texto. Os CTAs entram no próprio HTML gerado, sem depender de quem escreve o post:

| Onde | Como | Cor |
|---|---|---|
| Meio do texto | antes do 3º h2 (ou depois do 1º parágrafo, se o post tiver menos de 3 h2) | bloco na cor clara da marca |
| Fim do texto | antes de "Perguntas frequentes" (ou no fim, se não houver FAQ) | bloco na cor de destaque |
| Barra lateral | o cartão de dúvida do site ("Ainda ficou alguma dúvida?"): fundo escuro, rabisco azul, foto redonda da pessoa, "oi!" manuscrito, etiqueta "responde em minutos", título sem serifa e serifada itálica, botão pílula com círculo e seta diagonal para o WhatsApp | escuro da marca |
| Depois do post | bloco escuro de material gratuito | cor escura |

Regras:
- O CTA do meio conversa com o assunto do post ("Quer que eu monte essa parte com você?"). O do fim pede a ação principal com um detalhe concreto: prazo, vagas, datas.
- O texto do botão diz o que acontece: "Marcar a conversa", "Ver datas no WhatsApp", "Quero o checklist". Nunca "Saiba mais".
- No máximo 2 CTAs dentro do texto. Mais que isso vira anúncio e atrapalha a leitura.
- Use `<aside>` com `aria-label` para o Google entender que o bloco não faz parte do artigo.
- O CTA usa o mesmo botão do site (pílula com círculo e seta).
- **Reaproveite os componentes de CTA que o site já tem** (mesmo HTML e as mesmas classes do `style.css`) e só ajuste a escala para a coluna. Uma caixa simples amarela com título e botão foi reprovada: parece genérica perto do resto do site.
- Na lateral estreita (cerca de 280px): botão com `white-space: nowrap` e etiqueta sem encostar no "oi!". Confira no print.

## 2.2 Experiência de leitura (UX)

- **Barra de progresso** de 4px no topo, na cor dos botões, só na página do post. Atualize pelo scroll com `passive: true`.
- **Botão fixo no celular** (até 1000px), no mesmo padrão do dock do site: só aparece depois que o topo do post sai da tela e some quando o bloco de material gratuito entra, para não aparecerem dois CTAs juntos. Quando estiver escondido, use `aria-hidden` e `tabindex=-1`.
- **Topo do post direto:** a capa nunca ocupa a largura toda nem empurra o texto para baixo. No desktop, ela fica ao lado do título (coluna de 280 a 380px, formato 4:5) e o texto começa logo abaixo. No celular, entra antes do título numa faixa 16:9, seguindo a regra da foto primeiro.
- **Cache:** quando mudar o CSS, troque o `?v=N` do link. Se o print continuar antigo, limpe o cache do navegador antes de concluir que deu errado.
- **Sumário** só quando o post tem 3 ou mais h2. Se quiser sumário fixo no desktop, ele vai na lateral, nunca dentro da coluna do texto (ali ele cobre o artigo).
- **Texto:** de 60 a 75 caracteres por linha, corpo de 18 a 19px, entrelinha 1.7, parágrafos de até 4 ou 5 frases e intertítulo a cada 200 a 300 palavras.
- **Área de toque:** 44px nos botões, filtros, paginação e compartilhar; pelo menos 36px nas tags, com espaço entre elas.
- **Teclado:** `:focus-visible` com contorno de 2px na cor dos botões, link "Pular para o conteúdo" e o botão de busca com `aria-label`.
- **Contraste:** 4.5:1 no texto. Texto de apoio em `--muted`, nunca num cinza mais claro.
- **Movimento:** respeite `prefers-reduced-motion`. Zoom de 3% na imagem do card no hover, e nada além disso.
- **Velocidade:** imagem principal em menos de 2,5 s (LCP). Use `preload` com `fetchpriority="high"` na capa, carregue no card a versão de 600px e não na de 1000, e use fontes WOFF2 com `font-display: swap`.
- **Busca:** campo com `required minlength="2"`, contagem de resultados e sugestão de termos quando não achar nada.
- **404** com status real, busca e últimos artigos.

## 2.3 Diretrizes visuais da Karine (valem para o blog)

- **Respeite a grade:** uma largura única de conteúdo (`--wrap: 1240px`) para todas as seções do blog: topo da lista, grade, lateral, material gratuito, "Leia também" e paginação. Faixas de fundo podem ir de ponta a ponta, mas o conteúdo dentro delas começa e termina nas mesmas margens. Use `padding-inline: max(var(--g), calc((100% - var(--wrap)) / 2))`. Confira medindo o `left` e o `right` de cada seção com JS em 1366 e 1600px.
- **Post em duas colunas desde o topo:** caminho de navegação, categoria, título, linha de apoio, autor (foto, nome e cargo) à esquerda com data, atualização e tempo de leitura à direita (com ícones), e a capa 16:9 com cantos de 16px, tudo dentro da coluna do texto, com a lateral ao lado desde a primeira tela. O texto e a lateral ficam próximos, sem vão no meio.
- **3 por linha:** lista e "Leia também" com 3 cards por linha no desktop, em qualquer largura de tela (nunca 4, nunca 2).

- Mesmas fontes, tokens de cor, cabeçalho e rodapé do site. O blog não pode parecer um tema à parte.
- **Celular: a foto vem antes do texto** nos blocos de foto com texto.
- Cada categoria tem uma cor (`tone`) usada na etiqueta. A cor de ação aparece só nos botões, e os CTAs dentro do texto usam as cores de bloco da marca (azul no meio, manteiga no fim).
- Etiquetas e filtros em pílula, botão em pílula com círculo e seta (o mesmo do site), sem emoji de seta em link.
- Títulos na serifada com tracking negativo e corpo na sem serifa.
- Se o blog tiver carrossel (posts relacionados, por exemplo), ele roda sozinho no celular e dá para arrastar com o dedo e com o mouse, pausando no toque.
- Foto de capa precisa combinar com o tema do post e com o tratamento das outras. Nada de banco de imagens óbvio, e nenhuma capa repetida.

## 2.4 O que costuma dar errado (revisar sempre)

- Texto alternativo escrito sem abrir a foto, descrevendo algo que não está nela.
- Pasta de deploy sem as imagens do blog (só tinha as fotos da home), o que dá erro 404 nas capas.
- Consulta SQL montada com `LIMIT` duas vezes ou comentário `--`, o que quebra o número de parâmetros no D1.
- Sumário ou elemento fixo cobrindo o texto.
- Miniatura vertical grande ou só 2 posts por linha na lista (a Karine reprovou: mostra pouco conteúdo).
- Capa gigante em largura total no topo do post (a Karine reprovou: deixa a leitura pouco direta).
- Mais de 2 CTAs dentro do texto, ou CTA fixo aparecendo junto do bloco final.
- Número inventado no CTA ("6 datas abertas") que ninguém atualiza. Use dado real ou tire.
- Página de tag com 1 post indexada (conteúdo fino).
- Canonical apontando para um domínio diferente do que está no ar.
- Post muito curto (menos de 1 minuto de leitura) com sumário e FAQ: parece enchimento.

## 3. Normas de SEO (checar em todas as páginas)

- HTML gerado no servidor. Nada de conteúdo que só aparece com JavaScript.
- `title` com até cerca de 60 caracteres e `meta description` de 120 a 160, únicos por página. O post usa `seo_title`/`seo_description` quando existirem. Página 2 ou mais leva "(página N)" no title.
- `canonical` absoluto em todas as páginas. O `rel=prev/next` da paginação é ignorado pelo Google: mantenha-o, mas cada página 2, 3 etc. precisa ter canonical próprio (nunca apontando para a página 1). A busca aponta para `/blog/busca`, sem o `q`.
- `robots`: `index, follow, max-image-preview:large`. Busca, 404 e tags com menos de 2 posts ficam com `noindex, follow` ou fora do sitemap.
- Um h1 por página e h2/h3 em ordem. Os h2 do post ganham `id` para o sumário.
- JSON-LD: `BlogPosting` (headline, description, image, datePublished, dateModified, author Person com url, publisher com logo, mainEntityOfPage, articleSection, keywords, wordCount), `BreadcrumbList`, `FAQPage` (gerado dos h3 com pergunta dentro da seção "Perguntas frequentes"; desde 7/5/2026 o Google não mostra mais o resultado especial de FAQ, mas a marcação continua válida e ajuda a entender a página, e a pergunta precisa estar visível no texto), `Blog`/`CollectionPage` nas listas e `ProfilePage` no autor.
- Open Graph completo, `og:type=article`, `article:published_time`, `modified_time`, `section` e `tag`.
- `<link rel="alternate" type="application/rss+xml">` no head.
- Imagens: `alt` que descreve **o que aparece de verdade na foto** (abra a imagem antes de escrever), `width`/`height`, `fetchpriority="high"` na capa e `loading="lazy"` no resto.
- Links internos no texto entre posts relacionados (2 a 3 por post), com texto do link descritivo e nunca "clique aqui".
- Imagem do Open Graph com pelo menos 1200px de largura.
- Slug curto, sem data e sem acento. Se o slug mudar, crie um redirecionamento 301 do endereço antigo.
- Post agendado: `published_at` no futuro fica fora da lista, do sitemap e do feed até a data chegar.
- `robots.txt` com a linha `Sitemap:` apontando para o domínio publicado.
- Se o site existe em dois domínios, defina um principal e use os canonicals de forma consistente.

## 4. Conteúdo dos posts

- Escreva na voz da marca, com a regra da skill `landing-sem-cara-de-ia`: números tortos, nomes próprios, uma opinião, nada de "transformar/jornada/não é apenas".
- Cada post tem uma busca principal, que entra no title, no h1, no primeiro parágrafo e num h2.
- Seção "Perguntas frequentes" com 2 ou 3 h3 em forma de pergunta, cada um seguido de um parágrafo de resposta (é dela que sai o FAQPage).
- Mínimo de 3 categorias e 6 posts para a lista não parecer vazia.
- No SQL, evite apóstrofos ou escape com aspas duplicadas (`''`).

## 5. Publicar e versionar

1. `wrangler d1 create`, depois `execute --remote` com o schema e o seed, depois `wrangler deploy`.
2. Confira com curl: todas as rotas com 200, rota inválida com 404, canonical, robots da busca e JSON-LD do post.
3. Acrescente o link "Blog" no menu e no rodapé do site.
4. GitHub: `.gitignore` com `.wrangler/`, `node_modules/` e prints. Escreva um README para alunos (rotas, SEO incluído, como rodar e como publicar). Crie com `gh repo create NOME --public --source . --push`. Antes, confira em qual conta o `gh` está logado (`gh auth status`) e avise se não for a conta esperada.

## 6. Depois do blog no ar: finalização (nesta ordem)

### 6.1 Mapa de calor: Microsoft Clarity
- Conta da Fysi Lab Digital, um projeto por cliente, setor Serviços B2C.
- Instale o script no `<head>` do layout do Worker **e** no `index.html`, para cobrir o site e o blog. Use o mesmo ID nos dois, nunca dois projetos na mesma página.
- Adicione o e-mail do cliente em Configurações > Equipe > Adicionar membro (função Membro) e confira que aparece como Pendente.
- Em projeto de estudo, só instale se a Karine pedir.

### 6.2 Otimizar títulos e descrições
- Liste title, description e h1 de todas as URLs do sitemap (curl + grep).
- Uma busca principal por página, sem duas páginas disputando a mesma busca.
- Title até cerca de 60 caracteres, com a busca no começo e a marca no fim. Description de 120 a 160 caracteres, com o benefício e um detalhe concreto (cidade, prazo, número). Nunca comece com negativa.
- Atualize `seo_title`/`seo_description` no D1 com `wrangler d1 execute --remote --command "UPDATE posts SET ..."`. Não precisa de deploy.

### 6.3 SEO de negócio local
- JSON-LD `LocalBusiness` (ou o subtipo certo) na home, com nome, endereço completo, `geo`, telefone, horário, `priceRange`, `sameAs` (redes) e `areaServed`.
- O NAP (nome, endereço, telefone) tem que ser igual no rodapé, no schema e no Perfil da Empresa no Google.
- Cidade e bairro no title da home e em pelo menos um h2. Posts com recorte local quando fizer sentido ("ensaio fotográfico na Vila Madalena").
- Link para o Google Maps no rodapé, sem emoji de seta.
- Search Console: verificar o domínio, enviar o `/sitemap.xml` e pedir indexação do `/blog` e do post mais novo.

## Checklist final

1. Todas as rotas da tabela respondem 200, e uma rota inválida responde 404?
2. Cada página tem title, description e canonical únicos?
3. Busca e 404 estão com `noindex`?
4. O post tem BlogPosting, BreadcrumbList e (se houver) FAQPage válidos?
5. O sitemap lista home, blog, posts e categorias com `lastmod`?
6. Barra de progresso, botão fixo no celular, foco visível e áreas de toque de 44px?
7. Tem CTA no meio e no fim do texto, além da lateral e do material gratuito?
8. Os alts descrevem a foto de verdade? Nenhuma capa repetida entre posts?
9. Funciona no celular sem rolagem lateral?
10. O link "Blog" está no menu e no rodapé do site?
11. O repositório tem README e `.gitignore`, sem segredos?
12. Clarity, títulos e negócio local foram feitos ou estão listados como próximo passo?

## Fontes da pesquisa (nov/2026)

- Google Search Central, dados estruturados de FAQ: https://developers.google.com/search/docs/appearance/structured-data/faqpage
- Fim do resultado especial de FAQ: https://www.seroundtable.com/google-drops-faq-rich-results-41298.html
- UX de leitura (barra de progresso, sumário): https://pravinkumar.co/blog/webflow-blog-post-layout-readability-2026 e https://www.siegemedia.com/creation/unique-blog-design
- Referência de mercado: https://escoladeseo.com/blog/
