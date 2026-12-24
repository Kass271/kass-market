---
title: Low stock list
feature: low-stock-list
created: 2026-12-24
modules: [stock]
status: approved
revision: 1
author: specreator
sources: [user request of 2026-12-24, user answers of 2026-12-24, stock/, CLAUDE.md]
related: []
updated: 2026-12-24
---

# Low stock list

## 1. Sources
| ID | Type | Reference | Date or version |
|---|---|---|---|
| SRC-1 | request | "I want a command that lists items that are running low, so I know what to reorder." | 2026-12-24 |
| SRC-2 | decision | "Q-1: (a), standard level 5. The other defaults are fine." | 2026-12-24 |
| SRC-3 | code | `stock/`, `tests/`, `CLAUDE.md` | commit cd26bab |

## 2. Context
The user tracks stock with a command-line tool that can only add to or remove from one named item. To find out what to reorder, they have no way to see which items are running low. This feature adds a command that lists them.

## 3. Goals and non-goals
| ID | Goal | Source | Success criterion |
|---|---|---|---|
| G-1 | The user sees what to reorder with one command | SRC-1 | One command shows every low item and no other item (V-1) |
| G-2 | The user can trust an answer that nothing is low | D-8 | A missing stock file gives an error, never "nothing is low" (AC-7) |

- Non-goal: a separate level for each item. The user chose one level for all items (D-1).
- Non-goal: suggesting how many to order (D-7).
- Non-goal: deleting items that are no longer sold. Not requested; see Risks.
- Non-goal: changing how `add` and `remove` treat a missing stock file. `add` relies on creating it at first use.

## 4. Definitions
| Term | Meaning |
|---|---|
| Item | A name with a quantity in the stock file. An item that was never added is unknown to the tool. |
| Level | The quantity at or below which an item is low. It applies to all items in one run and is not stored. |
| Standard level | The level used when the user gives none: **5** (D-1). |
| Low | The item's quantity is less than or equal to the level (D-3). |
| `stock` | In this spec, short for the tool as it is started today: `python3 -m stock.cli` in the project folder (`stock/cli.py:10`, `stock/cli.py:27-28`). |
| Stock file | The database file named by `--db`, by default `stock.db`. |

## 5. Current state
- The only commands are `add` and `remove`, each for one item - `stock/cli.py:13-16`
- `--db` is an option of the tool, given before the command; its default is `stock.db` - `stock/cli.py:11`
- An item has only a name and a quantity - `stock/repository.py:7`
- An item that drops to 0 stays in the stock file - `stock/service.py:14-18`, `stock/repository.py:13-15`
- A missing stock file is created empty by any command - `stock/repository.py:6-7`, `stock/cli.py:18`
- Results are printed as `item: quantity` - `stock/cli.py:20`
- User errors go to standard error with exit code 1 - `stock/cli.py:21-23`; success gives exit code 0 - `stock/cli.py:24`
- The quantity argument must be a whole number, checked by the argument parser - `stock/cli.py:16`

## 7. User stories
### US-1 List low items (P1)
As the person who keeps the stock, I want to list the items that are running low, so that I know what to reorder.
- **Goal:** G-1, G-2 · **Source:** SRC-1
- **On its own:** `stock low` lists low items using the standard level.

### US-2 Choose the level (P2)
As the person who keeps the stock, I want to give another level for one run, so that I can look further ahead or only at the most urgent items.
- **Goal:** G-1 · **Source:** D-1
- **On its own:** `stock low --level 10` also lists items with 6 to 10 left.

## 8. Functional requirements
All belong to module `stock`. Exact texts are in section 13.

