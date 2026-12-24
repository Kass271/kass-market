// Search rules FR-005 to FR-013. MiniSearch finds the candidates; the ranking is ours, because the
// spec fixes the order: name before description and tags before main text, synonyms last.
import MiniSearch from 'minisearch';
import { LIMITS } from '../config.ts';
import type { ArtifactType } from './types.ts';

export interface SearchDoc {
  id: string; type: ArtifactType; name: string; plugin: string; description: string; category: string | null; tags: string[]; body: string;
}
export type Synonyms = Record<string, string[]>;

const FILLER = new Set('a an and are be can could do find for from get give have help how i in is it like looking me my need of on or please should show some that the this to use want we what when which with would you your'.split(' '));
const TYPE_WORDS = new Map<string, ArtifactType>(Object.entries({
  plugin: 'plugin', plugins: 'plugin', skill: 'skill', skills: 'skill', agent: 'agent', agents: 'agent', subagent: 'agent', subagents: 'agent',
  command: 'command', commands: 'command', hook: 'hook', hooks: 'hook', mcp: 'mcp',
}));
const WEIGHT: Record<string, number> = { name: 100, info: 10, body: 1 };
const QUALITY = { exact: 1, prefix: 0.8, typo: 0.5, synonym: 0.004 };
const PREFIX_FROM = 3;
const TYPO_FROM = 5;

export const words = (text: string): string[] => text.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

function oneEdit(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1);
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}
function quality(term: string, word: string, synonyms: Synonyms): number {
  if (word === term) return QUALITY.exact;
  if (term.length >= PREFIX_FROM && word.startsWith(term)) return QUALITY.prefix;
  if (term.length >= TYPO_FROM && oneEdit(term, word)) return QUALITY.typo;
  return Object.hasOwn(synonyms, term) && synonyms[term]!.includes(word) ? QUALITY.synonym : 0;
}

export function parseQuery(query: string): { types: Set<ArtifactType>; terms: string[] } {
  let list = words(query.slice(0, LIMITS.query)).filter((w) => !FILLER.has(w));
  if (list.includes('mcp')) list = list.filter((w) => w !== 'server' && w !== 'servers');
  return {
    types: new Set(list.flatMap((w) => TYPE_WORDS.get(w) ?? [])),
    terms: [...new Set(list.filter((w) => !TYPE_WORDS.has(w)))],
  };
}
export const matches = (word: string, terms: string[], synonyms: Synonyms): boolean =>
  words(word).some((w) => terms.some((t) => quality(t, w, synonyms) > 0));

/** `docs` must already be in display order: equal matches keep it. Returns ids. */
export function createSearch(docs: SearchDoc[], synonyms: Synonyms): (query: string) => string[] {
  const index = new MiniSearch({ fields: ['name', 'info', 'body'], tokenize: words, processTerm: (term) => term });
  index.addAll(docs.map((d) => ({ id: d.id, name: d.name, info: [d.description, d.category ?? '', d.plugin, ...d.tags].join(' '), body: d.body.slice(0, LIMITS.body) })));
  const position = new Map(docs.map((d, i) => [d.id, i]));

  return (query) => {
    const { types, terms } = parseQuery(query);
    if (!terms.length) return docs.filter((d) => !types.size || types.has(d.type)).map((d) => d.id);
    const wanted = [...new Set([...terms, ...terms.flatMap((t) => (Object.hasOwn(synonyms, t) ? synonyms[t]! : []))])];
    return index
      .search({ combineWith: 'OR', queries: wanted }, { tokenize: (t) => [t], prefix: (t) => t.length >= PREFIX_FROM, fuzzy: (t) => (t.length >= TYPO_FROM ? 1 : false) })
      .map(({ id, match }) => {
        const found = Object.entries(match);
        const score = terms.reduce((sum, term) => sum + Math.max(...found.map(([word, fields]) => quality(term, word, synonyms) * Math.max(...fields.map((f) => WEIGHT[f]!)))), 0);
        return { id: id as string, score: types.has(docs[position.get(id)!]!.type) ? score * 1.2 : score };
      })
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score || position.get(a.id)! - position.get(b.id)!)
      .map((r) => r.id);
  };
}

export interface SampleQuery { query: string; expect: string }
/** FR-034: the expected artifact is in the first 5 results for at least 90% of the queries. */
export function checkQueries(search: (query: string) => string[], samples: SampleQuery[]) {
  const misses = samples.filter((s) => !search(s.query).slice(0, 5).includes(s.expect));
  return { misses, passed: samples.length > 0 && (samples.length - misses.length) / samples.length >= 0.9 };
}
