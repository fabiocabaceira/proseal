import { useEffect, useRef, useState, type JSX, type ReactNode } from 'react';
import Gallery, { PhotosToFollow } from '../components/works/Gallery';
import { pad2 } from '../components/home/ring';
import { FactSheet, FeatureChips, ReadMore } from '../components/works/Facts';
import { ALSO_BUILT, BEACON_FACTS, BEACON_FEATURES, BEACON_PHOTOS, BEACON_RENDERS, GUN_WHARF, GUN_WHARF_FACTS, GUN_WHARF_FEATURES, MORE_WORK, PROJECTS, SITE_PHOTOS } from '../data/projects';
import type { Fact, Feature, Photo } from '../data/projects';
import { PORTFOLIO } from '../data/portfolio';

/* 25/12 (Fábio: «I don't like this page, it's infinite scroll»): thirteen projects one under the other were thirteen
   phone screens. The page is now an index of covers; a cover opens that project alone, at its own address
   (works.html#healy-house, the same links as before), with the way back and the next project at the end.
   The address decides what shows: CSS :target opens the project before the script runs (site.css, "projects: index"). Once
   it runs (.live) only the state below counts: on Back to the bare address Safari leaves :target on the old project. */

interface Entry {
  readonly id: string;
  readonly name: string;
  readonly status: string;
  readonly photos: readonly Photo[];
  readonly label: string;
  readonly facts?: readonly Fact[];
  readonly text: readonly string[];
  readonly features?: readonly Feature[];
  readonly link?: ReactNode;
  readonly credit?: string;
}

const own = (status: string): Entry[] => PROJECTS.filter((p) => p.status === status).map((p) => ({ ...p, id: p.slug, label: `Images of ${p.name}` }));

const kindOf = (id: string): string => {
  const found = PORTFOLIO.find((p) => p.id === id);
  if (!found) throw new Error(`works: ${id} is not in the home portfolio`);
  return found.kind;
};

const ENTRIES: readonly Entry[] = [
  ...own('Completed project'),
  ...own('Ongoing project'),
  {
    id: 'beacon-point',
    name: 'The Villas Beacon Point',
    status: 'Ongoing project',
    photos: [...BEACON_PHOTOS, ...BEACON_RENDERS],
    label: 'Photographs and developer’s renders of The Villas Beacon Point',
    facts: BEACON_FACTS,
    text: [
      'The Villas Beacon Point is an exclusive collection of townhouses, villas and luxury apartments at the southern tip of Gibraltar, with the Rock behind and Morocco across the Strait.',
      'ProSeal is building the development. The first images are photographs from the site; the last three are the developer’s renders.',
    ],
    features: BEACON_FEATURES,
    link: <a className="line" href="https://thevillasbeaconpoint.gi/" target="_blank" rel="noopener" data-cta="works-beacon">Visit the development’s website</a>,
    credit: 'Site photographs by ProSeal; the last three images are renders, courtesy of the developer.',
  },
  /* named projects from Ricardo's photo folders, text limited to what the photographs show */
  ...MORE_WORK.map((set) => ({ id: set.id, name: set.title, status: kindOf(set.id), photos: set.photos, label: `Photographs of ${set.title}`, text: [set.text], features: set.features })),
  /* 7/12 (Fábio): Gun Wharf out of the featured works, after the rest */
  {
    id: 'gun-wharf',
    name: 'Gun Wharf',
    status: 'Works carried out',
    photos: GUN_WHARF,
    label: 'Photographs of Gun Wharf',
    facts: GUN_WHARF_FACTS,
    text: ['ProSeal’s work on this historic building has included repainting the iron roof trusses, opening up the roof lights and installing new light-gauge steel framing inside.'],
    features: GUN_WHARF_FEATURES,
  },
  ...SITE_PHOTOS.map((set) => ({ id: set.id, name: set.title, status: 'Site photography', photos: set.photos, label: `Site photography: ${set.title.toLowerCase()}`, text: [set.text], features: set.features })),
];

const ARROW = <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
const fromAddress = () => ENTRIES.find((x) => `#${x.id}` === location.hash)?.id ?? '';

/* the finger is down on a cover: its first photograph starts now, not when the page has changed */
const warm = (x: Entry) => { if (x.photos[0]) new Image().src = `img/${x.photos[0].img}-900.webp`; };

function Card({ x }: { readonly x: Entry }): JSX.Element {
  const p = x.photos[0];
  return (
    <li>
      <a className="pc" id={`card-${x.id}`} href={`#${x.id}`} onPointerDown={() => warm(x)} data-cta={`works-${x.id}`}>
        <span className="pc-img">
          {p && <img src={`img/${p.img}-480.webp`} srcSet={`img/${p.img}-480.webp 480w, img/${p.img}-900.webp 900w`} sizes="(min-width:900px) 24vw, 45vw" alt="" loading="lazy" decoding="async" />}
        </span>
        <h2 className="pc-n">{x.name}</h2>
        <span className="pc-k">{x.status === 'Completed project' ? 'Completed' : x.status === 'Ongoing project' ? 'Ongoing' : x.status}</span>
      </a>
    </li>
  );
}

