// A small, forgiving HTML reader for SEO checks: the title, meta tags, canonical, robots, headings, links (with rel
// and anchor text), images (with alt), JSON-LD, the visible text and email addresses. It reads tags with regular
// expressions instead of building a DOM, which is enough for these fields on real-world pages. What it extracts
// follows AgriciDaniel/claude-seo's parse_html.py (MIT); see THIRD_PARTY.md.

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', hellip: '…', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', copy: '©' };

export function decode(text) {
  return String(text ?? '')
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&([a-z]+);/gi, (match, name) => ENTITIES[name.toLowerCase()] ?? match);
}

const squash = (text) => decode(text).replace(/\s+/g, ' ').trim();

/** A tag's attributes, lowercased names. */
export function attributes(tag) {
  const found = {};
  for (const match of tag.matchAll(/([^\s=<>/"']+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) {
    const name = match[1].toLowerCase();
    if (found[name] === undefined) found[name] = decode(match[2] ?? match[3] ?? match[4] ?? '');
  }
  return found;
}

const stripTags = (html) => html.replace(/<[^>]*>/g, ' ');

/** Reads one page. `url` resolves relative links. */
export function parsePage(html, url) {
  const source = String(html);
  const noComments = source.replace(/<!--[\s\S]*?-->/g, ' ');
  const jsonLd = [...noComments.matchAll(/<script\b[^>]*type\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi)].map((match) => match[1].trim());
  const clean = noComments.replace(/<(script|style|noscript|template|svg)\b[\s\S]*?<\/\1>/gi, ' ');
  const head = /<head\b[\s\S]*?<\/head>/i.exec(clean)?.[0] ?? clean;
  const body = /<body\b[\s\S]*<\/body>/i.exec(clean)?.[0] ?? clean;

  const title = squash(/<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(head)?.[1] ?? '');
  const meta = {};
  for (const match of clean.matchAll(/<meta\b[^>]*>/gi)) {
    const attrs = attributes(match[0].slice(5));
    const name = (attrs.name ?? attrs.property ?? attrs['http-equiv'] ?? '').toLowerCase();
    if (name && attrs.content !== undefined && meta[name] === undefined) meta[name] = attrs.content.trim();
  }
  const links = [];
  let canonical = null;
  for (const match of clean.matchAll(/<link\b[^>]*>/gi)) {
    const attrs = attributes(match[0].slice(5));
    if ((attrs.rel ?? '').toLowerCase().split(/\s+/).includes('canonical') && attrs.href) canonical = resolve(attrs.href, url);
  }
  for (const match of body.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
    const attrs = attributes(match[1]);
    if (!attrs.href) continue;
    const href = resolve(attrs.href, url);
    const inner = match[2];
    const imageAlt = /<img\b[^>]*>/i.test(inner) ? attributes(/<img\b([^>]*)>/i.exec(inner)[1]).alt ?? '' : '';
    links.push({ href, raw: attrs.href, rel: (attrs.rel ?? '').toLowerCase().split(/\s+/).filter(Boolean), text: squash(stripTags(inner)) || squash(imageAlt) });
  }
  const headings = [...body.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi)].map((match) => ({ level: Number(match[1]), text: squash(stripTags(match[2])) }));
  const images = [...body.matchAll(/<img\b([^>]*)>/gi)].map((match) => {
    const attrs = attributes(match[1]);
    return { src: attrs.src ? resolve(attrs.src, url) : '', alt: attrs.alt ?? null };
  });
  const text = squash(stripTags(body.replace(/<(nav|header|footer)\b[\s\S]*?<\/\1>/gi, ' ')));
  return {
    title,
    description: meta.description ?? '',
    robots: (meta.robots ?? '').toLowerCase(),
    canonical,
    lang: attributes(/<html\b([^>]*)>/i.exec(clean)?.[1] ?? '').lang ?? '',
    meta,
    headings,
    links,
    images,
    jsonLd,
    text,
    words: text ? text.split(/\s+/).length : 0,
  };
}

export function resolve(href, base) {
  try {
    const url = new URL(decode(href).trim(), base);
    url.hash = '';
    return url.href;
  } catch {
    return href;
  }
}

/** Email addresses on a page: mailto links, plain addresses, and "name [at] site [dot] com" spellings. */
export function emailsIn(html) {
  const found = new Set();
  const source = decode(String(html).replace(/<!--[\s\S]*?-->/g, ' '));
  for (const match of source.matchAll(/mailto:([^"'?\s>]+)/gi)) found.add(decodeURIComponent(match[1]).toLowerCase());
  const text = source.replace(/<[^>]*>/g, ' ');
  for (const match of text.matchAll(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi)) found.add(match[0].toLowerCase());
  for (const match of text.matchAll(/\b([A-Z0-9._%+-]+)\s*[[(]\s*at\s*[\])]\s*([A-Z0-9-]+(?:(?:\.|\s*[[(]\s*dot\s*[\])]\s*)[A-Z0-9-]+)+)\b/gi)) {
    found.add(`${match[1]}@${match[2].replace(/\s*[[(]\s*dot\s*[\])]\s*/gi, '.')}`.toLowerCase());
  }
  return [...found].filter((email) => !/\.(png|jpe?g|gif|webp|svg)$/i.test(email) && !/^(example|email|name|you|your)@/.test(email) && !email.endsWith('@example.com'));
}

/** True when the URL's host is the domain or one of its subdomains. */
export function onDomain(url, domain) {
  try {
    const host = new URL(url).hostname.toLowerCase().replace(/^www\./, '');
    return host === domain || host.endsWith(`.${domain}`);
  } catch {
    return false;
  }
}
