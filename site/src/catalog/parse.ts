// Turns the marketplace files into artifacts. It never throws on bad content: every problem is
// collected with its file, so a build reports all of them at once (FR-029).
import { createHash } from 'node:crypto';
import { posix } from 'node:path';
import { parse as parseYaml } from 'yaml';
import { z } from 'zod';
import { GITHUB } from '../config.ts';
import { t } from '../i18n/index.ts';
import type { Artifact, ArtifactType, Dependency, RunsCode } from '../lib/types.ts';
import type { Tree } from './tree.ts';

export type ParsedArtifact = Omit<Artifact, 'addedAt' | 'updatedAt'> & { fingerprint: string };
export interface ParsedMarket {
  marketplace: { name: string; description: string } | null;
  artifacts: ParsedArtifact[];
  problems: string[];
}

const MARKET = '.claude-plugin/marketplace.json';
const text = z.string().trim().min(1);
const webAddress = z.string().regex(/^https?:\/\/\S+$/, 'must be a web address');
const metadata = z.looseObject({ origin: webAddress.optional() }).optional();
const author = z.union([text, z.looseObject({ name: text })]).optional();
const Market = z.looseObject({ name: text, description: z.string().optional(), metadata: z.looseObject({ description: z.string().optional() }).optional(), plugins: z.array(z.unknown()) });
const dependencies = z.array(z.union([
  text.transform((name) => ({ name, version: null, marketplace: null })),
  z.looseObject({ name: text, version: text.optional(), marketplace: text.optional() }).transform((d) => ({ name: d.name, version: d.version ?? null, marketplace: d.marketplace ?? null })),
])).optional();
const Entry = z.looseObject({
  name: text, source: z.union([text, z.looseObject({ source: text })]), description: text.optional(), category: text.optional(),
  tags: z.array(text).optional(), version: text.optional(), author, license: text.optional(), metadata, dependencies,
});
const Manifest = z.looseObject({ name: text, description: text.optional(), version: text.optional(), author, license: text.optional(), dependencies });
const list = z.union([z.string().transform((s) => s.split(',').map((x) => x.trim()).filter(Boolean)), z.array(z.string())]).nullish();
const Front = z.looseObject({
  name: text.optional(), description: text.optional(), license: text.optional(), metadata: metadata.nullable(),
  'user-invocable': z.boolean().optional(), tools: list, skills: list, model: z.string().optional(),
});
const Summary = z.object({
  version: text, date: z.iso.date(), cases: z.int().positive(), scoreWith: z.number().min(0).max(1), scoreWithout: z.number().min(0).max(1).optional(),
});
const HookFile = z.looseObject({
  hooks: z.record(z.string(), z.array(z.looseObject({ matcher: z.string().optional(), hooks: z.array(z.looseObject({ type: z.string().optional() })) }))).optional(),
  modules: z.union([z.string(), z.array(z.string())]).optional(),
});
const ServerMap = z.record(z.string(), z.looseObject({}));

/** Manifest keys that move components away from the standard folders. */
const CUSTOM = ['skills', 'agents', 'commands', 'hooks', 'mcpServers', 'lspServers', 'outputStyles', 'workflows', 'themes', 'monitors', 'experimental', 'channels'];
const UNSUPPORTED = /^(output-styles|themes|workflows)\/|^SKILL\.md$|^(agents|commands)\/.+\/.+\.md$/;
const NAME = /^\w[\w.-]*$/;

const authorName = (a: z.infer<typeof author>) => (typeof a === 'string' ? a : a?.name) ?? null;
const words = (...parts: unknown[]) => parts.flat().filter((p) => typeof p === 'string' && p).join(' ');

