/* ==========================================================================
   BLACKTHORN MANOR — 3f. LINEN
   A towel hung over a rail is not a board. It goes up the back of the rail,
   over it, and down the front, a finger thick, with the long soft creases a
   towel hangs in (deeper towards the hem) and a hem that is never quite
   straight.

   BM.towel(B, mat, x, y, z, w, front, { back, r, ry }) hangs one over a rail
   whose middle is at x, y, z: w wide, front long down the side you see, back
   long behind (0.8 of the front unless given); r is how far its middle
   stands off the rail's (the rail's half thickness and a little); ry turns
   its front to face the room (0: towards +z).

   A coat or a robe on a hook hangs from its collar: the shoulders slump, the
   body falls in a few long folds, and the sleeves hang empty at its sides.
   BM.coat(B, mat, x, y, z, ry, { len }) hangs one from a hook at x, y, z.
   ========================================================================== */
(function () {
'use strict';
const BM = window.BM;
const G = BM.G;

function towelGeo(w, front, back, r) {
  return BM.statuaryGeo('towel:' + [w, front, back, r].join(':'), () => {
    const NX = Math.max(6, Math.round(w / 0.06)), T = 0.011, NB = 3, NF = 4, NR = 6;   // (a few hundred triangles: it is a towel)
    // the way it runs: up the back, over the rail, down the front. n is the way its outside faces; k how freely it hangs there
    const path = [];
    for (let i = 0; i <= NB; i++) path.push({ y: -back * (1 - i / NB), z: -r, ny: 0, nz: -1, k: (1 - i / NB) * 0.25 });
    for (let i = 1; i < NF; i++) { const a = Math.PI - i / NF * Math.PI; path.push({ y: Math.sin(a) * r, z: Math.cos(a) * r, ny: Math.sin(a), nz: Math.cos(a), k: 0 }); }
    for (let i = 0; i <= NR; i++) path.push({ y: -front * i / NR, z: r, ny: 0, nz: 1, k: i / NR });
    const NP = path.length, pos = [], uv = [], idx = [], row = NX + 1;
    let len = 0;
    for (let side = 0; side < 2; side++) {                      // its outside, then its inside
      len = 0;
      for (let j = 0; j < NP; j++) {
        const p = path[j]; if (j) len += Math.hypot(p.y - path[j - 1].y, p.z - path[j - 1].z);
        for (let i = 0; i <= NX; i++) {
          const x = (i / NX - 0.5) * w;
          const crease = p.k * (0.010 * Math.sin(x / 0.24 * 6.2832 + 0.6 + front * 3) + 0.005 * Math.sin(x / 0.41 * 6.2832 + 2.1));
          const hem = p.k * p.k * 0.007 * Math.sin(x / 0.33 * 6.2832 + 1 + back * 5);
          const o = (side ? -1 : 1) * T / 2;
          pos.push(x, p.y + p.ny * o - hem, p.z + p.nz * o + crease * (p.nz < 0 ? -1 : 1));
          uv.push(x / 0.4, len / 0.4);
        }
      }
    }
    const O = (j, i) => j * row + i, I = (j, i) => NP * row + j * row + i;
    for (let j = 0; j < NP - 1; j++) for (let i = 0; i < NX; i++) {
      idx.push(O(j, i), O(j + 1, i), O(j, i + 1), O(j, i + 1), O(j + 1, i), O(j + 1, i + 1));     // the outside
      idx.push(I(j, i), I(j, i + 1), I(j + 1, i), I(j, i + 1), I(j + 1, i + 1), I(j + 1, i));     // the inside
    }
    for (let j = 0; j < NP - 1; j++) {                          // its two edges
      idx.push(O(j, 0), I(j, 0), O(j + 1, 0), O(j + 1, 0), I(j, 0), I(j + 1, 0));
      idx.push(O(j, NX), O(j + 1, NX), I(j, NX), O(j + 1, NX), I(j + 1, NX), I(j, NX));
    }
    for (let i = 0; i < NX; i++) {                              // and its two hems
      idx.push(O(0, i), O(0, i + 1), I(0, i), O(0, i + 1), I(0, i + 1), I(0, i));
      idx.push(O(NP - 1, i), I(NP - 1, i), O(NP - 1, i + 1), O(NP - 1, i + 1), I(NP - 1, i), I(NP - 1, i + 1));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  });
}

const coatGeo = () => BM.statuaryGeo('coat', () => {
  const P = [[0.001, 0], [0.19, 0], [0.2, 0.02], [0.2, 0.3], [0.205, 0.55], [0.21, 0.7], [0.19, 0.78], [0.12, 0.83], [0.07, 0.86], [0.06, 0.9], [0.001, 0.9]];
  const g = new THREE.LatheGeometry(P.map(p => new THREE.Vector2(p[0], p[1])), 24), pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) { const px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i), r = Math.hypot(px, pz); if (r < 0.01) continue;
    const a = Math.atan2(pz, px), k = 1 + ((0.012 + 0.03 * (1 - py / 0.9)) * Math.sin(a * 5 + py * 2.2) - 0.02 * (1 - py / 0.9)) / r; pos.setXYZ(i, px * k, py, pz * k); }
  g.computeVertexNormals(); return g; });
BM.coat = function (B, mat, x, y, z, ry, o) {
  const len = (o && o.len) || 0.9, k = len / 0.9, c = Math.cos(ry || 0), sn = Math.sin(ry || 0);
  const body = B.mesh(coatGeo(), mat, x, y - len, z, 1, k, 0.32, ry || 0);
  for (const e of [-1, 1]) B.mesh(BM.G.cyl, mat, x + c * e * 0.2 + sn * 0.012, y - 0.47 * k, z - sn * e * 0.2 + c * 0.012, 0.085, 0.58 * k, 0.07, ry || 0);
  if (!(o && o.plain)) {
    // a coat and not a robe: its collar turned down round the neck, two lapels, the front edge lapped over and three buttons on it.
    // (Without them it was a smooth shape with two tubes at its sides, and from the front it read as a paper cut-out.)
    const P = (lx, ly, lz) => [x + c * lx + sn * lz, y + ly * k, z - sn * lx + c * lz], r = ry || 0;
    { const p = P(0, -0.05, 0.004); B.mesh(BM.G.cyl, mat, p[0], p[1], p[2], 0.18, 0.055 * k, 0.1, r); }
    for (const e of [-1, 1]) { const p = P(e * 0.046, -0.24, 0.066), m = B.mesh(BM.G.box, mat, p[0], p[1], p[2], 0.07, 0.2 * k, 0.014, r); m.rotation.set(0, r, -e * 0.24, 'YXZ'); m.updateMatrix(); }
    { const p = P(0.012, -0.645, 0.0695); B.mesh(BM.G.box, 'black', p[0], p[1], p[2], 0.006, 0.63 * k, 0.006, r); }
    for (const by of [-0.4, -0.55, -0.7]) { const p = P(0.04, by, 0.073), m = B.mesh(BM.G.cyl, 'black', p[0], p[1], p[2], 0.026, 0.008, 0.026); m.rotation.set(Math.PI / 2, r, 0, 'YXZ'); m.updateMatrix(); }
  }
  return body;
};

/* A bowler hat: a brim, a crown and its dome. */
BM.bowler = function (B, x, y, z) {
  B.mesh(BM.G.cyl, 'black', x, y + 0.006, z, 0.3, 0.012, 0.27); B.mesh(BM.G.cyl, 'black', x, y + 0.052, z, 0.2, 0.08, 0.18); B.mesh(BM.G.sphere, 'black', x, y + 0.09, z, 0.2, 0.085, 0.18);
};

/* Wicker: willow rods woven over upright stakes, each rod over one stake and under the next, the rows stepped. */
BM.TEX_EXTRA = BM.TEX_EXTRA || {};
BM.TEX_EXTRA.wicker = { size: 128, draw(g, s, r) {
  g.fillStyle = '#2e1f10'; g.fillRect(0, 0, s, s);
  const rows = 16, cols = 8, rh = s / rows, cw = s / cols;
  for (let j = 0; j < rows; j++) for (let i = (j % 2); i < cols + 2; i += 2) {
    const v = 150 + Math.round(r() * 45), y = j * rh, x = (i - 1) * cw + cw * 0.5 - cw * 0.92;
    const gr = g.createLinearGradient(0, y, 0, y + rh);
    gr.addColorStop(0, 'rgb(' + Math.round(v * 0.5) + ',' + Math.round(v * 0.37) + ',' + Math.round(v * 0.2) + ')');
    gr.addColorStop(0.42, 'rgb(' + v + ',' + Math.round(v * 0.77) + ',' + Math.round(v * 0.46) + ')');
    gr.addColorStop(1, 'rgb(' + Math.round(v * 0.45) + ',' + Math.round(v * 0.33) + ',' + Math.round(v * 0.18) + ')');
    g.fillStyle = gr; g.fillRect(x, y + 0.5, cw * 1.84, rh - 1);
    for (const e of [x, x + cw * 1.84 - 2]) { g.fillStyle = 'rgba(20,12,4,0.45)'; g.fillRect(e, y + 0.5, 2, rh - 1); }   // (where it dips under the next stake)
  }
} };
BM.MAT_EXTRA = BM.MAT_EXTRA || {};
BM.MAT_EXTRA.wicker = [0xffffff, 'wicker', 5, 10, { bump: 2 }];
// overcoat cloth: a dark loden green, woven (the pale green of the cushions had made a mint-green overcoat)
BM.MAT_EXTRA.coatLoden = [0x070d09, null, 0, 4];   // (colours here are taken as light, not as paint: 0x1b2a20 came out the green of a billiard table)
if (BM.PBR) Object.assign(BM.PBR, { coatLoden: { p: 'linen', local: true, s: 0.4, r: 1.4, macro: 0.1 } });
/* A wicker tub chair for a conservatory: a round woven base, the back coming up out of it in one sweep and running down
   into the arms, a cushion in the seat. (It had been an armchair of plain white blocks.) Its front is toward +z before
   it is turned. */
BM.wickerChair = function (B, x, y, z, ry) {
  const geo = BM.statuaryGeo('wickerTub', () => {
    const R = 0.33, T = 0.028, N = 26, MAX = 2.25, base = 0.38, pos = [], idx = [];
    const top = a => 0.44 + 0.46 * (a < 0.3 ? 1 : a < 0.55 ? 1 - (a - 0.3) / 0.25 * 0.5 : a < 0.9 ? 0.5 : 0.5 - (a - 0.9) / 0.1 * 0.3);
    // four rings of points along the sweep: outer foot, outer top, inner top, inner foot
    for (let i = 0; i <= N; i++) {
      const th = -MAX + 2 * MAX * i / N, h = top(Math.abs(th) / MAX), sx = Math.sin(th), cz = -Math.cos(th);
      pos.push(sx * R, base, cz * R, sx * (R + 0.012), h, cz * (R + 0.012), sx * (R - T), h, cz * (R - T), sx * (R - T), base, cz * (R - T));
    }
    for (let i = 0; i < N; i++) { const a = i * 4, b = a + 4;
      idx.push(a, b, a + 1, a + 1, b, b + 1);             // the outside
      idx.push(a + 1, b + 1, a + 2, a + 2, b + 1, b + 2);  // the rolled top edge
      idx.push(a + 2, b + 2, a + 3, a + 3, b + 2, b + 3);  // the inside
    }
    for (const e of [0, N * 4]) { const f = e ? [e, e + 3, e + 1, e + 1, e + 3, e + 2] : [e, e + 1, e + 3, e + 1, e + 2, e + 3]; idx.push(...f); }   // the two ends, at the front of the arms
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2));
    g.setIndex(idx); const flat = g.toNonIndexed(); flat.computeVertexNormals(); return flat;
  });
  const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = ry || 0; grp.matrixAutoUpdate = false; grp.updateMatrix(); B.root.add(grp);
  B.mesh(geo, 'wicker', 0, 0, 0, 1, 1, 1, 0, grp);
  B.mesh(G.cyl, 'wicker', 0, 0.225, 0, 0.66, 0.35, 0.66, 0, grp);                 // the round base, woven down to the floor
  B.mesh(G.cyl, 'wicker', 0, 0.045, 0, 0.6, 0.03, 0.6, 0, grp);                   // its foot rim
  B.mesh(G.cyl, 'fabricCream', 0, 0.435, 0.01, 0.56, 0.08, 0.56, 0, grp);         // the seat cushion
  { const c = B.mesh(G.sphere, 'fabricCream', 0, 0.62, -0.22, 0.4, 0.3, 0.1, 0, grp); c.rotation.x = -0.2; c.updateMatrix(); }   // and one at the back
  for (const [u, v] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) B.mesh(G.post, 'wood', u, 0.015, v, 0.04, 0.03, 0.04, 0, grp);
  return grp;
};
/* Hay, and the straw of a stable's bedding: dry stalks lying every way over one another, gold where the light catches one and
   dark in between. (They had been a plain fawn colour: a rack of hay was a smooth block, a bale a box.) */
