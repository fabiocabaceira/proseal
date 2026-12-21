/* The excavator that comes down the landing page with the visitor (ProSeal only).

   Scroll decides where it is: the route (rota.ts) maps every scroll position to a point on a line that only runs through
   free space. Each frame the machine moves toward that point with a short ease (it stops when the finger stops) and a
   speed ceiling (a hard fling does not make it jump), and it never leaves the band of the screen between the bar and
   the dock. The tracks run by the distance actually travelled, it faces where it drives (the route's own heading, and a
   turn on the spot when the visitor reverses for a while and there is room), smoke from the stack runs faster when it
   moves, dust kicks up when it brakes, and when it stands the house slews a little and the arm settles.

   Behind it the tracks leave a short trail that fades (rasto.ts), and the arm sways a little with the drive.

   Reduced motion: it stands still, no trail, parked where the route ends (beside the quote form), and nothing animates.
   Decorative only: aria-hidden, pointer-events none, created after the opening and removed on unmount. */
import { MAQUINA_SVG, MQ_CX, MQ_CY, MQ_L, MQ_PASSO, MQ_W } from './maquina-svg';
import { montarRasto } from './rasto';
import { DS, caixaRodada, indiceDeY, indicePara, planear, type Plano } from './rota';
import { isCalm, onTitled } from '../lib/site';
import { alturaEcra, telemovel } from './altura';

declare global {
  interface Window {
    __maquina?: { parada(): boolean; velha(): boolean; modo(): string | null; plano(): object | null };
  }
}

const TAU = 0.075; // seconds: how long the machine takes to close most of the gap to its target
const VMAX = 9000; // px/s along the route: the ceiling, only against jumps (a link to #quote, a hard fling)
const GIRO = 6.5; // rad/s for a turn on the spot
const PASSO_RASTO = 1.8; // track plates drawn every MQ_PASSO units: past half a plate per frame the eye reads them backwards
const ESPERA_MAX = 450; // ms the machine may stay hidden after the page changed size, even if the scroll never rests
const QUIETO = 170; // ms without a scroll event before a new plan may run (a plan reads the whole page: never mid-scroll)

/* is the route straight down (one margin, no crossing) between two samples? Then the machine can ride with the page */
function reta(p: Plano, a: number, b: number): boolean {
  const i0 = Math.max(0, Math.min(p.n - 1, Math.floor(Math.min(a, b))));
  const i1 = Math.max(0, Math.min(p.n - 1, Math.ceil(Math.max(a, b))));
  const x = p.x[i0];
  for (let i = i0 + 1; i <= i1; i++) if (Math.abs(p.x[i] - x) > 0.5) return false;
  return true;
}

