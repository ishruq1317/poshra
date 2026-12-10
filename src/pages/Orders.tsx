import { CalendarClock, Download, Inbox, Plus, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useApp } from '@/app/store';
import { saveOrder } from '@/db/db';
import { courierCsv } from '@/domain/messages';
import { codDue, NEXT_STATUS, orderTotal, paidFor } from '@/domain/order';
import { STATUSES, type Order, type OrderStatus } from '@/domain/types';
import { downloadFile, fileDate } from '@/ui/browser';
import { Button, btn, card, EmptyState, PageHeader } from '@/ui/kit';
import { RiskBadge, StatusBadge } from '@/ui/orderBits';
import { useToast } from '@/ui/toast';

const isStatus = (v: string | null): v is OrderStatus => STATUSES.includes(v as OrderStatus);

export function Orders() {
  const { orders, payments, customers, products, t, fmt } = useApp();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const raw = params.get('status');
  const status = isStatus(raw) ? raw : 'all';

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: orders.length };
    for (const o of orders) c[o.status] = (c[o.status] ?? 0) + 1;
    return c;
  }, [orders]);
  const riskOf = useMemo(() => new Map(customers.map((c) => [c.phone, c.risk])), [customers]);
  // Pre-bookings: how much of each coming harvest is already promised to open orders.
  const [now] = useState(Date.now);
  const booked = useMemo(() => {
    return products
      .filter((p) => p.shipsFrom && p.shipsFrom > now)
      .map((p) => ({
        p,
        qty: orders.filter((o) => o.status === 'new' || o.status === 'confirmed').reduce((n, o) => n + o.lines.filter((l) => l.productId === p.id).reduce((m, l) => m + l.qty, 0), 0),
      }))
      .filter((x) => x.qty > 0);
  }, [products, orders, now]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter(
      (o) => (status === 'all' || o.status === status) && (!q || `${o.no} ${o.customerName} ${o.phone} ${o.district} ${o.area}`.toLowerCase().includes(q)),
    );
  }, [orders, status, query]);

  const move = async (o: Order, next: OrderStatus) => {
    try {
      await saveOrder({ ...o, status: next });
      toast(t('orders.moved', { no: fmt.no(o.no), status: t(`status.${next}`) }));
    } catch {
      toast(t('common.saveFailed'), 'error');
    }
  };

  const exportCsv = () => {
    downloadFile(`poshra-courier-${fileDate(Date.now())}.csv`, courierCsv(shown, (id) => paidFor(id, payments)), 'text/csv;charset=utf-8');
    toast(t('orders.exported', { n: fmt.num(shown.length) }));
  };

  return (
    <>
      <PageHeader
        title={t('orders.title')}
        sub={t('orders.sub')}
        actions={
          <>
            <Button onClick={exportCsv} disabled={!shown.length}>
              <Download size={18} aria-hidden />
              {t('orders.export')}
            </Button>
            <Link to="/orders/new" className={btn('primary')}>
              <Plus size={18} aria-hidden />
              {t('nav.newOrder')}
            </Link>
          </>
        }
      />

      {booked.length > 0 && (
        <section aria-labelledby="booked-title" className="mb-4 rounded-2xl border border-neel/30 bg-neel-soft p-4 text-neel">
          <h2 id="booked-title" className="flex items-center gap-2 font-bold">
            <CalendarClock size={20} aria-hidden />
            {t('orders.booked.title')}
          </h2>
          <ul className="tabular mt-1 grid gap-0.5 text-sm">
            {booked.map(({ p, qty }) => (
              <li key={p.id}>
                {t('orders.booked.line', {
                  name: p.name,
                  qty: `${fmt.num(qty)}${p.unit === 'kg' ? ` ${t('unit.kg')}` : ''}`,
                  of: `${fmt.num(qty + p.stock)}${p.unit === 'kg' ? ` ${t('unit.kg')}` : ''}`,
                  date: fmt.date(p.shipsFrom!),
                })}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mb-4 grid gap-3">
        <div role="group" aria-label={t('orders.filter')} className="-mx-1 flex gap-1.5 overflow-x-auto px-1 py-1">
          {(['all', ...STATUSES] as const).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={status === s}
              onClick={() => setParams(s === 'all' ? {} : { status: s }, { replace: true })}
              className={`min-h-10 shrink-0 rounded-full border px-3.5 text-sm font-semibold ${status === s ? 'border-jute bg-jute text-white' : 'border-edge bg-card text-ink hover:bg-jute-soft'}`}
            >
              {s === 'all' ? t('orders.all') : t(`status.${s}`)} <span className="tabular opacity-85">{fmt.num(counts[s] ?? 0)}</span>
            </button>
          ))}
        </div>
        <div className="relative max-w-md">
          <label htmlFor="order-search" className="sr-only">
            {t('orders.search')}
          </label>
          <Search size={18} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" aria-hidden />
          <input
            id="order-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('orders.search')}
            className="block min-h-11 w-full rounded-xl border border-edge bg-white py-2 pr-3 pl-10 placeholder:text-muted/80"
          />
        </div>
        <p className="sr-only" role="status">
          {t('orders.count', { n: fmt.num(shown.length) })}
        </p>
      </div>

      {orders.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title={t('orders.empty')}
          body={t('orders.emptySub')}
          action={
            <Link to="/orders/new" className={btn('primary')}>
              {t('nav.newOrder')}
            </Link>
          }
        />
      ) : shown.length === 0 ? (
        <EmptyState icon={Search} title={t('orders.none')} body={t('orders.noneSub')} />
      ) : (
        <ul className="grid gap-3">
          {shown.map((o) => {
            const paid = paidFor(o.id, payments);
            const due = codDue(o, paid);
            const next = NEXT_STATUS[o.status];
            const risk = riskOf.get(o.phone);
            return (
              <li key={o.id} className={`${card} flex flex-wrap items-center gap-x-5 gap-y-3 p-4`}>
                <div className="min-w-0 flex-1 basis-64">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link to={`/orders/${o.id}`} className="rounded-md font-display text-lg font-bold text-jute-deep underline decoration-line decoration-2 underline-offset-4 hover:decoration-jute">
                      <span className="tabular">{fmt.no(o.no)}</span> {o.customerName}
                    </Link>
                    <StatusBadge status={o.status} />
                    {(risk === 'risky' || risk === 'watch') && <RiskBadge risk={risk} />}
                  </div>
                  <p className="mt-0.5 truncate text-sm text-muted">
                    {o.phone} · {[o.area, o.district].filter(Boolean).join(', ')} · {fmt.date(o.createdAt)}
                  </p>
                  <p className="mt-1 truncate text-sm">{o.lines.map((l) => `${fmt.num(l.qty)}${l.unit === 'kg' ? ` ${t('unit.kg')}` : ''} × ${l.name}`).join(', ')}</p>
                </div>
                <div className="tabular text-right">
                  <p className="font-display text-xl font-extrabold">{fmt.money(orderTotal(o))}</p>
                  <p className="text-sm text-muted">{due > 0 ? t('orders.cod', { amount: fmt.money(due) }) : t('orders.paid')}</p>
                </div>
                {next && (
                  <Button variant={o.status === 'new' ? 'primary' : 'secondary'} size="sm" onClick={() => void move(o, next)} className="basis-full sm:basis-auto">
                    {t(`move.${next}`)}
                    <span className="sr-only"> {fmt.no(o.no)}</span>
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
