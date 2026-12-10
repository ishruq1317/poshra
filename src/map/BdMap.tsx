import { ExternalLink, MapPin } from 'lucide-react';
import { useMemo } from 'react';
import { useApp } from '@/app/store';
import { ZONES, type Order, type Zone } from '@/domain/types';
import { DISTRICTS } from '@/parser/geo';
import data from './bd-map.json';

/**
 * Bangladesh drawn from our own offline map (geoBoundaries, CC BY 3.0 IGO): no map service, no API key,
 * no address leaves the browser, and it works with no signal.
 */
type Box = [x0: number, y0: number, x1: number, y1: number];
type DistrictRow = [name: string, path: string, pinX: number, pinY: number, box: Box];
const ROWS = data.districts as unknown as DistrictRow[];
const PLACES = data.places as unknown as Record<string, [number, number]>;
const METRO = data.dhaka.units as unknown as [zone: Zone, name: string, path: string][];
const [mx, my, mw, mh] = data.dhaka.box;
const METRO_BOX: Box = [mx!, my!, mx! + mw!, my! + mh!];
const COUNTRY: Box = [0, 0, data.w, data.h];
const BN = new Map(DISTRICTS.map((d) => [d.en, d.bn]));

// Courier zones, lightest to darkest by price. Each is also named in the legend and the summary line.
const ZONE_FILL: Record<Zone, string> = { inside: '#cde8dc', sub: '#f6dc94', outside: '#fffdf7' };
const districtZone = (name: string): Zone => (name === 'Dhaka' ? 'inside' : name === 'Gazipur' || name === 'Narayanganj' ? 'sub' : 'outside');

const VW = 400;
const VH = 280;

/** Scale and offset that fit `box` (padded) into the view, centred. */
function fit([x0, y0, x1, y1]: Box, pad = 1.35) {
  const s = Math.min(VW / ((x1 - x0) * pad), VH / ((y1 - y0) * pad));
  return { s, tx: VW / 2 - ((x0 + x1) / 2) * s, ty: VH / 2 - ((y0 + y1) / 2) * s };
}

const flight = 'transform 650ms cubic-bezier(.2,.75,.2,1)';

interface DeliveryMapProps {
  district: string;
  area: string;
  zone: Zone;
  /** Delivery charge the customer will pay, for the summary line. */
  charge: number;
  address: string;
  /** The parsed place name fits several districts: offer each one. */
  choices: readonly { district: string; area: string }[];
  onPick: (district: string, area?: string) => void;
}

