import type { JSX } from 'react';
import Gallery, { PhotosToFollow } from '../components/works/Gallery';
import { pad2 } from '../components/home/ring';
import { FactSheet, FeatureChips, ReadMore } from '../components/works/Facts';
import { ALSO_BUILT, BEACON_FACTS, BEACON_FEATURES, BEACON_PHOTOS, BEACON_RENDERS, GUN_WHARF, GUN_WHARF_FACTS, GUN_WHARF_FEATURES, MORE_WORK, PROJECTS, SITE_PHOTOS } from '../data/projects';
import type { Project } from '../data/projects';

const COMPLETED = PROJECTS.filter((p) => p.status === 'Completed project');
const ONGOING = PROJECTS.filter((p) => p.status === 'Ongoing project');
const BEACON_N = PROJECTS.length + 1;

function ProjectArticle({ p, n }: { readonly p: Project; readonly n: number }): JSX.Element {
  return (
    <article className={p.photos.length > 0 ? 'pj has-cover' : 'pj'} id={p.slug}>
      <div className="pj-copy">
        <p className="pj-n">
          <span>{pad2(n)}</span>
          {p.status}
        </p>
        <h3 className="pj-name">{p.name}</h3>
        <FactSheet facts={p.facts} name={p.name} />
        {p.text.slice(0, 1).map((t) => <p className="pj-p" key={t}>{t}</p>)}
        {(p.text.length > 1 || p.features.length > 0) && (
          <ReadMore>
            {p.text.slice(1).map((t) => <p className="pj-p" key={t}>{t}</p>)}
            {p.features.length > 0 && <FeatureChips features={p.features} name={p.name} />}
          </ReadMore>
        )}
      </div>
      <div className="pj-media">
        {p.photos.length > 0 ? <Gallery photos={p.photos} label={`Images of ${p.name}`} tall cover={{ kicker: `${pad2(n)} · ${p.status}`, name: p.name }} /> : <PhotosToFollow name={p.name} />}
        {p.credit && <p className="pj-credit">{p.credit}</p>}
      </div>
    </article>
  );
}

export default function WorksPage(): JSX.Element {
  return (
    <main id="main">
      <header className="wk-head pj-head">
        <h1 className="h">
          Project by{" "}
          <em>project.</em>
        </h1>
        <div className="wk-side">
          <p className="page-lead">
            A selection of ProSeal’s projects in Gibraltar, completed and under way, from luxury private residences to a private bank and a specialist clinic. Each project is listed with its essential facts and, where available, its photographs.
          </p>
        </div>
      </header>

      <section className="pj-group" aria-labelledby="completed">
        <h2 className="pj-k" id="completed">Completed projects</h2>
        {COMPLETED.map((p, i) => <ProjectArticle p={p} n={i + 1} key={p.slug} />)}
      </section>

      <section className="pj-group" aria-labelledby="ongoing">
        <h2 className="pj-k" id="ongoing">Ongoing projects</h2>
        {ONGOING.map((p, i) => <ProjectArticle p={p} n={COMPLETED.length + i + 1} key={p.slug} />)}
        <article className="pj has-cover" id="beacon-point">
          <div className="pj-copy">
            <p className="pj-n">
              <span>{pad2(BEACON_N)}</span>
              Ongoing project
            </p>
            <h3 className="pj-name">The Villas Beacon Point</h3>
            <FactSheet facts={BEACON_FACTS} name="The Villas Beacon Point" />
            <p className="pj-p">The Villas Beacon Point is an exclusive collection of townhouses, villas and luxury apartments at the southern tip of Gibraltar, with the Rock behind and Morocco across the Strait.</p>
            <ReadMore>
              <p className="pj-p">ProSeal is building the development. The first images are photographs from the site; the last three are the developer’s renders.</p>
              <FeatureChips features={BEACON_FEATURES} name="The Villas Beacon Point" />
            </ReadMore>
            <p className="pj-go">
              <a className="line" href="https://thevillasbeaconpoint.gi/" target="_blank" rel="noopener" data-cta="works-beacon">Visit the development’s website</a>
            </p>
          </div>
          <div className="pj-media">
            <Gallery tall photos={[...BEACON_PHOTOS, ...BEACON_RENDERS]} label="Photographs and developer’s renders of The Villas Beacon Point" cover={{ kicker: `${pad2(BEACON_N)} · Ongoing project`, name: 'The Villas Beacon Point' }} />
            <p className="pj-credit">Site photographs by ProSeal; the last three images are renders, courtesy of the developer.</p>
          </div>
        </article>
      </section>

      <section className="pj-group" aria-labelledby="also-by">
        <h2 className="pj-k" id="also-by">Further projects</h2>
        {/* more of our work: named projects from Ricardo's photo folders, text limited to what the photographs show */}
        {MORE_WORK.map((set, i) => (
          <article className="pj has-cover" id={set.id} key={set.id}>
            <div className="pj-copy">
              <p className="pj-n">
                <span>{pad2(PROJECTS.length + 2 + i)}</span>
                Built by ProSeal
              </p>
              <h3 className="pj-name">{set.title}</h3>
              <p className="pj-p">{set.text}</p>
              {set.features && (
                <ReadMore>
                  <FeatureChips features={set.features} name={set.title} />
                </ReadMore>
              )}
            </div>
            <div className="pj-media">
              <Gallery tall photos={set.photos} label={`Photographs of ${set.title}`} cover={{ kicker: `${pad2(PROJECTS.length + 2 + i)} · Built by ProSeal`, name: set.title }} />
            </div>
          </article>
        ))}
        {/* 7/12 (Fábio): Gun Wharf out of the featured works, after the rest */}
        <article className="pj has-cover" id="gun-wharf">
          <div className="pj-copy">
            <p className="pj-n">
              <span>{pad2(PROJECTS.length + 2 + MORE_WORK.length)}</span>
              Works carried out
            </p>
            <h3 className="pj-name">Gun Wharf</h3>
            <FactSheet facts={GUN_WHARF_FACTS} name="Gun Wharf" />
            <p className="pj-p">ProSeal’s work on this historic building has included repainting the iron roof trusses, opening up the roof lights and installing new light-gauge steel framing inside.</p>
            <ReadMore>
              <FeatureChips features={GUN_WHARF_FEATURES} name="Gun Wharf" />
            </ReadMore>
          </div>
          <div className="pj-media">
            <Gallery tall photos={GUN_WHARF} label="Photographs of Gun Wharf" cover={{ kicker: `${pad2(PROJECTS.length + 2 + MORE_WORK.length)} · Works carried out`, name: 'Gun Wharf' }} />
          </div>
        </article>
      </section>

      <section className="pj-group" id="site-photography" aria-labelledby="from-sites">
        <h2 className="pj-k" id="from-sites">From our sites</h2>
        {SITE_PHOTOS.map((set) => (
          <article className="pj has-cover" id={set.id} key={set.id}>
            <div className="pj-copy">
              <p className="pj-n">Site photography</p>
              <h3 className="pj-name">{set.title}</h3>
              <p className="pj-p">{set.text}</p>
              {set.features && (
                <ReadMore>
                  <FeatureChips features={set.features} name={set.title} />
                </ReadMore>
              )}
            </div>
            <div className="pj-media">
              <Gallery tall photos={set.photos} label={`Site photography: ${set.title.toLowerCase()}`} cover={{ kicker: 'Site photography', name: set.title }} />
            </div>
          </article>
        ))}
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
