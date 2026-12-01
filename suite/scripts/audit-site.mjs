// Audit site: `node scripts/audit-site.mjs [pages]`. Crawls your own site from its home page and sitemap (same host,
// robots.txt respected, at most `pages` pages, four at a time) and checks each page: status codes, redirect chains,
// titles, meta descriptions, H1s, canonicals, noindex, language, viewport, structured data, images without alt,
// thin pages, speed, and links that answer an error, inside the site and out (a sample of 150 outbound links).
// Writes one `audits` row, the `issues` it finds (and marks fixed the ones it no longer finds), and a report in
// audits/<date>.md. The crawl follows linkinator's queue and AgriciDaniel/claude-seo's crawl_site.py (both MIT).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { onDomain, parsePage } from './lib/html.mjs';
import { HttpError, pool, request } from './lib/http.mjs';
import { domainOf, fail, finish, now, plural, readRecords, today, upsert } from './lib/records.mjs';
import { allowed, parseRobots, sitemapUrls } from './lib/sitemap.mjs';

const RULES = JSON.parse(readFileSync(new URL('../style/audit-rules.json', import.meta.url), 'utf8')).rules;
const SEVERITY = {
  'client-error': 'error', 'server-error': 'error', 'broken-internal-link': 'error', 'missing-title': 'error', 'broken-external-link': 'error', 'http-not-secure': 'error',
  'redirect-chain': 'warning', 'title-too-long': 'warning', 'title-too-short': 'warning', 'duplicate-title': 'warning', 'meta-description-missing': 'warning', 'meta-description-too-long': 'warning',
  'duplicate-description': 'warning', 'missing-h1': 'warning', 'multiple-h1': 'warning', 'images-missing-alt': 'warning', 'thin-content': 'warning', 'noindex-in-sitemap': 'warning', 'no-sitemap': 'warning', 'missing-viewport': 'warning',
  'canonical-mismatch': 'notice', 'not-in-sitemap': 'notice', 'slow-response': 'notice', noindex: 'notice', 'missing-lang': 'notice', 'structured-data-missing': 'notice',
};

const limit = Math.max(1, Math.min(1000, Math.round(Number(process.argv[2]) || 200)));
const records = readRecords();
const mine = (records.domains ?? []).find((row) => row.role === 'mine');
const domain = domainOf(mine?.domain ?? mine?.id);
if (!domain) fail('Add your site first (Home, "Your site"): the audit crawls only your own domain.');

// The home page decides the host the crawl stays on (https or http, www or not).
let home;
try {
  home = await request(`https://${domain}/`, { timeout: 20_000 });
} catch (error) {
  try {
    home = await request(`http://${domain}/`, { timeout: 20_000 });
  } catch {
    fail(`Couldn't reach ${domain}: ${error instanceof HttpError ? error.message : error}. Check the address in your profile.`);
  }
}
const origin = new URL(home.url).origin;
const host = new URL(home.url).host;
const sameSite = (url) => {
  try {
    const parsed = new URL(url);
    return parsed.host === host || onDomain(url, domain);
  } catch {
    return false;
  }
};

let robots = { rules: [], sitemaps: [] };
try {
  const response = await request(`${origin}/robots.txt`, { timeout: 15_000 });
  if (response.status === 200 && !/<html/i.test(response.text)) robots = parseRobots(response.text);
} catch {
  // no robots.txt: everything allowed
}
const sitemap = await sitemapUrls(robots.sitemaps.length > 0 ? robots.sitemaps : [`${origin}/sitemap.xml`, `${origin}/sitemap_index.xml`]);
const inSitemap = new Set(sitemap.pages.map((url) => url.replace(/\/$/, '')));

const pages = new Map();
const inlinks = new Map();
const queue = [home.url, ...sitemap.pages.filter(sameSite)];
const queued = new Set(queue.map((url) => url.replace(/\/$/, '')));
const external = new Map();
const SKIP = /\.(jpe?g|png|gif|webp|svg|avif|ico|pdf|zip|gz|mp4|mp3|webm|css|js|json|xml|txt|woff2?|ttf|eot)(\?|$)/i;

