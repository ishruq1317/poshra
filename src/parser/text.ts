/**
 * Text primitives shared by the Smart Paste parsers.
 *
 * Customers write in English, Bangla and "Banglish" (Bangla typed in Latin letters with
 * free-form spelling), so every comparison goes through a spelling-tolerant key:
 *   - Latin words -> a phonetic skeleton ("Bonosree", "Banasri", "banashree" all -> "banasri")
 *   - Bangla words -> a folded form that ignores the usual typing variations (ী/ি, ণ/ন, ঁ ...)
 */

const BN_DIGITS = '০১২৩৪৫৬৭৮৯';

/**
 * Lower-case and map Bangla digits to ASCII **without changing string length**, so every
 * offset found in the normalised text points at the same character of the original.
 */
export function normalize(raw: string): string {
  let out = '';
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i]!;
    const digit = BN_DIGITS.indexOf(ch);
    if (digit >= 0) out += String(digit);
    else if (ch === '\r' || ch === '\t' || ch === ' ') out += ' ';
    else {
      const low = ch.toLowerCase();
      out += low.length === 1 ? low : ch;
    }
  }
  return out;
}

/** Phonetic skeleton of a lower-case Latin word. Deliberately lossy; only compared with itself. */
export function skeleton(word: string): string {
  return word
    .replace(/[^a-z]/g, '')
    .replace(/ph/g, 'f')
    .replace(/([bcdgjkpstz])h/g, '$1') // aspirates: dh->d, sh->s, kh->k ...
    .replace(/v/g, 'b')
    .replace(/z/g, 'j')
    .replace(/oo/g, 'u')
    .replace(/ee/g, 'i')
    .replace(/[ao]+/g, 'a')
    .replace(/[eiy]+/g, 'i')
    .replace(/(.)\1+/g, '$1');
}

/** Canonical form of a Bangla word: NFC, no zero-width joiners, common spelling variants merged. */
export function fold(word: string): string {
  return word
    .normalize('NFC')
    .replace(/\u200c|\u200d|ঁ/g, '') // ZWNJ, ZWJ, chandrabindu
    .replace(/ী/g, 'ি')
    .replace(/ূ/g, 'ু')
    .replace(/ণ/g, 'ন')
    .replace(/[শষ]/g, 'স');
}

const isLatin = (w: string) => /^[a-z]+$/.test(w);

/** Key under which a dictionary word (place, product, name) is stored. */
export function phraseKey(lower: string): string {
  if (/^\d+$/.test(lower)) return lower;
  if (!isLatin(lower)) return fold(lower);
  // Short words are too easy to confuse phonetically ("bhola" vs "bala"), so they match exactly.
  return lower.length >= 5 ? skeleton(lower) : '=' + lower;
}

// Case endings glued onto nouns: "dhanmondite" (in Dhanmondi), "ঢাকার" (of Dhaka), "kurtita" (the kurti).
const LATIN_SUFFIXES = ['gulo', 'gula', 'te', 'ta', 'ti', 'er', 'e', 'r'];
const BN_SUFFIXES = ['গুলো', 'গুলা', 'তে', 'টা', 'টি', 'ের', 'কে', 'য়', 'ে', 'র', 'ই'].map(fold);

/** Every key a word typed by a customer might be stored under. */
export function keysOf(lower: string): string[] {
  if (/^\d+$/.test(lower)) return [lower];
  const keys = new Set<string>();
  if (isLatin(lower)) {
    const add = (w: string) => {
      keys.add('=' + w);
      if (w.length >= 5) keys.add(skeleton(w));
    };
    add(lower);
    for (const s of LATIN_SUFFIXES) if (lower.endsWith(s) && lower.length - s.length >= 4) add(lower.slice(0, -s.length));
  } else {
    const f = fold(lower);
    keys.add(f);
    for (const s of BN_SUFFIXES) if (f.endsWith(s) && f.length - s.length >= 2) keys.add(f.slice(0, -s.length));
  }
  return [...keys];
}

export interface Token {
  /** Normalised text of the token. */
  text: string;
  /** Offsets into the original message. */
  start: number;
  end: number;
  keys: string[];
  numeric: boolean;
}

// Letters and digits are separate tokens so "2ta" and "mirpur10" split into number + word.
const TOKEN_RE = /\p{N}+|[\p{L}\p{M}\u200c\u200d]+/gu;

export function tokenize(norm: string, offset = 0): Token[] {
  const out: Token[] = [];
  for (const m of norm.matchAll(TOKEN_RE)) {
    const text = m[0];
    const start = offset + m.index;
    out.push({ text, start, end: start + text.length, keys: keysOf(text), numeric: /^\d+$/.test(text) });
  }
  return out;
}

/** Set membership that tolerates spelling variants. */
export class WordSet {
  private keys = new Set<string>();
  constructor(words: readonly string[]) {
    for (const w of words) this.keys.add(phraseKey(normalize(w)));
  }
  has(t: Token): boolean {
    return t.keys.some((k) => this.keys.has(k));
  }
}

/** Multi-word dictionary with longest-match lookup over a token stream. */
export class PhraseIndex<T> {
  private byFirst = new Map<string, { keys: string[]; value: T }[]>();

  add(phrase: string, value: T): void {
    const keys = tokenize(normalize(phrase)).map((t) => phraseKey(t.text));
    const first = keys[0];
    if (!first) return;
    const bucket = this.byFirst.get(first);
    if (bucket) bucket.push({ keys, value });
    else this.byFirst.set(first, [{ keys, value }]);
  }

  /** All values of the longest phrase that starts at `tokens[i]`, or null. */
  matchAt(tokens: readonly Token[], i: number): { len: number; values: T[] } | null {
    const head = tokens[i];
    if (!head) return null;
    let best: { len: number; values: T[] } | null = null;
    for (const key of head.keys) {
      for (const entry of this.byFirst.get(key) ?? []) {
        const len = entry.keys.length;
        if (best && len < best.len) continue;
        const fits = entry.keys.every((k, j) => tokens[i + j]?.keys.includes(k));
        if (!fits) continue;
        if (!best || len > best.len) best = { len, values: [entry.value] };
        else if (!best.values.includes(entry.value)) best.values.push(entry.value);
      }
    }
    return best;
  }
}
