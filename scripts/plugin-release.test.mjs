// Runs the real script, git and `claude plugin` commands against a throwaway marketplace.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const SCRIPT = fileURLToPath(new URL('./plugin-release.mjs', import.meta.url));
const env = {
  ...process.env,
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_CONFIG_SYSTEM: '/dev/null',
  GIT_AUTHOR_NAME: 'Test',
  GIT_AUTHOR_EMAIL: 'test@example.com',
  GIT_COMMITTER_NAME: 'Test',
  GIT_COMMITTER_EMAIL: 'test@example.com',
};
let base;
let repo;

const git = (...args) => execFileSync('git', args, { cwd: repo, env, encoding: 'utf8' }).trim();
const script = (...args) => {
  const result = spawnSync(process.execPath, [SCRIPT, ...args], { cwd: repo, env, encoding: 'utf8' });
  return { status: result.status, output: result.stdout + result.stderr };
};
const write = (path, content) => {
  mkdirSync(dirname(join(repo, path)), { recursive: true });
  writeFileSync(join(repo, path), content);
};
const json = (path, value) => write(path, `${JSON.stringify(value, null, 2)}\n`);
const commit = (message) => {
  git('add', '-A');
  git('commit', '-qm', message);
};
const MANIFEST = 'plugins/kit/.claude-plugin/plugin.json';
const SKILL = 'plugins/kit/skills/hello/SKILL.md';
const skill = (body) => `---\nname: hello\ndescription: Says hello to the user.\n---\n\n${body}\n`;
const version = () => JSON.parse(readFileSync(join(repo, MANIFEST), 'utf8')).version;
const marketplace = (entry = {}) =>
  json('.claude-plugin/marketplace.json', {
    name: 'fixture-market',
    description: 'Fixture',
    owner: { name: 'Test' },
    plugins: [{ name: 'kit', source: './plugins/kit', description: 'Kit', ...entry }],
  });

beforeEach(() => {
  base = mkdtempSync(join(tmpdir(), 'plugin-release-'));
  repo = join(base, 'repo');
  execFileSync('git', ['init', '-q', '--bare', '-b', 'main', join(base, 'origin.git')], { env });
  execFileSync('git', ['init', '-q', '-b', 'main', repo], { env });
  git('remote', 'add', 'origin', join(base, 'origin.git'));
  marketplace();
  json(MANIFEST, { name: 'kit', version: '1.0.0', description: 'Kit', author: { name: 'Test' } });
  write(SKILL, skill('one'));
  commit('init');
  git('push', '-q', 'origin', 'main');
});
afterEach(() => rmSync(base, { recursive: true, force: true }));

test('the first release tags the current version without a new commit', () => {
  const head = git('rev-parse', 'HEAD');
  const result = script('release', 'kit');
  assert.equal(result.status, 0, result.output);
  assert.equal(git('rev-parse', 'kit--v1.0.0^{commit}'), head);
  assert.match(result.output, /git push --atomic origin main kit--v1\.0\.0/);
  // Nothing reaches the remote.
  assert.equal(git('ls-remote', '--tags', 'origin'), '');
});

test('a release bumps the version, commits and tags', () => {
  script('release', 'kit');
  write(SKILL, skill('two, from kit 1.0.0'));
  commit('change');
  const result = script('release', 'kit', 'minor');
  assert.equal(result.status, 0, result.output);
  assert.equal(version(), '1.1.0');
  assert.equal(readFileSync(join(repo, SKILL), 'utf8'), skill('two, from kit 1.1.0'));
  assert.equal(git('log', '-1', '--format=%s'), 'release(kit): v1.1.0');
  assert.equal(git('rev-parse', 'kit--v1.1.0^{commit}'), git('rev-parse', 'HEAD'));
  assert.equal(git('status', '--porcelain'), '');
});

test('a rollback restores the old content under a new higher version', () => {
  script('release', 'kit');
  write(SKILL, skill('broken'));
  write('plugins/kit/skills/extra/SKILL.md', skill('extra').replace('name: hello', 'name: extra'));
  commit('bad change');
  script('release', 'kit', 'minor');
  const badCommit = git('rev-parse', 'kit--v1.1.0^{commit}');

  const result = script('rollback', 'kit', '1.0.0');
  assert.equal(result.status, 0, result.output);
  assert.equal(version(), '1.1.1');
  assert.equal(readFileSync(join(repo, SKILL), 'utf8'), skill('one'));
  assert.equal(existsSync(join(repo, 'plugins/kit/skills/extra/SKILL.md')), false);
  assert.equal(git('rev-parse', 'kit--v1.1.1^{commit}'), git('rev-parse', 'HEAD'));
  // Published history is not rewritten.
  assert.equal(git('rev-parse', 'kit--v1.1.0^{commit}'), badCommit);
  assert.equal(git('status', '--porcelain'), '');
});

test('a failed validation leaves the repository as it was', () => {
  script('release', 'kit');
  json(MANIFEST, { name: 'kit', version: '1.0.0', description: 'Kit', unknownField: true });
  commit('adds an unknown field');
  const head = git('rev-parse', 'HEAD');
  const result = script('release', 'kit', 'patch');
  assert.equal(result.status, 1);
  assert.match(result.output, /unknownField/);
  assert.equal(git('rev-parse', 'HEAD'), head);
  assert.equal(git('status', '--porcelain'), '');
  assert.equal(git('tag'), 'kit--v1.0.0');
});

test('--dry-run changes nothing', () => {
  script('release', 'kit');
  write(SKILL, skill('two'));
  commit('change');
  const head = git('rev-parse', 'HEAD');
  const result = script('release', 'kit', 'patch', '--dry-run');
  assert.equal(result.status, 0, result.output);
  assert.match(result.output, /1\.0\.0 -> 1\.0\.1/);
  assert.equal(git('rev-parse', 'HEAD'), head);
  assert.equal(git('tag'), 'kit--v1.0.0');
});

test('unsafe or pointless runs are refused', () => {
  const refused = (pattern, ...args) => {
    const result = script(...args);
    assert.equal(result.status, 1, result.output);
    assert.match(result.output, pattern);
  };
  refused(/Usage/, 'release');
  refused(/Usage/, 'release', 'kit', 'huge');
  refused(/not listed/, 'release', 'other');
  refused(/no release tag/, 'rollback', 'kit', '0.9.0');
  script('release', 'kit');
  refused(/not higher/, 'release', 'kit');
  refused(/has not changed/, 'release', 'kit', 'patch');
  refused(/not older/, 'rollback', 'kit', '1.0.0');

  write('note.txt', 'x');
  refused(/not clean/, 'release', 'kit', 'patch');
  rmSync(join(repo, 'note.txt'));

  git('switch', '-qc', 'feature');
  refused(/on main/, 'release', 'kit', 'patch');
  git('switch', '-q', 'main');

  marketplace({ version: '1.0.0' });
  commit('entry version');
  refused(/plugin\.json owns it/, 'release', 'kit', 'patch');
  marketplace({ source: { source: 'github', repo: 'a/b' } });
  commit('external');
  refused(/not stored in this repository/, 'release', 'kit', 'patch');

  git('push', '-q', 'origin', 'main');
  git('reset', '-q', '--hard', 'HEAD~1');
  refused(/behind origin/, 'release', 'kit', 'patch');
});
