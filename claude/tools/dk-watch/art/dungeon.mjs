// dk-watch battle backdrop, 320x200 px shown at 4x: far.svg (wall, blurred by the page) and near.svg (floor).
// Run through build.mjs. Torch positions here must match the glow spots in index.html.
import { write, mix } from './hd.mjs';
const OUT = process.argv[2], W = 320, H = 200;
let seed = 11; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
const layer = () => new Array(W * H).fill(null);
const set = (L, x, y, c) => { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < W && y < H) L[y * W + x] = c; };
const toSvg = (L) => { let r = ''; for (let y = 0; y < H; y++) { let x = 0; while (x < W) { const c = L[y * W + x]; if (!c) { x++; continue; } let e = x; while (e < W && L[y * W + e] === c) e++; r += `<rect x="${x}" y="${y}" width="${e - x}" height="1" fill="${c}"/>`; x = e; } } return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" shape-rendering="crispEdges">${r}</svg>`; };
// brick fill helper: region test, base colour, brick w/h, darken by y
function bricks(L, test, base, bw = 10, bh = 5, shadeTop = 0) {
  const tint = {};
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!test(x, y)) continue;
    const row = Math.floor(y / bh), off = row % 2 ? bw / 2 : 0, col = Math.floor((x + off) / bw), key = row + ':' + col;
    if (!(key in tint)) tint[key] = (rnd() - 0.5) * 0.22;
    const t = tint[key], mortar = y % bh === 0 || (x + off) % bw === 0;
    const top = y % bh === 1 && !mortar, edgeR = (x + off) % bw === bw - 1;
    let c = mortar ? mix(base, '#1e140c', 0.55) : t > 0 ? mix(base, '#fff0c8', t) : mix(base, '#1e140c', -t);
    if (top) c = mix(c, '#fff0c8', 0.18); if (edgeR && !mortar) c = mix(c, '#1e140c', 0.2);
    if (shadeTop) c = mix(c, '#140c06', Math.max(0, (shadeTop - y) / shadeTop) * 0.6);
    set(L, x, y, c);
  }
}
const far = layer();
// back wall
bricks(far, (x, y) => y < 120, '#7a5c3a', 10, 5, 70);
// arches (dark openings with lit rim)
for (const [ax, aw, ay] of [[42, 34, 52], [128, 30, 58], [205, 26, 62]]) {
  const cx = ax + aw / 2, r = aw / 2;
  for (let y = ay - r; y < 112; y++) for (let x = ax - 3; x < ax + aw + 3; x++) {
    const inside = (y >= ay && x >= ax && x < ax + aw) || (y < ay && Math.hypot(x - cx, y - ay) < r);
    const rim = !inside && ((y >= ay && x >= ax - 3 && x < ax + aw + 3) || (y < ay && Math.hypot(x - cx, y - ay) < r + 3));
    if (inside) set(far, x, y, mix('#2a2a1a', '#4a5030', Math.max(0, (y - ay + r) / 90)));
    else if (rim) set(far, x, y, (Math.floor(Math.atan2(y - ay, x - cx) * 6) + Math.floor(y / 4)) % 2 ? '#9a7a52' : '#8a6c48');
  }
}
// far pillars
for (const px of [100, 180, 262]) {
  for (let y = 18; y < 118; y++) for (let x = px; x < px + 12; x++) set(far, x, y, x < px + 3 ? '#b08a5c' : x > px + 9 ? '#5e4528' : (y % 9 === 0 ? '#6e5232' : '#94744c'));
  for (let y = 12; y < 18; y++) for (let x = px - 3; x < px + 15; x++) set(far, x, y, y === 12 ? '#c29a68' : x > px + 11 ? '#5e4528' : '#a07e52');
  for (let y = 112; y < 120; y++) for (let x = px - 3; x < px + 15; x++) set(far, x, y, y === 112 ? '#c29a68' : '#86663f');
}
// stairs on the right
for (let s = 0; s < 8; s++) { const y0 = 84 + s * 4, x0 = 236 - s * 3; for (let y = y0; y < y0 + 4; y++) for (let x = x0; x < W; x++) set(far, x, y, y === y0 ? '#c4a070' : y === y0 + 3 ? '#5a4228' : '#9a7a50'); }
// torch brackets + flames
const torches = [[88, 74], [170, 80], [250, 70]];
for (const [tx, ty] of torches) {
  for (let y = ty; y < ty + 8; y++) set(far, tx, y, '#3a2a1a'); set(far, tx - 1, ty, '#3a2a1a'); set(far, tx + 1, ty, '#3a2a1a');
  for (const [dx, dy, c] of [[0, -1, '#ff9a2a'], [-1, -1, '#ff7a1a'], [1, -1, '#ff7a1a'], [0, -2, '#ffd23f'], [-1, -2, '#ff9a2a'], [1, -2, '#ff9a2a'], [0, -3, '#fff3b0'], [0, -4, '#ffd23f'], [0, -5, '#ff9a2a']]) set(far, tx + dx, ty + dy, c);
}
// floor (perspective tiles) on near layer
const near = layer(), VX = 160, VY = -60, FY = 112;
for (let y = FY; y < H; y++) for (let x = 0; x < W; x++) {
  const depth = (y - VY) / (H - VY), wx = VX + (x - VX) / depth;
  const rowv = Math.log(y - VY) * 22, row = Math.floor(rowv), col = Math.floor(wx / 26);
  const fr = rowv - row, fc = wx / 26 - col;
  const k = (row * 7 + col * 13) % 5, cracked = ((row * 31 + col * 17) % 11) === 0;
  let c = ['#9a7650', '#8e6c48', '#a47e56', '#94724c', '#8a6844'][(k + 5) % 5];
  if (cracked) c = '#6e5234';
  if (fr < 0.12 || fc < 0.06) c = '#5a4128'; else if (fr < 0.25) c = mix(c, '#fff0c8', 0.15);
  c = mix(c, '#140c06', Math.max(0, 1 - (y - FY) / 40) * 0.35);
  set(near, x, y, c);
}
for (let i = 0; i < 40; i++) { const x = rnd() * W, y = FY + 6 + rnd() * 70; set(near, x, y, '#5a4128'); set(near, x + 1, y, '#c09868'); }
// rubble blocks
for (const [bx, by, s] of [[22, 168, 6], [286, 158, 5], [140, 176, 4], [300, 182, 7]]) for (let y = by; y < by + s; y++) for (let x = bx; x < bx + s + 2; x++) set(near, x, y, y === by ? '#c4a070' : x >= bx + s ? '#5a4228' : '#94744c');
// front ledge
for (let y = 188; y < H; y++) for (let x = 0; x < W; x++) { const brick = Math.floor((x + (y > 194 ? 6 : 0)) / 12); set(near, x, y, y === 188 ? '#d0aa78' : (x + (y > 194 ? 6 : 0)) % 12 === 0 || y === 194 ? '#5a4128' : brick % 3 ? '#a8845a' : '#9a784e'); }
write(`${OUT}/far.svg`, toSvg(far)); write(`${OUT}/near.svg`, toSvg(near));
