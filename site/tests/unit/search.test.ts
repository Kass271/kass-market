import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeAll, expect, test } from 'vitest';
import samples from '../../search/queries.json';
import synonyms from '../../search/synonyms.json';
import { buildCatalog } from '../../src/catalog/index.ts';
import { plainText } from '../../src/lib/markdown.ts';
import { checkQueries, createSearch, type SearchDoc } from '../../src/lib/search.ts';
import type { Catalog } from '../../src/lib/types.ts';
import { FIXTURE, TestMarket } from '../market.ts';

const searchIn = (catalog: Catalog, words: Record<string, string[]>) => createSearch(catalog.artifacts.map((a) => ({ ...a, body: plainText(a.body) })), words);
let find: (query: string) => string[];
beforeAll(() => {
  const root = mkdtempSync(join(tmpdir(), 'kass-search-'));
  new TestMarket(root).write(FIXTURE).commit('2026-12-01T10:00:00Z');
  find = searchIn(buildCatalog(root), { db: ['postgres'] });
  rmSync(root, { recursive: true, force: true });
});
const made = (id: string, more: Partial<SearchDoc>): SearchDoc => ({ id, type: 'skill', name: id, plugin: 'kit', description: '', category: null, tags: [], body: '', ...more });

test('AC-3: a name match beats a description match, which beats a main text match', () => {
  const docs = [made('c', { body: 'schema '.repeat(50) }), made('b', { description: 'About a schema.' }), made('a', { name: 'schema-tool' })];
  expect(createSearch(docs, {})('schema')).toEqual(['a', 'b', 'c']);
  const two = [made('one', { description: 'A schema.' }), made('both', { description: 'A schema and an index.' })];
  expect(createSearch(two, {})('schema index')).toEqual(['both', 'one']);
});
test('AC-4: a sentence finds the skill, and other types stay in the results', () => {
  const found = find('I need a SKILL for testing React');
  expect(found[0]).toBe('react-kit/skill/react-testing');
  expect(found).toContain('react-kit/agent/ui-reviewer');
});
test('AC-5: type words alone filter, filler words alone show everything', () => {
  expect(find('agents')).toEqual(['react-kit/agent/ui-reviewer']);
  expect(find('mcp servers')).toEqual(['db-kit/mcp/schema-browser']);
  expect(find('I need a')).toHaveLength(10);
  expect(find('')).toHaveLength(10);
});
test('AC-6: synonyms, beginnings of words and one typo match; a direct match ranks above a synonym', () => {
  for (const query of ['db', 'postg', 'postgras']) expect(find(query)).toContain('db-kit/skill/postgres-design');
  expect(find('db')[0]).toBe('db-kit');
});
test('unusual input is plain text', () => {
  for (const query of ['<img src=x onerror=alert(1)>', 'constructor', '__proto__', '***', '('.repeat(500)]) expect(() => find(query)).not.toThrow();
  expect(find('constructor')).toEqual([]);
});
test('AC-22: two misses in twenty pass, three fail and are listed', () => {
  const list = (misses: number) => Array.from({ length: 20 }, (_, i) => ({ query: `q${i}`, expect: i < misses ? 'missing' : 'here' }));
  const search = () => ['here'];
  expect(checkQueries(search, list(2)).passed).toBe(true);
  expect(checkQueries(search, list(3))).toMatchObject({ passed: false, misses: [{ query: 'q0' }, { query: 'q1' }, { query: 'q2' }] });
});

// FR-034 on the real marketplace. A new plugin needs at least one query in search/queries.json.
test('the sample queries find the real artifacts', () => {
  const catalog = buildCatalog('..');
  const { misses, passed } = checkQueries(searchIn(catalog, synonyms), samples);
  expect(passed, `Not in the first 5 results: ${misses.map((m) => `"${m.query}" → ${m.expect}`).join(', ')}`).toBe(true);
  expect(samples.length).toBeGreaterThanOrEqual(20);
  const untested = catalog.artifacts.filter((a) => a.type === 'plugin' && !samples.some((s) => s.expect.split('/')[0] === a.name)).map((a) => a.name);
  expect(untested, 'Plugins without a sample query').toEqual([]);
});
