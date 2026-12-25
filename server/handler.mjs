/* The forms endpoint as a Web-standard handler: a Request comes in, a Response goes out. Only mail.mjs needs Node. */

import { deliver } from './mail.mjs';
import { BODY_MAX_BYTES, HONEYPOT, validate } from './validate.mjs';

const REF_LETTERS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

/* the times of the last requests of each address, oldest first */
const hits = new Map();

/* each request that is worked on can hold a CV in memory, so their number has a ceiling */
const BUSY_MAX = 8;
let busy = 0;

function json(status, body, headers) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      Vary: 'Origin',
      ...headers,
    },
  });
}

/* personal data never reaches the log: the reference, the form and the outcome are all it gets */
function log(outcome, form, ref) {
  console.log(JSON.stringify({ time: new Date().toISOString(), form, ref, outcome }));
}

/* the message of an error can quote an address; its code and its name cannot */
const kind = (error) => (/^[A-Z_]{1,20}$/.test(error?.code) ? error.code : error?.name ?? 'Error');

function reference(form) {
  const letters = Array.from(crypto.getRandomValues(new Uint8Array(8)), (byte) => REF_LETTERS[byte % REF_LETTERS.length]);
  return `${form === 'apply' ? 'A' : 'Q'}-${letters.join('')}`;
}

/* {} when the request names no origin (not a browser), the headers for a listed origin, null for any other */
function cors(request, env) {
  const origin = request.headers.get('origin');
  if (origin === null) return {};
  const listed = (env.ALLOWED_ORIGINS ?? '').split(',').map((entry) => entry.trim().replace(/\/+$/, '')).filter(Boolean);
  return listed.includes(origin) ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Expose-Headers': 'Retry-After' } : null;
}

/* An IPv6 connection owns a whole /64 and can change the rest of its address at will, so its first four groups are the
   key of the rate limit. An IPv4 address, also when written as ::ffff:a.b.c.d, stays whole. */
function network(ip) {
  if (!ip.includes(':') || /^::ffff:/i.test(ip)) return ip;
  const [head, tail] = ip.toLowerCase().split('%')[0].split('::');
  const groups = head ? head.split(':') : [];
  if (tail !== undefined) groups.push(...Array(Math.max(0, 8 - groups.length - (tail ? tail.split(':').length : 0))).fill('0'));
  return groups.slice(0, 4).map((group) => group.replace(/^0+(?=.)/, '')).join(':');
}

/* behind one reverse proxy the last entry of X-Forwarded-For is the one the proxy wrote; the others come from the client */
function address(request, env, client) {
  const forwarded = env.TRUST_PROXY === '1' ? request.headers.get('x-forwarded-for')?.split(',').at(-1).trim() : '';
  return network(forwarded || client.ip || 'unknown');
}

/* sliding window; answers the seconds to wait, or 0 when the request may pass */
function wait(ip, env) {
  const now = Date.now();
  const max = Number(env.RATE_LIMIT_MAX) || 5;
  const span = (Number(env.RATE_LIMIT_WINDOW_S) || 600) * 1000;
  if (hits.size > 5000) {
    for (const [key, times] of hits) if (times.at(-1) <= now - span) hits.delete(key);
  }
  const times = (hits.get(ip) ?? []).filter((time) => time > now - span);
  hits.set(ip, times);
  if (times.length >= max) return Math.ceil((times[0] + span - now) / 1000);
  times.push(now);
  return 0;
}

/* the body, or null when it is larger than the cap: refused on its declared length, or dropped as soon as it passes the cap */
async function read(request) {
  if (Number(request.headers.get('content-length')) > BODY_MAX_BYTES) return null;
  if (!request.body) return new Uint8Array(0);
  const reader = request.body.getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > BODY_MAX_BYTES) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let at = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, at);
    at += chunk.byteLength;
  }
  return bytes;
}

async function submit(request, env, client, reply) {
  const seconds = wait(address(request, env, client), env);
  if (seconds) {
    log('rate_limited');
    return reply(429, { ok: false, error: 'rate_limited' }, { 'Retry-After': String(seconds) });
  }

  const type = request.headers.get('content-type') ?? '';
  if (!/^multipart\/form-data\b/i.test(type)) {
    log('bad_request');
    return reply(400, { ok: false, error: 'bad_request' });
  }
  const bytes = await read(request);
  if (bytes === null) {
    log('too_large');
    return reply(413, { ok: false, error: 'too_large' });
  }
  let data;
  try {
    data = await new Response(bytes, { headers: { 'Content-Type': type } }).formData();
  } catch {
    log('bad_request');
    return reply(400, { ok: false, error: 'bad_request' });
  }

  /* a bot that filled the trap gets the answer of a sent form, and nothing is sent */
  const trap = data.get(HONEYPOT);
  if (trap !== null && trap !== '') {
    log('honeypot');
    return reply(200, { ok: true, ref: reference(data.get('form')) });
  }

  const checked = await validate(data);
  if (checked.fields) {
    log('invalid');
    return reply(422, { ok: false, error: 'validation', fields: checked.fields });
  }

  const ref = reference(checked.form);
  try {
    await deliver(env, checked, ref, (outcome) => log(outcome, checked.form, ref));
    log('sent', checked.form, ref);
  } catch (error) {
    log(`mail_failed:${kind(error)}`, checked.form, ref);
    return reply(502, { ok: false, error: 'server' });
  }
  return reply(200, { ok: true, ref });
}

/* client.ip is the address of the connection, given by the adapter; a Request does not carry it */
export async function handle(request, env, client = {}) {
  const allowed = cors(request, env);
  const reply = (status, body, headers) => json(status, body, { ...allowed, ...headers });
  try {
    if (request.method === 'GET' && new URL(request.url).pathname.endsWith('/health')) return reply(200, { ok: true });
    if (allowed === null) {
      log('origin');
      return reply(403, { ok: false, error: 'origin' });
    }
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          ...allowed,
          'Access-Control-Allow-Methods': 'POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
          'Access-Control-Max-Age': '86400',
          Vary: 'Origin',
        },
      });
    }
    if (request.method !== 'POST') {
      log('method');
      return reply(405, { ok: false, error: 'method' }, { Allow: 'POST, OPTIONS' });
    }
    if (busy >= BUSY_MAX) {
      log('busy');
      return reply(503, { ok: false, error: 'busy' }, { 'Retry-After': '30' });
    }
    busy++;
    try {
      return await submit(request, env, client, reply);
    } finally {
      busy--;
    }
  } catch (error) {
    log(`error:${kind(error)}`);
    return reply(500, { ok: false, error: 'server' });
  }
}
