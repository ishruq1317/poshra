import { CalendarClock, Minus, Package, PackagePlus, Pencil, Plus, Trash2, TriangleAlert } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { useApp } from '@/app/store';
import { db, newId } from '@/db/db';
import { money } from '@/domain/order';
import { expiringSoon } from '@/domain/supply';
import type { Product } from '@/domain/types';
import { Badge, Button, card, dateInput, Dialog, EmptyState, Field, fromDateInput, inputCls, PageHeader, Segmented } from '@/ui/kit';
import { useToast } from '@/ui/toast';

const amount = (text: string): number => {
  const n = Number(text);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

function ProductDialog({ product, onClose }: { product: Product | null; onClose: () => void }) {
  const { t } = useApp();
  const toast = useToast();
  const [name, setName] = useState(product?.name ?? '');
  const [aliases, setAliases] = useState(product?.aliases.join(', ') ?? '');
  const [price, setPrice] = useState(product ? String(product.price) : '');
  const [cost, setCost] = useState(product ? String(product.cost) : '');
  const [stock, setStock] = useState(product ? String(product.stock) : '');
  const [lowAt, setLowAt] = useState(product ? String(product.lowAt) : '3');
  const [soldBy, setSoldBy] = useState<'piece' | 'kg'>(product?.unit === 'kg' ? 'kg' : 'piece');
  const [weight, setWeight] = useState(product?.weightKg ? String(product.weightKg) : '');
  const [shipsFrom, setShipsFrom] = useState(product?.shipsFrom ? dateInput(product.shipsFrom) : '');
  const byKg = soldBy === 'kg';
  const [error, setError] = useState<{ name?: string; price?: string }>({});
  const [confirming, setConfirming] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const found: typeof error = {};
    if (!name.trim()) found.name = t('products.err.name');
    if (amount(price) <= 0) found.price = t('products.err.price');
    setError(found);
    if (Object.keys(found).length) return;
    try {
      await db.products.put({
        id: product?.id ?? newId(),
        name: name.trim(),
        aliases: aliases
          .split(/[,\n،]/)
          .map((a) => a.trim())
          .filter(Boolean),
        price: amount(price),
        cost: amount(cost),
        stock: byKg ? money(amount(stock)) : Math.floor(amount(stock)),
        lowAt: byKg ? money(amount(lowAt)) : Math.floor(amount(lowAt)),
        ...(byKg ? { unit: 'kg' as const } : amount(weight) ? { weightKg: amount(weight) } : {}),
        ...(fromDateInput(shipsFrom) ? { shipsFrom: fromDateInput(shipsFrom)! } : {}),
      });
      toast(t('products.saved', { name: name.trim() }));
      onClose();
    } catch {
      toast(t('common.saveFailed'), 'error');
    }
  };
  const remove = async () => {
    if (!product) return;
    await db.products.delete(product.id);
    toast(t('products.deleted', { name: product.name }));
    onClose();
  };

  return (
    <Dialog open onClose={onClose} title={product ? t('products.edit') : t('products.add')}>
      <form onSubmit={(e) => void submit(e)} noValidate className="grid gap-4">
        <Field label={t('products.name')} error={error.name}>
          {(c) => <input {...c} className={inputCls} value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />}
        </Field>
        <Field label={t('products.aliases')} hint={t('products.aliasesHint')}>
          {(c) => <textarea {...c} className={inputCls} rows={2} value={aliases} onChange={(e) => setAliases(e.target.value)} />}
        </Field>
        <Segmented
          legend={t('products.soldBy')}
          value={soldBy}
          onChange={setSoldBy}
          options={[
            { value: 'piece', label: t('products.byPiece') },
            { value: 'kg', label: t('products.byKg') },
          ]}
        />
        <div className="grid grid-cols-2 gap-4">
          <Field label={t(byKg ? 'products.pricePerKg' : 'products.price')} error={error.price}>
            {(c) => <input {...c} className={`${inputCls} tabular`} type="number" min={0} step="any" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} />}
          </Field>
          <Field label={t('products.cost')} hint={t('products.costHint')}>
            {(c) => <input {...c} className={`${inputCls} tabular`} type="number" min={0} step="any" inputMode="decimal" value={cost} onChange={(e) => setCost(e.target.value)} />}
          </Field>
          <Field label={t(byKg ? 'products.stockKg' : 'products.stock')}>
            {(c) => (
              <input {...c} className={`${inputCls} tabular`} type="number" min={0} step={byKg ? 'any' : 1} inputMode={byKg ? 'decimal' : 'numeric'} value={stock} onChange={(e) => setStock(e.target.value)} />
            )}
          </Field>
          <Field label={t('products.lowAt')}>
            {(c) => (
              <input {...c} className={`${inputCls} tabular`} type="number" min={0} step={byKg ? 'any' : 1} inputMode={byKg ? 'decimal' : 'numeric'} value={lowAt} onChange={(e) => setLowAt(e.target.value)} />
            )}
          </Field>
          {!byKg && (
            <Field label={t('products.weight')} hint={t('products.weightHint')}>
              {(c) => <input {...c} className={`${inputCls} tabular`} type="number" min={0} step="any" inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} />}
            </Field>
          )}
          <Field label={t('products.shipsFrom')} hint={t('products.shipsFromHint')} className={byKg ? 'col-span-2' : ''}>
            {(c) => <input {...c} className={inputCls} type="date" value={shipsFrom} onChange={(e) => setShipsFrom(e.target.value)} />}
          </Field>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          {product &&
            (confirming ? (
              <Button variant="danger" onClick={() => void remove()} className="mr-auto">
                {t('products.deleteConfirm')}
              </Button>
            ) : (
              <Button variant="ghost" onClick={() => setConfirming(true)} className="mr-auto text-alta hover:bg-alta-soft">
                <Trash2 size={18} aria-hidden />
                {t('common.delete')}
              </Button>
            ))}
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" variant="primary">
            {t('common.save')}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

