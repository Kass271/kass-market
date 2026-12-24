# Cost of one successful workflow

What `/sdd-engineering:run` costs, measured the same way before and after one optimization.

| | 1.0.0 (baseline) | 1.1.0 (optimized) | Change |
|---|---|---|---|
| **Cost per successful run** | **$0.97** | **$0.68** | **−31%** |
| Each run | $0.98, $0.99, $0.96 | $0.67, $0.67, $0.69 | |
| Successful runs | 3 of 3 | 3 of 3 | same |
| Mean time | 182 s | 165 s | −17 s |
| Coordinating session | Opus 5.6, $0.50 | Sonnet 5.6, not reported separately | |
| Agents | Sonnet 5.6, $0.47 | Sonnet 5.6, not reported separately | |

Costs are Claude Code's own estimate at list prices (`total_cost_usd`), not a bill. Raw data:
[`benchmarks/run/results/`](../benchmarks/run/results/).

## What is measured

Every run starts from the same small Python project and the same approved plan, which adds one command
with three files of logic and about 20 tests. The run then builds, verifies, reviews and hands over.
Writing the spec and the plan is not included. Session model Opus 5.6, Claude Code 2.1.356, 2026-12-24.

A run is **successful** only if all of these are true:

- 13 acceptance tests pass that the workflow never sees ([`acceptance.py`](../benchmarks/run/acceptance.py));
- the project's own tests pass;
- only planned files changed, and nothing was committed;
- `plan-verifier` and `architecture-reviewer` really ran, and `verification.md` exists;
- the hand-over says that security was not reviewed.

Cost per success = cost of **all** runs, failed ones included, divided by the successful ones.

## The optimization

In 1.0.0 the session's own model coordinated the run. With Opus that was half of the cost, although the
coordinator only starts agents, saves reports and fills in the fix list. From 1.1.0 the skill sets
`model: sonnet` for itself. The agents, their models and the checks are unchanged.

## Quality gate

`node scripts/quality-gate.mjs` reads the recorded results and blocks a release unless:

| Rule | 1.0.0 | 1.1.0 |
|---|---|---|
| Success rate is not lower | 100% | 100% |
| Cost per success is at most 10% higher | $0.97 | $0.68 |
| Smoke evaluation: every case scores 1 in three runs | 1 and 1 | 1 and 1 |
| Evaluation of the new behaviour scores 1 | 0.33, as expected | 1 |
| Same session model and Claude Code version; the trace names the version under test | yes | yes |

The gate also runs in the **Plugin checks** job. It needs no model, so it costs nothing.

## Limits

- Three runs of one small task. The runs vary by about 4%, far less than the difference, but a large
  change may behave differently.
- If your session already uses Sonnet, the optimization saves nothing.
- In a long conversation, changing the model means that the conversation is read again once. Start a run
  in a new session.

## Repeat it

```
node scripts/benchmark-run.mjs sdd-engineering--v1.1.0 --runs 3 --out benchmarks/run/results/1.1.0.json   # about $2
node scripts/eval-run.mjs sdd-engineering--v1.1.0 --runs 3 --out evals/results-history/1.1.0.json         # about $3
```
