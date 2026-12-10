import Dexie, { type Table } from 'dexie';
import { stockDelta } from '@/domain/order';
import { averageCost } from '@/domain/supply';
import {
  DEFAULT_SETTINGS,
  EXPENSE_KINDS,
  STATUSES,
  ZONES,
  type Expense,
  type Order,
  type Payment,
  type Payout,
  type Product,
  type Settings,
  type StockIn,
  type Supplier,
  type SupplierPayment,
} from '@/domain/types';
import { buildDemo, type DemoShop } from './seed';

/**
 * Local-first storage: everything lives in the browser's IndexedDB.
 * No server means nothing to sleep, expire or leak, and customers' phone numbers and
 * addresses never leave the seller's device. The trade-off (no multi-device sync yet) is
 * covered by JSON backup/restore below.
 */
class PoshraDB extends Dexie {
  products!: Table<Product, string>;
  orders!: Table<Order, string>;
  payments!: Table<Payment, string>;
  meta!: Table<{ key: string; value: unknown }, string>;
  suppliers!: Table<Supplier, string>;
  stockIns!: Table<StockIn, string>;
  supplierPayments!: Table<SupplierPayment, string>;
  expenses!: Table<Expense, string>;
  payouts!: Table<Payout, string>;

  constructor() {
    super('poshra');
    this.version(1).stores({
      products: 'id',
      orders: 'id, no, phone, status, createdAt',
      payments: 'id, orderId, trxId',
      meta: 'key',
    });
    // v2: the supply chain (suppliers, batches, what they are owed), business costs and courier payouts.
    this.version(2).stores({
      suppliers: 'id',
      stockIns: 'id, productId, supplierId, at',
      supplierPayments: 'id, supplierId',
      expenses: 'id, at',
      payouts: 'id, orderId',
    });
  }
}

export const db = new PoshraDB();
export const newId = (): string => crypto.randomUUID();

// ── settings ─────────────────────────────────────────────────────────────────

export async function getSettings(): Promise<Settings> {
  const row = await db.meta.get('settings');
  return { ...DEFAULT_SETTINGS, ...(row?.value as Partial<Settings> | undefined) };
}

export async function saveSettings(patch: Partial<Settings>): Promise<void> {
  await db.transaction('rw', db.meta, async () => {
    await db.meta.put({ key: 'settings', value: { ...(await getSettings()), ...patch } });
  });
}

// ── orders ───────────────────────────────────────────────────────────────────

async function applyStock(delta: Map<string, number>): Promise<void> {
  for (const [id, change] of delta) {
    // A product deleted after the order was taken simply has no shelf to adjust.
    await db.products.where('id').equals(id).modify((p) => {
      p.stock += change;
    });
  }
}

export async function nextOrderNo(): Promise<number> {
  const last = await db.orders.orderBy('no').last();
  return (last?.no ?? 1000) + 1;
}

/** Create or update an order and move stock by exactly the difference, atomically. */
export async function saveOrder(next: Order): Promise<void> {
  await db.transaction('rw', db.orders, db.products, async () => {
    const prev = (await db.orders.get(next.id)) ?? null;
    await applyStock(stockDelta(prev, next));
    await db.orders.put({ ...next, updatedAt: Date.now() });
  });
}

/** Identity for a brand-new order: fresh id, the next order number, created now. */
export async function newOrderStub(): Promise<Pick<Order, 'id' | 'no' | 'createdAt'>> {
  return { id: newId(), no: await nextOrderNo(), createdAt: Date.now() };
}

/** Record a payment. `at` is the time printed in the payment message, if it had one. */
export async function addPayment(p: Omit<Payment, 'id' | 'at'> & { at?: number | null }): Promise<void> {
  await db.payments.put({ ...p, id: newId(), at: p.at ?? Date.now() });
}

export async function deleteOrder(id: string): Promise<void> {
  await db.transaction('rw', [db.orders, db.products, db.payments, db.payouts], async () => {
    const prev = (await db.orders.get(id)) ?? null;
    await applyStock(stockDelta(prev, null));
    await db.payments.where('orderId').equals(id).delete();
    await db.payouts.where('orderId').equals(id).delete();
    await db.orders.delete(id);
  });
}

