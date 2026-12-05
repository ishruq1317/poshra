import { useState } from 'react';

export interface Bar {
  key: number;
  label: string;
  value: number;
  /** Tooltip body, already formatted. */
  detail: string;
}

/** Round a maximum up to 1, 2 or 5 × 10ⁿ so the scale ends on a readable number. */
export function niceMax(value: number): number {
  if (value <= 0) return 1;
  const pow = 10 ** Math.floor(Math.log10(value));
  const lead = value / pow;
  return (lead <= 1 ? 1 : lead <= 2 ? 2 : lead <= 5 ? 5 : 10) * pow;
}

/**
 * Single-series column chart in plain HTML. One series needs no legend (the heading names it);
 * a screen reader gets the summary sentence, and the same numbers are offered as a table beside it.
 */
export function BarChart({ bars, summary, formatValue }: { bars: readonly Bar[]; summary: string; formatValue: (v: number) => string }) {
  const [hover, setHover] = useState<number | null>(null);
  const top = niceMax(Math.max(0, ...bars.map((b) => b.value)));
  const active = hover === null ? undefined : bars[hover];
  const mid = Math.floor((bars.length - 1) / 2);
  return (
    <div>
      <div className="relative" role="img" aria-label={summary} onPointerLeave={() => setHover(null)}>
        <div aria-hidden className="tabular absolute inset-x-0 top-0 flex justify-between text-xs text-muted">
          <span>{formatValue(top)}</span>
        </div>
        <div aria-hidden className="relative mt-5 h-44">
          {/* Recessive scale lines at 100%, 50% and the baseline. */}
          <div className="absolute inset-x-0 top-0 border-t border-line" />
          <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-line" />
          <div className="absolute inset-x-0 bottom-0 border-t-2 border-edge/60" />
          <div className="absolute inset-0 flex items-end">
            {bars.map((b, i) => (
              <div key={b.key} className="flex h-full min-w-0 flex-1 items-end justify-center px-px" onPointerEnter={() => setHover(i)}>
                <div
                  className={`w-full max-w-7 rounded-t ${b.value > 0 ? (hover === i ? 'bg-jute-deep' : 'bg-jute') : 'bg-edge/50'}`}
                  style={{ height: b.value > 0 ? `${Math.max(2, (b.value / top) * 100)}%` : '2px' }}
                />
              </div>
            ))}
          </div>
          {active && hover !== null && (
            <div
              className="pointer-events-none absolute bottom-full z-10 -translate-x-1/2 translate-y-4 rounded-lg bg-ink px-3 py-1.5 text-center text-sm whitespace-nowrap text-white shadow-lift"
              style={{ left: `clamp(4.5rem, ${((hover + 0.5) / bars.length) * 100}%, calc(100% - 4.5rem))` }}
            >
              <span className="font-bold">{active.label}</span>
              <br />
              {active.detail}
            </div>
          )}
        </div>
        <div aria-hidden className="mt-1 flex justify-between text-xs text-muted">
          <span>{bars[0]?.label}</span>
          {bars.length > 2 && <span>{bars[mid]?.label}</span>}
          <span>{bars[bars.length - 1]?.label}</span>
        </div>
      </div>
    </div>
  );
}
