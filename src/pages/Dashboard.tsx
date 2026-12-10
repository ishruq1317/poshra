import { ArrowRight, CalendarClock, ClipboardPaste, HandCoins, Inbox, PackageCheck, PartyPopper, ShieldAlert, Truck, TriangleAlert, Wallet } from 'lucide-react';
import { lazy, Suspense, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { useApp } from '@/app/store';
import { lowStock, summarize } from '@/domain/insights';
import { sum } from '@/domain/order';
import { cashWithCourier } from '@/domain/payouts';
import { expiringSoon, supplierAccounts } from '@/domain/supply';
import type { Key } from '@/i18n';
import { ORDER_SAMPLES, orderSamples } from '@/parser/samples';
import { BarChart } from '@/ui/BarChart';
import { Button, btn, card, PageHeader, ScrollArea, Segmented } from '@/ui/kit';

const DAY = 86_400_000;
const OrdersMap = lazy(() => import('@/map/BdMap').then((m) => ({ default: m.OrdersMap })));

/** A balance that sits outside the seller's hands, linking to the page that settles it. */
function Owed({ to, icon, label, value, note }: { to: string; icon: ReactNode; label: string; value: string; note: string }) {
  return (
    <li>
      <Link to={to} className={`${card} flex h-full items-center gap-3 p-4 hover:border-jute`}>
        {icon}
        <span className="min-w-0">
          <span className="block text-sm font-semibold text-muted">{label}</span>
          <span className="tabular block font-display text-2xl font-extrabold">{value}</span>
          <span className="block text-sm text-muted">{note}</span>
        </span>
        <ArrowRight size={18} className="ml-auto shrink-0 text-muted" aria-hidden />
      </Link>
    </li>
  );
}

function Tile({ label, value, note, tone = 'plain' }: { label: string; value: string; note?: ReactNode; tone?: 'plain' | 'good' | 'bad' }) {
  const look = tone === 'good' ? 'border-jute bg-jute-soft' : tone === 'bad' ? 'border-alta/40 bg-alta-soft' : 'border-line bg-card';
  return (
    <div className={`rounded-2xl border p-4 shadow-card ${look}`}>
      <dt className="text-sm font-semibold text-muted">{label}</dt>
      <dd className="tabular mt-1 font-display text-2xl font-extrabold sm:text-3xl">{value}</dd>
      {note && <dd className="mt-1 text-sm text-muted">{note}</dd>}
    </div>
  );
}

export function Dashboard() {
  const { settings, orders, payments, products, customers, expenses, payouts, suppliers, stockIns, supplierPayments, t, fmt } = useApp();
  const navigate = useNavigate();
  const [days, setDays] = useState<'7' | '30'>('7');
  const [message, setMessage] = useState('');
  const [now] = useState(Date.now);

  const s = useMemo(() => summarize(orders, payments, settings, Number(days), now, expenses), [orders, payments, settings, days, now, expenses]);
  const from = new Date(now).setHours(0, 0, 0, 0) - (Number(days) - 1) * DAY;
  const periodOrders = useMemo(() => orders.filter((o) => o.createdAt >= from), [orders, from]);
  const withCourier = useMemo(() => cashWithCourier(orders, payments, payouts, settings), [orders, payments, payouts, settings]);
  const owing = useMemo(() => supplierAccounts(suppliers, stockIns, supplierPayments).filter((a) => a.due > 0), [suppliers, stockIns, supplierPayments]);
  const samples = orderSamples(settings.demoShop);
  // Whatever is left between "profit on goods" and "what stayed" after return losses is the delivery side:
  // fees collected from customers minus courier bills and COD handling.
  const deliveryNet = s.trueProfit - s.grossProfit + s.returnLeak;

  const todo = useMemo(() => {
    const risky = new Set(customers.filter((c) => c.risk === 'risky').map((c) => c.phone));
    return {
      fresh: orders.filter((o) => o.status === 'new'),
      stuck: orders.filter((o) => o.status === 'shipped' && now - o.updatedAt > 3 * DAY),
      riskyOpen: orders.filter((o) => (o.status === 'new' || o.status === 'confirmed') && risky.has(o.phone)),
      low: lowStock(products),
      expiring: expiringSoon(products, stockIns, now),
    };
  }, [orders, customers, products, stockIns, now]);
  const nothingToDo = !todo.fresh.length && !todo.stuck.length && !todo.riskyOpen.length && !todo.low.length && !todo.expiring.length;

  const read = (text: string) => navigate('/orders/new', { state: { message: text } });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    read(message);
  };

  const sampleLabel: Record<(typeof ORDER_SAMPLES)[number]['id'], Key> = { english: 'paste.sample.english', bangla: 'paste.sample.bangla', banglish: 'paste.sample.banglish' };

  return (
    <>
      <PageHeader title={t('home.title', { shop: settings.shopName })} sub={t('home.sub')} />

      <section aria-labelledby="paste-title" className="on-dark relative overflow-hidden rounded-3xl bg-jute-deep p-5 text-paper shadow-lift sm:p-7">
        <div className="flex items-start gap-3">
          <ClipboardPaste size={32} className="mt-1 shrink-0 text-marigold" aria-hidden />
          <div>
            <h2 id="paste-title" className="text-2xl font-extrabold sm:text-3xl">
              {t('home.paste.title')}
            </h2>
            <p className="mt-1 max-w-2xl text-paper/90">{t('home.paste.sub')}</p>
          </div>
        </div>
        <form onSubmit={submit} className="mt-4">
          <label htmlFor="home-paste" className="sr-only">
            {t('paste.label')}
          </label>
          <textarea
            id="home-paste"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={3}
            placeholder={t(settings.demoShop === 'produce' ? 'paste.placeholder.produce' : 'paste.placeholder')}
            className="block w-full rounded-2xl border-2 border-transparent bg-card p-4 text-ink placeholder:text-muted"
          />
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-paper/90">{t('paste.try')}</span>
            {samples.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => read(sample.text)}
                className="min-h-9 rounded-full border border-paper/50 px-3 text-sm font-semibold hover:bg-white/10"
              >
                {t(sampleLabel[sample.id])}
              </button>
            ))}
            <Button type="submit" variant="accent" className="ml-auto">
              {t('paste.read')}
              <ArrowRight size={20} aria-hidden />
            </Button>
          </div>
        </form>
        <div className="stitch mt-5 opacity-70" />
        <p className="mt-3 text-sm text-paper/85">{t('home.paste.private')}</p>
      </section>

      <section aria-labelledby="needs-title" className="mt-8">
        <h2 id="needs-title" className="mb-3 text-2xl font-bold">
          {t('home.needs.title')}
        </h2>
        {nothingToDo ? (
          <p className={`${card} flex items-center gap-3 p-4 font-semibold`}>
            <PartyPopper size={22} className="text-jute" aria-hidden />
            {t('home.needs.none')}
          </p>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {todo.fresh.length > 0 && (
              <li>
                <Link to="/orders?status=new" className={`${card} flex h-full items-center gap-3 p-4 hover:border-jute`}>
                  <Inbox size={24} className="shrink-0 text-amber-ink" aria-hidden />
                  <span>
                    <span className="block font-bold">{t('home.needs.new', { n: fmt.num(todo.fresh.length) })}</span>
                    <span className="text-sm text-muted">{t('home.needs.newSub')}</span>
                  </span>
                  <ArrowRight size={18} className="ml-auto shrink-0 text-muted" aria-hidden />
                </Link>
              </li>
            )}
            {todo.riskyOpen.map((o) => (
              <li key={o.id}>
                <Link to={`/orders/${o.id}`} className={`${card} flex h-full items-center gap-3 border-alta/40 p-4 hover:border-alta`}>
                  <ShieldAlert size={24} className="shrink-0 text-alta" aria-hidden />
                  <span>
                    <span className="block font-bold">{t('home.needs.risky', { name: o.customerName, no: fmt.no(o.no) })}</span>
                    <span className="text-sm text-muted">{t('home.needs.riskySub')}</span>
                  </span>
                  <ArrowRight size={18} className="ml-auto shrink-0 text-muted" aria-hidden />
                </Link>
              </li>
            ))}
            {todo.stuck.length > 0 && (
              <li>
                <Link to="/orders?status=shipped" className={`${card} flex h-full items-center gap-3 p-4 hover:border-jute`}>
                  <Truck size={24} className="shrink-0 text-neel" aria-hidden />
                  <span>
                    <span className="block font-bold">{t('home.needs.stuck', { n: fmt.num(todo.stuck.length) })}</span>
                    <span className="text-sm text-muted">{t('home.needs.stuckSub')}</span>
                  </span>
                  <ArrowRight size={18} className="ml-auto shrink-0 text-muted" aria-hidden />
                </Link>
              </li>
            )}
            {todo.expiring.length > 0 && (
              <li>
                <Link to="/suppliers" className={`${card} flex h-full items-center gap-3 border-marigold p-4 hover:border-amber-ink`}>
                  <CalendarClock size={24} className="shrink-0 text-amber-ink" aria-hidden />
                  <span>
                    <span className="block font-bold">{t('home.needs.expiring', { n: fmt.num(todo.expiring.length) })}</span>
                    <span className="text-sm text-muted">{todo.expiring.map((x) => `${x.product.name}: ${fmt.num(x.qty)}${x.product.unit === 'kg' ? ` ${t('unit.kg')}` : ''} · ${fmt.date(x.bestBefore)}`).join(' · ')}</span>
                  </span>
                  <ArrowRight size={18} className="ml-auto shrink-0 text-muted" aria-hidden />
                </Link>
              </li>
            )}
            {todo.low.length > 0 && (
              <li>
                <Link to="/products" className={`${card} flex h-full items-center gap-3 p-4 hover:border-jute`}>
                  <TriangleAlert size={24} className="shrink-0 text-amber-ink" aria-hidden />
                  <span>
                    <span className="block font-bold">{t('home.needs.low', { n: fmt.num(todo.low.length) })}</span>
                    <span className="text-sm text-muted">{todo.low.map((p) => `${p.name} (${fmt.num(p.stock)})`).join(' · ')}</span>
                  </span>
                  <ArrowRight size={18} className="ml-auto shrink-0 text-muted" aria-hidden />
                </Link>
              </li>
            )}
          </ul>
        )}
      </section>

      <section aria-labelledby="money-title" className="mt-10">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <h2 id="money-title" className="text-2xl font-bold">
            {t('home.money.title')}
          </h2>
          <Segmented
            legend={t('home.period')}
            hideLegend
            value={days}
            onChange={setDays}
            options={[
              { value: '7', label: t('home.period.7') },
              { value: '30', label: t('home.period.30') },
            ]}
          />
        </div>

        {s.orders === 0 ? (
          <div className="stitch-border grid justify-items-center gap-2 rounded-2xl px-6 py-10 text-center">
            <PackageCheck size={36} className="text-jute" aria-hidden />
            <p className="font-display text-xl font-bold">{t('home.money.empty')}</p>
            <p className="max-w-md text-muted">{t('home.money.emptySub')}</p>
            <Link to="/orders/new" className={`${btn('primary')} mt-2`}>
              {t('nav.newOrder')}
            </Link>
          </div>
        ) : (
          <>
            <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Tile label={t('home.kpi.orders')} value={fmt.num(s.orders)} note={t('home.kpi.ordersNote', { delivered: fmt.num(s.delivered), returned: fmt.num(s.returned) })} />
              <Tile label={t('home.kpi.sales')} value={fmt.money(s.sales)} note={t('home.kpi.salesNote')} />
              <Tile label={t('home.kpi.true')} value={fmt.money(s.trueProfit)} note={t('home.kpi.trueNote')} tone="good" />
              <Tile
                label={t('home.kpi.leak')}
                value={fmt.money(s.returnLeak)}
                note={t('home.kpi.leakNote', { rate: fmt.pct(s.returnRate) })}
                tone={s.returnLeak > 0 ? 'bad' : 'plain'}
              />
            </dl>

            {(withCourier.length > 0 || owing.length > 0) && (
              <ul className="mt-3 grid gap-3 md:grid-cols-2" aria-label={t('home.cash.title')}>
                {withCourier.length > 0 && (
                  <Owed
                    to="/money"
                    icon={<Wallet size={26} className="shrink-0 text-neel" aria-hidden />}
                    label={t('home.cash.courier')}
                    value={fmt.money(sum(withCourier.map((x) => x.expected)))}
                    note={t('home.cash.courierNote', { n: fmt.num(withCourier.length) })}
                  />
                )}
                {owing.length > 0 && (
                  <Owed
                    to="/suppliers"
                    icon={<HandCoins size={26} className="shrink-0 text-amber-ink" aria-hidden />}
                    label={t('home.cash.suppliers')}
                    value={fmt.money(sum(owing.map((a) => a.due)))}
                    note={t('home.cash.suppliersNote', { n: fmt.num(owing.length) })}
                  />
                )}
              </ul>
            )}

            <div className="mt-4 grid gap-4 lg:grid-cols-5">
              <div className={`${card} p-5 lg:col-span-3`}>
                <h3 className="text-lg font-bold">{t('home.chart.title')}</h3>
                <p className="mb-3 text-sm text-muted">{t('home.chart.sub')}</p>
                <BarChart
                  bars={s.series.map((p) => ({
                    key: p.day,
                    label: fmt.date(p.day),
                    value: p.sales,
                    detail: t('home.chart.tip', { sales: fmt.money(p.sales), orders: fmt.num(p.orders) }),
                  }))}
                  summary={t('home.chart.summary', { days: fmt.num(Number(days)), sales: fmt.money(s.sales), delivered: fmt.num(s.delivered) })}
                  formatValue={fmt.money}
                />
                <details className="mt-3">
                  <summary className="cursor-pointer rounded-lg text-sm font-semibold text-jute">{t('home.chart.table')}</summary>
                  <ScrollArea label={t('home.chart.title')} className="mt-2 max-h-64 rounded-lg border border-line">
                    <table className="tabular w-full text-sm">
                      <caption className="sr-only">{t('home.chart.title')}</caption>
                      <thead className="sticky top-0 bg-paper text-left">
                        <tr>
                          <th scope="col" className="px-3 py-2">
                            {t('home.chart.day')}
                          </th>
                          <th scope="col" className="px-3 py-2 text-right">
                            {t('home.kpi.orders')}
                          </th>
                          <th scope="col" className="px-3 py-2 text-right">
                            {t('home.kpi.sales')}
                          </th>
                          <th scope="col" className="px-3 py-2 text-right">
                            {t('home.kpi.true')}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {s.series.map((p) => (
                          <tr key={p.day} className="border-t border-line">
                            <th scope="row" className="px-3 py-1.5 text-left font-normal">
                              {fmt.date(p.day)}
                            </th>
                            <td className="px-3 py-1.5 text-right">{fmt.num(p.orders)}</td>
                            <td className="px-3 py-1.5 text-right">{fmt.money(p.sales)}</td>
                            <td className="px-3 py-1.5 text-right">{fmt.money(p.profit)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </ScrollArea>
                </details>
              </div>

              <div className={`${card} p-5 lg:col-span-2`}>
                <h3 className="text-lg font-bold">{t('home.truth.title')}</h3>
                <p className="mb-3 text-sm text-muted">{t('home.truth.sub')}</p>
                <dl className="tabular grid gap-2 [&_dd]:whitespace-nowrap">
                  <div className="flex items-baseline justify-between gap-3">
                    <dt>{t('home.truth.gross')}</dt>
                    <dd className="font-semibold">{fmt.money(s.grossProfit)}</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-3">
                    <dt>{t('home.truth.delivery')}</dt>
                    <dd className="font-semibold">{fmt.money(deliveryNet)}</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-3">
                    <dt>{t('home.truth.returns')}</dt>
                    <dd className={`font-semibold ${s.returnLeak > 0 ? 'text-alta' : ''}`}>{fmt.money(-s.returnLeak)}</dd>
                  </div>
                  <div className="mt-1 flex items-baseline justify-between gap-3 border-t-2 border-dashed border-marigold pt-3">
                    <dt className="font-bold">{t('home.truth.kept')}</dt>
                    <dd className="font-display text-2xl font-extrabold text-jute-deep">{fmt.money(s.trueProfit)}</dd>
                  </div>
                  {s.spent > 0 && (
                    <>
                      <div className="flex items-baseline justify-between gap-3">
                        <dt>
                          <Link to="/money" className="underline decoration-line underline-offset-2 hover:decoration-jute">
                            {t('home.truth.spent', { ads: fmt.money(s.ads) })}
                          </Link>
                        </dt>
                        <dd className="font-semibold text-alta">{fmt.money(-s.spent)}</dd>
                      </div>
                      <div className="flex items-baseline justify-between gap-3 rounded-lg bg-jute-soft px-2 py-1.5">
                        <dt className="font-bold">{t('home.truth.afterCosts')}</dt>
                        <dd className="font-display text-xl font-extrabold text-jute-deep">{fmt.money(s.kept)}</dd>
                      </div>
                    </>
                  )}
                </dl>
                {s.grossProfit > s.trueProfit && (
                  <p className="mt-3 rounded-lg bg-marigold-soft px-3 py-2 text-sm text-amber-ink">{t('home.truth.gap', { gap: fmt.money(s.grossProfit - s.trueProfit) })}</p>
                )}
              </div>
            </div>

            {s.topProducts.length > 0 && (
              <div className={`${card} mt-4 p-5`}>
                <h3 className="mb-3 text-lg font-bold">{t('home.top.title')}</h3>
                <ol className="grid gap-2">
                  {s.topProducts.map((p, i) => (
                    <li key={p.name} className="flex items-baseline gap-3">
                      <span className="tabular w-5 font-bold text-muted">{fmt.num(i + 1)}</span>
                      <span className="min-w-0 flex-1 truncate font-semibold">{p.name}</span>
                      <span className="tabular text-sm text-muted">{t('home.top.sold', { n: products.find((x) => x.name === p.name)?.unit === 'kg' ? `${fmt.num(p.qty)} ${t('unit.kg')}` : fmt.num(p.qty) })}</span>
                      <span className="tabular w-24 text-right font-semibold">{fmt.money(p.revenue)}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            <div className={`${card} mt-4 p-5`}>
              <h3 className="text-lg font-bold">{t('home.map.title')}</h3>
              <p className="mb-3 text-sm text-muted">{t('home.map.sub')}</p>
              <Suspense fallback={<div className="h-72 animate-pulse rounded-xl bg-paper" />}>
                <OrdersMap orders={periodOrders} />
              </Suspense>
            </div>
          </>
        )}
      </section>
    </>
  );
}