async function crawl(url) {
  const started = Date.now();
  let response;
  try {
    response = await request(url, { timeout: 20_000 });
  } catch (error) {
    pages.set(url, { url, status: 0, error: error.message, redirects: [] });
    return;
  }
  const page = { url, final: response.url, status: response.status, ms: Date.now() - started, redirects: response.redirects, html: false };
  pages.set(url, page);
  const type = String(response.headers.get?.('content-type') ?? '');
  if (response.status !== 200 || (type && !type.includes('html'))) return;
  page.html = true;
  const parsed = parsePage(response.text, response.url);
  Object.assign(page, { title: parsed.title, description: parsed.description, robots: parsed.robots, canonical: parsed.canonical, lang: parsed.lang, viewport: parsed.meta.viewport ?? '', h1: parsed.headings.filter((h) => h.level === 1).length, words: parsed.words, jsonLd: parsed.jsonLd.length, missingAlt: parsed.images.filter((image) => image.alt === null || image.alt.trim() === '').length, images: parsed.images.length });
  for (const link of parsed.links) {
    if (!/^https?:/i.test(link.href)) continue;
    const target = link.href.replace(/\/$/, '');
    if (sameSite(link.href)) {
      if (!inlinks.has(target)) inlinks.set(target, new Set());
      inlinks.get(target).add(url);
      const path = new URL(link.href).pathname;
      if (!queued.has(target) && !SKIP.test(path) && allowed(robots.rules, path) && queued.size < limit * 3) {
        queued.add(target);
        queue.push(link.href);
      }
    } else if (!external.has(target)) external.set(target, url);
  }
}

while (queue.length > 0 && pages.size < limit) {
  const batch = queue.splice(0, Math.min(8, limit - pages.size));
  await pool(batch, 4, crawl);
}

// A sample of outbound links, checked with HEAD (GET when HEAD isn't allowed).
const brokenExternal = [];
await pool([...external].slice(0, 150), 6, async ([target, from]) => {
  try {
    let response = await request(target, { method: 'HEAD', timeout: 12_000 });
    if (response.status === 405 || response.status === 403 || response.status === 501) response = await request(target, { timeout: 12_000, maxBytes: 200_000 });
    if (response.status === 404 || response.status === 410 || response.status >= 500) brokenExternal.push({ target, from, status: response.status });
  } catch (error) {
    if (error instanceof HttpError && error.code === 'dns') brokenExternal.push({ target, from, status: 0 });
  }
});

// The checks.
const issues = [];
const add = (check, url, detail) => issues.push({ check, url, detail });
const titles = new Map();
const descriptions = new Map();
const crawled = [...pages.values()];
const html = crawled.filter((page) => page.html);
for (const page of crawled) {
  const linked = [...(inlinks.get(page.url.replace(/\/$/, '')) ?? [])];
  if (page.status === 0) add('server-error', page.url, `No answer: ${page.error}.`);
  else if (page.status >= 500) add('server-error', page.url, `Answers HTTP ${page.status}.`);
  else if (page.status >= 400) {
    if (linked.length > 0) for (const from of linked.slice(0, 5)) add('broken-internal-link', from, `Links to ${new URL(page.url).pathname}, which answers ${page.status}.`);
    else add('client-error', page.url, `Answers HTTP ${page.status}.`);
  }
  if (page.redirects?.length >= 2) add('redirect-chain', page.url, `${page.redirects.length} redirects before ${new URL(page.final).pathname}.`);
}
for (const page of html) {
  const indexable = !/\bnoindex\b/.test(page.robots);
  const path = new URL(page.final).pathname;
  if (!page.title) add('missing-title', page.final, 'The page has no title.');
  else if (page.title.length > 60) add('title-too-long', page.final, `The title is ${page.title.length} characters; results cut it at about 60.`);
  else if (page.title.length < 15) add('title-too-short', page.final, `The title is only ${page.title.length} characters: "${page.title}".`);
  if (page.title && indexable) titles.set(page.title, [...(titles.get(page.title) ?? []), page.final]);
  if (!page.description) add('meta-description-missing', page.final, 'No meta description: search engines will pick text from the page.');
  else if (page.description.length > 160) add('meta-description-too-long', page.final, `The description is ${page.description.length} characters.`);
  if (page.description && indexable) descriptions.set(page.description, [...(descriptions.get(page.description) ?? []), page.final]);
  if (page.h1 === 0) add('missing-h1', page.final, 'The page has no H1 heading.');
  if (page.h1 > 1) add('multiple-h1', page.final, `The page has ${page.h1} H1 headings.`);
  if (page.missingAlt > 0) add('images-missing-alt', page.final, `${page.missingAlt} of ${page.images} images have no alt text.`);
  if (indexable && page.words < 200 && path !== '/') add('thin-content', page.final, `Only ${page.words} words of text.`);
  if (page.canonical && page.canonical.replace(/\/$/, '') !== page.final.replace(/\/$/, '')) add('canonical-mismatch', page.final, `The canonical points to ${page.canonical}.`);
  if (!indexable) add(inSitemap.has(page.final.replace(/\/$/, '')) ? 'noindex-in-sitemap' : 'noindex', page.final, 'The page asks not to be indexed.');
  const selfCanonical = !page.canonical || page.canonical.replace(/\/$/, '') === page.final.replace(/\/$/, '');
  if (indexable && selfCanonical && sitemap.pages.length > 0 && !inSitemap.has(page.final.replace(/\/$/, ''))) add('not-in-sitemap', page.final, 'An indexable page that the sitemap leaves out.');
  if (!page.lang) add('missing-lang', page.final, 'The <html> tag has no lang.');
  if (!page.viewport) add('missing-viewport', page.final, 'No viewport meta tag, so phones show it zoomed out.');
  if (page.ms > 1500) add('slow-response', page.final, `The server took ${(page.ms / 1000).toFixed(1)} s to answer.`);
  if (page.jsonLd === 0 && path === '/') add('structured-data-missing', page.final, 'The home page has no JSON-LD structured data.');
}
if (origin.startsWith('http:')) add('http-not-secure', home.url, 'The site answers over http, not https.');
if (sitemap.sitemaps.length === 0) add('no-sitemap', `${origin}/sitemap.xml`, 'No sitemap at /sitemap.xml or in robots.txt.');
for (const [title, urls] of titles) if (urls.length > 1) for (const url of urls.slice(1)) add('duplicate-title', url, `Same title as ${new URL(urls[0]).pathname}: "${title.slice(0, 70)}".`);
for (const [, urls] of descriptions) if (urls.length > 1) for (const url of urls.slice(1)) add('duplicate-description', url, `Same meta description as ${new URL(urls[0]).pathname}.`);
for (const { target, from, status } of brokenExternal) add('broken-external-link', from, `Links to ${target}, which ${status ? `answers ${status}` : "doesn't resolve"}.`);

