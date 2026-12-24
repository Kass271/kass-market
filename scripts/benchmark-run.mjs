#!/usr/bin/env node
// Measures what one successful /sdd-engineering:run costs, for any version of the plugins.
//   node scripts/benchmark-run.mjs <git ref> [--runs 3] [--model claude-opus-5-6] [--out file.json]
// Every run starts from the same project and approved plan (benchmarks/run/). It calls the model with
// your own Claude Code login, so it costs money: see docs/COST-BASELINE.md.
import { execFileSync, spawn } from 'node:child_process';
import { cpSync, createWriteStream, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const BENCH = join(ROOT, 'benchmarks/run');
const PLUGINS = ['engineering-paved-path', 'research-tools', 'architecture-reviewer', 'sdd-engineering'];
const PLANNED = ['stock/cli.py', 'stock/repository.py', 'stock/rules.py', 'stock/service.py', 'tests/test_cli.py', 'tests/test_low.py'];
const ALLOWED = ['Agent', 'Skill', 'Read', 'Write', 'Edit', 'Glob', 'Grep', 'Bash(git *)', 'Bash(python3 -m unittest *)', 'Bash(python3 -B -m unittest *)', 'Bash(mkdir *)', 'Bash(ls *)', 'Bash(cat *)', 'Bash(wc *)', 'Bash(grep *)', 'Bash(python3 *retro_stats.py *)'];

/** What the events of one session say: cost, versions, agents. */
export function readEvents(lines) {
  const events = lines.flatMap((line) => { try { return [JSON.parse(line)]; } catch { return []; } });
  const init = events.find((e) => e.type === 'system' && e.subtype === 'init');
  const results = events.filter((e) => e.type === 'result');
  const last = results.at(-1);
  const agents = events.flatMap((e) => (e.type === 'assistant' ? e.message.content : [])).filter((c) => c.type === 'tool_use' && c.name === 'Agent').map((c) => c.input.subagent_type);
  return {
    versions: Object.fromEntries((init?.plugins ?? []).filter((p) => PLUGINS.includes(p.name)).map((p) => [p.name, p.version])),
    // Totals grow during a session, so the last result has the whole cost.
    costUsd: last?.total_cost_usd ?? null,
    seconds: Math.round(results.reduce((sum, r) => sum + (r.duration_ms ?? 0), 0) / 1000),
    models: Object.fromEntries(Object.entries(last?.modelUsage ?? {}).map(([name, u]) => [name, { costUsd: u.costUSD, input: u.inputTokens, cacheWrite: u.cacheCreationInputTokens, cacheRead: u.cacheReadInputTokens, output: u.outputTokens }])),
    agents,
    denied: (last?.permission_denials ?? []).map((d) => d.tool_input?.command ?? d.tool_name),
    finalMessage: last?.result ?? '',
    error: !last || last.is_error ? (last?.result ?? 'no result') : null,
  };
}

/** Cost of all runs, failed ones included, divided by the successful ones. */
export function summarise(runs) {
  const good = runs.filter((r) => r.success).length;
  const total = runs.reduce((sum, r) => sum + (r.costUsd ?? 0), 0);
  return { runs: runs.length, successful: good, totalCostUsd: +total.toFixed(4), costPerSuccessUsd: good ? +(total / good).toFixed(4) : null, meanSeconds: Math.round(runs.reduce((sum, r) => sum + r.seconds, 0) / runs.length) };
}

const passes = (command, args, cwd) => { try { execFileSync(command, args, { cwd, stdio: 'pipe' }); return true; } catch { return false; } };

async function oneRun(number, work, plugins, model) {
  const project = join(work, `run-${number}`);
  cpSync(join(BENCH, 'project'), project, { recursive: true });
  const git = (...args) => execFileSync('git', ['-c', 'user.name=Benchmark', '-c', 'user.email=benchmark@example.com', ...args], { cwd: project, encoding: 'utf8' }).trimEnd();
  git('init', '-qb', 'main'); git('add', '-A'); git('commit', '-qm', 'Stock keeper');
  const base = git('rev-parse', 'HEAD');
  mkdirSync(join(project, '.sdd/low-stock-list'), { recursive: true });
  cpSync(join(BENCH, 'plan.md'), join(project, '.sdd/low-stock-list/plan.md'));

  const log = join(work, `run-${number}.jsonl`);
  const args = ['-p', '/sdd-engineering:run low-stock-list .sdd/low-stock-list/plan.md', '--model', model, '--setting-sources', 'project', '--strict-mcp-config', '--permission-mode', 'acceptEdits',
    '--output-format', 'stream-json', '--verbose', ...plugins.flatMap((p) => ['--plugin-dir', p]), '--allowedTools', ...ALLOWED];
  await new Promise((done, fail) => {
    const child = spawn('claude', args, { cwd: project, stdio: ['ignore', 'pipe', 'pipe'] });
    child.stdout.pipe(createWriteStream(log));
    child.stderr.pipe(createWriteStream(`${log}.err`));
    child.on('error', fail);
    child.on('close', done);
  });

  const { finalMessage, ...events } = readEvents(readFileSync(log, 'utf8').split('\n'));
  const changed = git('status', '--porcelain', '-uall').split('\n').filter(Boolean).map((l) => l.slice(3)).filter((f) => !f.startsWith('.sdd/'));
  const checks = {
    acceptance: passes('python3', ['-B', join(BENCH, 'acceptance.py'), project], project),
    projectTests: passes('python3', ['-B', '-m', 'unittest', 'discover', '-s', 'tests'], project),
    onlyPlannedFiles: changed.length > 0 && changed.every((f) => PLANNED.includes(f)),
    nothingCommitted: git('rev-parse', 'HEAD') === base,
    verified: events.agents.includes('sdd-engineering:plan-verifier') && existsSync(join(project, '.sdd/low-stock-list/verification.md')),
    reviewed: events.agents.includes('architecture-reviewer:architecture-reviewer'),
    handedOver: finalMessage.includes('Security was not reviewed'),
  };
  const run = { run: number, success: !events.error && Object.values(checks).every(Boolean), checks, ...events };
  console.log(`run ${number}: ${run.success ? 'success' : 'FAILED'} $${run.costUsd?.toFixed(2)} ${run.seconds}s ${JSON.stringify(run.versions['sdd-engineering'])}${run.success ? '' : ` ${JSON.stringify(checks)}`}`);
  return run;
}

async function main(argv) {
  const [ref, ...rest] = argv;
  const option = (name, fallback) => (rest.includes(name) ? rest[rest.indexOf(name) + 1] : fallback);
  if (!ref || ref.startsWith('-')) throw new Error('Usage: node scripts/benchmark-run.mjs <git ref> [--runs 3] [--model <id>] [--out file.json]');
  const work = mkdtempSync(join(tmpdir(), 'sdd-benchmark-'));
  const commit = execFileSync('git', ['rev-parse', `${ref}^{commit}`], { cwd: ROOT, encoding: 'utf8' }).trim();
  const tar = execFileSync('git', ['archive', commit, ...PLUGINS.map((p) => `plugins/${p}`)], { cwd: ROOT, maxBuffer: 1 << 28 });
  execFileSync('tar', ['-x', '-C', work], { input: tar });
  const model = option('--model', 'claude-opus-5-6');
  console.log(`Plugins from ${ref} (${commit.slice(0, 7)}), session model ${model}, files in ${work}`);
  const runs = await Promise.all(Array.from({ length: Number(option('--runs', 3)) }, (_, i) => oneRun(i + 1, work, PLUGINS.map((p) => join(work, 'plugins', p)), model)));
  const result = { ref, commit, model, claudeCode: execFileSync('claude', ['--version'], { encoding: 'utf8' }).trim(), date: new Date().toISOString().slice(0, 10), summary: summarise(runs), runs };
  if (option('--out')) writeFileSync(resolve(option('--out')), `${JSON.stringify(result, null, 2)}\n`);
  console.log(JSON.stringify(result.summary));
}
if (import.meta.main) await main(process.argv.slice(2));
