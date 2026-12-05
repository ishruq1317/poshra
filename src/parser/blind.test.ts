import { describe, expect, it } from 'vitest';
import { DEMO_PRODUCTS } from '@/db/demoCatalog';
import { BLIND } from './blind.data';
import { scoreCases } from './evaluate';

/**
 * Blind test set: 50 messages written by an author who never saw the parser, scored after
 * the parser was frozen. The parser is NOT tuned against these failures; this is the
 * honest "messages it has never seen" number that the README and the About page report.
 */
describe('Smart Paste blind test set', () => {
  const { scores, failures } = scoreCases(BLIND, DEMO_PRODUCTS);

  it('reports field accuracy', () => {
    const pct = (n: number) => (n * 100).toFixed(1).padStart(5) + '%';
    console.log(
      `\nSmart Paste accuracy on ${BLIND.length} blind messages (never used for tuning)\n` +
        Object.entries(scores)
          .map(([k, v]) => `  ${k.padEnd(12)} ${pct(v)}`)
          .join('\n'),
    );
    for (const f of failures) {
      console.log(`  ✗ #${f.index} [${f.wrong.join(', ')}] ${JSON.stringify(f.text.slice(0, 90))}`);
      console.log(`      got ${f.got}`);
      console.log(`      want ${f.want}`);
    }
  });

  // Regression floor only, set well below the measured score so the suite never
  // becomes a reason to tune against the blind set.
  it('stays above the regression floor', () => {
    expect(scores.phone).toBeGreaterThanOrEqual(0.9);
    expect(scores['whole order']).toBeGreaterThanOrEqual(0.5);
  });
});
