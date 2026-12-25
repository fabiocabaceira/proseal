/* What the two forms may send. The site checks the same things before it sends; this is the check that counts. */

export const HONEYPOT = 'subject';
export const CV_MAX_BYTES = 5 * 1024 * 1024;
/* the CV plus room for the text fields and the multipart framing */
export const BODY_MAX_BYTES = CV_MAX_BYTES + 128 * 1024;

const SOURCE_MAX = 200;
const CV_WRONG = 'Please attach your CV as a PDF, DOC or DOCX file.';
const PHONE_WRONG = 'Please enter a valid phone number, with 7 to 15 digits.';

/* one address and nothing else: no space, comma, quote or angle bracket can reach Reply-To or the confirmation's To */
const EMAIL = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;

/* no mail server takes a name that starts or ends with a dot, or has two in a row */
const isEmail = (value) => EMAIL.test(value) && !/^\.|\.\.|\.@/.test(value);

/* a number copied from a web page or a signature can have no-break spaces in place of plain ones */
function isPhone(value) {
  if (!/^[0-9+() .\u00a0\u2007\u202f-]+$/.test(value)) return false;
  const digits = value.replace(/\D/g, '').length;
  return digits >= 7 && digits <= 15;
}

const FORMS = {
  quote: {
    job: { max: 80, required: 'Please choose the kind of project.' },
    place: { max: 200 },
    details: { max: 4000, lines: true },
    name: { max: 100, required: 'Please enter your name.' },
    phone: { max: 30, required: 'Please enter a phone number so that we can reach you.', valid: isPhone, invalid: PHONE_WRONG },
    email: { max: 254, valid: isEmail, invalid: 'Please check the email address, or leave it empty.' },
  },
  apply: {
    role: { max: 80, required: 'Please choose a role.' },
    name: { max: 100, required: 'Please enter your name.' },
    email: { max: 254, required: 'Please enter an email address so that we can reply.', valid: isEmail, invalid: 'Please check the email address.' },
    phone: { max: 30, valid: isPhone, invalid: PHONE_WRONG },
    message: { max: 4000, lines: true },
  },
};

/* every control character becomes a space, so a value stays on its own line in the email and cannot open a mail header */
const oneLine = (value) => value.replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, ' ').trim();

const lines = (value) => value.replace(/\r\n?|[\u2028\u2029]/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/g, '').trim();

const starts = (bytes, signature) => signature.every((byte, i) => bytes[i] === byte);

function holds(bytes, text) {
  const wanted = Uint8Array.from(text, (letter) => letter.charCodeAt(0));
  let from = bytes.indexOf(wanted[0]);
  while (from !== -1) {
    if (wanted.every((byte, i) => bytes[from + i] === byte)) return true;
    from = bytes.indexOf(wanted[0], from + 1);
  }
  return false;
}

const CV_KINDS = {
  pdf: {
    type: 'application/pdf',
    genuine: (bytes) => starts(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d]),
  },
  /* the container is the one of every old Office file and of Windows installers; only Word has a WordDocument stream,
     and the container writes that name in UTF-16 */
  doc: {
    type: 'application/msword',
    genuine: (bytes) => starts(bytes, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]) && holds(bytes, [...'WordDocument'].join('\0')),
  },
  /* a zip archive that carries the parts of a Word document */
  docx: {
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    genuine: (bytes) => starts(bytes, [0x50, 0x4b, 0x03, 0x04]) && holds(bytes, '[Content_Types].xml') && holds(bytes, 'word/'),
  },
};

function cleanName(name, extension) {
  const stem = name.split(/[\\/]/).pop().replace(/\.[^.]*$/, '').normalize('NFKC')
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim().replace(/ /g, '_').slice(0, 60);
  return `${stem || 'CV'}.${extension}`;
}

async function checkCv(file) {
  if (file === null || file === '') return { cv: null };
  if (typeof file === 'string') return { error: CV_WRONG };
  if (!file.name && file.size === 0) return { cv: null };
  if (file.size > CV_MAX_BYTES) return { error: 'Your CV must be 5 MB or smaller.' };
  const extension = /\.([A-Za-z0-9]+)$/.exec(file.name)?.[1].toLowerCase() ?? '';
  const kind = Object.hasOwn(CV_KINDS, extension) ? CV_KINDS[extension] : null;
  /* the type that the browser declares comes from the visitor's system and is not examined: the first bytes decide */
  if (!kind) return { error: CV_WRONG };
  const content = new Uint8Array(await file.arrayBuffer());
  if (!kind.genuine(content)) return { error: CV_WRONG };
  return { cv: { filename: cleanName(file.name, extension), contentType: kind.type, content } };
}

/* data is the parsed FormData; answers { fields } with one message per wrong field, or { form, values, cv } */
export async function validate(data) {
  const text = (name) => {
    const value = data.get(name);
    return typeof value === 'string' ? value : '';
  };
  const form = text('form');
  if (!Object.hasOwn(FORMS, form)) return { fields: { form: 'Unknown form.' } };

  /* the visitor cannot see or correct the source, so a long one is cut instead of refused */
  const values = { source: oneLine(text('source')).slice(0, SOURCE_MAX) || 'direct' };
  const fields = {};
  for (const [name, rule] of Object.entries(FORMS[form])) {
    const value = (rule.lines ? lines : oneLine)(text(name));
    values[name] = value;
    if (value.length > rule.max) fields[name] = `Please use no more than ${rule.max} characters.`;
    else if (rule.required && value.length < 2) fields[name] = rule.required;
    else if (value && rule.valid && !rule.valid(value)) fields[name] = rule.invalid;
  }

  let cv = null;
  if (form === 'apply') {
    const found = await checkCv(data.get('cv'));
    if (found.error) fields.cv = found.error;
    else cv = found.cv;
  }
  return Object.keys(fields).length ? { fields } : { form, values, cv };
}
