import { describe, expect, it } from 'vitest';
import { buildDemo } from '@/db/seed';
import { summarize } from './insights';
import { courierBill, deliveryFor, expectedPayout, parcelKg } from './order';
import { cashWithCourier, checkPayouts, readPayoutSheet, totalShort } from './payouts';
import { averageCost, batchesOnShelf, expiringSoon, supplierAccounts } from './supply';
import { DEFAULT_SETTINGS, type Order, type Product, type StockIn } from './types';

const DAY = 86_400_000;
const NOW = new Date(2026, 11, 10, 12, 0).getTime();
const s = DEFAULT_SETTINGS;

const gur: Product = { id: 'gur', name: 'Gur', aliases: [], price: 400, cost: 280, stock: 10, lowAt: 2, unit: 'kg' };
const honey: Product = { id: 'honey', name: 'Honey', aliases: [], price: 450, cost: 300, stock: 5, lowAt: 1, weightKg: 0.6 };
const batch = (qty: number, daysAgo: number, bestBeforeIn?: number): StockIn => ({
  id: `b${daysAgo}`,
  productId: 'gur',
  supplierId: 'farmer',
  qty,
  unitCost: 300,
  at: NOW - daysAgo * DAY,
  ...(bestBeforeIn === undefined ? {} : { bestBefore: NOW + bestBeforeIn * DAY }),
});

function order(o: Partial<Order>): Order {
  return {
    id: 'o1', no: 1001, createdAt: NOW - 5 * DAY, updatedAt: NOW - 4 * DAY, status: 'delivered', customerName: 'A', phone: '01711000000',
    address: '', district: 'Dhaka', area: '', zone: 'inside', lines: [{ productId: 'gur', name: 'Gur', qty: 1, price: 1000, cost: 600 }],
    deliveryCharge: 70, discount: 0, note: '', source: 'manual', ...o,
  };
}

describe('supply chain', () => {
  it('averages the cost of a new batch into the stock on the shelf', () => {
    expect(averageCost({ stock: 10, cost: 280 }, 10, 300)).toBe(290);
    expect(averageCost({ stock: -2, cost: 280 }, 5, 300)).toBe(300); // oversold stock does not drag the average
  });

  it('treats the newest batches as what is still on the shelf', () => {
    const left = batchesOnShelf(12, [batch(10, 20), batch(8, 3)]);
    expect(left.map((x) => [x.batch.id, x.left])).toEqual([['b3', 8], ['b20', 4]]);
  });

  it('warns about food close to its best-before date, and only while it is on the shelf', () => {
    const batches = [batch(10, 20, 2), batch(8, 3, 30)];
    expect(expiringSoon([{ ...gur, stock: 12 }], batches, NOW)).toMatchObject([{ qty: 4, daysLeft: 2 }]);
    expect(expiringSoon([{ ...gur, stock: 8 }], batches, NOW)).toEqual([]); // the old batch is sold out
  });

  it('keeps each supplier account: bought, paid and still owed', () => {
    const [acc] = supplierAccounts([{ id: 'farmer', name: 'F', phone: '', district: 'Jashore', note: '' }], [batch(10, 5)], [{ id: 'p', supplierId: 'farmer', amount: 1800, at: NOW }]);
    expect(acc).toMatchObject({ bought: 3000, paid: 1800, due: 1200 });
  });
});

describe('weight-based delivery', () => {
  it('weighs kg lines by quantity and other items by their unit weight', () => {
    expect(parcelKg([{ productId: 'gur', qty: 2.5 }, { productId: 'honey', qty: 2 }, { productId: null, qty: 3 }], [gur, honey])).toBe(3.7);
  });

  it('adds a charge for each started kg after the first', () => {
    expect(deliveryFor('outside', 1, s)).toBe(130);
    expect(deliveryFor('outside', 3.7, s)).toBe(130 + 3 * 20);
    expect(courierBill({ zone: 'inside', weightKg: 2.2 }, s)).toBe(60 + 2 * 15);
    expect(courierBill({ zone: 'inside' }, s)).toBe(60); // orders from before weights existed
  });
});

describe('courier payouts', () => {
  const sheet = 'Invoice,Customer,Collected Amount,Delivery Charge\n#1001,"A, Dhanmondi",৳1070,70\n1002,B,"1,000",50\n9999,C,500,60';
  const delivered = order({});
  const shortPaid = order({ id: 'o2', no: 1002 });
  const unsettled = order({ id: 'o3', no: 1003, updatedAt: NOW - 3 * DAY });

  it('reads a payout sheet from its headings, quotes and taka signs included', () => {
    expect(readPayoutSheet(sheet)).toEqual([{ no: 1001, amount: 1000 }, { no: 1002, amount: 950 }, { no: 9999, amount: 440 }]);
    expect(() => readPayoutSheet('Name,Phone\nA,1')).toThrow('noInvoice');
  });

  it('expects the cash collected less the courier bill and COD fee', () => {
    expect(expectedPayout(delivered, 0, s)).toBe(1070 - 60 - 10.7);
    expect(expectedPayout(delivered, 1070, s)).toBe(-60); // fully prepaid: the courier only charges its bill
  });

  it('flags short payments, unknown invoices and delivered parcels missing from the sheet', () => {
    const report = checkPayouts(readPayoutSheet(sheet), [delivered, shortPaid, unsettled], [], [], s, NOW);
    expect(report.rows.map((r) => r.status)).toEqual(['ok', 'short', 'unknown']);
    expect(totalShort(report)).toBe(49.3);
    expect(report.missing.map((m) => m.order.no)).toEqual([1003]);
    expect(cashWithCourier([delivered, unsettled], [], [{ id: 'x', orderId: 'o1', amount: 999, at: NOW }], s).map((x) => x.order.no)).toEqual([1003]);
  });
});

describe('demo shops', () => {
  it('builds both shops with suppliers, costs and payouts that add up', () => {
    for (const shop of ['handloom', 'produce'] as const) {
      const d = buildDemo(NOW, shop);
      expect(d.settings).toMatchObject({ demo: true, demoShop: shop });
      expect(d.suppliers.length).toBeGreaterThan(3);
      expect(d.stockIns.every((b) => d.products.some((p) => p.id === b.productId) && d.suppliers.some((x) => x.id === b.supplierId))).toBe(true);
      expect(d.payouts.every((p) => d.orders.find((o) => o.id === p.orderId)?.status === 'delivered')).toBe(true);
      const sum = summarize(d.orders, d.payments, d.settings, 30, NOW, d.expenses);
      expect(sum.kept).toBe(Math.round((sum.trueProfit - sum.spent) * 100) / 100);
      expect(sum.ads).toBeGreaterThan(0);
    }
  });

  it('keeps the handloom shop identical to before, so its published numbers still hold', () => {
    const d = buildDemo(NOW, 'handloom');
    expect(d.settings.shopName).toBe('Nokshi by Sumaiya');
    expect(d.orders.every((o) => o.weightKg === undefined)).toBe(true);
  });

  it('gives produce parcels a weight and a delivery charge that includes it', () => {
    const d = buildDemo(NOW, 'produce');
    const heavy = d.orders.find((o) => (o.weightKg ?? 0) > 2)!;
    expect(heavy.deliveryCharge).toBe(deliveryFor(heavy.zone, heavy.weightKg!, d.settings));
    expect(d.products.filter((p) => p.shipsFrom).length).toBe(2);
  });
});
