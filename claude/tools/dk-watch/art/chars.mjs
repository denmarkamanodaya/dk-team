// dk-watch party sprites: one 4-frame sheet per role (idle, attack, kneel, victory), 55x64 px per frame.
// Run through build.mjs. Output: ../sprites/<role>.svg
import { Grid, render, svg, write, mix } from './hd.mjs';
const OUT = process.argv[2];
const BASE = { skin: '#f2c49c', skinS: '#d9a07a', eye: '#24152e', white: '#ffffff', mouth: '#9c4a46', brow: '#3a2420',
  pants: '#3e3a58', pantsD: '#2e2b44', boot: '#6a4026', belt: '#4a2e20', gold: '#f2c040', gem: '#d8344a', metal: '#a9b5c8', wood: '#8a5a32',
  hp: '#2e3348', lens: '#bfe6ff', paper: '#f7ecd0', ink: '#6a4cc0', potion: '#46cde3', glass: '#d6f3ff', book: '#9a3a2c', cap: '#2c3c6c', capD: '#1e2950', hat: '#cdb276', hatB: '#b89a5c' };
const FLAT = new Set(['eye', 'white', 'mouth', 'brow', 'gem', 'ink']);
const ROLE = {
  lead: { c: '#3d6fb8', trim: '#f2c040', hair: '#e4e6ee', cape: '#b8343a', acc: 'circlet', item: 'sword' },
  manager: { c: '#7a52d0', trim: '#e9d27a', hair: '#2e2a3d', robe: true, acc: 'glasses', item: 'scroll' },
  implementer: { c: '#3f9a52', trim: '#c9a46a', hair: '#6a3f22', apron: '#8a6a4a', acc: 'headphones', item: 'hammer' },
  'implementer-2': { c: '#3f9a52', trim: '#c9a46a', hair: '#d07a2e', apron: '#8a6a4a', acc: 'headphones', item: 'hammer' },
  tester: { c: '#e2659e', trim: '#ffffff', hair: '#8a3b2a', coat: '#eef2f6', acc: 'goggles', item: 'flask' },
  reviewer: { c: '#2f62b8', trim: '#f2c040', hair: '#7a4a2a', robe: true, acc: 'monocle', item: 'book' },
  auditor: { c: '#b8433a', trim: '#c9d3e3', hair: '#2a2220', armor: true, acc: 'cap', item: 'shield' },
  explorer: { c: '#12a8a0', trim: '#e9d27a', hair: '#5a3a26', acc: 'hat', item: 'scroll' },
  teammate: { c: '#8a90a0', trim: '#c9cde0', hair: '#3a3550', acc: 'none', item: 'book' },
};
const W = 32, H = 48, PADL = 20, PADT = 14, CW = W + PADL + 3, CH = H + PADT + 2;
function draw(g, R, pose) {
  const atk = pose === 'attack', kneel = pose === 'kneel', win = pose === 'victory';
  const dy = kneel ? 6 : 0, sh = atk ? -1.5 : 0;
  const hcx = 17 + sh - (atk ? 0.5 : 0), hcy = 11 + dy;
  const T = 18 + dy, B = 33 + dy, cx = 17 + sh;
  // cape behind
  if (R.cape) g.poly([[cx + 3, T], [cx + 7, T + 1], [cx + 12 + (atk ? 3 : 0), 44], [cx + 8, 46], [cx + 2, 44]], 'cape');
  // back arm
  g.cap(cx + 5.5, T + 2, cx + 7 + (win ? 1 : 0), T + 12, 1.9, 'sleeveD');
  g.ell(cx + 7 + (win ? 1 : 0), T + 13, 1.6, 1.6, 'skin');
  // legs
  if (kneel) {
    g.rect(cx - 8, B - 1, cx + 1, B + 3, 'pants'); g.rect(cx - 8, B, cx - 4, 44, 'pants'); g.rect(cx - 9, 44, cx - 3, 47, 'boot');
    g.rect(cx, 43, cx + 8, 47, 'pantsD'); g.rect(cx + 7, 42, cx + 10, 47, 'boot');
  } else {
    const l = atk ? 1.5 : 0;
    g.rect(cx + 1 + l, B - 1, cx + 5 + l, 43, 'pantsD'); g.ell(cx + 2.5 + l, 45, 3.2, 2.2, 'boot', (x, y) => y < 47);
    g.rect(cx - 5 - l, B - 1, cx - 1 - l, 43, 'pants'); g.ell(cx - 3.5 - l, 45, 3.4, 2.2, 'boot', (x, y) => y < 47);
  }
  // torso / robe / coat
  const body = R.robe ? [[cx - 6, T], [cx + 6, T], [cx + 8, (kneel ? 47 : 44)], [cx - 8, (kneel ? 47 : 44)]] : [[cx - 6, T], [cx + 6, T], [cx + 5.5, T + 9], [cx + 6, B], [cx - 6, B], [cx - 5.5, T + 9]];
  g.ell(cx, T + 2.5, 6.5, 3.5, R.coat ? 'coat' : 'tunic');
  g.poly(body, R.coat ? 'coat' : 'tunic');
  if (R.coat) g.poly([[cx - 2, T + 1], [cx + 2, T + 1], [cx + 1.5, B - 1], [cx - 1.5, B - 1]], 'tunic');
  if (R.apron) g.poly([[cx - 4.5, T + 6], [cx + 3, T + 6], [cx + 4, B + 2], [cx - 5.5, B + 2]], 'apron');
  if (R.armor) { g.ell(cx - 1, T + 5, 5, 4.5, 'metal'); g.ell(cx - 5.5, T + 1.5, 3.2, 2.6, 'metal'); }
  g.rect(cx - 2.5, T - 0.5, cx + 2.5, T + 1.2, 'trim');
  if (!R.robe) { g.rect(cx - 6, B - 4, cx + 6, B - 2.5, 'belt'); g.rect(cx - 3, B - 4, cx - 1.5, B - 2.5, 'gold'); }
  else { g.rect(cx - 7, (kneel ? 45 : 42), cx + 7.5, (kneel ? 46 : 43), 'trim'); g.rect(cx - 0.5, T + 2, cx + 0.5, (kneel ? 45 : 42), 'trim'); }
  // neck + head
  g.rect(hcx - 2, hcy + 5, hcx + 2, hcy + 8, 'skinS');
  const inH = (x, y, p = 0) => ((x - hcx) / (7 + p)) ** 2 + ((y - hcy) / (7.6 + p)) ** 2 <= 1;
  g.ell(hcx, hcy, 7, 7.6, 'skin');
  g.ell(hcx + 3.5, hcy + 1, 1.4, 2, 'skinS');
  g.each((x, y) => inH(x, y, 0.8) && (y < hcy - 2.5 || (x > hcx + 2 && y < hcy + 5) || (y < hcy - 0.5 && x < hcx - 1 && Math.floor(x) % 3 !== 1) || (x > hcx + 4.5 && y < hcy + 6)), 'hair');
  if (R.hair === '#e4e6ee') g.poly([[hcx - 6, hcy - 6], [hcx - 9, hcy - 9], [hcx - 3, hcy - 7.5]], 'hair');
  // face
  const ey = hcy + 0.5;
  if (R.acc === 'glasses') { g.rect(hcx - 6.5, ey - 1, hcx - 3, ey + 3, 'lens'); g.rect(hcx - 2, ey - 1, hcx + 1, ey + 3, 'lens'); g.rect(hcx - 3, ey, hcx - 2, ey + 1, 'hp'); g.rect(hcx + 1, ey, hcx + 4, ey + 1, 'hp'); }
  if (R.acc === 'monocle') g.rect(hcx - 6.5, ey - 1.5, hcx - 2.5, ey + 3.5, 'gold');
  g.rect(hcx - 6, ey - 1.6, hcx - 3.5, ey - 0.6, 'brow'); g.rect(hcx - 1.5, ey - 1.6, hcx + 0.5, ey - 0.6, 'brow');
  g.rect(hcx - 5.5, ey, hcx - 4, ey + 3, 'eye'); g.put(hcx - 5.5, ey, 'white');
  g.rect(hcx - 1, ey, hcx, ey + 2.5, 'eye');
  g.put(hcx - 6.8, ey + 2.5, 'skinS'); g.rect(hcx - 5.5, ey + 5, hcx - 3.8, ey + 5.8, 'mouth');
  // accessories
  if (R.acc === 'circlet') { g.each((x, y) => inH(x, y, 0.9) && y >= hcy - 4.5 && y < hcy - 3.3, 'gold'); g.put(hcx - 5, hcy - 4.2, 'gem'); }
  if (R.acc === 'headphones') { g.each((x, y) => { const q = ((x - hcx) / 8.6) ** 2 + ((y - hcy) / 9.2) ** 2; return q <= 1 && !inH(x, y, 0.6) && y < hcy - 1; }, 'hp'); g.ell(hcx + 3.8, hcy + 1, 2.2, 3, 'cup'); }
  if (R.acc === 'goggles') { g.each((x, y) => inH(x, y, 0.9) && y >= hcy - 5 && y < hcy - 3.5, 'hp'); g.ell(hcx - 4.5, hcy - 4.3, 1.8, 1.6, 'lens'); g.ell(hcx - 0.5, hcy - 4.6, 1.8, 1.6, 'lens'); }
  if (R.acc === 'hat') { g.ell(hcx, hcy - 4, 11, 2, 'hatB'); g.each((x, y) => inH(x, y, 0.6) && y < hcy - 3.5, 'hat'); g.rect(hcx - 6, hcy - 5.5, hcx + 6, hcy - 4.2, 'capD'); }
  if (R.acc === 'cap') { g.each((x, y) => inH(x, y, 1.1) && y < hcy - 2.8, 'cap'); g.poly([[hcx - 5, hcy - 3.5], [hcx - 11, hcy - 2.2], [hcx - 4, hcy - 1.6]], 'capD'); g.rect(hcx - 1.5, hcy - 6.5, hcx, hcy - 5, 'gold'); }
  // front arm + item
  const sF = [cx - 5, T + 2.5], len = 10.5;
  let hand, dir;
  if (atk) { hand = [sF[0] - len, sF[1] + 1]; dir = [-1, -0.22]; }
  else if (kneel) { hand = [sF[0] - 3, sF[1] + 8]; dir = [-0.15, 1]; }
  else if (win) { hand = [sF[0] - 2, sF[1] - len]; dir = [0.05, -1]; }
  else { hand = [sF[0] - 2.5, sF[1] + 9]; dir = [-0.1, -1]; }
  const nn = Math.hypot(...dir); dir = [dir[0] / nn, dir[1] / nn]; const pp = [-dir[1], dir[0]];
  const at = (t) => [hand[0] + dir[0] * t, hand[1] + dir[1] * t];
  if (R.item === 'sword') { const a = at(1.5), b = at(20); g.cap(a[0], a[1], b[0], b[1], 1.1, 'metal', 0.6); const c = at(1.2); g.cap(c[0] - pp[0] * 3, c[1] - pp[1] * 3, c[0] + pp[0] * 3, c[1] + pp[1] * 3, 0.8, 'gold'); const pm = at(-2); g.ell(pm[0], pm[1], 1, 1, 'gold'); }
  if (R.item === 'hammer') { const a = at(-2), b = at(12); g.cap(a[0], a[1], b[0], b[1], 0.8, 'wood'); g.cap(b[0] - pp[0] * 4, b[1] - pp[1] * 4, b[0] + pp[0] * 4, b[1] + pp[1] * 4, 2, 'metal'); }
  g.cap(sF[0], sF[1], hand[0], hand[1], 2, 'sleeve', 1.7);
  g.ell(hand[0], hand[1], 1.8, 1.8, 'skin');
  const c = at(2.2);
  if (R.item === 'scroll') { g.rect(c[0] - 2.5, c[1] - 4, c[0] + 2.5, c[1] + 3, 'paper'); g.rect(c[0] - 3, c[1] - 4.5, c[0] + 3, c[1] - 3.5, 'wood'); g.rect(c[0] - 1.5, c[1] - 2, c[0] + 1.5, c[1] - 1.2, 'ink'); g.rect(c[0] - 1.5, c[1], c[0] + 1, c[1] + 0.8, 'ink'); }
  if (R.item === 'flask') { g.ell(c[0], c[1] + 1, 3, 3, 'potion'); g.rect(c[0] - 1, c[1] - 4, c[0] + 1, c[1] - 1.5, 'glass'); g.rect(c[0] - 1.5, c[1] - 4.8, c[0] + 1.5, c[1] - 4, 'wood'); }
  if (R.item === 'book') { g.rect(c[0] - 3.5, c[1] - 3, c[0] + 3.5, c[1] + 2.5, 'book'); g.rect(c[0] - 3, c[1] - 2.2, c[0] + 3, c[1] + 1.8, 'paper'); g.rect(c[0] - 0.5, c[1] - 3, c[0] + 0.5, c[1] + 2.5, 'book'); }
  if (R.item === 'shield') { const sx = hand[0] - (atk ? 2 : 1), sy = hand[1] - 2; g.ell(sx, sy, 6, 7.5, 'shield'); g.ell(sx, sy, 4.4, 5.8, 'shieldI'); g.rect(sx - 0.8, sy - 4, sx + 0.8, sy + 4, 'gold'); g.rect(sx - 3, sy - 1, sx + 3, sy + 0.6, 'gold'); }
}
for (const [id, R] of Object.entries(ROLE)) {
  const pal = { ...BASE, tunic: R.c, sleeve: R.coat || R.c, sleeveD: mix(R.coat || R.c, '#2a1846', 0.25), trim: R.trim, hair: R.hair, cape: R.cape || '#000000', apron: R.apron || '#000000', coat: R.coat || '#000000', cup: mix(R.c, '#140a1e', 0.3), shield: '#8a2e2a', shieldI: '#c8483e' };
  const frames = ['idle', 'attack', 'kneel', 'victory'].map((p, i) => { const g = new Grid(CW, CH, PADL + 1, PADT + 1); draw(g, R, p); return { img: render(g, pal, FLAT, { dither: true }), x: i * CW, y: 0 }; });
  write(`${OUT}/${id}.svg`, svg(frames, CW * 4, CH));
}
