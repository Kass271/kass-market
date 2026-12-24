#!/usr/bin/env node
// Checks what `claude plugin validate` does not: dependencies, references between plugins,
// documentation, and leftovers from the project a component came from.
// Usage: node scripts/check-plugins.mjs [repository folder]
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';

const README_SECTIONS = ['What you get', 'Dependencies', 'Install', 'Usage', 'Limits'];
/** Names and paths that only make sense in one project or on one computer. */
const FORBIDDEN = [
  /dev-?digest/i, /reviewer-core/i, /pr-self-review/i, /\/Users\/\w+/, /\/home\/\w+/, /[A-Z]:\\Users\\/,
  /\.claude\/(work|hooks|agents)\b/, /\.claude\/skills\/\w/,
];
const VERSION = /^(\d+)\.(\d+)\.(\d+)$/;

const walk = (folder) => readdirSync(folder, { withFileTypes: true, recursive: true })
  .filter((e) => e.isFile() && !/(^|[\\/])(__pycache__|\.DS_Store)/.test(join(e.parentPath, e.name)))
  .map((e) => join(e.parentPath, e.name));

/** Only `^1.2.3` ranges, so that a major change always needs a decision in each dependent plugin. */
function satisfies(version, range) {
  const [have, want] = [VERSION.exec(version), VERSION.exec(range?.replace(/^\^/, ''))].map((m) => m?.slice(1).map(Number));
  if (!have || !want || !range.startsWith('^') || want[0] === 0) return false;
  return have[0] === want[0] && (have[1] - want[1] || have[2] - want[2]) >= 0;
}

