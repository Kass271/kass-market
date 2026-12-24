---
description: "From 1.1.0: the result names the plugin version, the agents and the fix rounds."
tags: [new]
plugins: ["../../../plugins/sdd-engineering", "../../../plugins/architecture-reviewer", "../../../plugins/research-tools", "../../../plugins/engineering-paved-path"]
max_turns: 80
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Agent, Write, Edit, Bash]
---

/sdd-engineering:run greeting .sdd/greeting/plan.md
