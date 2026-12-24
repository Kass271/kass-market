---
name: onion-architecture
description: Onion Architecture for backend code - which layer a piece of logic belongs to and which way dependencies may point. Use this skill whenever you add or change a server module, endpoint, route, service, repository, adapter or background job; when deciding where backend logic, database queries, validation, transactions, external API calls or business rules belong; when reviewing backend code for layering and dependency direction; or when refactoring a route or controller that does too much. Also use it for "where should this logic go", "service vs repository", "dependency direction", "ports and adapters", "clean / hexagonal / onion architecture" and "dependency injection" questions, even if the user never says "architecture". The rules fit any language; the examples use TypeScript, Fastify and Drizzle.
---

# Onion Architecture

One rule drives everything here: **source-code dependencies point inward**. The business domain sits at the centre. HTTP, databases, queues and vendor APIs are outer details that plug in through interfaces. When the rule holds, the core can be tested without a database or network, and a vendor can be swapped by touching one adapter.

Severity tags:
- **CRITICAL**: breaks the dependency rule or data isolation. Expensive to undo and often a bug.
- **HIGH**: puts logic in the wrong ring, so it gets duplicated, can't be tested, or drifts.
- **MEDIUM**: consistency and clarity.

**Fit the project first.** Map the rings onto the folders the project already has (§2) and follow its written rules (`CLAUDE.md`, `AGENTS.md`, architecture docs). Don't build a parallel folder tree. New code follows these rules; existing violations get reported, not rewritten as a side effect of an unrelated task. If the project deliberately uses another architecture, follow that one and say so.

---

## §1 The dependency rule (CRITICAL)

- Inner rings never import outer rings: no web framework, ORM, database schema, adapter, environment variable or vendor SDK in domain or application code.
- Inner rings *define* the interfaces (ports) they need. Outer rings *implement* them.
- Outer rings may call any inner ring directly. A route may use a domain helper without going through a service. **Data access is the exception: it always goes route → service → repository.**
- Database rows, SDK objects and HTTP requests stop at the boundary of their ring. Only plain types cross it.

## §2 The rings

| Ring | What | Often found in | May import |
|---|---|---|---|
| 1 Domain model | business types, pure rules | `domain/`, `models/`, pure helper files | ring 1 only |
| 2 Domain services / ports | interfaces for the outside world, pure policies | `ports/`, `interfaces/` | ring 1 |
| 3 Application | use cases, orchestration, transactions, access checks | `services/`, `usecases/`, job handlers | rings 1–2; repositories and adapters only as injected dependencies |
| 4 Infrastructure | repositories, database, vendor adapters | `repositories/`, `db/`, `adapters/` | everything inward; implements the ports |
| 4 Presentation | HTTP, CLI or message transport | `routes/`, `controllers/`, `handlers/` | ring 3 services, rings 1–2 types; **never** the database |
| Composition root | wiring | `main`, `app`, a container file | everything. The only place that chooses implementations |

To map a project: find the entry point, follow one endpoint down to its query, and note which file plays which ring. Decide a file's ring by its imports and its job, not by its name.

## §3 Domain ring (HIGH)

- Pure functions over plain types: status derivation, scoring, validation, comparison. No I/O, and no clock or randomness unless passed in.
- Type them with domain or contract types, not with database row types. A helper typed with a row is a mapper and belongs to the repository.
- Business rules live here or in the service, never in a route or a repository. If a rule appears twice, extract it once into the domain.
- Unit-test with plain inputs. Needing no mocks is the sign that the code really is domain.

## §4 Ports and adapters (CRITICAL)

- Each external system has one port (an interface owned by the core) and one or more adapters.
- Adapters translate vendor payloads into the project's own types and vendor errors into the project's own errors. **No vendor SDK type leaves its adapter.**
- Keep ports narrow and shaped by the consumer. If the core needs one method, depend on that, not on a wide interface whose other methods throw.
- Adapters never import application modules.
- New external dependency → port first, adapter second, wire it in the composition root, add a fake for tests.

