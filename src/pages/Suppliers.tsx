import { CalendarClock, HandCoins, PackagePlus, Pencil, Phone, Plus, Sprout } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useApp } from '@/app/store';
import { db, newId, receiveStock } from '@/db/db';
import { money, sum } from '@/domain/order';
import { averageCost, expiringSoon, supplierAccounts, type SupplierAccount } from '@/domain/supply';
import type { Supplier } from '@/domain/types';
import { DISTRICTS } from '@/parser/geo';
import { Button, card, dateInput, Dialog, EmptyState, Field, fromDateInput, inputCls, PageHeader, ScrollArea } from '@/ui/kit';
import { useToast } from '@/ui/toast';

const DAY = 86_400_000;

const amount = (text: string): number => {
  const n = Number(text);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

/** The day picked in a date input, at the current time when it is today (keeps today's entries in order). */
const when = (value: string): number => (value === dateInput(Date.now()) ? Date.now() : (fromDateInput(value) ?? Date.now()));

function SupplierDialog({ supplier, onClose }: { supplier: Supplier | null; onClose: () => void }) {
  const { settings, t } = useApp();
  const toast = useToast();
  const [name, setName] = useState(supplier?.name ?? '');
  const [phone, setPhone] = useState(supplier?.phone ?? '');
  const [district, setDistrict] = useState(supplier?.district ?? '');
  const [note, setNote] = useState(supplier?.note ?? '');
  const [error, setError] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError(t('suppliers.err.name'));
    try {
      await db.suppliers.put({ id: supplier?.id ?? newId(), name: name.trim(), phone: phone.trim(), district, note: note.trim() });
      toast(t('suppliers.saved', { name: name.trim() }));
      onClose();
    } catch {
      toast(t('common.saveFailed'), 'error');
    }
  };

  return (
    <Dialog open onClose={onClose} title={supplier ? t('suppliers.edit') : t('suppliers.add')}>
      <form onSubmit={(e) => void submit(e)} noValidate className="grid gap-4">
        <Field label={t('suppliers.name')} error={error}>
          {(c) => <input {...c} className={inputCls} value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('suppliers.phone')}>{(c) => <input {...c} className={inputCls} type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />}</Field>
          <Field label={t('suppliers.district')}>
            {(c) => (
              <select {...c} className={inputCls} value={district} onChange={(e) => setDistrict(e.target.value)}>
                <option value="">{t('form.districtNone')}</option>
                {DISTRICTS.map((d) => (
                  <option key={d.en} value={d.en}>
                    {settings.lang === 'bn' ? d.bn : d.en}
                  </option>
                ))}
              </select>
            )}
          </Field>
        </div>
        <Field label={t('suppliers.note')}>
          {(c) => <textarea {...c} className={inputCls} rows={2} placeholder={t('suppliers.notePlaceholder')} value={note} onChange={(e) => setNote(e.target.value)} />}
        </Field>
        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" variant="primary">
            {t('common.save')}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

/** A batch arrives: stock goes up, the product's cost becomes the new average, and any cash paid is logged. */
function StockInDialog({ productId, supplierId, onClose }: { productId?: string; supplierId?: string; onClose: () => void }) {
  const { products, suppliers, t, fmt } = useApp();
  const toast = useToast();
  const [pid, setPid] = useState(productId ?? '');
  const product = products.find((p) => p.id === pid);
  const [sid, setSid] = useState(supplierId ?? '');
  const [qty, setQty] = useState('');
  const [cost, setCost] = useState(product ? String(product.cost) : '');
  const [received, setReceived] = useState(() => dateInput(Date.now()));
  const [bestBefore, setBestBefore] = useState('');
  const [paid, setPaid] = useState('');
  const [errors, setErrors] = useState<{ product?: string; qty?: string }>({});
  const byKg = product?.unit === 'kg';
  const n = byKg ? money(amount(qty)) : Math.floor(amount(qty));
  const total = money(n * amount(cost));
  const unit = (x: number) => (byKg ? `${fmt.num(x)} ${t('unit.kg')}` : fmt.num(x));

  const pick = (id: string) => {
    setPid(id);
    const p = products.find((x) => x.id === id);
    if (p) setCost(String(p.cost));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const found: typeof errors = {};
    if (!product) found.product = t('stockIn.err.product');
    if (!(n > 0)) found.qty = t('stockIn.err.qty');
    setErrors(found);
    if (!product || Object.keys(found).length) return;
    const bb = fromDateInput(bestBefore);
    try {
      await receiveStock({ productId: product.id, supplierId: sid || null, qty: n, unitCost: amount(cost), at: when(received), ...(bb ? { bestBefore: bb } : {}) }, sid ? Math.min(amount(paid), total) : 0);
      toast(t('stockIn.saved', { qty: unit(n), name: product.name }));
      onClose();
    } catch {
      toast(t('common.saveFailed'), 'error');
    }
  };

  return (
    <Dialog open onClose={onClose} title={t('stockIn.title')}>
      <form onSubmit={(e) => void submit(e)} noValidate className="grid gap-4">
        <Field label={t('stockIn.product')} error={errors.product}>
          {(c) => (
            <select {...c} className={inputCls} value={pid} onChange={(e) => pick(e.target.value)}>
              <option value="">{t('stockIn.pickProduct')}</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label={t('stockIn.supplier')}>
          {(c) => (
            <select {...c} className={inputCls} value={sid} onChange={(e) => setSid(e.target.value)}>
              <option value="">{t('stockIn.noSupplier')}</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          )}
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label={t(byKg ? 'stockIn.qtyKg' : 'stockIn.qty')} error={errors.qty}>
            {(c) => (
              <input {...c} className={`${inputCls} tabular`} type="number" min={0} step={byKg ? 'any' : 1} inputMode={byKg ? 'decimal' : 'numeric'} value={qty} onChange={(e) => setQty(e.target.value)} />
            )}
          </Field>
          <Field label={t(byKg ? 'stockIn.unitCostKg' : 'stockIn.unitCost')}>
            {(c) => <input {...c} className={`${inputCls} tabular`} type="number" min={0} step="any" inputMode="decimal" value={cost} onChange={(e) => setCost(e.target.value)} />}
          </Field>
          <Field label={t('stockIn.date')}>{(c) => <input {...c} className={inputCls} type="date" value={received} onChange={(e) => setReceived(e.target.value)} />}</Field>
          <Field label={t('stockIn.bestBefore')} hint={t('stockIn.bestBeforeHint')}>
            {(c) => <input {...c} className={inputCls} type="date" value={bestBefore} onChange={(e) => setBestBefore(e.target.value)} />}
          </Field>
        </div>
        {sid && (
          <Field label={t('stockIn.paidNow')} hint={t('stockIn.paidHint', { total: fmt.money(total) })}>
            {(c) => (
              <div className="flex gap-2">
                <input {...c} className={`${inputCls} tabular`} type="number" min={0} step="any" inputMode="decimal" value={paid} onChange={(e) => setPaid(e.target.value)} />
                <Button size="sm" onClick={() => setPaid(String(total))} className="shrink-0 self-center">
                  {t('stockIn.paidAll')}
                </Button>
              </div>
            )}
          </Field>
        )}
        {product && n > 0 && (
          <p className="tabular rounded-lg bg-jute-soft px-3 py-2 text-sm text-jute-deep">
            {t('stockIn.preview', {
              from: unit(product.stock),
              to: unit(money(product.stock + n)),
              c1: fmt.money(product.cost),
              c2: fmt.money(averageCost(product, n, amount(cost))),
            })}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" variant="primary">
            <PackagePlus size={18} aria-hidden />
            {t('stockIn.save')}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

function PayDialog({ account, onClose }: { account: SupplierAccount; onClose: () => void }) {
  const { t, fmt } = useApp();
  const toast = useToast();
  const [value, setValue] = useState(String(account.due));
  const [date, setDate] = useState(() => dateInput(Date.now()));
  const [error, setError] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const paid = amount(value);
    if (!paid) return setError(t('supplierPay.err'));
    try {
      await db.supplierPayments.put({ id: newId(), supplierId: account.supplier.id, amount: paid, at: when(date) });
      toast(t('supplierPay.saved', { amount: fmt.money(paid), name: account.supplier.name }));
      onClose();
    } catch {
      toast(t('common.saveFailed'), 'error');
    }
  };

  return (
    <Dialog open onClose={onClose} title={t('supplierPay.title', { name: account.supplier.name })}>
      <form onSubmit={(e) => void submit(e)} noValidate className="grid gap-4">
        <div className="grid grid-cols-2 gap-4">
          <Field label={t('supplierPay.amount')} hint={t('supplierPay.hint', { due: fmt.money(account.due) })} error={error}>
            {(c) => <input {...c} className={`${inputCls} tabular`} type="number" min={0} step="any" inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} />}
          </Field>
          <Field label={t('supplierPay.date')}>{(c) => <input {...c} className={inputCls} type="date" value={date} onChange={(e) => setDate(e.target.value)} />}</Field>
        </div>
        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" variant="primary">
            <HandCoins size={18} aria-hidden />
            {t('suppliers.pay')}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

type Open = { kind: 'supplier'; supplier: Supplier | null } | { kind: 'stock'; productId?: string; supplierId?: string } | { kind: 'pay'; account: SupplierAccount } | null;

export function Suppliers() {
  const { products, suppliers, stockIns, supplierPayments, settings, t, fmt } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  // Products > "Receive stock" opens this page with the product chosen.
  const [open, setOpen] = useState<Open>(() => {
    const receive = (location.state as { receive?: string } | null)?.receive;
    return receive ? { kind: 'stock', productId: receive } : null;
  });
  const close = () => {
    setOpen(null);
    if (location.state) void navigate('.', { replace: true, state: null }); // a reload must not reopen it
  };
  const [now] = useState(Date.now);

  const accounts = useMemo(() => supplierAccounts(suppliers, stockIns, supplierPayments), [suppliers, stockIns, supplierPayments]);
  const expiring = useMemo(() => expiringSoon(products, stockIns, now), [products, stockIns, now]);
  const owed = sum(accounts.map((a) => Math.max(0, a.due)));
  const bought30 = sum(stockIns.filter((b) => b.at >= now - 30 * DAY).map((b) => b.qty * b.unitCost));
  const productName = (id: string) => products.find((p) => p.id === id)?.name ?? '—';
  const qtyOf = (productId: string, qty: number) => (products.find((p) => p.id === productId)?.unit === 'kg' ? `${fmt.num(qty)} ${t('unit.kg')}` : fmt.num(qty));
  const district = (en: string) => (settings.lang === 'bn' ? (DISTRICTS.find((d) => d.en === en)?.bn ?? en) : en);

  return (
    <>
      <PageHeader
        title={t('suppliers.title')}
        sub={t('suppliers.sub')}
        actions={
          <>
            <Button onClick={() => setOpen({ kind: 'supplier', supplier: null })}>
              <Plus size={18} aria-hidden />
              {t('suppliers.add')}
            </Button>
            <Button variant="primary" onClick={() => setOpen({ kind: 'stock' })} disabled={!products.length}>
              <PackagePlus size={18} aria-hidden />
              {t('stockIn.title')}
            </Button>
          </>
        }
      />

      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className={`rounded-2xl border p-4 shadow-card ${owed > 0 ? 'border-marigold bg-marigold-soft' : 'border-line bg-card'}`}>
          <dt className="text-sm font-semibold text-muted">{t('suppliers.owed')}</dt>
          <dd className="tabular mt-1 font-display text-3xl font-extrabold">{fmt.money(owed)}</dd>
        </div>
        <div className={`${card} p-4`}>
          <dt className="text-sm font-semibold text-muted">{t('suppliers.bought30')}</dt>
          <dd className="tabular mt-1 font-display text-3xl font-extrabold">{fmt.money(bought30)}</dd>
        </div>
        <div className={`${card} p-4`}>
          <dt className="text-sm font-semibold text-muted">{t('suppliers.expiringCount')}</dt>
          <dd className="tabular mt-1 font-display text-3xl font-extrabold">{fmt.num(expiring.length)}</dd>
        </div>
      </dl>

      {expiring.length > 0 && (
        <section aria-labelledby="expiring-title" className="mt-6 rounded-2xl border border-marigold bg-marigold-soft p-5 text-amber-ink">
          <h2 id="expiring-title" className="flex items-center gap-2 text-xl font-bold">
            <CalendarClock size={22} aria-hidden />
            {t('suppliers.expiringTitle')}
          </h2>
          <ul className="mt-2 grid gap-1">
            {expiring.map((x) => (
              <li key={x.product.id}>
                <span className="font-semibold">{t('suppliers.expiring', { name: x.product.name, qty: qtyOf(x.product.id, x.qty), date: fmt.date(x.bestBefore) })}</span>{' '}
                {x.daysLeft < 0 ? t('suppliers.expired') : t('suppliers.daysLeft', { n: fmt.num(x.daysLeft) })}
              </li>
            ))}
          </ul>
        </section>
      )}

      {accounts.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            icon={Sprout}
            title={t('suppliers.empty')}
            body={t('suppliers.emptySub')}
            action={
              <Button variant="primary" onClick={() => setOpen({ kind: 'supplier', supplier: null })}>
                {t('suppliers.add')}
              </Button>
            }
          />
        </div>
      ) : (
        <ul className="mt-6 grid gap-3 md:grid-cols-2">
          {accounts.map((a) => (
            <li key={a.supplier.id} className={`${card} flex flex-col gap-3 p-4 ${a.due > 0 ? 'border-marigold' : ''}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="font-display text-lg leading-snug font-bold">{a.supplier.name}</h2>
                  <p className="text-sm text-muted">
                    {[a.supplier.district && district(a.supplier.district), a.supplier.note].filter(Boolean).join(' · ')}
                  </p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setOpen({ kind: 'supplier', supplier: a.supplier })} aria-label={t('suppliers.editAria', { name: a.supplier.name })}>
                  <Pencil size={16} aria-hidden />
                </Button>
              </div>
              <dl className="tabular grid grid-cols-3 gap-2 text-sm">
                <div>
                  <dt className="text-muted">{t('suppliers.bought')}</dt>
                  <dd className="font-bold">{fmt.money(a.bought)}</dd>
                </div>
                <div>
                  <dt className="text-muted">{t('suppliers.paid')}</dt>
                  <dd className="font-bold">{fmt.money(a.paid)}</dd>
                </div>
                <div>
                  <dt className="text-muted">{t(a.due < 0 ? 'suppliers.advance' : 'suppliers.due')}</dt>
                  <dd className={`font-bold ${a.due > 0 ? 'text-alta' : 'text-jute-deep'}`}>{fmt.money(Math.abs(a.due))}</dd>
                </div>
              </dl>
              {a.batches.length > 0 && (
                <details>
                  <summary className="cursor-pointer text-sm font-semibold text-jute">{t('suppliers.batches', { n: fmt.num(a.batches.length) })}</summary>
                  <ul className="mt-2 grid gap-1 text-sm">
                    {a.batches.slice(0, 6).map((b) => (
                      <li key={b.id} className="tabular flex flex-wrap justify-between gap-x-3">
                        <span>
                          {fmt.date(b.at)} · {productName(b.productId)}
                        </span>
                        <span className="text-muted">
                          {qtyOf(b.productId, b.qty)} × {fmt.money(b.unitCost)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </details>
              )}
              <div className="mt-auto flex flex-wrap gap-2 border-t border-line pt-3">
                {a.supplier.phone && (
                  <a href={`tel:${a.supplier.phone}`} className="inline-flex min-h-9 items-center gap-1.5 rounded-xl px-2 text-sm font-semibold text-neel hover:bg-neel-soft">
                    <Phone size={16} aria-hidden />
                    {a.supplier.phone}
                  </a>
                )}
                <Button size="sm" onClick={() => setOpen({ kind: 'stock', supplierId: a.supplier.id })} aria-label={t('suppliers.receiveAria', { name: a.supplier.name })} className="ml-auto">
                  <PackagePlus size={16} aria-hidden />
                  {t('stockIn.short')}
                </Button>
                {a.due > 0 && (
                  <Button size="sm" variant="primary" onClick={() => setOpen({ kind: 'pay', account: a })} aria-label={t('suppliers.payAria', { name: a.supplier.name })}>
                    <HandCoins size={16} aria-hidden />
                    {t('suppliers.pay')}
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {stockIns.length > 0 && (
        <section aria-labelledby="history-title" className={`${card} mt-6 p-5`}>
          <h2 id="history-title" className="mb-3 text-xl font-bold">
            {t('suppliers.history')}
          </h2>
          <ScrollArea label={t('suppliers.history')} className="max-h-96 rounded-lg border border-line">
            <table className="tabular w-full text-sm">
              <thead className="sticky top-0 bg-paper text-left">
                <tr>
                  <th scope="col" className="px-3 py-2">
                    {t('suppliers.col.date')}
                  </th>
                  <th scope="col" className="px-3 py-2">
                    {t('suppliers.col.product')}
                  </th>
                  <th scope="col" className="px-3 py-2">
                    {t('stockIn.supplier')}
                  </th>
                  <th scope="col" className="px-3 py-2 text-right">
                    {t('suppliers.col.qty')}
                  </th>
                  <th scope="col" className="px-3 py-2 text-right">
                    {t('suppliers.col.total')}
                  </th>
                  <th scope="col" className="px-3 py-2">
                    {t('stockIn.bestBefore')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {stockIns.map((b) => (
                  <tr key={b.id} className="border-t border-line">
                    <td className="px-3 py-1.5 whitespace-nowrap">{fmt.date(b.at)}</td>
                    <th scope="row" className="px-3 py-1.5 text-left font-semibold">
                      {productName(b.productId)}
                    </th>
                    <td className="px-3 py-1.5">{suppliers.find((s) => s.id === b.supplierId)?.name ?? t('suppliers.ownStock')}</td>
                    <td className="px-3 py-1.5 text-right whitespace-nowrap">
                      {qtyOf(b.productId, b.qty)} × {fmt.money(b.unitCost)}
                    </td>
                    <td className="px-3 py-1.5 text-right">{fmt.money(b.qty * b.unitCost)}</td>
                    <td className="px-3 py-1.5 whitespace-nowrap">{b.bestBefore ? fmt.date(b.bestBefore) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ScrollArea>
        </section>
      )}

      {open?.kind === 'supplier' && <SupplierDialog supplier={open.supplier} onClose={close} />}
      {open?.kind === 'stock' && <StockInDialog productId={open.productId} supplierId={open.supplierId} onClose={close} />}
      {open?.kind === 'pay' && <PayDialog account={open.account} onClose={close} />}
    </>
  );
}
