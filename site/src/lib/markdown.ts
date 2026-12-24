// Artifact text is written by plugin authors, so it is untrusted: HTML is shown as text, nothing is
// loaded from other hosts, and unsafe link schemes are dropped by markdown-it (FR-028, EC-6).
import MarkdownIt from 'markdown-it';
import { posix } from 'node:path';
import { t } from '../i18n/index.ts';
import { GITHUB } from '../config.ts';

export function renderMarkdown(source: string, file: string, commit: string): string {
  const md = new MarkdownIt({ html: false, linkify: false });
  const resolveLink = (link: string) => {
    if (/^(https?:)?\/\/|^mailto:/i.test(link)) return link;
    if (link.startsWith('#')) return `${GITHUB}/blob/${commit}/${file}${link}`;
    const [path = '', hash] = link.split('#');
    const target = path.startsWith('/') ? path.slice(1) : posix.join(posix.dirname(file), path);
    return `${GITHUB}/blob/${commit}/${target.replace(/^(\.\.\/)+/, '')}${hash ? `#${hash}` : ''}`;
  };
  md.core.ruler.push('site', (state) => {
    // The page already has an h1 and an h2 above this text.
    const levels = state.tokens.filter((t) => t.type === 'heading_open').map((t) => Number(t.tag.slice(1)));
    const shift = 3 - Math.min(3, ...levels);
    for (const token of state.tokens) {
      if (token.type.startsWith('heading_')) token.tag = `h${Math.min(6, Number(token.tag.slice(1)) + shift)}`;
      for (const child of token.children ?? []) {
        if (child.type !== 'link_open') continue;
        child.attrSet('href', resolveLink(String(child.attrGet('href') ?? '')));
        child.attrSet('rel', 'noopener');
      }
    }
  });
  const esc = md.utils.escapeHtml;
  md.renderer.rules.image = (tokens, i) => {
    const token = tokens[i]!;
    return `<a href="${esc(resolveLink(String(token.attrGet('src') ?? '')))}" rel="noopener">${esc(t('detail.image', { description: token.content || t('detail.imageWithoutDescription') }))}</a>`;
  };
  md.renderer.rules.fence = md.renderer.rules.code_block = (tokens, i) => `<pre tabindex="0"><code>${esc(tokens[i]!.content.replace(/\n$/, ''))}</code></pre>\n`;
  md.renderer.rules.table_open = () => `<div class="scroll" tabindex="0" role="region" aria-label="${esc(t('detail.table'))}"><table>`;
  md.renderer.rules.table_close = () => '</table></div>';
  return md.render(source);
}

/** Main text without Markdown signs, for search and excerpts. */
export const plainText = (source: string) =>
  source.replace(/^\s*(?:```|~~~).*$/gm, '').replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/^\s*(?:[-*+]|\d+\.|#+|>)\s+(?:\[[ x]\]\s)?/gm, '').replace(/[`|*]+/g, ' ').replace(/\s+/g, ' ').trim();
