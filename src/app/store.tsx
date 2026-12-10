import { useLiveQuery } from 'dexie-react-hooks';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { db, ensureSeeded, getSettings } from '@/db/db';
import { customersFrom, type Customer } from '@/domain/insights';
import type { Expense, Order, Payment, Payout, Product, Settings, StockIn, Supplier, SupplierPayment } from '@/domain/types';
import { translate, type Key } from '@/i18n';
import { Logo } from '@/ui/Logo';

export interface Fmt {
  /** Money in the seller's display currency. Amounts are always stored in BDT. */
  money: (bdt: number) => string;
  num: (n: number, fractionDigits?: number) => string;
  /** Order number as shown to people: #1042. */
  no: (n: number) => string;
  pct: (ratio: number) => string;
  date: (ts: number) => string;
  time: (ts: number) => string;
}

export interface App {
  settings: Settings;
  products: Product[];
  /** Newest first. */
  orders: Order[];
  payments: Payment[];
  customers: Customer[];
  suppliers: Supplier[];
  /** Newest first. */
  stockIns: StockIn[];
  supplierPayments: SupplierPayment[];
  /** Newest first. */
  expenses: Expense[];
  payouts: Payout[];
  t: (key: Key, vars?: Record<string, string | number>) => string;
  fmt: Fmt;
}

export function makeFmt(s: Pick<Settings, 'lang' | 'currency' | 'usdRate'>): Fmt {
  const locale = s.lang === 'bn' ? 'bn-BD' : 'en-US';
  const num = (n: number, fractionDigits = 2) => new Intl.NumberFormat(locale, { maximumFractionDigits: fractionDigits }).format(n);
  const day = new Intl.DateTimeFormat(s.lang === 'bn' ? 'bn-BD' : 'en-GB', { day: 'numeric', month: 'short' });
  const clock = new Intl.DateTimeFormat(s.lang === 'bn' ? 'bn-BD' : 'en-GB', { hour: 'numeric', minute: '2-digit', hour12: true });
  const plain = new Intl.NumberFormat(locale, { useGrouping: false });
  const paisa = new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return {
    num,
    no: (n) => `#${plain.format(n)}`,
    money: (bdt) => {
      const sign = bdt < 0 ? '−' : '';
      const abs = Math.abs(bdt);
      if (s.currency === 'USD') {
        return `${sign}$${paisa.format(abs / s.usdRate)}`;
      }
      // Whole taka stay clean (৳2,520); paisa always show both digits (৳1,155.70).
      return `${sign}৳${Number.isInteger(abs) ? num(abs) : paisa.format(abs)}`;
    },
    pct: (ratio) => new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 }).format(ratio),
    date: (ts) => day.format(ts),
    time: (ts) => clock.format(ts),
  };
}

const AppContext = createContext<App | null>(null);

export function useApp(): App {
  const app = useContext(AppContext);
  if (!app) throw new Error('useApp must be used inside <AppProvider>');
  return app;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [bootError, setBootError] = useState<string | null>(null);
  const [seeded, setSeeded] = useState(false);

  useEffect(() => {
    ensureSeeded().then(
      () => setSeeded(true),
      (err: unknown) => setBootError(err instanceof Error ? err.message : String(err)),
    );
  }, []);

  // shortcut: every table is held in memory and re-read on change. Fine for a home shop
  // (thousands of orders); switch to indexed, paged queries past ~10k orders.
  const settings = useLiveQuery(() => (seeded ? getSettings() : undefined), [seeded]);
  const products = useLiveQuery<Product[] | undefined>(() => (seeded ? db.products.toArray() : undefined), [seeded]);
  const orders = useLiveQuery<Order[] | undefined>(() => (seeded ? db.orders.orderBy('createdAt').reverse().toArray() : undefined), [seeded]);
  const payments = useLiveQuery<Payment[] | undefined>(() => (seeded ? db.payments.toArray() : undefined), [seeded]);
  const suppliers = useLiveQuery<Supplier[] | undefined>(() => (seeded ? db.suppliers.toArray() : undefined), [seeded]);
  const stockIns = useLiveQuery<StockIn[] | undefined>(() => (seeded ? db.stockIns.orderBy('at').reverse().toArray() : undefined), [seeded]);
  const supplierPayments = useLiveQuery<SupplierPayment[] | undefined>(() => (seeded ? db.supplierPayments.toArray() : undefined), [seeded]);
  const expenses = useLiveQuery<Expense[] | undefined>(() => (seeded ? db.expenses.orderBy('at').reverse().toArray() : undefined), [seeded]);
  const payouts = useLiveQuery<Payout[] | undefined>(() => (seeded ? db.payouts.toArray() : undefined), [seeded]);

  useEffect(() => {
    if (settings) document.documentElement.lang = settings.lang;
  }, [settings]);

  const app = useMemo<App | null>(() => {
    if (!settings || !products || !orders || !payments || !suppliers || !stockIns || !supplierPayments || !expenses || !payouts) return null;
    return {
      settings,
      products: [...products].sort((a, b) => a.name.localeCompare(b.name)),
      orders,
      payments,
      customers: customersFrom(orders),
      suppliers: [...suppliers].sort((a, b) => a.name.localeCompare(b.name)),
      stockIns,
      supplierPayments,
      expenses,
      payouts,
      t: (key, vars) => translate(settings.lang, key, vars),
      fmt: makeFmt(settings),
    };
  }, [settings, products, orders, payments, suppliers, stockIns, supplierPayments, expenses, payouts]);

  if (bootError) {
    return (
      <main className="mx-auto grid min-h-dvh max-w-md place-content-center gap-4 p-6 text-center">
        <Logo />
        <h1 className="text-2xl font-bold">Poshra could not open its storage</h1>
        <p className="text-muted">
          Poshra keeps your shop on this device using the browser&apos;s IndexedDB. It is blocked here, which usually means private browsing mode or
          disabled site data. Open Poshra in a normal window and try again.
        </p>
        <p className="rounded-lg bg-alta-soft p-3 text-sm text-alta" role="alert">
          {bootError}
        </p>
      </main>
    );
  }
  if (!app) {
    return (
      <div className="mx-auto grid min-h-dvh max-w-5xl content-start gap-4 p-6" role="status" aria-live="polite">
        <span className="sr-only">Loading your shop…</span>
        <div className="skeleton h-10 w-40" />
        <div className="skeleton h-40" />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-24" />
          ))}
        </div>
        <div className="skeleton h-64" />
      </div>
    );
  }
  return <AppContext.Provider value={app}>{children}</AppContext.Provider>;
}
