import { expectedPayout, money, paidFor, sum } from './order';
import type { Order, Payment, Payout, Settings } from './types';

const DAY = 86_400_000;

/** Split one CSV line, honouring quoted fields ("Road 5, Dhanmondi"). */
function cells(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!;
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      }
      else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',' || ch === '\t' || ch === ';') {
      out.push(cur.trim());
      cur = '';
    }
    else cur += ch;
  }
  out.push(cur.trim());
  return out;
}

const num = (s: string | undefined): number => {
  const n = Number((s ?? '').replace(/[৳,\s]|tk|bdt/gi, ''));
  return Number.isFinite(n) ? n : NaN;
};

export interface PayoutRow {
  no: number;
  amount: number;
}

/**
 * Read a courier's payout statement. Couriers name their columns differently, so the invoice column and the
 * amount paid out are found by their headings; when there is no payout column it is collected − charge.
 * Untrusted input: throws an Error whose message is a code the page translates: empty, noInvoice, noAmount, row:N.
 */
export function readPayoutSheet(text: string): PayoutRow[] {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) throw new Error('empty');
  const head = cells(lines[0]!).map((h) => h.toLowerCase());
  const col = (re: RegExp) => head.findIndex((h) => re.test(h));
  const inv = col(/invoice|order|merchant|ref/);
  const payout = col(/payout|payable|net|settle|paid/);
  const collected = col(/collect|cod|cash/);
  const charge = col(/charge|fee/);
  if (inv < 0) throw new Error('noInvoice');
  if (payout < 0 && (collected < 0 || charge < 0)) throw new Error('noAmount');

  return lines.slice(1).map((line, i) => {
    const c = cells(line);
    const no = num(c[inv]?.replace(/^#/, ''));
    const amount = payout >= 0 ? num(c[payout]) : money(num(c[collected]) - num(c[charge]));
    if (!Number.isInteger(no) || !Number.isFinite(amount)) throw new Error(`row:${i + 2}`);
    return { no, amount };
  });
}

export type PayoutStatus = 'ok' | 'short' | 'unknown' | 'notDelivered' | 'already';

export interface PayoutCheck {
  row: PayoutRow;
  order?: Order;
  status: PayoutStatus;
  expected: number;
  /** Paid out minus expected; negative = the courier kept money. */
  gap: number;
}

export interface PayoutReport {
  rows: PayoutCheck[];
  /** Delivered COD parcels older than two days that are in no statement yet. */
  missing: { order: Order; expected: number }[];
}

type Rates = Pick<Settings, 'courierCost' | 'codFeePct' | 'courierExtraKg'>;

/** Delivered parcels whose COD cash the courier still holds, with what it should pay for each. */
export function cashWithCourier(orders: readonly Order[], payments: readonly Payment[], payouts: readonly Payout[], s: Rates) {
  const settled = new Set(payouts.map((p) => p.orderId));
  return orders
    .filter((o) => o.status === 'delivered' && !settled.has(o.id))
    .map((order) => ({ order, expected: expectedPayout(order, paidFor(order.id, payments), s) }))
    .filter((x) => x.expected > 0);
}

/** Match a statement against the shop's own records. A gap of under ৳1 is rounding, not a short payment. */
export function checkPayouts(rows: readonly PayoutRow[], orders: readonly Order[], payments: readonly Payment[], payouts: readonly Payout[], s: Rates, now: number): PayoutReport {
  const byNo = new Map(orders.map((o) => [o.no, o]));
  const settled = new Set(payouts.map((p) => p.orderId));
  const checked: PayoutCheck[] = rows.map((row) => {
    const order = byNo.get(row.no);
    if (!order) return { row, status: 'unknown', expected: 0, gap: 0 };
    const expected = expectedPayout(order, paidFor(order.id, payments), s);
    const gap = money(row.amount - expected);
    const status: PayoutStatus = settled.has(order.id) ? 'already' : order.status !== 'delivered' ? 'notDelivered' : gap <= -1 ? 'short' : 'ok';
    return { row, order, status, expected, gap };
  });
  const inSheet = new Set(rows.map((r) => r.no));
  const missing = cashWithCourier(orders, payments, payouts, s).filter((x) => !inSheet.has(x.order.no) && now - x.order.updatedAt > 2 * DAY);
  return { rows: checked, missing };
}

export const totalShort = (r: PayoutReport): number => sum(r.rows.filter((x) => x.status === 'short').map((x) => -x.gap));
