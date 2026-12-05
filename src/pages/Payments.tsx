import { CircleCheck, CircleX, ScanText, ShieldCheck, TriangleAlert, Wallet } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useApp } from '@/app/store';
import { addPayment } from '@/db/db';
import { codDue, paidFor } from '@/domain/order';
import type { Order } from '@/domain/types';
import type { Key } from '@/i18n';
import { checkPayment, parsePaymentSms, type CheckId, type PaymentCheck } from '@/parser/paymentSms';
import { smsSamples, type SmsSample } from '@/parser/samples';
import { Button, card, EmptyState, Field, inputCls, PageHeader, ScrollArea } from '@/ui/kit';
import { useToast } from '@/ui/toast';

type Level = PaymentCheck['level'];

/** Every check/level pair the checker can produce, mapped to its sentence. */
const CHECK_TEXT: Record<CheckId, Partial<Record<Level, Key>>> = {
  readable: { pass: 'check.readable.pass', fail: 'check.readable.fail' },
  duplicate: { pass: 'check.duplicate.pass', fail: 'check.duplicate.fail' },
  trxShape: { pass: 'check.trxShape.pass', warn: 'check.trxShape.warn' },
  customerCopy: { warn: 'check.customerCopy.warn' },
  receiver: { pass: 'check.receiver.pass', fail: 'check.receiver.fail' },
  fresh: { pass: 'check.fresh.pass', warn: 'check.fresh.warn' },
  amount: { pass: 'check.amount.pass', warn: 'check.amount.warn' },
  sender: { pass: 'check.sender.pass', warn: 'check.sender.warn' },
};
const LEVEL_ICON = { pass: CircleCheck, warn: TriangleAlert, fail: CircleX } as const;
const LEVEL_LOOK: Record<Level, string> = { pass: 'text-jute', warn: 'text-amber-ink', fail: 'text-alta' };
const VERDICT_LOOK: Record<Level, string> = { pass: 'bg-jute-soft text-jute-deep', warn: 'bg-marigold-soft text-amber-ink', fail: 'bg-alta-soft text-alta' };
const SAMPLE_LABEL: Record<SmsSample['id'], Key> = {
  received: 'sms.sample.received',
  advance: 'sms.sample.advance',
  wrongNumber: 'sms.sample.wrongNumber',
  reused: 'sms.sample.reused',
};

