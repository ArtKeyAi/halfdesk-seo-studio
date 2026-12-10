import { useCollection, useParameters, type RecordRow } from '@halfdesk/dashboard';

/** An unset value, as tables show it. */
export const DASH = '–';

export const num = (value: unknown): number | null => (typeof value === 'number' && Number.isFinite(value) ? value : null);
export const str = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

/** `https://www.example.com/a/b?c` → `example.com`. */
export function hostOf(url: unknown): string {
  const text = str(url);
  if (!text) return '';
  try {
    return new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `https://${text}`).hostname.replace(/^www\./, '');
  } catch {
    return text;
  }
}

/** A URL without its scheme and `www.`, for a table cell: `example.com/a/b`. */
export function shortUrl(url: unknown): string {
  const text = str(url);
  return text.replace(/^[a-z]+:\/\//i, '').replace(/^www\./, '').replace(/\/$/, '');
}

const dayFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const shortDayFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });

/** A date (`YYYY-MM-DD` or an ISO time) as "12 Nov 2026"; the dash when unset or unreadable. */
export function formatDay(value: unknown, short = false): string {
  const text = str(value);
  if (!text) return DASH;
  const at = /^\d{4}-\d{2}-\d{2}$/.test(text) ? new Date(`${text}T12:00:00`) : new Date(text);
  if (Number.isNaN(at.getTime())) return text;
  return (short ? shortDayFormat : dayFormat).format(at);
}

/** Epoch ms of a date field, or null. */
export function timeOf(value: unknown): number | null {
  const text = str(value);
  if (!text) return null;
  const at = /^\d{4}-\d{2}-\d{2}$/.test(text) ? Date.parse(`${text}T12:00:00`) : Date.parse(text);
  return Number.isNaN(at) ? null : at;
}

/** Today as YYYY-MM-DD, in local time. */
export function today(at = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`;
}

/** A signed change: "+2", "−3.5", "0". */
export function signed(value: number, digits = 1): string {
  const rounded = Math.round(value * 10 ** digits) / 10 ** digits;
  if (rounded === 0) return '0';
  return `${rounded > 0 ? '+' : '−'}${Math.abs(rounded).toLocaleString('en-US')}`;
}

/** A score out of 100, or the dash. */
export const score = (value: unknown): string => {
  const n = num(value);
  return n === null ? DASH : String(Math.round(n));
};

/** A domain from what a person types: `https://www.Example.com/x` → `example.com`; '' when it isn't one. */
export function domainOf(value: string): string {
  const text = value.trim().toLowerCase();
  if (!text) return '';
  try {
    const host = new URL(/^[a-z][a-z0-9+.-]*:\/\//.test(text) ? text : `https://${text}`).hostname.replace(/^www\./, '');
    return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host) ? host : '';
  } catch {
    return '';
  }
}

/**
 * The person's own site: `domain` is the `site` parameter (asked in the setup chat), else the `domains` row with role
 * `mine` (installs from before 1.1.0); `row` is that site's row, once a check has added it. `loading` until both have
 * answered.
 */
export function useMine(): { domain: string; row: RecordRow | null; loading: boolean; error: string | null } {
  const mine = useCollection('domains', { where: { role: 'mine' }, limit: 5 });
  const parameters = useParameters();
  const site = domainOf(str(parameters.data?.values.site));
  const rows = mine.data ?? [];
  const row = (site ? rows.find((entry) => domainOf(str(entry.fields.domain) || entry.id) === site) : rows[0]) ?? null;
  return {
    domain: site || (row ? str(row.fields.domain) || row.id : ''),
    row,
    loading: (mine.loading && mine.data === undefined) || (parameters.loading && parameters.data === undefined),
    error: mine.error ?? parameters.error,
  };
}

/** Sentence case for a choice value: "guest post" → "Guest post". */
export const sentence = (value: unknown): string => {
  const text = str(value);
  return text ? text[0]!.toUpperCase() + text.slice(1) : DASH;
};

/**
 * Enter in a one-line field submits, as a form would. No <form>: the app's dashboard frame is sandboxed without
 * allow-forms, so a submit never fires there. Textareas, buttons and selects keep their own Enter.
 */
export function onEnter(submit: () => void) {
  return (event: { key: string; target: EventTarget | null; nativeEvent: { isComposing: boolean }; preventDefault: () => void }) => {
    if (event.key !== 'Enter' || event.nativeEvent.isComposing || !(event.target instanceof HTMLInputElement)) return;
    event.preventDefault();
    submit();
  };
}

/** A keyword as the collection keys it (what Find keywords writes): lowercase, single spaces. */
export const keywordId = (value: string): string => value.trim().toLowerCase().replace(/\s+/g, ' ');

/** A failure's reason, for a Notice. */
export const reason = (error: unknown): string => (error instanceof Error ? error.message : String(error));
