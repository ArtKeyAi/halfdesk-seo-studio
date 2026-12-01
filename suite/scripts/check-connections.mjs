// Check connections: `node scripts/check-connections.mjs`. Which connections are set up, from the keys this action
// can see. It never prints a key's value. A reserved key (a password or token) reaches only its gated action, so a
// connection is reported by its partner that isn't reserved (an address, a user, a sender), and its secret is
// checked when it's used. Prints a JSON list and a RESULT line.
import { output } from './lib/records.mjs';

const set = (name) => {
  const value = process.env[name]?.trim();
  return Boolean(value) && !value.startsWith('dev-placeholder-');
};

const connections = [
  { id: 'ahrefs', title: 'Ahrefs (Domain Rating)', ready: set('AHREFS_API_KEY'), detail: set('AHREFS_API_KEY') ? 'Key set. Check DR will use it.' : 'Add your free Ahrefs API key to track Domain Rating.' },
  {
    id: 'wordpress',
    title: 'WordPress',
    ready: set('WORDPRESS_URL') && set('WORDPRESS_USER'),
    detail: set('WORDPRESS_URL') && set('WORDPRESS_USER') ? 'Address and user set; the application password is checked when you publish.' : 'Add the WordPress address, user and an application password to publish there.',
  },
  { id: 'ghost', title: 'Ghost', ready: set('GHOST_URL'), detail: set('GHOST_URL') ? 'Address set; the Admin API key is checked when you publish.' : 'Add the Ghost address and an Admin API key to publish there.' },
  { id: 'folder', title: 'Publish folder', ready: set('PUBLISH_DIR'), detail: set('PUBLISH_DIR') ? 'Posts are written as Markdown to your publish folder.' : 'Or pick a folder (a static site or a git repository) for Markdown posts.' },
  {
    id: 'email',
    title: 'Outreach email',
    ready: set('EMAIL_FROM') && (set('SMTP_HOST') || set('SMTP_USER')),
    detail: set('EMAIL_FROM') && set('SMTP_HOST') ? 'Mail server and sender set; the password is checked when you send.' : set('EMAIL_FROM') ? 'Sender set. Add a mail server, or a Resend key, to send.' : 'Add a sender and a mail server (or a Resend key) to send outreach.',
  },
  { id: 'dataforseo', title: 'DataForSEO (optional, paid)', ready: null, detail: 'Optional. Its login is checked when you approve a purchase.' },
];

const ready = connections.filter((connection) => connection.ready === true).map((connection) => connection.title.replace(/ \(.*\)$/, ''));
output({ connections });
console.log(`RESULT: ${ready.length === 0 ? 'Nothing connected yet: SEO Studio runs on free sources until you add a connection.' : `Connected: ${ready.join(', ')}.`}`);
