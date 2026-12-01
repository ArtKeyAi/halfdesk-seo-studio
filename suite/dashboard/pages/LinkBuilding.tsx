import {
  ActionButton,
  Button,
  DocumentView,
  Notice,
  Page,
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
} from '@dashagent/dashboard';
import { useState } from 'react';
import { Attribution } from '../components/Attribution';
import { Pipeline } from '../components/Pipeline';
import { Status } from '../components/Status';
import { Waiting } from '../components/Waiting';
import { DASH, formatDay, hostOf, num, score, sentence, shortUrl, str, today } from '../components/util';

/** A long value in a table cell: one line, cut with an ellipsis, the whole value on hover. */
const CELL = { maxWidth: 320 } as const;

const STAGES = [
  { id: 'found', label: 'Found' },
  { id: 'qualified', label: 'Qualified' },
  { id: 'contacted', label: 'Contacted' },
  { id: 'replied', label: 'Replied', tone: 'waiting' as const },
  { id: 'won', label: 'Won', tone: 'running' as const },
  { id: 'lost', label: 'Lost' },
];

/** A prospect's kind in sentence case, with PR as people write it. */
const kindLabel = (value: unknown) => (str(value) === 'digital pr' ? 'Digital PR' : sentence(value));

async function setStatus(row: RecordRow, status: string) {
  await upsertRecord({ collection: 'prospects', id: row.id, fields: { status, ...(status === 'won' || status === 'lost' ? { nextFollowUp: '' } : {}) } });
  if (status === 'won') {
    // A won link is tracked from now on: Check links confirms it's live, with its anchor and type.
    await upsertRecord({ collection: 'backlinks', id: str(row.fields.url) || row.id, fields: { url: str(row.fields.url) || row.id, domain: str(row.fields.domain) || hostOf(row.fields.url), target: str(row.fields.target), status: 'pending', source: 'outreach', ...(num(row.fields.dr) !== null ? { dr: num(row.fields.dr) as number } : {}) } });
  }
}

/** The one or two verbs a prospect needs where it stands. */
function ProspectVerb({ row }: { row: RecordRow }) {
  const status = str(row.fields.status);
  const contact = str(row.fields.contact);
  if ((status === 'found' || status === 'qualified') && !contact)
    return (
      <ActionButton name="find-contacts" collection="prospects" record={row} inputs={{ url: str(row.fields.url) || row.id }} size="sm" variant="secondary">
        Find contact
      </ActionButton>
    );
  if (status === 'found' || status === 'qualified')
    return (
      <WorkflowButton workflow="pitch" collection="prospects" record={row} inputs={{ url: str(row.fields.url) || row.id }} size="sm">
        Write pitch
      </WorkflowButton>
    );
  if (status === 'contacted')
    return (
      <Button size="sm" onClick={() => void setStatus(row, 'replied')}>
        Mark replied
      </Button>
    );
  if (status === 'replied')
    return (
      <div className="flex items-center gap-1">
        <Button size="sm" onClick={() => void setStatus(row, 'won')}>
          Won
        </Button>
        <Button size="sm" variant="ghost" onClick={() => void setStatus(row, 'lost')}>
          Lost
        </Button>
      </div>
    );
  return null;
}