BM.TEX_EXTRA.hay = { size: 128, draw(g, s, r) {
  g.fillStyle = '#6f5c32'; g.fillRect(0, 0, s, s);
  const tones = ['#c9b370', '#b39a58', '#dcc888', '#a48c4e', '#8f7a45', '#e6d59a'];
  for (let i = 0; i < 1500; i++) {
    const x = r() * s, y = r() * s, a = r() * Math.PI, l = 8 + r() * 30, dx = Math.cos(a) * l, dy = Math.sin(a) * l;
    g.strokeStyle = i < 500 ? 'rgba(40,30,12,0.5)' : tones[Math.floor(r() * tones.length)]; g.lineWidth = i < 500 ? 2 : 0.8 + r() * 1.2;
    // (drawn again a tile away where a stalk runs off an edge, so the sheet repeats without a seam)
    const wx = x + dx > s ? -s : x + dx < 0 ? s : 0, wy = y + dy > s ? -s : y + dy < 0 ? s : 0;
    const line = (ox, oy) => { g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + dx + ox, y + dy + oy); g.stroke(); };
    line(0, 0); if (wx) line(wx, 0); if (wy) line(0, wy); if (wx && wy) line(wx, wy);
  }
} };
BM.MAT_EXTRA.hay = [0xd9c88f, 'hay', 2.4, 3, { bump: 2 }];
/* A baled face: the stalks pressed flat and lying mostly one way, a few strays across them, dark between the layers. */
BM.TEX_EXTRA.bale = { size: 256, draw(g, s, r) {
  g.fillStyle = '#4f4424'; g.fillRect(0, 0, s, s);
  const tones = ['#b8a865', '#a39558', '#cdbf7e', '#8f8449', '#7d7440', '#d9cc90', '#9aa05c', '#aa9a5a'];
  for (let i = 0; i < 3400; i++) {
    const x = r() * s, y = r() * s, a = r() < 0.12 ? r() * Math.PI : (r() - 0.5) * 0.5, l = 14 + r() * 70, dx = Math.cos(a) * l, dy = Math.sin(a) * l;
    g.strokeStyle = i < 800 ? 'rgba(30,24,10,0.5)' : tones[Math.floor(r() * tones.length)]; g.lineWidth = i < 800 ? 2.2 : 0.9 + r() * 1.3;
    const wx = x + dx > s ? -s : x + dx < 0 ? s : 0, wy = y + dy > s ? -s : y + dy < 0 ? s : 0;
    const line = (ox, oy) => { g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + dx + ox, y + dy + oy); g.stroke(); };
    line(0, 0); if (wx) line(wx, 0); if (wy) line(0, wy); if (wx && wy) line(wx, wy);
  }
} };
BM.MAT_EXTRA.bale = [0xc4b87e, 'bale', 2.0, 3, { bump: 2 }];
BM.MAT_EXTRA.straw = [0xf0e3b0, 'hay', 1.8, 4, { bump: 2 }];
/* Perforated zinc: the dull grey sheet, pricked all over with small holes, that fills the doors of a meat safe. */
BM.TEX_EXTRA.zinc = { size: 64, draw(g, s, r) {
  g.fillStyle = '#aeb3ae'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 90; i++) { const v = 150 + Math.round(r() * 50); g.fillStyle = 'rgba(' + v + ',' + (v + 4) + ',' + v + ',0.25)'; g.fillRect(r() * s, r() * s, 3 + r() * 9, 1 + r() * 2); }
  const n = 8, c = s / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = (i + 0.5 + (j % 2 ? 0.5 : 0)) * c % s, y = (j + 0.5) * c;
    g.fillStyle = '#23261f'; g.beginPath(); g.arc(x, y, 1.7, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(235,240,235,0.5)'; g.beginPath(); g.arc(x + 0.9, y + 0.9, 1.9, 0.2, 1.4); g.fill();
  }
} };
BM.MAT_EXTRA.zinc = [0xffffff, 'zinc', 9, 24, { bump: 1 }];

