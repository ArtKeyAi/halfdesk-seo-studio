// Find broken links: `node scripts/find-broken-links.mjs <resource page>`. Checks every outbound link on a resource
// page (at most 120, six at a time; HEAD, then GET when a server refuses HEAD) and lists the dead ones: 404, 410 or a
// domain that no longer resolves. Each is a reason to write to the page's owner with a working replacement. Writes
// the list into the prospect's note (kind broken link) and reports/broken-links/<site>.md.
import { mkdirSync, writeFileSync } from 'node:fs';
import { onDomain, parsePage } from '../lib/html.mjs';
import { HttpError, pool, request } from '../lib/http.mjs';
import { domainOf, fail, finish, plural, readRecords, slugify, upsert } from '../lib/records.mjs';

const url = String(process.argv[2] ?? '').trim();
if (!/^https?:\/\//i.test(url)) fail('Give the resource page as a full address, such as https://example.com/resources.');
const domain = domainOf(url);
let response;
try {
  response = await request(url, { timeout: 20_000 });
} catch (error) {
  fail(`Couldn't read ${url}: ${error.message}.`);
}
if (response.status !== 200) fail(`${url} answered HTTP ${response.status}.`);
const page = parsePage(response.text, response.url);
const outbound = [...new Map(page.links.filter((link) => /^https?:/i.test(link.href) && !onDomain(link.href, domain)).map((link) => [link.href, link])).values()].slice(0, 120);

const dead = [];
await pool(outbound, 6, async (link) => {
  try {
    let answer = await request(link.href, { method: 'HEAD', timeout: 12_000 });
    if ([403, 405, 501].includes(answer.status)) answer = await request(link.href, { timeout: 12_000, maxBytes: 200_000 });
    if (answer.status === 404 || answer.status === 410) dead.push({ ...link, why: `answers ${answer.status}` });
  } catch (error) {
    if (error instanceof HttpError && error.code === 'dns') dead.push({ ...link, why: "the domain doesn't resolve" });
  }
});

const prospect = (readRecords().prospects ?? []).find((row) => row.url === url || row.id === url);
const report = `reports/broken-links/${slugify(domain)}.md`;
mkdirSync('reports/broken-links', { recursive: true });
writeFileSync(report, `---\ntitle: "Broken links on ${domain}"\npage: ${url}\nchecked: ${outbound.length}\ndead: ${dead.length}\n---\n\n# Broken links on ${domain}\n\n${outbound.length} outbound links checked on ${url}.\n\n${dead.length === 0 ? 'None are dead.' : dead.map((link) => `- "${link.text || link.href}" → ${link.href} (${link.why})`).join('\n')}\n`);
if (dead.length > 0) {
  const note = `Dead links on the page: ${dead.slice(0, 5).map((link) => `"${link.text || link.href}" (${link.why})`).join('; ')}${dead.length > 5 ? `; and ${dead.length - 5} more` : ''}. Full list: ${report}.`;
  upsert('prospects', prospect?.id ?? url, { url, domain, note: prospect?.note ? `${prospect.note}\n${note}` : note, ...(prospect ? {} : { kind: 'broken link' }) });
}
finish(`${plural(outbound.length, 'outbound link', 'outbound links')} checked on ${domain}: ${plural(dead.length, 'is dead', 'are dead')}. ${report}.`);
