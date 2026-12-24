// FR-054: interface text is only in src/i18n/en.json. The source is read as code, so a comment or a
// class name is never mistaken for text.
import { convertToTsx } from '@astrojs/astro2tsx';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { expect, test } from 'vitest';
import { rich, t, type TextKey } from '../../src/i18n/index.ts';

const FOLDERS = ['src/components', 'src/layouts', 'src/pages', 'src/lib'];
/** English words that search understands: data about queries, never shown. */
const NOT_SHOWN = ['src/lib/search.ts'];
const files = () => FOLDERS.flatMap((dir) => readdirSync(dir, { recursive: true }).map((f) => join(dir, String(f)))).filter((f) => /\.(astro|tsx?)$/.test(f) && !NOT_SHOWN.includes(f));

const SHOWN = /^(aria-(label|description|placeholder|valuetext|roledescription)|title|placeholder|alt|label|summary)$/;
const IGNORED = /^(class|className|class:list|style|content|rel|sizes|allow)$/;
const COMMAND = /^(\/plugin|claude|\s*--\w+) /;
/** A capitalised word, or two words in a row, outside HTML tags. Other single words are names such as "copied". */
const looksLikeText = (s: string) => {
  const shown = s.replace(/^[^<]*>/, '').replace(/<[^>]*>?/g, ' ');
  return !COMMAND.test(s) && (/(^|[\s"'“(])[A-Z][a-z]{2,}/.test(shown) || /[A-Za-z]{2,}[,.!?]? [a-z]{2,}/.test(shown));
};

const parse = (name: string, source: string) => {
  const code = name.endsWith('.astro') ? convertToTsx(source, { filename: name }).code : source;
  return ts.createSourceFile(`${name}.tsx`, code, ts.ScriptTarget.Latest, true, name.endsWith('.ts') ? ts.ScriptKind.TS : ts.ScriptKind.TSX);
};
function hardcoded(name: string, source: string): string[] {
  const found: string[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isImportDeclaration(node) || ts.isTypeNode(node)) return;
    if (ts.isCallExpression(node) && /^(t|rich)$/.test(node.expression.getText())) return node.arguments.slice(1).forEach(visit);
    if (ts.isNewExpression(node) && node.expression.getText() === 'Error') return;
    if (ts.isJsxAttribute(node)) {
      const attribute = node.name.getText();
      if (IGNORED.test(attribute)) return;
      if (SHOWN.test(attribute) && node.initializer && ts.isStringLiteral(node.initializer) && /\p{L}/u.test(node.initializer.text)) return void found.push(node.initializer.text);
    }
    // File names such as catalog.json and .claude/settings.json are the same in every language.
    if (ts.isJsxText(node) && /\p{L}/u.test(node.text) && !/^\s*[\w./]+\.json\s*$/.test(node.text) && !node.parent.getText().startsWith('<code>')) found.push(node.text.trim());
    if ((ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateHead(node) || ts.isTemplateMiddleOrTemplateTail(node)) && looksLikeText(node.text)) found.push(node.text);
    ts.forEachChild(node, visit);
  };
  visit(parse(name, source));
  return found;
}

test('AC-35: components, pages and shared code contain no interface text', () => {
  expect(files().length).toBeGreaterThan(15);
  expect(files().flatMap((f) => hardcoded(f, readFileSync(f, 'utf8')).map((s) => `${f}: ${s}`))).toEqual([]);
});

test('the check finds text in every place where it can hide', () => {
  const tsx = (body: string) => hardcoded('a.tsx', `const a = ${body};`);
  expect(tsx('<p>Hello</p>')).toEqual(['Hello']);
  expect(tsx('<p>{on ? "Copied" : x}</p>')).toEqual(['Copied']);
  expect(tsx('<button aria-label="close" />')).toEqual(['close']);
  expect(tsx('<b title={`Remove ${name}`} />')).toEqual(['Remove ']);
  expect(tsx('`${n} plugins in the set`')).toEqual([' plugins in the set']);
  expect(tsx('t("set.add", { by: "Another person" })')).toEqual(['Another person']);
  expect(hardcoded('a.astro', '---\nconst x = "Not stated";\n---\n<h1>Title</h1>')).toEqual(['Not stated', 'Title']);
  // No text: classes, commands, keys and names used by the code.
  expect(tsx('<p className="btn primary" id="live">{t("set.add")}{"copied"}{"/plugin install x"}</p>')).toEqual([]);
});

const texts = JSON.parse(readFileSync('src/i18n/en.json', 'utf8')) as Record<string, Record<string, string | { one: string; other: string }>>;
const entries = Object.entries(texts).flatMap(([group, list]) => Object.entries(list).map(([key, text]) => ({ key: `${group}.${key}`, forms: typeof text === 'string' ? [text] : Object.values(text) })));
const names = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!);

test('every text is used, and every use passes exactly the values the text needs', () => {
  const used = new Set<string>();
  const wrong: string[] = [];
  const visit = (file: string) => (node: ts.Node): void => {
    if (ts.isCallExpression(node) && /^(t|rich)$/.test(node.expression.getText())) {
      const [key, values] = node.arguments;
      const pattern = ts.isStringLiteral(key!) ? key.text : key!.getText().slice(1, -1).replace(/\$\{[^}]*\}/g, '*');
      const passed = values && ts.isObjectLiteralExpression(values) ? values.properties.map((p) => p.name!.getText()) : [];
      const targets = entries.filter((e) => (pattern.endsWith('*') ? e.key.startsWith(pattern.slice(0, -1)) : e.key === pattern));
      if (!targets.length) wrong.push(`${file}: ${pattern} does not exist`);
      for (const { key: name, forms } of targets) {
        // FreshTag chooses between two labels of a larger group.
        if (pattern === 'artifact.*' && !/\.(new|updated)$/.test(name)) continue;
        used.add(name);
        const needed = new Set([...forms.flatMap(names), ...(forms.length > 1 ? ['count'] : [])]);
        if ([...needed].sort().join() !== [...passed].sort().join()) wrong.push(`${file}: ${name} needs {${[...needed]}}, gets {${passed}}`);
      }
    }
    ts.forEachChild(node, visit(file));
  };
  for (const f of [...files(), 'src/catalog/parse.ts']) visit(f)(parse(f, readFileSync(f, 'utf8')));
  expect(wrong).toEqual([]);
  expect(entries.map((e) => e.key).filter((k) => !used.has(k))).toEqual([]);
});

test('values, plurals and elements inside a sentence', () => {
  expect(t('search.results', { count: 1 })).toBe('1 result');
  expect(t('search.results', { count: 0 })).toBe('0 results');
  // A visitor's own text is never treated as a placeholder.
  expect(t('search.nothingMatchesQuery', { query: '{count} $&' })).toBe('Nothing matches “{count} $&”');
  const link = { an: 'element' };
  expect(rich('detail.externalText', { link })).toEqual(['Its skills and agents are not listed here. ', link, ' for its contents.']);
  // @ts-expect-error a mistyped key does not compile
  const mistyped: TextKey = 'search.result';
  expect(mistyped).toBeTruthy();
});
