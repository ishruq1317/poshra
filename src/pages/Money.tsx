import { CheckCircle2, FileUp, History, Megaphone, ReceiptText, Trash2, TriangleAlert, Truck, Wallet, CircleHelp } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { useApp } from '@/app/store';
import { db, newId, recordPayouts } from '@/db/db';
import { codDue, courierBill, money, paidFor, sum } from '@/domain/order';
import { cashWithCourier, checkPayouts, readPayoutSheet, totalShort, type PayoutStatus } from '@/domain/payouts';
import { EXPENSE_KINDS, type Expense, type ExpenseKind, type Order, type Payment, type Settings } from '@/domain/types';
import { Badge, Button, card, ConfirmDialog, dateInput, Field, fromDateInput, inputCls, PageHeader, ScrollArea, Segmented, type Tone } from '@/ui/kit';
import { useToast } from '@/ui/toast';

const DAY = 86_400_000;

const STATUS: Record<PayoutStatus, { tone: Tone; icon: typeof CheckCircle2 }> = {
  ok: { tone: 'jute', icon: CheckCircle2 },
  short: { tone: 'alta', icon: TriangleAlert },
  unknown: { tone: 'marigold', icon: CircleHelp },
  notDelivered: { tone: 'marigold', icon: Truck },
  already: { tone: 'neutral', icon: History },
};

/**
 * A payout sheet in the shape couriers' merchant panels export, built from the shop's own unsettled parcels:
 * one is short-paid by ৳50 and one invoice is not the shop's, so every check has something to show.
 */
function sampleSheet(orders: readonly Order[], payments: readonly Payment[], s: Settings, due: ReturnType<typeof cashWithCourier>): string {
  const rows = due.slice(0, 6).map(({ order, expected }, i) => {
    const collected = codDue(order, paidFor(order.id, payments));
    const charge = courierBill(order, s);
    const fee = money((collected * s.codFeePct) / 100);
    return [order.no, `"${order.customerName}"`, collected, charge, fee, i === 1 ? money(expected - 50) : expected].join(',');
  });
  const stranger = Math.max(...orders.map((o) => o.no), 1000) + 37;
  return ['Invoice,Recipient,Collected Amount,Delivery Charge,COD Charge,Payout Amount', ...rows, `${stranger},"Rahim Mia",1250,130,12.5,1107.5`].join('\n');
}

