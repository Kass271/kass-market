Engineering practices that Claude applies in any repository, and that other plugins build on.

## What you get

| Skill | What it helps with |
|---|---|
| `onion-architecture` | Which layer backend code belongs to, and which way dependencies may point. The rules fit any language; the examples use TypeScript, Fastify and Drizzle |
| `frontend-architecture` | Where components, hooks, constants, helpers and data access go in a React app. One section is specific to the Next.js App Router |
| `unit-testing` | Six rules for reliable unit tests: fixed clock, cleanup, mocks only at the edges, a fake LLM provider, no snapshots of changing output, stated expectations. Examples use Vitest |
| `engineering-insights` | Records traps, contradictions and ideas in an `Insights.md` file next to the code they concern |

Your project's own conventions come first. The skills tell Claude to follow them where they differ.

## Dependencies

None. `architecture-reviewer` and `sdd-engineering` depend on this plugin.

## Install

In a Claude Code session:

```
/plugin marketplace add Kass271/kass-market
/plugin install engineering-paved-path@kass-market
```

## Usage

Claude loads a skill when your task fits it. You can also start one yourself:

```
/engineering-paved-path:onion-architecture Where should the discount calculation go?
/engineering-paved-path:engineering-insights Record why the import failed
```

## Limits

- The plugin contains instructions only. It runs no code of its own.
- `engineering-insights` writes to your repository: it creates `Insights.md` or adds to it. To use another place, name it in your `CLAUDE.md`.
- The skills do not cover security, performance or the details of framework APIs.

Changes are listed in the [changelog](CHANGELOG.md).
