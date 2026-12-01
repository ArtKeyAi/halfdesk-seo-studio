// Builds suite/style/audit-rules.json, the title, why it matters and how to fix each Site health check, from
// iannuttall/seo's packages/core/src/rules.ts (Apache-2.0, Copyright 2026 Ian Nuttall), for the checks SEO Studio's
// crawler runs, plus our own text for the few it doesn't have. Reads the TypeScript as text; runs nothing.
// `node tools/build-audit-rules.mjs` from the project's top.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const TOP = join(dirname(fileURLToPath(import.meta.url)), '..');
const source = readFileSync(join(TOP, '..', '_sources', 'seo-studio', 'iannuttall-seo', 'packages', 'core', 'src', 'rules.ts'), 'utf8');

const STRING = String.raw`(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")`;
function field(block, name) {
  const match = new RegExp(`${name}:\\s*${STRING}`).exec(block);
  return match ? (match[1] ?? match[2]).replace(/\\(['"\\])/g, '$1') : null;
}
const blocks = new Map();
const starts = [...source.matchAll(/\n\s{4}id: '([a-z0-9_]+)'/g)];
starts.forEach((match, index) => blocks.set(match[1], source.slice(match.index, starts[index + 1]?.index ?? source.length)));

/** Our check id → theirs. */
const MAP = {
  'missing-title': 'missing_title',
  'title-too-long': 'title_too_wide',
  'duplicate-title': 'title_duplicate',
  'missing-h1': 'h1_missing',
  'multiple-h1': 'h1_multiple',
  'canonical-mismatch': 'canonicalized_page',
  'client-error': 'client_error',
  'server-error': 'server_error',
  'redirect-chain': 'redirect_chain',
  'slow-response': 'slow_response',
  'broken-internal-link': 'broken_internal_link',
  'broken-external-link': 'broken_external_link',
  'meta-description-missing': 'missing_meta_description',
  'duplicate-description': 'meta_description_duplicate',
  noindex: 'noindex',
  'images-missing-alt': 'image_missing_alt',
  'thin-content': 'near_empty_content',
  'missing-lang': 'lang_missing',
  'missing-viewport': 'viewport_missing',
  'http-not-secure': 'http_not_secure',
  'structured-data-missing': 'structured_data_missing',
};

const OURS = {
  'not-in-sitemap': { title: 'Not in the sitemap', why: 'An indexable page the sitemap leaves out is found later, or only through links, so new and updated pages wait longer to be crawled.', fix: 'Add the page to the sitemap, or mark it noindex if it should not be in search.' },
  'noindex-in-sitemap': { title: 'Noindex page in the sitemap', why: 'The sitemap asks search engines to index the page while the page asks them not to; the mixed signal wastes crawls and can hide real problems.', fix: 'Take the page out of the sitemap, or remove its noindex if it should be in search.' },
  'no-sitemap': { title: 'No sitemap found', why: 'Without a sitemap, search engines rely on links alone to find pages, which is slower and misses pages with few links.', fix: 'Publish a sitemap at /sitemap.xml (most CMSs make one) and list it in robots.txt.' },
  'title-too-short': { title: 'Title too short', why: 'A very short title leaves out what the page is about, so it matches fewer searches and earns fewer clicks.', fix: 'Write a title of about 30 to 60 characters that names the page topic.' },
  'meta-description-too-long': { title: 'Meta description too long', why: 'Search results cut descriptions at about 155 to 160 characters, so the end of a long one never shows.', fix: 'Keep the description under 160 characters, with the point first.' },
};

const rules = {};
for (const [ours, theirs] of Object.entries(MAP)) {
  const block = blocks.get(theirs);
  if (!block) throw new Error(`rules.ts has no ${theirs}`);
  rules[ours] = { title: field(block, 'title'), why: field(block, 'whyItMatters'), fix: field(block, 'howToFix'), from: `iannuttall/seo rules.ts: ${theirs}` };
}
Object.assign(rules, OURS);
const out = { about: "Site health checks: what each means and how to fix it. Most from iannuttall/seo (Apache-2.0, Copyright 2026 Ian Nuttall), packages/core/src/rules.ts; see THIRD_PARTY.md. The rest are SEO Studio's own.", rules };
writeFileSync(join(TOP, 'suite', 'style', 'audit-rules.json'), `${JSON.stringify(out, null, 1)}\n`);
console.log(`${Object.keys(rules).length} checks written.`);
