/* The one way a form leaves the site: a POST to the forms endpoint (server/README.md). The endpoint checks everything
   again and sends the email; no key or password is on this side. */

export type FormName = 'quote' | 'apply';

export type SendResult =
  | { readonly kind: 'sent'; readonly ref: string }
  | { readonly kind: 'validation'; readonly fields: Readonly<Record<string, string>> }
  | { readonly kind: 'rate_limited'; readonly retryAfter: number | null }
  | { readonly kind: 'too_large' }
  | { readonly kind: 'server' }
  | { readonly kind: 'network' }
  | { readonly kind: 'unconfigured' };

/** the field that must stay empty: only a bot fills it, and the endpoint then sends nothing */
export const HONEYPOT = 'subject';

/* the same limits as server/validate.mjs */
export const CV_MAX_BYTES = 5 * 1024 * 1024;
export const CV_ACCEPT = '.pdf,.doc,.docx';

/** false in a build that has no endpoint address: there a form can only hand its message to the visitor's email app */
export const ONLINE = Boolean(import.meta.env.VITE_FORMS_ENDPOINT);

const TIMEOUT_MS = 30_000;
/* a CV on a slow phone connection: one more second for every 50 kB */
const UPLOAD_BYTES_PER_SECOND = 50_000;

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

function read(status: number, answer: unknown, retryAfter: string | null): SendResult {
  const body = isRecord(answer) ? answer : {};
  if (status === 200 && body.ok === true && typeof body.ref === 'string') return { kind: 'sent', ref: body.ref };
  if (status === 422 && isRecord(body.fields)) {
    const fields: Record<string, string> = {};
    for (const [name, message] of Object.entries(body.fields)) if (typeof message === 'string') fields[name] = message;
    return { kind: 'validation', fields };
  }
  if (status === 413) return { kind: 'too_large' };
  if (status === 429) {
    const seconds = Number(retryAfter);
    return { kind: 'rate_limited', retryAfter: retryAfter && Number.isFinite(seconds) ? seconds : null };
  }
  return { kind: 'server' };
}

/** fields are the form's values by name, with the lead source and the honeypot; a timeout counts as a network error */
export async function send(form: FormName, fields: Readonly<Record<string, string>>, cv?: File | null): Promise<SendResult> {
  const endpoint = import.meta.env.VITE_FORMS_ENDPOINT;
  if (!endpoint) return { kind: 'unconfigured' };

  const body = new FormData();
  body.set('form', form);
  for (const [name, value] of Object.entries(fields)) body.set(name, value);
  if (cv) body.set('cv', cv, cv.name);

  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT_MS + (cv ? (cv.size / UPLOAD_BYTES_PER_SECOND) * 1000 : 0));
  try {
    const response = await fetch(endpoint, { method: 'POST', body, signal: abort.signal });
    const answer: unknown = await response.json().catch(() => null);
    return read(response.status, answer, response.headers.get('Retry-After'));
  } catch {
    return { kind: 'network' };
  } finally {
    clearTimeout(timer);
  }
}
