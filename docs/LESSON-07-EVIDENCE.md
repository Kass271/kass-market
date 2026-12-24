# Lesson 07: acceptance check

Checked on 2026-12-24 with Claude Code 2.1.356; the evaluation after the rollback ran with 2.1.358.

| Criterion | Result | Evidence |
|---|---|---|
| 1.0.0 works without local DevDigest files | Met | Installed from GitHub into an empty project with an empty Claude Code configuration. No installed file mentions DevDigest. The benchmark ran complete workflows in a project of its own: 3 of 3 successful |
| Dependencies install and activate without errors | Met | `claude plugin list --json`: `sdd-engineering` and its three dependencies enabled, no errors |
| The catalog shows current plugins and versions | Met | <https://kass271.github.io/kass-market/> shows the four plugins with the versions on `main`: `sdd-engineering` 1.1.0, the others 1.0.0. The `stable` channel may be on an older version |
| A trace confirms the active version | Met | See below |
| New 1.1.0 behaviour passes the evaluation | Met | `run-record`: 1.0 in three runs; 1.0.0 scores 0.33. [Results](../evals/results-history/1.1.0.json) |
| Cost per successful workflow, before and after | Met | $0.97 and $0.68, −31%. [COST-BASELINE.md](COST-BASELINE.md) |
| `stable` restores 1.0.0 and the smoke evaluation passes | Met | Both smoke cases score 1.0 in three runs. [Results after the rollback](../evals/results-history/1.0.0-after-rollback.json) |

## Update and rollback in a second project

DevDigest follows the `stable` channel. The version comes from the `init` event of
`claude -p --output-format stream-json --verbose`, which lists every loaded plugin.

| Step | `stable` | Version in the trace |
|---|---|---|
| Installed | `4118e4f` | 1.0.0 |
| `stable` moved to 1.1.0, **updated automatically** | `570b4e5` | 1.1.0 |
| `stable` moved back, updated by hand | `09a03c3` | 1.0.0 |

- The automatic update came 237 seconds after the first message of an interactive session. Nobody ran an update command.
- After the rollback the files of `stable` are identical to the tag `sdd-engineering--v1.0.0`.
- The traces of 1.1.0 and of the rollback come from a run that stops because it has no plan. They prove which
  version was loaded. That complete workflows work is proven by the benchmark and the evaluation.

## Turn on automatic updates

They are off by default for a marketplace like this one. Either way works:

- **For a project:** `"autoUpdate": true` in the entry below `extraKnownMarketplaces` in `.claude/settings.json`.
- **For yourself:** `/plugin`, tab **Marketplaces**, `kass-market`, enable auto-update. This is stored in
  `~/.claude/plugins/known_marketplaces.json`.

A settings entry wins over your own choice. `DISABLE_AUTOUPDATER=1` turns updates off.
A new version loads after `/reload-plugins` or a restart.
