import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { buildCatalog } from '../../src/catalog/index.ts';
import { doc, FIXTURE, local, manifest, market, TestMarket } from '../market.ts';

let base: string;
let repo: TestMarket;
beforeEach(() => {
  base = mkdtempSync(join(tmpdir(), 'kass-catalog-'));
  repo = new TestMarket(join(base, 'repo'));
});
afterEach(() => rmSync(base, { recursive: true, force: true }));

const ids = () => buildCatalog(repo.root).artifacts.map((a) => a.id);
const problems = () => {
  try {
    buildCatalog(repo.root);
  } catch (error) {
    return (error as Error).message;
  }
  return 'no problems';
};

test('AC-18: every plugin and component becomes one artifact, sorted by type and name', () => {
  repo.write(FIXTURE).commit('2026-12-01T10:00:00Z');
  expect(ids()).toEqual([
    'db-kit', 'react-kit', 'remote-kit', 'db-kit/skill/postgres-design', 'react-kit/skill/react-forms', 'react-kit/skill/react-testing',
    'react-kit/agent/ui-reviewer', 'db-kit/command/migrate', 'db-kit/hook/PreToolUse', 'db-kit/mcp/schema-browser',
  ]);
});

test('an artifact that is added, changed or removed is right after a rebuild, also before it is committed', () => {
  repo.write(FIXTURE).commit('2026-12-01T10:00:00Z');
  repo.write({ 'plugins/db-kit/skills/react-testing/SKILL.md': doc({ name: 'react-testing', description: 'Another one.' }) });
  // EC-7: the same name in two plugins gives two artifacts with their own addresses.
  expect(ids()).toEqual(expect.arrayContaining(['db-kit/skill/react-testing', 'react-kit/skill/react-testing']));
  repo.write({ 'plugins/db-kit/skills/react-testing/SKILL.md': doc({ name: 'react-testing', description: 'A better one.' }) });
  expect(buildCatalog(repo.root).artifacts.find((a) => a.id === 'db-kit/skill/react-testing')?.description).toBe('A better one.');
  repo.remove('plugins/db-kit/skills/react-testing');
  expect(ids()).not.toContain('db-kit/skill/react-testing');
});

test('dependencies are read from the manifest, and an unknown one is a problem', () => {
  repo.write(FIXTURE).commit('2026-12-01T10:00:00Z');
  const plugin = buildCatalog(repo.root).artifacts.find((a) => a.id === 'db-kit');
  expect(plugin?.dependencies).toEqual([
    { name: 'react-kit', version: '^1.0.0', marketplace: null }, { name: 'remote-kit', version: null, marketplace: null }, { name: 'elsewhere', version: null, marketplace: 'other-market' },
  ]);
  repo.write(manifest('db-kit', { dependencies: ['gone'] }));
  expect(problems()).toContain('plugins/db-kit/.claude-plugin/plugin.json: db-kit depends on "gone"');
});

test('EC-1: a marketplace without plugins is valid', () => {
  repo.write(market()).commit('2026-12-01T10:00:00Z');
  expect(ids()).toEqual([]);
});

test('AC-19: all problems are reported together, each with its file', () => {
  repo.write({
    ...market(local('kit'), local('gone'), local('kit')), ...manifest('kit', { name: 'other', skills: './elsewhere' }),
    'plugins/kit/agents/silent.md': doc({ name: 'silent' }), 'plugins/kit/hooks/hooks.json': '{', 'plugins/kit/evals/summary.json': { version: '1.0.0', date: '2026-12-10', cases: 3 },
    'plugins/kit/output-styles/short.md': 'x', 'plugins/kit/skills/bad/SKILL.md': '---\nname: [\n---\n',
  }).commit('2026-12-01T10:00:00Z');
  const message = problems();
  for (const part of [
    'plugins/kit/agents/silent.md: description is missing', 'the folder plugins/gone does not exist', 'another plugin is already called "kit"', 'name "other" differs from "kit"',
    '"skills" is not supported', 'plugins/kit/hooks/hooks.json: not valid JSON', 'plugins/kit/evals/summary.json: scoreWith', 'plugins/kit/output-styles/short.md', 'plugins/kit/skills/bad/SKILL.md: frontmatter is not valid YAML',
  ]) expect(message).toContain(part);
});

test('a source outside ./plugins/ is refused, so no other file can be published', () => {
  repo.write({ ...market({ name: 'kit', source: './plugins/../secret', description: 'x' }), 'secret/README.md': 'x' }).commit('2026-12-01T10:00:00Z');
  expect(problems()).toContain('must be a folder in ./plugins/');
});

