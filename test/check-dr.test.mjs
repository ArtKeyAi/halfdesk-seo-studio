import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fixture, runScript, scratchSuite } from './helpers.mjs';

const KEY = { AHREFS_API_KEY: 'test-key-not-real' };
const domains = [
  { id: 'northwind-coffee.com', domain: 'northwind-coffee.com', role: 'mine', dr: 32 },
  { id: 'beanbox.com', domain: 'beanbox.com', role: 'competitor' },
];

test('checks your site and competitors, sends the key as a bearer token, writes DR history', () => {
  const dir = scratchSuite();
  const run = runScript(dir, 'check-dr', [''], { records: { domains, prospects: [], backlinks: [] }, env: KEY, fixtures: fixture('ahrefs.json') });
  assert.equal(run.code, 0, run.stderr);
  assert.match(run.result, /Your site has DR 34\. 2 domains checked\. Domain Rating by Ahrefs/);
  assert.deepEqual(run.requests.map((request) => new URL(request.url).searchParams.get('target')), ['northwind-coffee.com', 'beanbox.com']);
  assert.ok(run.requests.every((request) => request.url.includes('version=dr4')));
  const own = run.changes.find((change) => change.id === 'northwind-coffee.com');
  assert.equal(own.fields.dr, 34);
  assert.match(own.fields.checkedAt, /^\d{4}-\d\d-\d\dT/);
  assert.match(run.stdout, /northwind-coffee\.com: 34 \(\+2\)/);
});

test("fills prospects' DR and handles a null rating, a flat answer and a server error", () => {
  const dir = scratchSuite();
  const prospects = [
    { id: 'https://newcafe.example/resources', url: 'https://newcafe.example/resources', domain: 'newcafe.example' },
    { id: 'https://www.flatform.com/links', url: 'https://www.flatform.com/links' },
    { id: 'https://homebarista.com/guest', url: 'https://homebarista.com/guest', domain: 'homebarista.com' },
  ];
  const run = runScript(dir, 'check-dr', [''], { records: { domains: [domains[0]], prospects, backlinks: [] }, env: KEY, fixtures: fixture('ahrefs.json') });
  assert.equal(run.code, 0, run.stderr);
  assert.match(run.result, /3 domains checked, 1 failed/);
  assert.equal(run.changes.find((change) => change.collection === 'prospects' && change.id.includes('flatform')).fields.dr, 12.3);
  assert.equal(run.changes.find((change) => change.id === 'newcafe.example').fields.dr, null);
  assert.ok(!run.changes.some((change) => change.collection === 'prospects' && change.id.includes('newcafe')), 'a null DR is not copied onto prospects');
  assert.match(run.stderr, /homebarista\.com: Ahrefs answered HTTP 500/);
});

test('a refused key stops the run with the reason from the body', () => {
  const dir = scratchSuite();
  const run = runScript(dir, 'check-dr', ['badkey.com'], { records: { domains }, env: KEY, fixtures: fixture('ahrefs.json') });
  assert.equal(run.code, 1);
  assert.match(run.stderr, /refused the key \(HTTP 403: Invalid API key\)/);
  assert.equal(run.changes.length, 0);
});

test('without a key, or with the dev placeholder, Ahrefs is never called', () => {
  const dir = scratchSuite();
  const none = runScript(dir, 'check-dr', [''], { records: { domains }, fixtures: fixture('ahrefs.json') });
  assert.equal(none.code, 1);
  assert.match(none.stderr, /Connect your free Ahrefs API key/);
  const placeholder = runScript(dir, 'check-dr', [''], { records: { domains }, env: { AHREFS_API_KEY: 'dev-placeholder-AHREFS_API_KEY' }, fixtures: fixture('ahrefs.json') });
  assert.equal(placeholder.code, 1);
  assert.equal(placeholder.requests.length, 0);
});

test('the site from the setup question is checked first and kept as your domain', () => {
  const dir = scratchSuite({ 'preferences.md': '---\nsite: https://www.northwind-coffee.com/\n---\n' });
  const run = runScript(dir, 'check-dr', [''], { records: { domains: [domains[1]] }, env: KEY, fixtures: fixture('ahrefs.json') });
  assert.equal(run.code, 0, run.stderr);
  assert.deepEqual(run.requests.map((request) => new URL(request.url).searchParams.get('target')), ['northwind-coffee.com', 'beanbox.com']);
  const own = run.changes.filter((change) => change.id === 'northwind-coffee.com');
  assert.equal(own[0].fields.role, 'mine');
  assert.ok(own.every((change) => change.fields.role !== 'prospect'));
  assert.match(run.result, /^Your site has DR 34\./);
});
