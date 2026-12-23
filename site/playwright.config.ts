import { defineConfig, devices } from '@playwright/test';
import { SITES, siteEnv } from './tests/sites.ts';

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  use: { baseURL: 'http://localhost:4391/kass-market/' },
  // `npm run test:e2e` builds both sites first.
  webServer: SITES.map(({ kind, port }) => ({
    command: `npx astro preview --ignore-lock --port ${port}`, url: `http://localhost:${port}/kass-market/`, env: siteEnv(kind), reuseExistingServer: false, timeout: 30_000,
  })),
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], permissions: ['clipboard-read', 'clipboard-write'] } },
    { name: 'firefox', testMatch: 'pages.spec.ts', use: devices['Desktop Firefox'] },
    { name: 'webkit', testMatch: 'pages.spec.ts', use: devices['Desktop Safari'] },
  ],
});
