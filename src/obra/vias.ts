/* Where the machine may drive: everything on the page it must never cover, in document coordinates, and a grid of the
   space that is left. The rules match tools/obstaculos.js (the proof), written separately on purpose: every line of text,
   every image, video, canvas and outer svg, every link, button and form control, every painted box (background,
   border, outline or shadow) that is not a full-width band of colour, and every element with text drawn by CSS.
   Boxes are cut to what their clipping ancestors show. The planner is stricter than the proof in one way: it counts
   what is see-through at the time (opacity), since the scroll may bring it into view before the next plan.
   A sticky stage moves with the scroll, so whatever is inside it is counted over the whole height of its container.
   Fixed layers (the bar, the dock, the menu) are not here: the runtime keeps the machine out of them on screen. */

export interface Caixa {
  l: number;
  t: number;
  r: number;
  b: number;
}

const MEDIA = new Set(['IMG', 'VIDEO', 'CANVAS', 'IFRAME', 'OBJECT', 'EMBED']);
const CTRL = new Set(['A', 'BUTTON', 'INPUT', 'SELECT', 'TEXTAREA', 'LABEL', 'SUMMARY']);
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEMPLATE', 'NOSCRIPT', 'LINK', 'META']);
const FAR = 1e6;

function alpha(c: string): number {
  if (!c || c === 'transparent') return 0;
  const m = c.match(/rgba?\(([^)]+)\)/);
  if (!m) return 1;
  const p = m[1].split(/[ ,/]+/).filter(Boolean);
  return p.length > 3 ? parseFloat(p[3]) : 1;
}

const meet = (a: Caixa, b: Caixa): Caixa => ({ l: Math.max(a.l, b.l), t: Math.max(a.t, b.t), r: Math.min(a.r, b.r), b: Math.min(a.b, b.b) });

