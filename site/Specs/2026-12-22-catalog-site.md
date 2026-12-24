---
title: Catalog site
feature: catalog-site
created: 2026-12-22
scope: site
modules: [site]
status: approved
revision: 4
author: specreator
design: ["SRC-1 text: user request 'GitHub Pages UI Catalog Specification', 2026-12-22", "SRC-2 text: scope proposal accepted by the user, 2026-12-22", "SRC-3 docs: Claude Code plugin documentation", "SRC-4 docs: GitHub Pages documentation", "SRC-5 repository: Kass271/kass-market", "SRC-6 text: user request to include all proposed features and prepare for UI design, 2026-12-23", "SRC-7 text: design requirements from the user, 2026-12-23", "Design: site/design/ (interactive prototype)"]
related: []
updated: 2026-12-24
---

# Catalog site

> Scope: site (new module in `kass-market`) · Design sources: request text (SRC-1) · accepted proposal (SRC-2) · extended scope (SRC-6). Visual design: the prototype in [`site/design/`](../design/README.md).

## 0. Sources

| ID | Type | Reference | Version / date read |
|---|---|---|---|
| SRC-1 | request | "GitHub Pages UI Catalog Specification": keyword search over all plugins, skills, agents and other content, results as cards, more useful features within GitHub Pages limits | 2026-12-22 |
| SRC-2 | user decision | Scope proposal: "Version 1" items 1–8, "Version 2", "Leave out for now", "Main risks". Version 1 accepted 2026-12-22, version 2 added by SRC-6 | 2026-12-22 |
| SRC-3 | documentation | Claude Code docs: [marketplace reference](https://code.claude.com/docs/en/plugins/marketplace-reference), [components](https://code.claude.com/docs/en/plugins/components), [security](https://code.claude.com/docs/en/plugins/security), [install](https://code.claude.com/docs/en/plugins/install), [organization settings](https://code.claude.com/docs/en/plugins/org), [plugin evals](https://code.claude.com/docs/en/plugin-evals), [skills](https://code.claude.com/docs/en/skills) | 2026-12-22 |
| SRC-4 | documentation | GitHub docs: [Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits), [What is GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) | 2026-12-22 |
| SRC-5 | repository | `Kass271/kass-market`, checked through the GitHub API | 2026-12-22 |
| SRC-6 | request | "Include all the previously proposed features, along with these three additional ones … so that we can use it as the basis for the UI design." The three were not included in the message (Q-3) | 2026-12-23 |
| SRC-7 | request | Design requirements: all key screens, a fully interactive prototype, dark-first with an optional light theme, one design version, ready to implement in code, simple | 2026-12-23 |
| SRC-8 | request | "Marketplace indexing, localization, and CI/CD build process", with the technical approach the user approved | 2026-12-24 |

## 1. Context

A marketplace is a git repository with a catalog file and plugins. Users can browse plugins inside Claude Code, but someone with a task in mind ("I need a skill for testing React") has no web page where they can search the skills and agents *inside* the plugins, read them, and see what they would run before installing (SRC-1). This feature adds a public website, hosted on GitHub Pages and generated from the repository, that does this without a backend.

## 2. Goals / Non-goals

| ID | Goal | Source | Measured by |
|---|---|---|---|
| G-1 | A user who describes a task finds the matching artifact | SRC-1 | SC-001 |
| G-2 | A user gets from an artifact to an installed plugin without reading other documentation | SRC-2 items 6, 8 | SC-002 |
| G-3 | A user can judge what a plugin does and runs before installing it | SRC-2 items 5, 7 | SC-003 |
| G-4 | The site always matches the repository, with no manual catalog upkeep | SRC-2 "Main risks" | SC-004 |
| G-5 | A team can adopt several plugins in one step | SRC-2 "Version 2", SRC-6 | SC-005 |
| G-6 | The maintainer learns what users miss and what is broken | SRC-2 "Version 2", SRC-6 | SC-006 |
| G-7 | Other tools can read the catalog | SRC-2 "Version 2", SRC-6 | SC-007 |

- Non-goal for now: the three additional features mentioned in SRC-6, until they are described (Q-3).
- Non-goal: AI chat, LLM search or search by meaning. They need a backend, an exposed key or a large download (SRC-2).
- Non-goal: accounts, ratings, comments and install counts. They need shared storage (SRC-2).
- Non-goal: artifacts outside this repository, including DevDigest's own `.claude/` files (D-1).
- Non-goal: choosing or migrating the plugins the marketplace will contain. That is separate work.

## 3. Definitions

| Term | Meaning |
|---|---|
| Marketplace | The `kass-market` repository, described by `.claude-plugin/marketplace.json` |
| Plugin | One entry in the marketplace file; the unit a user installs |
| Local plugin | A plugin whose `source` is a relative path in this repository |
| External plugin | A plugin whose `source` points anywhere else |
| Component | A skill, agent, command, hook or MCP server inside a local plugin |
| Artifact | A plugin or a component; everything that gets a card |
| Main text | The Markdown body of a skill, agent or command file, or a plugin's README. Reference files are not included |
| Catalog | The data generated from the repository that the site displays and searches |
| Runs-code component | A hook, MCP server, LSP server, monitor, mod or `bin/` executable in a plugin |
| Filler word | A query word with no search value, such as "I", "need", "a", "for" |
| Type word | A query word naming an artifact type, singular or plural, such as "skill" or "agents" |
| Plugin set | The plugins a user has collected to install together |
| Origin | Where an artifact's content comes from: the address of the original when it was adapted from another project |
| Evaluation summary | A small file the maintainer commits with a plugin, holding the outcome of its latest evaluation (IF-7) |

## 4. Current state — verified

- `Kass271/kass-market` is empty: no commits, no marketplace file, no plugins (SRC-5).
- It is **private**, and Pages is not enabled (SRC-5). On GitHub Free, Pages works only for public repositories; GitHub Pro and higher plans also allow private ones (SRC-4).
- The access token supplied for this work gets HTTP 403 from the Pages API (SRC-5).
- A project site is served under `/<repository>/`, so the expected address is `https://kass271.github.io/kass-market/` (SRC-4).
- Limits: 1 GB per published site, a soft limit of 100 GB of traffic per month, 10 minutes per deployment (SRC-4).
- Settings alone do not install a plugin: with `extraKnownMarketplaces` and `enabledPlugins` in a repository's `.claude/settings.json`, each contributor must still trust the folder and run `claude plugin install … --scope project` (SRC-3, organization settings).
- `claude plugin eval` writes its results to `evals/results/`, which the documentation says to keep out of git (SRC-3, plugin evals). The site therefore needs a separate committed summary.
- Plugin entries and skills accept a free-form `metadata` map that Claude Code does not act on, and a `license` field (SRC-3).
- New GitHub issues can be prefilled through URL parameters; a label is applied only if the user has permission to add labels ([GitHub docs](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/creating-an-issue)).

### Corrections to the brief

| Input says | Verified | Consequence |
|---|---|---|
| "All content in our repository" can be searched | The repository has no content yet | Tests use a fixture marketplace; the empty catalog is a specified state (EC-1) |
| The marketplace is a separate public repo (SRC-2, decision 1) | It was created private | D-4; the site cannot launch on GitHub Free until this changes |

## 4a. Module breakdown

n/a — single module

## 5. User stories

### US-1 Find an artifact by describing a task (P1)
As a Claude Code user, I want to type what I need in my own words, so that I find a fitting skill, agent or plugin.
- **Goal:** G-1 · **Source:** SRC-1
- **Why P1:** it is the core of the request.
- **Independent test:** V-1.
- **Scenarios:** AC-1 to AC-9

### US-2 Install what I found (P1)
As a Claude Code user, I want ready-to-copy commands, so that I can install without looking up the syntax.
- **Goal:** G-2 · **Source:** SRC-2 items 6, 8
- **Why P1:** finding something without being able to install it has little value.
- **Independent test:** V-2.
- **Scenarios:** AC-10 to AC-13

### US-3 Judge an artifact before installing (P2)
As a cautious user, I want to read an artifact and see what its plugin can run, so that I can decide whether to trust it.
- **Goal:** G-3 · **Source:** SRC-2 items 5, 7
- **Why P2:** the source is readable on GitHub without it.
- **Independent test:** V-3.
- **Scenarios:** AC-14 to AC-17

### US-4 Keep the site in step with the repository (P1)
As the marketplace maintainer, I want the site generated and checked on every change, so that it is never wrong or out of date.
- **Goal:** G-4 · **Source:** SRC-2 "Main risks"
- **Why P1:** the other stories depend on a correct catalog.
- **Independent test:** V-4.
- **Scenarios:** AC-18 to AC-22

### US-5 Collect plugins for a team (P2)
As a team lead, I want to pick several plugins and get one configuration, so that my team works with the same set.
- **Goal:** G-5 · **Source:** SRC-2 "Version 2", SRC-6
- **Why P2:** it builds on finding and installing single plugins.
- **Independent test:** V-9.
- **Scenarios:** AC-25 to AC-27

### US-6 Discover related and recent items (P3)
As a returning user, I want to see related artifacts and recent changes, so that I find useful things I did not search for.
- **Goal:** G-1 · **Source:** SRC-2 "Version 2", SRC-6
- **Why P3:** search already covers the main need.
- **Independent test:** V-10.
- **Scenarios:** AC-28 to AC-30

### US-7 Check quality before installing (P2)
As a cautious user, I want to see evaluation results, licence and origin, so that I can judge quality and terms of use.
- **Goal:** G-3 · **Source:** SRC-2 "Version 2", SRC-6
- **Why P2:** it completes US-3.
- **Independent test:** V-11.
- **Scenarios:** AC-31

### US-8 Tell the maintainer (P3)
As a user, I want to request a missing skill or report a problem, so that the marketplace improves.
- **Goal:** G-6 · **Source:** SRC-2 "Version 2", SRC-6
- **Why P3:** users can also open an issue on GitHub themselves.
- **Independent test:** V-12.
- **Scenarios:** AC-32

### US-9 Read the catalog from a tool (P3)
As a tool author, I want a stable catalog file, so that my tool can list and search the marketplace.
- **Goal:** G-7 · **Source:** SRC-2 "Version 2", SRC-6
- **Why P3:** no consumer exists yet.
- **Independent test:** V-13.
- **Scenarios:** AC-33

## 6. Functional requirements

| ID | Requirement (EARS) | Story | Source | Verified by |
|---|---|---|---|---|
| FR-001 | THE build SHALL create one catalog item for each plugin and for each skill, agent, command, hook and MCP server in a local plugin | US-1, US-4 | SRC-1 | AC-18 |
| FR-002 | THE start page SHALL show every artifact as a card, sorted by type (plugin, skill, agent, command, hook, MCP server) and then by name, while there is no query or filter | US-1 | SRC-1 | AC-1 |
| FR-003 | THE card SHALL show the artifact's type, name, description shortened to 200 characters, parent plugin and category | US-1 | SRC-2 item 3 | AC-1 |
| FR-004 | WHEN the user changes the query THE search SHALL update the cards without a page load or a submit action | US-1 | SRC-1 | AC-2 |
| FR-005 | THE search SHALL match against name, description, tags, category, parent plugin name and main text | US-1 | SRC-1 | AC-2 |
| FR-006 | THE search SHALL rank a match in the name above the same match in the description or tags, and that above the same match in the main text | US-1 | SRC-2 item 1 | AC-3 |
| FR-007 | THE search SHALL return artifacts that match at least one search word, ranking those that match more words higher when the matches are in the same field | US-1 | derived: FR-005 | AC-3 |
| FR-008 | THE search SHALL ignore case and filler words | US-1 | SRC-2 item 2 | AC-4 |
| FR-009 | WHERE the query contains a type word and at least one search word THE search SHALL rank artifacts of that type above equal matches of other types, without hiding the others | US-1 | SRC-2 item 2 | AC-4 |
| FR-010 | WHERE the query contains type words but no search word THE search SHALL show only artifacts of those types | US-1 | derived: FR-009 | AC-5 |
| FR-011 | THE search SHALL also match the synonyms defined for a word in a synonym list kept in the repository, ranked below direct matches | US-1 | SRC-2 item 2 | AC-6 |
| FR-012 | THE search SHALL match words that start with a search word of 3 or more characters, and words that differ by one character from a search word of 5 or more characters | US-1 | SRC-2 item 1 | AC-6 |
| FR-013 | WHILE a query is active THE card SHALL show an excerpt of the matched text with the matched words highlighted | US-1 | SRC-2 item 3 | AC-2 |
| FR-014 | THE start page SHALL offer filters by type, plugin and category, where values of one filter combine with OR and different filters with AND | US-1 | SRC-2 item 4 | AC-7 |
| FR-015 | THE start page SHALL keep the query and filters in the URL and restore them when that URL is opened | US-1 | SRC-2 item 4 | AC-8 |
| FR-016 | IF nothing matches THEN THE start page SHALL say so, offer to clear active filters, and list the available categories | US-1 | SRC-2 item 8 | AC-9 |
| FR-017 | THE plugin card and every detail page SHALL offer the command `/plugin install <plugin>@<marketplace>`, using the marketplace file's names | US-2 | SRC-2 item 6, SRC-3 | AC-10 |
| FR-018 | THE component card and detail page SHALL offer the parent plugin's install command and state that the whole plugin is installed | US-2 | SRC-2 item 6 | AC-10 |
| FR-019 | THE page SHALL show the one-time command `/plugin marketplace add Kass271/kass-market` next to the install command on detail pages and on the getting-started page | US-2 | SRC-3 | AC-11 |
| FR-020 | WHEN the user activates a copy button THE site SHALL copy the exact command and confirm it for at least 2 seconds | US-2 | SRC-2 item 6 | AC-12 |
| FR-021 | THE site SHALL have a getting-started page that covers adding the marketplace, installing, updating and removing a plugin, and turning on auto-update | US-2 | SRC-2 item 8, SRC-3 | AC-13 |
| FR-022 | THE site SHALL give every artifact its own detail page at a URL that depends only on its plugin, type and name | US-3 | SRC-2 item 5 | AC-14 |
| FR-023 | THE detail page SHALL show the full description, the rendered main text where there is one, and a link to the source file at the published commit | US-3 | SRC-2 item 5 | AC-14 |
| FR-024 | THE plugin detail page SHALL list the plugin's components, version when set, author when set, and licence when set | US-3 | SRC-2 item 5 | AC-15 |
| FR-025 | THE skill and command detail page SHALL show the invocation `/<plugin>:<name>` unless the artifact is marked as not user-invocable, and THE agent detail page SHALL show its declared tools and model | US-3 | SRC-2 item 5, SRC-3 | AC-15 |
| FR-026 | WHERE a plugin has a runs-code component THE site SHALL show a "Runs code" badge on the plugin and all of its components | US-3 | SRC-2 item 7, SRC-3 | AC-16 |
| FR-027 | THE detail page of an artifact with the badge SHALL list each kind of runs-code component, the command of each hook, and the command or URL of each MCP server | US-3 | SRC-2 items 5, 7 | AC-16 |
| FR-028 | THE site SHALL render artifact text without executing any script or loading any remote resource from it | US-3 | SRC-2 "Main risks" | AC-17 |
| FR-029 | IF an artifact has invalid catalog data (§9.2) THEN THE build SHALL fail and report every problem with its file path | US-4 | SRC-2 "Main risks" | AC-19 |
| FR-030 | WHEN a change is proposed in a pull request THE automated checks SHALL build the site and run its tests without publishing | US-4 | derived: FR-029 | AC-20 |
| FR-031 | WHEN a change reaches `main` and the build and tests pass THE site SHALL be published automatically | US-4 | SRC-2 "Main risks" | AC-20 |
| FR-032 | IF the build or a test fails THEN THE published site SHALL stay unchanged | US-4 | derived: FR-031 | AC-20 |
| FR-033 | THE site SHALL show the commit and date it was built from on every page | US-4 | derived: G-4 | AC-21 |
| FR-034 | THE automated checks SHALL run a list of sample queries with expected artifacts and fail below the threshold in §9.3 | US-1, US-4 | SRC-2 "Main risks" | AC-22 |
| FR-035 | THE plugin card and every detail page SHALL let the user add the plugin to the plugin set or remove it; on a component page this applies to the parent plugin | US-5 | SRC-2 "Version 2" | AC-25 |
| FR-036 | WHILE the plugin set is not empty THE site SHALL show the number of plugins in it on every page, with a link to the set page | US-5 | derived: FR-035 | AC-25 |
| FR-037 | THE site SHALL keep the plugin set while the user moves between pages or reloads in the same browser tab | US-5 | derived: FR-035 | AC-25 |
| FR-038 | THE set page SHALL list the chosen plugins with their "Runs code" badges and show one `settings.json` snippet that registers the marketplace and enables them (§9.5) | US-5 | SRC-2 "Version 2" | AC-26 |
| FR-039 | THE set page SHALL show the install command with project scope for each chosen plugin and state that the settings alone do not install them | US-5 | SRC-3 | AC-26 |
| FR-040 | THE set page SHALL offer a link that opens the same set for another person | US-5 | derived: FR-038 | AC-27 |
| FR-041 | THE detail page SHALL show up to 6 related artifacts, each with its reason, in this order: artifacts it uses, artifacts that use it, artifacts of other plugins that share a tag or category | US-6 | SRC-2 "Version 2" | AC-28 |
| FR-042 | IF an artifact has no related artifacts THEN THE detail page SHALL omit that section | US-6 | derived: FR-041 | AC-28 |
| FR-043 | THE what's-new page SHALL list the latest 100 added, updated and removed artifacts from the repository history, newest first and grouped by day, with a link to the commit and, for plugins, the old and new version | US-6 | SRC-2 "Version 2" | AC-29 |
| FR-044 | WHILE an artifact was added or updated within the last 30 days, by the visitor's date, THE card SHALL show the label "New" or "Updated" | US-6 | derived: FR-043 | AC-30 |
| FR-045 | THE detail page SHALL show the date of the artifact's last change | US-6 | derived: FR-043 | AC-29 |
| FR-046 | THE detail page SHALL show licence and origin, with "Not stated" where one is missing; a component without its own values uses those of its plugin | US-7 | SRC-2 "Version 2" | AC-31 |
| FR-047 | THE plugin detail page SHALL show the evaluation summary: score with the plugin, score without it when available, number of cases, date and evaluated version, or "No evaluation published" | US-7 | SRC-2 "Version 2" | AC-31 |
| FR-048 | IF the evaluated version differs from the current version THEN THE plugin detail page SHALL say which version the evaluation applies to | US-7 | derived: FR-047 | AC-31 |
| FR-049 | THE start page SHALL offer "Request a skill", which opens a prefilled GitHub issue containing the current query; the no-results state SHALL offer it prominently | US-8 | SRC-2 "Version 2" | AC-32 |
| FR-050 | THE detail page SHALL offer "Report a problem", which opens a prefilled GitHub issue containing the artifact, plugin, version, page address and built commit | US-8 | SRC-2 "Version 2" | AC-32 |
| FR-051 | THE site SHALL publish the catalog as a JSON file with the content of IF-6 | US-9 | SRC-2 "Version 2" | AC-33 |
| FR-052 | THE catalog file SHALL state its schema version, which SHALL increase when a field is removed, renamed or changes its meaning | US-9 | derived: FR-051 | AC-33 |
| FR-053 | THE site SHALL use the dark theme until the user chooses the light one, and SHALL remember the choice in that browser | US-1 | SRC-7 | AC-34 |
| FR-054 | THE site SHALL take all interface text from one localization file; artifact text, commands and search words are not interface text | US-4 | SRC-8 | AC-35 |
| FR-055 | THE automated checks SHALL report the website build, the website tests and the plugin checks as separate results, and neither the website nor the plugin checks SHALL wait for the other | US-4 | SRC-8 | AC-36 |
| FR-056 | IF `main` has a newer commit than the one that was built THEN THE automation SHALL NOT publish it | US-4 | SRC-8 | AC-37 |
| FR-057 | WHEN the site was published THE automation SHALL compare the commit in the live `catalog.json` with the published one and fail if they still differ after 10 minutes | US-4 | SRC-8 | AC-37 |

## 7. Non-functional requirements

| ID | Category | Requirement | Threshold | Verification | Source / goal |
|---|---|---|---|---|---|
| NFR-001 | Performance | Search feels immediate | ≤ 100 ms from input to updated cards, 95th percentile, 200 artifacts | V-5 | derived: FR-004 · G-1 |
| NFR-002 | Performance | The start page is light | ≤ 500 KB compressed in total, search data included, 100 artifacts | V-5 | SRC-4 · G-1 |
| NFR-003 | Scale | The catalog can grow | 500 artifacts build and publish within the 10-minute limit | V-6 | SRC-4 · G-4 |
| NFR-004 | Privacy | Visitors are not tracked by the site; queries and the plugin set stay in the browser until the user follows a link that contains them | 0 cookies, 0 analytics, 0 requests to other hosts | V-7 | SRC-4 · G-3 |
| NFR-005 | Security | No secret is needed at run time or included in the site | 0 credentials in published files | V-7 | SRC-1 · G-3 |
| NFR-006 | Accessibility | The site is usable by keyboard and screen reader | WCAG 2.2 AA; 0 violations in an automated check and all of AC-23 | V-8, AC-23 | SRC-2 item 8 · G-1 |
| NFR-007 | Compatibility | Works on current browsers, on phones and in both themes | Latest 2 versions of Chrome, Edge, Firefox and Safari; 360 px width without horizontal page scrolling; dark and light theme (FR-053) | V-8 | SRC-2 item 8 · G-1 |
| NFR-008 | Reliability | The same commit gives the same catalog | Two builds of one commit produce identical catalog data | V-6 | derived: FR-001 · G-4 |
| NFR-009 | Testability | Tests need no live service | All ACs pass with network access blocked | V-6 | derived: FR-030 · G-4 |

**Considered, not applicable:** tenancy (public, read-only, no accounts) · LLM cost (no model calls) · data retention (no user data stored) · more than one language (D-11) · runtime observability (static files; build output is the log, FR-029).

## 8. Key entities & data

| Entity | Represents | Key attributes | Relations |
|---|---|---|---|
| Change | An added, updated or removed artifact in the history | artifact, kind, date, commit, old and new version (optional) | belongs to one artifact |
| Marketplace | The repository catalog | name (text), description (text, optional) | has many plugins |
| Plugin | An installable unit | name, description, category (optional), tags (list), version (optional), author (optional), licence (optional), local or external, runs-code kinds (list) | belongs to the marketplace; has many components |
| Component | A skill, agent, command, hook or MCP server | type, name, description, main text (optional), type-specific details (FR-025, FR-027), source path | belongs to one plugin; inherits its category and tags |

Hooks have no name or description of their own. A hook item is one event of one plugin: its name is the event, such as `PreToolUse`, and its description lists the matchers and commands. An MCP server is named by its key and described by its command or URL.

An artifact counts as updated when any file of it changes; a plugin also when its version or any of its components changes.

Lifecycle: all data is regenerated on each build. A removed artifact disappears from the catalog with the next publication and appears as "Removed" on the what's-new page. Nothing is stored about users outside their browser.

## 9. Contracts & module interaction

### 9.1 Interfaces

| ID | Direction | Interface | Content | Owner |
|---|---|---|---|---|
| IF-1 | repository → build | `.claude-plugin/marketplace.json` | `name`, `description`, `plugins[]` with `name`, `source`, `description`, `category`, `tags`, `version` | Claude Code format (SRC-3) |
| IF-2 | repository → build | `plugin.json`, `skills/*/SKILL.md`, `agents/*.md`, `commands/*.md`, `hooks/hooks.json`, `.mcp.json`, `README.md` of each local plugin | Standard plugin layout | Claude Code format (SRC-3) |
| IF-3 | user → site | Start page URL parameters `q` (text), `type`, `plugin`, `category` (each repeatable) | Unknown parameters and values are ignored | site |
| IF-4 | user → site | Detail page URL `/plugins/<plugin>/` and `/plugins/<plugin>/<type>/<name>/`, below the site's base path. The common prefix keeps plugin names from colliding with other pages | Stable while the names do not change | site |
| IF-5 | maintainer → build | Synonym list and sample query list | word → synonyms; query → expected artifacts | site |
| IF-6 | site → tools | `/catalog.json`: `schemaVersion` (number, 1), `commit`, `builtAt`, `marketplace` (`name`, `repository`), `artifacts[]` with `type`, `name`, `plugin`, `description`, `category` (nullable), `tags`, `version` (nullable), `license` (nullable), `origin` (nullable), `dependencies` (list of `name`, `version` and `marketplace`, both nullable), `runsCode` (list), `url`, `sourceUrl`, `updatedAt` | Main text is not included | site |
| IF-7 | repository → build | `evals/summary.json` in a local plugin: `version`, `date`, `cases` (number), `scoreWith` (0–1), `scoreWithout` (0–1, optional) | Taken by the maintainer from the result of `claude plugin eval` | site |
| IF-8 | repository → build | `license`, and `metadata.origin` (web address), in the marketplace entry or a skill's frontmatter; `license` also in `plugin.json` | Optional | Claude Code format (SRC-3); `origin` is defined by the site |
| IF-9 | user → site | Set page URL parameter `plugins` (names separated by commas) | Unknown names are reported (EC-9) | site |
| IF-10 | site → GitHub | New-issue page of the repository with `title`, `body` and `labels` | Opened only when the user follows the link | GitHub |

IF-6 is the only public data contract. The search data's format is internal.

### 9.2 Errors

| When | Reported to | Result |
|---|---|---|
| The marketplace file or a plugin manifest is missing or is not valid JSON | maintainer, build output | build fails |
| A plugin, skill, agent or command has no name or no description after the fallbacks in EC-3 | maintainer, build output | build fails |
| Two artifacts of the same type in one plugin, or two plugins, share a name | maintainer, build output | build fails |
| A local plugin's directory does not exist | maintainer, build output | build fails |
| The names in the marketplace entry and the plugin manifest differ | maintainer, build output | build fails |
| A local plugin declares components outside the standard layout (IF-2) | maintainer, build output | build fails, so that nothing is silently missing |
| Search data cannot be loaded | user, message above the cards: "Search is unavailable. You can still browse the catalog." with a retry button | cards and detail pages keep working |
| The browser refuses clipboard access | user, next to the button: "Press Ctrl/Cmd+C to copy", with the command selected | manual copy |
| An evaluation summary (IF-7) is not valid, or the repository history is incomplete | maintainer, build output | build fails |
| Unknown page address | user, "Page not found" page with a search link | – |

### 9.3 Limits & constants

| Name | Value |
|---|---|
| Card description length | 200 characters |
| Main text included in search | first 20,000 characters per artifact |
| Query length | 200 characters; the rest is ignored |
| Related artifacts | 6 |
| What's-new entries | 100 |
| "New" and "Updated" labels | 30 days |
| Prefix match | search words of 3 or more characters |
| One-character typo match | search words of 5 or more characters |
| Sample queries | at least 20, and at least 1 per plugin |
| Sample query threshold | the expected artifact is in the first 5 results for at least 90% of queries |

### 9.4 Consumers & compatibility

IF-6 may gain fields at any time, so consumers must ignore fields they do not know. Claude Code reads IF-1 and IF-2 directly and does not depend on the site. The site must not require fields or files that `claude plugin validate` rejects.

### 9.5 Settings snippet

For a set of `react-kit` and `db-kit`:

```json
{
  "extraKnownMarketplaces": {
    "kass-market": {
      "source": { "source": "github", "repo": "Kass271/kass-market" }
    }
  },
  "enabledPlugins": {
    "db-kit@kass-market": true,
    "react-kit@kass-market": true
  }
}
```

The page says to merge it into the project's `.claude/settings.json`, because replacing that file would delete existing settings.

## 10. Workflow & communication

```mermaid
sequenceDiagram
  participant M as Maintainer
  participant R as Repository
  participant B as Build and checks
  participant P as GitHub Pages
  participant U as User's browser
  M->>R: Merge a plugin change
  R->>B: IF-1, IF-2, IF-5
  B->>B: Validate, generate catalog, run tests
  alt a check fails
    B-->>M: Every problem with its file path
    Note over P: Published site unchanged
  else all checks pass
    B->>P: Publish static files
  end
  U->>P: Open the site (IF-3, IF-4)
  P-->>U: Pages and search data
  U->>U: Search and filter locally
```

**Responsibilities:** the build validates the content and produces the catalog. The browser performs all searching and filtering. GitHub Pages only serves files. Claude Code performs the installation.

### Alternatives considered

| Option | Pros | Cons | Chosen? |
|---|---|---|---|
| Search data generated at build time, searched in the browser | No backend, works offline after loading, private | Download grows with the catalog | Yes (D-2) |
| Read the repository through the GitHub API at run time | Always current | Rate limits for anonymous visitors, slow, sends traffic to another host | No |
| Hosted search service | Strong ranking | External account, queries leave the browser | No |

## 11. UX & states

| Screen | State | What the user sees |
|---|---|---|
| Start page | Initial | Search field, filters, all cards, result count |
| Start page | Search data loading | Cards are visible; typed text is kept and applied when loading finishes |
| Start page | Results | Ranked cards with excerpts, and the result count |
| Start page | No results | FR-016 |
| Start page | Empty catalog | "No plugins published yet", with a link to the repository |
| Start page | Search failed | §9.2 |
| Detail page | Component | Name, type, badge, description, commands, details, main text, source link, link to its plugin |
| Detail page | External plugin | Marketplace entry data, "Hosted in another repository" and a source link |
| Getting started | – | FR-021 |
| Set page | Empty | "Your set is empty", with a link to the catalog |
| Set page | Filled | Plugins, snippet, install commands, share link, "Clear set" |
| Set page | Opened from a shared link | The shared set, with "Use this set" when the visitor already has a different one |
| What's new | Filled / empty | Changes grouped by day / "No changes yet" |

- **State ownership:** the URL holds the query and filters. Typing updates the current history entry; it does not add one per keystroke. Back from a detail page restores the search. The browser tab holds the plugin set; a shared link does not replace the visitor's own set until they choose "Use this set".
- **Without JavaScript:** the cards, detail pages and commands stay readable; search, filters, copy buttons and the plugin set need JavaScript.
- **Accessibility:** `/` moves focus to the search field, except while typing in a field. Result count changes are announced. Type and badge are never shown by colour alone.
- **Badge text:** "Runs code", explained as "This plugin includes hooks, servers or executables that can run on your computer."
- **Deviations from the design:** the prototype uses `#name` addresses and does not put the query and filters in the URL; the site must use IF-3, IF-4 and IF-9. The "Prototype only" strip is not part of the design.

## 11a. UI design brief

This section was the input for the UI design in [`site/design/`](../design/README.md), which now defines colours, typography, spacing and arrangement. If the two disagree, this spec decides behaviour and the prototype decides appearance.

### Screens

| ID | Screen | Address | Main job | Content in order of priority |
|---|---|---|---|---|
| S-1 | Catalog (start page) | `/` | Find an artifact | Search field with example queries · filters · result count · cards · "Request a skill" |
| S-2 | Plugin | `/plugins/<plugin>/` | Decide and install | Name, "Runs code" badge, description · install commands, "Add to set" · what it runs · components · quality (evaluation, licence, origin) · README · related · version, last change, source, "Report a problem" |
| S-3 | Component | `/plugins/<plugin>/<type>/<name>/` | Understand and install | Name, type, badge, description · parent plugin, install commands, "Add to set" · invocation, or tools and model, or commands · main text · licence, origin · related · last change, source, "Report a problem" |
| S-4 | Plugin set | `/set/` | Set up a team | Chosen plugins · settings snippet · install commands · share link |
| S-5 | What's new | `/whats-new/` | See changes | Changes by day |
| S-6 | Getting started | `/getting-started/` | Learn the steps | FR-021 |
| S-7 | Page not found | any other | Recover | Message · search link |

**On every page:** header with the site name, Catalog, What's new, Getting started, the plugin set with its count, and a GitHub link; footer with built commit and date, and a link to `catalog.json`.

### Navigation

```mermaid
flowchart LR
  S1[S-1 Catalog] --> S2[S-2 Plugin]
  S1 --> S3[S-3 Component]
  S2 <--> S3
  S2 -->|related| S2
  S5[S-5 What's new] --> S2
  S5 --> S3
  S1 -->|add to set| S4[S-4 Plugin set]
  S2 -->|add to set| S4
  S4 --> S2
  S6[S-6 Getting started] --> S1
```

### Elements that need a design

| Element | Variants and states |
|---|---|
| Search field | empty, typing, filled with clear action, loading, unavailable |
| Filter | off, on, several on, no longer matching anything; "Clear filters" |
| Card | six types; plugin (with install and set actions) and component (names its plugin); local, external; default, hover, focus; with excerpt; with "Runs code"; with "New" or "Updated" |
| Command block | default, copied, copy refused; long commands on a phone |
| Set action and header count | not in set, in set; 0, 1, many |
| Quality block | evaluation present, for an older version, absent; licence and origin present, "Not stated" |
| Rendered text | headings, lists, tables, code, links; long documents |
| Messages | no results, empty catalog, search unavailable, unknown set entries |

### Layouts

Designs are needed for S-1 to S-4 at 360 px and 1280 px, in light and dark mode. S-5 to S-7 need one width each. On a phone, filters open on demand and the search field stays reachable; nothing except code blocks and tables scrolls sideways.

### Sample content

Use these for realistic lengths. They are examples, not planned content.

| Type | Name | Description | Plugin | Category | Marks |
|---|---|---|---|---|---|
| Plugin | `react-kit` | Skills and a reviewer agent for building and testing React interfaces | – | frontend | Updated |
| Skill | `react-testing` | Use when writing or reviewing React component and hook tests. Covers query priority, user events, async patterns, mocking and common mistakes | `react-kit` | frontend | – |
| Agent | `ui-reviewer` | Read-only reviewer for React changes: accessibility, state handling and component structure | `react-kit` | frontend | New |
| Plugin | `db-kit` | PostgreSQL schema design and safe migrations | – | backend | Runs code |
| Hook | `PreToolUse` | Bash: checks database commands before they run | `db-kit` | backend | Runs code |
| MCP server | `schema-browser` | `node ${CLAUDE_PLUGIN_ROOT}/server.js` | `db-kit` | backend | Runs code |

Evaluation example: score 0.92 with the plugin, 0.55 without, 12 cases, 2026-12-20, version 1.2.0.

## 12. Edge cases

| ID | What happens when … | Expected behaviour | Source | Verified by |
|---|---|---|---|---|
| EC-1 | The marketplace has no plugins | The build passes and the empty state is shown | SRC-5 | AC-24 |
| EC-2 | A plugin is external | It gets a plugin card and page from its marketplace entry; its components are not listed, and the page says so | SRC-3 | AC-24 |
| EC-3 | A skill has no `name`, or a plugin entry has no `description` | The skill's directory name, or the description in the plugin's manifest, is used | SRC-3 | AC-19 |
| EC-4 | The query has only filler words | All artifacts are shown, as with no query | derived: FR-008 | AC-5 |
| EC-5 | The query contains HTML or special characters | It is treated as plain text | derived: FR-028 | AC-17 |
| EC-6 | Main text links to a relative file or contains a remote image | The link opens the file on GitHub at the published commit; the image becomes a link | derived: FR-028 | AC-17 |
| EC-7 | Two plugins contain a component with the same name | Both are shown, told apart by their parent plugin | derived: FR-022 | AC-18 |
| EC-8 | An artifact was renamed or removed and an old link is opened | The "Page not found" page is shown | derived: FR-022 | AC-24 |
| EC-9 | A shared set names a plugin that no longer exists | The other plugins are shown, with a message naming the missing one | derived: FR-040 | AC-27 |
| EC-10 | An evaluation summary is present but not valid | The build fails | derived: FR-047 | AC-31 |
| EC-11 | The build has only part of the repository history | The build fails instead of showing wrong dates | derived: FR-043 | AC-29 |

## 13. Acceptance criteria & verification

Levels: **unit** (logic alone) · **build** (the build run on a fixture marketplace) · **e2e** (a browser on the locally served site). The fixture marketplace contains plugin `react-kit` (category "frontend", skills `react-testing` and `react-forms`, agent `ui-reviewer`), plugin `db-kit` (category "backend", skill `postgres-design`, command `migrate`, one `PreToolUse` hook, one MCP server) and external plugin `remote-kit` (no category or tags). `ui-reviewer` declares the skill `react-testing`.

### 13.1 Acceptance criteria

| ID | Given / When / Then | Proves | Level |
|---|---|---|---|
| AC-1 | Given the fixture, When the start page opens, Then 10 cards are shown, plugins first in the order `db-kit`, `react-kit`, `remote-kit`, and the `react-testing` card shows "Skill", its description of at most 200 characters, `react-kit` and "frontend" | FR-002, FR-003 | e2e |
| AC-2 | Given the start page, When the user types "forms", Then without a page load `react-forms` is shown with an excerpt in which "forms" is highlighted; and a word that occurs only in the main text of `postgres-design` finds that skill | FR-004, FR-005, FR-013 | e2e |
| AC-3 | Given three artifacts with the word "schema" once in the name, description and main text respectively, When "schema" is searched, Then they are returned in that order; and of two artifacts with description matches, the one matching both words of "schema index" comes first | FR-006, FR-007 | unit |
| AC-4 | Given the fixture, When "I need a SKILL for testing React" is searched, Then `react-testing` is first, and `ui-reviewer`, which mentions React, is still in the results | FR-008, FR-009 | unit |
| AC-5 | Given the fixture, When "agents" is searched, Then only `ui-reviewer` is returned; When "I need a" is searched, Then all 10 artifacts are returned | FR-010, EC-4 | unit |
| AC-6 | Given the synonym `db` → `postgres`, When "db", "postg" or "postgras" is searched, Then `postgres-design` is returned each time; and for "db" the plugin `db-kit` ranks above it | FR-011, FR-012 | unit |
| AC-7 | Given the start page, When types Skill and Agent and category "frontend" are selected, Then exactly `react-forms`, `react-testing` and `ui-reviewer` are shown | FR-014 | e2e |
| AC-8 | Given the URL parameters `q=react&type=skill`, When the page opens, Then the field shows "react", the Skill filter is on and only skills are shown; and after opening a card, Back restores the same view | FR-015 | e2e |
| AC-9 | Given the filter "backend", When "zzzzqqq" is searched, Then a no-results message, a "Clear filters" action and the categories "backend" and "frontend" are shown | FR-016 | e2e |
| AC-10 | Given marketplace name `fixture-market`, When the `react-testing` page opens, Then it shows `/plugin install react-kit@fixture-market` and says that the whole `react-kit` plugin is installed; and the `react-kit` card offers the same command | FR-017, FR-018 | e2e |
| AC-11 | Given any detail page or the getting-started page, When it opens, Then `/plugin marketplace add Kass271/kass-market` is shown | FR-019 | e2e |
| AC-12 | Given a detail page, When the copy button is activated, Then the clipboard holds exactly the command and "Copied" is visible for at least 2 seconds; and with clipboard access refused, the command is selected and the §9.2 message is shown | FR-020 | e2e |
| AC-13 | Given the getting-started page, When it opens, Then it has sections for adding, installing, updating, removing and auto-update | FR-021 | e2e |
| AC-14 | Given the fixture, When `/plugins/react-kit/skill/react-testing/` opens, Then the full description, rendered main text and a source link containing the built commit are shown | FR-022, FR-023 | e2e |
| AC-15 | Given the fixture, When the `react-kit`, `react-testing` and `ui-reviewer` pages open, Then they show the plugin's 3 components, version, author and licence; the invocation `/react-kit:react-testing`; and the agent's tools and model; and a skill marked not user-invocable shows no invocation | FR-024, FR-025 | e2e |
| AC-16 | Given the fixture, When the start page opens, Then `db-kit` and its 4 components have the "Runs code" badge and `react-kit` has none; and the `db-kit` page lists "hooks" and "MCP server" with their commands | FR-026, FR-027 | e2e |
| AC-17 | Given a skill whose text contains a script, an inline event handler, a `javascript:` link, a remote image and a relative link, When its page opens, Then no script runs, no request goes to another host, the image is a link and the relative link points to GitHub; and the query `<img src=x onerror=alert(1)>` is shown as text | FR-028, EC-5, EC-6 | e2e |
| AC-18 | Given the fixture, When the site is built, Then the catalog has 3 plugins, 3 skills, 1 agent, 1 command, 1 hook and 1 MCP server; and with a second `react-testing` skill added to `db-kit`, both exist with different URLs | FR-001, EC-7 | build |
| AC-19 | Given a fixture with an agent that has no description and a local plugin whose directory is missing, When the site is built, Then the build fails and names both files or entries; and a skill without a `name` is listed under its directory name | FR-029, EC-3 | build |
| AC-20 | Given the automation definition, When a pull request, a passing change on `main` and a failing change on `main` are considered, Then only the passing change on `main` reaches the publish step | FR-030, FR-031, FR-032 | build |
| AC-21 | Given a site built from a known commit, When any page opens, Then the short commit and build date are shown | FR-033 | e2e |
| AC-22 | Given 20 sample queries of which 3 miss the first 5 results, When the checks run, Then they fail and list the 3 queries; with 2 misses they pass | FR-034 | unit |
| AC-23 | Given the start page and only a keyboard, When the user presses `/`, types "react", moves to a card, opens it and activates copy, Then every step works with visible focus and the result count is announced | NFR-006 | e2e |
| AC-24 | Given a marketplace with no plugins, Then the build passes and "No plugins published yet" is shown; Given the fixture, Then the `remote-kit` page says that it is hosted in another repository and that its components are not listed; and an unknown address shows "Page not found" | EC-1, EC-2, EC-8 | e2e |
| AC-25 | Given an empty set, When the user adds `react-kit` from its card and `db-kit` from the `migrate` page, Then the header shows 2 on every page, also after a reload; and removing `db-kit` changes it to 1 | FR-035, FR-036, FR-037 | e2e |
| AC-26 | Given a set of `react-kit` and `db-kit`, When the set page opens, Then the snippet is valid JSON equal to §9.5 with the fixture's marketplace name, `db-kit` has the "Runs code" badge, and `claude plugin install react-kit@fixture-market --scope project` and the note that settings do not install plugins are shown | FR-038, FR-039 | e2e |
| AC-27 | Given `/set/?plugins=react-kit,gone-kit` and an own set of `db-kit`, When the page opens, Then `react-kit` is shown with a message naming `gone-kit`, and the own set stays `db-kit` until "Use this set" is chosen; and the share link of a set reopens the same set | FR-040, EC-9 | e2e |
| AC-28 | Given the fixture, When the `ui-reviewer` page opens, Then `react-testing` is related with the reason "Uses"; the `react-testing` page shows `ui-reviewer` as "Used by"; and the `remote-kit` page has no related section | FR-041, FR-042 | e2e |
| AC-29 | Given a history that adds `db-kit` 1.0.0, updates it to 1.1.0 and removes a skill on three days, When the site is built, Then the what's-new page lists "Removed", "Updated 1.0.0 → 1.1.0" and "Added" in that order with commit links, and the `db-kit` page shows its last change date; and with a truncated history the build fails | FR-043, FR-045, EC-11 | build |
| AC-30 | Given an artifact added on 1 December, When cards are shown on 31 December and on 1 January, Then "New" is shown on the first date and not on the second | FR-044 | unit |
| AC-31 | Given `react-kit` 1.3.0 with licence MIT, no origin and an evaluation of 1.2.0 (0.92 with, 0.55 without, 12 cases), When its page opens, Then all values, "For version 1.2.0" and origin "Not stated" are shown; `db-kit` shows "No evaluation published"; and a summary without `scoreWith` makes the build fail | FR-046, FR-047, FR-048, EC-10 | e2e |
| AC-32 | Given the query "terraform" without results, Then "Request a skill" links to the repository's new-issue page with "terraform" in the text; Given the `migrate` page, Then "Report a problem" contains `migrate`, `db-kit`, its version, the page address and the commit | FR-049, FR-050 | e2e |
| AC-33 | Given the fixture, When the site is built, Then `catalog.json` has `schemaVersion` 1 and 10 artifacts with every field of IF-6, and every `url` leads to an existing page | FR-051, FR-052 | build |
| AC-34 | Given a first visit on a system set to light mode, When the site opens, Then it is dark; and after "Light theme" is chosen, it is light on every page and after a reload | FR-053 | e2e |
| AC-35 | Given the source of the components, layouts, pages and shared code, When it is checked, Then it contains no interface text, and every text in the localization file is used with exactly the values it needs | FR-054 | unit |
| AC-36 | Given the automation definition, Then its results are named "Website build", "Website tests", "Publish website" and "Plugin checks", and the first two and the last do not depend on each other | FR-055 | unit |
| AC-37 | Given `main` has moved on, When an older run reaches publishing, Then it is skipped; Given the live site keeps showing an older commit, Then the run fails | FR-056, FR-057 | unit, and a check on GitHub |

### 13.2 Other verification

| ID | Verifies | Method | Conditions / data | Pass when … |
|---|---|---|---|---|
| V-1 | US-1 independent test, SC-001 | Demonstration | published site, real content | A person types a task sentence and opens a fitting artifact |
| V-2 | US-2 independent test, SC-002 | Demonstration | published site, Claude Code without this marketplace | Pasting the two copied commands installs the plugin |
| V-3 | US-3 independent test, SC-003 | Demonstration | a plugin with a hook | A person names the command the hook runs without leaving the site |
| V-4 | US-4 independent test, SC-004 | Demonstration | a description changed on `main` | The new text and commit appear on the site with no other action |
| V-5 | NFR-001, NFR-002 | Measurement | generated marketplaces with 200 and 100 artifacts, a current laptop, 50 queries | Both thresholds are met |
| V-6 | NFR-003, NFR-008, NFR-009 | Measurement | 500 generated artifacts; two builds of one commit; tests with network access blocked | Under 10 minutes; identical catalog data; all tests pass |
| V-7 | NFR-004, NFR-005 | Inspection | network and storage panels during search, copy and browsing; scan of the published files | No cookies, no other hosts, no credentials |
| V-8 | NFR-006, NFR-007 | Measurement and inspection | automated accessibility check on all page types; the listed browsers; 360 px width; dark and light theme | 0 violations; no broken layout |
| V-9 | US-5 independent test, SC-005 | Demonstration | a test project, two plugins | After merging the snippet and running the shown commands, both plugins load |
| V-10 | US-6 independent test | Demonstration | published site | A person reaches a related artifact and a recent change from the pages alone |
| V-11 | US-7 independent test | Demonstration | a plugin with an evaluation summary | A person states its licence, origin and score |
| V-12 | US-8 independent test, SC-006 | Demonstration | a signed-in GitHub account | Both links open a filled-in issue form |
| V-13 | US-9 independent test, SC-007 | Demonstration | a command-line JSON tool | All skills are listed using only `catalog.json` |

## 14. Success criteria

| ID | Measurable outcome | Goal | How measured |
|---|---|---|---|
| SC-001 | For at least 90% of the sample task queries, the right artifact is among the first 5 results | G-1 | FR-034 on real content, V-1 |
| SC-002 | A new user installs a found plugin using only what the site shows | G-2 | V-2 |
| SC-003 | A user can say what a plugin runs before installing it | G-3 | V-3 |
| SC-004 | A merged change is visible on the site within 15 minutes, with no manual step | G-4 | V-4 |
| SC-005 | A team member gets a shared plugin set working using only the set page | G-5 | V-9 |
| SC-006 | A user reports a gap or problem without typing which artifact or version it is about | G-6 | V-12 |
| SC-007 | A tool can list the whole catalog from one file | G-7 | V-13 |

## 15. Assumptions

None.

## 15a. Proposals

None.

## 16. Decisions

| ID | Question | Decision | Consequence | By | Date |
|---|---|---|---|---|---|
| D-1 | Where do the marketplace and the site live? | Together in `Kass271/kass-market` | The site covers this repository only | user | 2026-12-22 |
| D-2 | Which scope? | Version 1 as proposed | §2 non-goals move to version 2 or are dropped | user | 2026-12-22 |
| D-3 | Which stack? | Astro with MiniSearch | A constraint for the implementation plan; no requirement here depends on it | user | 2026-12-22 |
| D-4 | Q-1: when does the repository become public? | Default accepted: the owner makes it public before the first publication | Everything except publishing can be built and tested before that | user | 2026-12-23 |
| D-5 | Q-2: what is the marketplace `name`? | Default accepted: `kass-market` | Permanent; every install command uses it | user | 2026-12-23 |
| D-6 | Is version 2 included? | Yes: plugin set, related items, what's new, quality signals, feedback links, `catalog.json` | US-5 to US-9; still excluded: AI search, ratings, comments, accounts, install counts | user | 2026-12-23 |
| D-7 | Does the site need release or rollback scripts? | No. Plugins have one (`scripts/plugin-release.mjs`); the site is published from `main` | Reverting a commit on `main` restores the earlier site through FR-031 | assistant, on user request to assess | 2026-12-23 |
| D-8 | Which design? | One design, the prototype in `site/design/`; dark by default instead of following the system setting | FR-053 replaces the earlier system-setting rule in NFR-007 | user (SRC-7) | 2026-12-23 |
| D-9 | How is the interface built? | Astro with React for the interactive parts (search, filters, copy, plugin set, theme) and MiniSearch. Extends D-3 | About 69 KB more to download, within NFR-002; pages stay readable without JavaScript | user | 2026-12-23 |
| D-10 | Does the site launch with content? | Yes, with one small plugin | `vitest-kit`, chosen by the assistant because it is the user's own work and not tied to another project | user / assistant | 2026-12-23 |
| D-11 | Which languages? | English only | One localization file; a second language would also need its own addresses and a switch | user (SRC-8) | 2026-12-24 |
| D-12 | Which changes rebuild the site? | Every pull request and every push to `main`, without a path filter; publishing waits for the build and the tests | A skipped required check would block a pull request | user (SRC-8) | 2026-12-24 |

## 17. Open questions

Q-1 became D-4 and Q-2 became D-5 when revision 1 was approved.

| ID | Question | Blocking? | Default applied | Options + recommendation |
|---|---|---|---|---|
| Q-3 | What are the three additional features in SRC-6? | No for this revision, **yes for a final UI design** | Not included `[OPEN Q-3]` | Add them in revision 3 before the design is final, because they may change screens or navigation |
| Q-4 | Who updates the evaluation summary (IF-7)? | No | The maintainer, by hand after an evaluation | (a) by hand, (b) automated in CI, which needs a model credential. Recommended: (a) |

## 18. Risks

| Risk | Likelihood / impact | Mitigation |
|---|---|---|
| Keyword search misses a task described in other words | High / medium | Synonyms (FR-011), sample queries (FR-034), clear descriptions |
| GitHub Actions does not run: `Kass271/dev-digest` shows no runs since 2026-12-08 although Actions is enabled; the cause is unknown and may affect the whole account | Medium / high | Confirm early with a minimal run in this repository; publishing from a branch is the fallback |
| Pages cannot be enabled with the supplied token (HTTP 403) | Certain / low | The owner enables Pages once in the repository settings, or grants the token Pages access |
| Republished third-party skills have unclear licences | Medium / high | Check the licence before adding content; the site shows the licence when set (FR-024) |
| The plugin format gains new component types | Medium / low | The build fails on a non-standard layout (§9.2); extend IF-2 when needed |
| Evaluation summaries go out of date | High / low | The page names the evaluated version (FR-048) |
| The larger scope delays the first launch | Medium / medium | Build the P1 stories first; each later story can ship on its own |

## 19. Deviations — as implemented

| Topic | As built | Why |
|---|---|---|
| Local plugins (§3) | Must be in `./plugins/<name>`; the build refuses other folders | Nothing outside `plugins/` can be published by mistake |
| Component kinds (§9.2) | Output styles, themes, workflows and components in subfolders of `agents/` or `commands/` stop the build | The catalog has no page type for them yet, and leaving them out silently is not allowed |
| Build date (FR-033, IF-6 `builtAt`) | The date of the built commit | Two builds of one commit must be identical (NFR-008) |
| Related by topic (FR-041) | Only artifacts of the same type | Follows the approved prototype |
| GitHub link (§11a) | In the footer, not the header | Follows the approved prototype; keeps the header on a phone to two rows |
| Merge commits (FR-043) | A merge counts as one change, on the day it reached `main` | Visitors see published changes, not drafts |

Not verified yet: AC-20, AC-36 and AC-37 on GitHub itself, V-1 to V-4 and V-9 to V-13, which need the published site.

## 20. Revision log

| Rev | Date | Status | Change |
|---|---|---|---|
| 1 | 2026-12-22 | in-review | First version |
| 1 | 2026-12-23 | approved | Approved by the user in chat; defaults of Q-1 and Q-2 accepted (D-4, D-5) |
| 2 | 2026-12-23 | in-review | Revision 1 was approved. Added the version 2 features (US-5 to US-9, FR-035 to FR-052), the UI design brief (§11a), the design prototype with theme choice (FR-053) and D-6 to D-8; detail page addresses now start with `/plugins/` |
| 2 | 2026-12-23 | approved | Approved by the user in chat, together with the design; Q-3 stays open and Q-4 uses its default |
| 2 | 2026-12-24 | approved | Recorded D-9, D-10 (user decisions) and the differences as built (§19); no requirement changed |
| 3 | 2026-12-24 | approved | Dependencies of a plugin on its page and in IF-6, as approved by the user in `docs/specs/2026-12-24-plugin-collection.md` (FR-16) |
| 4 | 2026-12-24 | approved | Localization file, separate checks and safer publishing, as approved by the user in chat (SRC-8): FR-054 to FR-057, AC-35, AC-36, AC-37, D-11, D-12 |

## 21. Traceability matrix

| Requirement | Source | Goal | Story | Verified by | Method |
|---|---|---|---|---|---|
| FR-001 | SRC-1 | G-1, G-4 | US-1, US-4 | AC-18 | test (build) |
| FR-002 | SRC-1 | G-1 | US-1 | AC-1 | test (e2e) |
| FR-003 | SRC-2 item 3 | G-1 | US-1 | AC-1 | test (e2e) |
| FR-004 | SRC-1 | G-1 | US-1 | AC-2 | test (e2e) |
| FR-005 | SRC-1 | G-1 | US-1 | AC-2 | test (e2e) |
| FR-006 | SRC-2 item 1 | G-1 | US-1 | AC-3 | test (unit) |
| FR-007 | derived: FR-005 | G-1 | US-1 | AC-3 | test (unit) |
| FR-008 | SRC-2 item 2 | G-1 | US-1 | AC-4 | test (unit) |
| FR-009 | SRC-2 item 2 | G-1 | US-1 | AC-4 | test (unit) |
| FR-010 | derived: FR-009 | G-1 | US-1 | AC-5 | test (unit) |
| FR-011 | SRC-2 item 2 | G-1 | US-1 | AC-6 | test (unit) |
| FR-012 | SRC-2 item 1 | G-1 | US-1 | AC-6 | test (unit) |
| FR-013 | SRC-2 item 3 | G-1 | US-1 | AC-2 | test (e2e) |
| FR-014 | SRC-2 item 4 | G-1 | US-1 | AC-7 | test (e2e) |
| FR-015 | SRC-2 item 4 | G-1 | US-1 | AC-8 | test (e2e) |
| FR-016 | SRC-2 item 8 | G-1 | US-1 | AC-9 | test (e2e) |
| FR-017 | SRC-2 item 6, SRC-3 | G-2 | US-2 | AC-10 | test (e2e) |
| FR-018 | SRC-2 item 6 | G-2 | US-2 | AC-10 | test (e2e) |
| FR-019 | SRC-3 | G-2 | US-2 | AC-11 | test (e2e) |
| FR-020 | SRC-2 item 6 | G-2 | US-2 | AC-12 | test (e2e) |
| FR-021 | SRC-2 item 8, SRC-3 | G-2 | US-2 | AC-13 | test (e2e) |
| FR-022 | SRC-2 item 5 | G-3 | US-3 | AC-14 | test (e2e) |
| FR-023 | SRC-2 item 5 | G-3 | US-3 | AC-14 | test (e2e) |
| FR-024 | SRC-2 item 5 | G-3 | US-3 | AC-15 | test (e2e) |
| FR-025 | SRC-2 item 5, SRC-3 | G-3 | US-3 | AC-15 | test (e2e) |
| FR-026 | SRC-2 item 7, SRC-3 | G-3 | US-3 | AC-16 | test (e2e) |
| FR-027 | SRC-2 items 5, 7 | G-3 | US-3 | AC-16 | test (e2e) |
| FR-028 | SRC-2 "Main risks" | G-3 | US-3 | AC-17 | test (e2e) |
| FR-029 | SRC-2 "Main risks" | G-4 | US-4 | AC-19 | test (build) |
| FR-030 | derived: FR-029 | G-4 | US-4 | AC-20 | test (build) |
| FR-031 | SRC-2 "Main risks" | G-4 | US-4 | AC-20 | test (build) |
| FR-032 | derived: FR-031 | G-4 | US-4 | AC-20 | test (build) |
| FR-033 | derived: G-4 | G-4 | US-4 | AC-21 | test (e2e) |
| FR-034 | SRC-2 "Main risks" | G-1, G-4 | US-1, US-4 | AC-22 | test (unit) |
| FR-035 | SRC-2 "Version 2" | G-5 | US-5 | AC-25 | test (e2e) |
| FR-036 | derived: FR-035 | G-5 | US-5 | AC-25 | test (e2e) |
| FR-037 | derived: FR-035 | G-5 | US-5 | AC-25 | test (e2e) |
| FR-038 | SRC-2 "Version 2" | G-5 | US-5 | AC-26 | test (e2e) |
| FR-039 | SRC-3 | G-5 | US-5 | AC-26 | test (e2e) |
| FR-040 | derived: FR-038 | G-5 | US-5 | AC-27 | test (e2e) |
| FR-041 | SRC-2 "Version 2" | G-1 | US-6 | AC-28 | test (e2e) |
| FR-042 | derived: FR-041 | G-1 | US-6 | AC-28 | test (e2e) |
| FR-043 | SRC-2 "Version 2" | G-1 | US-6 | AC-29 | test (build) |
| FR-044 | derived: FR-043 | G-1 | US-6 | AC-30 | test (unit) |
| FR-045 | derived: FR-043 | G-1 | US-6 | AC-29 | test (build) |
| FR-046 | SRC-2 "Version 2" | G-3 | US-7 | AC-31 | test (e2e) |
| FR-047 | SRC-2 "Version 2" | G-3 | US-7 | AC-31 | test (e2e) |
| FR-048 | derived: FR-047 | G-3 | US-7 | AC-31 | test (e2e) |
| FR-049 | SRC-2 "Version 2" | G-6 | US-8 | AC-32 | test (e2e) |
| FR-050 | SRC-2 "Version 2" | G-6 | US-8 | AC-32 | test (e2e) |
| FR-051 | SRC-2 "Version 2" | G-7 | US-9 | AC-33 | test (build) |
| FR-052 | derived: FR-051 | G-7 | US-9 | AC-33 | test (build) |
| FR-053 | SRC-7 | G-1 | US-1 | AC-34 | test (e2e) |
| FR-054 | SRC-8 | G-4 | US-4 | AC-35 | test (unit) |
| FR-055 | SRC-8 | G-4 | US-4 | AC-36 | test (unit) |
| FR-056 | SRC-8 | G-4 | US-4 | AC-37 | test (unit), inspection |
| FR-057 | SRC-8 | G-4 | US-4 | AC-37 | inspection |
| NFR-001 | derived: FR-004 | G-1 | US-1 | V-5 | measurement |
| NFR-002 | SRC-4 | G-1 | US-1 | V-5 | measurement |
| NFR-003 | SRC-4 | G-4 | US-4 | V-6 | measurement |
| NFR-004 | SRC-4 | G-3 | US-3 | V-7 | inspection |
| NFR-005 | SRC-1 | G-3 | US-3 | V-7 | inspection |
| NFR-006 | SRC-2 item 8 | G-1 | US-1 | V-8, AC-23 | measurement, inspection, test (e2e) |
| NFR-007 | SRC-2 item 8 | G-1 | US-1 | V-8 | measurement, inspection |
| NFR-008 | derived: FR-001 | G-4 | US-4 | V-6 | measurement |
| NFR-009 | derived: FR-030 | G-4 | US-4 | V-6 | measurement |
| EC-1 | SRC-5 | G-4 | US-4 | AC-24 | test (e2e) |
| EC-2 | SRC-3 | G-1 | US-1 | AC-24 | test (e2e) |
| EC-3 | SRC-3 | G-4 | US-4 | AC-19 | test (build) |
| EC-4 | derived: FR-008 | G-1 | US-1 | AC-5 | test (unit) |
| EC-5 | derived: FR-028 | G-3 | US-3 | AC-17 | test (e2e) |
| EC-6 | derived: FR-028 | G-3 | US-3 | AC-17 | test (e2e) |
| EC-7 | derived: FR-022 | G-3 | US-3 | AC-18 | test (build) |
| EC-8 | derived: FR-022 | G-3 | US-3 | AC-24 | test (e2e) |
| EC-9 | derived: FR-040 | G-5 | US-5 | AC-27 | test (e2e) |
| EC-10 | derived: FR-047 | G-3 | US-7 | AC-31 | test (e2e) |
| EC-11 | derived: FR-043 | G-1 | US-6 | AC-29 | test (build) |
