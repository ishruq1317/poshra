import { describe, expect, it } from 'vitest';
import { DEMO_PRODUCTS } from '@/db/demoCatalog';
import { BENCH } from './benchmark.data';
import { parseOrder } from './parseOrder';

const itemsKey = (items: [string | null, number][]) =>
  items
    .map(([id, qty]) => `${id}x${qty}`)
    .sort()
    .join(',');

describe('Smart Paste benchmark', () => {
  const results = BENCH.map((c) => {
    const got = parseOrder(c.text, DEMO_PRODUCTS);
    const ok = {
      name: got.customerName === c.name,
      phone: got.phone === c.phone,
      district: got.district === c.district,
      zone: got.zone === c.zone,
      items: itemsKey(got.lines.map((l) => [l.productId, l.qty])) === itemsKey(c.items),
    };
    return { c, got, ok, all: Object.values(ok).every(Boolean) };
  });
  const rate = (pick: (r: (typeof results)[number]) => boolean) => results.filter(pick).length / results.length;
  const scores = {
    name: rate((r) => r.ok.name),
    phone: rate((r) => r.ok.phone),
    district: rate((r) => r.ok.district),
    zone: rate((r) => r.ok.zone),
    items: rate((r) => r.ok.items),
    'whole order': rate((r) => r.all),
  };

  it('reports field accuracy', () => {
    const pct = (n: number) => (n * 100).toFixed(1).padStart(5) + '%';
    console.log(
      `\nSmart Paste accuracy on ${BENCH.length} author-written messages\n` +
        Object.entries(scores)
          .map(([k, v]) => `  ${k.padEnd(12)} ${pct(v)}`)
          .join('\n'),
    );
    for (const r of results.filter((r) => !r.all)) {
      const wrong = Object.entries(r.ok)
        .filter(([, v]) => !v)
        .map(([k]) => k);
      console.log(`  ✗ [${wrong.join(', ')}] ${JSON.stringify(r.c.text.slice(0, 70))}`);
      console.log(
        `      got name=${JSON.stringify(r.got.customerName)} district=${r.got.district} zone=${r.got.zone} items=${itemsKey(r.got.lines.map((l) => [l.productId, l.qty]))}`,
      );
    }
  });

  // Regression floor: a change that drops below these fails CI. Measured numbers are in the README.
  it('stays above the regression floor', () => {
    expect(scores.phone).toBeGreaterThanOrEqual(0.97);
    expect(scores.district).toBeGreaterThanOrEqual(0.9);
    expect(scores.zone).toBeGreaterThanOrEqual(0.9);
    expect(scores.items).toBeGreaterThanOrEqual(0.85);
    expect(scores.name).toBeGreaterThanOrEqual(0.85);
    expect(scores['whole order']).toBeGreaterThanOrEqual(0.75);
  });
});
