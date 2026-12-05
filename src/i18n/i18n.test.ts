import { describe, expect, it } from 'vitest';
import { bn } from './bn';
import { en } from './en';
import { translate, type Key } from './index';

const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe('translations', () => {
  it('fills placeholders', () => {
    expect(translate('en', 'form.saved', { no: '#1042' })).toBe('Order #1042 saved');
    expect(translate('bn', 'home.kpi.leakNote', { rate: '১২%' })).toContain('১২%');
  });

  // The compiler already guarantees both languages have the same keys; this guards what it cannot see.
  it('uses the same placeholders in both languages, and leaves nothing blank', () => {
    for (const key of Object.keys(en) as Key[]) {
      expect(bn[key].trim(), key).not.toBe('');
      expect(placeholders(bn[key]), key).toEqual(placeholders(en[key]));
    }
  });
});
