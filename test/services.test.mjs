// The connection helper: scripts reach a service through a fake Halfdesk (HALFDESK_SERVICES_URL), connected by MCP
// sign-in or not at all. Nothing leaves 127.0.0.1.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { test } from 'node:test';
import { DOCUMENTS } from '../tools/demo-docs.mjs';
import { fixture, runAsync, scratchSuite } from './helpers.mjs';

/** A fake Halfdesk connection helper: `connections` by service id (`{ via: 'mcp' }` or `{ via: 'key', keys }`). */
function fakeHalfdesk(connections) {
  const calls = [];
  const server = createServer(async (request, response) => {
    let body = '';
    for await (const chunk of request) body += chunk;
    const url = new URL(request.url, 'http://127.0.0.1');
    const [service, , tool] = url.pathname.split('/').filter(Boolean).map(decodeURIComponent);
    calls.push({ method: request.method, service, tool, wait: url.searchParams.get('wait'), auth: request.headers.authorization, args: body ? JSON.parse(body) : null });
    const send = (status, value) => {
      response.writeHead(status, { 'content-type': 'application/json' });
      response.end(JSON.stringify(value));
    };
    if (!connections[service]) return send(409, { error: 'not_connected', message: `${service} isn't connected.` });
    if (request.method === 'GET') return send(200, { service, ...connections[service] });
    return send(200, { content: [{ type: 'text', text: 'Email sent.' }] });
  });
  return new Promise((resolve) =>
    server.listen(0, '127.0.0.1', () =>
      resolve({
        env: { HALFDESK_SERVICES_URL: `http://127.0.0.1:${server.address().port}`, HALFDESK_SERVICES_TOKEN: 'test-token' },
        calls,
        close: () => new Promise((done) => server.close(done)),
      }),
    ),
  );
}

test('Resend by sign-in sends through its MCP tool; Ahrefs by sign-in stops Check DR with one clear line', async () => {
  const halfdesk = await fakeHalfdesk({ resend: { via: 'mcp' }, ahrefs: { via: 'mcp' } });
  try {
    const prospect = 'https://cafeculturemonthly.example-mag.com/contributors';
    const records = {
      outreach: [{ id: 'cafeculture-1', prospect, step: 1, status: 'draft', file: 'pitches/cafeculture-1.md' }],
      prospects: [{ id: prospect, url: prospect, status: 'qualified', contact: 'submissions@cafeculturemonthly.example-mag.com' }],
    };
    const dir = scratchSuite({ 'pitches/cafeculture-1.md': DOCUMENTS['pitches/cafeculture-1.md'] });
    const sent = await runAsync(dir, 'send-email', ['cafeculture-1'], { records, env: { ...halfdesk.env, EMAIL_FROM: 'Sam <sam@northwind-coffee.example>' } });
    assert.equal(sent.code, 0, sent.stderr);
    assert.match(sent.result, /by Resend/);
    const call = halfdesk.calls.find((entry) => entry.method === 'POST');
    assert.equal(call.service, 'resend');
    assert.equal(call.tool, 'send-email');
    assert.equal(call.auth, 'Bearer test-token');
    assert.equal(call.args.to.length, 1);
    assert.match(call.args.to[0], /^submissions@cafeculturemonthly\./);
    assert.equal(call.args.from, 'Sam <sam@northwind-coffee.example>');
    assert.match(call.args.text, /dark roast/i);
    assert.ok(halfdesk.calls.filter((entry) => entry.method === 'GET').every((entry) => entry.wait === '0'), 'sending never waits for a connection');
    assert.equal(sent.changes.find((change) => change.collection === 'outreach').fields.status, 'sent');

    const dr = await runAsync(scratchSuite(), 'check-dr', [''], { records: { domains: [{ id: 'northwind-coffee.com', domain: 'northwind-coffee.com', role: 'mine' }] }, env: halfdesk.env, fixtures: fixture('ahrefs.json') });
    assert.equal(dr.code, 1);
    assert.match(dr.stderr, /^Ahrefs is connected by sign-in, which Check DR can't use: add your free Ahrefs API key instead/);
    assert.equal(dr.requests.length, 0);
  } finally {
    await halfdesk.close();
  }
});

test('nothing to send with: the email stays a draft', async () => {
  const halfdesk = await fakeHalfdesk({});
  try {
    const prospect = 'https://cafeculturemonthly.example-mag.com/contributors';
    const records = { outreach: [{ id: 'cafeculture-1', prospect, step: 1, status: 'draft', file: 'pitches/cafeculture-1.md' }], prospects: [{ id: prospect, url: prospect, status: 'qualified', contact: 'submissions@cafeculturemonthly.example-mag.com' }] };
    const dir = scratchSuite({ 'pitches/cafeculture-1.md': DOCUMENTS['pitches/cafeculture-1.md'] });
    const run = await runAsync(dir, 'send-email', ['cafeculture-1'], { records, env: halfdesk.env });
    assert.equal(run.code, 1);
    assert.match(run.stderr, /Not sent: connect Gmail, Resend or a mail server first/);
    assert.deepEqual(halfdesk.calls.map((entry) => entry.service), ['resend', 'gmail', 'smtp']);
    assert.equal(run.changes.length, 0);
  } finally {
    await halfdesk.close();
  }
});
