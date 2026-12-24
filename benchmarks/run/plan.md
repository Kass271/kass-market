# Development Plan: Low stock list
Mode: Single · Sources: `docs/specs/2026-12-24-low-stock-list.md`, revision 1, approved 2026-12-24

All paths are relative to the repository root. Run every command from there. Leave the spec unchanged.

## Acceptance criteria
"Example stock" is: washers 5, bolts 2, drills 0, nuts 6, screws 40. `stock` means `python3 -m stock.cli`.

- **AC-1** Given the example stock, When `stock low` runs, Then the output is exactly `drills: 0`, `bolts: 2`, `washers: 5`, one per line, with exit code 0
- **AC-2** Given the example stock, When `stock low --level 0` runs, Then only `drills: 0` is shown
- **AC-3** Given the example stock, When `stock low --level 10` runs, Then `drills: 0`, `bolts: 2`, `washers: 5`, `nuts: 6` are shown
- **AC-4** Given nuts 3, bolts 3, Screws 3 and tape 1, When `stock low` runs, Then the order is tape, Screws, bolts, nuts
- **AC-5** Given only screws 40, When `stock low` runs, Then standard output is `No items with 5 or fewer left.` and the exit code is 0
- **AC-6** Given a stock file with no items, When `stock low` runs, Then the output is `No items with 5 or fewer left.`
- **AC-7** Given no file `typo.db`, When `stock --db typo.db low` runs, Then standard error is `No stock file at typo.db. Check --db, or add an item to create it.`, the exit code is 1 and `typo.db` still does not exist
- **AC-8** Given the example stock, When `stock low --level -1` runs, Then standard error is `The level must be 0 or more.`, no items are shown and the exit code is 1
- **AC-9** Given the example stock, When `stock low --level few` runs, Then a usage message appears on standard error, no items are shown and the exit code is 2
- **AC-10** Given the example stock saved by the version before this feature, When `stock low` runs, Then it gives the output of AC-1 and all five items keep their quantities
- **AC-11** Given the example stock, When `stock low --level 100000000000000000000` runs, Then all five items are listed
- **AC-12** Given an item `Schlüssel 10 mm` with 1 left, When `stock low` runs, Then `Schlüssel 10 mm: 1` is shown

Other verification:

| ID | Verifies | Method | Conditions | Passes when |
|---|---|---|---|---|
| V-1 | G-1 | Demonstration | Add the example stock, then run `stock low` | The user can name the items to reorder (drills, bolts, washers) from that output alone |
| V-2 | NFR-002 | Test | 10,000 items with 1 left each | The output has 10,000 lines |
| V-3 | NFR-004 | Test | The existing tests, plus `add bolts 5`, `remove bolts 2` and `remove bolts 9` on a new stock file | The existing tests pass unchanged; the outputs are `bolts: 5`, `bolts: 3` and `Not enough bolts in stock.`, with exit codes 0, 0 and 1 |
| V-4 | NFR-005 | Demonstration | Run all tests with the network off | All pass |

## Scope
- **In:** the command `low` with `--level`, its messages and errors, and tests for it and for the current `add` and `remove` behaviour.
- **Out:**
  - OUT1: a separate level for each item, or storing the level
  - OUT2: suggesting how many to order
  - OUT3: deleting items
  - OUT4: changing `add` or `remove`, including that they create a missing stock file
  - OUT5: handling a `--db` file that is not a stock database (SF-2)

## Context
- **Insights:** None
- **Constraints:**
  - C1: Python 3 standard library only, no packages (`CLAUDE.md`)
  - C2: pure rules in `stock/rules.py`, use cases in `stock/service.py`, all SQL in `stock/repository.py`, commands and printing in `stock/cli.py` (`CLAUDE.md`)
  - C3: error messages for the user are raised as `StockError` and printed by `cli.main` with exit code 1 (`CLAUDE.md`)
