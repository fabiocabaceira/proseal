/* The machine's route down the page, planned from the free space (vias.ts) every time the layout changes.

   Wide screens ("vias"): the machine drives down the free margin on one side, crosses to the other side in a band with
   no content between two sections, and drives on. It is born parked beside the first title after the hero and parks
   again beside the quote form. Which side it takes in each stretch is chosen by a small search: change sides at every
   section boundary where it can, keep the side inside a section, and leave the screen only when neither margin is free.

   Phones ("faixas"): there is no margin, so the machine lives in the bands between sections. As a band comes up the
   screen the machine drives across it, from one side to the other, and the next band takes it back the other way.
   Since 1/12 (Tomás: «não é para sair do ecrã») it never drives out through the side of the screen: it turns back a
   little inside each edge, and goes from one band to the next down that edge out of sight (those samples are marked
   not to be shown), so it never sits over text, a photograph, a button or a form, and is never seen cut by an edge.

   The route is a polyline with rounded corners, sampled every DS px into a table of (x, y, heading). Scroll maps to a
   position along it through a few keys: in a margin the machine keeps level with a cruise line on the screen, and each
   crossing is spread over a stretch of scroll so it drives across while the band passes that line. Every sample of the
   finished route is checked against the grid with the machine's turned box; a crossing that fails is struck out and the
   search runs again. */
import { Grelha, ROW, obstaculosDoc, type Caixa } from './vias';
import { MQ_CX, MQ_CY, MQ_L, MQ_W } from './maquina-svg';

export type Modo = 'vias' | 'faixas';

export interface Plano {
  modo: Modo;
  /** machine scale (viewBox unit to px) */
  k: number;
  /** sampled route: pivot position in document px and heading in radians (0 = facing down the page) */
  x: Float32Array;
  y: Float32Array;
  a: Float32Array;
  /** a full turn fits around this sample */
  turn: Uint8Array;
  /** the machine may be seen at this sample (phones: 0 on the way down from one band to the next) */
  vista: Uint8Array;
  n: number;
  /** scroll position -> sample index, piecewise linear, both increasing */
  keyS: number[];
  keyI: number[];
  cruise: number;
  W: number;
  H: number;
  /** viewport height the plan was made for */
  vh: number;
}

export const DS = 2;
const FOLGA_VIAS = 8;
const FOLGA_FAIXAS = 7;
/** the machine is never seen closer than this to the left or right edge of the screen */
export const BORDA = 8;
/** 1/12 (Tomás: «tem de ser ligeiramente maior»): about 19 % larger than the 29/11 machine */
const K_VIAS = 1.25;
const K_FAIXAS: [number, number, number] = [0.76, 0.92, 440]; // min, max, width per unit

interface Ponto {
  x: number;
  y: number;
}

/** the machine's box turned by a about its pivot, as [x0, x1, y0, y1] around the pivot at (x, y) */
export function caixaRodada(x: number, y: number, a: number, k: number): [number, number, number, number] {
  const c = Math.cos(a);
  const s = Math.sin(a);
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const [u, v] of [[-MQ_CX, -MQ_CY], [MQ_W - MQ_CX, -MQ_CY], [MQ_W - MQ_CX, MQ_L - MQ_CY], [-MQ_CX, MQ_L - MQ_CY]]) {
    const px = (u * c - v * s) * k;
    const py = (u * s + v * c) * k;
    x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
  }
  return [x + x0, x + x1, y + y0, y + y1];
}

const median = (v: number[]) => {
  if (!v.length) return 0;
  const s = [...v].sort((p, q) => p - q);
  return s[Math.floor(s.length / 2)];
};

/** the route through the points, corners rounded by quadratic curves, resampled every DS px. marks: arc length at the
 *  start and the end of each corner, by point index */
