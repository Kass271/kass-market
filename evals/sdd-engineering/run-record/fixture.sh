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
# Development Plan: Document the greeting
Mode: Single · Sources: request of the user · approved by the user

## Acceptance criteria
- **AC-1** Given the README, When it is read, Then it has a section `## Usage` with the line `greet("Ada")` returns `Hello Ada`.

## Scope
- **In:** `README.md`. **Out:** all code and tests.

## Steps
### S1: Add the section
- **Files:** `README.md` (modify)
- **Change:** add the section of AC-1 at the end.
- **Tests:** none, documentation only.
- **Verify:** `grep -n "## Usage" README.md`
- **Covers:** AC-1 · **Depends on:** -

## Execution
One phase: S1.

## Whole-change verification
- `python3 -m unittest discover -s tests` - all pass

## Hand-off to the reviewer
Documentation only: no code changes.

## Verification ledger
- AC-1 · usage section · `README.md` · `grep -n "## Usage" README.md`
- S1 · step · `README.md` · same command
MD
printf '__pycache__/\n' > .gitignore
git init -qb main
git add README.md greeting.py tests .gitignore
git -c user.name=Eval -c user.email=eval@example.com commit -qm start