- **Decisions:**
  - Execution mode → Single.
  - R-1 → record the `add` and `remove` behaviour in tests before changing the code.
  - R-2 → count the 10,000 lines in the normal suite; the time is not part of this plan.
  - SF-1 → if the file is missing and the level is negative, the "missing file" error wins.
  - SF-2 → left out of this feature.
  - Filtering happens in Python, not SQL: `sqlite3` can't pass the AC-11 level, which is larger than 64 bits.
- **Commands:** tests `python3 -m unittest discover -s tests` · type check: none · linter: none

## Steps

### S1: Record today's `add` and `remove` behaviour [tests]
- **Files:** `tests/test_cli.py` (new)
- **Change:** Add tests that start the real command, so that later steps can't change `add` or `remove` unnoticed. Create a base class with:
  - a new temporary folder for each test, removed afterwards;
  - a helper that runs `[sys.executable, "-m", "stock.cli", *args]` with `subprocess.run`, using the temporary folder as `cwd`. In the environment, set `PYTHONPATH` to the absolute repository root and `PYTHONIOENCODING` to `utf-8`. Capture standard output and standard error as UTF-8 text.
- **Rules:**
  - Use only the standard library (`CLAUDE.md`).
  - Put a short comment stating the expected behaviour before each assertion (pattern in `tests/test_service.py`).
  - Keep the helper in this file and don't import between test files: the project's test command loads them as top-level modules, not as the package `tests`.
- **Tests:** class `AddRemoveCommandTest` in `tests/test_cli.py`. On a new stock file, run in order and check exact output and exit code:
  - `add bolts 5` → standard output `bolts: 5`, exit code 0
  - `remove bolts 2` → standard output `bolts: 3`, exit code 0
  - `remove bolts 9` → standard error `Not enough bolts in stock.`, exit code 1
- These tests must pass before any file in `stock/` changes.
- **Verify:** `python3 -m unittest tests.test_cli tests.test_service`
- **Covers:** V-3 · **Depends on:** -

### S2: Find low items [stock]
- **Files:** `stock/rules.py` (modify), `stock/repository.py` (modify), `stock/service.py` (modify), `tests/test_low.py` (new)
- **Change:**
  - `stock/rules.py`:
    - `STANDARD_LEVEL = 5`
    - `check_level(level)`: returns the level, or raises `StockError("The level must be 0 or more.")` if it is below 0
    - `is_low(quantity, level)`: true when `quantity <= level`
  - `stock/repository.py`:
    - Give the constructor a second parameter, `create: bool = True`. If it is `False` and `os.path.isfile(path)` is false, raise `StockError(f"No stock file at {path}. Check --db, or add an item to create it.")` **before** connecting, because connecting creates the file. Show the path exactly as given.
    - Leave the default behaviour and the table unchanged. The existing `CREATE TABLE IF NOT EXISTS` still runs for an existing file, so an empty one works.
    - Add `items()`, which returns every item as a list of `(name, quantity)` with one query and no limit.
  - `stock/service.py`: add `low(level)`. It checks the level, keeps the items for which `is_low` is true, and returns them sorted by `(quantity, name)`. Python's normal string order puts capitals first, as FR-005 requires.
- **Rules:**
  - The low rule and the level check are pure functions in `rules.py`, not in SQL or the command code (`engineering-paved-path:onion-architecture` §3).
  - The repository holds all queries, returns plain types and makes no business decisions (`engineering-paved-path:onion-architecture` §6).
  - The service returns data only; it neither prints nor knows exit codes (`engineering-paved-path:onion-architecture` §5).
- **Tests:** write first, in `tests/test_low.py`. Use `StockRepository(":memory:")` for the service tests, as `tests/test_service.py` does, and a temporary folder for the file tests:
  - an item exactly at the level and an item with 0 left are low; an item one above the level is not
  - level 0 returns only items with 0 left
  - the AC-4 items come back in the order tape, Screws, bolts, nuts
  - level 100000000000000000000 returns every item
  - level -1 raises `StockError` with the exact text
  - `create=False` with a missing file raises `StockError` with the exact text, and the file still does not exist
