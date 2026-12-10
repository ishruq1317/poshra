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
  /** Sold by the kilogram, so quantities may be fractional. Absent = sold by the piece. */
  unit?: 'kg';
  /** Parcel weight of one unit in kg, for the courier's per-kg surcharge. A kg product weighs 1. Absent = negligible. */
  weightKg?: number;
  /** Pre-booking: the day this harvest or batch starts shipping. Absent = ships now. */
  shipsFrom?: number;
}

/** A local maker, farmer or wholesaler the seller buys from. */
export interface Supplier {
  id: string;
  name: string;
  phone: string;
  /** Where they are: the start of the supply chain. */
  district: string;
  note: string;
}

/** One batch received into stock. Stock and the product's average cost move when it is saved. */
export interface StockIn {
  id: string;
  productId: string;
  supplierId: string | null;
  qty: number;
  /** What one unit cost from the supplier. */
  unitCost: number;
  at: number;
  /** Last good day, for food. */
  bestBefore?: number;
}

/** Money handed to a supplier. What is still owed = batches bought − payments. */
export interface SupplierPayment {
  id: string;
  supplierId: string;
  amount: number;
  at: number;
}

export type ExpenseKind = 'ads' | 'packaging' | 'other';
export const EXPENSE_KINDS: readonly ExpenseKind[] = ['ads', 'packaging', 'other'];

/** A business cost that is not tied to one order: Facebook boosts, packaging, phone bills. */
export interface Expense {
  id: string;
  at: number;
  kind: ExpenseKind;
  amount: number;
  note: string;
}

/** Cash-on-delivery money the courier has paid out to the seller for one delivered parcel. */
export interface Payout {
  id: string;
  orderId: string;
  amount: number;
  at: number;
}

export interface OrderLine {
  /** null = typed by hand, not linked to the catalogue (no stock tracking). */
  productId: string | null;
  name: string;
  qty: number;
  price: number;
  cost: number;
  /** 'kg' when the product is sold by weight, so the quantity reads '2.5 kg'. */
  unit?: 'kg';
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
  /** Parcel weight in kg when it was saved; above 1 kg couriers add a per-kg surcharge. */
  weightKg?: number;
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
  /** Added to the delivery charge for every kg a parcel weighs above the first. */
  extraKgCharge: number;
  /** What the courier bills per kg above the first. */
  courierExtraKg: number;
  /** True while the seeded demo shop is loaded. */
  demo: boolean;
  /** Which demo shop is loaded, while `demo` is true. */
  demoShop?: DemoShop;
}

/** The two demo shops: a handloom boutique, and a farm-produce seller buying from local growers. */
export type DemoShop = 'handloom' | 'produce';

export const DEFAULT_SETTINGS: Settings = {
  shopName: 'My Shop',
  shopPhone: '',
  lang: 'en',
  currency: 'BDT',
  usdRate: 120,
  deliveryCharge: { inside: 70, sub: 100, outside: 130 },
  courierCost: { inside: 60, sub: 90, outside: 120 },
  codFeePct: 1,
  extraKgCharge: 20,
  courierExtraKg: 15,
  demo: false,
};
