// Check DR: `node scripts/check-dr.mjs [domain]`. Domain Rating from Ahrefs' free API (no API units) for one domain,
// or for every tracked domain: your site and competitors each time, and link prospects' and backlinks' sites that
// have no DR yet or were checked over 30 days ago. At most 200 domains a run, about three a second, as the data's
// licence asks for reasonable use. Writes `dr` and `checkedAt` on the domains collection, and `dr` on the prospects
// and backlinks of the same site, so each domain's history is its DR over time.
import { AhrefsError, ATTRIBUTION, domainRating } from '../lib/ahrefs.mjs';
import { service } from '../lib/connections.mjs';
import { sleep } from '../lib/http.mjs';
import { mySite } from '../lib/prefs.mjs';
import { domainOf, fail, finish, now, plural, readRecords, upsert } from '../lib/records.mjs';

const MAX = 200;
const STALE_DAYS = 30;

// The free Domain Rating endpoint takes a key. Ahrefs' MCP server needs its Lite plan and spends API units, and its
// tools aren't documented for scripts, so a sign-in can't stand in for the key here.
const ahrefs = await service('ahrefs', ['AHREFS_API_KEY']);
if (ahrefs?.via === 'mcp') fail("Ahrefs is connected by sign-in, which Check DR can't use: add your free Ahrefs API key instead (Settings → Connections). It uses no API units.");
if (!ahrefs) fail('Connect your free Ahrefs API key first (Settings → Connections): Domain Rating needs it. It uses no API units.');
const key = ahrefs.keys.AHREFS_API_KEY;

const records = readRecords();
const domains = records.domains ?? [];
const prospects = records.prospects ?? [];
const backlinks = records.backlinks ?? [];
const site = mySite(records);
const one = domainOf(process.argv[2]);
if (process.argv[2]?.trim() && !one) fail(`"${process.argv[2]}" isn't a domain. Give one like example.com.`);

const stale = (checkedAt) => !checkedAt || Date.now() - Date.parse(checkedAt) > STALE_DAYS * 86_400_000;
const byDomain = new Map(domains.map((row) => [domainOf(row.domain ?? row.id), row]));

let targets;
if (one) {
  targets = [one];
} else {
  const ordered = [
    site,
    ...domains.filter((row) => row.role === 'mine'),
    ...domains.filter((row) => row.role === 'competitor'),
  ].map((row) => (typeof row === 'string' ? row : domainOf(row.domain ?? row.id)));
  const others = [...domains.filter((row) => row.role === 'prospect').map((row) => ({ domain: domainOf(row.domain ?? row.id), checkedAt: row.checkedAt })),
    ...prospects.map((row) => ({ domain: domainOf(row.domain || row.url), checkedAt: byDomain.get(domainOf(row.domain || row.url))?.checkedAt })),
    ...backlinks.map((row) => ({ domain: domainOf(row.domain || row.url), checkedAt: byDomain.get(domainOf(row.domain || row.url))?.checkedAt }))]
    .filter((row) => row.domain && stale(row.checkedAt))
    .map((row) => row.domain);
  targets = [...new Set([...ordered, ...others])].filter(Boolean);
}
if (targets.length === 0) fail('No domains to check yet. Add your site (Settings → Preferences, "Your site"), or a competitor on Authority.');
const skipped = Math.max(0, targets.length - MAX);
targets = targets.slice(0, MAX);

const checked = [];
const failed = [];
const at = now();
for (const [index, domain] of targets.entries()) {
  if (index > 0) await sleep(350);
  try {
    const { dr } = await domainRating(domain, key);
    checked.push({ domain, dr });
    const existing = byDomain.get(domain);
    upsert('domains', existing?.id ?? domain, { domain: existing?.domain ?? domain, ...(existing || domain === site ? {} : { role: 'prospect' }), dr, checkedAt: at });
    for (const row of prospects) if (domainOf(row.domain || row.url) === domain && dr !== null) upsert('prospects', row.id, { dr });
    for (const row of backlinks) if (domainOf(row.domain || row.url) === domain && dr !== null) upsert('backlinks', row.id, { dr });
    const before = existing?.dr;
    const change = typeof before === 'number' && dr !== null && before !== dr ? ` (${dr > before ? '+' : ''}${Math.round((dr - before) * 10) / 10})` : '';
    console.log(`${domain}: ${dr ?? 'no rating'}${change}`);
  } catch (error) {
    if (!(error instanceof AhrefsError)) throw error;
    failed.push({ domain, reason: error.message });
    console.error(`${domain}: ${error.message}`);
    if (error.stop) break;
  }
}

if (checked.length === 0) fail(failed[0]?.reason ?? 'No Domain Rating came back.');
const own = checked.find((row) => row.domain === site);
const first = own ? `Your site has DR ${own.dr ?? 'none yet'}. ` : '';
const rest = [`${plural(checked.length, 'domain', 'domains')} checked`, failed.length ? `${failed.length} failed` : null, skipped ? `${skipped} left for the next run` : null];
finish(`${first}${rest.filter(Boolean).join(', ')}. ${ATTRIBUTION}.`);
