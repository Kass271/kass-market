// Builds the catalog from the marketplace repository. Nothing here is listed by hand: an artifact
// appears because its files exist.
import { resolve } from 'node:path';
import type { Artifact, Catalog, Change } from '../lib/types.ts';
import { TYPES } from '../lib/types.ts';
import { parseMarket, type ParsedArtifact } from './parse.ts';
import { Repository } from './tree.ts';

type Snapshot = Map<string, Pick<ParsedArtifact, 'id' | 'type' | 'name' | 'plugin' | 'version' | 'fingerprint'>>;
const snapshot = (artifacts: ParsedArtifact[]): Snapshot => new Map(artifacts.map((a) => [a.id, a]));

function compare(before: Snapshot, after: Snapshot, date: string, commit: string | null): Change[] {
  const changes: Change[] = [];
  const record = (kind: Change['kind'], a: ParsedArtifact | (Snapshot extends Map<string, infer T> ? T : never), from: string | null, to: string | null) =>
    changes.push({ kind, id: a.id, type: a.type, name: a.name, plugin: a.plugin, date, commit, from: a.type === 'plugin' ? from : null, to: a.type === 'plugin' ? to : null });
  for (const [id, a] of after) {
    const old = before.get(id);
    if (!old) record('added', a, null, a.version);
    else if (old.fingerprint !== a.fingerprint) record('updated', a, old.version, a.version);
  }
  for (const [id, a] of before) if (!after.has(id)) record('removed', a, a.version, null);
  return changes;
}

export const byTypeAndName = (a: Pick<Artifact, 'type' | 'name' | 'plugin'>, b: Pick<Artifact, 'type' | 'name' | 'plugin'>) =>
  TYPES.indexOf(a.type) - TYPES.indexOf(b.type) || a.name.localeCompare(b.name, 'en') || a.plugin.localeCompare(b.plugin, 'en');

export function buildCatalog(root: string): Catalog {
  const repository = new Repository(root);
  const { marketplace, artifacts, problems } = parseMarket(repository.workTree());
  if (repository.git('rev-parse', '--is-shallow-repository').trim() === 'true') {
    problems.push('git history: only a part was downloaded, so dates would be wrong. Fetch the full history (fetch-depth: 0).');
  }
  if (problems.length || !marketplace) {
    throw new Error(`The marketplace has ${problems.length} ${problems.length === 1 ? 'problem' : 'problems'}:\n${problems.map((p) => `  - ${p}`).join('\n')}`);
  }

  const changes: Change[] = [];
  let previous: Snapshot = new Map();
  for (const { hash, date } of repository.commits()) {
    const parsed = parseMarket(repository.commitTree(hash));
    if (!parsed.marketplace && repository.commitTree(hash).files.has('.claude-plugin/marketplace.json')) continue; // broken at that commit
    const next = snapshot(parsed.artifacts);
    changes.push(...compare(previous, next, date, hash));
    previous = next;
  }
  // Work in progress on a developer's computer; a published build always starts from a clean commit.
  changes.push(...compare(previous, snapshot(artifacts), new Date().toISOString(), null));

  const added = new Map<string, string>();
  const updated = new Map<string, string>();
  for (const change of changes) {
    if (change.kind === 'added') added.set(change.id, change.date);
    updated.set(change.id, change.date);
  }
  const [commit = '', committed = ''] = repository.git('log', '-1', '--format=%H %cI').trim().split(' ');
  return {
    marketplace,
    commit,
    // The commit's date, not the clock, so that two builds of one commit are identical (NFR-008).
    builtAt: new Date(committed).toISOString(),
    artifacts: artifacts
      .map(({ fingerprint: _, ...a }) => ({ ...a, addedAt: added.get(a.id)!, updatedAt: updated.get(a.id)! }))
      .sort(byTypeAndName),
    changes: changes.reverse(),
  };
}

export const marketRoot = () => resolve(process.env.MARKET_ROOT ?? '..');

/** One catalog per build. The development server clears it when a marketplace file changes. */
const cache = globalThis as typeof globalThis & { kassCatalog?: Catalog | undefined };
export const getCatalog = (): Catalog => (cache.kassCatalog ??= buildCatalog(marketRoot()));