// Records: issues found now, issues no longer found marked fixed, and the audit.
const date = today();
const found = new Map();
for (const issue of issues) {
  const id = `${issue.check}|${issue.url}`;
  if (found.has(id)) continue;
  found.set(id, issue);
}
const existing = new Map((records.issues ?? []).map((row) => [row.id, row]));
for (const [id, issue] of found) {
  const before = existing.get(id);
  upsert('issues', id, { id, check: issue.check, severity: SEVERITY[issue.check] ?? 'notice', url: issue.url, detail: issue.detail, fix: RULES[issue.check]?.fix ?? '', lastSeen: date, ...(before ? (before.status === 'fixed' ? { status: 'open' } : {}) : { status: 'open', firstSeen: date }) });
}
for (const [id, row] of existing) if (!found.has(id) && row.status === 'open' && (row.url?.startsWith(origin) || onDomain(row.url, domain))) upsert('issues', id, { status: 'fixed' });

const bySeverity = { error: new Set(), warning: new Set(), notice: new Set() };
const counts = { error: 0, warning: 0, notice: 0 };
for (const issue of found.values()) {
  const severity = SEVERITY[issue.check] ?? 'notice';
  counts[severity] += 1;
  bySeverity[severity].add(issue.url);
}
const total = Math.max(1, crawled.length);
const score = Math.max(0, Math.min(100, Math.round(100 * (1 - (bySeverity.error.size + bySeverity.warning.size * 0.5 + bySeverity.notice.size * 0.1) / total))));
const id = (records.audits ?? []).some((row) => row.id === date) ? `${date}-${new Date().toTimeString().slice(0, 5).replace(':', '')}` : date;
const report = `audits/${id}.md`;

const section = (severity, title) => {
  const list = [...found.values()].filter((issue) => (SEVERITY[issue.check] ?? 'notice') === severity);
  if (list.length === 0) return '';
  const byCheck = new Map();
  for (const issue of list) byCheck.set(issue.check, [...(byCheck.get(issue.check) ?? []), issue]);
  const lines = [...byCheck].map(([check, items]) => `### ${RULES[check]?.title ?? check} (${items.length})\n\n${RULES[check]?.why ?? ''}\n\n**Fix:** ${RULES[check]?.fix ?? ''}\n\n${items.slice(0, 25).map((item) => `- ${new URL(item.url).pathname}: ${item.detail}`).join('\n')}${items.length > 25 ? `\n- and ${items.length - 25} more` : ''}\n`);
  return `## ${title} (${list.length})\n\n${lines.join('\n')}\n`;
};
mkdirSync('audits', { recursive: true });
writeFileSync(report, `---\ntitle: "Site audit, ${date}"\npages: ${crawled.length}\nerrors: ${counts.error}\nwarnings: ${counts.warning}\nnotices: ${counts.notice}\nscore: ${score}\n---\n\n# Site audit, ${date}\n\n${crawled.length} pages crawled on ${host} (${sitemap.pages.length} in the sitemap). Health score ${score}.\n\n${section('error', 'Errors')}${section('warning', 'Warnings')}${section('notice', 'Notices')}`);
upsert('audits', id, { id, pages: crawled.length, errors: counts.error, warnings: counts.warning, notices: counts.notice, score, finishedAt: now(), report });
finish(`${plural(crawled.length, 'page', 'pages')} crawled. Health score ${score}: ${plural(counts.error, 'error', 'errors')}, ${plural(counts.warning, 'warning', 'warnings')}, ${plural(counts.notice, 'notice', 'notices')}. Report: ${report}.`);
