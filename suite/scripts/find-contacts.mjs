// Find contact: `node scripts/find-contacts.mjs <page>`. Reads a link prospect's page, then its contact, about and
// write-for-us pages (from the page's own links, or the usual paths), for an email address, a contact form and the
// author. Only public pages, at most eight requests. Writes contact, contactName and contactPage on the prospect,
// and qualifies it when an address turns up. Prefers an address on the site's own domain and a person's over a role.
import { emailsIn, onDomain, parsePage } from '../lib/html.mjs';
import { pool, request } from '../lib/http.mjs';
import { domainOf, fail, finish, readRecords, upsert } from '../lib/records.mjs';

const url = String(process.argv[2] ?? '').trim();
if (!/^https?:\/\//i.test(url)) fail('Give the prospect\'s page as a full address, such as https://example.com/resources.');
const domain = domainOf(url);
const prospect = (readRecords().prospects ?? []).find((row) => row.url === url || row.id === url);

const CONTACT_WORDS = /\b(contact|about|write for us|write-for-us|contribute|guest post|submissions?|pitch|advertise|team|staff|editorial)\b/i;
const pages = new Map();
async function read(address) {
  if (pages.has(address)) return pages.get(address);
  let result = null;
  try {
    const response = await request(address, { timeout: 15_000 });
    if (response.status === 200) result = { url: response.url, html: response.text, page: parsePage(response.text, response.url) };
  } catch {
    result = null;
  }
  pages.set(address, result);
  return result;
}

const first = await read(url);
if (!first) fail(`Couldn't read ${url}. Check the address, or open it in a browser.`);
const origin = new URL(first.url).origin;
const candidates = new Set(first.page.links.filter((link) => onDomain(link.href, domain) && CONTACT_WORDS.test(`${link.text} ${link.href}`)).map((link) => link.href).slice(0, 6));
for (const path of ['/contact', '/contact-us', '/about', '/write-for-us']) if (candidates.size < 6) candidates.add(`${origin}${path}`);
await pool([...candidates].slice(0, 7), 3, read);

const all = [...pages.values()].filter(Boolean);
const emails = new Map();
for (const { url: from, html } of all) for (const email of emailsIn(html)) if (!emails.has(email)) emails.set(email, from);
const ROLE = /^(info|hello|contact|admin|support|office|team|press|media|editor|editors|editorial|submissions?|pitch|tips|marketing|sales|webmaster|noreply|no-reply)@/;
const ranked = [...emails.keys()]
  .filter((email) => !/noreply|no-reply|donotreply|privacy|abuse|legal/.test(email))
  .sort((a, b) => Number(!a.endsWith(`@${domain}`)) - Number(!b.endsWith(`@${domain}`)) || Number(ROLE.test(a)) - Number(ROLE.test(b)));
const email = ranked[0] ?? '';

const author = first.page.meta.author || first.page.meta['article:author'] || /"author"\s*:\s*\{[^}]*"name"\s*:\s*"([^"]+)"/.exec(first.page.jsonLd.join(' '))?.[1] || '';
const formPage = all.find((entry) => /<form\b/i.test(entry.html) && /contact|message|enquir|inquir/i.test(entry.html) && entry.url !== first.url)?.url ?? '';
const contactPage = (email ? emails.get(email) : '') || formPage || [...candidates].find((candidate) => pages.get(candidate)) || '';

const fields = { domain };
if (email) fields.contact = email;
if (author && !/^https?:/.test(author)) fields.contactName = author.slice(0, 80);
if (contactPage) fields.contactPage = contactPage;
if (email && (!prospect || prospect.status === 'found')) fields.status = 'qualified';
upsert('prospects', prospect?.id ?? url, { url, ...fields });
const found = [email ? `email ${email}` : null, fields.contactName ? `author ${fields.contactName}` : null, !email && formPage ? `a contact form at ${formPage}` : null].filter(Boolean);
finish(found.length > 0 ? `Found ${found.join(', ')}.` : `No public email or form on ${domain}; ${contactPage ? `try ${contactPage}` : 'try its social profiles'}.`);
