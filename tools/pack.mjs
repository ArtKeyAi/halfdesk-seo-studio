// Packs the suite: copies THIRD_PARTY.md and third_party/ into suite/ (the copied code's licences must travel with
// it in the .dsuite), then runs `dashagent pack`. `node tools/pack.mjs` from the project's top.
import { execFileSync } from 'node:child_process';
import { cpSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const TOP = join(dirname(fileURLToPath(import.meta.url)), '..');
rmSync(join(TOP, 'suite', 'third_party'), { recursive: true, force: true });
cpSync(join(TOP, 'third_party'), join(TOP, 'suite', 'third_party'), { recursive: true });
cpSync(join(TOP, 'THIRD_PARTY.md'), join(TOP, 'suite', 'THIRD_PARTY.md'));
const out = execFileSync(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['dashagent', 'pack', '--json'], { cwd: TOP, encoding: 'utf8', shell: process.platform === 'win32' });
console.log(out.trim());