test('EC-3: names and descriptions fall back to the folder and the manifest', () => {
  repo.write({ ...market(local('kit')), ...manifest('kit'), 'plugins/kit/skills/nameless/SKILL.md': doc({ description: 'Something.' }) }).commit('2026-12-01T10:00:00Z');
  const [plugin, skill] = buildCatalog(repo.root).artifacts;
  expect(plugin).toMatchObject({ name: 'kit', description: 'About kit' });
  expect(skill).toMatchObject({ name: 'nameless', type: 'skill' });
});

test('FR-026, FR-027: a plugin that runs code marks all of its parts and never shows credentials', () => {
  repo.write({ ...FIXTURE, 'plugins/db-kit/bin/tool': 'x', 'plugins/db-kit/monitors/monitors.json': [{ name: 'log', command: 'tail -F log' }] }).commit('2026-12-01T10:00:00Z');
  const { artifacts } = buildCatalog(repo.root);
  const inKit = artifacts.filter((a) => a.plugin === 'db-kit');
  expect(inKit).toHaveLength(5);
  for (const a of inKit) expect(a.runs.map((r) => r.command)).toEqual(['"${CLAUDE_PLUGIN_ROOT}/scripts/check-sql.sh"', 'node ${CLAUDE_PLUGIN_ROOT}/server.js', 'tail -F log', 'bin/tool']);
  expect(artifacts.find((a) => a.id === 'react-kit')?.runs).toEqual([]);
  expect(JSON.stringify(artifacts)).not.toContain('fixture-credential');
});

test('AC-29: history gives added, updated and removed artifacts with versions and dates', () => {
  const kit = { ...market(local('db-kit')), ...manifest('db-kit'), 'plugins/db-kit/skills/one/SKILL.md': doc({ description: 'One.' }), 'plugins/db-kit/skills/two/SKILL.md': doc({ description: 'Two.' }) };
  const first = repo.write(kit).commit('2026-12-01T10:00:00Z');
  const second = repo.write(manifest('db-kit', { version: '1.1.0' })).commit('2026-12-02T10:00:00Z');
  const third = repo.remove('plugins/db-kit/skills/two').commit('2026-12-03T10:00:00Z');
  repo.write({ 'README.md': 'Unrelated.' }).commit('2026-12-04T10:00:00Z');
  const { changes, artifacts } = buildCatalog(repo.root);
  const plain = changes.map((c) => [c.kind, c.id, c.from, c.to, c.commit, c.date.slice(0, 10)]);
  expect(plain[0]).toEqual(['removed', 'db-kit/skill/two', null, null, third, '2026-12-03']);
  expect(plain).toContainEqual(['updated', 'db-kit', '1.0.0', '1.1.0', second, '2026-12-02']);
  expect(plain.filter((c) => c[4] === first).every((c) => c[0] === 'added')).toBe(true);
  // The unrelated commit adds nothing, and the untouched skill keeps its first date.
  expect(changes).toHaveLength(6);
  expect(artifacts.map((a) => [a.id, a.updatedAt.slice(0, 10)])).toEqual([['db-kit', '2026-12-03'], ['db-kit/skill/one', '2026-12-01']]);
});

test('a merge counts as one change, on the day it reached main', () => {
  repo.write({ ...market(local('kit')), ...manifest('kit') }).commit('2026-12-01T10:00:00Z');
  repo.git('checkout', '-qb', 'work');
  repo.write({ 'plugins/kit/skills/s/SKILL.md': doc({ description: 'Draft.' }) }).commit('2026-12-02T10:00:00Z');
  repo.write({ 'plugins/kit/skills/s/SKILL.md': doc({ description: 'Final.' }) }).commit('2026-12-03T10:00:00Z');
  repo.git('checkout', '-q', 'main');
  repo.git('merge', '-q', '--no-ff', '--no-commit', 'work');
  repo.commit('2026-12-05T10:00:00Z');
  const { changes } = buildCatalog(repo.root);
  expect(changes.filter((c) => c.type === 'skill').map((c) => [c.kind, c.date.slice(0, 10)])).toEqual([['added', '2026-12-05']]);
});

test('EC-11: a partial history is refused', () => {
  repo.write(FIXTURE).commit('2026-12-01T10:00:00Z');
  repo.write({ 'plugins/react-kit/README.md': 'New.' }).commit('2026-12-02T10:00:00Z');
  repo.git('clone', '-q', '--depth', '1', `file://${repo.root}`, join(base, 'shallow'));
  expect(() => buildCatalog(join(base, 'shallow'))).toThrow('fetch-depth: 0');
});

test('NFR-008: two builds of one commit are identical', () => {
  repo.write(FIXTURE).commit('2026-12-01T10:00:00Z');
  expect(buildCatalog(repo.root)).toEqual(buildCatalog(repo.root));
});
