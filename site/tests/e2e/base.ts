import { test as base, expect } from '@playwright/test';

/** Every test also fails on a script error or a request to another host (NFR-004, NFR-009). */
export const test = base.extend<{ guard: void }>({
  guard: [async ({ page }, use) => {
    const problems: string[] = [];
    page.on('pageerror', (e) => problems.push(`script error: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) problems.push(`console: ${m.text()}`); });
    page.on('request', (r) => { if (!/^(http:\/\/localhost:439\d\/|data:|blob:)/.test(r.url())) problems.push(`other host: ${r.url()}`); });
    await use();
    expect(problems).toEqual([]);
  }, { auto: true }],
});
export { expect };
