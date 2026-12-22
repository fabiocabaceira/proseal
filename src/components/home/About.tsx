/* Who the company is, on the dark band under the hero (Ricardo, 22/12: a description of the company here, not the
   portfolio). The words are the company profile's own, shortened; the portfolio is in «Our projects» further down. */
const FOCUS = [
  { title: 'Quality', text: 'Workmanship and finishes to a consistently high standard.' },
  { title: 'Reliability', text: 'A professional and dependable construction partner.' },
  { title: 'Project control', text: 'Close control of programme, costs, resources and quality.' },
  { title: 'Communication', text: 'Clients and consultants informed throughout the project.' },
  { title: 'Health and safety', text: 'Safe working practices and the wellbeing of everyone on site.' },
  { title: 'Professionalism', text: 'Integrity, and responsibility for the work we undertake.' },
] as const;

export default function About() {
  return (
    <section className="trust" aria-labelledby="trust-k">
      <div className="trust-head" data-maquina-parque="inicio">
        <h2 className="trust-k" id="trust-k">About ProSeal</h2>
        <p className="trust-p">
          ProSeal Construction Ltd is a <em>Gibraltar-based construction company</em> established in <em>2002</em>. Around <em>100 staff</em> deliver high-quality construction, refurbishment and property development projects.
        </p>
        <p className="trust-x">
          Our principle is straightforward: to deliver projects safely, professionally and to the highest possible standards, and to give our clients confidence throughout. We work with private individuals, corporations and Government departments, from initial planning through to completion and handover.
        </p>
        <p className="trust-go">
          <a className="pill" href="#quote" data-cta="about-company-quote">Request a quote</a>
          <a className="line" href="how.html" data-cta="about-company-how">How we work</a>
        </p>
      </div>
      <ul className="trust-list" aria-label="What we focus on">
        {FOCUS.map((f) => (
          <li key={f.title}>
            <b>{f.title}</b>
            <span>{f.text}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
