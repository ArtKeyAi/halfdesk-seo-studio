import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { checkText } from '../suite/lib/humanlint.mjs';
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
