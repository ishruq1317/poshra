import type { Zone } from '@/domain/types';
import { AREAS, DISTRICT_ALIASES } from './areas';
import geo from './data/geo.json';
import { PhraseIndex, type Token } from './text';

interface Place {
  kind: 'district' | 'upazila' | 'area';
  name: string;
  district: string;
  /** Only hand-curated city areas carry an explicit zone. */
  zone?: Zone;
  /** Short or word-like names ("Ruma", "Tala") only count when their district is also written. */
  needsDistrict?: boolean;
}

export interface District {
  en: string;
  bn: string;
}

export const DISTRICTS: readonly District[] = (geo.districts as [string, string][])
  .map(([en, bn]) => ({ en, bn }))
  .sort((a, b) => a.en.localeCompare(b.en));

// Upazila names that are also everyday words or common first names.
const WORDLIKE = new Set(['madan', 'kalia', 'manda', 'bandar', 'titas', 'nakla', 'kasba', 'bagha']);
const SHORT_OK = new Set(['savar', 'dohar']);

const index = new PhraseIndex<Place>();

for (const [en, bn] of geo.districts as [string, string][]) {
  const place: Place = { kind: 'district', name: en, district: en };
  for (const label of [en, bn, ...(DISTRICT_ALIASES[en] ?? [])]) index.add(label, place);
}
for (const [rawEn, bn, districtIdx] of geo.upazilas as [string, string, number][]) {
  const district = (geo.districts as [string, string][])[districtIdx]![0];
  // "Nesarabad (Swarupkathi)" -> both names; "Barishal Sadar (Kotwali)" -> keep the first only.
  const [en = rawEn, alt] = rawEn.split(/\s*[()]\s*/).filter(Boolean);
  const single = !en.includes(' ');
  const lower = en.toLowerCase();
  const place: Place = {
    kind: 'upazila',
    name: en,
    district,
    needsDistrict: single && !SHORT_OK.has(lower) && (en.length < 6 || WORDLIKE.has(lower)),
  };
  index.add(en, place);
  index.add(bn, place);
  if (alt && alt.toLowerCase() !== 'kotwali') index.add(alt, place);
}
for (const [en, bn, district, zone, ...aliases] of AREAS) {
  const place: Place = { kind: 'area', name: en, district, zone };
  for (const label of [en, bn, ...aliases]) index.add(label, place);
}

/** Courier band for a destination. Dhaka metro is cheapest, its outskirts mid, everything else highest. */
export function zoneFor(district: string, place?: Pick<Place, 'kind' | 'zone'>): Zone {
  if (place?.zone) return place.zone;
  if (district === 'Dhaka') return place?.kind === 'upazila' ? 'sub' : 'inside';
  if (district === 'Gazipur' || district === 'Narayanganj') return 'sub';
  return 'outside';
}

export interface GeoResult {
  district: string;
  area: string;
  zone: Zone | null;
  /** True when the same place name exists in several districts and none was written. */
  ambiguous: boolean;
  /** Tokens that carried geographic meaning, for highlighting. */
  hits: Token[];
  /** When ambiguous: every district that has a place of that name, the pick first, so the seller can choose. */
  choices: { district: string; area: string }[];
}

/** Find the delivery district and neighbourhood mentioned in a token stream. */
export function resolveGeo(tokens: readonly Token[]): GeoResult {
  const found: { places: Place[]; tokens: Token[] }[] = [];
  for (let i = 0; i < tokens.length; ) {
    const m = index.matchAt(tokens, i);
    if (m) {
      found.push({ places: m.values, tokens: tokens.slice(i, i + m.len) });
      i += m.len;
    } else i++;
  }

  const written = new Set(found.flatMap((f) => f.places.filter((p) => p.kind === 'district').map((p) => p.district)));
  const candidates = found.flatMap((f) =>
    f.places.filter((p) => p.kind !== 'district').map((place) => ({ place, tokens: f.tokens })),
  );
  const rank = (p: Place) => (p.kind === 'area' ? 0 : 1); // curated city areas beat same-named upazilas

  let pick: (typeof candidates)[number] | undefined;
  let ambiguous = false;
  let choices: GeoResult['choices'] = [];
  if (written.size) {
    pick = candidates.filter((c) => written.has(c.place.district)).sort((a, b) => rank(a.place) - rank(b.place))[0];
  } else {
    const usable = candidates.filter((c) => !c.place.needsDistrict).sort((a, b) => rank(a.place) - rank(b.place));
    pick = usable[0];
    if (pick && pick.place.kind === 'upazila') {
      const rivals = usable.filter((c) => c.tokens === pick!.tokens);
      ambiguous = new Set(rivals.map((c) => c.place.district)).size > 1;
      if (ambiguous) choices = rivals.map((c) => ({ district: c.place.district, area: c.place.name })).filter((c, i, all) => all.findIndex((x) => x.district === c.district) === i);
    }
  }

  const district = pick?.place.district ?? [...written][0] ?? '';
  if (!district) return { district: '', area: '', zone: null, ambiguous: false, hits: [], choices: [] };

  const hits = found
    .filter((f) => f.places.some((p) => p === pick?.place || (p.kind === 'district' && p.district === district)))
    .flatMap((f) => f.tokens);
  return { district, area: pick?.place.name ?? '', zone: zoneFor(district, pick?.place), ambiguous, hits, choices };
}

/** Does this token belong to any known place name? Used to tell addresses from names. */
export function isGeoToken(tokens: readonly Token[], i: number): boolean {
  return index.matchAt(tokens, i)?.values.some((p) => !p.needsDistrict) ?? false;
}
