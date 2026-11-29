import { useEffect, useRef } from 'react';
import { isCalm } from '../../lib/site';

/* A figure that counts up like a site odometer as it scrolls into view: each digit is a reel of 0 to 9 that only moves
   with transform, and a digit turns over only when the one to its right passes 9, as on a real counter. It is scrubbed
   by the scroll (scroll back and it counts down), never by a timer. Screen readers and search engines read the real
   figure from the hidden text; the prerendered page shows the final digits, and so does reduced motion. */

const REEL = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0];

/** where each reel stands for a value v: the lowest turns smoothly, the others only during their carry */
function posicoes(v: number, n: number): number[] {
  const out: number[] = [];
  for (let k = 0; k < n; k++) {
    const unit = 10 ** k;
    const whole = Math.floor(v / unit);
    /* a reel turns over only while every reel to its right stands on 9 and the last one is moving */
    const carry = k === 0 ? v % 1 : Math.max(0, (v % unit) - (unit - 1));
    out.push((whole % 10) + carry);
  }
  return out.reverse();
}

const move = (pos: number) => `translate3d(0,${(-(pos / REEL.length) * 100).toFixed(3)}%,0)`;

export default function Contador({ to, from }: { to: number; from: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const digits = String(to).length;
  const final = posicoes(to, digits);

  useEffect(() => {
    const el = ref.current;
    if (!el || isCalm()) return;
    const reels = [...el.querySelectorAll<HTMLElement>('.odo-r')];
    const cols = [...el.querySelectorAll<HTMLElement>('.odo-c')];
    let colW = cols[0]?.offsetWidth ?? 0;
    let raf = 0;
    let last = -1;
    let live = false;
    let idle = 0;
    let snapped = false;
    const frame = () => {
      raf = 0;
      /* back from a snap: ease out of it over a few frames instead of jumping back to the scroll's half digit */
      if (snapped) {
        snapped = false;
        reels.forEach((r) => { r.style.transition = 'transform .16s linear'; });
        window.setTimeout(() => { if (!snapped) reels.forEach((r) => { r.style.transition = ''; }); }, 170);
      }
      const r = el.getBoundingClientRect();
      const vh = innerHeight;
      /* from just above the bottom of the screen (clear of the phone's contact bar) to 70% of the way down: the count is
         over before anyone stops to read it, so a page at rest never shows a wrong year or headcount */
      let p = (vh * 0.92 - r.top) / (vh * 0.22);
      p = p < 0 ? 0 : p > 1 ? 1 : p;
      const e = 1 - (1 - p) ** 3;
      const raw = from + (to - from) * e;
      /* a detent, as on a real counter: each step turns over in the middle third of its stretch of scroll and stands
         whole the rest of the time, so a page that stops scrolling never rests on half a digit */
      const whole = Math.floor(raw);
      const t = Math.min(1, Math.max(0, (raw - whole - 0.33) / 0.34));
      const v = whole + t * t * (3 - 2 * t);
      const key = Math.round(v * 100);
      if (key === last) return;
      last = key;
      posicoes(v, digits).forEach((pos, i) => { reels[i].style.transform = move(pos); });
      /* the scroll stopped with a digit turning over: it settles on the nearer figure, as a real counter clicks home */
      clearTimeout(idle);
      if (v % 1 > 0.001) {
        idle = window.setTimeout(() => {
          snapped = true;
          last = -1;
          const w = Math.round(v);
          reels.forEach((r) => { r.style.transition = 'transform .28s cubic-bezier(.2,.7,.3,1)'; });
          posicoes(w, digits).forEach((pos, i) => { reels[i].style.transform = move(pos); });
        }, 140);
      }
      /* a leading reel that would read 0 stays out of sight until its first carry, and the figure slides left by its
         width so no gap opens in front of it */
      let gap = 0;
      cols.forEach((c, i) => {
        const k = digits - 1 - i;
        if (k === 0) return;
        const shown = Math.min(1, Math.max(0, v - (10 ** k - 1)));
        c.style.opacity = shown.toFixed(3);
        gap += 1 - shown;
      });
      el.style.transform = gap ? `translate3d(${(-gap * colW).toFixed(2)}px,0,0)` : '';
    };
    const kick = () => { if (live && !raf) raf = requestAnimationFrame(frame); };
    const remeasure = () => { colW = cols[0]?.offsetWidth ?? 0; last = -1; kick(); };
    const io = new IntersectionObserver(([e]) => { live = e.isIntersecting; kick(); }, { threshold: 0 });
    io.observe(el);
    addEventListener('scroll', kick, { passive: true });
    addEventListener('resize', remeasure);
    live = true;
    kick();
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      clearTimeout(idle);
      removeEventListener('scroll', kick);
      removeEventListener('resize', remeasure);
    };
  }, [from, to, digits]);

  return (
    <>
      <span className="sr-only">{to}</span>
      <span className="odo" aria-hidden="true" ref={ref}>
        {final.map((pos, i) => (
          <span className="odo-c" key={i}>
            <span className="odo-r" style={{ transform: move(pos) }}>
              {REEL.map((d, j) => <span key={j}>{d}</span>)}
            </span>
          </span>
        ))}
      </span>
    </>
  );
}
