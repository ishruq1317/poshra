import type { Product } from '@/domain/types';
import type { BenchCase } from './benchmark.data';
import { parseOrder } from './parseOrder';

export type ScoreField = 'name' | 'phone' | 'district' | 'zone' | 'items' | 'whole order';

export interface Failure {
  index: number;
  text: string;
  wrong: string[];
  got: string;
  want: string;
}

const itemsKey = (items: readonly (readonly [string | null, number])[]) =>
  items
    .map(([id, qty]) => `${id}x${qty}`)
    .sort()
    .join(',');

/** Run the parser over labelled messages and report per-field exact-match accuracy. Shared by the tests and the in-app "run the benchmark" button. */
export function scoreCases(cases: readonly BenchCase[], catalog: readonly Product[]): { scores: Record<ScoreField, number>; failures: Failure[] } {
  const hits: Record<ScoreField, number> = { name: 0, phone: 0, district: 0, zone: 0, items: 0, 'whole order': 0 };
  const failures: Failure[] = [];
  cases.forEach((c, index) => {
    const got = parseOrder(c.text, catalog);
    const gotItems = itemsKey(got.lines.map((l) => [l.productId, l.qty] as const));
    const ok = {
      name: got.customerName === c.name,
      phone: got.phone === c.phone,
      district: got.district === c.district,
      zone: got.zone === c.zone,
      items: gotItems === itemsKey(c.items),
    };
    const wrong = Object.entries(ok)
      .filter(([, v]) => !v)
      .map(([k]) => k);
    for (const [k, v] of Object.entries(ok)) if (v) hits[k as ScoreField]++;
    if (!wrong.length) hits['whole order']++;
    else
      failures.push({
        index,
        text: c.text,
        wrong,
        got: `name=${JSON.stringify(got.customerName)} phone=${got.phone} district=${got.district} zone=${got.zone} items=${gotItems}`,
        want: `name=${JSON.stringify(c.name)} phone=${c.phone} district=${c.district} zone=${c.zone} items=${itemsKey(c.items)}`,
      });
  });
  const n = cases.length || 1;
  const scores = Object.fromEntries(Object.entries(hits).map(([k, v]) => [k, v / n])) as Record<ScoreField, number>;
  return { scores, failures };
}
