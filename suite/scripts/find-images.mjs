// Find images: `node scripts/find-images.mjs <slug> "<search>"`. Searches Openverse (free, no key) for images that
// may be reused with credit: CC0, public domain and CC BY only, never NC, ND or SA. Downloads the best three (JPEG,
// PNG or WebP, at least 800 px wide, under 8 MB) into posts/<slug>/images/ and writes images/credits.json with each
// one's title, creator, licence and source, which the post's caption must carry.
import { mkdirSync, writeFileSync } from 'node:fs';
import { download, request } from '../lib/http.mjs';
import { fail, finish, slugify } from '../lib/records.mjs';

const slug = String(process.argv[2] ?? '').trim();
const query = String(process.argv[3] ?? '').trim();
if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) fail('Give the post\'s slug, such as cold-brew-ratio.');
if (!query) fail('Say what to search for, such as "cold brew jar".');

let response;
try {
  response = await request(`https://api.openverse.org/v1/images/?q=${encodeURIComponent(query)}&license=cc0,pdm,by&page_size=20&mature=false`, { headers: { accept: 'application/json' }, timeout: 20_000 });
} catch (error) {
  fail(`Couldn't reach Openverse: ${error.message}.`);
}
if (response.status === 429) fail('Openverse is busy right now (HTTP 429). Try again in a minute.');
if (response.status !== 200) fail(`Openverse answered HTTP ${response.status}.`);
const results = (JSON.parse(response.text).results ?? []).filter((item) => ['cc0', 'pdm', 'by'].includes(String(item.license).toLowerCase()) && /^(jpe?g|png|webp)$/i.test(String(item.filetype ?? 'jpg')) && (item.width ?? 0) >= 800);
if (results.length === 0) fail(`No reusable images for "${query}" on Openverse. Try other words.`);

const dir = `posts/${slug}/images`;
mkdirSync(dir, { recursive: true });
const credits = [];
for (const item of results) {
  if (credits.length >= 3) break;
  try {
    const file = await download(item.url);
    if (file.status !== 200 || !/^image\//.test(file.type || 'image/')) continue;
    const ext = /png/.test(file.type) ? 'png' : /webp/.test(file.type) ? 'webp' : 'jpg';
    const name = `${slugify(item.title || query, 40) || 'image'}-${credits.length + 1}.${ext}`;
    writeFileSync(`${dir}/${name}`, file.bytes);
    const licence = item.license === 'cc0' ? 'CC0' : item.license === 'pdm' ? 'Public domain' : `CC BY ${item.license_version ?? ''}`.trim();
    credits.push({
      file: `images/${name}`,
      title: item.title ?? '',
      creator: item.creator ?? '',
      licence,
      licenceUrl: item.license_url ?? '',
      source: item.foreign_landing_url ?? item.url,
      credit: item.license === 'by' ? `"${item.title ?? 'Image'}" by ${item.creator ?? 'unknown'}, ${licence} (${item.license_url ?? ''})` : `"${item.title ?? 'Image'}"${item.creator ? ` by ${item.creator}` : ''}, ${licence}`,
      width: item.width,
      height: item.height,
    });
  } catch {
    // try the next one
  }
}
if (credits.length === 0) fail('Openverse found images, but none could be downloaded. Try again or other words.');
writeFileSync(`${dir}/credits.json`, `${JSON.stringify({ query, images: credits }, null, 2)}\n`);
finish(`Saved ${credits.length} ${credits.length === 1 ? 'image' : 'images'} to ${dir} with their credits. Write alt text for each, and put each CC BY credit in its caption.`);
