// Builds suite/style/ai-tells.json from the MIT rule sets cloned in ../_sources/seo-studio:
// - tbhb/vale-ai-tells (MIT, Copyright (c) 2025-2026 Tony Burns): the tokens of the rules listed in RULES;
// - eric-tramel/slop-guard (MIT, Copyright (c) 2026 Eric W. Tramel): its slop word lists.
// Each rule becomes one JS regex source (word boundaries unless the rule is `nonword`), with a weight and the fix in
// our words. `node tools/build-ai-tells.mjs` from the project's top. It never runs code from the clones: it reads
// their YAML and Python files as text.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const TOP = join(dirname(fileURLToPath(import.meta.url)), '..');
const SOURCES = join(TOP, '..', '_sources', 'seo-studio');
const VALE = join(SOURCES, 'vale-ai-tells', 'styles', 'ai-tells');

/** Our rule id, its label, weight (points off per hit), the most it may take off, and what to do instead. */
const RULES = [
  ['OverusedVocabulary', 'ai-vocabulary', 'AI vocabulary', 3, 24, 'Use the plain, specific word you would say out loud.'],
  ['OverusedVocabularyVerbs', 'ai-vocabulary', 'AI vocabulary', 3, 24, 'Use the plain, specific word you would say out loud.'],
  ['AICompoundPhrases', 'stock-phrase', 'Stock phrase', 4, 20, 'Say the specific thing the phrase stands in for.'],
  ['AIAdjectiveNounPairs', 'stock-phrase', 'Stock phrase', 4, 20, 'Say the specific thing the phrase stands in for.'],
  ['OpeningCliches', 'formula-opening', 'Formula opening', 8, 16, 'Open with the point, a number or a scene.'],
  ['ConclusionMarkers', 'formula-closing', 'Formula closing', 6, 12, 'End on the last useful thing; no summary label.'],
  ['ClosingPleasantries', 'formula-closing', 'Formula closing', 6, 12, 'End on the last useful thing; no summary label.'],
  ['SycophancyMarkers', 'sycophancy', 'Flattery', 6, 12, 'Drop the compliment, or make it specific and true.'],
  ['HedgingPhrases', 'hedging', 'Hedging', 2, 10, 'Commit to the claim, or say what it depends on.'],
  ['StackedHedges', 'hedging', 'Hedging', 3, 10, 'Commit to the claim, or say what it depends on.'],
  ['PromotionalPuffery', 'puffery', 'Puffery', 4, 16, 'Replace the praise with a fact the reader can check.'],
  ['VagueAttributions', 'vague-source', 'Vague source', 5, 15, 'Name the source, or drop the claim.'],
  ['ContrastiveFormulas', 'not-x-but-y', '"Not X, but Y"', 6, 18, 'State the positive claim directly.'],
  ['ContrastiveNegation', 'not-x-but-y', '"Not X, but Y"', 4, 18, 'State the positive claim directly.'],
  ['FillerPhrases', 'filler', 'Filler', 2, 10, 'Cut it; the sentence stands without it.'],
  ['Metacommentary', 'signposting', 'Signposting', 3, 12, 'Cut the announcement and say the thing.'],
  ['UrgencyInflation', 'urgency', 'Inflated urgency', 3, 12, 'Say why it matters now, with a reason or a date.'],
  ['VerbTricolon', 'triad', 'Rule of three', 3, 12, 'Use the number of items you actually have.'],
];

/** The few YAML shapes vale rules use: `key: value`, and `tokens:` or `exceptions:` lists. */
function parseRule(text) {
  const rule = { tokens: [], exceptions: [] };
  let list = null;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/\s+#.*$/, '');
    if (!line.trim() || line.trim().startsWith('#') || line.trim() === '---') continue;
    const item = /^\s*-\s+(.*)$/.exec(line);
    if (item && list) {
      rule[list].push(unquote(item[1].trim()));
      continue;
    }
    const pair = /^([a-z]+):\s*(.*)$/.exec(line);
    if (!pair) continue;
    const [, key, value] = pair;
    if (key === 'tokens' || key === 'exceptions') list = key;
    else {
      list = null;
      rule[key] = unquote(value.trim());
    }
  }
  return rule;
}

