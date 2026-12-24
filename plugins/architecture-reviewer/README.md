A second pair of eyes for the structure of a change.

## What you get

One agent, `architecture-reviewer`. It checks a finished change for:

- dependency direction between layers;
- logic in the wrong place;
- access to another module's internals, and vendor or database types that leak;
- business rules that now exist twice;
- shared contracts whose copies or consumers were not updated.

Every finding has a file, a line, the rule and a suggested fix. Findings the agent cannot confirm are dropped, and "no findings" is a valid result.

## Dependencies

| Plugin | Used for |
|---|---|
| `engineering-paved-path` | The rules: `onion-architecture` for server and data code, `frontend-architecture` for React and Next.js |

Claude Code installs it automatically. Your project's own rules and existing structure come before these skills. `sdd-engineering` depends on this plugin.

## Install

In a Claude Code session:

```
/plugin marketplace add Kass271/kass-market
/plugin install architecture-reviewer@kass-market
```

If Claude Code reports a missing dependency, run `/plugin install engineering-paved-path@kass-market`. Without it, this plugin does not load.

## Usage

```
Review my uncommitted changes with the architecture-reviewer agent.
Review this branch against main with the architecture-reviewer agent.
```

The agent cannot run commands, so Claude gives it the diff and the list of changed files. After you fix something, ask for a re-review with the earlier findings.

## Limits

- **Read-only.** It has no tool that could change files or run commands.
- It does not review security, correctness or style. Security-sensitive places it notices are listed separately.
- With code that neither skill covers, it uses your project's rules and general principles only.

Changes are listed in the [changelog](CHANGELOG.md).