function tracar(pts: Ponto[], raio: number[]) {
  const dx: number[] = [];
  const dy: number[] = [];
  const ini: number[] = [];
  const fim: number[] = [];
  let L = 0;
  let px = pts[0].x;
  let py = pts[0].y;
  dx.push(px); dy.push(py);
  const lineTo = (x: number, y: number) => {
    const d = Math.hypot(x - px, y - py);
    const n = Math.max(1, Math.ceil(d));
    for (let i = 1; i <= n; i++) {
      const nx = px + ((x - px) * i) / n;
      const ny = py + ((y - py) * i) / n;
      L += Math.hypot(nx - dx[dx.length - 1], ny - dy[dy.length - 1]);
      dx.push(nx); dy.push(ny);
    }
    px = x; py = y;
  };
  const quadTo = (cx: number, cy: number, x: number, y: number) => {
    const x0 = px, y0 = py;
    for (let i = 1; i <= 48; i++) {
      const t = i / 48, u = 1 - t;
      const nx = u * u * x0 + 2 * u * t * cx + t * t * x;
      const ny = u * u * y0 + 2 * u * t * cy + t * t * y;
      L += Math.hypot(nx - dx[dx.length - 1], ny - dy[dy.length - 1]);
      dx.push(nx); dy.push(ny);
    }
    px = x; py = y;
  };
  const len: number[] = [0];
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1], b = pts[i], c = pts[i + 1];
    const l1 = Math.hypot(b.x - a.x, b.y - a.y), l2 = Math.hypot(c.x - b.x, c.y - b.y);
    const r = Math.max(0, Math.min(raio[i] ?? 0, l1 / 2, l2 / 2));
    const ax = b.x - ((b.x - a.x) / (l1 || 1)) * r, ay = b.y - ((b.y - a.y) / (l1 || 1)) * r;
    const bx = b.x + ((c.x - b.x) / (l2 || 1)) * r, by = b.y + ((c.y - b.y) / (l2 || 1)) * r;
    lineTo(ax, ay);
    ini[i] = L;
    if (r > 0.5) quadTo(b.x, b.y, bx, by); else lineTo(b.x, b.y);
    fim[i] = L;
    len.push(L);
  }
  lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
  ini[0] = fim[0] = 0;
  ini[pts.length - 1] = fim[pts.length - 1] = L;

  /* resample by arc length */
  const n = Math.max(2, Math.floor(L / DS) + 1);
  const x = new Float32Array(n), y = new Float32Array(n), a = new Float32Array(n);
  let j = 0;
  const cum: number[] = [0];
  for (let i = 1; i < dx.length; i++) cum.push(cum[i - 1] + Math.hypot(dx[i] - dx[i - 1], dy[i] - dy[i - 1]));
  for (let i = 0; i < n; i++) {
    const s = Math.min(i * DS, L);
    while (j < cum.length - 2 && cum[j + 1] < s) j++;
    const f = cum[j + 1] > cum[j] ? (s - cum[j]) / (cum[j + 1] - cum[j]) : 0;
    x[i] = dx[j] + (dx[j + 1] - dx[j]) * f;
    y[i] = dy[j] + (dy[j + 1] - dy[j]) * f;
  }
  for (let i = 0; i < n; i++) {
    const p = Math.max(0, i - 2), q = Math.min(n - 1, i + 2);
    const tx = x[q] - x[p], ty = y[q] - y[p];
    a[i] = tx === 0 && ty === 0 ? (i ? a[i - 1] : 0) : Math.atan2(ty, tx) - Math.PI / 2;
  }
  return { x, y, a, n, ini, fim, L };
}

type Lado = 0 | 1 | 2 | 3; // 0 left margin, 1 right margin, 2 off screen left, 3 off screen right

interface Faixa {
  /** centre of the band, document px */
  c: number;
  h: number;
  /** a section starts inside it */
  seccao: boolean;
}

