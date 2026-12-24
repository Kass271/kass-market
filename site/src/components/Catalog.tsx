import { useEffect, useMemo, useRef, useState } from 'react';
import { GITHUB, LIMITS } from '../config.ts';
import { t } from '../i18n/index.ts';
import { href, requestUrl } from '../lib/format.ts';
import { createSearch, parseQuery, type Synonyms } from '../lib/search.ts';
import { TYPES, type ArtifactType, type CardItem } from '../lib/types.ts';
import Card from './Card.tsx';
import { Icon } from './Tags.tsx';

const NONE = 'uncategorised';
const KEYS = ['type', 'category', 'plugin'] as const;
type Filters = Record<(typeof KEYS)[number], string[]>;
const NO_FILTERS: Filters = { type: [], category: [], plugin: [] };
const EXAMPLES = [t('search.example1'), t('search.example2'), t('search.example3')];
const value = (item: CardItem, key: (typeof KEYS)[number]) => (key === 'category' ? (item.category ?? NONE) : item[key]);

interface Props { items: CardItem[]; market: string; synonyms: Synonyms }
export default function Catalog({ items, market, synonyms }: Props) {
  const [query, setQuery] = useState('');
  const [on, setOn] = useState(NO_FILTERS);
  const [open, setOpen] = useState(false);
  const [started, setStarted] = useState(false);
  const [bodies, setBodies] = useState<Record<string, string> | null>(null);
  const [failed, setFailed] = useState(false);
  const field = useRef<HTMLInputElement>(null);

  const options = useMemo<Filters>(() => {
    const values = (key: (typeof KEYS)[number]) => [...new Set(items.map((i) => value(i, key)))];
    return {
      type: TYPES.filter((t) => items.some((i) => i.type === t)),
      category: values('category').sort((a, b) => Number(a === NONE) - Number(b === NONE) || a.localeCompare(b, 'en')),
      plugin: values('plugin').sort((a, b) => a.localeCompare(b, 'en')),
    };
  }, [items]);

  const load = async () => {
    setFailed(false);
    try {
      const response = await fetch(href('/search.json'));
      if (!response.ok) throw new Error(String(response.status));
      setBodies(await response.json());
    } catch {
      setFailed(true);
    }
  };

  // The generated page has no query, so the address is read after start-up (FR-015).
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    setQuery((params.get('q') ?? '').slice(0, LIMITS.query));
    setOn({
      type: params.getAll('type').filter((v) => options.type.includes(v)),
      category: params.getAll('category').filter((v) => options.category.includes(v)),
      plugin: params.getAll('plugin').filter((v) => options.plugin.includes(v)),
    });
    setStarted(true);
    void load();
    if (location.hash === '#q') field.current?.focus();
  }, [options]);
  useEffect(() => {
    if (!started) return;
    const params = new URLSearchParams();
    if (query) params.set('q', query);
    for (const key of KEYS) for (const v of on[key]) params.append(key, v);
    history.replaceState(history.state, '', `${location.pathname}${params.size ? `?${params}` : ''}`);
  }, [started, query, on]);

  const search = useMemo(() => bodies && createSearch(items.map((i) => ({ ...i, body: bodies[i.id] ?? '' })), synonyms), [bodies, items, synonyms]);
  const found = useMemo(() => {
    const byId = new Map(items.map((i) => [i.id, i]));
    return search ? search(query).map((id) => byId.get(id)!) : items;
  }, [search, query, items]);
  const shown = found.filter((i) => KEYS.every((key) => !on[key].length || on[key].includes(value(i, key))));
  const terms = useMemo(() => (search ? parseQuery(query).terms : []), [search, query]);

  const active = KEYS.reduce((n, key) => n + on[key].length, 0);
  const waiting = Boolean(query) && !search && !failed;
  const count = waiting ? t('search.preparing') : t('search.results', { count: shown.length });
  const toggle = (key: (typeof KEYS)[number], v: string) => setOn({ ...on, [key]: on[key].includes(v) ? on[key].filter((x) => x !== v) : [...on[key], v] });
  const reset = (next: Filters) => { setOn(next); field.current?.focus(); };
  const clear = active > 0 && <button className="btn" type="button" onClick={() => reset(NO_FILTERS)}>{t('filters.clear')}</button>;
  const request = (primary: boolean) => <a className={`btn${primary ? ' primary' : ''}`} href={requestUrl(query)} target="_blank" rel="noopener">{t('search.request')}</a>;
  const group = (key: (typeof KEYS)[number], title: string, label = (v: string) => v) => (
    <fieldset>
      <legend>{title}</legend>
      {options[key].map((v) => (
        <label key={v}>
          <input type="checkbox" name={key} value={v} checked={on[key].includes(v)} onChange={() => toggle(key, v)} />
          <span>{label(v)}</span><span aria-hidden="true">{items.filter((i) => value(i, key) === v).length}</span>
        </label>
      ))}
    </fieldset>
  );

  if (!items.length) {
    return (
      <div className="wrap page"><h1>{t('search.heading')}</h1>
        <div className="message"><h2>{t('empty.title')}</h2><p>{t('empty.text')}</p><a href={GITHUB}>{t('empty.repository')}</a></div>
      </div>
    );
  }
  return (
    <div className="wrap">
      <div className="search-area">
        <h1>{t('search.heading')}</h1>
        <form className="search" role="search" onSubmit={(e) => e.preventDefault()}>
          <Icon name="search" size={22} />
          <label className="sr" htmlFor="q">{t('search.label')}</label>
          <input ref={field} id="q" type="search" maxLength={LIMITS.query} autoComplete="off" placeholder={t('search.placeholder')} value={query} onChange={(e) => setQuery(e.target.value)} />
          {query && <button className="btn" type="button" onClick={() => { setQuery(''); field.current?.focus(); }}>{t('search.clear')}</button>}
        </form>
        <div className="examples"><span className="quiet">{t('search.try')}</span>{EXAMPLES.map((e) => <button key={e} type="button" onClick={() => setQuery(e)}>{e}</button>)}</div>
      </div>
      <div className="catalog">
        <button className="btn toggle-filters" type="button" aria-controls="filters" aria-expanded={open} onClick={() => setOpen(!open)}>{active ? t('filters.titleActive', { count: active }) : t('filters.title')}</button>
        <div className={`filters${open ? ' open' : ''}`} id="filters" role="group" aria-label={t('filters.title')}>
          {group('type', t('filters.type'), (v) => t(`types.${v as ArtifactType}`))}
          {group('category', t('filters.category'), (v) => (v === NONE ? t('filters.noCategory') : v))}
          {group('plugin', t('filters.plugin'))}
        </div>
        <div id="results">
          {failed && <div className="message warn"><p>{t('search.unavailable')}</p><button className="btn" type="button" onClick={() => void load()}>{t('search.retry')}</button></div>}
          {shown.length ? (
            <>
              <div className="status"><p>{count}</p><div className="actions">{clear}{request(false)}</div></div>
              <ul className="cards">{shown.map((item) => <Card key={item.id} item={item} body={bodies?.[item.id] ?? ''} market={market} terms={terms} synonyms={synonyms} />)}</ul>
            </>
          ) : (
            <div className="message">
              <h2>{query ? t('search.nothingMatchesQuery', { query }) : t('search.nothingMatches')}</h2><p>{t('search.nothingMatchesHelp')}</p>
              <div className="actions">{clear}{options.category.filter((c) => c !== NONE).map((c) => <button key={c} className="btn" type="button" onClick={() => { setQuery(''); reset({ ...NO_FILTERS, category: [c] }); }}>{c}</button>)}</div>
              <p>{t('search.missing')}</p>{request(true)}
            </div>
          )}
        </div>
      </div>
      <div className="sr" role="status" id="live">{started && (query || active > 0) ? (shown.length ? count : t('search.noResults')) : ''}</div>
    </div>
  );
}
