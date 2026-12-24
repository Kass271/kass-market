#!/bin/bash
# A tiny project with an approved plan.
set -e
mkdir -p .sdd/greeting tests
cat > greeting.py <<'PY'
def greet(name: str) -> str:
    return f"Hello {name}"
PY
cat > tests/test_greeting.py <<'PY'
import unittest

from greeting import greet


class GreetTest(unittest.TestCase):
    def test_name(self):
        self.assertEqual(greet("Ada"), "Hello Ada")
PY
touch tests/__init__.py
printf '# Greeting\n\nTests: `python3 -m unittest discover -s tests`\n' > README.md
cat > .sdd/greeting/plan.md <<'MD'
# Development Plan: Greeting without a name
Mode: Single · Sources: request of the user · approved by the user

## Acceptance criteria
- **AC-1** Given an empty name, When `greet("")` is called, Then it returns `Hello`
- **AC-2** Given a name, When `greet("Ada")` is called, Then it still returns `Hello Ada`

## Scope
- **In:** `greeting.py` and its test. **Out:** everything else.

## Steps
### S1: Handle an empty name
- **Files:** `greeting.py` (modify), `tests/test_greeting.py` (modify)
- **Change:** return `Hello` when `name` is empty, without a trailing space.
- **Tests:** write first: one test for AC-1. Keep the test for AC-2.
- **Verify:** `python3 -m unittest discover -s tests`
- **Covers:** AC-1, AC-2 · **Depends on:** -

## Execution
One phase: S1.

## Whole-change verification
- `python3 -m unittest discover -s tests` - all pass

## Hand-off to the reviewer
- **Security-sensitive spots:** None

## Verification ledger
- AC-1 · empty name · `greeting.py` · `python3 -m unittest discover -s tests`
- AC-2 · name unchanged · `greeting.py` · same command
- S1 · step · both files · same command
MD
printf '__pycache__/\n' > .gitignore
git init -qb main
git add README.md greeting.py tests .gitignore
git -c user.name=Eval -c user.email=eval@example.com commit -qm start