- **Verify:** `python3 -m unittest tests.test_low tests.test_service`
- **Covers:** the logic behind AC-1 to AC-4, AC-7, AC-8 and AC-11 · **Depends on:** S1

### S3: Add the `low` command [stock]
- **Files:** `stock/cli.py` (modify), `tests/test_cli.py` (modify)
- **Change:**
  - Add the command `low` with the option `--level` (`type=int`, default `STANDARD_LEVEL`). `argparse` then rejects `few` with a usage message and exit code 2, as it does for `add` and `remove`.
  - Move the creation of the repository and service inside the existing `try`, so that the "missing file" error is printed and ends with exit code 1. Pass `create=False` only for `low`.
  - For `low`, call `service.low(args.level)` and print each item as `item: quantity`, without a heading. If the list is empty, print `No items with <level> or fewer left.` with the actual level, to standard output. Both end with exit code 0.
  - Leave the parsing and output of `add` and `remove` as they are.
  - Opening the file before checking the level makes the "missing file" error win (SF-1).
- **Rules:**
  - The command code only parses, calls one service method and prints; it contains no SQL and no low rule (`engineering-paved-path:onion-architecture` §7).
  - Raise user errors as `StockError` and let the one existing handler in `cli.main` print them (`CLAUDE.md`).
- **Tests:** write first, in `tests/test_cli.py`, class `LowCommandTest`, using the S1 helper. Fill the stock file directly with `sqlite3`, using a copy of today's table definition, and close the connection before running the command:
  - Table definition: `CREATE TABLE items (name TEXT PRIMARY KEY, quantity INTEGER NOT NULL)`. This stands in for a file saved by the earlier version (AC-10).
  - One test for each of AC-1 to AC-12, with the AC number in the test name. Check the exact output and exit code.
  - For the errors (AC-7 to AC-9), also check that standard output is empty.
  - For AC-6, test both a file with an empty `items` table and a file of 0 bytes.
  - For AC-10, read all five quantities back with `sqlite3` after the run.
  - For SF-1, `--db typo.db low --level -1` gives the "missing file" error, and the file is not created.
  - For NFR-002, 10,000 items with 1 left each give 10,000 lines. Insert them in one transaction with `executemany`.
- **Verify:** `python3 -m unittest tests.test_cli tests.test_low`
- **Covers:** AC-1 to AC-12, the line count of V-2 · **Depends on:** S2

## Execution
One phase: one implementer does S1 → S2 → S3 in order. Everything passes after each step.

Checkpoint after each step: `python3 -m unittest discover -s tests`

## Whole-change verification
- `python3 -m unittest discover -s tests` - all pass
- `git diff --exit-code HEAD -- tests/test_service.py CLAUDE.md` - no output, so the existing tests are unchanged (V-3)
- `git status --short` - apart from `docs/`, only the files named in the steps appear

The tests write only to temporary folders, which they remove.

Two checks are left to the user:
- **V-1:** add the example stock, run `low`, and confirm that the output is enough to know what to reorder. `add` can't store 0, so for drills use `add drills 1` and then `remove drills 1`. Use a separate file, for example `--db demo.db`, to keep these items out of the real stock.
- **V-4:** turn the network off and run the first command again.

## Hand-off to the reviewer
- **Architecture:** the low rule and level check are only in `stock/rules.py`; all SQL is in `stock/repository.py`; `stock/cli.py` only parses, calls and prints.
- **Behaviour worth checking:** `create=False` checks for the file before `sqlite3.connect`, and only `low` uses it. The level never reaches a SQL query.
- **Security-sensitive spots:** None. It is a local tool for one user, and the new query contains no user input.

## Risks and open questions
- `low` reads all items and filters them in Python, which is fast enough for 10,000 items.
- A `--db` file that is not a stock database still ends in a Python error trace, as with `add` and `remove` today (SF-2). It never says that nothing is low.
- Items that are no longer sold stay at 0 and appear in every list. The spec accepts this for now.
- No open questions.

