# Spec template

Copy the frontmatter from the skill, section 2. Sections marked **(req)** are always present. The others apply when their condition holds; leave them out otherwise.

```markdown
# <Feature>

## 1. Sources (req)
| ID | Type (request, text, design, code, research, decision) | Reference | Date or version |
|---|---|---|---|
| SRC-1 | request | feature request from the user | 2026-03-04 |

## 2. Context (req)
The problem in 2–4 sentences: who has it, and why now.

## 3. Goals and non-goals (req)
| ID | Goal | Source | Success criterion: measurable outcome and how it is measured |
|---|---|---|---|
| G-1 | Customers can find past orders | SRC-1 | A customer finds an order from last year without help (V-2) |
- Non-goal: … (deliberately not built, and why)

## 4. Definitions (when terms could be misunderstood)
| Term | Meaning |

## 5. Current state (req)
- <fact> - `path:line`
### Corrections to the request (when the code contradicts it)
| The request says | The code says (`path:line`) | Consequence |

## 6. Module breakdown (when several modules are affected)
| Module | Owns in this feature | Uses |
Rollout order and compatibility between the modules.

## 7. User stories (req)
### US-1 <title> (P1)
As a <role>, I want <capability>, so that <outcome>.
- **Goal:** G-1 · **Source:** SRC-1
- **On its own:** how this story alone is demonstrated.

## 8. Functional requirements (req)
| ID | Requirement (EARS) | Module | Story | Source | Verified by |
|---|---|---|---|---|---|
| FR-001 | WHEN a customer opens the order list THE SYSTEM SHALL show their orders, newest first | web | US-1 | SRC-1 | AC-1 |
| FR-002 | THE order list SHALL show 20 orders per page [OPEN Q-1: page size, default 20] | web | US-1 | derived: FR-001 | AC-2 |

## 9. Non-functional requirements (req)
| ID | Category | Requirement and threshold | Verification: method, conditions, result | Source |
|---|---|---|---|---|
| NFR-001 | Access | A customer never sees another customer's order | Test: two customers; requesting the other's order returns 404 | SRC-1 |
| NFR-002 | Performance | The list responds within 300 ms (p95) with 10,000 orders | V-1 | derived: FR-001 |
**Not applicable:** <category: reason>, …

## 10. Data (when the feature stores or changes data)
| Entity | Represents | Attributes (type, may be empty?) | Relations |
What happens to existing data, how long data is kept, and what deletion does.

## 11. Interfaces (when another module or external system is involved)
| ID | From → to | Interface | Request | Response | Owner |
|---|---|---|---|---|---|
| IF-1 | web → api | `GET /orders` | `page: integer` | `{ items: Order[], total: integer }` | api |
### Errors
| Case | Response | What the user sees | Retry? |
### Limits
| Name | Value | Enforced in |
### Compatibility
Other consumers, old data, old clients.

## 12. Workflow (when it has more than three steps or two states)
A Mermaid flowchart or state diagram. For several modules, a sequence diagram with the interface IDs.

## 13. Screens and states (when there is a user interface)
| Screen or component | State (loading, empty, error, partial, success) | What the user sees | Source |
What happens to unsaved input. Wording. Keyboard use, focus, labels and contrast.

## 14. Edge cases (req)
| ID | When … | Expected behaviour | Source | Verified by |

## 15. Verification (req)
### Acceptance criteria
| ID | Given / When / Then | Proves | Level (unit, integration, end-to-end) |
|---|---|---|---|
| AC-1 | Given orders from 1 and 3 March, When the list opens, Then 3 March is first | FR-001 | integration |
### Other verification
| ID | Verifies | Method | Conditions | Passes when |
|---|---|---|---|---|
| V-1 | NFR-002 | Measurement | 10,000 orders, 50 requests | p95 ≤ 300 ms |

## 16. Decisions, assumptions, proposals and questions (req, may be empty)
| ID | Item | Default, reason or consequence | Status, by whom, date |
|---|---|---|---|
| Q-1 | Page size? | 20 | open |
| D-1 | … | … | decided by the user, 2026-03-04 |

## 17. Risks (req)
| Risk | Likelihood and impact | Mitigation |

## 18. Traceability (req)
| Requirement | Source | Goal | Story | Verified by |
|---|---|---|---|---|
| FR-001 | SRC-1 | G-1 | US-1 | AC-1 |

## 19. Deviations (filled in after implementation)
| Item | Implemented as | Why | Accepted by |

## 20. Revision log (req)
| Revision | Date | Status | Change |
```
