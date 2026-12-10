import { ArrowLeft, CalendarClock, Plus, RefreshCw, Save, ShieldAlert, ShieldCheck, Trash2, TriangleAlert } from 'lucide-react';
import { lazy, Suspense, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useApp } from '@/app/store';
import { newId, newOrderStub, saveOrder } from '@/db/db';
import { courierBill, deliveryFor, money, orderMoney, orderTotal, parcelKg } from '@/domain/order';
import { expiringSoon } from '@/domain/supply';
import { ZONES, type Order, type OrderLine, type Zone } from '@/domain/types';
import type { Key } from '@/i18n';
import { DISTRICTS, zoneFor } from '@/parser/geo';
import { findPhones, parseOrder, type Field as ParsedField, type ParsedOrder, type Span, type SpanKind } from '@/parser/parseOrder';
import { ORDER_SAMPLES, orderSamples } from '@/parser/samples';
import { normalize } from '@/parser/text';
import { Button, btn, card, Field, inputCls, PageHeader, Segmented } from '@/ui/kit';
import { RiskBadge } from '@/ui/orderBits';
import { useToast } from '@/ui/toast';

// The map and its data load only when the order form opens, keeping the first screen light.
const DeliveryMap = lazy(() => import('@/map/BdMap').then((m) => ({ default: m.DeliveryMap })));

interface DraftLine {
  key: string;
  productId: string | null;
  name: string;
  qty: string;
  price: string;
  cost: number;
}

/** Form state. Numbers stay as the text the seller typed until the order is saved. */
interface Draft {
  customerName: string;
  phone: string;
  address: string;
  district: string;
  area: string;
  zone: Zone;
  lines: DraftLine[];
  /** null = automatic: the zone rate plus the weight surcharge, following every change to zone or items. */
  deliveryCharge: string | null;
  discount: string;
  note: string;
}

type ErrorField = 'name' | 'phone' | 'address' | 'lines';