| ID | Requirement (EARS) | Story | Source | Verified by |
|---|---|---|---|---|
| FR-001 | WHEN the user runs `stock low` THE SYSTEM SHALL list every low item and no other item | US-1 | SRC-1, D-2, D-3, D-4 | AC-1, AC-2 |
| FR-002 | WHEN the user gives no `--level` THE SYSTEM SHALL use the standard level | US-1 | D-1 | AC-1 |
| FR-003 | WHEN the user gives `--level <n>` THE SYSTEM SHALL use `<n>` as the level for that run | US-2 | D-1 | AC-3 |
| FR-004 | THE SYSTEM SHALL show each listed item on its own line as `item: quantity` | US-1 | D-7 | AC-1 |
| FR-005 | THE SYSTEM SHALL order the list by quantity, fewest first, and items with equal quantity by name in character order (capitals before lower case) [ASSUMPTION A-2] | US-1 | D-5 | AC-4 |
| FR-006 | WHEN no item is low THE SYSTEM SHALL show the "nothing low" message | US-1 | D-6 | AC-5, AC-6 |
| FR-007 | IF the stock file does not exist THEN THE SYSTEM SHALL report the "missing file" error | US-1 | D-8 | AC-7 |
| FR-008 | IF the stock file does not exist THEN THE SYSTEM SHALL not create it when running `low` | US-1 | derived: FR-007 | AC-7 |
| FR-009 | IF the level is below 0 THEN THE SYSTEM SHALL report the "invalid level" error [ASSUMPTION A-3] | US-2 | derived: FR-003 | AC-8 |
| FR-010 | IF the level is not a whole number THEN THE SYSTEM SHALL reject the command as `add` and `remove` reject such a quantity | US-2 | SRC-3 | AC-9 |
| FR-011 | WHEN `low` finishes without an error THE SYSTEM SHALL end with exit code 0 | US-1 | D-6, SRC-3 | AC-1, AC-5 |

## 9. Non-functional requirements
| ID | Category | Requirement and threshold | Verification | Source |
|---|---|---|---|---|
| NFR-001 | Performance | `low` finishes within 1 second with 10,000 items [ASSUMPTION A-4] | V-2 | derived: FR-001 |
| NFR-002 | Scale and limits | The list is never cut off: with 10,000 low items, 10,000 lines are shown | V-2 | derived: FR-001 |
| NFR-003 | Reliability | `low` changes no item and no quantity in the stock file | AC-10 | derived: FR-001 |
| NFR-004 | Compatibility | Existing stock files work without any preparation, and `add` and `remove` give the same output and exit codes as before | AC-10, V-3 | SRC-3 |
| NFR-005 | Testability | Every check runs locally, without a network connection | V-4 | SRC-3 |

**Not applicable:**
- Access and isolation: a local tool for one user; file permissions apply as before.
- Untrusted content: names come from the user's own input and are only shown back.
- Privacy and logging: no personal data, and nothing is logged.
- Cost: no paid services.
- Accessibility: plain text output with no colour or interaction.
- Languages: the tool is English only.
- Observability: the errors in FR-007 and FR-009 are the only diagnosis needed.
- Data retention: nothing new is stored.

## 13. Screens and states
The wording is [ASSUMPTION A-5]. `<level>` and `<path>` are replaced by the actual values.

| State | What the user sees | Output | Exit code | Source |
|---|---|---|---|---|
| Items are low | `bolts: 2`, one line per item, no heading | standard output | 0 | FR-004 |
| Nothing low | `No items with <level> or fewer left.` | standard output | 0 | FR-006 |
| Missing file | `No stock file at <path>. Check --db, or add an item to create it.` | standard error | 1 | FR-007 |
| Invalid level | `The level must be 0 or more.` | standard error | 1 | FR-009 |
| Level not a whole number | The parser's usual usage message | standard error | 2 | FR-010 |

There is no loading state: the command answers once and ends.

## 14. Edge cases
| ID | When … | Expected behaviour | Source | Verified by |
|---|---|---|---|---|
| EC-1 | An item has exactly the level left | It is listed | D-3 | AC-1 |
| EC-2 | An item has 0 left | It is listed | D-4 | AC-1 |
| EC-3 | The stock file exists but has no items | The "nothing low" message is shown | derived: FR-006 | AC-6 |
| EC-4 | The level is 0 | Only items with 0 left are listed | derived: FR-003 | AC-2 |
| EC-5 | The level is larger than any possible quantity | Every item is listed | derived: FR-003 | AC-11 |
| EC-6 | A name contains spaces or non-English letters | The name is shown as it was entered | derived: FR-004 | AC-12 |
| EC-7 | The first command ever run is `low`, so there is no stock file yet | The "missing file" error is shown | derived: FR-007 | AC-7 |

