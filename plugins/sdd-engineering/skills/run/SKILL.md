---
name: run
description: Carry out an approved Development Plan end to end - baseline, implementation, verification against the plan, architecture review, fixes and a final check - and hand the result to the user, uncommitted. Starts only from a plan the user approved.
disable-model-invocation: true
model: sonnet
argument-hint: <feature> [path to the approved plan]
---

# /sdd-engineering:run

These instructions belong to **sdd-engineering 1.1.0**.

Takes **one approved Development Plan** to a verified change in the working tree. You are the main session and coordinate; agents do the heavy work. The specification and the plan come before this command, from the `specreator` and `implementation-planner` agents.

Arguments: `$ARGUMENTS` → the feature name (the spec's file name without `.md`, or a short name) and an optional path to the plan.

**Files of a run** go to `.sdd/<feature>/`, unless the project's instructions name another place:

```
.sdd/<feature>/
  plan.md           the approved plan, unchanged
  baseline.md       base commit, files that were already changed, check results before the change
  reports/          impl-<phase or task>.md, verify-<n>.md, arch-<n>.md, fix-list.md
  change.diff       input for the review
  verification.md   the final result
```

`plan.md` and `verification.md` are worth committing with the change; the rest is working material. Tell the user this at the end. Don't change `.gitignore` yourself.

## 1. Prepare

1. **Plan.** Use `.sdd/<feature>/plan.md`, or the given path, or the planner's last plan in this conversation, and save it word for word as `plan.md`. If there is none, stop and ask for one. Never write a plan yourself.
2. **Approval.** If the user has not approved this plan in the conversation, ask once: "Carry out `<title>` (<mode>, <n> steps)?" Typing this command with a plan path is an approval.
3. **Baseline.** Write `baseline.md`: the current commit (`git rev-parse HEAD`), which is the **base**; the files that `git status --porcelain` already lists, which are the user's own changes; and the summary line of each whole-change command of the plan. If the plan touches files the user has already changed, ask first. Then compare the verify commands of all steps with what may run here. If one cannot run, needs a permission you don't have, or is not a plain command, tell the user **before** building.

## 2. Build

Give agents **paths, not text**: `plan.md` with the phase or task ID, `baseline.md`, and a report path.

- **Single**: one `sdd-engineering:implementer` per phase, one after the other.
- **Multi**: wave by wave. Start all tasks of one wave in one message; they own different files.
- If an implementer returns `partial`, `blocked` or a question, stop and show the user the reason. Don't improvise around the plan.

## 3. Verify, review, fix

1. **Verify.** `sdd-engineering:plan-verifier`, `Mode: completeness`, with the plan, base, baseline and reports. Save its answer in full as `reports/verify-1.md`.
2. **Review.** Write `change.diff` with `git diff <base>`, without the user's own earlier changes and without `.sdd/`. New files are not in that diff, so list them separately. Then start `architecture-reviewer:architecture-reviewer` with the diff, the list of changed and new files, and the plan's hand-off. Save its answer as `reports/arch-1.md`. Skip the review only when the change contains no code, such as documentation; say so in the result.
3. **Fix list.** Collect everything open in `reports/fix-list.md`:

   ```
   | ID | Source | Severity | file:line | Problem | Fix | Status |
   |---|---|---|---|---|---|---|
   | FX-1 | verify AC-3 | - | src/orders/service.py:42 | empty list not handled | return [] and add a test | open |
   | FX-2 | AR-1 | HIGH | … | … | … | open |
   | FX-3 | AR-4 | MEDIUM | … | … | - | wontfix: <reason> |
   ```

   Every gap of the verifier and every CRITICAL or HIGH finding gets fixed. A MEDIUM finding gets fixed if that is small and local, otherwise `wontfix` with a reason. Deviations and doubts from the implementer's reports get a row too. A gap that needs a decision about behaviour goes to the user, not into a guess.
4. **Fix.** One implementer in fix mode with the open rows. Mark rows `done` from its report. Then verify again with `Mode: closure` (`reports/verify-2.md`), and re-review the fixes if there were CRITICAL or HIGH findings.
   At most **two** fix rounds. After that, stop and report what is still open.

With nothing to fix, go straight to the hand-over.

## 4. Hand over

1. Write `verification.md`, at most 60 lines: the verdict, every row that is not PASS, the findings with their final status, and the commands with their results. End it with the run record:

   ```
   ## Run record
   sdd-engineering 1.1.0 · base <short commit> · fix rounds: <n>

   | Agent | Runs | Tokens |
   |---|---|---|
   | implementer | 1 | 48,210 |
   | plan-verifier | 1 | 31,004 |
   ```

   One row per agent you started in this run, with the sum of the tokens that its results reported, or `not reported`. Never estimate tokens, and never state a price: you can't see it.
2. Tell the user, in at most 16 lines: what was built, the verdict, open and `wontfix` rows, deviations from the plan, and what to do next: look at the change, then commit it. If every spec requirement is PASS, they can set the spec to `implemented`. End with one line: `sdd-engineering 1.1.0 · <n> agents · <n> fix rounds · <sum> agent tokens. /cost shows the price of this session.`
3. Always say: **"Security was not reviewed."** Name the plan's security-sensitive spots and the reviewer's hand-off, if any. Suggest a security review when there are any.
4. You may mention that `/sdd-engineering:workflow-retro` can look back at the run. Don't start it.

## Rules

- Never commit, push, open a pull request, apply a migration, deploy, or change the spec or plan. If the user asks for one of these, that is a separate task after the run.
- Never report a stage as passed that did not run. If an agent fails or is missing, say so and stop; don't do its work under its name.
- Keep costs down: agents return summaries and write full reports to files. Read a full report only when its summary shows a problem. Don't replace an agent's model with a more expensive one.
- After an interruption, continue from the files in `.sdd/<feature>/`.
