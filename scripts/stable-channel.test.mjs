// Runs the real script against a throwaway marketplace.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';

const env = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_SYSTEM: '/dev/null', GIT_AUTHOR_NAME: 'Test', GIT_AUTHOR_EMAIL: 'test@example.com', GIT_COMMITTER_NAME: 'Test', GIT_COMMITTER_EMAIL: 'test@example.com' };
let base;
let repo;
const git = (...args) => execFileSync('git', args, { cwd: repo, env, encoding: 'utf8' }).trim();
const stable = (...args) => spawnSync(process.execPath, [join(import.meta.dirname, 'stable-channel.mjs'), ...args], { cwd: repo, env, encoding: 'utf8' });
const publish = ({ stdout }) => git('push', '-q', 'origin', /git push origin (\S+)/.exec(stdout)[1]);
const release = (version) => {
  writeFileSync(join(repo, 'plugins/kit/.claude-plugin/plugin.json'), JSON.stringify({ name: 'kit', version }));
  git('add', '-A'); git('commit', '-qm', version); git('tag', `kit--v${version}`);
};
const live = () => JSON.parse(git('show', 'origin/stable:plugins/kit/.claude-plugin/plugin.json')).version;

beforeEach(() => {
  base = mkdtempSync(join(tmpdir(), 'stable-channel-'));
  repo = join(base, 'repo');
  execFileSync('git', ['init', '-q', '--bare', join(base, 'origin.git')], { env });
  execFileSync('git', ['init', '-qb', 'main', repo], { env });
  git('remote', 'add', 'origin', join(base, 'origin.git'));
  for (const folder of ['.claude-plugin', 'plugins/kit/.claude-plugin']) mkdirSync(join(repo, folder), { recursive: true });
  writeFileSync(join(repo, '.claude-plugin/marketplace.json'), JSON.stringify({ name: 'm', plugins: [{ name: 'kit', source: './plugins/kit' }] }));
  release('1.0.0');
});
afterEach(() => rmSync(base, { recursive: true, force: true }));

test('the channel goes forward and back without rewriting its history', () => {
  publish(stable('kit--v1.0.0'));
  release('1.1.0');
  const forward = stable('kit--v1.1.0');
  assert.match(forward.stdout, /kit: 1\.0\.0 -> 1\.1\.0/);
  publish(forward);
  assert.equal(live(), '1.1.0');
  const seen = git('rev-parse', 'origin/stable');

  // The push is not forced, so it succeeds only when the old commit stays in the history.
  publish(stable('kit--v1.0.0'));
  assert.equal(live(), '1.0.0');
  assert.equal(git('rev-parse', 'origin/stable~1'), seen);
  assert.equal(git('rev-parse', 'origin/stable^{tree}'), git('rev-parse', 'kit--v1.0.0^{tree}'));
  assert.equal(git('status', '--porcelain'), '');
});

test('nothing happens for a preview, the same release or an unknown tag', () => {
  publish(stable('kit--v1.0.0'));
  release('1.1.0');
  assert.doesNotMatch(stable('kit--v1.1.0', '--dry-run').stdout, /git push/);
  assert.match(stable('kit--v1.0.0').stdout, /already has/);
  for (const bad of ['kit--v9.9.9', 'main', '--force']) assert.equal(stable(bad).status, 1);
});