function unquote(value) {
  if (value.startsWith('"') && value.endsWith('"')) return value.slice(1, -1).replace(/\\\\/g, '\u0000').replace(/\\"/g, '"').replace(/\u0000/g, '\\');
  if (value.startsWith("'") && value.endsWith("'")) return value.slice(1, -1).replace(/''/g, "'");
  return value;
}

/**
 * Tokens left out after calibrating on human prose (test/calibration.md): the tricolons built on pronouns, modals,
 * "to" or a bare "-s" (they match any list of clauses), the bare "of course", "absolutely" and "certainly", and the
 * ", no …" negation branch (", no less").
 */
function keep(file, token) {
  if (file === 'VerbTricolon') return token.startsWith(String.raw`\b(?:\w+ly )?\w+ing `) || token.startsWith(String.raw`\b(?:\w+ly )?\w+ed `);
  if (file === 'SycophancyMarkers') return !/^(of course|absolutely|certainly)$/i.test(token.trim());
  if (file === 'ContrastiveNegation') return !token.startsWith(', no');
  return true;
}

/** A vale token (RE2 syntax) as a JS regex source, or null when JS can't compile it. */
function jsToken(token) {
  let source = token;
  let flags = '';
  if (source.startsWith('(?i)')) {
    source = source.slice(4);
    flags = 'i';
  }
  try {
    new RegExp(source, `g${flags}`);
    return { source, insensitive: flags === 'i' };
  } catch {
    return null;
  }
}

function slopWords() {
  const python = readFileSync(join(SOURCES, 'slop-guard', 'src', 'slop_guard', 'rules', 'word', 'slop_word.py'), 'utf8');
  const words = [];
  for (const name of ['_SLOP_ADJECTIVES', '_SLOP_VERBS', '_SLOP_NOUNS']) {
    const block = new RegExp(`^${name} = \\(([\\s\\S]*?)^\\)`, 'm').exec(python)?.[1] ?? '';
    for (const match of block.matchAll(/"([^"]+)"/g)) words.push(match[1]);
  }
  return words;
}

const escape = (word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const byId = new Map();
let dropped = 0;
for (const [file, id, label, weight, cap, fix] of RULES) {
  const rule = parseRule(readFileSync(join(VALE, `${file}.yml`), 'utf8'));
  const tokens = rule.tokens
    .map((token) => token.replace(/^pattern:\s*/, ''))
    .filter((token) => !/^tag:/.test(token) && keep(file, token))
    .map(jsToken)
    .filter((token) => {
    if (!token) dropped += 1;
    return token !== null;
  });
  const insensitive = rule.ignorecase === 'true' || tokens.some((token) => token.insensitive);
  const entry = byId.get(id) ?? { id, label, weight, cap, fix, patterns: [] };
  const alternation = tokens.map((token) => token.source).join('|');
  if (alternation) entry.patterns.push({ source: rule.nonword === 'true' ? `(?:${alternation})` : `\\b(?:${alternation})\\b`, flags: insensitive ? 'gi' : 'g', from: `vale-ai-tells/${file}`, ...(rule.exceptions.length ? { exceptions: rule.exceptions } : {}) });
  byId.set(id, entry);
}
// slop-guard's words that vale's vocabulary rule doesn't already have.
const vocabulary = byId.get('ai-vocabulary');
const known = new Set(vocabulary.patterns.flatMap((pattern) => pattern.source.replace(/^\\b\(\?:|\)\\b$/g, '').split('|')).map((word) => word.toLowerCase()));
const extra = slopWords().filter((word) => !known.has(word.toLowerCase()));
if (extra.length) vocabulary.patterns.push({ source: `\\b(?:${extra.map(escape).join('|')})\\b`, flags: 'gi', from: 'slop-guard/rules/word/slop_word.py' });

const out = {
  about: 'AI-tell patterns for SEO Studio\'s reads-human check (lib/humanlint.mjs). Built by tools/build-ai-tells.mjs from tbhb/vale-ai-tells (MIT, (c) 2025-2026 Tony Burns) and eric-tramel/slop-guard (MIT, (c) 2026 Eric W. Tramel). See THIRD_PARTY.md.',
  rules: [...byId.values()],
};
writeFileSync(join(TOP, 'suite', 'style', 'ai-tells.json'), `${JSON.stringify(out, null, 1)}\n`);
console.log(`${out.rules.length} rules, ${out.rules.reduce((sum, rule) => sum + rule.patterns.length, 0)} patterns, ${extra.length} slop-guard words added, ${dropped} tokens JS can't compile left out.`);
