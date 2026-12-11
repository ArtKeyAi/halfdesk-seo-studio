// Writes SEO Studio's demo data: a made-up specialty coffee roaster, Northwind Coffee Roasters, with six months of
// history. Everything is synthetic: the business, its competitors, the prospects and their contacts are invented.
// `node tools/make-demo.mjs` from the project's top. It replaces suite/data/ (record logs) and the demo documents;
// none of it is packed (data, bundles and outputs stay out of a .dsuite).
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkText } from '../suite/lib/humanlint.mjs';
import { frontMatter } from '../suite/lib/markdown.mjs';
import { checkPost } from '../suite/lib/seo.mjs';
import { CAPTURES, DOCUMENTS } from './demo-docs.mjs';

const SUITE = join(dirname(fileURLToPath(import.meta.url)), '..', 'suite');
const END = Date.parse('2026-12-01T09:00:00Z');
const DAY = 86_400_000;
const daysAgo = (days, hour = 9) => END - days * DAY + (hour - 9) * 3_600_000;
const iso = (at) => new Date(at).toISOString().replace(/\.\d{3}Z$/, 'Z');
const date = (at) => iso(at).slice(0, 10);

/** Every collection's lines: `{ v, at, op, id, fields, by }`. */
const logs = new Map();
function put(collection, at, id, fields, kind = 'script') {
  if (!logs.has(collection)) logs.set(collection, []);
  logs.get(collection).push({ v: 1, at, op: 'upsert', id, fields, by: { kind, runId: null, stepId: null } });
}

// ---- Domains and their Domain Rating, checked weekly for 26 weeks --------------------------------------------------
const MINE = 'northwind-coffee.com';
const tracked = [
  { domain: MINE, role: 'mine', name: 'Northwind Coffee Roasters', from: 26.4, to: 34 },
  { domain: 'kettleandcrema.com', role: 'competitor', name: 'Kettle & Crema', from: 57.1, to: 58.3 },
  { domain: 'brewlab-supply.com', role: 'competitor', name: 'Brewlab Supply', from: 47.8, to: 46.2 },
  { domain: 'morningpour.co', role: 'competitor', name: 'Morning Pour', from: 33.5, to: 39 },
  { domain: 'roasteryrow.com', role: 'competitor', name: 'Roastery Row', from: 20.2, to: 22.4 },
];
for (const site of tracked) {
  put('domains', daysAgo(183), site.domain, { domain: site.domain, role: site.role, name: site.name }, 'dashboard');
  for (let week = 26; week >= 0; week -= 1) {
    const progress = (26 - week) / 26;
    const wobble = Math.sin(week * 1.7 + site.from) * 0.6;
    const dr = Math.round((site.from + (site.to - site.from) * progress + (week === 0 ? 0 : wobble)) * 10) / 10;
    put('domains', daysAgo(week * 7, 7), site.domain, { dr, checkedAt: iso(daysAgo(week * 7, 7)) });
  }
}

