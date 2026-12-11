import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  Field,
  formatCount,
  Input,
  LoadingButton,
  Metric,
  Metrics,
  Notice,
  Page,
  RecordHistory,
  SearchInput,
  Section,
  Segmented,
  Sheet,
  Table,
  Toolbar,
  upsertRecord,
  useCollection,
  WorkflowButton,
  type RecordRow,
} from '@halfdesk/dashboard';
import { useState } from 'react';
import { ShotDetails } from '../components/Captures';
import { Choice, LabelledChoice } from '../components/Choice';
import { Status } from '../components/Status';
import { DASH, formatDay, keywordId, num, onEnter, reason, sentence, shortUrl, str } from '../components/util';

const slugOf = (term: string) => term.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);

const INTENTS = ['informational', 'commercial', 'transactional', 'navigational'] as const;
const PRIORITIES = ['high', 'medium', 'low'] as const;
const STATUSES = ['new', 'planned', 'brief', 'writing', 'published', 'skipped'] as const;
const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 } as Record<string, number>;
const STATUS_ORDER = Object.fromEntries(STATUSES.map((status, index) => [status, index])) as Record<string, number>;

const termOf = (row: RecordRow) => str(row.fields.term) || row.id;

/** The verb for a keyword: brief it when new, write it once planned or briefed, nothing after. */
function KeywordVerb({ row }: { row: RecordRow }) {
  const status = str(row.fields.status);
  const term = termOf(row);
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
  const [adding, setAdding] = useState(false);
  const [shownId, setShownId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const keywords = useCollection('keywords', { limit: 1000 });
  const rows = keywords.data ?? [];
  const live = rows.filter((row) => row.fields.status !== 'skipped');
  const newCount = live.filter((row) => row.fields.status === 'new').length;
  const covered = live.filter((row) => row.fields.status === 'published').length;
  const volume = live.reduce((sum, row) => sum + (num(row.fields.volume) ?? 0), 0);
  const easy = live.filter((row) => (num(row.fields.difficulty) ?? 100) < 25 && row.fields.status === 'new').length;
  const shown = rows.find((row) => row.id === shownId) ?? null;
  const openRow = (row: RecordRow) => {
    setShownId(row.id);
    setOpen(true);
  };

  return (
    <Page
      title="Keywords"
      description="What people search for that you could rank for, grouped into topic clusters. Brief a keyword, then write its post."
      actions={
        <div className="flex items-center gap-2">
          <Button onClick={() => setAdding(true)}>Add keyword</Button>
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
        <Metric label="Searches a month" value={volume ? formatCount(volume) : DASH} hint={volume ? 'Across your keywords' : 'Search Console or Buy SEO data'} />
        <Metric label="Easy wins" value={formatCount(easy)} hint="New, difficulty under 25" />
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
      {view === 'keywords' ? <KeywordList rows={rows} loading={keywords.loading && keywords.data === undefined} selectedId={open ? shownId : null} onOpen={openRow} /> : <Clusters rows={live} selectedId={open ? shownId : null} onOpen={openRow} />}
      <LiveResults />
      <Sheet
        open={open && shown !== null}
        onOpenChange={setOpen}
        title={shown ? termOf(shown) : ''}
        description={shown ? `${str(shown.fields.cluster) || 'No cluster'} · ${sentence(shown.fields.status)}` : undefined}
        size="lg"
        actions={
          shown ? (
            <div className="flex items-center gap-2">
              <WorkflowButton workflow="check-results" inputs={{ keyword: termOf(shown) }} size="sm">
                Check live results
              </WorkflowButton>
              <KeywordVerb row={shown} />
            </div>
          ) : undefined
        }
      >
        {shown && <KeywordEditor key={shown.id} row={shown} />}
      </Sheet>
      <AddKeyword open={adding} onOpenChange={setAdding} clusters={[...new Set(live.map((row) => str(row.fields.cluster)).filter(Boolean))]} existing={new Set(rows.map((row) => row.id))} onOpen={openRow} rows={rows} />
    </Page>
  );
}

/** The keywords, compact enough that status and the verb stay in view at 1024 px; skipped ones only when asked. */
function KeywordList({ rows, loading, selectedId, onOpen }: { rows: RecordRow[]; loading: boolean; selectedId: string | null; onOpen: (row: RecordRow) => void }) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('active');
  const [intent, setIntent] = useState('all');
  const [priority, setPriority] = useState('all');
  const needle = query.trim().toLowerCase();
  const visible = rows.filter(
    (row) =>
      (status === 'active' ? row.fields.status !== 'skipped' : status === 'all' || row.fields.status === status) &&
      (intent === 'all' || row.fields.intent === intent) &&
      (priority === 'all' || row.fields.priority === priority) &&
      (!needle || `${termOf(row)} ${str(row.fields.cluster)}`.toLowerCase().includes(needle)),
  );
  const skipped = rows.filter((row) => row.fields.status === 'skipped').length;
  return (
    <div className="flex flex-col gap-3">
      <Toolbar end={<SearchInput value={query} onChange={setQuery} placeholder="Search keywords or clusters" />}>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <LabelledChoice label="Status" value={status} onChange={setStatus} options={[{ value: 'active', label: 'All but skipped' }, ...STATUSES, { value: 'all', label: 'Everything' }]} className="w-40" />
          <LabelledChoice label="Intent" value={intent} onChange={setIntent} options={[{ value: 'all', label: 'All' }, ...INTENTS]} className="w-36" />
          <LabelledChoice label="Priority" value={priority} onChange={setPriority} options={[{ value: 'all', label: 'All' }, ...PRIORITIES]} className="w-28" />
        </div>
      </Toolbar>
      <KeywordTable rows={visible} loading={loading} selectedId={selectedId} onOpen={onOpen} empty={rows.length === 0 ? 'No keywords yet. Find keywords turns a seed into free ideas from autocomplete, clustered and scored; or add one you already know.' : 'No keywords match.'} />
      {status === 'active' && skipped > 0 && <p className="text-caption text-fg-tertiary">{`${skipped} skipped ${skipped === 1 ? 'keyword is' : 'keywords are'} hidden: Status, Skipped shows them.`}</p>}
    </div>
  );
}

/** `narrow`: inside a cluster's sheet (720 px), only the keyword, its numbers, its status and its verb. */
function KeywordTable({ rows, loading, selectedId, onOpen, empty, narrow = false }: { rows: RecordRow[]; loading?: boolean; selectedId: string | null; onOpen: (row: RecordRow) => void; empty: string; narrow?: boolean }) {
  return (
    <Table<RecordRow>
      rows={loading ? undefined : rows}
      loading={loading}
      rowKey={(row) => row.id}
      initialSort={{ key: 'volume', direction: 'desc' }}
      selectedKey={selectedId}
      onRowClick={onOpen}
      limit={50}
      columns={[
        { key: 'term', title: 'Keyword', value: termOf, render: termOf },
        ...(narrow
          ? []
          : [
              { key: 'cluster', title: 'Cluster', value: (row: RecordRow) => str(row.fields.cluster), render: (row: RecordRow) => str(row.fields.cluster) || <span className="text-fg-tertiary">{DASH}</span> },
              { key: 'intent', title: 'Intent', width: '120px', value: (row: RecordRow) => str(row.fields.intent), render: (row: RecordRow) => sentence(row.fields.intent) },
            ]),
        { key: 'volume', title: 'Searches', numeric: true, width: '96px', value: (row) => num(row.fields.volume), render: (row) => (num(row.fields.volume) === null ? DASH : formatCount(num(row.fields.volume) as number)) },
        { key: 'difficulty', title: 'Difficulty', numeric: true, width: '96px', value: (row) => num(row.fields.difficulty), render: (row) => (num(row.fields.difficulty) === null ? DASH : String(num(row.fields.difficulty))) },
        ...(narrow ? [] : [{ key: 'priority', title: 'Priority', width: '88px', value: (row: RecordRow) => PRIORITY_ORDER[str(row.fields.priority)] ?? 1, render: (row: RecordRow) => sentence(row.fields.priority) }]),
        { key: 'status', title: 'Status', width: '112px', value: (row) => STATUS_ORDER[str(row.fields.status)] ?? 0, render: (row) => <Status value={row.fields.status} /> },
        { key: 'actions', title: '', sortable: false, sticky: true, width: '120px', render: (row) => <KeywordVerb row={row} /> },
      ]}
      empty={empty}
    />
  );
}

/** One keyword's fields, editable in place, and its history. */
function KeywordEditor({ row }: { row: RecordRow }) {
  const live = {
    cluster: str(row.fields.cluster),
    intent: str(row.fields.intent) || 'informational',
    priority: str(row.fields.priority) || 'medium',
    status: str(row.fields.status) || 'new',
    volume: num(row.fields.volume) === null ? '' : String(num(row.fields.volume)),
    difficulty: num(row.fields.difficulty) === null ? '' : String(num(row.fields.difficulty)),
  };
  type Key = keyof typeof live;
  const [edits, setEdits] = useState<Partial<Record<Key, string>>>({});
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const form = { ...live, ...edits };
  const set = (key: Key) => (value: string) => {
    setEdits({ ...edits, [key]: value });
    setSaved(false);
  };
  const touched = (Object.keys(edits) as Key[]).filter((key) => edits[key] !== live[key]);
  const changed = touched.length > 0;
  const numberOf = (text: string) => (text.trim() === '' ? null : Number(text));
  const save = async () => {
    if (!changed) return;
    const volume = numberOf(form.volume);
    const difficulty = numberOf(form.difficulty);
    if ((volume !== null && (!Number.isFinite(volume) || volume < 0)) || (difficulty !== null && (!Number.isFinite(difficulty) || difficulty < 0 || difficulty > 100))) {
      setProblem('Searches is a whole number; difficulty is 0 to 100.');
      return;
    }
    const value = { cluster: form.cluster.trim(), intent: form.intent, priority: form.priority, status: form.status, volume, difficulty };
    setBusy(true);
    setProblem(null);
    try {
      await upsertRecord({ collection: 'keywords', id: row.id, fields: Object.fromEntries(touched.map((key) => [key, value[key]])) });
      setEdits({});
      setSaved(true);
    } catch (error) {
      setProblem(reason(error));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2" onKeyDown={onEnter(() => void save())}>
        <Field id="kw-cluster" label="Cluster">
          <Input id="kw-cluster" value={form.cluster} onChange={(event) => set('cluster')(event.target.value)} placeholder="Cold brew" />
        </Field>
        <Field id="kw-status" label="Status">
          <Choice id="kw-status" label="Status" value={form.status} onChange={set('status')} options={STATUSES} className="w-full" />
        </Field>
        <Field id="kw-intent" label="Intent">
          <Choice id="kw-intent" label="Intent" value={form.intent} onChange={set('intent')} options={INTENTS} className="w-full" />
        </Field>
        <Field id="kw-priority" label="Priority">
          <Choice id="kw-priority" label="Priority" value={form.priority} onChange={set('priority')} options={PRIORITIES} className="w-full" />
        </Field>
        <Field id="kw-volume" label="Searches a month">
          <Input id="kw-volume" inputMode="numeric" value={form.volume} onChange={(event) => set('volume')(event.target.value)} placeholder="Unknown" />
        </Field>
        <Field id="kw-difficulty" label="Difficulty" hint="0 to 100">
          <Input id="kw-difficulty" inputMode="numeric" value={form.difficulty} onChange={(event) => set('difficulty')(event.target.value)} placeholder="Unknown" />
        </Field>
      </div>
      {problem && <Notice tone="failed">{problem}</Notice>}
      <div className="flex items-center gap-3">
        <LoadingButton variant="primary" loading={busy} disabled={!changed} onClick={() => void save()}>
          Save
        </LoadingButton>
        {changed && (
          <Button
            variant="ghost"
            onClick={() => {
              setEdits({});
              setProblem(null);
            }}
          >
            Undo changes
          </Button>
        )}
        {saved && !changed && <span className="text-caption text-fg-secondary">Saved.</span>}
      </div>
      <Section title="History">
        <RecordHistory collection="keywords" id={row.id} />
      </Section>
    </div>
  );
}

const EMPTY_KEYWORD = { term: '', cluster: '', intent: 'informational', priority: 'medium' };

/** Adds one keyword by hand, as Find keywords would (source manual, status new). Empties itself on close and on add. */
function AddKeyword({ open, onOpenChange, clusters, existing, rows, onOpen }: { open: boolean; onOpenChange: (open: boolean) => void; clusters: string[]; existing: Set<string>; rows: RecordRow[]; onOpen: (row: RecordRow) => void }) {
  const [form, setForm] = useState(EMPTY_KEYWORD);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const close = (next: boolean) => {
    if (!next) {
      setForm(EMPTY_KEYWORD);
      setProblem(null);
    }
    onOpenChange(next);
  };
  const add = async () => {
    const term = keywordId(form.term);
    if (!term) {
      setProblem('Type the keyword, the way people search for it.');
      return;
    }
    const known = existing.has(term) ? rows.find((row) => row.id === term) : undefined;
    if (known) {
      // Already tracked: open it rather than reset its status, cluster and source.
      close(false);
      onOpen(known);
      return;
    }
    setBusy(true);
    setProblem(null);
    try {
      await upsertRecord({ collection: 'keywords', id: term, fields: { term, cluster: form.cluster.trim(), intent: form.intent, priority: form.priority, source: 'manual', status: 'new' } });
      close(false);
    } catch (error) {
      setProblem(reason(error));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-w-[480px] overflow-y-auto p-6" style={{ maxHeight: '85vh' }}>
        <DialogTitle>Add keyword</DialogTitle>
        <DialogDescription>A search you want to rank for. It joins the list as new, ready to brief.</DialogDescription>
        <div className="mt-4 flex flex-col gap-4" onKeyDown={onEnter(() => void add())}>
          <Field id="add-term" label="Keyword" error={problem}>
            <Input id="add-term" value={form.term} onChange={(event) => setForm({ ...form, term: event.target.value })} placeholder="pour over coffee grind size" autoFocus invalid={Boolean(problem)} />
          </Field>
          <Field id="add-cluster" label="Cluster" aside="Optional" hint={clusters.length ? `Yours: ${clusters.slice(0, 4).join(', ')}${clusters.length > 4 ? '…' : ''}` : undefined}>
            <Input id="add-cluster" value={form.cluster} onChange={(event) => setForm({ ...form, cluster: event.target.value })} placeholder="Pour over" />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field id="add-intent" label="Intent">
              <Choice id="add-intent" label="Intent" value={form.intent} onChange={(intent) => setForm({ ...form, intent })} options={INTENTS} className="w-full" />
            </Field>
            <Field id="add-priority" label="Priority">
              <Choice id="add-priority" label="Priority" value={form.priority} onChange={(priority) => setForm({ ...form, priority })} options={PRIORITIES} className="w-full" />
            </Field>
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => close(false)}>
            Cancel
          </Button>
          <LoadingButton variant="primary" loading={busy} disabled={!form.term.trim()} onClick={() => void add()}>
            Add keyword
          </LoadingButton>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Clusters({ rows, selectedId, onOpen }: { rows: RecordRow[]; selectedId: string | null; onOpen: (row: RecordRow) => void }) {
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
      pillar: pillar ? termOf(pillar) : '',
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
          { key: 'volume', title: 'Searches', numeric: true, width: '104px', render: (cluster) => (cluster.volume ? formatCount(cluster.volume) : DASH) },
          { key: 'difficulty', title: 'Difficulty', numeric: true, width: '104px', render: (cluster) => (cluster.difficulty === null ? DASH : String(cluster.difficulty)) },
          { key: 'covered', title: 'Covered', numeric: true, width: '104px', value: (cluster) => cluster.covered / cluster.keywords, render: (cluster) => `${cluster.covered} of ${cluster.keywords}` },
        ]}
        empty="No clusters yet. Find keywords groups new keywords into clusters."
      />
      <Sheet open={open && shown !== null} onOpenChange={setOpen} title={shown?.name ?? ''} description={shown ? `${shown.keywords} keywords · ${shown.covered} covered` : undefined} size="lg">
        {shown && (
          <KeywordTable
            rows={groups.get(shown.name) ?? []}
            narrow
            selectedId={selectedId}
            onOpen={(row) => {
              setOpen(false);
              onOpen(row);
            }}
            empty="No keywords in this cluster."
          />
        )}
      </Sheet>
    </Section>
  );
}

/** Your place among the first ten, as a cell reads it. */
const placeOf = (row: RecordRow) => (num(row.fields.position) === null ? 'Not on page 1' : `${num(row.fields.position)}`);

/** The results pages Check live results read in the person's browser, one row per keyword, with its screenshot in the sheet. */
function LiveResults() {
  const results = useCollection('results', { limit: 200 });
  const [shownId, setShownId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const rows = results.data ?? [];
  const shown = rows.find((row) => row.id === shownId) ?? null;
  const lines = (value: unknown) => str(value).split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  return (
    <Section
      title="Live results"
      description="Tip: Check live results shows a keyword's Google results as you see them (who ranks, the featured snippet, People also ask, where you show) and keeps a screenshot. It uses your browser."
      actions={
        <WorkflowButton workflow="check-results" size="sm">
          Check live results
        </WorkflowButton>
      }
    >
      {results.error && <Notice tone="failed">{results.error}</Notice>}
      <Table<RecordRow>
        rows={results.loading && results.data === undefined ? undefined : rows}
        loading={results.loading && results.data === undefined}
        rowKey={(row) => row.id}
        initialSort={{ key: 'checkedAt', direction: 'desc' }}
        selectedKey={open ? shownId : null}
        onRowClick={(row) => {
          setShownId(row.id);
          setOpen(true);
        }}
        limit={10}
        columns={[
          { key: 'keyword', title: 'Keyword', value: (row) => str(row.fields.keyword) || row.id, render: (row) => str(row.fields.keyword) || row.id },
          { key: 'position', title: 'Your place', numeric: true, width: '120px', value: (row) => num(row.fields.position) ?? 99, render: (row) => <span className={num(row.fields.position) === null ? 'whitespace-nowrap text-fg-tertiary' : ''}>{placeOf(row)}</span> },
          { key: 'snippet', title: 'Featured snippet', value: (row) => str(row.fields.snippet), render: (row) => shortUrl(row.fields.snippet) || <span className="text-fg-tertiary">None</span> },
          { key: 'checkedAt', title: 'Checked', width: '120px', value: (row) => str(row.fields.checkedAt), render: (row) => formatDay(row.fields.checkedAt, true) },
        ]}
        empty="No live results yet. Check live results opens a keyword's Google results in your browser, reads them without clicking anything, and keeps a screenshot. Briefs use what it saw."
      />
      <Sheet
        open={open && shown !== null}
        onOpenChange={setOpen}
        title={shown ? str(shown.fields.keyword) || shown.id : ''}
        description={shown ? `Your place: ${placeOf(shown)} · checked ${formatDay(shown.fields.checkedAt)} in your browser` : undefined}
        size="lg"
        actions={
          shown ? (
            <WorkflowButton workflow="check-results" inputs={{ keyword: str(shown.fields.keyword) || shown.id }} size="sm">
              Check again
            </WorkflowButton>
          ) : undefined
        }
      >
        {shown && (
          <div className="flex flex-col gap-6">
            <ResultList title="First ten results" items={lines(shown.fields.top)} empty="Not recorded." ordered />
            <ResultList title="People also ask" items={lines(shown.fields.questions)} empty="None on the page." />
            {str(shown.fields.features) && (
              <p className="text-body">
                <span className="text-fg-secondary">Also on the page: </span>
                {str(shown.fields.features)}
              </p>
            )}
            <ShotDetails file={str(shown.fields.screenshot)} url={str(shown.fields.searchUrl)} when={str(shown.fields.checkedAt)} note={str(shown.fields.page) ? `Your page: ${str(shown.fields.page)}` : undefined} />
            <p className="text-caption text-fg-tertiary">The results as your browser showed them: signed in as you, where you are. Search Console's positions are averages over everyone's searches.</p>
          </div>
        )}
      </Sheet>
    </Section>
  );
}

function ResultList({ title, items, empty, ordered = false }: { title: string; items: string[]; empty: string; ordered?: boolean }) {
  const List = ordered ? 'ol' : 'ul';
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-body font-medium text-fg">{title}</h3>
      {items.length === 0 ? (
        <p className="text-body text-fg-secondary">{empty}</p>
      ) : (
        <List className="flex flex-col gap-1 text-body">
          {items.map((item, index) => (
            <li key={`${index}-${item}`} className="min-w-0 break-words">
              {item}
            </li>
          ))}
        </List>
      )}
    </div>
  );
}
