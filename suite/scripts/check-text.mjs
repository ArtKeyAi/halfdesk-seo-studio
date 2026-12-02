// Check text: `node scripts/check-text.mjs <file>`. How human a text in the suite folder reads, from 0 to 100, with
// each AI tell it found and what to do instead. A file under pitches/, or with `to:` or `subject:` in its front
// matter, is checked as an email (stricter); anything else as a post. Quick: it answers inline and changes nothing.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { checkText, readBannedWords } from '../lib/humanlint.mjs';
import { frontMatter } from '../lib/markdown.mjs';
import { humanBar } from '../lib/prefs.mjs';
import { fail, output } from '../lib/records.mjs';

const file = String(process.argv[2] ?? '').trim().replace(/\\/g, '/');
if (!file || /^([a-z]:|\/)/i.test(file) || file.split('/').includes('..')) fail('Give a file inside the suite folder, such as pitches/acme-1.md.');
if (!existsSync(file) || !statSync(file).isFile()) fail(`There's no ${file}.`);
const source = readFileSync(file, 'utf8');
const { fields } = frontMatter(source);
const kind = file.startsWith('pitches/') || fields.to || fields.subject ? 'email' : 'post';
const result = checkText(source, { kind, bar: humanBar(), banned: readBannedWords() });
output({ file, ...result });
console.log(`RESULT: Reads human ${result.score} of 100 (bar ${result.bar}): ${result.passed ? 'passes' : 'under the bar'}. ${result.summary}`);
