// The suite's parameters, as scripts read them: the front matter of preferences.md, which the app writes when the
// person answers a setup question or changes them on the dashboard. Defaults match suite.yaml's.
import { existsSync, readFileSync } from 'node:fs';
import { frontMatter } from './markdown.mjs';
import { domainOf, upsert } from './records.mjs';

const DEFAULTS = { site: '', tone: 'plain-spoken', postLength: 'standard', postsPerWeek: 2, humanBar: 86, senderName: '' };

export function preferences() {
  if (!existsSync('preferences.md')) return { ...DEFAULTS };
  const { fields } = frontMatter(readFileSync('preferences.md', 'utf8'));
  return { ...DEFAULTS, ...fields };
}

/** The reads-human bar, 0 to 100. */
export function humanBar() {
  const bar = Number(preferences().humanBar);
  return Number.isFinite(bar) ? Math.max(0, Math.min(100, bar)) : DEFAULTS.humanBar;
}

/**
 * Your site's domain ('' when unknown): the `site` parameter (asked in the setup chat), else the `domains` row with
 * role `mine` (installs from before 1.1.0). A site set only as the parameter is queued as that row, so Domain Rating
 * history and the dashboard find it.
 */
export function mySite(records) {
  const rows = records.domains ?? [];
  const site = domainOf(preferences().site);
  const mine = rows.find((row) => row.role === 'mine');
  if (!site) return domainOf(mine?.domain ?? mine?.id);
  const row = rows.find((entry) => domainOf(entry.domain ?? entry.id) === site);
  if (row?.role !== 'mine') upsert('domains', row?.id ?? site, { domain: row?.domain ?? site, role: 'mine' });
  return site;
}
