import {
  ActionButton,
  BarChart,
  Button,
  LineChart,
  Metric,
  Metrics,
  Notice,
  Page,
  Section,
  Sheet,
  Skeleton,
  Table,
  runAction,
  seriesFromHistory,
  upsertRecord,
  useCollection,
  useRecordHistory,
  Input,
  WorkflowButton,
  type RecordHistoryEntry,
} from '@halfdesk/dashboard';
import { useMemo, useState } from 'react';
import { Attribution } from '../components/Attribution';
import { Captures } from '../components/Captures';
import { DASH, domainOf, formatDay, num, sentence, signed, str, today } from '../components/util';

/** A long value in a table cell: one line, cut with an ellipsis, the whole value on hover. */
const CELL = { maxWidth: 320 } as const;

const DAY = 86_400_000;
const dayOf = (at: number) => today(new Date(at));

/** Each domain's DR over time: one row per day with a value for each series, carried forward between checks. */
function drSeries(history: readonly RecordHistoryEntry[], ids: string[]) {
  const keys = new Map(ids.map((id, index) => [id, `s${index}`]));
  const byDay = new Map<string, Record<string, number>>();
  for (const point of seriesFromHistory(history, 'dr')) {
    const key = keys.get(point.id);
    if (!key || point.value === null) continue;
    const day = dayOf(point.at);
    byDay.set(day, { ...(byDay.get(day) ?? {}), [key]: point.value });
  }
  let last: Record<string, number> = {};
  return [...byDay.keys()].sort().map((day) => {
    last = { ...last, ...byDay.get(day) };
    return { day, ...last };
  });
}

/** What each domain's DR was `days` ago (the last value at or before then), from its history. */
function drAgo(history: readonly RecordHistoryEntry[], days: number): Map<string, number> {
  const cutoff = Date.now() - days * DAY;
  const then = new Map<string, number>();
  for (const point of seriesFromHistory(history, 'dr')) if (point.at <= cutoff && point.value !== null) then.set(point.id, point.value);
  return then;
}

const BUCKETS = [
  { label: '0–19', min: 0, max: 20 },
  { label: '20–39', min: 20, max: 40 },
  { label: '40–59', min: 40, max: 60 },
  { label: '60–79', min: 60, max: 80 },
  { label: '80–100', min: 80, max: 101 },
];

interface Tracked {
  id: string;
  domain: string;
  role: string;
  dr: number | null;
  change: number | null;
  checkedAt: string;
}