// ── supply chain, costs, courier payouts ─────────────────────────────────────

/** Receive a batch: stock goes up, the product's cost becomes the new average, and any cash paid is logged. */
export async function receiveStock(batch: Omit<StockIn, 'id'>, paidNow: number): Promise<void> {
  await db.transaction('rw', [db.products, db.stockIns, db.supplierPayments], async () => {
    const p = await db.products.get(batch.productId);
    if (!p) throw new Error('product not found');
    await db.products.update(p.id, { stock: p.stock + batch.qty, cost: averageCost(p, batch.qty, batch.unitCost) });
    await db.stockIns.put({ ...batch, id: newId() });
    if (paidNow > 0 && batch.supplierId) await db.supplierPayments.put({ id: newId(), supplierId: batch.supplierId, amount: paidNow, at: batch.at });
  });
}

/** Record the courier's payout for several delivered parcels at once (from one statement). */
export async function recordPayouts(items: readonly { orderId: string; amount: number }[], at: number): Promise<void> {
  await db.payouts.bulkPut(items.map((x) => ({ id: newId(), orderId: x.orderId, amount: x.amount, at })));
}

// ── backup ───────────────────────────────────────────────────────────────────

export interface Backup {
  app: 'poshra';
  /** 1 = orders only; 2 adds the supply chain, costs and courier payouts. Both restore. */
  version: 2;
  exportedAt: number;
  settings: Settings;
  products: Product[];
  orders: Order[];
  payments: Payment[];
  suppliers: Supplier[];
  stockIns: StockIn[];
  supplierPayments: SupplierPayment[];
  expenses: Expense[];
  payouts: Payout[];
}

type Shop = Omit<Backup, 'app' | 'version' | 'exportedAt'>;

export async function exportBackup(): Promise<Backup> {
  const [settings, products, orders, payments, suppliers, stockIns, supplierPayments, expenses, payouts] = await Promise.all([
    getSettings(),
    db.products.toArray(),
    db.orders.toArray(),
    db.payments.toArray(),
    db.suppliers.toArray(),
    db.stockIns.toArray(),
    db.supplierPayments.toArray(),
    db.expenses.toArray(),
    db.payouts.toArray(),
  ]);
  return { app: 'poshra', version: 2, exportedAt: Date.now(), settings, products, orders, payments, suppliers, stockIns, supplierPayments, expenses, payouts };
}

const isStr = (v: unknown): v is string => typeof v === 'string';
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const optNum = (v: unknown) => v === undefined || isNum(v);

/**
 * A backup file is untrusted input (it may be hand-edited or simply the wrong file), so every
 * record is checked before anything is written. Throws with the first problem found.
 */
