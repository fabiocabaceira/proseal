import { CERTIFICATIONS, INSURANCE, TEAM, TESTIMONIALS } from '../../data/trust';

/* Trust material on the home page, after «Our projects»: what clients say, certifications, insurance and the team, each
   a ruled row. A group shows only when the client has supplied something for it (data/trust.ts); with nothing supplied
   the section is not rendered at all. The band under the hero stays the company's description, and no
   client's name is set as a mark here: a testimonial is signed in plain text. */

const PAPERS = [
  { title: 'Certifications', items: CERTIFICATIONS },
  { title: 'Insurance', items: INSURANCE },
] as const;

export default function Trust() {
  if (TESTIMONIALS.length + CERTIFICATIONS.length + INSURANCE.length + TEAM.length === 0) return null;
  return (
    <section className="proof" aria-labelledby="proof-h">
      <p className="proof-k">
        <span>ProSeal Construction Ltd</span>
        <span>Gibraltar</span>
      </p>
      <h2 className="h" id="proof-h">
        Behind{" "}
        <em>the work.</em>
      </h2>
      {TESTIMONIALS.length > 0 && (
        <div className="proof-g">
          <h3 className="proof-t">What clients say</h3>
          <ul className="proof-quotes">
            {TESTIMONIALS.map((t) => (
              <li key={t.quote}>
                <figure>
                  <blockquote>
                    <p>{`“${t.quote}”`}</p>
                  </blockquote>
                  <figcaption>
                    <b>{t.name}</b>
                    {t.detail && <span>{t.detail}</span>}
                  </figcaption>
                </figure>
              </li>
            ))}
          </ul>
        </div>
      )}
      {PAPERS.map((g) => g.items.length > 0 && (
        <div className="proof-g" key={g.title}>
          <h3 className="proof-t">{g.title}</h3>
          <ul className="proof-list">
            {g.items.map((c) => (
              <li key={c.name}>
                <span className="proof-l">{c.issuer}</span>
                <b>{c.name}</b>
                {c.detail && <span className="proof-d">{c.detail}</span>}
              </li>
            ))}
          </ul>
        </div>
      ))}
      {TEAM.length > 0 && (
        <div className="proof-g">
          <h3 className="proof-t">The team</h3>
          <ul className="proof-team">
            {TEAM.map((m) => (
              <li key={m.img}>
                <figure>
                  <img
                    src={`img/${m.img}-480.webp`}
                    srcSet={`img/${m.img}-480.webp 480w, img/${m.img}-900.webp 900w`}
                    sizes="(min-width:900px) 220px, 44vw"
                    alt={m.alt}
                    loading="lazy"
                    decoding="async"
                  />
                  <figcaption>
                    <b>{m.name}</b>
                    <span>{m.role}</span>
                  </figcaption>
                </figure>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
