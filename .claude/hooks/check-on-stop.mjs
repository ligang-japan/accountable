// Stop hook: runs `npm run check:quick` when Claude finishes a turn.
// On failure it blocks the stop once and sends the output back to Claude to fix.
// If Claude is already continuing because of this hook (stop_hook_active), it lets
// Claude stop, so a failure it can't fix can't loop forever.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const MAX_OUTPUT = 6000; // characters of the failure sent back, from the end

const input = JSON.parse(readFileSync(0, 'utf8') || '{}');
if (input.stop_hook_active) process.exit(0);

const run = spawnSync('npm', ['run', 'check:quick'], {
  cwd: process.env.CLAUDE_PROJECT_DIR || process.cwd(),
  encoding: 'utf8',
  shell: process.platform === 'win32',
});
if (run.status === 0) process.exit(0);

const output = `${run.stdout ?? ''}${run.stderr ?? ''}`.trim();
process.stderr.write(
  `npm run check:quick failed. Fix the cause, then run it again to confirm.\n\n${output.slice(-MAX_OUTPUT)}\n`,
);
process.exit(2);
