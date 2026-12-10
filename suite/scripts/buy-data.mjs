// Buy SEO data: `node scripts/buy-data.mjs rankings|volumes`. Gated (money, at most $0.15 a run): the app runs it only
// after you approve the cost. Optional and paid, from DataForSEO with your own login:
// - rankings: Google's live organic results (30 deep, $0.002 per 10 results, so $0.006 a keyword) for up to 25
//   tracked keywords, and where your site ranks in each;
// - volumes: Google Ads search volumes for up to 1,000 keywords in one task ($0.09).
// The location and language come from brand/profile.md (United Kingdom or United States; English). DataForSEO comes
// through the connection helper: its MCP server when you signed in, else its API with your login.
import { existsSync, readFileSync } from 'node:fs';
import { resultData, service } from '../lib/connections.mjs';
import { request } from '../lib/http.mjs';
import { frontMatter } from '../lib/markdown.mjs';
import { mySite } from '../lib/prefs.mjs';
import { domainOf, fail, finish, now, plural, readRecords, upsert } from '../lib/records.mjs';

const task = String(process.argv[2] ?? '').trim();
if (task !== 'rankings' && task !== 'volumes') fail('Say which data to buy: rankings or volumes. Nothing was bought.');
const dataforseo = await service('dataforseo', ['DATAFORSEO_LOGIN', 'DATAFORSEO_PASSWORD']);
if (!dataforseo) fail('Connect DataForSEO first (Settings → Connections). Nothing was bought.');

const profile = existsSync('brand/profile.md') ? frontMatter(readFileSync('brand/profile.md', 'utf8')).fields : {};
const location = /united kingdom|\buk\b|england|scotland|wales/i.test(String(profile.location ?? '')) ? 2826 : 2840;
const records = readRecords();
const domain = mySite(records) || domainOf(profile.domain);

async function post(path, payload) {
  if (dataforseo.via === 'mcp') {
    // DataForSEO's MCP server (v3) makes every API call with one tool, api_request: method, path and the body as
    // data; noAiMode asks for the full response, the same as the API's.
    // https://github.com/dataforseo/mcp-server-typescript#mcp-tools
    const body = resultData(await dataforseo.call('api_request', { method: 'POST', path: `/v3/${path}`, data: payload, noAiMode: true }));
    if (body?.status_code !== 20000) fail(`DataForSEO: ${body?.status_message ?? 'the request failed'}.`);
    return body;
  }
  const { DATAFORSEO_LOGIN: login, DATAFORSEO_PASSWORD: password } = dataforseo.keys;
  const auth = `Basic ${Buffer.from(`${login}:${password}`).toString('base64')}`;
  const response = await request(`https://api.dataforseo.com/v3/${path}`, { method: 'POST', headers: { authorization: auth, 'content-type': 'application/json' }, body: JSON.stringify(payload), timeout: 120_000 });
  if (response.status === 401) fail('DataForSEO refused the login (HTTP 401). Nothing was bought.');
  if (response.status !== 200) fail(`DataForSEO answered HTTP ${response.status}.`);
  const body = JSON.parse(response.text);
  if (body.status_code !== 20000) fail(`DataForSEO: ${body.status_message ?? 'the request failed'}.`);
  return body;
}

if (task === 'rankings') {
  if (!domain) fail('Add your site first (Settings → Preferences, "Your site"), so the rankings know which domain is yours. Nothing was bought.');
  const tracked = (records.rankings ?? []).map((row) => row.keyword ?? row.id).filter(Boolean).slice(0, 25);
  if (tracked.length === 0) fail('Track a keyword first (Rankings, Track keyword). Nothing was bought.');
  const body = await post('serp/google/organic/live/advanced', tracked.map((keyword) => ({ keyword, location_code: location, language_code: 'en', depth: 30 })));
  let found = 0;
  for (const result of body.tasks ?? []) {
    const keyword = result.data?.keyword;
    const row = (records.rankings ?? []).find((entry) => (entry.keyword ?? entry.id) === keyword);
    if (!keyword || !row) continue;
    const items = result.result?.[0]?.items ?? [];
    const hit = items.find((item) => item.type === 'organic' && domainOf(item.domain ?? item.url) === domain);
    const position = hit ? hit.rank_group : null;
    if (position !== null) found += 1;
    const best = position === null ? row.best : Math.min(position, Number(row.best) || position);
    upsert('rankings', row.id, { keyword, position, previous: row.position ?? null, best: best ?? null, url: hit?.url ?? row.url ?? '', source: 'dataforseo', checkedAt: now() });
  }
  finish(`${plural(tracked.length, 'keyword', 'keywords')} checked, ${found} in the top 30. Cost: $${Number(body.cost ?? 0).toFixed(4)}.`);
} else {
  const keywords = (records.keywords ?? []).map((row) => row.term ?? row.id).filter((term) => term && term.length <= 80 && term.split(/\s+/).length <= 10).slice(0, 1000);
  if (keywords.length === 0) fail('Find some keywords first. Nothing was bought.');
  const body = await post('keywords_data/google_ads/search_volume/live', [{ keywords, location_code: location, language_code: 'en' }]);
  let updated = 0;
  for (const item of body.tasks?.[0]?.result ?? []) {
    const row = (records.keywords ?? []).find((entry) => (entry.term ?? entry.id) === item.keyword);
    if (!row || typeof item.search_volume !== 'number') continue;
    upsert('keywords', row.id, { volume: item.search_volume });
    updated += 1;
  }
  finish(`Search volumes for ${plural(updated, 'keyword', 'keywords')}. Cost: $${Number(body.cost ?? 0).toFixed(4)}.`);
}
