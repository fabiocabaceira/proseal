import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type KeyboardEvent } from 'react';
import { flushSync } from 'react-dom';
import { clearDraft, readDraft, saveDraft } from '../../lib/draft';
import { readLeadSource } from '../../lib/lead';
import { CV_ACCEPT, CV_MAX_BYTES, HONEYPOT, ONLINE, send, type SendResult } from '../../lib/send';
import { isEmail, isPhone, track } from '../../lib/site';
import { LETTERS } from '../../lib/wordmark';
import { TRADES } from '../../data/roles';

interface Values {
  readonly role: string;
  readonly name: string;
  readonly email: string;
  readonly phone: string;
  readonly message: string;
}
type Field = keyof Values;
/* the CV is the one answer that is not text: it sits on the last step, in a state of its own, and never in the draft */
type Spot = Field | 'cv';
type Errors = Partial<Record<Spot, string>>;
type Dir = 'forward' | 'back';
/* how a send ended, once no field is left to correct */
type Outcome = Exclude<SendResult, { readonly kind: 'validation' }>;

const OTHER = 'Other trade';
const ROLES = ['Project Manager', 'Quantity Surveyor', ...TRADES, OTHER] as const;
const STEPS: readonly (readonly Field[])[] = [['role'], ['name', 'email'], ['phone', 'message']];
const LAST = STEPS.length - 1;
const EMPTY: Values = { role: '', name: '', email: '', phone: '', message: '' };
const DRAFT = 'draft:apply';

/* the one check, for the Continue of a step and for the send; the rules and the messages are those of server/validate.mjs */
function check(v: Values, step: number): Errors {
  const errors: Errors = {};
  for (const f of STEPS[step]) {
    const value = v[f].trim();
    if (f === 'role' && !value) errors.role = 'Please choose a role.';
    if (f === 'name' && value.length < 2) errors.name = 'Please enter your name.';
    if (f === 'email' && value.length < 2) errors.email = 'Please enter an email address so that we can reply.';
    else if (f === 'email' && !isEmail(value)) errors.email = 'Please check the email address.';
    if (f === 'phone' && value && !isPhone(value)) errors.phone = 'Please enter a valid phone number, with 7 to 15 digits.';
  }
  return errors;
}

/* the endpoint also reads the first bytes of the file; here the name and the size are enough to say what is wrong */
function cvError(file: File): string | undefined {
  const name = file.name.toLowerCase();
  if (!CV_ACCEPT.split(',').some((extension) => name.endsWith(extension))) return 'Please attach your CV as a PDF, DOC or DOCX file.';
  if (file.size === 0) return 'This file is empty. Please choose your CV again.';
  if (file.size > CV_MAX_BYTES) return 'Your CV must be 5 MB or smaller.';
}

const size = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

/* a draft opens on the last step that holds text, or on an earlier one that still needs an answer */
function resume(v: Values): number {
  let to = 0;
  STEPS.forEach((fields, i) => { if (fields.some((f) => v[f].trim())) to = i; });
  for (let i = 0; i < to; i++) if (Object.keys(check(v, i)).length) return i;
  return to;
}

function application(v: Values): string {
  const pairs: readonly (readonly [string, string])[] = [['Role', v.role], ['Name', v.name], ['Phone', v.phone], ['Email', v.email]];
  const lines = pairs
    .map(([label, value]) => [label, value.trim()])
    .filter(([, value]) => value)
    .map(([label, value]) => `${label}: ${value}`);
  return [lines.join('\n'), v.message.trim()].filter(Boolean).join('\n\n');
}

const mailto = (v: Values, body: string) =>
  `mailto:info@prosealconstruction.com?subject=${encodeURIComponent(`Application: ${v.role}, ${v.name.trim()}`)}&body=${encodeURIComponent(body)}`;

/* why the application was not sent, in plain words */
function reason(outcome: Outcome): string {
  if (outcome.kind === 'network') return 'We could not reach our server. Please check your connection.';
  if (outcome.kind === 'too_large') return 'Your application is too large for this form. A CV must be 5 MB or smaller.';
  if (outcome.kind === 'rate_limited') {
    const minutes = outcome.retryAfter === null ? 0 : Math.ceil(outcome.retryAfter / 60);
    const wait = minutes > 1 ? `${minutes} minutes` : minutes === 1 ? 'a minute' : 'a few minutes';
    return `Too many messages have come from your connection in a short time. Please wait ${wait} before you try again.`;
  }
  return 'Something went wrong on our side.';
}

