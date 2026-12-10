import { CircleCheck, Clock, FlaskConical, Lock, Play } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '@/app/store';
import { DEMO_PRODUCTS } from '@/db/demoCatalog';
import type { Key } from '@/i18n';
import type { ScoreField } from '@/parser/evaluate';
import { Button, card, PageHeader, ScrollArea } from '@/ui/kit';

interface Row {
  label: Key;
  note: Key;
  n: number;
  scores: Record<ScoreField, number>;
}
const FIELDS: readonly { field: ScoreField; label: Key }[] = [
  { field: 'whole order', label: 'about.bench.whole' },
  { field: 'name', label: 'paste.kind.name' },
  { field: 'phone', label: 'paste.kind.phone' },
  { field: 'district', label: 'form.district' },
  { field: 'zone', label: 'form.zone' },
  { field: 'items', label: 'paste.kind.item' },
];

/** Runs the real parser over the three labelled message sets, here, on the visitor's own device. */
function Benchmark() {
  const { t, fmt } = useApp();
  const [state, setState] = useState<'idle' | 'running' | 'failed'>('idle');
  const [result, setResult] = useState<{ rows: Row[]; msPerMessage: number } | null>(null);

  const run = async () => {
    setState('running');
    try {
      // Loaded on demand: the labelled messages are test data, not something every visit should download.
      const [{ BENCH }, { HELDOUT }, { BLIND }, { scoreCases }] = await Promise.all([
        import('@/parser/benchmark.data'),
        import('@/parser/heldout.data'),
        import('@/parser/blind.data'),
        import('@/parser/evaluate'),
      ]);
      const sets = [
        { label: 'about.bench.dev', note: 'about.bench.devNote', cases: BENCH },
        { label: 'about.bench.validation', note: 'about.bench.validationNote', cases: HELDOUT },
        { label: 'about.bench.blind', note: 'about.bench.blindNote', cases: BLIND },
      ] as const;
      const started = performance.now();
      const rows = sets.map(({ label, note, cases }) => ({ label, note, n: cases.length, scores: scoreCases(cases, DEMO_PRODUCTS).scores }));
      const total = sets.reduce((n, s) => n + s.cases.length, 0);
      setResult({ rows, msPerMessage: (performance.now() - started) / total });
      setState('idle');
    } catch {
      setState('failed');
    }
  };

  return (
    <div>
      <Button variant="primary" onClick={() => void run()} disabled={state === 'running'}>
        <Play size={18} aria-hidden />
        {t(result ? 'about.bench.again' : 'about.bench.run')}
      </Button>
      <div aria-live="polite">
        {state === 'failed' && <p className="mt-3 rounded-xl bg-alta-soft px-4 py-3 font-semibold text-alta">{t('about.bench.failed')}</p>}
        {result && (
          <>
            <p className="mt-4 flex items-center gap-2 font-semibold">
              <Clock size={18} className="text-jute" aria-hidden />
              {t('about.bench.speed', { ms: fmt.num(result.msPerMessage, 2) })}
            </p>
            <ScrollArea label={t('about.bench.title')} className="mt-3 rounded-xl border border-line">
              <table className="tabular w-full min-w-[40rem] bg-white text-left">
                <caption className="sr-only">{t('about.bench.title')}</caption>
                <thead className="bg-paper text-sm">
                  <tr>
                    <th scope="col" className="px-3 py-2">
                      {t('about.bench.set')}
                    </th>
                    <th scope="col" className="px-3 py-2 text-right">
                      {t('about.bench.messages')}
                    </th>
                    {FIELDS.map((f) => (
                      <th key={f.field} scope="col" className="px-3 py-2 text-right">
                        {t(f.label)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {result.rows.map((r) => (
                    <tr key={r.label} className="border-t border-line align-top">
                      <th scope="row" className="px-3 py-2">
                        {t(r.label)}
                        <span className="block text-sm font-normal text-muted">{t(r.note)}</span>
                      </th>
                      <td className="px-3 py-2 text-right">{fmt.num(r.n)}</td>
                      {FIELDS.map((f) => (
                        <td key={f.field} className={`px-3 py-2 text-right ${f.field === 'whole order' ? 'font-display text-lg font-extrabold' : ''}`}>
                          {fmt.pct(r.scores[f.field])}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </ScrollArea>
          </>
        )}
      </div>
    </div>
  );
}

const STEPS: readonly Key[] = ['about.how.1', 'about.how.2', 'about.how.3', 'about.how.4'];
const WORKS: readonly Key[] = [
  'about.works.1',
  'about.works.2',
  'about.works.3',
  'about.works.4',
  'about.works.5',
  'about.works.9',
  'about.works.10',
  'about.works.11',
  'about.works.12',
  'about.works.6',
  'about.works.7',
  'about.works.8',
];
const PLANNED: readonly Key[] = ['about.planned.1', 'about.planned.2', 'about.planned.3', 'about.planned.4', 'about.planned.5', 'about.planned.6'];

export function About() {
  const { t } = useApp();
  return (
    <>
      <PageHeader title={t('about.title')} sub={t('about.sub')} />

      <div className="grid gap-6">
        <section aria-labelledby="why-h" className="on-dark rounded-3xl bg-jute-deep p-6 text-paper shadow-lift sm:p-8">
          <h2 id="why-h" className="text-2xl font-extrabold sm:text-3xl">
            {t('about.why.title')}
          </h2>
          <div className="mt-3 grid max-w-3xl gap-3 text-lg text-paper/95">
            <p>{t('about.why.1')}</p>
            <p>{t('about.why.2')}</p>
            <p className="font-semibold text-marigold">{t('about.why.3')}</p>
          </div>
        </section>

        <section aria-labelledby="how-h" className={`${card} p-5 sm:p-6`}>
          <h2 id="how-h" className="text-2xl font-bold">
            {t('about.how.title')}
          </h2>
          <p className="mt-1 max-w-3xl text-muted">{t('about.how.sub')}</p>
          <ol className="mt-4 grid gap-3 md:grid-cols-2">
            {STEPS.map((k, i) => (
              <li key={k} className="flex gap-3 rounded-xl bg-white p-4">
                <span aria-hidden className="grid size-8 shrink-0 place-content-center rounded-full bg-marigold font-display font-extrabold">
                  {i + 1}
                </span>
                <span>{t(k)}</span>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="bench-h" className={`${card} p-5 sm:p-6`}>
          <h2 id="bench-h" className="flex items-center gap-2 text-2xl font-bold">
            <FlaskConical size={24} className="text-jute" aria-hidden />
            {t('about.bench.title')}
          </h2>
          <p className="mt-1 mb-4 max-w-3xl text-muted">{t('about.bench.sub')}</p>
          <Benchmark />
          <p className="mt-4 max-w-3xl text-sm text-muted">{t('about.bench.method')}</p>
        </section>

        <div className="grid gap-6 lg:grid-cols-2">
          <section aria-labelledby="works-h" className={`${card} p-5 sm:p-6`}>
            <h2 id="works-h" className="text-2xl font-bold">
              {t('about.works.title')}
            </h2>
            <ul className="mt-3 grid gap-2">
              {WORKS.map((k) => (
                <li key={k} className="flex items-start gap-2">
                  <CircleCheck size={20} className="mt-0.5 shrink-0 text-jute" aria-hidden />
                  {t(k)}
                </li>
              ))}
            </ul>
          </section>
          <section aria-labelledby="planned-h" className={`${card} p-5 sm:p-6`}>
            <h2 id="planned-h" className="text-2xl font-bold">
              {t('about.planned.title')}
            </h2>
            <p className="mt-1 text-sm text-muted">{t('about.planned.sub')}</p>
            <ul className="mt-3 grid gap-2">
              {PLANNED.map((k) => (
                <li key={k} className="flex items-start gap-2">
                  <Clock size={20} className="mt-0.5 shrink-0 text-amber-ink" aria-hidden />
                  {t(k)}
                </li>
              ))}
            </ul>
          </section>
        </div>

        <section aria-labelledby="privacy-h" className={`${card} p-5 sm:p-6`}>
          <h2 id="privacy-h" className="flex items-center gap-2 text-2xl font-bold">
            <Lock size={22} className="text-jute" aria-hidden />
            {t('about.privacy.title')}
          </h2>
          <p className="mt-2 max-w-3xl">{t('about.privacy.body')}</p>
        </section>

        <section aria-labelledby="credits-h" className={`${card} p-5 sm:p-6`}>
          <h2 id="credits-h" className="text-2xl font-bold">
            {t('about.credits.title')}
          </h2>
          <p className="mt-2 max-w-3xl">{t('about.credits.body')}</p>
          <p className="mt-2">
            <a href="https://github.com/ishruq1317/poshra" target="_blank" rel="noopener noreferrer" className="font-semibold text-jute underline underline-offset-2">
              {t('about.credits.source')}
            </a>
          </p>
        </section>
      </div>
    </>
  );
}
