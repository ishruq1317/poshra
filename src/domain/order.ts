import type { Order, OrderLine, OrderStatus, Payment, Settings } from './types';

/** Round to paisa so repeated float sums never drift (0.1 + 0.2 problem). */
export const money = (n: number): number => Math.round(n * 100) / 100;

export const sum = (xs: readonly number[]): number => money(xs.reduce((a, b) => a + b, 0));

export const linesTotal = (lines: readonly OrderLine[]): number => sum(lines.map((l) => l.qty * l.price));
export const linesCost = (lines: readonly OrderLine[]): number => sum(lines.map((l) => l.qty * l.cost));

/** What the customer owes in total: goods − discount + delivery. Never negative. */
export const orderTotal = (o: Pick<Order, 'lines' | 'discount' | 'deliveryCharge'>): number =>
  Math.max(0, money(linesTotal(o.lines) - o.discount + o.deliveryCharge));

export const paidFor = (orderId: string, payments: readonly Payment[]): number =>
  sum(payments.filter((p) => p.orderId === orderId).map((p) => p.amount));

/** Cash the courier must still collect at the door. */
export const codDue = (o: Order, paid: number): number => Math.max(0, money(orderTotal(o) - paid));

/** Stock is held from confirmation until the parcel is delivered; returns and cancels release it. */
export const holdsStock = (s: OrderStatus): boolean => s === 'confirmed' || s === 'shipped' || s === 'delivered';

/** The single forward step a seller usually takes next, or null at the end of the line. */
export const NEXT_STATUS: Record<OrderStatus, OrderStatus | null> = {
  new: 'confirmed',
  confirmed: 'shipped',
  shipped: 'delivered',
  delivered: null,
  returned: null,
  cancelled: null,
};

/** Statuses a seller may move to from a given status (forward step, plus the exits). */
export function allowedMoves(s: OrderStatus): OrderStatus[] {
  switch (s) {
    case 'new':
      return ['confirmed', 'cancelled'];
    case 'confirmed':
      return ['shipped', 'cancelled', 'new'];
    case 'shipped':
      return ['delivered', 'returned'];
    case 'delivered':
      return ['returned'];
    case 'returned':
    case 'cancelled':
      return ['new'];
  }
}

/**
 * Net stock change per product when an order moves from `prev` to `next`.
 * Negative = units leave the shelf. Pass null for a brand-new or deleted order.
 */
export function stockDelta(prev: Order | null, next: Order | null): Map<string, number> {
  const delta = new Map<string, number>();
  const apply = (o: Order | null, sign: 1 | -1) => {
    if (!o || !holdsStock(o.status)) return;
    for (const l of o.lines) {
      if (l.productId) delta.set(l.productId, (delta.get(l.productId) ?? 0) + sign * l.qty);
    }
  };
  apply(prev, 1); // give back what the old version held
  apply(next, -1); // take what the new version holds
  for (const [id, d] of delta) if (d === 0) delta.delete(id);
  return delta;
}

export interface OrderMoney {
  /** Goods value after discount. */
  goods: number;
  cogs: number;
  /** Delivery fee collected from the customer. */
  deliveryIn: number;
  /** Courier bill + COD fee paid by the seller. */
  deliveryOut: number;
  /** Realised profit: positive when delivered, negative when a return burned courier money, 0 while in flight. */
  profit: number;
}

/**
 * The seller's real position on one order.
 * Delivered: goods − cost + delivery collected − courier bill − COD fee.
 * Returned: the goods come back, but the courier bill is gone; any advance the customer paid is kept.
 */
export function orderMoney(o: Order, paid: number, s: Pick<Settings, 'courierCost' | 'codFeePct'>): OrderMoney {
  const goods = money(linesTotal(o.lines) - o.discount);
  const cogs = linesCost(o.lines);
  const courier = s.courierCost[o.zone];
  if (o.status === 'delivered') {
    const codFee = money((codDue(o, paid) * s.codFeePct) / 100);
    const deliveryOut = money(courier + codFee);
    return { goods, cogs, deliveryIn: o.deliveryCharge, deliveryOut, profit: money(goods - cogs + o.deliveryCharge - deliveryOut) };
  }
  if (o.status === 'returned') {
    return { goods: 0, cogs: 0, deliveryIn: paid, deliveryOut: courier, profit: money(paid - courier) };
  }
  return { goods: 0, cogs: 0, deliveryIn: 0, deliveryOut: 0, profit: 0 };
}
