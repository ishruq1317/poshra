/**
 * Smart Paste: turn a free-form customer chat message into a structured order draft.
 *
 * Deterministic by design. A seller has to trust the result with real money, so every field is
 * traceable to a span of the original message (shown highlighted in the UI) and anything the
 * parser guessed is listed in `unsure`. Runs fully on-device: the message never leaves the browser.
 *
 * Pipeline: phones -> split into lines/segments -> classify each segment
 * (labelled? catalogue item? address? name? chat?) -> resolve district + courier zone.
 */
import type { Product, Zone } from '@/domain/types';
import { isGeoToken, resolveGeo } from './geo';
import {
  ADDRESS_WORDS,
  CHAT_WORDS,
  INLINE_LABELS,
  INTRO_WORDS,
  LABELS,
  NAME_WORDS,
  NOT_QTY_AFTER,
  NOT_QTY_BEFORE,
  NUMBER_SETS,
  PAY_WORDS,
  QTY_LABELS,
  SIZE_WORDS,
  UNIT_WORDS,
  KG_WORDS,
  type Label,
} from './lexicon';
import { normalize, phraseKey, PhraseIndex, tokenize, type Token } from './text';

export type SpanKind = 'name' | 'phone' | 'address' | 'item';
export interface Span {
  start: number;
  end: number;
  kind: SpanKind;
}
export type Field = 'name' | 'phone' | 'address' | 'district' | 'items';

export interface ParsedLine {
  productId: string | null;
  name: string;
  qty: number;
  price: number;
  cost: number;
}

export interface ParsedOrder {
  customerName: string;
  phone: string;
  address: string;
  district: string;
  area: string;
  zone: Zone | null;
  /** The place name fits several districts: each one, so the seller can pick on the map. Empty otherwise. */
  placeChoices: { district: string; area: string }[];
  lines: ParsedLine[];
  note: string;
  /** Where each field was found in the original message. Sorted, non-overlapping. */
  spans: Span[];
  /** Fields that are missing or guessed; the seller should look at these first. */
  unsure: Field[];
}

// ── phones ───────────────────────────────────────────────────────────────────

// Bangladeshi mobile: 01[3-9] + 8 digits, optionally +88 / 88 prefixed, with spaces or dashes inside.
const PHONE_RE = /(?<!\d)(?:\+?88[\s-]?)?0?1[3-9](?:[\s-]?\d){8}(?!\d)/g;

export function findPhones(norm: string): { start: number; end: number; value: string }[] {
  return [...norm.matchAll(PHONE_RE)].map((m) => {
    const digits = m[0].replace(/\D/g, '');
    return { start: m.index, end: m.index + m[0].length, value: '0' + digits.slice(-10) };
  });
}

// ── catalogue matching ───────────────────────────────────────────────────────

interface Catalogue {
  phrases: PhraseIndex<Product>;
  /** Single distinctive words -> the products that use them. */
  owners: Map<string, Set<Product>>;
}

function indexCatalogue(products: readonly Product[]): Catalogue {
  const phrases = new PhraseIndex<Product>();
  const owners = new Map<string, Set<Product>>();
  for (const p of products) {
    for (const label of [p.name, ...p.aliases]) {
      phrases.add(label, p);
      for (const t of tokenize(normalize(label))) {
        if (t.numeric || t.text.length < 4) continue; // "red", "লাল" are too generic to identify a product alone
        const key = phraseKey(t.text);
        const set = owners.get(key);
        if (set) set.add(p);
        else owners.set(key, new Set([p]));
      }
    }
  }
  return { phrases, owners };
}

interface ItemHit {
  /** null = several products share the matched word. */
  product: Product | null;
  from: number;
  to: number;
  /** Matched a full product name or alias, not just one distinctive word. */
  phrase: boolean;
}

const isAddressy = (tokens: readonly Token[], i: number) => ADDRESS_WORDS.has(tokens[i]!) || isGeoToken(tokens, i);
const isNumberWord = (t: Token) => NUMBER_SETS.some(([, set]) => set.has(t));

/** Words that can never identify a product on their own, even if a product name contains them. */
const isGeneric = (tokens: readonly Token[], i: number) =>
  isAddressy(tokens, i) || CHAT_WORDS.has(tokens[i]!) || UNIT_WORDS.has(tokens[i]!) || isNumberWord(tokens[i]!);

