import { useSyncExternalStore } from 'react';
import { t } from '../i18n/index.ts';

const listeners = new Set<() => void>();
const subscribe = (l: () => void) => { listeners.add(l); return () => void listeners.delete(l); };
const isLight = () => document.documentElement.dataset.scheme === 'light';

/** Dark unless the visitor chose light (FR-053). Base.astro applies the choice before first paint. */
export default function ThemeToggle() {
  const light = useSyncExternalStore(subscribe, isLight, () => false);
  const toggle = () => {
    if (light) delete document.documentElement.dataset.scheme;
    else document.documentElement.dataset.scheme = 'light';
    try {
      localStorage.setItem('km-theme', light ? 'dark' : 'light');
    } catch {
      // Storage is blocked: the choice lasts until the page is left.
    }
    listeners.forEach((l) => l());
  };
  return <button className="btn" id="theme" type="button" onClick={toggle}>{light ? t('site.darkTheme') : t('site.lightTheme')}</button>;
}