/** Under "Courier zone" on the order form: finds the pasted address on the map and shows why the zone is what it is. */
export function DeliveryMap({ district, area, zone, charge, address, choices, onPick }: DeliveryMapProps) {
  const { settings, t, fmt } = useApp();
  const name = (en: string) => (settings.lang === 'bn' ? (BN.get(en) ?? en) : en);
  const row = ROWS.find((r) => r[0] === district);
  const pin = row ? (PLACES[`${district}|${area}`] ?? [row[2], row[3]]) : null;
  const cityArea = district === 'Dhaka' && zone === 'inside' && pin !== null;
  const view = fit(row ? (cityArea ? METRO_BOX : row[4]) : COUNTRY, row ? (cityArea ? 1.1 : 1.6) : 1.04);
  const query = [address, area, district, 'Bangladesh'].filter(Boolean).join(', ');

  return (
    <figure className="grid gap-2" data-testid="delivery-map">
      <div className="relative overflow-hidden rounded-xl border border-line bg-paper">
        <svg viewBox={`0 0 ${VW} ${VH}`} className="block w-full" aria-hidden="true">
          <g style={{ transform: `translate(${view.tx}px, ${view.ty}px) scale(${view.s})`, transition: flight }}>
            {ROWS.map(([en, d]) => (
              <path
                key={en}
                d={d}
                fill={ZONE_FILL[districtZone(en)]}
                stroke="#a99b7c"
                strokeWidth={0.6}
                vectorEffect="non-scaling-stroke"
                className="cursor-pointer hover:brightness-95"
                onClick={() => onPick(en)}
              >
                <title>{`${name(en)} · ${t(`zone.${districtZone(en)}`)}`}</title>
              </path>
            ))}
            {METRO.map(([z, unit, d]) => (
              <path key={unit} d={d} fill={ZONE_FILL[z]} stroke="#c4b693" strokeWidth={0.4} vectorEffect="non-scaling-stroke" pointerEvents="none" />
            ))}
            {row && <path d={row[1]} fill="none" stroke="#093d31" strokeWidth={2.5} vectorEffect="non-scaling-stroke" pointerEvents="none" />}
          </g>
          {pin && (
            <g style={{ transform: `translate(${pin[0] * view.s + view.tx}px, ${pin[1] * view.s + view.ty}px)`, transition: flight }}>
              <g key={`${district}|${area}`} className="map-pin">
                <ellipse cx="0" cy="0" rx="6" ry="2.2" fill="#1c1a16" opacity=".25" />
                <path d="M0 0C-3-7-11-12-11-20a11 11 0 0 1 22 0C11-12 3-7 0 0Z" fill="#a83318" stroke="#fffdf7" strokeWidth="1.5" />
                <circle cy="-20" r="4.2" fill="#fffdf7" />
                <text y="-36" textAnchor="middle" className="map-label">
                  {area || name(district)}
                </text>
              </g>
            </g>
          )}
        </svg>
        <MiniMap highlight={district} view={view} />
      </div>

      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label={t('map.legend')}>
        {ZONES.map((z) => (
          <li key={z} className="flex items-center gap-1.5">
            <span className="inline-block size-3 rounded-sm border border-edge" style={{ background: ZONE_FILL[z] }} />
            {t(`zone.${z}`)} {fmt.money(settings.deliveryCharge[z])}
          </li>
        ))}
        <li>{t('map.tap')}</li>
      </ul>

      <figcaption aria-live="polite" className="grid gap-2">
        {row ? (
          <p className="flex items-start gap-1.5 font-semibold">
            <MapPin size={18} className="mt-0.5 shrink-0 text-alta" aria-hidden />
            <span>
              {[area, name(district)].filter(Boolean).join(', ')} · {t(`zone.${zone}`)} · {fmt.money(charge)}
            </span>
          </p>
        ) : (
          <p className="text-sm text-muted">{t('map.none')}</p>
        )}
        {choices.length > 1 && (
          <div className="rounded-xl bg-marigold-soft p-3 text-amber-ink">
            <p className="text-sm font-semibold">{t('map.which', { n: fmt.num(choices.length) })}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {choices.map((c) => (
                <button
                  key={c.district}
                  type="button"
                  aria-pressed={c.district === district}
                  onClick={() => onPick(c.district, c.area)}
                  className="min-h-9 rounded-full border border-edge bg-white px-3 text-sm font-semibold text-ink hover:bg-jute-soft aria-pressed:border-jute aria-pressed:bg-jute-soft"
                >
                  {c.area}, {name(c.district)}
                </button>
              ))}
            </div>
          </div>
        )}
        {row && (
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`}
            target="_blank"
            rel="noopener noreferrer"
            title={t('map.googleHint')}
            className="inline-flex w-fit items-center gap-1 text-sm font-semibold text-neel underline underline-offset-2"
          >
            {t('map.google')}
            <ExternalLink size={14} aria-hidden />
            <span className="sr-only">({t('map.googleHint')})</span>
          </a>
        )}
      </figcaption>
    </figure>
  );
}

/** Whole country in the corner, with the part the big map shows outlined. */
function MiniMap({ highlight, view }: { highlight: string; view: ReturnType<typeof fit> }) {
  const w = 74;
  const k = w / data.w;
  const r = { x: (-view.tx / view.s) * k, y: (-view.ty / view.s) * k, w: (VW / view.s) * k, h: (VH / view.s) * k };
  if (r.w >= w * 0.95) return null; // already showing the whole country
  return (
    <svg viewBox={`0 0 ${w} ${data.h * k}`} width={w} className="absolute right-2 bottom-2 rounded-md border border-line bg-card/90 p-1 shadow-card" aria-hidden="true">
      <g transform={`scale(${k})`}>
        {ROWS.map(([en, d]) => (
          <path key={en} d={d} fill={en === highlight ? '#0e5a48' : '#e2d6bd'} stroke="#fffdf7" strokeWidth={0.5} vectorEffect="non-scaling-stroke" />
        ))}
      </g>
      <rect x={r.x} y={r.y} width={r.w} height={r.h} fill="none" stroke="#a83318" strokeWidth={1} />
    </svg>
  );
}

// ── dashboard: where the orders go ───────────────────────────────────────────

// One hue, light to dark, for "how many orders". Zero stays the plain map colour.
const STEPS = ['#bfe0d1', '#8cc4ab', '#559c80', '#2a7560', '#093d31'];

/** Bins for the order count: 1 and the max always get their own colour; equal steps between. */
function binsFor(max: number): number[] {
  const n = Math.min(STEPS.length, max);
  return Array.from({ length: n }, (_, i) => Math.max(1, Math.round(1 + ((max - 1) * i) / Math.max(1, n - 1))));
}

export interface DistrictStat {
  district: string;
  orders: number;
  returned: number;
}

export function districtStats(orders: readonly Order[]): DistrictStat[] {
  const by = new Map<string, DistrictStat>();
  for (const o of orders) {
    if (!o.district || o.status === 'cancelled') continue;
    const s = by.get(o.district) ?? { district: o.district, orders: 0, returned: 0 };
    s.orders++;
    if (o.status === 'returned') s.returned++;
    by.set(o.district, s);
  }
  return [...by.values()].sort((a, b) => b.orders - a.orders || a.district.localeCompare(b.district));
}

/** Choropleth of orders by district, with the same numbers as a table beside it. */
export function OrdersMap({ orders }: { orders: readonly Order[] }) {
  const { settings, t, fmt } = useApp();
  const stats = useMemo(() => districtStats(orders), [orders]);
  const count = new Map(stats.map((s) => [s.district, s]));
  const bins = binsFor(stats[0]?.orders ?? 0);
  const fill = (n: number) => (n ? STEPS[bins.findLastIndex((b) => n >= b)] : '#fffdf7');
  const name = (en: string) => (settings.lang === 'bn' ? (BN.get(en) ?? en) : en);
  const rate = (s: DistrictStat) => (s.orders ? s.returned / s.orders : 0);

  return (
    <div className="grid items-start gap-5 md:grid-cols-[minmax(0,15rem)_1fr]">
      <figure className="grid gap-2">
        <svg viewBox={`0 0 ${data.w} ${data.h}`} className="mx-auto block w-full max-w-60" role="img" aria-label={t('home.map.alt', { n: fmt.num(stats.length) })}>
          {ROWS.map(([en, d]) => {
            const s = count.get(en);
            return (
              <path key={en} d={d} fill={fill(s?.orders ?? 0)} stroke="#a99b7c" strokeWidth={0.6} vectorEffect="non-scaling-stroke">
                <title>{`${name(en)}: ${t('home.map.tip', { n: fmt.num(s?.orders ?? 0), r: fmt.num(s?.returned ?? 0) })}`}</title>
              </path>
            );
          })}
        </svg>
        <figcaption>
          <ul className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted" aria-label={t('home.map.legend')}>
            {bins.map((b, i) => {
              const next = bins[i + 1];
              const label = next === undefined ? (b === 1 ? '1' : `${fmt.num(b)}+`) : next - 1 > b ? `${fmt.num(b)}–${fmt.num(next - 1)}` : fmt.num(b);
              return (
                <li key={b} className="flex items-center gap-1">
                  <span className="inline-block size-3 rounded-sm border border-edge" style={{ background: STEPS[i] }} />
                  {label}
                </li>
              );
            })}
          </ul>
        </figcaption>
      </figure>
      <table className="tabular w-full text-sm">
        <caption className="sr-only">{t('home.map.title')}</caption>
        <thead>
          <tr className="border-b border-line text-left text-muted">
            <th scope="col" className="py-1.5 font-semibold">
              {t('form.district')}
            </th>
            <th scope="col" className="py-1.5 text-right font-semibold">
              {t('home.map.orders')}
            </th>
            <th scope="col" className="py-1.5 text-right font-semibold">
              {t('home.map.returned')}
            </th>
          </tr>
        </thead>
        <tbody>
          {stats.slice(0, 8).map((s) => (
            <tr key={s.district} className="border-b border-line/60">
              <th scope="row" className="py-1.5 text-left font-semibold">
                {name(s.district)}
              </th>
              <td className="py-1.5 text-right">{fmt.num(s.orders)}</td>
              <td className={`py-1.5 text-right ${rate(s) >= 0.25 && s.returned > 1 ? 'font-bold text-alta' : ''}`}>
                {fmt.num(s.returned)} ({fmt.pct(rate(s))})
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