export function externalUrl(source: Record<string, unknown>): string | null {
  const { repo, url, path, package: pkg } = source as Record<string, string | undefined>;
  if (repo) return `https://github.com/${repo}${path ? `/tree/HEAD/${path.replace(/^\.?\//, '')}` : ''}`;
  if (url) return /^https?:\/\//.test(url) ? url.replace(/\.git$/, '') : null;
  return pkg ? `https://www.npmjs.com/package/${pkg}` : null;
}

export function parseMarket(tree: Tree): ParsedMarket {
  const problems: string[] = [];
  const artifacts: ParsedArtifact[] = [];
  const report = (file: string, message: string) => void problems.push(`${file}: ${message}`);

  function check<T>(file: string, schema: z.ZodType<T>, value: unknown): T | null {
    const result = schema.safeParse(value);
    if (result.success) return result.data;
    for (const issue of result.error.issues) report(file, `${issue.path.join('.') || 'content'}: ${issue.message}`);
    return null;
  }
  function json<T>(file: string, schema: z.ZodType<T>): T | null {
    if (!tree.files.has(file)) return report(file, 'file is missing'), null;
    let value: unknown;
    try {
      value = JSON.parse(tree.read(file));
    } catch (error) {
      return report(file, `not valid JSON (${(error as Error).message})`), null;
    }
    return check(file, schema, value);
  }
  function markdown(file: string) {
    const [, front = '', body = ''] = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n?---[ \t]*(?:\r?\n([\s\S]*))?$/.exec(tree.read(file)) ?? [undefined, '', tree.read(file)];
    let value: unknown;
    try {
      value = parseYaml(front) ?? {};
    } catch (error) {
      return report(file, `frontmatter is not valid YAML (${(error as Error).message.split('\n')[0]})`), null;
    }
    const data = check(file, Front, value);
    return data && { data, body: body.trim() };
  }

  const market = json(MARKET, Market);
  if (!market) return { marketplace: null, artifacts, problems };

  const seen = new Set<string>();
  function add(where: string, artifact: Omit<ParsedArtifact, 'id' | 'fingerprint'>, content: unknown) {
    const id = artifact.type === 'plugin' ? artifact.plugin : `${artifact.plugin}/${artifact.type}/${artifact.name}`;
    if (!NAME.test(artifact.name)) report(where, `the name "${artifact.name}" may use only letters, digits, ".", "_" and "-"`);
    // Addresses must also differ on file systems that ignore case.
    if (seen.has(id.toLowerCase())) return report(where, `another ${artifact.type} is already called "${artifact.name}"`);
    seen.add(id.toLowerCase());
    artifacts.push({ ...artifact, id, fingerprint: createHash('sha1').update(JSON.stringify(content)).digest('hex') });
  }

  market.plugins.forEach((raw, index) => {
    const label = `${MARKET}, plugin "${(raw as { name?: string } | null)?.name ?? `number ${index + 1}`}"`;
    const entry = check(label, Entry, raw);
    if (!entry) return;
    for (const key of CUSTOM) if (key in entry) report(label, `"${key}" is not supported; keep components in the standard folders`);
    const shared = {
      plugin: entry.name, category: entry.category ?? null, tags: entry.tags ?? [], externalUrl: null as string | null,
      invocable: false, tools: [] as string[], model: null, skills: [] as string[], dependencies: [] as Dependency[], evaluation: null, body: '', bodyPath: null as string | null,
    };

    if (typeof entry.source !== 'string') {
      const url = externalUrl(entry.source);
      if (!url) report(label, 'the source has no web address');
      if (!entry.description) report(label, 'description is missing');
      add(label, {
        ...shared, type: 'plugin', name: entry.name, description: entry.description ?? '', version: entry.version ?? null, author: authorName(entry.author),
        license: entry.license ?? null, origin: entry.metadata?.origin ?? null, runs: [], path: null, externalUrl: url, dependencies: entry.dependencies ?? [],
      }, entry);
      return;
    }

    const root = posix.normalize(entry.source).replace(/\/$/, '');
    if (!entry.source.startsWith('./') || !/^plugins\/[^/]+$/.test(root)) return report(label, `source "${entry.source}" must be a folder in ./plugins/`);
    const files = [...tree.files.keys()].filter((f) => f.startsWith(`${root}/`)).map((f) => f.slice(root.length + 1)).sort();
    if (!files.length) return report(label, `the folder ${root} does not exist`);
    const manifestFile = `${root}/.claude-plugin/plugin.json`;
    const manifest = json(manifestFile, Manifest);
    if (!manifest) return;
    if (manifest.name !== entry.name) report(manifestFile, `name "${manifest.name}" differs from "${entry.name}" in ${MARKET}`);
    for (const key of CUSTOM) if (key in manifest) report(manifestFile, `"${key}" is not supported; keep components in the standard folders`);
    for (const file of files.filter((f) => UNSUPPORTED.test(f))) report(`${root}/${file}`, 'the catalog does not support this kind of component or folder yet');

    const hashes = (match: (file: string) => boolean) => files.filter(match).map((f) => [f, tree.files.get(`${root}/${f}`)]);
    const has = (file: string) => files.includes(file);
    const runs: RunsCode[] = [];
    const parts: Parameters<typeof add>[] = [];
    const base = {
      ...shared, version: manifest.version ?? entry.version ?? null, author: authorName(manifest.author ?? entry.author),
      license: entry.license ?? manifest.license ?? null, origin: entry.metadata?.origin ?? null, runs,
    };

    const document = (type: ArtifactType, file: string, fallback: string, path: string, content: unknown) => {
      const full = `${root}/${file}`;
      const parsed = markdown(full);
      if (!parsed) return;
      const { data, body } = parsed;
      if (!data.description) report(full, 'description is missing');
      if (type === 'agent' && !data.name) report(full, 'name is missing');
      parts.push([full, {
        ...base, type, name: type === 'command' ? fallback : (data.name ?? fallback), description: data.description ?? '', path, body, bodyPath: full,
        license: data.license ?? base.license, origin: data.metadata?.origin ?? base.origin,
        invocable: type !== 'agent' && data['user-invocable'] !== false,
        tools: type === 'agent' ? (data.tools ?? []) : [], model: type === 'agent' ? (data.model ?? null) : null, skills: type === 'agent' ? (data.skills ?? []) : [],
      }, content]);
    };
    for (const file of files) {
      const skill = /^skills\/([^/]+)\/SKILL\.md$/.exec(file)?.[1];
      const flat = /^(agent|command)s\/([^/]+)\.md$/.exec(file);
      if (skill) document('skill', file, skill, `${root}/skills/${skill}`, hashes((f) => f.startsWith(`skills/${skill}/`)));
      if (flat) document(flat[1] as ArtifactType, file, flat[2]!, `${root}/${file}`, hashes((f) => f === file));
    }

    if (has('hooks/hooks.json')) {
      const file = `${root}/hooks/hooks.json`;
      const parsed = json(file, HookFile);
      for (const [event, groups] of Object.entries(parsed?.hooks ?? {})) {
        const commands = groups.flatMap((g) => g.hooks.map((h) => ({ matcher: g.matcher || t('runs.everyUse'), command: words(h.command, h.args) || words(h.url, h.prompt, h.server, h.tool) || (h.type ?? 'hook') })));
        for (const { matcher, command } of commands) runs.push({ kind: 'hook', label: t('runs.hook', { event, matcher }), command });
        parts.push([file, { ...base, type: 'hook', name: event, description: commands.map((c) => `${c.matcher}: ${c.command}`).join('. '), path: file }, groups]);
      }
      for (const module of [parsed?.modules ?? []].flat()) runs.push({ kind: 'mod', label: t('runs.mod'), command: module });
    }
    if (has('.mcp.json')) {
      const file = `${root}/.mcp.json`;
      const parsed = json(file, z.union([z.looseObject({ mcpServers: ServerMap }).transform((v) => v.mcpServers), ServerMap]));
      for (const [name, server] of Object.entries(parsed ?? {})) {
        // Only the command or address: `env` and `headers` may hold credentials.
        const command = words(server.command, server.args) || words(server.url);
        if (!command) report(file, `server "${name}" has no command or url`);
        runs.push({ kind: 'mcp', label: t('runs.mcp', { name }), command });
        parts.push([file, { ...base, type: 'mcp', name, description: command, path: file }, server]);
      }
    }
    if (has('.lsp.json')) {
      for (const [name, server] of Object.entries(json(`${root}/.lsp.json`, ServerMap) ?? {})) runs.push({ kind: 'lsp', label: t('runs.lsp', { name }), command: words(server.command, server.args) });
    }
    if (has('monitors/monitors.json')) {
      for (const monitor of json(`${root}/monitors/monitors.json`, z.array(z.looseObject({ name: z.string().optional(), command: z.string() }))) ?? []) runs.push({ kind: 'monitor', label: t('runs.monitor', { name: monitor.name ?? t('runs.unnamed') }), command: monitor.command });
    }
    for (const file of files.filter((f) => f.startsWith('bin/'))) runs.push({ kind: 'bin', label: t('runs.bin'), command: file });

    const readme = files.find((f) => /^readme\.md$/i.test(f));
    const description = entry.description ?? manifest.description;
    if (!description) report(manifestFile, 'description is missing');
    add(manifestFile, {
      ...base, type: 'plugin', name: entry.name, description: description ?? '', path: root, dependencies: manifest.dependencies ?? entry.dependencies ?? [],
      body: readme ? tree.read(`${root}/${readme}`).trim() : '', bodyPath: readme ? `${root}/${readme}` : null,
      evaluation: has('evals/summary.json') ? json(`${root}/evals/summary.json`, Summary) : null,
    }, [entry, hashes(() => true)]);
    for (const part of parts) add(...part);
  });

  const plugins = new Set(artifacts.filter((a) => a.type === 'plugin').map((a) => a.name));
  for (const { name, path, dependencies: needs } of artifacts) {
    for (const d of needs) if (!d.marketplace && !plugins.has(d.name)) report(path ? `${path}/.claude-plugin/plugin.json` : MARKET, `${name} depends on "${d.name}", which is not in this marketplace`);
  }

  return { marketplace: { name: market.name, description: market.description ?? market.metadata?.description ?? '' }, artifacts, problems };
}

export const sourceUrl = (a: Pick<Artifact, 'path' | 'externalUrl'>, commit: string) =>
  a.path ? `${GITHUB}/${/\.\w+$/.test(a.path) ? 'blob' : 'tree'}/${commit}/${a.path}` : (a.externalUrl ?? GITHUB);
