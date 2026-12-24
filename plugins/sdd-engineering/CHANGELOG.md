# Changelog

Versions follow [semantic versioning](https://semver.org): renaming or removing a component is a major change.

## 1.1.0 - 2026-12-24

- `run` ends with a run record: the plugin version, the agents it started, their tokens and the fix rounds. It is in `verification.md` and in one line of the reply.
- `run` coordinates on Sonnet instead of the model of your session, which lowers the cost of a run. The agents keep their models. In a long conversation the change of model means that the conversation is read again once, so start a run in a new session.

## 1.0.0 - 2026-12-24

First version.

- Agents `specreator`, `implementation-planner`, `implementer` and `plan-verifier`.
- Skills `run`, `workflow-retro` and `spec-writing`.
- Hook that keeps `plan-verifier` read-only, apart from running tests.
- Depends on `engineering-paved-path`, `research-tools` and `architecture-reviewer`, each ^1.0.0.
