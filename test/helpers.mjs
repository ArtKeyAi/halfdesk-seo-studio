// Runs a suite script the way the app does: cwd is suite/, the records come in through HALFDESK_RECORDS_IN and go
// out through HALFDESK_RECORDS_OUT, and the network is replaced by fixtures (SEO_STUDIO_FIXTURES) or local test
// servers (SEO_STUDIO_ALLOW_LOCAL). Never a real key: placeholders that look like keys.
import { spawn, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const SUITE = join(dirname(fileURLToPath(import.meta.url)), '..', 'suite');
export const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), 'fixtures');

/** A scratch copy of the suite's scripts and style rules, so a script's files land in a throwaway folder. */
export function scratchSuite(files = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'seo-studio-'));
  for (const folder of ['scripts', 'lib', 'vendor']) cpSync(join(SUITE, folder), join(dir, folder), { recursive: true });
  if (existsSync(join(SUITE, 'style'))) cpSync(join(SUITE, 'style'), join(dir, 'style'), { recursive: true });
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
  return dir;
}

/**
 * Runs `scripts/<name>.mjs` with args in `cwd` (a scratch suite). Returns its exit code, output, the RESULT line and
 * the record changes it wrote.
 */
export function runScript(cwd, name, args = [], { records = {}, env = {}, fixtures } = {}) {
  const work = mkdtempSync(join(tmpdir(), 'seo-studio-run-'));
  const recordsIn = join(work, 'in.json');
  const recordsOut = join(work, 'out.jsonl');
  writeFileSync(recordsIn, JSON.stringify(records));
  writeFileSync(recordsOut, '');
  const log = join(work, 'requests.jsonl');
  const fixtureEnv = {};
  if (fixtures) {
    const file = join(work, 'fixtures.json');
    writeFileSync(file, JSON.stringify(fixtures));
    fixtureEnv.SEO_STUDIO_FIXTURES = file;
    fixtureEnv.SEO_STUDIO_FIXTURES_LOG = log;
    writeFileSync(log, '');
  }
  const result = spawnSync(process.execPath, [join('scripts', `${name}.mjs`), ...args], {
    cwd,
    encoding: 'utf8',
    env: { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, HALFDESK_RECORDS_IN: recordsIn, HALFDESK_RECORDS_OUT: recordsOut, ...fixtureEnv, ...env },
    timeout: 60_000,
  });
  const changes = readFileSync(recordsOut, 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line));
  const refused = refusedChanges(changes);
  if (refused.length > 0) throw new Error(`The app would refuse ${refused.length} of ${name}'s record changes: ${refused.slice(0, 5).join(' ')}`);
  const requests = fixtures ? readFileSync(log, 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line)) : [];
  const resultLine = /^RESULT: (.*)$/m.exec(result.stdout ?? '')?.[1] ?? null;
  return { code: result.status, stdout: result.stdout, stderr: result.stderr, result: resultLine, changes, requests };
}

/** Each collection's fields in suite.yaml (one `name: { type: …, options: [...] }` line per field), by collection. */
function collections() {
  const out = {};
  let inside = false;
  let fields = null;
  let inFields = false;
  for (const line of readFileSync(join(SUITE, 'suite.yaml'), 'utf8').split(/\r?\n/)) {
    if (!line.trim() || /^\s*#/.test(line)) continue;
    if (/^\S/.test(line)) {
      inside = /^collections:\s*$/.test(line);
      continue;
    }
    if (!inside) continue;
    const collection = /^ {2}([\w-]+):\s*$/.exec(line);
    if (collection) {
      fields = out[collection[1]] = {};
      inFields = false;
    } else if (/^ {4}\S/.test(line)) inFields = /^ {4}fields:\s*$/.test(line);
    else if (inFields) {
      const field = /^ {6}([\w-]+):\s*\{(.*)\}\s*$/.exec(line);
      if (field) fields[field[1]] = { type: /\btype:\s*(\w+)/.exec(field[2])?.[1], options: (/\boptions:\s*\[([^\]]*)\]/.exec(field[2])?.[1] ?? '').split(',').map((option) => option.trim().replace(/^['"]|['"]$/g, '')) };
    }
  }
  return out;
}

const fits = ({ type, options }, value) =>
  type === 'number' ? typeof value === 'number' && Number.isFinite(value) : type === 'toggle' ? typeof value === 'boolean' : type === 'choice' ? options.includes(value) : typeof value === 'string';

/**
 * The record changes the app would refuse, as it checks a script's changes line by line: an unknown collection, a
 * field its collection doesn't declare, or a value of the wrong kind. A refused row is simply not written, so a script
 * can look fine here while the dashboard stays empty.
 */
export function refusedChanges(changes) {
  const specs = collections();
  const refused = [];
  for (const change of changes) {
    const fields = specs[change.collection];
    if (!fields) refused.push(`Unknown collection "${change.collection}".`);
    else if (change.op === 'upsert') {
      for (const [name, value] of Object.entries(change.fields ?? {})) {
        if (!fields[name]) refused.push(`${change.collection} ${change.id}: unknown field "${name}".`);
        else if (value !== null && !fits(fields[name], value)) refused.push(`${change.collection} ${change.id}: ${name} can't be ${JSON.stringify(value)}.`);
      }
    }
  }
  return refused;
}

export const fixture = (name) => JSON.parse(readFileSync(join(FIXTURES, name), 'utf8'));

/** runScript, but without blocking the event loop, so an in-process server (a mail sink, a fake Halfdesk) can answer. */
export function runAsync(cwd, name, args, options) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['-e', `import(${JSON.stringify(import.meta.url)}).then(({ runScript }) => process.stdout.write(JSON.stringify(runScript(${JSON.stringify(cwd)}, ${JSON.stringify(name)}, ${JSON.stringify(args)}, ${JSON.stringify(options)}))))`]);
    let out = '';
    let err = '';
    child.stdout.on('data', (chunk) => (out += chunk));
    child.stderr.on('data', (chunk) => (err += chunk));
    child.on('close', () => (out ? resolve(JSON.parse(out)) : reject(new Error(err.trim() || `${name} gave no result`))));
  });
}
