-- Conteúdo inicial do blog (fictício, para estudo)

INSERT INTO authors (id, slug, name, role, bio, avatar) VALUES
(1, 'lia-arruda', 'Lia Arruda', 'Fotógrafa de retrato editorial',
 'Fotografou 9 anos para revistas de moda antes de abrir o estúdio na Vila Madalena, em 2019. Desde então fez mais de 640 ensaios de marca pessoal, quase todos com pauta escrita antes do set.',
 '/assets/img/lia-retrato-500.webp');

INSERT INTO categories (id, slug, name, description, tone) VALUES
(1, 'marca-pessoal', 'Marca pessoal', 'Como usar o retrato para vender o seu trabalho: LinkedIn, site, palestra e imprensa.', '#B1C8EA'),
(2, 'preparacao', 'Preparação para o ensaio', 'Roupa, cabelo, o que levar e o que fazer na semana antes do set.', '#D7D4B1'),
(3, 'bastidores', 'Bastidores', 'Como o estúdio trabalha: pauta, set, edição e entrega, sem segredo.', '#D9BBA9');

INSERT INTO tags (id, slug, name) VALUES
(1, 'roupa', 'Roupa'),
(2, 'linkedin', 'LinkedIn'),
(3, 'pose', 'Pose'),
(4, 'pauta', 'Pauta'),
(5, 'edicao', 'Edição'),
(6, 'estudo-de-caso', 'Estudo de caso'),
(7, 'retrato-corporativo', 'Retrato corporativo'),
(8, 'metodo', 'Método');

INSERT INTO posts (id, slug, title, excerpt, content_html, cover, cover_alt, category_id, author_id, seo_title, seo_description, status, featured, published_at, updated_at) VALUES
(1, 'o-que-vestir-no-ensaio-de-marca-pessoal',
 'O que vestir no ensaio de marca pessoal: a regra das três trocas',
 'Três trocas resolvem 90% dos ensaios. Uma que você usa no trabalho, uma um grau acima e uma que só você usaria. Explico como escolher cada uma.',
 '<p>Em quase todo pré-ensaio a pergunta é a mesma: quantas roupas eu levo? A resposta que dou há seis anos é três. Não sete, não uma mala. Três trocas pensadas, e uma reserva no carro.</p>
<h2>Troca 1: a roupa de terça-feira</h2>
<p>É o que você veste num dia comum de trabalho, numa versão bem passada. Essa foto vai para o LinkedIn e para o site, então precisa parecer você numa reunião, não você num casamento.</p>
<h2>Troca 2: um grau acima</h2>
<p>A mesma linguagem, mais arrumada. Se a troca 1 é camisa, aqui entra um blazer de alfaiataria ou uma malha de textura forte. É a foto de palestra, de matéria, de capa de proposta.</p>
<h2>Troca 3: a que só você usaria</h2>
<p>A peça que as pessoas associam a você. O lenço, a jaqueta da cor que você sempre usa, o anel herdado. Essa troca é a que gera as fotos que você posta no Instagram sem legenda.</p>
<blockquote>Se uma peça precisa de alfinete nas costas para ficar boa, ela fica para a reserva.</blockquote>
<h2>O que evitar</h2>
<ul><li>Estampa miúda, que vibra na câmera.</li><li>Logo grande de marca, que vira o assunto da foto.</li><li>Roupa nova sem lavar, que marca dobra de vitrine.</li><li>Branco puro com fundo claro: some o contorno.</li></ul>
<p>Na pauta, a gente decide as três trocas juntas por chamada de vídeo, com as peças na sua frente. Leva 20 minutos e evita a cena mais comum do estúdio: a pessoa trocando de roupa seis vezes e saindo com a primeira.</p>
<h2>Perguntas frequentes</h2>
<h3>Posso levar mais de três trocas?</h3>
<p>Pode levar até cinco peças para decidirmos no dia, mas fotografamos três. Mais trocas tiram tempo de foto.</p>
<h3>O estúdio tem camarim?</h3>
<p>Tem camarim com espelho, arara e passadeira a vapor. Leve as roupas em cabide.</p>
<h3>Preciso de maquiagem profissional?</h3>
<p>Não é obrigatório. Se quiser, indicamos uma maquiadora que atende no estúdio por R$ 280.</p>',
 '/assets/img/p-camila-1000.webp', 'Mulher de cabelo longo com jaqueta de couro preta e jeans, encostada numa parede de tijolos', 2, 1,
 'O que vestir no ensaio de marca pessoal: 3 trocas', 'A regra das três trocas para ensaio de marca pessoal: roupa de trabalho, um grau acima e a peça que é a sua cara. Com o que evitar na câmera.',
 'published', 1, '2026-11-18 09:00:00', '2026-11-24 10:30:00'),

