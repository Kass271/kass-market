#!/usr/bin/env node
// Decides from recorded results whether a version of sdd-engineering may be released. Calls no model.
//   node scripts/quality-gate.mjs [<new version> <previous version>]
// Without versions it compares the version in plugin.json with the newest earlier one that was measured.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const SMOKE = ['run-needs-a-plan', 'run-to-hand-over'];
const MIN_RUNS = 3;

/** `cost` and `evaluation` are the files that benchmark-run.mjs and eval-run.mjs write. */
export function gate(next, previous) {
  const problems = [];
  const rate = ({ cost }) => cost.summary.successful / cost.summary.runs;
  const score = (v, name) => v.evaluation.cases.find((c) => c.name === name);
  for (const v of [next, previous]) if (v.cost.summary.runs < MIN_RUNS) problems.push(`${v.version}: only ${v.cost.summary.runs} benchmark runs, ${MIN_RUNS} needed`);
  for (const key of ['model', 'claudeCode']) if (next.cost[key] !== previous.cost[key]) problems.push(`the benchmarks differ in "${key}", so the costs cannot be compared`);
  if (next.cost.runs.some((r) => r.versions['sdd-engineering'] !== next.version)) problems.push(`a benchmark run did not use version ${next.version}`);
  if (rate(next) < rate(previous)) problems.push(`success rate fell from ${rate(previous)} to ${rate(next)}`);
  if (!next.cost.summary.costPerSuccessUsd || next.cost.summary.costPerSuccessUsd > previous.cost.summary.costPerSuccessUsd * 1.1) problems.push(`cost per success rose by more than 10%: $${previous.cost.summary.costPerSuccessUsd} to $${next.cost.summary.costPerSuccessUsd}`);
  if (next.evaluation.version !== next.version) problems.push(`the evaluation is of ${next.evaluation.version}`);
  for (const c of next.evaluation.cases) {
    if (c.runs < MIN_RUNS) problems.push(`${c.name}: only ${c.runs} runs`);
    if (c.score < 1) problems.push(`${c.name}: score ${c.score}, failed ${[...new Set(c.failed)].join(', ')}`);
  }
  for (const name of SMOKE) if (!score(next, name)) problems.push(`the smoke case ${name} was not run`);
  return problems;
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  const order = new Intl.Collator('en', { numeric: true }).compare;
  const measured = readdirSync(join(import.meta.dirname, '../benchmarks/run/results')).map((f) => f.replace('.json', '')).sort(order);
  const version = process.argv[2] ?? JSON.parse(readFileSync(join(import.meta.dirname, '../plugins/sdd-engineering/.claude-plugin/plugin.json'), 'utf8')).version;
  const before = process.argv[3] ?? measured.filter((v) => order(v, version) < 0).at(-1);
  if (!before) { console.error(`There is no earlier measured version than ${version}.`); process.exit(1); }
  const load = (v) => {
    const [cost, evaluation] = [`benchmarks/run/results/${v}.json`, `evals/results-history/${v}.json`].map((file) => {
      const path = join(import.meta.dirname, '..', file);
      if (!existsSync(path)) { console.error(`✘ ${file} is missing`); process.exit(1); }
      return JSON.parse(readFileSync(path, 'utf8'));
    });
    return { version: v, cost, evaluation };
  };
  const [next, previous] = [load(version), load(before)];
  const problems = gate(next, previous);
  for (const problem of problems) console.error(`✘ ${problem}`);
  if (problems.length) process.exit(1);
  const [a, b] = [previous, next].map((v) => v.cost.summary.costPerSuccessUsd);
  console.log(`✔ sdd-engineering ${version} may be released: ${next.cost.summary.successful} of ${next.cost.summary.runs} runs succeed, $${b.toFixed(2)} per success (${before}: $${a.toFixed(2)}), every evaluation case scores 1.`);
}
