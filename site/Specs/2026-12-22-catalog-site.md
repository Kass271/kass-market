---
title: Catalog site
feature: catalog-site
created: 2026-12-22
scope: site
modules: [site]
status: approved
revision: 1
author: specreator
design: ["SRC-1 text: user request 'GitHub Pages UI Catalog Specification', 2026-12-22", "SRC-2 text: scope proposal accepted by the user, 2026-12-22", "SRC-3 docs: Claude Code plugin documentation", "SRC-4 docs: GitHub Pages documentation", "SRC-5 repository: Kass271/kass-market"]
related: []
updated: 2026-12-23
---

# Catalog site

> Scope: site (new module in `kass-market`) · Design sources: request text (SRC-1) · accepted proposal (SRC-2). There are no visual designs.

## 0. Sources

| ID | Type | Reference | Version / date read |
|---|---|---|---|
| SRC-1 | request | "GitHub Pages UI Catalog Specification": keyword search over all plugins, skills, agents and other content, results as cards, more useful features within GitHub Pages limits | 2026-12-22 |
| SRC-2 | user decision | Scope proposal: "Version 1" items 1–8, "Version 2", "Leave out for now", "Main risks". Accepted by the user | 2026-12-22 |
| SRC-3 | documentation | Claude Code docs: [marketplace reference](https://code.claude.com/docs/en/plugins/marketplace-reference), [components](https://code.claude.com/docs/en/plugins/components), [security](https://code.claude.com/docs/en/plugins/security), [install](https://code.claude.com/docs/en/plugins/install) | 2026-12-22 |
| SRC-4 | documentation | GitHub docs: [Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits), [What is GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) | 2026-12-22 |
| SRC-5 | repository | `Kass271/kass-market`, checked through the GitHub API | 2026-12-22 |

## 1. Context

A marketplace is a git repository with a catalog file and plugins. Users can browse plugins inside Claude Code, but someone with a task in mind ("I need a skill for testing React") has no web page where they can search the skills and agents *inside* the plugins, read them, and see what they would run before installing (SRC-1). This feature adds a public website, hosted on GitHub Pages and generated from the repository, that does this without a backend.

## 2. Goals / Non-goals

| ID | Goal | Source | Measured by |
|---|---|---|---|
| G-1 | A user who describes a task finds the matching artifact | SRC-1 | SC-001 |
| G-2 | A user gets from an artifact to an installed plugin without reading other documentation | SRC-2 items 6, 8 | SC-002 |
| G-3 | A user can judge what a plugin does and runs before installing it | SRC-2 items 5, 7 | SC-003 |
| G-4 | The site always matches the repository, with no manual catalog upkeep | SRC-2 "Main risks" | SC-004 |

- Non-goal (planned for version 2, SRC-2): plugin set builder, related items, what's new, quality signals, "Request a skill" and "Report a problem" links, a documented public `catalog.json`.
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

## 4. Current state — verified

- `Kass271/kass-market` is empty: no commits, no marketplace file, no plugins (SRC-5).
- It is **private**, and Pages is not enabled (SRC-5). On GitHub Free, Pages works only for public repositories; GitHub Pro and higher plans also allow private ones (SRC-4).
- The access token supplied for this work gets HTTP 403 from the Pages API (SRC-5).
- A project site is served under `/<repository>/`, so the expected address is `https://kass271.github.io/kass-market/` (SRC-4).
- Limits: 1 GB per published site, a soft limit of 100 GB of traffic per month, 10 minutes per deployment (SRC-4).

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

## 7. Non-functional requirements

| ID | Category | Requirement | Threshold | Verification | Source / goal |
|---|---|---|---|---|---|
| NFR-001 | Performance | Search feels immediate | ≤ 100 ms from input to updated cards, 95th percentile, 200 artifacts | V-5 | derived: FR-004 · G-1 |
| NFR-002 | Performance | The start page is light | ≤ 500 KB compressed in total, search data included, 100 artifacts | V-5 | SRC-4 · G-1 |
| NFR-003 | Scale | The catalog can grow | 500 artifacts build and publish within the 10-minute limit | V-6 | SRC-4 · G-4 |
| NFR-004 | Privacy | Visitors are not tracked by the site, and queries stay in the browser | 0 cookies, 0 analytics, 0 requests to other hosts | V-7 | SRC-4 · G-3 |
| NFR-005 | Security | No secret is needed at run time or included in the site | 0 credentials in published files | V-7 | SRC-1 · G-3 |
| NFR-006 | Accessibility | The site is usable by keyboard and screen reader | WCAG 2.2 AA; 0 violations in an automated check and all of AC-23 | V-8, AC-23 | SRC-2 item 8 · G-1 |
| NFR-007 | Compatibility | Works on current browsers, phones and in dark mode | Latest 2 versions of Chrome, Edge, Firefox and Safari; 360 px width without horizontal page scrolling; follows the system colour scheme | V-8 | SRC-2 item 8 · G-1 |
| NFR-008 | Reliability | The same commit gives the same catalog | Two builds of one commit produce identical catalog data | V-6 | derived: FR-001 · G-4 |
| NFR-009 | Testability | Tests need no live service | All ACs pass with network access blocked | V-6 | derived: FR-030 · G-4 |

**Considered, not applicable:** tenancy (public, read-only, no accounts) · LLM cost (no model calls) · data retention (no user data stored) · i18n (English-only marketplace; revisit if content is translated) · runtime observability (static files; build output is the log, FR-029).

## 8. Key entities & data

| Entity | Represents | Key attributes | Relations |
|---|---|---|---|
| Marketplace | The repository catalog | name (text), description (text, optional) | has many plugins |
| Plugin | An installable unit | name, description, category (optional), tags (list), version (optional), author (optional), licence (optional), local or external, runs-code kinds (list) | belongs to the marketplace; has many components |
| Component | A skill, agent, command, hook or MCP server | type, name, description, main text (optional), type-specific details (FR-025, FR-027), source path | belongs to one plugin; inherits its category and tags |

Hooks have no name or description of their own. A hook item is one event of one plugin: its name is the event, such as `PreToolUse`, and its description lists the matchers and commands. An MCP server is named by its key and described by its command or URL.

Lifecycle: all data is regenerated on each build. A removed artifact disappears with the next publication. Nothing is stored about users.

## 9. Contracts & module interaction

### 9.1 Interfaces

| ID | Direction | Interface | Content | Owner |
|---|---|---|---|---|
| IF-1 | repository → build | `.claude-plugin/marketplace.json` | `name`, `description`, `plugins[]` with `name`, `source`, `description`, `category`, `tags`, `version` | Claude Code format (SRC-3) |
| IF-2 | repository → build | `plugin.json`, `skills/*/SKILL.md`, `agents/*.md`, `commands/*.md`, `hooks/hooks.json`, `.mcp.json`, `README.md` of each local plugin | Standard plugin layout | Claude Code format (SRC-3) |
| IF-3 | user → site | Start page URL parameters `q` (text), `type`, `plugin`, `category` (each repeatable) | Unknown parameters and values are ignored | site |
| IF-4 | user → site | Detail page URL `/<plugin>/` and `/<plugin>/<type>/<name>/`, below the site's base path | Stable while the names do not change | site |
| IF-5 | maintainer → build | Synonym list and sample query list | word → synonyms; query → expected artifacts | site |

The catalog's internal format is not a public contract in version 1.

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
| Unknown page address | user, "Page not found" page with a search link | – |

### 9.3 Limits & constants

| Name | Value |
|---|---|
| Card description length | 200 characters |
| Main text included in search | first 20,000 characters per artifact |
| Query length | 200 characters; the rest is ignored |
| Prefix match | search words of 3 or more characters |
| One-character typo match | search words of 5 or more characters |
| Sample queries | at least 20, and at least 1 per plugin |
| Sample query threshold | the expected artifact is in the first 5 results for at least 90% of queries |

### 9.4 Consumers & compatibility

There are no other consumers. Claude Code reads IF-1 and IF-2 directly and does not depend on the site. The site must not require fields or files that `claude plugin validate` rejects.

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

- **State ownership:** the URL holds the query and filters. Typing updates the current history entry; it does not add one per keystroke. Back from a detail page restores the search.
- **Without JavaScript:** the cards, detail pages and commands stay readable; search, filters and copy buttons need JavaScript.
- **Accessibility:** `/` moves focus to the search field, except while typing in a field. Result count changes are announced. Type and badge are never shown by colour alone.
- **Badge text:** "Runs code", explained as "This plugin includes hooks, servers or executables that can run on your computer."
- **Deviations from the design:** n/a — there is no visual design.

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

## 13. Acceptance criteria & verification

Levels: **unit** (logic alone) · **build** (the build run on a fixture marketplace) · **e2e** (a browser on the locally served site). The fixture marketplace contains plugin `react-kit` (category "frontend", skills `react-testing` and `react-forms`, agent `ui-reviewer`), plugin `db-kit` (category "backend", skill `postgres-design`, command `migrate`, one `PreToolUse` hook, one MCP server) and external plugin `remote-kit`.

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
| AC-14 | Given the fixture, When `/react-kit/skill/react-testing/` opens, Then the full description, rendered main text and a source link containing the built commit are shown | FR-022, FR-023 | e2e |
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
| V-8 | NFR-006, NFR-007 | Measurement and inspection | automated accessibility check on all page types; the listed browsers; 360 px width; dark mode | 0 violations; no broken layout |

## 14. Success criteria

| ID | Measurable outcome | Goal | How measured |
|---|---|---|---|
| SC-001 | For at least 90% of the sample task queries, the right artifact is among the first 5 results | G-1 | FR-034 on real content, V-1 |
| SC-002 | A new user installs a found plugin using only what the site shows | G-2 | V-2 |
| SC-003 | A user can say what a plugin runs before installing it | G-3 | V-3 |
| SC-004 | A merged change is visible on the site within 15 minutes, with no manual step | G-4 | V-4 |

## 15. Assumptions

None.

## 15a. Proposals

None beyond the version 2 list in §2.

## 16. Decisions

| ID | Question | Decision | Consequence | By | Date |
|---|---|---|---|---|---|
| D-1 | Where do the marketplace and the site live? | Together in `Kass271/kass-market` | The site covers this repository only | user | 2026-12-22 |
| D-2 | Which scope? | Version 1 as proposed | §2 non-goals move to version 2 or are dropped | user | 2026-12-22 |
| D-3 | Which stack? | Astro with MiniSearch | A constraint for the implementation plan; no requirement here depends on it | user | 2026-12-22 |
| D-4 | Q-1: when does the repository become public? | Default accepted: the owner makes it public before the first publication | Everything except publishing can be built and tested before that | user | 2026-12-23 |
| D-5 | Q-2: what is the marketplace `name`? | Default accepted: `kass-market` | Permanent; every install command uses it | user | 2026-12-23 |

## 17. Open questions

None. Q-1 became D-4 and Q-2 became D-5 when the spec was approved.

## 18. Risks

| Risk | Likelihood / impact | Mitigation |
|---|---|---|
| Keyword search misses a task described in other words | High / medium | Synonyms (FR-011), sample queries (FR-034), clear descriptions |
| GitHub Actions does not run: `Kass271/dev-digest` shows no runs since 2026-12-08 although Actions is enabled; the cause is unknown and may affect the whole account | Medium / high | Confirm early with a minimal run in this repository; publishing from a branch is the fallback |
| Pages cannot be enabled with the supplied token (HTTP 403) | Certain / low | The owner enables Pages once in the repository settings, or grants the token Pages access |
| Republished third-party skills have unclear licences | Medium / high | Check the licence before adding content; the site shows the licence when set (FR-024) |
| The plugin format gains new component types | Medium / low | The build fails on a non-standard layout (§9.2); extend IF-2 when needed |

## 19. Deviations — as implemented

Filled after implementation.

## 20. Revision log

| Rev | Date | Status | Change |
|---|---|---|---|
| 1 | 2026-12-22 | in-review | First version |
| 1 | 2026-12-23 | approved | Approved by the user in chat; defaults of Q-1 and Q-2 accepted (D-4, D-5) |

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
