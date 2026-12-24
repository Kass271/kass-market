---
name: engineering-insights
description: Records engineering insights discovered while working in a repository into the Insights.md of the affected module, so that the next person or agent does not rediscover them. Use whenever, during any task, you notice a potential problem, an idea to improve something, or a contradiction (code vs docs, docs vs docs, code vs tests, spec vs implementation), not only when the user asks. Also use when the user says record, note or remember an insight, gotcha, pitfall, inconsistency, mismatch, outdated docs or tech debt.
---

# Engineering insights

Capture what you learned while working that the next agent could NOT read off the code, and record it next to the module it concerns.

## Before work: read

Identify the modules the task touches and read their `Insights.md`, if they have one. Use what is there; do not rediscover known issues. Then state in one line which entries apply (by title), or "No recorded insights apply".

## When to record

Watch for insights during the whole task and record them at its end. If you found nothing beyond what is already documented, write nothing. Record an insight only when ALL of these hold:

1. It fits one category:
   - **Improvement**: an idea to clarify or improve code, docs, tests or workflow.
   - **Problem**: a potential bug, risk, fragile spot or trap.
   - **Contradiction**: two sources disagree.
2. It cannot be derived by simply reading the code.
3. You have concrete evidence: a file and line, a command's output, a diff, a failing test.
4. It would save a future agent five minutes or prevent a mistake.

Strongest signals, in order: the user corrected you; an attempt failed and you found out why; two sources disagreed; something worked only in a non-obvious way.

Do NOT record style nitpicks, what a linter or type checker catches, generic best practices, progress notes, speculation, or secrets and personal data.

## Where to record

1. If the project's instructions (`CLAUDE.md`, `AGENTS.md`) name a place for lessons learned, use it.
2. Otherwise use `Insights.md` in the root of the affected module: the nearest folder above the file with its own package manifest (`package.json`, `pyproject.toml`, `go.mod`, `Cargo.toml`, `pom.xml`, …) or its own `AGENTS.md` or `CLAUDE.md`.
3. In a repository without modules, use `Insights.md` in the repository root.

Create the file, with the heading `# Insights`, when the first entry needs it. An insight that concerns several modules goes into each of their files, and each entry names the others.

## Entry format

Append at the END of the file:

```markdown
### YYYY-MM-DD - <short title>
- **Category:** Improvement | Problem | Contradiction
- **Where:** `path/to/file:123` (one or more locations)
- **Evidence:** <what you observed and how you verified it>
- **Suggestion:** <what should be done about it>
```

When your finding relates to an existing entry, never edit that entry. Append a follow-up:

```markdown
### YYYY-MM-DD - Follow-up: <exact title of the existing entry>
- **Category:** <same category>
- **Update:** new evidence | still present | fixed | disagree
- **Evidence:** <what you observed and how you verified it>
```

One example per category → [examples.md](examples.md).

## Procedure

1. Decide that the insight passes "When to record", and pick the file.
2. Read the WHOLE file and choose one outcome:
   - **Not covered** → append a new entry.
   - **Same issue, nothing new** → record nothing.
   - **Related, with new evidence or a changed status** → append a follow-up.
   - **100 or more entries** → do not write; tell the user that the file needs a manual clean-up.
3. Never rewrite, reorder or remove existing entries.
4. Tell the user in one line what you recorded and where, or why you recorded nothing.
