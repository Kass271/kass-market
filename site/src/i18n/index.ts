// The only source of interface text (FR-054). Artifact text comes from the marketplace instead.
import texts from './en.json';

export const LANGUAGE = 'en';
/** British dates, such as 24 December 2026. */
export const DATE_LOCALE = 'en-GB';

type Plural = { one: string; other: string };
type Keys<T> = { [K in keyof T & string]: T[K] extends string | Plural ? K : `${K}.${Keys<T[K]>}` }[keyof T & string];
export type TextKey = Keys<typeof texts>;

const plural = new Intl.PluralRules(LANGUAGE);
function find(key: TextKey, count: unknown): string {
  let entry: unknown = texts;
  for (const part of key.split('.')) entry = (entry as Record<string, unknown>)[part];
  return typeof entry === 'string' ? entry : (entry as Plural)[plural.select(Number(count)) === 'one' ? 'one' : 'other'];
}

/** The text with elements in place of `{name}`, for a link or code inside a sentence. */
export const rich = <T>(key: TextKey, values: Record<string, T>): (string | T)[] =>
  find(key, values.count).split(/\{(\w+)\}/).map((part, i) => (i % 2 ? values[part]! : part)).filter((part) => part !== '');

/** The text for a key. `{name}` is replaced by a value; `count` chooses between singular and plural. */
export const t = (key: TextKey, values: Record<string, string | number> = {}): string => rich(key, values).join('');
