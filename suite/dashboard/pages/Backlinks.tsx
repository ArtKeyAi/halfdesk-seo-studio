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
  RecordTable,
  runAction,
  Section,
  StatusDot,
  upsertRecord,
  useCollection,
  useRecordHistory,
  type RecordHistoryEntry,
  type RecordRow,
} from '@halfdesk/dashboard';
import { useMemo, useState } from 'react';
import { Attribution } from '../components/Attribution';
import { ScheduleButton } from '../components/ScheduleButton';
import { Status } from '../components/Status';
import { DASH, formatDay, hostOf, num, sentence, shortUrl, str, timeOf, today } from '../components/util';

/** A long value in a table cell: one line, cut with an ellipsis, the whole value on hover. */
const CELL = { maxWidth: 240 } as const;

const DAY = 86_400_000;

/** Live links week by week, from each link's status history. */
function liveOverTime(history: readonly RecordHistoryEntry[]) {
  if (history.length === 0) return [];
  const sorted = [...history].sort((a, b) => a.at - b.at);
  const status = new Map<string, string>();
  const points: Array<{ day: string; live: number; lost: number }> = [];
  let index = 0;
  const start = sorted[0]!.at;
  for (let at = start + 7 * DAY; ; at += 7 * DAY) {
    const until = Math.min(at, Date.now());
    while (index < sorted.length && sorted[index]!.at <= until) {
      const entry = sorted[index]!;
      if (entry.op === 'delete') status.delete(entry.id);
      else for (const change of entry.changes) if (change.field === 'status' && typeof change.to === 'string') status.set(entry.id, change.to);
      index += 1;
    }
    const values = [...status.values()];
    points.push({ day: today(new Date(until)), live: values.filter((value) => value === 'live' || value === 'changed').length, lost: values.filter((value) => value === 'lost').length });
    if (until >= Date.now()) break;
  }
  return points;
}

export function Backlinks() {
  const links = useCollection('backlinks', { limit: 1000 });
  const history = useRecordHistory('backlinks');
  const rows = links.data ?? [];
  const live = rows.filter((row) => row.fields.status === 'live' || row.fields.status === 'changed');
  const sites = new Set(live.map((row) => str(row.fields.domain) || hostOf(row.fields.url))).size;
  const follow = live.filter((row) => row.fields.rel === 'follow').length;
  const lostRecent = rows.filter((row) => row.fields.status === 'lost' && (timeOf(row.fields.checkedAt) ?? 0) >= Date.now() - 30 * DAY);
  const checked = rows.map((row) => timeOf(row.fields.checkedAt)).filter((at): at is number => at !== null);
  const lastCheck = checked.length ? Math.max(...checked) : null;
  const series = useMemo(() => liveOverTime(history.data ?? []), [history.data]);

  return (
    <Page
      title="Backlinks"
      description="The links you've won, each checked on its page: live, changed (link type, anchor or target) or lost."
      actions={
        <div className="flex items-center gap-2">
          <ScheduleButton action="check-links" cron="0 7 * * *" title="Check backlinks every day">
            Check every day
          </ScheduleButton>
          <ActionButton name="check-links" variant="primary">
            Check links
          </ActionButton>
        </div>
      }
    >
      {links.error && <Notice tone="failed">{links.error}</Notice>}
      {lostRecent.length > 0 && <Notice tone="failed">{`${lostRecent.length} ${lostRecent.length === 1 ? 'link was' : 'links were'} lost in the last 30 days: ${lostRecent.slice(0, 3).map((row) => hostOf(row.fields.url)).join(', ')}${lostRecent.length > 3 ? ' and more' : ''}. Ask the site to restore it, or replace it.`}</Notice>}
      <Metrics>
        <Metric label="Live links" value={formatCount(live.length)} hint={`From ${sites} ${sites === 1 ? 'site' : 'sites'}`} />
        <Metric label="Follow links" value={live.length ? `${Math.round((follow / live.length) * 100)}%` : DASH} hint={`${follow} pass authority`} />
        <Metric label="Lost in 30 days" value={formatCount(lostRecent.length)} hint={lostRecent.length ? 'Shown below as lost' : 'None lost'} />
        <Metric label="Last checked" value={lastCheck ? formatDay(new Date(lastCheck).toISOString(), true) : DASH} hint={lastCheck ? 'Check links opens every page' : 'Not checked yet'} />
      </Metrics>
      <Section title="Live links over time">
        <LineChart
          data={series}
          x="day"
          series={[
            { key: 'live', label: 'Live' },
            { key: 'lost', label: 'Lost', tone: 'failed' },
          ]}
          height={200}
          label="Live and lost backlinks per week"
          empty="Each check adds a point. Add the links you win, then Check links."
        />
      </Section>
      <Section title="All links" actions={<AddLink />}>
        <RecordTable
          collection="backlinks"
          fields={['url', 'rel', 'dr', 'status']}
          render={{
            // The anchor text under its page, and when it was checked under its status: five columns fit at 1024 px.
            url: (row) => (
              <span className="flex min-w-0 flex-col">
                <span className="truncate" style={CELL} title={str(row.fields.url) || row.id}>
                  {shortUrl(row.fields.url || row.id)}
                </span>
                {str(row.fields.anchor) && (
                  <span className="truncate text-caption text-fg-tertiary" style={CELL} title={str(row.fields.anchor)}>
                    “{str(row.fields.anchor)}”
                  </span>
                )}
              </span>
            ),
            rel: (row) => (row.fields.rel === 'ugc' ? 'UGC' : sentence(row.fields.rel)),
            dr: (row) => (num(row.fields.dr) === null ? DASH : String(num(row.fields.dr))),
            status: (row) => <LinkStatus row={row} />,
          }}
          search={{ fields: ['url', 'anchor', 'domain', 'target'], placeholder: 'Search linking pages or anchors' }}
          filters={[{ field: 'status', label: 'Status' }, { field: 'rel', label: 'Link type' }]}
          details="sheet"
          empty="No links yet. Mark a prospect won on Link building, or add a link you already have."
        />
        <div className="mt-2 flex justify-end">
          <Attribution />
        </div>
      </Section>
    </Page>
  );
}

