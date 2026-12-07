import { useState } from 'react';
import { pad2 } from './ring';

/* What we do (2/12, Tomás chose the Oktra services pattern). Wide screens: the services stacked on the left in big type,
   one per line; beside them one photograph from our own sites with the service's line under it. Pointing at or focusing
   a service turns its row to the accent and nudges it right, and the photograph and the line cross-fade to that
   service. At rest the first one is shown. Phones (max-width 768px): the same rows, full width in large type, open like
   an accordion with the photograph (16:10) and the line beneath, one at a time, the first open.

   One markup serves both: every row is a button (aria-expanded, aria-controls) and its panel sits in the same item. On
   wide screens the panels are laid over each other in the right-hand column (site.css, "what we do · services"); on
   phones they open in place. Nothing is pinned; with reduced motion the swap is instant. The copy is the company's own
   (unchanged from the previous version of this section); every photograph is from a ProSeal site.

   7/12: pointing opens a service only on wide screens. In the phone layout a row is an accordion and opening one changes
   the height of the page: a mouse passing over the rows while scrolling (a narrow window, the iPhone frame) kept the page
   changing size, and the machine stayed hidden. There a row opens on a tap or a click only. */

interface Service {
  readonly id: string;
  readonly title: string;
  readonly text: string;
  /** the job the quote form opens with; none while the service is not yet offered */
  readonly job?: string;
  readonly img?: string;
  readonly alt?: string;
  /** a service with no photograph yet shows this in type instead */
  readonly big?: string;
}

const SERVICES = [
  { id: 'new-build', title: 'New-build residential', text: 'Luxury private residences and residential developments, from planning through to handover.', job: 'New build',
    img: 'projects/beacon-point/balconies', alt: 'A new residential block with curved balconies at The Villas Beacon Point' },
  { id: 'restoration', title: 'Refurbishment and restoration', text: 'Existing and historic buildings refurbished and modernised, with their character respected.', job: 'Refurbishment or restoration',
    img: 'projects/healy-house/night-front', alt: 'The refurbished front of Healy House lit at night' },
  { id: 'commercial', title: 'Commercial and healthcare', text: 'Banking premises and specialist clinical facilities, with major works carried out while the building remains open.', job: 'Commercial or healthcare',
    img: 'projects/gibmed-clinic-icc/reception', alt: 'The reception of GibMed Clinic ICC' },
  { id: 'electrical', title: 'Electrical installations', text: 'For new homes, refurbishments and commercial fit-outs, coordinated with the rest of the build.', job: 'Electrical installation',
    img: 'services/electrical', alt: 'Solar panels installed on a flat roof, with the sea beyond' },
  { id: 'pools', title: 'Swimming pools', text: 'Built as an integral part of the home, such as the private infinity pool at Healy House.', job: 'Swimming pool',
    img: 'services/pools', alt: 'A tiled pool on a terrace with a glass balustrade, looking out over the sea' },
  { id: 'roofing', title: 'Roofing and waterproofing', text: 'Natural slate laid by hand, and waterproofing systems from partner manufacturers in Germany and the UK.', job: 'Roofing or waterproofing',
    img: 'slates', alt: 'A roofer laying slate around roof windows already in place, with the bay behind' },
  { id: 'management', title: 'Project and construction management', text: 'Estimating and cost control, and the coordination of specialist subcontractors and trades.', job: 'Project management',
    img: 'projects/beacon-point/site-rock', alt: 'A ProSeal site with a tower crane and the Rock of Gibraltar behind' },
  { id: 'maintenance', title: 'Property maintenance', text: 'An independent property maintenance service. Details will be published closer to the launch.', big: '2027' },
] as const satisfies readonly Service[];

const ARROW = <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;

export default function WhatWeDo() {
  const [on, setOn] = useState(0);
  return (
    <section className="what" id="what">
      <div className="what-head">
        <h2 className="h">
          What{" "}
          <em>we do.</em>
        </h2>
      </div>
      <p className="wwd-k sv-k">
        <span>Our services</span>
        <span>{`01 — ${pad2(SERVICES.length)}`}</span>
      </p>
      <ul className="sv">
        {SERVICES.map((s: Service, i) => (
          <li key={s.id} className={`sv-i${i === on ? ' is-on' : ''}`}>
            <h3 className="sv-h">
              <button
                type="button"
                className="sv-b"
                id={`sv-b-${s.id}`}
                aria-expanded={i === on}
                aria-controls={`sv-p-${s.id}`}
                onPointerEnter={(e) => { if (e.pointerType === 'mouse' && matchMedia('(min-width: 769px)').matches) setOn(i); }}
                onFocus={() => setOn(i)}
                onClick={() => setOn(i)}
              >
                <span className="sv-t">{s.title}</span>
                {s.job ? null : <span className="sv-soon">Launching 2027</span>}
                <span className="sv-arw">{ARROW}</span>
              </button>
            </h3>
            <div className="sv-p" id={`sv-p-${s.id}`} role="region" aria-labelledby={`sv-b-${s.id}`}>
              <div className="sv-pi">
                <div className="sv-m">
                  {s.img ? (
                    <img
                      src={`img/${s.img}-900.webp`}
                      srcSet={`img/${s.img}-900.webp 900w, img/${s.img}-1600.webp 1600w`}
                      sizes="(min-width:769px) 46vw, 100vw"
                      alt={s.alt}
                      loading="lazy"
                      decoding="async"
                    />
                  ) : (
                    <p className="sv-big" aria-hidden="true">{s.big}</p>
                  )}
                </div>
                <p className="sv-x">{s.text}</p>
                {s.job && (
                  <a className="sv-q" href={`quote.html?job=${encodeURIComponent(s.job)}`} data-cta={`what-${s.id}`} tabIndex={i === on ? 0 : -1}>
                    Request a quote for this
                    {ARROW}
                  </a>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
      <div className="wwd-go">
        <p>Tell us about the job, and we come to see the site.</p>
        <a className="pill dark" href="quote.html" data-cta="what-quote">Request a quote</a>
      </div>
    </section>
  );
}