// ---- Link prospects --------------------------------------------------------------------------------------------
const prospects = [
  { url: 'https://pourandponder.com/resources/brewing-guides', kind: 'resource page', dr: 41, status: 'won', contact: 'mira@pourandponder.com', contactName: 'Mira Holt', step: 2, target: '/blog/cold-brew-ratio', found: 70 },
  { url: 'https://grindtimejournal.com/write-for-us', kind: 'guest post', dr: 38, status: 'won', contact: 'editors@grindtimejournal.com', contactName: 'Editorial team', step: 1, target: '/blog/burr-vs-blade-grinder', found: 64 },
  { url: 'https://thekettlediaries.com/best-coffee-blogs', kind: 'resource page', dr: 29, status: 'replied', contact: 'sam@thekettlediaries.com', contactName: 'Sam Achebe', step: 2, target: '/', found: 30, next: 1 },
  { url: 'https://slowmorningsmag.com/coffee-at-home', kind: 'unlinked mention', dr: 52, status: 'replied', contact: 'hello@slowmorningsmag.com', contactName: 'Priya Natarajan', step: 1, target: '/', found: 22 },
  { url: 'https://brewcrafthub.net/links/equipment', kind: 'broken link', dr: 35, status: 'contacted', contact: 'owner@brewcrafthub.net', contactName: 'Daniel Ferreira', step: 1, target: '/blog/pour-over-ratio', found: 12, next: -1 },
  { url: 'https://homecafeweekly.com/guest-posts', kind: 'guest post', dr: 44, status: 'contacted', contact: 'pitch@homecafeweekly.com', contactName: 'Lena Brandt', step: 2, target: '/blog/espresso-grind-size', found: 18, next: 3 },
  { url: 'https://thegreenbeanreport.org/roasters-we-love', kind: 'competitor gap', dr: 47, status: 'contacted', contact: 'tips@thegreenbeanreport.org', contactName: 'Tom Okafor', step: 1, target: '/', found: 9, next: 2 },
  { url: 'https://dailydripblog.com/resources', kind: 'resource page', dr: 23, status: 'contacted', contact: 'jo@dailydripblog.com', contactName: 'Jo Park', step: 3, target: '/blog/how-to-store-coffee-beans', found: 26 },
  { url: 'https://cafeculturemonthly.com/contributors', kind: 'guest post', dr: 61, status: 'qualified', contact: 'submissions@cafeculturemonthly.com', contactName: 'Submissions desk', target: '/blog/light-vs-dark-roast', found: 6 },
  { url: 'https://thefrenchpressclub.com/useful-links', kind: 'broken link', dr: 27, status: 'qualified', contact: 'admin@thefrenchpressclub.com', contactName: 'Club admin', target: '/blog/cold-brew-ratio', found: 5 },
  { url: 'https://beanstorylab.com/guides/single-origin', kind: 'resource page', dr: 33, status: 'qualified', contact: 'ana@beanstorylab.com', contactName: 'Ana Ruiz', target: '/blog/single-origin-coffee', found: 4 },
  { url: 'https://localroastmap.com/europe', kind: 'competitor gap', dr: 31, status: 'qualified', contactPage: 'https://localroastmap.com/contact', target: '/', found: 3 },
  { url: 'https://kitchenandcup.com/coffee-gear-roundup', kind: 'unlinked mention', dr: 49, status: 'found', target: '/', found: 2 },
  { url: 'https://brewratios.info/calculators', kind: 'resource page', dr: 18, status: 'found', target: '/blog/pour-over-ratio', found: 2 },
  { url: 'https://espressonerds.net/beginner-links', kind: 'broken link', dr: 36, status: 'found', target: '/blog/espresso-grind-size', found: 1 },
  { url: 'https://weekendbarista.blog/write-with-us', kind: 'guest post', dr: 22, status: 'found', target: '/blog/burr-vs-blade-grinder', found: 1 },
  { url: 'https://coffeeandcommons.org/press', kind: 'digital pr', dr: 55, status: 'lost', contact: 'press@coffeeandcommons.org', contactName: 'Press office', step: 3, target: '/', found: 48 },
  { url: 'https://roastnotes.io/directory', kind: 'resource page', dr: 26, status: 'found', target: '/', found: 0 },
];
for (const p of prospects) {
  const domain = new URL(p.url).hostname;
  put('domains', daysAgo(p.found, 10), domain, { domain, role: 'prospect', dr: p.dr, checkedAt: iso(daysAgo(p.found, 10)) });
  put('prospects', daysAgo(p.found, 10), p.url, { url: p.url, domain, kind: p.kind, status: 'found', target: `https://${MINE}${p.target}`, dr: p.dr });
  if (p.contact || p.contactPage) put('prospects', daysAgo(p.found, 11), p.url, { contact: p.contact, contactName: p.contactName, contactPage: p.contactPage ?? `https://${domain}/contact`, status: p.status === 'found' ? 'found' : 'qualified' });
  if (['contacted', 'replied', 'won', 'lost'].includes(p.status)) put('prospects', daysAgo(Math.max(0, p.found - 2), 14), p.url, { status: 'contacted', step: 1, nextFollowUp: date(daysAgo(Math.max(0, p.found - 6))) });
  if (p.status !== 'contacted' && p.status !== 'found' && p.status !== 'qualified') put('prospects', daysAgo(Math.max(0, p.found - 7), 16), p.url, { status: p.status, step: p.step, nextFollowUp: '' }, 'dashboard');
  else if (p.status === 'contacted') put('prospects', daysAgo(Math.max(0, p.found - 6), 14), p.url, { step: p.step, nextFollowUp: date(END + (p.next ?? 2) * DAY) });
}

