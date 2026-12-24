---
title: Engineering plugin collection
feature: plugin-collection
created: 2026-12-24
scope: marketplace
status: approved
revision: 1
sources: ["SRC-1 text: user request 'Marketplace plugin architecture, specification, and implementation', 2026-12-24", "SRC-2 repository: Kass271/dev-digest at 82d060c, .claude/agents and .claude/skills", "SRC-3 docs: Claude Code plugins, dependencies, subagents, hooks", "SRC-4 test: two throwaway plugins run in Claude Code 2.1, 2026-12-24"]
updated: 2026-12-24
---

# Engineering plugin collection

## 1. Goal

Four plugins that work in any repository: two that provide reusable capabilities, one reviewer, and
one that runs a complete Spec-Driven Development (SDD) workflow on top of them.

The screenshots mentioned in SRC-1 were not supplied. This revision is based on SRC-2 `[OPEN Q-1]`.

## 2. Plugins

| Plugin | Purpose | Agents | Skills | Depends on |
|---|---|---|---|---|
| `engineering-paved-path` | Shared engineering practices | – | `onion-architecture`, `frontend-architecture`, `unit-testing`, `engineering-insights` | – |
| `research-tools` | Research with evidence, read-only | `researcher` | – | – |
| `architecture-reviewer` | Reviews a change for architecture only | `architecture-reviewer` | – | `engineering-paved-path` |
| `sdd-engineering` | From an idea to a verified change | `specreator`, `implementation-planner`, `implementer`, `plan-verifier` | `run`, `workflow-retro`, `spec-writing` | all three above |

- **`run`** is the present `/implement`: it takes an approved plan through build, verification,
  review and fixes. **`workflow-retro`** looks back at a finished run. SRC-1 names "Run (Workflow
  Retro)" as one skill; they do different jobs, so they stay separate `[OPEN Q-2]`.
- **`spec-writing`** is an addition: `specreator` cannot work without its template and checklist.
  Only `sdd-engineering` uses it, so it is not shared.
- **`vitest-kit`** is removed. Its one skill moves to `engineering-paved-path`, because `implementer`
  needs it too. It was never released, so no user is affected `[OPEN Q-3]`.

## 3. Dependency graph

**Plugins.** Each arrow is a declared dependency.

```mermaid
flowchart TB
  SDD["sdd-engineering"] --> AR["architecture-reviewer"]
  SDD --> RT["research-tools"]
  SDD --> EPP["engineering-paved-path"]
  AR --> EPP
```

**Agents and skills.** Rectangles are agents, rounded boxes are skills.

```mermaid
flowchart LR
  subgraph SDD["sdd-engineering"]
    retro(["workflow-retro"])
    spec["specreator"] --> sw(["spec-writing"])
    run(["run"]) --> ver["plan-verifier"]
    run --> impl["implementer"]
    plan["implementation-planner"]
  end
  subgraph RT["research-tools"]
    res["researcher"]
  end
  subgraph AR["architecture-reviewer"]
    arch["architecture-reviewer"]
  end
  subgraph EPP["engineering-paved-path"]
    onion(["onion-architecture"])
    fe(["frontend-architecture"])
    ut(["unit-testing"])
    ins(["engineering-insights"])
  end
  spec -.->|research requests| res
  run --> arch
  arch --> onion & fe
  plan --> onion & fe & ut
  impl --> onion & fe & ut & ins
```

`specreator` cannot start `researcher` itself (dotted): it returns research requests, and the main
session runs them. `workflow-retro` uses no other component; it reads the results of a run.

## 4. How the workflow fits together

| Step | Who | Result | Who continues |
|---|---|---|---|
| 1. Specify | `specreator`, with `researcher` when needed | Spec, `in-review` | The user approves it |
| 2. Plan | `implementation-planner` | Development plan | The user approves it |
| 3. Build | `/sdd-engineering:run`: `implementer`, then `plan-verifier`, then `architecture-reviewer`, then fixes | Verified change, not committed | The user reviews and commits |
| 4. Look back (optional) | `/sdd-engineering:workflow-retro` | Findings and proposals | The user picks proposals |

