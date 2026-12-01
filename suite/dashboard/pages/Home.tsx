import {
  ActionButton,
  Button,
  formatCount,
  Metric,
  Metrics,
  Notice,
  Page,
  Table,
  Section,
  seriesFromHistory,
  Skeleton,
  Sparkline,
  StatusDot,
  useApprovals,
  useCollection,
  useJsonFile,
  usePages,
  useRecordHistory,
  WorkflowButton,
  type RecordRow,
  type StatusTone,
} from '@dashagent/dashboard';
import { Attribution } from '../components/Attribution';
import { Onboarding, type OnboardingState } from '../components/Onboarding';
import { DASH, formatDay, num, signed, str, timeOf, today, useMine } from '../components/util';

const DAY = 86_400_000;

export function Home() {
  const mine = useMine();
  const onboarding = useJsonFile<OnboardingState>('data/onboarding.json');
  if (mine.loading || (onboarding.loading && onboarding.data === undefined)) {
    return (
      <Page title="Home">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-48 w-full" />
      </Page>
    );
  }
  // Without the site there's nothing to show yet: start (or restart) the onboarding at its first step.
  if (!mine.row) return <Onboarding state={onboarding.data && !onboarding.data.done ? onboarding.data : null} />;
  if (onboarding.data && !onboarding.data.done) return <Onboarding state={onboarding.data} />;
  return <Studio domain={str(mine.row.fields.domain) || mine.row.id} name={str(mine.row.fields.name)} />;
}

function Studio({ domain, name }: { domain: string; name: string }) {
  const history = useRecordHistory('domains', { id: domain });
  const mine = useCollection('domains', { where: { role: 'mine' }, limit: 1 });
  const live = useCollection('backlinks', { where: { status: 'live' }, limit: 1000 });
  const backlinks = useCollection('backlinks', { limit: 1000 });
  const published = useCollection('posts', { where: { status: 'published' }, limit: 1000 });
  const rankings = useCollection('rankings', { limit: 1000 });
  const waiting = useApprovals().data ?? [];

  const drPoints = seriesFromHistory(history.data ?? [], 'dr').filter((point) => point.value !== null);
  const dr = num(mine.data?.[0]?.fields.dr);
  const monthAgo = [...drPoints].reverse().find((point) => point.at <= Date.now() - 30 * DAY)?.value ?? null;
  const liveRows = live.data ?? [];
  const referring = new Set(liveRows.map((row) => str(row.fields.domain) || row.id)).size;
  const since = (value: unknown, days: number) => {
    const at = timeOf(value);
    return at !== null && at >= Date.now() - days * DAY;
  };
  const lostLately = (backlinks.data ?? []).filter((row) => row.fields.status === 'lost' && since(row.fields.checkedAt, 30)).length;
  const publishedRows = published.data ?? [];
  const publishedMonth = publishedRows.filter((row) => since(row.fields.publishedAt, 30)).length;
  const ranked = (rankings.data ?? []).map((row) => num(row.fields.position)).filter((position): position is number => position !== null);
  const top10 = ranked.filter((position) => position <= 10).length;
  const gates = waiting.filter((approval) => approval.type === 'gate').length;

  return (
    <Page
      title={name || domain}
      description={name ? `${domain} · where your organic growth stands today.` : 'Where your organic growth stands today.'}
      actions={
        <WorkflowButton workflow="write-post" variant="primary">
          Write a post
        </WorkflowButton>
      }
    >
      <Metrics>
        <Metric
          label="Domain Rating"
          value={dr === null ? DASH : String(dr)}
          hint={
            <span className="inline-flex flex-wrap items-center gap-x-2">
              <span>{dr === null ? 'Check DR to see it' : monthAgo === null ? 'First check' : `${signed(dr - monthAgo)} in 30 days`}</span>
              <Attribution />
            </span>
          }
          trend={drPoints.length > 1 ? <Sparkline values={drPoints.slice(-26).map((point) => point.value as number)} label="Domain Rating, last six months" /> : undefined}
        />
        <Metric label="Links won" value={formatCount(liveRows.length)} hint={`From ${referring.toLocaleString('en-US')} ${referring === 1 ? 'site' : 'sites'}${lostLately ? ` · ${lostLately} lost in 30 days` : ''}`} />
        <Metric label="Posts published" value={formatCount(publishedRows.length)} hint={publishedMonth ? `${publishedMonth} in the last 30 days` : 'None in the last 30 days'} />
        <Metric label="Keywords in the top 10" value={ranked.length === 0 ? DASH : formatCount(top10)} hint={ranked.length === 0 ? 'Track rankings to see it' : `Of ${ranked.length} tracked`} />
        <Metric
          label="Waiting for you"
          value={
            <span className="inline-flex items-center gap-2">
              {formatCount(waiting.length)}
              {waiting.length > 0 && <StatusDot tone="waiting" />}
            </span>
          }
          hint={gates > 0 ? 'Posts to publish, emails to send' : waiting.length > 0 ? 'Questions from the agents' : 'Nothing to decide'}
        />
      </Metrics>

      <Section title="Quick actions">
        <div className="flex flex-wrap items-start gap-2">
          <WorkflowButton workflow="find-keywords">Find keywords</WorkflowButton>
          <WorkflowButton workflow="plan-calendar">Plan calendar</WorkflowButton>
          <WorkflowButton workflow="find-prospects">Find prospects</WorkflowButton>
          <ActionButton name="check-links">Check links</ActionButton>
          <ActionButton name="check-dr" inputs={{ domain: '' }}>
            Check DR
          </ActionButton>
          <ActionButton name="audit-site" inputs={{ pages: 200 }}>
            Audit site
          </ActionButton>
        </div>
      </Section>

      <NeedsYou />

      <NextToWrite />
    </Page>
  );
}

