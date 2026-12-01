// The on-page SEO check of a Markdown post: title, meta description, slug, headings, the keyword's placement, length,
// readability, links, images and alt text, schema. Each check passes or is an error, a warning or a notice, with the
// fix. Thresholds follow AgriciDaniel/claude-seo's page_checks.py and iannuttall/seo's lint/rules-seo.ts; the generic
// link texts are Lighthouse's link-text audit (Apache-2.0, Google LLC). See THIRD_PARTY.md.
import { existsSync, readFileSync } from 'node:fs';
import { firstHeading, frontMatter, plainText } from './markdown.mjs';
import { readability } from './readability.mjs';

const TARGET_WORDS = { short: 900, standard: 1500, long: 2500 };
const GENERIC_LINK_TEXT = new Set(['click here', 'click this', 'go', 'here', 'information', 'learn more', 'more', 'more info', 'more information', 'right here', 'read more', 'see more', 'start', 'this', 'link', 'this link', 'continue', 'details']);

const lower = (text) => String(text ?? '').toLowerCase();
/** Whether every word of the keyword appears in the text (order-free, plural-tolerant). */
function hasKeyword(text, keyword) {
  const words = lower(keyword).split(/\s+/).filter((word) => word.length > 2);
  const haystack = lower(text);
  return words.length > 0 && words.every((word) => haystack.includes(word.replace(/s$/, '')));
}

