---
name: unit-testing
description: Rules for reliable Vitest unit tests in TypeScript - fixed clock, cleanup after each test, mocks only at I/O boundaries, a fake LLM provider, no snapshots of dynamic output, and a comment stating the expected behaviour before each assertion. Use whenever you write, change or review a `*.test.ts` file. Not for integration tests against a real database, component tests or browser tests.
---

# Unit testing (`*.test.ts`)

Six rules for unit tests with Vitest. Follow the project's own test conventions where they are stricter. With another test framework or language, the same rules apply; use its equivalent of each call.

Check any Vitest API you are unsure of against the installed version, not memory.

## 1. Use a fixed clock

A test must give the same result at any date, time and time zone.

- If the code under test reads the time (`Date.now()`, `new Date()`, timers, durations), freeze it:

  ```ts
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-15T12:00:00Z'));
  });
  afterEach(() => {
    vi.useRealTimers();
  });
  ```

- If the code accepts a clock or a `now` argument, pass a fixed value instead of faking timers.
- Use ISO strings with `Z` for fixture dates, never local-time constructors.
- Advance time with `vi.advanceTimersByTime(ms)` or `vi.advanceTimersByTimeAsync(ms)`, never with a real `setTimeout` wait.

## 2. Clean up after each test

No test may depend on another test or leak into it. Restore what the test file changes:

```ts
afterEach(() => {
  vi.restoreAllMocks();   // spies
  vi.unstubAllGlobals();  // vi.stubGlobal('fetch', …)
  vi.unstubAllEnvs();     // vi.stubEnv(…)
  vi.useRealTimers();     // rule 1
});
```

- Remove temporary files and folders the test created.
- Close servers and connections the test opened.
- Reset module-level state you changed, such as caches. Build fresh fixtures for each test instead of changing a shared one.

## 3. Mock only I/O boundaries

Mock what leaves the process: the network, LLMs, other services, environment variables, time, and the file system when it is not a temporary folder. Run everything else for real.

- Prefer passing a fake through the code's own parameters or dependency injection.
- When there is no such parameter, stub `fetch` with `vi.stubGlobal`.
- Do **not** `vi.mock` the project's own services, helpers or pure functions to make a test pass. That tests the mock, not the code.
- Keep `vi.mock` calls at the top level of the file, because Vitest hoists them.

## 4. Use a fake provider for LLM calls

Unit tests never call a real model and never need an API key.

- Write a small fake that implements the interface the code expects, returns canned responses and records each request:

  ```ts
  class FakeLlm implements LlmClient {
    calls: LlmRequest[] = [];
    constructor(private reply: LlmResponse) {}
    async complete(request: LlmRequest) {
      this.calls.push(request);
      return this.reply;
    }
  }
  ```

- Check what was sent to the model through the recorded calls, not by spying on internals.
- If responses have a schema, build the canned response so that it passes the real schema. A schema change then breaks the test.
- For failures (timeout, invalid JSON, refusal), make the fake throw or return the bad response.

## 5. Avoid snapshots of dynamic output

Do not use `toMatchSnapshot` or `toMatchInlineSnapshot` on output that varies: timestamps, ids, durations, absolute paths, random values, LLM text, or results in an unstable order.

- Assert the fields that matter instead: `toEqual`, `toMatchObject`, `toContain`, `expect.any(String)`.
- An inline snapshot is fine for small output that is fully determined by fixed input.
- Never update a snapshot just to make a test pass. Find out why it changed.

## 6. State the expected behaviour before each assertion

Put a one-line comment before every `expect`, or before a tight group that checks one behaviour. Say what should happen and why, in terms of behaviour:

```ts
const response = await getInvoice({ id: 'inv-2', userId: 'someone-else' });

// Another user's invoice looks missing: 404, never its content.
expect(response.status).toBe(404);
```

A failing assertion and its comment together must tell the reader which behaviour broke.

## Checklist

- [ ] Time is frozen or injected wherever the code reads it.
- [ ] `afterEach` restores mocks, globals, environment variables and timers.
- [ ] Temporary files are removed and servers are closed.
- [ ] Only I/O boundaries are mocked.
- [ ] LLM calls go to a fake whose responses pass the real schema.
- [ ] No snapshot contains timestamps, ids, LLM text or unstable order.
- [ ] Each assertion has a comment stating the expected behaviour.
