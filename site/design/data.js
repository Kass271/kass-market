/* Sample catalogue for the prototype. In production the build generates this from the repository. */
(() => {
  const ago = (days) => {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - days);
    return d;
  };
  const plugins = [
    {
      name: 'react-kit', category: 'frontend', tags: ['react', 'testing'], version: '1.3.0', author: 'Kass Market', license: 'MIT',
      updated: ago(4), change: 'updated',
      description: 'Skills and a reviewer agent for building and testing React interfaces.',
      evaluation: { version: '1.2.0', date: ago(13), cases: 12, scoreWith: 0.92, scoreWithout: 0.55 },
      body: '## What you get\n\nTwo skills that Claude loads when you write forms or tests, and one read-only reviewer.\n\n## Requirements\n\n- React 18 or newer\n- Vitest, or another runner with the same API',
      components: [
        { type: 'skill', name: 'react-testing', updated: ago(4), change: 'updated',
          description: 'Use when writing or reviewing React component and hook tests. Covers query priority, user events, async patterns, mocking and common mistakes.',
          body: '## Query priority\n\nFind elements the way a person would. Start at the top of this table and move down only when nothing fits.\n\n| Query | Use it for |\n| `getByRole` | Buttons, links, headings, fields |\n| `getByLabelText` | Form fields |\n| `getByText` | Text that is not interactive |\n| `getByTestId` | Last resort |\n\n## User events\n\nPrefer `userEvent` to `fireEvent`, and always await it.\n\n```\nconst user = userEvent.setup();\nrender(<SaveButton onSave={onSave} />);\nawait user.click(screen.getByRole("button", { name: "Save" }));\nexpect(onSave).toHaveBeenCalledOnce();\n```\n\n## Common mistakes\n\n- Asserting on state instead of on what is visible\n- Wrapping everything in `act`\n- Snapshots of whole pages' },
        { type: 'skill', name: 'react-forms', updated: ago(40), change: 'added',
          description: 'Use when building forms in React: labels, validation messages, pending states and submitting without losing input.',
          body: '## Rules\n\n- Every field has a visible label\n- Show an error next to its field and move focus to the first one\n- Keep what the user typed when a request fails' },
        { type: 'agent', name: 'ui-reviewer', updated: ago(9), change: 'added', tools: ['Read', 'Grep', 'Glob'], model: 'sonnet', skills: ['react-testing'],
          description: 'Read-only reviewer for React changes: accessibility, state handling and component structure.',
          body: '## What it checks\n\n- Keyboard access, labels and focus\n- State kept in the right place\n- Components that do more than one job\n\nIt reports findings with a file and line, and never edits files.' },
      ],
    },
    {
      name: 'db-kit', category: 'backend', tags: ['postgres', 'sql'], version: '2.0.1', author: 'Kass Market', license: 'Apache-2.0',
      updated: ago(1), change: 'updated', from: '2.0.0',
      description: 'PostgreSQL schema design and safe migrations, with a check before database commands run.',
      body: '## What you get\n\nA schema design skill, a migration command, a safety check and a server that lets Claude read your schema.\n\n## Before you install\n\nThe server connects to the database named in `DATABASE_URL`. Use a development database.',
      components: [
        { type: 'skill', name: 'postgres-design', updated: ago(60), change: 'added', license: 'MIT', origin: 'https://github.com/example/postgres-skills',
          description: 'Use when designing or reviewing PostgreSQL tables: data types, constraints and indexes.',
          body: '## Defaults\n\n- `bigint generated always as identity` for keys\n- `timestamptz`, never `timestamp`\n- `text` with a check constraint instead of `varchar(n)`\n\n## Indexes\n\nIndex every foreign key. Add partial indexes for queries that always filter on the same condition, such as soft-deleted rows.' },
        { type: 'command', name: 'migrate', updated: ago(1), change: 'updated',
          description: 'Create a migration, show the SQL and apply it after you confirm.',
          body: '## Steps\n\n- Compares the schema with the database\n- Writes one migration file\n- Shows the SQL and waits for your answer' },
        { type: 'hook', name: 'PreToolUse', updated: ago(60), change: 'added',
          description: 'Bash: checks database commands before they run and stops destructive ones.',
          command: '"${CLAUDE_PLUGIN_ROOT}/scripts/check-sql.sh"', matcher: 'Bash' },
        { type: 'mcp', name: 'schema-browser', updated: ago(60), change: 'added',
          description: 'Lets Claude list tables, columns and indexes in your development database.',
          command: 'node ${CLAUDE_PLUGIN_ROOT}/server.js' },
      ],
    },
    {
      name: 'review-kit', category: 'quality', tags: ['review', 'security'], version: '1.0.0', author: 'Kass Market', license: 'MIT',
      updated: ago(18), change: 'added',
      description: 'A second pair of eyes on a change before you open a pull request.',
      evaluation: { version: '1.0.0', date: ago(18), cases: 20, scoreWith: 0.85, scoreWithout: 0.7 },
      body: '## How to use it\n\nAsk for a review of your branch. The agent reads the diff, and the skill adds the security checklist.',
      components: [
        { type: 'skill', name: 'security-review', updated: ago(18), change: 'added',
          description: 'Use when a change handles user input, sign-in, secrets or file uploads. Lists what to check and how to prove a finding.',
          body: '## Check first\n\n- Who may call this, and for whose data?\n- Does input reach SQL, HTML, a shell or a prompt?\n- Are secrets kept out of logs?' },
        { type: 'agent', name: 'diff-reader', updated: ago(18), change: 'added', tools: ['Read', 'Grep', 'Glob'], model: 'opus',
          description: 'Reads a diff and reports only problems it can show with a file, a line and a failing case.',
          body: '## Output\n\nOne finding per problem, most serious first. No style comments.' },
      ],
    },
    {
      name: 'release-kit', category: 'workflow', tags: ['git', 'release'], version: '0.4.0', author: 'Kass Market',
      updated: ago(75), change: 'updated', from: '0.3.2',
      description: 'Write a changelog and pick the next version from your commits.',
      body: '## Scope\n\nWorks with any git repository. It writes files but never pushes.',
      components: [
        { type: 'command', name: 'changelog', updated: ago(75), change: 'updated',
          description: 'Turn the commits since the last tag into release notes that users can read.',
          body: '## Result\n\nAdds one section to `CHANGELOG.md`, grouped into added, changed and fixed.' },
      ],
    },
    {
      name: 'remote-kit', category: null, tags: [], external: 'https://github.com/example/remote-kit',
      updated: ago(33), change: 'added',
      description: 'Run and watch long jobs on a remote machine. Maintained by another team.',
      components: [],
    },
  ];
  const items = [];
  for (const { components, ...p } of plugins) {
    const runs = [...new Set(components.filter((c) => c.type === 'hook' || c.type === 'mcp').map((c) => c.type))];
    items.push({ ...p, type: 'plugin', plugin: p.name, id: p.name, runs });
    for (const c of components) {
      items.push({
        category: p.category, tags: p.tags, license: p.license, origin: p.origin,
        ...c, plugin: p.name, id: `${p.name}--${c.type}--${c.name}`, runs, parentVersion: p.version,
      });
    }
  }
  const removed = [{ change: 'removed', type: 'skill', name: 'class-components', plugin: 'react-kit', updated: ago(4) }];
  globalThis.CATALOG = {
    marketplace: 'kass-market', repo: 'Kass271/kass-market', site: 'https://kass271.github.io/kass-market', commit: '4f63b08', built: ago(0),
    items, removed,
    synonyms: { db: ['postgres', 'sql'], database: ['postgres', 'sql'], test: ['testing'], tests: ['testing'], ui: ['react', 'interfaces'], pr: ['review', 'pull'], safe: ['security'], notes: ['changelog'] },
  };
})();
