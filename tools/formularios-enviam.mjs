#!/usr/bin/env node
/* Proof that the two forms send (npm run test:forms): the quote on quote.html and the application on careers.html,
   through the forms endpoint (server/) into its test mailbox. No message leaves the machine.

     node tools/formularios-enviam.mjs [url]

   With no url it starts the dev server on port 3049 with VITE_FORMS_ENDPOINT set, and a second one on port 3047 with
   no endpoint address, which is the site as it is published while that address is not set. A url is a site that was
   built or is served with VITE_FORMS_ENDPOINT=http://127.0.0.1:8791/; the checks of 11 are then skipped, and it says
   so. Either way it starts the endpoint (port 8791) and the test mailbox (port 2525) itself, with server/dev.mjs, and
   a second endpoint (port 8792) with the limits of production; they need `npm ci --prefix server` once.
   For each form, in headless Chrome on a 390 px screen, it fails when:
     1. a submit of the empty form, or of a step whose required answers are missing, shows no error tied to its field,
        or sends;
     2. a telephone that is not one ("ab", five digits, sixteen digits, letters) or an email that is not one is
        accepted, or, on careers, a CV of the wrong kind, empty or over 5 MB; or a telephone pasted with no-break
        spaces is refused;
     3. a valid submit shows success before the endpoint answered, or the mail in the mailbox lacks an answer, the
        Source line or, on careers, the CV byte for byte, or the draft is still in sessionStorage afterwards;
     4. a double click and Enter while it sends make a second request or a second mail, or Enter on an earlier step
        sends or shows an error;
     5. a refusal by the endpoint (422) does not come back to its field with the focus, or counts as sent, or is lost
        from a field of another step;
     6. a refresh loses the text that was typed, or, on careers, brings the CV back, finds it in the storage or does
        not ask for it again; or the job named in a link comes back over a later choice;
     7. with the endpoint stopped, the form says it was sent, loses an answer or the CV, or does not offer the
        pre-filled mailto link and the telephone;
     8. the trap field can be seen, read by a screen reader or reached with Tab, the request does not carry it, or the
        last step lacks the privacy notice;
     9. the visitor who gave an email does not get one confirmation, automatic, with the reference and none of the
        text that was typed; or the next application still holds the CV of the one before;
    10. an answer 429, or a 502 because the mail server refused, counts as sent, loses an answer or the CV, or the
        telephone link of that panel becomes the lead source; or a CV that changed on the disk reads as a lost
        connection; or a page that comes back from the back-forward cache still shows a draft that is gone;
    11. the site with no endpoint address tries to send, or does not hand the message to the visitor's email app.
   Straight to the endpoint, with no browser, it fails when: a filled trap, a website that is not listed, a wrong or
   missing answer, a body or a CV over the limit, or a fourth request in the window (also from one IPv6 network) gets
   a mail through; a line break in an answer opens a mail header or a line of its own; a quote with no email gets a
   confirmation; or a ninth upload at once is taken in.
   It also fails on any JavaScript error in the console. It stops everything it started, also when it fails.
   Exit codes: 0 all proven, 1 a check failed, 2 it could not run (no Playwright, a port in use, server/ not installed). */