export function planear(raiz: Element, vh: number): Plano | null {
  const W = document.documentElement.clientWidth;
  const H = document.documentElement.scrollHeight;
  const obs: Caixa[] = obstaculosDoc(raiz);

  /* the free margins: where the content usually starts on each side (rows that reach the edge are not "usual") */
  const lefts: number[] = [];
  const rights: number[] = [];
  {
    const g0 = new Grelha(obs, W, H, 0);
    for (let r = 0; r < g0.rows.length; r += 2) {
      const b = g0.bordas(r);
      if (!b) continue;
      if (b[0] > 1) lefts.push(b[0]);
      if (b[1] < W - 1) rights.push(W - b[1]);
    }
  }
  const mL = median(lefts);
  const mR = median(rights);
  const margem = Math.min(mL, mR);
  const vias = margem - 2 * FOLGA_VIAS >= MQ_W * 0.52;
  const modo: Modo = vias ? 'vias' : 'faixas';
  const k = vias ? Math.min(K_VIAS, (margem - 2 * FOLGA_VIAS) / MQ_W) : Math.min(K_FAIXAS[1], Math.max(K_FAIXAS[0], W / K_FAIXAS[2]));
  const folga = vias ? FOLGA_VIAS : FOLGA_FAIXAS;
  const g = new Grelha(obs, W, H, folga);
  const hw = (MQ_W / 2) * k;
  const front = Math.max(MQ_CY, MQ_L - MQ_CY) * k;
  const bar = document.querySelector('.bar')?.getBoundingClientRect().height ?? 64;
  const cruise = Math.round(Math.min(Math.max(vh * 0.52, bar + 70), vh - 150));

  const xs = [mL / 2, W - mR / 2, -MQ_L * k, W + MQ_L * k];
  const off = (l: Lado) => l >= 2;

  /* free in a margin at this pivot height, facing up or down */
  const naVia = (l: Lado, y: number) => off(l) || g.livre(xs[l] - hw, xs[l] + hw, y - front, y + front);

  /* the bands: runs of rows clear across the whole crossing */
  const span: [number, number] = vias ? [xs[0] - front, xs[1] + front] : [0, W];
  const faixas: Faixa[] = [];
  const mainBox = document.querySelector('main')?.getBoundingClientRect();
  const mainTop = (mainBox?.top ?? 0) + scrollY;
  const mainBot = (mainBox?.bottom ?? H) + scrollY;
  const tops = [...document.querySelectorAll('main > section, main > header, footer')].map((s) => s.getBoundingClientRect().top + scrollY);
  const minH = 2 * hw + 4;
  {
    let a = -1;
    for (let r = 0; r <= g.rows.length; r++) {
      const y = r * ROW;
      const ok = r < g.rows.length && g.livre(span[0], span[1], y, y + ROW - 0.01);
      if (ok && a < 0) a = y;
      if (!ok && a >= 0) {
        const h = y - a;
        if (h >= minH && a > 0 && y < H && (vias || (a >= mainTop && y <= mainBot))) {
          const c = a + h / 2;
          faixas.push({ c, h, seccao: tops.some((t) => t >= a - 24 && t <= y + 24) });
        }
        a = -1;
      }
    }
  }

  /* where it starts and where it parks */
  const parque = (q: string) => {
    const el = document.querySelector(`[data-maquina-parque="${q}"]`);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return r.top + scrollY + Math.min(r.height / 2, 60);
  };
  let y0: number;
  let y1: number;
  let ini: Lado[];
  let fimL: Lado[];
  if (vias) {
    const p0 = parque('inicio');
    const p1 = parque('fim');
    y0 = p0 ?? (faixas[0]?.c ?? vh);
    y1 = p1 ?? H - vh;
    ini = ([0, 1] as Lado[]).filter((l) => naVia(l, y0));
    fimL = ([0, 1] as Lado[]).filter((l) => naVia(l, y1));
    if (!ini.length || !fimL.length) return null;
  } else {
    const usar = faixas.filter((f) => f.seccao);
    faixas.length = 0;
    faixas.push(...usar);
    if (!faixas.length) return null;
    y0 = faixas[0].c - front - 4;
    y1 = faixas[faixas.length - 1].c + front + 4;
    ini = [2];
    fimL = [2, 3];
  }
  const meio = faixas.filter((f) => f.c - front > y0 && f.c + front < y1);

  const proibido = new Set<string>();
  const feasMemo = new Map<string, boolean>();
  const planoCom = () => {
    /* Viterbi over the bands: state = side in the stretch after each band */
    const segs: [number, number][] = [];
    let a = y0;
    for (const f of meio) { segs.push([a, f.c]); a = f.c; }
    segs.push([a, y1]);
    const states: Lado[] = vias ? [0, 1, 2, 3] : [2, 3];
    const feas = (l: Lado, seg: [number, number]) => {
      if (off(l)) return true;
      const key = `${l}:${seg[0]}:${seg[1]}`;
      let v = feasMemo.get(key);
      if (v === undefined) {
        v = true;
        for (let y = seg[0]; y <= seg[1] && v; y += ROW) if (!naVia(l, y)) v = false;
        if (v) v = naVia(l, seg[1]);
        feasMemo.set(key, v);
      }
      return v;
    };
    const INF = 1e9;
    let cost = new Map<Lado, number>();
    const back: Map<Lado, Lado>[] = [];
    for (const l of states) cost.set(l, ini.includes(l) && feas(l, segs[0]) ? (off(l) ? 6 : 0) : INF);
    meio.forEach((f, j) => {
      const next = new Map<Lado, number>();
      const bk = new Map<Lado, Lado>();
      for (const b of states) {
        let best = INF, arg: Lado = b;
        if (!feas(b, segs[j + 1])) { next.set(b, INF); continue; }
        for (const ap of states) {
          const c0 = cost.get(ap)!;
          if (c0 >= INF) continue;
          let t: number;
          if (ap === b) t = f.seccao ? 2 : 0;
          else if (proibido.has(`${j}:${ap}>${b}`)) t = INF;
          else if (!vias) t = f.seccao ? 0 : 3;
          else if (off(ap) && off(b)) t = 9;
          else if (off(ap) || off(b)) t = (ap === 0 && b === 2) || (ap === 2 && b === 0) || (ap === 1 && b === 3) || (ap === 3 && b === 1) ? 4 : 7;
          else t = f.seccao ? 0 : 3;
          const tot = c0 + t + (off(b) && vias ? 6 : 0);
          if (tot < best) { best = tot; arg = ap; }
        }
        next.set(b, best);
        bk.set(b, arg);
      }
      cost = next;
      back.push(bk);
    });
    let end: Lado | null = null, bc = INF;
    for (const l of fimL) if ((cost.get(l) ?? INF) < bc) { bc = cost.get(l)!; end = l; }
    if (end === null) return null;
    const seq: Lado[] = [end];
    for (let j = back.length - 1; j >= 0; j--) seq.unshift(back[j].get(seq[0])!);
    return seq;
  };

  for (let guard = 0; guard < 24; guard++) {
    const seq = planoCom();
    if (!seq) return null;
    /* the polyline */
    const pts: Ponto[] = [{ x: xs[seq[0]], y: y0 }];
    const raio: number[] = [0];
    const cruz: { j: number; i: number; c: number; dx: number }[] = [];
    meio.forEach((f, j) => {
      const a = seq[j], b = seq[j + 1];
      if (a === b) return;
      const r = Math.max(0, Math.min(f.h / 2 - hw - 2, 46 * k));
      cruz.push({ j, i: pts.length, c: f.c, dx: Math.abs(xs[b] - xs[a]) });
      pts.push({ x: xs[a], y: f.c }, { x: xs[b], y: f.c });
      raio.push(off(a) ? 0 : r, off(b) ? 0 : r);
    });
    pts.push({ x: xs[seq[seq.length - 1]], y: y1 });
    raio.push(0);
    /* phones: in each band from a little inside one edge to a little inside the other, then down that edge (out of
       sight) to the next band, which goes back the other way */
    const R = Math.hypot(Math.max(MQ_CX, MQ_W - MQ_CX), Math.max(MQ_CY, MQ_L - MQ_CY)) * k;
    const xE = R + BORDA;
    const xD = W - R - BORDA;
    if (!vias) {
      pts.length = 0;
      raio.length = 0;
      faixas.forEach((f, j) => {
        const [a, b] = j % 2 ? [xD, xE] : [xE, xD];
        pts.push({ x: a, y: f.c }, { x: b, y: f.c });
        raio.push(0, 0);
      });
    }
    const t = tracar(pts, raio);
    const PAD = 6;
    const vista = new Uint8Array(t.n);
    if (vias) vista.fill(1);
    else faixas.forEach((_, j) => {
      for (let i = Math.ceil((t.ini[2 * j] + PAD) / DS); i <= Math.floor((t.ini[2 * j + 1] - PAD) / DS) && i < t.n; i++) vista[i] = 1;
    });

    /* check every sample with the turned box, facing along the route and facing back (it reverses when the visitor
       scrolls up where there is no room to turn, and the pivot is not in the middle of the box) */
    let bad = -1;
    for (let i = 0; i < t.n && bad < 0; i += 2) {
      if (!vista[i]) continue;
      for (const a of [t.a[i], t.a[i] + Math.PI]) {
        const [bx0, bx1, by0, by1] = caixaRodada(t.x[i], t.y[i], a, k);
        if (bx1 < 0 || bx0 > W) continue;
        if (!g.livre(bx0, bx1, by0, by1)) { bad = i; break; }
      }
    }
    if (bad >= 0 && !vias) {
      /* phones: drop the band where it failed */
      const yb = t.y[bad];
      let best = 0;
      faixas.forEach((f, q) => { if (Math.abs(f.c - yb) < Math.abs(faixas[best].c - yb)) best = q; });
      faixas.splice(best, 1);
      if (!faixas.length) return null;
      continue;
    }
    if (bad >= 0) {
      /* strike out the crossing nearest to the failure, or give up on the margins near it */
      const yb = t.y[bad];
      let best = -1, bd = Infinity;
      cruz.forEach((cz, q) => { const d = Math.abs(cz.c - yb); if (d < bd) { bd = d; best = q; } });
      if (best >= 0 && bd < 400) {
        const cz = cruz[best];
        proibido.add(`${cz.j}:${seq[cz.j]}>${seq[cz.j + 1]}`);
        continue;
      }
      return null;
    }

    /* scroll keys: margins keep level with the cruise line, crossings spread over a stretch of scroll */
    const keyS: number[] = [];
    const keyI: number[] = [];
    const add = (S: number, s: number) => {
      const i = s / DS;
      if (keyS.length) {
        S = Math.max(S, keyS[keyS.length - 1] + 1);
        if (i <= keyI[keyI.length - 1]) return;
      }
      keyS.push(S); keyI.push(i);
    };
    if (vias) {
      add(y0 - cruise, 0);
      for (const cz of cruz) {
        const B = Math.min(Math.max(cz.dx * 0.42, vh * 0.22), vh * 0.5);
        add(cz.c - cruise - B / 2, t.ini[cz.i]);
        add(cz.c - cruise + B / 2, t.fim[cz.i + 1]);
      }
      add(y1 - cruise, t.L);
    } else {
      /* phones: the machine is in each band for as long as the band is in sight. It waits a little inside one edge
         while the band is still under the contact bar at the bottom (out of sight), crosses as the band rises, and
         stops a little inside the other edge as the band goes under the top bar. Then it goes down that edge, out of
         sight, to the next band. Where two bands share the screen it stays in the first until half way between them
         and then shows in the next one: it is never seen leaving or coming back through the side of the screen. */
      const half = (MQ_W / 2) * k + 4;
      const dockEl = document.getElementById('dock');
      const floor = vh - (dockEl ? dockEl.offsetHeight + 6 : 0);
      const jan = faixas.map((f, j) => ({ lIn: t.ini[2 * j] + PAD, lOut: t.ini[2 * j + 1] - PAD, sIn: f.c - (floor - half), sOut: f.c - (bar + half) }));
      for (const w of jan) {
        if (w.sOut - w.sIn < vh * 0.12) { const m = (w.sIn + w.sOut) / 2; w.sIn = m - vh * 0.06; w.sOut = m + vh * 0.06; }
      }
      for (let q = 1; q < jan.length; q++) {
        const A = jan[q - 1], Bj = jan[q];
        if (A.sOut > Bj.sIn - 2) {
          const mid = (A.sOut + Bj.sIn) / 2;
          A.sOut = Math.min(A.sOut, mid - 1);
          Bj.sIn = Math.max(Bj.sIn, mid + 1);
        }
      }
      for (const w of jan) {
        add(w.sIn, w.lIn);
        add(w.sOut, w.lOut);
      }
    }

    /* where a full turn fits */
    const turn = new Uint8Array(t.n);
    for (let i = 0; i < t.n; i++) turn[i] = vista[i] && t.x[i] - R >= BORDA && t.x[i] + R <= W - BORDA && g.livre(t.x[i] - R, t.x[i] + R, t.y[i] - R, t.y[i] + R) ? 1 : 0;

    return { modo, k, x: t.x, y: t.y, a: t.a, turn, vista, n: t.n, keyS, keyI, cruise, W, H, vh };
  }
  return null;
}

/** sample index (float) for a scroll position */
export function indicePara(p: Plano, S: number): number {
  const { keyS, keyI } = p;
  if (S <= keyS[0]) return keyI[0];
  const last = keyS.length - 1;
  if (S >= keyS[last]) return keyI[last];
  let lo = 0, hi = last;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (keyS[m] <= S) lo = m; else hi = m;
  }
  const f = (S - keyS[lo]) / (keyS[hi] - keyS[lo]);
  return keyI[lo] + (keyI[hi] - keyI[lo]) * f;
}

/** first sample whose y reaches yDoc (y never decreases along the route) */
export function indiceDeY(p: Plano, yDoc: number): number {
  let lo = 0, hi = p.n - 1;
  if (p.y[hi] < yDoc) return hi;
  while (lo < hi) {
    const m = (lo + hi) >> 1;
    if (p.y[m] < yDoc) lo = m + 1; else hi = m;
  }
  return lo;
}