export function Authority() {
  const domains = useCollection('domains', { limit: 1000 });
  const history = useRecordHistory('domains');
  const prospects = useCollection('prospects', { limit: 1000 });
  const [shown, setShown] = useState<Tracked | null>(null);
  const [open, setOpen] = useState(false);

  const rows = domains.data ?? [];
  const tracked = rows.filter((row) => row.fields.role === 'mine' || row.fields.role === 'competitor');
  const mine = tracked.find((row) => row.fields.role === 'mine') ?? null;
  const competitors = tracked
    .filter((row) => row.fields.role === 'competitor')
    .sort((a, b) => (num(b.fields.dr) ?? -1) - (num(a.fields.dr) ?? -1));
  const charted = [...(mine ? [mine] : []), ...competitors.slice(0, 3)];

  const ago = useMemo(() => drAgo(history.data ?? [], 30), [history.data]);
  const series = useMemo(() => drSeries(history.data ?? [], charted.map((row) => row.id)), [history.data, charted.map((row) => row.id).join()]);
  const table: Tracked[] = tracked.map((row) => {
    const dr = num(row.fields.dr);
    const before = ago.get(row.id);
    return { id: row.id, domain: str(row.fields.domain) || row.id, role: str(row.fields.role), dr, change: dr !== null && before !== undefined ? dr - before : null, checkedAt: str(row.fields.checkedAt) };
  });

  const myDr = num(mine?.fields.dr);
  const myChange = mine ? table.find((row) => row.id === mine.id)?.change ?? null : null;
  const rated = competitors.map((row) => num(row.fields.dr)).filter((dr): dr is number => dr !== null);
  const average = rated.length > 0 ? rated.reduce((sum, dr) => sum + dr, 0) / rated.length : null;
  const ranked = myDr === null ? null : [myDr, ...rated].sort((a, b) => b - a).indexOf(myDr) + 1;
  const prospectDrs = (prospects.data ?? []).map((row) => num(row.fields.dr)).filter((dr): dr is number => dr !== null);
  const strong = prospectDrs.filter((dr) => dr >= 40).length;
  const spread = BUCKETS.map((bucket) => ({ bucket: bucket.label, prospects: prospectDrs.filter((dr) => dr >= bucket.min && dr < bucket.max).length }));

  const loading = domains.loading && domains.data === undefined;

  return (
    <Page
      title="Authority"
      description="Domain Rating over time for your site and your competitors, and how strong your link prospects are."
      actions={
        <ActionButton name="check-dr" inputs={{ domain: '' }} variant="primary">
          Check DR
        </ActionButton>
      }
    >
      {domains.error && <Notice tone="failed">{domains.error}</Notice>}
      <Metrics>
        <Metric
          label="Your Domain Rating"
          value={loading ? <Skeleton className="h-7 w-12" /> : myDr === null ? DASH : String(myDr)}
          hint={mine ? (myChange === null ? (myDr === null ? 'Not checked yet' : 'No change data yet') : `${signed(myChange)} in 30 days`) : 'Not checked yet'}
        />
        <Metric label="Competitors' average" value={average === null ? DASH : String(Math.round(average * 10) / 10)} hint={rated.length > 0 ? `Across ${rated.length} ${rated.length === 1 ? 'competitor' : 'competitors'}` : 'No competitors checked'} />
        <Metric label="Your place" value={ranked === null || rated.length === 0 ? DASH : `${ranked} of ${rated.length + 1}`} hint="Among you and your competitors" />
        <Metric label="Strong prospects" value={String(strong)} hint={prospectDrs.length > 0 ? `DR 40 or more, of ${prospectDrs.length} rated` : 'No prospects rated yet'} />
      </Metrics>

      <Section title="Domain Rating over time" description="Your site and your three strongest competitors." actions={<Attribution />}>
        <LineChart
          data={series}
          x="day"
          series={charted.map((row, index) => ({ key: `s${index}`, label: `${str(row.fields.domain) || row.id}${row.fields.role === 'mine' ? ' (you)' : ''}` }))}
          height={240}
          label="Domain Rating over time, for your site and competitors"
          empty="Check DR records your site's and your competitors' Domain Rating; each check adds a point here."
        />
      </Section>

      <Section title="You and your competitors" description="Open one for its own history." actions={<AddCompetitor />}>
        <Table<Tracked>
          rows={loading ? undefined : table}
          loading={loading}
          rowKey={(row) => row.id}
          initialSort={{ key: 'dr', direction: 'desc' }}
          selectedKey={open ? (shown?.id ?? null) : null}
          onRowClick={(row) => {
            setShown(row);
            setOpen(true);
          }}
          columns={[
            { key: 'domain', title: 'Domain', render: (row) => <span className="block truncate" style={CELL} title={row.domain}>{row.domain}{row.role === 'mine' && <span className="text-fg-tertiary"> · you</span>}</span> },
            { key: 'dr', title: 'DR', numeric: true, width: '96px', value: (row) => row.dr, render: (row) => (row.dr === null ? DASH : String(row.dr)) },
            { key: 'change', title: '30 days', numeric: true, width: '104px', value: (row) => row.change, render: (row) => (row.change === null ? DASH : signed(row.change)) },
            { key: 'checkedAt', title: 'Checked', width: '136px', value: (row) => row.checkedAt, render: (row) => formatDay(row.checkedAt) },
          ]}
          empty="No sites tracked yet. Check DR adds your site; add competitors here."
        />
        <div className="mt-2">
          <Attribution />
        </div>
      </Section>

      <Section
        title="Competitors' pages"
        description="Tip: Read a competitor's page opens it in your browser as visitors see it, notes its headings, length and what it shows for your briefs, and keeps a screenshot."
        actions={
          <WorkflowButton workflow="check-page" size="sm">
            Read a competitor's page
          </WorkflowButton>
        }
      >
        <Captures kind="competitor" empty="No competitors' pages read yet. Useful before a brief: see how the page that outranks you is built." />
      </Section>

      <Section title="Link prospects by Domain Rating" description="How strong the sites you could get links from are." actions={<Attribution />}>
        <BarChart
          data={prospectDrs.length > 0 ? spread : []}
          x="bucket"
          series={[{ key: 'prospects', label: 'Prospects' }]}
          height={180}
          label="Link prospects by Domain Rating"
          empty="Find prospects on Link building; Check DR rates each one's site."
        />
      </Section>

      <Sheet open={open && shown !== null} onOpenChange={setOpen} title={shown?.domain ?? ''} description={shown ? `${sentence(shown.role === 'mine' ? 'your site' : shown.role)} · checked ${formatDay(shown.checkedAt)}` : undefined} size="lg">
        {shown && <DomainHistory id={shown.id} history={history.data ?? []} />}
      </Sheet>
    </Page>
  );
}

function DomainHistory({ id, history }: { id: string; history: readonly RecordHistoryEntry[] }) {
  const points = seriesFromHistory(history, 'dr').filter((point) => point.id === id && point.value !== null);
  const rows = points.map((point) => ({ day: dayOf(point.at), dr: point.value }));
  return (
    <div className="flex flex-col gap-4">
      <LineChart data={rows} x="day" series={[{ key: 'dr', label: 'Domain Rating' }]} height={220} label="Domain Rating over time" empty="No checks yet. Check DR adds the first point." />
      <Attribution />
      <ActionButton name="check-dr" inputs={{ domain: id }}>
        Check this domain
      </ActionButton>
    </div>
  );
}

function AddCompetitor() {
  const [value, setValue] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // No <form>: the app's dashboard frame is sandboxed without allow-forms, so a submit never fires there.
  const submit = async () => {
    const domain = domainOf(value);
    if (!domain) {
      setProblem('Type a domain, such as example.com.');
      return;
    }
    setBusy(true);
    setProblem(null);
    try {
      await upsertRecord({ collection: 'domains', id: domain, fields: { domain, role: 'competitor' } });
      setValue('');
      await runAction('check-dr', { domain });
    } catch (error) {
      setProblem(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex items-start gap-2" onKeyDown={(event) => { if (event.key === 'Enter' && !event.nativeEvent.isComposing) { event.preventDefault(); void submit(); } }}>
      <div className="flex flex-col gap-1">
        <Input aria-label="Competitor's domain" value={value} onChange={(event) => setValue(event.target.value)} placeholder="competitor.com" className="h-7 w-44" />
        {problem && <span className="text-caption text-fg-secondary">{problem}</span>}
      </div>
      <Button size="sm" onClick={() => void submit()} disabled={busy || !value.trim()}>
        Add competitor
      </Button>
    </div>
  );
}

