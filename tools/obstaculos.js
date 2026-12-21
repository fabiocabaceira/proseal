/* Everything on screen that the machine must never cover, as viewport rectangles. Injected into the page by
   tools/maquina-nunca-tapa.mjs; kept separate from the site's own planner (src/obra/vias.ts) on purpose, so the proof does
   not reuse the code it is proving. Counted: every line of text, every image, video, canvas and outer svg, every link,
   button and form control, every painted box (background, border, outline or shadow) that is not a full-width band of
   colour or gradient, and every element with text drawn by CSS (::before / ::after). Each box is cut to what its
   scrolling or clipping ancestors actually show. Checked against planted content on purpose (29/11, verifier): text,
   an image, a painted box, a half-transparent button, a box with url(), text in ::before and an outline are all caught;
   something at opacity 0 is not, because nobody sees it. */
window.__obstaculos = function obstaculos(excluir) {
  /* one layer to leave out, or several (the machine and its trail: the trail is meant to come out from under it) */
  const fora = excluir ? [].concat(excluir).filter(Boolean) : [];
  excluir = fora[0] || null;
  const vw = document.documentElement.clientWidth;
  const out = [];
  /* a fixed layer stacked above the machine's own layer (the top bar) covers the machine, not the other way round:
     the proof leaves what is in it out. Anything fixed at or below the machine still counts, and so does the contact
     capsule (#dock) whatever its stacking: the site promises the machine never even tucks under it. */
  const zMq = excluir ? parseFloat(getComputedStyle(excluir).zIndex) || 0 : 0;
  const acimaDe = (el) => {
    for (let e = el; e && e !== document.body; e = e.parentElement) {
      const c = getComputedStyle(e);
      if (c.position === 'fixed') return e.id !== 'dock' && (parseFloat(c.zIndex) || 0) > zMq;
    }
    return false;
  };
  const alpha = (c) => {
    if (!c || c === 'transparent') return 0;
    const m = c.match(/rgba?\(([^)]+)\)/);
    if (!m) return 1;
    const p = m[1].split(/[ ,/]+/).filter(Boolean);
    return p.length > 3 ? parseFloat(p[3]) : 1;
  };
  const inter = (a, b) => ({ l: Math.max(a.l, b.l), t: Math.max(a.t, b.t), r: Math.min(a.r, b.r), b: Math.min(a.b, b.b) });
  const VIEW = { l: -1e5, t: -1e5, r: 1e5, b: 1e5 };
  const name = (el) => `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''}`;
  const push = (r, clip, tipo, el, txt) => {
    const c = inter({ l: r.left, t: r.top, r: r.right, b: r.bottom }, clip);
    if (c.r - c.l < 1.5 || c.b - c.t < 1.5) return;
    if (acimaDe(el)) return;
    out.push({ ...c, tipo, quem: name(el), txt: txt ? txt.slice(0, 40) : undefined });
  };
  const MEDIA = new Set(['IMG', 'VIDEO', 'CANVAS', 'IFRAME', 'OBJECT', 'EMBED']);
  const CTRL = new Set(['A', 'BUTTON', 'INPUT', 'SELECT', 'TEXTAREA', 'LABEL', 'SUMMARY']);
  const range = document.createRange();
  const visit = (el, clip) => {
    if (fora.some((x) => el === x || x.contains(el))) return;
    if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE' || el.tagName === 'TEMPLATE' || el.tagName === 'NOSCRIPT') return;
    if (el.hasAttribute('data-fundo')) return; // faint drawings behind the content (the house plan under the films)
    const cs = getComputedStyle(el);
    if (cs.display === 'none') return;
    const seen = el.checkVisibility ? el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) : cs.visibility !== 'hidden';
    const r = el.getBoundingClientRect();
    if (seen) {
      const svg = el instanceof SVGElement;
      if (MEDIA.has(el.tagName) || (el.tagName === 'svg' && !el.parentElement?.closest('svg'))) push(r, clip, 'media', el);
      else if (!svg && (CTRL.has(el.tagName) || el.getAttribute('role') === 'button')) push(r, clip, 'control', el);
      else if (!svg) {
        const painted = alpha(cs.backgroundColor) > 0.04 || cs.backgroundImage !== 'none' || cs.boxShadow !== 'none' ||
          ['Top', 'Right', 'Bottom', 'Left'].some((s) => parseFloat(cs[`border${s}Width`]) > 0 && alpha(cs[`border${s}Color`]) > 0.04) ||
          (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0 && alpha(cs.outlineColor) > 0.04);
        const band = r.width >= vw * 0.92 && !/url\(/.test(cs.backgroundImage); // a full-width gradient is a background colour, a photograph is content
        if (painted && !band) push(r, clip, 'box', el);
        /* text drawn by CSS: ::before / ::after with a quoted string that is not blank, counted as the whole element */
        for (const pe of ['::before', '::after']) {
          const c = getComputedStyle(el, pe).content;
          if (c && /^["'].*\S.*["']$/.test(c)) { push(r, clip, 'text', el, `${pe} ${c}`); break; }
        }
      }
      if (!svg) for (const n of el.childNodes) {
        if (n.nodeType !== 3 || !n.data.trim()) continue;
        range.selectNodeContents(n);
        for (const q of range.getClientRects()) push(q, clip, 'text', el, n.data.trim());
      }
    }
    if (el instanceof SVGElement && el.tagName !== 'svg') return;
    if (el.tagName === 'svg') return;
    let inner = clip;
    if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible') {
      const c = { l: cs.overflowX !== 'visible' ? r.left : -1e5, r: cs.overflowX !== 'visible' ? r.right : 1e5, t: cs.overflowY !== 'visible' ? r.top : -1e5, b: cs.overflowY !== 'visible' ? r.bottom : 1e5 };
      inner = inter(clip, c);
    }
    if (inner.r - inner.l < 1 || inner.b - inner.t < 1) return;
    for (const k of el.children) visit(k, inner);
  };
  visit(document.body, VIEW);
  return out;
};
