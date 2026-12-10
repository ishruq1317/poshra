import { Component, lazy, type ReactNode } from 'react';
import { Route, Routes, useParams } from 'react-router';
import { Dashboard } from '@/pages/Dashboard';
import { NotFound } from '@/pages/NotFound';
import { OrderDetail } from '@/pages/OrderDetail';
import { OrderForm } from '@/pages/OrderForm';
import { Orders } from '@/pages/Orders';
import { Shell } from './Shell';
import { useApp } from './store';

// The order desk loads up-front; screens a seller opens less often arrive on demand (and are
// precached by the service worker, so they still open offline).
const About = lazy(() => import('@/pages/About').then((m) => ({ default: m.About })));
const Customers = lazy(() => import('@/pages/Customers').then((m) => ({ default: m.Customers })));
const Invoice = lazy(() => import('@/pages/Invoice').then((m) => ({ default: m.Invoice })));
const Payments = lazy(() => import('@/pages/Payments').then((m) => ({ default: m.Payments })));
const Products = lazy(() => import('@/pages/Products').then((m) => ({ default: m.Products })));
const Suppliers = lazy(() => import('@/pages/Suppliers').then((m) => ({ default: m.Suppliers })));
const Money = lazy(() => import('@/pages/Money').then((m) => ({ default: m.Money })));
const SettingsPage = lazy(() => import('@/pages/Settings').then((m) => ({ default: m.SettingsPage })));

function PageLoading() {
  return (
    <div role="status" className="grid gap-4">
      <span className="sr-only">Loading…</span>
      <div className="skeleton h-10 w-56" />
      <div className="skeleton h-40" />
      <div className="skeleton h-64" />
    </div>
  );
}

/** Last line of defence: a bug in one screen must not leave the seller staring at a blank page. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <main className="mx-auto grid min-h-dvh max-w-md place-content-center gap-4 p-6 text-center">
        <h1 className="text-2xl font-bold">Something went wrong on this screen</h1>
        <p className="text-muted">Your orders are safe on this device. Reload to carry on.</p>
        <p role="alert" className="rounded-lg bg-alta-soft p-3 text-sm text-alta">
          {this.state.error.message}
        </p>
        <button type="button" onClick={() => window.location.assign(import.meta.env.BASE_URL)} className="min-h-11 rounded-xl bg-jute px-4 font-semibold text-white">
          Reload Poshra
        </button>
      </main>
    );
  }
}

/** Resolves the order in the URL, and remounts the form when it changes so no draft leaks between orders. */
function EditOrder() {
  const { id } = useParams();
  const { orders } = useApp();
  const order = orders.find((o) => o.id === id);
  return order ? <OrderForm key={order.id} existing={order} /> : <NotFound />;
}

export function App() {
  return (
    <Routes>
      <Route element={<Shell fallback={<PageLoading />} />}>
        <Route index element={<Dashboard />} />
        <Route path="orders" element={<Orders />} />
        <Route path="orders/new" element={<OrderForm />} />
        <Route path="orders/:id" element={<OrderDetail />} />
        <Route path="orders/:id/edit" element={<EditOrder />} />
        <Route path="orders/:id/invoice" element={<Invoice />} />
        <Route path="customers" element={<Customers />} />
        <Route path="products" element={<Products />} />
        <Route path="payments" element={<Payments />} />
        <Route path="suppliers" element={<Suppliers />} />
        <Route path="money" element={<Money />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="about" element={<About />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
