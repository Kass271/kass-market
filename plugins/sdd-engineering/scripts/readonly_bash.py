"""Decides whether one Bash command is read-only. Called by readonly-bash.sh.

An allowlist: a command passes only if every part of it is a known read-only program (or, with
"tests", a known test, type-check or lint command). Everything else is blocked with exit code 2,
and the reason goes back to the agent. This narrows what an agent can do by mistake. It is not a
sandbox: a test run executes the project's code.
"""
import json
import re
import sys

SIMPLE = {"cat", "head", "tail", "grep", "egrep", "fgrep", "wc", "ls", "pwd", "cut", "tr", "diff", "cmp", "comm", "nl", "jq",
          "stat", "du", "df", "basename", "dirname", "realpath", "echo", "printf", "true", "false", "test", "[", "which", "cd"}
GIT = {"status", "diff", "log", "show", "rev-parse", "merge-base", "ls-files", "ls-tree", "blame", "describe", "cat-file",
       "grep", "shortlog", "rev-list", "name-rev", "show-ref", "for-each-ref"}
GH = {("pr", "view"), ("pr", "list"), ("pr", "diff"), ("pr", "checks"), ("issue", "view"), ("issue", "list"),
      ("repo", "view"), ("run", "view"), ("run", "list"), ("release", "view"), ("release", "list")}
SCRIPT = re.compile(r"^(test|tests|typecheck|type-check|check|lint)([:-](unit|integration|it|e2e|types|ci|all|run))*$")
SAFE_ENV = {"CI", "TZ", "LANG", "LC_ALL", "NO_COLOR", "FORCE_COLOR", "NODE_ENV"}
# Programs that test or check a project: the first arguments that are allowed ("" means any).
TOOLS = {
    "vitest": {""}, "jest": {""}, "eslint": {""}, "mypy": {""}, "pyright": {""}, "pytest": {""}, "rspec": {""}, "rubocop": {""}, "phpunit": {""},
    "ruff": {"check"}, "biome": {"check", "lint"}, "go": {"test", "vet"}, "cargo": {"test", "check", "clippy"}, "dotnet": {"test"},
    "mvn": {"test", "verify"}, "./mvnw": {"test", "verify"}, "gradle": {"test", "check"}, "./gradlew": {"test", "check"},
    "make": {"test", "check", "lint", "typecheck"}, "deno": {"test", "check", "lint"},
}
PYTHON_MODULES = {"pytest", "unittest", "mypy", "ruff"}
WRITES = re.compile(r"^(-u|-w|--fix.*|--write|--watch.*|--update.*|--snapshot-update|--in-place|--output.*|--autocorrect.*|--auto-correct.*|--basetemp.*|-a|-A)$")


def deny(reason):
    print(f"readonly-bash: blocked, {reason} This agent may only read, search and, where allowed, run the project's tests. "
          "Run one plain command without output files, variables or substitutions.", file=sys.stderr)
    sys.exit(2)


def split(command):
    """The words of each part of the command. Blocks every shell feature that the checks cannot see through."""
    parts, words, word, i = [], [], None, 0
    while i < len(command):
        rest, char = command[i:], command[i]
        redirect = re.match(r"(?:[012]|&)?>>?[ ]*/dev/null(?=[\s;|&]|$)|[12]?>&[12](?=[\s;|&]|$)", rest) if word is None else None
        separator = re.match(r"&&|\|\||\||;", rest)
        if redirect:
            i += redirect.end()
            continue
        if char in "\n\r":
            deny("it has several lines.")
        if char in " \t" or separator:
            if word is not None:
                words.append(word)
                word = None
            if separator:
                parts.append(words)
                words = []
                i += separator.end()
            else:
                i += 1
            continue
        if char == "'":
            end = command.find("'", i + 1)
            if end < 0:
                deny("a quote is not closed.")
            word = (word or "") + command[i + 1:end]
            i = end + 1
            continue
        if char == '"':
            word, i = word or "", i + 1
            while i < len(command) and command[i] != '"':
                if command[i] == "`" or re.match(r"\$[\w({@*#?$!-]", command[i:]):
                    deny("it uses a variable or substitution.")
                if command[i] == "\\" and command[i + 1:i + 2] in ("$", "`", '"', "\\"):
                    i += 1
                word += command[i]
                i += 1
            if i >= len(command):
                deny("a quote is not closed.")
            i += 1
            continue
        if char in "`$(){}<>&":
            deny(f"it uses `{char}` outside quotes.")
        if char == "\\":
            i += 1
            if i >= len(command) or command[i] in "\n\r":
                deny("it has several lines.")
        word = (word or "") + command[i]
        i += 1
    if word is not None:
        words.append(word)
    return parts + [words]


def has(args, *starts):
    return any(a.startswith(starts) for a in args)


