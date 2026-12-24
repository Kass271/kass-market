import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readEvents, summarise } from './benchmark-run.mjs';

test('the cost of failed runs is part of the cost per success', () => {
  const run = (success, costUsd) => ({ success, costUsd, seconds: 60 });
  assert.equal(summarise([run(true, 1), run(false, 2), run(true, 3)]).costPerSuccessUsd, 3);
  assert.equal(summarise([run(false, 2)]).costPerSuccessUsd, null);
});

test('versions, agents and the final total come from the session events', () => {
  const result = (total, text) => ({ type: 'result', total_cost_usd: total, duration_ms: 1000, result: text, modelUsage: {} });
  const read = readEvents([
    { type: 'system', subtype: 'init', plugins: [{ name: 'sdd-engineering', version: '1.1.0' }, { name: 'other', version: '9.0.0' }] },
    { type: 'assistant', message: { content: [{ type: 'tool_use', name: 'Agent', input: { subagent_type: 'sdd-engineering:implementer' } }] } },
    result(0.5, 'started'), result(0.9, 'done'),
  ].map((e) => JSON.stringify(e)).concat('not json'));
  assert.deepEqual(read.versions, { 'sdd-engineering': '1.1.0' });
  assert.deepEqual(read.agents, ['sdd-engineering:implementer']);
  assert.deepEqual([read.costUsd, read.seconds, read.finalMessage, read.error], [0.9, 2, 'done', null]);
  // A session that never finished is an error, not a cheap success.
  assert.equal(readEvents([]).error, 'no result');
});
