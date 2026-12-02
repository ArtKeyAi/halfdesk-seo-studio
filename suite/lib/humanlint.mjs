// The reads-human check: how much a text sounds like unedited model output, as a score from 0 to 100 with every
// finding's line and what to do instead. It looks for the known AI tells (style/ai-tells.json: vocabulary, stock
// phrases, formula openings and closings, flattery, hedging, puffery, vague sources, "not X but Y", filler,
// signposting, the rule of three) and measures what a word list can't: em-dash habits, flat sentence rhythm, uniform
// paragraphs and repeated sentence openers. Emails get stricter checks (emoji, bold, headings, length).
//
// It scores writing quality and voice. It doesn't detect or fight AI detectors, and it never changes a text.
// Thresholds for the rhythm and em-dash measures follow eric-tramel/slop-guard (MIT): see THIRD_PARTY.md.
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { frontMatter, plainText } from './markdown.mjs';
import { readability } from './readability.mjs';

let compiled;
function rules() {
  if (compiled) return compiled;
  const file = fileURLToPath(new URL('../style/ai-tells.json', import.meta.url));
  const spec = JSON.parse(readFileSync(file, 'utf8'));
  compiled = spec.rules.map((rule) => ({
    ...rule,
    patterns: rule.patterns.map((pattern) => ({ regex: new RegExp(pattern.source, pattern.flags), exceptions: (pattern.exceptions ?? []).map((text) => text.toLowerCase()) })),
  }));
  return compiled;
}

