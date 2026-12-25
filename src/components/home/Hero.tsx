import { useEffect, useRef, useState } from 'react';
import { motion, useMotionValueEvent, useScroll, useTransform } from 'motion/react';
import { armFilm, isCalm, onTitled } from '../../lib/site';

/* Scroll Expansion Hero (21st.dev, @arunachalam), rebuilt for this site. 29/11: nothing is pinned, the page always
   runs. The section is one screen tall and scrolls away normally; how far it has left the screen (complete at 60 %)
   drives --p (linear) and --e (eased) in CSS, which open the window from its frame to the full screen, fade the
   background photo and part the two halves of the title (site.css, "1. hero").

   1/12 (Tomás): the window is the first arrival only. Once the visitor has scrolled the hero away (--p reached 1),
   --o holds at 1 for the rest of the visit: coming back up, the film plays full-bleed under the title, and the window
   never closes back into its frame. The title, the buttons and the closing line still follow --p both ways.

   25/12 (Fábio: «shaky and too fast», on his iPhone): below 900 px nothing here follows the finger. A phone scrolls the
   page on one thread and runs this script on another, so a window that opens with the scroll trembles, and a flick opens
   it in a blink. There the arrival runs on time: the title rests, fades, the window opens slowly, and the title comes
   back at the lower left (ARRIVAL, in ms; the transitions are in site.css, "25/12 · the hero on phones"). */
const FIM = 0.6;
const ARRIVAL = { leave: 1900, open: 2500, back: 3900 };
const isPhone = () => typeof document !== 'undefined' && matchMedia('(max-width:899px)').matches;
type Stage = '' | 'run' | 'done';

/* a stage is left a little below where it was entered, so a finger resting on a threshold does not flip the classes and
   restart their transitions on every frame */
function stageAt(prev: Stage, v: number): Stage {
  if (v > (prev === 'done' ? 0.9 : 0.94)) return 'done';
  return v > (prev === '' ? 0.12 : 0.08) ? 'run' : '';
}

export default function Hero() {
  const section = useRef<HTMLElement>(null);
  const film = useRef<HTMLVideoElement>(null);
  const shown = useRef<Stage>('');
  const [stage, setStage] = useState<Stage>('');
  /* 6/12 (Tomás): once the film has opened, coming back up on the phone the title sits low and to the left, with the
     place and a scroll cue, instead of two lines floating in the middle of the film */
  const [seen, setSeen] = useState(false);

  const { scrollYProgress } = useScroll({ target: section, offset: ['start start', 'end start'] });
  const [arrival, setArrival] = useState<'' | 'leave' | 'open leave' | 'open'>('');
  const p = useTransform(scrollYProgress, (v) => (isCalm() || isPhone() ? 0 : Math.min(1, v / FIM)));
  const e = useTransform(p, (v) => v * v * (3 - 2 * v));
  const opened = useRef(false);
  const o = useTransform(e, (v) => {
    if (v >= 0.999) opened.current = true;
    return opened.current ? 1 : v;
  });

  useMotionValueEvent(o, 'change', (v) => {
    if (v >= 1 && !seen) setSeen(true);
  });

  useMotionValueEvent(p, 'change', (v) => {
    const next = stageAt(shown.current, v);
    if (next === shown.current) return;
    shown.current = next;
    setStage(next);
  });

  useEffect(() => {
    if (isCalm() || !isPhone()) return;
    let timers: number[] = [];
    const stop = onTitled(() => {
      timers = [
        window.setTimeout(() => setArrival('leave'), ARRIVAL.leave),
        /* the title changes place while it is out of sight */
        window.setTimeout(() => { setArrival('open leave'); setSeen(true); }, ARRIVAL.open),
        window.setTimeout(() => setArrival('open'), ARRIVAL.back),
      ];
    });
    return () => { stop(); timers.forEach(clearTimeout); };
  }, []);

  /* the film in the window starts when the title appears; with reduced motion its poster stays */
  useEffect(() => {
    const v = film.current;
    if (!v) return;
    const again = () => { v.play().catch(() => {}); };
    /* armFilm gives it its source once the title is up and the page has painted; it plays from there */
    const unarm = armFilm(v, () => {
      v.play().catch(() => {
        ['touchstart', 'scroll', 'pointerdown'].forEach((t) => addEventListener(t, again, { once: true, passive: true }));
      });
    });
    return () => {
      unarm();
      ['touchstart', 'scroll', 'pointerdown'].forEach((t) => removeEventListener(t, again));
    };
  }, []);

  return (
    <motion.section
      ref={section}
      className={`xh${stage === 'run' ? ' run' : stage === 'done' ? ' run done' : ''}${seen ? ' seen' : ''}${arrival && ` ${arrival}`}`}
      id="top"
      style={{ '--p': p, '--e': e, '--o': o } as Record<string, unknown>}
    >
      <div className="xh-pin">
        <img
          className="xh-bg"
          src="img/gunwharf-arch-900.webp"
          srcSet="img/gunwharf-arch-480.webp 480w, img/gunwharf-arch-900.webp 900w, img/gunwharf-arch-1600.webp 1600w"
          sizes="100vw"
          alt=""
          fetchPriority="high"
          decoding="async"
        />
        <div className="xh-win">
          <video
            ref={film}
            className="xh-film"
            id="heroFilm"
            data-src="img/hero-bg-m.mp4"
            data-src-wide="img/hero-bg.mp4"
            muted
            loop
            playsInline
            preload="none"
            poster="img/hero-bg-poster-m.webp"
            data-poster-wide="img/hero-bg-poster-1920.webp"
            aria-label="Aerial views of the Rock of Gibraltar, the town and the bay, and the marina, then ProSeal projects: The Villas Beacon Point, an excavator and the crew at work on Buena Vista Villas, the pool at Beaulieu House, and back to the Rock"
          />
        </div>
        <div className="xh-fade" aria-hidden="true" />
        <div className="xh-copy">
          <p className="xh-kick" aria-hidden="true">Gibraltar, since 2002</p>
          <h1 className="xh-title">
            <span className="xh-a">Building the future,</span>{' '}
            <em className="xh-b">restoring the past.</em>
          </h1>
        </div>
        <p className="xh-meta" aria-hidden="true">
          <span className="xh-a">Gibraltar, since 2002</span>
          <span className="xh-b">Scroll</span>
        </p>
        <p className="xh-cue" aria-hidden="true"><span>Scroll</span><i /></p>
        <p className="xh-go">
          <a className="pill" href="works.html" data-cta="hero-works">See our projects</a>
          <a className="pill ghost" href="quote.html" data-cta="hero-quote">Request a quote</a>
        </p>
        <p className="xh-end">
          <span>We take every project from planning through to handover.</span>
          <a className="pill" href="works.html" data-cta="hero-works-end">See our projects</a>
        </p>
      </div>
    </motion.section>
  );
}