export function validateBackup(data: unknown): Backup {
  const fail = (what: string): never => {
    throw new Error(`Not a valid Poshra backup: ${what}`);
  };
  if (!isObj(data) || data.app !== 'poshra' || (data.version !== 1 && data.version !== 2)) return fail('wrong file type or version');
  const { products, orders, payments, settings } = data;
  if (!Array.isArray(products) || !Array.isArray(orders) || !Array.isArray(payments) || !isObj(settings)) return fail('missing sections');
  // Version 1 files predate the supply chain: those sections simply start empty.
  const list = (key: string): unknown[] => {
    const v = data[key];
    if (v === undefined && data.version === 1) return [];
    return Array.isArray(v) ? v : fail(`missing ${key}`);
  };
  const [suppliers, stockIns, supplierPayments, expenses, payouts] = ['suppliers', 'stockIns', 'supplierPayments', 'expenses', 'payouts'].map(list);

  for (const p of products) {
    const ok =
      isObj(p) &&
      isStr(p.id) &&
      isStr(p.name) &&
      Array.isArray(p.aliases) &&
      p.aliases.every(isStr) &&
      [p.price, p.cost, p.stock, p.lowAt].every(isNum) &&
      (p.unit === undefined || p.unit === 'kg') &&
      optNum(p.weightKg) &&
      optNum(p.shipsFrom);
    if (!ok) fail('a product is malformed');
  }
  for (const o of orders) {
    const ok =
      isObj(o) &&
      [o.id, o.customerName, o.phone, o.address, o.district, o.area, o.note].every(isStr) &&
      [o.no, o.createdAt, o.updatedAt, o.deliveryCharge, o.discount].every(isNum) &&
      optNum(o.weightKg) &&
      STATUSES.includes(o.status as never) &&
      ZONES.includes(o.zone as never) &&
      Array.isArray(o.lines) &&
      o.lines.every((l) => isObj(l) && isStr(l.name) && (l.productId === null || isStr(l.productId)) && [l.qty, l.price, l.cost].every(isNum));
    if (!ok) fail('an order is malformed');
  }
  for (const p of payments) {
    const ok = isObj(p) && [p.id, p.orderId, p.provider, p.trxId, p.sender].every(isStr) && [p.amount, p.at].every(isNum);
    if (!ok) fail('a payment is malformed');
  }
  for (const s of suppliers!) if (!(isObj(s) && [s.id, s.name, s.phone, s.district, s.note].every(isStr))) fail('a supplier is malformed');
  for (const b of stockIns!) {
    const ok = isObj(b) && isStr(b.id) && isStr(b.productId) && (b.supplierId === null || isStr(b.supplierId)) && [b.qty, b.unitCost, b.at].every(isNum) && optNum(b.bestBefore);
    if (!ok) fail('a stock batch is malformed');
  }
  for (const p of supplierPayments!) if (!(isObj(p) && isStr(p.id) && isStr(p.supplierId) && [p.amount, p.at].every(isNum))) fail('a supplier payment is malformed');
  for (const e of expenses!) {
    if (!(isObj(e) && isStr(e.id) && isStr(e.note) && EXPENSE_KINDS.includes(e.kind as never) && [e.amount, e.at].every(isNum))) fail('an expense is malformed');
  }
  for (const p of payouts!) if (!(isObj(p) && isStr(p.id) && isStr(p.orderId) && [p.amount, p.at].every(isNum))) fail('a courier payout is malformed');
  return { ...(data as unknown as Backup), version: 2, suppliers, stockIns, supplierPayments, expenses, payouts } as Backup;
}

const TABLES = () => [db.products, db.orders, db.payments, db.suppliers, db.stockIns, db.supplierPayments, db.expenses, db.payouts, db.meta];

async function replaceAll(b: Shop): Promise<void> {
  await db.transaction('rw', TABLES(), async () => {
    await Promise.all(TABLES().slice(0, -1).map((t) => t.clear()));
    await db.products.bulkPut(b.products);
    await db.orders.bulkPut(b.orders);
    await db.payments.bulkPut(b.payments);
    await db.suppliers.bulkPut(b.suppliers);
    await db.stockIns.bulkPut(b.stockIns);
    await db.supplierPayments.bulkPut(b.supplierPayments);
    await db.expenses.bulkPut(b.expenses);
    await db.payouts.bulkPut(b.payouts);
    await db.meta.put({ key: 'settings', value: { ...DEFAULT_SETTINGS, ...b.settings } });
  });
}

// async so that a bad file surfaces as a rejected promise, like every other storage failure.
export const importBackup = async (data: unknown): Promise<void> => replaceAll(validateBackup(data));

/** Load a demo shop. Keeps the visitor's language and currency choice. */
export async function loadDemo(shop: DemoShop = 'handloom'): Promise<void> {
  const { lang, currency } = await getSettings();
  const demo = buildDemo(Date.now(), shop);
  await replaceAll({ ...demo, settings: { ...demo.settings, lang, currency } });
}

/** Wipe the demo and start an empty shop of the seller's own. */
export async function startFresh(): Promise<void> {
  const { lang, currency } = await getSettings();
  await replaceAll({ settings: { ...DEFAULT_SETTINGS, lang, currency }, products: [], orders: [], payments: [], suppliers: [], stockIns: [], supplierPayments: [], expenses: [], payouts: [] });
}

/** First visit: fill the app with the demo shop so there is something real to look at. */
export async function ensureSeeded(): Promise<void> {
  if (!(await db.meta.get('settings'))) await loadDemo();
}
