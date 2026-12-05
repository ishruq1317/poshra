import { describe, expect, it } from 'vitest';
import { DEMO_PRODUCTS } from '@/db/demoCatalog';
import { resolveGeo, zoneFor } from './geo';
import { CHAT_WORDS } from './lexicon';
import { findPhones, parseOrder } from './parseOrder';
import { checkPayment, parsePaymentSms } from './paymentSms';
import { normalize, skeleton, tokenize } from './text';

const geo = (s: string) => resolveGeo(tokenize(normalize(s)));

describe('text', () => {
  it('normalises without moving offsets', () => {
    const raw = 'ফোন ০১৭১২-৩৪৫৬৭৮ Dhaka';
    expect(normalize(raw)).toHaveLength(raw.length);
    expect(normalize(raw)).toContain('01712-345678 dhaka');
  });

  it('gives Banglish spelling variants the same skeleton', () => {
    expect(new Set(['banasree', 'bonosri', 'banashree'].map(skeleton)).size).toBe(1);
    expect(new Set(['dhanmondi', 'dhanmandi'].map(skeleton)).size).toBe(1);
    expect(skeleton('uttara')).not.toBe(skeleton('uttar'));
  });
});

describe('phones', () => {
  it.each([
    ['01712345678', '01712345678'],
    ['+880 1712-345678', '01712345678'],
    ['8801712345678', '01712345678'],
    ['017 1234 5678', '01712345678'],
    ['০১৭১২৩৪৫৬৭৮', '01712345678'],
  ])('reads %s', (input, want) => {
    expect(findPhones(normalize(input))[0]?.value).toBe(want);
  });

  it('ignores numbers that are not mobiles', () => {
    expect(findPhones('order 12345, price 4500, 0212345678')).toEqual([]);
  });
});

describe('geo', () => {
  it('prefers the Dhaka neighbourhood over a same-named upazila', () => {
    expect(geo('Mirpur 10')).toMatchObject({ district: 'Dhaka', area: 'Mirpur', zone: 'inside' });
  });

  it('follows a written district', () => {
    expect(geo('Mirpur, Kushtia')).toMatchObject({ district: 'Kushtia', zone: 'outside' });
  });

  it('flags a place name shared by several districts', () => {
    expect(geo('Kaliganj bazar').ambiguous).toBe(true);
    expect(geo('Kaliganj, Gazipur')).toMatchObject({ district: 'Gazipur', zone: 'sub', ambiguous: false });
  });

  it('understands old spellings, Bangla and case endings', () => {
    expect(geo('Chittagong').district).toBe('Chattogram');
    expect(geo('ঢাকায় থাকি').district).toBe('Dhaka');
    expect(geo('dhanmondite basha').area).toBe('Dhanmondi');
  });

  it('does not read a first name as a place', () => {
    expect(geo('Ruma Akter').district).toBe(''); // Ruma is also an upazila in Bandarban
    expect(geo('Ruma, Bandarban').district).toBe('Bandarban');
  });

  it('prices outskirts differently from the city', () => {
    expect(zoneFor('Dhaka')).toBe('inside');
    expect(geo('Savar').zone).toBe('sub');
    expect(zoneFor('Khulna')).toBe('outside');
  });

  it('no chat word is mistaken for a place', () => {
    const words = 'apu vaiya ami nibo chai lagbe den korun pathan hobe koto dam order confirm thanks please delivery charge taka size color'.split(' ');
    for (const w of words) {
      expect(CHAT_WORDS.has(tokenize(w)[0]!), w).toBe(true);
      expect(geo(w).district, w).toBe('');
    }
  });
});

describe('parseOrder', () => {
  const parse = (s: string) => parseOrder(s, DEMO_PRODUCTS);

  it('maps every highlight back onto the original text', () => {
    const raw = 'Nusrat Jahan\nHouse 23, Banasree, Dhaka\n০১৭১২৩৪৫৬৭৮\nlal jamdani ২টা';
    const r = parse(raw);
    const text = (kind: string) => r.spans.filter((s) => s.kind === kind).map((s) => raw.slice(s.start, s.end));
    expect(text('name')).toEqual(['Nusrat Jahan']);
    expect(text('phone')).toEqual(['০১৭১২৩৪৫৬৭৮']);
    expect(text('address')).toEqual(['House 23, Banasree, Dhaka']);
    expect(text('item')).toEqual(['lal jamdani ২টা']);
    expect(r.lines).toEqual([{ productId: 'p-jamdani', name: 'Jamdani Saree (Red)', qty: 2, price: 4500, cost: 3200 }]);
    expect(r.unsure).toEqual([]);
  });

  it('says what it is unsure about instead of guessing silently', () => {
    const r = parse('2ta shirt lagbe');
    expect(r.lines).toMatchObject([{ productId: null, qty: 2 }]);
    expect(r.unsure).toEqual(['name', 'phone', 'address', 'district', 'items']);
  });

  it('does not treat a price or a size as a quantity', () => {
    expect(parse('kurti 950 tk, size 38').lines[0]?.qty).toBe(1);
  });

  it('does not let a place name inside an address become a product', () => {
    const r = parse('Rina Begum\nTangail Sadar, Tangail\n01712000000\nkurti 1');
    expect(r.lines.map((l) => l.productId)).toEqual(['p-kurti']);
    expect(r.district).toBe('Tangail');
  });

  it('asks the seller to choose when a word fits several products', () => {
    const r = parse('saree 1ta');
    expect(r.lines).toMatchObject([{ productId: null, qty: 1 }]);
    expect(r.unsure).toContain('items');
  });

  it('keeps extra phone numbers and remarks in the note', () => {
    const r = parse('Rafi, 01712000001, alt 01812000002, Uttara, kurti 1, deliver after 5pm');
    expect(r.phone).toBe('01712000001');
    expect(r.note).toContain('01812000002');
    expect(r.note).toContain('deliver after 5pm');
  });

  it('returns an empty draft for empty input', () => {
    expect(parse('   ')).toMatchObject({ customerName: '', phone: '', lines: [], spans: [] });
  });
});