/* a mailto link carries text and nothing else */
const CV_BY_EMAIL = 'That email cannot carry your CV: please attach it in your email app.';

interface FieldProps {
  readonly name: Field;
  readonly label: string;
  readonly hint?: string;
  readonly type?: string;
  readonly autoComplete?: string;
  readonly placeholder: string;
  readonly rows?: number;
  readonly maxLength: number;
  readonly value: string;
  readonly error?: string;
  readonly onChange: (name: Field, value: string) => void;
}

function TextField({ name, label, hint, type = 'text', autoComplete, placeholder, rows, maxLength, value, error, onChange }: FieldProps) {
  const required = name === 'name' || name === 'email';
  const id = `af-${name}`;
  const errorId = `af-e-${name}`;
  const common = {
    id,
    name,
    value,
    placeholder,
    autoComplete,
    maxLength,
    'aria-required': required || undefined,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? errorId : undefined,
    className: error ? 'bad' : undefined,
  };
  return (
    <div className="field qf-campo">
      <label htmlFor={id}>
        <span>
          {label}
          {hint && <> <small>{hint}</small></>}
        </span>
      </label>
      {rows
        ? <textarea {...common} rows={rows} onChange={(e) => onChange(name, e.target.value)} />
        : <input {...common} type={type} onChange={(e) => onChange(name, e.target.value)} />}
      <p className="qf-err" id={errorId} role="alert">{error}</p>
    </div>
  );
}

/** a role chosen on the page, outside the form; a new object each time, so choosing the same one again counts */
export interface Pick {
  readonly role: string;
}

/* the application in three steps, the same card as the quote; it goes to the forms endpoint (lib/send.ts) with the CV,
   and the applicant's own mail app and the telephone are the way round it when that fails or has no address yet */
