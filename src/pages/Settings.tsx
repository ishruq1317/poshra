import { Download, RotateCcw, Sprout, Sparkles, Upload } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useApp } from '@/app/store';
import { exportBackup, importBackup, loadDemo, saveSettings, startFresh, validateBackup, type Backup } from '@/db/db';
import { ZONES, type Currency, type DemoShop, type Lang, type Settings, type Zone } from '@/domain/types';
import { findPhones } from '@/parser/parseOrder';
import { normalize } from '@/parser/text';
import { downloadFile, fileDate } from '@/ui/browser';
import { Button, btn, card, ConfirmDialog, Field, inputCls, PageHeader, ScrollArea, Segmented } from '@/ui/kit';
import { useToast } from '@/ui/toast';

const perZone = (values: Record<Zone, number>): Record<Zone, string> => ({ inside: String(values.inside), sub: String(values.sub), outside: String(values.outside) });
const amount = (text: string): number => {
  const n = Number(text);
  return Number.isFinite(n) && n > 0 ? n : 0;
};
const toNumbers = (values: Record<Zone, string>): Record<Zone, number> => ({ inside: amount(values.inside), sub: amount(values.sub), outside: amount(values.outside) });

/** Remounted (via `key`) whenever the saved settings change underneath it, e.g. after a restore. */
function ShopForm({ settings }: { settings: Settings }) {
  const { t } = useApp();
  const toast = useToast();
  const [shopName, setShopName] = useState(settings.shopName);
  const [shopPhone, setShopPhone] = useState(settings.shopPhone);
  const [usdRate, setUsdRate] = useState(String(settings.usdRate));
  const [charge, setCharge] = useState(perZone(settings.deliveryCharge));
  const [courier, setCourier] = useState(perZone(settings.courierCost));
  const [codFee, setCodFee] = useState(String(settings.codFeePct));
  const [extraKg, setExtraKg] = useState(String(settings.extraKgCharge));
  const [courierKg, setCourierKg] = useState(String(settings.courierExtraKg));
  const [error, setError] = useState<{ shopName?: string; shopPhone?: string; usdRate?: string }>({});

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const phone = shopPhone.trim() ? (findPhones(normalize(shopPhone))[0]?.value ?? '') : '';
    const found: typeof error = {};
    if (!shopName.trim()) found.shopName = t('settings.err.name');
    if (shopPhone.trim() && !phone) found.shopPhone = t('form.err.phone');
    if (amount(usdRate) <= 0) found.usdRate = t('settings.err.rate');
    setError(found);
    if (Object.keys(found).length) return;
    try {
      await saveSettings({
        shopName: shopName.trim(),
        shopPhone: phone,
        usdRate: amount(usdRate),
        deliveryCharge: toNumbers(charge),
        courierCost: toNumbers(courier),
        codFeePct: Math.min(100, amount(codFee)),
        extraKgCharge: amount(extraKg),
        courierExtraKg: amount(courierKg),
      });
      toast(t('settings.saved'));
    } catch {
      toast(t('common.saveFailed'), 'error');
    }
  };

  return (
    <form onSubmit={(e) => void submit(e)} noValidate className="grid gap-6">
      <section aria-labelledby="shop-h" className={`${card} grid gap-4 p-5`}>
        <h2 id="shop-h" className="text-xl font-bold">
          {t('settings.shop')}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('settings.shopName')} error={error.shopName}>
            {(c) => <input {...c} className={inputCls} value={shopName} onChange={(e) => setShopName(e.target.value)} autoComplete="organization" />}
          </Field>
          <Field label={t('settings.shopPhone')} error={error.shopPhone} hint={t('settings.shopPhoneHint')}>
            {(c) => <input {...c} className={inputCls} type="tel" inputMode="tel" value={shopPhone} onChange={(e) => setShopPhone(e.target.value)} autoComplete="off" />}
          </Field>
        </div>
      </section>

      <section aria-labelledby="price-h" className={`${card} grid gap-4 p-5`}>
        <div>
          <h2 id="price-h" className="text-xl font-bold">
            {t('settings.pricing')}
          </h2>
          <p className="text-sm text-muted">{t('settings.pricingSub')}</p>
        </div>
        <ScrollArea label={t('settings.pricing')}>
          <table className="w-full min-w-[26rem]">
            <thead className="text-left text-sm">
              <tr>
                <th scope="col" className="pb-2 font-semibold">
                  {t('form.zone')}
                </th>
                <th scope="col" className="pb-2 pl-3 font-semibold">
                  {t('settings.youCharge')}
                </th>
                <th scope="col" className="pb-2 pl-3 font-semibold">
                  {t('settings.courierBills')}
                </th>
              </tr>
            </thead>
            <tbody>
              {ZONES.map((z) => (
                <tr key={z}>
                  <th scope="row" className="py-1.5 pr-2 text-left font-semibold">
                    {t(`zone.${z}`)}
                  </th>
                  <td className="py-1.5 pl-3">
                    <input
                      aria-label={`${t('settings.youCharge')}: ${t(`zone.${z}`)}`}
                      className={`${inputCls} tabular`}
                      type="number"
                      min={0}
                      step="any"
                      inputMode="decimal"
                      value={charge[z]}
                      onChange={(e) => setCharge({ ...charge, [z]: e.target.value })}
                    />
                  </td>
                  <td className="py-1.5 pl-3">
                    <input
                      aria-label={`${t('settings.courierBills')}: ${t(`zone.${z}`)}`}
                      className={`${inputCls} tabular`}
                      type="number"
                      min={0}
                      step="any"
                      inputMode="decimal"
                      value={courier[z]}
                      onChange={(e) => setCourier({ ...courier, [z]: e.target.value })}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollArea>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('settings.extraKg')} hint={t('settings.extraKgHint')}>
            {(c) => <input {...c} className={`${inputCls} tabular`} type="number" min={0} step="any" inputMode="decimal" value={extraKg} onChange={(e) => setExtraKg(e.target.value)} />}
          </Field>
          <Field label={t('settings.courierKg')} hint={t('settings.courierKgHint')}>
            {(c) => <input {...c} className={`${inputCls} tabular`} type="number" min={0} step="any" inputMode="decimal" value={courierKg} onChange={(e) => setCourierKg(e.target.value)} />}
          </Field>
          <Field label={t('settings.codFee')} hint={t('settings.codFeeHint')}>
            {(c) => <input {...c} className={`${inputCls} tabular`} type="number" min={0} max={100} step="any" inputMode="decimal" value={codFee} onChange={(e) => setCodFee(e.target.value)} />}
          </Field>
          <Field label={t('settings.usdRate')} error={error.usdRate} hint={t('settings.usdRateHint')}>
            {(c) => <input {...c} className={`${inputCls} tabular`} type="number" min={0} step="any" inputMode="decimal" value={usdRate} onChange={(e) => setUsdRate(e.target.value)} />}
          </Field>
        </div>
      </section>

      <div>
        <Button type="submit" variant="primary" size="lg">
          {t('settings.save')}
        </Button>
      </div>
    </form>
  );
}

