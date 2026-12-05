// Writes the sheets made by postprocess.py (out/sheets/<name>.json) as dk-watch sprites, in exactly the
// format of art/hd.mjs svg(). Dependency-free Node (>= 20):  node to-svg.mjs [name ...]
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { svg, write } from '../hd.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, 'out', 'sheets');
const out = join(here, '..', '..', 'sprites');
const want = process.argv.slice(2);
for (const f of readdirSync(src).filter((n) => n.endsWith('.json'))) {
  const name = f.slice(0, -5);
  if (want.length && !want.includes(name)) continue;
  const { w, h, px } = JSON.parse(readFileSync(join(src, f), 'utf8'));
  const file = join(out, `${name}.svg`);
  write(file, svg([{ img: { w, h, px }, x: 0, y: 0 }], w, h));
  console.log(`${name}.svg  ${w}x${h}  ${(statSync(file).size / 1024).toFixed(0)} KB`);
}
