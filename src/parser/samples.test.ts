import { describe, expect, it } from 'vitest';
import { DEMO_PRODUCTS } from '@/db/demoCatalog';
import { parseOrder } from './parseOrder';
import { checkPayment, parsePaymentSms } from './paymentSms';
import { ORDER_SAMPLES, smsSamples } from './samples';

/** The one-tap samples are the first thing a visitor tries, so each must parse exactly as intended. */
describe('try-it samples', () => {
  const parsed = Object.fromEntries(ORDER_SAMPLES.map((s) => [s.id, parseOrder(s.text, DEMO_PRODUCTS)]));
  const items = (id: string) => parsed[id]!.lines.map((l) => `${l.productId}x${l.qty}`);

  it('reads the English sample', () => {
    expect(parsed.english).toMatchObject({ customerName: 'Tahmina Haque', phone: '01711000201', district: 'Dhaka', zone: 'inside' });
    expect(items('english')).toEqual(['p-jamdanix1', 'p-jhumkax2']);
  });

  it('reads the Bangla sample', () => {
    expect(parsed.bangla).toMatchObject({ customerName: 'সাবরিনা ইসলাম', phone: '01911000202', district: 'Bogura', zone: 'outside' });
    expect(items('bangla')).toEqual(['p-kurtix2', 'p-ornax1']);
  });

  it('reads the Banglish sample', () => {
    expect(parsed.banglish).toMatchObject({ customerName: 'Imran Khan', phone: '01711000112', district: 'Chattogram', zone: 'outside' });
    expect(items('banglish')).toEqual(['p-kanthax1', 'p-churix2']);
  });

  it('gives each payment sample the verdict its label promises', () => {
    const now = new Date(2026, 11, 5, 21, 0).getTime();
    const shop = '01811000000';
    const buyer = '01611000120';
    const samples = Object.fromEntries(smsSamples(now, shop, buyer, 2520, 70, 'USEDTRX123').map((s) => [s.id, s.text]));
    const verdict = (id: string) => {
      const sms = parsePaymentSms(samples[id]!);
      const checks = checkPayment(sms, { usedTrx: new Map([['USEDTRX123', 1007]]), shopPhone: shop, order: { due: 2520, phone: buyer, deliveryCharge: 70 }, now });
      return { sms, failed: checks.filter((c) => c.level === 'fail').map((c) => c.id), warned: checks.filter((c) => c.level === 'warn').map((c) => c.id) };
    };

    expect(verdict('received')).toMatchObject({ sms: { provider: 'bkash', direction: 'in', amount: 2520, sender: buyer }, failed: [], warned: [] });
    expect(verdict('advance')).toMatchObject({ sms: { provider: 'nagad', direction: 'in', amount: 70, sender: buyer }, failed: [], warned: [] });
    expect(verdict('wrongNumber')).toMatchObject({ sms: { direction: 'out', receiver: '01811000999' }, failed: ['receiver'] });
    expect(verdict('reused').failed).toEqual(['duplicate']);
  });
});
