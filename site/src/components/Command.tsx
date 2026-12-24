import { useEffect, useRef, useState } from 'react';
import { t } from '../i18n/index.ts';
import { clip } from '../lib/format.ts';

export function useCopy() {
  const [state, setState] = useState<'idle' | 'copied' | 'refused'>('idle');
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async (text: string) => {
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(text);
      setState('copied');
      timer.current = window.setTimeout(() => setState('idle'), 2500);
    } catch {
      setState('refused');
    }
  };
  return { state, copy };
}

interface Props { text: string; label?: string; block?: boolean; refused?: boolean }
export default function Command({ text, label, block = false, refused = false }: Props) {
  const code = useRef<HTMLElement>(null);
  const { state, copy } = useCopy();
  const button = state === 'copied' ? t('copy.copied') : t('copy.copy');
  const manual = refused || state === 'refused';
  useEffect(() => {
    if (manual && code.current) getSelection()?.selectAllChildren(code.current);
  }, [manual]);
  return (
    <div className={`command${block ? ' block' : ''}`}>
      {label && <p className="quiet">{label}</p>}
      <div className="command-box">
        <pre tabIndex={0}><code ref={code}>{text}</code></pre>
        <button className="btn" type="button" onClick={() => copy(text)} aria-label={`${button}: ${clip(text.split('\n')[0]!, 80)}`}>{button}</button>
      </div>
      <div role="status">
        {state === 'copied' && <span className="sr">{t('copy.copied')}</span>}
        {manual && <p className="copy-note">{t('copy.manual')}</p>}
      </div>
    </div>
  );
}
