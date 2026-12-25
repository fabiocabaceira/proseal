import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type KeyboardEvent } from 'react';
import { flushSync } from 'react-dom';
import { clearDraft, readDraft, saveDraft } from '../../lib/draft';
import { readLeadSource } from '../../lib/lead';
import { HONEYPOT, send, type SendResult } from '../../lib/send';
import { isEmail, isPhone, track } from '../../lib/site';
import { LETTERS } from '../../lib/wordmark';

interface Values {
  readonly job: string;
  readonly place: string;
  readonly details: string;
  readonly name: string;
  readonly phone: string;
  readonly email: string;
}
type Field = keyof Values;
type Errors = Partial<Record<Field, string>>;
type Dir = 'forward' | 'back';
/* how a send ended, once no field is left to correct */
type Outcome = Exclude<SendResult, { readonly kind: 'validation' }>;

const JOBS = ['New build', 'Refurbishment or restoration', 'Commercial or healthcare', 'Electrical installation', 'Swimming pool', 'Project management', 'Something else'] as const;
const STEPS: readonly (readonly Field[])[] = [['job'], ['place', 'details'], ['name', 'phone', 'email']];
const LAST = STEPS.length - 1;
const REQUIRED: Errors = {
  job: 'Please choose the kind of project.',
  name: 'Please enter your name.',
  phone: 'Please enter a phone number so that we can reach you.',
};
const EMPTY: Values = { job: '', place: '', details: '', name: '', phone: '', email: '' };
const DRAFT = 'draft:quote';

/* the one check, for the Continue of a step and for the send; the rules and the messages are those of server/validate.mjs */
function check(v: Values, step: number): Errors {
  const errors: Errors = {};
  for (const f of STEPS[step]) {
    const value = v[f].trim();
    const message = REQUIRED[f];
    if (message && value.length < 2) errors[f] = message;
    else if (f === 'phone' && !isPhone(value)) errors.phone = 'Please enter a valid phone number, with 7 to 15 digits.';
    else if (f === 'email' && value && !isEmail(value)) errors.email = 'Please check the email address, or leave it empty.';
  }
  return errors;
}

/* a draft opens on the last step that holds text, or on an earlier one that still needs an answer */
function resume(v: Values): number {
  let to = 0;
  STEPS.forEach((fields, i) => { if (fields.some((f) => v[f].trim())) to = i; });
  for (let i = 0; i < to; i++) if (Object.keys(check(v, i)).length) return i;
  return to;
}

/* an empty field leaves no line in the email */
function enquiry(v: Values, source: string): string {
  const details = v.details.split('\n').map((l) => l.trim()).filter(Boolean).join('\n');
  const lines: readonly (readonly [string, string])[] = [
    ['Project', v.job], ['Location', v.place], ['Details', details], ['Name', v.name], ['Phone', v.phone], ['Email', v.email], ['Source', source],
  ];
  return lines.map(([label, value]) => [label, value.trim()]).filter(([, value]) => value).map(([label, value]) => `${label}: ${value}`).join('\n');
}

const mailto = (job: string, body: string) =>
  `mailto:info@prosealconstruction.com?subject=${encodeURIComponent(`Quote request: ${job}`)}&body=${encodeURIComponent(body)}`;

/* why the enquiry was not sent, in plain words */
function reason(outcome: Outcome): string {
  if (outcome.kind === 'network') return 'We could not reach our server. Please check your connection.';
  if (outcome.kind === 'rate_limited') {
    const minutes = outcome.retryAfter === null ? 0 : Math.ceil(outcome.retryAfter / 60);
    const wait = minutes > 1 ? `${minutes} minutes` : minutes === 1 ? 'a minute' : 'a few minutes';
    return `Too many messages have come from your connection in a short time. Please wait ${wait} before you try again.`;
  }
  return 'Something went wrong on our side.';
}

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
  const required = name in REQUIRED;
  const id = `qf-${name}`;
  const errorId = `qf-e-${name}`;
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

/* the quote form in three steps; the enquiry goes to the forms endpoint (lib/send.ts), and the visitor's own mail app
   and the telephone are the way round it when that fails or has no address yet */
