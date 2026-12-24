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

- **A rollback goes forward.** Rolling back 1.1.0 to 1.0.0 publishes the 1.0.0 content as 1.1.1.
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
