import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { parse } from 'yaml';
import { freshness, issueUrl, newsByDay, settingsSnippet } from '../../src/lib/format.ts';
import { renderMarkdown } from '../../src/lib/markdown.ts';
import type { Change } from '../../src/lib/types.ts';

test('AC-30: "New" lasts 30 days', () => {
  const item = { addedAt: '2026-12-01T12:00:00Z', updatedAt: '2026-12-01T12:00:00Z' };
  expect(freshness(item, new Date(2026, 11, 31, 12))).toBe('new');
  expect(freshness(item, new Date(2027, 0, 1, 12))).toBeNull();
  expect(freshness({ ...item, updatedAt: '2026-12-30T12:00:00Z' }, new Date(2027, 0, 1, 12))).toBe('updated');
});
test('FR-028: artifact text cannot add markup, scripts, remote images or unsafe links', () => {
  const html = renderMarkdown('# T\n\n<script>x</script> <img src=a onerror=b>\n\n[bad](javascript:alert(1)) [rel](../b.md#c) ![p](https://e.com/i.png)\n\n```html\n<b>\n```', 'plugins/k/skills/s/SKILL.md', 'abc');
  expect(html).not.toMatch(/<script|<img|href="javascript/i);
  expect(html).toContain('href="https://github.com/Kass271/kass-market/blob/abc/plugins/k/skills/b.md#c"');
  expect(html).toContain('<a href="https://e.com/i.png" rel="noopener">Image: p</a>');
  expect(html).toContain('<h3>T</h3>');
  expect(html).toContain('&lt;b&gt;');
});
test('the settings snippet matches spec §9.5', () => {
  expect(JSON.parse(settingsSnippet(['react-kit', 'db-kit'], 'kass-market'))).toEqual({
    extraKnownMarketplaces: { 'kass-market': { source: { source: 'github', repo: 'Kass271/kass-market' } } },
    enabledPlugins: { 'db-kit@kass-market': true, 'react-kit@kass-market': true },
  });
});
test('issue links keep special characters', () => {
  expect(new URL(issueUrl('a & b', 'c\n#d', 'problem')).searchParams.get('body')).toBe('c\n#d');
});
test('FR-043: at most 100 changes, newest first, grouped by day', () => {
  const changes = Array.from({ length: 120 }, (_, i): Change => ({ kind: 'added', id: `${i}`, type: 'skill', name: `${i}`, plugin: 'k', commit: 'c', from: null, to: null, date: new Date(Date.UTC(2026, 0, 1 + i)).toISOString() }));
  const days = newsByDay(changes);
  expect(days).toHaveLength(100);
  expect(days[0]![1][0]!.id).toBe('119');
});

const workflow = (name: string) => parse(readFileSync(`../.github/workflows/${name}.yml`, 'utf8'));
test('AC-20: only a passing change on main reaches the publish step', () => {
  const site = workflow('site');
  expect(Object.keys(site.on).sort()).toEqual(['pull_request', 'push', 'workflow_dispatch']);
  // No path filter: a skipped required check would block a pull request.
  expect(site.on.push).toEqual({ branches: ['main'] });
  expect(site.on.pull_request).toBeNull();
  // `needs` stops publishing after any failed check; the condition stops it for pull requests.
  expect(site.jobs.publish.needs).toEqual(['build', 'test']);
  expect(site.jobs.publish.if).toContain("github.ref == 'refs/heads/main'");
  expect(site.jobs.publish.if).toContain("github.event_name != 'pull_request'");
  expect(site.permissions).toEqual({ contents: 'read' });
  expect(JSON.stringify(site.jobs)).not.toContain('continue-on-error');
});
test('AC-36: the website and the plugins are checked separately, each under its own name', () => {
  const [site, plugins] = [workflow('site'), workflow('plugins')];
  expect(Object.values<{ name: string }>(site.jobs).map((j) => j.name)).toEqual(['Website build', 'Website tests', 'Publish website']);
  expect(Object.values<{ name: string }>(plugins.jobs).map((j) => j.name)).toEqual(['Plugin checks']);
  expect(site.jobs.build.needs ?? site.jobs.test.needs ?? plugins.jobs.check.needs).toBeUndefined();
  expect(JSON.stringify(site)).not.toMatch(/claude plugin|check-plugins/);
});
test('AC-37: runs on main wait for each other, and an older commit is not published', () => {
  const site = workflow('site');
  expect(site.concurrency).toEqual({ group: 'website-${{ github.ref }}', 'cancel-in-progress': "${{ github.event_name == 'pull_request' }}" });
  const [latest, ...later] = site.jobs.publish.steps;
  expect(later).toHaveLength(2);
  for (const step of later) expect(step.if).toBe(`steps.${latest.id}.outputs.yes`);
});
