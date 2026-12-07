import { useRef, useState, type KeyboardEvent } from 'react';
import { pad2 } from './ring';
import { FactSheet } from '../works/Facts';

interface Print {
  readonly slug: string;
  readonly alt: string;
  readonly place: string;
  readonly caption: string;
  readonly work: string;
  readonly where: string;
  readonly href: string;
}

const PRINTS = [
  /* 7/12 (Fábio): Beaulieu House and the Bourne Place building in front; Gun Wharf and roofing out */
  { slug: 'projects/beaulieu-house/infinity-pool', alt: 'An infinity pool edged in pale stone, running out towards the sea and the coast beyond', place: 'Beaulieu House', caption: 'The infinity pool, looking out to sea', work: 'Private house', where: 'Gibraltar', href: 'works.html#beaulieu-house' },
  { slug: 'projects/bourne-place/facade-after', alt: 'A long yellow facade with dark green shutters and white mouldings, restored', place: 'Bourne Place building', caption: 'The restored facade', work: 'Restoration', where: 'Gibraltar', href: 'works.html#bourne-place' },
  { slug: 'rock', alt: 'A timber-frame house under scaffolding, with the Rock of Gibraltar behind', place: 'Buena Vista Villas', caption: 'Beneath the Rock', work: 'New build', where: 'South District', href: 'works.html#buena-vista-villa' },
  { slug: 'projects/beaulieu-house/staircase', alt: 'A curved staircase with a black iron balustrade under a large chandelier', place: 'Beaulieu House', caption: 'The main staircase', work: 'Private house', where: 'Gibraltar', href: 'works.html#beaulieu-house' },
  { slug: 'projects/bourne-place/roof-steel', alt: 'New steel beams and columns going up on the roof, with scaffolding along the edge', place: 'Bourne Place building', caption: 'A new steel-framed floor on the roof', work: 'Steel framing', where: 'Gibraltar', href: 'works.html#bourne-place' },
  { slug: 'site-view', alt: 'A ProSeal housing site seen from above, with the Bay of Gibraltar behind', place: 'Buena Vista Villas', caption: 'The site from above', work: 'New build', where: 'South District', href: 'works.html#buena-vista-villa' },
] as const satisfies readonly Print[];

const COUNT = PRINTS.length;
const ARROW = <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
const clampTo = (v: number, max: number) => Math.min(max, Math.max(0, v));

/* On site, set like a monograph spread: one photograph large, its title block beside it (number, project, what it shows,
   the work and where), and the whole set below as an index of thumbnails. Swipe or scroll the photograph, use the arrows,
   or pick a thumbnail. On phones the project's name sits over the bottom of the photograph instead. */
export default function OnSite() {
  const row = useRef<HTMLUListElement>(null);
  const aim = useRef<number | null>(null);
  const [active, setActive] = useState(0);
  const p = PRINTS[active];

  const onScroll = () => {
    const el = row.current;
    if (!el || !el.clientWidth) return;
    const at = clampTo(Math.round(el.scrollLeft / el.clientWidth), COUNT - 1);
    if (aim.current !== null) {
      if (at === aim.current) aim.current = null;
      return;
    }
    setActive(at);
  };

  const go = (to: number) => {
    const el = row.current;
    if (!el) return;
    const k = clampTo(to, COUNT - 1);
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('calm');
    aim.current = k;
    window.setTimeout(() => { if (aim.current === k) aim.current = null; }, 1200);
    el.scrollTo({ left: k * el.clientWidth, behavior: calm ? 'auto' : 'smooth' });
    setActive(k);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(active + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(active - 1); }
  };

  return (
    <section className="works" id="works">
      <p className="works-k">
        <span>From our own sites</span>
        <span>Gibraltar</span>
      </p>
      <div className="works-head">
        <h2 className="h">
          On{" "}
          <em>site.</em>
        </h2>
        <div className="works-copy">
          <p className="works-p">Photographed on our own sites across Gibraltar, <span>while the work is under way.</span></p>
        </div>
      </div>
      <div className="os ox" role="region" aria-roledescription="carousel" aria-label="Photographs from our sites">
        <div className="ox-stage">
          <ul className="ox-row" ref={row} onScroll={onScroll} onKeyDown={onKeyDown} tabIndex={0}>
            {PRINTS.map((q, k) => (
              <li className="ox-i" key={q.slug} aria-roledescription="slide" aria-label={`${k + 1} of ${COUNT}`}>
                <a className="ox-img" href={q.href} draggable={false} tabIndex={k === active ? 0 : -1} data-cta="home-onsite">
                  <img src={`img/${q.slug}-900.webp`} srcSet={`img/${q.slug}-480.webp 480w, img/${q.slug}-900.webp 900w, img/${q.slug}-1600.webp 1600w`} sizes="(min-width:900px) 520px, 92vw" alt={q.alt} loading={k === 0 ? undefined : 'lazy'} decoding="async" draggable={false} />
                  <span className="ox-cover" aria-hidden="true">
                    <span className="ox-cover-k">{`${pad2(k + 1)} · ${q.work}`}</span>
                    <span className="ox-cover-n">{q.place}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
          <i className="cm tl" aria-hidden="true" />
          <i className="cm tr" aria-hidden="true" />
          <i className="cm bl" aria-hidden="true" />
          <i className="cm br" aria-hidden="true" />
        </div>
        {/* on phones the section's lead line moves here, into the room beside the thumbnails (the one above is hidden there) */}
        <p className="ox-note">Photographed on our own sites across Gibraltar, <span>while the work is under way.</span></p>
        <div className="ox-side">
          <div className="ox-block" key={active} aria-live="polite">
            <p className="ox-k">
              <span>Photograph</span>
              <span><b>{pad2(active + 1)}</b>{` / ${pad2(COUNT)}`}</span>
            </p>
            <h3 className="ox-name">{p.place}</h3>
            <p className="ox-cap">{p.caption}</p>
            <FactSheet facts={[{ icon: 'tools', label: 'Our work', value: p.work }, { icon: 'pin', label: 'Location', value: p.where }]} name={p.place} />
            <a className="line ox-go" href={p.href} data-cta="home-onsite-project">View the project</a>
          </div>
          <div className="ox-foot">
            <ol className="ox-index" aria-label="All photographs">
              {PRINTS.map((q, k) => (
                <li key={q.slug}>
                  <button type="button" className="ox-th" aria-label={`Photograph ${k + 1}: ${q.caption}`} aria-current={k === active ? 'true' : undefined} onClick={() => go(k)}>
                    <img src={`img/${q.slug}-480.webp`} alt="" loading="lazy" decoding="async" draggable={false} />
                    <span>{pad2(k + 1)}</span>
                  </button>
                </li>
              ))}
            </ol>
            <div className="os-nav ox-nav">
              <button type="button" className="os-prev" aria-label="Previous photograph" disabled={active === 0} onClick={() => go(active - 1)}>{ARROW}</button>
              <button type="button" className="os-next" aria-label="Next photograph" disabled={active === COUNT - 1} onClick={() => go(active + 1)}>{ARROW}</button>
              <a className="pill dark os-all" href="works.html" data-cta="home-works">
                See all our projects
                {ARROW}
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