import { spawn } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { connect } from 'node:net';
import { homedir, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..');
const ENDPOINT = 'http://127.0.0.1:8791/';
/* a second endpoint on the same test mailbox, with the limits of production: the requests with no browser go to it */
const STRICT = 'http://127.0.0.1:8792/';
/* the site with no endpoint address */
const BARE = 'http://127.0.0.1:3047/';
const given = process.argv.slice(2).find((a) => /^https?:\/\//.test(a));
const url = given ? given.replace(/\/*$/, '/') : 'http://127.0.0.1:3049/';
const origem = new URL(url).origin;

let chromium;
for (const base of [repo + '/', join(homedir(), '.claude/agentmaybach/kit/'), join(homedir(), 'AgentMaybach/kit/')]) {
  try { ({ chromium } = createRequire(base)('playwright')); break; } catch {}
  try { ({ chromium } = createRequire(base)('playwright-core')); break; } catch {}
}
if (!chromium) { console.error('Falta o Playwright.'); process.exit(2); }

let readMailbox, emptyMailbox;
try {
  ({ readMailbox, emptyMailbox } = await import(pathToFileURL(join(repo, 'server/sink.mjs')).href));
} catch {
  console.error('Falta instalar o endpoint: npm ci --prefix server');
  process.exit(2);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const answers = async (address) => { try { await fetch(address); return true; } catch { return false; } };
const until = async (address, yes) => { for (let i = 0; i < 120; i++) { if (await answers(address) === yes) return true; await sleep(250); } return false; };

/* node runs each file itself, with no npx and no shell between them: kill() then stops the very process, on Windows too */
const started = new Set();
function start(file, args, env) {
  const child = spawn(process.execPath, [file, ...args], { cwd: repo, env: { ...process.env, ...env }, stdio: 'ignore' });
  started.add(child);
  child.once('exit', () => started.delete(child));
  return child;
}
const stop = (child) => new Promise((done) => {
  if (!started.has(child)) return done();
  child.once('exit', done);
  child.kill();
});
const stopAll = () => { for (const child of started) { try { child.kill(); } catch {} } };
process.on('exit', stopAll);
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => process.exit(1));

for (const [address, port] of [[ENDPOINT + 'health', 8791], [STRICT + 'health', 8792], ...(given ? [] : [[url, 3049], [BARE, 3047]])]) {
  if (await answers(address)) { console.error(`A porta ${port} já está ocupada: parar o que lá corre e repetir.`); process.exit(2); }
}
await emptyMailbox();
const endpoint = start('server/dev.mjs', [], { ALLOWED_ORIGINS: origem, RATE_LIMIT_MAX: '1000' });
/* server/index.mjs alone is the endpoint with no mailbox of its own: these are the mail settings of server/dev.mjs */
const CORREIO = { MAIL_FROM: 'ProSeal website <website@proseal.test>', MAIL_TO_QUOTES: 'quotes@proseal.test', MAIL_TO_CAREERS: 'careers@proseal.test', SMTP_HOST: '127.0.0.1', SMTP_USER: '', SMTP_PASS: '', HOST: '127.0.0.1', ALLOWED_ORIGINS: origem };
const rigoroso = start('server/index.mjs', [], { ...CORREIO, PORT: '8792', SMTP_PORT: '2525', RATE_LIMIT_MAX: '3', RATE_LIMIT_WINDOW_S: '600', TRUST_PROXY: '1' });
const vite = given ? '' : join(dirname(createRequire(repo + '/').resolve('vite/package.json')), 'bin/vite.js');
if (!given) start(vite, ['--port', '3049', '--strictPort', '--host', '127.0.0.1'], { VITE_FORMS_ENDPOINT: ENDPOINT });
let pronto = (await until(ENDPOINT + 'health', true)) && (await until(STRICT + 'health', true)) && (await until(url, true));
/* one dev server after the other: two that start together prepare the same dependencies at the same time */
if (pronto && !given) {
  start(vite, ['--port', '3047', '--strictPort', '--host', '127.0.0.1'], { VITE_FORMS_ENDPOINT: '' });
  pronto = await until(BARE, true);
}
if (!pronto) {
  console.error(`Não arrancou: ${ENDPOINT} (endpoint, com a caixa de teste na porta 2525), ${STRICT} (endpoint com os limites de produção), ${url} (site) ou ${BARE} (site sem endereço de endpoint).`);
  stopAll();
  process.exit(2);
}

const falhas = [];
const erros = [];
const prova = (nome, ok, detalhe = '') => {
  console.log(`${ok ? 'PASSA' : 'CHUMBA'} ${nome}${ok || !detalhe ? '' : ' · ' + detalhe}`);
  if (!ok) falhas.push(nome);
};

const CALL = 'a[href="tel:+35020047974"]';
const MAILTO = 'a[href^="mailto:info@prosealconstruction.com?"]';
const PDF = Buffer.concat([Buffer.from('%PDF-1.4\n'), randomBytes(30_000), Buffer.from('\n%%EOF\n')]);
const CV = { name: 'CV Rui Teste.pdf', mimeType: 'application/pdf', buffer: PDF };

const QUOTE = {
  nome: 'orçamento', pagina: 'quote.html?utm_source=teste', form: '#quoteForm', rascunho: 'draft:quote', caixa: 'quotes@proseal.test',
  escolha: 'New build',
  passos: [
    { '#qf-place': 'Main Street 1', '#qf-details': 'A new kitchen\nand a bathroom' },
    { '#qf-name': 'Ana Teste', '#qf-phone': '+350 200 12345', '#qf-email': 'ana.teste@example.com' },
  ],
  linhas: ['Project: New build', 'Location: Main Street 1', 'A new kitchen', 'and a bathroom', 'Name: Ana Teste', 'Phone: +350 200 12345', 'Email: ana.teste@example.com', 'Source: utm:teste'],
};
const APPLY = {
  nome: 'candidatura', pagina: 'careers.html?utm_source=teste', form: '#applyForm', rascunho: 'draft:apply', caixa: 'careers@proseal.test',
  escolha: 'Electrician',
  passos: [
    { '#af-name': 'Rui Teste', '#af-email': 'rui.teste@example.com' },
    { '#af-phone': '(+351) 912-345-678', '#af-message': 'Ten years on site.\nAvailable in March.' },
  ],
  linhas: ['Role: Electrician', 'Name: Rui Teste', 'Email: rui.teste@example.com', 'Phone: (+351) 912-345-678', 'Ten years on site.', 'Available in March.', 'Source: utm:teste / careers-apply', 'CV: CV_Rui_Teste.pdf'],
  cv: true,
};

const browser = await chromium.launch({ channel: 'chrome', headless: true }).catch(() => chromium.launch({ headless: true }));
try {
  /* a new context each time: its own sessionStorage, so no draft of another check */
  const abrir = async (f, { site = url, pagina = f.pagina } = {}) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    page.setDefaultTimeout(15000);
    /* a request that fails is the browser's own line in the console, not an error of the page's script */
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) erros.push(`${f.nome}: ${m.text()}`); });
    page.on('pageerror', (e) => erros.push(`${f.nome}: ${e.message}`));
    /* n: the requests to the endpoint; todos: every POST the page makes, wherever it goes */
    const pedidos = { n: 0, todos: 0 };
    page.on('request', (r) => { if (r.method() !== 'POST') return; pedidos.todos++; if (r.url().startsWith(ENDPOINT)) pedidos.n++; });
    await page.goto(site + pagina, { waitUntil: 'networkidle' });
    if (f.cv) await page.click('a[data-cta="careers-apply"]');
    return { ctx, page, pedidos };
  };
  const campo = (page, sel) => page.evaluate((sel) => {
    const el = document.querySelector(sel);
    const ids = (el?.getAttribute('aria-describedby') ?? '').split(' ').filter(Boolean);
    return {
      mal: el?.getAttribute('aria-invalid') === 'true',
      erro: ids.map((id) => document.querySelector(`#${id}.qf-err`)?.textContent ?? '').join('').trim(),
      foco: document.activeElement === el || Boolean(el?.contains(document.activeElement)),
    };
  }, sel);
  const submeter = (page, f) => page.evaluate((form) => document.querySelector(form).requestSubmit(), f.form);
  const botao = (f) => `${f.form} button[type="submit"]:not([hidden])`;
  const seguir = (page, f) => page.click(`${f.form} .qf-nav .qf-go:not([hidden])`);
  const estado = (page, f) => page.getAttribute(f.form, 'data-state');
  const escolher = async (page, f) => {
    await page.locator(`${f.form} .opts label`, { hasText: f.escolha }).click();
    await page.waitForSelector(Object.keys(f.passos[0])[0]);
  };
  const escrever = async (page, valores) => { for (const [sel, valor] of Object.entries(valores)) await page.fill(sel, valor); };
  /* every answer, as far as the last step, with nothing sent */
  const preencher = async (page, f, { cv = f.cv } = {}) => {
    await escolher(page, f);
    await escrever(page, f.passos[0]);
    await seguir(page, f);
    await escrever(page, f.passos[1]);
    if (cv) await page.setInputFiles('#af-cv', CV);
  };
  const paraProSeal = async (f) => (await readMailbox()).filter((m) => m.envelope.to.includes(f.caixa));
  const cabecalho = (mail, nome) => mail?.headers.find((h) => h.name === nome)?.line ?? '';
  /* the panel that takes the place of the form when a send ends, well or badly */
  const painel = (page, f) => page.evaluate(([form, mailto, call]) => ({
    estado: document.querySelector(form).dataset.state,
    papel: document.querySelector(`${form} .qf-ok`).getAttribute('role'),
    titulo: document.querySelector(`${form} .qf-ok-t`).textContent,
    texto: document.querySelector(`${form} .qf-ok`).textContent,
    foco: document.activeElement === document.querySelector(`${form} .qf-ok-t`),
    mailto: decodeURIComponent(document.querySelector(`${form} ${mailto}`)?.getAttribute('href') ?? ''),
    telefone: document.querySelector(`${form} ${call}`)?.textContent ?? '',
  }), [f.form, MAILTO, CALL]);
  /* the mailto body is the one of before the endpoint: the answers, and on the quote the source */
  const linhasDoMailto = (f) => f.linhas.filter((linha) => !/^(CV|Source): /.test(linha) || (!f.cv && linha.startsWith('Source')));

  /* one scene, one context: a scene that breaks is one failure and does not hide the others */
  const cena = async (nome, f, corre, onde) => {
    await emptyMailbox();
    const aberto = await abrir(f, onde);
    try { await corre(f, aberto); } catch (e) { prova(`${f.nome}: a cena «${nome}» correu até ao fim`, false, e.message.split('\n')[0]); }
    await aberto.ctx.close();
  };

  /* the trap field of lib/send.ts: one pixel, outside the accessibility tree, and Tab never stops on it. It is the
     first field of the form, so Shift+Tab from the first choice is where a stop would show. */
  async function armadilha(page, f) {
    const sel = `${f.form} input[name="subject"]`;
    const caixa = await page.evaluate((sel) => {
      const el = document.querySelector(sel);
      const r = el?.closest('.qf-trap')?.getBoundingClientRect();
      return el && r ? { largura: r.width, altura: r.height, escondido: Boolean(el.closest('[aria-hidden="true"]')), tab: el.tabIndex, valor: el.value } : null;
    }, sel);
    await page.focus(`${f.form} .opts input`);
    const paragens = [];
    for (const tecla of ['Shift+Tab', 'Shift+Tab', 'Tab', 'Tab', 'Tab', 'Tab']) {
      await page.keyboard.press(tecla);
      paragens.push(await page.evaluate((sel) => document.activeElement === document.querySelector(sel), sel));
    }
    prova(`${f.nome}: o campo armadilha tem um píxel, fica fora da leitura de ecrã e o Tab nunca pára nele`, Boolean(caixa) && caixa.largura <= 1 && caixa.altura <= 1 && caixa.escondido && caixa.tab === -1 && caixa.valor === '' && !paragens.includes(true), JSON.stringify({ caixa, paragens }));
  }

  const TELEFONES_MAUS = ['ab', '12345', '1234567890123456', 'abc1234567'];
  const EMAILS_MAUS = ['isto-nao-e-email', 'john..smith@example.com'];

  async function vazioEInvalido(f, { page, pedidos }) {
    const grupo = `${f.form} [role="radiogroup"]`;
    await submeter(page, f);
    await page.waitForFunction((g) => document.querySelector(g)?.getAttribute('aria-invalid') === 'true', grupo).catch(() => {});
    const primeiro = await campo(page, grupo);
    prova(`${f.nome}: formulário vazio mostra o erro na escolha e não envia`, primeiro.mal && primeiro.erro.startsWith('Please choose') && primeiro.foco && pedidos.n === 0, JSON.stringify({ ...primeiro, pedidos: pedidos.n }));
    await armadilha(page, f);

    await escolher(page, f);
    if (f.cv) {
      /* careers asks for the name and the email on the second step */
      await submeter(page, f);
      const nome = await campo(page, '#af-name');
      const email = await campo(page, '#af-email');
      prova('candidatura: passo sem nome nem email mostra os dois erros, foco no primeiro, e não envia', nome.mal && nome.erro === 'Please enter your name.' && nome.foco && email.mal && email.erro === 'Please enter an email address so that we can reply.' && pedidos.n === 0, JSON.stringify({ nome, email }));
      for (const email of EMAILS_MAUS) {
        await escrever(page, { '#af-name': 'Rui Teste', '#af-email': email });
        await seguir(page, f);
        const mau = await campo(page, '#af-email');
        prova(`candidatura: email «${email}» recusado`, mau.mal && mau.erro === 'Please check the email address.' && mau.foco && !(await page.locator('#af-phone').count()), JSON.stringify(mau));
      }
      await escrever(page, f.passos[0]);
      await seguir(page, f);
      for (const telefone of TELEFONES_MAUS) {
        await page.fill('#af-phone', telefone);
        await page.click(botao(f));
        const mauTel = await campo(page, '#af-phone');
        prova(`candidatura: telefone «${telefone}» recusado`, mauTel.mal && mauTel.erro === 'Please enter a valid phone number, with 7 to 15 digits.' && mauTel.foco && pedidos.n === 0, JSON.stringify(mauTel));
      }
      await page.setInputFiles('#af-cv', { name: 'cv.txt', mimeType: 'text/plain', buffer: Buffer.from('texto') });
      const tipo = await campo(page, '#af-cv');
      await page.setInputFiles('#af-cv', { name: 'cv.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(5 * 1024 * 1024 + 1, 37) });
      const peso = await campo(page, '#af-cv');
      prova('candidatura: CV de tipo errado e CV acima de 5 MB recusados no browser', tipo.mal && tipo.erro === 'Please attach your CV as a PDF, DOC or DOCX file.' && peso.mal && peso.erro === 'Your CV must be 5 MB or smaller.' && !(await page.locator('.af-file-on').count()), JSON.stringify({ tipo, peso }));
      await page.setInputFiles('#af-cv', { name: 'cv.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(0) });
      const oco = await campo(page, '#af-cv');
      prova('candidatura: CV vazio recusado no browser', oco.mal && oco.erro === 'This file is empty. Please choose your CV again.' && !(await page.locator('.af-file-on').count()), JSON.stringify(oco));
    } else {
      await seguir(page, f);
      await page.click(botao(f));
      const nome = await campo(page, '#qf-name');
      const telefone = await campo(page, '#qf-phone');
      prova('orçamento: envio sem nome nem telefone mostra os dois erros, foco no primeiro, e não envia', nome.mal && nome.erro === 'Please enter your name.' && nome.foco && telefone.mal && telefone.erro === 'Please enter a phone number so that we can reach you.' && pedidos.n === 0, JSON.stringify({ nome, telefone }));
      await page.fill('#qf-name', 'Ana Teste');
      for (const numero of TELEFONES_MAUS) {
        await page.fill('#qf-phone', numero);
        await page.click(botao(f));
        const mauTel = await campo(page, '#qf-phone');
        prova(`orçamento: telefone «${numero}» recusado`, mauTel.mal && mauTel.erro === 'Please enter a valid phone number, with 7 to 15 digits.' && mauTel.foco && pedidos.n === 0, JSON.stringify(mauTel));
      }
      /* a number copied from a web page or a signature brings no-break spaces with it */
      await page.fill('#qf-phone', '+350\u00a0200\u202f12345');
      for (const email of EMAILS_MAUS) {
        await page.fill('#qf-email', email);
        await page.click(botao(f));
        const mau = await campo(page, '#qf-email');
        prova(`orçamento: email «${email}» recusado (o campo continua opcional)`, mau.mal && mau.erro === 'Please check the email address, or leave it empty.' && mau.foco && pedidos.n === 0, JSON.stringify(mau));
      }
      const colado = await campo(page, '#qf-phone');
      prova('orçamento: telefone colado com espaços que não quebram é aceite', !colado.mal && colado.erro === '', JSON.stringify(colado));
    }
    prova(`${f.nome}: nada chegou à caixa com respostas em falta ou inválidas`, (await readMailbox()).length === 0 && pedidos.n === 0 && (await estado(page, f)) === 'idle');
  }

  async function enviaUmaVez(f, { page, pedidos }) {
    await escolher(page, f);
    await escrever(page, f.passos[0]);
    /* Enter in a field of an earlier step is "continue": left to the browser, it would press the hidden send button */
    await page.press(Object.keys(f.passos[0])[0], 'Enter');
    await page.waitForSelector(Object.keys(f.passos[1])[0]).catch(() => {});
    await sleep(300);
    prova(`${f.nome}: Enter num passo anterior avança um passo, sem enviar e sem erros`, pedidos.n === 0 && (await estado(page, f)) === 'idle' && (await page.locator(Object.keys(f.passos[1])[0]).count()) === 1 && !(await page.locator(`${f.form} [aria-invalid="true"], ${f.form} .qf-ok`).count()), `pedidos ${pedidos.n}`);
    await escrever(page, f.passos[1]);
    if (f.cv) await page.setInputFiles('#af-cv', CV);

    const aviso = await page.evaluate((form) => {
      const a = document.querySelector(`${form} .qf-legal a`);
      return a ? { href: a.href, alvo: a.target, rel: a.rel, texto: a.closest('.qf-legal').textContent, visivel: a.getClientRects().length > 0 } : null;
    }, f.form);
    let politica = '';
    if (aviso) {
      const outra = await page.context().newPage();
      await outra.goto(aviso.href, { waitUntil: 'load' }).catch(() => {});
      politica = (await outra.locator('h1').first().textContent().catch(() => '')) ?? '';
      await outra.close();
    }
    prova(`${f.nome}: o último passo mostra o aviso de privacidade, e a política abre noutro separador`, Boolean(aviso) && aviso.visivel && /privacy policy/.test(aviso.texto) && /\/privacy\.html$/.test(aviso.href) && aviso.alvo === '_blank' && /noopener/.test(aviso.rel) && /Privacy/.test(politica), JSON.stringify({ ...aviso, politica }));

    await page.evaluate((form) => {
      const el = document.querySelector(form);
      window.__enviado = 0;
      new MutationObserver(() => { if (!window.__enviado && el.dataset.state === 'sent') window.__enviado = Date.now(); }).observe(el, { attributes: true, attributeFilter: ['data-state'] });
      /* what the page hands to fetch: the names and the text values of the request */
      const real = window.fetch;
      window.__corpo = null;
      window.fetch = (address, options) => {
        if (options?.body instanceof FormData) window.__corpo = [...options.body.entries()].map(([name, value]) => [name, typeof value === 'string' ? value : `ficheiro de ${value.size} bytes`]);
        return real(address, options);
      };
    }, f.form);
    /* the request waits here, so what the form shows while it sends can be read */
    let soltar;
    const espera = new Promise((r) => { soltar = r; });
    await page.route((u) => u.href.startsWith(ENDPOINT), async (route) => { await espera; await route.continue(); });

    await page.dblclick(botao(f));
    await page.waitForFunction((form) => document.querySelector(form).dataset.state === 'sending', f.form);
    /* forced: Playwright waits for a button that says aria-disabled, and a person's finger does not */
    await page.click(botao(f), { force: true });
    await page.press(Object.keys(f.passos[1])[0], 'Enter');
    await sleep(300);
    const ocupado = await page.evaluate((b) => { const el = document.querySelector(b); return { busy: el?.getAttribute('aria-busy'), disabled: el?.getAttribute('aria-disabled'), texto: el?.textContent.trim() }; }, botao(f));
    prova(`${f.nome}: a enviar, o botão diz que está ocupado e ainda não há sucesso`, ocupado.busy === 'true' && ocupado.disabled === 'true' && ocupado.texto === 'Sending…' && !(await page.locator(`${f.form} .qf-ok`).count()) && (await readMailbox()).length === 0, JSON.stringify(ocupado));
    soltar();
    await page.waitForSelector(`${f.form} .qf-ok`);
    const fim = await page.evaluate((form) => ({
      estado: document.querySelector(form).dataset.state,
      titulo: document.querySelector(`${form} .qf-ok-t`).textContent,
      texto: document.querySelector(`${form} .qf-ok-p`).textContent,
      foco: document.activeElement === document.querySelector(`${form} .qf-ok-t`),
      papel: document.querySelector(`${form} .qf-ok`).getAttribute('role'),
      quando: window.__enviado,
    }), f.form);
    const mails = await paraProSeal(f);
    const mail = mails[0];
    const ref = /\b[QA]-[0-9A-Z]{8}\b/.exec(fim.texto)?.[0];
    prova(`${f.nome}: sucesso só depois de o mail estar na caixa, anunciado e com a referência do mail`, fim.estado === 'sent' && /has been sent/.test(fim.titulo) && fim.foco && fim.papel === 'status' && Boolean(mail) && Boolean(ref) && mail.subject.includes(`[${ref}]`) && fim.quando >= Date.parse(mail.receivedAt), JSON.stringify({ ...fim, recebido: mail && Date.parse(mail.receivedAt), assunto: mail?.subject }));
    prova(`${f.nome}: duplo clique, novo clique e Enter fazem um só pedido e um só mail`, pedidos.n === 1 && mails.length === 1, `pedidos ${pedidos.n}, mails ${mails.length}`);
    const faltam = f.linhas.filter((linha) => !mail?.text.includes(linha));
    prova(`${f.nome}: o mail leva as respostas e a linha Source`, Boolean(mail) && faltam.length === 0, `em falta: ${faltam.join(' | ')}`);
    if (f.cv) {
      const anexo = mail?.attachments[0];
      prova('candidatura: o CV chega em anexo, byte a byte', mail?.attachments.length === 1 && anexo.filename === 'CV_Rui_Teste.pdf' && anexo.size === PDF.length && anexo.sha256 === createHash('sha256').update(PDF).digest('hex') && /together with your CV/.test(fim.texto), JSON.stringify(anexo));
    }
    prova(`${f.nome}: o rascunho sai do sessionStorage depois de enviado`, (await page.evaluate((k) => sessionStorage.getItem(k), f.rascunho)) === null);
    const corpo = await page.evaluate(() => window.__corpo);
    prova(`${f.nome}: o pedido leva o campo armadilha, vazio`, Array.isArray(corpo) && corpo.some(([name, value]) => name === 'subject' && value === ''), JSON.stringify(corpo?.map(([name]) => name)));

    /* the confirmation leaves after the answer to the form, so it reaches the mailbox a moment later */
    const visitante = Object.entries({ ...f.passos[0], ...f.passos[1] }).find(([sel]) => sel.endsWith('-email'))[1];
    const aoVisitante = async () => (await readMailbox()).filter((m) => m.envelope.to.includes(visitante));
    for (let i = 0; i < 40 && !(await aoVisitante()).length; i++) await sleep(250);
    await sleep(500);
    const notas = await aoVisitante();
    const nota = notas[0];
    const escrito = [f.escolha, ...Object.values({ ...f.passos[0], ...f.passos[1] }).filter((valor) => valor !== visitante).flatMap((valor) => valor.split('\n'))];
    const repetido = escrito.filter((valor) => `${nota?.subject}\n${nota?.text}`.includes(valor));
    prova(`${f.nome}: quem deu o email recebe uma só confirmação, automática, com a referência e sem nada do que escreveu`, notas.length === 1 && (await readMailbox()).length === 2 && /auto-generated/.test(cabecalho(nota, 'auto-submitted')) && nota.subject.includes(`[${ref}]`) && nota.text.includes(ref) && repetido.length === 0 && nota.attachments.length === 0 && nota.replyTo.includes(f.caixa), JSON.stringify({ confirmacoes: notas.length, assunto: nota?.subject, automatico: cabecalho(nota, 'auto-submitted'), repetido, resposta: nota?.replyTo }));

    if (f.cv) {
      await page.click(`${f.form} .qf-ok-again`);
      await escolher(page, f);
      await escrever(page, f.passos[0]);
      await seguir(page, f);
      await page.waitForSelector('#af-phone');
      const outra = await page.evaluate(() => ({ ficheiros: document.querySelector('#af-cv')?.files.length ?? null, mostrado: Boolean(document.querySelector('.af-file-on')) }));
      prova('candidatura: uma segunda candidatura começa sem o CV da primeira', outra.ficheiros === 0 && !outra.mostrado, JSON.stringify(outra));
    }
  }

  /* What the endpoint refuses goes back to its field. On careers the endpoint reads the first bytes of the CV, which
     the browser does not. On the quote the two sides agree on every rule, so there the refusal is played. */
  async function recusaDoServidor(f, { page }) {
    await preencher(page, f);
    const sel = f.cv ? '#af-cv-off' : '#qf-place';
    const recusa = f.cv ? 'Please attach your CV as a PDF, DOC or DOCX file.' : 'Please use no more than 200 characters.';
    const recusaTel = 'Please enter a valid phone number, with 7 to 15 digits.';
    if (f.cv) {
      await page.click('#af-cv-off');
      await page.setInputFiles('#af-cv', { name: 'cv.pdf', mimeType: 'application/pdf', buffer: Buffer.from('isto não é um PDF') });
    } else {
      await page.route((u) => u.href.startsWith(ENDPOINT), (route) => route.fulfill({
        status: 422,
        headers: { 'Access-Control-Allow-Origin': '*' },
        contentType: 'application/json',
        body: JSON.stringify({ ok: false, error: 'validation', fields: { place: recusa, phone: recusaTel } }),
      }));
    }
    await page.click(botao(f));
    await page.waitForFunction((sel) => document.activeElement === document.querySelector(sel), sel).catch(() => {});
    const visto = await campo(page, sel);
    prova(`${f.nome}: o que o servidor recusa aparece no seu campo, com o foco, e nada é dado como enviado`, visto.erro === recusa && visto.foco && (await estado(page, f)) === 'idle' && !(await page.locator(`${f.form} .qf-ok`).count()) && (await readMailbox()).length === 0, JSON.stringify(visto));
    if (!f.cv) {
      /* the refusal named two fields, on two steps: the second must still be marked when the visitor gets there */
      await seguir(page, f);
      await page.waitForSelector('#qf-phone');
      const telefone = await campo(page, '#qf-phone');
      prova('orçamento: o que o servidor recusa noutro passo continua no seu campo depois de Continuar', telefone.mal && telefone.erro === recusaTel, JSON.stringify(telefone));
    }
  }

  /* An answer of the endpoint that refuses the whole request: here the limit of requests, played. Nothing was sent,
     and the form must say so and keep every answer. */
  async function limiteDePedidos(f, { page, pedidos }) {
    await preencher(page, f);
    await page.route((u) => u.href.startsWith(ENDPOINT), (route) => route.fulfill({
      status: 429,
      headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Expose-Headers': 'Retry-After', 'Retry-After': '120' },
      contentType: 'application/json',
      body: JSON.stringify({ ok: false, error: 'rate_limited' }),
    }));
    await page.click(botao(f));
    await page.waitForSelector(`${f.form} .qf-ok`);
    const fim = await painel(page, f);
    prova(`${f.nome}: um 429 diz que não foi enviado e quanto tempo esperar`, fim.estado === 'error' && fim.papel === 'alert' && /was not sent/.test(fim.titulo) && fim.foco && /Please wait 2 minutes before you try again/.test(fim.texto) && !/has been sent|Thank you/.test(fim.texto), JSON.stringify({ estado: fim.estado, papel: fim.papel, titulo: fim.titulo, texto: fim.texto.slice(0, 160) }));
    const faltam = linhasDoMailto(f).filter((linha) => !fim.mailto.includes(linha));
    prova(`${f.nome}: depois de um 429 oferece o mailto já preenchido e o telefone`, faltam.length === 0 && fim.telefone === '+350 200 47974', JSON.stringify({ faltam, telefone: fim.telefone }));

    /* the click is stopped before the browser can act on it: the test only needs what the page records */
    const origemDoContacto = () => page.evaluate(() => sessionStorage.getItem('cta'));
    const antes = await origemDoContacto();
    await page.evaluate(([form, call]) => {
      const link = document.querySelector(`${form} ${call}`);
      link.addEventListener('click', (e) => e.preventDefault(), { once: true });
      link.click();
    }, [f.form, CALL]);
    const depois = await origemDoContacto();
    prova(`${f.nome}: o telefone do painel de erro não passa a ser a origem do contacto`, depois === antes && antes === (f.cv ? 'careers-apply' : null), JSON.stringify({ antes, depois }));

    await page.click(`${f.form} .qf-ok-again`);
    await page.waitForSelector(Object.keys(f.passos[1])[0]);
    const cv = !f.cv || (await page.locator('.af-file-on b').textContent().catch(() => '')) === CV.name;
    const la = await tudoLa(page, f);
    prova(`${f.nome}: depois de um 429 nada do que foi escrito se perde${f.cv ? ', nem o CV escolhido' : ''}`, la.ok && cv && pedidos.n === 1 && (await readMailbox()).length === 0, JSON.stringify({ ...la.visto, cv, pedidos: pedidos.n }));
  }

  /* The endpoint is up and its mail server refuses the message: the real answer 502, not a played one. */
  async function correioRecusa(f, { page, pedidos }) {
    await preencher(page, f);
    await page.click(botao(f));
    await page.waitForSelector(`${f.form} .qf-ok`);
    const fim = await painel(page, f);
    prova(`${f.nome}: quando o servidor de correio recusa, o formulário diz que não foi enviado`, fim.estado === 'error' && fim.papel === 'alert' && /was not sent/.test(fim.titulo) && fim.foco && /Something went wrong on our side/.test(fim.texto) && !/has been sent|Thank you/.test(fim.texto) && pedidos.n === 1, JSON.stringify({ estado: fim.estado, papel: fim.papel, titulo: fim.titulo, texto: fim.texto.slice(0, 120), pedidos: pedidos.n }));
    await page.click(`${f.form} .qf-ok-again`);
    await page.waitForSelector(Object.keys(f.passos[1])[0]);
    const cv = !f.cv || (await page.locator('.af-file-on b').textContent().catch(() => '')) === CV.name;
    const la = await tudoLa(page, f);
    prova(`${f.nome}: quando o servidor de correio recusa nada do que foi escrito se perde${f.cv ? ', nem o CV escolhido' : ''}`, la.ok && cv && (await readMailbox()).length === 0, JSON.stringify({ ...la.visto, cv }));
  }

  /* What the back-forward cache does: the page comes back as it was left, and the draft was sent or cleared on another
     page since. */
  async function voltaDoCache(f, { page }) {
    await preencher(page, f);
    await page.evaluate((k) => {
      sessionStorage.removeItem(k);
      dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
    }, f.rascunho);
    await page.waitForSelector(`${f.form} .opts input`).catch(() => {});
    const visto = await page.evaluate((form) => ({
      escolhas: document.querySelectorAll(`${form} .opts input`).length,
      escolhida: document.querySelectorAll(`${form} .opts input:checked`).length,
      escritos: [...document.querySelectorAll(`${form} input:not([type="radio"]):not([name="subject"]), ${form} textarea`)].filter((el) => el.value).length,
      cv: Boolean(document.querySelector('.af-file-on')),
    }), f.form);
    prova(`${f.nome}: a página que volta do cache do browser larga as respostas de um rascunho que já saiu`, visto.escolhas > 0 && visto.escolhida === 0 && visto.escritos === 0 && !visto.cv, JSON.stringify(visto));
  }

  /* quote.html?job=… is how the service pages open the form: the job is chosen, once */
  async function trabalhoNoLink(f, { page }) {
    /* the form opens one step after the choice when the link names the job, and on the choice itself after a refresh */
    const escolhida = async () => {
      await page.waitForSelector(`${f.form} .opts input, #qf-place`);
      if (await page.locator('#qf-place').count()) await page.click(`${f.form} .back:not([hidden])`);
      return page.locator(`${f.form} .opts input:checked`).getAttribute('value').catch(() => null);
    };
    const noEndereco = new URL(page.url()).searchParams.get('job');
    const primeira = await escolhida();
    await escolher(page, f);
    await page.reload({ waitUntil: 'networkidle' });
    const depois = await escolhida();
    prova('orçamento: o trabalho indicado no link conta uma vez: sai do endereço e um refrescar não o repõe sobre a escolha feita depois', noEndereco === null && primeira === 'Swimming pool' && depois === f.escolha, JSON.stringify({ noEndereco, primeira, depois }));
  }

  /* A CV that was changed or deleted on the disk after it was chosen cannot be read any more. The file is a real one,
     in the temporary folder of the system, because a file made in memory never changes. */
  async function cvMudouNoDisco(f, { page, pedidos }) {
    await preencher(page, f, { cv: false });
    const pasta = mkdtempSync(join(tmpdir(), 'proseal-cv-'));
    try {
      const ficheiro = join(pasta, CV.name);
      writeFileSync(ficheiro, PDF);
      await page.setInputFiles('#af-cv', ficheiro);
      await page.waitForSelector('.af-file-on');
      writeFileSync(ficheiro, Buffer.concat([PDF, PDF]));
      const maisTarde = new Date(Date.now() + 60_000);
      utimesSync(ficheiro, maisTarde, maisTarde);
      await page.click(botao(f));
      await page.waitForFunction(() => document.querySelector('#af-cv')?.getAttribute('aria-invalid') === 'true').catch(() => {});
      const visto = await campo(page, '#af-cv');
      prova('candidatura: um CV que mudou no disco depois de escolhido pede nova escolha, e não fala de ligação', visto.mal && visto.erro === 'We could not read your CV. Please choose the file again.' && visto.foco && (await estado(page, f)) === 'idle' && !(await page.locator(`${f.form} .qf-ok, .af-file-on`).count()) && pedidos.n === 0, JSON.stringify({ ...visto, pedidos: pedidos.n, estado: await estado(page, f) }));
    } finally {
      rmSync(pasta, { recursive: true, force: true });
    }
  }

  /* The site that was built with no endpoint address: it must not try to send, and must not ask for a CV that it
     cannot carry. */
  async function semEndereco(f, { page, pedidos }) {
    await preencher(page, f, { cv: false });
    const candidatura = f.cv && await page.evaluate(() => ({
      campo: Boolean(document.querySelector('#af-cv')),
      entrada: document.querySelector('.aq-lead')?.textContent ?? '',
      nota: document.querySelector('.af-cv')?.textContent ?? '',
    }));
    await page.click(botao(f));
    await page.waitForSelector(`${f.form} .qf-ok`);
    const fim = await painel(page, f);
    prova(`${f.nome}: sem endereço de endpoint não tenta enviar nem diz que enviou: entrega a mensagem para seguir por email`, fim.estado === 'unconfigured' && fim.papel === 'status' && /^Please send your (enquiry|application) by email\.$/.test(fim.titulo) && fim.foco && !/has been sent|Thank you|was not sent/.test(fim.texto) && pedidos.todos === 0, JSON.stringify({ estado: fim.estado, papel: fim.papel, titulo: fim.titulo, pedidos: pedidos.todos }));
    const faltam = linhasDoMailto(f).filter((linha) => !fim.mailto.includes(linha));
    prova(`${f.nome}: sem endereço de endpoint oferece o mailto já preenchido e o telefone`, faltam.length === 0 && fim.telefone === '+350 200 47974', JSON.stringify({ faltam, telefone: fim.telefone }));
    if (f.cv) prova('candidatura: sem endereço de endpoint não há campo de CV, e a página diz que o CV segue no email', !candidatura.campo && /your email app opens with your application/.test(candidatura.entrada) && /Attach your CV before you send it/.test(candidatura.nota), JSON.stringify(candidatura));
  }

  const lidos = (page, valores) => page.evaluate((sels) => Object.fromEntries(sels.map((sel) => [sel, document.querySelector(sel)?.value ?? null])), Object.keys(valores));
  const iguais = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  /* walks back from the last step and reads every answer */
  async function tudoLa(page, f) {
    const ultimo = await lidos(page, f.passos[1]);
    await page.click(`${f.form} .back:not([hidden])`);
    await page.waitForSelector(Object.keys(f.passos[0])[0]);
    const meio = await lidos(page, f.passos[0]);
    await page.click(`${f.form} .back:not([hidden])`);
    const escolha = await page.locator(`${f.form} .opts input:checked`).getAttribute('value').catch(() => null);
    return { ok: iguais(ultimo, f.passos[1]) && iguais(meio, f.passos[0]) && escolha === f.escolha, visto: { ...ultimo, ...meio, escolha } };
  }

  async function refrescar(f, { page }) {
    await preencher(page, f);
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForSelector(Object.keys(f.passos[1])[0]).catch(() => {});
    const cv = f.cv && await page.evaluate((nome) => ({
      vazio: document.querySelector('#af-cv')?.files.length === 0,
      mostrado: Boolean(document.querySelector('.af-file-on')),
      guardado: [sessionStorage, localStorage].some((box) => Object.keys(box).some((k) => (k + box.getItem(k)).includes(nome))),
    }), CV.name);
    const pedeOutraVez = f.cv && ((await page.locator('#af-h-cv').textContent().catch(() => '')) ?? '');
    const la = await tudoLa(page, f);
    prova(`${f.nome}: um refrescar devolve o texto escrito`, la.ok, JSON.stringify(la.visto));
    if (f.cv) prova('candidatura: um refrescar não devolve o CV, que nunca foi guardado', cv.vazio && !cv.mostrado && !cv.guardado, JSON.stringify(cv));
    if (f.cv) prova('candidatura: depois de um refrescar o formulário pede o CV outra vez', /If you had chosen a CV, please choose it again/.test(pedeOutraVez), pedeOutraVez);
  }

  /* Straight to the endpoint with the limits of production, as a script would do it: the checks of the website are
     not in the way. Each request comes from an address of its own, so that only the check of the limit meets it. */
  async function semBrowser() {
    let vez = 0;
    const directo = async (campos, { para = STRICT, origin = origem, de = `198.51.100.${++vez}`, cv = null } = {}) => {
      const body = new FormData();
      for (const [name, value] of Object.entries(campos)) body.set(name, value);
      if (cv) body.set('cv', new File([cv.buffer], cv.name, { type: cv.mimeType }));
      const r = await fetch(para, { method: 'POST', body, headers: { Origin: origin, 'X-Forwarded-For': de } });
      return { status: r.status, espera: Number(r.headers.get('retry-after')), json: await r.json().catch(() => null) };
    };
    const ORCAMENTO = { form: 'quote', job: 'New build', place: 'Main Street 1', details: 'A new kitchen', name: 'Ana Teste', phone: '+350 200 12345', email: '', source: 'direct', subject: '' };
    const CANDIDATURA = { form: 'apply', role: 'Electrician', name: 'Rui Teste', email: 'rui.teste@example.com', phone: '', message: '', source: 'direct', subject: '' };
    /* long enough for a mail, and for a confirmation after it, to reach the mailbox */
    const caixa = async () => { await sleep(900); return readMailbox(); };

    await emptyMailbox();
    const bom = await directo(ORCAMENTO);
    let mails = await caixa();
    prova('endpoint: um orçamento sem email chega à ProSeal e não gera confirmação', bom.status === 200 && bom.json?.ok === true && mails.length === 1 && mails[0].envelope.to.join() === 'quotes@proseal.test', JSON.stringify({ ...bom, mails: mails.map((m) => m.envelope.to) }));

    await emptyMailbox();
    const colado = await directo({ ...ORCAMENTO, phone: '+350\u00a0200\u202f12345' });
    prova('endpoint: telefone com espaços que não quebram é aceite', colado.status === 200 && (await caixa()).length === 1, JSON.stringify(colado));

    await emptyMailbox();
    const bot = await directo({ ...ORCAMENTO, email: 'bot@example.com', subject: 'Cheap loans' });
    mails = await caixa();
    prova('endpoint: campo armadilha preenchido recebe a resposta de um envio e nenhum mail sai', bot.status === 200 && bot.json?.ok === true && /^Q-[0-9A-Z]{8}$/.test(bot.json?.ref ?? '') && mails.length === 0, JSON.stringify({ ...bot, mails: mails.length }));

    await emptyMailbox();
    const alheio = await directo(ORCAMENTO, { origin: 'https://outro-site.example' });
    mails = await caixa();
    prova('endpoint: um site que não está na lista é recusado (403) e nenhum mail sai', alheio.status === 403 && alheio.json?.ok === false && mails.length === 0, JSON.stringify({ ...alheio, mails: mails.length }));

    const maus = {
      'telefone «ab»': [{ ...ORCAMENTO, phone: 'ab' }, 'phone'],
      'telefone com 16 dígitos': [{ ...ORCAMENTO, phone: '1234567890123456' }, 'phone'],
      'sem nome': [{ ...ORCAMENTO, name: '' }, 'name'],
      'nome com 5000 letras': [{ ...ORCAMENTO, name: 'A'.repeat(5000) }, 'name'],
      'email «john..smith@example.com»': [{ ...ORCAMENTO, email: 'john..smith@example.com' }, 'email'],
      'candidatura sem email': [{ ...CANDIDATURA, email: '' }, 'email'],
    };
    const passaram = [];
    await emptyMailbox();
    for (const [nome, [campos, campo]] of Object.entries(maus)) {
      const r = await directo(campos);
      if (r.status !== 422 || typeof r.json?.fields?.[campo] !== 'string') passaram.push(`${nome}: ${r.status} ${JSON.stringify(r.json)}`);
    }
    mails = await caixa();
    prova('endpoint: respostas em falta ou inválidas são recusadas (422) no seu campo, sem o browser pelo meio', passaram.length === 0 && mails.length === 0, passaram.join(' | ') || `mails ${mails.length}`);

    /* the name of an applicant goes into the subject of the mail */
    const espiao = 'espiao@outro-site.example';
    await emptyMailbox();
    const quebra = await directo({ ...CANDIDATURA, name: `Rui Teste\r\nBcc: ${espiao}`, message: 'Ten years on site.' });
    mails = await caixa();
    const abriu = mails.filter((m) => m.envelope.to.includes(espiao) || cabecalho(m, 'bcc') || /^Bcc:/m.test(m.text) || /[\r\n]/.test(m.subject));
    prova('endpoint: uma quebra de linha numa resposta não abre um cabeçalho nem uma linha sua no mail', (quebra.status === 422 && mails.length === 0) || (quebra.status === 200 && mails.length === 2 && abriu.length === 0), JSON.stringify({ status: quebra.status, mails: mails.map((m) => ({ para: m.envelope.to, assunto: m.subject })) }));

    await emptyMailbox();
    const grande = await fetch(STRICT, { method: 'POST', body: Buffer.alloc(7 * 1024 * 1024, 65), headers: { Origin: origem, 'X-Forwarded-For': `198.51.100.${++vez}`, 'Content-Type': 'multipart/form-data; boundary=x' } }).then((r) => r.status, (e) => e.message);
    const pesado = await directo(CANDIDATURA, { cv: { name: 'cv.pdf', mimeType: 'application/pdf', buffer: Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(5 * 1024 * 1024, 37)]) } });
    mails = await caixa();
    prova('endpoint: um pedido acima do limite é recusado (413) e um CV acima de 5 MB também (422)', grande === 413 && pesado.status === 422 && pesado.json?.fields?.cv === 'Your CV must be 5 MB or smaller.' && mails.length === 0, JSON.stringify({ grande, pesado, mails: mails.length }));

    await emptyMailbox();
    const seguidos = [];
    for (let i = 0; i < 4; i++) seguidos.push(await directo(ORCAMENTO, { de: '203.0.113.77' }));
    const vizinhos = [];
    for (let i = 1; i <= 4; i++) vizinhos.push(await directo(ORCAMENTO, { de: `2001:db8:77:1::${i}` }));
    const codigos = (lista) => lista.map((r) => r.status).join(' ');
    mails = await caixa();
    prova('endpoint: o quarto pedido do mesmo endereço, ou da mesma rede IPv6, é recusado (429) com o tempo de espera', codigos(seguidos) === '200 200 200 429' && seguidos[3].espera > 0 && codigos(vizinhos) === '200 200 200 429' && vizinhos[3].espera > 0 && mails.length === 6, JSON.stringify({ seguidos: codigos(seguidos), espera: seguidos[3].espera, vizinhos: codigos(vizinhos), mails: mails.length }));

    /* eight uploads that started and do not go on hold every place; the ninth request must not wait behind them */
    await emptyMailbox();
    const parados = Array.from({ length: 8 }, (_, i) => new Promise((ligado) => {
      const socket = connect(8792, '127.0.0.1', () => {
        socket.write(`POST / HTTP/1.1\r\nHost: 127.0.0.1:8792\r\nOrigin: ${origem}\r\nX-Forwarded-For: 192.0.2.${i + 1}\r\nContent-Type: multipart/form-data; boundary=x\r\nContent-Length: 4000\r\n\r\n--x\r\n`, () => ligado(socket));
      });
      socket.on('error', () => ligado(socket));
    }));
    const sockets = await Promise.all(parados);
    await sleep(400);
    const cheio = await directo(ORCAMENTO);
    for (const socket of sockets) socket.destroy();
    await sleep(400);
    const livre = await directo(ORCAMENTO);
    prova('endpoint: com oito envios parados a meio, o nono é recusado (503) com tempo de espera, e volta a aceitar quando acabam', cheio.status === 503 && cheio.espera > 0 && livre.status === 200, JSON.stringify({ cheio, livre: livre.status }));
    await sleep(900);
  }

  async function semEndpoint(f, { page }) {
    await preencher(page, f);
    await page.click(botao(f));
    await page.waitForSelector(`${f.form} .qf-ok`);
    const fim = await painel(page, f);
    prova(`${f.nome}: sem endpoint diz que não foi enviado, e não mostra sucesso`, fim.estado === 'error' && fim.papel === 'alert' && /was not sent/.test(fim.titulo) && fim.foco && !/has been sent|Thank you/.test(fim.texto), JSON.stringify({ estado: fim.estado, titulo: fim.titulo }));
    const faltam = linhasDoMailto(f).filter((linha) => !fim.mailto.includes(linha));
    prova(`${f.nome}: sem endpoint oferece o mailto já preenchido e o telefone`, faltam.length === 0 && fim.telefone === '+350 200 47974', JSON.stringify({ faltam, telefone: fim.telefone }));
    if (f.cv) prova('candidatura: a alternativa por email diz que o CV não segue', /cannot carry your CV/.test(fim.texto));
    await page.click(`${f.form} .qf-ok-again`);
    await page.waitForSelector(Object.keys(f.passos[1])[0]);
    const cv = !f.cv || (await page.locator('.af-file-on b').textContent().catch(() => '')) === CV.name;
    const rascunho = JSON.parse(await page.evaluate((k) => sessionStorage.getItem(k), f.rascunho) ?? '{}');
    const la = await tudoLa(page, f);
    prova(`${f.nome}: sem endpoint nada do que foi escrito se perde${f.cv ? ', nem o CV escolhido' : ''}`, la.ok && cv && Object.values({ ...f.passos[0], ...f.passos[1] }).every((valor) => Object.values(rascunho).includes(valor)) && (await readMailbox()).length === 0, JSON.stringify({ ...la.visto, cv }));
  }

  for (const f of [QUOTE, APPLY]) {
    await cena('vazio e inválido', f, vazioEInvalido);
    await cena('envia uma vez', f, enviaUmaVez);
    await cena('recusa do servidor', f, recusaDoServidor);
    await cena('refrescar', f, refrescar);
    await cena('limite de pedidos', f, limiteDePedidos);
    await cena('volta do cache', f, voltaDoCache);
  }
  await cena('trabalho no link', QUOTE, trabalhoNoLink, { pagina: 'quote.html?job=Swimming%20pool' });
  await cena('CV mudou no disco', APPLY, cvMudouNoDisco);
  try { await semBrowser(); } catch (e) { prova('endpoint: os pedidos sem browser correram até ao fim', false, e.message.split('\n')[0]); }
  await stop(rigoroso);
  await stop(endpoint);
  if (!(await until(ENDPOINT + 'health', false))) throw new Error('o endpoint não parou');

  /* the endpoint again, in the same place, with a mail server that refuses: nothing listens on port 1 */
  const semCorreio = start('server/index.mjs', [], { ...CORREIO, PORT: '8791', SMTP_PORT: '1', RATE_LIMIT_MAX: '1000' });
  if (!(await until(ENDPOINT + 'health', true))) throw new Error('o endpoint sem servidor de correio não arrancou');
  for (const f of [QUOTE, APPLY]) await cena('o correio recusa', f, correioRecusa);
  await stop(semCorreio);
  if (!(await until(ENDPOINT + 'health', false))) throw new Error('o endpoint não parou');

  for (const f of [QUOTE, APPLY]) await cena('sem endpoint', f, semEndpoint);
  if (given) console.log('SALTA o site sem endereço de endpoint: com um url dado, o teste não arranca esse site. Correr sem url para o provar.');
  else for (const f of [QUOTE, APPLY]) await cena('sem endereço de endpoint', f, semEndereco, { site: BARE });
  prova('consola sem erros de JavaScript', erros.length === 0, erros.slice(0, 3).join(' | '));
} catch (e) {
  prova('o teste correu até ao fim', false, e.message.split('\n')[0]);
} finally {
  await browser.close();
  stopAll();
  await emptyMailbox();
}
console.log(falhas.length ? `Os formulários falham em ${falhas.length} ponto(s): ver acima.` : 'Os dois formulários enviam, recusam o que está mal, guardam o rascunho e dão alternativa quando o envio falha.');
process.exit(falhas.length ? 1 : 0);
