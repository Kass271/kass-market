# Releasing and rolling back

Installed users receive a plugin only when its version changes, so every release and every
rollback publishes a new, higher version. `scripts/plugin-release.mjs` handles both. It needs
Node, git and the `claude` CLI, and must run on an up-to-date `main` with a clean working tree.

| Task | Command |
|---|---|
| First release, or the version was already raised in a PR | `node scripts/plugin-release.mjs release <plugin>` |
| Release changes | `node scripts/plugin-release.mjs release <plugin> patch` (or `minor`, `major`) |
| Undo a bad release | `node scripts/plugin-release.mjs rollback <plugin> <good-version>` |
| Preview any of these | add `--dry-run` |

The script validates, commits and tags locally, then prints the push command. **Nothing reaches
users until you run it.** If a step fails, it restores the starting state.

## The stable channel

Users choose a channel when they add the marketplace. A project should use `stable`.

| Channel | Added with | Contains |
|---|---|---|
| `stable` | `/plugin marketplace add Kass271/kass-market#stable` | One verified release |
| latest | `/plugin marketplace add Kass271/kass-market` | `main` |

| Task | Command |
|---|---|
| Offer a release to `stable` users | `node scripts/stable-channel.mjs sdd-engineering--v1.1.0` |
| Take it back | `node scripts/stable-channel.mjs sdd-engineering--v1.0.0` |
| Preview either | add `--dry-run` |

The script prints the push command. It adds a commit with exactly the files of that release, so all
plugins get the versions they had then, and the branch history is never rewritten. Claude Code installs
any version that differs, so users really return to 1.0.0:

```
/plugin marketplace update kass-market
claude plugin update sdd-engineering@kass-market --scope project
```

After a rollback, repeat the smoke evaluation: `node scripts/eval-run.mjs origin/stable smoke`.

Which undo to use: move `stable` back first, because it is quick and restores a verified version. Then
fix `main`, or publish the old content under a new version with `plugin-release.mjs rollback`.

## Before a release of sdd-engineering

Measure it and record the results; `node scripts/quality-gate.mjs` then decides. See
[COST-BASELINE.md](COST-BASELINE.md).

## Good to know

- **A rollback on `main` goes forward.** Rolling back 1.1.0 to 1.0.0 publishes the 1.0.0 content as 1.1.1.
  Published tags are never moved or deleted.
- **Users without auto-update** get either change only after running
  `claude plugin update <plugin>@<marketplace>`. For a harmful release, tell them.
- **Only the plugin's directory is restored.** Undo changes to `marketplace.json` separately.
- **Update `CHANGELOG.md` with the version.** `scripts/check-plugins.mjs` fails when the newest entry
  and the version differ, so raise both in the pull request and release without `patch`, `minor` or
  `major`.
- **Release dependencies first.** Version ranges such as `^1.0.0` are resolved through the release tags.
  For the first release: `engineering-paved-path`, `research-tools`, `architecture-reviewer`, `sdd-engineering`.
- **A major version of a dependency** also needs a new range in every plugin that depends on it. The
  same check names them.
- **Set `version` only in `plugin.json`**, never in the marketplace entry.
- **The catalog site needs no script.** It is published from `main`, so revert the commit there.

Tests: `node --test scripts/*.test.mjs`
