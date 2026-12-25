import { session } from './site';

/* The text typed into a form, kept in the tab's session storage so that a refresh or a visit to another page does not
   lose it. The privacy policy names these two keys' contents: text only, never the CV, cleared once the form is sent. */

export type DraftKey = 'draft:quote' | 'draft:apply';

type Text<T> = { readonly [K in keyof T]: string };

/** the draft over the empty values, or null when there is none; anything that is not text for a known field is left out */
export function readDraft<T extends Text<T>>(key: DraftKey, empty: T): T | null {
  const raw = session.get(key);
  if (!raw) return null;
  let kept: unknown;
  try { kept = JSON.parse(raw); } catch { return null; }
  if (typeof kept !== 'object' || kept === null) return null;
  const values: Record<string, string> = { ...empty };
  for (const [name, value] of Object.entries(kept)) {
    if (name in empty && typeof value === 'string') values[name] = value;
  }
  return values as T;
}

/** a form with nothing in it leaves no draft behind */
export function saveDraft<T extends Text<T>>(key: DraftKey, values: T) {
  if (Object.values(values).some(Boolean)) session.set(key, JSON.stringify(values));
  else session.remove(key);
}

export const clearDraft = (key: DraftKey) => session.remove(key);
