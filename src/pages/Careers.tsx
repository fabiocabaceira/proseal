import { useState } from 'react';
import ApplyForm, { type Pick } from '../components/forms/ApplyForm';
import ProSealMark from '../components/forms/ProSealMark';
import TradeIcon from '../components/TradeIcon';
import { TRADES } from '../data/roles';

const ROLES = [
  {
    id: 'project-managers',
    title: 'Project Managers',
    role: 'Project Manager',
    text: [
      'Our project managers run residential, commercial and healthcare projects from planning to handover, coordinating directly with clients, consultants, suppliers and specialist trades.',
      'We look for managers who plan carefully, identify issues early and keep close control of programme, cost, safety and quality on site.',
    ],
  },
  {
    id: 'quantity-surveyors',
    title: 'Quantity Surveyors',
    role: 'Quantity Surveyor',
    text: [
      'Our quantity surveyors lead estimating and cost control, from the first estimate to the final account, and work closely with clients, consultants and specialist subcontractors.',
      'We look for surveyors who keep close control of cost and programme, and who communicate clearly with everyone involved in a project.',
    ],
  },
] as const;

export default function CareersPage() {
  const [pick, setPick] = useState<Pick>();
  return (
    <main id="main">
      <header className="wk-head cr-head">
        <h1 className="h">
          Build your career{" "}
          <em>with ProSeal.</em>
        </h1>
        <div className="wk-side">
          <p className="page-lead">
            ProSeal Construction has been building in Gibraltar since 2002 and employs around 100 people. We would like to hear from project managers, quantity surveyors and skilled people in every trade who want to work on demanding residential, commercial and healthcare projects.
          </p>
          <p className="cr-jump">
            <a className="pill dark" href="#apply" data-cta="careers-apply">Apply now</a>
          </p>
        </div>
      </header>
      <section className="cr-roles" aria-labelledby="roles">
        <h2 className="pj-k" id="roles">The roles we recruit for</h2>
        <div className="cr-grid">
          {ROLES.map((r) => (
            <article className="cr-role" id={r.id} key={r.id}>
              <h3 className="pj-name">{r.title}</h3>
              {r.text.map((t) => <p className="pj-p" key={t}>{t}</p>)}
              <p className="cr-go"><a className="line" href="#apply" onClick={() => setPick({ role: r.role })} data-cta={`careers-${r.id}`}>Apply as a {r.role.toLowerCase()}</a></p>
            </article>
          ))}
          <article className="cr-role cr-trades" id="trades">
            <h3 className="pj-name">Trades</h3>
            <p className="pj-p">We welcome applications from every trade on site. Choose yours to start.</p>
            <ul>
              {[...TRADES, 'Other trade'].map((t) => (
                <li key={t}>
                  <a href="#apply" onClick={() => setPick({ role: t })} data-cta="careers-trade">
                    <TradeIcon trade={t} />
                    <b>{t}</b>
                    <svg className="tr-go" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8" /></svg>
                  </a>
                </li>
              ))}
            </ul>
          </article>
        </div>
      </section>
      {/* the same card as the quote: three short steps, the address a quiet line at its foot, the ethos note under it */}
      <section className="ask aq" id="apply">
        <div className="aq-col">
          <div className="aq-head">
            <ProSealMark />
            <p className="aq-k">Apply</p>
            <h2 className="aq-h">
              Send us{" "}
              <em>your details.</em>
            </h2>
            <p className="aq-lead">Three short steps, then your email app opens with your application.</p>
          </div>
          <ApplyForm pick={pick} />
          <p className="aq-links">
            <a href="mailto:info@prosealconstruction.com?subject=Application" data-cta="careers-mail">info@prosealconstruction.com</a>
          </p>
        </div>
        <p className="aq-note">
          Every project at ProSeal is planned and run with a strong focus on health and safety, quality and clear communication. We take responsibility for the work we undertake, and we expect the same of everyone on our team.
        </p>
      </section>
    </main>
  );
}
