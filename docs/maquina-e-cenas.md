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
- **Pormenores vivos:** as lagartas andam ao ritmo do scroll, vira-se para onde anda, fumo leve no escape, pó ao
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
nunca mudar de lado no computador. O relatório vai para `.qa/maquina.json`. Para correr sobre um servidor já aberto:
`node tools/maquina-nunca-tapa.mjs http://127.0.0.1:3041/`.

## A cena «How we work»

Entre «On site» e o formulário, uma secção fica presa ao ecrã enquanto se faz scroll e uma casa sobe por fases:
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

2002, ~100 e 2027 rodam como um conta-quilómetros de obra quando entram no ecrã (1990 → 2002, 60 → 100,
2018 → 2027): cada algarismo é um rolo que só vira quando o da direita passa do 9. Ligado ao scroll, só transform.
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
