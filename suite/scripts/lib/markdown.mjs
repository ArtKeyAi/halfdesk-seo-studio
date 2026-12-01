// Markdown with front matter, as the agents write posts and emails: a small YAML subset (`key: value`, quoted
// strings, numbers, booleans, `[a, b]` and `- item` lists), the body as Markdown, and HTML through the vendored
// `marked` (MIT, scripts/vendor/marked.esm.js) for publishing.
import { marked } from '../vendor/marked.esm.js';

function scalar(raw) {
  const text = raw.trim();
  if (text === '') return '';
  if ((text.startsWith('"') && text.endsWith('"')) || (text.startsWith("'") && text.endsWith("'"))) {
    const inner = text.slice(1, -1);
    return text.startsWith('"') ? inner.replace(/\\"/g, '"').replace(/\\n/g, '\n') : inner.replace(/''/g, "'");
  }
  if (text === 'true' || text === 'false') return text === 'true';
  if (text === 'null' || text === '~') return null;
  if (/^-?\d+(\.\d+)?$/.test(text)) return Number(text);
  if (text.startsWith('[') && text.endsWith(']')) {
    const inner = text.slice(1, -1).trim();
    if (!inner) return [];
    return inner.split(/,(?=(?:[^"']|"[^"]*"|'[^']*')*$)/).map((item) => scalar(item));
  }
  return text.replace(/\s+#.*$/, '');
}

/** Splits `---` front matter from the body. A file without front matter has `fields: {}`. */
export function frontMatter(text) {
  const source = String(text).replace(/^﻿/, '').replace(/\r\n/g, '\n');
  const match = /^---\n([\s\S]*?)\n---\n?/.exec(source);
  if (!match) return { fields: {}, body: source };
  const fields = {};
  const opened = new Set();
  let listKey = null;
  for (const line of match[1].split('\n')) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const item = /^\s+-\s+(.*)$/.exec(line) ?? /^-\s+(.*)$/.exec(line);
    if (item && listKey) {
      fields[listKey].push(scalar(item[1]));
      continue;
    }
    const pair = /^([A-Za-z_][\w-]*)\s*:\s*(.*)$/.exec(line);
    if (!pair) continue;
    const [, key, value] = pair;
    if (value.trim() === '') {
      fields[key] = [];
      opened.add(key);
      listKey = key;
    } else {
      fields[key] = scalar(value);
      listKey = null;
    }
  }
  for (const key of opened) if (fields[key].length === 0) fields[key] = '';
  return { fields, body: source.slice(match[0].length) };
}

const quote = (value) => (typeof value === 'string' && (/[:#\[\]{}"',]|^\s|\s$|^$/.test(value) || /^(true|false|null|-?\d+(\.\d+)?)$/.test(value)) ? JSON.stringify(value) : String(value));

/** Writes fields back as front matter, then the body. */
export function withFrontMatter(fields, body) {
  const lines = Object.entries(fields)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => (Array.isArray(value) ? `${key}: [${value.map(quote).join(', ')}]` : `${key}: ${value === null ? 'null' : quote(value)}`));
  return `---\n${lines.join('\n')}\n---\n\n${body.replace(/^\n+/, '')}`;
}

/** The post's H1 (`# Title`), if the body starts with one. */
export const firstHeading = (body) => /^#\s+(.+)$/m.exec(body)?.[1]?.trim() ?? null;

/** Markdown to HTML. The H1 is left out when `dropTitle`, since a CMS shows the title itself. */
export function toHtml(body, { dropTitle = true } = {}) {
  const source = dropTitle ? body.replace(/^\s*#\s+.+\n/, '') : body;
  return marked.parse(source, { async: false, gfm: true });
}

/** Plain text of Markdown: no code, links reduced to their words, no markup. */
export function plainText(markdown) {
  return String(markdown)
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/^\s*\d+[.)]\s+/gm, '')
    .replace(/^\s*>\s?/gm, '')
    .replace(/[*_~]{1,3}([^*_~]+)[*_~]{1,3}/g, '$1')
    .replace(/\|/g, ' ');
}
