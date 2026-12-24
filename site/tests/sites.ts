// Builds the real site from each test marketplace, one after the other: builds share temporary files.
import { execFileSync } from 'node:child_process';
import { join, resolve } from 'node:path';

export const SITES = [{ kind: 'fixture', port: 4391 }, { kind: 'empty', port: 4392 }];
export const siteEnv = (kind: string) => {
  // On the same disk as the site, because Astro moves files while it builds.
  const dir = resolve('node_modules/.test-sites', kind);
  return { MARKET_ROOT: join(dir, 'market'), OUT_DIR: join(dir, 'dist'), CACHE_DIR: join(dir, 'cache'), ASTRO_TELEMETRY_DISABLED: '1' };
};
if (import.meta.main) {
  for (const { kind } of SITES) {
    const env = { ...process.env, ...siteEnv(kind) };
    execFileSync(process.execPath, ['tests/make-market.ts', env.MARKET_ROOT, kind], { stdio: 'inherit' });
    execFileSync('npm', ['run', 'build', '--silent'], { env, stdio: ['ignore', 'pipe', 'inherit'] });
  }
}