export function montarMaquina(): () => void {
  const calm = isCalm();
  const wrap = document.createElement('div');
  wrap.className = 'obra-mq';
  wrap.setAttribute('aria-hidden', 'true');
  const mq = document.createElement('div');
  mq.className = 'mq';
  mq.innerHTML = MAQUINA_SVG;
  wrap.append(mq);
  /* inside main: on phones the machine rides in the page itself (absolute, cut to main's box, so it can never widen or
     lengthen the page); on wide screens the same layer is fixed to the screen */
  const host = document.querySelector('main') ?? document.body;
  /* the trail goes under the machine, in the document (prints stay on the ground while the page scrolls) */
  const rasto = calm ? null : montarRasto(host);
  host.append(wrap);
  let hostTop = 0;
  const treads = [...mq.querySelectorAll<SVGGElement>('.mq-treads')];
  const vivo = mq.querySelector<SVGGElement>('.mq-vivo');
  let sway = 0;
  let lastSway = '';
  let lastOff = '';

  let plano: Plano | null = null;
  let vh = alturaEcra();
  let vw = innerWidth;
  let ih = innerHeight;
  let s = 0; // position on the route, in samples
  let treadDist = 0;
  let facing = 1;
  let flip = 0; // 0 facing along the route, PI facing back
  let lastDir = 0;
  let acc = 0;
  let vel = 0;
  let peak = 0;
  let peakT = 0;
  let quietSince = 0;
  let trava = 0;
  let raf = 0;
  let lastT = 0;
  let lastTf = '';
  let shown = false;
  let querVer = 0; // frames in a row it could be shown: it comes into sight only after two, so it never flashes for one
  let barH = 64;
  let dock: DOMRect | null = null;
  let dead = false;
  let lastS: number | null = null; // the scroll at the last frame, for the ride with the page
  let stale = false; // the page changed size since the plan: hidden until the next plan
  let lastScrollT = 0;
  let plannedW = 0;
  let plannedH = 0;
  const timers = new Set<number>();
  const later = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => { timers.delete(id); fn(); }, ms);
    timers.add(id);
  };

  const cls = (c: string, on: boolean) => { if (mq.classList.contains(c) !== on) mq.classList.toggle(c, on); };

  const readFixed = () => {
    barH = document.querySelector('.bar')?.getBoundingClientRect().height ?? 64;
    const d = document.getElementById('dock');
    const cs = d ? getComputedStyle(d) : null;
    /* the dock's resting box (offset*, so a slide-in transform in progress does not shrink it), plus a little air */
    dock = d && cs && cs.display !== 'none' && d.classList.contains('show') && !d.classList.contains('is-away')
      ? new DOMRect(d.offsetLeft - 8, d.offsetTop - 10, d.offsetWidth + 16, d.offsetHeight + 20) : null;
  };

  const size = (p: Plano) => {
    const w = MQ_W * p.k, h = MQ_L * p.k;
    mq.style.width = `${w}px`;
    mq.style.height = `${h}px`;
    mq.style.transformOrigin = `${MQ_CX * p.k}px ${MQ_CY * p.k}px`;
    wrap.classList.toggle('doc', calm);
    hostTop = host.getBoundingClientRect().top + scrollY;
    rasto?.escala(p.k);
  };

  const place = (x: number, y: number, a: number, show: boolean, under = false) => {
    if (!plano) return;
    const k = plano.k;
    const tf = `translate3d(${(x - MQ_CX * k).toFixed(1)}px,${(y - MQ_CY * k).toFixed(1)}px,0) rotate(${a.toFixed(4)}rad)`;
    if (tf !== lastTf) { mq.style.transform = tf; lastTf = tf; }
    if (show !== shown) { shown = show; cls('on', show); }
    /* 2/12: under something in the lane, it fades and sinks as if it drove under it, and keeps going */
    cls('sob', show && under);
  };

  const at = (p: Plano, i: number) => {
    const i0 = Math.max(0, Math.min(p.n - 1, Math.floor(i)));
    const i1 = Math.min(p.n - 1, i0 + 1);
    const f = Math.max(0, Math.min(1, i - i0));
    let da = p.a[i1] - p.a[i0];
    if (da > Math.PI) da -= 2 * Math.PI;
    if (da < -Math.PI) da += 2 * Math.PI;
    return { x: p.x[i0] + (p.x[i1] - p.x[i0]) * f, y: p.y[i0] + (p.y[i1] - p.y[i0]) * f, a: p.a[i0] + da * f, i: Math.round(i) };
  };

  /* reduced motion: parked at the end of the route, in the document, still */
  const parkStill = (p: Plano) => {
    let i = p.n - 1;
    while (i > 0 && p.sob[i]) i--;
    const q = at(p, i);
    place(q.x, q.y - hostTop, q.a, true);
  };

  const frame = (t: number) => {
    raf = 0;
    if (!plano || dead) return;
    const p = plano;
    const dt = lastT ? Math.min(0.05, Math.max(0.001, (t - lastT) / 1000)) : 1 / 60;
    lastT = t;
    const S = scrollY;
    const k = p.k;
    const alvo = indicePara(p, S);
    /* out of sight and more than a screen behind (a link that jumps down the page, a long fling): it catches up unseen
       instead of being dragged across the page in view */
    {
      const q0 = at(p, s);
      const sy0 = q0.y - S;
      const e0 = Math.max(MQ_CY, MQ_L - MQ_CY) * k;
      const fora = sy0 + e0 < 0 || sy0 - e0 > vh || q0.x + e0 < 0 || q0.x - e0 > p.W || !shown;
      if (fora && Math.abs(alvo - s) * DS > vh) { s = alvo; lastS = S; }
    }
    const s0 = s;
    /* in a margin the machine rides with the page: it keeps its place on the screen as the page moves, so a wheel
       notch or a lagging frame never makes it bob up and back down. Only what is left over (a crossing, the drive out
       of one) is eased. Never past the target. */
    if (lastS !== null && S !== lastS) {
      let c = (S - lastS) / DS;
      const gap = alvo - s;
      if (Math.sign(c) === Math.sign(gap)) {
        if (Math.abs(c) > Math.abs(gap)) c = gap;
        if (reta(p, s, s + c)) s += c;
      }
    }
    lastS = S;
    let step = (alvo - s) * DS * (1 - Math.exp(-dt / TAU));
    step = Math.max(-VMAX * dt, Math.min(VMAX * dt, step));
    let ns = s + step / DS;

    {
      /* never under the bar or the dock: keep the pivot inside the free band of the screen */
      const ext = Math.max(MQ_CY, MQ_L - MQ_CY) * k + 6;
      const xNow = p.x[Math.max(0, Math.min(p.n - 1, Math.round(ns)))];
      const hw = (MQ_L / 2) * k;
      const overDock = dock && xNow + hw > dock.left && xNow - hw < dock.right;
      const top = S + barH + ext;
      const bottom = S + (overDock && dock ? dock.top : vh) - ext;
      const lo = indiceDeY(p, top);
      const hi = indiceDeY(p, bottom);
      /* only along a straight stretch: a crossing has one height all the way, so a limit read by height would throw the
         machine from one end of it to the other in a single frame. Off the straight it may lag out of sight instead,
         and drives back under its ceiling. */
      if (ns < lo && reta(p, ns, lo)) ns = lo;
      if (ns > hi && reta(p, ns, hi)) ns = hi;
    }
    ns = Math.max(0, Math.min(p.n - 1, ns));
    const moved = (ns - s0) * DS;
    s = ns;

    const speed = Math.abs(moved) / dt;
    vel = vel * 0.75 + speed * 0.25;
    if (vel > peak || t - peakT > 260) { peak = vel; peakT = t; }
    const dir = Math.abs(moved) > 0.04 ? Math.sign(moved) : 0;
    if (dir) {
      if (dir === lastDir) acc += Math.abs(moved);
      else { acc = Math.abs(moved); lastDir = dir; }
      const lim = PASSO_RASTO * k;
      treadDist += Math.max(-lim, Math.min(lim, moved * facing));
    }

    const q = at(p, s);
    const sy = q.y - S;
    const screenY = q.y - S;
    const ext = Math.max(MQ_CY, MQ_L - MQ_CY) * k;
    let show = q.x + ext > 0 && q.x - ext < p.W && screenY + ext > -40 && screenY - ext < vh + 40;

    /* facing: turn round on the spot after a real reversal, where a full turn fits; otherwise reverse */
    const want = facing < 0 ? Math.PI : 0;
    if (!show) flip = want;
    else if (dir && dir !== facing && acc > 64 && p.turn[q.i]) facing = dir;
    const target = facing < 0 ? Math.PI : 0;
    if (flip !== target) {
      if (!p.turn[q.i]) flip = target;
      else {
        const d = target - flip;
        flip += Math.sign(d) * Math.min(Math.abs(d), GIRO * dt);
      }
    }

    /* the page changed size and the new plan waits for the scroll to rest: out of sight until then */
    if (stale) show = false;
    querVer = show ? querVer + 1 : 0;
    if (show && !shown && querVer < 2) show = false;
    /* 2/12: something in the lane (sob), or, which the lane should never allow, its box nearer an edge of the screen
       than p.borda, under the bar or on the dock: it goes under, out of sight, and keeps driving */
    let under = !!(p.sob[Math.floor(s)] || p.sob[Math.min(p.n - 1, Math.ceil(s))]);
    if (show && !under) {
      const [bx0, bx1, by0, by1] = caixaRodada(q.x, screenY, q.a + flip, k);
      if (bx0 < p.borda || bx1 > p.W - p.borda || by0 < Math.max(barH + 2, p.borda) || by1 > vh - p.borda) under = true;
      if (dock && bx1 > dock.left && bx0 < dock.right && by1 > dock.top && by0 < dock.bottom) under = true;
    }
    const wasSeen = shown && !mq.classList.contains('sob');
    place(q.x, sy, q.a + flip, show, under);
    const seen = show && !under;
    if (rasto) {
      /* the prints the tracks left this frame, on the route between where it was and where it is now */
      if (seen && wasSeen && moved) {
        const f = flip;
        const sa = s0, sb = s;
        rasto.andar((u) => { const r = at(p, sa + (sb - sa) * u); return { x: r.x, y: r.y - hostTop, a: r.a + f }; },
          moved, Math.sign(moved) * (Math.cos(flip) >= 0 ? 1 : -1));
      } else if (!seen) rasto.andar(() => ({ x: 0, y: 0, a: 0 }), 0, 0);
      rasto.seguir(hostTop - S, dock, q.x, q.y - hostTop);
    }
    const off = ((((treadDist / k) % MQ_PASSO) + MQ_PASSO) % MQ_PASSO).toFixed(1);
    /* 7/12: an SVG attribute, not a style: a style change on an SVG part recalculates style every frame; and only when it changes */
    if (off !== lastOff) { lastOff = off; for (const tr of treads) tr.setAttribute('transform', `translate(0 ${off})`); }

    /* the arm sways a little with the drive, by the road run, and settles when it stops */
    const swayAlvo = vel > 40 ? Math.sin(treadDist / (k * 13)) * 1.6 * Math.min(1, vel / 500) : 0;
    sway += (swayAlvo - sway) * Math.min(1, dt * 9);
    const sw = Math.abs(sway) < 0.02 ? '' : `rotate(${sway.toFixed(1)} 26 49)`;
    if (vivo && sw !== lastSway) { if (sw) vivo.setAttribute('transform', sw); else vivo.removeAttribute('transform'); lastSway = sw; }

    /* life */
    cls('anda', vel > 40);
    cls('re', vel > 20 && lastDir !== 0 && lastDir !== facing);
    if (vel < 4) { if (!quietSince) quietSince = t; } else quietSince = 0;
    cls('parada', !!quietSince && t - quietSince > 700);
    if (peak > 280 && vel < 30 && t - trava > 900 && seen) {
      trava = t;
      peak = 0;
      cls('trava', false);
      void mq.offsetWidth;
      cls('trava', true);
      later(() => cls('trava', false), 720);
    }

    const settled = Math.abs(alvo - s) < 0.02 && flip === target && vel < 2 && !(querVer === 1 && !shown);
    if (!settled) raf = requestAnimationFrame(frame);
    else {
      lastT = 0;
      vel = 0;
      sway = 0;
      if (vivo && lastSway) { vivo.removeAttribute('transform'); lastSway = ''; }
      cls('anda', false);
      cls('re', false);
      if (!mq.classList.contains('parada')) later(() => { if (!raf && !dead) cls('parada', true); }, 700);
    }
  };

  const kick = () => {
    if (!raf && plano && !calm && !dead) raf = requestAnimationFrame(frame);
  };

  const plan = () => {
    if (dead) return;
    readFixed();
    const p = planear(wrap, vh);
    plano = p;
    stale = false;
    rasto?.limpar();
    lastS = null;
    plannedW = document.body.offsetWidth;
    plannedH = document.body.offsetHeight;
    document.documentElement.dataset.maquina = p ? p.modo : 'sem-via';
    if (!p) { place(-999, -999, 0, false); return; }
    size(p);
    lastTf = '';
    if (calm) { parkStill(p); return; }
    s = indicePara(p, scrollY);
    lastT = 0;
    kick();
  };

  /* a new plan reads the whole page (15 ms on a laptop, four times that on a slow phone), so it never runs while the
     visitor scrolls: it waits for the scroll to rest. Until then the old plan no longer matches the page, so the
     machine stays out of sight (stale) rather than risk standing on something that moved. */
  let pend = 0;
  const ric = (window as Window & { requestIdleCallback?: (cb: () => void, o?: object) => number }).requestIdleCallback;
  /* 7/12 (Tomás: «quando se chega ao what we do a máquina desaparece e depois não volta»): on a phone the finger and the
     momentum keep the scroll going for seconds, and the page kept changing size under it (panels opening), so the plan
     waited for a rest that never came and the machine stayed hidden. It now waits for a rest at most ESPERA_MAX ms. */
  let staleDesde = 0;
  const cansou = () => performance.now() - staleDesde > ESPERA_MAX;
  const quando = () => {
    if (dead) return;
    if (performance.now() - lastScrollT < QUIETO && !cansou()) { pend = window.setTimeout(quando, QUIETO); return; }
    const go = () => {
      if (dead) return;
      if (performance.now() - lastScrollT < QUIETO && !cansou()) { pend = window.setTimeout(quando, QUIETO); return; }
      plan();
    };
    if (ric && !cansou()) ric(go, { timeout: 400 }); else go();
  };
  const replan = () => {
    if (!stale) staleDesde = performance.now();
    stale = true;
    rasto?.limpar();
    kick();
    clearTimeout(pend);
    pend = window.setTimeout(quando, 180);
  };
  /* the body changed size (an image, a panel that opens, a font): plan again. The observer also reports once when it
     starts, with the size the first plan already used: that one is skipped */
  const onBody = () => {
    if (document.body.offsetWidth === plannedW && document.body.offsetHeight === plannedH) return;
    replan();
  };

  const onScroll = () => { lastScrollT = performance.now(); kick(); };
  const onResize = () => {
    if (innerWidth !== vw || (!telemovel() && innerHeight !== ih)) {
      vw = innerWidth;
      ih = innerHeight;
      vh = alturaEcra();
      replan();
    } else readFixed();
  };
  const ro = new ResizeObserver(onBody);
  const dockEl = document.getElementById('dock');
  const mo = new MutationObserver(() => { readFixed(); kick(); });

  window.__maquina = {
    parada: () => !raf && !!plano && !stale,
    velha: () => stale,
    modo: () => plano?.modo ?? null,
    plano: () => plano && { modo: plano.modo, k: plano.k, n: plano.n, keyS: plano.keyS, keyI: plano.keyI, cruise: plano.cruise,
      /* where it goes under, as [from, to] in document px of the pivot */
      sobRuns: Array.from(plano.sob).reduce((acc: number[][], v, i) => {
        if (v && (!i || !plano!.sob[i - 1])) acc.push([Math.round(plano!.y[i]), Math.round(plano!.y[i])]);
        if (v) acc[acc.length - 1][1] = Math.round(plano!.y[i]);
        return acc;
      }, []),
      xs: [...new Set(Array.from(plano.x, (v) => Math.round(v)))].slice(0, 40),
      /* the route's corners, for the proofs: [x, y] wherever the line changes direction, plus both ends */
      cantos: Array.from(plano.x).flatMap((x, i, xs) => {
        if (i === 0 || i === xs.length - 1) return [[Math.round(x), Math.round(plano!.y[i])]];
        const a = Math.abs(xs[i] - xs[i - 1]) > 0.2, b = Math.abs(xs[i + 1] - xs[i]) > 0.2;
        return a !== b ? [[Math.round(x), Math.round(plano!.y[i])]] : [];
      }) },
  };

  const stopTitled = onTitled(() => {
    if (dead) return;
    const go = () => {
      plan();
      addEventListener('scroll', onScroll, { passive: true });
      addEventListener('resize', onResize);
      ro.observe(document.body);
      if (dockEl) mo.observe(dockEl, { attributes: true, attributeFilter: ['class', 'style'] });
    };
    (document.fonts?.ready ?? Promise.resolve()).then(() => { if (!dead) later(go, 120); });
  });

  return () => {
    dead = true;
    stopTitled();
    cancelAnimationFrame(raf);
    clearTimeout(pend);
    timers.forEach((id) => clearTimeout(id));
    removeEventListener('scroll', onScroll);
    removeEventListener('resize', onResize);
    ro.disconnect();
    mo.disconnect();
    wrap.remove();
    rasto?.destruir();
    delete window.__maquina;
    delete document.documentElement.dataset.maquina;
  };
}
