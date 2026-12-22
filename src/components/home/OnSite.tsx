import { useRef, useState, type KeyboardEvent } from 'react';
import { pad2 } from './ring';
import { FactSheet } from '../works/Facts';
import { PORTFOLIO } from '../../data/portfolio';

const ALL = PORTFOLIO.flatMap((g) => g.projects);
const ARROW = <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
const clampTo = (v: number, max: number) => Math.min(max, Math.max(0, v));

/* Our projects (Ricardo, 22/12: «o nosso portfolio mas organizado»). The list of projects comes first, in the groups of the
   works page; picking one fills the spread below with that project only: one photograph large, its title block beside it
   and its six photographs as thumbnails. Swipe or scroll the photograph, use the arrows, or pick a thumbnail. On phones
   the project's name sits over the bottom of the photograph instead. */
export default function OnSite() {
  const row = useRef<HTMLUListElement>(null);
  const aim = useRef<number | null>(null);
  const [active, setActive] = useState(0);
  const [id, setId] = useState(ALL[0].id);
  const project = ALL.find((x) => x.id === id) ?? ALL[0];
  const photos = project.photos;
  const COUNT = photos.length;
  const p = photos[active];
  const href = `works.html#${project.id}`;

  /* the row is keyed by project, so a new project always opens on its first photograph */
  const choose = (to: string) => {
    aim.current = null;
    setActive(0);
    setId(to);
  };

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
        <span>Our clients and project portfolio</span>
        <span>Gibraltar</span>
      </p>
      <div className="works-head">
        <h2 className="h">
          Our{" "}
          <em>projects.</em>
        </h2>
        <div className="works-copy">
          <p className="works-p">Our client portfolio spans the private, corporate and public sectors, <span>reflecting our expertise in delivering projects across a diverse range of construction disciplines.</span></p>
        </div>
      </div>
      <div className="pf" role="group" aria-label="Choose a project">
        {PORTFOLIO.map((g) => (
          <div className="pf-g" key={g.title}>
            <h3 className="pf-k">{g.title}</h3>
            <ul>
              {g.projects.map((x) => (
                <li key={x.id}>
                  <button type="button" className="pf-b" aria-pressed={x.id === id} aria-controls="pf-stage" onClick={() => choose(x.id)} data-cta={`home-portfolio-${x.id}`}>
                    <b>{x.name}</b>
                    <small>{x.kind}</small>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="os ox" id="pf-stage" role="region" aria-roledescription="carousel" aria-label={`Photographs of ${project.name}`}>
        <div className="ox-stage">
          <ul className="ox-row" key={id} ref={row} onScroll={onScroll} onKeyDown={onKeyDown} tabIndex={0}>
            {photos.map((q, k) => (
              <li className="ox-i" key={q.img} aria-roledescription="slide" aria-label={`${k + 1} of ${COUNT}`}>
                <a className="ox-img" href={href} draggable={false} tabIndex={k === active ? 0 : -1} data-cta="home-onsite">
                  <img src={`img/${q.img}-900.webp`} srcSet={`img/${q.img}-480.webp 480w, img/${q.img}-900.webp 900w, img/${q.img}-1600.webp 1600w`} sizes="(min-width:900px) 520px, 92vw" alt={q.alt} loading={k === 0 ? undefined : 'lazy'} decoding="async" draggable={false} />
                  <span className="ox-cover" aria-hidden="true">
                    <span className="ox-cover-k">{`${pad2(k + 1)} · ${project.kind}`}</span>
                    <span className="ox-cover-n">{project.name}</span>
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
        <div className="ox-side">
          <div className="ox-block" key={`${id}-${active}`} aria-live="polite">
            <p className="ox-k">
              <span>Photograph</span>
              <span><b>{pad2(active + 1)}</b>{` / ${pad2(COUNT)}`}</span>
            </p>
            <h3 className="ox-name">{project.name}</h3>
            <p className="ox-cap">{p.caption}</p>
            <FactSheet facts={[{ icon: 'tools', label: 'Type', value: project.kind }, { icon: 'pin', label: 'Location', value: project.where }]} name={project.name} />
            <a className="line ox-go" href={href} data-cta="home-onsite-project">View the project</a>
          </div>
          <div className="ox-foot">
            <ol className="ox-index" aria-label={`All photographs of ${project.name}`}>
              {photos.map((q, k) => (
                <li key={q.img}>
                  <button type="button" className="ox-th" aria-label={`Photograph ${k + 1}: ${q.caption}`} aria-current={k === active ? 'true' : undefined} onClick={() => go(k)}>
                    <img src={`img/${q.img}-480.webp`} alt="" loading="lazy" decoding="async" draggable={false} />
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
