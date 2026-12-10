import { money, orderMoney, orderTotal, paidFor, sum } from './order';
import type { Expense, Order, Payment, Product, Settings } from './types';

export type Risk = 'new' | 'trusted' | 'watch' | 'risky';

export interface Customer {
  phone: string;
  name: string;
  district: string;
  orders: Order[];
  delivered: number;
  returned: number;
  /** Lifetime value of delivered orders. */
  spent: number;
  lastAt: number;
  risk: Risk;
}

/**
 * Return-risk from the seller's own history with this phone number.
 * A refused COD parcel costs the courier fee both ways, so two refusals is already a pattern.
 */
export function riskOf(delivered: number, returned: number): Risk {
  const closed = delivered + returned;
  if (returned >= 2 && returned * 2 >= closed) return 'risky';
  // Whole-number maths on purpose: one refusal in three is exactly a third, which 1/3 >= 0.34 misses.
  if (returned >= 1 && returned * 3 >= closed) return 'watch';
  if (delivered >= 2) return 'trusted';
  return 'new';
}

/** Customers are derived from orders (keyed by phone) so they can never drift out of sync. */
export function customersFrom(orders: readonly Order[]): Customer[] {
  const byPhone = new Map<string, Order[]>();
  for (const o of orders) {
    if (!o.phone) continue;
    const list = byPhone.get(o.phone);
    if (list) list.push(o);
    else byPhone.set(o.phone, [o]);
  }
  const out: Customer[] = [];
  for (const [phone, list] of byPhone) {
    list.sort((a, b) => b.createdAt - a.createdAt);
    const latest = list[0]!;
    const delivered = list.filter((o) => o.status === 'delivered');
    const returned = list.filter((o) => o.status === 'returned').length;
    out.push({
      phone,
      name: latest.customerName,
      district: latest.district,
      orders: list,
      delivered: delivered.length,
      returned,
      spent: sum(delivered.map(orderTotal)),
      lastAt: latest.createdAt,
      risk: riskOf(delivered.length, returned),
    });
  }
  return out.sort((a, b) => b.lastAt - a.lastAt);
}

const DAY = 86_400_000;
export const startOfDay = (t: number): number => {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

export interface DayPoint {
  day: number;
  sales: number;
  profit: number;
  orders: number;
}

export interface Summary {
  orders: number;
  delivered: number;
  returned: number;
  /** Goods + delivery collected on delivered orders. */
  sales: number;
  /** What sellers usually think they made: sales − cost of goods. */
  grossProfit: number;
  /** What actually stayed: after courier bills, COD fees and return losses. */
  trueProfit: number;
  /** Money burned on returned parcels. */
  returnLeak: number;
  returnRate: number;
  /** Business costs logged in the period (ads, packaging, other). */
  spent: number;
  /** The part of `spent` that went on ads. */
  ads: number;
  /** What the seller really kept: true profit on orders minus those costs. */
  kept: number;
  series: DayPoint[];
  topProducts: { name: string; qty: number; revenue: number }[];
}

/** Aggregate the last `days` days (including today). Orders are bucketed by creation day. */
export function summarize(
  orders: readonly Order[],
  payments: readonly Payment[],
  settings: Pick<Settings, 'courierCost' | 'codFeePct'> & Partial<Pick<Settings, 'courierExtraKg'>>,
  days: number,
  now: number = Date.now(),
  expenses: readonly Expense[] = [],
): Summary {
  const from = startOfDay(now) - (days - 1) * DAY;
  const series: DayPoint[] = Array.from({ length: days }, (_, i) => ({ day: from + i * DAY, sales: 0, profit: 0, orders: 0 }));
  const products = new Map<string, { name: string; qty: number; revenue: number }>();
  const acc = { orders: 0, delivered: 0, returned: 0, sales: 0, grossProfit: 0, trueProfit: 0, returnLeak: 0 };

  for (const o of orders) {
    if (o.createdAt < from || o.status === 'cancelled') continue;
    const point = series[Math.floor((startOfDay(o.createdAt) - from) / DAY)];
    if (!point) continue; // future-dated
    const m = orderMoney(o, paidFor(o.id, payments), settings);
    acc.orders++;
    point.orders++;
    point.profit = money(point.profit + m.profit);
    acc.trueProfit = money(acc.trueProfit + m.profit);
    if (o.status === 'delivered') {
      acc.delivered++;
      const sales = money(m.goods + m.deliveryIn);
      acc.sales = money(acc.sales + sales);
      point.sales = money(point.sales + sales);
      acc.grossProfit = money(acc.grossProfit + m.goods - m.cogs);
      for (const l of o.lines) {
        const p = products.get(l.name) ?? { name: l.name, qty: 0, revenue: 0 };
        p.qty += l.qty;
        p.revenue = money(p.revenue + l.qty * l.price);
        products.set(l.name, p);
      }
    } else if (o.status === 'returned') {
      acc.returned++;
      acc.returnLeak = money(acc.returnLeak + Math.max(0, -m.profit));
    }
  }
  let [spent, ads] = [0, 0];
  for (const e of expenses) {
    const point = series[Math.floor((startOfDay(e.at) - from) / DAY)];
    if (e.at < from || !point) continue;
    point.profit = money(point.profit - e.amount);
    spent = money(spent + e.amount);
    if (e.kind === 'ads') ads = money(ads + e.amount);
  }
  const closed = acc.delivered + acc.returned;
  return {
    ...acc,
    spent,
    ads,
    kept: money(acc.trueProfit - spent),
    returnRate: closed ? acc.returned / closed : 0,
    series,
    topProducts: [...products.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 5),
  };
}

export const lowStock = (products: readonly Product[]): Product[] =>
  products.filter((p) => p.stock <= p.lowAt).sort((a, b) => a.stock - b.stock);
