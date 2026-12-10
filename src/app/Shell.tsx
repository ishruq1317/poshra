import { ClipboardList, Ellipsis, House, Info, Package, Plus, Settings, ShieldCheck, Sprout, Users, Wallet, WifiOff } from 'lucide-react';
import { Suspense, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { loadDemo, saveSettings } from '@/db/db';
import type { Key } from '@/i18n';
import { btn, ConfirmDialog, Dialog } from '@/ui/kit';
import { Logo } from '@/ui/Logo';
import { useApp } from './store';

const NAV: readonly { to: string; label: Key; icon: typeof House; primary: boolean }[] = [
  { to: '/', label: 'nav.home', icon: House, primary: true },
  { to: '/orders', label: 'nav.orders', icon: ClipboardList, primary: true },
  { to: '/payments', label: 'nav.payments', icon: ShieldCheck, primary: true },
  { to: '/customers', label: 'nav.customers', icon: Users, primary: false },
  { to: '/products', label: 'nav.products', icon: Package, primary: false },
  { to: '/suppliers', label: 'nav.suppliers', icon: Sprout, primary: false },
  { to: '/money', label: 'nav.money', icon: Wallet, primary: false },
  { to: '/settings', label: 'nav.settings', icon: Settings, primary: false },
  { to: '/about', label: 'nav.about', icon: Info, primary: false },
];

const subscribeOnline = (notify: () => void) => {
  window.addEventListener('online', notify);
  window.addEventListener('offline', notify);
  return () => {
    window.removeEventListener('online', notify);
    window.removeEventListener('offline', notify);
  };
};

function LangToggle({ className }: { className: string }) {
  const { settings } = useApp();
  const other = settings.lang === 'en' ? 'bn' : 'en';
  // The button is written in the language it switches to, so a reader of that language can find it.
  return (
    <button type="button" lang={other} onClick={() => void saveSettings({ lang: other })} className={className}>
      {other === 'bn' ? 'বাংলা' : 'English'}
    </button>
  );
}

export function Shell({ fallback }: { fallback: ReactNode }) {
  const { settings, t } = useApp();
  const { pathname } = useLocation();
  const main = useRef<HTMLElement>(null);
  const firstRender = useRef(true);
  const [moreOpen, setMoreOpen] = useState(false);
  const [switching, setSwitching] = useState(false);
  const otherShop = settings.demoShop === 'produce' ? 'handloom' : 'produce';
  const online = useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true,
  );

  // A single-page app does not reload on navigation, so move keyboard and screen-reader focus
  // to the new page ourselves.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    main.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [pathname]);

  const sideLink = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-xl px-3 py-2.5 font-semibold transition-colors ${isActive ? 'bg-paper text-jute-deep' : 'text-paper hover:bg-white/10'}`;
  const tabLink = ({ isActive }: { isActive: boolean }) =>
    `grid min-w-0 flex-1 justify-items-center gap-0.5 rounded-lg px-1 py-1.5 text-xs font-semibold ${isActive ? 'text-jute' : 'text-muted'}`;

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-marigold focus:px-4 focus:py-2 focus:font-bold focus:text-ink">
        {t('nav.skip')}
      </a>

      {/* Desktop: ledger-spine sidebar */}
      <aside className="on-dark no-print fixed inset-y-0 left-0 hidden w-64 flex-col gap-6 bg-jute-deep p-5 text-paper lg:flex">
        <Link to="/" className="rounded-lg">
          {/* Larger than elsewhere: on the dark sidebar the mark's tile is invisible, so only the bubble shows. */}
          <Logo onDark size={44} />
        </Link>
        <Link to="/orders/new" className={`${btn('accent')} w-full`}>
          <Plus size={20} aria-hidden />
          {t('nav.newOrder')}
        </Link>
        <nav aria-label={t('nav.main')} className="grid gap-1">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === '/'} className={sideLink}>
              <Icon size={20} aria-hidden />
              {t(label)}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto grid gap-3">
          <div className="stitch opacity-60" />
          <p className="text-sm text-paper/85">{t('shell.local')}</p>
          <LangToggle className="rounded-xl border border-paper/50 px-3 py-2 font-semibold hover:bg-white/10" />
        </div>
      </aside>

      {/* Mobile: top bar */}
      <header className="no-print sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-line bg-paper/95 px-4 py-2.5 backdrop-blur lg:hidden">
        <Link to="/" className="rounded-lg">
          <Logo size={32} />
        </Link>
        <LangToggle className="rounded-xl border border-edge bg-card px-3 py-1.5 text-sm font-semibold" />
      </header>

      <main id="main" ref={main} tabIndex={-1} className="pb-28 lg:pb-12 lg:pl-64">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-10 lg:py-9">
          {!online && (
            <p role="status" className="no-print mb-4 flex items-center gap-2 rounded-xl bg-neel-soft px-4 py-2.5 font-semibold text-neel">
              <WifiOff size={18} aria-hidden />
              {t('shell.offline')}
            </p>
          )}
          {settings.demo && (
            <p className="no-print mb-5 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-marigold-soft px-4 py-2.5 text-amber-ink">
              <span className="font-semibold">{t('shell.demo', { shop: settings.shopName })}</span>
              <Link to="/settings" className="font-bold underline underline-offset-2">
                {t('shell.demoAction')}
              </Link>
              <button type="button" onClick={() => setSwitching(true)} className="font-bold underline underline-offset-2">
                {t(`shell.demoTry.${otherShop}`)}
              </button>
            </p>
          )}
          <ConfirmDialog
            open={switching}
            onClose={() => setSwitching(false)}
            onConfirm={() => void loadDemo(otherShop)}
            title={t(`settings.demo.${otherShop}`)}
            body={t('settings.replaceWarn')}
            confirmLabel={t('settings.demo')}
          />
          <Suspense fallback={fallback}>
            <Outlet />
          </Suspense>
        </div>
      </main>

      {/* Mobile: thumb-reach tab bar */}
      <nav aria-label={t('nav.main')} className="no-print fixed inset-x-0 bottom-0 z-30 flex items-end gap-1 border-t border-line bg-card px-2 pt-1.5 pb-[max(0.4rem,env(safe-area-inset-bottom))] lg:hidden">
        {NAV.filter((n) => n.primary)
          .slice(0, 2)
          .map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === '/'} className={tabLink}>
              <Icon size={22} aria-hidden />
              <span className="max-w-full truncate">{t(label)}</span>
            </NavLink>
          ))}
        <Link to="/orders/new" className="grid flex-1 justify-items-center gap-0.5 text-xs font-bold text-jute-deep">
          <span className="-mt-6 grid size-14 place-content-center rounded-full border-4 border-card bg-marigold text-ink shadow-lift">
            <Plus size={28} aria-hidden />
          </span>
          <span>{t('nav.newOrder')}</span>
        </Link>
        <NavLink to="/payments" className={tabLink}>
          <ShieldCheck size={22} aria-hidden />
          <span className="max-w-full truncate">{t('nav.paymentsShort')}</span>
        </NavLink>
        <button type="button" onClick={() => setMoreOpen(true)} className={tabLink({ isActive: false })}>
          <Ellipsis size={22} aria-hidden />
          <span>{t('nav.more')}</span>
        </button>
      </nav>

      <Dialog open={moreOpen} onClose={() => setMoreOpen(false)} title={t('nav.more')}>
        <ul className="grid gap-1">
          {NAV.filter((n) => !n.primary).map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <Link to={to} onClick={() => setMoreOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-3 text-lg font-semibold hover:bg-jute-soft">
                <Icon size={22} className="text-jute" aria-hidden />
                {t(label)}
              </Link>
            </li>
          ))}
        </ul>
      </Dialog>
    </>
  );
}
