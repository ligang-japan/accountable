// PreToolUse hook: blocks Claude from editing .env (and .env.local and the like),
// where the person's own keys live. .env.example stays editable.
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';

const isEnvFile = (name) => /^\.env(\..+)?$/.test(name) && name !== '.env.example';
// A shell command that names an env file, such as `echo KEY=1 >> .env` or `sed -i '' ... .env`.
const ENV_IN_COMMAND = /(^|[\s'"=/<>|;&(])\.env(\.(?!example\b)[\w.-]+)?(?=$|[\s'"|;&)<>])/;

const { tool_name: tool, tool_input: args = {} } = JSON.parse(readFileSync(0, 'utf8') || '{}');

const path = args.file_path ?? args.notebook_path;
const blocked = tool === 'Bash' ? ENV_IN_COMMAND.test(args.command ?? '') : Boolean(path) && isEnvFile(basename(path));

if (blocked) {
  process.stderr.write(
    'Blocked: .env holds the person’s own keys and only they edit it. Ask them to make the change themselves, without pasting any values into the chat.\n',
  );
  process.exit(2);
}
