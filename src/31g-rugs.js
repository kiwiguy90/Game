/* ==========================================================================
   BLACKTHORN MANOR — 3g. THE CARPETS
   The carpets of the big rooms had been plain red with thin orange lines
   across them, the same square of pattern repeated to the edge. A house
   like this had Turkey carpets and, in the drawing room, something paler
   from Axminster: a wide border between guard stripes, a field covered
   with small flowers, a medallion in the middle with a pendant at each
   end, quarter-medallions in the corners, and a fringe at the two ends.

   Each colouring is drawn once, on one sheet, and laid whole over a
   carpet (not repeated): BM.layRug(B, cx, cz, w, d, y, style).
   ========================================================================== */
(function () {
'use strict';
const BM = window.BM, G = BM.G;

const WAYS = {
  // field, border, dark outline, cream, gold, a second colour, a third
  red:   { field: '#8a2a22', border: '#1b2746', dark: '#121829', cream: '#e3d5ad', gold: '#c2953a', two: '#5f7fa2', three: '#3f5d48' },
  blue:  { field: '#1e2d52', border: '#84281f', dark: '#10162a', cream: '#e3d5ad', gold: '#c2953a', two: '#a8443a', three: '#6f8fb0' },
  cream: { field: '#d6c6a0', border: '#9c4f52', dark: '#5a3a34', cream: '#efe5c8', gold: '#b98f45', two: '#6f8a66', three: '#b06a68' },
};
// (old vegetable dyes, fifty years in a shut house: each colour is drawn a third of the way to grey and a little darker. As
// first drawn they were the colours of a new toy, and the carpets shouted over the photographed boards and walls round them.)
for (const w in WAYS) for (const k in WAYS[w]) {
  const h = WAYS[w][k], r = parseInt(h.slice(1, 3), 16), g = parseInt(h.slice(3, 5), 16), b = parseInt(h.slice(5, 7), 16), l = 0.3 * r + 0.59 * g + 0.11 * b;
  const f = v => Math.max(0, Math.min(255, Math.round((v + (l - v) * 0.34) * 0.9))).toString(16).padStart(2, '0');
  WAYS[w][k] = '#' + f(r) + f(g) + f(b);
}
const made = {};

/* one small flower: four petals round a dot */
function flower(g, x, y, r, petal, heart) {
  g.fillStyle = petal;
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; g.beginPath(); g.arc(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.46, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = heart; g.beginPath(); g.arc(x, y, r * 0.34, 0, Math.PI * 2); g.fill();
}
/* a lozenge with a scalloped edge: the shape of a medallion */
function lozenge(g, cx, cy, rx, ry, n) {
  g.beginPath();
  for (let i = 0; i <= 96; i++) { const a = i / 96 * Math.PI * 2, k = 1 + 0.07 * Math.cos(a * n), c = Math.cos(a), s = Math.sin(a);
    // (between an ellipse and a diamond)
    const d = 1 / (Math.abs(c) + Math.abs(s)), e = 0.55 + 0.45 * d, x = cx + c * rx * e * k, y = cy + s * ry * e * k; i ? g.lineTo(x, y) : g.moveTo(x, y); }
  g.closePath();
}

function draw(way) {
  const C = WAYS[way], W = 870, H = 512;                      // drawn 870 by 512, the shape of a carpet; the sheet itself is 1024 by 512
  const K = BM.photoHalf ? 1 : 2;                               // (a sheet 2048 by 1024: a carpet nine metres long shows its small flowers; half that on a telephone)
  const c = document.createElement('canvas'); c.width = 1024 * K; c.height = 512 * K;
  const g = c.getContext('2d'); if (!g || !g.fillRect) return c;
  const rnd = BM.mulberry32(way.length * 131 + 7);
  g.scale(1024 * K / W, K);
  // the ground of the whole thing, and the fringe at the two ends
  g.fillStyle = C.cream; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(70,55,35,0.55)'; g.lineWidth = 1;
  for (let y = 2; y < H; y += 4) { g.beginPath(); g.moveTo(0, y); g.lineTo(9, y + (rnd() - 0.5) * 2); g.moveTo(W - 9, y + (rnd() - 0.5) * 2); g.lineTo(W, y); g.stroke(); }
  const F = 9;                                                  // the fringe's length
  g.fillStyle = C.dark; g.fillRect(F, 0, W - F * 2, H);
  // guard stripe, the main border, guard stripe
  const band = (inset, colour) => { g.fillStyle = colour; g.fillRect(F + inset, inset, W - F * 2 - inset * 2, H - inset * 2); };
  band(4, C.cream); band(9, C.dark); band(11, C.border);
  const B0 = 11, BW = 44;                                       // where the main border starts, and its width
  // the border's flowers and leaves, all the way round
  const along = (x0, y0, x1, y1, n) => { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
    if (i % 2) { flower(g, x, y, 11, C.cream, C.gold); }
    else { g.fillStyle = C.gold; g.beginPath(); g.moveTo(x, y - 12); g.lineTo(x + 9, y); g.lineTo(x, y + 12); g.lineTo(x - 9, y); g.closePath(); g.fill();
      g.fillStyle = C.two; g.beginPath(); g.moveTo(x, y - 7); g.lineTo(x + 5, y); g.lineTo(x, y + 7); g.lineTo(x - 5, y); g.closePath(); g.fill(); } } };
  const bx0 = F + B0 + BW / 2, bx1 = W - F - B0 - BW / 2, by0 = B0 + BW / 2, by1 = H - B0 - BW / 2;
  along(bx0 + 30, by0, bx1 - 30, by0, 18); along(bx0 + 30, by1, bx1 - 30, by1, 18);
  along(bx0, by0 + 30, bx0, by1 - 30, 10); along(bx1, by0 + 30, bx1, by1 - 30, 10);
  for (const [x, y] of [[bx0, by0], [bx1, by0], [bx0, by1], [bx1, by1]]) flower(g, x, y, 14, C.cream, C.two);
  // a running line each side of the flowers
  g.strokeStyle = C.gold; g.lineWidth = 1.5;
  for (const k of [5, BW - 5]) g.strokeRect(F + B0 + k, B0 + k, W - F * 2 - (B0 + k) * 2, H - (B0 + k) * 2);
  band(B0 + BW, C.dark); band(B0 + BW + 2, C.cream); band(B0 + BW + 7, C.dark); band(B0 + BW + 9, C.field);
  // (dots along the inner guard stripe)
  g.fillStyle = C.border;
  for (let x = F + B0 + BW + 14; x < W - F - B0 - BW - 8; x += 12) { g.fillRect(x, B0 + BW + 3.5, 3, 2.5); g.fillRect(x, H - B0 - BW - 6, 3, 2.5); }
  for (let y = B0 + BW + 14; y < H - B0 - BW - 8; y += 12) { g.fillRect(F + B0 + BW + 3.5, y, 2.5, 3); g.fillRect(W - F - B0 - BW - 6, y, 2.5, 3); }
  // the field: small flowers on a staggered grid, sprigs between them
  const fx0 = F + B0 + BW + 9, fx1 = W - fx0, fy0 = B0 + BW + 9, fy1 = H - fy0, cx = W / 2, cy = H / 2;
  g.save(); g.beginPath(); g.rect(fx0, fy0, fx1 - fx0, fy1 - fy0); g.clip && g.clip();
  let row = 0;
  for (let y = fy0 + 11; y < fy1 - 4; y += 17, row++) for (let x = fx0 + 11 + (row % 2) * 11; x < fx1 - 4; x += 22) {
    flower(g, x, y, 3.9, row % 2 ? C.cream : C.gold, row % 2 ? C.two : C.dark);
    g.strokeStyle = C.three; g.lineWidth = 0.9; g.beginPath(); g.moveTo(x + 4.5, y + 3); g.lineTo(x + 11, y + 8.5); g.moveTo(x - 4.5, y + 3); g.lineTo(x - 11, y + 8.5); g.stroke();
    g.fillStyle = C.three; g.beginPath(); g.arc(x + 11, y + 8.5, 1.3, 0, Math.PI * 2); g.fill();   // (a bud where the sprigs meet)
  }
  // quarter-medallions in the four corners
  for (const [qx, qy] of [[fx0, fy0], [fx1, fy0], [fx0, fy1], [fx1, fy1]]) {
    g.fillStyle = C.dark; lozenge(g, qx, qy, 96, 96, 8); g.fill(); g.fillStyle = C.border; lozenge(g, qx, qy, 90, 90, 8); g.fill();
    g.fillStyle = C.cream; lozenge(g, qx, qy, 56, 56, 8); g.fill(); g.fillStyle = C.two; lozenge(g, qx, qy, 50, 50, 8); g.fill();
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; flower(g, qx + Math.cos(a) * 72, qy + Math.sin(a) * 72, 6, C.cream, C.gold); }
  }
  g.restore();
  // the medallion, and a pendant at each end of it
  for (const s of [-1, 1]) { g.fillStyle = C.dark; lozenge(g, cx + s * 168, cy, 34, 26, 4); g.fill(); g.fillStyle = C.gold; lozenge(g, cx + s * 168, cy, 29, 21, 4); g.fill(); flower(g, cx + s * 168, cy, 9, C.cream, C.border);
    g.fillStyle = C.dark; g.fillRect(Math.min(cx + s * 122, cx + s * 138), cy - 3, 16, 6); }
  g.fillStyle = C.dark; lozenge(g, cx, cy, 138, 112, 12); g.fill();
  g.fillStyle = C.border; lozenge(g, cx, cy, 131, 105, 12); g.fill();
  g.fillStyle = C.cream; lozenge(g, cx, cy, 104, 82, 12); g.fill();
  g.fillStyle = C.two; lozenge(g, cx, cy, 98, 76, 12); g.fill();
  g.fillStyle = C.dark; lozenge(g, cx, cy, 62, 48, 8); g.fill();
  g.fillStyle = C.field; lozenge(g, cx, cy, 57, 43, 8); g.fill();
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; flower(g, cx + Math.cos(a) * 116, cy + Math.sin(a) * 92, 6.5, C.cream, C.gold); }
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; flower(g, cx + Math.cos(a) * 78, cy + Math.sin(a) * 60, 5.5, C.gold, C.dark); }
  flower(g, cx, cy, 20, C.cream, C.gold);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.39; flower(g, cx + Math.cos(a) * 36, cy + Math.sin(a) * 27, 4.5, C.gold, C.cream); }
  // fifty years of feet: the pile's weave, a paler path worn across it, a few stains
  for (let i = 0; i < 9000; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(0,0,0,0.07)' : 'rgba(255,240,210,0.05)'; g.fillRect(F + rnd() * (W - F * 2), rnd() * H, 1 + rnd() * 2.5, 1); }
  if (g.createRadialGradient) for (let i = 0; i < 7; i++) { const x = W * (0.2 + rnd() * 0.6), y = H * (0.25 + rnd() * 0.5), r = 50 + rnd() * 90, gr = g.createRadialGradient(x, y, 4, x, y, r);
    gr.addColorStop(0, 'rgba(226,210,176,0.13)'); gr.addColorStop(1, 'rgba(226,210,176,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  // the knots themselves: every dot of the sheet a little lighter or darker than the next, and row under row of them, so
  // that close to it is wool and not paint
  const id = g.getImageData ? g.getImageData(0, 0, c.width, c.height) : null, d = id && id.data;
  if (d && d.length === c.width * c.height * 4) {
    for (let i = 0, n = 0; i < d.length; i += 4, n++) {
      const row = (n / c.width) | 0, col = n - row * c.width, k = 0.86 + rnd() * 0.2 - (row & 1) * 0.045 - (col & 1) * 0.025;
      d[i] *= k; d[i + 1] *= k; d[i + 2] *= k;
    }
    g.putImageData(id, 0, 0);
  }
  return c;
}

BM.rugSheet = draw;                                           // (for looking at a sheet by itself)
BM.rugMat = function (way) {
  way = WAYS[way] ? way : 'red';
  if (made[way]) return made[way];
  const t = new THREE.CanvasTexture(draw(way)); t.anisotropy = 8; t.encoding = THREE.sRGBEncoding;   // (its colours as they were drawn: read as they stood, they came out pale and chalky)
  const m = new THREE.MeshPhongMaterial({ map: t, color: 0xd8d2cc, shininess: 1, specular: 0x000000 }); m.userData.unique = true;   // (a little under its drawn brightness: wool, in a shut house)
  return made[way] = m;
};
/* laid whole over a carpet w by d, its top at y; turn: its long side along z */
BM.layRug = function (B, cx, cz, w, d, y, way, turn) {
  const m = B.mesh(G.ground, BM.rugMat(way), cx, y, cz, turn ? d : w, 1, turn ? w : d, turn ? Math.PI / 2 : 0);
  m.receiveShadow = true; return m;
};
})();