export function Payments() {
  const { orders, payments, settings, t, fmt } = useApp();
  const toast = useToast();
  const [params] = useSearchParams();
  const [sms, setSms] = useState('');
  /** '' lets Poshra suggest the order; otherwise the seller's explicit choice. */
  const [chosen, setChosen] = useState(params.get('order') ?? '');
  const [now] = useState(Date.now);

  const dueOf = useMemo(() => {
    const due = new Map(orders.map((o) => [o.id, codDue(o, paidFor(o.id, payments))]));
    return (o: Order) => due.get(o.id) ?? 0;
  }, [orders, payments]);
  const open = useMemo(() => orders.filter((o) => o.status === 'new' || o.status === 'confirmed' || o.status === 'shipped'), [orders]);
  const noOf = useMemo(() => new Map(orders.map((o) => [o.id, o.no])), [orders]);
  const usedTrx = useMemo(() => new Map(payments.filter((p) => p.trxId).map((p) => [p.trxId, noOf.get(p.orderId) ?? 0])), [payments, noOf]);

  const parsed = useMemo(() => (sms.trim() ? parsePaymentSms(sms) : null), [sms]);
  const suggestion = useMemo(() => {
    if (!parsed) return undefined;
    const unpaid = open.filter((o) => dueOf(o) > 0);
    return unpaid.find((o) => o.phone === parsed.sender) ?? unpaid.find((o) => dueOf(o) === parsed.amount);
  }, [parsed, open, dueOf]);
  const order = orders.find((o) => o.id === (chosen || suggestion?.id));

  const checks = parsed
    ? checkPayment(parsed, {
        usedTrx,
        shopPhone: settings.shopPhone,
        order: order ? { due: dueOf(order), phone: order.phone, deliveryCharge: order.deliveryCharge } : undefined,
        now,
      })
    : [];
  const verdict: Level = checks.some((c) => c.level === 'fail') ? 'fail' : checks.some((c) => c.level === 'warn') ? 'warn' : 'pass';
  const VerdictIcon = LEVEL_ICON[verdict];

  const samples = useMemo(() => {
    const target = open.find((o) => dueOf(o) > 0);
    return smsSamples(
      now,
      settings.shopPhone || '01811000000',
      target?.phone ?? '01711000201',
      target ? dueOf(target) : 1500,
      target?.deliveryCharge ?? settings.deliveryCharge.inside,
      payments.find((p) => p.provider === 'bkash')?.trxId,
    );
  }, [open, dueOf, now, settings, payments]);

  const record = async () => {
    if (!parsed || !order || parsed.provider === null || parsed.amount === null) return;
    try {
      await addPayment({ orderId: order.id, provider: parsed.provider, amount: parsed.amount, trxId: parsed.trxId, sender: parsed.sender || order.phone, at: parsed.at });
      toast(t('sms.recorded', { amount: fmt.money(parsed.amount), no: fmt.no(order.no) }));
      setSms('');
      setChosen('');
    } catch {
      toast(t('common.saveFailed'), 'error');
    }
  };

  const recent = useMemo(() => [...payments].sort((a, b) => b.at - a.at).slice(0, 25), [payments]);

  return (
    <>
      <PageHeader title={t('sms.title')} sub={t('sms.sub')} />

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <section aria-labelledby="sms-in" className={`${card} p-5`}>
          <h2 id="sms-in" className="text-xl font-bold">
            {t('sms.paste.title')}
          </h2>
          <label htmlFor="sms-text" className="mt-1 mb-2 block text-sm text-muted">
            {t('sms.paste.label')}
          </label>
          <textarea id="sms-text" value={sms} onChange={(e) => setSms(e.target.value)} rows={5} placeholder={t('sms.paste.placeholder')} className={inputCls} />
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-muted">{t('paste.try')}</span>
            {samples.map((sample) => (
              <button key={sample.id} type="button" onClick={() => setSms(sample.text)} className="min-h-9 rounded-full border border-edge bg-white px-3 text-sm font-semibold hover:bg-jute-soft">
                {t(SAMPLE_LABEL[sample.id])}
              </button>
            ))}
          </div>
          <div className="stitch my-4" />
          <p className="flex items-start gap-2 text-sm text-muted">
            <ShieldCheck size={18} className="mt-0.5 shrink-0 text-jute" aria-hidden />
            {t('sms.honest')}
          </p>
          {!settings.shopPhone && (
            <p className="mt-2 text-sm text-muted">
              {t('sms.noShopPhone')}{' '}
              <Link to="/settings" className="font-semibold text-jute underline underline-offset-2">
                {t('nav.settings')}
              </Link>
            </p>
          )}
        </section>

        <section aria-labelledby="sms-out" aria-live="polite" className={`${card} p-5`}>
          <h2 id="sms-out" className="text-xl font-bold">
            {t('sms.result.title')}
          </h2>
          {!parsed ? (
            <div className="mt-3">
              <p className="text-muted">{t('sms.result.empty')}</p>
              <ul className="mt-3 grid gap-2">
                {(['sms.what.1', 'sms.what.2', 'sms.what.3', 'sms.what.4'] as const).map((k) => (
                  <li key={k} className="flex items-start gap-2">
                    <ScanText size={18} className="mt-1 shrink-0 text-jute" aria-hidden />
                    {t(k)}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <>
              <p className={`mt-3 flex items-center gap-2 rounded-xl px-4 py-3 font-display text-xl font-extrabold ${VERDICT_LOOK[verdict]}`}>
                <VerdictIcon size={26} aria-hidden />
                {t(`sms.verdict.${verdict}`)}
              </p>

              {parsed.provider !== null && parsed.amount !== null && (
                <dl className="tabular mt-4 grid grid-cols-2 gap-x-4 gap-y-2">
                  <div>
                    <dt className="text-sm text-muted">{t('pay.amount')}</dt>
                    <dd className="font-display text-2xl font-extrabold">{fmt.money(parsed.amount)}</dd>
                  </div>
                  <div>
                    <dt className="text-sm text-muted">{t('pay.method')}</dt>
                    <dd className="font-bold">
                      {t(`provider.${parsed.provider}`)} · {t(`sms.direction.${parsed.direction}`)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm text-muted">{t('pay.trx')}</dt>
                    <dd className="font-bold break-all">{parsed.trxId || '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-sm text-muted">{parsed.direction === 'out' ? t('sms.sentTo') : t('sms.from')}</dt>
                    <dd className="font-bold">{(parsed.direction === 'out' ? parsed.receiver : parsed.sender) || '—'}</dd>
                  </div>
                </dl>
              )}

              <ul className="mt-4 grid gap-2">
                {checks.map((c) => {
                  const Icon = LEVEL_ICON[c.level];
                  const key = CHECK_TEXT[c.id][c.level];
                  const detail = c.id === 'amount' ? fmt.money(Number(c.detail)) : c.id === 'duplicate' ? fmt.no(Number(c.detail)) : (c.detail ?? '');
                  return (
                    <li key={c.id} className="flex items-start gap-2">
                      <Icon size={20} className={`mt-0.5 shrink-0 ${LEVEL_LOOK[c.level]}`} aria-hidden />
                      <span>
                        <span className="sr-only">{t(`check.level.${c.level}`)}: </span>
                        {key ? t(key, { detail }) : c.id}
                      </span>
                    </li>
                  );
                })}
              </ul>

              {checks[0]?.level !== 'fail' && (
                <div className="mt-4 grid gap-3 border-t border-line pt-4">
                  <Field label={t('sms.order')} hint={!chosen && suggestion ? t('sms.orderSuggested') : undefined}>
                    {(c) => (
                      <select {...c} className={inputCls} value={order?.id ?? ''} onChange={(e) => setChosen(e.target.value)}>
                        <option value="">{t('sms.orderNone')}</option>
                        {/* An order opened from its own page may already be closed; keep it selectable. */}
                        {(order && !open.includes(order) ? [order, ...open] : open).map((o) => (
                          <option key={o.id} value={o.id}>
                            {fmt.no(o.no)} · {o.customerName} · {t('orders.cod', { amount: fmt.money(dueOf(o)) })}
                          </option>
                        ))}
                      </select>
                    )}
                  </Field>
                  <Button variant="primary" size="lg" onClick={() => void record()} disabled={!order || verdict === 'fail'}>
                    <Wallet size={20} aria-hidden />
                    {order ? t('sms.record', { no: fmt.no(order.no) }) : t('sms.recordNone')}
                  </Button>
                  {verdict === 'fail' && <p className="text-sm font-semibold text-alta">{t('sms.blocked')}</p>}
                </div>
              )}
            </>
          )}
        </section>
      </div>

      <section aria-labelledby="recent-h" className="mt-10">
        <h2 id="recent-h" className="mb-3 text-2xl font-bold">
          {t('sms.recent')}
        </h2>
        {recent.length === 0 ? (
          <EmptyState icon={Wallet} title={t('sms.recentEmpty')} body={t('sms.recentEmptySub')} />
        ) : (
          <ScrollArea label={t('sms.recent')} className={card}>
            <table className="tabular w-full min-w-[34rem] text-left">
              <caption className="sr-only">{t('sms.recent')}</caption>
              <thead className="text-sm text-muted">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    {t('home.chart.day')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    {t('nav.orders')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    {t('pay.method')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    {t('pay.trx')}
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">
                    {t('pay.amount')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {recent.map((p) => (
                  <tr key={p.id} className="border-t border-line">
                    <td className="px-4 py-2.5">{fmt.date(p.at)}</td>
                    <td className="px-4 py-2.5">
                      <Link to={`/orders/${p.orderId}`} className="font-semibold text-jute underline underline-offset-2">
                        {fmt.no(noOf.get(p.orderId) ?? 0)}
                      </Link>
                    </td>
                    <td className="px-4 py-2.5">{t(`provider.${p.provider}`)}</td>
                    <td className="px-4 py-2.5">{p.trxId || '—'}</td>
                    <td className="px-4 py-2.5 text-right font-bold">{fmt.money(p.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ScrollArea>
        )}
      </section>
    </>
  );
}