/**
 * A link's status with what the last check said under it: what changed, or why the page couldn't be reached. A link
 * never confirmed whose page didn't answer reads "Couldn't reach", not "Pending"; a live one keeps its status (a
 * slow server never marks a link lost) with the reason below.
 */
function LinkStatus({ row }: { row: RecordRow }) {
  const note = str(row.fields.note);
  const unreachable = note.startsWith("Couldn't check");
  const pending = str(row.fields.status) === 'pending' || !str(row.fields.status);
  return (
    <span className="flex min-w-0 flex-col">
      {pending && unreachable ? (
        <span className="inline-flex items-center gap-2 whitespace-nowrap">
          <StatusDot tone="failed" />
          <span className="text-fg">Couldn't reach</span>
        </span>
      ) : (
        <Status value={row.fields.status} />
      )}
      {(note || str(row.fields.checkedAt)) && (
        <span className="truncate text-caption text-fg-tertiary" style={{ maxWidth: 220 }} title={note || undefined}>
          {[str(row.fields.checkedAt) ? `Checked ${formatDay(row.fields.checkedAt, true)}` : '', note.replace(/^Couldn't check: /, '')].filter(Boolean).join(' · ')}
        </span>
      )}
    </span>
  );
}

function AddLink() {
  const [url, setUrl] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // No <form>: the app's dashboard frame is sandboxed without allow-forms, so a submit never fires there.
  const submit = async () => {
    const address = url.trim();
    if (!/^https?:\/\/\S+\.\S+/.test(address)) {
      setProblem('Paste the full address of the page that links to you.');
      return;
    }
    setBusy(true);
    setProblem(null);
    try {
      await upsertRecord({ collection: 'backlinks', id: address, fields: { url: address, domain: hostOf(address), status: 'pending', source: 'manual' } });
      setUrl('');
      await runAction('check-links');
    } catch (error) {
      setProblem(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex items-start gap-2" onKeyDown={(event) => { if (event.key === 'Enter' && !event.nativeEvent.isComposing) { event.preventDefault(); void submit(); } }}>
      <div className="flex flex-col gap-1">
        <Input aria-label="Linking page" value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://site.com/page-linking-to-you" className="h-7 w-64" />
        {problem && <span className="text-caption text-fg-secondary">{problem}</span>}
      </div>
      <Button size="sm" onClick={() => void submit()} disabled={busy || !url.trim()}>
        Add link
      </Button>
    </div>
  );
}
