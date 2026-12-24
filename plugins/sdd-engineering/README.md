Spec-Driven Development for Claude Code: agree on **what** to build, then on **how**, and only then build it and check the result against both.

## What you get

| Component | Kind | What it does | Changes files? |
|---|---|---|---|
| `specreator` | Agent | Questions your idea and writes the specification | Only specs |
| `implementation-planner` | Agent | Turns an approved spec into a step-by-step plan | No |
| `implementer` | Agent | Carries out the plan and writes the tests | Files in the plan |
| `plan-verifier` | Agent | Checks every item of the plan and runs the tests itself | No |
| `/sdd-engineering:run` | Skill, started by you | Takes an approved plan through building, checking, review and fixes | Files of the run |
| `/sdd-engineering:workflow-retro` | Skill, started by you | Looks back at a run: cost, waste, what was missed, what to improve | Only its report |
| `spec-writing` | Skill | The spec template, checklist and rules that `specreator` follows | No |

## Dependencies

| Plugin | Used for |
|---|---|
| `research-tools` | `researcher` answers the questions that `specreator` cannot settle with a quick look |
| `architecture-reviewer` | Reviews the structure of the change during a run |
| `engineering-paved-path` | Rules for planning and building, and the record of lessons learned |

Claude Code installs all three automatically.

## Install

In a Claude Code session:

```
/plugin marketplace add Kass271/kass-market
/plugin install sdd-engineering@kass-market
```

If Claude Code reports a missing dependency, install the plugin it names from the same marketplace. Without it, this plugin does not load.

The read-only check of `plan-verifier` needs a POSIX shell and Python 3. Without Python, `plan-verifier` cannot run the tests. Deep mode of `workflow-retro` needs Python 3 too.

## How the parts work together

```
 your idea
    │
    ▼
 specreator ◄──── researcher (several at once, when something needs research)
    │  spec, status "in-review"
    ▼
 YOU approve the spec
    │
    ▼
 implementation-planner ◄──── engineering-paved-path (rules)
    │  questions first, then the plan
    ▼
 YOU approve the plan
    │
    ▼
 /sdd-engineering:run
    │   1. implementer            builds, step by step, with tests
    │   2. plan-verifier          checks every item, runs all tests
    │   3. architecture-reviewer  reviews the structure
    │   4. implementer            fixes what was found (at most two rounds)
    │   5. plan-verifier          checks the fixes
    ▼
 YOU review and commit the change
    │
    ▼
 /sdd-engineering:workflow-retro   (optional)
```

- **You decide twice** before any code changes. No agent can approve a spec or a plan.
- **Agents hand over files, not conversation.** The spec and the plan contain everything the next agent needs, so you can stop and continue in a new session.
- **The one who builds does not check.** `plan-verifier` and `architecture-reviewer` start with fresh eyes, and neither can edit files.
- **Agents cannot start each other.** Your session passes on questions, research and results.

## Usage

**1. Specify**

```
Use the specreator agent to write a spec: customers should be able to export their orders as CSV.
```

It returns questions first, if there are any. Answer them and review the spec. Then say that you approve it, or set `status: approved` in the file.

**2. Plan**

```
Use the implementation-planner agent to plan docs/specs/2026-03-04-order-export.md.
```

It asks its questions and recommends an execution mode: one implementer, or several in parallel. Then it returns the plan, which Claude saves as `.sdd/<feature>/plan.md` for you to read and approve.

**3. Build**

```
/sdd-engineering:run 2026-03-04-order-export
```

It ends with a run record: the plugin version, the agents, their tokens and the fix rounds. `run` coordinates on Sonnet, whatever model your session uses. Start it in a new session: everything it needs is in the files.

**4. Look back**

```
/sdd-engineering:workflow-retro
/sdd-engineering:workflow-retro deep order-export
```

For a small fix you can skip the spec: give the task to `implementation-planner` and confirm the done criteria it suggests.

## Where files go

| Files | Default place |
|---|---|
| Specs | `docs/specs/YYYY-MM-DD-<feature>.md` |
| Plan, reports and result of a run | `.sdd/<feature>/` |
| Retrospectives | `docs/retro/` |

To change a place, name it in your project's `CLAUDE.md`. The agents also read there, or in `AGENTS.md`, how your project is built, tested and structured. The better that file is, the better the plans.

## Limits

- **Security is not reviewed.** A run always says so and names the sensitive places it noticed.
- Nothing is committed, pushed, deployed or migrated. That stays with you.
- `plan-verifier` can run only read-only commands and common test, type-check and lint commands. A project with unusual commands gets some items marked "unverifiable".
- That "`implementer` changes only files in the plan" is an instruction, not a technical block. `plan-verifier` lists every unplanned change.
- A full run starts several agents and uses many tokens. For a one-line fix, ask Claude directly.

Changes are listed in the [changelog](CHANGELOG.md).
