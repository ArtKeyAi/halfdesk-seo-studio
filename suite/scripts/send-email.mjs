// Send email: `node scripts/send-email.mjs <id>`. Gated (send): the app runs it only after you approve the email. It
// sends one outreach email (an `outreach` row and its file in pitches/) as plain text, by Resend (its MCP server or its
// API), Gmail or your mail server (SMTP, through the vendored nodemailer, MIT-0). It checks the text once more and
// refuses an email under the reads-human bar, and it stops a follow-up when the prospect already replied, won or lost.
// Then the email is marked sent, the prospect contacted, and its next follow-up date set.
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { real, service } from '../lib/connections.mjs';
import { checkText, readBannedWords } from '../lib/humanlint.mjs';
import { request } from '../lib/http.mjs';
import { frontMatter } from '../lib/markdown.mjs';
import { humanBar, preferences } from '../lib/prefs.mjs';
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

// The mailer: Resend (by sign-in or key), Gmail (its mail server, with an app password) or your own mail server, the
// first one connected. None of them waits: an email that can't go out stays a draft.
const resend = await service('resend', ['RESEND_API_KEY'], { wait: false });
const gmail = resend ? null : await service('gmail', ['GMAIL_ADDRESS', 'GMAIL_APP_PASSWORD'], { wait: false });
const smtp = resend || gmail ? null : await service('smtp', ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASSWORD', 'EMAIL_FROM'], { wait: false, required: ['SMTP_HOST'] });
if (!resend && !gmail && !smtp) fail('Not sent: connect Gmail, Resend or a mail server first (Settings → Connections).');
const senderName = String(preferences().senderName ?? '').replace(/["<>]/g, '').trim();
const from = real(smtp?.keys.EMAIL_FROM || process.env.EMAIL_FROM) || (gmail ? (senderName ? `"${senderName}" <${gmail.keys.GMAIL_ADDRESS}>` : gmail.keys.GMAIL_ADDRESS) : '');
if (!from) fail(`Set "Send outreach as" in Settings → Connections (such as "Sam Lee <sam@example.com>"${resend ? ', on a domain you verified in Resend' : ''}). Nothing was sent.`);
const text = body.replace(/^\s+/, '').replace(/\r\n/g, '\n');

function sendSmtp({ host, port, user, pass }) {
  const nodemailer = createRequire(import.meta.url)('../vendor/nodemailer/lib/nodemailer.js');
  const transport = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: user ? { user, pass } : undefined,
    connectionTimeout: 20_000,
    greetingTimeout: 20_000,
    socketTimeout: 30_000,
    ...(process.env.SEO_STUDIO_ALLOW_LOCAL === '1' ? { ignoreTLS: true } : {}),
  });
  return transport.sendMail({ from, to, subject, text });
}

let via;
try {
  if (resend?.via === 'mcp') {
    // Resend's MCP server: its send-email tool takes from, to (a list), subject and text.
    // https://github.com/resend/resend-mcp/blob/main/src/tools/emails.ts
    await resend.call('send-email', { from, to: [to], subject, text });
    via = 'Resend';
  } else if (resend) {
    const response = await request('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${resend.keys.RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from, to: [to], subject, text }),
      timeout: 30_000,
    });
    if (response.status >= 300) throw new Error(`Resend refused it (HTTP ${response.status}): ${response.text.slice(0, 200)}`);
    via = 'Resend';
  } else if (gmail) {
    // Gmail's mail server takes the address and an app password (Google shows it in groups of four).
    await sendSmtp({ host: 'smtp.gmail.com', port: 465, user: gmail.keys.GMAIL_ADDRESS, pass: gmail.keys.GMAIL_APP_PASSWORD.replace(/\s+/g, '') });
    via = 'Gmail';
  } else {
    await sendSmtp({ host: smtp.keys.SMTP_HOST, port: Number(smtp.keys.SMTP_PORT) || 587, user: smtp.keys.SMTP_USER, pass: smtp.keys.SMTP_PASSWORD });
    via = smtp.keys.SMTP_HOST;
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
