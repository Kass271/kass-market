# Catalog site

The website for the kass-market marketplace. It is built from the plugins in this repository, and
nothing in it is listed by hand. Behaviour is defined in [`Specs/`](Specs/2026-12-22-catalog-site.md),
appearance in [`design/`](design/README.md).

**Stack:** Astro generates one static page per plugin and component. React runs only the interactive
parts: search, filters, copy buttons, the plugin set and the theme. MiniSearch finds matches.

## Run it

Needs Node 22.23.4 or newer.

| Command, in `site/` | What it does |
|---|---|
| `npm ci` | Installs everything; once |
| `npm run dev` | Local server at http://localhost:4321/kass-market/ that follows changes to the site and to plugins |
| `npm run build` | Builds `dist/` and checks it against the marketplace |
| `npm run preview` | Serves the built site exactly as it would be published |
| `npm test` | Unit tests, including the sample searches on the real plugins |
| `npm run test:e2e` | Browser tests in Chromium, Firefox and WebKit; run `npx playwright install` once first |
| `npm run typecheck` | Type check |

## Add content

1. Add the plugin in `plugins/<name>/` and its entry in `.claude-plugin/marketplace.json`.
2. Add at least one search to `search/queries.json`; `npm test` fails for a plugin without one.
3. Optionally add words people use instead of yours to `search/synonyms.json`.

The build stops and lists every problem with its file if something is missing or invalid. Skills,
agents, commands, hooks and MCP servers must be in Claude Code's standard folders. Output styles,
themes and workflows are not supported yet, and the build says so rather than leaving them out.

## Change a text

All interface text is in [`src/i18n/en.json`](src/i18n/en.json). Code uses `t('search.results', { count })`,
or `rich()` when a sentence contains a link. `{name}` is replaced by a value, and `one` / `other` are the
singular and plural forms. `npm test` fails for text written into a component and for unused texts.
Plugin names, descriptions and instructions come from the plugins.

## Publishing

[`site.yml`](../.github/workflows/site.yml) builds and tests the site for every pull request and every
push to `main`, and publishes `main` when both pass. A failure leaves the published site as it was.
To undo a change, revert its commit on `main`.

| Check in a pull request | What it covers |
|---|---|
| Website build | Types, the build, and that the catalog equals the marketplace |
| Website tests | Unit and browser tests |
| Plugin checks | The plugins themselves, in [`plugins.yml`](../.github/workflows/plugins.yml); independent of the site |

After publishing, the run also checks that the live site shows the new commit.

Once, before the first publication, the repository owner:

1. makes the repository public (needed for Pages on GitHub Free; until then publishing is skipped);
2. selects **GitHub Actions** as the source in **Settings → Pages**;
3. runs the **Website** workflow on `main` from the **Actions** tab;
4. makes the three checks above required for `main` in **Settings → Rules**, so that a plugin that fails
   its checks cannot be merged and then appear on the site.

## Where things are

| Path | Contents |
|---|---|
| `src/catalog/` | Reads the marketplace files and git history |
| `src/i18n/` | All interface text |
| `src/lib/` | Search, commands, links, Markdown |
| `src/components/`, `src/layouts/`, `src/pages/` | The pages |
| `scripts/verify-dist.mjs` | Last check before publishing: same artifacts as the marketplace, nothing from other hosts, no credentials |
| `tests/` | Tests and their example marketplaces, which are never published |

`overrides` in `package.json` selects patched versions of three packages that Astro uses while
building. Remove it when `npm audit` is clean without it.
