import { BASE, GITHUB, LIMITS, ORIGIN, REPO } from '../config.ts';
import { DATE_LOCALE, t } from '../i18n/index.ts';
import type { Artifact, Change } from './types.ts';

export const SITE = `${ORIGIN}${BASE}`;
export const href = (path: string) => `${BASE}${path}`;
export const pagePath = (id: string) => `/plugins/${id}/`;

export const formatDate = (iso: string) => new Intl.DateTimeFormat(DATE_LOCALE, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso));
export const clip = (text: string, length: number = LIMITS.card) => (text.length > length ? `${text.slice(0, length - 1).trimEnd()}…` : text);

const day = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5;
/** FR-044, by the visitor's calendar. */
export function freshness(item: Pick<Artifact, 'addedAt' | 'updatedAt'>, now: Date): 'new' | 'updated' | null {
  const recent = (iso: string) => day(now) - day(new Date(iso)) <= LIMITS.freshDays;
  return recent(item.addedAt) ? 'new' : recent(item.updatedAt) ? 'updated' : null;
}

/** "Plugin", or for a component "Skill in react-kit". */
export const typeText = ({ type, plugin }: Pick<Artifact, 'type' | 'plugin'>) =>
  type === 'plugin' ? t('type.plugin') : t('artifact.typeInPlugin', { type: t(`type.${type}`), plugin });

export const addCommand = `/plugin marketplace add ${REPO}`;
export const installCommand = (plugin: string, market: string) => `/plugin install ${plugin}@${market}`;
export const projectInstall = (plugins: string[], market: string) => [...plugins].sort().map((p) => `claude plugin install ${p}@${market} --scope project`).join('\n');
/** Spec §9.5. */
export const settingsSnippet = (plugins: string[], market: string) =>
  JSON.stringify({
    extraKnownMarketplaces: { [market]: { source: { source: 'github', repo: REPO } } },
    enabledPlugins: Object.fromEntries([...plugins].sort().map((p) => [`${p}@${market}`, true])),
  }, null, 2);

export const issueUrl = (title: string, body: string, label: string) => `${GITHUB}/issues/new?${new URLSearchParams({ title, body, labels: label })}`;
export const requestUrl = (query: string) =>
  issueUrl(query ? t('issue.requestTitleQuery', { query }) : t('issue.requestTitle'), t('issue.requestBody', { query: query || t('issue.requestNoQuery') }), 'skill-request');

/** FR-043, newest first and grouped by day. */
export function newsByDay(changes: Change[]): [string, Change[]][] {
  const days = new Map<string, Change[]>();
  for (const change of [...changes].sort((a, b) => b.date.localeCompare(a.date)).slice(0, LIMITS.news)) {
    const key = formatDate(change.date);
    days.set(key, [...(days.get(key) ?? []), change]);
  }
  return [...days];
}

/** FR-041. */
export function related(item: Artifact, all: Artifact[]): { item: Artifact; reason: string }[] {
  const found = new Map<string, { item: Artifact; reason: string }>();
  const add = (other: Artifact, reason: string) => void (other.id !== item.id && !found.has(other.id) && found.set(other.id, { item: other, reason }));
  const uses = (a: Artifact) => all.filter((x) => x.type === 'skill' && a.skills.some((s) => s === `${x.plugin}:${x.name}` || (x.plugin === a.plugin && s === x.name)));
  for (const x of uses(item)) add(x, t('detail.uses'));
  for (const x of all) if (uses(x).includes(item)) add(x, t('detail.usedBy'));
  for (const x of all) {
    if (x.plugin === item.plugin || x.type !== item.type) continue;
    const topic = x.tags.find((t) => item.tags.includes(t)) ?? (x.category === item.category ? x.category : null);
    if (topic) add(x, t('detail.alsoAbout', { topic }));
  }
  return [...found.values()].slice(0, LIMITS.related);
}
