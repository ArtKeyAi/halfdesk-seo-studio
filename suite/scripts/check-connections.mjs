// Check connections: `node scripts/check-connections.mjs`. Which services are connected, by sign-in or by key, through
// the connection helper (it never waits, and this action never sees a password). The publish folder and the sender are
// settings, read from the environment. Prints a JSON list and a RESULT line; Settings shows it, with Connect beside
// what's missing.
import { real } from '../lib/connections.mjs';
import { output } from '../lib/records.mjs';
import { connect } from '../lib/services.mjs';

// In Halfdesk the helper says whether each one is connected; outside it (a run by hand) a service counts as connected
// when its key is in the environment.
const SERVICES = [
  { id: 'ahrefs', title: 'Ahrefs', for: 'Domain Rating, from the free API key.', keys: ['AHREFS_API_KEY'] },
  { id: 'wordpress', title: 'WordPress', for: 'Publishing posts.', keys: ['WORDPRESS_URL'] },
  { id: 'ghost', title: 'Ghost', for: 'Publishing posts.', keys: ['GHOST_URL'] },
  { id: 'gmail', title: 'Gmail', for: 'Sending outreach, with an app password.', keys: ['GMAIL_ADDRESS'] },
  { id: 'resend', title: 'Resend', for: 'Sending outreach.', keys: ['RESEND_API_KEY'] },
  { id: 'smtp', title: 'Mail server', for: 'Sending outreach from any mailbox.', keys: ['SMTP_HOST'] },
  { id: 'dataforseo', title: 'DataForSEO', for: 'Paid rankings and search volumes (optional).', keys: ['DATAFORSEO_LOGIN'] },
  // Sign-in only (no key): outside Halfdesk there's nothing to look for, so it shows as not connected there.
  { id: 'tinyfish', title: 'TinyFish', for: 'Free web search and page reading for research (optional).', keys: [] },
];

const connections = [];
for (const item of SERVICES) {
  const connection = process.env.HALFDESK_SERVICES_URL ? await connect(item.id, { wait: false }) : item.keys.length > 0 && item.keys.every((name) => real(process.env[name])) ? { via: 'key' } : null;
  const how = connection?.via === 'mcp' ? 'Signed in.' : connection ? 'Key set.' : '';
  connections.push({ id: item.id, service: item.id, title: item.title, ready: Boolean(connection), detail: how ? `${how} ${item.for}` : item.for });
}
const folder = real(process.env.PUBLISH_DIR);
connections.push({ id: 'folder', key: 'PUBLISH_DIR', title: 'Publish folder', ready: Boolean(folder), detail: folder ? `Posts are written as Markdown to ${folder}.` : 'Or publish Markdown to a folder (a static site or a git repository).' });
const sender = real(process.env.EMAIL_FROM);
connections.push({ id: 'sender', key: 'EMAIL_FROM', title: 'Send outreach as', ready: Boolean(sender), detail: sender ? `Emails go out as ${sender}.` : 'The sender on outreach emails. Gmail uses its own address.' });

const ready = connections.filter((connection) => connection.ready && connection.service).map((connection) => connection.title);
output({ connections });
console.log(`RESULT: ${ready.length === 0 ? 'Nothing connected yet: SEO Studio runs on free sources until you connect a service.' : `Connected: ${ready.join(', ')}.`}`);
