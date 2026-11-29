// `npm run seed`: delete all data and write the sample data again (R1.4).
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const result = spawnSync('uv', ['run', 'python', '-m', 'backend.app.seed'], {
  cwd: root,
  stdio: 'inherit',
  shell: process.platform === 'win32',
});
if (result.error) console.error('Could not run uv. Install it from https://docs.astral.sh/uv/ and try again.');
process.exit(result.status ?? 1);
