import type { ReactNode } from 'react';

/* a point the client has not decided yet: it stays loud on the page until the real answer replaces it */
function Tbc({ children }: { readonly children: ReactNode }) {
  return <mark className="pp-tbc">[to be confirmed: {children}]</mark>;
}

const SECTIONS: readonly { readonly id: string; readonly title: string; readonly body: ReactNode }[] = [
  {
    id: 'controller',
    title: 'Who is responsible',
    body: (
      <>
        <p>ProSeal Construction Ltd is the controller of the personal details you send through this website. That means we decide how they are used, and we are responsible for them.</p>
        <address>
          ProSeal Construction Ltd<br />
          3/1 City Mill Lane, Gibraltar, GX11 1AA<br />
          Telephone <a href="tel:+35020047974">+350 200 47974</a><br />
          Email <a href="mailto:info@prosealconstruction.com">info@prosealconstruction.com</a>
        </address>
        <p>For any question about this policy or about your details, write to us at that address or send us an email.</p>
      </>
    ),
  },
  {
    id: 'collect',
    title: 'What we collect',
    body: (
      <>
        <p>We collect only what you enter in a form and choose to send.</p>
        <ul>
          <li><b>Request a quote:</b> the kind of project, its location in Gibraltar, your description of the work, your name, your telephone number and, if you give it, your email address.</li>
          <li><b>Job application:</b> the role you are applying for, your name, your email address, your covering note, your telephone number if you give it, and the CV you attach.</li>
        </ul>
        <p>A message sent through a form also carries its source: the source named in the link that brought you here, if there was one, and the last contact button you pressed on this website.</p>
        <p>The service that receives the forms sees your IP address, as every web server does. It uses the address only to limit how many messages can arrive from one place in a short time, and it does not add the address to your message.</p>
      </>
    ),
  },
  {
    id: 'purpose',
    title: 'Why we use it, and on what legal basis',
    body: (
      <>
        <p>We use your details for one purpose: to deal with the request you made.</p>
        <ul>
          <li><b>A quote request:</b> to contact you, understand the work and prepare a quote.</li>
          <li><b>A job application:</b> to assess it and to contact you about it.</li>
        </ul>
        <p>The law that applies is the Gibraltar General Data Protection Regulation (the Gibraltar GDPR) and the Data Protection Act 2004. Our legal basis is that we are taking steps at your request before a possible contract: a contract for building work, or a contract of employment.</p>
        <p>We also protect the forms against automated spam: the form service limits how many messages one IP address can send in a short time, and each form has a hidden field that only an automated program fills in. Our legal basis for this is our legitimate interest in keeping the forms working.</p>
        <p>When you leave an email address, we send you one confirmation email to tell you that your message arrived.</p>
        <p>We do not use your details for marketing.</p>
      </>
    ),
  },
  {
    id: 'recipients',
    title: 'Who receives it',
    body: (
      <>
        <p>Your message is delivered by email to ProSeal Construction. These suppliers handle it on the way:</p>
        <ul>
          <li>the service that receives the forms: <Tbc>the company that hosts the form service, and the country it runs in</Tbc>;</li>
          <li>the email service that delivers your message to us and the confirmation to you: <Tbc>the email service that sends these messages</Tbc>.</li>
        </ul>
        <p>The website itself is hosted by <Tbc>the company that will host this website</Tbc>. Like every web server, it sees your IP address when it sends you a page.</p>
      </>
    ),
  },
  {
    id: 'transfers',
    title: 'Transfers outside Gibraltar',
    body: (
      <p>Whether your details leave Gibraltar depends on where these suppliers keep their servers: <Tbc>whether any of your details leave Gibraltar, to which countries and under which safeguard</Tbc>.</p>
    ),
  },
  {
    id: 'retention',
    title: 'How long we keep it',
    body: (
      <>
        <ul>
          <li><b>Quote requests:</b> we keep them for <Tbc>how long quote requests are kept</Tbc>, and then delete them.</li>
          <li><b>Job applications and CVs:</b> we keep them for <Tbc>how long applications and CVs are kept</Tbc>, and then delete them.</li>
        </ul>
        <p>You can ask us to delete your details sooner.</p>
      </>
    ),
  },
  {
    id: 'rights',
    title: 'Your rights',
    body: (
      <>
        <p>Under the Gibraltar GDPR you can ask us:</p>
        <ul>
          <li>for a copy of the details we hold about you;</li>
          <li>to correct details that are wrong or incomplete;</li>
          <li>to delete your details;</li>
          <li>to restrict how we use them, or to object to our use of them;</li>
          <li>to give you the details you sent us in a format that you can pass to another organisation.</li>
        </ul>
        <p>To use any of these rights, email <a href="mailto:info@prosealconstruction.com">info@prosealconstruction.com</a> or write to us at the address above. By law we must answer within one month.</p>
      </>
    ),
  },
  {
    id: 'complaints',
    title: 'Complaints',
    body: (
      <>
        <p>If you are unhappy with how we have handled your details, you can raise it with us at any time.</p>
        <p>You also have the right to complain to the Gibraltar Regulatory Authority, which acts as the Information Commissioner for Gibraltar:</p>
        <address>
          <a href="https://www.gra.gi/data-protection/complaints" target="_blank" rel="noopener">www.gra.gi/data-protection/complaints</a><br />
          Email <a href="mailto:info@gra.gi">info@gra.gi</a><br />
          Telephone <a href="tel:+35020074636">+350 200 74636</a>
        </address>
      </>
    ),
  },
  {
    id: 'browser',
    title: 'What is stored in your browser',
    body: (
      <>
        <p>This website sets no cookies and uses no analytics tool.</p>
        <p>It keeps three things in the session storage of your browser, which the browser empties when you close the tab:</p>
        <ul>
          <li>the source named in the link that brought you here, if there was one;</li>
          <li>the last contact button you pressed, which is sent with your message as its source;</li>
          <li>a draft of the text you have typed into a form, so that it is not lost if you move to another page. The draft holds text only, never your CV, and it is cleared once the form has been sent.</li>
        </ul>
        <p>None of this leaves your browser unless you send a form.</p>
      </>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <main id="main">
      <header className="wk-head cr-head">
        <h1 className="h">
          Privacy{" "}
          <em>policy.</em>
        </h1>
        <div className="wk-side">
          <p className="page-lead">
            This page explains what ProSeal Construction does with the personal details you send us through the forms on this website, and the rights you have over them.
          </p>
          <p className="pp-date">Last updated: 24 December 2026</p>
        </div>
      </header>
      <div className="pp">
        {SECTIONS.map((s) => (
          <section className="pp-row" id={s.id} key={s.id}>
            <h2 className="pp-t">{s.title}</h2>
            <div className="pp-b">{s.body}</div>
          </section>
        ))}
      </div>
    </main>
  );
}