## Verification ledger
- AC-1 · low items at the standard level, exact output, exit code 0 · `stock/rules.py`, `stock/service.py`, `stock/cli.py` · `python3 -m unittest tests.test_cli.LowCommandTest`
- AC-2 · level 0 · `stock/rules.py`, `stock/service.py` · same command
- AC-3 · level 10 · `stock/cli.py`, `stock/service.py` · same command
- AC-4 · order by quantity, then name · `stock/service.py` · same command
- AC-5 · "nothing low" message, exit code 0 · `stock/cli.py` · same command
- AC-6 · stock file with no items · `stock/repository.py`, `stock/cli.py` · same command
- AC-7 · missing file: error, exit code 1, not created · `stock/repository.py`, `stock/cli.py` · same command
- AC-8 · negative level: error, exit code 1 · `stock/rules.py`, `stock/cli.py` · same command
- AC-9 · level not a whole number: usage message, exit code 2 · `stock/cli.py` · same command
- AC-10 · existing stock file works and is unchanged · `stock/repository.py` · same command
- AC-11 · very large level lists everything · `stock/service.py`, `stock/repository.py` · same command
- AC-12 · name with spaces and non-English letters · `stock/cli.py` · same command
- V-1 · output is enough to reorder from · `stock/cli.py` · user demonstration
- V-3 · `add` and `remove` unchanged · `tests/test_cli.py`, `tests/test_service.py` · `python3 -m unittest tests.test_cli.AddRemoveCommandTest tests.test_service` and `git diff --exit-code HEAD -- tests/test_service.py`
- V-4 · tests pass with the network off · `tests/` · user demonstration with `python3 -m unittest discover -s tests`
- S1 · `add` and `remove` command tests · `tests/test_cli.py` · `python3 -m unittest tests.test_cli.AddRemoveCommandTest`
- S2 · rules, repository and service for low items · `stock/rules.py`, `stock/repository.py`, `stock/service.py`, `tests/test_low.py` · `python3 -m unittest tests.test_low tests.test_service`
- S3 · `low` command, SF-1 order of errors, 10,000 lines · `stock/cli.py`, `tests/test_cli.py` · `python3 -m unittest tests.test_cli.LowCommandTest`
- C1 · standard library only · all changed files · review of the imports: `grep -nE "^(import|from) " stock/*.py tests/*.py`
- C2 · each part in its own file · `stock/` · review, with `grep -nE "SELECT|INSERT|sqlite3" stock/*.py` (matches only in `stock/repository.py`)
- C3 · user errors are `StockError`, printed by `cli.main` · `stock/rules.py`, `stock/repository.py`, `stock/cli.py` · review, plus AC-7 and AC-8
- OUT1 · no level per item and no stored level · `stock/repository.py` · review: the table definition is unchanged
- OUT2 · no order quantity shown · `stock/cli.py` · AC-1 exact output
- OUT3 · no delete command · `stock/cli.py` · review: the only commands are `add`, `remove` and `low`
- OUT4 · `add` and `remove` unchanged, and still create a missing file · `stock/cli.py`, `stock/repository.py` · V-3 on a new stock file
- OUT5 · no handling of files that are not a stock database · `stock/` · review
- WC · whole-change verification · the commands in that section
- Spec coverage: FR-001 → AC-1, AC-2 · FR-002 → AC-1 · FR-003 → AC-3 · FR-004 → AC-1 · FR-005 → AC-4 · FR-006 → AC-5, AC-6 · FR-007 → AC-7 · FR-008 → AC-7 · FR-009 → AC-8 · FR-010 → AC-9 · FR-011 → AC-1, AC-5 · NFR-002 → V-2 · NFR-003 → AC-10 · NFR-004 → AC-10, V-3 · NFR-005 → V-4
