import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { doc, FIXTURE, TestMarket } from '../market.ts';

// Not `localhost`: on Linux the server and the test may choose different addresses for it.
const ADDRESS = 'http://127.0.0.1:4393/kass-market';
const page = async (path: string) => {
  const response = await fetch(ADDRESS + path);
  return { status: response.status, text: await response.text() };
};

test('the development server follows added, changed and removed artifacts without a restart', async () => {
  const base = mkdtempSync(join(tmpdir(), 'kass-dev-'));
  const repo = new TestMarket(join(base, 'market')).write(FIXTURE);
  repo.commit('2026-12-01T10:00:00Z');
  const server = spawn(process.execPath, ['node_modules/astro/bin/astro.mjs', 'dev', '--ignore-lock', '--host', '127.0.0.1', '--port', '4393'], {
    // Astro serves nothing when it believes that it runs inside Vitest.
    env: { ...process.env, VITEST: undefined, NODE_ENV: undefined, MARKET_ROOT: repo.root, CACHE_DIR: join(base, 'cache'), ASTRO_TELEMETRY_DISABLED: '1' }, stdio: 'ignore',
  });
  const wait = { timeout: 10_000, interval: 200 };
  const file = 'plugins/db-kit/skills/fresh/SKILL.md';
  const address = '/plugins/db-kit/skill/fresh/';
  try {
    await vi.waitFor(async () => expect((await page('/')).status).toBe(200), wait);
    expect((await page(address)).status).toBe(404);
    repo.write({ [file]: doc({ description: 'First text.' }) });
    await vi.waitFor(async () => expect((await page(address)).text).toContain('First text.'), wait);
    expect((await page('/')).text).toContain('First text.');
    repo.write({ [file]: doc({ description: 'Second text.' }) });
    await vi.waitFor(async () => expect((await page(address)).text).toContain('Second text.'), wait);
    repo.remove('plugins/db-kit/skills/fresh');
    await vi.waitFor(async () => expect((await page(address)).status).toBe(404), wait);
  } finally {
    server.kill();
    rmSync(base, { recursive: true, force: true });
  }
}, 40_000);
