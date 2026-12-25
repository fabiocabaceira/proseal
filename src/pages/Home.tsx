import Hero from '../components/home/Hero';
import About from '../components/home/About';
import Reels from '../components/home/Reels';
import WhatWeDo from '../components/home/WhatWeDo';
import OnSite from '../components/home/OnSite';
import Trust from '../components/home/Trust';
import QuoteSection from '../components/forms/QuoteSection';
import FindUs from '../components/FindUs';
import Maquina from '../components/obra/Maquina';
import Obra from '../components/home/Obra';
import Contador from '../components/home/Contador';

export default function HomePage() {
  return (
    <main id="main">
      {/* 1. hero: the Scroll Expansion Hero from 21st.dev (@arunachalam), rebuilt without React.
     The restored arch fills the screen; the new build plays in a window that opens to the full screen with the scroll,
     and the two halves of the title part to the sides. */}
      <Hero />
      {/* who the company is, from its own company profile, on a dark band under the hero */}
      <About />
      {/* 2. who we are: the reels, then one sentence and three figures */}
      <section className="intro" id="about">
        {/* reels: the carousel on the left, a short text and the list of the three films on the right; the sentence and the figures close the section under them */}
        <Reels />
        <div className="intro-copy intro-after">
          <p className="lead">
            Luxury residences, restorations and commercial builds across Gibraltar since 2002.
          </p>
          <p className="intro-go">
            <a className="pill dark" href="#quote" data-cta="about-quote">Request a quote</a>
          </p>
        </div>
        <dl className="facts" aria-label="ProSeal in figures">
          <div>
            <dt><Contador from={1990} to={2002} /></dt>
            <dd>Founded in Gibraltar</dd>
          </div>
          <div>
            <dt><span className="sr-only">around </span><span aria-hidden="true">~</span><Contador from={60} to={100} /></dt>
            <dd>Staff</dd>
          </div>
          <div>
            <dt><Contador from={2018} to={2027} /></dt>
            <dd>Property maintenance launch</dd>
          </div>
        </dl>
      </section>
      {/* 3. what we do: a ruled index of the services beside a panel that shows the work behind the one pointed at; each name opens the quote form with that service, one quote request below */}
      <WhatWeDo />
      {/* 4. our projects: the portfolio, one project at a time */}
      <OnSite />
      {/* what clients say, certifications, insurance and the team: not rendered until the client supplies them (data/trust.ts) */}
      <Trust />
      {/* 5. how we work: a house goes up with the scroll, from the survey to the handover, and ends on the quote */}
      <Obra />
      <QuoteSection heading="h2" />
      <FindUs />
      <Maquina />
    </main>
  );
}
