/* The Node adapter: node:http in front of the Web-standard handler, for a server behind a reverse proxy. */

import { createServer } from 'node:http';
import { handle } from './handler.mjs';
import { missing } from './mail.mjs';

const env = process.env;

/* how much of a refused upload is read and thrown away so that the client can still receive the answer */
const DISCARD_MAX_BYTES = 16 * 1024 * 1024;

const lacking = missing(env);
if (lacking.length) {
  console.error(`Not started. These environment variables are empty: ${lacking.join(', ')}`);
  process.exit(1);
}
if (!env.ALLOWED_ORIGINS) console.warn('ALLOWED_ORIGINS is empty: no website can send a form.');

/* The request body as a stream that follows the pace of its reader. discard() ends the stream and reads the rest of
   the upload without keeping it: a connection closed in the middle of an upload would lose the answer on its way. */
function body(req) {
  let discarding = false;
  let left = DISCARD_MAX_BYTES;
  const stream = new ReadableStream({
    start(controller) {
      req.on('data', (chunk) => {
        if (discarding) {
          left -= chunk.length;
          if (left < 0) req.destroy();
          return;
        }
        controller.enqueue(chunk);
        if (controller.desiredSize <= 0) req.pause();
      });
      req.on('end', () => {
        if (!discarding) controller.close();
      });
      req.on('error', (error) => {
        if (!discarding) controller.error(error);
      });
    },
    pull() {
      req.resume();
    },
    cancel() {
      discard();
    },
  });
  function discard() {
    discarding = true;
    req.resume();
  }
  return { stream, discard };
}

const server = createServer(async (req, res) => {
  const upload = req.method === 'GET' || req.method === 'HEAD' ? null : body(req);
  let response;
  try {
    const headers = new Headers();
    for (const [name, value] of Object.entries(req.headers)) headers.set(name, [value].flat().join(', '));
    const request = new Request(new URL(req.url, 'http://localhost'), { method: req.method, headers, body: upload?.stream, duplex: 'half' });
    response = await handle(request, env, { ip: req.socket.remoteAddress });
  } catch {
    /* a Request takes neither TRACE nor a URL that does not parse */
    response = req.method === 'TRACE'
      ? Response.json({ ok: false, error: 'method' }, { status: 405, headers: { Allow: 'POST, OPTIONS' } })
      : Response.json({ ok: false, error: 'bad_request' }, { status: 400 });
  }
  upload?.discard();
  res.writeHead(response.status, Object.fromEntries(response.headers));
  res.end(Buffer.from(await response.arrayBuffer()));
});

/* the website gives a 5 MB CV 135 s (src/lib/send.ts); Node alone lets an upload that stalls hold its memory for 300 s */
server.requestTimeout = 150_000;

const port = Number(env.PORT) || 8791;
const host = env.HOST || '127.0.0.1';
server.listen(port, host, () => console.log(`Forms endpoint on http://${host}:${port}`));