export default function ApplyForm({ pick }: { readonly pick?: Pick }) {
  const form = useRef<HTMLFormElement>(null);
  const trap = useRef<HTMLInputElement>(null);
  const okTitle = useRef<HTMLParagraphElement>(null);
  const latest = useRef(EMPTY);
  const at = useRef(0);
  const autoNext = useRef(0);
  const focusOn = useRef<Spot | null>(null);
  const busy = useRef(false);
  const [values, setValues] = useState(EMPTY);
  const [cv, setCv] = useState<File | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState<Dir>('forward');
  const [sending, setSending] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [cvSent, setCvSent] = useState(false);
  const [restored, setRestored] = useState(false);
  const [copied, setCopied] = useState('');

  const go = (to: number, focus: Spot | null) => {
    if (to !== at.current) setDir(to < at.current ? 'back' : 'forward');
    at.current = to;
    focusOn.current = focus;
    setStep(to);
  };

  const clear = (name: Spot) => setErrors((was) => {
    if (!was[name]) return was;
    const now = { ...was };
    delete now[name];
    return now;
  });

  const update = (name: Field, value: string) => {
    latest.current = { ...latest.current, [name]: value };
    setValues(latest.current);
    saveDraft(DRAFT, latest.current);
    clear(name);
  };

  const next = () => {
    const i = at.current;
    const found = check(latest.current, i);
    const first = STEPS[i].find((f) => found[f]);
    /* what the endpoint refused on another step stays there until that answer changes */
    setErrors((was) => {
      const others = { ...was };
      for (const f of STEPS[i]) delete others[f];
      return { ...others, ...found };
    });
    if (first) {
      focusOn.current = first;
      return;
    }
    go(i + 1, STEPS[i + 1][0]);
  };

  const back = () => {
    setErrors({});
    go(at.current - 1, STEPS[at.current - 1][0]);
  };

  const onRole = (role: string) => {
    update('role', role);
    if (autoNext.current) return;
    autoNext.current = window.setTimeout(() => {
      autoNext.current = 0;
      if (at.current === 0) next();
    }, 280);
  };

  /* a file that cannot go is refused on the spot and leaves the field empty; one that can takes the field's place, with
     the way to remove it, so the focus moves there */
  const onCv = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const wrong = cvError(file);
    if (wrong) {
      e.target.value = '';
      setErrors((was) => ({ ...was, cv: wrong }));
      return;
    }
    clear('cv');
    setCv(file);
    setRestored(false);
    focusOn.current = 'cv';
  };

  const dropCv = () => {
    clear('cv');
    setCv(null);
    focusOn.current = 'cv';
  };

  /* Enter in a field of an earlier step moves on, instead of sending half an application */
  const onKeyDown = (e: KeyboardEvent<HTMLFormElement>) => {
    if (e.key !== 'Enter' || e.nativeEvent.isComposing || at.current === LAST || !(e.target instanceof HTMLInputElement)) return;
    e.preventDefault();
    next();
  };

  /* opens the step of the first answer that is wrong and puts the focus on it; false when none is */
  const show = (found: Errors): boolean => {
    const i = STEPS.findIndex((fields) => fields.some((f) => found[f]));
    const to = i < 0 && found.cv ? LAST : i;
    if (to < 0) return false;
    setOutcome(null);
    go(to, STEPS[to].find((f) => found[f]) ?? 'cv');
    setErrors(found);
    return true;
  };

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    /* a second click, or Enter, while the first send is still on its way */
    if (busy.current) return;
    const v = latest.current;
    for (let i = 0; i <= LAST; i++) if (show(check(v, i))) return;

    busy.current = true;
    setSending(true);
    /* a file that was changed or deleted on the disk after it was chosen cannot be read any more: the send would fail
       every time, and look like a lost connection */
    const readable = !cv || await cv.slice(0, 1).arrayBuffer().then(() => true, () => false);
    const result = readable ? await send('apply', { ...v, source: readLeadSource(), [HONEYPOT]: trap.current?.value ?? '' }, cv) : null;
    busy.current = false;
    setSending(false);

    if (!result) {
      setCv(null);
      show({ cv: 'We could not read your CV. Please choose the file again.' });
      return;
    }

    if (result.kind === 'validation') {
      const refused: Errors = {};
      for (const f of [...STEPS.flat(), 'cv'] as const) if (result.fields[f]) refused[f] = result.fields[f];
      if (show(refused)) return;
    }
    /* a refusal that names no answer of the form is not the applicant's to correct */
    const end: Outcome = result.kind === 'validation' ? { kind: 'server' } : result;
    if (end.kind === 'sent') {
      track('application', { role: v.role });
      clearDraft(DRAFT);
      latest.current = EMPTY;
      setValues(EMPTY);
      setCvSent(cv !== null);
      setCv(null);
    }
    setCopied('');
    flushSync(() => setOutcome(end));
    okTitle.current?.focus();
  };

  const copy = (text: string) => {
    const fail = () => setCopied('Copying did not work. Please select the message and copy it.');
    if (!navigator.clipboard) return fail();
    navigator.clipboard.writeText(text).then(() => setCopied('Copied.'), fail);
  };

  /* back to the step the application was sent from, with everything still in it */
  const edit = () => {
    setOutcome(null);
    focusOn.current = STEPS[at.current][0];
  };

  const again = () => {
    setErrors({});
    setOutcome(null);
    setDir('forward');
    at.current = 0;
    focusOn.current = 'role';
    setStep(0);
  };

  useEffect(() => {
    const draft = readDraft(DRAFT, EMPTY);
    if (draft) {
      latest.current = draft;
      setValues(draft);
      setRestored(true);
      at.current = resume(draft);
      setStep(at.current);
    }
    /* a page that comes back from the back-forward cache still shows what it held when the applicant left it; the draft
       may have been sent or changed on another page since */
    const onShow = (e: PageTransitionEvent) => {
      if (!e.persisted || busy.current) return;
      const now = readDraft(DRAFT, EMPTY) ?? EMPTY;
      if (JSON.stringify(now) === JSON.stringify(latest.current)) return;
      latest.current = now;
      setValues(now);
      if (!Object.values(now).some(Boolean)) setCv(null);
      setErrors({});
      setOutcome(null);
      at.current = resume(now);
      setStep(at.current);
    };
    addEventListener('pageshow', onShow);
    return () => {
      clearTimeout(autoNext.current);
      removeEventListener('pageshow', onShow);
    };
  }, []);

  /* the role comes in marked and the form opens on the second step; what was already written stays */
  useEffect(() => {
    if (!pick) return;
    clearTimeout(autoNext.current);
    autoNext.current = 0;
    latest.current = { ...latest.current, role: pick.role };
    setValues(latest.current);
    saveDraft(DRAFT, latest.current);
    setErrors({});
    setOutcome(null);
    setDir('forward');
    at.current = 1;
    setStep(1);
  }, [pick]);

  useEffect(() => {
    const name = focusOn.current;
    if (!name) return;
    focusOn.current = null;
    const f = form.current;
    const el = name === 'role'
      ? f?.querySelector('input[name="role"]:checked') ?? f?.querySelector('input[name="role"]')
      : name === 'cv'
        ? f?.querySelector('#af-cv, #af-cv-off')
        : f?.elements.namedItem(name);
    if (el instanceof HTMLElement) el.focus({ preventScroll: true });
  });

  const field = (name: Field) => ({ name, value: values[name], error: errors[name], onChange: update });
  const failed = outcome !== null && outcome.kind !== 'sent' && outcome.kind !== 'unconfigured';
  const state = sending ? 'sending' : outcome === null ? 'idle' : failed ? 'error' : outcome.kind;
  const body = application(values);
  const call = <a href="tel:+35020047974" data-cta="careers-call">+350 200 47974</a>;

  return (
    <form className="qf" id="applyForm" noValidate ref={form} data-state={state} onKeyDown={onKeyDown} onSubmit={onSubmit}>
      {/* the trap of lib/send.ts: no person sees it or reaches it, so only a bot fills it */}
      <div className="qf-trap" aria-hidden="true">
        <label htmlFor="af-subject">Subject</label>
        <input id="af-subject" name={HONEYPOT} type="text" tabIndex={-1} autoComplete="off" ref={trap} />
      </div>
      <p className="sr-only" role="status">{sending ? 'Sending your application.' : ''}</p>
      {outcome === null ? (
        <>
          <div className="qf-barra" aria-hidden="true">
            {STEPS.map((_, i) => <span key={i} className="qf-barra-s" data-feito={i <= step || undefined} />)}
          </div>
          <p className="qf-conta" role="status">
            {"Step "}
            <b key={step}>{step + 1}</b>
            {` of ${STEPS.length}`}
          </p>
          <div className="qf-palco" data-dir={dir}>
            <div className="qf-passo" key={step}>
              {step === 0 && (
                <fieldset>
                  <legend id="af-l-role">Which role are you applying for?</legend>
                  <div
                    className="opts"
                    role="radiogroup"
                    aria-labelledby="af-l-role"
                    aria-required="true"
                    aria-invalid={errors.role ? true : undefined}
                    aria-describedby={errors.role ? 'af-e-role' : undefined}
                  >
                    {ROLES.map((role) => (
                      <label key={role} className="qf-campo">
                        <input type="radio" name="role" value={role} checked={values.role === role} onChange={() => onRole(role)} />
                        <span>
                          {role}
                          <i className="opt-dot" aria-hidden="true" />
                        </span>
                      </label>
                    ))}
                  </div>
                  <p className="qf-err" id="af-e-role" role="alert">{errors.role}</p>
                </fieldset>
              )}
              {step === 1 && (
                <fieldset>
                  <legend>Who are we speaking to?</legend>
                  <div className="qf-campos">
                    <TextField {...field('name')} label="Name" autoComplete="name" placeholder="Your full name" maxLength={100} />
                    <TextField {...field('email')} label="Email" type="email" autoComplete="email" placeholder="So we can reply to you" maxLength={254} />
                  </div>
                </fieldset>
              )}
              {step === 2 && (
                <fieldset>
                  <legend>A few words, then your CV</legend>
                  <div className="qf-campos">
                    <TextField {...field('phone')} label="Phone" hint="(optional)" type="tel" autoComplete="tel" placeholder="Your phone number" maxLength={30} />
                    <TextField {...field('message')} label="A brief covering note" placeholder={values.role === OTHER ? 'Tell us your trade, your experience and when you could start' : 'Tell us about your experience, qualifications and when you could start'} rows={3} maxLength={4000} />
                    {ONLINE ? (
                      <div className="field qf-campo af-file">
                        <label htmlFor="af-cv">
                          <span>
                            CV <small>(optional)</small>
                          </span>
                        </label>
                        {cv ? (
                          <p className="af-file-on">
                            <b>{cv.name}</b>
                            <i>{size(cv.size)}</i>
                            <button type="button" id="af-cv-off" aria-label={`Remove ${cv.name}`} aria-describedby={errors.cv ? 'af-e-cv' : undefined} onClick={dropCv}>Remove</button>
                          </p>
                        ) : (
                          <input
                            id="af-cv"
                            name="cv"
                            type="file"
                            accept={CV_ACCEPT}
                            aria-invalid={errors.cv ? true : undefined}
                            aria-describedby={errors.cv ? 'af-h-cv af-e-cv' : 'af-h-cv'}
                            className={errors.cv ? 'bad' : undefined}
                            onChange={onCv}
                          />
                        )}
                        <p className="af-cv" id="af-h-cv">
                          PDF, DOC or DOCX, 5 MB at most.
                          {restored && !cv && ' If you had chosen a CV, please choose it again: the page does not keep a file when it loads again.'}
                        </p>
                        <p className="qf-err" id="af-e-cv" role="alert">{errors.cv}</p>
                      </div>
                    ) : (
                      /* a build with no endpoint address cannot carry a file: the CV goes in the applicant's own email */
                      <p className="af-cv">Your email app will open with your application. Attach your CV before you send it.</p>
                    )}
                  </div>
                </fieldset>
              )}
            </div>
          </div>
          <div className="qf-nav">
            <button type="button" className="back" hidden={step === 0} onClick={back}>
              <span className="arw" aria-hidden="true">←</span>{" "}
              Back
            </button>
            <button type="button" className="pill qf-go" hidden={step === LAST} onClick={next}>
              Continue{" "}
              <span className="arw" aria-hidden="true">→</span>
            </button>
            <button type="submit" className="pill qf-go" hidden={step !== LAST} data-cta="careers-send" aria-busy={sending || undefined} aria-disabled={sending || undefined}>
              {sending ? 'Sending…' : (
                <>
                  Send my application{" "}
                  <span className="arw" aria-hidden="true">→</span>
                </>
              )}
            </button>
          </div>
          {step === LAST && (
            <p className="qf-legal">
              We use your details only to deal with your application, as our <a href="privacy.html" target="_blank" rel="noopener">privacy policy<span className="sr-only"> (opens in a new tab)</span></a> explains.
            </p>
          )}
        </>
      ) : outcome.kind === 'sent' ? (
        <div className="qf-ok" role="status">
          <div className="qf-ok-selo">
            <svg viewBox="0 0 64 64" role="img" aria-label="ProSeal">
              <rect className="qf-ok-aro" x=".75" y=".75" width="62.5" height="62.5" rx="14" />
              <path className="qf-ok-p-l" transform="translate(11.25 51.2) scale(0.02579)" d={LETTERS[0]} />
            </svg>
            <span className="qf-ok-visto" aria-hidden="true">
              <svg viewBox="0 0 24 24"><path d="M6.5 12.5l3.5 3.5 7.5-8" /></svg>
            </span>
          </div>
          <p className="qf-ok-t" tabIndex={-1} ref={okTitle}>Thank you. Your application has been sent.</p>
          <p className="qf-ok-p">We have received it{cvSent && ', together with your CV'}. Your reference is {outcome.ref}.</p>
          <button type="button" className="qf-ok-again" onClick={again}>Start another application</button>
        </div>
      ) : (
        <div className="qf-ok" role={failed ? 'alert' : 'status'}>
          <p className="qf-ok-t" tabIndex={-1} ref={okTitle}>{failed ? 'Your application was not sent.' : 'Please send your application by email.'}</p>
          {failed
            ? <p className="qf-ok-p">{reason(outcome)} Nothing you typed is lost: try again, send the message below by email, or call us on {call}. {CV_BY_EMAIL}</p>
            : <p className="qf-ok-p">This form cannot send online at the moment. Your message is below, addressed to info@prosealconstruction.com: open it in your email app or copy it, or call us on {call}. {CV_BY_EMAIL}</p>}
          <pre className="qf-ok-msg">{body}</pre>
          <div className="qf-ok-acts">
            {failed && (
              <button type="submit" className="pill qf-go" aria-busy={sending || undefined} aria-disabled={sending || undefined}>
                {sending ? 'Sending…' : (
                  <>
                    Try again{" "}
                    <span className="arw" aria-hidden="true">→</span>
                  </>
                )}
              </button>
            )}
            <a className={failed ? 'pill qf-ok-quiet' : 'pill qf-go'} href={mailto(values, body)} data-cta="careers-open-email">
              Open email{" "}
              <span className="arw" aria-hidden="true">→</span>
            </a>
            <button type="button" className="pill qf-ok-quiet" onClick={() => copy(body)}>Copy message</button>
          </div>
          <p className="qf-ok-copied" aria-live="polite">{copied}</p>
          <button type="button" className="qf-ok-again" onClick={edit}>Back to the form</button>
        </div>
      )}
    </form>
  );
}
