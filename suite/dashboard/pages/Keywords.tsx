import { formatCount, Metric, Metrics, Notice, Page, RecordTable, Section, Segmented, Sheet, Table, useCollection, WorkflowButton, type RecordRow } from '@dashagent/dashboard';
import { useState } from 'react';
import { Status } from '../components/Status';
import { DASH, num, sentence, str } from '../components/util';

const slugOf = (term: string) => term.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);

/** The verb for a keyword: brief it when new, write it once planned or briefed, nothing after. */
function KeywordVerb({ row }: { row: RecordRow }) {
  const status = str(row.fields.status);
  const term = str(row.fields.term) || row.id;
  if (status === 'new')
    return (
      <WorkflowButton workflow="write-brief" collection="keywords" record={row} inputs={{ keyword: term, slug: slugOf(term) }} size="sm">
        Write brief
      </WorkflowButton>
    );
  if (status === 'planned' || status === 'brief')
    return (
      <WorkflowButton workflow="write-post" collection="keywords" record={row} inputs={{ slug: str(row.fields.post) || slugOf(term), keyword: term }} size="sm">
        Write post
      </WorkflowButton>
    );
  return null;
}

interface Cluster {
  name: string;
  keywords: number;
  volume: number;
  covered: number;
  difficulty: number | null;
  pillar: string;
}

export function Keywords() {
  const [view, setView] = useState<'keywords' | 'clusters'>('keywords');
  const keywords = useCollection('keywords', { limit: 1000 });
  const rows = keywords.data ?? [];
  const live = rows.filter((row) => row.fields.status !== 'skipped');
  const newCount = live.filter((row) => row.fields.status === 'new').length;
  const covered = live.filter((row) => row.fields.status === 'published').length;
  const volume = live.reduce((sum, row) => sum + (num(row.fields.volume) ?? 0), 0);
  const easy = live.filter((row) => (num(row.fields.difficulty) ?? 100) < 25 && row.fields.status === 'new').length;

  return (
    <Page
      title="Keywords"
      description="What people search for that you could rank for, grouped into topic clusters. Brief a keyword, then write its post."
      actions={
        <div className="flex items-center gap-2">
          <WorkflowButton workflow="plan-calendar">Plan calendar</WorkflowButton>
          <WorkflowButton workflow="find-keywords" variant="primary">
            Find keywords
          </WorkflowButton>
        </div>
      }
    >
      {keywords.error && <Notice tone="failed">{keywords.error}</Notice>}
      <Metrics>
        <Metric label="Keywords" value={formatCount(live.length)} hint={`${newCount} not planned yet`} />
        <Metric label="Covered" value={live.length ? `${Math.round((covered / live.length) * 100)}%` : DASH} hint={`${covered} with a published post`} />
        <Metric label="Searches a month" value={volume ? formatCount(volume) : DASH} hint={volume ? 'Across the keywords with a volume' : 'From Search Console or Buy SEO data'} />
        <Metric label="Easy wins" value={formatCount(easy)} hint="New, with difficulty under 25" />
      </Metrics>
      <Segmented
        value={view}
        onValueChange={setView}
        options={[
          { value: 'keywords', label: 'Keywords' },
          { value: 'clusters', label: 'Clusters' },
        ]}
        aria-label="View"
        className="w-fit"
      />
      {view === 'keywords' ? (
        <RecordTable
          collection="keywords"
          fields={['term', 'cluster', 'intent', 'volume', 'difficulty', 'priority', 'status']}
          render={{
            status: (row) => <Status value={row.fields.status} />,
            intent: (row) => sentence(row.fields.intent),
            priority: (row) => sentence(row.fields.priority),
          }}
          search={{ fields: ['term', 'cluster'], placeholder: 'Search keywords or clusters' }}
          filters={[{ field: 'status' }, { field: 'intent' }, { field: 'priority' }]}
          details="sheet"
          rowActions={(row) => <KeywordVerb row={row} />}
          empty="No keywords yet. Find keywords turns a seed into free ideas from autocomplete, clustered and scored."
        />
      ) : (
        <Clusters rows={live} />
      )}
    </Page>
  );
}

function Clusters({ rows }: { rows: RecordRow[] }) {
  const [shown, setShown] = useState<Cluster | null>(null);
  const [open, setOpen] = useState(false);
  const groups = new Map<string, RecordRow[]>();
  for (const row of rows) {
    const name = str(row.fields.cluster) || 'No cluster';
    groups.set(name, [...(groups.get(name) ?? []), row]);
  }
  const clusters: Cluster[] = [...groups].map(([name, items]) => {
    const difficulties = items.map((row) => num(row.fields.difficulty)).filter((value): value is number => value !== null);
    const pillar = [...items].sort((a, b) => (num(b.fields.volume) ?? 0) - (num(a.fields.volume) ?? 0))[0];
    return {
      name,
      keywords: items.length,
      volume: items.reduce((sum, row) => sum + (num(row.fields.volume) ?? 0), 0),
      covered: items.filter((row) => row.fields.status === 'published').length,
      difficulty: difficulties.length ? Math.round(difficulties.reduce((sum, value) => sum + value, 0) / difficulties.length) : null,
      pillar: pillar ? str(pillar.fields.term) || pillar.id : '',
    };
  });
  return (
    <Section title="Topic clusters" description="Each cluster is a pillar topic and the searches around it. Cover one fully before starting the next.">
      <Table<Cluster>
        rows={clusters}
        rowKey={(cluster) => cluster.name}
        initialSort={{ key: 'volume', direction: 'desc' }}
        selectedKey={open ? (shown?.name ?? null) : null}
        onRowClick={(cluster) => {
          setShown(cluster);
          setOpen(true);
        }}
        columns={[
          { key: 'name', title: 'Cluster' },
          { key: 'pillar', title: 'Pillar keyword' },
          { key: 'keywords', title: 'Keywords', numeric: true, width: '104px' },
          { key: 'volume', title: 'Searches a month', numeric: true, width: '152px', render: (cluster) => (cluster.volume ? formatCount(cluster.volume) : DASH) },
          { key: 'difficulty', title: 'Difficulty', numeric: true, width: '104px', render: (cluster) => (cluster.difficulty === null ? DASH : String(cluster.difficulty)) },
          { key: 'covered', title: 'Covered', numeric: true, width: '104px', value: (cluster) => cluster.covered / cluster.keywords, render: (cluster) => `${cluster.covered} of ${cluster.keywords}` },
        ]}
        empty="No clusters yet. Find keywords groups new keywords into clusters."
      />
      <Sheet open={open && shown !== null} onOpenChange={setOpen} title={shown?.name ?? ''} description={shown ? `${shown.keywords} keywords · ${shown.covered} covered` : undefined} size="lg">
        {shown && (
          <RecordTable
            collection="keywords"
            where={shown.name === 'No cluster' ? undefined : { cluster: shown.name }}
            fields={['term', 'volume', 'difficulty', 'status']}
            render={{ status: (row) => <Status value={row.fields.status} /> }}
            rowActions={(row) => <KeywordVerb row={row} />}
            empty="No keywords in this cluster."
          />
        )}
      </Sheet>
    </Section>
  );
}
