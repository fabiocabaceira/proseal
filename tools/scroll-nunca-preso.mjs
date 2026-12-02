#!/usr/bin/env node
/* Proof that no animation holds the scroll (npm run test:scroll), asked by Tomás on 29/11: every scene reacts to the
   scroll while the page keeps running; nothing is pinned.

     node tools/scroll-nunca-preso.mjs [url] [--larguras 375,390,430,768,1280,1440,1920]

   With no url it starts the dev server on port 3048. For each width, in headless Chrome, it fails when:
     1. any element on the page has position sticky (a pinned stage), outside the top bar;
     2. a section of main is taller than what is in it (more than 24 px of empty height beyond its content and padding:
        height spent only to burn scroll);
     3. scrolling down the whole page in steps of 240 px, any big block of main (over a third of the screen tall) does
        not move with the page (it moved less than half the step; a film that scales a little while it goes still moves with the page, a pinned stage
        does not move at all; tall strips rolling inside a small window, like the counters' digit reels, are not blocks: held on screen by CSS or by script).
   The machine's own layers (.obra-mq, .obra-rasto) are left out: they are not content. mailto:, tel:, WhatsApp and forms
   are blocked; Chrome is always closed.
     4. (1/12) a button of the hero is cut by the band below or covered, on arrival or after coming back up (see below). */
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
let url = args.find((a, i) => /^https?:\/\//.test(a) && args[i - 1] !== '--larguras');
const larguras = opt('--larguras', '375,390,430,768,1280,1440,1920').split(',').map(Number);
const ALTURA = { 375: 667, 390: 844, 430: 932, 768: 1024, 1280: 800, 1440: 900, 1920: 1080 };
let chromium;
for (const base of [repo + '/', join(homedir(), 'AgentMaybach/kit/')]) {
  try { ({ chromium } = createRequire(base)('playwright')); break; } catch {}
  try { ({ chromium } = createRequire(base)('playwright-core')); break; } catch {}
}
if (!chromium) { console.error('Falta o Playwright.'); process.exit(2); }
let server = null;
if (!url) {
  url = 'http://127.0.0.1:3048/';
  server = spawn('npx', ['vite', '--port', '3048', '--strictPort', '--host', '127.0.0.1'], { cwd: repo, stdio: 'ignore', detached: true });
  for (let i = 0; i < 80; i++) { try { if ((await fetch(url)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 250)); }
}
const stopServer = () => { if (server) { try { process.kill(-server.pid); } catch {} server = null; } };
process.on('exit', stopServer);

let falhou = false;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  for (const W of larguras) {
    const H = ALTURA[W] ?? Math.round(W * 0.62);
    const phone = W <= 768;
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, isMobile: phone, hasTouch: phone, reducedMotion: 'no-preference' });
    await ctx.addInitScript(() => {
      const fora = /^(mailto|tel|sms|whatsapp):|wa\.me|api\.whatsapp|web\.whatsapp/i;
      window.open = () => null;
      document.addEventListener('click', (e) => { const a = e.target instanceof Element ? e.target.closest('a[href]') : null; if (a && fora.test(a.getAttribute('href') || '')) e.preventDefault(); }, true);
      document.addEventListener('submit', (e) => e.preventDefault(), true);
    });
    await ctx.route(/wa\.me|whatsapp\.com/, (r) => r.abort());
    const page = await ctx.newPage();
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => document.documentElement.classList.contains('titled'), null, { timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(600);
    const estatico = await page.evaluate(() => {
      const nome = (el) => `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''}`;
      const sticky = [];
      for (const el of document.querySelectorAll('body *')) {
        if (el.closest('.bar, .obra-mq, .obra-rasto')) continue;
        if (getComputedStyle(el).position === 'sticky') sticky.push(nome(el));
      }
      const extra = [];
      for (const sec of document.querySelectorAll('main > *')) {
        if (sec.matches('.obra-mq, .obra-rasto, script, style')) continue;
        const r = sec.getBoundingClientRect();
        if (r.height < 2) continue;
        const cs = getComputedStyle(sec);
        let b = r.top;
        for (const c of sec.querySelectorAll('*')) {
          const cr = c.getBoundingClientRect();
          if (cr.height > 0 && getComputedStyle(c).position !== 'fixed') b = Math.max(b, cr.bottom);
        }
        const vazio = r.bottom - (b + parseFloat(cs.paddingBottom) + parseFloat(cs.borderBottomWidth));
        if (vazio > 24) extra.push(`${nome(sec)} com ${Math.round(vazio)} px vazios`);
      }
      return { sticky, extra };
    });
    const presos = [];
    const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    const PASSO = 240;
    for (let y = 0; y + PASSO <= max; y += PASSO) {
      await page.evaluate((y) => scrollTo(0, y), y);
      await page.waitForTimeout(60);
      const antes = await page.evaluate(() => {
        window.__blocos = [];
        const out = [];
        for (const el of document.querySelectorAll('main *')) {
          if (el.closest('.obra-mq, .obra-rasto')) continue;
          /* parts inside a drawing move as the drawing says (the crane's load comes down); the drawing itself is the block */
          if (el instanceof SVGElement && el.ownerSVGElement) continue;
          const r = el.getBoundingClientRect();
          if (r.height < innerHeight / 3 || r.bottom < 0 || r.top > innerHeight) continue;
          /* what is actually seen of it: a tall strip rolling inside a small window (the counters' digit reels) is not
             a block of the page */
          let t = r.top, b = r.bottom;
          for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
            if (getComputedStyle(a).overflow !== 'visible') { const ar = a.getBoundingClientRect(); t = Math.max(t, ar.top); b = Math.min(b, ar.bottom); }
          }
          if (b - t < innerHeight / 3) continue;
          if (getComputedStyle(el).position === 'fixed') continue;
          window.__blocos.push(el);
          out.push(r.top);
        }
        return out;
      });
      await page.evaluate((y) => scrollTo(0, y), y + PASSO);
      await page.waitForTimeout(60);
      const depois = await page.evaluate(() => window.__blocos.map((el) => el.getBoundingClientRect().top));
      const real = (await page.evaluate(() => scrollY)) - y;
      if (real < PASSO * 0.9) continue;
      const nomes = await page.evaluate(() => window.__blocos.map((el) => `${el.tagName.toLowerCase()}${typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/)[0] : ''}`));
      antes.forEach((t, i) => {
        const andou = t - depois[i];
        if (andou < real * 0.5) presos.push(`${nomes[i]} andou ${Math.round(andou)} de ${Math.round(real)} px (scroll ${y})`);
      });
    }
    const motivos = [];
    if (estatico.sticky.length) motivos.push(`sticky: ${estatico.sticky.slice(0, 3).join(', ')}`);
    if (estatico.extra.length) motivos.push(`altura a mais: ${estatico.extra.slice(0, 3).join(', ')}`);
    if (presos.length) motivos.push(`${presos.length} blocos presos ao ecrã: ${[...new Set(presos)].slice(0, 3).join(' | ')}`);
    if (motivos.length) falhou = true;
    console.log(`${motivos.length ? 'CHUMBA' : 'PASSA'} ${W}x${H}${motivos.length ? ' · ' + motivos.join(' · ') : ': nada preso, nenhuma secção com altura a mais'}`);
    await ctx.close();
  }

  /* 4. (1/12, Tomás) the hero's buttons are never cut by the band below: on the first arrival and again after going down
     past the hero and back up (the film then stays full-bleed). Every hero button that is shown must sit whole inside the
     hero and the screen, at least 12 px above the hero's bottom edge, and be the thing on top at its middle (the next
     section, or anything else, may not cover it). Checked also on short and landscape screens, where it used to fail. */
  const ecras = opt('--hero', '375x667,390x844,430x932,844x390,932x430,768x1024,1024x600,1280x720,1280x800,1440x900,1920x1080').split(',').map((v) => v.split('x').map(Number));
  for (const [W, H] of ecras) {
    const phone = W <= 768;
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, isMobile: phone, hasTouch: phone, reducedMotion: 'no-preference' });
    await ctx.addInitScript(() => { window.open = () => null; document.addEventListener('click', (e) => e.preventDefault(), true); });
    const page = await ctx.newPage();
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => document.documentElement.classList.contains('titled'), null, { timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(1400);
    const ver = (quando) => page.evaluate((quando) => {
      const hero = document.querySelector('main > .xh');
      if (!hero) return [];
      const hb = hero.getBoundingClientRect().bottom;
      const mal = [];
      for (const a of hero.querySelectorAll('.xh-go a, .xh-end a')) {
        const cs = getComputedStyle(a);
        const grupo = getComputedStyle(a.parentElement);
        if (cs.display === 'none' || grupo.display === 'none' || grupo.visibility === 'hidden' || parseFloat(grupo.opacity) < 0.5) continue;
        const r = a.getBoundingClientRect();
        if (r.width < 1) continue;
        const nome = `«${a.textContent.trim()}» (${quando})`;
        if (r.bottom > hb - 12 || r.bottom > innerHeight - 4 || r.top < 0) { mal.push(`${nome} cortado: fundo ${Math.round(r.bottom)}, hero acaba em ${Math.round(hb)}`); continue; }
        const topo = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        if (topo && !a.contains(topo) && !topo.closest('#dock, .dock')) mal.push(`${nome} tapado por ${topo.tagName.toLowerCase()}.${String(topo.className).split(' ')[0]}`);
      }
      return mal;
    }, quando);
    const mal = await ver('à chegada');
    for (let y = 0; y <= H * 1.6; y += 60) { await page.evaluate((v) => scrollTo(0, v), y); await page.waitForTimeout(16); }
    for (let y = Math.round(H * 1.6); y >= 0; y -= 60) { await page.evaluate((v) => scrollTo(0, v), y); await page.waitForTimeout(16); }
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(1300);
    mal.push(...await ver('ao voltar acima'));
    if (mal.length) falhou = true;
    console.log(`${mal.length ? 'CHUMBA' : 'PASSA'} hero ${W}x${H}${mal.length ? ' · ' + mal.slice(0, 3).join(' · ') : ': botões do hero inteiros, à chegada e ao voltar'}`);
    await ctx.close();
  }
} finally {
  await browser.close();
  stopServer();
}
console.log(falhou ? 'Há scroll preso ou botões do hero cortados: ver acima.' : 'Nenhuma animação prende o scroll, e os botões do hero nunca ficam cortados.');
process.exit(falhou ? 1 : 0);
