// Packs the suite: copies THIRD_PARTY.md and third_party/ into suite/ (the copied code's licences must travel with
// it in the .dsuite), then runs `halfdesk pack`. `node tools/pack.mjs [--out <file-or-folder>]` from the project's top.
// It uses the CLI built in the app checkout beside the suites (`../../app/packages/cli/dist/cli.mjs`) when there is
// one, since it knows the newest catalog; otherwise the project's own `halfdesk` from node_modules.
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const TOP = join(dirname(fileURLToPath(import.meta.url)), '..');
rmSync(join(TOP, 'suite', 'third_party'), { recursive: true, force: true });
cpSync(join(TOP, 'third_party'), join(TOP, 'suite', 'third_party'), { recursive: true });
cpSync(join(TOP, 'THIRD_PARTY.md'), join(TOP, 'suite', 'THIRD_PARTY.md'));
const passed = process.argv.slice(2);
const built = join(TOP, '..', '..', 'app', 'packages', 'cli', 'dist', 'cli.mjs');
const out = existsSync(built)
  ? execFileSync(process.execPath, [built, 'pack', '--json', ...passed], { cwd: TOP, encoding: 'utf8' })
  : execFileSync(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['halfdesk', 'pack', '--json', ...passed], { cwd: TOP, encoding: 'utf8', shell: process.platform === 'win32' });
console.log(out.trim());
