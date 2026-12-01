// Installs the git hooks from lefthook.yml on `npm install`.
// Skipped outside a git checkout (a deploy host, say), where there is nothing to hook into.
import { spawnSync } from 'node:child_process';

const insideGit = spawnSync('git', ['rev-parse', '--git-dir'], { stdio: 'ignore' }).status === 0;
if (insideGit) {
  const result = spawnSync('lefthook', ['install'], { stdio: 'inherit', shell: process.platform === 'win32' });
  process.exit(result.status ?? 1);
}
