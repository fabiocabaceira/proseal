import nodemailer from 'nodemailer';

const NEEDED = ['SMTP_HOST', 'MAIL_FROM', 'MAIL_TO_QUOTES', 'MAIL_TO_CAREERS'];

export const missing = (env) => NEEDED.filter((name) => !env[name]);

const CONTACT = [
  'ProSeal Construction Ltd',
  '3/1 City Mill Lane, Gibraltar, GX11 1AA',
  'Telephone: +350 200 47974',
  'Email: info@prosealconstruction.com',
].join('\n');

/* nothing reaches a mail header with a line break in it */
const header = (value) => String(value).replace(/[\r\n]+/g, ' ').trim();

const given = (value) => value || '(not given)';

function quote(values, ref) {
  return {
    subject: `Quote request: ${values.job} [${ref}]`,
    text: [
      'Quote request from the website',
      `Reference: ${ref}`,
      '',
      `Project: ${values.job}`,
      `Location: ${given(values.place)}`,
      `Name: ${values.name}`,
      `Phone: ${values.phone}`,
      `Email: ${given(values.email)}`,
      `Source: ${values.source}`,
      '',
      'Details:',
      given(values.details),
    ].join('\n'),
  };
}

function application(values, cv, ref) {
  return {
    subject: `Application: ${values.role}, ${values.name} [${ref}]`,
    text: [
      'Application from the website',
      `Reference: ${ref}`,
      '',
      `Role: ${values.role}`,
      `Name: ${values.name}`,
      `Email: ${values.email}`,
      `Phone: ${given(values.phone)}`,
      `CV: ${cv ? `${cv.filename} (${Math.ceil(cv.content.byteLength / 1024)} KB), attached` : '(not attached)'}`,
      `Source: ${values.source}`,
      '',
      'Covering note:',
      given(values.message),
    ].join('\n'),
  };
}

/* only fixed text and the reference: a form that echoed what the visitor typed could be used to send spam to anyone */
function confirmation(form, ref) {
  const what = form === 'apply' ? 'application' : 'enquiry';
  return {
    subject: `We have received your ${what} [${ref}]`,
    text: [
      `Thank you for your ${what}.`,
      '',
      `This email confirms that ProSeal Construction has received it. Your reference is ${ref}.`,
      '',
      'If you would like to add anything, please contact us and quote the reference:',
      '',
      CONTACT,
      '',
      `If you did not send this ${what}, please ignore this email.`,
    ].join('\n'),
  };
}

/* Resolves once the SMTP server has accepted the message to ProSeal, and rejects if it has not. The confirmation to the
   visitor goes out after that on its own, so a slow second message does not keep the form waiting; report() is told how
   it ended. */
export async function deliver(env, { form, values, cv }, ref, report = () => {}) {
  if (missing(env).length) throw Object.assign(new Error('Mail is not configured'), { code: 'ECONFIG' });
  const port = Number(env.SMTP_PORT) || 587;
  const transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port,
    secure: port === 465,
    /* a password never travels over a connection that is not encrypted */
    requireTLS: port !== 465 && Boolean(env.SMTP_USER),
    auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 15000,
    disableFileAccess: true,
    disableUrlAccess: true,
  });
  const from = header(env.MAIL_FROM);
  const mailbox = header(form === 'apply' ? env.MAIL_TO_CAREERS : env.MAIL_TO_QUOTES);
  const lead = form === 'apply' ? application(values, cv, ref) : quote(values, ref);

  await transporter.sendMail({
    from,
    to: mailbox,
    replyTo: values.email ? header(values.email) : undefined,
    subject: header(lead.subject),
    text: lead.text,
    attachments: cv ? [{ filename: header(cv.filename), contentType: cv.contentType, content: Buffer.from(cv.content.buffer) }] : [],
  });
  if (!values.email) return;

  const note = confirmation(form, ref);
  transporter.sendMail({
    from,
    to: header(values.email),
    /* a reply to the confirmation goes to the mailbox that has the enquiry, whatever MAIL_FROM is */
    replyTo: mailbox,
    subject: note.subject,
    text: note.text,
    headers: { 'Auto-Submitted': 'auto-generated', 'X-Auto-Response-Suppress': 'All' },
  }).then(() => report('confirmation_sent'), () => report('confirmation_failed'));
}
