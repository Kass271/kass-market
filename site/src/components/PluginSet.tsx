import { useEffect, useRef, useState } from 'react';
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
      <header><h1 ref={heading} tabIndex={-1}>{link ? 'A shared plugin set' : 'My plugin set'}</h1></header>
      {missing.length > 0 && <div className="message warn"><p>Not in this marketplace: <strong>{missing.join(', ')}</strong></p></div>}
      {ready && !names.length && (
        <div className="message"><h2>Your set is empty</h2><p>Add plugins from the catalog to get one configuration for your whole team.</p><a className="btn primary" href={href('/')}>Browse the catalog</a></div>
      )}
      {names.length > 0 && (
        <>
          {link && !same && (
            <div className="message"><p>{own.length ? `You already have a set of ${own.length}. Using this one replaces it.` : 'Use this set to change it or share it again.'}</p><button className="btn primary" type="button" onClick={adopt}>Use this set</button></div>
          )}
          <section>
            <h2>{names.length} {names.length === 1 ? 'plugin' : 'plugins'}</h2>
            <ul className="rows">
              {names.map((name) => plugins.find((p) => p.name === name)!).map((p) => (
                <li className="set-row" key={p.name}>
                  <div><a href={href(pagePath(p.name))}>{p.name}</a><div className="tags">{p.runs && <RunsBadge />}<span className="quiet">{p.description}</span></div></div>
                  {!link && <button className="btn" type="button" aria-label={`Remove ${p.name}`} onClick={() => change(own.filter((n) => n !== p.name))}>Remove</button>}
                </li>
              ))}
            </ul>
          </section>
          <section><h2>1. Add the settings to your project</h2><p>Merge this into <code>.claude/settings.json</code> and commit it. Do not replace the file, or you lose the settings already in it.</p><Command block text={settingsSnippet(names, market)} /></section>
          <section><h2>2. Each person installs the plugins</h2><p>The settings alone do not install anything. After trusting the project folder in Claude Code, each person runs this in a terminal:</p><Command block text={projectInstall(names, market)} /></section>
          {!link && <section><h2>Share this set</h2><Command text={`${SITE}/set/?plugins=${names.join(',')}`} /><div><button className="btn" type="button" onClick={() => change([])}>Clear set</button></div></section>}
        </>
      )}
    </>
  );
}
