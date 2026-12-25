#!/usr/bin/env node
/* Proof that the galleries of works.html count their photographs and that a photograph opens full screen as it must
   (npm run test:works).

     node tools/galeria-e-ecra-inteiro.mjs [url]

   With no url it starts the dev server on port 3046. In headless Chromium and WebKit, on a 1440 px and on a 390 px
   screen, it fails when:
     1. a gallery that was scrolled to its end does not show its total ("41 / 41"), or does not go back to "01", or the
        arrows of the shortest gallery do not walk it to its total;
     2. a photograph opens a viewer that does not hold that gallery alone: its count, its thumbnails, the name of its
        project, the photograph that was pressed; or the arrow keys leave the gallery;
     3. Tab or Shift+Tab takes the focus out of the open viewer, or the page behind scrolls;
     4. Esc does not close the viewer, or the focus does not go back to the photograph that opened it;
     5. on the 390 px screen the photograph does not take the width of the screen (WebKit sized it by its caption);
     6. in a browser that has no modal dialog the click does not lead to the photograph itself;
     7. the page is not an index: longer than 4 screens on the phone, a cover without its photograph, a cover that does not
        open its project alone at the top, or Back, Reload, "Next project" and "All projects" that do not do what they say.
   It also fails on any error in the console. Photographs are not checked one by one: three galleries are opened.
   Exit codes: 0 all proven, 1 a check failed, 2 it could not run (no Playwright, the port in use). */
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..');
const given = process.argv.slice(2).find((a) => /^https?:\/\//.test(a));
const url = given ? given.replace(/\/*$/, '/') : 'http://127.0.0.1:3046/';

let playwright;
for (const base of [repo + '/', join(homedir(), '.claude/agentmaybach/kit/'), join(homedir(), 'AgentMaybach/kit/')]) {
  try { playwright = createRequire(base)('playwright'); break; } catch {}
}
if (!playwright) { console.error('Falta o Playwright.'); process.exit(2); }

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const answers = async (address) => { try { await fetch(address); return true; } catch { return false; } };

/* node runs Vite itself, with no npx and no shell between them: kill() then stops the very process, on Windows too */
let server = null;
const stopServer = () => { try { server?.kill(); } catch {} };
process.on('exit', stopServer);
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => process.exit(1));
if (!given) {
  if (await answers(url)) { console.error('A porta 3046 já está ocupada: parar o que lá corre e repetir.'); process.exit(2); }
  const vite = join(dirname(createRequire(repo + '/').resolve('vite/package.json')), 'bin/vite.js');
  server = spawn(process.execPath, [vite, '--port', '3046', '--strictPort', '--host', '127.0.0.1'], { cwd: repo, stdio: 'ignore' });
  let up = false;
  for (let i = 0; i < 120 && !up; i++) { up = await answers(url); if (!up) await sleep(250); }
  if (!up) { console.error(`Não arrancou: ${url}`); stopServer(); process.exit(2); }
}

const falhas = [];
const prova = (nome, ok, detalhe = '') => {
  console.log(`${ok ? 'PASSA' : 'CHUMBA'} ${nome}${ok || !detalhe ? '' : ' · ' + detalhe}`);
  if (!ok) falhas.push(nome);
};
const pad = (n) => String(n).padStart(2, '0');
const ECRAS = [{ width: 1440, height: 900 }, { width: 390, height: 844 }];

async function corre(motor, ecra) {
  const onde = `${motor} ${ecra.width}`;
  const telemovel = ecra.width < 900;
  const browser = await playwright[motor].launch();
  const erros = [];
  try {
    const ctx = await browser.newContext({ viewport: ecra, hasTouch: telemovel, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    page.setDefaultTimeout(15000);
    page.on('console', (m) => { if (m.type() === 'error') erros.push(m.text()); });
    page.on('pageerror', (e) => erros.push(e.message));
    await page.goto(url + 'works.html', { waitUntil: 'load' });
    await page.waitForSelector('.pc');
    await sleep(800);

    const galerias = await page.evaluate(() => [...document.querySelectorAll('.sl')].map((g) => ({
      fotos: [...g.querySelectorAll('a.shot')].map((a) => a.getAttribute('href')),
      nome: g.dataset.name ?? '',
    })));
    const naPagina = galerias.reduce((soma, g) => soma + g.fotos.length, 0);
    /* a project shows alone, at its own address: it must be open before its gallery can be used */
    const ids = await page.evaluate(() => [...document.querySelectorAll('.sl')].map((g) => g.closest('.pj').id));
    const abrir = async (p, id) => {
      await p.evaluate((id) => { location.hash = id; }, id);
      await p.waitForFunction((id) => document.getElementById(id)?.offsetHeight > 0, id);
      await sleep(120);
    };

    /* 7 */
    const vista = () => page.evaluate(() => ({
      abertos: [...document.querySelectorAll('.pj')].filter((e) => e.offsetHeight).map((e) => e.id).join(),
      indice: document.querySelector('.pi').offsetHeight > 0,
      y: Math.round(scrollY),
    }));
    const altura = await page.evaluate(() => document.documentElement.scrollHeight / innerHeight);
    if (telemovel) prova(`${onde}: o índice tem no máximo 4 ecrãs`, altura <= 4, `${altura.toFixed(1)} ecrãs`);
    const capas = page.locator('.pc');
    for (let i = 0; i < await capas.count(); i++) await capas.nth(i).scrollIntoViewIfNeeded();
    await page.waitForFunction(() => [...document.querySelectorAll('.pc img')].every((i) => i.complete)).catch(() => {});
    const semFoto = await page.evaluate(() => [...document.querySelectorAll('.pc')].filter((a) => !a.querySelector('img')?.naturalWidth).map((a) => a.getAttribute('href')));
    prova(`${onde}: ${ids.length} projetos, uma capa com fotografia para cada`, (await capas.count()) === ids.length && semFoto.length === 0, semFoto.join(', '));
    const capa = capas.nth(7);
    const alvo = (await capa.getAttribute('href')).slice(1);
    await capa.scrollIntoViewIfNeeded();
    const deixado = (await vista()).y;
    if (telemovel) await capa.tap(); else await capa.click();
    await sleep(500);
    const v1 = await vista();
    prova(`${onde}: a capa abre só o seu projeto, no topo`, v1.abertos === alvo && !v1.indice && v1.y === 0, JSON.stringify(v1));
    await page.goBack();
    await sleep(500);
    const v2 = await vista();
    prova(`${onde}: «voltar» do browser repõe o índice onde estava`, v2.abertos === '' && v2.indice && Math.abs(v2.y - deixado) < 4, JSON.stringify({ ...v2, deixado }));
    await page.goForward();
    await page.reload({ waitUntil: 'load' });
    await page.waitForFunction((id) => document.getElementById(id)?.classList.contains('is-open'), alvo).catch(() => {});
    const v3 = await vista();
    prova(`${onde}: recarregar mantém o projeto aberto`, v3.abertos === alvo && !v3.indice, JSON.stringify(v3));
    await page.locator('.pj.is-open .pj-next a').click();
    await sleep(500);
    const v4 = await vista();
    await page.locator('.pj.is-open .pj-back a').click();
    await sleep(500);
    const v5 = await vista();
    prova(`${onde}: «Next project» abre o seguinte e «All projects» volta ao índice`, v4.abertos === ids[(ids.indexOf(alvo) + 1) % ids.length] && v5.abertos === '' && v5.indice, JSON.stringify([v4, v5]));

    const contador = (i) => page.locator('.sl').nth(i).locator('.sl-count').textContent().then((t) => t.trim());
    /* the row is moved at once, not with the arrows: the count follows the scroll, wherever it comes from */
    const levar = async (i, fim) => {
      await page.locator('.sl').nth(i).locator('.sl-row').evaluate((el, fim) => el.scrollTo({ left: fim ? el.scrollWidth : 0, behavior: 'instant' }), fim);
      await sleep(250);
    };

    /* 1 */
    const mal = [];
    for (let i = 0; i < galerias.length; i++) {
      const n = galerias[i].fotos.length;
      await abrir(page, ids[i]);
      const inicio = await contador(i);
      await levar(i, true);
      const fim = await contador(i);
      await levar(i, false);
      const volta = await contador(i);
      if (inicio !== `01 / ${pad(n)}` || fim !== `${pad(n)} / ${pad(n)}` || volta !== `01 / ${pad(n)}`) mal.push(`${galerias[i].nome || i}: "${inicio}", "${fim}", "${volta}"`);
    }
    prova(`${onde}: as ${galerias.length} galerias contam de 01 ao seu total e voltam a 01`, galerias.length > 0 && mal.length === 0, mal.join(' | '));

    const curta = galerias.reduce((menor, g, i) => (g.fotos.length < galerias[menor].fotos.length ? i : menor), 0);
    const g = page.locator('.sl').nth(curta);
    await abrir(page, ids[curta]);
    await g.scrollIntoViewIfNeeded();
    const passos = [];
    for (let k = 0; k < galerias[curta].fotos.length + 2 && !(await g.locator('.sl-next').isHidden()); k++) {
      await g.locator('.sl-next').click();
      await sleep(700);
      passos.push(await contador(curta));
    }
    const total = galerias[curta].fotos.length;
    prova(`${onde}: as setas levam a galeria mais curta até ao total`, passos.at(-1) === `${pad(total)} / ${pad(total)}` && (await g.locator('.sl-next').isHidden()), passos.join(', '));
    await levar(curta, false);

    /* 2 to 5: the first gallery, the longest and the shortest */
    const longa = galerias.reduce((maior, g, i) => (g.fotos.length > galerias[maior].fotos.length ? i : maior), 0);
    const visor = () => page.evaluate(() => {
      const d = document.querySelector('dialog.pv');
      const img = d?.querySelector('.pv-fig img');
      const caixa = img?.getBoundingClientRect();
      return {
        aberto: Boolean(d?.open) && d.matches(':modal'),
        foto: img?.getAttribute('src') ?? null,
        conta: d?.querySelector('.pv-n')?.textContent ?? null,
        nome: d?.querySelector('.pv-t b')?.textContent ?? null,
        miniaturas: d ? d.querySelectorAll('.pv-thumbs button').length : 0,
        dentro: Boolean(d && document.activeElement && d.contains(document.activeElement)),
        largura: caixa ? Math.round(caixa.width) : 0,
        natural: img?.naturalWidth ?? 0,
        y: Math.round(scrollY),
      };
    });
    for (const i of [...new Set([0, longa, curta])]) {
      const G = galerias[i];
      const n = G.fotos.length;
      const k = Math.min(1, n - 1);
      const galeria = page.locator('.sl').nth(i);
      await abrir(page, ids[i]);
      await galeria.scrollIntoViewIfNeeded();
      await galeria.locator('.sl-row').evaluate((el, k) => el.scrollTo({ left: el.children[k].offsetLeft - el.offsetLeft, behavior: 'instant' }), k);
      await sleep(300);
      const foto = galeria.locator('a.shot').nth(k);
      if (telemovel) await foto.tap(); else await foto.click();
      await page.waitForFunction(() => { const img = document.querySelector('dialog.pv[open] .pv-fig img'); return img && img.complete && img.naturalWidth > 0; }).catch(() => {});
      await sleep(400);
      const v = await visor();
      prova(`${onde}: «${G.nome}» abre só a sua galeria, na fotografia carregada e com o nome do projeto`, v.aberto && v.foto === G.fotos[k] && v.conta === `${pad(k + 1)} / ${pad(n)}` && v.miniaturas === n && n < naPagina && v.nome === G.nome && G.nome !== '', JSON.stringify({ ...v, esperado: `${pad(k + 1)} / ${pad(n)}`, pagina: naPagina }));
      if (telemovel) prova(`${onde}: «${G.nome}»: a fotografia ocupa a largura do ecrã`, v.natural > 0 && v.largura >= ecra.width * 0.85, `${v.largura} px de ${ecra.width}`);

      for (let passo = 0; passo <= k; passo++) await page.keyboard.press('ArrowLeft');
      await sleep(250);
      const antes = await visor();
      await page.keyboard.press('ArrowRight');
      await sleep(250);
      const depois = await visor();
      prova(`${onde}: «${G.nome}»: as setas do teclado dão a volta dentro da galeria`, antes.foto === G.fotos.at(-1) && antes.conta === `${pad(n)} / ${pad(n)}` && depois.foto === G.fotos[0] && depois.conta === `01 / ${pad(n)}`, JSON.stringify({ antes: antes.conta, depois: depois.conta }));

      let fora = 0;
      for (const tecla of [...Array(n + 6).fill('Tab'), ...Array(n + 6).fill('Shift+Tab')]) {
        await page.keyboard.press(tecla);
        if (!(await page.evaluate(() => { const d = document.querySelector('dialog.pv'); const a = document.activeElement; return a === document.body || d.contains(a); }))) fora++;
      }
      await page.mouse.move(ecra.width / 2, ecra.height / 2);
      await page.mouse.wheel(0, 900);
      for (const tecla of ['PageDown', 'End']) await page.keyboard.press(tecla);
      await sleep(300);
      const preso = await visor();
      prova(`${onde}: «${G.nome}»: o Tab fica dentro do visor e a página por trás não anda`, fora === 0 && preso.aberto && preso.y === v.y, JSON.stringify({ fora, y: [v.y, preso.y] }));

      await page.keyboard.press('Escape');
      await sleep(600);
      const fechado = await page.evaluate(([i, k]) => ({
        aberto: Boolean(document.querySelector('dialog.pv')?.open),
        foco: document.activeElement === document.querySelectorAll('.sl')[i].querySelectorAll('a.shot')[k],
        corpo: document.body.style.overflow,
      }), [i, k]);
      prova(`${onde}: «${G.nome}»: Esc fecha e o foco volta à fotografia que abriu`, !fechado.aberto && fechado.foco && fechado.corpo === '', JSON.stringify(fechado));
    }
    await ctx.close();

    /* 6 */
    if (motor === 'chromium' && !telemovel) {
      const velho = await browser.newContext({ viewport: ecra, reducedMotion: 'reduce' });
      await velho.addInitScript(() => { delete HTMLDialogElement.prototype.showModal; });
      const p = await velho.newPage();
      const partiu = [];
      p.on('pageerror', (e) => partiu.push(e.message));
      await p.goto(url + 'works.html', { waitUntil: 'load' });
      await p.waitForSelector('.pc');
      await sleep(800);
      await abrir(p, ids[0]);
      const destino = new URL(galerias[0].fotos[0], url + 'works.html').href;
      await p.locator('.sl').first().locator('a.shot').first().click();
      await p.waitForURL(destino, { timeout: 8000 }).catch(() => {});
      prova(`${onde}: num browser sem diálogo modal, a fotografia abre pelo seu link`, p.url() === destino && !partiu.some((m) => /showModal/.test(m)), JSON.stringify({ url: p.url(), partiu }));
      await velho.close();
    }
    prova(`${onde}: consola sem erros`, erros.length === 0, erros.slice(0, 3).join(' | '));
  } catch (e) {
    prova(`${onde}: o teste correu até ao fim`, false, e.message.split('\n')[0]);
  } finally {
    await browser.close();
  }
}

try {
  for (const motor of ['chromium', 'webkit']) for (const ecra of ECRAS) await corre(motor, ecra);
} finally {
  stopServer();
}
console.log(falhas.length ? `As galerias falham em ${falhas.length} ponto(s): ver acima.` : 'As galerias contam bem e o visor fica na sua galeria, prende o teclado, fecha e devolve o foco, nos dois motores.');
process.exit(falhas.length ? 1 : 0);