export function SettingsPage() {
  const { settings, t, fmt } = useApp();
  const toast = useToast();
  const [ask, setAsk] = useState<DemoShop | 'fresh' | null>(null);
  const [pending, setPending] = useState<Backup | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const run = async (work: () => Promise<void>, done: string) => {
    try {
      await work();
      toast(done);
    } catch {
      toast(t('common.saveFailed'), 'error');
    }
  };
  const download = async () => {
    const backup = await exportBackup();
    downloadFile(`poshra-backup-${fileDate(backup.exportedAt)}.json`, JSON.stringify(backup, null, 2), 'application/json');
    toast(t('settings.exported'));
  };
  const readFile = async (file: File | undefined) => {
    if (!file) return;
    setImportError(null);
    try {
      // A backup is a file from outside the app: check every record before offering to restore it.
      setPending(validateBackup(JSON.parse(await file.text())));
    } catch (err) {
      setImportError(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <>
      <PageHeader
        title={t('settings.title')}
        sub={t('settings.sub')}
        actions={
          settings.demo ? (
            <Button variant="accent" onClick={() => setAsk('fresh')}>
              <Sparkles size={18} aria-hidden />
              {t('settings.fresh')}
            </Button>
          ) : undefined
        }
      />

      <div className="grid gap-6">
        <section aria-labelledby="look-h" className={`${card} grid gap-4 p-5`}>
          <h2 id="look-h" className="text-xl font-bold">
            {t('settings.display')}
          </h2>
          <div className="flex flex-wrap gap-x-8 gap-y-4">
            <Segmented<Lang>
              legend={t('settings.lang')}
              value={settings.lang}
              onChange={(lang) => void saveSettings({ lang })}
              options={[
                { value: 'en', label: 'English' },
                { value: 'bn', label: <span lang="bn">বাংলা</span> },
              ]}
            />
            <Segmented<Currency>
              legend={t('settings.currency')}
              value={settings.currency}
              onChange={(currency) => void saveSettings({ currency })}
              options={[
                { value: 'BDT', label: '৳ BDT' },
                { value: 'USD', label: '$ USD' },
              ]}
            />
          </div>
          <p className="text-sm text-muted">{t('settings.currencyHint', { rate: fmt.num(settings.usdRate, 2) })}</p>
        </section>

        <ShopForm
          key={JSON.stringify([settings.shopName, settings.shopPhone, settings.usdRate, settings.deliveryCharge, settings.courierCost, settings.codFeePct, settings.extraKgCharge, settings.courierExtraKg])}
          settings={settings}
        />

        <section aria-labelledby="data-h" className={`${card} grid gap-4 p-5`}>
          <div>
            <h2 id="data-h" className="text-xl font-bold">
              {t('settings.data')}
            </h2>
            <p className="text-sm text-muted">{t('settings.dataSub')}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => void download()}>
              <Download size={18} aria-hidden />
              {t('settings.export')}
            </Button>
            <label className={`${btn()} cursor-pointer has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-jute`}>
              <Upload size={18} aria-hidden />
              {t('settings.import')}
              <input
                type="file"
                accept=".json,application/json"
                className="sr-only"
                onChange={(e) => {
                  void readFile(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </label>
          </div>
          {importError && (
            <p role="alert" className="rounded-xl bg-alta-soft px-4 py-3 font-semibold text-alta">
              {t('settings.importBad')} <span className="font-normal">{importError}</span>
            </p>
          )}
          <div className="stitch" />
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setAsk('handloom')}>
              <RotateCcw size={18} aria-hidden />
              {t('settings.demo.handloom')}
            </Button>
            <Button onClick={() => setAsk('produce')}>
              <Sprout size={18} aria-hidden />
              {t('settings.demo.produce')}
            </Button>
            <Button variant="ghost" onClick={() => setAsk('fresh')} className="text-alta hover:bg-alta-soft">
              {t('settings.fresh')}
            </Button>
          </div>
        </section>

        <section aria-labelledby="install-h" className={`${card} p-5`}>
          <h2 id="install-h" className="text-xl font-bold">
            {t('settings.install')}
          </h2>
          <p className="mt-1 max-w-2xl text-muted">{t('settings.installSub')}</p>
        </section>
      </div>

      <ConfirmDialog
        open={ask === 'handloom' || ask === 'produce'}
        onClose={() => setAsk(null)}
        onConfirm={() => {
          if (ask === 'handloom' || ask === 'produce') void run(() => loadDemo(ask), t('settings.demoDone'));
        }}
        title={ask === 'produce' ? t('settings.demo.produce') : t('settings.demo.handloom')}
        body={t('settings.replaceWarn')}
        confirmLabel={t('settings.demo')}
        danger
      />
      <ConfirmDialog
        open={ask === 'fresh'}
        onClose={() => setAsk(null)}
        onConfirm={() => void run(startFresh, t('settings.freshDone'))}
        title={t('settings.fresh')}
        body={t('settings.freshWarn')}
        confirmLabel={t('settings.fresh')}
        danger
      />
      <ConfirmDialog
        open={pending !== null}
        onClose={() => setPending(null)}
        onConfirm={() => {
          if (pending) void run(() => importBackup(pending), t('settings.imported'));
        }}
        title={t('settings.import')}
        body={
          pending
            ? t('settings.importAsk', { orders: fmt.num(pending.orders.length), products: fmt.num(pending.products.length), date: fmt.date(pending.exportedAt) })
            : ''
        }
        confirmLabel={t('settings.importConfirm')}
        danger
      />
    </>
  );
}
