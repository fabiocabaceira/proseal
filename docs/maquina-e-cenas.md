# A máquina e as cenas da landing (29/11/2026)

Pedido do Fábio a 28/11: a landing tem de responder ao scroll, com menos texto e mais cenas animadas,
e com pedidos de orçamento ao longo da página.

## A escavadora que acompanha o scroll

Uma escavadora vista de cima, desenhada em SVG com as cores da ProSeal (âmbar e azul-marinho), percorre a página
com o scroll, como o barco D60 no site da De Antonio. Zero créditos de IA.

- **Nunca tapa nada.** Antes de andar, mede todas as caixas de conteúdo (texto, fotos, vídeos, botões, formulários)
  e traça uma rota só por espaço livre. Muda de lado (esquerda e direita) nas faixas entre secções.
- **No computador (1280 px ou mais)** anda nas margens; estaciona ao lado da faixa dos clientes no início e ao lado
  do formulário no fim.
- **No telemóvel e no tablet** não há margens: atravessa só as faixas entre secções, de uma borda à outra, e
  desaparece quando não há espaço.
- **Nunca sai do ecrã (1/12, pedido do Tomás):** «muitas vezes sai para fora do ecrã e na secção a seguir volta pelo
  lado». Agora só se vê inteira, dentro do ecrã e abaixo da barra de cima. No telemóvel vira um pouco antes de cada
  borda e passa à faixa seguinte por essa borda, sem se ver; quando a página a levaria para fora (para baixo da barra,
  ou para baixo do ecrã no início), desaparece antes de tocar na borda e volta a aparecer com um fade curto, no sítio.
  A prova (`test:maquina`) chumba se alguma vez for vista cortada por qualquer borda (esquerda, direita, cima, baixo).
- **Tamanho (1/12):** cerca de 19 % maior: até 1,25 no computador (limitada pela margem livre) e 0,76 a 0,92 no telemóvel.
- **Desenho v3 (29/11, pedido do Tomás):** uma mini-escavadora de lagartas a sério, vista de cima: lagartas com
  sapatas e pontas redondas na roda motriz e na roda guia, roletes, lâmina à frente, casa com o contrapeso redondo
  atrás (com o filete azul da marca), capô com grelhas e escape, cabine com vidro fumado e reflexo, braço em três
  partes (lança, braço e balde com cinco dentes), cada uma com o seu cilindro hidráulico, e sombra suave no chão.
- **Rasto (29/11):** as lagartas deixam marcas no chão por onde passa, só perto dela: cada marca desvanece em cerca
  de 1,5 s e o rasto nunca passa de uns 210 px de caminho. As marcas são postas só onde a máquina está (dentro da
  pegada dela), por isso usam as mesmas vias livres; escondem-se debaixo da cápsula de contacto e somem todas quando
  a página muda de tamanho. Só opacity (Web Animations), sem pintar por fotograma. Com movimento reduzido não há
  rasto. Código em `src/obra/rasto.ts`.
- **Pormenores vivos:** as lagartas andam ao ritmo do scroll, o braço balança um pouco com o andar, vira-se para onde anda, fumo leve no escape, pó ao
  travar, braço e cabine mexem quando para, pirilampo quando faz marcha atrás.
- **Movimento reduzido:** fica parada no fim da rota. Nunca apanha cliques (pointer-events none) e os leitores de
  ecrã não a leem.
- **Código:** `src/obra/` (rota em `rota.ts`, espaço livre em `vias.ts`, motor em `maquina.ts`, desenho em
  `maquina-svg.ts`), estilos em `src/styles/obra.css`.

### A prova automática

```
npm run test:maquina
```

Abre a página em Chrome headless a 375, 390, 430, 768, 1280, 1440 e 1920 px, desce em passos pequenos, sobe e dá lanços bruscos.
Em cada amostra compara a caixa da máquina com todas as caixas de conteúdo (contadas por `tools/obstaculos.js`,
escrito à parte do motor de propósito) e chumba se se tocarem mais de meio píxel, se a máquina nunca aparecer ou se
nunca mudar de lado no computador. Mede também o rasto: cada marca à vista é comparada com o mesmo conteúdo, e chumba
se tocar em alguma coisa, se o rasto nunca aparecer, se houver marcas a mais de 320 px da máquina ou se ainda houver
marcas 2,4 s depois de ela parar. O relatório vai para `.qa/maquina.json`. Para correr sobre um servidor já aberto:
`node tools/maquina-nunca-tapa.mjs http://127.0.0.1:3041/`.

## A cena «How we work»

Entre «On site» e o formulário, uma casa sobe por fases enquanto o desenho atravessa o ecrã (desde 29/11 nada fica
preso: a página corre sempre e a casa está pronta quando o desenho chega a meio do ecrã):
levantamento e orçamento escrito, laje, estrutura, andaime e grua a descer os materiais, piso de cima, telhado,
paredes e janelas; na entrega a grua e o andaime saem, as janelas acendem e aparece a chave. Ao lado, os três passos
reais do cliente (Survey and quote, Build, Handover), com o passo em curso a tinta e uma linha que enche.

- Ligada ao scroll e não ao relógio: a subir, a casa desmonta-se.
- Só transform e opacity; o ciclo dorme quando a secção não está no ecrã.
- A altura usa uma unidade fixa (`--u`, medida uma vez) para os browsers do Instagram e do WhatsApp não a fazerem saltar.
- Sem script, com movimento reduzido e para o Google, mostra a casa acabada.
- No computador tem o botão Request a quote; no telemóvel a barra de baixo é o botão, e a cena deixa-lhe espaço.
- Código: `src/components/home/Obra.tsx` e `src/obra/cena.ts`.

