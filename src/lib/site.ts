/* Small helpers shared by every page. Behaviour lives in the components; this is only what several of them need. */

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
  }
}

const root = () => document.documentElement;

export const clamp = (v: number) => Math.min(1, Math.max(0, v));

/* the reduce-motion switch left the footer on 19/11, so html.calm is only set by prefers-reduced-motion now */
export const isCalm = () => typeof document !== 'undefined' && (root().classList.contains('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches);

/* save-data or a slow network: the inline script in index.html sets html.lite before anything paints */
export const isLite = () => root().classList.contains('lite');

export const isWide = () => matchMedia('(min-width:900px), (orientation: landscape)').matches;

export function track(event: string, data: Record<string, unknown> = {}) {
  (window.dataLayer ??= []).push({ event, ...data });
}

const store = (box: () => Storage) => ({
  get(key: string): string | null {
    try { return box().getItem(key); } catch { return null; }
  },
  set(key: string, value: string) {
    try { box().setItem(key, value); } catch { /* private mode or storage blocked */ }
  },
  remove(key: string) {
    try { box().removeItem(key); } catch { /* private mode or storage blocked */ }
  },
});
export const local = store(() => localStorage);
export const session = store(() => sessionStorage);

/* the rules of server/validate.mjs: a form refuses on the spot what the endpoint would refuse */
const EMAIL = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;
export const isEmail = (value: string) => EMAIL.test(value) && !/^\.|\.\.|\.@/.test(value);
export function isPhone(value: string) {
  if (!/^[0-9+() .\u00a0\u2007\u202f-]+$/.test(value)) return false;
  const digits = value.replace(/\D/g, '').length;
  return digits >= 7 && digits <= 15;
}

/* the opening is over: the title shows and the contact capsule comes up. The home page calls it after the weld;
   every other page calls it at once. */
export function finishOpening() {
  root().classList.remove('opening');
  root().classList.add('titled');
  document.getElementById('dock')?.classList.add('show');
}

/* runs cb when the title appears (html.titled), or at once if it already has; returns a cleanup */
export function onTitled(cb: () => void): () => void {
  if (root().classList.contains('titled')) { cb(); return () => {}; }
  const mo = new MutationObserver(() => {
    if (root().classList.contains('titled')) { mo.disconnect(); cb(); }
  });
  mo.observe(root(), { attributes: true, attributeFilter: ['class'] });
  return () => mo.disconnect();
}

/* runs cb once the page has loaded AND painted its largest element (the first largest-contentful-paint entry), two
   frames later. A film asked for earlier joins the bytes that make the LCP: PageSpeed then counts 1.7 MB of video
   before the first paint (LCP 5 s or more on a phone). Safari has no LCP entry, so there it waits for the load alone;
   a 3 s net covers a tab that never reports one. */
export function afterPaint(cb: () => void): () => void {
  let loaded = document.readyState === 'complete';
  let painted = false;
  let done = false;
  let po: PerformanceObserver | null = null;
  const go = () => {
    if (done || !loaded || !painted) return;
    done = true;
    po?.disconnect();
    clearTimeout(net);
    requestAnimationFrame(() => requestAnimationFrame(cb));
  };
  const onLoad = () => { loaded = true; go(); };
  if (!loaded) addEventListener('load', onLoad, { once: true });
  if (typeof PerformanceObserver !== 'undefined' && PerformanceObserver.supportedEntryTypes?.includes('largest-contentful-paint')) {
    po = new PerformanceObserver((list) => { if (list.getEntries().length) { painted = true; go(); } });
    po.observe({ type: 'largest-contentful-paint', buffered: true });
  } else painted = true;
  const net = setTimeout(() => { painted = true; go(); }, 3000);
  go();
  return () => { done = true; po?.disconnect(); clearTimeout(net); removeEventListener('load', onLoad); };
}

/* films: the right size for the screen, and none at all on save-data or with reduced motion (the poster stays, and it
   is the film's first frame). The poster is set at once; the film itself is asked for once the opening has put the
   title up and the page has painted (afterPaint), since the hero's poster paints after the title and is the LCP.
   ready() runs when the film has its source. Returns a cleanup. */
export function armFilm(v: HTMLVideoElement, ready: () => void = () => {}): () => void {
  const wide = isWide();
  if (wide && v.dataset.posterWide) v.poster = v.dataset.posterWide;
  if (isLite() || isCalm()) return () => {};
  if (v.getAttribute('src')) { ready(); return () => {}; }
  let stopPaint = () => {};
  const stopTitle = onTitled(() => {
    stopPaint = afterPaint(() => {
      v.src = (wide && v.dataset.srcWide) || v.dataset.src || '';
      v.preload = 'auto';
      ready();
    });
  });
  return () => { stopTitle(); stopPaint(); };
}
