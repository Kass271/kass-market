// Checks the finished site before it can be published: it shows exactly what the marketplace holds,
// loads nothing from other hosts and contains no credentials. It counts the files itself instead of
// using the site's own catalog code, so a fault there cannot hide.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(process.env.MARKET_ROOT ?? '..');
const dist = resolve(process.env.OUT_DIR ?? 'dist');
const problems = [];
const json = (file) => JSON.parse(readFileSync(file, 'utf8'));
const names = (folder) => (existsSync(folder) ? readdirSync(folder) : []).filter((n) => !n.startsWith('.'));

const expected = [];
for (const { name, source } of json(join(root, '.claude-plugin/marketplace.json')).plugins) {
  expected.push(`plugin ${name}`);
  if (typeof source !== 'string') continue;
  const folder = join(root, source);
  for (const s of names(join(folder, 'skills'))) if (existsSync(join(folder, 'skills', s, 'SKILL.md'))) expected.push(`skill in ${name}`);
  for (const type of ['agent', 'command']) for (const f of names(join(folder, `${type}s`))) if (f.endsWith('.md')) expected.push(`${type} in ${name}`);
  const hooks = join(folder, 'hooks/hooks.json');
  const servers = join(folder, '.mcp.json');
  if (existsSync(hooks)) for (const _ of Object.keys(json(hooks).hooks ?? {})) expected.push(`hook in ${name}`);
  if (existsSync(servers)) for (const _ of Object.keys(json(servers).mcpServers ?? json(servers))) expected.push(`mcp in ${name}`);
}
const { artifacts } = json(join(dist, 'catalog.json'));
const shown = artifacts.map((a) => (a.type === 'plugin' ? `plugin ${a.name}` : `${a.type} in ${a.plugin}`));
if (shown.sort().join('\n') !== expected.sort().join('\n')) problems.push(`the catalog differs from the marketplace.\n    Marketplace: ${expected.join(', ')}\n    Catalog: ${shown.join(', ')}`);
for (const a of artifacts) if (!existsSync(join(dist, new URL(a.url).pathname.replace('/kass-market', ''), 'index.html'))) problems.push(`${a.url} has no page`);

const files = readdirSync(dist, { recursive: true }).map(String).filter((f) => statSync(join(dist, f)).isFile());
const pages = files.filter((f) => /^plugins\/.*index\.html$/.test(f.replaceAll('\\', '/')));
if (pages.length !== artifacts.length) problems.push(`${pages.length} artifact pages for ${artifacts.length} artifacts`);
const SECRET = /github_pat_\w{20}|gh[pousr]_\w{30}|sk-ant-[\w-]{20}|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY/;
for (const file of files.filter((f) => /\.(html|css|js|json|svg)$/.test(f))) {
  const content = readFileSync(join(dist, file), 'utf8');
  if (SECRET.test(content)) problems.push(`${file} contains something that looks like a credential`);
  if (/<(?:script|img|iframe|source|video|audio)\b[^>]*\ssrc="?(?:https?:)?\/\//i.test(content) || /<link\b[^>]*rel="?(?:stylesheet|preload|icon|modulepreload)[^>]*href="?(?:https?:)?\/\//i.test(content) || (file.endsWith('.css') && /url\(["']?(?:https?:)?\/\//.test(content))) problems.push(`${file} loads something from another host`);
}
if (problems.length) {
  console.error(`The built site has problems:\n${problems.map((p) => `  - ${p}`).join('\n')}`);
  process.exit(1);
}
console.log(`Verified: ${artifacts.length} artifacts, the same as in the marketplace.`);