## 5. Component rules

| Component | Changes files? | Tools |
|---|---|---|
| `researcher`, `plan-verifier` | No. A hook blocks every command that is not on a read-only or test-command list | Read, search, limited Bash (researcher also web) |
| `implementation-planner`, `architecture-reviewer` | No. They have no tool that could | Read, search, skills |
| `specreator` | Specs only (prompt rule) | Read, search, web, write |
| `implementer` | Files named in the plan (prompt rule) | Read, write, Bash, skills |

## 6. Requirements

| ID | Requirement | Source | Check |
|---|---|---|---|
| **Structure** | | | |
| FR-1 | Each plugin SHALL contain exactly the components in §2 | SRC-1 §1 | V-1 |
| FR-2 | A component that several plugins use, or that is useful on its own in any project (`engineering-insights`), SHALL live in a shared plugin; any other SHALL live in the plugin that uses it | SRC-1 §2 | V-1 |
| **Dependencies** | | | |
| FR-3 | A plugin SHALL declare every plugin whose component it names, with a version range (`^1.0.0`) | SRC-1 §2 | V-1 |
| FR-4 | References to another plugin's component SHALL use its full name, such as `engineering-paved-path:onion-architecture` | SRC-4 | V-1 |
| FR-5 | Dependencies SHALL have no cycles, and each range SHALL match the version in the repository | derived: FR-3 | V-1 |
| **Reusability** | | | |
| FR-6 | No plugin SHALL contain DevDigest names, absolute paths, module names or commands of one project | SRC-1 §3 | V-2 |
| FR-7 | Agents SHALL learn modules, rules and commands from the project they run in: `CLAUDE.md` or `AGENTS.md`, package manifests, and existing code | SRC-1 §3 | V-4 |
| FR-8 | Files a plugin brings along SHALL be addressed through Claude Code's plugin variables, never through `.claude/` in the project | SRC-3 | V-2 |
| FR-9 | Output SHALL go to the defaults in §7 unless the project's instructions name another place | derived: FR-7 | V-4 |
| FR-10 | Architecture skills SHALL state general rules first and mark framework-specific advice as such | SRC-1 §3 | V-3 |
| **Safety** | | | |
| FR-11 | The read-only hook SHALL apply only to its own plugin's agent, and SHALL block that agent's commands if the check itself cannot run | SRC-2, SRC-4 | V-5 |
| FR-12 | No component SHALL commit, push, open a pull request, or approve a spec or plan | SRC-2 | V-3 |
| **Documentation** | | | |
| FR-13 | Each plugin SHALL have a README in English: purpose, components, dependencies, installation, usage, limits | SRC-1 §4 | V-1, V-3 |
| FR-14 | The `sdd-engineering` README SHALL also explain how all components work together, with a diagram | SRC-1 §1 | V-3 |
| FR-15 | Each plugin SHALL have a `CHANGELOG.md` with an entry for its current version | SRC-1 §4 | V-1 |
| **Marketplace and site** | | | |
| FR-16 | The catalog site SHALL list a plugin's dependencies and the plugins that depend on it, with links | SRC-1 §2 | V-6 |

## 7. Default locations

| Output | Default |
|---|---|
| Specs | `docs/specs/YYYY-MM-DD-<feature>.md` |
| Plan, reports and diffs of a run | `.sdd/<feature>/` |
| Retrospectives | `docs/retro/` |
| Lessons learned (`engineering-insights`) | `Insights.md` in the affected module |

## 8. What changes from the originals