const amount = (text: string): number => {
  const n = Number(text);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

function fromParsed(p: ParsedOrder): Draft {
  return {
    customerName: p.customerName,
    phone: p.phone,
    address: p.address,
    district: p.district,
    area: p.area,
    zone: p.zone ?? 'inside',
    lines: p.lines.map((l) => ({ key: newId(), productId: l.productId, name: l.name, qty: String(l.qty), price: l.price ? String(l.price) : '', cost: l.cost })),
    deliveryCharge: null,
    discount: '',
    note: p.note,
  };
}

function fromOrder(o: Order): Draft {
  return {
    customerName: o.customerName,
    phone: o.phone,
    address: o.address,
    district: o.district,
    area: o.area,
    zone: o.zone,
    lines: o.lines.map((l) => ({ key: newId(), productId: l.productId, name: l.name, qty: String(l.qty), price: String(l.price), cost: l.cost })),
    deliveryCharge: String(o.deliveryCharge),
    discount: o.discount ? String(o.discount) : '',
    note: o.note,
  };
}

// Each kind differs by underline style as well as colour, so the legend works without colour vision.
const SPAN_LOOK: Record<SpanKind, string> = {
  name: 'bg-neel-soft text-neel decoration-solid',
  phone: 'bg-jute-soft text-jute-deep decoration-dotted',
  address: 'bg-marigold-soft text-amber-ink decoration-dashed',
  item: 'bg-alta-soft text-alta decoration-double',
};
const SPAN_LABEL: Record<SpanKind, Key> = { name: 'paste.kind.name', phone: 'paste.kind.phone', address: 'paste.kind.address', item: 'paste.kind.item' };
const SAMPLE_LABEL: Record<(typeof ORDER_SAMPLES)[number]['id'], Key> = {
  english: 'paste.sample.english',
  bangla: 'paste.sample.bangla',
  banglish: 'paste.sample.banglish',
};

/** The original message with every part Poshra used marked, so the seller can see why each field was filled. */
function Highlighted({ text, spans }: { text: string; spans: readonly Span[] }) {
  const { t } = useApp();
  const parts: ReactNode[] = [];
  let at = 0;
  for (const s of spans) {
    if (s.start > at) parts.push(text.slice(at, s.start));
    parts.push(
      <mark key={s.start} className={`rounded px-0.5 underline decoration-2 underline-offset-2 ${SPAN_LOOK[s.kind]}`}>
        <span className="sr-only">{t(SPAN_LABEL[s.kind])}: </span>
        {text.slice(s.start, s.end)}
      </mark>,
    );
    at = s.end;
  }
  parts.push(text.slice(at));
  return <p className="text-lg leading-loose break-words whitespace-pre-wrap">{parts}</p>;
}

export function OrderForm({ existing }: { existing?: Order }) {
  const { settings, products, customers, stockIns, t, fmt } = useApp();
  const navigate = useNavigate();
  const toast = useToast();
  const location = useLocation();
  const initialMessage = existing?.rawMessage ?? (location.state as { message?: string } | null)?.message ?? '';

  const [message, setMessage] = useState(initialMessage);
  const [draft, setDraft] = useState<Draft>(() => (existing ? fromOrder(existing) : fromParsed(parseOrder(initialMessage, products))));
  /** True once the seller has edited the form by hand; from then on pasting never overwrites their work. */
  const [touched, setTouched] = useState(Boolean(existing));
  const [errors, setErrors] = useState<Partial<Record<ErrorField, string>>>({});
  const [saving, setSaving] = useState(false);
  const errorSummary = useRef<HTMLDivElement>(null);
  const [now] = useState(Date.now);

  const parsed = useMemo(() => parseOrder(message, products), [message, products]);
  const hasMessage = message.trim() !== '';
  const unsure = new Set<ParsedField>(hasMessage && !touched ? parsed.unsure : []);

  const onMessage = (text: string) => {
    setMessage(text);
    if (!touched) setDraft(fromParsed(parseOrder(text, products)));
  };
  const reread = () => {
    setDraft(fromParsed(parsed));
    setTouched(false);
    setErrors({});
  };
  const edit = (patch: Partial<Draft>) => {
    setDraft((d) => ({ ...d, ...patch }));
    setTouched(true);
  };
  const setZone = (zone: Zone) => edit({ zone, deliveryCharge: null });
  const setDistrict = (district: string, area?: string) => {
    const zone = district ? zoneFor(district) : draft.zone;
    edit({ district, zone, deliveryCharge: null, ...(area === undefined ? {} : { area }) });
  };
  const setLine = (key: string, patch: Partial<DraftLine>) => edit({ lines: draft.lines.map((l) => (l.key === key ? { ...l, ...patch } : l)) });
  const pickProduct = (key: string, productId: string) => {
    const p = products.find((x) => x.id === productId);
    setLine(key, p ? { productId: p.id, name: p.name, price: String(p.price), cost: p.cost } : { productId: null, cost: 0 });
  };

  const phone = findPhones(normalize(draft.phone))[0]?.value ?? '';
  const productOf = (id: string | null) => (id ? products.find((p) => p.id === id) : undefined);
  // Produce sold by weight takes 2.5 (kg); everything else is a whole count.
  const lines: OrderLine[] = draft.lines.map((l) => {
    const byKg = productOf(l.productId)?.unit === 'kg';
    return { productId: l.productId, name: l.name.trim(), qty: byKg ? money(amount(l.qty)) : Math.floor(amount(l.qty)), price: amount(l.price), cost: l.cost, ...(byKg ? { unit: 'kg' as const } : {}) };
  });
  const kg = parcelKg(lines, products);
  const autoCharge = deliveryFor(draft.zone, kg, settings);
  const charge = draft.deliveryCharge === null ? autoCharge : amount(draft.deliveryCharge);
  const build = (base: Pick<Order, 'id' | 'no' | 'createdAt' | 'status' | 'source'>): Order => ({
    ...base,
    updatedAt: base.createdAt,
    customerName: draft.customerName.trim(),
    phone,
    address: draft.address.trim(),
    district: draft.district,
    area: draft.area.trim(),
    zone: draft.zone,
    lines,
    deliveryCharge: charge,
    ...(kg > 0 ? { weightKg: kg } : {}),
    discount: amount(draft.discount),
    note: draft.note.trim(),
    ...(hasMessage ? { rawMessage: message.trim() } : {}),
  });

  const preview = build({ id: '', no: 0, createdAt: 0, status: 'delivered', source: 'manual' });
  const total = orderTotal(preview);
  const ifDelivered = orderMoney(preview, 0, settings).profit;
  const ifReturned = courierBill({ zone: draft.zone, weightKg: kg }, settings);
  const inOrder = products.filter((p) => lines.some((l) => l.productId === p.id));
  const preorders = inOrder.filter((p) => p.shipsFrom && p.shipsFrom > now);
  const expiring = expiringSoon(inOrder, stockIns, now);
  const extraForWeight = money(autoCharge - settings.deliveryCharge[draft.zone]);
  const samples = orderSamples(settings.demoShop);
  const known = phone ? customers.find((c) => c.phone === phone) : undefined;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const found: Partial<Record<ErrorField, string>> = {};
    if (!draft.customerName.trim()) found.name = t('form.err.name');
    if (!phone) found.phone = t('form.err.phone');
    if (!draft.address.trim()) found.address = t('form.err.address');
    if (!lines.length || lines.some((l) => !l.name || !(l.qty > 0))) found.lines = t('form.err.lines');
    setErrors(found);
    if (Object.keys(found).length) {
      errorSummary.current?.focus();
      return;
    }
    setSaving(true);
    try {
      const order = existing
        ? build(existing)
        : build({ ...(await newOrderStub()), status: 'new', source: hasMessage ? 'paste' : 'manual' });
      await saveOrder(order);
      toast(t(existing ? 'form.updated' : 'form.saved', { no: fmt.no(order.no) }));
      await navigate(`/orders/${order.id}`);
    } catch {
      toast(t('common.saveFailed'), 'error');
      setSaving(false);
    }
  };

  const errorList = Object.values(errors);
  const unsureCls = 'rounded-xl bg-marigold-soft p-2 -m-2';

  return (
    <>
      <PageHeader
        title={existing ? t('form.editTitle', { no: fmt.no(existing.no) }) : t('form.title')}
        sub={existing ? undefined : t('form.sub')}
        actions={
          <Link to={existing ? `/orders/${existing.id}` : '/orders'} className={btn('ghost')}>
            <ArrowLeft size={18} aria-hidden />
            {t('common.back')}
          </Link>
        }
      />

      <div className="grid items-start gap-6 lg:grid-cols-5">
        <section aria-labelledby="msg-title" className={`${card} p-5 lg:sticky lg:top-6 lg:col-span-2`}>
          <h2 id="msg-title" className="text-xl font-bold">
            {t('paste.title')}
          </h2>
          <label htmlFor="order-message" className="mt-1 mb-2 block text-sm text-muted">
            {t('paste.label')}
          </label>
          <textarea
            id="order-message"
            value={message}
            onChange={(e) => onMessage(e.target.value)}
            rows={5}
            placeholder={t(settings.demoShop === 'produce' ? 'paste.placeholder.produce' : 'paste.placeholder')}
            className={inputCls}
          />
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-muted">{t('paste.try')}</span>
            {samples.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => {
                  setMessage(sample.text);
                  setDraft(fromParsed(parseOrder(sample.text, products)));
                  setTouched(false);
                  setErrors({});
                }}
                className="min-h-9 rounded-full border border-edge bg-white px-3 text-sm font-semibold hover:bg-jute-soft"
              >
                {t(SAMPLE_LABEL[sample.id])}
              </button>
            ))}
          </div>

          {hasMessage && (
            <div className="mt-4">
              <div className="stitch mb-4" />
              <h3 className="mb-2 font-bold">{t('paste.readTitle')}</h3>
              <div className="rounded-xl bg-white p-3">
                <Highlighted text={message} spans={parsed.spans} />
              </div>
              <ul className="mt-3 flex flex-wrap gap-2 text-sm" aria-label={t('paste.legend')}>
                {(Object.keys(SPAN_LOOK) as SpanKind[]).map((kind) => (
                  <li key={kind} className={`rounded px-1.5 font-semibold underline decoration-2 underline-offset-2 ${SPAN_LOOK[kind]}`}>
                    {t(SPAN_LABEL[kind])}
                  </li>
                ))}
              </ul>
              {touched && !existing && (
                <Button size="sm" onClick={reread} className="mt-3">
                  <RefreshCw size={16} aria-hidden />
                  {t('paste.reread')}
                </Button>
              )}
            </div>
          )}
          <p className="mt-4 text-sm text-muted">{t('paste.private')}</p>
        </section>

        <form onSubmit={(e) => void submit(e)} noValidate className="grid gap-5 lg:col-span-3">
          <div ref={errorSummary} tabIndex={-1} role="alert" className={errorList.length ? 'rounded-xl border-2 border-alta bg-alta-soft p-4 text-alta' : ''}>
            {errorList.length > 0 && (
              <>
                <p className="font-bold">{t('form.err.summary')}</p>
                <ul className="mt-1 list-disc pl-5">
                  {errorList.map((msg) => (
                    <li key={msg}>{msg}</li>
                  ))}
                </ul>
              </>
            )}
          </div>

          <section aria-labelledby="who-title" className={`${card} grid gap-4 p-5`}>
            <h2 id="who-title" className="text-xl font-bold">
              {t('form.customer')}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('form.name')} error={errors.name} hint={unsure.has('name') ? t('form.unsure') : undefined} className={unsure.has('name') ? unsureCls : ''}>
                {(c) => <input {...c} className={inputCls} value={draft.customerName} onChange={(e) => edit({ customerName: e.target.value })} autoComplete="off" />}
              </Field>
              <Field label={t('form.phone')} error={errors.phone} hint={unsure.has('phone') ? t('form.unsure') : t('form.phoneHint')} className={unsure.has('phone') ? unsureCls : ''}>
                {(c) => <input {...c} className={inputCls} type="tel" inputMode="tel" value={draft.phone} onChange={(e) => edit({ phone: e.target.value })} autoComplete="off" />}
              </Field>
            </div>
            {known && (
              <div
                className={`flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl px-4 py-3 ${known.risk === 'risky' ? 'bg-alta-soft text-alta' : known.risk === 'watch' ? 'bg-marigold-soft text-amber-ink' : 'bg-jute-soft text-jute-deep'}`}
              >
                {known.risk === 'risky' ? <ShieldAlert size={22} aria-hidden /> : known.risk === 'watch' ? <TriangleAlert size={22} aria-hidden /> : <ShieldCheck size={22} aria-hidden />}
                <p className="min-w-0 flex-1 basis-60">
                  <span className="font-bold">{t('form.known', { name: known.name, delivered: fmt.num(known.delivered), returned: fmt.num(known.returned) })}</span>{' '}
                  {known.risk === 'risky' ? t('form.known.risky') : known.risk === 'watch' ? t('form.known.watch') : ''}
                </p>
                <RiskBadge risk={known.risk} />
              </div>
            )}
          </section>

          <section aria-labelledby="where-title" className={`${card} grid gap-4 p-5`}>
            <h2 id="where-title" className="text-xl font-bold">
              {t('form.delivery')}
            </h2>
            <Field label={t('form.address')} error={errors.address} hint={unsure.has('address') ? t('form.unsure') : undefined} className={unsure.has('address') ? unsureCls : ''}>
              {(c) => <textarea {...c} className={inputCls} rows={2} value={draft.address} onChange={(e) => edit({ address: e.target.value })} />}
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('form.district')} hint={unsure.has('district') ? t('form.unsure') : undefined} className={unsure.has('district') ? unsureCls : ''}>
                {(c) => (
                  <select {...c} className={inputCls} value={draft.district} onChange={(e) => setDistrict(e.target.value)}>
                    <option value="">{t('form.districtNone')}</option>
                    {DISTRICTS.map((d) => (
                      <option key={d.en} value={d.en}>
                        {settings.lang === 'bn' ? d.bn : d.en}
                      </option>
                    ))}
                  </select>
                )}
              </Field>
              <Field label={t('form.area')}>{(c) => <input {...c} className={inputCls} value={draft.area} onChange={(e) => edit({ area: e.target.value })} />}</Field>
            </div>
            <Segmented legend={t('form.zone')} value={draft.zone} onChange={setZone} options={ZONES.map((z) => ({ value: z, label: t(`zone.${z}`) }))} />
            <Suspense fallback={<div className="h-56 animate-pulse rounded-xl bg-paper" />}>
              <DeliveryMap
                district={draft.district}
                area={draft.area}
                zone={draft.zone}
                charge={charge}
                address={draft.address}
                choices={hasMessage ? parsed.placeChoices : []}
                onPick={setDistrict}
              />
            </Suspense>
          </section>

          <section aria-labelledby="items-title" className={`${card} grid gap-3 p-5 ${unsure.has('items') ? 'border-marigold' : ''}`}>
            <h2 id="items-title" className="text-xl font-bold">
              {t('form.items')}
            </h2>
            {unsure.has('items') && <p className="rounded-lg bg-marigold-soft px-3 py-2 text-sm text-amber-ink">{t('form.unsureItems')}</p>}
            {errors.lines && <p className="text-sm font-semibold text-alta">{errors.lines}</p>}
            {preorders.map((p) => (
              <p key={p.id} className="flex items-start gap-2 rounded-lg bg-neel-soft px-3 py-2 text-sm text-neel">
                <CalendarClock size={18} className="mt-0.5 shrink-0" aria-hidden />
                {t('form.preorder', { name: p.name, date: fmt.date(p.shipsFrom!) })}
              </p>
            ))}
            {expiring.map((x) => (
              <p key={x.product.id} className="flex items-start gap-2 rounded-lg bg-marigold-soft px-3 py-2 text-sm text-amber-ink">
                <TriangleAlert size={18} className="mt-0.5 shrink-0" aria-hidden />
                {t('form.expiring', { name: x.product.name, date: fmt.date(x.bestBefore) })}
              </p>
            ))}
            {draft.lines.length === 0 && <p className="stitch-border rounded-xl px-4 py-5 text-center text-muted">{t('form.noItems')}</p>}
            <ul className="grid gap-3">
              {draft.lines.map((l, i) => {
                const product = l.productId ? products.find((p) => p.id === l.productId) : undefined;
                const n = fmt.num(i + 1);
                const byKg = product?.unit === 'kg';
                const short = product && lines[i]!.qty > product.stock;
                return (
                  <li key={l.key} className="rounded-xl border border-line bg-white p-3">
                    <div className="grid grid-cols-6 gap-2 sm:grid-cols-12">
                      <select
                        aria-label={t('form.line.product', { n })}
                        className={`${inputCls} col-span-6 sm:col-span-5`}
                        value={product ? product.id : ''}
                        onChange={(e) => pickProduct(l.key, e.target.value)}
                      >
                        <option value="">{t('form.line.custom')}</option>
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                      <div className="relative col-span-2 sm:col-span-3">
                        <input
                          aria-label={t(byKg ? 'form.line.kg' : 'form.line.qty', { n })}
                          className={`${inputCls} tabular ${byKg ? 'pr-9' : ''}`}
                          type="number"
                          min={byKg ? 0 : 1}
                          step={byKg ? 'any' : 1}
                          inputMode={byKg ? 'decimal' : 'numeric'}
                          value={l.qty}
                          onChange={(e) => setLine(l.key, { qty: e.target.value })}
                        />
                        {byKg && (
                          <span className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-sm font-semibold text-muted" aria-hidden>
                            {t('unit.kg')}
                          </span>
                        )}
                      </div>
                      <input
                        aria-label={t('form.line.price', { n })}
                        className={`${inputCls} tabular col-span-3`}
                        type="number"
                        min={0}
                        step="any"
                        inputMode="decimal"
                        placeholder="৳"
                        value={l.price}
                        onChange={(e) => setLine(l.key, { price: e.target.value })}
                      />
                      <Button variant="ghost" aria-label={t('form.line.remove', { n })} onClick={() => edit({ lines: draft.lines.filter((x) => x.key !== l.key) })} className="col-span-1 px-0! text-alta hover:bg-alta-soft">
                        <Trash2 size={18} aria-hidden />
                      </Button>
                      {!product && (
                        <input
                          aria-label={t('form.line.name', { n })}
                          className={`${inputCls} col-span-6 sm:col-span-12`}
                          placeholder={t('form.line.namePlaceholder')}
                          value={l.name}
                          onChange={(e) => setLine(l.key, { name: e.target.value })}
                        />
                      )}
                    </div>
                    {short && (
                      <p className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-amber-ink">
                        <TriangleAlert size={16} aria-hidden />
                        {t('form.line.short', { n: fmt.num(product.stock) })}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
            <div>
              <Button size="sm" onClick={() => edit({ lines: [...draft.lines, { key: newId(), productId: null, name: '', qty: '1', price: '', cost: 0 }] })}>
                <Plus size={16} aria-hidden />
                {t('form.addItem')}
              </Button>
            </div>
          </section>

          <section aria-labelledby="money-title" className={`${card} grid gap-4 p-5`}>
            <h2 id="money-title" className="text-xl font-bold">
              {t('form.money')}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label={t('form.deliveryCharge')}
                hint={extraForWeight > 0 && draft.deliveryCharge === null ? t('form.weight', { kg: fmt.num(kg), extra: fmt.money(extraForWeight) }) : t('form.deliveryHint')}
              >
                {(c) => (
                  <input
                    {...c}
                    className={`${inputCls} tabular`}
                    type="number"
                    min={0}
                    step="any"
                    inputMode="decimal"
                    value={draft.deliveryCharge ?? String(autoCharge)}
                    onChange={(e) => edit({ deliveryCharge: e.target.value })}
                  />
                )}
              </Field>
              <Field label={t('form.discount')}>
                {(c) => <input {...c} className={`${inputCls} tabular`} type="number" min={0} step="any" inputMode="decimal" value={draft.discount} onChange={(e) => edit({ discount: e.target.value })} />}
              </Field>
            </div>
            <Field label={t('form.note')}>{(c) => <input {...c} className={inputCls} value={draft.note} onChange={(e) => edit({ note: e.target.value })} />}</Field>

            <div className="stitch" />
            <dl className="tabular grid gap-1.5">
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-lg font-bold">{t('form.total')}</dt>
                <dd className="font-display text-3xl font-extrabold">{fmt.money(total)}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <dt className="text-muted">{t('form.ifDelivered')}</dt>
                <dd className="font-semibold text-jute-deep">{fmt.money(ifDelivered)}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <dt className="text-muted">{t('form.ifReturned')}</dt>
                <dd className="font-semibold text-alta">{fmt.money(-ifReturned)}</dd>
              </div>
            </dl>
            <Button type="submit" variant="primary" size="lg" disabled={saving}>
              <Save size={20} aria-hidden />
              {existing ? t('form.update') : t('form.save')}
            </Button>
          </section>
        </form>
      </div>
    </>
  );
}
