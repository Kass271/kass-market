// V-8: every page type, at phone and desktop width, in both themes, in three browser engines.
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './base.ts';

const PAGES = {
  catalog: './', 'no results': './?q=zzzzqqq', plugin: './plugins/react-kit/', 'runs code': './plugins/db-kit/', external: './plugins/remote-kit/', skill: './plugins/react-kit/skill/react-testing/',
  hook: './plugins/db-kit/hook/PreToolUse/', set: './set/?plugins=db-kit,react-kit,gone', 'empty set': './set/', "what's new": './whats-new/', 'getting started': './getting-started/', missing: './nope/', 'empty catalog': 'http://localhost:4392/kass-market/',
};
for (const width of [360, 1280]) {
  for (const theme of ['dark', 'light']) {
    test(`${width} px, ${theme}`, async ({ page }) => {
      test.setTimeout(60_000);
      await page.setViewportSize({ width, height: 900 });
      await page.addInitScript((t) => localStorage.setItem('km-theme', t), theme);
      for (const [name, path] of Object.entries(PAGES)) {
        await page.goto(path);
        await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
        await page.evaluate(() => document.fonts.ready);
        expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${name}: sideways scrolling`).toBeLessThanOrEqual(0);
        const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
        expect.soft(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`), `${name}: accessibility`).toEqual([]);
      }
    });
  }
}
