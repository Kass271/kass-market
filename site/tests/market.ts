// Test marketplaces, written to temporary git repositories. Nothing here is part of the site.
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

type Files = Record<string, string | object>;
/** Set for every command: a merge needs an author too, and a build server has none. */
const AUTHOR = { GIT_AUTHOR_NAME: 'Test', GIT_AUTHOR_EMAIL: 'test@example.com', GIT_COMMITTER_NAME: 'Test', GIT_COMMITTER_EMAIL: 'test@example.com' };
export class TestMarket {
  readonly root: string;
  constructor(root: string) {
    this.root = root;
    rmSync(root, { recursive: true, force: true });
    mkdirSync(root, { recursive: true });
    this.git('init', '-qb', 'main');
  }
  git(...args: string[]): string {
    return execFileSync('git', args, { cwd: this.root, encoding: 'utf8', env: { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_SYSTEM: '/dev/null', ...AUTHOR, ...this.dates } }).trim();
  }
  private dates: Record<string, string> = {};
  write(files: Files): this {
    for (const [path, content] of Object.entries(files)) {
      mkdirSync(dirname(join(this.root, path)), { recursive: true });
      writeFileSync(join(this.root, path), typeof content === 'string' ? content : JSON.stringify(content, null, 2));
    }
    return this;
  }
  remove(path: string): this {
    rmSync(join(this.root, path), { recursive: true });
    return this;
  }
  commit(date: string): string {
    this.dates = { GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date };
    this.git('add', '-A');
    this.git('commit', '-qm', 'change');
    return this.git('rev-parse', 'HEAD');
  }
}

export const market = (...plugins: object[]): Files => ({ '.claude-plugin/marketplace.json': { name: 'fixture-market', description: 'Fixture', owner: { name: 'Test' }, plugins } });
export const local = (name: string, more: object = {}) => ({ name, source: `./plugins/${name}`, ...more });
export const manifest = (name: string, more: object = {}): Files => ({ [`plugins/${name}/.claude-plugin/plugin.json`]: { name, description: `About ${name}`, version: '1.0.0', ...more } });
export const doc = (front: Record<string, string>, body = '') => `---\n${Object.entries(front).map(([k, v]) => `${k}: ${v}`).join('\n')}\n---\n\n${body}\n`;

/** The marketplace that the acceptance criteria describe (spec §13). */
export const FIXTURE: Files = {
  ...market(
    local('react-kit', { category: 'frontend', tags: ['react', 'testing'] }),
    local('db-kit', { category: 'backend', tags: ['postgres'] }),
    { name: 'remote-kit', source: { source: 'github', repo: 'example/remote-kit' }, description: 'Runs long jobs on another machine.' },
  ),
  ...manifest('react-kit', { version: '1.3.0', license: 'MIT', author: { name: 'Fixture Author' }, description: 'Skills and a reviewer for React interfaces.' }),
  'plugins/react-kit/evals/summary.json': { version: '1.2.0', date: '2026-12-10', cases: 12, scoreWith: 0.92, scoreWithout: 0.55 },
  'plugins/react-kit/README.md': '# react-kit\n\nBuild and test interfaces.\n',
  'plugins/react-kit/skills/react-testing/SKILL.md': doc(
    { name: 'react-testing', description: `Use when writing or reviewing React component tests. ${'Covers queries, events, async patterns and mocking. '.repeat(6)}` },
    `# Queries

Find elements the way a person would. [Reference](references/queries.md) and [bad](javascript:alert(1)).

<script>window.hacked = true</script>
<img src="x" onerror="window.hacked = true">

![diagram](https://images.example.com/diagram.png)

| Query | Use |
|---|---|
| \`getByRole\` | Buttons |

\`\`\`tsx
await user.click(button);
\`\`\``,
  ),
  'plugins/react-kit/skills/react-testing/references/queries.md': 'More.',
  'plugins/react-kit/skills/react-forms/SKILL.md': doc({ description: 'Use when building inputs in React.', 'user-invocable': 'false' }, 'Every one of the forms keeps what the user typed when a request fails.'),
  'plugins/react-kit/agents/ui-reviewer.md': doc({ name: 'ui-reviewer', description: 'Read-only reviewer for React changes.', tools: 'Read, Grep, Glob', model: 'sonnet', skills: 'react-testing' }, 'Report findings with a file and a line.'),
  ...manifest('db-kit', { version: '2.0.1', dependencies: [{ name: 'react-kit', version: '^1.0.0' }, 'remote-kit', { name: 'elsewhere', marketplace: 'other-market' }], description: 'Schema design and safe migrations.' }),
  'plugins/db-kit/skills/postgres-design/SKILL.md': doc({ name: 'postgres-design', description: 'Use when designing PostgreSQL tables.' }, 'Always store times as timestamptz.'),
  'plugins/db-kit/commands/migrate.md': doc({ description: 'Create a migration and show it.' }, 'Compare the schema with the database.'),
  'plugins/db-kit/hooks/hooks.json': { hooks: { PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: '"${CLAUDE_PLUGIN_ROOT}/scripts/check-sql.sh"' }] }] } },
  'plugins/db-kit/scripts/check-sql.sh': '#!/bin/sh\nexit 0\n',
  'plugins/db-kit/.mcp.json': { mcpServers: { 'schema-browser': { command: 'node', args: ['${CLAUDE_PLUGIN_ROOT}/server.js'], env: { DATABASE_PASSWORD: 'fixture-credential' } } } },
};