function PayoutCheck() {
  const { orders, payments, payouts, settings, t, fmt } = useApp();
  const toast = useToast();
  const [text, setText] = useState('');
  const [now] = useState(Date.now);
  const withCourier = useMemo(() => cashWithCourier(orders, payments, payouts, settings), [orders, payments, payouts, settings]);

  const result = useMemo(() => {
    if (!text.trim()) return null;
    try {
      return { report: checkPayouts(readPayoutSheet(text), orders, payments, payouts, settings, now) };
    } catch (e) {
      const [code, n] = (e instanceof Error ? e.message : '').split(':');
      return { error: code === 'row' ? t('money.err.row', { n: n ?? '' }) : code === 'noInvoice' || code === 'noAmount' ? t(`money.err.${code}`) : t('money.err.empty') };
    }
  }, [text, orders, payments, payouts, settings, now, t]);

  const report = result && 'report' in result ? result.report : null;
  const toRecord = report ? report.rows.filter((r) => r.order && (r.status === 'ok' || r.status === 'short')) : [];
  const count = (st: PayoutStatus) => report?.rows.filter((r) => r.status === st).length ?? 0;

  const open = async (file: File | undefined) => {
    if (file) setText(await file.text());
  };
  const record = async () => {
    try {
      await recordPayouts(
        toRecord.map((r) => ({ orderId: r.order!.id, amount: r.row.amount })),
        new Date().getTime(),
      );
      toast(t('money.sheet.recorded', { n: fmt.num(toRecord.length) }));
      setText('');
    } catch {
      toast(t('common.saveFailed'), 'error');
    }
  };

  return (
    <section aria-labelledby="sheet-title" className={`${card} p-5`}>
      <h2 id="sheet-title" className="flex items-center gap-2 text-xl font-bold">
        <ReceiptText size={22} className="text-neel" aria-hidden />
        {t('money.sheet.title')}
      </h2>
      <p className="mt-1 mb-3 max-w-3xl text-sm text-muted">{t('money.sheet.sub')}</p>
      <Field label={t('money.sheet.label')} error={result && 'error' in result ? result.error : undefined}>
        {(c) => <textarea {...c} className={`${inputCls} font-mono text-sm`} rows={5} value={text} onChange={(e) => setText(e.target.value)} placeholder="Invoice, Collected Amount, Delivery Charge, Payout Amount…" />}
      </Field>
      <div className="mt-2 flex flex-wrap gap-2">
        <label className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-edge bg-white px-3 text-sm font-semibold hover:bg-jute-soft has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-jute">
          <FileUp size={16} aria-hidden />
          {t('money.sheet.open')}
          <input type="file" accept=".csv,.txt,text/csv,text/plain" className="sr-only" onChange={(e) => void open(e.target.files?.[0])} />
        </label>
        <Button size="sm" onClick={() => setText(sampleSheet(orders, payments, settings, withCourier))} disabled={!withCourier.length}>
          {t('money.sheet.sample')}
        </Button>
        {text && (
          <Button size="sm" variant="ghost" onClick={() => setText('')}>
            {t('money.sheet.clear')}
          </Button>
        )}
      </div>

      {report && (
        <div className="mt-5 grid gap-3" data-testid="payout-report">
          <p className="font-semibold" role="status">
            {t('money.sheet.summary', { rows: fmt.num(report.rows.length), ok: fmt.num(count('ok')), short: fmt.num(count('short')) })}{' '}
            {count('short') > 0 && <span className="text-alta">{t('money.sheet.shortTotal', { amount: fmt.money(totalShort(report)) })}</span>}
          </p>
          <ScrollArea label={t('money.sheet.title')} className="rounded-lg border border-line">
            <table className="tabular w-full text-sm">
              <thead className="bg-paper text-left">
                <tr>
                  <th scope="col" className="px-3 py-2">
                    {t('money.col.order')}
                  </th>
                  <th scope="col" className="px-3 py-2">
                    {t('money.col.customer')}
                  </th>
                  <th scope="col" className="px-3 py-2 text-right">
                    {t('money.col.paid')}
                  </th>
                  <th scope="col" className="px-3 py-2 text-right">
                    {t('money.col.expected')}
                  </th>
                  <th scope="col" className="px-3 py-2">
                    {t('money.col.status')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {report.rows.map((r, i) => {
                  const look = STATUS[r.status];
                  return (
                    <tr key={`${r.row.no}-${i}`} className={`border-t border-line ${r.status === 'short' ? 'bg-alta-soft/50' : ''}`}>
                      <th scope="row" className="px-3 py-1.5 text-left font-semibold">
                        {r.order ? <Link to={`/orders/${r.order.id}`} className="text-jute underline underline-offset-2">{fmt.no(r.row.no)}</Link> : fmt.no(r.row.no)}
                      </th>
                      <td className="px-3 py-1.5">{r.order?.customerName ?? '—'}</td>
                      <td className="px-3 py-1.5 text-right">{fmt.money(r.row.amount)}</td>
                      <td className="px-3 py-1.5 text-right">{r.order ? fmt.money(r.expected) : '—'}</td>
                      <td className="px-3 py-1.5">
                        <Badge tone={look.tone} icon={look.icon}>
                          {r.status === 'short' ? t('money.status.short', { amount: fmt.money(-r.gap) }) : t(`money.status.${r.status}`)}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </ScrollArea>
          {report.missing.length > 0 && (
            <div className="rounded-xl bg-marigold-soft p-3 text-sm text-amber-ink">
              <p className="font-semibold">{t('money.sheet.missing', { n: fmt.num(report.missing.length) })}</p>
              <p className="tabular mt-1">{report.missing.map((m) => `${fmt.no(m.order.no)} ${m.order.customerName} (${fmt.money(m.expected)})`).join(' · ')}</p>
            </div>
          )}
          {toRecord.length > 0 && (
            <div>
              <Button variant="primary" onClick={() => void record()}>
                <Wallet size={18} aria-hidden />
                {t('money.sheet.record', { n: fmt.num(toRecord.length) })}
              </Button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function Costs() {
  const { expenses, t, fmt } = useApp();
  const toast = useToast();
  const [kind, setKind] = useState<ExpenseKind>('ads');
  const [value, setValue] = useState('');
  const [date, setDate] = useState(() => dateInput(Date.now()));
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [removing, setRemoving] = useState<Expense | null>(null);
  const [now] = useState(Date.now);
  const recent = expenses.filter((e) => e.at >= now - 30 * DAY);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const spent = Number(value);
    if (!(spent > 0)) return setError(t('money.costs.err'));
    setError('');
    const at = date === dateInput(Date.now()) ? Date.now() : (fromDateInput(date) ?? Date.now());
    try {
      await db.expenses.put({ id: newId(), at, kind, amount: money(spent), note: note.trim() });
      toast(t('money.costs.added', { amount: fmt.money(spent), kind: t(`expense.${kind}`) }));
      setValue('');
      setNote('');
    } catch {
      toast(t('common.saveFailed'), 'error');
    }
  };

  return (
    <section aria-labelledby="costs-title" className={`${card} p-5`}>
      <h2 id="costs-title" className="flex items-center gap-2 text-xl font-bold">
        <Megaphone size={22} className="text-alta" aria-hidden />
        {t('money.costs.title')}
      </h2>
      <p className="mt-1 mb-4 text-sm text-muted">{t('money.costs.sub')}</p>

      <form onSubmit={(e) => void submit(e)} noValidate className="grid gap-3 rounded-xl border border-line bg-paper/60 p-4">
        <Segmented legend={t('money.costs.kind')} value={kind} onChange={setKind} options={EXPENSE_KINDS.map((k) => ({ value: k, label: t(`expense.${k}`) }))} />
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label={t('money.costs.amount')} error={error}>
            {(c) => <input {...c} className={`${inputCls} tabular`} type="number" min={0} step="any" inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} />}
          </Field>
          <Field label={t('money.costs.date')}>{(c) => <input {...c} className={inputCls} type="date" value={date} onChange={(e) => setDate(e.target.value)} />}</Field>
          <Field label={t('money.costs.note')}>
            {(c) => <input {...c} className={inputCls} placeholder={t('money.costs.notePlaceholder')} value={note} onChange={(e) => setNote(e.target.value)} />}
          </Field>
        </div>
        <div>
          <Button type="submit" variant="primary">
            {t('money.costs.add')}
          </Button>
        </div>
      </form>

      <h3 className="mt-5 mb-2 font-bold">{t('money.costs.last30')}</h3>
      <dl className="tabular grid grid-cols-2 gap-2 sm:grid-cols-4">
        {EXPENSE_KINDS.map((k) => (
          <div key={k} className="rounded-xl border border-line p-3">
            <dt className="text-sm text-muted">{t(`expense.${k}`)}</dt>
            <dd className="font-display text-xl font-extrabold">{fmt.money(sum(recent.filter((e) => e.kind === k).map((e) => e.amount)))}</dd>
          </div>
        ))}
        <div className="rounded-xl border border-alta/40 bg-alta-soft p-3">
          <dt className="text-sm text-alta">{t('money.costs.total')}</dt>
          <dd className="font-display text-xl font-extrabold text-alta">{fmt.money(sum(recent.map((e) => e.amount)))}</dd>
        </div>
      </dl>

      {expenses.length === 0 ? (
        <p className="mt-4 text-muted">{t('money.costs.none')}</p>
      ) : (
        <ScrollArea label={t('money.costs.title')} className="mt-4 max-h-80 rounded-lg border border-line">
          <table className="tabular w-full text-sm">
            <thead className="sticky top-0 bg-paper text-left">
              <tr>
                <th scope="col" className="px-3 py-2">
                  {t('money.costs.date')}
                </th>
                <th scope="col" className="px-3 py-2">
                  {t('money.costs.kind')}
                </th>
                <th scope="col" className="px-3 py-2">
                  {t('money.costs.note')}
                </th>
                <th scope="col" className="px-3 py-2 text-right">
                  {t('money.costs.amount')}
                </th>
                <th scope="col" className="px-3 py-2">
                  <span className="sr-only">{t('common.delete')}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {expenses.map((e) => (
                <tr key={e.id} className="border-t border-line">
                  <td className="px-3 py-1.5 whitespace-nowrap">{fmt.date(e.at)}</td>
                  <td className="px-3 py-1.5">{t(`expense.${e.kind}`)}</td>
                  <td className="px-3 py-1.5">{e.note || '—'}</td>
                  <td className="px-3 py-1.5 text-right font-semibold">{fmt.money(e.amount)}</td>
                  <td className="px-1 py-0.5 text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setRemoving(e)}
                      aria-label={t('money.costs.deleteAria', { kind: t(`expense.${e.kind}`), amount: fmt.money(e.amount), date: fmt.date(e.at) })}
                      className="px-2 text-alta hover:bg-alta-soft"
                    >
                      <Trash2 size={16} aria-hidden />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollArea>
      )}
      <ConfirmDialog
        open={removing !== null}
        title={t('money.costs.deleteTitle')}
        body={t('money.costs.deleteBody')}
        confirmLabel={t('common.delete')}
        danger
        onConfirm={() => {
          if (removing) void db.expenses.delete(removing.id).then(() => toast(t('money.costs.deleted')));
        }}
        onClose={() => setRemoving(null)}
      />
    </section>
  );
}

export function Money() {
  const { orders, payments, payouts, settings, t, fmt } = useApp();
  const withCourier = useMemo(() => cashWithCourier(orders, payments, payouts, settings), [orders, payments, payouts, settings]);
  const held = sum(withCourier.map((x) => x.expected));

  return (
    <>
      <PageHeader title={t('money.title')} sub={t('money.sub')} />
      <div className="grid gap-6">
        <section aria-labelledby="courier-title" className={`${card} p-5`}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 id="courier-title" className="flex items-center gap-2 text-xl font-bold">
                <Wallet size={22} className="text-neel" aria-hidden />
                {t('money.courier.title')}
              </h2>
              <p className="mt-1 text-sm text-muted">{t('money.courier.sub')}</p>
            </div>
            <p className="tabular font-display text-3xl font-extrabold" data-testid="courier-cash">
              {fmt.money(held)}
            </p>
          </div>
          {withCourier.length === 0 ? (
            <p className="mt-3 text-muted">{t('money.courier.none')}</p>
          ) : (
            <ScrollArea label={t('money.courier.title')} className="mt-3 max-h-72 rounded-lg border border-line">
              <table className="tabular w-full text-sm">
                <thead className="sticky top-0 bg-paper text-left">
                  <tr>
                    <th scope="col" className="px-3 py-2">
                      {t('money.col.order')}
                    </th>
                    <th scope="col" className="px-3 py-2">
                      {t('money.col.customer')}
                    </th>
                    <th scope="col" className="px-3 py-2">
                      {t('money.col.delivered')}
                    </th>
                    <th scope="col" className="px-3 py-2 text-right">
                      {t('money.col.expected')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {withCourier.map(({ order, expected }) => (
                    <tr key={order.id} className="border-t border-line">
                      <th scope="row" className="px-3 py-1.5 text-left font-semibold">
                        <Link to={`/orders/${order.id}`} className="text-jute underline underline-offset-2">
                          {fmt.no(order.no)}
                        </Link>
                      </th>
                      <td className="px-3 py-1.5">{order.customerName}</td>
                      <td className="px-3 py-1.5 whitespace-nowrap">{fmt.date(order.updatedAt)}</td>
                      <td className="px-3 py-1.5 text-right font-semibold">{fmt.money(expected)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </ScrollArea>
          )}
        </section>
        <PayoutCheck />
        <Costs />
      </div>
    </>
  );
}
