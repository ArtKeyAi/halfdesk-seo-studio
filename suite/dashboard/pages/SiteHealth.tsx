import {
  ActionButton,
  Button,
  DocumentView,
  formatCount,
  LineChart,
  Metric,
  Metrics,
  Notice,
  Page,
  RecordTable,
  Section,
  Segmented,
  Sheet,
  Sparkline,
  upsertRecord,
  useCollection,
  useJsonFile,
  WorkflowButton,
  type RecordRow,
} from '@halfdesk/dashboard';
import { useState } from 'react';
import { Captures } from '../components/Captures';
import { ScheduleButton } from '../components/ScheduleButton';
import { DASH, formatDay, num, shortUrl, str } from '../components/util';

/** A long value in a table cell: one line, cut with an ellipsis, the whole value on hover. */
const CELL = { maxWidth: 300 } as const;

interface AuditRule {
  title: string;
  why: string;
  fix: string;
}

export function SiteHealth() {
  const audits = useCollection('audits', { limit: 200 });
  const rules = useJsonFile<{ rules: Record<string, AuditRule> }>('style/audit-rules.json').data?.rules ?? {};
  const [severity, setSeverity] = useState<'error' | 'warning' | 'notice' | 'done'>('error');
  const [report, setReport] = useState<string | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const list = [...(audits.data ?? [])].sort((a, b) => str(a.fields.finishedAt).localeCompare(str(b.fields.finishedAt)));
  const latest = list.at(-1) ?? null;
  const previous = list.at(-2) ?? null;
  const healthScore = num(latest?.fields.score);
  const change = healthScore !== null && num(previous?.fields.score) !== null ? healthScore - (num(previous?.fields.score) as number) : null;
  const open = useCollection('issues', { where: { status: 'open' }, limit: 1000 }).data ?? [];
  const count = (level: string) => open.filter((row) => row.fields.severity === level).length;

  const verb = (row: RecordRow) => (
    <div className="flex items-center gap-1">
      <Button size="sm" onClick={() => void upsertRecord({ collection: 'issues', id: row.id, fields: { status: 'fixed' } })}>
        Mark fixed
      </Button>
      <Button size="sm" variant="ghost" onClick={() => void upsertRecord({ collection: 'issues', id: row.id, fields: { status: 'ignored' } })}>
        Ignore
      </Button>
    </div>
  );

  return (
    <Page
      title="Site health"
      description="A crawl of your own site: broken links, redirects, titles, descriptions, headings, canonicals, images and the sitemap, with the fix for each."
      actions={
        <div className="flex items-center gap-2">
          <ScheduleButton action="audit-site" inputs={{ pages: 200 }} cron="0 6 * * 1" title="Audit the site every Monday">
            Audit every week
          </ScheduleButton>
          <ActionButton name="audit-site" inputs={{ pages: 200 }} variant="primary">
            Audit site
          </ActionButton>
        </div>
      }
    >
      {audits.error && <Notice tone="failed">{audits.error}</Notice>}
      <Metrics>
        <Metric
          label="Health score"
          value={healthScore === null ? DASH : String(healthScore)}
          hint={change === null ? (latest ? 'First audit' : 'Audit site to see it') : `${change >= 0 ? '+' : '−'}${Math.abs(change)} since the last audit`}
          trend={list.length > 1 ? <Sparkline values={list.map((row) => num(row.fields.score) ?? 0)} label="Health score over audits" /> : undefined}
        />
        <Metric label="Errors" value={formatCount(count('error'))} hint="Open, fix these first" />
        <Metric label="Warnings" value={formatCount(count('warning'))} hint="Open" />
        <Metric label="Pages crawled" value={latest ? formatCount(num(latest.fields.pages) ?? 0) : DASH} hint={latest ? `On ${formatDay(latest.fields.finishedAt)}` : 'No audit yet'} />
      </Metrics>
      <Section
        title="Health over time"
        actions={
          latest && str(latest.fields.report) ? (
            <Button
              size="sm"
              onClick={() => {
                setReport(str(latest.fields.report));
                setReportOpen(true);
              }}
            >
              Open latest report
            </Button>
          ) : undefined
        }
      >
        <LineChart data={list.map((row) => ({ day: str(row.fields.finishedAt).slice(0, 10), score: num(row.fields.score) }))} x="day" series={[{ key: 'score', label: 'Health score' }]} height={180} label="Health score over audits" empty="Each audit adds a point. Audit site crawls up to 200 pages." />
      </Section>
      <Section title="Issues" actions={<WorkflowButton workflow="fix-plan" size="sm">Plan fixes</WorkflowButton>}>
        <Segmented
          value={severity}
          onValueChange={setSeverity}
          options={[
            { value: 'error', label: `Errors (${count('error')})` },
            { value: 'warning', label: `Warnings (${count('warning')})` },
            { value: 'notice', label: `Notices (${count('notice')})` },
            { value: 'done', label: 'Fixed and ignored' },
          ]}
          aria-label="Severity"
          className="w-fit"
        />
        <div className="mt-3">
          <RecordTable
            key={severity}
            collection="issues"
            where={severity === 'done' ? undefined : { severity, status: 'open' }}
            fields={severity === 'done' ? ['check', 'url', 'status', 'lastSeen'] : ['check', 'url', 'lastSeen']}
            render={{
              check: (row) => <span title={rules[str(row.fields.check)]?.why ?? ''}>{rules[str(row.fields.check)]?.title ?? str(row.fields.check)}</span>,
              url: (row) => (
                <span className="flex min-w-0 flex-col">
                  <span className="truncate" style={CELL} title={str(row.fields.url)}>
                    {shortUrl(row.fields.url).replace(/^[^/]+/, '') || '/'}
                  </span>
                  {severity !== 'done' && str(row.fields.detail) && (
                    <span className="line-clamp-2 text-caption text-fg-secondary" style={CELL} title={str(row.fields.detail)}>
                      {str(row.fields.detail)}
                    </span>
                  )}
                </span>
              ),
              lastSeen: (row) => formatDay(row.fields.lastSeen, true),
            }}
            search={{ fields: ['url', 'detail', 'check'], placeholder: 'Search pages or issues' }}
            details="sheet"
            rowActions={severity === 'done' ? undefined : verb}
            empty={severity === 'done' ? 'Nothing fixed or ignored yet.' : `No open ${severity === 'error' ? 'errors' : severity === 'warning' ? 'warnings' : 'notices'}. ${latest ? 'Nice.' : 'Audit site to find them.'}`}
          />
        </div>
        <FixGuide rules={rules} open={open} />
      </Section>
      <Section
        title="Your pages in your browser"
        description="Tip: Check a page opens one of your pages as visitors see it once it has loaded, next to what the crawl saw, and keeps a screenshot. It uses your browser."
        actions={
          <WorkflowButton workflow="check-page" size="sm">
            Check a page
          </WorkflowButton>
        }
      >
        <Captures kind="site" empty="No pages checked in your browser yet. Useful when the crawl reports a missing title, heading or text that your page shows once its JavaScript has run." />
      </Section>
      <Sheet open={reportOpen && report !== null} onOpenChange={setReportOpen} title="Audit report" size="lg">
        {report && <DocumentView path={report} />}
      </Sheet>
    </Page>
  );
}

/** What each open check means and how to fix it, most frequent first. */
function FixGuide({ rules, open }: { rules: Record<string, AuditRule>; open: RecordRow[] }) {
  const counts = new Map<string, number>();
  for (const row of open) counts.set(str(row.fields.check), (counts.get(str(row.fields.check)) ?? 0) + 1);
  const top = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 4);
  if (top.length === 0) return null;
  return (
    <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-2">
      {top.map(([check, total]) => (
        <div key={check} className="flex flex-col gap-1 rounded-md border border-border p-4">
          <span className="text-body text-fg">
            {rules[check]?.title ?? check} <span className="text-caption text-fg-tertiary">· {total} {total === 1 ? 'page' : 'pages'}</span>
          </span>
          {rules[check]?.why && <span className="line-clamp-3 text-caption text-fg-secondary">{rules[check]?.why}</span>}
          {rules[check]?.fix && <span className="line-clamp-3 text-caption text-fg">Fix: {rules[check]?.fix}</span>}
        </div>
      ))}
    </div>
  );
}
