/* The machine's lane down the page, planned from the free space (vias.ts) every time the layout changes.

   2/12 (Tomás: «eu pedi para a retroescavadora não sair para fora do site e estar sempre dentro dos limites A IR PARA
   BAIXO»): the machine only ever drives straight down the page as the visitor scrolls (and back up, in reverse, when
   they scroll up), facing down, in one vertical lane. It never crosses the page, never turns to the side, never enters
   or leaves through an edge. On the screen it keeps level with a cruise line; on the page it moves with the scroll.

   Wide screens (1024 px and up, "via"): the lane is the free side gutter (left or right, whichever is free for more of
   the page), the whole machine at least 24 px from every edge of the screen. Phones and tablets ("calha"): a small
   machine hugging the left side, 8 px from the edge, in the room the layout leaves for it (site.css, «a calha da
   máquina»).

   Where something is in the lane (a full-width photograph or video, a carousel, on phones whatever reaches the lane) the
   machine fades out as if it drove under it, keeps going underneath, and fades back in below («como se estivesse a ir
   por baixo»): those samples are marked "sob". It is never seen over text, a photograph, a button or a form. */
import { Grelha, obstaculosDoc, type Caixa } from './vias';
import { MQ_CX, MQ_CY, MQ_L, MQ_W } from './maquina-svg';

export type Modo = 'via' | 'calha';

export interface Plano {
  modo: Modo;
  /** machine scale (viewBox unit to px) */
  k: number;
  /** sampled route: pivot position in document px and heading in radians (0 = facing down the page) */
  x: Float32Array;
  y: Float32Array;
  a: Float32Array;
  /** a full turn fits around this sample (never, since 2/12: it only drives down and backs up) */
  turn: Uint8Array;
  /** something is in the lane here: the machine goes under it, out of sight */
  sob: Uint8Array;
  /** how close to an edge of the screen the machine may be seen (px) */
  borda: number;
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
/** wide screens from here: the lane is a side gutter */
export const LARGO = 1024;
/** wide screens: the whole machine at least this far from every edge of the screen */
const BORDA_LARGO = 24;
/** phones and tablets: from the left edge (site.css gives the content a left inset so the lane is free) */
const BORDA_CALHA = 8;
/** clearance to what the machine must not touch */
const FOLGA_LARGO = 8;
const FOLGA_CALHA = 6;
/** 1/12 (Tomás: «tem de ser ligeiramente maior»): the largest it gets in a wide gutter */
const K_MAX = 1.25;
const K_MIN = 0.5;
/** 2/12 (phones: «reduz»): 20 px wide, 38 px long */
const K_CALHA = 20 / 44;
/** it fades out this far before its box would meet something, so the fade ends before the edge of it */
const ANTES = 18;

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

export function planear(raiz: Element, vh: number): Plano | null {
  const W = document.documentElement.clientWidth;
  const H = document.documentElement.scrollHeight;
  const obs: Caixa[] = obstaculosDoc(raiz);
  const largo = W >= LARGO;
  const modo: Modo = largo ? 'via' : 'calha';
  const borda = largo ? BORDA_LARGO : BORDA_CALHA;
  const g = new Grelha(obs, W, H, largo ? FOLGA_LARGO : FOLGA_CALHA);
  const bar = document.querySelector('.bar')?.getBoundingClientRect().height ?? 64;
  const cruise = Math.round(Math.min(Math.max(vh * 0.52, bar + 70), vh - 150));
  const y0 = cruise;
  const y1 = Math.max(y0 + DS, H - vh + cruise);
  const n = Math.floor((y1 - y0) / DS) + 1;

  /* the samples where something is in the lane at x, for a machine of scale k */
  const sobPara = (x: number, k: number) => {
    const hw = (MQ_W / 2) * k;
    const sob = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const y = y0 + i * DS;
      sob[i] = g.livre(x - hw, x + hw, y - MQ_CY * k - ANTES, y + (MQ_L - MQ_CY) * k + ANTES) ? 0 : 1;
    }
    /* a free stretch shorter than the machine and a little more: it stays under (no blink between two photographs) */
    const curto = Math.ceil((MQ_L * k + 60) / DS);
    for (let i = 0; i < n; ) {
      if (sob[i]) { i++; continue; }
      let j = i;
      while (j < n && !sob[j]) j++;
      if (i > 0 && j < n && j - i < curto) sob.fill(1, i, j);
      i = j;
    }
    let c = 0;
    for (let i = 0; i < n; i++) c += sob[i];
    return { sob, c };
  };

  let k: number;
  let x: number;
  let sob: Uint8Array;
  if (!largo) {
    k = K_CALHA;
    x = borda + (MQ_W / 2) * k;
    sob = sobPara(x, k).sob;
  } else {
    /* the free gutters: where the content usually starts on each side (rows that reach the edge are not "usual") */
    const lefts: number[] = [];
    const rights: number[] = [];
    const g0 = new Grelha(obs, W, H, 0);
    for (let r = 0; r < g0.rows.length; r += 2) {
      const b = g0.bordas(r);
      if (!b) continue;
      if (b[0] > 1) lefts.push(b[0]);
      if (b[1] < W - 1) rights.push(W - b[1]);
    }
    let best: { k: number; x: number; sob: Uint8Array; c: number } | null = null;
    for (const [m, esq] of [[median(lefts), true], [median(rights), false]] as [number, boolean][]) {
      const kk = Math.max(K_MIN, Math.min(K_MAX, (m - borda - FOLGA_LARGO - 2) / MQ_W));
      const hw = (MQ_W / 2) * kk;
      /* in the middle of the gutter, never nearer the edge than borda */
      const xx = esq ? Math.max(borda + hw, m / 2) : Math.min(W - borda - hw, W - m / 2);
      const r = sobPara(xx, kk);
      if (!best || r.c < best.c) best = { k: kk, x: xx, sob: r.sob, c: r.c };
    }
    ({ k, x, sob } = best!);
  }

  const xs = new Float32Array(n).fill(x);
  const ys = new Float32Array(n);
  for (let i = 0; i < n; i++) ys[i] = y0 + i * DS;
  /* scroll -> sample: level with the cruise line all the way */
  const keyS = [0, y1 - cruise];
  const keyI = [0, n - 1];
  return { modo, k, x: xs, y: ys, a: new Float32Array(n), turn: new Uint8Array(n), sob, borda, n, keyS, keyI, cruise, W, H, vh };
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
