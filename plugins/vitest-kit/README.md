## What you get

One skill, `unit-testing`. Claude loads it when you write, change or review Vitest unit tests.

It covers six rules: a fixed clock, cleanup after each test, mocks only at the edges of the program, a fake provider for LLM calls, no snapshots of changing output, and a comment that states the expected behaviour before each assertion.

## Install

In a Claude Code session:

```
/plugin install vitest-kit --marketplace Kass271/kass-market
```

## Requirements

- A TypeScript or JavaScript project that uses Vitest

The plugin contains instructions only. It runs no code of its own.
