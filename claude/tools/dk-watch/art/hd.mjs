// dk-watch pixel-art helpers. Detailed pixel sprites: shapes on a grid, shaded from a distance field (volume), dithered, selectively outlined.
import { writeFileSync } from 'node:fs';
export const h2r = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
export const r2h = (c) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export const mix = (a, b, t) => { const A = h2r(a), B = h2r(b); return r2h(A.map((v, i) => v + (B[i] - v) * t)); };
const segD = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1; let t = ((px - ax) * dx + (py - ay) * dy) / L; t = Math.max(0, Math.min(1, t)); return Math.hypot(px - ax - t * dx, py - ay - t * dy); };
const inPoly = (x, y, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { if ((p[i][1] > y) !== (p[j][1] > y) && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; } return c; };
export class Grid {
  constructor(w, h, ox = 0, oy = 0) { this.w = w; this.h = h; this.ox = ox; this.oy = oy; this.m = new Array(w * h).fill(null); }
  get(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? null : this.m[y * this.w + x]; }
  put(x, y, k) { x = Math.floor(x + this.ox); y = Math.floor(y + this.oy); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.m[y * this.w + x] = k; }
  each(f, k) { for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (f(x + 0.5 - this.ox, y + 0.5 - this.oy)) this.m[y * this.w + x] = k; }
  ell(cx, cy, rx, ry, k, clip) { this.each((x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 && (!clip || clip(x, y)), k); }
  rect(x0, y0, x1, y1, k) { this.each((x, y) => x >= x0 && x < x1 && y >= y0 && y < y1, k); }
  cap(ax, ay, bx, by, r, k, r2) { this.each((x, y) => { if (r2 === undefined) return segD(x, y, ax, ay, bx, by) <= r; const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L)); return segD(x, y, ax, ay, bx, by) <= r + (r2 - r) * t; }, k); }
  poly(p, k) { this.each((x, y) => inPoly(x, y, p), k); }
}
const BAYER = [[0, 2], [3, 1]];
const LIGHT = (() => { const v = [-0.55, -0.7, 0.75]; const n = Math.hypot(...v); return v.map((a) => a / n); })();
// pal: material -> base hex; flat: set of unshaded materials
export function render(g, pal, flat, opts = {}) {
  const W = g.w, H = g.h, d = new Array(W * H).fill(0), out = new Array(W * H).fill(null);
  const cap = opts.depth || 3;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = g.get(x, y); if (!k) continue;
    let best = cap;
    for (let r = 1; r <= cap && best === cap; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      if (g.get(x + dx, y + dy) !== k) { best = Math.min(best, r - 1 + Math.hypot(dx, dy) / r * 0.5); }
    }
    d[y * W + x] = best;
  }
  const D = (x, y, k) => (g.get(x, y) === k ? d[y * W + x] : 0);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = g.get(x, y); if (!k) continue;
    const base = pal[k];
    if (flat.has(k)) { out[y * W + x] = base; continue; }
    const gx = D(x + 1, y, k) - D(x - 1, y, k), gy = D(x, y + 1, k) - D(x, y - 1, k);
    let n = [-gx, -gy, 1.3]; const nl = Math.hypot(...n); n = n.map((a) => a / nl);
    let s = n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2];
    if (opts.dither) s += (BAYER[y % 2][x % 2] / 4 - 0.375) * 0.07;
    const t = s > 0.93 ? mix(base, '#fff8e6', 0.45) : s > 0.8 ? mix(base, '#fff1cc', 0.2) : s > 0.6 ? base : s > 0.4 ? mix(base, '#3a1e52', 0.28) : mix(base, '#1e0f30', 0.5);
    out[y * W + x] = t;
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (g.get(x, y)) continue;
    const nbs = [[0, -1], [-1, 0], [1, 0], [0, 1]].map(([dx, dy]) => g.get(x + dx, y + dy));
    const nb = nbs.find(Boolean); if (!nb) continue;
    const below = nbs[0];
    out[y * W + x] = opts.outline === 'black' || below ? '#140a1e' : mix(pal[nb], '#140a1e', 0.72);
  }
  return { w: W, h: H, px: out };
}
export function svg(parts, W, H) {
  let rects = '';
  for (const { img, x: ox, y: oy } of parts) for (let y = 0; y < img.h; y++) {
    let x = 0;
    while (x < img.w) { const c = img.px[y * img.w + x]; if (!c) { x++; continue; } let e = x; while (e < img.w && img.px[y * img.w + e] === c) e++; rects += `<rect x="${ox + x}" y="${oy + y}" width="${e - x}" height="1" fill="${c}"/>`; x = e; }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" shape-rendering="crispEdges">${rects}</svg>`;
}
export const write = (f, s) => writeFileSync(f, s);
