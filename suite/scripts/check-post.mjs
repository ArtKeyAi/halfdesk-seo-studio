// Check post: `node scripts/check-post.mjs <slug>`. Scores posts/<slug>/post.md (or draft.md while there's no
// post.md) twice: on-page SEO (lib/seo.mjs) and how human it reads (lib/humanlint.mjs, against the reads-human bar
// in your settings). Writes both checks, with every finding, to posts/<slug>/checks/seo.json and human.json, and the
// scores and word count on the post's row.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { checkText, readBannedWords } from '../lib/humanlint.mjs';
import { frontMatter } from '../lib/markdown.mjs';
import { humanBar, preferences } from '../lib/prefs.mjs';
import { domainOf, fail, finish, now, readRecords, upsert } from '../lib/records.mjs';
import { checkPost } from '../lib/seo.mjs';

const slug = String(process.argv[2] ?? '').trim();
if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) fail('Give the post\'s slug, such as cold-brew-ratio.');
const folder = `posts/${slug}`;
const file = existsSync(`${folder}/post.md`) ? `${folder}/post.md` : existsSync(`${folder}/draft.md`) ? `${folder}/draft.md` : null;
if (!file) fail(`There's no ${folder}/post.md or draft.md yet. Write the post first.`);

const records = readRecords();
const row = (records.posts ?? []).find((post) => post.slug === slug || post.id === slug);
const mine = (records.domains ?? []).find((domain) => domain.role === 'mine');
const source = readFileSync(file, 'utf8');
const prefs = preferences();
const bar = humanBar();
const seo = checkPost(source, { slug, keyword: row?.keyword ?? '', length: prefs.postLength, siteDomain: domainOf(mine?.domain ?? mine?.id), folder });
const human = checkText(source, { kind: 'post', bar, banned: readBannedWords() });
const at = now();

mkdirSync(`${folder}/checks`, { recursive: true });
writeFileSync(`${folder}/checks/seo.json`, `${JSON.stringify({ file, checkedAt: at, ...seo }, null, 2)}\n`);
writeFileSync(`${folder}/checks/human.json`, `${JSON.stringify({ file, checkedAt: at, ...human }, null, 2)}\n`);
const { fields } = frontMatter(source);
upsert('posts', row?.id ?? slug, { slug, seoScore: seo.score, humanScore: human.score, words: seo.stats.words, ...(fields.title && !row?.title ? { title: String(fields.title) } : {}), ...(row ? {} : { keyword: seo.keyword, status: 'editing' }) });

const blockers = [!seo.passed ? seo.summary : null, !human.passed ? `reads human ${human.score}, under the bar of ${bar} (${human.summary.replace(/^\d+ tells?: /, '')})` : null].filter(Boolean);
finish(`SEO ${seo.score}, reads human ${human.score}. ${blockers.length === 0 ? 'Ready to publish.' : `Not ready: ${blockers.join('; ')}`}`);