def check_git(args):
    while args and args[0] in ("-C", "--no-pager"):
        args = args[2:] if args[0] == "-C" else args[1:]
    sub, rest = (args or [""])[0], args[1:]
    if (sub == "branch" and all(a in ("--list", "-a", "-r", "--show-current", "-v", "-vv") for a in rest)) \
            or (sub == "remote" and rest in ([], ["-v"])) or (sub == "stash" and rest[:1] in (["list"], ["show"])):
        rest = rest[1:]
    elif sub not in GIT:
        deny(f"`git {sub}` is not a read-only git command.")
    if has(rest, "--out", "--ext-diff", "--open-files", "--textconv", "--filters") or (sub == "grep" and has(rest, "-O")):
        deny("this git option writes a file or starts a program.")


def check_gh(args):
    if has(args, "--web", "-w"):
        deny("it would open a browser.")
    if tuple(args[:2]) in GH:
        return
    if args[:1] == ["api"]:
        if has(args, "-f", "-F", "--field", "--raw-field", "--input"):
            deny("`gh api` with fields can change data.")
        for i, a in enumerate(args):
            if a in ("-X", "--method") and args[i + 1:i + 2] == ["GET"] or a in ("-XGET", "--method=GET"):
                continue
            if a.startswith(("-X", "--method")):
                deny("only GET requests are allowed.")
        return
    deny(f"`gh {' '.join(args[:2])}` is not a read-only command.")


def check_tests(program, args):
    """True if this is a known test, type-check or lint command."""
    if has([a for a in args if WRITES.match(a)], "-"):
        deny(f"an option of `{program}` changes files or keeps running.")
    if program in ("npm", "pnpm", "yarn", "bun"):
        while args and args[0] in ("-C", "--dir", "--prefix", "--filter", "--silent", "-s"):
            args = args[1:] if args[0] in ("--silent", "-s") else args[2:]
        if program == "pnpm" and args[:1] == ["exec"]:
            return check_tests(args[1], args[2:]) if len(args) > 1 else False
        args = args[1:] if args[:1] == ["run"] else args
        return bool(args and SCRIPT.match(args[0]))
    if program == "npx":
        return check_tests(args[1], args[2:]) if args[:1] == ["--no-install"] and len(args) > 1 else False
    if program == "uv" and args[:2] == ["run", "--no-sync"] or program in ("poetry", "bundle") and args[:1] in (["run"], ["exec"]):
        args = args[2:] if program == "uv" else args[1:]
        return check_tests(args[0], args[1:]) if args else False
    if program in ("python", "python3", ".venv/bin/python", "venv/bin/python"):
        return len(args) > 1 and args[0] == "-m" and args[1] in PYTHON_MODULES and (args[1] != "ruff" or args[2:3] == ["check"])
    if program == "node":
        return args[:1] == ["--test"]
    if program == "tsc":
        return "--noEmit" in args
    allowed = TOOLS.get(program.removeprefix(".venv/bin/").removeprefix("venv/bin/"))
    # For make and similar tools every plain argument is a target, so each one must be allowed.
    if program in ("make", "mvn", "./mvnw", "gradle", "./gradlew"):
        return bool(args) and all(a in allowed for a in args if not a.startswith("-")) and args[0] in allowed
    return allowed is not None and ("" in allowed or args[:1] and args[0] in allowed)


def check(words, tests):
    while tests and words and re.match(r"^\w+=", words[0]) and words[0].split("=")[0] in SAFE_ENV:
        words = words[1:]
    if not words:
        deny("a part of the command is empty.")
    program, args = words[0], words[1:]
    if program == "git":
        return check_git(args)
    if program == "gh":
        return check_gh(args)
    if program in SIMPLE:
        return None
    if program == "rg" and not has(args, "--pre", "--hostname-bin"):
        return None
    if program == "find" and not has(args, "-delete", "-exec", "-ok", "-fprint", "-fls"):
        return None
    if program == "sort" and not any(re.match(r"^-[a-zA-Z]*o|^--(o|com)", a) for a in args):
        return None
    if program == "uniq" and len([a for a in args if not a.startswith("-")]) < 2:
        return None
    if program == "tree" and not has(args, "-o", "--output"):
        return None
    if program == "date" and all(a == "-u" or a.startswith("+") for a in args):
        return None
    if program == "sed" and len(args) >= 2 and args[0] == "-n" and re.match(r"^((\d+|\$)(,(\d+|\$))?p;?)+$", args[1]) and not has(args[2:], "-"):
        return None
    if tests and check_tests(program, args):
        return None
    deny(f"`{program}` with these arguments is not on the read-only list.")


def main():
    data = json.load(sys.stdin)
    command = data["tool_input"]["command"]
    for words in split(command.strip()):
        check(words, sys.argv[1:] == ["tests"])


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        deny(f"the check failed ({type(error).__name__}).")
