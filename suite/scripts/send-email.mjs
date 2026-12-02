// Send email: `node scripts/send-email.mjs <id>`. Gated (send): the app runs it only after you approve the email. It
// sends one outreach email (an `outreach` row and its file in pitches/) as plain text, by your mail server (SMTP,
// through the vendored nodemailer, MIT-0) or Resend's API. It checks the text once more and refuses an email under the
// reads-human bar, and it stops a follow-up when the prospect already replied, won or lost. Then the email is marked
// sent, the prospect contacted, and its next follow-up date set.
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { checkText, readBannedWords } from '../lib/humanlint.mjs';
import { request } from '../lib/http.mjs';
import { frontMatter } from '../lib/markdown.mjs';
import { humanBar } from '../lib/prefs.mjs';
import { fail, finish, now, readRecords, upsert } from '../lib/records.mjs';

const id = String(process.argv[2] ?? '').trim();
if (!id) fail('Give the email to send (its id in Outreach). Nothing was sent.');
const records = readRecords();
const email = (records.outreach ?? []).find((row) => row.id === id);
if (!email) fail(`There's no outreach email "${id}". Nothing was sent.`);
if (email.status === 'sent' || email.status === 'replied') fail(`"${email.subject ?? id}" was already sent. Nothing was sent again.`);
const prospect = (records.prospects ?? []).find((row) => row.url === email.prospect || row.id === email.prospect);
if (Number(email.step) > 1 && prospect && ['replied', 'won', 'lost'].includes(prospect.status)) {
  upsert('outreach', id, { status: 'stopped' });
  finish(`Not sent: ${prospect.domain ?? 'the prospect'} is ${prospect.status} already, so the sequence stopped.`);
  process.exit(0);
}
const file = email.file || `pitches/${id}.md`;
if (!existsSync(file)) fail(`There's no ${file}. Nothing was sent.`);
const source = readFileSync(file, 'utf8');
const { fields, body } = frontMatter(source);
const to = String(email.to || fields.to || prospect?.contact || '').trim();
const subject = String(email.subject || fields.subject || '').trim();
if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) fail(`"${to || 'no address'}" isn't an email address. Find the contact first. Nothing was sent.`);
if (!subject) fail('The email has no subject. Nothing was sent.');
// What the approval showed (To, Subject) is what goes out: an email changed since then waits for a new approval.
const approvedTo = String(process.argv[3] ?? '').trim();
const approvedSubject = String(process.argv[4] ?? '').trim();
if (approvedTo && approvedTo.toLowerCase() !== to.toLowerCase()) fail(`Not sent: the email now goes to ${to}, not ${approvedTo} as approved. Send it again to approve it.`);
if (approvedSubject && approvedSubject !== subject) fail(`Not sent: its subject is now "${subject}", not "${approvedSubject}" as approved. Send it again to approve it.`);

const bar = humanBar();
const human = checkText(source, { kind: 'email', bar, banned: readBannedWords() });
if (!human.passed) {
  upsert('outreach', id, { humanScore: human.score });
  fail(`Not sent: it reads human ${human.score}, under your bar of ${bar}. ${human.summary} Revise it and check it again.`);
}

const env = (name) => {
  const value = process.env[name]?.trim();
  return value && !value.startsWith('dev-placeholder-') ? value : '';
};
const from = env('EMAIL_FROM');
if (!from) fail('Set "Send outreach as" in More → Connect (such as "Sam Lee <sam@example.com>"). Nothing was sent.');
const text = body.replace(/^\s+/, '').replace(/\r\n/g, '\n');

let via;
try {
  if (env('RESEND_API_KEY')) {
    const response = await request('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${env('RESEND_API_KEY')}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from, to: [to], subject, text }),
      timeout: 30_000,
    });
    if (response.status >= 300) throw new Error(`Resend refused it (HTTP ${response.status}): ${response.text.slice(0, 200)}`);
    via = 'Resend';
  } else {
    if (!env('SMTP_HOST')) throw new Error('Set up a mail server (or a Resend key) in More → Connect.');
    const nodemailer = createRequire(import.meta.url)('../vendor/nodemailer/lib/nodemailer.js');
    const port = Number(env('SMTP_PORT')) || 587;
    const transport = nodemailer.createTransport({
      host: env('SMTP_HOST'),
      port,
      secure: port === 465,
      auth: env('SMTP_USER') ? { user: env('SMTP_USER'), pass: env('SMTP_PASSWORD') } : undefined,
      connectionTimeout: 20_000,
      greetingTimeout: 20_000,
      socketTimeout: 30_000,
      ...(process.env.SEO_STUDIO_ALLOW_LOCAL === '1' ? { ignoreTLS: true } : {}),
    });
    await transport.sendMail({ from, to, subject, text });
    via = env('SMTP_HOST');
  }
} catch (error) {
  fail(`Not sent: ${error.message}`);
}

const sentAt = now();
upsert('outreach', id, { status: 'sent', sentAt, humanScore: human.score, to, subject });
if (prospect) {
  const step = Math.max(Number(prospect.step) || 0, Number(email.step) || 1);
  const next = (records.outreach ?? []).filter((row) => row.prospect === email.prospect && Number(row.step) === step + 1 && row.status === 'draft')[0];
  upsert('prospects', prospect.id, { step, ...(['found', 'qualified'].includes(prospect.status) ? { status: 'contacted' } : {}), nextFollowUp: next?.sendAfter ?? '' });
}
finish(`Sent "${subject}" to ${to} by ${via}.`);
