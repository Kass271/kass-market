// node tests/make-market.ts <folder> fixture|empty|<number of artifacts>
import { doc, FIXTURE, local, manifest, market, TestMarket } from './market.ts';

const [root, kind] = process.argv.slice(2);
if (!root || !kind) throw new Error('Usage: node tests/make-market.ts <folder> fixture|empty|<number>');
const repository = new TestMarket(root);
if (kind === 'fixture') repository.write(FIXTURE);
else if (kind === 'empty') repository.write(market());
else {
  // Ten artifacts per plugin, each with about 6 KB of text.
  const vocabulary = 'schema index query react form button agent review deploy release cache token render state hook server client design layout colour'.split(' ');
  const plugins = Array.from({ length: Number(kind) / 10 }, (_, i) => `kit-${i}`);
  repository.write(market(...plugins.map((p, i) => local(p, { category: `category-${i % 6}`, tags: [vocabulary[i % 20]!] }))));
  plugins.forEach((p, i) => {
    repository.write(manifest(p));
    for (let s = 0; s < 9; s++) {
      const body = Array.from({ length: 900 }, (_, w) => `${vocabulary[(w * 7 + i + s) % 20]}${w % 9 === 0 ? w + i * 31 : ''}`).join(' ');
      repository.write({ [`plugins/${p}/skills/skill-${i}-${s}/SKILL.md`]: doc({ description: `Use for ${vocabulary[(i + s) % 20]} and ${vocabulary[(i * 3 + s) % 20]} work.` }, body) });
    }
  });
}
repository.commit('2026-12-20T10:00:00Z');
