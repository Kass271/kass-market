# kass-market

A Claude Code plugin marketplace with a searchable catalog site.

```
/plugin marketplace add Kass271/kass-market
/plugin install vitest-kit@kass-market
```

| Path | Contents |
|---|---|
| `.claude-plugin/marketplace.json` | The list of plugins |
| `plugins/` | The plugins |
| `site/` | The catalog site: [how to run, test and publish it](site/README.md) |
| `scripts/`, `docs/releasing.md` | Releasing a plugin and undoing a release |

The marketplace does not depend on the site. The site only reads the marketplace.
