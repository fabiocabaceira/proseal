/* Scroll scrub for the "How we work" scene: one number, p from 0 to 1 while the drawing crosses the screen (29/11:
   nothing is pinned, the page always runs: p is 0 when the top of the drawing comes in at 92 % of the screen height
   and 1 when its bottom reaches 55 %, so the house is up while it is in plain sight), and every part of the
   drawing reads its own stretch of p from data attributes. Nothing runs on a timer: scroll back and the house comes down
   again. Only transform, opacity and stroke-dashoffset are written, and only for the parts whose value changed; the loop
   sleeps while the section is off screen.

   data-ph="a b kind" and, for parts that leave at handover, data-out="a b". Kinds:
     sy   grows up from its foot        syd  grows down from its top     sx   grows right from its left end
     sxr  grows left from its right end op   fades in (to data-max)      draw strokes itself (pathLength="1")
     pop  rises 8 units and fades in    drop comes down on the crane's hook */

export type Kind = 'sy' | 'syd' | 'sx' | 'sxr' | 'op' | 'draw' | 'pop' | 'drop';

const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = (v: number) => v * v * (3 - 2 * v);

export function valor(p: number, ph: string, out?: string): number {
  const [a, b] = ph.split(' ').map(Number);
  let v = ease(clamp((p - a) / (b - a)));
  if (out) {
    const [c, d] = out.split(' ').map(Number);
    v *= 1 - ease(clamp((p - c) / (d - c)));
  }
  return v;
}

/** the style a part has at progress p; the same function gives the prerendered (finished) state */
export function estilo(kind: Kind, v: number, max = 1): Record<string, string | number> {
  switch (kind) {
    case 'sy': case 'syd': return { transform: `scaleY(${v.toFixed(3)})` };
    case 'sx': case 'sxr': return { transform: `scaleX(${v.toFixed(3)})` };
    case 'op': return { opacity: +(v * max).toFixed(3) };
    case 'draw': return { strokeDashoffset: +(1 - v).toFixed(3), opacity: v > 0 ? 1 : 0 };
    case 'pop': return { opacity: +v.toFixed(3), transform: `translateY(${((1 - v) * 8).toFixed(2)}px)` };
    case 'drop': return { opacity: v > 0.01 ? 1 : 0, transform: `translateY(${((1 - v) * -150).toFixed(1)}px)` };
  }
}

interface Part {
  el: SVGElement;
  kind: Kind;
  ph: string;
  out?: string;
  max: number;
  last: number;
}

/** binds the scene: returns a cleanup */
export function ligarCena(sec: HTMLElement, onStep: (p: number) => void): () => void {
  const parts: Part[] = [...sec.querySelectorAll<SVGElement>('[data-ph]')].map((el) => {
    const [a, b, kind] = el.dataset.ph!.split(' ');
    return { el, kind: kind as Kind, ph: `${a} ${b}`, out: el.dataset.out, max: Number(el.dataset.max ?? 1), last: -1 };
  });
  let raf = 0;
  let live = false;
  let lastP = -1;
  let top = 0;
  let run = 0;
  const fig = sec.querySelector<HTMLElement>('.obra-fig') ?? sec;
  const measure = () => {
    const r = fig.getBoundingClientRect();
    const vh = innerHeight;
    top = r.top + scrollY - vh * 0.92;
    run = Math.max(vh * 0.3, r.height + vh * 0.37);
    lastP = -1;
  };
  measure();

  const frame = () => {
    raf = 0;
    const p = run > 0 ? clamp((scrollY - top) / run) : 1;
    if (Math.abs(p - lastP) < 0.0005) return;
    lastP = p;
    for (const part of parts) {
      const v = Math.round(valor(p, part.ph, part.out) * 1000) / 1000;
      if (v === part.last) continue;
      part.last = v;
      Object.assign(part.el.style, estilo(part.kind, v, part.max));
    }
    onStep(p);
  };
  const kick = () => { if (live && !raf) raf = requestAnimationFrame(frame); };
  const ro = new ResizeObserver(() => { measure(); kick(); });
  ro.observe(sec);
  ro.observe(document.body);
  const io = new IntersectionObserver(([e]) => {
    live = e.isIntersecting;
    if (live) kick();
  }, { threshold: 0 });
  io.observe(sec);
  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', kick);
  live = true;
  kick();
  return () => {
    io.disconnect();
    ro.disconnect();
    cancelAnimationFrame(raf);
    removeEventListener('scroll', kick);
    removeEventListener('resize', kick);
  };
}
