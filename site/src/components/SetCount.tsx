import { t } from '../i18n/index.ts';
import { usePluginSet } from '../lib/plugin-set.ts';

export default function SetCount({ plugins }: { plugins: string[] }) {
  const count = usePluginSet().filter((p) => plugins.includes(p)).length;
  return <>{count > 0 && <span className="count" id="set-count">{count}<span className="sr"> {t('site.plugins')}</span></span>}</>;
}