/* A packing crate: boarded sides, battens down its corners and round its top and bottom, two across the lid.
   x, z its middle, y0 what it stands on. */
BM.crate = function (B, x, y0, z, sx, sy, sz, mat) {
  const b = 0.05, p = 0.012;
  B.box(mat || 'boards', x, y0 + sy / 2, z, sx - 2 * p, sy - 0.006, sz - 2 * p);
  for (const ex of [-1, 1]) for (const ez of [-1, 1]) B.box('wood', x + ex * (sx - b) / 2, y0 + sy / 2, z + ez * (sz - b) / 2, b, sy, b);
  for (const y of [y0 + b / 2, y0 + sy - b / 2]) {
    for (const ez of [-1, 1]) B.box('wood', x, y, z + ez * (sz - p) / 2, sx - 2 * b, b, p);
    for (const ex of [-1, 1]) B.box('wood', x + ex * (sx - p) / 2, y, z, p, b, sz - 2 * b);
  }
  for (const e of [-1, 1]) B.box('wood', x + e * sx * 0.25, y0 + sy + 0.006, z, b * 1.4, 0.012, sz);
};

BM.towel = function (B, mat, x, y, z, w, front, o) {
  o = o || {};
  const back = o.back === undefined ? Math.round(front * 80) / 100 : o.back, r = o.r || 0.03;
  return B.mesh(towelGeo(w, front, back, r), mat, x, y, z, 1, 1, 1, o.ry || 0);
};
})();
