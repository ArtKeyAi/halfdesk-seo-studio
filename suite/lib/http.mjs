// Every request SEO Studio's scripts make goes through `request`. It refuses addresses on this computer or the local
// network (a page an agent found could point anywhere), follows redirects itself so each hop is checked, and caps
// what it reads. Tests replace the network with recorded fixtures: SEO_STUDIO_FIXTURES names a JSON file of
// `{ match, method?, status, headers?, body }` entries (`match` is a substring of the URL). That variable is never
// set by the app, which passes scripts only system variables and the suite's keys.
import { lookup } from 'node:dns/promises';
import { appendFileSync, readFileSync } from 'node:fs';
import { isIP } from 'node:net';

const AGENT = 'Mozilla/5.0 (compatible; SEOStudio/1.0)';
const MAX_BYTES = 5_000_000;

let fixtures;
function fixtureFor(url, method) {
  const file = process.env.SEO_STUDIO_FIXTURES;
  if (!file) return undefined;
  fixtures ??= JSON.parse(readFileSync(file, 'utf8'));
  if (process.env.SEO_STUDIO_FIXTURES_LOG) appendFileSync(process.env.SEO_STUDIO_FIXTURES_LOG, `${JSON.stringify({ method, url })}\n`);
  const found = fixtures.find((entry) => url.includes(entry.match) && (!entry.method || entry.method === method));
  if (!found) throw new HttpError(`No recorded response for ${method} ${url}.`, 'fixture');
  return found;
}

export class HttpError extends Error {
  /** `message` never ends with a full stop: callers end the sentence ("Couldn't reach x: x doesn't resolve."). */
  constructor(message, code) {
    super(String(message).replace(/[.\s]+$/, ''));
    this.code = code;
  }
}

/** True for loopback, private, link-local and other addresses that aren't on the public internet. */
export function isPrivateAddress(address) {
  if (isIP(address) === 4) {
    const [a, b] = address.split('.').map(Number);
    return a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || a >= 224;
  }
  const v6 = address.toLowerCase();
  if (v6.startsWith('::ffff:')) return isPrivateAddress(v6.slice(7));
  return v6 === '::' || v6 === '::1' || v6.startsWith('fc') || v6.startsWith('fd') || v6.startsWith('fe80');
}

async function checkHost(url) {
  if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new HttpError(`Only web addresses can be fetched, not ${url.protocol}`, 'scheme');
  if (process.env.SEO_STUDIO_ALLOW_LOCAL === '1') return;
  const host = url.hostname.replace(/^\[|\]$/g, '');
  if (host === 'localhost' || host.endsWith('.localhost')) throw new HttpError(`${host} is on this computer, so it isn't fetched.`, 'private');
  const addresses = isIP(host) ? [{ address: host }] : await lookup(host, { all: true }).catch(() => {
    throw new HttpError(`${host} doesn't resolve.`, 'dns');
  });
  if (addresses.some(({ address }) => isPrivateAddress(address))) throw new HttpError(`${host} points to a private address, so it isn't fetched.`, 'private');
}

/**
 * One request. Resolves with `{ status, url, headers, text, redirects }` for any HTTP status; rejects with an
 * HttpError for a refused address, a DNS failure, a timeout or a network error.
 */
export async function request(target, { method = 'GET', headers = {}, body, timeout = 15_000, follow = true, maxBytes = MAX_BYTES } = {}) {
  let url = new URL(target);
  const redirects = [];
  for (let hop = 0; hop <= 8; hop += 1) {
    const fixture = fixtureFor(url.href, method);
    if (fixture) {
      const text = typeof fixture.body === 'string' ? fixture.body : JSON.stringify(fixture.body ?? '');
      const fixtureHeaders = new Map(Object.entries(fixture.headers ?? {}).map(([key, value]) => [key.toLowerCase(), value]));
      const location = fixtureHeaders.get('location');
      if (follow && location && fixture.status >= 300 && fixture.status < 400) {
        redirects.push({ url: url.href, status: fixture.status });
        url = new URL(location, url);
        continue;
      }
      return { status: fixture.status, url: url.href, headers: fixtureHeaders, text, redirects };
    }
    await checkHost(url);
    let response;
    try {
      response = await fetch(url, {
        method,
        headers: { 'user-agent': AGENT, accept: '*/*', ...headers },
        body,
        redirect: 'manual',
        signal: AbortSignal.timeout(timeout),
      });
    } catch (error) {
      const reason = error.name === 'TimeoutError' ? `no answer in ${Math.round(timeout / 1000)}s` : (error.cause?.code ?? error.message);
      throw new HttpError(`${url.host}: ${reason}`, error.name === 'TimeoutError' ? 'timeout' : 'network');
    }
    const location = response.headers.get('location');
    if (follow && location && response.status >= 300 && response.status < 400) {
      redirects.push({ url: url.href, status: response.status });
      await response.body?.cancel();
      url = new URL(location, url);
      continue;
    }
    const text = await readCapped(response, maxBytes);
    return { status: response.status, url: url.href, headers: response.headers, text, redirects };
  }
  throw new HttpError(`${target}: more than 8 redirects.`, 'redirects');
}

async function readCapped(response, maxBytes) {
  if (!response.body) return '';
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > maxBytes) {
      await reader.cancel();
      break;
    }
    chunks.push(value);
  }
  return new TextDecoder().decode(Buffer.concat(chunks));
}

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, process.env.SEO_STUDIO_FIXTURES ? 0 : ms));

/** Runs `work` over `items` with at most `limit` at once, keeping order in the results. */
export async function pool(items, limit, work) {
  const results = new Array(items.length);
  let next = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await work(items[index], index);
    }
  });
  await Promise.all(runners);
  return results;
}

/** Downloads a file's bytes (for images), with the same address checks; at most `maxBytes`. */
export async function download(target, { timeout = 30_000, maxBytes = 8_000_000 } = {}) {
  const url = new URL(target);
  const fixture = fixtureFor(url.href, 'GET');
  if (fixture) return { status: fixture.status, type: fixture.headers?.['content-type'] ?? '', bytes: Buffer.from(fixture.bodyBase64 ?? '', 'base64') };
  await checkHost(url);
  let response;
  try {
    response = await fetch(url, { headers: { 'user-agent': AGENT }, redirect: 'follow', signal: AbortSignal.timeout(timeout) });
  } catch (error) {
    throw new HttpError(`${url.host}: ${error.name === 'TimeoutError' ? 'no answer in time' : (error.cause?.code ?? error.message)}`, 'network');
  }
  await checkHost(new URL(response.url));
  const length = Number(response.headers.get('content-length'));
  if (Number.isFinite(length) && length > maxBytes) {
    await response.body?.cancel();
    throw new HttpError(`${url.host}: the file is over ${Math.round(maxBytes / 1_000_000)} MB.`, 'size');
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length > maxBytes) throw new HttpError(`${url.host}: the file is over ${Math.round(maxBytes / 1_000_000)} MB.`, 'size');
  return { status: response.status, type: response.headers.get('content-type') ?? '', bytes };
}