export function Products() {
  const { products, stockIns, t, fmt } = useApp();
  const navigate = useNavigate();
  const [now] = useState(Date.now);
  const expiring = useMemo(() => new Map(expiringSoon(products, stockIns, now).map((x) => [x.product.id, x])), [products, stockIns, now]);
  // undefined = dialog closed, null = adding a new product.
  const [editing, setEditing] = useState<Product | null | undefined>(undefined);

  const adjust = (p: Product, by: number) => void db.products.update(p.id, { stock: Math.max(0, money(p.stock + by)) });

  return (
    <>
      <PageHeader
        title={t('products.title')}
        sub={t('products.sub')}
        actions={
          <Button variant="primary" onClick={() => setEditing(null)}>
            <Plus size={18} aria-hidden />
            {t('products.add')}
          </Button>
        }
      />

      {products.length === 0 ? (
        <EmptyState icon={Package} title={t('products.empty')} body={t('products.emptySub')} action={<Button variant="primary" onClick={() => setEditing(null)}>{t('products.add')}</Button>} />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {products.map((p) => {
            const low = p.stock <= p.lowAt;
            const margin = p.price > 0 ? (p.price - p.cost) / p.price : 0;
            const kg = p.unit === 'kg';
            const pre = p.shipsFrom !== undefined && p.shipsFrom > now;
            const soon = expiring.get(p.id);
            return (
              <li key={p.id} className={`${card} flex flex-col gap-3 p-4 ${low ? 'border-marigold' : ''}`}>
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-display text-lg leading-snug font-bold">{p.name}</h2>
                  <div className="-mr-1 flex shrink-0">
                    <Button variant="ghost" size="sm" onClick={() => void navigate('/suppliers', { state: { receive: p.id } })} aria-label={t('products.receiveAria', { name: p.name })} title={t('stockIn.title')}>
                      <PackagePlus size={16} aria-hidden />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setEditing(p)} aria-label={t('products.editAria', { name: p.name })}>
                      <Pencil size={16} aria-hidden />
                    </Button>
                  </div>
                </div>
                {(pre || soon) && (
                  <div className="flex flex-wrap gap-1.5">
                    {pre && (
                      <Badge tone="neel" icon={CalendarClock}>
                        {t('products.preorder', { date: fmt.date(p.shipsFrom!) })}
                      </Badge>
                    )}
                    {soon && (
                      <Badge tone="marigold" icon={TriangleAlert}>
                        {t('products.bestBefore', { date: fmt.date(soon.bestBefore) })}
                      </Badge>
                    )}
                  </div>
                )}
                {p.aliases.length > 0 && <p className="line-clamp-2 text-sm text-muted">{p.aliases.join(' · ')}</p>}
                <dl className="tabular mt-auto grid grid-cols-3 gap-2 text-sm">
                  <div>
                    <dt className="text-muted">{t('products.price')}</dt>
                    <dd className="font-bold">
                      {fmt.money(p.price)}
                      {kg && <span className="text-xs font-semibold text-muted">/{t('unit.kg')}</span>}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted">{t('products.cost')}</dt>
                    <dd className="font-bold">{fmt.money(p.cost)}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">{t('products.margin')}</dt>
                    <dd className="font-bold">{fmt.pct(margin)}</dd>
                  </div>
                </dl>
                <div className="flex items-center gap-2 border-t border-line pt-3">
                  <span className="text-sm font-semibold">{t('products.stock')}</span>
                  {low && (
                    <Badge tone="marigold" icon={TriangleAlert}>
                      {t('products.low')}
                    </Badge>
                  )}
                  <div className="ml-auto flex items-center gap-1">
                    <Button size="sm" onClick={() => adjust(p, -1)} disabled={p.stock <= 0} aria-label={t('products.less', { name: p.name })} className="px-2">
                      <Minus size={16} aria-hidden />
                    </Button>
                    <output
                      className="tabular min-w-10 text-center font-display text-xl font-extrabold"
                      aria-label={t('products.stockOf', { name: p.name, n: kg ? `${fmt.num(p.stock)} ${t('unit.kg')}` : fmt.num(p.stock) })}
                    >
                      {fmt.num(p.stock)}
                      {kg && <span className="ml-0.5 text-xs font-semibold text-muted">{t('unit.kg')}</span>}
                    </output>
                    <Button size="sm" onClick={() => adjust(p, 1)} aria-label={t('products.more', { name: p.name })} className="px-2">
                      <Plus size={16} aria-hidden />
                    </Button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {editing !== undefined && <ProductDialog key={editing?.id ?? 'new'} product={editing} onClose={() => setEditing(undefined)} />}
    </>
  );
}
