import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { bannedWords, checkText } from '../suite/lib/humanlint.mjs';
import { DOCUMENTS } from '../tools/demo-docs.mjs';
import { FIXTURES } from './helpers.mjs';

// test/fixtures/ai-post.md is a synthetic, deliberately unedited model-style post (written for this test).
test('unedited model-style text falls under the default bar; the demo post clears it', () => {
  const ai = checkText(readFileSync(join(FIXTURES, 'ai-post.md'), 'utf8'), { bar: 86 });
  assert.ok(ai.score < 60, `AI post scored ${ai.score}`);
  assert.ok(ai.findings.some((finding) => finding.rule === 'formula-opening'));
  const human = checkText(DOCUMENTS['posts/cold-brew-ratio/post.md'], { bar: 86 });
  assert.ok(human.passed, `demo post scored ${human.score}`);
});

test('emails are stricter: template lines, emoji and bold count', () => {
  const email = checkText("---\nto: a@b.c\nsubject: Hi\n---\n\nHi Sam,\n\nI hope you're doing well! I'm reaching out because I recently came across your article. **Quick question** 🚀\n\nI look forward to hearing from you.\n", { kind: 'email', bar: 86 });
  assert.ok(!email.passed, `template email scored ${email.score}`);
  for (const rule of ['email-template', 'email-emoji', 'email-formatting']) assert.ok(email.findings.some((finding) => finding.rule === rule), rule);
});

test('long human-style text is judged per 600 words, and spaced en dashes are not a habit', () => {
  const paragraph = 'We weigh the beans – always – before we grind them. Then the water. It takes ten seconds and it makes the next cup repeatable, which matters more than any single cup. ';
  const long = checkText(`# Notes\n\n${paragraph.repeat(60)}`, { bar: 86 });
  assert.equal(long.findings.filter((finding) => finding.rule === 'em-dash').length, 0);
});

// The audit's sample (QA, 2026-12-02): "artisanal" was in Words we never use but went unflagged, and "seamless" counted
// twice, once per list it is on.
const SAMPLE = "In today's fast-paced digital landscape, let's delve into the rich tapestry of unlocking pour-over coffee mastery. Not only does it elevate your morning ritual, but it's also a true game-changer for artisanal home brewers—delivering seamless, transformative flavor in every single cup.";

test('bannedWords reads the voice list: quoted words, comma lists and the onboarding format', () => {
  const voice = '---\ntone: plain-spoken\n---\n\n# How we write\n\n- Short paragraphs. One idea each.\n\n## Words we never use\n\n- "Elevate", "unlock", "game-changer" (we don\'t say it).\n- "Perfect cup". There isn\'t one.\n- craft\n- synergy, best-in-class\n\n## How we describe ourselves\n\nA roastery, "artisan" or not.\n';
  assert.deepEqual(bannedWords(voice), ['elevate', 'unlock', 'game-changer', 'perfect cup', 'craft', 'synergy', 'best-in-class']);
  assert.deepEqual(bannedWords('# Voice\n\nNo list here.\n'), []);
});

test("the person's banned words are flagged, and a word on two lists counts once", () => {
  const result = checkText(SAMPLE, { kind: 'post', bar: 86, banned: ['artisanal', 'craft'] });
  const banned = result.findings.filter((finding) => finding.rule === 'banned-word');
  assert.deepEqual(banned.map((finding) => finding.text.toLowerCase()), ['artisanal']);
  assert.equal(result.findings.filter((finding) => finding.text.toLowerCase() === 'seamless').length, 1, 'seamless once');
  assert.ok(result.findings.some((finding) => finding.rule === 'formula-opening'), 'a longer tell around a listed word still counts');
  // A banned word on a general list too ("elevate") reads as the person's own rule, once.
  const elevate = checkText(SAMPLE, { banned: ['elevate'] }).findings.filter((finding) => finding.text.toLowerCase() === 'elevate');
  assert.deepEqual(elevate.map((finding) => finding.rule), ['banned-word']);
  assert.ok(!checkText('Our craftsmanship shows.', { banned: ['craft'] }).findings.some((finding) => finding.rule === 'banned-word'), 'whole words only');
  const inflected = checkText('Unlocking flavour, elevating mornings, unlocked crafts.', { banned: ['unlock', 'elevate', 'craft'] }).findings.filter((finding) => finding.rule === 'banned-word');
  assert.deepEqual(inflected.map((finding) => finding.text.toLowerCase()), ['unlocking', 'elevating', 'unlocked', 'crafts']);
});