// ---- Outreach emails -------------------------------------------------------------------------------------------
const outreach = [
  ['pourandponder-1', 'https://pourandponder.com/resources/brewing-guides', 'mira@pourandponder.com', 'A cold brew guide for your brewing list', 1, 'sent', 91, 68],
  ['pourandponder-2', 'https://pourandponder.com/resources/brewing-guides', 'mira@pourandponder.com', 'Re: A cold brew guide for your brewing list', 2, 'replied', 90, 64],
  ['grindtime-1', 'https://grindtimejournal.com/write-for-us', 'editors@grindtimejournal.com', 'Pitch: what a blade grinder does to a light roast', 1, 'replied', 93, 62],
  ['kettlediaries-1', 'https://thekettlediaries.com/best-coffee-blogs', 'sam@thekettlediaries.com', 'Your best coffee blogs list', 1, 'sent', 89, 28],
  ['kettlediaries-2', 'https://thekettlediaries.com/best-coffee-blogs', 'sam@thekettlediaries.com', 'Re: Your best coffee blogs list', 2, 'replied', 87, 24],
  ['slowmornings-1', 'https://slowmorningsmag.com/coffee-at-home', 'hello@slowmorningsmag.com', 'Thank you for the mention in Coffee at home', 1, 'replied', 93, 20],
  ['brewcraft-1', 'https://brewcrafthub.net/links/equipment', 'owner@brewcrafthub.net', 'A dead link on your equipment page', 1, 'sent', 89, 10],
  ['brewcraft-2', 'https://brewcrafthub.net/links/equipment', 'owner@brewcrafthub.net', 'Re: A dead link on your equipment page', 2, 'draft', 82, -1],
  ['homecafe-1', 'https://homecafeweekly.com/guest-posts', 'pitch@homecafeweekly.com', 'Guest post idea: grind size for espresso, by the gram', 1, 'sent', 92, 16],
  ['homecafe-2', 'https://homecafeweekly.com/guest-posts', 'pitch@homecafeweekly.com', 'Re: Guest post idea', 2, 'sent', 90, 12],
  ['homecafe-3', 'https://homecafeweekly.com/guest-posts', 'pitch@homecafeweekly.com', 'Last note on the espresso piece', 3, 'draft', 80, 3],
  ['greenbean-1', 'https://thegreenbeanreport.org/roasters-we-love', 'tips@thegreenbeanreport.org', 'A small roaster for Roasters we love', 1, 'sent', 90, 7],
  ['greenbean-2', 'https://thegreenbeanreport.org/roasters-we-love', 'tips@thegreenbeanreport.org', 'Re: A small roaster for Roasters we love', 2, 'draft', 61, 2],
  ['dailydrip-3', 'https://dailydripblog.com/resources', 'jo@dailydripblog.com', 'One last note on storing beans', 3, 'sent', 91, 4],
  ['cafeculture-1', 'https://cafeculturemonthly.com/contributors', 'submissions@cafeculturemonthly.com', 'Pitch: why we stopped selling dark roast', 1, 'draft', 92, 0],
  ['coffeecommons-3', 'https://coffeeandcommons.org/press', 'press@coffeeandcommons.org', 'Last follow-up on the origin trip story', 3, 'stopped', 88, 34],
];
for (const [id, prospect, to, subject, step, status, humanScore, sentDaysAgo] of outreach) {
  const file = `pitches/${id}.md`;
  const created = Math.max(sentDaysAgo, 0) + 1;
  put('outreach', daysAgo(created, 12), id, { id, prospect, to, subject, step, status: 'draft', humanScore, sendAfter: date(daysAgo(sentDaysAgo)), file });
  if (status !== 'draft') put('outreach', daysAgo(Math.max(sentDaysAgo, 0), 15), id, { status, ...(status === 'stopped' ? {} : { sentAt: iso(daysAgo(Math.max(sentDaysAgo, 0), 15)) }) });
}

