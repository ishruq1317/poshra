import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ButtonHTMLAttributes, type ComponentType, type ReactNode } from 'react';
import { useApp } from '@/app/store';

// ── buttons ──────────────────────────────────────────────────────────────────

type Variant = 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

const VARIANT: Record<Variant, string> = {
  primary: 'bg-jute text-white hover:bg-jute-deep',
  accent: 'bg-marigold text-ink hover:bg-[#e0a312]',
  secondary: 'border border-edge bg-card text-ink hover:border-jute hover:bg-jute-soft',
  ghost: 'text-jute hover:bg-jute-soft',
  danger: 'bg-alta text-white hover:bg-[#8c2912]',
};
const SIZE: Record<Size, string> = {
  sm: 'min-h-9 gap-1.5 px-3 text-sm',
  md: 'min-h-11 gap-2 px-4',
  lg: 'min-h-12 gap-2 px-6 text-lg',
};

/** Shared button look, also used on router links that act as buttons. */
export const btn = (variant: Variant = 'secondary', size: Size = 'md'): string =>
  `inline-flex items-center justify-center rounded-xl font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${VARIANT[variant]} ${SIZE[size]}`;

export function Button({
  variant,
  size,
  className = '',
  type = 'button',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return <button type={type} className={`${btn(variant, size)} ${className}`} {...rest} />;
}

// ── surfaces ─────────────────────────────────────────────────────────────────

export const card = 'rounded-2xl border border-line bg-card shadow-card';

/** Page title block. Also keeps the browser tab title in step with the page. */
export function PageHeader({ title, sub, actions }: { title: string; sub?: ReactNode; actions?: ReactNode }) {
  useEffect(() => {
    document.title = `${title} · Poshra`;
  }, [title]);
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <h1 className="text-3xl font-extrabold sm:text-4xl">{title}</h1>
        {sub && <p className="mt-1 max-w-2xl text-muted">{sub}</p>}
      </div>
      {actions && <div className="no-print flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

type IconType = ComponentType<{ size?: number; className?: string; 'aria-hidden'?: boolean }>;

export function EmptyState({ icon: Icon, title, body, action }: { icon: IconType; title: string; body?: ReactNode; action?: ReactNode }) {
  return (
    <div className="stitch-border grid justify-items-center gap-2 rounded-2xl px-6 py-10 text-center">
      <Icon size={36} className="text-jute" aria-hidden />
      <p className="font-display text-xl font-bold">{title}</p>
      {body && <p className="max-w-md text-muted">{body}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

/**
 * A horizontally (or vertically) scrolling box. Scrollable content has to be reachable by keyboard
 * (WCAG 2.1.1), so the box itself takes focus and is announced as a named region.
 */
export function ScrollArea({ label, className = '', children }: { label: string; className?: string; children: ReactNode }) {
  return (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- focusable on purpose, see above
    <div role="region" aria-label={label} tabIndex={0} className={`overflow-auto ${className}`}>
      {children}
    </div>
  );
}

// ── badges ───────────────────────────────────────────────────────────────────

export type Tone = 'jute' | 'marigold' | 'alta' | 'neel' | 'neutral';
const TONE: Record<Tone, string> = {
  jute: 'bg-jute-soft text-jute-deep',
  marigold: 'bg-marigold-soft text-amber-ink',
  alta: 'bg-alta-soft text-alta',
  neel: 'bg-neel-soft text-neel',
  neutral: 'bg-line/70 text-ink',
};

/** A status pill. Always carries an icon or text label, so meaning never rests on colour alone. */
export function Badge({ tone = 'neutral', icon: Icon, children }: { tone?: Tone; icon?: IconType; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-sm font-semibold whitespace-nowrap ${TONE[tone]}`}>
      {Icon && <Icon size={14} aria-hidden />}
      {children}
    </span>
  );
}

// ── form controls ────────────────────────────────────────────────────────────

export const inputCls =
  'block min-h-11 w-full rounded-xl border border-edge bg-white px-3 py-2 text-ink placeholder:text-muted/80 aria-[invalid=true]:border-2 aria-[invalid=true]:border-alta';

interface ControlProps {
  id: string;
  'aria-describedby': string | undefined;
  'aria-invalid': true | undefined;
}

/** Label + control + hint + error, wired together for screen readers. */
export function Field({
  label,
  hint,
  error,
  className = '',
  children,
}: {
  label: ReactNode;
  hint?: ReactNode;
  error?: string | null;
  className?: string;
  children: (control: ControlProps) => ReactNode;
}) {
  const id = useId();
  const describedBy = [hint ? `${id}-hint` : '', error ? `${id}-error` : ''].filter(Boolean).join(' ') || undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">
        {label}
      </label>
      {children({ id, 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined })}
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-sm text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm font-semibold text-alta">
          {error}
        </p>
      )}
    </div>
  );
}

/** A small set of exclusive choices, built on native radio buttons (arrow keys work for free). */
export function Segmented<T extends string>({
  legend,
  hideLegend = false,
  value,
  options,
  onChange,
}: {
  legend: string;
  hideLegend?: boolean;
  value: T;
  options: readonly { value: T; label: ReactNode }[];
  onChange: (value: T) => void;
}) {
  const name = useId();
  return (
    <fieldset className="min-w-0">
      <legend className={hideLegend ? 'sr-only' : 'mb-1 text-sm font-semibold'}>{legend}</legend>
      <div className="inline-flex max-w-full flex-wrap gap-1 rounded-xl border border-edge bg-white p-1">
        {options.map((o) => (
          <label
            key={o.value}
            className="cursor-pointer rounded-lg px-3 py-1.5 text-sm font-semibold text-ink has-[:checked]:bg-jute has-[:checked]:text-white has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-jute"
          >
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="sr-only" />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

// ── dialogs ──────────────────────────────────────────────────────────────────

/** Modal on the native <dialog>: focus trap, Escape to close and inert background come from the browser. */
export function Dialog({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const { t } = useApp();
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      className="m-auto w-[min(34rem,calc(100vw-1.5rem))] rounded-2xl border border-line bg-card p-0 text-ink shadow-lift backdrop:bg-ink/55"
    >
      {open && (
        <div className="p-5 sm:p-6">
          <div className="mb-4 flex items-start justify-between gap-4">
            <h2 id={titleId} className="text-2xl font-bold">
              {title}
            </h2>
            <button type="button" onClick={onClose} aria-label={t('common.close')} className="-m-2 rounded-lg p-2 text-muted hover:bg-line/50 hover:text-ink">
              <X size={22} aria-hidden />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}

export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  danger = false,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  body: ReactNode;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const { t } = useApp();
  return (
    <Dialog open={open} onClose={onClose} title={title}>
      <div className="text-muted">{body}</div>
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <Button onClick={onClose}>{t('common.cancel')}</Button>
        <Button
          variant={danger ? 'danger' : 'primary'}
          onClick={() => {
            onConfirm();
            onClose();
          }}
        >
          {confirmLabel}
        </Button>
      </div>
    </Dialog>
  );
}

// ── dates in forms ───────────────────────────────────────────────────────────

/** Timestamp -> the local 'YYYY-MM-DD' that <input type="date"> shows. */
export const dateInput = (ts: number): string => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** A date input's value -> local midday of that day (safe from timezone edges), or null when left empty. */
export const fromDateInput = (value: string): number | null => (value ? new Date(`${value}T12:00`).getTime() : null);
