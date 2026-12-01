import { StatusDot, type StatusTone } from '@dashagent/dashboard';
import { DASH, sentence, str } from './util';

/**
 * A status field in sentence case, with a dot only where the value is a state (DESIGN.md: colour only for state).
 * Finished well is green, needs you is amber, failed is red; everything else stays grey text.
 */
const TONES: Record<string, StatusTone> = {
  live: 'running',
  won: 'running',
  published: 'running',
  sent: 'running',
  fixed: 'running',
  replied: 'waiting',
  review: 'waiting',
  changed: 'waiting',
  lost: 'failed',
  bounced: 'failed',
  error: 'failed',
};

export function Status({ value }: { value: unknown }) {
  const text = str(value);
  if (!text) return <span className="text-fg-tertiary">{DASH}</span>;
  const tone = TONES[text];
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      {tone && <StatusDot tone={tone} />}
      <span className={tone ? 'text-fg' : 'text-fg-secondary'}>{sentence(text)}</span>
    </span>
  );
}