// ---- Backlinks won, checked daily for the last 90 days ---------------------------------------------------------
const links = [
  ['https://pourandponder.com/resources/brewing-guides', '/blog/cold-brew-ratio', 'cold brew ratio guide', 'follow', 41, 'outreach', 60],
  ['https://grindtimejournal.com/blade-grinders-and-light-roasts', '/blog/burr-vs-blade-grinder', 'Northwind Coffee Roasters', 'follow', 38, 'outreach', 55],
  ['https://slowmorningsmag.com/coffee-at-home', '/', 'Northwind', 'follow', 52, 'outreach', 18],
  ['https://thekettlediaries.com/best-coffee-blogs', '/', 'northwind-coffee.com', 'nofollow', 29, 'outreach', 21],
  ['https://brewerscorner.net/t/light-roast-recs/4412', '/shop/ethiopia-guji', 'this Guji', 'ugc', 34, 'found', 80],
  ['https://citycoffeemap.com/roasters/northwind', '/', 'Website', 'follow', 24, 'found', 88],
  ['https://themorninglist.co/gift-guide-2026', '/shop/gift-box', 'Northwind gift box', 'sponsored', 45, 'manual', 40],
  ['https://beanbloggers.net/fresh-beans-guide', '/blog/how-to-store-coffee-beans', 'how to store coffee beans', 'follow', 31, 'found', 75],
  ['https://roastingcollective.org/members', '/', 'Northwind Coffee Roasters', 'follow', 36, 'manual', 85],
];
for (const [url, path, anchor, rel, dr, source, wonDaysAgo] of links) {
  const domain = new URL(url).hostname;
  put('backlinks', daysAgo(wonDaysAgo, 13), url, { url, domain, target: `https://${MINE}${path}`, anchor, rel, status: 'pending', dr, firstSeen: date(daysAgo(wonDaysAgo)), source });
  for (let day = Math.min(wonDaysAgo - 1, 90); day >= 0; day -= 7) {
    let status = 'live';
    let fields = {};
    if (url.includes('beanbloggers') && day <= 13) status = 'lost';
    if (url.includes('thekettlediaries') && day <= 6) {
      status = 'changed';
      fields = { rel: 'nofollow', note: 'Was follow until this week.' };
    }
    put('backlinks', daysAgo(day, 6), url, { status, checkedAt: iso(daysAgo(day, 6)), ...fields });
  }
}
// The kettle diaries link was follow before it changed.
const kettle = logs.get('backlinks').find((line) => line.id.includes('thekettlediaries') && line.fields.rel);
kettle.fields.rel = 'follow';

// ---- Keywords and clusters ---------------------------------------------------------------------------------------
const keywords = [
  ['cold brew ratio', 'Cold brew', 'informational', 6600, 18, 'published', 'cold-brew-ratio', 'high'],
  ['how long to steep cold brew', 'Cold brew', 'informational', 4400, 14, 'planned', 'how-long-to-steep-cold-brew', 'high'],
  ['cold brew vs iced coffee', 'Cold brew', 'informational', 9900, 27, 'new', '', 'medium'],
  ['cold brew concentrate recipe', 'Cold brew', 'informational', 2900, 21, 'new', '', 'medium'],
  ['best beans for cold brew', 'Cold brew', 'commercial', 3600, 33, 'brief', 'best-beans-for-cold-brew', 'high'],
  ['pour over ratio', 'Pour over', 'informational', 5400, 16, 'writing', 'pour-over-ratio', 'high'],
  ['how to make pour over coffee', 'Pour over', 'informational', 12100, 38, 'published', 'how-to-make-pour-over-coffee', 'high'],
  ['chemex vs v60', 'Pour over', 'commercial', 2400, 22, 'planned', 'chemex-vs-v60', 'medium'],
  ['pour over grind size', 'Pour over', 'informational', 1900, 12, 'new', '', 'medium'],
  ['bloom coffee', 'Pour over', 'informational', 1300, 9, 'new', '', 'low'],
  ['espresso grind size', 'Espresso at home', 'informational', 3600, 24, 'writing', 'espresso-grind-size', 'high'],
  ['how to dial in espresso', 'Espresso at home', 'informational', 2900, 29, 'planned', 'how-to-dial-in-espresso', 'high'],
  ['best beans for espresso', 'Espresso at home', 'commercial', 8100, 41, 'new', '', 'high'],
  ['ristretto vs espresso', 'Espresso at home', 'informational', 4400, 19, 'new', '', 'low'],
  ['espresso channeling', 'Espresso at home', 'informational', 880, 11, 'new', '', 'medium'],
  ['light vs dark roast', 'Beans and roasting', 'informational', 6600, 31, 'published', 'light-vs-dark-roast', 'high'],
  ['single origin coffee', 'Beans and roasting', 'informational', 5400, 35, 'published', 'single-origin-coffee', 'medium'],
  ['how to store coffee beans', 'Beans and roasting', 'informational', 8100, 26, 'published', 'how-to-store-coffee-beans', 'high'],
  ['how long do coffee beans last', 'Beans and roasting', 'informational', 9900, 23, 'new', '', 'high'],
  ['washed vs natural coffee', 'Beans and roasting', 'informational', 1600, 13, 'planned', 'washed-vs-natural-coffee', 'medium'],
  ['ethiopian coffee beans', 'Beans and roasting', 'transactional', 2900, 37, 'new', '', 'medium'],
  ['burr vs blade grinder', 'Grinders', 'commercial', 4400, 28, 'published', 'burr-vs-blade-grinder', 'high'],
  ['best coffee grinder under 100', 'Grinders', 'commercial', 3600, 44, 'skipped', '', 'low'],
  ['coffee grind size chart', 'Grinders', 'informational', 14800, 34, 'new', '', 'high'],
  ['hand grinder vs electric', 'Grinders', 'commercial', 1300, 19, 'new', '', 'medium'],
  ['coffee subscription', 'Buying coffee', 'transactional', 22200, 63, 'new', '', 'medium'],
  ['fresh roasted coffee beans online', 'Buying coffee', 'transactional', 1900, 39, 'new', '', 'high'],
  ['coffee gift box', 'Buying coffee', 'transactional', 2400, 32, 'skipped', '', 'low'],
];
const sources = ['autocomplete', 'questions', 'competitor', 'search-console', 'manual'];
keywords.forEach(([term, cluster, intent, volume, difficulty, status, post, priority], index) => {
  const at = daysAgo(120 - index * 3, 10);
  put('keywords', at, term, { term, cluster, intent, volume, difficulty, source: sources[index % sources.length], status: 'new', priority });
  if (status !== 'new') put('keywords', at + 5 * DAY, term, { status, ...(post ? { post } : {}) });
});

