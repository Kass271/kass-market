import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';
import { checkPlugins } from './check-plugins.mjs';

const REPOSITORY = join(import.meta.dirname, '..');
let root;
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'check-plugins-'));
  for (const folder of ['.claude-plugin', 'plugins']) cpSync(join(REPOSITORY, folder), join(root, folder), { recursive: true });
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

/** Changes one file of the copy and expects exactly this problem. */
function expectProblem(file, change, pattern) {
  const path = join(root, file);
  const before = readFileSync(path, 'utf8');
  const after = change(before);
  assert.notEqual(after, before, 'the test must change something');
  writeFileSync(path, after);
  const { problems } = checkPlugins(root);
  assert.ok(problems.some((p) => pattern.test(p)), `expected ${pattern}, got:\n${problems.join('\n')}`);
}
const json = (edit) => (text) => { const value = JSON.parse(text); edit(value); return JSON.stringify(value); };
const append = (line) => (text) => `${text}\n${line}\n`;
const REVIEWER = 'plugins/architecture-reviewer/agents/architecture-reviewer.md';
const SDD = 'plugins/sdd-engineering/.claude-plugin/plugin.json';
const PATH = 'plugins/engineering-paved-path/.claude-plugin/plugin.json';

test('this repository has no problems', () => assert.deepEqual(checkPlugins(REPOSITORY).problems, []));

test('dependencies must be declared, used, present, in range and without cycles', () => {
  expectProblem(REVIEWER, append('Use research-tools:researcher.'), /uses research-tools:researcher, but plugin\.json does not declare/);
  expectProblem(PATH, json((m) => { m.version = '2.0.0'; }), /needs engineering-paved-path "\^1\.0\.0", but its version is 2\.0\.0/);
  expectProblem(SDD, json((m) => { m.dependencies.push('gone'); }), /depends on "gone"/);
  expectProblem('plugins/research-tools/.claude-plugin/plugin.json', json((m) => { m.dependencies = [{ name: 'sdd-engineering', version: '^1.0.0' }]; }), /declares sdd-engineering but does not use it/);
  assert.ok(checkPlugins(root).problems.some((p) => /dependency cycle: .*research-tools/.test(p)));
});

test('references must name an existing component with its plugin', () => {
  expectProblem(REVIEWER, append('Use engineering-paved-path:gone.'), /engineering-paved-path:gone, which does not exist/);
  expectProblem(REVIEWER, append('Use `unit-testing`.'), /`unit-testing` without its plugin/);
});

test('leftovers of one project or computer are found with their line', () => {
  for (const text of ['DevDigest', '/Users/someone/x', '.claude/skills/x/SKILL.md', '.claude/work/x']) expectProblem(REVIEWER, append(text), /architecture-reviewer\.md:\d+ contains/);
});

test('documentation must be complete and match the version', () => {
  expectProblem('plugins/research-tools/README.md', (t) => t.replace('## Limits', '## Other'), /no section "Limits"/);
  expectProblem('plugins/research-tools/CHANGELOG.md', (t) => t.replace('## 1.0.0', '## 0.9.0'), /newest entry in CHANGELOG\.md is 0\.9\.0/);
  expectProblem('plugins/sdd-engineering/skills/run/SKILL.md', append('From sdd-engineering 0.9.0.'), /says "sdd-engineering 0\.9\.0"/);
  expectProblem('plugins/research-tools/README.md', append('[x](missing.md)'), /missing\.md, which does not exist/);
  expectProblem('plugins/research-tools/README.md', append('[x](../../README.md)'), /outside the plugin/);
});

test('the copies of the read-only check must be identical', () => {
  expectProblem('plugins/research-tools/scripts/readonly_bash.py', append('# changed'), /readonly_bash\.py differs/);
});
