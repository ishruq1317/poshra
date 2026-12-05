import { Minus, Package, Pencil, Plus, Trash2, TriangleAlert } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useApp } from '@/app/store';
import { db, newId } from '@/db/db';
import type { Product } from '@/domain/types';
import { Badge, Button, card, Dialog, EmptyState, Field, inputCls, PageHeader } from '@/ui/kit';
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
        stock: Math.floor(amount(stock)),
        lowAt: Math.floor(amount(lowAt)),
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
        <div className="grid grid-cols-2 gap-4">
          <Field label={t('products.price')} error={error.price}>
            {(c) => <input {...c} className={`${inputCls} tabular`} type="number" min={0} step="any" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} />}
          </Field>
          <Field label={t('products.cost')} hint={t('products.costHint')}>
            {(c) => <input {...c} className={`${inputCls} tabular`} type="number" min={0} step="any" inputMode="decimal" value={cost} onChange={(e) => setCost(e.target.value)} />}
          </Field>
          <Field label={t('products.stock')}>
            {(c) => <input {...c} className={`${inputCls} tabular`} type="number" min={0} step={1} inputMode="numeric" value={stock} onChange={(e) => setStock(e.target.value)} />}
          </Field>
          <Field label={t('products.lowAt')}>
            {(c) => <input {...c} className={`${inputCls} tabular`} type="number" min={0} step={1} inputMode="numeric" value={lowAt} onChange={(e) => setLowAt(e.target.value)} />}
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
  const { products, t, fmt } = useApp();
  // undefined = dialog closed, null = adding a new product.
  const [editing, setEditing] = useState<Product | null | undefined>(undefined);

  const adjust = (p: Product, by: number) => void db.products.update(p.id, { stock: Math.max(0, p.stock + by) });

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
            return (
              <li key={p.id} className={`${card} flex flex-col gap-3 p-4 ${low ? 'border-marigold' : ''}`}>
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-display text-lg leading-snug font-bold">{p.name}</h2>
                  <Button variant="ghost" size="sm" onClick={() => setEditing(p)} aria-label={t('products.editAria', { name: p.name })}>
                    <Pencil size={16} aria-hidden />
                  </Button>
                </div>
                {p.aliases.length > 0 && <p className="line-clamp-2 text-sm text-muted">{p.aliases.join(' · ')}</p>}
                <dl className="tabular mt-auto grid grid-cols-3 gap-2 text-sm">
                  <div>
                    <dt className="text-muted">{t('products.price')}</dt>
                    <dd className="font-bold">{fmt.money(p.price)}</dd>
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
                    <output className="tabular w-10 text-center font-display text-xl font-extrabold" aria-label={t('products.stockOf', { name: p.name, n: fmt.num(p.stock) })}>
                      {fmt.num(p.stock)}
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
