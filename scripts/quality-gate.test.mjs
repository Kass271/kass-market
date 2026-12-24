import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gate } from './quality-gate.mjs';

const version = (v, { successful = 3, cost = 1, smoke = 1, model = 'm' } = {}) => ({
  version: v,
  cost: { model, claudeCode: 'c', summary: { runs: 3, successful, costPerSuccessUsd: cost }, runs: [{ versions: { 'sdd-engineering': v } }] },
  evaluation: { version: v, cases: [{ name: 'run-needs-a-plan', runs: 3, score: smoke, failed: [] }, { name: 'run-to-hand-over', runs: 3, score: 1, failed: [] }] },
});
const old = version('1.0.0');

test('an equally good and cheaper version passes', () => assert.deepEqual(gate(version('1.1.0', { cost: 0.7 }), old), []));

test('a cheaper version with worse results does not pass', () => {
  assert.match(gate(version('1.1.0', { cost: 0.1, successful: 2 }), old).join(), /success rate fell/);
  assert.match(gate(version('1.1.0', { cost: 0.1, smoke: 0.9 }), old).join(), /run-needs-a-plan: score 0\.9/);
});

test('a more expensive version, or results that cannot be compared, do not pass', () => {
  assert.match(gate(version('1.1.0', { cost: 1.2 }), old).join(), /rose by more than 10%/);
  assert.match(gate(version('1.1.0', { model: 'other' }), old).join(), /cannot be compared/);
  assert.match(gate({ ...version('1.0.0'), version: '1.1.0' }, old).join(), /did not use version 1\.1\.0/);
});
