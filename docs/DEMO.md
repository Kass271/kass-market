# Demo script

**[Watch the recorded demo](media/kass-market-demo.mp4)** (6 minutes, captions, no sound). The commands and
their output are real; the terminal picture is drawn from the recorded output, waiting time is cut and folder
paths are shortened. The steps below repeat it by hand.

About 8 minutes. Times are a guide. Everything runs against the public repository.

**Before recording**

- Make a new folder without any connection to another project, and trust it in Claude Code:
  `mkdir ~/kass-demo && cd ~/kass-demo && git init`
- Copy the example project and its approved plan, from a clone of this repository:
  `cp -R <clone>/benchmarks/run/project/. . && git add -A && git commit -m start`
  `mkdir -p .sdd/low-stock-list && cp <clone>/benchmarks/run/plan.md .sdd/low-stock-list/`
- Point `stable` at 1.0.0 and check it: `node scripts/stable-channel.mjs sdd-engineering--v1.0.0`
- Close windows that show private data. Never show a token.

| Time | Show | Do |
|---|---|---|
| 0:00 | **The repository** | GitHub: `marketplace.json`, `plugins/`, the tags, a passed pull request with its separate checks |
| 1:00 | **The catalog** | https://kass271.github.io/kass-market/: search "review a change", open `sdd-engineering`, point at the version, the dependencies and "Runs code" |
| 2:00 | **Install 1.0.0** | `claude plugin marketplace add Kass271/kass-market#stable --scope project`<br>`claude plugin install sdd-engineering@kass-market --scope project`<br>`claude plugin list --json`: 1.0.0, three dependencies, no errors |
| 3:00 | **A verified workflow** | In `claude`: `/sdd-engineering:run low-stock-list .sdd/low-stock-list/plan.md` (the path counts as approval of the plan). It takes about 3 minutes: cut the waiting. Show `verification.md`, then `python3 -m unittest discover -s tests` |
| 4:30 | **Update to 1.1.0** | In the clone: `node scripts/stable-channel.mjs sdd-engineering--v1.1.0` and the push command it prints<br>In the demo folder: `claude plugin marketplace update kass-market`<br>`claude plugin update sdd-engineering@kass-market --scope project`: "updated from 1.0.0 to 1.1.0" |
| 5:30 | **The new behaviour** | `git checkout . && git clean -fd stock tests && rm -r .sdd/low-stock-list`, copy the plan again as above, start `claude` again, repeat the run, cut the waiting. Show the line `sdd-engineering 1.1.0 · 3 agents · …` and `## Run record` |
| 6:30 | **Cost and gate** | `docs/COST-BASELINE.md`: $0.97 to $0.68. `node scripts/quality-gate.mjs` |
| 7:00 | **Roll back** | `node scripts/stable-channel.mjs sdd-engineering--v1.0.0` and the push command<br>The two update commands again: "updated from 1.1.0 to 1.0.0"<br>`claude plugin list --json`: 1.0.0 |
| 7:40 | **Still works** | The recorded smoke evaluation after the rollback, in [LESSON-07-EVIDENCE.md](LESSON-07-EVIDENCE.md) |

**Automatic updates** need up to ten minutes after the first message of a session, so the video uses the
manual commands. Show the setting instead: `"autoUpdate": true` below the marketplace in `.claude/settings.json`.

**After recording**, decide where `stable` should stay. It is on 1.0.0 now, because the rollback was the last step.
