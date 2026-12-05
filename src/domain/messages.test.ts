import { describe, expect, it } from 'vitest';
import { confirmationMessage, courierCsv, whatsappNumber } from './messages';
import type { Order } from './types';

const order: Order = {
  id: 'o1',
  no: 1042,
  createdAt: 1,
  updatedAt: 1,
  status: 'confirmed',
  customerName: 'Popy Akter',
  phone: '01611000120',
  address: 'House 9, Road 2, Sector 4, Uttara',
  district: 'Dhaka',
  area: 'Uttara',
  zone: 'inside',
  lines: [
    { productId: 'p-kurti', name: 'Block-Print Kurti', qty: 2, price: 950, cost: 550 },
    { productId: 'p-orna', name: 'Handloom Orna', qty: 1, price: 550, cost: 300 },
  ],
  deliveryCharge: 70,
  discount: 0,
  note: '',
  source: 'paste',
};

describe('confirmationMessage', () => {
  it('spells out the cash to collect after an advance', () => {
    const text = confirmationMessage(order, 70, 'Nokshi by Sumaiya', 'en');
    expect(text).toContain('order #1042 from Nokshi by Sumaiya');
    expect(text).toContain('2 × Block-Print Kurti — ৳1,900');
    expect(text).toContain('Total: ৳2,520');
    expect(text).toContain('Advance received: ৳70');
    expect(text).toContain('Cash on delivery: ৳2,450');
  });

  it('says nothing is due when fully paid, and writes Bangla digits in Bangla', () => {
    expect(confirmationMessage(order, 2520, 'Shop', 'en')).toContain('Fully paid');
    const bn = confirmationMessage(order, 0, 'Shop', 'bn');
    expect(bn).toContain('#১০৪২');
    expect(bn).toContain('৳২,৫২০');
  });

  it('builds the international number WhatsApp needs', () => {
    expect(whatsappNumber('01611000120')).toBe('8801611000120');
  });
});

describe('courierCsv', () => {
  it('writes one row per order with the cash still to collect', () => {
    const [header, row] = courierCsv([order], () => 70)
      .replace('\ufeff', '')
      .split('\r\n');
    expect(header).toBe('"Invoice","Name","Phone","Address","District","Area","COD Amount","Items","Goods Value","Note"');
    expect(row).toBe('"1042","Popy Akter","01611000120","House 9, Road 2, Sector 4, Uttara","Dhaka","Uttara","2450","2x Block-Print Kurti; 1x Handloom Orna","2450",""');
  });

  it('neutralises spreadsheet formulas and escapes quotes in customer-typed text', () => {
    const csv = courierCsv([{ ...order, customerName: '=HYPERLINK("http://evil","x")', note: '+8801 "call first"' }], () => 0);
    expect(csv).toContain(`"'=HYPERLINK(""http://evil"",""x"")"`);
    expect(csv).toContain(`"'+8801 ""call first"""`);
  });
});
