#!/usr/bin/env node
// Release or roll back one plugin of this marketplace. Usage: see USAGE or docs/releasing.md.
//
// Users receive a plugin only when its version changes, so both commands end in a new,
// higher version and a `<plugin>--v<version>` tag. Nothing is pushed: the command to
// publish is printed at the end.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';

const USAGE = `Usage:
  node scripts/plugin-release.mjs release  <plugin> [patch|minor|major] [--dry-run]
  node scripts/plugin-release.mjs rollback <plugin> <good-version> [--dry-run]

release   Bump the version, commit and tag. Without a bump, tag the version that is
          already in plugin.json (first release, or a bump that was merged in a PR).
rollback  Republish the content of an earlier release under a new, higher version.
Both must run on an up-to-date main with a clean working tree. Neither pushes.`;

const SEMVER = /^(\d+)\.(\d+)\.(\d+)$/;

class ReleaseError extends Error {}
const fail = (message) => {
  throw new ReleaseError(message);
};

let root = process.cwd();

function run(command, args) {
  try {
    return execFileSync(command, args, { cwd: root, encoding: 'utf8', stdio: 'pipe' }).trim();
  } catch (error) {
    if (error.code === 'ENOENT') fail(`"${command}" is not installed or not on PATH.`);
    const output = `${error.stdout ?? ''}${error.stderr ?? ''}`.trim();
    fail(`${command} ${args.join(' ')} failed:\n${output}`);
  }
}
const git = (...args) => run('git', args);
const succeeds = (...args) => {
  try {
    git(...args);
    return true;
  } catch {
    return false;
  }
};

const parse = (version) => {
  const match = SEMVER.exec(version ?? '');
  if (!match) fail(`"${version}" is not a version like 1.2.3.`);
  return match.slice(1).map(Number);
};
const compare = (a, b) => {
  const [left, right] = [parse(a), parse(b)];
  return left[0] - right[0] || left[1] - right[1] || left[2] - right[2];
};
const bump = (version, kind) => {
  const [major, minor, patch] = parse(version);
  if (kind === 'major') return `${major + 1}.0.0`;
  if (kind === 'minor') return `${major}.${minor + 1}.0`;
  return `${major}.${minor}.${patch + 1}`;
};

function checkRepository() {
  root = git('rev-parse', '--show-toplevel');
  const branch = git('branch', '--show-current');
  if (branch !== 'main') fail(`Run this on main (current branch: ${branch || 'none'}).`);
  if (git('status', '--porcelain')) fail('The working tree is not clean. Commit or stash first.');
  git('fetch', '--quiet', '--tags', 'origin');
  if (succeeds('rev-parse', '--verify', '--quiet', 'refs/remotes/origin/main')) {
    if (git('rev-list', '--count', 'HEAD..origin/main') !== '0') {
      fail('main is behind origin/main. Pull first.');
    }
  }
}

function loadPlugin(name) {
  const marketplacePath = join(root, '.claude-plugin', 'marketplace.json');
  if (!existsSync(marketplacePath)) fail('No .claude-plugin/marketplace.json in this repository.');
  const entry = JSON.parse(readFileSync(marketplacePath, 'utf8')).plugins?.find(
    (plugin) => plugin.name === name,
  );
  if (!entry) fail(`Plugin "${name}" is not listed in marketplace.json.`);
  if (typeof entry.source !== 'string' || !entry.source.startsWith('./')) {
    fail(`Plugin "${name}" is not stored in this repository. Release it where it lives.`);
  }
  if (entry.version !== undefined) {
    fail(`Remove "version" from the "${name}" entry in marketplace.json; plugin.json owns it.`);
  }
  const directory = resolve(root, entry.source);
  // A plugin at the repository root would make a rollback rewrite the whole repository.
  if (!directory.startsWith(root + sep)) {
    fail(`Plugin "${name}" must be in a subdirectory of this repository.`);
  }
  const manifestPath = join(directory, '.claude-plugin', 'plugin.json');
  if (!existsSync(manifestPath)) fail(`Missing ${relative(root, manifestPath)}.`);
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  if (manifest.name !== name) {
    fail(`plugin.json is named "${manifest.name}" but marketplace.json says "${name}".`);
  }
  parse(manifest.version);
  return { name, path: relative(root, directory), manifestPath, version: manifest.version };
}

const tagName = (plugin, version) => `${plugin.name}--v${version}`;
const tagExists = (tag) => succeeds('rev-parse', '--verify', '--quiet', `refs/tags/${tag}`);

function latestReleased(plugin) {
  const prefix = tagName(plugin, '');
  return git('tag', '--list', `${prefix}*`)
    .split('\n')
    .map((tag) => tag.slice(prefix.length))
    .filter((version) => SEMVER.test(version))
    .sort(compare)
    .at(-1);
}