const EMAIL_PHRASES = {
  id: 'email-template',
  label: 'Template email line',
  weight: 6,
  cap: 18,
  fix: 'Write the line you would type to someone you know; say why you are writing to this person.',
  patterns: [
    /\bI hope (?:this|my) (?:email|message|note) finds you(?: well)?\b/gi,
    /\bI (?:just )?wanted to (?:reach out|touch base|follow up)\b/gi,
    /\bI (?:recently )?(?:came across|stumbled upon) your (?:recent )?(?:website|blog|site|article|post|page|piece)\b/gi,
    /\b(?:touch base|circle back)\b/gi,
    /\b(?:I look forward to hearing (?:from you|back)|Looking forward to hearing from you|Thanks in advance)\b/gi,
    /\bI(?:'m| am) reaching out\b/gi,
    /\bI hope you(?:'re| are) (?:doing well|well|having a (?:great|good|lovely) (?:day|week))\b/gi,
    /\bmutually beneficial\b/gi,
    /\b(?:value-add|win-win)\b/gi,
  ].map((regex) => ({ regex, exceptions: [] })),
};

/**
 * The words and phrases a voice document says never to use: the list under a heading such as "Words we never use".
 * Each list item gives its quoted words (`"Elevate", "unlock" (we don't say it)`), or else its comma-separated ones
 * (`elevate, artisanal`); a line that reads like a sentence is skipped. Lowercase, without duplicates.
 */
export function bannedWords(markdown) {
  const { body } = frontMatter(String(markdown ?? ''));
  const words = new Set();
  let inside = false;
  for (const line of body.split('\n')) {
    if (/^\s{0,3}#{1,6}\s/.test(line)) {
      inside = /\bnever\s+(?:use|say|write)\b|\bbanned\b|\bwords?\s+(?:we|to)\s+avoid\b/i.test(line);
      continue;
    }
    if (!inside || !line.trim()) continue;
    const item = line.replace(/^\s*(?:[-*+]|\d+[.)])\s+/, '');
    const quoted = [...item.matchAll(/["“]([^"“”]+)["”]/g)].map((match) => match[1]);
    const parts = quoted.length ? quoted : item.replace(/\([^)]*\)/g, '').split(/[,;]/);
    for (const part of parts) {
      const word = part.replace(/[`*_]/g, '').replace(/^[\s'‘]+|[\s.!?:'’]+$/g, '').toLowerCase().replace(/\s+/g, ' ');
      if (word && word.split(' ').length <= 4) words.add(word);
    }
  }
  return [...words];
}

/** The banned words of the suite's `brand/voice.md`, read from the working folder (the suite's); none without it. */
export function readBannedWords(path = 'brand/voice.md') {
  return existsSync(path) ? bannedWords(readFileSync(path, 'utf8')) : [];
}

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The rule for the person's own banned words: the most specific label, so it runs before the general lists. */
function bannedRule(words) {
  if (!words.length) return null;
  // A single word also matches its plain inflections: unlock, unlocks, unlocked, unlocking; elevate, elevating.
  const form = (word) => {
    const text = escapeRegex(word).replace(/ /g, '\\s+');
    if (word.includes(' ')) return text;
    return word.endsWith('e') ? `(?:${text}(?:s|d)?|${escapeRegex(word.slice(0, -1))}ing)` : `${text}(?:s|es|ed|ing)?`;
  };
  const alternation = [...words].sort((a, b) => b.length - a.length).map(form).join('|');
  return {
    id: 'banned-word',
    label: 'Word you never use',
    weight: 6,
    cap: 30,
    fix: 'Your voice (Voice, Words we never use) rules this word out; say it the way you would.',
    patterns: [{ regex: new RegExp(`(?<![\\p{L}\\p{N}])(?:${alternation})(?![\\p{L}\\p{N}])`, 'giu'), exceptions: [] }],
  };
}

const mean = (values) => values.reduce((sum, value) => sum + value, 0) / (values.length || 1);
function variation(values) {
  if (values.length < 2) return null;
  const average = mean(values);
  if (average === 0) return null;
  return Math.sqrt(mean(values.map((value) => (value - average) ** 2))) / average;
}
const round = (value, digits = 2) => Math.round(value * 10 ** digits) / 10 ** digits;

/** Prose lines of a Markdown body with their line numbers: no code, no front matter, no tables or images. */
function proseLines(body, offset) {
  const lines = [];
  let fenced = false;
  body.split('\n').forEach((text, index) => {
    if (/^\s*(```|~~~)/.test(text)) {
      fenced = !fenced;
      return;
    }
    if (fenced || !text.trim() || /^\s*\|/.test(text) || /^\s*!\[/.test(text) || /^\s*<[^>]+>\s*$/.test(text)) return;
    lines.push({ line: index + 1 + offset, raw: text, heading: /^\s{0,3}#{1,6}\s/.test(text), item: /^\s*([-*+]|\d+[.)])\s/.test(text), text: plainText(text).trim() });
  });
  return lines;
}

/** Sentences of prose (not headings or list items), by word count. */
function sentenceLengths(lines) {
  const prose = lines.filter((line) => !line.heading && !line.item).map((line) => line.text).join(' ');
  return prose
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"“'‘(])/)
    .map((sentence) => sentence.split(/\s+/).filter((word) => /[a-z0-9]/i.test(word)))
    .filter((words) => words.length > 0);
}

/**
 * Checks a text (Markdown, front matter allowed). `kind` is 'post' or 'email'; `bar` the score it must reach;
 * `banned` the person's own words never to use (`readBannedWords()`). Returns
 * `{ score, bar, passed, kind, stats, findings, summary }`.
 */
export function checkText(source, { kind = 'post', bar = 75, banned = [] } = {}) {
  const { body } = frontMatter(source);
  const offset = String(source).replace(/\r\n/g, '\n').split('\n').length - body.split('\n').length;
  const lines = proseLines(body, offset);
  const text = lines.map((line) => line.text).join('\n');
  const words = text.split(/\s+/).filter((word) => /[a-z0-9]/i.test(word)).length;
  const findings = [];
  const deductions = [];

  // Pattern rules, per line, so each finding has its line.
  // The person's own banned words first: a word they ruled out reads as theirs, not as a general AI tell.
  const ruleSet = [bannedRule(banned), ...rules(), ...(kind === 'email' ? [EMAIL_PHRASES] : [])].filter(Boolean);
  // Per 600 words: a long human essay has more tells in total, not more per page (calibration, test/calibration.md).
  const scale = words > 600 ? 600 / words : 1;
  // One finding per stretch of text: a word two lists share ("seamless") counts once, under the first rule. Only the
  // same stretch: a formula opening that contains a vocabulary word is still its own tell.
  const taken = new Map();
  const overlaps = (line, start, end) => (taken.get(line) ?? []).some(([from, to]) => from === start && to === end);
  for (const rule of ruleSet) {
    let hits = 0;
    for (const line of lines) {
      for (const pattern of rule.patterns) {
        pattern.regex.lastIndex = 0;
        for (const match of line.text.matchAll(pattern.regex)) {
          const found = match[0].trim();
          if (!found || pattern.exceptions.some((exception) => found.toLowerCase().includes(exception))) continue;
          if (overlaps(line.line, match.index, match.index + match[0].length)) continue;
          taken.set(line.line, [...(taken.get(line.line) ?? []), [match.index, match.index + match[0].length]]);
          hits += 1;
          findings.push({ rule: rule.id, label: rule.label, line: line.line, text: found.length > 120 ? `${found.slice(0, 117)}…` : found, fix: rule.fix });
        }
      }
    }
    if (hits > 0) deductions.push({ rule: rule.id, points: Math.min(rule.cap, Math.round(hits * scale * rule.weight)) });
  }

  // Density: a short email with four tells is worse than a long post with four. Past 1.5 tells per 100 words, each
  // extra one per 100 words costs 6 points, up to 30.
  const tells = findings.length;
  const density = words > 0 ? (tells / words) * 100 : 0;
  if (density > 1.5) deductions.push({ rule: 'tell-density', points: Math.min(30, Math.round((density - 1.5) * 6)) });

  // Em dashes: more than about one per 250 words reads as a habit (slop-guard flags more than one per 150).
  // Spaced en dashes are the usual British style, so only em dashes and double hyphens count (calibration).
  const dashes = lines.flatMap((line) => [...line.raw.matchAll(/—|\s--\s/g)].map(() => line.line));
  const dashRate = words > 0 ? (dashes.length / words) * 1000 : 0;
  if (dashes.length >= 3 && dashRate > 4) {
    deductions.push({ rule: 'em-dash', points: Math.min(10, Math.round((dashRate - 4) * 2 + 3)) });
    for (const line of [...new Set(dashes)].slice(0, 8)) findings.push({ rule: 'em-dash', label: 'Em-dash habit', line, text: '—', fix: 'Use a full stop, a comma or brackets; keep a dash for the rare aside.' });
  }

  // Rhythm: sentences of near-equal length (slop-guard: std/mean under 0.3 over at least 5 sentences).
  const sentences = sentenceLengths(lines).map((sentence) => sentence.length);
  const rhythm = variation(sentences);
  if (sentences.length >= 6 && rhythm !== null && rhythm < 0.35) {
    deductions.push({ rule: 'flat-rhythm', points: Math.round(((0.35 - rhythm) / 0.35) * 12) + 3 });
    findings.push({ rule: 'flat-rhythm', label: 'Flat rhythm', line: lines.find((line) => !line.heading)?.line ?? 1, text: `Sentences are all about ${Math.round(mean(sentences))} words long.`, fix: 'Mix short sentences with longer ones; one idea can take three words.' });
  }

  // Paragraphs of the same size.
  const paragraphs = body.split(/\n\s*\n/).map((block) => plainText(block).trim()).filter((block) => block && !/^#/.test(block)).map((block) => block.split(/\s+/).length).filter((count) => count > 8);
  const paragraphVariation = variation(paragraphs);
  if (paragraphs.length >= 6 && paragraphVariation !== null && paragraphVariation < 0.2) {
    deductions.push({ rule: 'uniform-paragraphs', points: 5 });
    findings.push({ rule: 'uniform-paragraphs', label: 'Uniform paragraphs', line: offset + 1, text: `${paragraphs.length} paragraphs of about ${Math.round(mean(paragraphs))} words each.`, fix: 'Let a paragraph be one line when it says one thing.' });
  }

  // The same opener again and again.
  const openers = sentenceLengths(lines).map((sentence) => sentence[0]?.toLowerCase().replace(/[^a-z']/g, '')).filter(Boolean);
  if (openers.length >= 10) {
    const counts = new Map();
    for (const opener of openers) counts.set(opener, (counts.get(opener) ?? 0) + 1);
    const [word, count] = [...counts].sort((a, b) => b[1] - a[1])[0];
    if (count / openers.length > 0.3) {
      deductions.push({ rule: 'repeated-opener', points: 5 });
      findings.push({ rule: 'repeated-opener', label: 'Repeated opener', line: offset + 1, text: `${count} of ${openers.length} sentences start with "${word}".`, fix: 'Start some sentences with the subject, a number or a time.' });
    }
  }

  // Emails: what a person doesn't put in a short note to a stranger.
  if (kind === 'email') {
    const emoji = lines.filter((line) => /\p{Extended_Pictographic}/u.test(line.raw));
    if (emoji.length) {
      deductions.push({ rule: 'email-emoji', points: Math.min(10, emoji.length * 5) });
      for (const line of emoji) findings.push({ rule: 'email-emoji', label: 'Emoji', line: line.line, text: line.text.slice(0, 80), fix: 'Leave emoji out of a first email.' });
    }
    const styled = lines.filter((line) => line.heading || /\*\*[^*]+\*\*|__[^_]+__/.test(line.raw));
    if (styled.length) {
      deductions.push({ rule: 'email-formatting', points: Math.min(10, styled.length * 4) });
      for (const line of styled) findings.push({ rule: 'email-formatting', label: 'Formatting in an email', line: line.line, text: line.text.slice(0, 80), fix: 'Plain sentences: no headings or bold in an email.' });
    }
    if (words > 180) {
      deductions.push({ rule: 'email-length', points: Math.min(10, Math.round((words - 180) / 20) + 3) });
      findings.push({ rule: 'email-length', label: 'Long email', line: offset + 1, text: `${words} words.`, fix: 'Keep a cold email under about 150 words.' });
    }
  }

  const exclamations = (text.match(/!/g) ?? []).length;
  if (words > 0 && exclamations >= 3 && (exclamations / words) * 1000 > 3) {
    deductions.push({ rule: 'exclamations', points: Math.min(6, exclamations) });
    findings.push({ rule: 'exclamations', label: 'Exclamation marks', line: lines.find((line) => line.text.includes('!'))?.line ?? 1, text: `${exclamations} exclamation marks.`, fix: 'Let the facts carry the energy; keep one, at most.' });
  }

  const lost = deductions.reduce((sum, deduction) => sum + deduction.points, 0);
  const score = Math.max(0, Math.min(100, Math.round(100 - lost)));
  findings.sort((a, b) => a.line - b.line);
  const reading = words > 0 ? readability(text) : null;
  const top = [...new Set(findings.map((finding) => finding.label))].slice(0, 3);
  return {
    score,
    bar,
    passed: score >= bar,
    kind,
    stats: {
      words,
      sentences: sentences.length,
      sentenceVariation: rhythm === null ? null : round(rhythm),
      emDashesPer1000: round(dashRate, 1),
      readingEase: reading?.readingEase ?? null,
    },
    deductions,
    findings: findings.slice(0, 80),
    summary: findings.length === 0 ? 'Reads human: no AI tells found.' : `${findings.length} ${findings.length === 1 ? 'tell' : 'tells'}: ${top.join(', ').toLowerCase()}.`,
  };
}
