/* The test mailbox: an SMTP server that accepts every message and keeps it in .mailbox, where a test can read it.
   Nothing is passed on. */

import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { simpleParser } from 'mailparser';
import { SMTPServer } from 'smtp-server';

export const MAILBOX = fileURLToPath(new URL('.mailbox', import.meta.url));

let count = 0;

async function keep(raw, session) {
  const mail = await simpleParser(raw);
  const id = `${Date.now()}-${String(++count).padStart(4, '0')}`;
  const message = {
    id,
    receivedAt: new Date().toISOString(),
    envelope: { from: session.envelope.mailFrom.address, to: session.envelope.rcptTo.map((to) => to.address) },
    headers: mail.headerLines.map(({ key, line }) => ({ name: key, line })),
    from: mail.from?.text ?? '',
    to: mail.to?.text ?? '',
    replyTo: mail.replyTo?.text ?? '',
    subject: mail.subject ?? '',
    text: mail.text ?? '',
    attachments: mail.attachments.map((file) => ({
      filename: file.filename ?? '',
      contentType: file.contentType,
      size: file.size,
      sha256: createHash('sha256').update(file.content).digest('hex'),
    })),
    eml: join(MAILBOX, `${id}.eml`),
  };
  await mkdir(MAILBOX, { recursive: true });
  await writeFile(message.eml, raw);
  /* written under another name first, so that a reader never finds half a message */
  await writeFile(join(MAILBOX, `${id}.tmp`), JSON.stringify(message, null, 2));
  await rename(join(MAILBOX, `${id}.tmp`), join(MAILBOX, `${id}.json`));
}

export function startSink(port, host = '127.0.0.1') {
  const server = new SMTPServer({
    authOptional: true,
    disabledCommands: ['AUTH', 'STARTTLS'],
    onData(stream, session, done) {
      const chunks = [];
      stream.on('data', (chunk) => chunks.push(chunk));
      stream.on('end', () => keep(Buffer.concat(chunks), session).then(() => done(), done));
    },
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => {
      /* a client that drops its connection must not take the sink down */
      server.on('error', () => {});
      resolve(server);
    });
  });
}

/* the messages received, oldest first */
export async function readMailbox() {
  const names = (await readdir(MAILBOX).catch(() => [])).filter((name) => name.endsWith('.json')).sort();
  return Promise.all(names.map(async (name) => JSON.parse(await readFile(join(MAILBOX, name), 'utf8'))));
}

export const emptyMailbox = () => rm(MAILBOX, { recursive: true, force: true, maxRetries: 5 });
