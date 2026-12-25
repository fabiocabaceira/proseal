import { renderToString } from 'react-dom/server';
import App from './App';
import type { PageKey } from './data/pages';

export { PAGE_FILES, PAGE_HEAD } from './data/pages';

/* the folder this bundle was built for, so the prerender and the client build can never disagree about it */
export const BASE = import.meta.env.BASE_URL;

/* Runs in Node at build time, once per page (tools/prerender.mjs). */
export function render(page: PageKey): string {
  return renderToString(<App page={page} />);
}
