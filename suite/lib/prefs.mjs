// The suite's parameters, as scripts read them: the front matter of preferences.md, which the app writes when the
// person changes them on the dashboard. Defaults match suite.yaml's.
import { existsSync, readFileSync } from 'node:fs';
import { frontMatter } from './markdown.mjs';

const DEFAULTS = { tone: 'plain-spoken', postLength: 'standard', postsPerWeek: 2, humanBar: 86, senderName: '' };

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