## Os números que contam

2002 e ~100 rodam como um conta-quilómetros de obra quando entram no ecrã (1990 → 2002, 60 → 100): cada algarismo é um rolo que só vira quando o da direita passa do 9. Ligado ao scroll, só transform.
O valor real fica escrito para leitores de ecrã e motores de busca. Código: `src/components/home/Contador.tsx`.

Afinado a 29/11: cada algarismo vira só no terço do meio do seu troço de scroll e, se o scroll parar a meio, assenta
no algarismo mais perto; a contagem acaba antes de os números passarem os 70 % do ecrã. Com a página parada nunca se lê
um ano ou um número de pessoas errado.

## Telemóvel (passagem de 29/11)

- **Hero:** sombra suave só atrás do título, dentro da janela do filme, e a segunda linha mais clara: lia-se mal em
  cima da fachada branca. Sai com o título.
- **How we work:** o desenho ocupa a largura toda do ecrã (sem cartão nem margens) e um pouco mais de altura.
- As outras secções (clientes, filmes, What we do, On site, formulário, contactos) já tinham versão própria a 390 px.

## A prova, honesta (29/11)

- Lê a máquina depois de ela própria se ter atualizado no fotograma: ler antes acusava toques e saltos que nunca se veem.
- Espera dois fotogramas antes de dar a máquina por parada (antes passava logo, antes de o scroll chegar).
- Testada com conteúdo plantado debaixo da máquina (texto, imagem, caixa pintada, botão meio transparente, texto em
  ::before, contorno): apanhou todos, a 1440 e a 390.
- Nunca abre contactos: links mailto, tel, sms e WhatsApp, window.open e formulários ficam bloqueados dentro do browser
  de teste, e a prova chumba se alguma coisa tentar.

## Pedidos de orçamento ao longo da página

- **Telemóvel:** a barra de baixo (Request a quote + Call) aparece logo no hero, que antes não tinha nenhum botão de
  contacto, e sai da frente nos formulários e no rodapé.
- **Computador:** a cápsula fixa, mais botões no hero, em «quem somos», em What we do e na cena.
- Menos texto: saiu a frase repetida de What we do, que a cena já conta.

## Velocidade

O filme do hero só se pede no fim da abertura e depois da pintura da página; até lá fica o cartaz, que é o mesmo
primeiro fotograma. O filme do telemóvel foi recodificado a partir do filme largo: 1,4 MB em vez de 1,7 MB, e mais
nítido.

## Nenhuma animação prende o scroll (29/11, pedido do Tomás)

Nada de secções presas (sticky) nem de altura a mais só para gastar scroll. O hero tem um ecrã de altura e a janela
abre enquanto ele sai do ecrã (completa a 60 %); só na primeira chegada: depois de o hero sair uma vez, ao voltar
acima o filme passa no hero inteiro, sem fechar outra vez na janela (1/12, pedido do Tomás); a cena «How we work» corre com o desenho, sem prender.

```
npm run test:scroll
```

`tools/scroll-nunca-preso.mjs` chumba se houver `position: sticky` fora da barra de cima, se uma secção de `main`
tiver mais de 24 px vazios além do conteúdo, ou se, a descer a página em passos de 240 px, algum bloco grande
andar menos de metade do passo (preso ao ecrã por CSS ou por script). Testado contra a versão antiga, presa: chumba.

## 25/12/2026: só em ecrãs largos (Fábio)

Abaixo de 1024 px já não há máquina. A faixa dela obrigava o texto a ficar 16 px desviado para a direita, e o Fábio
viu-o no iPhone: «this positioning looks bad». As margens voltaram a ser iguais dos dois lados. O que se diz abaixo
sobre a máquina no telemóvel e no tablet é história. O hero, no telemóvel, abre com o scroll,
por uma mola: sem o tremor do dedo e mais devagar.

## 2/12/2026: só a descer, numa faixa (Tomás)

«eu pedi para a retroescavadora não sair para fora do site e estar sempre dentro dos limites A IR PARA BAIXO».
As faixas a atravessar a página entre secções acabaram, em todos os ecrãs.

- A máquina só desce a página (e recua, de frente para baixo, quando se sobe), numa faixa vertical, sem rodar nem
  atravessar. No ecrã fica à altura da linha de cruzeiro; na página anda com o scroll.
- Computador (1024 px e mais): faixa na margem livre (à direita nesta página), máquina inteira a pelo menos 24 px de
  cada borda. Entre 1024 e 1439 px as secções da home ganham 16 px de margem à direita (56 px) para lhe dar a faixa.
- Telemóvel e tablet (abaixo de 1024): máquina pequena (20 px de largura, 38 de comprimento) encostada à esquerda, a
  8 px da borda. Abaixo de 900 px as secções da home passam de 20 para 36 px de margem à esquerda (+16 px).
- Onde há alguma coisa na faixa (o filme do hero, fotografias a toda a largura, o carrossel), ela «vai por baixo»:
  encolhe um pouco, escurece e desvanece em 0,24 s, continua a andar, e volta a aparecer abaixo.
- Prova (npm run test:maquina): 11 tamanhos (os 7 de sempre e 1274x620, 1280x640, 1440x700, 1366x600). Chumba se andar
  de lado mais de 15 % do ecrã, se desaparecer sem ir por baixo de nada, se for por baixo sem nada por cima (no
  computador só vale foto, vídeo ou cartão), se ficar a menos de 24 px (computador) ou 8 px (telemóvel) de uma borda,
  ou se tapar texto ou botões.
