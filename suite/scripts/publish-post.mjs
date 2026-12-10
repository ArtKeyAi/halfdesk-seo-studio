// Publish post: `node scripts/publish-post.mjs <slug>`. Gated (publish): the app runs it only after you approve the
// post. It checks posts/<slug>/post.md once more and refuses a post under the reads-human bar or with SEO errors, so
// nothing unreviewed goes out. Then it publishes to the post's target, or the first one set up:
// - WordPress: the REST API (`/wp-json/wp/v2`), with an application password; local images are uploaded first.
// - Ghost: the Admin API (`/ghost/api/admin`), with a short-lived token signed from the Admin API key.
// - A folder: Markdown with front matter in PUBLISH_DIR (images beside it), committed when it's a git repository.
// WordPress and Ghost come through the connection helper (lib/connections.mjs), without waiting: the folder is the
// other way to publish. Then the post is marked published, with its address, and so is its keyword.
import { execFileSync } from 'node:child_process';
import { createHmac } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, extname, isAbsolute, join } from 'node:path';
import { real, service } from '../lib/connections.mjs';
import { checkText, readBannedWords } from '../lib/humanlint.mjs';
import { request } from '../lib/http.mjs';
import { firstHeading, frontMatter, toHtml, withFrontMatter } from '../lib/markdown.mjs';
import { humanBar, mySite, preferences } from '../lib/prefs.mjs';
import { fail, finish, now, readRecords, today, upsert } from '../lib/records.mjs';
import { checkPost } from '../lib/seo.mjs';

const slug = String(process.argv[2] ?? '').trim();
if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) fail("Give the post's slug, such as cold-brew-ratio. Nothing was published.");
const folder = `posts/${slug}`;
const file = `${folder}/post.md`;
if (!existsSync(file)) fail(`There's no ${file}. Write and check the post first. Nothing was published.`);

const records = readRecords();
const row = (records.posts ?? []).find((post) => post.slug === slug || post.id === slug);
const site = mySite(records);
const source = readFileSync(file, 'utf8');
const { fields, body } = frontMatter(source);

// The last check: nothing under the bar, no SEO errors.
const bar = humanBar();
const human = checkText(source, { kind: 'post', bar, banned: readBannedWords() });
const seo = checkPost(source, { slug, keyword: row?.keyword ?? '', length: preferences().postLength, siteDomain: site, folder });
if (!human.passed) fail(`Not published: it reads human ${human.score}, under your bar of ${bar}. ${human.summary} Run Check post and revise it first.`);
if (!seo.passed) fail(`Not published: ${seo.summary} ${seo.checks.filter((check) => check.severity === 'error').map((check) => check.message).join(' ')}`);

const wordpressKeys = await service('wordpress', ['WORDPRESS_URL', 'WORDPRESS_USER', 'WORDPRESS_APP_PASSWORD'], { wait: false });
const ghostKeys = await service('ghost', ['GHOST_URL', 'GHOST_ADMIN_API_KEY'], { wait: false });
const keys = { ...wordpressKeys?.keys, ...ghostKeys?.keys, PUBLISH_DIR: real(process.env.PUBLISH_DIR) };
const env = (name) => keys[name] ?? '';
const title = String(fields.title ?? firstHeading(body) ?? row?.title ?? slug);
const description = String(fields.description ?? '');
const wanted = String(row?.target ?? fields.target ?? '');
const ready = { wordpress: Boolean(wordpressKeys), ghost: Boolean(ghostKeys), folder: Boolean(env('PUBLISH_DIR')) };
const target = ready[wanted] ? wanted : ['wordpress', 'ghost', 'folder'].find((name) => ready[name]);
if (!target) fail('Not published: connect WordPress or Ghost, or set a publish folder, first (Settings → Connections). Nothing was sent.');

/** Local images the post uses: the cover in the front matter and every Markdown image with a relative path. */
const localImages = [...new Set([fields.image, ...[...body.matchAll(/!\[[^\]]*\]\(([^)\s]+)/g)].map((match) => match[1])].filter((src) => src && !/^[a-z]+:/i.test(String(src))).map(String))].filter((src) => existsSync(join(folder, src)));
const mime = (path) => ({ '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif' })[extname(path).toLowerCase()] ?? 'image/jpeg';
const replaceImages = (markdown, urls) => markdown.replace(/(!\[[^\]]*\]\()([^)\s]+)/g, (match, start, src) => (urls.has(src) ? `${start}${urls.get(src)}` : match));
const schemaTag = existsSync(`${folder}/schema.json`) ? `\n<script type="application/ld+json">${readFileSync(`${folder}/schema.json`, 'utf8').trim()}</script>\n` : '';

