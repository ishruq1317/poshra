import { Search, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useApp } from '@/app/store';
import type { Risk } from '@/domain/insights';
import { orderTotal } from '@/domain/order';
import { btn, card, EmptyState, PageHeader, Segmented } from '@/ui/kit';
import { RiskBadge, StatusBadge } from '@/ui/orderBits';

type Filter = 'all' | Exclude<Risk, 'new'>;

export function Customers() {
  const { customers, t, fmt } = useApp();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return customers.filter((c) => (filter === 'all' || c.risk === filter) && (!q || `${c.name} ${c.phone} ${c.district}`.toLowerCase().includes(q)));
  }, [customers, query, filter]);

  return (
    <>
      <PageHeader title={t('customers.title')} sub={t('customers.sub')} />

      {customers.length === 0 ? (
        <EmptyState
          icon={Users}
          title={t('customers.empty')}
          body={t('customers.emptySub')}
          action={
            <Link to="/orders/new" className={btn('primary')}>
              {t('nav.newOrder')}
            </Link>
          }
        />
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-end gap-3">
            <div className="relative min-w-0 flex-1 basis-64">
              <label htmlFor="customer-search" className="sr-only">
                {t('customers.search')}
              </label>
              <Search size={18} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" aria-hidden />
              <input
                id="customer-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('customers.search')}
                className="block min-h-11 w-full rounded-xl border border-edge bg-white py-2 pr-3 pl-10 placeholder:text-muted/80"
              />
            </div>
            <Segmented
              legend={t('customers.filter')}
              hideLegend
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'all', label: t('orders.all') },
                { value: 'trusted', label: t('risk.trusted') },
                { value: 'watch', label: t('risk.watch') },
                { value: 'risky', label: t('risk.risky') },
              ]}
            />
          </div>
          <p className="sr-only" role="status">
            {t('customers.count', { n: fmt.num(shown.length) })}
          </p>

          {shown.length === 0 ? (
            <EmptyState icon={Search} title={t('customers.none')} body={t('orders.noneSub')} />
          ) : (
            <ul className="grid gap-3">
              {shown.map((c) => (
                <li key={c.phone} className={card}>
                  <details className="group">
                    <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl p-4 [&::-webkit-details-marker]:hidden">
                      {/* <summary> may only hold phrasing content, hence spans rather than <p>/<div>. */}
                      <span className="block min-w-0 flex-1 basis-52">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-lg font-bold">{c.name}</span>
                          <RiskBadge risk={c.risk} />
                        </span>
                        <span className="tabular block text-sm text-muted">
                          {c.phone}
                          {c.district && ` · ${c.district}`}
                        </span>
                      </span>
                      <span className="tabular text-sm">{t('customers.record', { orders: fmt.num(c.orders.length), delivered: fmt.num(c.delivered), returned: fmt.num(c.returned) })}</span>
                      <span className="tabular block text-right">
                        <span className="block font-display text-lg font-extrabold">{fmt.money(c.spent)}</span>
                        <span className="text-sm text-muted">{t('customers.spent')}</span>
                      </span>
                      <span className="text-sm font-semibold text-jute underline underline-offset-2 group-open:hidden">{t('customers.show')}</span>
                      <span className="hidden text-sm font-semibold text-jute underline underline-offset-2 group-open:inline">{t('customers.hide')}</span>
                    </summary>
                    <ul className="grid gap-1 border-t border-line p-4">
                      {c.orders.map((o) => (
                        <li key={o.id} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <Link to={`/orders/${o.id}`} className="tabular font-semibold text-jute underline underline-offset-2">
                            {fmt.no(o.no)}
                          </Link>
                          <span className="text-sm text-muted">{fmt.date(o.createdAt)}</span>
                          <StatusBadge status={o.status} />
                          <span className="tabular ml-auto font-semibold">{fmt.money(orderTotal(o))}</span>
                        </li>
                      ))}
                    </ul>
                  </details>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-5 max-w-2xl text-sm text-muted">{t('customers.how')}</p>
        </>
      )}
    </>
  );
}