export default function QuoteForm() {
  const form = useRef<HTMLFormElement>(null);
  const trap = useRef<HTMLInputElement>(null);
  const okTitle = useRef<HTMLParagraphElement>(null);
  const latest = useRef(EMPTY);
  const at = useRef(0);
  const autoNext = useRef(0);
  const focusOn = useRef<Field | null>(null);
  const busy = useRef(false);
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState<Dir>('forward');
  const [sending, setSending] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [copied, setCopied] = useState('');
  const [source, setSource] = useState('direct');

  const go = (to: number, focus: Field | null) => {
    if (to !== at.current) setDir(to < at.current ? 'back' : 'forward');
    at.current = to;
    focusOn.current = focus;
    setStep(to);
  };

  const update = (name: Field, value: string) => {
    latest.current = { ...latest.current, [name]: value };
    setValues(latest.current);
    saveDraft(DRAFT, latest.current);
    setErrors((was) => {
      if (!was[name]) return was;
      const now = { ...was };
      delete now[name];
      return now;
    });
  };

  const next = () => {
    const i = at.current;
    const found = check(latest.current, i);
    const first = STEPS[i].find((f) => found[f]);
    /* what the endpoint refused on another step stays there until that field changes */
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

  const onJob = (e: ChangeEvent<HTMLInputElement>) => {
    update('job', e.target.value);
    if (autoNext.current) return;
    autoNext.current = window.setTimeout(() => {
      autoNext.current = 0;
      if (at.current === 0) next();
    }, 280);
  };

  /* Enter in a field of an earlier step moves on: left to the browser, it presses the hidden send button and sends half an enquiry */
  const onKeyDown = (e: KeyboardEvent<HTMLFormElement>) => {
    if (e.key !== 'Enter' || e.nativeEvent.isComposing || at.current === LAST || !(e.target instanceof HTMLInputElement)) return;
    e.preventDefault();
    next();
  };

  /* opens the step of the first field that is wrong and puts the focus on it; false when none is */
  const show = (found: Errors): boolean => {
    const i = STEPS.findIndex((fields) => fields.some((f) => found[f]));
    if (i < 0) return false;
    setOutcome(null);
    go(i, STEPS[i].find((f) => found[f]) ?? null);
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
    const result = await send('quote', { ...v, source, [HONEYPOT]: trap.current?.value ?? '' });
    busy.current = false;
    setSending(false);

    if (result.kind === 'validation') {
      const refused: Errors = {};
      for (const f of STEPS.flat()) if (result.fields[f]) refused[f] = result.fields[f];
      if (show(refused)) return;
    }
    /* a refusal that names no field of the form is not the visitor's to correct */
    const end: Outcome = result.kind === 'validation' ? { kind: 'server' } : result;
    if (end.kind === 'sent') {
      track('lead', { source, job: v.job });
      clearDraft(DRAFT);
      latest.current = EMPTY;
      setValues(EMPTY);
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

  /* back to the step the enquiry was sent from, with everything still in it */
  const edit = () => {
    setOutcome(null);
    focusOn.current = STEPS[at.current][0];
  };

  const again = () => {
    setErrors({});
    setOutcome(null);
    setDir('forward');
    at.current = 0;
    focusOn.current = 'job';
    setStep(0);
  };

  useEffect(() => {
    setSource(readLeadSource());
    const asked = new URLSearchParams(location.search).get('job');
    const job = asked && (JOBS as readonly string[]).includes(asked) ? asked : null;
    const draft = readDraft(DRAFT, EMPTY) ?? EMPTY;
    const start = job ? { ...draft, job } : draft;
    if (start !== EMPTY) {
      latest.current = start;
      setValues(start);
      at.current = job ? 1 : resume(start);
      setStep(at.current);
    }
    /* the job named in the link counts once: it goes into the draft and leaves the address, so a refresh does not put it
       back over a choice made since */
    if (job) {
      saveDraft(DRAFT, start);
      const here = new URL(location.href);
      here.searchParams.delete('job');
      history.replaceState(history.state, '', here);
    }
    /* a page that comes back from the back-forward cache still shows what it held when the visitor left it; the draft
       may have been sent or changed on another page since */
    const onShow = (e: PageTransitionEvent) => {
      if (!e.persisted || busy.current) return;
      const now = readDraft(DRAFT, EMPTY) ?? EMPTY;
      if (JSON.stringify(now) === JSON.stringify(latest.current)) return;
      latest.current = now;
      setValues(now);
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

  useEffect(() => {
    const name = focusOn.current;
    if (!name) return;
    focusOn.current = null;
    const f = form.current;
    const el = name === 'job'
      ? f?.querySelector('input[name="job"]:checked') ?? f?.querySelector('input[name="job"]')
      : f?.elements.namedItem(name);
    if (el instanceof HTMLElement) el.focus({ preventScroll: true });
  });

  const field = (name: Field) => ({ name, value: values[name], error: errors[name], onChange: update });
  const failed = outcome !== null && outcome.kind !== 'sent' && outcome.kind !== 'unconfigured';
  const state = sending ? 'sending' : outcome === null ? 'idle' : failed ? 'error' : outcome.kind;
  const body = enquiry(values, source);
  const call = <a href="tel:+35020047974" data-cta="form-call">+350 200 47974</a>;

  return (
    <form className="qf" id="quoteForm" noValidate ref={form} data-state={state} onKeyDown={onKeyDown} onSubmit={onSubmit}>
      {/* the trap of lib/send.ts: no person sees it or reaches it, so only a bot fills it */}
      <div className="qf-trap" aria-hidden="true">
        <label htmlFor="qf-subject">Subject</label>
        <input id="qf-subject" name={HONEYPOT} type="text" tabIndex={-1} autoComplete="off" ref={trap} />
      </div>
      <p className="sr-only" role="status">{sending ? 'Sending your enquiry.' : ''}</p>
      {outcome === null ? (
        <>
          <div className="qf-barra" aria-hidden="true">
            {STEPS.map((_, i) => <span key={i} className="qf-barra-s" data-feito={i <= step || undefined} />)}
          </div>
          <p className="qf-conta" id="stepCount" role="status">
            {"Step "}
            <b key={step}>{step + 1}</b>
            {` of ${STEPS.length}`}
          </p>
          <div className="qf-palco" data-dir={dir}>
            <div className="qf-passo" key={step}>
              {step === 0 && (
                <fieldset>
                  <legend id="qf-l-job">What kind of project is it?</legend>
                  <div
                    className="opts"
                    role="radiogroup"
                    aria-labelledby="qf-l-job"
                    aria-required="true"
                    aria-invalid={errors.job ? true : undefined}
                    aria-describedby={errors.job ? 'qf-e-job' : undefined}
                  >
                    {JOBS.map((job) => (
                      <label key={job} className="qf-campo">
                        <input type="radio" name="job" value={job} checked={values.job === job} onChange={onJob} />
                        <span>
                          {job}
                          <i className="opt-dot" aria-hidden="true" />
                        </span>
                      </label>
                    ))}
                  </div>
                  <p className="qf-err" id="qf-e-job" role="alert">{errors.job}</p>
                </fieldset>
              )}
              {step === 1 && (
                <fieldset>
                  <legend>Tell us about the project</legend>
                  <div className="qf-campos">
                    <TextField {...field('place')} label="Location in Gibraltar" autoComplete="street-address" placeholder="Street or area" maxLength={200} />
                    <TextField {...field('details')} label="What does the work involve?" placeholder="A few lines are enough" rows={3} maxLength={4000} />
                  </div>
                </fieldset>
              )}
              {step === 2 && (
                <fieldset>
                  <legend>How can we reach you?</legend>
                  <div className="qf-campos">
                    <TextField {...field('name')} label="Name" autoComplete="name" placeholder="Your name" maxLength={100} />
                    <TextField {...field('phone')} label="Phone" type="tel" autoComplete="tel" placeholder="Your phone number" maxLength={30} />
                    <TextField {...field('email')} label="Email" hint="(optional)" type="email" autoComplete="email" placeholder="Only if you prefer a reply by email" maxLength={254} />
                  </div>
                </fieldset>
              )}
            </div>
          </div>
          <div className="qf-nav">
            <button type="button" className="back" id="stepBack" hidden={step === 0} onClick={back}>
              <span className="arw" aria-hidden="true">←</span>{" "}
              Back
            </button>
            <button type="button" className="pill qf-go" id="stepNext" hidden={step === LAST} onClick={next}>
              Continue{" "}
              <span className="arw" aria-hidden="true">→</span>
            </button>
            <button type="submit" className="pill qf-go" id="stepSend" hidden={step !== LAST} data-cta="form-send" aria-busy={sending || undefined} aria-disabled={sending || undefined}>
              {sending ? 'Sending…' : (
                <>
                  Send enquiry{" "}
                  <span className="arw" aria-hidden="true">→</span>
                </>
              )}
            </button>
          </div>
          {step === LAST && (
            <p className="qf-legal">
              We use your details only to deal with your enquiry, as our <a href="privacy.html" target="_blank" rel="noopener">privacy policy<span className="sr-only"> (opens in a new tab)</span></a> explains.
            </p>
          )}
        </>
      ) : outcome.kind === 'sent' ? (
        <div className="qf-ok" id="formDone" role="status">
          <div className="qf-ok-selo">
            <svg viewBox="0 0 64 64" role="img" aria-label="ProSeal">
              <rect className="qf-ok-aro" x=".75" y=".75" width="62.5" height="62.5" rx="14" />
              <path className="qf-ok-p-l" transform="translate(11.25 51.2) scale(0.02579)" d={LETTERS[0]} />
            </svg>
            <span className="qf-ok-visto" aria-hidden="true">
              <svg viewBox="0 0 24 24"><path d="M6.5 12.5l3.5 3.5 7.5-8" /></svg>
            </span>
          </div>
          <p className="qf-ok-t" tabIndex={-1} ref={okTitle}>Thank you. Your enquiry has been sent.</p>
          <p className="qf-ok-p">We have received it and will be in touch. Your reference is {outcome.ref}.</p>
          <button type="button" className="qf-ok-again" onClick={again}>Send another enquiry</button>
        </div>
      ) : (
        <div className="qf-ok" id="formDone" role={failed ? 'alert' : 'status'}>
          <p className="qf-ok-t" tabIndex={-1} ref={okTitle}>{failed ? 'Your enquiry was not sent.' : 'Please send your enquiry by email.'}</p>
          {failed
            ? <p className="qf-ok-p">{reason(outcome)} Nothing you typed is lost: try again, send the message below by email, or call us on {call}.</p>
            : <p className="qf-ok-p">This form cannot send online at the moment. Your message is below, addressed to info@prosealconstruction.com: open it in your email app or copy it, or call us on {call}.</p>}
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
            <a className={failed ? 'pill qf-ok-quiet' : 'pill qf-go'} href={mailto(values.job, body)} data-cta="form-open-email">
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
