import { describe, expect, it } from 'vitest';
import { customersFrom, lowStock, riskOf, summarize } from './insights';
import { allowedMoves, codDue, money, orderMoney, orderTotal, stockDelta, sum } from './order';
import { DEFAULT_SETTINGS, STATUSES, type Order, type OrderStatus, type Payment } from './types';

const NOW = new Date(2026, 11, 5, 15).getTime();
const DAY = 86_400_000;

let seq = 0;
function order(over: Partial<Order> = {}): Order {
  seq++;
  return {
    id: `o${seq}`,
    no: 1000 + seq,
    createdAt: NOW,
    updatedAt: NOW,
    status: 'new',
    customerName: 'Test',
    phone: '01700000001',
    address: '',
    district: 'Dhaka',
    area: '',
    zone: 'inside',
    lines: [{ productId: 'p1', name: 'Kurti', qty: 2, price: 950, cost: 550 }],
    deliveryCharge: 70,
    discount: 0,
    note: '',
    source: 'manual',
    ...over,
  };
}
const pay = (orderId: string, amount: number): Payment => ({ id: `pay-${orderId}`, orderId, provider: 'bkash', amount, trxId: 'X', sender: '', at: NOW });

describe('money', () => {
  it('does not drift on decimals', () => {
    expect(sum([0.1, 0.2])).toBe(0.3);
    expect(sum([19.99, 0.01, 0.1])).toBe(20.1);
    expect(money(1580.004)).toBe(1580);
  });

  it('totals an order and never goes negative', () => {
    expect(orderTotal(order())).toBe(1970);
    expect(orderTotal(order({ discount: 5000 }))).toBe(0);
    expect(codDue(order(), 70)).toBe(1900);
    expect(codDue(order(), 9999)).toBe(0);
  });
});

describe('profit', () => {
  it('counts courier bill and COD fee on a delivered order', () => {
    // goods 1900 − cost 1100 + delivery in 70 − courier 60 − 1% COD fee on 1970 (19.7)
    expect(orderMoney(order({ status: 'delivered' }), 0, DEFAULT_SETTINGS).profit).toBe(790.3);
  });

  it('charges no COD fee on the part paid in advance', () => {
    expect(orderMoney(order({ status: 'delivered' }), 1970, DEFAULT_SETTINGS).profit).toBe(810);
  });

  it('books a return as a courier loss, softened by any advance kept', () => {
    expect(orderMoney(order({ status: 'returned' }), 0, DEFAULT_SETTINGS).profit).toBe(-60);
    expect(orderMoney(order({ status: 'returned' }), 70, DEFAULT_SETTINGS).profit).toBe(10);
  });

  it('realises nothing while the parcel is still in flight', () => {
    for (const status of ['new', 'confirmed', 'shipped', 'cancelled'] as const) {
      expect(orderMoney(order({ status }), 0, DEFAULT_SETTINGS).profit).toBe(0);
    }
  });
});

describe('stock', () => {
  const delta = (prev: Order | null, next: Order | null) => Object.fromEntries(stockDelta(prev, next));

  it('holds stock from confirmation and releases it on return or cancel', () => {
    const o = order();
    expect(delta(null, o)).toEqual({});
    expect(delta(o, { ...o, status: 'confirmed' })).toEqual({ p1: -2 });
    expect(delta({ ...o, status: 'confirmed' }, { ...o, status: 'shipped' })).toEqual({});
    expect(delta({ ...o, status: 'shipped' }, { ...o, status: 'returned' })).toEqual({ p1: 2 });
    expect(delta({ ...o, status: 'confirmed' }, null)).toEqual({ p1: 2 });
  });

  it('adjusts by the difference when a confirmed order is edited', () => {
    const o = order({ status: 'confirmed' });
    const edited = { ...o, lines: [{ ...o.lines[0]!, qty: 5 }, { productId: 'p2', name: 'Orna', qty: 1, price: 550, cost: 300 }] };
    expect(delta(o, edited)).toEqual({ p1: -3, p2: -1 });
  });

  it('ignores lines that are not linked to a product', () => {
    const o = order({ status: 'confirmed', lines: [{ productId: null, name: 'Custom', qty: 3, price: 100, cost: 0 }] });
    expect(delta(null, o)).toEqual({});
  });

  it('every status only offers moves to real statuses and never to itself', () => {
    for (const s of STATUSES) {
      const moves: OrderStatus[] = allowedMoves(s);
      expect(moves).not.toContain(s);
      expect(moves.every((m) => STATUSES.includes(m))).toBe(true);
    }
  });
});

describe('customer risk', () => {
  it('grades by the seller’s own return history', () => {
    expect(riskOf(0, 0)).toBe('new');
    expect(riskOf(3, 0)).toBe('trusted');
    expect(riskOf(1, 0)).toBe('new');
    expect(riskOf(2, 1)).toBe('watch');
    expect(riskOf(3, 1)).toBe('trusted');
    expect(riskOf(0, 1)).toBe('watch');
    expect(riskOf(1, 1)).toBe('watch');
    expect(riskOf(1, 2)).toBe('risky');
  });

  it('derives customers from orders by phone', () => {
    const list = customersFrom([
      order({ phone: '01700000009', status: 'returned', createdAt: NOW - 3 * DAY }),
      order({ phone: '01700000009', status: 'returned', createdAt: NOW - 2 * DAY, customerName: 'Latest Name' }),
      order({ phone: '01700000008', status: 'delivered' }),
      order({ phone: '' }),
    ]);
    expect(list).toHaveLength(2);
    expect(list.find((c) => c.phone === '01700000009')).toMatchObject({ name: 'Latest Name', returned: 2, risk: 'risky', spent: 0 });
    expect(list.find((c) => c.phone === '01700000008')).toMatchObject({ delivered: 1, spent: 1970 });
  });
});

describe('summary', () => {
  it('separates what looks like profit from what actually stayed', () => {
    const delivered = order({ status: 'delivered' });
    const returned = order({ status: 'returned', createdAt: NOW - DAY });
    const old = order({ status: 'delivered', createdAt: NOW - 40 * DAY });
    const s = summarize([delivered, returned, old, order({ status: 'cancelled' })], [pay(delivered.id, 1970)], DEFAULT_SETTINGS, 7, NOW);
    expect(s).toMatchObject({ orders: 2, delivered: 1, returned: 1, sales: 1970, grossProfit: 800, trueProfit: 750, returnLeak: 60, returnRate: 0.5 });
    expect(s.series).toHaveLength(7);
    expect(s.series.at(-1)).toMatchObject({ sales: 1970, profit: 810, orders: 1 });
    expect(s.series.at(-2)).toMatchObject({ sales: 0, profit: -60, orders: 1 });
    expect(s.topProducts).toEqual([{ name: 'Kurti', qty: 2, revenue: 1900 }]);
  });

  it('lists products at or below their reorder level', () => {
    const p = (id: string, stock: number, lowAt: number) => ({ id, name: id, aliases: [], price: 1, cost: 1, stock, lowAt });
    expect(lowStock([p('a', 5, 5), p('b', 9, 5), p('c', 0, 2)]).map((x) => x.id)).toEqual(['c', 'a']);
  });
});
