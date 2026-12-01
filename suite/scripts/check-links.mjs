// Check links: `node scripts/check-links.mjs`. Opens every page in the backlinks collection and looks for its link to
// your site: live (still there), changed (the link type, anchor or target moved, said in the note) or lost (gone, or
// the page answers 404 or 410). A page that can't be reached right now keeps its status, with the reason in the note,
// so a slow server never marks a link lost. The approach follows AgriciDaniel/claude-seo's verify_backlinks.py (MIT).
import { onDomain, parsePage } from '../lib/html.mjs';
import { HttpError, pool, request } from '../lib/http.mjs';
import { domainOf, fail, finish, now, plural, readRecords, today, upsert } from '../lib/records.mjs';

const records = readRecords();
const backlinks = records.backlinks ?? [];
const mine = (records.domains ?? []).find((row) => row.role === 'mine');
const myDomain = domainOf(mine?.domain ?? mine?.id);
if (backlinks.length === 0) fail('No backlinks to check yet. Add the links you win on Backlinks, or mark a prospect won on Link building.');

const REL_RANK = { follow: 0, ugc: 1, nofollow: 2, sponsored: 3 };
function relOf(tokens, pageNofollow) {
  if (tokens.includes('sponsored')) return 'sponsored';
  if (tokens.includes('ugc')) return 'ugc';
  if (tokens.includes('nofollow') || pageNofollow) return 'nofollow';
  return 'follow';
}
const normal = (url) => String(url ?? '').replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '').toLowerCase();

const counts = { live: 0, changed: 0, lost: 0, unreachable: 0 };
const at = now();

await pool(backlinks, 4, async (row) => {
  const domain = myDomain || domainOf(row.target);
  if (!domain) {
    counts.unreachable += 1;
    upsert('backlinks', row.id, { checkedAt: at, note: 'Add your site in the onboarding first, so the check knows which links are yours.' });
    return;
  }
  let response;
  try {
    response = await request(row.url, { timeout: 20_000 });
  } catch (error) {
    counts.unreachable += 1;
    upsert('backlinks', row.id, { checkedAt: at, note: `Couldn't check: ${error instanceof HttpError ? error.message : String(error)}.` });
    return;
  }
  if (response.status === 404 || response.status === 410) {
    counts.lost += 1;
    upsert('backlinks', row.id, { status: 'lost', checkedAt: at, note: `The page is gone (HTTP ${response.status}).` });
    return;
  }
  if (response.status >= 400) {
    counts.unreachable += 1;
    upsert('backlinks', row.id, { checkedAt: at, note: `Couldn't check: the page answered HTTP ${response.status}.` });
    return;
  }
  const page = parsePage(response.text, response.url);
  const pageNofollow = /\bnofollow\b/.test(page.robots);
  const ours = page.links.filter((link) => onDomain(link.href, domain));
  if (ours.length === 0) {
    counts.lost += 1;
    upsert('backlinks', row.id, { status: 'lost', checkedAt: at, note: `The page no longer links to ${domain}.` });
    return;
  }
  const link = ours.find((candidate) => row.target && normal(candidate.href) === normal(row.target)) ?? [...ours].sort((a, b) => REL_RANK[relOf(a.rel, pageNofollow)] - REL_RANK[relOf(b.rel, pageNofollow)])[0];
  const rel = relOf(link.rel, pageNofollow);
  const changes = [];
  if (row.status !== 'pending' && row.rel && row.rel !== rel) changes.push(`link type ${row.rel} → ${rel}`);
  if (row.status !== 'pending' && row.anchor && link.text && row.anchor !== link.text) changes.push(`anchor "${row.anchor}" → "${link.text}"`);
  if (row.status !== 'pending' && row.target && normal(row.target) !== normal(link.href)) changes.push(`now points to ${normal(link.href)}`);
  if (/\bnoindex\b/.test(page.robots)) changes.push('the page is noindex');
  const status = changes.length > 0 ? 'changed' : 'live';
  counts[status] += 1;
  upsert('backlinks', row.id, {
    status,
    rel,
    anchor: link.text || row.anchor || '',
    target: row.target || link.href,
    domain: row.domain || domainOf(row.url),
    checkedAt: at,
    ...(row.firstSeen ? {} : { firstSeen: today() }),
    note: changes.length > 0 ? `Changed: ${changes.join('; ')}.` : '',
  });
});

const parts = [`${counts.live} live`, counts.changed ? `${counts.changed} changed` : null, counts.lost ? `${counts.lost} lost` : null, counts.unreachable ? `${counts.unreachable} couldn't be reached` : null];
finish(`${plural(backlinks.length, 'link', 'links')} checked: ${parts.filter(Boolean).join(', ')}.`);