| Original | In the plugins |
|---|---|
| Fixed modules (`server`, `client`, `reviewer-core`, …) | Found in the project |
| `pnpm`, `vitest`, `tsc` commands and flags | The project's own commands, recorded in the plan; common test runners of several languages are allowed for `plan-verifier` |
| Skill routing from `pr-self-review/routing.json` | The planner picks from the paved path and from skills the project already has |
| Severity rules in `pr-self-review/rubric.md` | Written into `architecture-reviewer` |
| Hand-over to `/pr-self-review` | A summary for the user |
| `security-reviewer`, `test-writer`, `doc-writer` steps | Left out: SRC-1 does not list these agents. `run` says that security was **not** reviewed |
| `readonly-bash` hook set on the agent | Set on the plugin, because Claude Code ignores hooks on plugin agents |
| Tenancy, database and framework rules in `onion-architecture` | General layering rules, with Fastify and Drizzle as examples |

Skills written by others (React, Next.js, Zod, Fastify, security and more) are not included. Their
original authors and licences are not recorded in SRC-2, so publishing them needs a check first.

## 9. Checks

| ID | Check | How |
|---|---|---|
| V-1 | Structure, references, dependencies, README and CHANGELOG present | New script `scripts/check-plugins.mjs`, with tests, run on every pull request; plus `claude plugin validate --strict` |
| V-2 | No project-specific names or paths | The same script, with a list of forbidden terms |
| V-3 | Prompts and documentation | Review of every file against this spec |
| V-4 | Works in another repository | All six agents and `run` used on a small Python project created for the test, without changing the plugins |
| V-5 | Read-only hook | Automated tests with allowed and forbidden commands, another agent, and a broken check |
| V-6 | Site | Unit and browser tests |
| V-7 | Installation | In a clean Claude Code configuration, installing `sdd-engineering` also installs the other three |

V-4 and V-7 use real model calls on the user's Claude account. They run on small tasks, once per plugin version.

## 10. Versions and releases

- All four start at `1.0.0` and follow semantic versioning. Renaming or removing a component is a major change.
- Release order after merging: `engineering-paved-path`, `research-tools`, `architecture-reviewer`,
  `sdd-engineering`. Each uses `scripts/plugin-release.mjs`, which creates the tags that version ranges rely on.

## 11. Risks

| Risk | Answer |
|---|---|
| A missing or disabled dependency stops the whole dependent plugin (SRC-4) | Claude Code installs dependencies automatically; each README explains the message and the fix |
| General prompts find less than project-specific ones | V-4; projects add their own rules in `CLAUDE.md` |
| The hook needs Python 3 | Stated in the README; without it the guarded agents cannot use Bash, and nothing else is affected |
| Instructions are prompts, not guarantees | §5 says which limits are enforced |

## 12. Open questions

| ID | Question | Default if you simply approve |
|---|---|---|
| Q-1 | Where are the screenshots and original repositories? | `dev-digest` is the only original |
| Q-2 | Is "Run (Workflow Retro)" two skills? | Yes: `run` and `workflow-retro` |
| Q-3 | May `vitest-kit` become part of `engineering-paved-path`? | Yes |
| Q-4 | Which licence? | MIT for the whole repository, holder "Kass271" |

## 13. As built

All checks of §9 were made on 2026-12-24. Differences from the text above, and limits of the checks:

| Item | As built |
|---|---|
| Read-only hook (§5) | Rewritten instead of copied: the original could be bypassed with `#` inside a word or a quoted `;`. `researcher` may not run tests; only `plan-verifier` may |
| V-4 | All six agents, `run` with a fix round, and `workflow-retro` worked in a Python project. Not tried: several implementers in parallel, a React project, and `specreator` with research requests |
| V-7 | Installed from the local folder. Installing from GitHub, with ranges resolved through release tags, can be tried only after the first release |
| Catalog page (FR-16) | `catalog.json` lists dependencies too |

## 14. Revision log

| Rev | Date | Status | Change |
|---|---|---|---|
| 1 | 2026-12-24 | in-review | First version |
| 1 | 2026-12-24 | approved | Approved by the user in chat with the defaults of Q-1 to Q-4 |