export function checkPlugins(root) {
  const problems = [];
  const plugins = new Map();
  const listed = JSON.parse(readFileSync(join(root, '.claude-plugin/marketplace.json'), 'utf8')).plugins.filter((p) => typeof p.source === 'string');
  for (const { name, source } of listed) {
    const folder = resolve(root, source);
    const manifestPath = join(folder, '.claude-plugin/plugin.json');
    if (!existsSync(manifestPath)) { problems.push(`${name}: plugin.json is missing`); continue; }
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    const files = walk(folder);
    const parts = files.map((f) => relative(folder, f).split(sep).join('/'));
    const find = (pattern) => parts.flatMap((f) => pattern.exec(f)?.[1] ?? []);
    plugins.set(name, {
      folder, manifest, files, parts,
      components: new Set([...find(/^skills\/([^/]+)\/SKILL\.md$/), ...find(/^agents\/([^/]+)\.md$/), ...find(/^commands\/([^/]+)\.md$/)]),
      dependencies: new Map((manifest.dependencies ?? []).map((d) => (typeof d === 'string' ? [d, undefined] : [d.name, d.version]))),
    });
  }
  if (existsSync(join(root, 'plugins'))) {
    for (const folder of readdirSync(join(root, 'plugins'), { withFileTypes: true })) {
      if (folder.isDirectory() && ![...plugins.values()].some((p) => basename(p.folder) === folder.name)) problems.push(`plugins/${folder.name}: not listed in marketplace.json`);
    }
  }

  const names = [...plugins.keys()].sort((a, b) => b.length - a.length).join('|');
  for (const [name, plugin] of plugins) {
    const { folder, manifest, files, parts, components, dependencies } = plugin;
    const report = (message) => problems.push(`${name}: ${message}`);
    const read = (file) => readFileSync(join(folder, file), 'utf8');

    // Documentation and version
    if (!VERSION.test(manifest.version ?? '')) report('the version must look like 1.2.3');
    if (!manifest.license) report('plugin.json has no license');
    if (!parts.includes('README.md')) report('README.md is missing');
    else for (const section of README_SECTIONS) if (!read('README.md').includes(`\n## ${section}\n`)) report(`README.md has no section "${section}"`);
    if (!parts.includes('CHANGELOG.md')) report('CHANGELOG.md is missing');
    else {
      const latest = /^## (\S+)/m.exec(read('CHANGELOG.md'))?.[1];
      if (latest !== manifest.version) report(`the newest entry in CHANGELOG.md is ${latest}, but the version is ${manifest.version}`);
    }

    // Dependencies
    for (const [dependency, range] of dependencies) {
      const target = plugins.get(dependency);
      if (!target) report(`depends on "${dependency}", which is not in this marketplace`);
      else if (!satisfies(target.manifest.version, range)) report(`needs ${dependency} "${range}", but its version is ${target.manifest.version} (use a range like ^1.0.0)`);
    }

    // References, leftovers and links
    const used = new Set();
    for (const [index, path] of files.entries()) {
      const file = parts[index];
      if (!/\.(md|json|py|sh|mjs|js|ts|ya?ml)$/.test(file)) continue;
      const content = readFileSync(path, 'utf8');
      for (const pattern of FORBIDDEN) {
        const hit = pattern.exec(content);
        if (hit) report(`${file}:${content.slice(0, hit.index).split('\n').length} contains "${hit[0]}", which belongs to one project or computer`);
      }
      if (/^(skills|agents)\/.*\.md$/.test(file)) {
        for (const [text, stated] of content.matchAll(new RegExp(`(?<![\\w-])${name} (\\d+\\.\\d+\\.\\d+)`, 'g'))) if (stated !== manifest.version) report(`${file} says "${text}", but the version is ${manifest.version}`);
      }
      if (/^(README|CHANGELOG)\.md$/.test(file) === false) {
        for (const [, other, component] of content.matchAll(new RegExp(`(?<![\\w-])(${names}):([a-z][\\w-]*)`, 'g'))) {
          if (!plugins.get(other).components.has(component)) report(`${file} names ${other}:${component}, which does not exist`);
          if (other === name) continue;
          used.add(other);
          if (!dependencies.has(other)) report(`${file} uses ${other}:${component}, but plugin.json does not declare ${other}`);
        }
        for (const [other, { components: theirs }] of plugins) {
          for (const component of other === name ? [] : theirs) {
            if (!components.has(component) && content.includes(`\`${component}\``)) report(`${file} names \`${component}\` without its plugin; write ${other}:${component}`);
          }
        }
      }
      if (file.endsWith('.md')) {
        for (const [, target] of content.replace(/```[\s\S]*?```/g, '').matchAll(/\]\((?!\w+:|#)([^)#\s]+)[^)]*\)/g)) {
          const linked = resolve(dirname(path), target);
          if (!linked.startsWith(folder + sep)) report(`${file} links to ${target}, outside the plugin`);
          else if (!existsSync(linked)) report(`${file} links to ${target}, which does not exist`);
        }
      }
    }
    for (const dependency of dependencies.keys()) if (plugins.has(dependency) && !used.has(dependency)) report(`declares ${dependency} but does not use it`);
  }

  // Cycles
  const visit = (name, path) => {
    if (path.includes(name)) { if (path[0] === name) problems.push(`dependency cycle: ${[...path, name].join(' → ')}`); return; }
    for (const next of plugins.get(name)?.dependencies.keys() ?? []) visit(next, [...path, name]);
  };
  for (const name of plugins.keys()) visit(name, []);

  // Plugins cannot share files, so the read-only check exists in each plugin that needs it.
  const copies = new Map();
  for (const [name, { files }] of plugins) {
    for (const file of files.filter((f) => /^readonly[-_]bash\./.test(basename(f)))) {
      const content = readFileSync(file, 'utf8');
      const first = copies.get(basename(file));
      if (first && first.content !== content) problems.push(`${name}: ${basename(file)} differs from the copy in ${first.name}`);
      else copies.set(basename(file), { name, content });
    }
  }
  return { problems, plugins };
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  const { problems, plugins } = checkPlugins(resolve(process.argv[2] ?? join(import.meta.dirname, '..')));
  for (const problem of problems) console.error(`✘ ${problem}`);
  if (problems.length) process.exit(1);
  for (const [name, { manifest, components, dependencies }] of plugins) {
    console.log(`✔ ${name} ${manifest.version}: ${[...components].join(', ')}${dependencies.size ? ` (needs ${[...dependencies.keys()].join(', ')})` : ''}`);
  }
}
