#!/usr/bin/env node
// Points the `stable` channel at a release, forwards or back.
//   node scripts/stable-channel.mjs <release tag> [--dry-run]
//
// `stable` is a branch that users add with `Kass271/kass-market#stable`. Moving it adds a commit with
// exactly the files of that release, so its history is never rewritten. The versions of all plugins
// become those of the release; Claude Code installs whatever version differs, also a lower one.
// Nothing is pushed: the command to publish is printed at the end.
import { execFileSync } from 'node:child_process';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const tries = (...args) => { try { return git(...args); } catch { return null; } };
const fail = (message) => { console.error(`✘ ${message}`); process.exit(1); };
const versions = (ref) => Object.fromEntries(JSON.parse(git('show', `${ref}:.claude-plugin/marketplace.json`)).plugins
  .map(({ name, source }) => [name, JSON.parse(git('show', `${ref}:${source.replace('./', '')}/.claude-plugin/plugin.json`)).version]));

const [tag, ...options] = process.argv.slice(2);
if (!tag || tag.startsWith('-') || options.some((o) => o !== '--dry-run')) fail('Usage: node scripts/stable-channel.mjs <release tag> [--dry-run]');
if (!/^[a-z0-9-]+--v\d+\.\d+\.\d+$/.test(tag) || !tries('rev-parse', '--verify', `refs/tags/${tag}`)) fail(`There is no release tag ${tag}. See: git tag`);
try { git('fetch', '--quiet', 'origin', '+refs/heads/*:refs/remotes/origin/*'); } catch { fail('Could not fetch from origin.'); }

const current = tries('rev-parse', '--verify', 'refs/remotes/origin/stable');
const tree = git('rev-parse', `${tag}^{tree}`);
if (current && git('rev-parse', `${current}^{tree}`) === tree) { console.log(`stable already has the files of ${tag}.`); process.exit(0); }
const [before, after] = [current ? versions(current) : {}, versions(tag)];
for (const name of new Set([...Object.keys(before), ...Object.keys(after)])) console.log(`${name}: ${before[name] ?? 'not there'} -> ${after[name] ?? 'removed'}`);
if (options.length) process.exit(0);
const commit = git('commit-tree', tree, ...(current ? ['-p', current] : ['-p', `${tag}^{commit}`]), '-m', `stable: ${tag}`);
console.log(`Created ${commit.slice(0, 7)}. Nothing is pushed yet.\nTo publish:\n  git push origin ${commit}:refs/heads/stable`);