// The demo posts' real checks, so their scores match what Check post would say.
const CHECKED = {};
for (const slug of ['cold-brew-ratio', 'pour-over-ratio', 'espresso-grind-size']) {
  const source = DOCUMENTS[`posts/${slug}/post.md`] ?? DOCUMENTS[`posts/${slug}/draft.md`];
  const keyword = frontMatter(source).fields.keyword ?? slug.replace(/-/g, ' ');
  const at = iso(daysAgo(slug === 'cold-brew-ratio' ? 20 : 1, 14));
  const file = DOCUMENTS[`posts/${slug}/post.md`] ? `posts/${slug}/post.md` : `posts/${slug}/draft.md`;
  const seo = checkPost(source, { slug, keyword, length: 'standard', siteDomain: MINE, folder: join(SUITE, 'posts', slug) });
  const human = checkText(source, { kind: 'post', bar: 86 });
  CHECKED[slug] = { seo, human };
  DOCUMENTS[`posts/${slug}/checks/seo.json`] = `${JSON.stringify({ file, checkedAt: at, ...seo }, null, 2)}
`;
  DOCUMENTS[`posts/${slug}/checks/human.json`] = `${JSON.stringify({ file, checkedAt: at, ...human }, null, 2)}
`;
}

// ---- Posts -------------------------------------------------------------------------------------------------------
const posts = [
  ['how-to-make-pour-over-coffee', 'How to make pour over coffee that tastes like the café', 'how to make pour over coffee', 'Pour over', 'published', 150, 1840, 92, 91],
  ['light-vs-dark-roast', 'Light vs dark roast: what actually changes in the cup', 'light vs dark roast', 'Beans and roasting', 'published', 118, 1620, 88, 89],
  ['how-to-store-coffee-beans', 'How to store coffee beans (and the one container we stopped using)', 'how to store coffee beans', 'Beans and roasting', 'published', 96, 1390, 90, 89],
  ['burr-vs-blade-grinder', 'Burr vs blade grinder: we ground the same beans both ways', 'burr vs blade grinder', 'Grinders', 'published', 72, 1710, 86, 90],
  ['single-origin-coffee', 'Single origin coffee, explained without the jargon', 'single origin coffee', 'Beans and roasting', 'published', 44, 1480, 84, 87],
  ['cold-brew-ratio', 'The cold brew ratio we use for every batch', 'cold brew ratio', 'Cold brew', 'published', 19, 1560, 94, 88],
  ['pour-over-ratio', 'Pour over ratio: a starting point and how to adjust it', 'pour over ratio', 'Pour over', 'review', null, 1510, 91, 83],
  ['espresso-grind-size', 'Espresso grind size, in grams and seconds', 'espresso grind size', 'Espresso at home', 'editing', null, 1270, 74, 69],
  ['best-beans-for-cold-brew', 'The best beans for cold brew (from a roaster who drinks it daily)', 'best beans for cold brew', 'Cold brew', 'brief', null, null, null, null],
  ['how-long-to-steep-cold-brew', 'How long to steep cold brew', 'how long to steep cold brew', 'Cold brew', 'planned', null, null, null, null],
  ['chemex-vs-v60', 'Chemex vs V60: which one suits how you brew', 'chemex vs v60', 'Pour over', 'planned', null, null, null, null],
  ['how-to-dial-in-espresso', 'How to dial in espresso in five shots', 'how to dial in espresso', 'Espresso at home', 'planned', null, null, null, null],
  ['washed-vs-natural-coffee', 'Washed vs natural coffee: taste the process', 'washed vs natural coffee', 'Beans and roasting', 'planned', null, null, null, null],
];
const planned = { 'best-beans-for-cold-brew': 3, 'how-long-to-steep-cold-brew': 5, 'chemex-vs-v60': 8, 'how-to-dial-in-espresso': 10, 'washed-vs-natural-coffee': 15, 'pour-over-ratio': 1, 'espresso-grind-size': 2 };
for (const [slug, title, keyword, cluster, status, publishedDaysAgo, listedWords, listedSeo, listedHuman] of posts) {
  const words = CHECKED[slug]?.seo.stats.words ?? listedWords;
  const seoScore = CHECKED[slug]?.seo.score ?? listedSeo;
  const humanScore = CHECKED[slug]?.human.score ?? listedHuman;
  const start = publishedDaysAgo === null ? 20 : publishedDaysAgo + 14;
  put('posts', daysAgo(start, 9), slug, { slug, title, keyword, cluster, status: 'planned', target: 'wordpress', planned: date(publishedDaysAgo === null ? END + (planned[slug] ?? 7) * DAY : daysAgo(publishedDaysAgo)) });
  if (status === 'planned') continue;
  put('posts', daysAgo(start - 2, 11), slug, { status: 'brief' });
  if (status === 'brief') continue;
  put('posts', daysAgo(start - 4, 11), slug, { status: 'drafting', words });
  put('posts', daysAgo(start - 6, 11), slug, { status: 'editing', seoScore: seoScore - 9, humanScore: humanScore - 12 });
  if (status === 'editing') {
    put('posts', daysAgo(1, 11), slug, { seoScore, humanScore });
    continue;
  }
  put('posts', daysAgo(Math.max(0, start - 8), 15), slug, { status: 'review', seoScore, humanScore });
  if (status === 'review') continue;
  put('posts', daysAgo(publishedDaysAgo, 10), slug, { status: 'published', publishedAt: iso(daysAgo(publishedDaysAgo, 10)), url: `https://${MINE}/blog/${slug}` });
}

