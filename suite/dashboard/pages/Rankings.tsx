import {
  ActionButton,
  Button,
  formatCount,
  Input,
  LineChart,
  Metric,
  Metrics,
  Notice,
  Page,
  Section,
  seriesFromHistory,
  Sheet,
  Table,
  upsertRecord,
  useCollection,
  useRecordHistory,
  WorkflowButton,
  type RecordRow,
} from '@halfdesk/dashboard';
import { useState } from 'react';
import { Waiting } from '../components/Waiting';
import { DASH, formatDay, num, shortUrl, str, today } from '../components/util';

/** A long value in a table cell: one line, cut with an ellipsis, the whole value on hover. Narrow, so Clicks stays in view at 1024 px. */
const CELL = { maxWidth: 220 } as const;

/** Whether a row's position comes from a check: one typed in has none until Buy rankings or the import runs. */
const checked = (row: RecordRow) => Boolean(str(row.fields.checkedAt)) || (str(row.fields.source) !== '' && str(row.fields.source) !== 'manual');

const SOURCE = { 'search-console': 'Search Console', dataforseo: 'DataForSEO', browser: 'Your browser (the results as you see them)', manual: 'Typed in' } as Record<string, string>;

/** A checked row with no position: a browser check reads page one only; the others look through the top 100. */
const unranked = (row: RecordRow) => (str(row.fields.source) === 'browser' ? 'Not on page 1' : 'Not in top 100');