export function LinkBuilding() {
  const prospects = useCollection('prospects', { limit: 1000 });
  const outreach = useCollection('outreach', { limit: 1000 });
  const [view, setView] = useState<'prospects' | 'outreach'>('prospects');
  const [stage, setStage] = useState<string | null>(null);
  const [kind, setKind] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [shownId, setShownId] = useState<string | null>(null);
  const [emailId, setEmailId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [emailOpen, setEmailOpen] = useState(false);
  const rows = prospects.data ?? [];
  const emails = outreach.data ?? [];
  const shown = rows.find((row) => row.id === shownId) ?? null;
  const email = emails.find((row) => row.id === emailId) ?? null;
  const needle = query.trim().toLowerCase();
  const visible = rows.filter((row) => (!stage || row.fields.status === stage) && (kind === 'all' || row.fields.kind === kind) && (!needle || `${str(row.fields.url)} ${str(row.fields.contact)} ${str(row.fields.contactName)}`.toLowerCase().includes(needle)));
  const kinds = ['all', ...new Set(rows.map((row) => str(row.fields.kind)).filter(Boolean))];
  const openEmail = (row: RecordRow) => {
    setEmailId(row.id);
    setEmailOpen(true);
  };

  return (
    <Page
      title="Link building"
      description="Pages that could link to you, from found to won, and the emails that ask them. Every email reads human and waits for you to send it."
      actions={
        <WorkflowButton workflow="find-prospects" variant="primary">
          Find prospects
        </WorkflowButton>
      }
    >
      <Waiting kinds={['send']} title="Emails to send" description="Approve to send from your mailbox, or reject to keep it as a draft." />
      {(prospects.error || outreach.error) && <Notice tone="failed">{prospects.error ?? outreach.error}</Notice>}
      <Pipeline label="Pipeline" stages={STAGES.map((entry) => ({ ...entry, count: rows.filter((row) => row.fields.status === entry.id).length }))} selected={stage} onSelect={setStage} />
      <div className="flex flex-wrap items-center gap-3">
        <Segmented
          value={view}
          onValueChange={setView}
          options={[
            { value: 'prospects', label: 'Prospects' },
            { value: 'outreach', label: 'Outreach' },
          ]}
          aria-label="View"
        />
        <WorkflowButton workflow="follow-ups" size="sm">
          Send follow-ups
        </WorkflowButton>
      </div>

      {view === 'prospects' ? (
        <div className="flex flex-col gap-3">
          <Toolbar end={<SearchInput value={query} onChange={setQuery} placeholder="Search pages or contacts" />}>
            <Segmented value={kind} onValueChange={setKind} options={kinds.map((value) => ({ value, label: value === 'all' ? 'All kinds' : kindLabel(value) }))} aria-label="Kind" />
          </Toolbar>
          <Table<RecordRow>
            rows={prospects.loading && prospects.data === undefined ? undefined : visible}
            loading={prospects.loading && prospects.data === undefined}
            rowKey={(row) => row.id}
            initialSort={{ key: 'dr', direction: 'desc' }}
            selectedKey={open ? shownId : null}
            onRowClick={(row) => {
              setShownId(row.id);
              setOpen(true);
            }}
            columns={[
              { key: 'page', title: 'Page', value: (row) => shortUrl(row.fields.url || row.id), render: (row) => <span className="block truncate" style={CELL} title={str(row.fields.url) || row.id}>{shortUrl(row.fields.url || row.id)}</span> },
              { key: 'kind', title: 'Kind', width: '144px', value: (row) => str(row.fields.kind), render: (row) => kindLabel(row.fields.kind) },
              { key: 'dr', title: 'DR', numeric: true, width: '72px', value: (row) => num(row.fields.dr), render: (row) => (num(row.fields.dr) === null ? DASH : String(num(row.fields.dr))) },
              { key: 'contact', title: 'Contact', value: (row) => str(row.fields.contact), render: (row) => (str(row.fields.contact) ? <span className="block truncate" style={CELL} title={str(row.fields.contact)}>{str(row.fields.contactName) || str(row.fields.contact)}</span> : <span className="text-fg-tertiary">{DASH}</span>) },
              { key: 'status', title: 'Status', width: '120px', value: (row) => STAGES.findIndex((entry) => entry.id === row.fields.status), render: (row) => <Status value={row.fields.status} /> },
              { key: 'next', title: 'Follow-up', width: '112px', value: (row) => str(row.fields.nextFollowUp), render: (row) => (str(row.fields.nextFollowUp) ? <span className={str(row.fields.nextFollowUp) <= today() ? 'text-fg' : 'text-fg-secondary'}>{formatDay(row.fields.nextFollowUp, true)}</span> : DASH) },
              { key: 'actions', title: '', sortable: false, sticky: true, width: '176px', render: (row) => <ProspectVerb row={row} /> },
            ]}
            empty={rows.length === 0 ? 'No prospects yet. Find prospects searches for resource pages, guest posts, broken links and mentions that fit your site.' : 'No prospects match.'}
          />
          <div className="flex justify-end">
            <Attribution />
          </div>
        </div>
      ) : (
        <Table<RecordRow>
          rows={outreach.loading && outreach.data === undefined ? undefined : emails.filter((row) => !stage || rows.find((p) => p.id === row.fields.prospect || p.fields.url === row.fields.prospect)?.fields.status === stage)}
          loading={outreach.loading && outreach.data === undefined}
          rowKey={(row) => row.id}
          initialSort={{ key: 'when', direction: 'desc' }}
          selectedKey={emailOpen ? emailId : null}
          onRowClick={openEmail}
          columns={[
            { key: 'subject', title: 'Subject', value: (row) => str(row.fields.subject), render: (row) => <span title={str(row.fields.subject)}>{str(row.fields.subject) || row.id}</span> },
            { key: 'to', title: 'To', value: (row) => str(row.fields.to), render: (row) => <span className="block truncate" style={CELL} title={str(row.fields.to)}>{str(row.fields.to) || DASH}</span> },
            { key: 'step', title: 'Step', numeric: true, width: '72px', value: (row) => num(row.fields.step), render: (row) => String(num(row.fields.step) ?? 1) },
            { key: 'status', title: 'Status', width: '112px', value: (row) => str(row.fields.status), render: (row) => <Status value={row.fields.status} /> },
            { key: 'humanScore', title: 'Reads human', numeric: true, width: '120px', value: (row) => num(row.fields.humanScore), render: (row) => score(row.fields.humanScore) },
            { key: 'when', title: 'Sent or due', width: '128px', value: (row) => str(row.fields.sentAt) || str(row.fields.sendAfter), render: (row) => (str(row.fields.sentAt) ? formatDay(row.fields.sentAt, true) : str(row.fields.sendAfter) ? `Due ${formatDay(row.fields.sendAfter, true)}` : DASH) },
          ]}
          empty="No emails yet. Write pitch on a qualified prospect drafts a three-email sequence."
        />
      )}

      <Sheet
        open={open && shown !== null}
        onOpenChange={setOpen}
        title={shown ? hostOf(shown.fields.url || shown.id) : ''}
        description={shown ? <a href={str(shown.fields.url) || shown.id} target="_blank" rel="noreferrer" className="truncate underline" title={str(shown.fields.url)}>{shortUrl(shown.fields.url || shown.id)}</a> : undefined}
        size="lg"
        actions={shown ? <ProspectVerb row={shown} /> : undefined}
      >
        {shown && <ProspectDetail row={shown} emails={emails.filter((row) => row.fields.prospect === shown.id || row.fields.prospect === shown.fields.url)} onOpenEmail={openEmail} />}
      </Sheet>
      <Sheet
        open={emailOpen && email !== null}
        onOpenChange={setEmailOpen}
        title={email ? str(email.fields.subject) || email.id : ''}
        description={email ? `To ${str(email.fields.to) || DASH} · step ${num(email.fields.step) ?? 1}` : undefined}
        size="lg"
        actions={
          email && email.fields.status === 'draft' ? (
            <div className="flex items-center gap-2">
              <ActionButton name="check-text" inputs={{ file: str(email.fields.file) || `pitches/${email.id}.md` }}>
                Check text
              </ActionButton>
              <ActionButton name="send-email" inputs={{ id: email.id }} variant="primary">
                Send
              </ActionButton>
            </div>
          ) : undefined
        }
      >
        {email && <DocumentView path={str(email.fields.file) || `pitches/${email.id}.md`} />}
      </Sheet>
    </Page>
  );
}

function ProspectDetail({ row, emails, onOpenEmail }: { row: RecordRow; emails: RecordRow[]; onOpenEmail: (row: RecordRow) => void }) {
  const facts: Array<[string, string]> = [
    ['Kind', kindLabel(row.fields.kind)],
    ['Domain Rating', num(row.fields.dr) === null ? DASH : String(num(row.fields.dr))],
    ['Contact', [str(row.fields.contactName), str(row.fields.contact)].filter(Boolean).join(' · ') || DASH],
    ['Contact page', shortUrl(row.fields.contactPage) || DASH],
    ['Your page', shortUrl(row.fields.target) || DASH],
    ['Emails sent', String(num(row.fields.step) ?? 0)],
    ['Next follow-up', formatDay(row.fields.nextFollowUp)],
  ];
  return (
    <div className="flex flex-col gap-6">
      <dl className="grid grid-cols-1 gap-x-6 gap-y-3 md:grid-cols-2">
        {facts.map(([label, value]) => (
          <div key={label} className="flex min-w-0 flex-col">
            <dt className="text-caption text-fg-tertiary">{label}</dt>
            <dd className="truncate text-body" title={value}>
              {value}
            </dd>
          </div>
        ))}
      </dl>
      <Attribution />
      {str(row.fields.note) && <p className="whitespace-pre-wrap text-body text-fg-secondary">{str(row.fields.note)}</p>}
      <Section title="Emails" count={emails.length || undefined}>
        {emails.length === 0 ? (
          <p className="text-body text-fg-secondary">No emails yet. Write pitch drafts a personal three-email sequence that waits for you to send it.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border rounded-md border border-border">
            {[...emails]
              .sort((a, b) => (num(a.fields.step) ?? 0) - (num(b.fields.step) ?? 0))
              .map((email) => (
                <li key={email.id}>
                  <button type="button" onClick={() => onOpenEmail(email)} className="flex w-full items-center gap-3 px-3 py-2 text-left transition-colors duration-120 ease-out hover:bg-bg-muted">
                    <span className="w-12 shrink-0 text-caption text-fg-tertiary tabular-nums">Step {num(email.fields.step) ?? 1}</span>
                    <span className="min-w-0 flex-1 truncate text-body" title={str(email.fields.subject)}>
                      {str(email.fields.subject) || email.id}
                    </span>
                    <Status value={email.fields.status} />
                  </button>
                </li>
              ))}
          </ul>
        )}
      </Section>
      <div className="flex flex-wrap gap-2">
        {row.fields.status !== 'won' && (
          <Button size="sm" onClick={() => void setStatus(row, 'won')}>
            Mark won
          </Button>
        )}
        {row.fields.status !== 'lost' && (
          <Button size="sm" variant="ghost" onClick={() => void setStatus(row, 'lost')}>
            Mark lost
          </Button>
        )}
        <ActionButton name="find-broken-links" inputs={{ url: str(row.fields.url) || row.id }} size="sm">
          Find broken links
        </ActionButton>
      </div>
    </div>
  );
}
