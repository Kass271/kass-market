import { t } from '../i18n/index.ts';
import { freshness } from '../lib/format.ts';
import { useInBrowser } from '../lib/plugin-set.ts';

/** Depends on the visitor's date, so it appears only in the browser. */
export default function FreshTag({ addedAt, updatedAt }: { addedAt: string; updatedAt: string }) {
  const label = useInBrowser() ? freshness({ addedAt, updatedAt }, new Date()) : null;
  return label && <span className="fresh">{t(`artifact.${label}`)}</span>;
}