// ---- Rankings: weekly for 12 weeks, from Search Console ----------------------------------------------------------
const ranks = [
  ['how to make pour over coffee', 'how-to-make-pour-over-coffee', 38, 9, 412],
  ['light vs dark roast', 'light-vs-dark-roast', 31, 6, 388],
  ['how to store coffee beans', 'how-to-store-coffee-beans', 27, 4, 517],
  ['burr vs blade grinder', 'burr-vs-blade-grinder', 44, 12, 96],
  ['single origin coffee', 'single-origin-coffee', 61, 23, 31],
  ['cold brew ratio', 'cold-brew-ratio', 52, 7, 204],
  ['northwind coffee', '', 2, 1, 940],
  ['fresh roasted coffee beans online', '', 48, 29, 12],
  ['ethiopia guji coffee', 'shop/ethiopia-guji', 19, 8, 66],
  ['coffee gift box', 'shop/gift-box', 35, 18, 41],
  ['pour over ratio', '', null, 64, 0],
  ['how long do coffee beans last', 'how-to-store-coffee-beans', 72, 15, 58],
];
for (const [keyword, path, from, to, clicks] of ranks) {
  let best = null;
  let previous = null;
  for (let week = 12; week >= 0; week -= 1) {
    const share = (12 - week) / 12;
    const raw = from === null ? (week <= 1 ? to : null) : Math.round(from + (to - from) * share + Math.sin(week * 2.1) * (week === 0 ? 0 : 2));
    if (raw === null) continue;
    const position = Math.max(1, raw);
    best = best === null ? position : Math.min(best, position);
    put('rankings', daysAgo(week * 7, 8), keyword, { keyword, position, previous, best, url: `https://${MINE}/${path ? (path.startsWith('shop') ? path : `blog/${path}`) : ''}`, clicks: Math.round(clicks * (0.35 + 0.65 * share)), source: 'search-console', checkedAt: iso(daysAgo(week * 7, 8)) });
    previous = position;
  }
}