(2, 'por-que-eu-faco-pauta-antes-do-set',
 'Por que eu faço pauta antes de marcar o set',
 'Na revista, nenhum ensaio começava sem pauta. No estúdio também não. O que a gente decide nos 50 minutos de conversa e por que isso encurta o set.',
 '<p>Trabalhei nove anos em redação de moda. Lá, a foto começava numa folha de papel: quem é a pessoa, onde a foto vai sair, o que o leitor precisa entender em três segundos. Trouxe isso para o estúdio sem mudar nada.</p>
<h2>O que entra na pauta</h2>
<ul><li>Onde cada foto vai ser usada, com o formato certo (LinkedIn é quadrado, site costuma ser horizontal, capa de palestra é vertical).</li><li>Três palavras que descrevem como você quer ser lido.</li><li>As três trocas de roupa.</li><li>Uma lista de 12 a 15 fotos obrigatórias.</li></ul>
<h2>O que muda no dia</h2>
<p>Com a lista pronta, o set dura em média 2h10. Sem pauta, os ensaios que eu fazia antes passavam de 3h e entregavam menos fotos usáveis. A diferença não é técnica: é que ninguém fica no set decidindo o que fotografar.</p>
<blockquote>A pauta é o motivo de você não precisar saber posar.</blockquote>
<p>Ela também é o que permite a você revisar antes. Mando o documento por e-mail dois dias depois da conversa e você pode cortar ou trocar qualquer foto da lista até a véspera.</p>',
 '/assets/img/lia-studio-1000.webp', 'Mulher de camisa azul segurando um notebook ao lado de um rebatedor de luz no estúdio', 3, 1,
 NULL, 'Como funciona a pauta antes do ensaio fotográfico: o que decidimos na conversa de 50 minutos e por que o set fica mais curto e mais certeiro.',
 'published', 0, '2026-11-04 09:00:00', '2026-11-04 09:00:00'),

(3, 'foto-para-linkedin-o-que-muda',
 'Foto para LinkedIn: o que muda quando quem olha é recrutador',
 'A foto do LinkedIn aparece com 48 pixels na maioria das telas. Ela precisa funcionar nesse tamanho. Os quatro ajustes que faço em todo retrato para perfil.',
 '<p>Antes de qualquer coisa: a foto de perfil do LinkedIn é vista pequena. No celular, numa lista de candidatos, ela tem menos de um centímetro. Tudo o que é detalhe some.</p>
<h2>1. Rosto ocupando 60% do quadro</h2>
<p>Corte nos ombros, com pouco espaço acima da cabeça. Foto de corpo inteiro vira um ponto.</p>
<h2>2. Fundo liso e mais claro que a roupa</h2>
<p>O contraste separa você do fundo mesmo em miniatura. No estúdio uso o fundo azul-claro ou o creme, conforme a roupa.</p>
<h2>3. Olhar na lente, boca relaxada</h2>
<p>Sorriso aberto demais fica forçado em tamanho pequeno. Peço para a pessoa soltar o ar pelo nariz e pensar em alguém de quem gosta. Funciona em 8 de cada 10 clientes.</p>
<h2>4. A capa também é foto</h2>
<p>O banner de 1584 por 396 pixels quase sempre fica com a imagem padrão. Entrego uma foto horizontal do ambiente de trabalho já no formato, para ocupar esse espaço.</p>
<p>Leia também o post sobre <a href="/blog/o-que-vestir-no-ensaio-de-marca-pessoal">o que vestir no ensaio</a>, porque a troca 1 é exatamente a do LinkedIn.</p>',
 '/assets/img/g-marina-1400.webp', 'Mulher de mochila azul sorrindo diante de uma parede de concreto envelhecida', 1, 1,
 'Foto para LinkedIn: 4 ajustes que fazem diferença', 'Como fazer uma foto de LinkedIn que funciona em miniatura: enquadramento, fundo, expressão e banner no formato certo. Dicas de fotógrafa de retrato.',
 'published', 0, '2026-10-21 09:00:00', '2026-10-21 09:00:00'),

