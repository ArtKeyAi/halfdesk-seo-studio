import { formatCount, Metric, Metrics, Notice, Page, SearchInput, Segmented, Table, Toolbar, useCollection, WorkflowButton, type RecordRow } from '@halfdesk/dashboard';
import { useState } from 'react';
import { Calendar } from '../components/Calendar';
import { PostSheet } from '../components/PostSheet';
import { Status } from '../components/Status';
import { Waiting } from '../components/Waiting';
import { DASH, formatDay, num, score, str, timeOf } from '../components/util';

const STATUSES = ['all', 'planned', 'brief', 'drafting', 'editing', 'review', 'published'] as const;
type Filter = (typeof STATUSES)[number];
/** A long title or keyword may break anywhere, so one long word never pushes Words and Date out of view. */
const WRAP = { overflowWrap: 'anywhere' } as const;

const ORDER = { planned: 0, brief: 1, drafting: 2, editing: 3, review: 4, published: 5 } as Record<string, number>;

export function Content() {
  const posts = useCollection('posts', { limit: 1000 });
  const [view, setView] = useState<'library' | 'calendar'>('library');
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [shownId, setShownId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const rows = posts.data ?? [];
  const shown = rows.find((row) => row.id === shownId) ?? null;
  const openRow = (row: RecordRow) => {
    setShownId(row.id);
    setOpen(true);
  };

  const published = rows.filter((row) => row.fields.status === 'published');
  const inProgress = rows.filter((row) => ['brief', 'drafting', 'editing', 'review'].includes(str(row.fields.status)));
  const upcoming = rows.filter((row) => row.fields.status === 'planned' && (timeOf(row.fields.planned) ?? 0) >= Date.now() - 86_400_000);
  const human = published.map((row) => num(row.fields.humanScore)).filter((value): value is number => value !== null);
  const needle = query.trim().toLowerCase();
  const visible = rows.filter((row) => (filter === 'all' || row.fields.status === filter) && (!needle || `${str(row.fields.title)} ${str(row.fields.keyword)} ${row.id}`.toLowerCase().includes(needle)));

  return (
    <Page
      title="Content"
      description="Every post from planned to published. Each one is briefed, drafted, made to read human and checked for SEO before it waits for your approval."
      actions={
        <WorkflowButton workflow="write-post" variant="primary">
          Write a post
        </WorkflowButton>
      }
    >
      <Waiting kinds={['publish']} title="Ready to publish" description="Approve to publish on your site, or reject to send it back." />
      {posts.error && <Notice tone="failed">{posts.error}</Notice>}
      <Metrics>
        <Metric label="Published" value={formatCount(published.length)} hint={`${published.filter((row) => (timeOf(row.fields.publishedAt) ?? 0) >= Date.now() - 30 * 86_400_000).length} in the last 30 days`} />
        <Metric label="In progress" value={formatCount(inProgress.length)} hint={`${rows.filter((row) => row.fields.status === 'review').length} in review`} />
        <Metric label="Planned" value={formatCount(upcoming.length)} hint={upcoming.length ? `Next: ${formatDay([...upcoming].sort((a, b) => str(a.fields.planned).localeCompare(str(b.fields.planned)))[0]?.fields.planned)}` : 'Plan calendar fills it'} />
        <Metric label="Reads human" value={human.length ? String(Math.round(human.reduce((sum, value) => sum + value, 0) / human.length)) : DASH} hint="Average of the published posts" />
      </Metrics>

      <div className="flex flex-wrap items-center gap-3">
        <Segmented
          value={view}
          onValueChange={setView}
          options={[
            { value: 'library', label: 'Library' },
            { value: 'calendar', label: 'Calendar' },
          ]}
          aria-label="View"
        />
      </div>

      {view === 'calendar' ? (
        <Calendar posts={rows} onOpen={openRow} />
      ) : (
        <div className="flex flex-col gap-3">
          <Toolbar end={<SearchInput value={query} onChange={setQuery} placeholder="Search posts or keywords" />}>
            <Segmented
              value={filter}
              onValueChange={setFilter}
              options={STATUSES.map((status) => ({ value: status, label: status === 'all' ? 'All' : status[0]!.toUpperCase() + status.slice(1) }))}
              aria-label="Status"
            />
          </Toolbar>
          <Table<RecordRow>
            rows={posts.loading && posts.data === undefined ? undefined : visible}
            loading={posts.loading && posts.data === undefined}
            rowKey={(row) => row.id}
            initialSort={{ key: 'date', direction: 'desc' }}
            selectedKey={open ? shownId : null}
            onRowClick={openRow}
            columns={[
              { key: 'title', title: 'Post', value: (row) => str(row.fields.title) || row.id, render: (row) => <span title={str(row.fields.title) || row.id} style={WRAP}>{str(row.fields.title) || row.id}</span> },
              { key: 'keyword', title: 'Keyword', width: '20%', value: (row) => str(row.fields.keyword), render: (row) => <span style={WRAP}>{str(row.fields.keyword) || DASH}</span> },
              { key: 'status', title: 'Status', width: '120px', value: (row) => ORDER[str(row.fields.status)] ?? 0, render: (row) => <Status value={row.fields.status} /> },
              { key: 'seoScore', title: 'SEO', numeric: true, width: '72px', value: (row) => num(row.fields.seoScore), render: (row) => score(row.fields.seoScore) },
              { key: 'humanScore', title: 'Reads human', numeric: true, width: '120px', value: (row) => num(row.fields.humanScore), render: (row) => score(row.fields.humanScore) },
              { key: 'words', title: 'Words', numeric: true, width: '88px', value: (row) => num(row.fields.words), render: (row) => (num(row.fields.words) === null ? DASH : formatCount(num(row.fields.words) as number)) },
              { key: 'date', title: 'Date', width: '120px', value: (row) => str(row.fields.status === 'published' ? row.fields.publishedAt : row.fields.planned), render: (row) => formatDay(row.fields.status === 'published' ? row.fields.publishedAt : row.fields.planned) },
            ]}
            empty={rows.length === 0 ? 'No posts yet. Plan calendar schedules posts from your keywords, or Write a post starts one now.' : 'No posts match.'}
          />
        </div>
      )}
      <PostSheet row={shown} open={open} onOpenChange={setOpen} />
    </Page>
  );
}
