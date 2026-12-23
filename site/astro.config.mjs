import react from '@astrojs/react';
import { defineConfig } from 'astro/config';
import { join, resolve } from 'node:path';

const root = resolve(process.env.MARKET_ROOT ?? '..');

/** `npm run dev` also follows the marketplace files, which are outside this folder. */
const followMarketplace = {
  name: 'follow-marketplace',
  configureServer(server) {
    const areas = [join(root, '.claude-plugin'), join(root, 'plugins')];
    server.watcher.add(areas);
    let timer;
    server.watcher.on('all', (_event, file) => {
      if (!areas.some((area) => file.startsWith(area))) return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        globalThis.kassCatalog = undefined;
        // Astro remembers which pages exist; this is its own signal to forget (tests/unit/dev.test.ts).
        for (const environment of Object.values(server.environments)) environment.hot.send('astro:content-changed', {});
        server.ws.send({ type: 'full-reload' });
      }, 100);
    });
  },
};

export default defineConfig({
  site: 'https://kass271.github.io',
  base: '/kass-market',
  trailingSlash: 'ignore',
  outDir: process.env.OUT_DIR ?? 'dist',
  cacheDir: process.env.CACHE_DIR ?? 'node_modules/.astro',
  integrations: [react()],
  devToolbar: { enabled: false },
  vite: { plugins: [followMarketplace] },
});
