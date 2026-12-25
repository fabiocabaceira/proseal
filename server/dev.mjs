/* The local run: the endpoint on port 8791 and the test mailbox on port 2525. No message leaves the machine.
   A port, a limit or the origins that are already set keep their value, so a test can start this with its own. */

import { MAILBOX, startSink } from './sink.mjs';

const local = {
  PORT: '8791',
  HOST: '127.0.0.1',
  ALLOWED_ORIGINS: [3040, 3041, 3060].flatMap((port) => [`http://127.0.0.1:${port}`, `http://localhost:${port}`]).join(','),
  SMTP_PORT: '2525',
  RATE_LIMIT_MAX: '1000',
};
for (const [name, value] of Object.entries(local)) process.env[name] ??= value;

/* the mail settings never come from the shell: with the values of production exported there, the test messages
   would go through the real SMTP server to the real mailboxes */
Object.assign(process.env, {
  MAIL_FROM: 'ProSeal website <website@proseal.test>',
  MAIL_TO_QUOTES: 'quotes@proseal.test',
  MAIL_TO_CAREERS: 'careers@proseal.test',
  SMTP_HOST: '127.0.0.1',
});
delete process.env.SMTP_USER;
delete process.env.SMTP_PASS;

await startSink(Number(process.env.SMTP_PORT));
console.log(`Test mailbox on 127.0.0.1:${process.env.SMTP_PORT}, kept in ${MAILBOX}`);
await import('./index.mjs');
