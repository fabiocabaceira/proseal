import { useCallback, useEffect, useRef, useState, type ReactNode, type TouchEvent as ReactTouchEvent } from 'react';
import { createPortal } from 'react-dom';
import { pad2 } from '../home/ring';

interface Shot {
  readonly href: string;
  readonly cap: string;
  readonly alt: string;
  readonly thumb: string;
}

const SHOTS = 'a.shot';
const GALLERY = '.sl';

function readShot(a: HTMLAnchorElement): Shot {
  const img = a.querySelector('img');
  const href = a.getAttribute('href') ?? '';
  return {
    href,
    cap: a.dataset.cap ?? '',
    alt: img?.alt ?? '',
    /* a slide its gallery has not loaded yet has no small file to show */
    thumb: img?.getAttribute('src') || href,
  };
}

/* Photographs open full screen: arrows, swipe and keys move through the photographs of the gallery that was opened, Esc or the cross closes.
   A modal dialog keeps the keyboard inside it and the page behind out of reach.
   Pages without such photographs get no viewer at all. It is mounted after hydration, so the server markup stays as is. */
export default function PhotoViewer(): ReactNode {
  const [ready, setReady] = useState(false);
  const [name, setName] = useState('');
  const [shots, setShots] = useState<readonly Shot[]>([]);
  const [at, setAt] = useState(0);
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const thumbs = useRef<(HTMLButtonElement | null)[]>([]);
  const back = useRef<HTMLElement | null>(null);
  const x0 = useRef<number | null>(null);
  const n = shots.length;

  const by = useCallback((d: number) => setAt((i) => (i + d + n) % n), [n]);

  useEffect(() => {
    if (!document.querySelector(SHOTS)) return;
    setReady(true);
    const onClick = (e: MouseEvent) => {
      const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>(SHOTS) : null;
      const gallery = a?.closest<HTMLElement>(GALLERY);
      if (!a || !gallery) return;
      /* a browser that has no modal dialog follows the link to the photograph itself */
      if (typeof dialog.current?.showModal !== 'function') return;
      e.preventDefault();
      const links = [...gallery.querySelectorAll<HTMLAnchorElement>(SHOTS)];
      back.current = a;
      setName(gallery.dataset.name ?? '');
      setShots(links.map(readShot));
      setAt(links.indexOf(a));
      setOpen(true);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  useEffect(() => {
    if (!open) return;
    dialog.current?.showModal();
    closeBtn.current?.focus();
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') by(1);
      else if (e.key === 'ArrowLeft') by(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, by]);

  useEffect(() => {
    if (open) thumbs.current[at]?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }, [open, at]);

  if (!ready) return null;
  const shot: Shot | undefined = shots[at];

  const onTouchStart = (e: ReactTouchEvent) => {
    x0.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e: ReactTouchEvent) => {
    if (x0.current === null) return;
    const dx = e.changedTouches[0].clientX - x0.current;
    x0.current = null;
    if (Math.abs(dx) > 50) by(dx < 0 ? 1 : -1);
  };

  return createPortal(
    <dialog
      className={open ? 'pv on' : 'pv'}
      aria-label="Photograph"
      ref={dialog}
      onClose={() => {
        setOpen(false);
        back.current?.focus();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <figure className="pv-fig">
        <img
          src={shot?.href}
          alt={shot?.alt ?? ''}
          className={shot && loaded === shot.href ? 'in' : undefined}
          onLoad={(e) => setLoaded(e.currentTarget.getAttribute('src') ?? '')}
        />
        <figcaption className="pv-cap">
          <span className="pv-t">
            {name && <b>{name}</b>}
            {shot?.cap}
          </span>
          <span className="pv-n">{shot && `${pad2(at + 1)} / ${pad2(n)}`}</span>
        </figcaption>
      </figure>
      {n > 1 && (
        <div className="pv-thumbs">
          {shots.map((s, i) => (
            <button
              key={s.href}
              type="button"
              aria-label={`Show photograph ${i + 1}`}
              className={i === at ? 'on' : undefined}
              ref={(el) => {
                thumbs.current[i] = el;
              }}
              onClick={() => setAt(i)}
            >
              <img alt="" loading="lazy" src={s.thumb} />
            </button>
          ))}
        </div>
      )}
      <button type="button" className="pv-x" aria-label="Close" ref={closeBtn} onClick={() => dialog.current?.close()}>
        <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" /></svg>
      </button>
      {n > 1 && (
        <>
          <button type="button" className="pv-p" aria-label="Previous photograph" onClick={() => by(-1)}>
            <svg viewBox="0 0 24 24"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
          </button>
          <button type="button" className="pv-nx" aria-label="Next photograph" onClick={() => by(1)}>
            <svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          </button>
        </>
      )}
    </dialog>,
    document.body,
  );
}
