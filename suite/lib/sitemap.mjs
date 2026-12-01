// robots.txt and sitemaps: the rules for `*`, the sitemaps robots.txt lists, and every page URL in a sitemap or a
// sitemap index (gzip handled). Follows AgriciDaniel/claude-seo's sitemap_discovery.py (MIT); see THIRD_PARTY.md.
import { gunzipSync } from 'node:zlib';
import { decode } from './html.mjs';
import { request } from './http.mjs';

/** robots.txt for `*`: Disallow and Allow paths, and the sitemaps it lists. */
export function parseRobots(text) {
  const groups = [];
  let current = null;
  const sitemaps = [];
  for (const raw of String(text).split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, '').trim();
    const match = /^([a-z-]+)\s*:\s*(.*)$/i.exec(line);
    if (!match) continue;
    const key = match[1].toLowerCase();
    const value = match[2].trim();
    if (key === 'sitemap') sitemaps.push(value);
    else if (key === 'user-agent') {
      if (!current || current.rules.length > 0) {
        current = { agents: [], rules: [] };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
    } else if ((key === 'disallow' || key === 'allow') && current) current.rules.push({ allow: key === 'allow', path: value });
  }
  const group = groups.find((entry) => entry.agents.includes('*'));
  return { rules: (group?.rules ?? []).filter((rule) => rule.path), sitemaps };
}

/** Whether robots rules let a path be crawled: the longest matching rule wins, Allow on a tie. */
export function allowed(rules, path) {
  let best = null;
  for (const rule of rules) {
    const pattern = new RegExp(`^${rule.path.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\\\$$/, '$')}`);
    if (!pattern.test(path)) continue;
    if (!best || rule.path.length > best.path.length || (rule.path.length === best.path.length && rule.allow)) best = rule;
  }
  return !best || best.allow;
}

/** Page URLs from the sitemaps (following indexes), at most `max` URLs and 20 sitemap files. */
export async function sitemapUrls(starts, max = 5000) {
  const queue = [...new Set(starts)];
  const seen = new Set();
  const pages = new Set();
  const found = [];
  while (queue.length > 0 && seen.size < 20 && pages.size < max) {
    const url = queue.shift();
    if (seen.has(url)) continue;
    seen.add(url);
    let response;
    try {
      response = await request(url, { timeout: 20_000, maxBytes: 20_000_000 });
    } catch {
      continue;
    }
    if (response.status !== 200) continue;
    let text = response.text;
    if (/\.gz$/i.test(url) && !text.trimStart().startsWith('<')) {
      try {
        text = gunzipSync(Buffer.from(text, 'latin1')).toString('utf8');
      } catch {
        continue;
      }
    }
    if (!/<(urlset|sitemapindex)\b/i.test(text)) continue;
    found.push(url);
    const locs = [...text.matchAll(/<loc>\s*([\s\S]*?)\s*<\/loc>/gi)].map((match) => decode(match[1].replace(/^<!\[CDATA\[|\]\]>$/g, '').trim()));
    if (/<sitemapindex\b/i.test(text)) queue.push(...locs);
    else for (const loc of locs) if (pages.size < max) pages.add(loc);
  }
  return { sitemaps: found, pages: [...pages] };
}