(4, 'quantas-fotos-voce-recebe-no-ensaio',
 'Quantas fotos você recebe num ensaio (e por que não são 300)',
 'Entrego entre 25 e 40 fotos editadas por ensaio. Explico como chego nesse número, como funciona a escolha e o que acontece com as outras.',
 '<p>Num set de duas horas eu faço por volta de 900 cliques. Você recebe entre 25 e 40 fotos editadas. A conta assusta na primeira conversa, então explico.</p>
<h2>A seleção é parte do trabalho</h2>
<p>Das 900, cerca de 200 são variações mínimas da mesma pose. Outras 300 têm olho fechado, mão em posição estranha, cabelo no rosto. Mandar tudo isso para você escolher é transferir o trabalho para quem não tem o olhar treinado.</p>
<h2>Como funciona a escolha</h2>
<ul><li>Em 3 dias úteis você recebe uma galeria com 80 a 120 fotos pré-selecionadas, sem edição.</li><li>Você marca as favoritas. Se marcar mais que o pacote, cada foto extra custa R$ 45.</li><li>Em 7 dias úteis chegam as fotos editadas, em alta e em versão para redes.</li></ul>
<h2>O que a edição faz</h2>
<p>Cor, luz e pele. Não afino rosto, não mudo corpo. A pele mantém textura: tiro o que é passageiro (espinha, marca de óculos) e deixo o que é seu.</p>
<blockquote>Se a foto precisa de muito Photoshop, o problema estava no set.</blockquote>
<h2>Perguntas frequentes</h2>
<h3>Posso pedir todas as fotos sem edição?</h3>
<p>Não. A pré-seleção de 80 a 120 fotos é o máximo que sai do estúdio sem edição.</p>
<h3>Em quanto tempo recebo as fotos?</h3>
<p>A galeria de escolha chega em 3 dias úteis e as editadas em 7 dias úteis depois da sua escolha.</p>',
 '/assets/img/lia-camera-900.webp', 'Fotógrafa de suéter amarelo conferindo as imagens na tela da câmera', 3, 1,
 NULL, 'Quantas fotos editadas você recebe num ensaio fotográfico profissional, como funciona a pré-seleção e o que a edição faz e não faz.',
 'published', 0, '2026-10-07 09:00:00', '2026-11-02 14:00:00'),

(5, 'como-nao-travar-na-frente-da-camera',
 'Como não travar na frente da câmera: o que eu peço no set',
 'Ninguém nasce sabendo posar e eu não espero que você saiba. Cinco instruções que uso em todo ensaio e que você pode treinar no espelho.',
 '<p>A frase que mais ouço na porta do estúdio é eu sou péssima de foto. Quase sempre a pessoa é ótima de foto e péssima em ficar parada esperando instrução.</p>
<h2>1. Peso numa perna só</h2>
<p>Corpo dividido igualmente nas duas pernas fica rígido. Jogar o peso para trás solta ombro e quadril na hora.</p>
<h2>2. Mãos ocupadas</h2>
<p>Segurar o óculos, a lapela, uma xícara. Mão solta é o que mais trava as pessoas.</p>
<h2>3. Fale enquanto eu fotografo</h2>
<p>Peço para você me contar do seu trabalho durante o set. A expressão de quem está explicando algo que domina é a melhor foto do ensaio.</p>
<h2>4. Queixo para frente, não para cima</h2>
<p>Parece estranho no espelho e fica ótimo na foto: define o maxilar sem levantar o rosto.</p>
<h2>5. Respire antes do clique</h2>
<p>Solte o ar devagar e mantenha a boca entreaberta. Some aquele sorriso de dentes travados.</p>
<p>Essas instruções estão na <a href="/blog/por-que-eu-faco-pauta-antes-do-set">pauta</a> que você recebe antes do ensaio, para treinar em casa.</p>',
 '/assets/img/p-ana-1000.webp', 'Retrato de mulher de cabelo black power e camisa preta olhando para a câmera', 2, 1,
 'Como não travar na foto: 5 instruções de fotógrafa', 'Cinco instruções simples que uma fotógrafa de retrato usa no set para você não travar na frente da câmera: postura, mãos, fala e respiração.',
 'published', 0, '2026-09-23 09:00:00', '2026-09-23 09:00:00'),

