/** Core domain model. Money is stored in BDT (taka); display currency is a view concern. */

export type Lang = 'en' | 'bn';
export type Currency = 'BDT' | 'USD';

/** Courier pricing zone, the way Bangladeshi couriers quote delivery. */
export type Zone = 'inside' | 'sub' | 'outside';
export const ZONES: readonly Zone[] = ['inside', 'sub', 'outside'];

export type OrderStatus = 'new' | 'confirmed' | 'shipped' | 'delivered' | 'returned' | 'cancelled';
export const STATUSES: readonly OrderStatus[] = ['new', 'confirmed', 'shipped', 'delivered', 'returned', 'cancelled'];

export type Provider = 'bkash' | 'nagad' | 'rocket' | 'cash';

export interface Product {
  id: string;
  name: string;
  /** Extra spellings customers use (Bangla, Banglish). Smart Paste matches against these. */
  aliases: string[];
  price: number;
  cost: number;
  stock: number;
  /** Warn when stock falls to this level. */
  lowAt: number;
}

export interface OrderLine {
  /** null = typed by hand, not linked to the catalogue (no stock tracking). */
  productId: string | null;
  name: string;
  qty: number;
  price: number;
  cost: number;
}

export interface Order {
  id: string;
  /** Human-facing sequential number, shown as #1042. */
  no: number;
  createdAt: number;
  updatedAt: number;
  status: OrderStatus;
  customerName: string;
  phone: string;
  address: string;
  district: string;
  area: string;
  zone: Zone;
  lines: OrderLine[];
  /** Delivery fee charged to the customer. */
  deliveryCharge: number;
  discount: number;
  note: string;
  source: 'paste' | 'manual';
  /** The original chat message, kept so the seller can re-check it. */
  rawMessage?: string;
}

export interface Payment {
  id: string;
  orderId: string;
  provider: Provider;
  amount: number;
  /** Provider transaction id; empty for cash. */
  trxId: string;
  sender: string;
  at: number;
}

export interface Settings {
  shopName: string;
  shopPhone: string;
  lang: Lang;
  currency: Currency;
  /** How many BDT one USD buys. Seller-maintained; there is no live FX feed. */
  usdRate: number;
  /** What the customer pays for delivery, per zone. */
  deliveryCharge: Record<Zone, number>;
  /** What the courier bills the seller, per zone. */
  courierCost: Record<Zone, number>;
  /** Courier's cash-on-delivery handling fee, percent of collected cash. */
  codFeePct: number;
  /** True while the seeded demo shop is loaded. */
  demo: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  shopName: 'My Shop',
  shopPhone: '',
  lang: 'en',
  currency: 'BDT',
  usdRate: 120,
  deliveryCharge: { inside: 70, sub: 100, outside: 130 },
  courierCost: { inside: 60, sub: 90, outside: 120 },
  codFeePct: 1,
  demo: false,
};
