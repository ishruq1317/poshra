import { ArrowLeft, Printer } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { useApp } from '@/app/store';
import { codDue, linesTotal, orderTotal, paidFor } from '@/domain/order';
import { Button, btn, PageHeader } from '@/ui/kit';
import { Logo } from '@/ui/Logo';
import { NotFound } from './NotFound';

/** A clean sheet to print and tape to the parcel, or save as PDF from the print dialog. */
export function Invoice() {
  const { id } = useParams();
  const { orders, payments, settings, t, fmt } = useApp();
  const order = orders.find((o) => o.id === id);
  if (!order) return <NotFound />;
  const paid = paidFor(order.id, payments);

  return (
    <>
      <div className="no-print">
        <PageHeader
          title={t('invoice.title', { no: fmt.no(order.no) })}
          sub={t('invoice.sub')}
          actions={
            <>
              <Link to={`/orders/${order.id}`} className={btn('ghost')}>
                <ArrowLeft size={18} aria-hidden />
                {t('common.back')}
              </Link>
              <Button variant="primary" onClick={() => window.print()}>
                <Printer size={18} aria-hidden />
                {t('invoice.print')}
              </Button>
            </>
          }
        />
      </div>

      <article className="mx-auto max-w-2xl rounded-2xl border border-line bg-white p-6 shadow-card sm:p-10 print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="font-display text-3xl font-extrabold">{settings.shopName}</p>
            {settings.shopPhone && <p className="tabular text-muted">{settings.shopPhone}</p>}
          </div>
          <div className="text-right">
            <p className="font-display text-2xl font-bold">{t('invoice.word')}</p>
            <p className="tabular font-semibold">{fmt.no(order.no)}</p>
            <p className="text-muted">{fmt.date(order.createdAt)}</p>
          </div>
        </header>
        <div className="stitch my-5" />

        <section aria-labelledby="bill-to">
          <h2 id="bill-to" className="text-sm font-semibold text-muted">
            {t('invoice.to')}
          </h2>
          <p className="text-xl font-bold">{order.customerName}</p>
          <p className="tabular">{order.phone}</p>
          <p>{order.address}</p>
          <p>{[order.area, order.district].filter(Boolean).join(', ')}</p>
        </section>

        <table className="tabular mt-6 w-full">
          <caption className="sr-only">{t('form.items')}</caption>
          <thead className="border-b-2 border-ink text-left">
            <tr>
              <th scope="col" className="py-2">
                {t('detail.col.item')}
              </th>
              <th scope="col" className="py-2 text-right">
                {t('detail.col.qty')}
              </th>
              <th scope="col" className="py-2 text-right">
                {t('detail.col.price')}
              </th>
              <th scope="col" className="py-2 text-right">
                {t('detail.col.amount')}
              </th>
            </tr>
          </thead>
          <tbody>
            {order.lines.map((l, i) => (
              <tr key={i} className="border-b border-line">
                <th scope="row" className="py-2 pr-2 text-left font-normal">
                  {l.name}
                </th>
                <td className="py-2 text-right">{fmt.num(l.qty)}{l.unit === 'kg' && ` ${t('unit.kg')}`}</td>
                <td className="py-2 text-right">{fmt.money(l.price)}</td>
                <td className="py-2 text-right">{fmt.money(l.qty * l.price)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <dl className="tabular mt-4 ml-auto grid max-w-xs gap-1">
          <div className="flex justify-between gap-3">
            <dt>{t('detail.subtotal')}</dt>
            <dd>{fmt.money(linesTotal(order.lines))}</dd>
          </div>
          {order.discount > 0 && (
            <div className="flex justify-between gap-3">
              <dt>{t('form.discount')}</dt>
              <dd>{fmt.money(-order.discount)}</dd>
            </div>
          )}
          <div className="flex justify-between gap-3">
            <dt>{t('form.deliveryCharge')}</dt>
            <dd>{fmt.money(order.deliveryCharge)}</dd>
          </div>
          <div className="flex justify-between gap-3 border-t border-ink pt-1 text-lg font-bold">
            <dt>{t('form.total')}</dt>
            <dd>{fmt.money(orderTotal(order))}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt>{t('detail.paid')}</dt>
            <dd>{fmt.money(paid)}</dd>
          </div>
          <div className="flex justify-between gap-3 border-2 border-ink px-2 py-1 text-lg font-extrabold">
            <dt>{t('detail.cod')}</dt>
            <dd>{fmt.money(codDue(order, paid))}</dd>
          </div>
        </dl>

        {order.note && (
          <p className="mt-6">
            <span className="font-semibold">{t('form.note')}:</span> {order.note}
          </p>
        )}
        <footer className="mt-10 flex items-center justify-between gap-4 text-sm text-muted">
          <p>{t('invoice.thanks')}</p>
          <Logo size={22} />
        </footer>
      </article>
    </>
  );
}