interface Need {
  key: string;
  tone: StatusTone;
  text: string;
  page: string;
  verb: string;
}

/** The next planned posts, soonest first, each with Write post. */
function NextToWrite() {
  const planned = useCollection('posts', { where: { status: 'planned' }, limit: 200 });
  const rows = [...(planned.data ?? [])].sort((a, b) => str(a.fields.planned).localeCompare(str(b.fields.planned))).slice(0, 5);
  return (
    <Section title="Next to write" description="Planned posts, soonest first.">
      {planned.error && <Notice tone="failed">{planned.error}</Notice>}
      <Table<RecordRow>
        rows={planned.loading && planned.data === undefined ? undefined : rows}
        loading={planned.loading && planned.data === undefined}
        rowKey={(row) => row.id}
        columns={[
          { key: 'title', title: 'Post', sortable: false, render: (row) => str(row.fields.title) || row.id },
          { key: 'keyword', title: 'Keyword', sortable: false, render: (row) => str(row.fields.keyword) || DASH },
          { key: 'planned', title: 'Planned for', sortable: false, width: '136px', render: (row) => formatDay(row.fields.planned) },
          {
            key: 'actions',
            title: '',
            sortable: false,
            sticky: true,
            width: '136px',
            render: (row) => (
              <WorkflowButton workflow="write-post" collection="posts" record={row} inputs={{ slug: str(row.fields.slug) || row.id, keyword: str(row.fields.keyword) }} size="sm">
                Write post
              </WorkflowButton>
            ),
          },
        ]}
        empty="Nothing planned. Plan calendar picks the next keywords to write about."
      />
    </Section>
  );
}

/** What needs the person, each with where to act on it. */
function NeedsYou() {
  const { go } = usePages();
  const approvals = useApprovals().data ?? [];
  const lost = useCollection('backlinks', { where: { status: 'lost' }, limit: 100 }).data ?? [];
  const changed = useCollection('backlinks', { where: { status: 'changed' }, limit: 100 }).data ?? [];
  const replied = useCollection('prospects', { where: { status: 'replied' }, limit: 100 }).data ?? [];
  const drafts = useCollection('outreach', { where: { status: 'draft' }, limit: 500 }).data ?? [];
  const review = useCollection('posts', { where: { status: 'review' }, limit: 100 }).data ?? [];
  const errors = useCollection('issues', { where: { severity: 'error', status: 'open' }, limit: 1 });
  const due = drafts.filter((row) => Number(row.fields.step) > 1 && str(row.fields.sendAfter) !== '' && str(row.fields.sendAfter) <= today());
  const recentLost = lost.filter((row) => (timeOf(row.fields.checkedAt) ?? 0) >= Date.now() - 14 * DAY);
  const publish = approvals.filter((approval) => approval.type === 'gate' && approval.gate.spec.kind === 'publish').length;
  const send = approvals.filter((approval) => approval.type === 'gate' && approval.gate.spec.kind === 'send').length;
  const spend = approvals.filter((approval) => approval.type === 'gate' && approval.gate.spec.kind === 'money').length;
  const other = approvals.length - publish - send - spend;
  const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

  const needs: Need[] = [
    publish && { key: 'publish', tone: 'waiting', text: `${plural(publish, 'post is', 'posts are')} ready to publish`, page: 'content', verb: 'Review' },
    send && { key: 'send', tone: 'waiting', text: `${plural(send, 'email waits', 'emails wait')} for you to send`, page: 'links', verb: 'Review' },
    spend && { key: 'spend', tone: 'waiting', text: `${plural(spend, 'purchase waits', 'purchases wait')} for your approval`, page: 'rankings', verb: 'Review' },
    other > 0 && { key: 'other', tone: 'waiting', text: `${plural(other, 'question', 'questions')} from the agents`, page: 'activity', verb: 'Answer' },
    replied.length && { key: 'replied', tone: 'waiting', text: `${plural(replied.length, 'prospect replied', 'prospects replied')}: answer them from your inbox, then mark the result`, page: 'links', verb: 'Open' },
    review.length && { key: 'review', tone: 'idle', text: `${plural(review.length, 'post is', 'posts are')} in review`, page: 'content', verb: 'Open' },
    recentLost.length && { key: 'lost', tone: 'failed', text: `${plural(recentLost.length, 'link was', 'links were')} lost in the last two weeks`, page: 'backlinks', verb: 'See' },
    changed.length && { key: 'changed', tone: 'idle', text: `${plural(changed.length, 'link changed', 'links changed')} (type, anchor or target)`, page: 'backlinks', verb: 'See' },
    due.length && { key: 'due', tone: 'idle', text: `${plural(due.length, 'follow-up is', 'follow-ups are')} due`, page: 'links', verb: 'Open' },
    (errors.total ?? 0) > 0 && { key: 'errors', tone: 'failed', text: `${plural(errors.total ?? 0, 'site error is', 'site errors are')} open`, page: 'health', verb: 'Fix' },
  ].filter((need): need is Need => Boolean(need));

  return (
    <Section title="Needs you" count={needs.length || undefined}>
      {errors.error && <Notice tone="failed">{errors.error}</Notice>}
      {needs.length === 0 ? (
        <p className="text-body text-fg-secondary">Nothing needs you right now. New approvals, replies and lost links show up here.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-border rounded-md border border-border">
          {needs.map((need) => (
            <li key={need.key} className="flex items-center gap-3 px-3 py-2">
              <StatusDot tone={need.tone} />
              <span className="min-w-0 flex-1 truncate text-body" title={need.text}>
                {need.text}
              </span>
              <Button size="sm" variant="ghost" onClick={() => go(need.page)}>
                {need.verb}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
