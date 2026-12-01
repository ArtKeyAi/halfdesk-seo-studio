// Read competitor's pages: `node scripts/competitor-pages.mjs <domain>`. Lists a competitor's pages from its sitemap
// (robots.txt's sitemaps, else /sitemap.xml), keeps the content pages (blog, guides, learn, recipes…) and reads the
// title of up to 80 of them. Writes reports/gaps/<domain>.json for Find content gaps to compare with your keywords.
import { mkdirSync, writeFileSync } from 'node:fs';
import { parsePage } from '../lib/html.mjs';
import { pool, request } from '../lib/http.mjs';
import { domainOf, fail, finish, plural, slugify } from '../lib/records.mjs';
import { parseRobots, sitemapUrls } from '../lib/sitemap.mjs';

const domain = domainOf(process.argv[2]);
if (!domain) fail('Give the competitor\'s domain, such as example.com.');
let sitemaps = [`https://${domain}/sitemap.xml`, `https://${domain}/sitemap_index.xml`];
try {
  const robots = await request(`https://${domain}/robots.txt`, { timeout: 15_000 });
  if (robots.status === 200) {
    const listed = parseRobots(robots.text).sitemaps;
    if (listed.length > 0) sitemaps = listed;
  }
} catch {
  // the usual paths
}
const { pages } = await sitemapUrls(sitemaps, 5000);
if (pages.length === 0) fail(`No sitemap found for ${domain}, so its pages can't be listed this way.`);
const CONTENT = /\/(blog|guides?|learn|articles?|news|recipes?|resources|how-to|tips|journal|stories|academy)\//i;
const content = pages.filter((url) => CONTENT.test(new URL(url).pathname));
const sample = (content.length > 0 ? content : pages).slice(0, 80);
const read = await pool(sample, 4, async (url) => {
  try {
    const response = await request(url, { timeout: 15_000 });
    return { url, title: response.status === 200 ? parsePage(response.text, response.url).title : '' };
  } catch {
    return { url, title: '' };
  }
});
mkdirSync('reports/gaps', { recursive: true });
const file = `reports/gaps/${slugify(domain)}.json`;
writeFileSync(file, `${JSON.stringify({ domain, pages: pages.length, content: content.length, sample: read }, null, 2)}\n`);
finish(`${plural(pages.length, 'page', 'pages')} on ${domain}, ${content.length} of them content; ${read.filter((page) => page.title).length} titles read into ${file}.`);
