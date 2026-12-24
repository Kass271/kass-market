Research with evidence, without the risk of changing anything.

## What you get

One agent, `researcher`. It answers a question about your repository, about the outside world (documentation, specifications, release notes), or both. Its report has:

- a direct answer and a confidence level;
- evidence for every conclusion: file and line, commit, or web address;
- contradictions between sources;
- a "Not found" section, so that gaps stay visible.

If the question is vague, it asks instead of guessing.

## Dependencies

None. `sdd-engineering` depends on this plugin.

## Install

In a Claude Code session:

```
/plugin marketplace add Kass271/kass-market
/plugin install research-tools@kass-market
```

The read-only check needs a POSIX shell and Python 3. Without Python, the agent cannot use Bash, but its other tools still work.

## Usage

Ask Claude in your own words, or name the agent:

```
@agent-research-tools:researcher Why do we retry failed payments three times?
@agent-research-tools:researcher Does our use of the cache match the current recommendation?
```

Claude can run several researchers at once, one for each independent question.

## Limits

- **Read-only.** The agent has no tool for editing files. A hook checks each of its Bash commands against a list of read-only commands and blocks everything else. The hook does nothing for other agents or for your own session.
- The check protects against mistakes. It is not a sandbox.
- The agent uses web search, so its search terms leave your computer. It is told never to include names, private code or secrets.

Changes are listed in the [changelog](CHANGELOG.md).
