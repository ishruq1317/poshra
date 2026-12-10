import { money, sum } from './order';
import type { Product, StockIn, Supplier, SupplierPayment } from './types';

const DAY = 86_400_000;

/** Average cost per unit after a batch arrives, so profit keeps using what the stock really cost. */
export function averageCost(p: Pick<Product, 'stock' | 'cost'>, qty: number, unitCost: number): number {
  const onShelf = Math.max(0, p.stock);
  return onShelf + qty > 0 ? money((onShelf * p.cost + qty * unitCost) / (onShelf + qty)) : unitCost;
}

/**
 * Which batches the stock on the shelf came from. Sellers sell the oldest first, so what is left is the
 * newest batches: walk back from the latest until the stock count is covered.
 */
export function batchesOnShelf(stock: number, batches: readonly StockIn[]): { batch: StockIn; left: number }[] {
  const out: { batch: StockIn; left: number }[] = [];
  let need = stock;
  for (const batch of [...batches].sort((a, b) => b.at - a.at)) {
    if (need <= 0) break;
    const left = Math.min(batch.qty, need);
    out.push({ batch, left });
    need = money(need - left);
  }
  return out;
}

export interface Expiry {
  product: Product;
  /** Units on the shelf from batches that go bad soonest. */
  qty: number;
  bestBefore: number;
  daysLeft: number;
}

/** Food on the shelf whose best-before date falls within `withinDays` (or has passed), soonest first. */
export function expiringSoon(products: readonly Product[], stockIns: readonly StockIn[], now: number, withinDays = 7): Expiry[] {
  const out: Expiry[] = [];
  for (const product of products) {
    const dated = batchesOnShelf(product.stock, stockIns.filter((b) => b.productId === product.id)).filter((x) => x.batch.bestBefore !== undefined);
    if (!dated.length) continue;
    const bestBefore = Math.min(...dated.map((x) => x.batch.bestBefore!));
    const daysLeft = Math.ceil((bestBefore - now) / DAY);
    if (daysLeft > withinDays) continue;
    out.push({ product, qty: sum(dated.filter((x) => x.batch.bestBefore === bestBefore).map((x) => x.left)), bestBefore, daysLeft });
  }
  return out.sort((a, b) => a.bestBefore - b.bestBefore);
}

export interface SupplierAccount {
  supplier: Supplier;
  bought: number;
  paid: number;
  due: number;
  batches: StockIn[];
  lastAt: number;
}

/** Every supplier's account: what was bought, what was paid, what is still owed. */
export function supplierAccounts(suppliers: readonly Supplier[], stockIns: readonly StockIn[], payments: readonly SupplierPayment[]): SupplierAccount[] {
  return suppliers
    .map((supplier) => {
      const batches = stockIns.filter((b) => b.supplierId === supplier.id).sort((a, b) => b.at - a.at);
      const bought = sum(batches.map((b) => b.qty * b.unitCost));
      const paid = sum(payments.filter((p) => p.supplierId === supplier.id).map((p) => p.amount));
      return { supplier, bought, paid, due: money(bought - paid), batches, lastAt: batches[0]?.at ?? 0 };
    })
    .sort((a, b) => b.due - a.due || b.lastAt - a.lastAt);
}
