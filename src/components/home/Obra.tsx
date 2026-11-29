import { useEffect, useRef, type CSSProperties } from 'react';
import { estilo, ligarCena, valor, type Kind } from '../../obra/cena';
import { fixarAltura } from '../../obra/altura';
import { isCalm, track } from '../../lib/site';

/* "How we work" on the landing page: one scene that follows the scroll (nothing pinned, the page always runs) in which a house goes up the way ProSeal builds it.
   The survey and the written quote, the slab, the frame, the scaffold and the crane bringing materials bought direct,
   the second floor, the roof, the walls and windows; then the scaffold and the crane come down and the windows light up
   for the handover. The three steps beside it are the client's own (Survey and quote, Build, Handover); the one under
   way is in ink, the others stay readable in grey. The drawing is prerendered finished, so without the script, with
   reduced motion and for search engines the page shows the completed house. Steps and timings: src/obra/cena.ts. */

const STEPS = [
  { t: 'Survey and quote', p: 'We visit, measure and send you a written quote.', end: 0.25 },
  { t: 'Build', p: 'Our own staff run the site, with materials bought direct.', end: 0.8 },
  { t: 'Handover', p: 'Handed over complete, and our aftercare continues.', end: 1 },
] as const;
const START = [0, 0.25, 0.8];

/** a part of the drawing: its stretch of the scroll, and its finished state for the prerendered page */
interface PartProps {
  'data-ph': string;
  'data-out'?: string;
  'data-max'?: number;
  style: CSSProperties;
}
function ph(spec: string, out?: string, max?: number): PartProps {
  const [a, b, kind] = spec.split(' ');
  const v = valor(1, `${a} ${b}`, out);
  return {
    'data-ph': spec,
    ...(out ? { 'data-out': out } : {}),
    ...(max !== undefined ? { 'data-max': max } : {}),
    style: estilo(kind as Kind, v, max ?? 1) as CSSProperties,
  };
}

const COLS = [172, 268, 364, 460];
const HATCH = Array.from({ length: 37 }, (_, i) => `M${30 + i * 16} 364l-8 9`).join('');