function ProjectArticle({ x, n, open }: { readonly x: Entry; readonly n: number; readonly open: boolean }): JSX.Element {
  const next = ENTRIES[n % ENTRIES.length];
  const features = x.features ?? [];
  return (
    <article className={`pj has-cover${open ? ' is-open' : ''}`} id={x.id} tabIndex={-1} aria-labelledby={`${x.id}-h`}>
      <p className="pj-back"><a href="#projects">{ARROW}All projects</a></p>
      <div className="pj-copy">
        <p className="pj-n">
          <span>{pad2(n)}</span>
          {x.status}
        </p>
        <h2 className="pj-name" id={`${x.id}-h`}>{x.name}</h2>
        {x.facts && <FactSheet facts={x.facts} name={x.name} />}
        {x.text.slice(0, 1).map((t) => <p className="pj-p" key={t}>{t}</p>)}
        {(x.text.length > 1 || features.length > 0) && (
          <ReadMore>
            {x.text.slice(1).map((t) => <p className="pj-p" key={t}>{t}</p>)}
            {features.length > 0 && <FeatureChips features={features} name={x.name} />}
          </ReadMore>
        )}
        {x.link && <p className="pj-go">{x.link}</p>}
      </div>
      <div className="pj-media">
        {x.photos.length > 0 ? <Gallery photos={x.photos} label={x.label} tall cover={{ kicker: `${pad2(n)} · ${x.status}`, name: x.name }} /> : <PhotosToFollow name={x.name} />}
        {x.credit && <p className="pj-credit">{x.credit}</p>}
      </div>
      <p className="pj-next">
        <a href={`#${next.id}`} onPointerDown={() => warm(next)}>
          <span>Next project</span>
          <b>{next.name}</b>
          {ARROW}
        </a>
      </p>
    </article>
  );
}

export default function WorksPage(): JSX.Element {
  const [open, setOpen] = useState<string | null>(null);
  const shown = useRef('');
  const indexY = useRef(0);

  useEffect(() => {
    const top = (y: number) => window.scrollTo({ top: y, behavior: 'instant' });
    shown.current = fromAddress();
    setOpen(shown.current);
    if (shown.current) requestAnimationFrame(() => top(0));

    const onPress = (e: MouseEvent) => {
      if (!shown.current && e.target instanceof Element && e.target.closest('.pc')) indexY.current = scrollY;
    };
    const onAddress = () => {
      const before = shown.current;
      const now = fromAddress();
      if (now === before) return;
      shown.current = now;
      setOpen(now);
      /* after the page has drawn the other view: a project opens at its top, the index comes back where it was left */
      requestAnimationFrame(() => {
        top(now ? 0 : indexY.current);
        document.getElementById(now || `card-${before}`)?.focus({ preventScroll: true });
      });
    };
    document.addEventListener('click', onPress, true);
    addEventListener('hashchange', onAddress);
    return () => {
      document.removeEventListener('click', onPress, true);
      removeEventListener('hashchange', onAddress);
    };
  }, []);

  return (
    <main id="main" className={open === null ? 'wk' : 'wk live'}>
      <header className="wk-head pj-head">
        <h1 className="h">
          Project by{" "}
          <em>project.</em>
        </h1>
        <div className="wk-side">
          <p className="page-lead">
            A selection of ProSeal’s projects in Gibraltar, completed and under way, from luxury private residences to a private bank and a specialist clinic. Choose a project to see its facts and photographs.
          </p>
        </div>
      </header>

      <section className="pi" id="projects" aria-label="All projects">
        <ul className="pi-g">
          {ENTRIES.map((x) => <Card x={x} key={x.id} />)}
        </ul>
      </section>

      <section className="pd" aria-label="Project">
        {ENTRIES.map((x, i) => <ProjectArticle x={x} n={i + 1} open={open === x.id} key={x.id} />)}
      </section>

      <section className="also">
        <h2 className="also-k">Also built or refurbished by ProSeal</h2>
        <ol>
          {ALSO_BUILT.map((name, i) => (
            <li key={name}>
              <span>{pad2(i + 1)}</span>
              {name}
            </li>
          ))}
        </ol>
      </section>
      <section className="cta">
        <div className="cta-in">
          <h2 className="h">
            Tell us about{" "}
            <em>your project.</em>
          </h2>
          <p className="cta-go">
            <a className="pill" href="quote.html" data-cta="works-quote">Request a quote</a>
            <a className="pill ghost" href="tel:+35020047974" data-cta="works-call">Call +350 200 47974</a>
          </p>
        </div>
      </section>
    </main>
  );
}