function findItems(tokens: readonly Token[], cat: Catalogue): ItemHit[] {
  const hits: ItemHit[] = [];
  for (let i = 0; i < tokens.length; ) {
    const phrase = cat.phrases.matchAt(tokens, i);
    if (phrase) {
      hits.push({ product: phrase.values.length === 1 ? phrase.values[0]! : null, from: i, to: i + phrase.len, phrase: true });
      i += phrase.len;
      continue;
    }
    const owners = isGeneric(tokens, i) ? undefined : tokens[i]!.keys.map((k) => cat.owners.get(k)).find(Boolean);
    if (owners) hits.push({ product: owners.size === 1 ? [...owners][0]! : null, from: i, to: i + 1, phrase: false });
    i++;
  }
  // "cotton kurti": a lone word right beside a full match describes that same item, not a second one.
  const beside = (a: ItemHit, b: ItemHit) => a.from - b.to <= 1 && b.from - a.to <= 1;
  const kept = hits.filter((h) => h.phrase || !hits.some((o) => o.phrase && beside(h, o)));
  // "jamdani saree": "jamdani" pins the product, the shared word "saree" adds nothing.
  const resolved = kept.filter((h) => h.product);
  if (!resolved.length) return kept.slice(0, 1);
  const merged: ItemHit[] = [];
  for (const h of resolved) {
    const last = merged[merged.length - 1];
    if (last && last.product === h.product) last.to = h.to;
    else merged.push({ ...h });
  }
  return merged;
}

// ── quantities ───────────────────────────────────────────────────────────────

interface Qty {
  n: number;
  /** Index of the last token of the quantity expression ("2 ta" -> index of "ta"). */
  end: number;
  /** Stated with a counting word, "x", or a "quantity:" label; not just a bare number. */
  explicit: boolean;
}

/** Quantity mentioned in tokens[from, to), preferring explicit counts ("2 ta", "x3", "duita") over bare numbers. */
function findQty(tokens: readonly Token[], from: number, to: number): Qty | null {
  let weak: Qty | null = null;
  for (let j = Math.max(from, 0); j < to; j++) {
    const tok = tokens[j]!;
    const prev = tokens[j - 1];
    const next = tokens[j + 1];
    if (!tok.numeric) {
      const word = NUMBER_SETS.find(([, set]) => set.has(tok));
      if (word) return { n: word[0], end: j, explicit: true };
      continue;
    }
    const glued = next?.numeric && next.start === tok.end + 1;
    // "2.5 kg", "0.5 কেজি": the tokenizer splits a decimal in two; a weight word after it makes it a weight.
    // shortcut: assumes the glue character is a decimal point, since only a weight word follows; "2/5 kg" would misread.
    const after = tokens[j + 2];
    if (glued && after && KG_WORDS.has(after) && !(prev?.numeric && tok.start === prev.end + 1)) {
      return { n: Number(`${tok.text}.${next.text}`), end: j + 2, explicit: true };
    }
    const n = Number(tok.text);
    if (n < 1 || n > 999) continue;
    // "10:30", "12/5": a number glued to another number is a time or a date, not a count.
    if ((prev?.numeric && tok.start === prev.end + 1) || glued) continue;
    if (next && UNIT_WORDS.has(next)) return { n, end: j + 1, explicit: true };
    if (prev && (prev.text === 'x' || QTY_LABELS.has(prev))) return { n, end: j, explicit: true };
    if ((next && NOT_QTY_AFTER.has(next)) || (prev && NOT_QTY_BEFORE.has(prev))) continue;
    // "Mirpur 12", "Road 5", "Sector 7": a number right after a place or address word belongs to the address.
    if (prev && tok.start - prev.end <= 3 && isAddressy(tokens, j - 1)) continue;
    if (n <= 20) weak ??= { n, end: j, explicit: false };
  }
  return weak;
}

// ── segments ─────────────────────────────────────────────────────────────────

interface Segment {
  start: number;
  end: number;
  tokens: Token[];
  label: Label | null;
  /** The segment is a whole line on its own (not one part of a longer line). */
  solo: boolean;
}

