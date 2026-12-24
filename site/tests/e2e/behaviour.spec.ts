import type { Page } from '@playwright/test';
import { expect, test } from './base.ts';

const names = (page: Page) => page.locator('.card h2');
const card = (page: Page, name: string) => page.locator('.card').filter({ has: page.getByRole('link', { name, exact: true }) });
/** Search text is loaded after the page. */
const open = async (page: Page, path = './') => {
  await Promise.all([page.waitForResponse('**/search.json'), page.goto(path)]);
};
const search = async (page: Page, text: string) => page.getByRole('searchbox').fill(text);

test('AC-1: all artifacts are shown, plugins first', async ({ page }) => {
  await open(page);
  await expect(names(page)).toHaveCount(10);
  expect((await names(page).allTextContents()).slice(0, 3)).toEqual(['db-kit', 'react-kit', 'remote-kit']);
  const testing = card(page, 'react-testing');
  await expect(testing).toContainText('Skill');
  await expect(testing).toContainText('Part of react-kit · frontend');
  expect((await testing.locator('p').first().textContent())!.length).toBeLessThanOrEqual(200);
});
test('AC-2, AC-17: typing searches main text, highlights it and treats HTML as text', async ({ page }) => {
  await open(page);
  await search(page, 'forms');
  await expect(card(page, 'react-forms').locator('.excerpt mark')).toHaveText('forms');
  await search(page, 'timestamptz');
  await expect(names(page)).toHaveText(['postgres-design']);
  await search(page, '<img src=x onerror=alert(1)>');
  await expect(page.locator('#results img')).toHaveCount(0);
  await expect(page.getByRole('searchbox')).toHaveValue('<img src=x onerror=alert(1)>');
});
test('AC-7: filters combine', async ({ page }) => {
  await open(page);
  for (const label of ['Skills', 'Agents', 'frontend']) await page.getByRole('checkbox', { name: label }).check();
  await expect(names(page)).toHaveText(['react-forms', 'react-testing', 'ui-reviewer']);
});
test('AC-8: the address restores the search, also after Back', async ({ page }) => {
  await open(page, './?q=react&type=skill&type=unknown');
  await expect(page.getByRole('searchbox')).toHaveValue('react');
  await expect(page.getByRole('checkbox', { name: 'Skills' })).toBeChecked();
  await expect(names(page)).toHaveText(['react-forms', 'react-testing']);
  await page.getByRole('link', { name: 'react-forms' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('react-forms');
  await page.goBack();
  await expect(page.getByRole('searchbox')).toHaveValue('react');
  await expect(names(page)).toHaveText(['react-forms', 'react-testing']);
});
test('AC-9, AC-32: no results offers a way on', async ({ page }) => {
  await open(page);
  await page.getByRole('checkbox', { name: 'backend' }).check();
  await search(page, 'terraform');
  await expect(page.getByRole('heading', { name: 'Nothing matches “terraform”' })).toBeVisible();
  const request = new URL((await page.getByRole('link', { name: 'Request a skill' }).getAttribute('href'))!);
  expect(request.pathname).toBe('/Kass271/kass-market/issues/new');
  expect(request.searchParams.get('body')).toContain('terraform');
  await expect(page.getByRole('button', { name: 'frontend' })).toBeVisible();
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.getByRole('checkbox', { name: 'backend' })).not.toBeChecked();
});
test('search data that cannot be loaded leaves the catalog usable', async ({ page }) => {
  await page.route('**/search.json', (r) => r.fulfill({ status: 500 }));
  await page.goto('./');
  await expect(page.getByText('Search is unavailable. You can still browse the catalog.')).toBeVisible();
  await expect(names(page)).toHaveCount(10);
  await page.unroute('**/search.json');
  await page.getByRole('button', { name: 'Try again' }).click();
  await search(page, 'timestamptz');
  await expect(names(page)).toHaveText(['postgres-design']);
});
test('AC-10, AC-11, AC-14, AC-15, AC-17: skill page', async ({ page }) => {
  await page.goto('./plugins/react-kit/skill/react-testing/');
  const main = page.getByRole('main');
  for (const text of ['/plugin marketplace add Kass271/kass-market', '/plugin install react-kit@fixture-market', '/react-kit:react-testing']) await expect(main.getByText(text, { exact: true })).toBeVisible();
  await expect(main).toContainText('comes with the whole react-kit plugin');
  await expect(main.getByRole('cell', { name: 'getByRole' })).toBeVisible();
  const commit = (await page.locator('.foot a').first().getAttribute('href'))!.split('/').pop()!;
  await expect(main.getByRole('link', { name: 'View source' })).toHaveAttribute('href', `https://github.com/Kass271/kass-market/tree/${commit}/plugins/react-kit/skills/react-testing`);
  await expect(main.getByRole('link', { name: 'Reference' })).toHaveAttribute('href', new RegExp(`/blob/${commit}/plugins/react-kit/skills/react-testing/references/queries.md$`));
  await expect(main.getByRole('link', { name: 'Image: diagram' })).toBeVisible();
  await expect(main.locator('img, .prose script')).toHaveCount(0);
  await expect(main.getByRole('link', { name: 'bad' })).toHaveCount(0);
  expect(await page.evaluate(() => 'hacked' in window)).toBe(false);
});
test('AC-15, AC-31, AC-28: plugin and agent details, quality and related', async ({ page }) => {
  await page.goto('./plugins/react-kit/');
  const main = page.getByRole('main');
  for (const text of ['1.3.0', 'Fixture Author', 'MIT', '0.92', '0.55', '12 test cases, 10 December 2026. For version 1.2.0', 'Not stated']) await expect(main).toContainText(text);
  await expect(page.locator('section', { hasText: "What's inside" }).getByRole('listitem')).toHaveCount(3);
  await page.goto('./plugins/react-kit/agent/ui-reviewer/');
  for (const text of ['Read, Grep, Glob', 'sonnet', 'react-testingUses']) await expect(main).toContainText(text);
  await page.goto('./plugins/react-kit/skill/react-testing/');
  await expect(main).toContainText('ui-reviewerUsed by');
  await page.goto('./plugins/react-kit/skill/react-forms/');
  await expect(main).not.toContainText('/react-kit:react-forms');
  await page.goto('./plugins/db-kit/');
  await expect(main).toContainText('No evaluation published');
});
test('AC-16: code that runs is marked and listed', async ({ page }) => {
  await open(page);
  await expect(page.locator('.card .runs')).toHaveCount(5);
  await expect(card(page, 'react-kit').locator('.runs')).toHaveCount(0);
  await page.goto('./plugins/db-kit/');
  const runs = page.locator('.runs-list');
  for (const text of ['Hook: PreToolUse, for Bash', 'check-sql.sh', 'MCP server: schema-browser', 'server.js']) await expect(runs).toContainText(text);
});
test('AC-12: copying, and a browser that refuses it', async ({ page }) => {
  await page.goto('./plugins/react-kit/');
  const install = page.locator('.install .command').nth(1);
  await install.getByRole('button').click();
  await expect(install.getByRole('button')).toHaveText('Copied');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('/plugin install react-kit@fixture-market');
  await page.waitForTimeout(2000);
  await expect(install.getByRole('button')).toHaveText('Copied', { timeout: 1 });
  await expect(install.getByRole('button')).toHaveText('Copy');
  await page.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('refused')); });
  await install.getByRole('button').click();
  await expect(install).toContainText('Press Ctrl/Cmd+C to copy');
  expect(await page.evaluate(() => String(getSelection()))).toBe('/plugin install react-kit@fixture-market');
});
test('AC-23: keyboard only', async ({ page }) => {
  await open(page);
  await page.keyboard.press('/');
  await page.keyboard.type('testing react');
  await expect(page.locator('#live')).toHaveText(/^\d+ results$/);
  const link = page.getByRole('link', { name: 'react-testing', exact: true });
  for (let i = 0; i < 40 && !(await link.evaluate((e) => e === document.activeElement)); i++) await page.keyboard.press('Tab');
  await expect(link).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('react-testing');
  const copy = page.getByRole('button', { name: 'Copy: /plugin install' });
  for (let i = 0; i < 40 && !(await copy.evaluate((e) => e === document.activeElement)); i++) await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Copied: /plugin install' })).toBeFocused();
});
test('AC-24: external plugin, unknown address and empty marketplace', async ({ page }) => {
  await page.goto('./plugins/remote-kit/');
  await expect(page.getByRole('main')).toContainText('Hosted in another repository');
  await expect(page.getByRole('main')).toContainText('not listed here');
  await expect(page.getByRole('heading', { name: 'Related' })).toHaveCount(0);
  await page.goto('./plugins/no-such-kit/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found');
  await page.getByRole('link', { name: 'Search the catalog' }).click();
  await expect(page.getByRole('searchbox')).toBeFocused();
  await page.goto('http://localhost:4392/kass-market/');
  await expect(page.getByText('No plugins published yet')).toBeVisible();
});
test('AC-25, AC-26, AC-27: plugin set', async ({ page, context }) => {
  await open(page);
  await card(page, 'react-kit').getByRole('button', { name: 'Add to set' }).click();
  await page.goto('./plugins/db-kit/command/migrate/');
  await page.getByRole('button', { name: 'Add to set: db-kit' }).click();
  await expect(page.locator('#set-count')).toHaveText('2 plugins');
  await page.reload();
  await expect(page.locator('#set-count')).toHaveText('2 plugins');
  await page.getByRole('link', { name: /My set/ }).click();
  const code = page.locator('.command code');
  expect(JSON.parse((await code.first().textContent())!).enabledPlugins).toEqual({ 'db-kit@fixture-market': true, 'react-kit@fixture-market': true });
  await expect(code.nth(1)).toContainText('claude plugin install react-kit@fixture-market --scope project');
  await expect(page.getByRole('main')).toContainText('The settings alone do not install anything');
  await expect(page.locator('.set-row .runs')).toHaveCount(1);
  const shared = new URL((await code.nth(2).textContent())!);
  await page.getByRole('button', { name: 'Remove react-kit' }).click();
  await expect(page.locator('#set-count')).toHaveText('1 plugins');

  await page.goto('./set/?plugins=react-kit,gone-kit');
  await expect(page.getByText('Not in this marketplace: gone-kit')).toBeVisible();
  await expect(page.locator('.set-row')).toHaveText(/react-kit/);
  expect(await page.evaluate(() => sessionStorage.getItem('km-set'))).toBe('["db-kit"]');
  await page.getByRole('button', { name: 'Use this set' }).click();
  expect(await page.evaluate(() => sessionStorage.getItem('km-set'))).toBe('["react-kit"]');
  const other = await context.newPage();
  await other.goto(`./set/${shared.search}`);
  await expect(other.locator('.set-row')).toHaveCount(2);
});
test('AC-32: a problem report names the artifact', async ({ page }) => {
  await page.goto('./plugins/db-kit/command/migrate/');
  const body = new URL((await page.getByRole('link', { name: 'Report a problem' }).getAttribute('href'))!).searchParams.get('body')!;
  for (const text of ['migrate', 'db-kit 2.0.1', '/plugins/db-kit/command/migrate/', 'Commit: ']) expect(body).toContain(text);
});
test('AC-33: catalog.json lists every artifact and never a credential', async ({ request }) => {
  const text = await (await request.get('./catalog.json')).text();
  const catalog = JSON.parse(text);
  expect(catalog).toMatchObject({ schemaVersion: 1, marketplace: { name: 'fixture-market', repository: 'Kass271/kass-market' } });
  expect(catalog.artifacts).toHaveLength(10);
  for (const a of catalog.artifacts) {
    expect(Object.keys(a)).toEqual(['type', 'name', 'plugin', 'description', 'category', 'tags', 'version', 'license', 'origin', 'dependencies', 'runsCode', 'url', 'sourceUrl', 'updatedAt']);
    expect((await request.get(new URL(a.url).pathname)).status()).toBe(200);
  }
  expect(text).not.toContain('fixture-credential');
});
test('AC-34: dark first, and the light choice is kept', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('./');
  const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(await background()).toBe('rgb(26, 20, 22)');
  await page.getByRole('button', { name: 'Light theme' }).click();
  await page.goto('./whats-new/');
  expect(await background()).toBe('rgb(255, 255, 255)');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Dark theme' })).toBeVisible();
});
test('AC-13, AC-21, AC-29: getting started, build details and changes', async ({ page }) => {
  await page.goto('./getting-started/');
  for (const name of ['Add the marketplace', 'Install a plugin', 'Update', 'Turn on auto-update', 'Remove a plugin']) await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
  await page.goto('./whats-new/');
  await expect(page.getByRole('heading', { name: '20 December 2026' })).toBeVisible();
  await expect(page.locator('.rows li')).toHaveCount(10);
  await expect(page.locator('.foot')).toContainText(/Built from [0-9a-f]{7} on 20 December 2026/);
});
test('without JavaScript the cards, pages and commands are readable', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('http://localhost:4391/kass-market/');
  await expect(names(page)).toHaveCount(10);
  await page.goto('http://localhost:4391/kass-market/plugins/db-kit/');
  await expect(page.getByText('/plugin install db-kit@fixture-market')).toBeVisible();
  await context.close();
});

test('a plugin page links to the plugins it depends on, and back', async ({ page }) => {
  await page.goto('./plugins/db-kit/');
  const needs = page.locator('section', { has: page.getByRole('heading', { name: 'Depends on' }) });
  await expect(needs.getByRole('listitem')).toHaveCount(3);
  await expect(needs).toContainText('From the marketplace other-market');
  await needs.getByRole('link', { name: 'react-kit' }).click();
  await page.locator('section', { has: page.getByRole('heading', { name: 'Needed by' }) }).getByRole('link', { name: 'db-kit' }).click();
  await expect(page).toHaveURL(/plugins\/db-kit\/$/);
});
