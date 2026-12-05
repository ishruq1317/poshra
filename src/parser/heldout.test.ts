import { describe, expect, it } from 'vitest';
import { DEMO_PRODUCTS } from '@/db/demoCatalog';
import { scoreCases } from './evaluate';
import { HELDOUT } from './heldout.data';

/**
 * Validation set: 50 messages written by a separate author who was not allowed to read the
 * parser. First run scored 70% whole-order; the parser was then tuned once against these
 * failures, so this set is no longer unseen. The unseen number comes from blind.test.ts.
 */
describe('Smart Paste validation set', () => {
  const { scores, failures } = scoreCases(HELDOUT, DEMO_PRODUCTS);

  it('reports field accuracy', () => {
    const pct = (n: number) => (n * 100).toFixed(1).padStart(5) + '%';
    console.log(
      `\nSmart Paste accuracy on ${HELDOUT.length} independently written messages\n` +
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

  // Regression floor only; the measured numbers are reported in the README.
  it('stays above the regression floor', () => {
    expect(scores.phone).toBeGreaterThanOrEqual(0.9);
  });
});
