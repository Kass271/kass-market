// The read-only check of the researcher and plan-verifier agents.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

const SCRIPT = join(import.meta.dirname, '../plugins/sdd-engineering/scripts/readonly-bash.sh');
const AGENT = 'sdd-engineering:plan-verifier';
function run(command, { agent = AGENT, tests = true, env = process.env, input } = {}) {
  const data = input ?? JSON.stringify({ tool_name: 'Bash', agent_type: agent, tool_input: { command } });
  return spawnSync('/bin/sh', [SCRIPT, AGENT, ...(tests ? ['tests'] : [])], { input: data, encoding: 'utf8', env });
}
const blocked = (command, options) => assert.equal(run(command, options).status, 2, `should be blocked: ${command}`);
const allowed = (command, options) => assert.equal(run(command, options).status, 0, `should be allowed: ${command}\n${run(command, options).stderr}`);

test('reading and searching is allowed', () => {
  for (const command of [
    'git diff main --stat', 'git -C sub log -S "a b" --oneline', 'git status --porcelain && git diff --name-only', 'git branch --show-current',
    'ls -la | head -5', 'grep -rn "a|b" src | wc -l', `grep -E '^x$' file 2>/dev/null`, 'grep "foo$" file', 'cat a.txt 2>&1 | tail -3', "sed -n '1,20p' file",
    'find . -name "*.py"', "echo 'a > b; c'", 'gh pr view 3', 'gh api repos/a/b/pulls', 'gh api -X GET repos/a/b', 'sort -k2 file', 'date +%F',
  ]) allowed(command);
});

test('changing anything is blocked', () => {
  for (const command of [
    'rm x', 'touch x', 'ls; rm x', 'ls && rm x', 'ls | tee x', 'echo a > x', 'echo a >> x', 'echo a >| x', 'cat <> x', 'ls & rm x', 'ls\nrm x', 'sh -c "rm x"', 'xargs rm', '',
    'git commit -m x', 'git checkout .', 'git -c alias.x=!rm x', 'git diff --output=x', 'git branch new', 'git stash', 'git remote add a b', 'git grep -Orm x', 'git diff --ext-diff',
    'GIT_EXTERNAL_DIFF=rm git diff', 'find . -delete', 'find . -exec rm {} +', 'sed -i s/a/b/ x', "sed -n '1w x' y", 'sort -o x y', 'sort -uo x y', 'sort --compress-program=rm x', 'uniq a b',
    "awk 'BEGIN{system(\"rm x\")}'", 'rg --pre rm x', 'tree -o x', 'date -s 1', 'gh pr merge 3', 'gh api -X POST x', 'gh api -XPOST x', 'gh api --method=DELETE x', 'gh api x -f a=b', 'gh api x -fa=b',
    'curl example.com', 'python3 -c 1', 'node -e 1', 'npm install', 'pip install x',
  ]) blocked(command);
});

test('shell tricks do not hide a command', () => {
  for (const command of [
    'echo a#b; rm x', 'sort a ";" cat -o x', 'echo $(rm x)', 'echo `rm x`', 'echo "$(rm x)"', 'echo "`rm x`"', 'cat <(rm x)', 'sort {-o,x} y', 'ls *(e:rm:)', '$CMD x', 'echo "$HOME"',
    "echo $'a'", 'r\\\nm x', 'echo "a', "echo 'a", 'echo a >/dev/nullx', 'echo a 2>&1x', '"rm" x', "r'm' x", '\\rm x', '/bin/rm x', 'echo a >/dev/null; rm x',
  ]) blocked(command);
});

test('test commands are allowed only for the agent that needs them', () => {
  for (const command of [
    'python3 -m pytest -q tests', '.venv/bin/python -m pytest', 'pytest -x 2>&1 | tail -5', 'npm test', 'npm run typecheck', 'pnpm --filter web test', 'pnpm exec vitest run a.test.ts', 'npx --no-install vitest run',
    'npx --no-install tsc --noEmit', 'go test ./...', 'cargo test', 'make test', './gradlew test', 'node --test', 'ruff check .', 'uv run --no-sync pytest', 'cd api && CI=1 npm test', 'bundle exec rspec',
  ]) {
    allowed(command);
    blocked(command, { tests: false });
  }
  for (const command of [
    'npx vitest', 'npm run deploy', 'npm run lint:fix', 'npm test -- -u', 'npx --no-install tsc', 'npx --no-install eslint --fix .', 'ruff format .', 'ruff check --fix', 'make test deploy', 'make deploy',
    'cargo run', 'go run .', 'python3 -m pip install x', 'python3 -m http.server', 'node x.js', 'PATH=. npm test', 'NODE_OPTIONS=x npm test', 'pytest --basetemp=src', 'vitest --watch',
  ]) blocked(command);
});

test('other agents and the main session are not affected', () => {
  allowed('rm x', { agent: 'other:agent' });
  allowed('rm x', { agent: 'other-sdd-engineering:plan-verifier' });
  allowed('', { input: JSON.stringify({ tool_input: { command: `echo '"agent_type":"${AGENT}"'` } }) });
});

test('a check that cannot run blocks the agent, and nobody else', () => {
  const bin = mkdtempSync(join(tmpdir(), 'no-python-'));
  for (const tool of ['cat', 'grep', 'dirname']) symlinkSync(spawnSync('/usr/bin/which', [tool], { encoding: 'utf8' }).stdout.trim(), join(bin, tool));
  const result = run('ls', { env: { PATH: bin } });
  assert.equal(result.status, 2);
  assert.match(result.stderr, /python3/);
  allowed('rm x', { agent: 'other:agent', env: { PATH: bin } });
  blocked('', { input: `{"agent_type":"${AGENT}","tool_input":{}}` });
  blocked('', { input: `{"agent_type":"${AGENT}", broken` });
});
