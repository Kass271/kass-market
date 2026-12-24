---
name: spec-writing
description: How to write specifications for Spec-Driven Development - file placement, frontmatter and status, the spec template, markers for open questions, assumptions and proposals, an analysis checklist (gaps, edge cases, contradictions, module interaction, non-functional requirements, UX), traceability from source to verification, and a final self-check. Use when writing, reviewing or revising a spec, or when deciding whether a spec is ready to plan from.
---

# Spec writing

A spec says **what** a feature does and **why**, with testable acceptance criteria, workflows and interface contracts. It never says **how** it is implemented.

**Workflow:** `specreator` writes the spec → the user approves it → the `implementation-planner` turns it into a plan → the user approves the plan and starts `/sdd-engineering:run`.

Files in this skill. Read both before writing a spec:
- `${CLAUDE_SKILL_DIR}/template.md`: the structure to copy.
- `${CLAUDE_SKILL_DIR}/analysis-checklist.md`: how to read design sources, and what to challenge.

## 1. Placement

- **One feature, one spec file**: `docs/specs/YYYY-MM-DD-<feature>.md`. If the project's instructions or existing specs use another place or name, follow them.
- The date is the day the spec was created and never changes. `<feature>` is a meaningful name of 2–5 words in kebab-case: `order-history`, not `feature-1`.
- A feature that affects several modules still gets one spec, with a Module breakdown.

## 2. Frontmatter

```yaml
---
title: <Feature>
feature: <name as in the file name>
created: YYYY-MM-DD
modules: [<every module the feature touches>]
status: draft
revision: 1
author: specreator
sources: [<each source: text, design export, path, URL>]
related: [<other specs or documents this depends on>]
updated: YYYY-MM-DD
---
```

`author: specreator` marks a spec the agent may edit. All others are read-only to it.

## 3. Status

| Status | Meaning | Set by |
|---|---|---|
| `draft` | Being written, or a blocking question is open | specreator |
| `in-review` | No blocking question; the self-check passed | specreator |
| `approved` | Accepted, including the defaults of open questions | **the user only** |
| `implemented` | Verified against every requirement | the user |
| `superseded` | Replaced; add `superseded_by:` | the user |

A change to an `approved` spec is a new revision: raise `revision`, set `in-review`, add a row to the revision log. Nobody plans from a spec that is not `approved` or still has a `[NEEDS CLARIFICATION]` marker.

## 4. Writing rules

- **IDs**: `SRC-n` sources, `G-n` goals, `US-n` stories, `FR-001` functional and `NFR-001` non-functional requirements, `IF-n` interfaces, `EC-n` edge cases, `AC-n` acceptance criteria, `V-n` other verifications, `Q-n` questions, `A-n` assumptions, `P-n` proposals, `D-n` decisions, `RQ-n` research requests. Never renumber; strike through what is retired, with a reason.
- **Markers** go into the sentence they affect, and each item is listed in its section:

  | Marker | Meaning | Blocks `in-review`? |
  |---|---|---|
  | `[NEEDS CLARIFICATION Q-n]` | Cannot be specified without an answer | **yes** |
  | `[OPEN Q-n]` | The text states the default that applies until answered | no |
  | `[ASSUMPTION A-n]` | Taken as true without confirmation | no |
  | `[PROPOSAL P-n]` | A suggestion, not yet a requirement | no |

- **Requirements** follow EARS, one behaviour each:

  | Pattern | Form |
  |---|---|
  | Always | THE SYSTEM SHALL … |
  | Event | WHEN <trigger> THE SYSTEM SHALL … |
  | State | WHILE <state> THE SYSTEM SHALL … |
  | Failure | IF <failure or bad input> THEN THE SYSTEM SHALL … |
  | Option | WHERE <feature is on> THE SYSTEM SHALL … |

