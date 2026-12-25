import { useEffect } from 'react';

export default function NotFoundPage() {
  /* 404.html carries a <base> at the site root, which would send "#main" to the home page: point it back at this address.
     The whole address, never the path alone: a path that starts with two slashes reads as the name of another site. */
  useEffect(() => {
    for (const a of document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')) a.href = location.href.split('#')[0] + a.hash;
  }, []);

  return (
    <main id="main">
      <header className="wk-head cr-head nf">
        <h1 className="h">
          Page{" "}
          <em>not found.</em>
        </h1>
        <div className="wk-side">
          <p className="page-lead">
            This address is not on our website. The link may be out of date, or the address may have been typed incorrectly.
          </p>
          <p className="nf-go">
            <a className="pill dark" href="index.html">Home</a>
            <a className="line" href="works.html">Projects</a>
            <a className="line" href="quote.html" data-cta="404-quote">Request a quote</a>
          </p>
        </div>
      </header>
    </main>
  );
}
