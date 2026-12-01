// The app's records contract for script actions: rows in from DASHAGENT_RECORDS_IN (JSON, `{ collection: [ { id,
// ...fields } ] }`), changes out to DASHAGENT_RECORDS_OUT (JSONL, one `{ collection, op, id, fields }` per line), and
// the result as a `RESULT:` line. Every script in SEO Studio goes through here.
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';

/** Stops the script with a plain reason. Nothing it queued is written. */
export function fail(message) {
  console.error(message);
  process.exit(1);
}

/** The collections' rows, by collection name; `{}` when the app gave none. */
export function readRecords() {
  const input = process.env.DASHAGENT_RECORDS_IN;
  if (!input) return {};
  try {
    return JSON.parse(readFileSync(input, 'utf8'));
  } catch (error) {
    fail(`The records file couldn't be read: ${error.message}`);
  }
}

const queued = [];

/** Queues an upsert: a new row gets the collection's defaults, an existing one merges `fields`. */
export function upsert(collection, id, fields) {
  queued.push({ collection, op: 'upsert', id: String(id), fields });
}

export function remove(collection, id) {
  queued.push({ collection, op: 'delete', id: String(id) });
}

/** Writes the queued changes. Without DASHAGENT_RECORDS_OUT (a script run by hand) they're printed instead. */
export function flush() {
  if (queued.length === 0) return;
  const lines = queued.map((line) => `${JSON.stringify(line)}\n`).join('');
  queued.length = 0;
  const out = process.env.DASHAGENT_RECORDS_OUT;
  if (out) appendFileSync(out, lines);
  else process.stdout.write(lines);
}

/** Writes the changes, then the one-line result the app shows. */
export function finish(summary) {
  flush();
  console.log(`RESULT: ${summary}`);
}

/** Today's date, YYYY-MM-DD, in local time. */
export function today(at = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`;
}

/** Now as an ISO time without milliseconds. */
export const now = () => new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');

export const plural = (count, one, many) => `${count.toLocaleString('en-US')} ${count === 1 ? one : many}`;

/** A domain from anything a person types: `https://www.Example.com/path` → `example.com`. */
export function domainOf(value) {
  const text = String(value ?? '').trim().toLowerCase();
  if (!text) return '';
  try {
    const host = new URL(/^[a-z][a-z0-9+.-]*:\/\//.test(text) ? text : `https://${text}`).hostname;
    return host.replace(/^www\./, '').replace(/\.$/, '');
  } catch {
    return '';
  }
}

/** A short slug: lowercase words joined by dashes, at most `max` characters. */
export function slugify(text, max = 60) {
  const slug = String(text ?? '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug.length <= max ? slug : slug.slice(0, max).replace(/-[^-]*$/, '') || slug.slice(0, max);
}

/** The action's structured output: DASHAGENT_OUTPUT's file in the app (the dashboard reads it), else printed. */
export function output(value) {
  const file = process.env.DASHAGENT_OUTPUT;
  if (file) writeFileSync(file, JSON.stringify(value));
  else console.log(JSON.stringify(value, null, 2));
}