function writeVersion(plugin, version) {
  const before = readFileSync(plugin.manifestPath, 'utf8');
  const old = JSON.parse(before).version;
  // Replace in the text, not through JSON.stringify, to keep the file's formatting.
  const after = before.replace(/("version"\s*:\s*")[^"]*(")/, `$1${version}$2`);
  const expected = JSON.stringify({ ...JSON.parse(before), version });
  if (JSON.stringify(JSON.parse(after)) !== expected) {
    fail(`Could not change version ${old} in ${relative(root, plugin.manifestPath)}.`);
  }
  writeFileSync(plugin.manifestPath, after);
  // Skills and agents may name the version they belong to, for example in a report.
  for (const file of git('ls-files', '--', `${plugin.path}/skills`, `${plugin.path}/agents`).split('\n').filter((f) => f.endsWith('.md'))) {
    const path = join(root, file);
    if (!existsSync(path)) continue;
    const text = readFileSync(path, 'utf8');
    const changed = text.replaceAll(`${plugin.name} ${old}`, `${plugin.name} ${version}`);
    if (changed !== text) writeFileSync(path, changed);
  }
}

/** Apply `change`, commit and tag. Any failure restores the starting state. */
function publishLocally(plugin, { version, message, strict, change }) {
  const start = git('rev-parse', 'HEAD');
  const tag = tagName(plugin, version);
  try {
    change();
    const flags = strict ? ['--strict'] : [];
    run('claude', ['plugin', 'validate', ...flags, plugin.path]);
    run('claude', ['plugin', 'validate', ...flags, '.']);
    git('add', '--all', '--', plugin.path);
    if (!succeeds('diff', '--cached', '--quiet')) git('commit', '--quiet', '-m', message);
    run('claude', ['plugin', 'tag', plugin.path]);
    if (!tagExists(tag)) fail(`Expected tag ${tag} was not created.`);
  } catch (error) {
    git('reset', '--quiet', '--soft', start);
    git('restore', `--source=${start}`, '--staged', '--worktree', '--', plugin.path);
    throw error;
  }
  console.log(`Created ${tag} at ${git('rev-parse', '--short', 'HEAD')}. Nothing is pushed yet.`);
  console.log(`To publish:\n  git push --atomic origin main ${tag}`);
}

function release(plugin, kind, dryRun) {
  if (kind && !['patch', 'minor', 'major'].includes(kind)) fail(USAGE);
  const latest = latestReleased(plugin);
  const version = kind ? bump(plugin.version, kind) : plugin.version;
  if (latest && compare(version, latest) <= 0) {
    fail(`${version} is not higher than the latest release ${latest}. Choose patch, minor or major.`);
  }
  if (latest && succeeds('diff', '--quiet', tagName(plugin, latest), 'HEAD', '--', plugin.path)) {
    fail(`${plugin.name} has not changed since ${latest}.`);
  }
  console.log(`Release ${plugin.name}: ${latest ?? 'never released'} -> ${version}`);
  if (dryRun) return;
  publishLocally(plugin, {
    version,
    message: `release(${plugin.name}): v${version}`,
    strict: true,
    change: () => kind && writeVersion(plugin, version),
  });
}

function rollback(plugin, good, dryRun) {
  if (!good) fail(USAGE);
  parse(good);
  const source = tagName(plugin, good);
  if (!tagExists(source)) fail(`There is no release tag ${source}.`);
  if (compare(good, plugin.version) >= 0) {
    fail(`${good} is not older than the current version ${plugin.version}.`);
  }
  const manifest = relative(root, plugin.manifestPath);
  if (!succeeds('cat-file', '-e', `${source}:${manifest}`)) {
    fail(`${source} does not contain ${manifest}; the plugin has moved since. Restore it by hand.`);
  }
  const latest = latestReleased(plugin);
  const version = bump(compare(latest, plugin.version) > 0 ? latest : plugin.version, 'patch');
  console.log(`Roll back ${plugin.name}: content of ${good}, published as ${version}`);
  console.log(git('diff', '--stat', 'HEAD', source, '--', plugin.path));
  if (dryRun) return;
  publishLocally(plugin, {
    version,
    message: `revert(${plugin.name}): restore v${good} as v${version}`,
    // An old release may predate today's warnings; those must not block a rollback.
    strict: false,
    change: () => {
      git('restore', `--source=${source}`, '--staged', '--worktree', '--', plugin.path);
      writeVersion(plugin, version);
    },
  });
}

try {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const [command, name, value, ...extra] = args.filter((arg) => arg !== '--dry-run');
  if (command === '--help' || command === '-h') {
    console.log(USAGE);
  } else {
    const action = { release, rollback }[command];
    if (!action || !name || extra.length || [name, value].some((arg) => arg?.startsWith('-'))) {
      fail(USAGE);
    }
    checkRepository();
    action(loadPlugin(name), value, dryRun);
  }
} catch (error) {
  if (!(error instanceof ReleaseError)) throw error;
  console.error(error.message);
  process.exitCode = 1;
}
