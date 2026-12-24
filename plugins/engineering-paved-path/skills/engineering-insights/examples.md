# Example insight entries

Illustrations of the format, not recorded insights.

- Too vague to record: "Be careful with migrations."
- Useful: "`billing/run.py:213` drops the `cost` that `pricing` returns, so invoices show 0."

## Contradiction (recorded in both modules)

```markdown
### 2026-03-04 - The two copies of the API types have drifted
- **Category:** Contradiction
- **Where:** `server/src/contracts/order.ts`, `web/src/contracts/order.ts`
- **Evidence:** `git diff --no-index server/src/contracts web/src/contracts` shows 3 different files; the README calls them identical. Also recorded in `web/Insights.md`.
- **Suggestion:** Decide which copy is canonical and compare the two in CI.
```

## Problem

```markdown
### 2026-03-04 - Edited migrations are skipped on existing databases
- **Category:** Problem
- **Where:** `server/migrations/`
- **Evidence:** The migration tool applies only files newer than the last applied one. A new test database passes, an existing one stays unchanged.
- **Suggestion:** Never edit an applied migration; add a new one.
```

## Improvement

```markdown
### 2026-03-04 - A price lookup already exists
- **Category:** Improvement
- **Where:** `server/src/pricing/book.ts`
- **Evidence:** `PriceBook` already converts currencies; `checkout` has a second, partial version.
- **Suggestion:** Use `PriceBook` in `checkout`.
```
