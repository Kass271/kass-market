import { Children, useEffect, useRef, useState } from 'react';
import { rich, t } from '../i18n/index.ts';
import { href, pagePath, projectInstall, settingsSnippet, SITE } from '../lib/format.ts';
import { useInBrowser, usePluginSet, writeSet } from '../lib/plugin-set.ts';
import Command from './Command.tsx';
import { RunsBadge } from './Tags.tsx';

interface Props { plugins: { name: string; description: string; runs: boolean }[]; market: string }
export default function PluginSet({ plugins, market }: Props) {
  const ready = useInBrowser();
  const known = (names: string[]) => names.filter((n) => plugins.some((p) => p.name === n));
  const own = known(usePluginSet());
  const [link, setLink] = useState<string[] | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const names = new URLSearchParams(location.search).get('plugins');
    if (names) setLink([...new Set(names.split(',').map((n) => n.trim()).filter(Boolean))]);
  }, []);

  const names = [...(link ? known(link) : own)].sort();
  const missing = link?.filter((n) => !names.includes(n)) ?? [];
  const same = link !== null && !missing.length && names.join() === [...own].sort().join();
  const change = (next: string[]) => { writeSet(next); heading.current?.focus(); };
  const adopt = () => { history.replaceState(null, '', location.pathname); setLink(null); change(names); };

  return (
    <>
      <header><h1 ref={heading} tabIndex={-1}>{link ? t('set.sharedTitle') : t('set.title')}</h1></header>
      {missing.length > 0 && <div className="message warn"><p>{Children.toArray(rich('set.missing', { plugins: <strong>{missing.join(', ')}</strong> }))}</p></div>}
      {ready && !names.length && (
        <div className="message"><h2>{t('set.emptyTitle')}</h2><p>{t('set.emptyText')}</p><a className="btn primary" href={href('/')}>{t('set.browse')}</a></div>
      )}
      {names.length > 0 && (
        <>
          {link && !same && (
            <div className="message"><p>{own.length ? t('set.replace', { count: own.length }) : t('set.adoptText')}</p><button className="btn primary" type="button" onClick={adopt}>{t('set.adopt')}</button></div>
          )}
          <section>
            <h2>{t('set.count', { count: names.length })}</h2>
            <ul className="rows">
              {names.map((name) => plugins.find((p) => p.name === name)!).map((p) => (
                <li className="set-row" key={p.name}>
                  <div><a href={href(pagePath(p.name))}>{p.name}</a><div className="tags">{p.runs && <RunsBadge />}<span className="quiet">{p.description}</span></div></div>
                  {!link && <button className="btn" type="button" aria-label={t('set.removePlugin', { plugin: p.name })} onClick={() => change(own.filter((n) => n !== p.name))}>{t('set.remove')}</button>}
                </li>
              ))}
            </ul>
          </section>
          <section><h2>{t('set.settingsTitle')}</h2><p>{Children.toArray(rich('set.settingsText', { file: <code>.claude/settings.json</code> }))}</p><Command block text={settingsSnippet(names, market)} /></section>
          <section><h2>{t('set.installTitle')}</h2><p>{t('set.installText')}</p><Command block text={projectInstall(names, market)} /></section>
          {!link && <section><h2>{t('set.share')}</h2><Command text={`${SITE}/set/?plugins=${names.join(',')}`} /><div><button className="btn" type="button" onClick={() => change([])}>{t('set.clear')}</button></div></section>}
        </>
      )}
    </>
  );
}