(6, 'ensaio-de-marca-pessoal-para-arquiteta',
 'Estudo de caso: o ensaio da Camila, arquiteta',
 'Camila tinha 11 anos de escritório e nenhuma foto dela no site. Em 6 semanas depois do ensaio, fechou dois projetos que chegaram pelo Instagram.',
 '<p>Camila Rocha é arquiteta, tem escritório em Pinheiros e trabalha com reforma de apartamento. Quando chegou ao estúdio, o site dela tinha 40 fotos de obras e nenhuma dela.</p>
<h2>O problema</h2>
<p>Cliente de reforma contrata uma pessoa, não um portfólio. Ela ouvia muito a frase vi seu trabalho, mas queria conversar com você antes, e a conversa nem sempre acontecia.</p>
<h2>O que fizemos</h2>
<ul><li>Pauta com 14 fotos, metade dentro de uma obra entregue, metade no estúdio.</li><li>Troca 1 de camisa de linho, troca 2 de alfaiataria cor de areia, troca 3 com o capacete de obra que ela usa há anos.</li><li>Fotos verticais pensadas para o Instagram e uma horizontal para a página Sobre.</li></ul>
<h2>O resultado</h2>
<p>Em seis semanas ela trocou a foto do perfil, colocou o rosto no site e postou quatro fotos do ensaio. Dois projetos fecharam com clientes que chegaram pelo Instagram e citaram as fotos na primeira mensagem.</p>
<blockquote>Pela primeira vez a pessoa já chegava sabendo quem eu sou. Camila Rocha</blockquote>',
 '/assets/img/p-juliana-1000.webp', 'Mulher de blusa branca e saia preta encostada na fachada de pedra de um prédio, ao lado do número 46', 1, 1,
 'Estudo de caso: ensaio de marca pessoal para arquiteta', 'Como um ensaio de marca pessoal ajudou uma arquiteta de São Paulo a fechar dois projetos pelo Instagram em seis semanas. Pauta, roupas e resultado.',
 'published', 0, '2026-09-09 09:00:00', '2026-09-09 09:00:00');

INSERT INTO post_tags (post_id, tag_id) VALUES
(1,1),(1,7),(1,2),
(2,4),(2,8),
(3,2),(3,7),
(4,5),(4,8),
(5,3),(5,8),
(6,6),(6,1),(6,4);

-- Ajustes de SEO (títulos e descrições)
UPDATE posts SET seo_title='O que vestir no ensaio de marca pessoal' WHERE id=1;
UPDATE posts SET seo_title='Pauta antes do ensaio fotográfico: por quê' WHERE id=2;
UPDATE posts SET seo_title='Foto para LinkedIn: 4 ajustes que funcionam' WHERE id=3;
UPDATE posts SET seo_title='Quantas fotos você recebe num ensaio' WHERE id=4;
UPDATE posts SET seo_title='Como não travar na foto: 5 dicas de fotógrafa' WHERE id=5;
UPDATE posts SET seo_title='Ensaio de marca pessoal para arquiteta' WHERE id=6;
UPDATE categories SET description='Como usar o retrato para vender o seu trabalho: foto para LinkedIn, site, palestra e imprensa, com casos reais de clientes do estúdio em São Paulo.' WHERE id=1;
UPDATE categories SET description='Roupa, cabelo, maquiagem, o que levar e o que fazer na semana antes do set. Tudo o que deixa o seu ensaio fotográfico mais leve e mais rápido.' WHERE id=2;
UPDATE categories SET description='Como o estúdio trabalha por dentro: pauta, set, seleção, edição e entrega das fotos, com prazos e números reais, sem segredo de fotógrafa.' WHERE id=3;
