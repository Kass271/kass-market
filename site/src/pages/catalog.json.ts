import { getCatalog } from '../catalog/index.ts';
import { sourceUrl } from '../catalog/parse.ts';
import { REPO } from '../config.ts';
import { pagePath, SITE } from '../lib/format.ts';

/** Public contract IF-6. Raise schemaVersion when a field is removed, renamed or changes meaning. */
export const GET = () => {
  const { marketplace, commit, builtAt, artifacts } = getCatalog();
  return new Response(JSON.stringify({
    schemaVersion: 1, commit, builtAt, marketplace: { name: marketplace.name, repository: REPO },
    artifacts: artifacts.map((a) => ({
      type: a.type, name: a.name, plugin: a.plugin, description: a.description, category: a.category, tags: a.tags, version: a.version,
      license: a.license, origin: a.origin, dependencies: a.dependencies, runsCode: [...new Set(a.runs.map((r) => r.kind))], url: `${SITE}${pagePath(a.id)}`, sourceUrl: sourceUrl(a, commit), updatedAt: a.updatedAt,
    })),
  }, null, 2), { headers: { 'content-type': 'application/json' } });
};
