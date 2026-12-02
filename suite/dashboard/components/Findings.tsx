import { Badge, Meter, StatusDot } from '@halfdesk/dashboard';
import { DASH } from './util';

export interface HumanFinding {
  rule: string;
  label: string;
  line: number;
  text: string;
  fix: string;
}
export interface HumanCheck {
  score: number;
  bar: number;
  passed: boolean;
  kind?: string;
  summary: string;
  checkedAt?: string;
  stats: { words: number; sentences: number; sentenceVariation: number | null; emDashesPer1000: number; readingEase: number | null };
  findings: HumanFinding[];
}
export interface SeoCheckItem {
  id: string;
  severity: 'error' | 'warning' | 'notice' | 'pass';
  title: string;
  message: string;
  fix: string;
}
export interface SeoCheck {
  score: number;
  passed: boolean;
  summary: string;
  checkedAt?: string;
  stats: { words: number; readingEase: number | null; internalLinks: number; externalLinks: number; images: number; keywordDensity: number };
  checks: SeoCheckItem[];
}

/** A score out of 100 with its meter, and whether it clears the bar. */
export function ScoreLine({ label, score, bar, passed }: { label: string; score: number; bar?: number; passed: boolean }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-label text-fg-secondary">{label}</span>
        <span className="inline-flex items-center gap-2 text-title-sm tabular-nums">
          {!passed && <StatusDot tone="waiting" />}
          {score}
          <span className="text-caption text-fg-tertiary">{bar !== undefined ? `bar ${bar}` : 'of 100'}</span>
        </span>
      </div>
      <Meter value={score / 100} label={`${label}: ${score} of 100`} />
    </div>
  );
}

/** The reads-human check: score, the numbers behind it, then every tell with its line and what to do instead. */
export function HumanFindings({ check }: { check: HumanCheck }) {
  return (
    <div className="flex flex-col gap-4">
      <ScoreLine label="Reads human" score={check.score} bar={check.bar} passed={check.passed} />
      <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-body md:grid-cols-4">
        <Stat label="Words of prose" value={check.stats.words.toLocaleString('en-US')} />
        <Stat label="Sentence variety" value={check.stats.sentenceVariation === null ? DASH : check.stats.sentenceVariation.toFixed(2)} />
        <Stat label="Em dashes per 1,000 words" value={String(check.stats.emDashesPer1000)} />
        <Stat label="Reading ease" value={check.stats.readingEase === null ? DASH : String(Math.round(check.stats.readingEase))} />
      </dl>
      {check.findings.length === 0 ? (
        <p className="text-body text-fg-secondary">No AI tells found.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-border rounded-md border border-border">
          {check.findings.map((finding, index) => (
            <li key={`${finding.rule}-${finding.line}-${index}`} className="flex flex-col gap-1 px-3 py-2">
              <div className="flex items-center gap-2">
                <Badge>{finding.label}</Badge>
                <span className="text-caption text-fg-tertiary tabular-nums">Line {finding.line}</span>
              </div>
              <span className="line-clamp-2 text-body text-fg" title={finding.text}>
                “{finding.text}”
              </span>
              <span className="text-caption text-fg-secondary">{finding.fix}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const SEVERITY_ORDER = { error: 0, warning: 1, notice: 2, pass: 3 } as const;
const SEVERITY_LABEL = { error: 'Error', warning: 'Warning', notice: 'Notice', pass: 'Passed' } as const;

/** The on-page SEO check: score, then each check, problems first. */
export function SeoFindings({ check }: { check: SeoCheck }) {
  const items = [...check.checks].sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);
  return (
    <div className="flex flex-col gap-4">
      <ScoreLine label="On-page SEO" score={check.score} passed={check.passed} />
      <ul className="flex flex-col divide-y divide-border rounded-md border border-border">
        {items.map((item) => (
          <li key={item.id} className="flex items-start gap-3 px-3 py-2">
            <span className="mt-1.5 inline-flex w-4 shrink-0 justify-center">
              {item.severity === 'error' ? <StatusDot tone="failed" /> : item.severity === 'warning' ? <StatusDot tone="waiting" /> : item.severity === 'pass' ? <StatusDot tone="running" /> : <StatusDot tone="idle" />}
            </span>
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="text-body text-fg">
                {item.title} <span className="text-caption text-fg-tertiary">· {SEVERITY_LABEL[item.severity]}</span>
              </span>
              <span className="text-caption text-fg-secondary">{item.message}</span>
              {item.fix && <span className="text-caption text-fg-tertiary">{item.fix}</span>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-col">
      <dt className="truncate text-caption text-fg-tertiary" title={label}>
        {label}
      </dt>
      <dd className="tabular-nums text-fg">{value}</dd>
    </div>
  );
}
