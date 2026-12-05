#!/usr/bin/env node
// Rebuilds every dk-watch sprite into ../sprites. Dependency-free Node (>= 20): node build.mjs
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, '..', 'sprites');
for (const script of ['chars.mjs', 'boss.mjs', 'dungeon.mjs']) {
  execFileSync(process.execPath, [join(here, script), out], { stdio: 'inherit' });
}
console.log(`sprites written to ${out}`);