## 15. Verification
### Acceptance criteria
"Example stock" is: washers 5, bolts 2, drills 0, nuts 6, screws 40.

| ID | Given / When / Then | Proves | Level |
|---|---|---|---|
| AC-1 | Given the example stock, When `stock low` runs, Then the output is exactly `drills: 0`, `bolts: 2`, `washers: 5`, one per line, with exit code 0 | FR-001, FR-002, FR-004, FR-011, EC-1, EC-2 | end-to-end |
| AC-2 | Given the example stock, When `stock low --level 0` runs, Then only `drills: 0` is shown | FR-001, EC-4 | integration |
| AC-3 | Given the example stock, When `stock low --level 10` runs, Then `drills: 0`, `bolts: 2`, `washers: 5`, `nuts: 6` are shown | FR-003 | end-to-end |
| AC-4 | Given nuts 3, bolts 3, Screws 3 and tape 1, When `stock low` runs, Then the order is tape, Screws, bolts, nuts | FR-005 | integration |
| AC-5 | Given only screws 40, When `stock low` runs, Then standard output is `No items with 5 or fewer left.` and the exit code is 0 | FR-006, FR-011 | end-to-end |
| AC-6 | Given a stock file with no items, When `stock low` runs, Then the output is `No items with 5 or fewer left.` | FR-006, EC-3 | integration |
| AC-7 | Given no file `typo.db`, When `stock --db typo.db low` runs, Then standard error is `No stock file at typo.db. Check --db, or add an item to create it.`, the exit code is 1 and `typo.db` still does not exist | FR-007, FR-008, EC-7 | end-to-end |
| AC-8 | Given the example stock, When `stock low --level -1` runs, Then standard error is `The level must be 0 or more.`, no items are shown and the exit code is 1 | FR-009 | end-to-end |
| AC-9 | Given the example stock, When `stock low --level few` runs, Then a usage message appears on standard error, no items are shown and the exit code is 2 | FR-010 | end-to-end |
| AC-10 | Given the example stock saved by the version before this feature, When `stock low` runs, Then it gives the output of AC-1 and all five items keep their quantities | NFR-003, NFR-004 | integration |
| AC-11 | Given the example stock, When `stock low --level 100000000000000000000` runs, Then all five items are listed | EC-5 | end-to-end |
| AC-12 | Given an item `Schlüssel 10 mm` with 1 left, When `stock low` runs, Then `Schlüssel 10 mm: 1` is shown | EC-6 | end-to-end |

### Other verification
| ID | Verifies | Method | Conditions | Passes when |
|---|---|---|---|---|
| V-1 | G-1 | Demonstration | Add the example stock, then run `stock low` | The user can name the items to reorder (drills, bolts, washers) from that output alone |
| V-2 | NFR-001, NFR-002 | Measurement | 10,000 items with 1 left each, on the user's computer, output sent to a file, 5 runs | Each run takes 1 second or less and gives 10,000 lines |
| V-3 | NFR-004 | Test | The existing tests, plus `add bolts 5`, `remove bolts 2` and `remove bolts 9` on a new stock file | The existing tests pass unchanged; the outputs are `bolts: 5`, `bolts: 3` and `Not enough bolts in stock.`, with exit codes 0, 0 and 1 |
| V-4 | NFR-005 | Demonstration | Run all tests with the network off | All pass |

