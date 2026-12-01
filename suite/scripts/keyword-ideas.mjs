// Find keyword ideas: `node scripts/keyword-ideas.mjs "<seed>"`. Free ideas from Google's and DuckDuckGo's
// autocomplete for the seed, the seed with question words (how, what, why, best, vs…) and a few letters, at most 30
// requests a run at a polite pace. Each idea not already in Keywords is added with status new and its source
// (questions for question-led ideas). The endpoints and the cap follow AgriciDaniel/claude-seo's keyword_discover.py
// (MIT). Autocomplete gives no search volumes: Buy SEO data (optional, paid) or Search Console fills those.
import { request, sleep } from '../lib/http.mjs';
import { fail, finish, plural, readRecords, upsert } from '../lib/records.mjs';

const seed = String(process.argv[2] ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
if (!seed) fail('Give a seed keyword, such as "cold brew".');
if (seed.length > 80) fail('Keep the seed short: two to five words.');

const QUESTIONS = ['how', 'what', 'why', 'best', 'vs', 'can', 'is', 'for'];
const LETTERS = ['a', 'b', 'c', 'd', 'e', 'g', 'h', 'm', 'r', 's', 't', 'w'];
const queries = [seed, ...QUESTIONS.map((word) => (word === 'vs' || word === 'for' ? `${seed} ${word}` : `${word} ${seed}`)), ...LETTERS.map((letter) => `${seed} ${letter}`)].slice(0, 15);

async function google(query) {
  const response = await request(`https://suggestqueries.google.com/complete/search?client=firefox&hl=en&q=${encodeURIComponent(query)}`, { timeout: 10_000 });
  if (response.status !== 200) throw new Error(`Google answered HTTP ${response.status}`);
  const body = JSON.parse(response.text);
  return Array.isArray(body?.[1]) ? body[1].map(String) : [];
}
async function duckduckgo(query) {
  const response = await request(`https://duckduckgo.com/ac/?type=list&q=${encodeURIComponent(query)}`, { timeout: 10_000 });
  if (response.status !== 200) throw new Error(`DuckDuckGo answered HTTP ${response.status}`);
  const body = JSON.parse(response.text);
  if (Array.isArray(body?.[1])) return body[1].map(String);
  return Array.isArray(body) ? body.map((item) => String(item?.phrase ?? '')).filter(Boolean) : [];
}

const ideas = new Map();
const problems = new Set();
let requests = 0;
for (const query of queries) {
  for (const [name, source] of [['Google', google], ['DuckDuckGo', duckduckgo]]) {
    if (requests >= 30) break;
    if (requests > 0) await sleep(400);
    requests += 1;
    try {
      for (const idea of await source(query)) {
        const term = idea.toLowerCase().replace(/\s+/g, ' ').trim();
        if (term && term.length <= 80 && term.split(' ').length >= 2 && !ideas.has(term)) ideas.set(term, /^(how|what|why|can|is|when|where|which|who|does|do|should)\b/.test(term) ? 'questions' : 'autocomplete');
      }
    } catch (error) {
      problems.add(`${name}: ${error.message}`);
    }
  }
}
if (ideas.size === 0) fail(problems.size ? `No ideas came back (${[...problems].join('; ')}).` : `No ideas came back for "${seed}". Try a broader seed.`);

const known = new Set((readRecords().keywords ?? []).map((row) => String(row.term ?? row.id).toLowerCase()));
let added = 0;
for (const [term, source] of ideas) {
  if (known.has(term)) continue;
  upsert('keywords', term, { term, source, status: 'new', intent: /\b(buy|price|cheap|deal|shop|order|near me)\b/.test(term) ? 'transactional' : /\b(best|vs|review|top|compare|alternative)\b/.test(term) ? 'commercial' : 'informational' });
  added += 1;
  console.log(`${term} (${source})`);
}
finish(`${plural(ideas.size, 'idea', 'ideas')} for "${seed}", ${plural(added, 'new keyword', 'new keywords')} added${problems.size ? ` (${[...problems].join('; ')})` : ''}.`);
