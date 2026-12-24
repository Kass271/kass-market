export const TYPES = ['plugin', 'skill', 'agent', 'command', 'hook', 'mcp'] as const;
export type ArtifactType = (typeof TYPES)[number];

export const TYPE_LABEL: Record<ArtifactType, string> = {
  plugin: 'Plugin', skill: 'Skill', agent: 'Agent', command: 'Command', hook: 'Hook', mcp: 'MCP server',
};
export const TYPE_PLURAL: Record<ArtifactType, string> = {
  plugin: 'Plugins', skill: 'Skills', agent: 'Agents', command: 'Commands', hook: 'Hooks', mcp: 'MCP servers',
};

/** Something in a plugin that can run on the user's computer. */
export interface RunsCode {
  kind: 'hook' | 'mcp' | 'lsp' | 'monitor' | 'mod' | 'bin';
  label: string;
  command: string;
}
export interface Evaluation {
  version: string; date: string; cases: number; scoreWith: number; scoreWithout?: number | undefined;
}
export interface Dependency {
  name: string;
  version: string | null;
  /** Set when it comes from another marketplace, which this catalog cannot link to. */
  marketplace: string | null;
}
export interface Artifact {
  /** `<plugin>` or `<plugin>/<type>/<name>`; also its address below `/plugins/`. */
  id: string;
  type: ArtifactType;
  name: string;
  plugin: string;
  description: string;
  category: string | null;
  tags: string[];
  version: string | null;
  author: string | null;
  license: string | null;
  origin: string | null;
  /** Everything the whole plugin runs, on the plugin and on each of its components (FR-026). */
  runs: RunsCode[];
  /** Path of the main file or folder in the repository; null for an external plugin. */
  path: string | null;
  externalUrl: string | null;
  body: string;
  /** File the body came from, so that relative links resolve. */
  bodyPath: string | null;
  invocable: boolean;
  tools: string[];
  model: string | null;
  skills: string[];
  /** Plugins that Claude Code installs together with this one; only on the plugin itself. */
  dependencies: Dependency[];
  evaluation: Evaluation | null;
  addedAt: string;
  updatedAt: string;
}
export interface Change {
  kind: 'added' | 'updated' | 'removed';
  id: string; type: ArtifactType; name: string; plugin: string;
  date: string;
  /** Null for a change that is not committed yet (local development only). */
  commit: string | null;
  from: string | null;
  to: string | null;
}
export interface Catalog {
  marketplace: { name: string; description: string };
  commit: string;
  builtAt: string;
  artifacts: Artifact[];
  changes: Change[];
}
/** What the start page needs for one card. */
export type CardItem = Pick<Artifact, 'id' | 'type' | 'name' | 'plugin' | 'description' | 'category' | 'tags' | 'addedAt' | 'updatedAt'>
  & { runs: boolean; external: boolean };
