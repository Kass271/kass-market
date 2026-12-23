import { getCatalog } from '../catalog/index.ts';
import { LIMITS } from '../config.ts';
import { plainText } from '../lib/markdown.ts';

/** Main text by artifact id, loaded after the page so that browsing never waits for it. */
export const GET = () => Response.json(Object.fromEntries(getCatalog().artifacts.filter((a) => a.body).map((a) => [a.id, plainText(a.body).slice(0, LIMITS.body)])));
