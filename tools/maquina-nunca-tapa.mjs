#!/usr/bin/env node
/* Proof that the excavator never covers anything, and drives well (npm run test:maquina).

     node tools/maquina-nunca-tapa.mjs [url] [--tamanhos 1274x620,1366x600] [--larguras 375,1440] [--passo 36]

   With no url it starts the dev server on port 3047 and stops it at the end. For each width it opens the landing page in
   headless Chrome, waits for the opening and the route, and then:
     1. scrolls down in small steps and back up, and throws a few hard flings (scrollTo);
     2. scrolls with real gestures (a trackpad on wide screens, a finger with its fling on phones), down and up, and
        watches every frame: the machine must not jump (move a long way against the page and the screen at once in one
        frame) nor shake (go up, down, up on the screen while the page keeps going one way);
     3. on wide screens, resizes the window and back: right after the resize the machine is either out of sight or clear,
        and once it has planned again it is clear.
   At every sample it reads every line of text, image, video, svg, link, button, form control, painted box and CSS text on
   screen (tools/obstaculos.js, written apart from the site's own planner) and fails if the machine's box meets any of
   them by more than half a pixel. It also fails when the page gets wider than the screen, when the machine rests cut by
   the left or right edge of the screen, when it is in sight too little (under 60 % of the samples on wide screens, under
   20 % on phones, where it only lives in the bands between sections), or, where there are margins, never changes side.
   The trail (29/11, v3): at every sample (and every second frame of the gestures) each print of the trail that is
   seen (not hidden, opacity over 2 %) is checked against the same content in the same way, with the machine and the
   trail themselves left out. It also fails when the trail never shows, when a print is seen far from the machine (it
   must only be near it: over 320 px from the machine's middle), or when prints are still seen 2.4 s after the
   machine stopped (they must fade).
   A report goes to .qa/maquina.json. Chrome is always closed, also on error.

   Honesty (29/11, verifier): the proof was fed planted content on purpose (text, an image, a painted box, a
   half-transparent button, a box with url(), text in ::before, an outline, and the machine moved onto a title) and
   failed every time; something at opacity 0 does not count, because nobody sees it.

   Inside the screen (1/12, Tomás: «não é para sair do ecrã»): at every sample and every frame of the gestures, a
   machine that is seen at all must be seen whole: its box may not cross any edge of the screen (left, right, top or
   bottom) by more than half a pixel. Before 1/12 it drove out through the side on phones and came back in the next band.

   24 px from every edge (2/12, Tomás: «a retroescavadora continua a sair para fora do ecrã», Chrome on his Mac in a
   short 1274x620 window, the machine at x 6 to 32 against the left edge): the test passed because it had no short
   desktop windows and accepted touching the edge. Now the whole machine stays MARGEM px inside every edge, the trail
   MARGEM px inside the side edges, and the short windows 1274x620, 1280x640, 1440x700 and 1366x600 are tested too.

   Not on phones or tablets (25/12, Fábio: «this positioning looks bad»): below 1024 px it fails when a machine or a
   print of its trail is seen anywhere down the page, or when a section keeps a wider margin on one side. */
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
let url = args.find((a, i) => /^https?:\/\//.test(a) && !['--larguras', '--tamanhos', '--passo'].includes(args[i - 1]));
const PASSO = Number(opt('--passo', '36'));
const ALTURA = { 375: 667, 390: 844, 430: 932, 768: 1024, 1280: 800, 1440: 900, 1920: 1080 };
/* 2/12 (Tomás: «a retroescavadora continua a sair para fora do ecrã», Chrome no Mac numa janela baixa de 1274x620):
   além dos 7 ecrãs de sempre, as janelas de computador baixas */
const TAMANHOS = '375x667,390x844,430x932,768x1024,1280x800,1440x900,1920x1080,1274x620,1280x640,1440x700,1366x600';
const tamanhos = opt('--larguras', null)
  ? opt('--larguras').split(',').map(Number).map((w) => [w, ALTURA[w] ?? Math.round(w * 0.62)])
  : opt('--tamanhos', TAMANHOS).split(',').map((t) => t.split('x').map(Number));
/* the whole machine (body, bucket, tracks) and every print of its trail stay at least this far inside the screen:
   24 px on wide screens, 8 px on phones and tablets (below 1024, where it hugs the left side in its own lane) */
const margemPara = (W) => (W >= 1024 ? 24 : 8);
/* 2/12: it drives down one lane; moving sideways more than this between two looks is a crossing, which is banned */
const LATERAL = 0.15;
const VMAX = 9000; // px/s: the machine's own ceiling (src/obra/maquina.ts)

let chromium;
for (const base of [repo + '/', join(homedir(), 'AgentMaybach/kit/'), join(homedir(), '.claude/agentmaybach/kit/')]) {
  try { ({ chromium } = createRequire(base)('playwright')); break; } catch {}
  try { ({ chromium } = createRequire(base)('playwright-core')); break; } catch {}
}
if (!chromium) {
  console.error('Falta o Playwright: npm i -D playwright-core (usa o Google Chrome instalado).');
  process.exit(2);
}

let server = null;
if (!url) {
  url = 'http://127.0.0.1:3047/';
  server = spawn('npx', ['vite', '--port', '3047', '--strictPort', '--host', '127.0.0.1'], { cwd: repo, stdio: 'ignore', detached: true });
  for (let i = 0; i < 80; i++) {
    try { const r = await fetch(url); if (r.ok) break; } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
}
const stopServer = () => { if (server) { try { process.kill(-server.pid); } catch {} server = null; } };
process.on('exit', stopServer);

const obstaculosJs = readFileSync(join(here, 'obstaculos.js'), 'utf8');
/* runs in the page: every print of the trail that is seen, what it touches, and how far it is from the machine */
const rastoJs = `window.__rastoTapa = function (M) {
  const layer = document.querySelector('.obra-rasto');
  if (!layer) return { n: 0, hits: [], longe: 0 };
  const vw = document.documentElement.clientWidth, vh = innerHeight;
  const vistos = [];
  let borda = 0;
  for (const el of layer.children) {
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || parseFloat(cs.opacity) <= 0.02) continue;
    const r = el.getBoundingClientRect();
    /* the side edges: the trail scrolls with the page, so at the top and bottom it simply leaves with it */
    if (r.bottom > 0 && r.top < vh && (r.left < M || r.right > vw - M)) borda++;
    const b = { l: Math.max(0, r.left), t: Math.max(0, r.top), r: Math.min(vw, r.right), b: Math.min(vh, r.bottom) };
    if (b.r - b.l >= 1 && b.b - b.t >= 1) vistos.push(b);
  }
  if (!vistos.length) return { n: 0, hits: [], longe: 0, borda };
  const mq = document.querySelector('.mq');
  const obs = window.__obstaculos([layer, mq && mq.closest('.obra-mq')]);
  const hits = [];
  for (const b of vistos) for (const o of obs) {
    const w = Math.min(b.r, o.r) - Math.max(b.l, o.l);
    const h = Math.min(b.b, o.b) - Math.max(b.t, o.t);
    if (w > 0.5 && h > 0.5) hits.push(o.tipo + ' ' + o.quem + (o.txt ? ' «' + o.txt + '»' : '') + ' ' + w.toFixed(1) + 'x' + h.toFixed(1));
  }
  let longe = 0;
  const m = mq && mq.classList.contains('on') ? mq.querySelector('svg').getBoundingClientRect() : null;
  if (m) for (const b of vistos) longe = Math.max(longe, Math.hypot((b.l + b.r) / 2 - (m.left + m.right) / 2, (b.t + b.b) / 2 - (m.top + m.bottom) / 2));
  return { n: vistos.length, hits: hits.slice(0, 4), longe, borda };
};`;

/* runs in the page: the machine's box on screen, everything it touches, and whether the page got wider than the screen */
const sample = (M) => {
  const de = document.documentElement;
  const larga = de.scrollWidth > de.clientWidth + 0.5;
  const rasto = window.__rastoTapa(M);
  const mq = document.querySelector('.mq');
  if (!mq || !mq.classList.contains('on') || getComputedStyle(mq).visibility === 'hidden') return { vis: false, on: false, larga, y: scrollY, rasto };
  const svg = mq.querySelector('svg');
  const vw = de.clientWidth, vh = innerHeight;
  /* 2/12: under something in its lane (faded out): what is there, around its box */
  if (mq.classList.contains('sob')) {
    const m = mq.getBoundingClientRect();
    const zona = { l: m.left, r: m.right, t: m.top - 90, b: m.bottom + 90 };
    const tipos = new Set();
    for (const o of window.__obstaculos([mq.closest('.obra-mq'), document.querySelector('.obra-rasto')])) {
      if (Math.min(zona.r, o.r) - Math.max(zona.l, o.l) > 0.5 && Math.min(zona.b, o.b) - Math.max(zona.t, o.t) > 0.5) tipos.add(o.tipo);
    }
    /* the planner also counts what is see-through right now (a carousel card waiting off to the side, a line about to
       fade in): on phones that is a reason too */
    if (!tipos.size) {
      for (const el of document.querySelectorAll('main *, footer, footer *')) {
        if (el.closest('.obra-mq, .obra-rasto')) continue;
        const b = el.getBoundingClientRect();
        if (b.width >= 1 && b.height >= 1 && Math.min(zona.r, b.right) - Math.max(zona.l, b.left) > 0.5 && Math.min(zona.b, b.bottom) - Math.max(zona.t, b.top) > 0.5 && !el.children.length) { tipos.add('escondido'); break; }
      }
    }
    return { vis: false, on: true, sob: true, tipos: [...tipos], cx: (m.left + m.right) / 2, larga, y: scrollY, rasto };
  }
  const r = svg.getBoundingClientRect();
  const box = { l: Math.max(0, r.left), t: Math.max(0, r.top), r: Math.min(vw, r.right), b: Math.min(vh, r.bottom) };
  if (box.r - box.l < 1 || box.b - box.t < 1) return { vis: false, on: true, cx: (r.left + r.right) / 2, larga, y: scrollY, rasto };
  const obs = window.__obstaculos([mq.closest('.obra-mq'), document.querySelector('.obra-rasto')]);
  const hits = [];
  for (const o of obs) {
    const w = Math.min(box.r, o.r) - Math.max(box.l, o.l);
    const h = Math.min(box.b, o.b) - Math.max(box.t, o.t);
    if (w > 0.5 && h > 0.5) hits.push({ quem: o.quem, tipo: o.tipo, txt: o.txt, w: +w.toFixed(1), h: +h.toFixed(1) });
  }
  const cortada = r.left < -0.5 || r.right > vw + 0.5;
  /* 1/12 (Tomás: «não é para sair do ecrã»): seen at all, it must be seen whole, inside the screen */
  /* 2/12: and at least M px from every edge of the screen */
  const fora = r.left < M - 0.5 || r.right > vw - M + 0.5 || r.top < M - 0.5 || r.bottom > vh - M + 0.5;
  return { vis: true, on: true, cx: (r.left + r.right) / 2, cy: (r.top + r.bottom) / 2, hits, y: scrollY, larga, cortada, fora, rasto };
};

/* runs in the page during a gesture: every frame, the machine's place and scroll; every second frame, the full check */
const gravar = (M) => {
  window.__fr = [];
  window.__gravar = true;
  let k = 0;
  /* read after every animation-frame callback of the frame has run (the machine's own included), so the place and the
     scroll read are the ones that get painted together; a read inside the same frame's callbacks could see the
     machine's place from the frame before against the new scroll, and report a hit or a jump that is never shown */
  const ch = new MessageChannel();
  let pendT = 0;
  ch.port1.onmessage = () => ler(pendT);
  const tick = (t) => {
    if (!window.__gravar) return;
    pendT = t;
    ch.port2.postMessage(0);
    requestAnimationFrame(tick);
  };
  const ler = (t) => {
    if (!window.__gravar) return;
    const mq = document.querySelector('.mq');
    const sob = !!mq && mq.classList.contains('sob');
    const on = !!mq && mq.classList.contains('on') && !sob;
    const r = mq?.querySelector('svg')?.getBoundingClientRect();
    const f = { t, y: scrollY, on, sob, x: r ? (r.left + r.right) / 2 : 0, cy: r ? (r.top + r.bottom) / 2 : 0 };
    if (on && r) {
      const vw = document.documentElement.clientWidth, vh = innerHeight;
      const dentro = r.right > 0 && r.left < vw && r.bottom > 0 && r.top < vh;
      if (dentro && (r.left < M - 0.5 || r.right > vw - M + 0.5 || r.top < M - 0.5 || r.bottom > vh - M + 0.5)) f.fora = [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)];
    }
    if (on && (k++ & 1) === 0) {
      const vw = document.documentElement.clientWidth, vh = innerHeight;
      const box = { l: Math.max(0, r.left), t: Math.max(0, r.top), r: Math.min(vw, r.right), b: Math.min(vh, r.bottom) };
      if (box.r - box.l >= 1 && box.b - box.t >= 1) {
        f.hits = [];
        for (const o of window.__obstaculos([mq.closest('.obra-mq'), document.querySelector('.obra-rasto')])) {
          const w = Math.min(box.r, o.r) - Math.max(box.l, o.l);
          const h = Math.min(box.b, o.b) - Math.max(box.t, o.t);
          if (w > 0.5 && h > 0.5) f.hits.push(`${o.tipo} ${o.quem}${o.txt ? ` «${o.txt}»` : ''}`);
        }
      }
    }
    if ((k & 1) === 0) { const ra = window.__rastoTapa(M); f.rn = ra.n; f.rhits = ra.hits; f.rlonge = ra.longe; f.rborda = ra.borda; }
    window.__fr.push(f);
  };
  requestAnimationFrame(tick);
};

const relatorio = [];
let falhou = false;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  for (const [W, H] of tamanhos) {
    const MARGEM = margemPara(W);
    const phone = W <= 768;
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, isMobile: phone, hasTouch: phone, reducedMotion: 'no-preference' });
    /* never let a mailto:, tel:, sms: or WhatsApp link, window.open or a form leave the page: in a headed browser that
       opens the Mac's Mail (15 drafts on 29/11). The proof only scrolls, but a touch gesture may land as a tap. */
    await ctx.addInitScript(() => {
      const fora = /^(mailto|tel|sms|whatsapp):|wa\.me|api\.whatsapp|web\.whatsapp/i;
      window.__bloqueados = [];
      window.open = (u) => { window.__bloqueados.push(String(u)); return null; };
      document.addEventListener('click', (e) => {
        const a = e.target instanceof Element ? e.target.closest('a[href]') : null;
        if (a && fora.test(a.getAttribute('href') || '')) { e.preventDefault(); window.__bloqueados.push(a.getAttribute('href')); }
      }, true);
      document.addEventListener('submit', (e) => { e.preventDefault(); window.__bloqueados.push('form'); }, true);
    });
    await ctx.route(/wa\.me|whatsapp\.com/, (r) => r.abort());
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    const erros = [];
    page.on('pageerror', (e) => erros.push(e.message));
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => document.documentElement.classList.contains('titled') && document.documentElement.dataset.maquina, null, { timeout: 20000 });
    await page.addScriptTag({ content: obstaculosJs });
    await page.addScriptTag({ content: rastoJs });
    const modo = await page.evaluate(() => document.documentElement.dataset.maquina);
    if (W < 1024) {
      const visto = await page.evaluate(async (passo) => {
        let maquinas = 0, amostras = 0;
        for (let y = 0; y <= document.documentElement.scrollHeight - innerHeight; y += passo) {
          scrollTo(0, y);
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
          amostras++;
          for (const e of document.querySelectorAll('.mq')) { const c = getComputedStyle(e); if (e.classList.contains('on') && c.visibility !== 'hidden' && +c.opacity > 0.02) maquinas++; }
        }
        const tortas = [...document.querySelectorAll('main > section:not(.xh), footer.foot')].filter((s) => { const c = getComputedStyle(s); return Math.abs(parseFloat(c.paddingLeft) - parseFloat(c.paddingRight)) > 0.5; }).map((s) => s.id || s.className);
        return { maquinas, amostras, tortas, larga: document.documentElement.scrollWidth > innerWidth };
      }, PASSO * 4);
      const motivos = [];
      if (modo !== 'sem-via') motivos.push(`modo ${modo}`);
      if (visto.maquinas) motivos.push(`máquina à vista em ${visto.maquinas} amostras`);
      if (visto.tortas.length) motivos.push(`margens diferentes em ${visto.tortas.join(', ')}`);
      if (visto.larga) motivos.push('página mais larga do que o ecrã');
      if (erros.length) motivos.push(`erros na página: ${erros.slice(0, 2).join(' | ')}`);
      if (motivos.length) falhou = true;
      console.log(`${motivos.length ? 'CHUMBA' : 'PASSA'} ${W}x${H}: sem máquina e com margens iguais, em ${visto.amostras} amostras${motivos.length ? ' · ' + motivos.join(' · ') : ''}`);
      relatorio.push({ largura: W, altura: H, modo, ...visto, ok: !motivos.length, motivos, erros });
      await ctx.close();
      continue;
    }
    const frames = (n) => page.evaluate((n) => new Promise((res) => { let k = 0; const f = () => (++k >= n ? res() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
    const settle = async () => { await frames(2); await page.waitForFunction(() => window.__maquina?.parada(), null, { timeout: 4000 }).catch(() => {}); };
    const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);

    const out = { largura: W, altura: H, modo, amostras: 0, visiveis: 0, lados: new Set(), falhas: [], larga: 0, cortadaParada: [], fora: [], saltos: [], tremer: [], redimensionar: [], rastoVisto: 0, rastoFalhas: [], rastoBorda: [], sob: 0, sobSemRazao: [], escondida: [], lateral: [], rastoLonge: 0, rastoFica: null };
    const rastoConta = (ra, etiqueta, y) => {
      if (!ra || !ra.n) return;
      out.rastoVisto++;
      out.rastoLonge = Math.max(out.rastoLonge, Math.round(ra.longe));
      if (ra.hits.length) out.rastoFalhas.push({ etiqueta, scrollY: Math.round(y), tapa: ra.hits.slice(0, 3) });
      if (ra.borda) out.rastoBorda.push({ etiqueta, scrollY: Math.round(y), n: ra.borda });
    };
    let lastX = null;
    const check = async (etiqueta, parada = false) => {
      const s = await page.evaluate(sample, MARGEM);
      out.amostras++;
      if (s.larga) out.larga++;
      rastoConta(s.rasto, etiqueta, s.y);
      if (s.on && Number.isFinite(s.cx)) {
        if (lastX !== null && Math.abs(s.cx - lastX) > LATERAL * W) out.lateral.push({ etiqueta, scrollY: s.y, de: Math.round(lastX), para: Math.round(s.cx) });
        lastX = s.cx;
      }
      if (s.sob) {
        out.sob++;
        /* under: allowed only where something is really there (wide screens: a photograph, a video or a card) */
        const ok = W >= 1024 ? s.tipos.some((t) => t === 'media' || t === 'box') : s.tipos.length > 0;
        if (!ok) out.sobSemRazao.push({ etiqueta, scrollY: s.y, tipos: s.tipos });
        return;
      }
      if (!s.on) { out.escondida.push({ etiqueta, scrollY: s.y }); return; }
      if (!s.vis) return;
      out.visiveis++;
      out.lados.add(s.cx < W / 2 ? 'esquerda' : 'direita');
      if (s.hits.length) out.falhas.push({ etiqueta, scrollY: s.y, maquina: [Math.round(s.cx), Math.round(s.cy)], tapa: s.hits.slice(0, 3) });
      if (parada && s.cortada) out.cortadaParada.push({ etiqueta, scrollY: s.y, maquina: [Math.round(s.cx), Math.round(s.cy)] });
      if (s.fora) out.fora.push({ etiqueta, scrollY: s.y, maquina: [Math.round(s.cx), Math.round(s.cy)] });
    };

    /* 1. down, in small steps: two frames in (the machine still moving) and, every sixth step, at rest */
    for (let y = 0, i = 0; y <= max + PASSO; y += PASSO, i++) {
      await page.evaluate((y) => scrollTo(0, y), Math.min(y, max));
      await frames(2);
      await check('a descer');
      if (i % 6 === 5) { await settle(); await check('parada', true); }
    }
    /* back up, in bigger steps, so it reverses and turns */
    for (let y = max; y >= 0; y -= PASSO * 2.5) {
      await page.evaluate((y) => scrollTo(0, y), Math.max(0, y));
      await frames(2);
      await check('a subir');
    }
    /* flings: big jumps, sampled while it catches up */
    for (const [a, b] of [[0, max * 0.45], [max * 0.45, max * 0.2], [max * 0.2, max * 0.85], [max * 0.85, max * 0.6]]) {
      await page.evaluate((y) => scrollTo(0, y), Math.round(a));
      await settle();
      await page.evaluate((y) => scrollTo(0, y), Math.round(b));
      for (let f = 0; f < 24; f++) { await frames(1); await check('lanço'); }
    }

    /* 2. real gestures, frame by frame */
    await page.evaluate((y) => scrollTo(0, y), 0);
    await settle();
    await page.evaluate(gravar, MARGEM);
    const gesto = async (dy, speed) => cdp.send('Input.synthesizeScrollGesture', {
      x: Math.round(W / 2), y: Math.round(H * 0.55), yDistance: -Math.round(dy), speed, gestureSourceType: phone ? 'touch' : 'mouse', preventFling: false,
    });
    await gesto(max * 0.5, 900);
    await gesto(max * 0.45, 2600);
    await page.waitForTimeout(600);
    await gesto(-max * 0.35, 1400);
    await gesto(max * 0.3, 600);
    await page.waitForTimeout(600);
    await page.evaluate(() => { window.__gravar = false; });
    const fr = await page.evaluate(() => window.__fr);
    fr.forEach((f, i) => {
      if (!f.hits?.length) return;
      out.falhas.push({ etiqueta: `gesto, fotograma ${i}`, scrollY: Math.round(f.y), maquina: [Math.round(f.x), Math.round(f.cy)], tapa: f.hits.slice(0, 3),
        vizinhos: fr.slice(Math.max(0, i - 3), i + 3).map((g) => `${Math.round(g.y)}${g.on ? '' : ' fora'}@${Math.round(g.x)},${Math.round(g.cy)}`) });
    });
    fr.forEach((f, i) => { if (f.fora) out.fora.push({ etiqueta: `gesto, fotograma ${i}`, scrollY: Math.round(f.y), maquina: f.fora }); });
    fr.forEach((f, i) => { if (f.rn) rastoConta({ n: f.rn, hits: f.rhits, longe: f.rlonge, borda: f.rborda }, `gesto, fotograma ${i}`, f.y); });
    /* the trail fades: 2.4 s after the last gesture nothing of it is left on screen */
    await page.waitForTimeout(1800);
    out.rastoFica = await page.evaluate(() => window.__rastoTapa(0).n);
    for (let i = 1; i < fr.length; i++) {
      const p = fr[i - 1], q = fr[i];
      if (!p.on || !q.on) continue;
      const dt = Math.max(1, q.t - p.t) / 1000;
      const ecra = Math.hypot(q.x - p.x, q.cy - p.cy);
      const pagina = Math.hypot(q.x - p.x, q.cy + q.y - (p.cy + p.y));
      if (Math.min(ecra, pagina) > VMAX * dt * 1.2 + 4) out.saltos.push({ scrollY: Math.round(q.y), ecra: +ecra.toFixed(0), pagina: +pagina.toFixed(0), ms: +(dt * 1000).toFixed(0) });
    }
    for (let i = 3; i < fr.length; i++) {
      const [a, b, c, d] = [fr[i - 3], fr[i - 2], fr[i - 1], fr[i]];
      if (!(a.on && b.on && c.on && d.on)) continue;
      const l = [b.cy - a.cy, c.cy - b.cy, d.cy - c.cy];
      const sc = [b.y - a.y, c.y - b.y, d.y - c.y];
      const umSentido = sc.every((v) => v > 0.5) || sc.every((v) => v < -0.5);
      if (umSentido && l.every((v) => Math.abs(v) > 1.5) && Math.sign(l[0]) !== Math.sign(l[1]) && Math.sign(l[1]) !== Math.sign(l[2])) out.tremer.push({ scrollY: Math.round(d.y), pernas: l.map((v) => +v.toFixed(1)),
        vizinhos: fr.slice(Math.max(0, i - 6), i + 4).map((g) => `${Math.round(g.y)}${g.on ? '' : ' fora'}@${Math.round(g.x)},${Math.round(g.cy)}`) });
    }
    for (let i = 1; i < fr.length; i++) {
      const p = fr[i - 1], q = fr[i];
      if ((p.on || p.sob) && (q.on || q.sob) && Math.abs(q.x - p.x) > LATERAL * W) out.lateral.push({ etiqueta: `gesto, fotograma ${i}`, scrollY: Math.round(q.y), de: Math.round(p.x), para: Math.round(q.x) });
    }
    out.quadrosGesto = fr.length;

    /* 3. resize the window and back (wide screens): out of sight or clear right after, clear once planned again */
    if (!phone) {
      for (const [w2, h2] of [[Math.max(900, W - 360), H], [W, H]]) {
        await page.evaluate((y) => scrollTo(0, y), Math.round(max * 0.35));
        await settle();
        await page.setViewportSize({ width: w2, height: h2 });
        await frames(2);
        const logo = await page.evaluate(sample, margemPara(w2));
        if (logo.vis && logo.hits.length) out.redimensionar.push({ quando: 'logo a seguir', largura: w2, tapa: logo.hits.slice(0, 2) });
        await page.waitForTimeout(700);
        await settle();
        for (const f of [0.2, 0.4, 0.55, 0.7, 0.85]) {
          await page.evaluate((y) => scrollTo(0, y), Math.round((await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)) * f));
          await frames(2);
          await settle();
          const s = await page.evaluate(sample, margemPara(w2));
          if (s.vis && s.hits.length) out.redimensionar.push({ quando: 'depois do novo plano', largura: w2, scrollY: s.y, tapa: s.hits.slice(0, 2) });
          if (s.vis && s.fora) out.redimensionar.push({ quando: 'depois do novo plano', largura: w2, scrollY: s.y, tapa: [`a menos de ${MARGEM} px da borda`] });
        }
      }
    }

    const lados = [...out.lados];
    const pct = out.amostras ? out.visiveis / out.amostras : 0;
    const minimo = 0.25;
    const motivos = [];
    if (out.falhas.length) motivos.push(`${out.falhas.length} amostras a tapar conteúdo`);
    if (!out.visiveis) motivos.push('a máquina nunca apareceu');
    else if (pct < minimo) motivos.push(`à vista só em ${(pct * 100).toFixed(0)} % (mínimo ${minimo * 100} %)`);
    if (out.lateral.length) motivos.push(`andou de lado (mais de ${LATERAL * 100} % do ecrã) em ${out.lateral.length} amostras`);
    if (out.escondida.length) motivos.push(`desapareceu sem ir por baixo de nada em ${out.escondida.length} amostras`);
    if (out.sobSemRazao.length) motivos.push(`foi por baixo sem nada por cima em ${out.sobSemRazao.length} amostras`);
    if (out.larga) motivos.push(`página mais larga do que o ecrã em ${out.larga} amostras`);
    if (out.cortadaParada.length) motivos.push(`parada cortada pela borda do ecrã em ${out.cortadaParada.length} amostras`);
    if (out.fora.length) motivos.push(`a menos de ${MARGEM} px de uma borda do ecrã em ${out.fora.length} amostras`);
    if (out.rastoBorda.length) motivos.push(`rasto a menos de ${MARGEM} px da borda em ${out.rastoBorda.length} amostras`);
    if (out.saltos.length) motivos.push(`${out.saltos.length} saltos num só fotograma`);
    if (out.tremer.length) motivos.push(`a tremer em ${out.tremer.length} fotogramas`);
    if (out.redimensionar.length) motivos.push(`${out.redimensionar.length} amostras a tapar ao redimensionar`);
    if (out.rastoFalhas.length) motivos.push(`rasto a tapar conteúdo em ${out.rastoFalhas.length} amostras`);
    if (!out.rastoVisto) motivos.push('o rasto nunca apareceu');
    if (out.rastoLonge > 320) motivos.push(`rasto visto a ${out.rastoLonge} px da máquina (máximo 320)`);
    if (out.rastoFica) motivos.push(`${out.rastoFica} marcas do rasto ainda à vista 2,4 s depois de parar`);
    if (erros.length) motivos.push(`erros na página: ${erros.slice(0, 2).join(' | ')}`);
    const bloqueados = await page.evaluate(() => window.__bloqueados || []);
    if (bloqueados.length) motivos.push(`tentou abrir ${bloqueados.length} contactos (bloqueados): ${bloqueados.slice(0, 2).join(' | ')}`);
    const ok = !motivos.length;
    if (!ok) falhou = true;
    console.log(`${ok ? 'PASSA' : 'CHUMBA'} ${W}x${H} ${modo}: ${out.amostras} amostras, à vista em ${(pct * 100).toFixed(0)} %, por baixo em ${(out.sob / Math.max(1, out.amostras) * 100).toFixed(0)} %, lados ${lados.join('+') || 'nenhum'}, ${out.quadrosGesto} fotogramas de gestos, rasto em ${out.rastoVisto} amostras (até ${out.rastoLonge} px da máquina)${motivos.length ? ' · ' + motivos.join(' · ') : ''}`);
    for (const f of out.falhas.slice(0, 4)) console.log(`   scroll ${f.scrollY} (${f.etiqueta}), máquina em ${f.maquina}: ${f.tapa.map((h) => typeof h === 'string' ? h : `${h.tipo} ${h.quem}${h.txt ? ` «${h.txt}»` : ''} ${h.w}x${h.h}`).join('; ')}`);
    for (const f of out.rastoFalhas.slice(0, 4)) console.log(`   rasto: scroll ${f.scrollY} (${f.etiqueta}): ${f.tapa.join('; ')}`);
    for (const f of out.cortadaParada.slice(0, 3)) console.log(`   parada cortada: scroll ${f.scrollY}, máquina em ${f.maquina}`);
    for (const f of out.lateral.slice(0, 3)) console.log(`   de lado: scroll ${f.scrollY} (${f.etiqueta}), x ${f.de} -> ${f.para}`);
    for (const f of out.escondida.slice(0, 3)) console.log(`   escondida: scroll ${f.scrollY} (${f.etiqueta})`);
    for (const f of out.sobSemRazao.slice(0, 3)) console.log(`   por baixo de nada: scroll ${f.scrollY} (${f.etiqueta}) ${f.tipos.join(',')}`);
    for (const f of out.rastoBorda.slice(0, 3)) console.log(`   rasto na borda: scroll ${f.scrollY} (${f.etiqueta}), ${f.n} marcas`);
    for (const f of out.fora.slice(0, 3)) console.log(`   perto da borda: scroll ${f.scrollY} (${f.etiqueta}), máquina em ${f.maquina}`);
    for (const f of out.saltos.slice(0, 3)) console.log(`   salto: scroll ${f.scrollY}, ${f.ecra} px no ecrã e ${f.pagina} px na página em ${f.ms} ms`);
    for (const f of out.tremer.slice(0, 3)) console.log(`   tremer: scroll ${f.scrollY}, ${f.pernas.join(' / ')} px`);
    for (const f of out.redimensionar.slice(0, 3)) console.log(`   redimensionar (${f.quando}, ${f.largura}): ${JSON.stringify(f.tapa)}`);
    relatorio.push({ ...out, lados, ok, motivos, erros });
    await ctx.close();
  }
} finally {
  await browser.close();
  stopServer();
}
mkdirSync(join(repo, '.qa'), { recursive: true });
writeFileSync(join(repo, '.qa/maquina.json'), JSON.stringify({ url, quando: new Date().toISOString(), relatorio }, null, 1));
console.log(falhou ? 'A máquina ou o rasto tapam conteúdo, ou a máquina treme, salta ou não anda: ver .qa/maquina.json' : 'A máquina e o rasto nunca tapam nada, a máquina não treme nem salta, e o rasto desvanece.');
process.exit(falhou ? 1 : 0);
