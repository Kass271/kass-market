#!/bin/sh
# Keeps one agent's Bash commands read-only. Usage: readonly-bash.sh <plugin:agent> [tests]
# Every other agent and the main session are left alone, without starting Python.
input=$(cat)
printf '%s' "$input" | grep -Eq "\"agent_type\"[[:space:]]*:[[:space:]]*\"$1\"" || exit 0
printf '%s' "$input" | python3 -I "$(dirname "$0")/readonly_bash.py" "$2"
status=$?
[ "$status" -eq 0 ] && exit 0
# Any other exit code would let the command run, so a check that cannot run must block it.
[ "$status" -eq 2 ] || echo "readonly-bash: blocked, because the check could not run. It needs python3 on the PATH." >&2
exit 2
