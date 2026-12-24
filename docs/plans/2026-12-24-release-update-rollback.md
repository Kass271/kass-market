# Plan: release, update, cost and rollback

Takes the marketplace from an open pull request to a demonstrated 1.0.0 → 1.1.0 → 1.0.0 cycle.
Each phase starts only after the owner approves it, and ends with evidence for its "Done when" line.

| Phase | Result | Needs from the owner | Status |
|---|---|---|---|
| 1. Publish | Plugins on `main`, catalog online | Merge decision, repository settings | merged; the site waits for the repository settings |
| 2. Release 1.0.0 | Tags, `stable` channel, clean installation from GitHub | Approval to push tags and a branch | done |
| 3. Second project | Plugins installed in DevDigest | Approval for a pull request there | installed on a pushed branch; pull request not opened yet |
| 4. Baseline | Evaluation and cost of 1.0.0 | Approval of the cost | done |
| 5. Release 1.1.0 | New behaviour, optimization, update observed | Approval of the behaviour, cost, merge and release | done |
| 6. Rollback | `stable` back on a working 1.0.0 | Approval to move the channel | done |
| 7. Hand-over | Video and acceptance check | Recording the video | script ready; video, site and public repository are open |

Pull requests: #1 (phase 1) and one for 1.1.0 (phase 5) here, and one in DevDigest (phase 3).

## Phase 1: Publish

1. Check the whole git history for credentials and personal data, because the repository becomes public.
2. Confirm that the checks of pull request #1 pass, then merge it.
3. Owner: make the repository public; **Settings → Pages → Source: GitHub Actions**; run the **Website** workflow.
4. Owner: make the three checks required in **Settings → Rules**.
5. Verify the live site: it opens, and `catalog.json` shows the merged commit and four plugins at 1.0.0.

**Done when** https://kass271.github.io/kass-market/ shows the current plugins, published by the workflow.

## Phase 2: Release 1.0.0 and the stable channel

1. Without publishing anything, rehearse 1.0.0 → 1.1.0 → 1.0.0 with a throwaway marketplace. This shows
   whether an update also goes **down** to a lower version. The rollback in phase 6 depends on it.
2. Tag the four plugins, dependencies first, with `scripts/plugin-release.mjs`.
3. Create the branch `stable` at the released commit and document how it is moved and restored.
4. In a clean configuration and a project without DevDigest files, install `sdd-engineering` from GitHub.
5. Check `claude plugin list --json` for errors and run one small workflow.

**Done when** version 1.0.0 and its three dependencies are active from GitHub without errors.

## Phase 3: Install in DevDigest

1. On a new branch, add the marketplace (`ref: stable`) and the plugins to `.claude/settings.json`.
2. Show the installed versions and explain how to turn on automatic updates.
3. Confirm with trace data that the plugin's agents run, and not DevDigest's own agents with the same names.
4. Open the pull request.

**Done when** the pull request exists and a trace names the active plugin version.

## Phase 4: Evaluation and cost baseline

1. Write a smoke evaluation that 1.0.0 passes, and the evaluation for the 1.1.0 behaviour, which 1.0.0 fails.
2. Define a successful workflow: tests pass, plan-verifier has no open gap, nothing outside the scope changed.
3. Run the same task three times on 1.0.0. Record cost, tokens, time and success of each run.

**Done when** `docs/COST-BASELINE.md` holds the cost per successful workflow and the quality gate.

## Phase 5: Release 1.1.0

1. Add the approved new behaviour to `run`, and one optimization chosen from the baseline data.
2. Run both evaluations and three workflows. The gate: no lower success rate and no lower smoke score.
3. Open the pull request; after the merge, release 1.1.0 and check the catalog.
4. Move `stable` to 1.1.0 and observe the update in DevDigest, automatic and manual.

**Done when** 1.1.0 passes its evaluation, the cost before and after is recorded, and a trace shows 1.1.0.

## Phase 6: Rollback rehearsal

1. Restore `stable` to the verified 1.0.0 content with a new commit, without rewriting history.
2. Update DevDigest and confirm 1.0.0 in the plugin list and in a trace.
3. Run the smoke evaluation again and write the procedure into `docs/releasing.md`.

**Done when** 1.0.0 is active again and the smoke evaluation passes.

## Phase 7: Hand-over

1. Prepare the video script with exact commands; the owner records it.
2. Check every acceptance criterion against its evidence and collect the links.

## Risks

| Risk | Handling |
|---|---|
| Updates may not go down to a lower version | Tested first in phase 2; otherwise the rollback procedure needs a reinstall step |
| Automatic updates start up to 10 minutes after the first message | Observe once; use the manual update in the video |
| Cost varies between runs | Three runs each; report every run, not only the average |
| The optimization changes quality | The gate in phase 5 blocks the release |
| Evaluation reports are published online by default | Always run evaluations with `--no-publish` |