## §5 Application ring: services (HIGH)

- One service method per use case. It loads through repositories and ports, calls domain functions, saves, and returns plain types.
- **Access is checked here.** Where data belongs to a user, team or tenant, every use case takes that owner's id, passes it to every repository call, and verifies that each referenced id belongs to it. **(CRITICAL)** Projects with a single owner can skip this; say so.
- **Transactions are owned here.** When a use case writes more than one row or table, all writes go in one transaction that the service opens. **(HIGH)**
- No transport concepts: no request, response, status codes or framework types. Throw application errors; presentation maps them.
- Orchestration across modules goes through the other module's service, never its repository.
- Background jobs: the handler is a service method, and failure is recorded as state. A failed job must not escape as an unhandled error.

## §6 Infrastructure ring: repositories (HIGH)

- **All queries live in repositories.** One repository per aggregate.
- Every query on owned data filters by the owner (or joins to a table that does). **(CRITICAL)**
- Return domain or contract types. Row types and row → type mapping stay in the repository file.
- No business decisions. Whether to bump a version or fall back is the service's call; the repository does the write.
- Methods accept an optional transaction, so services can combine them.
- Batch where possible, join instead of one query per row, and validate stored JSON on read.

## §7 Presentation ring: routes and controllers (HIGH)

- A handler reads the caller's identity → calls one service method → returns. Typically 3–8 lines.
- Validation is declared at the edge with the project's schema library, for input and, where supported, for output, so that extra fields can't leak.
- No database access, no loops over vendor data, no business branching.
- Errors: throw application errors and let one central handler map them. Unexpected errors return a generic message; details go to the log only.

## §8 Composition root and dependency injection (HIGH)

- One place creates adapters, repositories and shared services. Tests swap implementations there.
- Inject narrow dependencies (`OrderService({ orders, payments })`), not a whole container.
- Don't create a second instance of something the composition root already provides.
- No framework is needed for this. Don't add one without a decision.
- No module-level singletons that read the environment. Configuration is passed in.

## §9 Shared core packages (CRITICAL)

When business logic lives in its own package or library:
- It stays pure: no database, network, file system or environment access except through ports it defines.
- Applications depend on the core, never the reverse, and import only its public entry point.
- Vendor-specific code belongs in the application's adapters, not in the core.

## §10 Cross-module rules (HIGH)

- A module exposes its service or a facade. Other modules import only that.
- Never import another module's repository, constants or helpers. Shared rules move to a shared module.
- A flow that exists twice becomes one service method that both callers use.

## §11 Testing per ring (MEDIUM)

| Ring | Test |
|---|---|
| Domain, core packages | pure unit tests, no mocks |
| Application | service tests with fake ports and repositories |
| Infrastructure | repository tests against a real database |
| Presentation | request-level tests with fake services |

If a service test needs a real database, the service is doing repository work.

## §12 Review checklist

A layering review adds to a normal correctness pass; it doesn't replace it. A clean-looking split can still hide an access hole one level down, so read every query, not just the first.

- [ ] No ORM, query or schema import in presentation, services (except a transaction type) or domain code
- [ ] No web-framework import outside presentation and the composition root
- [ ] No vendor SDK import outside adapters
- [ ] Queries on owned data are scoped to the owner, and referenced ids are checked in the service
- [ ] Use cases with several writes run in one transaction
- [ ] Routes declare their input schema and contain no business branching
- [ ] No imports of another module's internals, and nothing created that the composition root already provides

When you **plan a layering refactor**, include the guardrail in the same change: an import rule or architecture test for the ring you just fixed, using a tool the project's language offers (dependency-cruiser or ESLint for JavaScript and TypeScript, import-linter for Python, ArchUnit for Java). Recommend it; don't add a dependency unasked.

---

Good and bad code for each section → [examples.md](examples.md). Sources and rationale → [references.md](references.md).
