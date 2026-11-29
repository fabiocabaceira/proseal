#!/usr/bin/env node
/* Proof that the excavator never covers anything (npm run test:maquina).

     node tools/maquina-nunca-tapa.mjs [url] [--larguras 390,768,1280,1440] [--passo 36]

   With no url it starts the dev server on port 3047 and stops it at the end. For each width it opens the landing page in
   headless Chrome, waits for the opening and the route, then scrolls down in small steps and back up, and also throws a
   few hard flings. At every sample it reads every line of text, image, video, svg, link, button, form control and
   painted box on screen (tools/obstaculos.js, written apart from the site's own planner) and fails if the machine's box
   meets any of them by more than half a pixel. It also fails when the machine never shows, or, where there are margins,
   never changes side. A report goes to .qa/maquina.json. Chrome is always closed, also on error. */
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
let url = args.find((a, i) => /^https?:\/\//.test(a) && !['--larguras', '--passo'].includes(args[i - 1]));
const larguras = opt('--larguras', '390,768,1280,1440').split(',').map(Number);
const PASSO = Number(opt('--passo', '36'));
const ALTURA = { 390: 844, 768: 1024, 1280: 800, 1440: 900 };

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

/* runs in the page: the machine's box on screen and everything it touches */
const sample = () => {
  const mq = document.querySelector('.mq');
  if (!mq || !mq.classList.contains('on') || getComputedStyle(mq).visibility === 'hidden') return { vis: false };
  const svg = mq.querySelector('svg');
  const r = svg.getBoundingClientRect();
  const vw = document.documentElement.clientWidth, vh = innerHeight;
  const box = { l: Math.max(0, r.left), t: Math.max(0, r.top), r: Math.min(vw, r.right), b: Math.min(vh, r.bottom) };
  if (box.r - box.l < 1 || box.b - box.t < 1) return { vis: false };
  const obs = window.__obstaculos(mq.closest('.obra-mq'));
  const hits = [];
  for (const o of obs) {
    const w = Math.min(box.r, o.r) - Math.max(box.l, o.l);
    const h = Math.min(box.b, o.b) - Math.max(box.t, o.t);
    if (w > 0.5 && h > 0.5) hits.push({ quem: o.quem, tipo: o.tipo, txt: o.txt, w: +w.toFixed(1), h: +h.toFixed(1) });
  }
  return { vis: true, cx: (r.left + r.right) / 2, cy: (r.top + r.bottom) / 2, hits, y: scrollY };
};

const relatorio = [];
let falhou = false;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  for (const W of larguras) {
    const H = ALTURA[W] ?? Math.round(W * 0.62);
    const phone = W <= 768;
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, isMobile: phone, hasTouch: phone, reducedMotion: 'no-preference' });
    const page = await ctx.newPage();
    const erros = [];
    page.on('pageerror', (e) => erros.push(e.message));
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => document.documentElement.classList.contains('titled') && document.documentElement.dataset.maquina, null, { timeout: 20000 });
    await page.addScriptTag({ content: obstaculosJs });
    const modo = await page.evaluate(() => document.documentElement.dataset.maquina);
    const frames = (n) => page.evaluate((n) => new Promise((res) => { let k = 0; const f = () => (++k >= n ? res() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
    const settle = () => page.waitForFunction(() => window.__maquina?.parada(), null, { timeout: 4000 }).catch(() => {});
    const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);

    const out = { largura: W, altura: H, modo, amostras: 0, visiveis: 0, lados: new Set(), falhas: [] };
    const check = async (etiqueta) => {
      const s = await page.evaluate(sample);
      out.amostras++;
      if (!s.vis) return;
      out.visiveis++;
      out.lados.add(s.cx < W / 2 ? 'esquerda' : 'direita');
      if (s.hits.length) out.falhas.push({ etiqueta, scrollY: s.y, maquina: [Math.round(s.cx), Math.round(s.cy)], tapa: s.hits.slice(0, 3) });
    };

    /* down, in small steps: two frames in (the machine still moving) and, every sixth step, at rest */
    for (let y = 0, i = 0; y <= max + PASSO; y += PASSO, i++) {
      await page.evaluate((y) => scrollTo(0, y), Math.min(y, max));
      await frames(2);
      await check('a descer');
      if (i % 6 === 5) { await settle(); await check('parada'); }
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

    const lados = [...out.lados];
    const pct = out.amostras ? out.visiveis / out.amostras : 0;
    const motivos = [];
    if (out.falhas.length) motivos.push(`${out.falhas.length} amostras a tapar conteúdo`);
    if (!out.visiveis) motivos.push('a máquina nunca apareceu');
    if (modo === 'vias' && lados.length < 2) motivos.push('nunca trocou de lado');
    if (erros.length) motivos.push(`erros na página: ${erros.slice(0, 2).join(' | ')}`);
    const ok = !motivos.length;
    if (!ok) falhou = true;
    console.log(`${ok ? 'PASSA' : 'CHUMBA'} ${W}x${H} ${modo}: ${out.amostras} amostras, à vista em ${(pct * 100).toFixed(0)} %, lados ${lados.join('+') || 'nenhum'}${motivos.length ? ' · ' + motivos.join(' · ') : ''}`);
    for (const f of out.falhas.slice(0, 4)) console.log(`   scroll ${f.scrollY} (${f.etiqueta}), máquina em ${f.maquina}: ${f.tapa.map((h) => `${h.tipo} ${h.quem}${h.txt ? ` «${h.txt}»` : ''} ${h.w}x${h.h}`).join('; ')}`);
    relatorio.push({ ...out, lados, ok, motivos, erros });
    await ctx.close();
  }
} finally {
  await browser.close();
  stopServer();
}
mkdirSync(join(repo, '.qa'), { recursive: true });
writeFileSync(join(repo, '.qa/maquina.json'), JSON.stringify({ url, quando: new Date().toISOString(), relatorio }, null, 1));
console.log(falhou ? 'A máquina tapa conteúdo ou não anda: ver .qa/maquina.json' : 'A máquina nunca tapa nada.');
process.exit(falhou ? 1 : 0);