export function checkPost(source, { slug = '', keyword = '', length = 'standard', siteDomain = '', folder = null } = {}) {
  const { fields, body } = frontMatter(source);
  const key = String(fields.keyword ?? keyword ?? '').trim();
  const title = String(fields.title ?? firstHeading(body) ?? '').trim();
  const description = String(fields.description ?? fields.meta_description ?? '').trim();
  const postSlug = String(fields.slug ?? slug ?? '').trim();
  const text = plainText(body);
  const words = text.split(/\s+/).filter((word) => /[a-z0-9]/i.test(word));
  const headings = [...body.matchAll(/^(#{1,6})\s+(.+)$/gm)].map((match) => ({ level: match[1].length, text: match[2].trim() }));
  const h1s = headings.filter((heading) => heading.level === 1);
  const links = [...body.matchAll(/(?<!!)\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)].map((match) => ({ text: match[1].trim(), href: match[2] }));
  const images = [...body.matchAll(/!\[([^\]]*)\]\(([^)\s]+)/g)].map((match) => ({ alt: match[1].trim(), src: match[2] }));
  if (fields.image) images.push({ alt: String(fields.image_alt ?? fields.imageAlt ?? '').trim(), src: String(fields.image), cover: true });
  const internal = links.filter((link) => link.href.startsWith('/') || (siteDomain && link.href.includes(siteDomain)));
  const external = links.filter((link) => /^https?:/i.test(link.href) && !(siteDomain && link.href.includes(siteDomain)));
  const reading = words.length > 20 ? readability(text) : null;
  const first100 = words.slice(0, 100).join(' ');
  const target = TARGET_WORDS[length] ?? TARGET_WORDS.standard;
  const keywordCount = key ? (lower(text).match(new RegExp(`\\b${lower(key).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'g')) ?? []).length : 0;
  const keywordWords = key.split(/\s+/).length;
  const density = words.length > 0 ? ((keywordCount * keywordWords) / words.length) * 100 : 0;
  const schema = Boolean(fields.schema) || (folder !== null && existsSync(`${folder}/schema.json`));

  const checks = [];
  const add = (id, severity, title_, message, fix) => checks.push({ id, severity, title: title_, message, fix });
  const pass = (id, title_, message) => checks.push({ id, severity: 'pass', title: title_, message, fix: '' });

  if (!title) add('title', 'error', 'Title', 'The post has no title.', 'Add `title:` to the front matter, 30 to 60 characters, with the keyword near the start.');
  else if (title.length > 60) add('title', 'warning', 'Title', `The title is ${title.length} characters; search results cut it at about 60.`, 'Shorten it, keeping the keyword in the first half.');
  else if (title.length < 30) add('title', 'warning', 'Title', `The title is only ${title.length} characters.`, 'Say a bit more about what the reader gets, up to 60 characters.');
  else pass('title', 'Title', `${title.length} characters.`);
  if (title && key && !hasKeyword(title, key)) add('title-keyword', 'warning', 'Keyword in the title', `The title doesn't contain "${key}".`, 'Work the keyword into the title, naturally.');
  else if (title && key) pass('title-keyword', 'Keyword in the title', 'The title contains the keyword.');

  if (!description) add('description', 'error', 'Meta description', 'There is no meta description.', 'Add `description:` to the front matter: 120 to 160 characters that answer the search.');
  else if (description.length > 160) add('description', 'warning', 'Meta description', `It is ${description.length} characters; results cut it at about 160.`, 'Trim it to 160 characters, the answer first.');
  else if (description.length < 70) add('description', 'warning', 'Meta description', `It is only ${description.length} characters.`, 'Use 120 to 160 characters to say what the post answers.');
  else pass('description', 'Meta description', `${description.length} characters.`);
  if (description && key && !hasKeyword(description, key)) add('description-keyword', 'notice', 'Keyword in the description', "The description doesn't mention the keyword.", 'Mention it once; search engines bold it in results.');

  if (!postSlug) add('slug', 'warning', 'Slug', 'No slug.', 'Add `slug:` in lowercase words joined by dashes.');
  else if (postSlug.length > 60 || !/^[a-z0-9-]+$/.test(postSlug)) add('slug', 'warning', 'Slug', `"${postSlug}" is long or has characters other than a-z, 0-9 and dashes.`, 'Keep it short: the keyword, in lowercase, with dashes.');
  else pass('slug', 'Slug', postSlug);

  if (h1s.length === 0) add('h1', 'error', 'H1 heading', 'The post has no H1 (# Title).', 'Start the body with one `# ` heading: the title as readers see it.');
  else if (h1s.length > 1) add('h1', 'error', 'H1 heading', `The post has ${h1s.length} H1 headings.`, 'Keep one H1; make the others H2.');
  else pass('h1', 'H1 heading', 'One H1.');
  if (h1s[0] && key && !hasKeyword(h1s[0].text, key)) add('h1-keyword', 'warning', 'Keyword in the H1', `The H1 doesn't contain "${key}".`, 'Put the keyword in the H1.');
  if (key && !hasKeyword(first100, key)) add('intro-keyword', 'warning', 'Keyword early', 'The keyword is not in the first 100 words.', 'Answer the search in the first two sentences, with the keyword.');
  else if (key) pass('intro-keyword', 'Keyword early', 'In the first 100 words.');
  const h2s = headings.filter((heading) => heading.level === 2);
  if (h2s.length < 2) add('subheadings', 'warning', 'Subheadings', `Only ${h2s.length} H2 ${h2s.length === 1 ? 'heading' : 'headings'}.`, 'Break the post into sections with H2s that match what people search.');
  else pass('subheadings', 'Subheadings', `${h2s.length} H2 headings.`);
  if (key && h2s.length > 0 && !h2s.some((heading) => hasKeyword(heading.text, key.split(/\s+/).slice(-2).join(' ')))) add('subheading-keyword', 'notice', 'Keyword in a subheading', 'No H2 mentions the keyword.', 'Use the keyword, or a close variant, in one H2.');
  const skipped = headings.find((heading, index) => index > 0 && heading.level > headings[index - 1].level + 1);
  if (skipped) add('heading-order', 'warning', 'Heading order', `"${skipped.text}" skips a heading level.`, 'Go H2 → H3 without skipping a level.');

  if (words.length < target * 0.6) add('length', 'warning', 'Length', `${words.length} words, short of the ${target}-word target.`, 'Cover what the brief asks, or set a shorter post length in Settings.');
  else pass('length', 'Length', `${words.length} words.`);
  if (density > 3) add('keyword-density', 'warning', 'Keyword stuffing', `The keyword is ${density.toFixed(1)}% of the words.`, 'Use it where it reads naturally; vary with synonyms.');
  if (reading && reading.readingEase < 50) add('readability', 'warning', 'Readability', `Reading ease ${reading.readingEase}: hard going.`, 'Shorter sentences and plainer words; aim for 60 or more.');
  else if (reading) pass('readability', 'Readability', `Reading ease ${reading.readingEase}.`);

  if (internal.length === 0) add('internal-links', 'warning', 'Internal links', 'No links to your other pages.', 'Link to two or three related posts or products.');
  else if (internal.length === 1) add('internal-links', 'notice', 'Internal links', 'Only one link to your other pages.', 'Add another relevant internal link.');
  else pass('internal-links', 'Internal links', `${internal.length} internal links.`);
  if (external.length === 0) add('external-links', 'notice', 'Sources', 'No outbound links.', 'Link the source of any number or claim you didn\'t measure yourself.');
  const generic = links.filter((link) => GENERIC_LINK_TEXT.has(lower(link.text)));
  if (generic.length > 0) add('link-text', 'notice', 'Link text', `${generic.length} ${generic.length === 1 ? 'link says' : 'links say'} "${generic[0].text}".`, 'Use link text that says where it goes.');

  const noAlt = images.filter((image) => !image.alt);
  if (noAlt.length > 0) add('alt-text', 'error', 'Alt text', `${noAlt.length} of ${images.length} ${images.length === 1 ? 'image has' : 'images have'} no alt text.`, 'Describe each image in a short sentence: what it shows, not "image of".');
  else if (images.length > 0) pass('alt-text', 'Alt text', `All ${images.length} images have alt text.`);
  else add('images', 'notice', 'Images', 'No images.', 'Run Find images, or add your own photo with alt text.');
  if (!schema) add('schema', 'notice', 'Structured data', 'No schema.json for the post.', 'Write Article (and FAQPage, if the post answers questions) JSON-LD in schema.json.');
  else pass('schema', 'Structured data', 'schema.json is there.');

  const weights = { error: 15, warning: 6, notice: 2, pass: 0 };
  const score = Math.max(0, 100 - checks.reduce((sum, check) => sum + weights[check.severity], 0));
  const errors = checks.filter((check) => check.severity === 'error').length;
  return {
    score,
    passed: errors === 0,
    keyword: key,
    title,
    stats: { words: words.length, readingEase: reading?.readingEase ?? null, headings: headings.length, internalLinks: internal.length, externalLinks: external.length, images: images.length, keywordDensity: Math.round(density * 10) / 10 },
    checks,
    summary: errors > 0 ? `${errors} SEO ${errors === 1 ? 'error' : 'errors'} to fix.` : `${checks.filter((check) => check.severity === 'warning').length} warnings, no errors.`,
  };
}

export const readPost = (path) => readFileSync(path, 'utf8');