- **Stories** are prioritised P1–P3. P1 alone is usable and can be demonstrated.
- **Acceptance criteria** are Given / When / Then with concrete values, observable from outside. None needs a live external service.
- **Traceability.** Every requirement and edge case names its source (`SRC-n`, `D-n`, `RQ-n` or `derived: FR-n`), belongs to a story or goal, and is verified by an `AC-n` or `V-n`. Without a source it is an assumption. No goal without a success criterion.
- **Verification** says how a reader can tell that a requirement is met, not how to build the test:

  | Method | Use for |
  |---|---|
  | Test | behaviour |
  | Measurement | limits, latency, size, cost: threshold and conditions |
  | Inspection | wording, contracts, "never logged" rules: what to look at |
  | Demonstration | a workflow: the steps and what the person sees |

- **Non-functional requirements** have a number and a method. "Fast" and "secure" are not requirements. Go through every category of the checklist.
- **No implementation details.** In: behaviour, workflows, which module is responsible, interfaces with fields, types and errors. Out: layers, classes, files, tables, libraries, algorithms, step order. A technical risk goes under Risks, without a solution.
- **Evidence.** Claims about the current state cite `path:line` read in this session. Every gap or conflict becomes a question or proposal; never fill one silently.
- **One fact in one place.** State limits, constants and errors once and refer to them.
- **Language.** Use the language of the project's documentation, English if unclear. Quote foreign sources in the original with a translation.
- No secrets or real personal data in examples. Prefer tables to prose, and keep it short.
- **Scale it.** A small feature gets a short spec: leave out optional sections. The IDs, sources, verification and self-check always apply.

## 5. Report formats

**Input needed**, when there is a blocking question or a research request:

```
## Input needed: <feature>, round 1
**Understood:** <goal, modules, sources read>
**Current state:** <facts with path:line>
**Insights that apply:** <entries, or "None">
**Planned spec:** <path>

### Research requests
RQ-1 [repository | external | mixed] <one answerable question> - scope: … - expected output: … - needed for: <Q-n or section>

### Blocking questions
Q-1 <question> - why it blocks: … - options: (a) … (b) … - recommendation: …

**Handled in the spec later:** <n> open questions, <n> assumptions, <n> proposals
```

The main session runs one `research-tools:researcher` per `RQ-n`, in parallel, and returns the reports to the same `specreator`. A researcher sees nothing but the request, so each must stand on its own. Use a request for a broad search or a comparison; look up single facts yourself.

**Spec report**, after writing:

```
## Spec report: <feature>
**File:** <path> · **Status:** draft | in-review · **Revision:** <n>
**Self-check:** passed <n>/<n> | failed: <item, why it can't be fixed now>
**Research used:** <RQ-n: result, or "None">

### For your review
- [OPEN Q-n] <question> - default: … (section)
- [ASSUMPTION A-n] … (section)
- [PROPOSAL P-n] … - why: … - cost: S | M | L

### Next step
<"To approve, set `status: approved` in the file or say so. Then run the implementation-planner." | "Blocked by Q-n">
```

If the user approves in the conversation, the main session sets the status and adds a row to the revision log that names the user's approval.

## 6. Final self-check

Run it on the file as written, after the last change of every run. Report `passed n/n` or the failed items; never report a check you did not make.

**Complete**
- [ ] Every required section is present.
- [ ] Every screen, state and behaviour of the sources is specified or a non-goal.
- [ ] Every non-functional category is a requirement or "not applicable", with a reason.
- [ ] Every interface has its fields, errors and owner; every screen state says what the user sees.

**Traceable**
- [ ] Every requirement and edge case has a source and a verification.
- [ ] Goal → story → requirement → criterion has no gaps, and the matrix matches.
- [ ] Every ID that is mentioned exists, and none is used twice.

**Consistent**
- [ ] Each term has one meaning, and each limit one value.
- [ ] Nothing contradicts another spec or a recorded insight, or the conflict is an open question.
- [ ] Every marker is listed in its section, and the frontmatter matches the content.

**Clear**
- [ ] The P1 story works on its own.
- [ ] Each requirement is one EARS sentence; each criterion has concrete values.
- [ ] No vague words without numbers, no implementation details, no secrets.
- [ ] No `[NEEDS CLARIFICATION]` marker is left; otherwise the status stays `draft`.
