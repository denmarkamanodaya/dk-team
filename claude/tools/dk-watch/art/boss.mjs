// dk-watch boss sprite (the goal), 100x100 px, facing right. Run through build.mjs. Output: ../sprites/boss.svg
import { Grid, render, svg, write } from './hd.mjs';
const OUT = process.argv[2];
const pal = { skin: '#5f9a7e', skinD: '#4a7d66', belly: '#e6d8a8', cape: '#ddd2a8', capeD: '#b8ab80', horn: '#efe6cc', frill: '#c03a56', frillD: '#8a2440',
  eye: '#ffd23f', pupil: '#1a0f20', mouth: '#5a1626', tooth: '#fffbe8', claw: '#f2ecd8', metal: '#b9c2cf', metalE: '#eef3fa', wood: '#6a4026', wrap: '#7a4a9a', spike: '#3e6e58' };
const FLAT = new Set(['pupil', 'tooth', 'mouth', 'metalE']);
const g = new Grid(100, 100, 2, 2);
// tail
g.cap(34, 64, 18, 74, 7, 'skinD', 4.5); g.cap(18, 74, 6, 66, 4.5, 'skinD', 2.6); g.cap(6, 66, 4, 56, 2.6, 'skinD', 1.4);
for (const [x, y] of [[26, 66], [18, 69], [11, 66], [6, 60]]) g.poly([[x - 2, y], [x - 4, y - 5], [x + 1, y - 1]], 'spike');
// tattered cape behind
g.poly([[30, 26], [56, 22], [50, 44], [44, 66], [40, 60], [36, 70], [32, 61], [27, 68], [24, 58], [20, 62], [22, 44]], 'cape');
g.poly([[34, 30], [48, 28], [40, 56], [34, 60], [30, 52]], 'capeD');
// far leg
g.ell(40, 70, 9, 8, 'skinD'); g.cap(38, 74, 34, 88, 4.5, 'skinD', 3.5); g.ell(32, 90, 7, 3, 'skinD');
for (const x of [26, 29, 32]) g.cap(x, 91, x - 2, 93, 0.9, 'claw');
// far arm reaching handle
g.cap(62, 38, 74, 50, 5, 'skinD', 4); g.cap(74, 50, 80, 60, 4, 'skinD', 3.5);
// torso
g.ell(51, 50, 19, 17, 'skin');
for (const [x, y] of [[38, 36], [44, 32], [50, 30]]) g.poly([[x - 3, y + 2], [x - 1, y - 5], [x + 2, y + 2]], 'spike');
g.ell(57, 58, 11, 12, 'belly');
for (let y = 50; y < 70; y += 4) g.each((x, yy) => yy >= y && yy < y + 1 && ((x - 57) / 11) ** 2 + ((yy - 58) / 12) ** 2 <= 1, 'cape');
// near leg
g.ell(60, 72, 10, 9, 'skin'); g.cap(62, 76, 66, 88, 5.5, 'skin', 4); g.ell(69, 91, 9, 3.4, 'skin');
for (const x of [74, 77, 79]) g.cap(x, 92, x + 2, 94, 1, 'claw');
// cleaver: handle then blade
g.cap(46, 70, 86, 58, 1.8, 'wood');
for (const t of [0.15, 0.25, 0.35, 0.45]) { const x = 46 + 40 * t, y = 70 - 12 * t; g.cap(x - 1, y - 2, x + 1, y + 2, 1, 'wrap'); }
g.poly([[80, 44], [97, 40], [99, 70], [94, 72], [91, 69], [88, 73], [85, 70], [82, 74], [80, 66]], 'metal');
g.poly([[80, 44], [97, 40], [97, 42], [81, 46]], 'metalE');
g.poly([[97, 42], [99, 70], [97.5, 70], [95.5, 43]], 'metalE');
// near arm: shoulder -> elbow -> hand on handle
g.cap(52, 38, 46, 56, 6, 'skin', 5); g.cap(46, 56, 58, 66, 5, 'skin', 4);
for (const t of [0.5, 0.65]) { const x = 46 + 12 * t, y = 56 + 10 * t; g.cap(x - 2.5, y + 3, x + 2, y - 3, 1.2, 'wrap'); }
g.ell(60, 66, 4.5, 4, 'skin');
for (const [x, y] of [[63, 63], [64, 66], [63, 69]]) g.cap(x, y, x + 2.5, y, 0.9, 'claw');
// neck, frill, head
g.cap(58, 34, 66, 22, 7, 'skin', 6);
for (const [x, y] of [[52, 10], [50, 18], [52, 26], [56, 6]]) g.poly([[62, 18], [x, y], [64, 22]], 'frill');
g.poly([[62, 18], [54, 14], [63, 21]], 'frillD');
g.cap(66, 13, 56, 2, 2.6, 'horn', 1.2); g.cap(70, 12, 66, 0, 2.2, 'horn', 1);
g.ell(70, 20, 10, 8, 'skin');
g.cap(76, 20, 90, 22, 5.5, 'skin', 4.2);
g.poly([[73, 27], [92, 29], [90, 34], [76, 33]], 'skinD');
g.poly([[76, 25], [91, 26], [91, 29], [75, 28]], 'mouth');
for (const x of [78, 82, 86, 89]) { g.poly([[x, 25], [x + 1.5, 25], [x + 0.7, 27.5]], 'tooth'); g.poly([[x + 1, 29], [x + 2.5, 29], [x + 1.7, 26.8]], 'tooth'); }
g.ell(74, 17, 2.2, 1.6, 'eye'); g.rect(74, 15.5, 75, 18.5, 'pupil');
g.cap(70, 14, 78, 15, 0.8, 'skinD');
g.put(88, 19, 'pupil');
const img = render(g, pal, FLAT, { dither: true, depth: 4 });
write(`${OUT}/boss.svg`, svg([{ img, x: 0, y: 0 }], img.w, img.h));