export default function Obra() {
  const sec = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = sec.current;
    if (!el || isCalm()) return;
    const stopU = fixarAltura();
    el.classList.add('live');
    const items = [...el.querySelectorAll<HTMLLIElement>('.obra-steps li')];
    const bars = items.map((li) => li.querySelector<HTMLElement>('.obra-l i'));
    let step = -1;
    let seen = false;
    const stop = ligarCena(el, (p) => {
      const k = p >= 0.8 ? 2 : p >= 0.25 ? 1 : 0;
      bars.forEach((b, i) => {
        if (!b) return;
        const f = Math.min(1, Math.max(0, (p - START[i]) / (STEPS[i].end - START[i])));
        b.style.transform = `scaleX(${f.toFixed(3)})`;
      });
      if (k !== step) {
        step = k;
        items.forEach((li, i) => {
          li.classList.toggle('is-on', i === k);
          li.classList.toggle('is-done', i < k || p >= 0.999);
        });
      }
      if (!seen && p > 0.98) { seen = true; track('process_complete'); }
    });
    return () => { stop(); stopU(); el.classList.remove('live'); };
  }, []);

  return (
    <section className="obra" id="process" ref={sec} aria-labelledby="obra-h">
      <div className="obra-pin">
        <div className="obra-head">
          <p className="obra-k"><span>How we work</span><span>Gibraltar</span></p>
          <h2 className="h" id="obra-h">
            From survey{' '}
            <em>to handover.</em>
          </h2>
        </div>
        <ol className="obra-steps">
          {STEPS.map((s, i) => (
            <li key={s.t}>
              <span className="obra-l" aria-hidden="true"><i /></span>
              <span className="obra-n" aria-hidden="true">{`0${i + 1}`}</span>
              <h3>{s.t}</h3>
              <p>{s.p}</p>
            </li>
          ))}
        </ol>
        <p className="obra-go">
          <a className="pill dark" href="#quote" data-cta="process-quote">Request a quote</a>
        </p>
        <figure className="obra-fig" aria-hidden="true">
          <svg viewBox="0 0 640 420" focusable="false">
            {/* the ground */}
            <path className="ob-hatch" d={HATCH} />
            <path className="ob-ground" d="M24 360H616" />

            {/* 1 · survey: the level on its tripod, the sight line, the plot measured, the house as a dashed plan */}
            <g {...ph('0 0.001 op', '0.8 0.86')}>
              <path className="ob-ln" pathLength={1} d="M92 302 76 360M92 302 108 360M92 302v58" {...ph('0 0.05 draw')} />
              <rect className="ob-ink" x="85" y="290" width="15" height="12" rx="2" {...ph('0.03 0.06 op')} />
              <path className="ob-dash" d="M100 296H168" {...ph('0.05 0.09 sx')} />
            </g>
            <g {...ph('0.06 0.12 sx')}>
              <path className="ob-ln" d="M168 392H472M168 386v12M472 386v12M168 392l8-4M168 392l8 4M472 392l-8-4M472 392l-8 4" />
            </g>
            <path className="ob-ghost" d="M168 360V200L320 116 472 200v160" {...ph('0.08 0.14 op', '0.62 0.7', 0.55)} />

            {/* 2 · the written quote, line by line, then ticked */}
            <g {...ph('0.12 0.15 pop')}>
              <rect className="ob-card" x="36" y="40" width="108" height="132" rx="6" />
              <path className="ob-mute" d="M50 58h40" />
            </g>
            <path className="ob-mute" d="M50 78h68" {...ph('0.14 0.17 sx')} />
            <path className="ob-mute" d="M50 92h80" {...ph('0.15 0.18 sx')} />
            <path className="ob-mute" d="M50 106h56" {...ph('0.16 0.19 sx')} />
            <path className="ob-mute" d="M50 120h72" {...ph('0.17 0.2 sx')} />
            <path className="ob-total" d="M50 140h50" {...ph('0.19 0.21 sx')} />
            <path className="ob-tick" pathLength={1} d="M106 152a12 12 0 1 0 24 0a12 12 0 1 0-24 0M112 152l4.5 4.5 8-9" {...ph('0.21 0.25 draw')} />

            {/* 3 · groundwork: the slab and the pads */}
            <rect className="ob-slab" x="160" y="360" width="320" height="16" {...ph('0.25 0.31 syd')} />
            <g {...ph('0.28 0.33 syd')}>
              {COLS.map((x) => <rect key={x} className="ob-slab" x={x - 6} y="376" width="20" height="10" />)}
            </g>

            {/* walls and windows sit behind the frame, so they are drawn first and fill in later */}
            <rect className="ob-wall" x="172" y="286" width="296" height="74" {...ph('0.72 0.77 op')} />
            <rect className="ob-wall" x="172" y="202" width="296" height="74" {...ph('0.73 0.78 op')} />

            {/* 4 · ground-floor frame and the first-floor slab */}
            {COLS.map((x, i) => (
              <rect key={`g${x}`} className="ob-col" x={x} y="284" width="8" height="76" {...ph(`${(0.32 + i * 0.02).toFixed(2)} ${(0.38 + i * 0.02).toFixed(2)} sy`)} />
            ))}
            <rect className="ob-beam" x="164" y="276" width="312" height="10" {...ph('0.41 0.46 sx')} />

            {/* the scaffold goes up beside it, and comes down at handover */}
            <g className="ob-scaf" {...ph('0.36 0.56 sy', '0.8 0.88')}>
              <path d="M490 360V160M520 360V160M486 320h38M486 280h38M486 240h38M486 200h38M486 162h38M490 360l30-40M490 320l30-40M490 280l30-40M490 240l30-40M490 200l30-38" />
            </g>

            {/* the crane: mast, jib, and a pallet of materials lowered onto the first floor */}
            <g className="ob-crane" {...ph('0.4 0.48 sy', '0.84 0.92')}>
              <rect x="565" y="62" width="14" height="298" />
              <path className="ob-lat" d="M565 360l14-18-14-18 14-18-14-18 14-18-14-18 14-18-14-18 14-18-14-18 14-18-14-18 14-18-14-18 14-18-14-18" />
            </g>
            <g className="ob-crane" {...ph('0.46 0.52 sxr', '0.82 0.88')}>
              <rect x="330" y="62" width="290" height="9" />
              <path className="ob-lat" d="M572 62 572 40M572 40 340 62M572 40 616 62" />
              <rect x="586" y="71" width="24" height="18" />
            </g>
            <path className="ob-cable" d="M380 71V262" {...ph('0.5 0.58 syd', '0.62 0.66')} />
            <g {...ph('0.5 0.58 drop', '0.63 0.67')}>
              <rect className="ob-pallet" x="360" y="248" width="40" height="18" />
              <path className="ob-ln" d="M360 257h40M373 248v9M387 257v9" />
            </g>

            {/* 5 · upper floor and the eaves beam */}
            {COLS.map((x, i) => (
              <rect key={`u${x}`} className="ob-col" x={x} y="202" width="8" height="74" {...ph(`${(0.56 + i * 0.01).toFixed(2)} ${(0.61 + i * 0.01).toFixed(2)} sy`)} />
            ))}
            <rect className="ob-beam" x="164" y="194" width="312" height="9" {...ph('0.62 0.66 sx')} />

            {/* 6 · the roof: outline, then the slate */}
            <path className="ob-roof" d="M156 196 320 112 484 196Z" {...ph('0.69 0.74 op')} />
            <path className="ob-slate" d="M200 174h240M236 156h168M272 138h96" {...ph('0.7 0.75 op')} />
            <path className="ob-edge" pathLength={1} d="M156 196 320 112 484 196" {...ph('0.64 0.7 draw')} />
            <rect className="ob-ink" x="410" y="132" width="16" height="40" {...ph('0.7 0.74 sy')} />

            {/* 7 · windows and the door */}
            {[[200, 300], [300, 300], [200, 218], [300, 218], [392, 218]].map(([x, y], i) => (
              <g key={`w${x}${y}`}>
                <rect className="ob-win" x={x} y={y} width="48" height="40" {...ph(`${(0.75 + i * 0.01).toFixed(2)} ${(0.78 + i * 0.01).toFixed(2)} pop`)} />
                <rect className="ob-light" x={x + 3} y={y + 3} width="42" height="34" {...ph(`${(0.88 + i * 0.02).toFixed(2)} ${(0.92 + i * 0.02).toFixed(2)} op`, undefined, 0.9)} />
                <path className="ob-mull" d={`M${x + 24} ${y}v40`} {...ph(`${(0.75 + i * 0.01).toFixed(2)} ${(0.78 + i * 0.01).toFixed(2)} op`)} />
              </g>
            ))}
            <rect className="ob-door" x="404" y="298" width="38" height="62" {...ph('0.77 0.8 sy')} />

            {/* 8 · handover: the path to the door, two shrubs, the key */}
            <path className="ob-ln" pathLength={1} d="M423 360 432 376H520" {...ph('0.9 0.95 draw')} />
            <g {...ph('0.91 0.95 pop')}>
              <path className="ob-stem" d="M134 360v-8M148 360v-12" />
              <circle className="ob-bush" cx="134" cy="346" r="9" />
              <circle className="ob-bush" cx="148" cy="340" r="12" />
            </g>
            <g {...ph('0.92 0.96 pop')}>
              <path className="ob-stem" d="M528 360v-10M540 360v-6" />
              <circle className="ob-bush" cx="528" cy="342" r="11" />
              <circle className="ob-bush" cx="541" cy="350" r="7" />
            </g>
            <g {...ph('0.95 1 pop')}>
              <circle className="ob-key" cx="560" cy="318" r="8" />
              <path className="ob-keyl" d="M568 318h26M586 318v7M592 318v5" />
            </g>
          </svg>
        </figure>
      </div>
    </section>
  );
}
