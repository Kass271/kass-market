// The same view of the marketplace files for the working folder and for any commit, so that one
// parser reads both.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export interface Tree {
  /** Path → content hash. */
  files: Map<string, string>;
  read(path: string): string;
}
const AREAS = ['.claude-plugin', 'plugins'];

export class Repository {
  private blobs = new Map<string, string>();
  readonly root: string;
  constructor(root: string) {
    this.root = root;
  }

  git(...args: string[]): string {
    return execFileSync('git', args, { cwd: this.root, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] });
  }

  /** Tracked and new files; ignored files, links and deleted files are left out. */
  workTree(): Tree {
    const files = new Map<string, string>();
    for (const path of this.git('ls-files', '-coz', '--exclude-standard', '--', ...AREAS).split('\0').filter(Boolean)) {
      const full = join(this.root, path);
      if (!lstatSync(full, { throwIfNoEntry: false })?.isFile()) continue;
      const content = readFileSync(full);
      const hash = createHash('sha1').update(`blob ${content.length}\0`).update(content).digest('hex');
      files.set(path, hash);
      this.blobs.set(hash, content.toString('utf8'));
    }
    return this.tree(files);
  }

  commitTree(commit: string): Tree {
    const files = new Map<string, string>();
    for (const line of this.git('ls-tree', '-rz', commit, '--', ...AREAS).split('\0').filter(Boolean)) {
      const [info = '', path = ''] = line.split('\t');
      const [mode, , hash = ''] = info.split(' ');
      if (mode?.startsWith('100')) files.set(path, hash);
    }
    return this.tree(files);
  }

  /** Commits that changed the marketplace, oldest first; a merge counts as one change. */
  commits(): { hash: string; date: string }[] {
    return this.git('log', '--first-parent', '--reverse', '--format=%H %cI', '--', ...AREAS)
      .split('\n').filter(Boolean)
      .map((line) => ({ hash: line.slice(0, 40), date: new Date(line.slice(41)).toISOString() }));
  }

  private tree(files: Map<string, string>): Tree {
    return {
      files,
      read: (path) => {
        const hash = files.get(path);
        if (!hash) throw new Error(`${path} does not exist`);
        let content = this.blobs.get(hash);
        if (content === undefined) this.blobs.set(hash, (content = this.git('cat-file', 'blob', hash)));
        return content;
      },
    };
  }
}