## 16. Decisions, assumptions, proposals and questions
| ID | Item | Default, reason or consequence | Status, by whom, date |
|---|---|---|---|
| Q-1 | When is an item running low? | See D-1 | answered by the user, 2026-12-24 |
| Q-2 | Command name? | See D-2 | answered by the user, 2026-12-24 |
| Q-3 | Is an item exactly at the level low? | See D-3 | answered by the user, 2026-12-24 |
| Q-4 | Are items with 0 left included? | See D-4 | answered by the user, 2026-12-24 |
| Q-5 | Order of the list? | See D-5 | answered by the user, 2026-12-24 |
| Q-6 | What if nothing is low? | See D-6 | answered by the user, 2026-12-24 |
| D-1 | One level for all items, given with `--level`; the standard level is 5 | Smallest change; nothing new is stored | decided by the user, 2026-12-24 |
| D-2 | The command is `low` | Default accepted | decided by the user, 2026-12-24 |
| D-3 | An item exactly at the level is low | Default accepted | decided by the user, 2026-12-24 |
| D-4 | Items with 0 left are included | Default accepted | decided by the user, 2026-12-24 |
| D-5 | Fewest left first, then by name | Default accepted | decided by the user, 2026-12-24 |
| D-6 | If nothing is low, a short message says so; it is not an error | Default accepted | decided by the user, 2026-12-24 |
| A-1 | The list shows name and quantity only, not how many to order | See D-7 | confirmed by the user, 2026-12-24 |
| D-7 | Name and quantity in the existing `item: quantity` form | A-1 confirmed | decided by the user, 2026-12-24 |
| P-1 | Report an error for a mistyped `--db` path | See D-8 | accepted by the user, 2026-12-24 |
| D-8 | `low` reports a missing stock file as an error | P-1 accepted; otherwise a typo would look like "nothing is low" | decided by the user, 2026-12-24 |
| A-2 | Names sort in character order, so capitals come before lower case | `Screws` comes before `bolts` when both have the same quantity | confirmed by the user, 2026-12-24 |
| A-3 | Level 0 is allowed; a level below 0 is an error | Level 0 usefully means "sold out"; stock is never below 0 | confirmed by the user, 2026-12-24 |
| A-4 | 1 second with 10,000 items is fast enough | No size or speed was given | confirmed by the user, 2026-12-24 |
| A-5 | The message texts in section 13 | No wording was given | confirmed by the user, 2026-12-24 |

## 17. Risks
| Risk | Likelihood and impact | Mitigation |
|---|---|---|
| Items no longer sold stay at 0 and are listed on every run, because no command deletes an item | Likely over time; the list gets harder to use | Accepted for now; a delete command would be a separate feature |
| One level does not suit items that sell in very different quantities | Possible; some items are listed too early or too late | `--level` for a single run; levels per item can be added later |
| A mistyped path in an earlier `remove` has already created an empty stock file, so `low` with the same typo says nothing is low | Unlikely; a reorder could be missed | Accepted; changing `add` and `remove` is a non-goal |

## 18. Traceability
| Requirement | Source | Goal | Story | Verified by |
|---|---|---|---|---|
| FR-001 | SRC-1, D-2, D-3, D-4 | G-1 | US-1 | AC-1, AC-2 |
| FR-002 | D-1 | G-1 | US-1 | AC-1 |
| FR-003 | D-1 | G-1 | US-2 | AC-3 |
| FR-004 | D-7 | G-1 | US-1 | AC-1 |
| FR-005 | D-5 | G-1 | US-1 | AC-4 |
| FR-006 | D-6 | G-1 | US-1 | AC-5, AC-6 |
| FR-007 | D-8 | G-2 | US-1 | AC-7 |
| FR-008 | derived: FR-007 | G-2 | US-1 | AC-7 |
| FR-009 | derived: FR-003 | G-1 | US-2 | AC-8 |
| FR-010 | SRC-3 | G-1 | US-2 | AC-9 |
| FR-011 | D-6, SRC-3 | G-1 | US-1 | AC-1, AC-5 |
| NFR-001 | derived: FR-001 | G-1 | US-1 | V-2 |
| NFR-002 | derived: FR-001 | G-1 | US-1 | V-2 |
| NFR-003 | derived: FR-001 | G-1 | US-1 | AC-10 |
| NFR-004 | SRC-3 | G-1 | US-1 | AC-10, V-3 |
| NFR-005 | SRC-3 | G-1 | US-1 | V-4 |

## 20. Revision log
| Revision | Date | Status | Change |
|---|---|---|---|
| 1 | 2026-12-24 | in-review | First version, with the user's answers to round 1; self-check passed |
| 1 | 2026-12-24 | approved | Approved by the user in the conversation: "I approve the spec with its defaults". This confirms A-2 to A-5 |
