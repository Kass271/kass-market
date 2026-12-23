import { usePluginSet } from '../lib/plugin-set.ts';

export default function SetCount({ plugins }: { plugins: string[] }) {
  const count = usePluginSet().filter((p) => plugins.includes(p)).length;
  return <>{count > 0 && <span className="count" id="set-count">{count}<span className="sr"> plugins</span></span>}</>;
}
