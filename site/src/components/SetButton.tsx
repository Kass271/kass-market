import { t } from '../i18n/index.ts';
import { usePluginSet, writeSet } from '../lib/plugin-set.ts';

export default function SetButton({ plugin }: { plugin: string }) {
  const set = usePluginSet();
  const inSet = set.includes(plugin);
  const label = inSet ? t('set.added') : t('set.add');
  return (
    <button className="btn" type="button" data-on={inSet || undefined} aria-label={`${label}: ${plugin}`} onClick={() => writeSet(inSet ? set.filter((p) => p !== plugin) : [...set, plugin])}>
      {label}
    </button>
  );
}
