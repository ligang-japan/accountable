// `npm run dev`: install what's missing, then start the backend and the frontend together (R1.1).
// Plain Node so it works the same on Mac, Linux and Windows.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const isWindows = process.platform === 'win32';
const API_PORT = 8000;
const WEB_PORT = 5173;
const ADDRESS = `http://127.0.0.1:${WEB_PORT}`;

function fail(message) {
  console.error(`\n${message}\n`);
  process.exit(1);
}

function run(cmd, args) {
  const result = spawnSync(cmd, args, { cwd: root, stdio: 'inherit', shell: isWindows });
  if (result.status !== 0) fail(`"${cmd} ${args.join(' ')}" failed. Check the messages above, then run npm run dev again.`);
}

const major = Number(process.versions.node.split('.')[0]);
if (major < 24) fail(`Accountable needs Node.js 24 or later. You have ${process.version}. Install it from https://nodejs.org and try again.`);

const uv = spawnSync('uv', ['--version'], { shell: isWindows });
if (uv.status !== 0) fail('Accountable needs uv to run its backend. Install it from https://docs.astral.sh/uv/getting-started/installation/ and try again.');

if (!existsSync(join(root, 'node_modules', 'concurrently')) || !existsSync(join(root, 'node_modules', 'vite'))) {
  console.log('Installing the frontend packages (first run only)...');
  run('npm', ['install']);
}
if (!existsSync(join(root, '.venv'))) {
  console.log('Installing the backend packages (first run only)...');
  run('uv', ['sync']);
}

const { default: concurrently } = await import('concurrently');

const { result } = concurrently(
  [
    { name: 'api', command: `uv run uvicorn backend.app.main:app --host 127.0.0.1 --port ${API_PORT}`, prefixColor: 'cyan' },
    { name: 'web', command: 'npm run dev --workspace frontend', prefixColor: 'green' },
  ],
  { cwd: root, killOthersOn: ['failure', 'success'], prefix: 'name' },
);

// Print the address once both servers answer.
const started = Date.now();
async function up(url) {
  try { return (await fetch(url)).ok; } catch { return false; }
}
(async () => {
  while (Date.now() - started < 120_000) {
    if (await up(`http://127.0.0.1:${API_PORT}/api/health`) && await up(ADDRESS)) {
      console.log(`\n  Accountable is running. Open ${ADDRESS} in your browser.\n  Press Ctrl+C to stop.\n`);
      return;
    }
    await new Promise((r) => setTimeout(r, 500));
  }
})();

result.catch(() => process.exit(1));
