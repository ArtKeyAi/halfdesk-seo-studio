import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { DOCUMENTS } from '../tools/demo-docs.mjs';
import { runAsync, runScript, scratchSuite } from './helpers.mjs';
import { smtpSink } from './smtp-sink.mjs';

/** The demo post with a local cover image, as the SEO editor leaves it. */
const WITH_COVER = DOCUMENTS['posts/cold-brew-ratio/post.md'].replace('slug: cold-brew-ratio\n', 'slug: cold-brew-ratio\nimage: images/cold-brew-jar.jpg\nimage_alt: A jar of cold brew steeping on a kitchen counter\n');

const SITE = 'northwind-coffee.com';
const domains = [{ id: SITE, domain: SITE, role: 'mine' }];
const page = (body, head = '<title>A page about coffee and how to brew it</title><meta name="description" content="A page.">') => `<!doctype html><html lang="en"><head>${head}<meta name="viewport" content="width=device-width"></head><body>${body}</body></html>`;

test('check-links: live, changed, lost and unreachable', () => {
  const dir = scratchSuite();
  const backlinks = [
    { id: 'https://a.example-blog.com/list', url: 'https://a.example-blog.com/list', target: `https://${SITE}/blog/cold-brew-ratio`, anchor: 'cold brew ratio', rel: 'follow', status: 'live' },
    { id: 'https://b.example-blog.com/post', url: 'https://b.example-blog.com/post', target: `https://${SITE}/`, anchor: 'Northwind', rel: 'follow', status: 'live' },
    { id: 'https://c.example-blog.com/gone', url: 'https://c.example-blog.com/gone', target: `https://${SITE}/`, status: 'live' },
    { id: 'https://d.example-blog.com/removed', url: 'https://d.example-blog.com/removed', target: `https://${SITE}/`, status: 'live' },
    { id: 'https://e.example-blog.com/down', url: 'https://e.example-blog.com/down', target: `https://${SITE}/`, status: 'live' },
    { id: 'https://f.example-blog.com/new', url: 'https://f.example-blog.com/new', target: `https://${SITE}/shop`, status: 'pending' },
  ];
  const fixtures = [
    { match: 'a.example-blog.com', status: 200, body: page(`<p>Read the <a href="https://www.${SITE}/blog/cold-brew-ratio">cold brew ratio</a> guide.</p>`) },
    { match: 'b.example-blog.com', status: 200, body: page(`<p><a rel="nofollow ugc" href="https://${SITE}/">Northwind</a></p>`) },
    { match: 'c.example-blog.com', status: 404, body: 'Not found' },
    { match: 'd.example-blog.com', status: 200, body: page('<p>No links here any more.</p>') },
    { match: 'e.example-blog.com', status: 503, body: 'Down' },
    { match: 'f.example-blog.com', status: 200, body: page(`<a href="https://${SITE}/shop" rel="sponsored">Shop</a>`) },
  ];
  const run = runScript(dir, 'check-links', [], { records: { backlinks, domains }, fixtures });
  assert.equal(run.code, 0, run.stderr);
  const by = (part) => run.changes.find((change) => change.id.includes(part)).fields;
  assert.equal(by('a.example').status, 'live');
  assert.equal(by('b.example').status, 'changed');
  assert.equal(by('b.example').rel, 'ugc');
  assert.match(by('b.example').note, /link type follow → ugc/);
  assert.equal(by('c.example').status, 'lost');
  assert.equal(by('d.example').status, 'lost');
  assert.equal(by('e.example').status, undefined, 'an unreachable page keeps its status');
  assert.equal(by('f.example').status, 'live');
  assert.equal(by('f.example').rel, 'sponsored');
  assert.match(run.result, /6 links checked: 2 live, 1 changed, 2 lost, 1 couldn't be reached/);
});

test('audit-site: crawls the site, finds the issues, writes the audit and its report', () => {
  const dir = scratchSuite();
  const fixtures = [
    { match: `https://${SITE}/robots.txt`, status: 200, body: `User-agent: *\nDisallow: /cart\nSitemap: https://${SITE}/sitemap.xml\n` },
    { match: `https://${SITE}/sitemap.xml`, status: 200, body: `<?xml version="1.0"?><urlset><url><loc>https://${SITE}/</loc></url><url><loc>https://${SITE}/blog/one</loc></url></urlset>` },
    { match: `https://${SITE}/blog/one`, status: 200, body: page('<h1>One</h1><p>Short.</p><a href="/blog/missing">x</a><a href="/old">old</a><a href="/cart">cart</a><img src="/a.jpg">', '<title>One</title>') },
    { match: `https://${SITE}/blog/missing`, status: 404, body: 'Not found' },
    { match: `https://${SITE}/older`, status: 301, headers: { location: `https://${SITE}/about` } },
    { match: `https://${SITE}/old`, status: 301, headers: { location: `https://${SITE}/older` } },
    { match: `https://${SITE}/about`, status: 200, body: page(`<h1>About</h1><h1>Us</h1><p>${'word '.repeat(250)}</p>`, '<title>About Northwind Coffee Roasters, a small roastery</title>') },
    { match: `https://${SITE}/cart`, status: 200, body: page('<h1>Cart</h1>') },
    { match: `https://${SITE}/`, status: 200, body: page(`<h1>Home</h1><a href="/blog/one">One</a><a href="https://gone.example-out.com/x">out</a>`, '<title>Northwind Coffee Roasters: fresh specialty coffee</title><meta name="description" content="Fresh coffee.">') },
    { match: 'gone.example-out.com', status: 404, body: '' },
  ];
  const run = runScript(dir, 'audit-site', ['50'], { records: { domains, issues: [{ id: `missing-title|https://${SITE}/x`, status: 'open', url: `https://${SITE}/x` }] }, fixtures });
  assert.equal(run.code, 0, run.stderr);
  const checks = run.changes.filter((change) => change.collection === 'issues' && change.fields.check).map((change) => change.fields.check);
  for (const check of ['broken-internal-link', 'redirect-chain', 'title-too-short', 'thin-content', 'images-missing-alt', 'multiple-h1', 'broken-external-link', 'not-in-sitemap']) assert.ok(checks.includes(check), `finds ${check} (found ${checks.join(', ')})`);
  assert.ok(!run.requests.some((request) => request.url.endsWith('/cart')), 'robots.txt Disallow is respected');
  assert.equal(run.changes.find((change) => change.id === `missing-title|https://${SITE}/x`).fields.status, 'fixed');
  const audit = run.changes.find((change) => change.collection === 'audits');
  assert.ok(audit.fields.score > 0 && audit.fields.score < 100);
  assert.ok(existsSync(join(dir, audit.fields.report)));
  assert.match(readFileSync(join(dir, audit.fields.report), 'utf8'), /## Errors/);
  assert.equal(audit.fields.errors, run.changes.filter((change) => change.collection === 'issues' && change.fields.severity === 'error').length, 'every error the score counts is written as an issue');
});

// The Mac test (2026-12-14): a 93-page crawl showed Health score 0 with no issues listed, because the app refused every
// issue row (an undeclared `fix` field) while the score counted them. A clean site scores 100.
test('audit-site: a clean site scores 100 and writes no issues', () => {
  const dir = scratchSuite();
  const head = (title, description) => `<title>${title}</title><meta name="description" content="${description}">`;
  const words = (topic) => `<p>${`${topic} notes from the roastery. `.repeat(60)}</p>`;
  const fixtures = [
    { match: `https://${SITE}/robots.txt`, status: 200, body: `User-agent: *\nSitemap: https://${SITE}/sitemap.xml\n` },
    { match: `https://${SITE}/sitemap.xml`, status: 200, body: `<?xml version="1.0"?><urlset><url><loc>https://${SITE}/</loc></url><url><loc>https://${SITE}/about</loc></url><url><loc>https://${SITE}/blog/one</loc></url></urlset>` },
    { match: `https://${SITE}/about`, status: 200, body: page(`<h1>About</h1>${words('About')}`, head('About Northwind Coffee Roasters', 'Who roasts the coffee.')) },
    { match: `https://${SITE}/blog/one`, status: 200, body: page(`<h1>Cold brew</h1>${words('Cold brew')}<a href="/about">About</a>`, head('How to make cold brew at home', 'A cold brew guide.')) },
    { match: `https://${SITE}/`, status: 200, body: page(`<h1>Home</h1><a href="/about">About</a><a href="/blog/one">Cold brew</a><script type="application/ld+json">{"@type":"Organization"}</script>`, head('Northwind Coffee Roasters: fresh coffee', 'Fresh specialty coffee.')) },
  ];
  const run = runScript(dir, 'audit-site', ['50'], { records: { domains }, fixtures });
  assert.equal(run.code, 0, run.stderr);
  assert.deepEqual(run.changes.filter((change) => change.collection === 'issues'), []);
  const audit = run.changes.find((change) => change.collection === 'audits');
  assert.deepEqual([audit.fields.pages, audit.fields.errors, audit.fields.warnings, audit.fields.notices, audit.fields.score], [3, 0, 0, 0, 100]);
  assert.match(run.result, /^3 pages crawled\. Health score 100: 0 errors, 0 warnings, 0 notices\./);
});

test('keyword-ideas: adds new autocomplete ideas, skips known ones, tags questions', () => {
  const dir = scratchSuite();
  const fixtures = [
    { match: 'suggestqueries.google.com', status: 200, body: ['cold brew', ['cold brew ratio', 'how to make cold brew', 'cold brew']] },
    { match: 'duckduckgo.com/ac', status: 200, body: [{ phrase: 'cold brew vs iced coffee' }, { phrase: 'best cold brew maker' }] },
  ];
  const run = runScript(dir, 'keyword-ideas', ['cold brew'], { records: { keywords: [{ id: 'cold brew ratio', term: 'cold brew ratio' }] }, fixtures });
  assert.equal(run.code, 0, run.stderr);
  const terms = Object.fromEntries(run.changes.map((change) => [change.id, change.fields]));
  assert.equal(terms['cold brew ratio'], undefined);
  assert.equal(terms['how to make cold brew'].source, 'questions');
  assert.equal(terms['best cold brew maker'].intent, 'commercial');
  assert.ok(run.requests.length <= 30);
});

test('find-contacts: prefers an address on the site, reads the author, qualifies the prospect', () => {
  const dir = scratchSuite();
  const url = 'https://pourandponder.example-site.com/resources';
  const fixtures = [
    { match: '/resources', status: 200, body: page('<a href="/contact">Contact us</a><p>Ads: ads@adnetwork.example-ads.com</p>', '<title>Resources</title><meta name="author" content="Mira Holt">') },
    { match: '/contact', status: 200, body: page('<p>Write to mira [at] pourandponder.example-site [dot] com or <a href="mailto:hello@pourandponder.example-site.com">hello</a></p>') },
    { match: '/about', status: 404, body: '' },
    { match: '/write-for-us', status: 404, body: '' },
    { match: '/contact-us', status: 404, body: '' },
  ];
  const run = runScript(dir, 'find-contacts', [url], { records: { prospects: [{ id: url, url, status: 'found' }] }, fixtures });
  assert.equal(run.code, 0, run.stderr);
  const fields = run.changes[0].fields;
  assert.equal(fields.contact, 'mira@pourandponder.example-site.com');
  assert.equal(fields.contactName, 'Mira Holt');
  assert.equal(fields.status, 'qualified');
});

test('check-post scores the demo post, writes both checks and the scores', () => {
  const dir = scratchSuite({ 'posts/cold-brew-ratio/post.md': DOCUMENTS['posts/cold-brew-ratio/post.md'], 'preferences.md': '---\nhumanBar: 75\npostLength: short\n---\n' });
  const run = runScript(dir, 'check-post', ['cold-brew-ratio'], { records: { posts: [{ id: 'cold-brew-ratio', slug: 'cold-brew-ratio', keyword: 'cold brew ratio' }], domains } });
  assert.equal(run.code, 0, run.stderr);
  const seo = JSON.parse(readFileSync(join(dir, 'posts/cold-brew-ratio/checks/seo.json'), 'utf8'));
  const human = JSON.parse(readFileSync(join(dir, 'posts/cold-brew-ratio/checks/human.json'), 'utf8'));
  assert.ok(human.score >= 85, `the demo post reads human (${human.score})`);
  assert.ok(seo.checks.some((check) => check.id === 'images' || check.id === 'alt-text'));
  assert.equal(run.changes[0].fields.humanScore, human.score);
  assert.match(run.result, /^SEO \d+, reads human \d+\./);
});

test('check-text treats pitches as emails and catches a template pitch', () => {
  const dir = scratchSuite({ 'pitches/greenbean-2.md': DOCUMENTS['pitches/greenbean-2.md'], 'pitches/cafeculture-1.md': DOCUMENTS['pitches/cafeculture-1.md'] });
  const bad = runScript(dir, 'check-text', ['pitches/greenbean-2.md']);
  assert.equal(bad.code, 0, bad.stderr);
  assert.match(bad.result, /under the bar/);
  const good = runScript(dir, 'check-text', ['pitches/cafeculture-1.md']);
  assert.match(good.result, /passes/);
  const outside = runScript(dir, 'check-text', ['../secret.md']);
  assert.equal(outside.code, 1);
});

test('publish-post refuses a post under the bar and publishes a good one to the folder', () => {
  const publishDir = mkdtempSync(join(tmpdir(), 'seo-publish-'));
  const sloppy = `---\ntitle: The ultimate guide to cold brew coffee at home\ndescription: In today's fast-paced world, cold brew is a game-changer that will elevate your mornings and unlock flavour.\nslug: sloppy\n---\n\n# The ultimate guide to cold brew coffee at home\n\nIn today's fast-paced world, cold brew is a game-changer. Let's delve into the rich tapestry of flavours. It's not just coffee — it's a journey. In conclusion, cold brew is a testament to craft.\n`;
  const dir = scratchSuite({ 'posts/cold-brew-ratio/post.md': WITH_COVER, 'posts/sloppy/post.md': sloppy, 'posts/cold-brew-ratio/images/cold-brew-jar.jpg': 'jpg-bytes' });
  const env = { PUBLISH_DIR: publishDir };
  const refused = runScript(dir, 'publish-post', ['sloppy'], { records: { posts: [{ id: 'sloppy', slug: 'sloppy' }], domains }, env });
  assert.equal(refused.code, 1);
  assert.match(refused.stderr, /Not published: it reads human/);
  assert.equal(refused.changes.length, 0);
  const posts = [{ id: 'cold-brew-ratio', slug: 'cold-brew-ratio', keyword: 'cold brew ratio', target: 'folder' }];
  const keywords = [{ id: 'cold brew ratio', term: 'cold brew ratio', post: 'cold-brew-ratio', status: 'writing' }];
  const run = runScript(dir, 'publish-post', ['cold-brew-ratio'], { records: { posts, keywords, domains }, env });
  assert.equal(run.code, 0, run.stderr);
  const written = readFileSync(join(publishDir, 'cold-brew-ratio.md'), 'utf8');
  assert.match(written, /^---\n/);
  assert.match(written, /image: images\/cold-brew-ratio\/cold-brew-jar\.jpg/);
  assert.ok(existsSync(join(publishDir, 'images', 'cold-brew-ratio', 'cold-brew-jar.jpg')));
  assert.equal(run.changes.find((change) => change.collection === 'posts').fields.status, 'published');
  assert.equal(run.changes.find((change) => change.collection === 'keywords').fields.status, 'published');
});

test('publish-post to WordPress uploads the cover, then creates the post (recorded responses)', () => {
  const dir = scratchSuite({ 'posts/cold-brew-ratio/post.md': WITH_COVER, 'posts/cold-brew-ratio/images/cold-brew-jar.jpg': 'jpg-bytes' });
  const fixtures = [
    { match: '/wp-json/wp/v2/media', method: 'POST', status: 201, body: { id: 41, source_url: 'https://blog.example-wp.com/wp-content/uploads/cold-brew-jar.jpg' } },
    { match: '/wp-json/wp/v2/posts?slug=', method: 'GET', status: 200, body: [] },
    { match: '/wp-json/wp/v2/posts', method: 'POST', status: 201, body: { id: 77, link: 'https://blog.example-wp.com/cold-brew-ratio/' } },
  ];
  const env = { WORDPRESS_URL: 'https://blog.example-wp.com', WORDPRESS_USER: 'sam', WORDPRESS_APP_PASSWORD: 'abcd efgh ijkl mnop' };
  const run = runScript(dir, 'publish-post', ['cold-brew-ratio'], { records: { posts: [{ id: 'cold-brew-ratio', slug: 'cold-brew-ratio', keyword: 'cold brew ratio', target: 'wordpress' }], domains }, env, fixtures });
  assert.equal(run.code, 0, run.stderr);
  assert.deepEqual(run.requests.map((request) => request.method), ['POST', 'GET', 'POST']);
  assert.equal(run.changes.find((change) => change.collection === 'posts').fields.url, 'https://blog.example-wp.com/cold-brew-ratio/');
});

test('send-email sends through SMTP, marks it sent and refuses a template email', async () => {
  const sink = await smtpSink(9613);
  try {
    const dir = scratchSuite({ 'pitches/cafeculture-1.md': DOCUMENTS['pitches/cafeculture-1.md'], 'pitches/greenbean-2.md': DOCUMENTS['pitches/greenbean-2.md'] });
    const prospect = 'https://cafeculturemonthly.example-mag.com/contributors';
    const records = {
      outreach: [
        { id: 'cafeculture-1', prospect, step: 1, status: 'draft', file: 'pitches/cafeculture-1.md' },
        { id: 'cafeculture-2', prospect, step: 2, status: 'draft', sendAfter: '2026-12-05' },
        { id: 'greenbean-2', prospect: 'https://g.example.org', step: 2, status: 'draft', file: 'pitches/greenbean-2.md' },
      ],
      prospects: [{ id: prospect, url: prospect, status: 'qualified', contact: 'submissions@cafeculturemonthly.example-mag.com' }],
    };
    const env = { SMTP_HOST: '127.0.0.1', SMTP_PORT: '9613', SMTP_USER: 'sam', SMTP_PASSWORD: 'not-a-real-password', EMAIL_FROM: 'Sam <sam@northwind-coffee.example>', SEO_STUDIO_ALLOW_LOCAL: '1' };
    const sent = await runAsync(dir, 'send-email', ['cafeculture-1'], { records, env });
    assert.equal(sent.code, 0, sent.stderr);
    assert.equal(sink.messages.length, 1);
    assert.match(sink.messages[0].body, /why we stopped selling dark roast/i);
    const email = sent.changes.find((change) => change.collection === 'outreach');
    assert.equal(email.fields.status, 'sent');
    const p = sent.changes.find((change) => change.collection === 'prospects').fields;
    assert.equal(p.status, 'contacted');
    assert.equal(p.nextFollowUp, '2026-12-05');
    const refused = await runAsync(dir, 'send-email', ['greenbean-2'], { records, env });
    assert.equal(refused.code, 1);
    assert.match(refused.stderr, /Not sent: it reads human/);
    assert.equal(sink.messages.length, 1);
    // An approval names the address it approved: an email that goes elsewhere now isn't sent.
    const moved = await runAsync(dir, 'send-email', ['cafeculture-2', 'someone@else.example', ''], { records: { ...records, outreach: [{ ...records.outreach[0], id: 'cafeculture-2', status: 'draft' }] }, env });
    assert.equal(moved.code, 1);
    assert.match(moved.stderr, /Not sent: the email now goes to \S+@\S+, not someone@else\.example as approved/);
    assert.equal(sink.messages.length, 1);
  } finally {
    await sink.close();
  }
});

mkdirSync(join(tmpdir(), 'seo-studio-tests'), { recursive: true });

test('check-text applies the words in brand/voice.md', () => {
  const voice = '# How we write\n\n## Words we never use\n\n- artisanal\n- craft\n';
  const dir = scratchSuite({ 'brand/voice.md': voice, 'pitches/.check-text.md': 'Hi Sam,\n\nWe roast artisanal coffee in Leeds and wrote up our grind tests last week.\n\nMaya\n' });
  const run = runScript(dir, 'check-text', ['pitches/.check-text.md']);
  assert.equal(run.code, 0, run.stderr);
  const output = JSON.parse(run.stdout.slice(0, run.stdout.indexOf('\nRESULT:')));
  assert.ok(output.findings.some((finding) => finding.rule === 'banned-word' && /artisanal/i.test(finding.text)), run.stdout);
  assert.match(run.result, /word you never use/);
});

test('unreachable pages: check-links keeps the status and says why, audit-site says it once (no "..")', () => {
  const dir = scratchSuite();
  const backlinks = [{ id: 'https://down.example-blog.com/x', url: 'https://down.example-blog.com/x', status: 'pending' }];
  const links = runScript(dir, 'check-links', [], { records: { backlinks, domains }, fixtures: [{ match: 'nothing-matches', status: 200, body: '' }] });
  assert.equal(links.code, 0, links.stderr);
  const note = links.changes[0].fields.note;
  assert.match(note, /^Couldn't check: /);
  assert.doesNotMatch(note, /\.\.$/);
  assert.equal(links.changes[0].fields.status, undefined);
  const audit = runScript(dir, 'audit-site', ['5'], { records: { domains: [{ id: 'gone.example', domain: 'gone.example', role: 'mine' }] }, fixtures: [{ match: 'nothing-matches', status: 200, body: '' }] });
  assert.equal(audit.code, 1);
  assert.match(audit.stderr, /Couldn't reach gone\.example: .+[^.]\. Check your site's address in Settings\./);
});