/** does CSS write visible text into the element (::before or ::after with a quoted string that is not blank)? */
function textoPseudo(el: Element): boolean {
  for (const pe of ['::before', '::after']) {
    const c = getComputedStyle(el, pe).content;
    if (c && c !== 'none' && c !== 'normal' && /^["'].*\S.*["']$/.test(c)) return true;
  }
  return false;
}

export function obstaculosDoc(excluir: Element | null): Caixa[] {
  const vw = document.documentElement.clientWidth;
  const sx = scrollX;
  const sy = scrollY;
  const out: Caixa[] = [];
  const range = document.createRange();

  /* sticky: [top, bottom] of the container the stage travels in, or null outside any sticky stage */
  const visit = (el: Element, clip: Caixa, sticky: [number, number] | null) => {
    if (excluir && (el === excluir || excluir.contains(el))) return;
    if (SKIP.has(el.tagName)) return;
    /* faint drawings behind the content (the house plan under the films): the machine may drive over them */
    if (el.hasAttribute('data-fundo')) return;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.position === 'fixed') return;
    const r = el.getBoundingClientRect();
    let span = sticky;
    if (cs.position === 'sticky' && el.parentElement) {
      const p = el.parentElement.getBoundingClientRect();
      span = [p.top + sy, p.bottom + sy];
    }
    const push = (q: DOMRect | DOMRectReadOnly) => {
      const c = meet({ l: q.left + sx, t: q.top + sy, r: q.right + sx, b: q.bottom + sy }, clip);
      if (c.r - c.l < 1.5 || c.b - c.t < 1.5) return;
      if (span) {
        c.t = Math.min(c.t, span[0]);
        c.b = Math.max(c.b, span[1]);
      }
      out.push(c);
    };
    /* opacity is not a reason to leave something out here: what is see-through when the plan is made (a figure still
       to count, a caption still to come in) may be in full view a moment later, and the plan only changes with the
       layout. Only what is hidden by choice (visibility) is skipped. */
    const seen = 'checkVisibility' in el
      ? (el as Element & { checkVisibility(o: object): boolean }).checkVisibility({ visibilityProperty: true })
      : cs.visibility !== 'hidden';
    const svg = el instanceof SVGElement;
    if (seen) {
      if (MEDIA.has(el.tagName) || (el.tagName === 'svg' && !el.parentElement?.closest('svg'))) push(r);
      else if (!svg && (CTRL.has(el.tagName) || el.getAttribute('role') === 'button')) push(r);
      else if (!svg) {
        const painted = alpha(cs.backgroundColor) > 0.04 || cs.backgroundImage !== 'none' || cs.boxShadow !== 'none' ||
          (['Top', 'Right', 'Bottom', 'Left'] as const).some((s) => parseFloat(cs[`border${s}Width`]) > 0 && alpha(cs[`border${s}Color`]) > 0.04) ||
          (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0 && alpha(cs.outlineColor) > 0.04);
        const band = r.width >= vw * 0.92 && !/url\(/.test(cs.backgroundImage);
        if (painted && !band) push(r);
        /* text drawn by CSS (::before / ::after with words or signs in it): counted as the whole element */
        if (textoPseudo(el)) push(r);
      }
      if (!svg) {
        for (const n of el.childNodes) {
          if (n.nodeType !== 3 || !(n as Text).data.trim()) continue;
          range.selectNodeContents(n);
          for (const q of range.getClientRects()) push(q);
        }
      }
    }
    if (svg) return;
    let inner = clip;
    if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible') {
      inner = meet(clip, {
        l: cs.overflowX !== 'visible' ? r.left + sx : -FAR,
        r: cs.overflowX !== 'visible' ? r.right + sx : FAR,
        t: cs.overflowY !== 'visible' ? r.top + sy : -FAR,
        b: cs.overflowY !== 'visible' ? r.bottom + sy : FAR,
      });
      if (inner.r - inner.l < 1 || inner.b - inner.t < 1) return;
    }
    for (const k of el.children) visit(k, inner, span);
  };
  visit(document.body, { l: -FAR, t: -FAR, r: FAR, b: FAR }, null);
  return out;
}

/* The page cut into rows of ROW px; each row keeps the merged x-intervals that are taken, already widened by the
   clearance, so the machine's own box may touch an interval's edge but never enter it. */
export const ROW = 4;

export class Grelha {
  readonly rows: Float32Array[];
  readonly W: number;
  readonly H: number;

  constructor(obs: Caixa[], W: number, H: number, folga: number) {
    this.W = W;
    this.H = H;
    const n = Math.ceil(H / ROW) + 1;
    const raw: number[][] = Array.from({ length: n }, () => []);
    for (const o of obs) {
      const r0 = Math.max(0, Math.floor((o.t - folga) / ROW));
      const r1 = Math.min(n - 1, Math.floor((o.b + folga) / ROW));
      for (let r = r0; r <= r1; r++) raw[r].push(o.l - folga, o.r + folga);
    }
    this.rows = raw.map((a) => {
      const pairs: [number, number][] = [];
      for (let i = 0; i < a.length; i += 2) pairs.push([a[i], a[i + 1]]);
      pairs.sort((p, q) => p[0] - q[0]);
      const m: number[] = [];
      for (const [l, r] of pairs) {
        if (m.length && l <= m[m.length - 1]) m[m.length - 1] = Math.max(m[m.length - 1], r);
        else m.push(l, r);
      }
      return Float32Array.from(m);
    });
  }

  /** is the box [x0,x1] x [y0,y1] clear of every taken interval? Outside the page is always clear. */
  livre(x0: number, x1: number, y0: number, y1: number): boolean {
    const r0 = Math.max(0, Math.floor(y0 / ROW));
    const r1 = Math.min(this.rows.length - 1, Math.floor(y1 / ROW));
    for (let r = r0; r <= r1; r++) {
      const a = this.rows[r];
      for (let i = 0; i < a.length; i += 2) {
        if (a[i] >= x1) break;
        if (a[i + 1] > x0) return false;
      }
    }
    return true;
  }

  /** the first taken x from the left and from the right in a row, or null when the row is empty */
  bordas(r: number): [number, number] | null {
    const a = this.rows[r];
    return a && a.length ? [a[0], a[a.length - 1]] : null;
  }
}
