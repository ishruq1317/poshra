import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { customersFrom } from '@/domain/insights';
import type { Order } from '@/domain/types';
import { addPayment, db, deleteOrder, ensureSeeded, exportBackup, getSettings, importBackup, loadDemo, newOrderStub, saveOrder, saveSettings, startFresh, validateBackup } from './db';
import { buildDemo } from './seed';

const order = (over: Partial<Order> = {}): Order => ({
  id: 'o1',
  no: 1001,
  createdAt: 1,
  updatedAt: 1,
  status: 'new',
  customerName: 'Test Buyer',
  phone: '01711000999',
  address: 'House 1',
  district: 'Dhaka',
  area: '',
  zone: 'inside',
  lines: [{ productId: 'p1', name: 'Kurti', qty: 3, price: 950, cost: 550 }],
  deliveryCharge: 70,
  discount: 0,
  note: '',
  source: 'manual',
  ...over,
});

const stock = async () => (await db.products.get('p1'))!.stock;

beforeEach(async () => {
  await startFresh();
  await db.products.put({ id: 'p1', name: 'Kurti', aliases: [], price: 950, cost: 550, stock: 10, lowAt: 2 });
});

describe('order stock', () => {
  it('holds stock on confirm, releases it on return, and never double-counts', async () => {
    await saveOrder(order());
    expect(await stock()).toBe(10); // a new order is only a request

    await saveOrder(order({ status: 'confirmed' }));
    expect(await stock()).toBe(7);
    await saveOrder(order({ status: 'shipped' }));
    await saveOrder(order({ status: 'delivered' }));
    expect(await stock()).toBe(7); // moving along the pipeline does not take stock again

    await saveOrder(order({ status: 'returned' }));
    expect(await stock()).toBe(10);
  });

  it('moves stock by the difference when a confirmed order is edited', async () => {
    await saveOrder(order({ status: 'confirmed' }));
    await saveOrder(order({ status: 'confirmed', lines: [{ productId: 'p1', name: 'Kurti', qty: 1, price: 950, cost: 550 }] }));
    expect(await stock()).toBe(9);
  });

  it('gives stock back and removes payments when an order is deleted', async () => {
    await saveOrder(order({ status: 'confirmed' }));
    await addPayment({ orderId: 'o1', provider: 'bkash', amount: 70, trxId: 'ABC1234567', sender: '01711000999' });
    await deleteOrder('o1');
    expect(await stock()).toBe(10);
    expect(await db.payments.count()).toBe(0);
  });

  it('numbers new orders one after the last', async () => {
    await saveOrder(order({ no: 1041 }));
    expect((await newOrderStub()).no).toBe(1042);
  });
});

describe('backup', () => {
  it('round-trips the whole shop', async () => {
    await saveOrder(order({ status: 'confirmed' }));
    await saveSettings({ shopName: 'Round Trip' });
    const backup = JSON.parse(JSON.stringify(await exportBackup())) as unknown;
    await startFresh();
    await importBackup(backup);
    expect((await getSettings()).shopName).toBe('Round Trip');
    expect(await db.orders.count()).toBe(1);
    expect(await stock()).toBe(7);
  });

  it('rejects files that are not a Poshra backup, without touching the shop', async () => {
    await saveOrder(order());
    for (const bad of [null, [], { app: 'other' }, { app: 'poshra', version: 1, settings: {}, products: [{ id: 1 }], orders: [], payments: [] }]) {
      expect(() => validateBackup(bad)).toThrow(/Not a valid Poshra backup/);
      await expect(importBackup(bad)).rejects.toThrow();
    }
    const good = await exportBackup();
    expect(() => validateBackup({ ...good, orders: [{ ...good.orders[0], status: 'teleported' }] })).toThrow(/order is malformed/);
    expect(await db.orders.count()).toBe(1);
  });
});

describe('demo shop', () => {
  it('seeds once, and keeps the language when the demo is reloaded', async () => {
    await db.meta.clear();
    await ensureSeeded();
    const first = await db.orders.count();
    expect(first).toBeGreaterThan(30);
    await saveSettings({ lang: 'bn' });
    await ensureSeeded(); // second visit: must not wipe the shop
    await loadDemo();
    expect((await getSettings()).lang).toBe('bn');
    expect(await db.orders.count()).toBe(first);
  });

  it('tells the story the app is built around', () => {
    const now = new Date(2026, 11, 5, 15, 0).getTime();
    const demo = buildDemo(now);
    expect(() => validateBackup({ app: 'poshra', version: 1, exportedAt: now, ...demo })).not.toThrow();
    const customers = customersFrom(demo.orders);
    // The Banglish try-it sample uses this number, so the risk warning must have history behind it.
    expect(customers.find((c) => c.phone === '01711000112')?.risk).toBe('risky');
    expect(customers.some((c) => c.risk === 'trusted')).toBe(true);
    expect(demo.orders.some((o) => o.status === 'new')).toBe(true);
    expect(demo.orders.every((o) => o.createdAt <= now)).toBe(true);
    const trx = demo.payments.map((p) => p.trxId);
    expect(new Set(trx).size).toBe(trx.length);
  });
});
