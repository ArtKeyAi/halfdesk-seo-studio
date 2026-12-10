// Domain Rating from Ahrefs' free endpoint: GET https://api.ahrefs.com/v3/public/domain-rating-free?target=<domain>
// &version=dr4, with the person's free APIv3 key as a bearer token. It uses no API units and takes one target a call.
// The answer is `{ "domain_rating": { "domain_rating": 42.0, "license": "<url>" } }`; `license` is read nested or at
// the top. Errors explain themselves only in the body. The data's licence requires "Domain Rating by Ahrefs", linked
// to https://ahrefs.com/, wherever a DR is shown: ATTRIBUTION below.
import { HttpError, request, sleep } from './http.mjs';

export const ATTRIBUTION = 'Domain Rating by Ahrefs (https://ahrefs.com/)';
const ENDPOINT = 'https://api.ahrefs.com/v3/public/domain-rating-free';

export class AhrefsError extends Error {
  constructor(message, { status = null, stop = false } = {}) {
    super(message);
    this.status = status;
    /** True when no later call can succeed either (a bad key, a blocked account). */
    this.stop = stop;
  }
}

function reasonOf(text) {
  try {
    const body = JSON.parse(text);
    if (typeof body?.error === 'string') return body.error;
    if (Array.isArray(body)) return body.filter((part) => typeof part === 'string').join(': ');
    if (typeof body?.message === 'string') return body.message;
  } catch {
    // not JSON
  }
  return String(text).trim().slice(0, 200);
}

/** The DR of one domain, a number from 0 to 100 (or null when Ahrefs has none), with the licence URL. */
export async function domainRating(domain, key, { attempts = 3 } = {}) {
  const url = `${ENDPOINT}?target=${encodeURIComponent(domain)}&version=dr4&output=json`;
  for (let attempt = 1; ; attempt += 1) {
    let response;
    try {
      response = await request(url, { headers: { authorization: `Bearer ${key}`, accept: 'application/json' }, timeout: 20_000 });
    } catch (error) {
      if (error instanceof HttpError && attempt < attempts) continue;
      throw new AhrefsError(`Couldn't reach Ahrefs: ${error.message}`);
    }
    const { status, text, headers } = response;
    if (status === 200) {
      let body;
      try {
        body = JSON.parse(text);
      } catch {
        throw new AhrefsError(`Ahrefs answered something that isn't JSON for ${domain}.`, { status });
      }
      const inner = body?.domain_rating;
      const value = typeof inner === 'number' ? inner : inner?.domain_rating;
      const license = inner?.license ?? body?.license ?? null;
      if (value !== null && value !== undefined && typeof value !== 'number') throw new AhrefsError(`Ahrefs' answer for ${domain} has no Domain Rating.`, { status });
      return { dr: value === null || value === undefined ? null : Math.round(value * 10) / 10, license };
    }
    const reason = reasonOf(text);
    if (status === 429 && attempt < attempts) {
      const wait = Number(headers.get('retry-after'));
      await sleep(Number.isFinite(wait) && wait > 0 ? Math.min(wait, 30) * 1000 : 2000 * attempt);
      continue;
    }
    if (status === 401 || status === 403) {
      throw new AhrefsError(`Ahrefs refused the key (HTTP ${status}${reason ? `: ${reason}` : ''}). Check the Ahrefs API key in Settings → Connections: a free key from Account settings, API keys.`, { status, stop: true });
    }
    if (status === 429) throw new AhrefsError(`Ahrefs is rate-limiting (HTTP 429${reason ? `: ${reason}` : ''}). Try again in a few minutes.`, { status, stop: true });
    if (status >= 500 && attempt < attempts) continue;
    throw new AhrefsError(`Ahrefs answered HTTP ${status} for ${domain}${reason ? `: ${reason}` : ''}.`, { status });
  }
}
