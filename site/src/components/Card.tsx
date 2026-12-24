import { t } from '../i18n/index.ts';
import { clip, href, installCommand, pagePath } from '../lib/format.ts';
import { matches, type Synonyms } from '../lib/search.ts';
import type { CardItem } from '../lib/types.ts';
import Command, { useCopy } from './Command.tsx';
import FreshTag from './FreshTag.tsx';
import SetButton from './SetButton.tsx';
import { RunsBadge, TypeTag } from './Tags.tsx';

interface Match { terms: string[]; synonyms: Synonyms }
const Highlight = ({ text, terms, synonyms }: Match & { text: string }) => {
  if (!terms.length) return text;
  return text.split(/([\p{L}\p{N}]+)/u).map((part, i) => (i % 2 && matches(part, terms, synonyms) ? <mark key={i}>{part}</mark> : part));
};
function excerpt(body: string, { terms, synonyms }: Match): string | null {
  const list = body.split(' ');
  const at = list.findIndex((w) => matches(w, terms, synonyms));
  if (at < 0) return null;
  const from = Math.max(0, at - 8);
  return `${from ? '… ' : ''}${list.slice(from, at + 14).join(' ')}${at + 14 < list.length ? ' …' : ''}`;
}

export default function Card({ item, body, market, ...match }: Match & { item: CardItem; body: string; market: string }) {
  const { state, copy } = useCopy();
  const component = item.type !== 'plugin';
  const description = clip(item.description);
  const found = match.terms.length ? excerpt(body, match) : null;
  const install = installCommand(item.plugin, market);
  const label = state === 'copied' ? t('copy.copied') : component ? t('copy.pluginInstall') : t('copy.install');
  const where = [component && t('artifact.partOf', { plugin: item.plugin }), item.external && t('artifact.external'), item.category].filter(Boolean).join(' · ');
  return (
    <li className="card">
      <div className="tags"><TypeTag type={item.type} />{item.runs && <RunsBadge />}<FreshTag addedAt={item.addedAt} updatedAt={item.updatedAt} /></div>
      <h2><a href={href(pagePath(item.id))}><Highlight text={item.name} {...match} /></a></h2>
      <p><Highlight text={description} {...match} /></p>
      {found && <p className="excerpt"><Highlight text={found} {...match} /></p>}
      {where && <p className="quiet">{where}</p>}
      {state === 'refused' && <Command text={install} refused />}
      <div className="actions">
        <button className="btn" type="button" onClick={() => copy(install)} aria-label={`${label}: ${item.plugin}`}>{label}</button>
        {!component && <SetButton plugin={item.plugin} />}
      </div>
      <span className="sr" role="status">{state === 'copied' ? t('copy.copied') : ''}</span>
    </li>
  );
}
