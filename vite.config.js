import { createHash } from 'node:crypto'; import { readdirSync, readFileSync, writeFileSync } from 'node:fs'; import { join } from 'node:path';
// Every build carries one stamp made from all of its files. Cats and textures are fetched with it, so a browser never pairs old art with new code,
// and version.json lets a page left open for days find out that it has been replaced.
const walk = (d) => readdirSync(d, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1)).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
const h = createHash('sha256'); for (const f of [...walk('public'), ...walk('src'), 'index.html', 'package.json']) h.update(f).update(readFileSync(f)); const stamp = h.digest('hex').slice(0, 10);
export default { base: './', define: { __STAMP__: JSON.stringify(stamp) }, build: { chunkSizeWarningLimit: 1200 }, plugins: [{ name: 'stamp', closeBundle() { writeFileSync('dist/version.json', JSON.stringify({ v: stamp })); } }] };
