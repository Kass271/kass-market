import { test as base, expect } from '@playwright/test';

/** Every test also fails on a script error or a request to another host (NFR-004, NFR-009). */
export const test = base.extend<{ guard: void }>({
  guard: [async ({ page }, use) => {
    const problems: string[] = [];
    page.on('pageerror', (e) => problems.push(`script error: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) problems.push(`console: ${m.text()}`); });
    page.on('request', (r) => { if (!/^(http:\/\/localhost:439\d\/|data:|blob:)/.test(r.url())) problems.push(`other host: ${r.url()}`); });
    // A page can be clicked before its scripts have started; tests begin when every part is ready.
    const goto = page.goto.bind(page);
    page.goto = async (...args) => {
      const response = await goto(...args);
      await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
      return response;
    };
    await use();
    expect(problems).toEqual([]);
  }, { auto: true }],
});
export { expect };
