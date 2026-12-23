import { usePluginSet, writeSet } from '../lib/plugin-set.ts';

export default function SetButton({ plugin }: { plugin: string }) {
  const set = usePluginSet();
  const inSet = set.includes(plugin);
  return (
    <button className="btn" type="button" data-on={inSet || undefined} aria-label={`${inSet ? 'In my set' : 'Add to set'}: ${plugin}`} onClick={() => writeSet(inSet ? set.filter((p) => p !== plugin) : [...set, plugin])}>
      {inSet ? 'In my set' : 'Add to set'}
    </button>
  );
}