const LABEL_PUNCT = /^\s*(?:[:=\-–—]|ঃ)/; // colon, equals, dashes, Bangla visarga
const STICKY: ReadonlySet<Label> = new Set(['address', 'item', 'note']);
// A full stop after one of these is an abbreviation ("Md. Rahim", "Rd. 5"), not the end of a sentence.
const ABBREVIATIONS = new Set('md mr mrs ms mst dr rd no st eng engr prof vill po ps dist tk মো ডা মোছা'.split(' '));
const SEPARATOR = /[,;|।]|[.!]+(?=\s)|\s[—–]\s/g;

function isSeparator(line: string, m: RegExpMatchArray): boolean {
  if (!/^[.!]/.test(m[0])) return true;
  const words = tokenize(line.slice(0, m.index));
  const last = words[words.length - 1];
  if (!last || last.numeric || last.end !== m.index) return true;
  if (ABBREVIATIONS.has(last.text)) return false;
  // A single letter is usually an initial ("A. Rahman", "H. 12") unless it is a size: "size L. Anika ...".
  if (last.text.length === 1) return words.length > 1 && SIZE_WORDS.has(words[words.length - 2]!);
  return true;
}

/** "Name: Rafi", "ঠিকানাঃ ...", "delivery address - ..." -> the label and where its value starts. */
function readLabel(tokens: readonly Token[], text: string, offset: number): { label: Label; valueStart: number } | null {
  for (let i = 0; i < Math.min(2, tokens.length); i++) {
    const tok = tokens[i]!;
    if (i === 1 && !CHAT_WORDS.has(tokens[0]!)) break;
    const found = LABELS.find(([, set]) => set.has(tok));
    if (!found) continue;
    const punct = LABEL_PUNCT.exec(text.slice(tok.end - offset));
    // "order" and "note" are also ordinary chat words, so they need "order:" to count as a label.
    if (!punct && (found[0] === 'item' || found[0] === 'note')) return null;
    return { label: found[0], valueStart: tok.end + (punct ? punct[0].length : 0) };
  }
  return null;
}

function splitSegments(masked: string): Segment[] {
  const out: Segment[] = [];
  let lineStart = 0;
  for (const line of masked.split('\n')) {
    const parts: { start: number; end: number }[] = [];
    let partStart = 0;
    for (const m of line.matchAll(SEPARATOR)) {
      if (!isSeparator(line, m)) continue;
      parts.push({ start: lineStart + partStart, end: lineStart + m.index });
      partStart = m.index + m[0].length;
    }
    parts.push({ start: lineStart + partStart, end: lineStart + line.length });

    // Unpunctuated forms: "নাম তাসলিমা ঠিকানা কুমিল্লা ফোন ০১৯..." -> cut in front of each field label.
    const pieces = parts.flatMap((part) => {
      const tokens = tokenize(masked.slice(part.start, part.end), part.start);
      const starts = tokens.filter((t, i) => i > 0 && INLINE_LABELS.has(t)).map((t) => t.start);
      const bounds = [part.start, ...starts, part.end];
      return bounds.slice(0, -1).map((start, i) => ({ start, end: bounds[i + 1]! }));
    });

    let sticky: Label | null = null;
    const lineSegments: Segment[] = [];
    for (const piece of pieces) {
      const text = masked.slice(piece.start, piece.end);
      const all = tokenize(text, piece.start);
      const labelled = readLabel(all, text, piece.start);
      // A phone label only tells us to skip the label word; the rest of the segment is classified normally.
      const label = labelled ? (labelled.label === 'phone' ? null : labelled.label) : sticky;
      if (labelled) sticky = STICKY.has(labelled.label) ? labelled.label : null;
      const start = labelled?.valueStart ?? piece.start;
      const tokens = all.filter((t) => t.start >= start);
      if (tokens.length) lineSegments.push({ start, end: piece.end, tokens, label, solo: false });
    }
    if (lineSegments.length === 1 && pieces.length === 1) lineSegments[0]!.solo = true;
    out.push(...lineSegments);
    lineStart += line.length + 1;
  }
  return out;
}

// ── helpers ──────────────────────────────────────────────────────────────────

