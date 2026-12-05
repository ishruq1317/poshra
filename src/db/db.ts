import Dexie, { type Table } from 'dexie';
import { stockDelta } from '@/domain/order';
import { DEFAULT_SETTINGS, STATUSES, ZONES, type Order, type Payment, type Product, type Settings } from '@/domain/types';
import { buildDemo } from './seed';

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

  constructor() {
    super('poshra');
    this.version(1).stores({
      products: 'id',
      orders: 'id, no, phone, status, createdAt',
      payments: 'id, orderId, trxId',
      meta: 'key',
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
  await db.transaction('rw', db.orders, db.products, db.payments, async () => {
    const prev = (await db.orders.get(id)) ?? null;
    await applyStock(stockDelta(prev, null));
    await db.payments.where('orderId').equals(id).delete();
    await db.orders.delete(id);
  });
}

// ── backup ───────────────────────────────────────────────────────────────────

export interface Backup {
  app: 'poshra';
  version: 1;
  exportedAt: number;
  settings: Settings;
  products: Product[];
  orders: Order[];
  payments: Payment[];
}

export async function exportBackup(): Promise<Backup> {
  const [settings, products, orders, payments] = await Promise.all([
    getSettings(),
    db.products.toArray(),
    db.orders.toArray(),
    db.payments.toArray(),
  ]);
  return { app: 'poshra', version: 1, exportedAt: Date.now(), settings, products, orders, payments };
}

const isStr = (v: unknown): v is string => typeof v === 'string';
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * A backup file is untrusted input (it may be hand-edited or simply the wrong file), so every
 * record is checked before anything is written. Throws with the first problem found.
 */
export function validateBackup(data: unknown): Backup {
  const fail = (what: string): never => {
    throw new Error(`Not a valid Poshra backup: ${what}`);
  };
  if (!isObj(data) || data.app !== 'poshra' || data.version !== 1) return fail('wrong file type or version');
  const { products, orders, payments, settings } = data;
  if (!Array.isArray(products) || !Array.isArray(orders) || !Array.isArray(payments) || !isObj(settings)) return fail('missing sections');

  for (const p of products) {
    const ok = isObj(p) && isStr(p.id) && isStr(p.name) && Array.isArray(p.aliases) && p.aliases.every(isStr) && [p.price, p.cost, p.stock, p.lowAt].every(isNum);
    if (!ok) fail('a product is malformed');
  }
  for (const o of orders) {
    const ok =
      isObj(o) &&
      [o.id, o.customerName, o.phone, o.address, o.district, o.area, o.note].every(isStr) &&
      [o.no, o.createdAt, o.updatedAt, o.deliveryCharge, o.discount].every(isNum) &&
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
  return data as unknown as Backup;
}

async function replaceAll(b: Pick<Backup, 'settings' | 'products' | 'orders' | 'payments'>): Promise<void> {
  await db.transaction('rw', db.products, db.orders, db.payments, db.meta, async () => {
    await Promise.all([db.products.clear(), db.orders.clear(), db.payments.clear()]);
    await db.products.bulkPut(b.products);
    await db.orders.bulkPut(b.orders);
    await db.payments.bulkPut(b.payments);
    await db.meta.put({ key: 'settings', value: { ...DEFAULT_SETTINGS, ...b.settings } });
  });
}

// async so that a bad file surfaces as a rejected promise, like every other storage failure.
export const importBackup = async (data: unknown): Promise<void> => replaceAll(validateBackup(data));

/** Load the demo shop. Keeps the visitor's language and currency choice. */
export async function loadDemo(): Promise<void> {
  const { lang, currency } = await getSettings();
  const demo = buildDemo(Date.now());
  await replaceAll({ ...demo, settings: { ...demo.settings, lang, currency } });
}

/** Wipe the demo and start an empty shop of the seller's own. */
export async function startFresh(): Promise<void> {
  const { lang, currency } = await getSettings();
  await replaceAll({ settings: { ...DEFAULT_SETTINGS, lang, currency }, products: [], orders: [], payments: [] });
}

/** First visit: fill the app with the demo shop so there is something real to look at. */
export async function ensureSeeded(): Promise<void> {
  if (!(await db.meta.get('settings'))) await loadDemo();
}