export function Rankings() {
  const rankings = useCollection('rankings', { limit: 1000 });
  const [shownId, setShownId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const rows = rankings.data ?? [];
  const shown = rows.find((row) => row.id === shownId) ?? null;
  const positions = rows.map((row) => num(row.fields.position)).filter((value): value is number => value !== null);
  const top3 = positions.filter((value) => value <= 3).length;
  const top10 = positions.filter((value) => value <= 10).length;
  const average = positions.length ? positions.reduce((sum, value) => sum + value, 0) / positions.length : null;
  const clicks = rows.reduce((sum, row) => sum + (num(row.fields.clicks) ?? 0), 0);
  const improved = rows.filter((row) => num(row.fields.previous) !== null && num(row.fields.position) !== null && (num(row.fields.position) as number) < (num(row.fields.previous) as number)).length;

  return (
    <Page
      title="Rankings"
      description="Where your pages rank on Google for the keywords you track. Free from Search Console when it's linked; or bought from DataForSEO, up to $0.15 a check."
      actions={
        <div className="flex items-center gap-2">
          <ActionButton name="buy-data" inputs={{ task: 'rankings' }}>
            Buy rankings
          </ActionButton>
          <WorkflowButton workflow="import-search-console" variant="primary">
            Import from Search Console
          </WorkflowButton>
        </div>
      }
    >
      <Waiting kinds={['money']} title="Waiting for your approval" description="Paid data runs only after you approve its cost." />
      {rankings.error && <Notice tone="failed">{rankings.error}</Notice>}
      <Metrics>
        <Metric label="Tracked" value={formatCount(rows.length)} hint={`${positions.length} ranking in the results`} />
        <Metric label="Top 3" value={formatCount(top3)} hint="Positions 1 to 3" />
        <Metric label="Top 10" value={formatCount(top10)} hint={`${improved} moved up last check`} />
        <Metric label="Average position" value={average === null ? DASH : average.toFixed(1)} hint="Of the ranking keywords" />
        <Metric label="Clicks" value={clicks ? formatCount(clicks) : DASH} hint="28 days · Search Console" />
      </Metrics>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-caption text-fg-secondary">
        <span>Tip: no Search Console connection here? Read it in your browser, where you're signed in to it. Reading only.</span>
        <WorkflowButton workflow="read-search-console" size="sm" variant="ghost">
          Read Search Console in your browser
        </WorkflowButton>
      </div>
      <Section title="Tracked keywords" description="Open one for its position over time." actions={<TrackKeyword />}>
        <Table<RecordRow>
          rows={rankings.loading && rankings.data === undefined ? undefined : rows}
          loading={rankings.loading && rankings.data === undefined}
          rowKey={(row) => row.id}
          initialSort={{ key: 'position', direction: 'asc' }}
          selectedKey={open ? shownId : null}
          onRowClick={(row) => {
            setShownId(row.id);
            setOpen(true);
          }}
          columns={[
            { key: 'keyword', title: 'Keyword', value: (row) => str(row.fields.keyword) || row.id, render: (row) => str(row.fields.keyword) || row.id },
            { key: 'position', title: 'Position', numeric: true, width: '120px', value: (row) => num(row.fields.position) ?? 999, render: (row) => (num(row.fields.position) === null ? <span className="whitespace-nowrap text-fg-tertiary">{checked(row) ? unranked(row) : 'Not checked'}</span> : String(num(row.fields.position))) },
            {
              key: 'change',
              title: 'Change',
              numeric: true,
              width: '96px',
              value: (row) => (num(row.fields.previous) !== null && num(row.fields.position) !== null ? (num(row.fields.previous) as number) - (num(row.fields.position) as number) : null),
              render: (row) => {
                const before = num(row.fields.previous);
                const now = num(row.fields.position);
                if (before === null || now === null) return DASH;
                const moved = before - now;
                return moved === 0 ? '0' : moved > 0 ? `Up ${moved}` : `Down ${-moved}`;
              },
            },
            { key: 'best', title: 'Best', numeric: true, width: '80px', value: (row) => num(row.fields.best), render: (row) => (num(row.fields.best) === null ? DASH : String(num(row.fields.best))) },
            { key: 'clicks', title: 'Clicks', numeric: true, width: '88px', value: (row) => num(row.fields.clicks), render: (row) => (num(row.fields.clicks) === null ? DASH : formatCount(num(row.fields.clicks) as number)) },
            { key: 'url', title: 'Ranking page', value: (row) => str(row.fields.url), render: (row) => <span className="block truncate" style={CELL} title={str(row.fields.url)}>{shortUrl(row.fields.url) || DASH}</span> },
          ]}
          empty="No keywords tracked yet. Import from Search Console, or track a keyword and buy its ranking."
        />
      </Section>
      <Sheet open={open && shown !== null} onOpenChange={setOpen} title={shown ? str(shown.fields.keyword) || shown.id : ''} description={shown ? (checked(shown) ? `Checked ${formatDay(shown.fields.checkedAt)} · ${SOURCE[str(shown.fields.source)] ?? ''}` : 'Not checked yet: Buy rankings or Import from Search Console checks it.') : undefined}
        size="lg"
        actions={
          shown ? (
            <WorkflowButton workflow="check-results" inputs={{ keyword: str(shown.fields.keyword) || shown.id }} size="sm">
              Check in your browser
            </WorkflowButton>
          ) : undefined
        }
      >
        {shown && <PositionHistory id={shown.id} />}
      </Sheet>
    </Page>
  );
}

function PositionHistory({ id }: { id: string }) {
  const history = useRecordHistory('rankings', { id });
  const points = seriesFromHistory(history.data ?? [], 'position')
    .filter((point) => point.value !== null)
    .map((point) => ({ day: today(new Date(point.at)), position: point.value }));
  return (
    <div className="flex flex-col gap-3">
      <LineChart data={points} x="day" series={[{ key: 'position', label: 'Position (lower is better)' }]} height={220} label="Position over time" empty="One point per check." />
      <p className="text-caption text-fg-tertiary">Position 1 is the top of the results, so a falling line means the page is climbing.</p>
    </div>
  );
}

function TrackKeyword() {
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  // No <form>: the app's dashboard frame is sandboxed without allow-forms, so a submit never fires there.
  const submit = async () => {
    const keyword = value.trim().toLowerCase();
    if (!keyword) return;
    setBusy(true);
    setProblem(null);
    try {
      await upsertRecord({ collection: 'rankings', id: keyword, fields: { keyword, source: 'manual' } });
      setValue('');
    } catch (error) {
      setProblem(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex items-start gap-2" onKeyDown={(event) => { if (event.key === 'Enter' && !event.nativeEvent.isComposing) { event.preventDefault(); void submit(); } }}>
      <div className="flex flex-col gap-1">
        <Input aria-label="Keyword to track" value={value} onChange={(event) => setValue(event.target.value)} placeholder="cold brew ratio" className="h-7 w-48" />
        {problem && <span className="text-caption text-fg-secondary">{problem}</span>}
      </div>
      <Button size="sm" onClick={() => void submit()} disabled={busy || !value.trim()}>
        Track keyword
      </Button>
    </div>
  );
}
