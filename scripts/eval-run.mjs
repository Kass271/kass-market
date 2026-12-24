#!/usr/bin/env node
// Evaluates sdd-engineering together with the plugins it depends on, at any version.
//   node scripts/eval-run.mjs <git ref | .> [smoke|new] [--runs 3] [--out file.json]
// "." means the files as they are now. The cases always come from evals/, so that one suite compares
// versions. It calls the model with your own Claude Code login and never publishes the report.
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const [ref, ...rest] = process.argv.slice(2);
if (!ref || ref.startsWith('-')) {
  console.error('Usage: node scripts/eval-run.mjs <git ref | .> [smoke|new] [--runs 3] [--out file.json]');
  process.exit(1);
}
const option = (name, fallback) => (rest.includes(name) ? rest[rest.indexOf(name) + 1] : fallback);
const tag = rest.find((a) => a === 'smoke' || a === 'new');

const work = mkdtempSync(join(tmpdir(), 'sdd-eval-'));
if (ref === '.') cpSync(join(ROOT, 'plugins'), join(work, 'plugins'), { recursive: true });
else execFileSync('tar', ['-x', '-C', work], { input: execFileSync('git', ['archive', ref, 'plugins'], { cwd: ROOT, maxBuffer: 1 << 28 }) });
cpSync(join(ROOT, 'evals'), join(work, 'evals'), { recursive: true, filter: (f) => !f.endsWith('/results') });
const { version } = JSON.parse(readFileSync(join(work, 'plugins/sdd-engineering/.claude-plugin/plugin.json'), 'utf8'));

const report = join(work, 'result.json');
const { status } = spawnSync('claude', ['plugin', 'eval', '.', '--scaffold', '--trust-plugin', '--no-publish', '--ablation', 'none', '--concurrency', '3', '--runs', option('--runs', '3'),
  '--model', 'claude-opus-5-6', '--judge-model', 'sonnet', '--max-cost-usd', '15', '--json', report, ...(tag ? ['--tag', tag] : []),
  '--allow-tools', 'Write', 'Edit', 'Bash(git *)', 'Bash(python3 *)', 'Bash(mkdir *)', 'Bash(grep *)', 'Bash(ls *)', 'Bash(cat *)'], { cwd: work, stdio: 'inherit' });

const result = JSON.parse(readFileSync(report, 'utf8'));
const summary = {
  version, ref, date: new Date().toISOString().slice(0, 10), claudeCode: result.claudeVersion, costUsd: +result.costUsd.toFixed(2),
  cases: result.cases.map((c) => ({ name: c.name, score: c.aggregates.score, runs: c.arms.with.length, failed: c.arms.with.flatMap((r) => [r.error, ...(r.graders ?? []).filter((g) => !g.passed).map((g) => g.name)]).filter(Boolean) })),
};
console.log(`\nsdd-engineering ${version}\n${JSON.stringify(summary, null, 2)}\nDetails: ${work}`);
if (option('--out')) writeFileSync(resolve(option('--out')), `${JSON.stringify(summary, null, 2)}\n`);
process.exit(status ?? 1);
