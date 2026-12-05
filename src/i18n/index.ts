import type { Lang } from '@/domain/types';
import { bn } from './bn';
import { en } from './en';

export type Key = keyof typeof en;
/** A complete translation: the compiler rejects a language that misses any key. */
export type Dictionary = Record<Key, string>;

const DICTIONARIES: Record<Lang, Dictionary> = { en, bn };

/** Look up a UI string and fill `{placeholders}`. Numbers should be pre-formatted by the caller. */
export function translate(lang: Lang, key: Key, vars?: Record<string, string | number>): string {
  let text = DICTIONARIES[lang][key];
  if (vars) for (const [name, value] of Object.entries(vars)) text = text.replaceAll(`{${name}}`, String(value));
  return text;
}
