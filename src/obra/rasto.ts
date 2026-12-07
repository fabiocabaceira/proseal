/* The excavator's trail (29/11): the marks its tracks leave on the ground, only near it, fading as it goes.

   Every time the trailing end of the tracks has run one plate pitch, one print is laid there: the two track beds with
   one plate mark across each, turned like the machine. The prints sit in the document (a layer inside main), so they
   stay on the ground while the page scrolls, and each one fades out by itself in about a second and a half (Web
   Animations on opacity, run by the compositor: no layout, no paint per frame). The trail is also cut by length: no
   more prints than about 210 px of road; the oldest ones are hurried out before they are reused.

   Never over content: a print is laid only where the machine is shown, and inside the machine's own footprint at that
   moment (the trailing end of the tracks), and every place the machine stands on has been checked free by the route
   (rota.ts) with the machine's whole box. So the trail can only be where the machine was allowed to be. When the page
   changes size (the plan goes stale) every print goes at once, and prints that scroll under the contact dock are hidden
   there. The proof (tools/maquina-nunca-tapa.mjs) measures the trail too.

   Reduced motion: there is no trail (montarMaquina never creates it). */
import { MQ_LAGARTA, MQ_PASSO } from './maquina-svg';

const VIDA = 1500; // ms: a print's whole life
const COMPRIMENTO = 210; // px of road the trail may cover at most
const MAX_PRINTS = 36;
/* 7/12 (Tomás: «todo o scroll mais suave»): one print every second plate pitch, not every one. Each print is an
   animation of its own; half as many halves the trail's cost per frame, and at this size the marks still read as tracks */
const CADA = 2;

interface Print {
  el: HTMLDivElement;
  anim: Animation | null;
  x: number;
  y: number; // document px, relative to the host
  vivo: boolean;
  escondido: boolean;
}

export interface Rasto {
  /** k changed (a new plan): sizes follow, old prints go */
  escala(k: number): void;
  /** the machine moved along the route from one place to another this frame; lay the prints it left */
  andar(em: (t: number) => { x: number; y: number; a: number }, moved: number, dirLocal: number): void;
  /** every frame: hide prints under the dock (screen coordinates), and drop the ones the machine has left far behind
   *  (a jump, a long fling): the trail is only ever near it. mx, my: the machine's pivot, host coordinates */
  seguir(hostTopNoEcra: number, dock: DOMRect | null, mx: number, my: number): void;
  limpar(): void;
  destruir(): void;
}

export function montarRasto(host: HTMLElement): Rasto {
  const layer = document.createElement('div');
  layer.className = 'obra-rasto';
  layer.setAttribute('aria-hidden', 'true');
  host.append(layer);
  const prints: Print[] = [];
  let head = 0;
  let k = 1;
  let cap = 40;
  let acc = 0; // px run by the trailing end since the last print

  const novo = (): Print => {
    const el = document.createElement('div');
    el.className = 'rs';
    layer.append(el);
    return { el, anim: null, x: 0, y: 0, vivo: false, escondido: false };
  };

  const apagar = (p: Print) => {
    p.anim?.cancel();
    p.anim = null;
    p.vivo = false;
    p.el.style.visibility = 'hidden';
  };

  const pousar = (x: number, y: number, a: number) => {
    if (prints.length < cap) prints.push(novo());
    const p = prints[head % prints.length];
    head = (head + 1) % cap;
    p.anim?.cancel();
    p.x = x;
    p.y = y;
    p.vivo = true;
    p.escondido = false;
    p.el.style.visibility = 'visible';
    p.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${a.toFixed(3)}rad)`;
    const an = p.el.animate([{ opacity: 1 }, { opacity: 0.8, offset: 0.25 }, { opacity: 0 }], { duration: VIDA, easing: 'linear', fill: 'forwards' });
    an.onfinish = () => { if (p.anim === an) apagar(p); };
    p.anim = an;
    /* the trail is cut by length too: the print a few behind the end of the allowance is hurried out, so the oldest
       never pops when it is reused */
    const n = prints.length;
    if (n >= cap) {
      const old = prints[(head + 6) % n];
      if (old?.vivo && old.anim && old.anim.playbackRate < 4) old.anim.updatePlaybackRate(5);
    }
  };

  return {
    escala(nk) {
      k = nk;
      cap = Math.max(16, Math.min(MAX_PRINTS, Math.ceil(COMPRIMENTO / (MQ_PASSO * CADA * k))));
      layer.style.setProperty('--k', String(k));
      for (const p of prints) apagar(p);
      for (const p of prints.splice(cap)) p.el.remove();
      head = 0;
      acc = 0;
    },
    andar(em, moved, dirLocal) {
      const step = MQ_PASSO * CADA * k;
      const m = Math.abs(moved);
      /* a jump (catching up out of sight) is not driving: no prints */
      if (!m) { acc = 0; return; }
      if (m > 90 * k) { this.limpar(); return; }
      /* the trailing end: the rear of the tracks driving forward, their front when reversing */
      const ly = (dirLocal > 0 ? MQ_LAGARTA.tras + MQ_PASSO / 2 : MQ_LAGARTA.frente - MQ_PASSO / 2) * k;
      let t = (step - acc) / m; // fraction of this frame's road where the next print falls
      acc += m;
      while (acc >= step && t <= 1) {
        /* on the route itself (never a chord across a corner): every point of it was checked free with the whole box */
        const { x, y, a } = em(t);
        pousar(x - ly * Math.sin(a), y + ly * Math.cos(a), a);
        acc -= step;
        t += step / m;
      }
    },
    seguir(top, dock, mx, my) {
      const r = (Math.abs(MQ_LAGARTA.x0) + 0.5) * k;
      const longe = (COMPRIMENTO + 40) ** 2;
      for (const p of prints) {
        if (!p.vivo) continue;
        if ((p.x - mx) ** 2 + (p.y - my) ** 2 > longe) { apagar(p); p.escondido = false; continue; }
        const sy = p.y + top;
        const sob = !!dock && p.x + r > dock.left && p.x - r < dock.right && sy + r > dock.top && sy - r < dock.bottom;
        if (sob !== p.escondido) { p.escondido = sob; p.el.style.visibility = sob ? 'hidden' : 'visible'; }
      }
    },
    limpar() {
      for (const p of prints) if (p.vivo) apagar(p);
      acc = 0;
    },
    destruir() {
      for (const p of prints) p.anim?.cancel();
      layer.remove();
    },
  };
}