// ---- Site audits and issues -------------------------------------------------------------------------------------
const audits = [[150, 61, 14, 31, 46, 71], [120, 64, 11, 27, 41, 75], [90, 70, 8, 22, 39, 80], [60, 74, 6, 19, 35, 83], [30, 77, 5, 15, 30, 86], [3, 81, 4, 12, 27, 88]];
for (const [ago, pages, errors, warnings, notices, score] of audits) {
  const id = date(daysAgo(ago));
  put('audits', daysAgo(ago, 6), id, { id, pages, errors, warnings, notices, score, finishedAt: iso(daysAgo(ago, 6)), report: `audits/${id}.md` });
}
const issues = [
  ['broken-internal-link', 'error', '/blog/single-origin-coffee', 'Links to /shop/colombia-huila, which answers 404.', 'open', 30],
  ['broken-internal-link', 'error', '/shop', 'Links to /shop/decaf-swiss-water, which answers 404.', 'open', 3],
  ['broken-external-link', 'error', '/blog/how-to-make-pour-over-coffee', 'Links to an old kettle review that answers 410.', 'open', 60],
  ['missing-title', 'error', '/shop/gift-box?variant=large', 'The page has no title.', 'open', 3],
  ['redirect-chain', 'warning', '/blog/cold-brew', 'Three redirects before the final page: /blog/cold-brew → /blog/cold-brew-guide → /blog/cold-brew-ratio.', 'open', 30],
  ['title-too-long', 'warning', '/shop/ethiopia-guji', 'The title is 74 characters; search results cut it at about 60.', 'open', 90],
  ['meta-description-missing', 'warning', '/about', 'No meta description: search engines will pick text from the page.', 'open', 120],
  ['meta-description-missing', 'warning', '/wholesale', 'No meta description: search engines will pick text from the page.', 'open', 120],
  ['duplicate-title', 'warning', '/shop?page=2', 'Same title as /shop.', 'open', 60],
  ['multiple-h1', 'warning', '/', 'The page has two H1 headings.', 'open', 150],
  ['images-missing-alt', 'warning', '/blog/burr-vs-blade-grinder', '3 of 9 images have no alt text.', 'open', 72],
  ['thin-content', 'warning', '/brewing', 'Only 140 words of text.', 'open', 150],
  ['canonical-mismatch', 'notice', '/shop/gift-box?variant=large', 'The canonical points to /shop/gift-box.', 'open', 3],
  ['not-in-sitemap', 'notice', '/blog/single-origin-coffee', 'An indexable page that the sitemap leaves out.', 'open', 44],
  ['not-in-sitemap', 'notice', '/wholesale', 'An indexable page that the sitemap leaves out.', 'open', 90],
  ['slow-response', 'notice', '/shop', 'The server took 1.9 s to answer.', 'open', 30],
  ['missing-title', 'error', '/blog/tag/cold-brew', 'The page had no title.', 'fixed', 150],
  ['broken-internal-link', 'error', '/brewing', 'Linked to /guides/aeropress (404).', 'fixed', 120],
  ['meta-description-missing', 'warning', '/blog/light-vs-dark-roast', 'Had no meta description.', 'fixed', 118],
  ['noindex-in-sitemap', 'warning', '/thank-you', 'In the sitemap but marked noindex.', 'ignored', 90],
];
for (const [check, severity, path, detail, status, since] of issues) {
  const url = `https://${MINE}${path}`;
  const id = `${check}|${url}`;
  put('issues', daysAgo(since, 6), id, { id, check, severity, url, detail, status: 'open', firstSeen: date(daysAgo(since)), lastSeen: date(daysAgo(since)) });
  put('issues', daysAgo(3, 6), id, status === 'open' ? { lastSeen: date(daysAgo(3)) } : { status }, status === 'open' ? 'script' : 'dashboard');
}