/** Shrink a range so it starts and ends on a letter or digit. */
function tighten(raw: string, start: number, end: number): { start: number; end: number } {
  const edge = /[\p{L}\p{M}\p{N}]/u;
  while (start < end && !edge.test(raw[start]!) && raw[start] !== '#') start++;
  while (end > start && !edge.test(raw[end - 1]!) && raw[end - 1] !== ')') end--;
  return { start, end };
}

const titleCase = (s: string) => (/^[a-z .'-]+$/.test(s) ? s.replace(/\b[a-z]/g, (c) => c.toUpperCase()) : s);

interface NameGuess {
  text: string;
  /** 3 = labelled, 2 = contains a known name word, 1 = only looks like a name. */
  rank: number;
  start: number;
  end: number;
}

// ── main ─────────────────────────────────────────────────────────────────────

export function parseOrder(raw: string, catalog: readonly Product[]): ParsedOrder {
  const norm = normalize(raw);
  const phones = findPhones(norm);
  // Blank the phone digits so they are not mistaken for house numbers or quantities.
  let masked = norm;
  for (const p of phones) masked = masked.slice(0, p.start) + ' '.repeat(p.end - p.start) + masked.slice(p.end);
  // "ঢাকার বাইরে ডেলিভারি চার্জ কত?" asks about a fee; it does not say the parcel goes to Dhaka.
  masked = masked.replace(/outside\s+(of\s+)?dhaka|dhaka(r|\s+er)?\s+baire|ঢাকার\s+বাইরে/g, (m) => ' '.repeat(m.length));

  const cat = indexCatalogue(catalog);
  const spans: Span[] = phones.map((p) => ({ ...tighten(raw, p.start, p.end), kind: 'phone' as const }));
  const lines: ParsedLine[] = [];
  /** Lines whose quantity was assumed to be 1; a later "2 ta lagbe" may still fill them in. */
  const assumedQty = new Set<ParsedLine>();
  const addressParts: { start: number; end: number; tokens: Token[] }[] = [];
  const itemTokens: Token[] = [];
  const notes: string[] = [];
  const names: NameGuess[] = [];

  const offerName = (tokens: readonly Token[], rank: number) => {
    const first = tokens[0];
    const last = tokens[tokens.length - 1];
    if (first && last) names.push({ text: raw.slice(first.start, last.end), rank, start: first.start, end: last.end });
  };
  /** Written the way people write names: Capitalised Latin words, or Bangla script. */
  const looksProper = (t: Token) => {
    const ch = raw[t.start]!;
    return /\p{Script=Bengali}/u.test(ch) || ch !== ch.toLowerCase();
  };
  /**
   * "Rafi Ahmed Dhanmondi 27", "Hafsa Akter churi 6 set": a name sitting in front of the address
   * or the item. Returns how many of `lead`'s tokens the name used (0 = no name found).
   */
  const peelName = (lead: readonly Token[]): number => {
    let i = 0;
    while (i < lead.length && CHAT_WORDS.has(lead[i]!) && !NAME_WORDS.has(lead[i]!)) i++;
    const from = i;
    while (i < lead.length && i - from < 4 && !lead[i]!.numeric && NAME_WORDS.has(lead[i]!)) i++;
    if (i > from) {
      // A known name word starts the name; whatever follows it before the address is the rest of it ("Tania Tabassum").
      const wholeLead = lead.length - from <= 4 && lead.slice(i).every((t) => !t.numeric && !CHAT_WORDS.has(t));
      const end = wholeLead ? lead.length : i;
      offerName(lead.slice(from, end), 2);
      return end;
    }
    const rest = lead.slice(from);
    if (rest.length && rest.length <= 3 && rest.every((t) => !t.numeric && !CHAT_WORDS.has(t) && looksProper(t)) && !names.length) {
      offerName(rest, 1);
      return lead.length;
    }
    return 0;
  };
  const textOf = (s: { start: number; end: number }) => {
    const t = tighten(raw, s.start, s.end);
    return raw.slice(t.start, t.end);
  };
  const addSpan = (kind: SpanKind, start: number, end: number) => spans.push({ ...tighten(raw, start, end), kind });
  /** Tokens before the first piece of evidence may hold "<name> <address>": file each part. Returns where the rest starts. */
  const fileLead = (seg: Segment, lead: readonly Token[]): number => {
    const firstAddressy = lead.findIndex((_, i) => isAddressy(lead, i));
    const used = peelName(firstAddressy < 0 ? lead : lead.slice(0, firstAddressy));
    if (firstAddressy < 0) return used ? (lead[used - 1]?.end ?? seg.start) : seg.start;
    const from = Math.min(used, firstAddressy);
    // The address runs to the last place/address word, plus a number glued to it ("Mirpur 12").
    let last = firstAddressy;
    const counted = (i: number) => lead[i + 1] !== undefined && UNIT_WORDS.has(lead[i + 1]!); // "Dhaka 2 ta kurti": that 2 is a quantity
    for (let i = firstAddressy; i < lead.length; i++) if (isAddressy(lead, i) || (lead[i]!.numeric && i - 1 === last && !counted(i))) last = i;
    addressParts.push({ start: lead[from]!.start, end: lead[last]!.end, tokens: lead.slice(from, last + 1) });
    return lead[last]!.end;
  };

  for (const seg of splitSegments(masked)) {
    const { tokens } = seg;
    if (seg.label === 'name') {
      offerName(tokens.filter((t) => !CHAT_WORDS.has(t) || NAME_WORDS.has(t)), 3);
      continue;
    }
    if (seg.label === 'note') {
      notes.push(textOf(seg));
      continue;
    }

    // 1. Something from the seller's own catalogue? (A full product name ends an address label's reach.)
    const hits = findItems(tokens, cat);
    if (hits.length && (seg.label !== 'address' || hits.some((h) => h.phrase))) {
      const itemStart = fileLead(seg, tokens.slice(0, hits[0]!.from));
      // Customers put the count either before every item ("2ta kurti, 1ta orna") or after it.
      const countFirst = findQty(tokens, hits[0]!.from - 4, hits[0]!.from) !== null;
      hits.forEach((hit, k) => {
        itemTokens.push(...tokens.slice(hit.from, hit.to));
        const before = findQty(tokens, Math.max(hits[k - 1]?.to ?? 0, hit.from - 4), hit.from);
        const after = findQty(tokens, hit.to, hits[k + 1]?.from ?? tokens.length);
        const qty = countFirst ? (before ?? (k === hits.length - 1 ? after : null)) : (after ?? (k === 0 ? before : null));
        const line: ParsedLine = hit.product
          ? { productId: hit.product.id, name: hit.product.name, qty: qty?.n ?? 1, price: hit.product.price, cost: hit.product.cost }
          : { productId: null, name: textOf({ start: itemStart, end: seg.end }), qty: qty?.n ?? 1, price: 0, cost: 0 };
        lines.push(line);
        if (!qty) assumedQty.add(line);
      });
      addSpan('item', itemStart, seg.end);
      continue;
    }
    if (seg.label === 'address') {
      if (tokens.some((t) => !CHAT_WORDS.has(t))) addressParts.push(seg);
      continue;
    }
    if (seg.label === 'item') {
      lines.push({ productId: null, name: textOf(seg), qty: findQty(tokens, 0, tokens.length)?.n ?? 1, price: 0, cost: 0 });
      addSpan('item', seg.start, seg.end);
      continue;
    }

    // 2. A count on its own ("২টাই লাগবে", "Quantity: 2", "4 ta lagbe") completes the item named just before.
    const qty = findQty(tokens, 0, tokens.length);
    const afterQty = qty ? tokens[qty.end + 1] : undefined;
    const pending = lines.findLast((l) => assumedQty.has(l));
    if (qty?.explicit && pending && (!afterQty || CHAT_WORDS.has(afterQty))) {
      pending.qty = qty.n;
      assumedQty.delete(pending);
      addSpan('item', seg.start, tokens[qty.end]!.end);
      const remark = tokens.slice(qty.end + 1).filter((t) => !CHAT_WORDS.has(t));
      if (remark.length) notes.push(raw.slice(remark[0]!.start, tighten(raw, seg.start, seg.end).end));
      continue;
    }

    // 3. An address? Any postal keyword or known place name, or a "12/3"-style house number.
    const firstAddressy = tokens.findIndex((_, i) => isAddressy(tokens, i));
    if (firstAddressy >= 0 || /\d\s*\/\s*\d|#\s*\d/.test(masked.slice(seg.start, seg.end))) {
      const used = firstAddressy > 0 ? peelName(tokens.slice(0, firstAddressy)) : 0;
      const rest = tokens.slice(Math.min(used, Math.max(firstAddressy, 0)));
      addressParts.push(used ? { start: rest[0]!.start, end: seg.end, tokens: rest } : seg);
      continue;
    }

    // 4. Pure chat ("apu eta nibo") carries no data; payment remarks are worth keeping.
    const words = tokens.filter((t) => !t.numeric);
    const meaningful = words.filter((t) => !CHAT_WORDS.has(t));
    if (tokens.some((t) => PAY_WORDS.has(t))) {
      notes.push(textOf(seg));
      continue;
    }
    if (!meaningful.length) continue;

    // 5. A name? Either it contains a known name word...
    const digitFree = words.length === tokens.length;
    if (digitFree && meaningful.length <= 4 && meaningful.some((t) => NAME_WORDS.has(t))) {
      offerName(meaningful, 2);
      continue;
    }
    // ...or it is 1-3 words with nothing after them, introduced ("ami Sabrina", "this is Maliha"),
    // written like a name ("Farhad."), or alone on its line.
    const lead = words.findIndex((t) => !CHAT_WORDS.has(t));
    const tail = words.slice(lead);
    const introduced = words.slice(0, lead).some((t) => INTRO_WORDS.has(t));
    if (digitFree && !names.length && tail.length <= 3 && tail.length === meaningful.length && tail.some((t) => t.text.length >= 3)) {
      if (seg.solo || introduced || tail.every(looksProper)) {
        offerName(tail, 1);
        continue;
      }
    }

    // 6. "3ta shirt" with nothing matching in the catalogue is still an order line.
    if (qty?.explicit) {
      lines.push({ productId: null, name: textOf(seg), qty: qty.n, price: 0, cost: 0 });
      addSpan('item', seg.start, seg.end);
      continue;
    }
    notes.push(textOf(seg));
  }

  // Resolve the district from the address; if the address has no place name, look at everything else.
  let geo = resolveGeo(addressParts.flatMap((s) => s.tokens));
  if (!geo.district) {
    const taken = new Set(itemTokens.map((t) => t.start));
    geo = resolveGeo(tokenize(masked).filter((t) => !taken.has(t.start)));
  }

  // Best-ranked name wins; on a tie, the earliest.
  const name = names.reduce<NameGuess | null>((best, n) => (!best || n.rank > best.rank ? n : best), null);
  if (name) spans.push({ start: name.start, end: name.end, kind: 'name' });
  for (const part of addressParts) addSpan('address', part.start, part.end);

  const address = addressParts.map(textOf).filter(Boolean).join(', ');
  const unsure: Field[] = [];
  if (!name || name.rank === 1) unsure.push('name');
  if (!phones.length) unsure.push('phone');
  if (!address) unsure.push('address');
  if (!geo.district || geo.ambiguous) unsure.push('district');
  if (!lines.length || lines.some((l) => !l.productId)) unsure.push('items');

  return {
    customerName: name ? titleCase(name.text.replace(/\s+/g, ' ')) : '',
    phone: phones[0]?.value ?? '',
    address,
    district: geo.district,
    area: geo.area,
    zone: geo.zone,
    placeChoices: geo.choices,
    lines,
    note: [...notes, ...phones.slice(1).map((p) => p.value)].filter(Boolean).join(' · '),
    spans: tidySpans(raw, spans),
    unsure,
  };
}

/** Sort, drop overlaps, and join neighbours of one kind that only punctuation separates ("House 23, Banasree, Dhaka"). */
function tidySpans(raw: string, spans: Span[]): Span[] {
  const sorted = spans.filter((s) => s.end > s.start).sort((a, b) => a.start - b.start || b.end - a.end);
  const out: Span[] = [];
  for (const s of sorted) {
    const last = out[out.length - 1];
    if (last && s.start < last.end) continue;
    if (last && last.kind === s.kind && /^[ ,;.|।-]*$/.test(raw.slice(last.end, s.start))) last.end = s.end;
    else out.push({ ...s });
  }
  return out;
}
