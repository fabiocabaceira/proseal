import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { pad2 } from './ring';
import { FactSheet } from '../works/Facts';
import { PORTFOLIO } from '../../data/portfolio';
import { isLite } from '../../lib/site';

const ARROW = <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
/* a phone gets the 900 px file: 92vw at three pixels to one asked for the 1600 px one, up to three times the weight */
const SIZES = '(min-width:900px) 520px, 300px';
const srcSet = (img: string) => `img/${img}-480.webp 480w, img/${img}-900.webp 900w, img/${img}-1600.webp 1600w`;
const load = (file: { src: string; srcset?: string }) => new Promise<void>((done) => {
  const i = new Image();
  i.onload = i.onerror = () => done();
  if (file.srcset) { i.sizes = SIZES; i.srcset = file.srcset; }
  i.src = file.src;
});
const clampTo = (v: number, max: number) => Math.min(max, Math.max(0, v));

/* Our projects (Ricardo, 22/12: «o nosso portfolio mas organizado»). The clients' grid comes first (Tomás, 22/12: the
   one that sat under the hero); picking a name fills the spread below with that project only: one photograph large, its title block beside it
   and its six photographs as thumbnails. Swipe or scroll the photograph, use the arrows, or pick a thumbnail. On phones
   the project's name sits over the bottom of the photograph instead. */
export default function OnSite() {
  const section = useRef<HTMLElement>(null);
  const row = useRef<HTMLUListElement>(null);
  const names = useRef<HTMLUListElement>(null);
  const aim = useRef<number | null>(null);
  const [active, setActive] = useState(0);
  const [id, setId] = useState(PORTFOLIO[0].id);
  const project = PORTFOLIO.find((x) => x.id === id) ?? PORTFOLIO[0];
  const photos = project.photos;
  const COUNT = photos.length;
  const p = photos[active];
  const href = `works.html#${project.id}`;

  /* 25/12 (Fábio: «the pictures take time loading»): the first photograph of every project is fetched while the section is
     still a screen away, the small file of all ten first, so a tap on a name never opens an empty frame */
  useEffect(() => {
    const el = section.current;
    if (!el) return;
    let off = false;
    const io = new IntersectionObserver(async (entries) => {
      if (!entries.some((x) => x.isIntersecting)) return;
      io.disconnect();
      await Promise.all(PORTFOLIO.map((x) => load({ src: `img/${x.photos[0].img}-480.webp` })));
      for (const x of PORTFOLIO) {
        if (off || isLite()) return;
        await load({ src: `img/${x.photos[0].img}-900.webp`, srcset: srcSet(x.photos[0].img) });
      }
    }, { rootMargin: '100% 0px' });
    io.observe(el);
    return () => { off = true; io.disconnect(); };
  }, []);

  /* the row is keyed by project, so a new project always opens on its first photograph */
  const choose = (to: string) => {
    aim.current = null;
    setActive(0);
    setId(to);
    /* on phones the names are one row to swipe: the chosen one comes to the middle, its neighbours in view */
    const list = names.current;
    const item = list?.children[PORTFOLIO.findIndex((x) => x.id === to)] as HTMLElement | undefined;
    if (!list || !item || list.scrollWidth <= list.clientWidth) return;
    const a = item.getBoundingClientRect();
    const b = list.getBoundingClientRect();
    list.scrollTo({ left: list.scrollLeft + a.left - b.left - (b.width - a.width) / 2, behavior: 'smooth' });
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
    <section className="works" id="works" ref={section}>
      <p className="works-k">
        <span>Our clients and project portfolio</span>
        <span>Gibraltar</span>
      </p>
      <div className="pf-head">
        <h2 className="h">
          Our{" "}
          <em>projects.</em>
        </h2>
        <p className="works-p">Our client portfolio spans the private, corporate and public sectors, <span>reflecting our expertise in delivering projects across a diverse range of construction disciplines.</span></p>
        <p className="pf-go">
          <a className="pill dark" href="works.html" data-cta="home-works">
            See all our projects
            {ARROW}
          </a>
        </p>
      </div>
      <ul className="tw-list" ref={names} aria-label="Choose a project">
        {PORTFOLIO.map((x) => (
          <li key={x.id} className={`tw tw-${x.mark}`}>
            <button type="button" aria-pressed={x.id === id} aria-controls="pf-stage" onClick={() => choose(x.id)} data-cta={`home-portfolio-${x.id}`}>
              <span className="tw-name">
                {x.pre && <span className="tw-pre">{x.pre} </span>}
                <span className="tw-main">{x.main}</span>
                {x.post && <span className="tw-post"> {x.post}</span>}
              </span>
              <span className="tw-kind">{x.kind}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="os ox" id="pf-stage" role="region" aria-roledescription="carousel" aria-label={`Photographs of ${project.name}`}>
        <div className="ox-stage">
          <ul className="ox-row" key={id} ref={row} onScroll={onScroll} onKeyDown={onKeyDown} tabIndex={0}>
            {photos.map((q, k) => (
              <li className="ox-i" key={q.img} aria-roledescription="slide" aria-label={`${k + 1} of ${COUNT}`}>
                <a className="ox-img" style={{ backgroundImage: `url(img/${q.img}-480.webp)` }} href={href} draggable={false} tabIndex={k === active ? 0 : -1} data-cta="home-onsite">
                  <img src={`img/${q.img}-900.webp`} srcSet={srcSet(q.img)} sizes={SIZES} alt={q.alt} loading="lazy" decoding={k === 0 ? 'sync' : 'async'} draggable={false} />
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
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
