import { Copy, MessageCircle, Pencil, Plus, Printer, ShieldCheck, Trash2, TriangleAlert } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useApp } from '@/app/store';
import { addPayment, db, deleteOrder, saveOrder } from '@/db/db';
import { confirmationMessage, whatsappNumber } from '@/domain/messages';
import { allowedMoves, codDue, holdsStock, linesTotal, NEXT_STATUS, orderMoney, orderTotal, paidFor } from '@/domain/order';
import type { Lang, Order, OrderStatus, Provider } from '@/domain/types';
import { copyText } from '@/ui/browser';
import { Button, btn, card, ConfirmDialog, Dialog, Field, inputCls, PageHeader, Segmented } from '@/ui/kit';
import { RiskBadge, StatusBadge } from '@/ui/orderBits';
import { useToast } from '@/ui/toast';
import { NotFound } from './NotFound';

const PROVIDERS: readonly Provider[] = ['bkash', 'nagad', 'rocket', 'cash'];
const PIPELINE: readonly OrderStatus[] = ['new', 'confirmed', 'shipped', 'delivered'];

function PaymentDialog({ order, due, onClose }: { order: Order; due: number; onClose: () => void }) {
  const { payments, orders, t, fmt } = useApp();
  const toast = useToast();
  const [provider, setProvider] = useState<Provider>('bkash');
  const [amount, setAmount] = useState(due > 0 ? String(due) : '');
  const [trxId, setTrxId] = useState('');
  const [error, setError] = useState<{ amount?: string; trxId?: string }>({});

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const value = Number(amount);
    const id = provider === 'cash' ? '' : trxId.trim().toUpperCase();
    const clash = id ? payments.find((p) => p.trxId === id) : undefined;
    const found: typeof error = {};
    if (!Number.isFinite(value) || value <= 0) found.amount = t('pay.err.amount');
    if (provider !== 'cash' && !id) found.trxId = t('pay.err.trx');
    if (clash) found.trxId = t('pay.err.duplicate', { no: fmt.no(orders.find((o) => o.id === clash.orderId)?.no ?? 0) });
    setError(found);
    if (Object.keys(found).length) return;
    try {
      await addPayment({ orderId: order.id, provider, amount: value, trxId: id, sender: order.phone });
      toast(t('pay.saved', { amount: fmt.money(value) }));
      onClose();
    } catch {
      toast(t('common.saveFailed'), 'error');
    }
  };

  return (
    <Dialog open onClose={onClose} title={t('pay.record')}>
      <form onSubmit={(e) => void submit(e)} noValidate className="grid gap-4">
        <Segmented legend={t('pay.method')} value={provider} onChange={setProvider} options={PROVIDERS.map((p) => ({ value: p, label: t(`provider.${p}`) }))} />
        <Field label={t('pay.amount')} error={error.amount}>
          {(c) => <input {...c} className={`${inputCls} tabular`} type="number" min={0} step="any" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />}
        </Field>
        {provider !== 'cash' && (
          <Field label={t('pay.trx')} error={error.trxId} hint={t('pay.trxHint')}>
            {(c) => <input {...c} className={`${inputCls} uppercase`} value={trxId} onChange={(e) => setTrxId(e.target.value)} autoComplete="off" spellCheck={false} />}
          </Field>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" variant="primary">
            {t('pay.save')}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

function Detail({ order }: { order: Order }) {
  const { payments, customers, products, settings, t, fmt } = useApp();
  const toast = useToast();
  const navigate = useNavigate();
  const [payOpen, setPayOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [msgLang, setMsgLang] = useState<Lang>(settings.lang);

  const mine = payments.filter((p) => p.orderId === order.id).sort((a, b) => a.at - b.at);
  const paid = paidFor(order.id, payments);
  const due = codDue(order, paid);
  const customer = customers.find((c) => c.phone === order.phone);
  const next = NEXT_STATUS[order.status];
  const otherMoves = allowedMoves(order.status).filter((s) => s !== next);
  const closed = order.status === 'delivered' || order.status === 'returned';
  const money = orderMoney(closed ? order : { ...order, status: 'delivered' }, paid, settings);
  const message = confirmationMessage(order, paid, settings.shopName, msgLang);
  // Stock is only taken off the shelf at confirmation, so warn before that step, not after.
  const short = holdsStock(order.status)
    ? []
    : order.lines.flatMap((l) => {
        const p = l.productId ? products.find((x) => x.id === l.productId) : undefined;
        return p && p.stock < l.qty ? [{ name: p.name, stock: p.stock }] : [];
      });

  const move = async (status: OrderStatus) => {
    try {
      await saveOrder({ ...order, status });
      toast(t('orders.moved', { no: fmt.no(order.no), status: t(`status.${status}`) }));
    } catch {
      toast(t('common.saveFailed'), 'error');
    }
  };
  const remove = async () => {
    try {
      await deleteOrder(order.id);
      toast(t('detail.deleted', { no: fmt.no(order.no) }));
      await navigate('/orders');
    } catch {
      toast(t('common.saveFailed'), 'error');
    }
  };
  const copy = async () => {
    const ok = await copyText(message);
    toast(t(ok ? 'detail.msg.copied' : 'detail.msg.copyFailed'), ok ? 'ok' : 'error');
  };

  return (
    <>
      <PageHeader
        title={t('detail.title', { no: fmt.no(order.no) })}
        sub={
          <span className="flex flex-wrap items-center gap-2">
            <StatusBadge status={order.status} />
            <span>
              {fmt.date(order.createdAt)}, {fmt.time(order.createdAt)} · {t(order.source === 'paste' ? 'detail.source.paste' : 'detail.source.manual')}
            </span>
          </span>
        }
        actions={
          <>
            <Link to={`/orders/${order.id}/edit`} className={btn()}>
              <Pencil size={18} aria-hidden />
              {t('common.edit')}
            </Link>
            <Link to={`/orders/${order.id}/invoice`} className={btn()}>
              <Printer size={18} aria-hidden />
              {t('detail.invoice')}
            </Link>
            <Button variant="ghost" onClick={() => setDeleteOpen(true)} className="text-alta hover:bg-alta-soft">
              <Trash2 size={18} aria-hidden />
              {t('common.delete')}
            </Button>
          </>
        }
      />

      <div className="grid items-start gap-6 lg:grid-cols-5">
        <div className="grid gap-6 lg:col-span-3">
          <section aria-label={t('detail.slip')} className="receipt bg-card p-5 shadow-card sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-2xl font-bold">{order.customerName}</h2>
                <p>
                  <a href={`tel:${order.phone}`} className="tabular font-semibold text-jute underline underline-offset-2">
                    {order.phone}
                  </a>
                </p>
                <p className="mt-1 text-muted">{order.address}</p>
                <p className="text-muted">
                  {[order.area, order.district].filter(Boolean).join(', ')} · {t(`zone.${order.zone}`)}
                </p>
              </div>
              {customer && (
                <div className="grid justify-items-end gap-1 text-sm">
                  <RiskBadge risk={customer.risk} />
                  <span className="text-muted">{t('detail.history', { delivered: fmt.num(customer.delivered), returned: fmt.num(customer.returned) })}</span>
                </div>
              )}
            </div>
            {customer?.risk === 'risky' && !closed && (
              <p className="mt-3 flex items-start gap-2 rounded-xl bg-alta-soft px-3 py-2 font-semibold text-alta">
                <TriangleAlert size={20} className="mt-0.5 shrink-0" aria-hidden />
                {t('form.known.risky')}
              </p>
            )}

            <div className="stitch my-4" />
            <table className="tabular w-full">
              <caption className="sr-only">{t('form.items')}</caption>
              <thead className="text-left text-sm text-muted">
                <tr>
                  <th scope="col" className="pb-1 font-semibold">
                    {t('detail.col.item')}
                  </th>
                  <th scope="col" className="pb-1 text-right font-semibold">
                    {t('detail.col.qty')}
                  </th>
                  <th scope="col" className="hidden pb-1 text-right font-semibold sm:table-cell">
                    {t('detail.col.price')}
                  </th>
                  <th scope="col" className="pb-1 text-right font-semibold">
                    {t('detail.col.amount')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {order.lines.map((l, i) => (
                  <tr key={i} className="border-t border-line">
                    <th scope="row" className="py-2 pr-2 text-left font-semibold">
                      {l.name}
                    </th>
                    <td className="py-2 text-right">{fmt.num(l.qty)}{l.unit === 'kg' && ` ${t('unit.kg')}`}</td>
                    <td className="hidden py-2 text-right sm:table-cell">{fmt.money(l.price)}</td>
                    <td className="py-2 text-right">{fmt.money(l.qty * l.price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <dl className="tabular mt-3 grid gap-1 border-t border-line pt-3">
              <div className="flex justify-between gap-3">
                <dt className="text-muted">{t('detail.subtotal')}</dt>
                <dd>{fmt.money(linesTotal(order.lines))}</dd>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">{t('form.discount')}</dt>
                  <dd>{fmt.money(-order.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between gap-3">
                <dt className="text-muted">{t('form.deliveryCharge')}</dt>
                <dd>{fmt.money(order.deliveryCharge)}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-3 text-lg font-bold">
                <dt>{t('form.total')}</dt>
                <dd>{fmt.money(orderTotal(order))}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">{t('detail.paid')}</dt>
                <dd>{fmt.money(paid)}</dd>
              </div>
              <div className="mt-1 flex items-baseline justify-between gap-3 rounded-xl bg-marigold-soft px-3 py-2 text-amber-ink">
                <dt className="font-bold">{t('detail.cod')}</dt>
                <dd className="font-display text-2xl font-extrabold">{fmt.money(due)}</dd>
              </div>
            </dl>
            {order.note && (
              <p className="mt-3 text-sm">
                <span className="font-semibold">{t('form.note')}:</span> {order.note}
              </p>
            )}
          </section>

          <section aria-labelledby="msg-h" className={`${card} p-5`}>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 id="msg-h" className="text-xl font-bold">
                  {t('detail.msg.title')}
                </h2>
                <p className="text-sm text-muted">{t('detail.msg.sub')}</p>
              </div>
              <Segmented
                legend={t('detail.msg.lang')}
                hideLegend
                value={msgLang}
                onChange={setMsgLang}
                options={[
                  { value: 'en', label: 'English' },
                  { value: 'bn', label: <span lang="bn">বাংলা</span> },
                ]}
              />
            </div>
            <p lang={msgLang} className="mt-3 rounded-xl bg-white p-3 whitespace-pre-wrap">
              {message}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button variant="primary" onClick={() => void copy()}>
                <Copy size={18} aria-hidden />
                {t('detail.msg.copy')}
              </Button>
              <a href={`https://wa.me/${whatsappNumber(order.phone)}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer" className={btn()}>
                <MessageCircle size={18} aria-hidden />
                {t('detail.msg.whatsapp')}
              </a>
            </div>
          </section>

          {order.rawMessage && (
            <details className={`${card} p-5`}>
              <summary className="cursor-pointer rounded-lg text-lg font-bold">{t('detail.raw')}</summary>
              <p className="mt-3 rounded-xl bg-white p-3 whitespace-pre-wrap">{order.rawMessage}</p>
            </details>
          )}
        </div>

        <div className="grid gap-6 lg:col-span-2">
          <section aria-labelledby="step-h" className={`${card} p-5`}>
            <h2 id="step-h" className="text-xl font-bold">
              {t('detail.step.title')}
            </h2>
            {PIPELINE.includes(order.status) ? (
              <ol className="mt-3 flex gap-1" aria-label={t('detail.step.progress')}>
                {PIPELINE.map((s, i) => {
                  const done = i <= PIPELINE.indexOf(order.status);
                  return (
                    <li key={s} aria-current={s === order.status ? 'step' : undefined} className="min-w-0 flex-1">
                      <span className={`block h-2 rounded-full ${done ? 'bg-jute' : 'bg-line'}`} />
                      <span className={`mt-1 block truncate text-xs ${s === order.status ? 'font-bold text-jute-deep' : 'text-muted'}`}>{t(`status.${s}`)}</span>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="mt-2">
                <StatusBadge status={order.status} />
              </p>
            )}
            {short.length > 0 && (
              <p className="mt-3 flex items-start gap-2 rounded-xl bg-marigold-soft px-3 py-2 text-sm font-semibold text-amber-ink">
                <TriangleAlert size={18} className="mt-0.5 shrink-0" aria-hidden />
                {t('detail.step.short', { items: short.map((s) => `${s.name} (${fmt.num(s.stock)})`).join(', ') })}
              </p>
            )}
            <div className="mt-4 grid gap-2">
              {next && (
                <Button variant="primary" size="lg" onClick={() => void move(next)}>
                  {t(`move.${next}`)}
                </Button>
              )}
              <div className="flex flex-wrap gap-2">
                {otherMoves.map((s) => (
                  <Button key={s} size="sm" onClick={() => void move(s)} className="flex-1">
                    {t(`move.${s}`)}
                  </Button>
                ))}
              </div>
            </div>
            <p className="mt-3 text-sm text-muted">{t('detail.step.stock')}</p>
          </section>

          <section aria-labelledby="pay-h" className={`${card} p-5`}>
            <h2 id="pay-h" className="text-xl font-bold">
              {t('detail.pay.title')}
            </h2>
            {mine.length === 0 ? (
              <p className="mt-2 text-muted">{t('detail.pay.none')}</p>
            ) : (
              <ul className="mt-2 grid gap-2">
                {mine.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 rounded-xl bg-white px-3 py-2">
                    <div className="min-w-0 flex-1">
                      <p className="tabular font-bold">
                        {fmt.money(p.amount)} · {t(`provider.${p.provider}`)}
                      </p>
                      <p className="tabular truncate text-sm text-muted">
                        {p.trxId && `${p.trxId} · `}
                        {fmt.date(p.at)}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={t('detail.pay.remove', { amount: fmt.money(p.amount) })}
                      onClick={() => void db.payments.delete(p.id).then(() => toast(t('detail.pay.removed')))}
                      className="text-alta hover:bg-alta-soft"
                    >
                      <Trash2 size={16} aria-hidden />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              <Button onClick={() => setPayOpen(true)}>
                <Plus size={18} aria-hidden />
                {t('pay.record')}
              </Button>
              <Link to={`/payments?order=${order.id}`} className={btn('ghost')}>
                <ShieldCheck size={18} aria-hidden />
                {t('detail.pay.check')}
              </Link>
            </div>
          </section>

          <section aria-labelledby="earn-h" className={`${card} p-5`}>
            <h2 id="earn-h" className="text-xl font-bold">
              {t(closed ? 'detail.earn.title' : 'detail.earn.titleOpen')}
            </h2>
            {order.status === 'returned' ? (
              <p className="mt-2">
                {t('detail.earn.returned')} <span className="tabular font-display text-xl font-extrabold text-alta">{fmt.money(money.profit)}</span>
              </p>
            ) : (
              <dl className="tabular mt-2 grid gap-1">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">{t('detail.earn.goods')}</dt>
                  <dd>{fmt.money(money.goods)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">{t('detail.earn.cost')}</dt>
                  <dd>{fmt.money(-money.cogs)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">{t('detail.earn.deliveryIn')}</dt>
                  <dd>{fmt.money(money.deliveryIn)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">{t('detail.earn.deliveryOut')}</dt>
                  <dd>{fmt.money(-money.deliveryOut)}</dd>
                </div>
                <div className="mt-1 flex items-baseline justify-between gap-3 border-t border-line pt-2 font-bold">
                  <dt>{t('detail.earn.profit')}</dt>
                  <dd className="font-display text-2xl font-extrabold text-jute-deep">{fmt.money(money.profit)}</dd>
                </div>
              </dl>
            )}
          </section>
        </div>
      </div>

      {payOpen && <PaymentDialog order={order} due={due} onClose={() => setPayOpen(false)} />}
      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => void remove()}
        title={t('detail.delete.title', { no: fmt.no(order.no) })}
        body={t('detail.delete.body')}
        confirmLabel={t('common.delete')}
        danger
      />
    </>
  );
}

export function OrderDetail() {
  const { id } = useParams();
  const { orders } = useApp();
  const order = orders.find((o) => o.id === id);
  return order ? <Detail key={order.id} order={order} /> : <NotFound />;
}
