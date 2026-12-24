# kass-market

A Claude Code plugin marketplace with a searchable catalog site.

```
/plugin marketplace add Kass271/kass-market
/plugin install sdd-engineering@kass-market
```

| Plugin | What it does | Needs |
|---|---|---|
| [`sdd-engineering`](plugins/sdd-engineering/README.md) | From an idea to a verified change: spec, plan, build, check | the three below |
| [`architecture-reviewer`](plugins/architecture-reviewer/README.md) | Reviews the structure of a change | `engineering-paved-path` |
| [`research-tools`](plugins/research-tools/README.md) | Read-only research with evidence | - |
| [`engineering-paved-path`](plugins/engineering-paved-path/README.md) | Shared engineering practices | - |

Claude Code installs the needed plugins automatically.

## Repository

| Path | Contents |
|---|---|
| `.claude-plugin/marketplace.json` | The list of plugins |
| `plugins/` | The plugins |
| `site/` | The catalog site: [how to run, test and publish it](site/README.md) |
| `scripts/check-plugins.mjs` | Checks dependencies, references, documentation and portability of all plugins |
| `scripts/plugin-release.mjs` | [Releasing a plugin and undoing a release](docs/releasing.md) |
| `.github/workflows/` | `plugins.yml` checks the plugins; `site.yml` builds, tests and publishes the site |
| `docs/COST-BASELINE.md` | What a run costs, one optimization and the quality gate |
| `evals/`, `benchmarks/` | Evaluation cases and the cost benchmark of `sdd-engineering`, with recorded results |
| `docs/specs/` | The specification of the plugin collection |

The marketplace does not depend on the site. The site only reads the marketplace.

Before a pull request: `node scripts/check-plugins.mjs && node --test scripts/*.test.mjs`

Licence: [MIT](LICENSE)