async function wordpress() {
  const base = env('WORDPRESS_URL').replace(/\/+$/, '');
  const auth = `Basic ${Buffer.from(`${env('WORDPRESS_USER')}:${env('WORDPRESS_APP_PASSWORD').replace(/\s+/g, '')}`).toString('base64')}`;
  const urls = new Map();
  let featured = null;
  for (const src of localImages) {
    const response = await request(`${base}/wp-json/wp/v2/media`, { method: 'POST', headers: { authorization: auth, 'content-type': mime(src), 'content-disposition': `attachment; filename="${basename(src)}"` }, body: readFileSync(join(folder, src)), timeout: 60_000 });
    if (response.status >= 300) throw new Error(`WordPress refused the image ${src} (HTTP ${response.status}).`);
    const media = JSON.parse(response.text);
    urls.set(src, media.source_url);
    if (src === fields.image) featured = media.id;
  }
  const existing = await request(`${base}/wp-json/wp/v2/posts?slug=${encodeURIComponent(slug)}&status=publish,draft,pending,future&context=edit`, { headers: { authorization: auth } });
  if (existing.status === 401 || existing.status === 403) throw new Error(`WordPress refused the user and application password (HTTP ${existing.status}).`);
  const found = existing.status === 200 ? JSON.parse(existing.text)[0] : null;
  const payload = { title, slug, status: 'publish', excerpt: description, content: toHtml(replaceImages(body, urls)), ...(featured ? { featured_media: featured } : {}) };
  const response = await request(`${base}/wp-json/wp/v2/posts${found ? `/${found.id}` : ''}`, { method: 'POST', headers: { authorization: auth, 'content-type': 'application/json' }, body: JSON.stringify(payload), timeout: 60_000 });
  if (response.status >= 300) throw new Error(`WordPress refused the post (HTTP ${response.status}): ${response.text.slice(0, 200)}`);
  return { url: JSON.parse(response.text).link, note: found ? 'updated' : 'published' };
}

function ghostToken() {
  const [id, secret] = env('GHOST_ADMIN_API_KEY').split(':');
  if (!id || !secret) throw new Error('The Ghost Admin API key should look like "id:secret".');
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const iat = Math.floor(Date.now() / 1000);
  const unsigned = `${encode({ alg: 'HS256', typ: 'JWT', kid: id })}.${encode({ iat, exp: iat + 300, aud: '/admin/' })}`;
  return `${unsigned}.${createHmac('sha256', Buffer.from(secret, 'hex')).update(unsigned).digest('base64url')}`;
}

async function ghost() {
  const base = env('GHOST_URL').replace(/\/+$/, '');
  const headers = { authorization: `Ghost ${ghostToken()}`, 'accept-version': 'v5.0' };
  const urls = new Map();
  for (const src of localImages) {
    const form = new FormData();
    form.append('file', new Blob([readFileSync(join(folder, src))], { type: mime(src) }), basename(src));
    form.append('purpose', 'image');
    const response = await request(`${base}/ghost/api/admin/images/upload/`, { method: 'POST', headers, body: form, timeout: 60_000 });
    if (response.status >= 300) throw new Error(`Ghost refused the image ${src} (HTTP ${response.status}).`);
    urls.set(src, JSON.parse(response.text).images[0].url);
  }
  const html = toHtml(replaceImages(body, urls)) + schemaTag;
  const post = { title, slug, status: 'published', html, custom_excerpt: description.slice(0, 300), meta_description: description.slice(0, 500), ...(fields.image && urls.has(String(fields.image)) ? { feature_image: urls.get(String(fields.image)), feature_image_alt: String(fields.image_alt ?? '') } : {}) };
  const response = await request(`${base}/ghost/api/admin/posts/?source=html`, { method: 'POST', headers: { ...headers, 'content-type': 'application/json' }, body: JSON.stringify({ posts: [post] }), timeout: 60_000 });
  if (response.status >= 300) throw new Error(`Ghost refused the post (HTTP ${response.status}): ${response.text.slice(0, 200)}`);
  return { url: JSON.parse(response.text).posts[0].url, note: 'published' };
}

function toFolder() {
  const dir = env('PUBLISH_DIR');
  if (!isAbsolute(dir)) throw new Error('The publish folder must be a full path, such as C:\\Sites\\blog\\content\\posts.');
  if (!existsSync(dir)) throw new Error(`The publish folder ${dir} doesn't exist.`);
  const urls = new Map();
  if (localImages.length > 0) mkdirSync(join(dir, 'images', slug), { recursive: true });
  for (const src of localImages) {
    copyFileSync(join(folder, src), join(dir, 'images', slug, basename(src)));
    urls.set(src, `images/${slug}/${basename(src)}`);
  }
  const out = withFrontMatter({ ...fields, title, slug, date: fields.date ?? today(), ...(fields.image && urls.has(String(fields.image)) ? { image: urls.get(String(fields.image)) } : {}) }, replaceImages(body, urls) + (schemaTag ? `\n${schemaTag}` : ''));
  const path = join(dir, `${slug}.md`);
  writeFileSync(path, out);
  let note = `written to ${path}`;
  if (existsSync(join(dir, '.git')) || existsSync(join(dir, '..', '.git'))) {
    try {
      execFileSync('git', ['-C', dir, 'add', '--', `${slug}.md`, ...(localImages.length ? [join('images', slug)] : [])], { stdio: 'pipe' });
      execFileSync('git', ['-C', dir, 'commit', '-m', `Publish: ${title}`, '--', `${slug}.md`, ...(localImages.length ? [join('images', slug)] : [])], { stdio: 'pipe' });
      note += ' and committed (push to deploy)';
    } catch (error) {
      note += `; git commit failed: ${String(error.stderr ?? error.message).trim().split('\n')[0]}`;
    }
  }
  return { url: site ? `https://${site}/blog/${slug}` : path, note };
}

let result;
try {
  result = target === 'wordpress' ? await wordpress() : target === 'ghost' ? await ghost() : toFolder();
} catch (error) {
  fail(`Not published: ${error.message}`);
}
upsert('posts', row?.id ?? slug, { slug, title, status: 'published', publishedAt: now(), url: result.url, target, humanScore: human.score, seoScore: seo.score });
for (const keyword of records.keywords ?? []) if (keyword.post === slug || (row?.keyword && keyword.term === row.keyword)) upsert('keywords', keyword.id, { status: 'published', post: slug });
finish(`"${title}" ${result.note} on ${target === 'folder' ? 'your publish folder' : target === 'wordpress' ? 'WordPress' : 'Ghost'}: ${result.url}`);