// ---- The browser checks: live results and screenshots ---------------------------------------------------------------
const results = [
  ['cold brew ratio', 3, 27, 'kettleandcrema.com', '/blog/cold-brew-ratio', ['What is the best ratio for cold brew?', 'Is cold brew 1:4 or 1:8?', 'How long should cold brew steep?', 'Can you use regular coffee for cold brew?'], ['1. kettleandcrema.com · Cold brew ratio: the only guide you need · https://kettleandcrema.com/blog/cold-brew-ratio', '2. morningpour.co · How much coffee for cold brew? · https://morningpour.co/cold-brew-coffee-ratio', '3. northwind-coffee.com · The cold brew ratio we use for every batch · https://northwind-coffee.com/blog/cold-brew-ratio', '4. reddit.com · What ratio do you use for cold brew? · https://www.reddit.com/r/coldbrew/', '5. brewlab-supply.com · Cold brew guide · https://brewlab-supply.com/guides/cold-brew'], 'Videos, People also ask'],
  ['pour over ratio', null, 29, '', '', ['What is the golden ratio for pour over?', 'How many grams of coffee for 500 ml?', 'Is 1:15 or 1:17 better?'], ['1. brewlab-supply.com · The pour over ratio cheat sheet · https://brewlab-supply.com/pour-over-ratio', '2. morningpour.co · Pour over coffee ratio, explained · https://morningpour.co/pour-over-ratio', '3. kettleandcrema.com · Pour over, step by step · https://kettleandcrema.com/blog/pour-over'], 'AI overview (cites brewlab-supply.com, morningpour.co), People also ask'],
];
for (const [keyword, position, day, snippet, path, questions, top, features] of results) {
  const slug = keyword.replaceAll(' ', '-');
  const screenshot = `reports/captures/2026-11-${day}-results-${slug}.svg`;
  const searchUrl = `https://www.google.com/search?q=${keyword.replaceAll(' ', '+')}&hl=en&gl=GB`;
  const at = Date.parse(`2026-11-${day}T10:12:00Z`);
  put('results', at, keyword, { keyword, position, page: position === null ? '' : `https://${MINE}/blog/${slug}`, snippet: snippet ? `https://${snippet}${path}` : '', questions: questions.join('\n'), top: top.join('\n'), features, searchUrl, screenshot, checkedAt: iso(at) }, 'agent');
  put('captures', at, screenshot, { file: screenshot, url: searchUrl, kind: 'results', subject: keyword, takenAt: iso(at), note: position === null ? 'Not on page one.' : `You're at ${position}.` }, 'agent');
}
const pages = [
  ['reports/captures/2026-11-30-site-northwind-coffee-com-brewing.svg', `https://${MINE}/brewing`, 'site', 'Brewing guides', 'reports/pages/northwind-coffee-com-brewing.md', 'Shows about 620 words once loaded: the crawl saw 140 (the cards come from JavaScript).', 9],
  ['reports/captures/2026-11-30-site-northwind-coffee-com.svg', `https://${MINE}/`, 'site', 'Northwind Coffee Roasters home page', 'reports/pages/northwind-coffee-com.md', 'Two H1 headings, as the crawl found.', 10],
  ['reports/captures/2026-11-30-competitor-kettleandcrema-com-blog-cold-brew-ratio.svg', 'https://kettleandcrema.com/blog/cold-brew-ratio', 'competitor', 'Cold brew ratio: the only guide you need', 'reports/pages/kettleandcrema-com-blog-cold-brew-ratio.md', 'About 2,300 words, a calculator and an FAQ; holds the featured snippet.', 11],
];
for (const [file, url, kind, subject, report, note, hour] of pages) {
  const at = Date.parse(`2026-11-30T${String(hour).padStart(2, '0')}:00:00Z`);
  put('captures', at, file, { file, url, kind, subject, report, takenAt: iso(at), note }, 'agent');
}

// ---- Write ---------------------------------------------------------------------------------------------------------
rmSync(join(SUITE, 'data'), { recursive: true, force: true });
for (const [collection, lines] of logs) {
  const dir = join(SUITE, 'data', collection);
  mkdirSync(dir, { recursive: true });
  lines.sort((a, b) => a.at - b.at);
  writeFileSync(join(dir, `edits-${date(END)}.jsonl`), lines.map((line) => JSON.stringify(line)).join('\n') + '\n');
}
for (const [path, text] of Object.entries({ ...DOCUMENTS, ...CAPTURES })) {
  const file = join(SUITE, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
}
console.log(`Demo data: ${[...logs].map(([name, lines]) => `${name} ${lines.length}`).join(', ')}; ${Object.keys(DOCUMENTS).length} documents.`);