describe('payment SMS', () => {
  const BKASH_IN = 'You have received Tk 1,580.00 from 01712345678. Ref order. Fee Tk 0.00. Balance Tk 12,340.50. TrxID BGH3K5L8M2 at 05/12/2026 14:32';
  const NAGAD_IN = 'Money Received.\nAmount: Tk 500.00\nSender: 01912345678\nRef: N/A\nTxnID: 71ABCD9F\nBalance: Tk 1,234.56\n05/12/2026 14:32';
  const ROCKET_IN = 'Tk500.00 received from A/C:017123456789 Fee:Tk0, Your A/C Balance: Tk1,234.56 TxnId:1234567890 Date:05-DEC-26 02:32:11 pm.';
  const BKASH_OUT = 'Send Money Tk 130.00 to 01811000000 successful. Ref 1. Fee Tk 5.00. Balance Tk 870.00. TrxID CK77ZP01QA at 05/12/2026 10:01';
  const now = new Date(2026, 11, 5, 18).getTime();
  const ctx = { usedTrx: new Map<string, number>(), shopPhone: '01811000000', now };

  it('reads a bKash received alert', () => {
    expect(parsePaymentSms(BKASH_IN)).toMatchObject({ provider: 'bkash', direction: 'in', amount: 1580, sender: '01712345678', trxId: 'BGH3K5L8M2' });
  });

  it('reads Nagad and Rocket layouts', () => {
    expect(parsePaymentSms(NAGAD_IN)).toMatchObject({ provider: 'nagad', amount: 500, sender: '01912345678', trxId: '71ABCD9F' });
    expect(parsePaymentSms(ROCKET_IN)).toMatchObject({ provider: 'rocket', amount: 500, sender: '01712345678', trxId: '1234567890' });
  });

  it('never mistakes the balance or fee for the amount', () => {
    expect(parsePaymentSms('Fee Tk 5.00. Balance Tk 9,000.00. TrxID AAAAAAAAAA').amount).toBeNull();
  });

  it('passes a clean payment that matches the order', () => {
    const checks = checkPayment(parsePaymentSms(BKASH_IN), { ...ctx, order: { due: 1580, phone: '01712345678', deliveryCharge: 130 } });
    expect(checks.every((c) => c.level === 'pass')).toBe(true);
  });

  it('fails a transaction ID that was already used', () => {
    const checks = checkPayment(parsePaymentSms(BKASH_IN), { ...ctx, usedTrx: new Map([['BGH3K5L8M2', 1042]]) });
    expect(checks.find((c) => c.id === 'duplicate')).toEqual({ id: 'duplicate', level: 'fail', detail: '1042' });
  });

  it('warns on a wrong amount, a stranger number and a stale date', () => {
    const late = { ...ctx, now: now + 30 * 86_400_000, order: { due: 2000, phone: '01500000000', deliveryCharge: 130 } };
    const levels = Object.fromEntries(checkPayment(parsePaymentSms(BKASH_IN), late).map((c) => [c.id, c.level]));
    expect(levels).toMatchObject({ amount: 'warn', sender: 'warn', fresh: 'warn' });
  });

  it('treats a forwarded "sent" copy as unverified and checks who it was sent to', () => {
    const p = parsePaymentSms(BKASH_OUT);
    expect(p).toMatchObject({ direction: 'out', amount: 130, receiver: '01811000000' });
    const levels = Object.fromEntries(checkPayment(p, ctx).map((c) => [c.id, c.level]));
    expect(levels).toMatchObject({ customerCopy: 'warn', receiver: 'pass' });
    const wrongShop = Object.fromEntries(checkPayment(p, { ...ctx, shopPhone: '01999999999' }).map((c) => [c.id, c.level]));
    expect(wrongShop.receiver).toBe('fail');
  });

  it('refuses text that is not a payment message', () => {
    expect(checkPayment(parsePaymentSms('apu taka pathiye disi'), ctx)).toEqual([{ id: 'readable', level: 'fail' }]);
  });
});
