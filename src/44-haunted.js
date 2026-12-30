/* ==========================================================================
   BLACKTHORN MANOR — 6c. THE GARDEN
   The grounds as a country-house garden is kept: great trees on the lawns
   with the walks passing under them, lesser trees and dark conifers among
   them, borders against the house set out tall-at-the-back in repeated
   drifts, shrubbery inside the boundary wall, ferns and rough grass in the
   shade, ivy on the walls, and crows in the branches.
   Every tree, shrub, flower and fern is a scanned one (33-plants); the ivy,
   the fallen leaves and the toadstools are still made of primitives.
   ========================================================================== */
(function () {
'use strict';
const BM = window.BM;
const G = BM.G;
const UP = new THREE.Vector3(0, 1, 0);
const _q = new THREE.Quaternion(), _d = new THREE.Vector3(), _m = new THREE.Vector3();

/* A cylinder from a to b (both [x,y,z]) of radius r. */
function limb(B, mat, a, b, r, geo) {
  _d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = _d.length();
  if (len < 1e-3) return null;
  _d.divideScalar(len);
  const m = new THREE.Mesh(geo || G.post, BM.M(mat));
  m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  m.quaternion.copy(_q.setFromUnitVectors(UP, _d));
  m.scale.set(r * 2, len, r * 2);
  m.matrixAutoUpdate = false; m.updateMatrix();
  B.root.add(m);
  return m;
}
/* A crooked limb: two segments with a kink, returns the tip. */
function crooked(B, mat, a, dir, len, r0, r1, rnd) {
  const k = [a[0] + dir[0] * len * 0.5 + (rnd() - 0.5) * len * 0.25, a[1] + dir[1] * len * 0.5 + (rnd() - 0.5) * len * 0.15, a[2] + dir[2] * len * 0.5 + (rnd() - 0.5) * len * 0.25];
  const t = [a[0] + dir[0] * len, a[1] + dir[1] * len - len * 0.12 * rnd(), a[2] + dir[2] * len];
  limb(B, mat, a, k, r0);
  limb(B, mat, k, t, (r0 + r1) / 2);
  return t;
}
BM.limb = limb;
function norm(v) { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }

/* A garden tree: one of the scanned trees (33-plants), at the size it is planted. `s` is how big a tree is wanted
   (about 1; the small trees of the walled garden ask for half), `kind` which: 'avenue' the upright young standard,
   'old' the gnarled spreading one, otherwise any of the three. Returns its perches: branch ends up in the crown. */
const KINDS = [['island_tree_01', 1.8], ['island_tree_02', 2.0], ['tree_small_02', 1.75]];
BM.gardenTree = function (B, x, z, s, game, seed, kind) {
  const rnd = BM.mulberry32(Math.floor(x * 73 + z * 131 + (seed || 0) * 7) | 0);
  const k = kind === 'avenue' ? KINDS[2] : kind === 'old' ? KINDS[0] : KINDS[Math.floor(rnd() * 3)];
  const mul = Math.min(s / 0.8, 0.8 + 0.25 * s) * (kind === 'avenue' ? 1 : 0.92 + rnd() * 0.16);
  const t = B.plant(k[0], x, z, k[1] * mul, rnd() * 6.283);
  const rec = { x, z, s, tips: t ? t.tips : [], h: t ? t.h : 0, r: t ? t.r : 0, kind: k[0] };
  if (game) (game.deadTrees = game.deadTrees || []).push(rec);
  return rec.tips;
};
BM.deadTree = BM.gardenTree;   // (the name the lane, the courtyard and the rest of the grounds still plant by)

/* A dark conifer: a scanned fir, planted young. */
function conifer(B, x, z, s, game) {
  const t = B.plant('fir_b', x, z, s, (x * 7 + z * 3) % 6.283);
  if (t && game) (game.deadTrees = game.deadTrees || []).push({ x, z, s, tips: t.tips, h: t.h, r: t.r, kind: 'fir_b' });
  return t;
}
BM.conifer = conifer;

BM.buildHauntedGarden = function (B, game) {
  B.zone = 'exterior'; B.levelName = 'ground'; B.room = 'grounds';
  const P = B.phys, rnd = BM.mulberry32(666);
  /* ---- where planting must not go ---- */
  const rects = [
    [-28, 28, -36, 21],        // the house, its walled garden and the walk round them
    [-16, -4, 78, 101],        // lodge
    [24, 52, -8, 10.5],        // the coach house and its yard
    [-55, -24, -30, -18],      // the glass house and its walk
    [-61, -24, -7, 14],        // the stables, the yard and the walk to them
    [24, 64, -52, -9],         // the lake, the boathouse, the jetty and the walks to them
    [48, 58, 50, 80],          // the folly and the walk out to it
    [-55, -24, -51, -30.4],    // the ice house and the walk out to it
    [14, 58, 50.5, 54.5],
    [14, 18, 50.5, 62],
    [-34, -25, -6, 4],         // shed
    [-61, -38, 27, 50],        // maze
    [29, 47, 29, 45],          // cemetery
    [47, 63, 28, 48],          // the chapel, and the path round to it
    [31, 49, 12, 27.5],        // the mausoleum
    [-21, 21, -53.5, -31],     // the tennis court
    [-51, -19.4, 50.5, 75.5],  // the pool garden (trees stand clear of it by their own radius: 1.5 m beyond)
    [-8, 8, 26, 101],          // the avenue and the gates
    [-64, 64, 85, 101],        // the boundary wall and the lane
    [33, 43, 21, 29.5],        // the mausoleum
  ];
  const circles = [[0, 24, 12], [37, 63, 11.5], [48.7, 37, 2.5], [-13, 31, 3]];
  const paths = P.paths.filter(p => p.pts);
  const nearPath = (x, z, m) => paths.some(p => {
    for (let i = 0; i < p.pts.length - 1; i++) {
      const [ax, az] = p.pts[i], [bx, bz] = p.pts[i + 1];
      const vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz;
      const t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / L2));
      if (Math.hypot(x - ax - vx * t, z - az - vz * t) < p.w / 2 + m) return true;
    }
    return false;
  });
  const placed = [];
  const free = (x, z, r, spacing) => {
    if (Math.abs(x) > 62 || z < -52 || z > 84) return false;
    if (rects.some(q => x > q[0] - r && x < q[1] + r && z > q[2] - r && z < q[3] + r)) return false;
    if (circles.some(c => Math.hypot(x - c[0], z - c[1]) < c[2] + r)) return false;
    if (nearPath(x, z, r + 0.5)) return false;
    if (spacing && placed.some(p => Math.hypot(x - p[0], z - p[1]) < spacing)) return false;
    return true;
  };
  const scatter = (n, r, spacing, fn, tries) => {
    let made = 0;
    for (let i = 0; i < (tries || n * 40) && made < n; i++) {
      const x = (rnd() * 2 - 1) * 62, z = -52 + rnd() * 136;
      if (!free(x, z, r, spacing)) continue;
      placed.push([x, z]); fn(x, z); made++;
    }
    return made;
  };

  /* ---- the great trees: three, where the lawns are widest, with the walks passing under them ---- */
  game.deadTrees = game.deadTrees || [];
  for (const t of game.deadTrees) placed.push([t.x, t.z]);
  for (const [x, z, s, ry] of [[-29.5, 31.5, 0.8, 0.4], [15.5, 37, 0.72, 2.1], [22, 70, 0.85, 4.0]]) {
    const t = B.plant('jacaranda_tree', x, z, s, ry);
    if (t) { placed.push([x, z]); game.deadTrees.push({ x, z, s, tips: t.tips, h: t.h, r: t.r, kind: 'jacaranda_tree', great: true }); }
  }

  /* ---- trees across the lawns, dark conifers among them ---- */
  let yews = 0;
  const treesMade = scatter(24, 1.5, 9, (x, z) => {
    if (rnd() < 0.22) { conifer(B, x, z, 0.5 + rnd() * 0.25, game); yews++; }
    else BM.gardenTree(B, x, z, 0.95 + rnd() * 0.45, game);
  });
  // conifers where they belong: by the graves, the chapel and the mausoleum
  for (const [x, z, s] of [[28, 27.5, 0.62], [48.5, 28.6, 0.7], [62, 49.5, 0.66], [50.5, 11, 0.6], [28.2, 49.4, 0.55]]) { conifer(B, x, z, s, game); placed.push([x, z]); yews++; }
  // the old tree by Eleanor's stone, leaning over it
  BM.gardenTree(B, 52.4, 41.8, 1.1, game, 9, 'old');
  placed.push([52.4, 41.8]);
  // and the old tree on the bank of the pond
  { const wx = 42.5, wz = 69.5; BM.gardenTree(B, wx, wz, 1.5, game, 3, 'old'); placed.push([wx, wz]); }

  /* ---- planting, set out the way a border is: tall at the back, low in front, the same few plants in drifts ---- */
  const wins = P.windows.filter(w => w.zone === 'mansion');
  let clumps = 0;
  const put = (id, x, z, s, o) => { const t = B.plant(id, x, z, s * (0.88 + rnd() * 0.24), rnd() * 6.283, Object.assign({ soft: true }, o)); if (t) clumps++; return t; };
  // along the front of the house, either side of the steps, and down its two sides: full borders (33-plants: plantBed),
  // nothing tall under a window
  const underWindow = (face) => (x, z) => wins.some(w => { const onFace = face === 'z+' ? w.nz > 0 : face === 'x+' ? w.nx > 0 : w.nx < 0; if (!onFace || w.sill > 2.2) return false; const c = face[0] === 'z' ? w.x : w.z, a = face[0] === 'z' ? x : z; return Math.abs(a - c) < w.w / 2 + 0.5; });
  for (const sx of [-1, 1]) {
    B.box('soil', sx * 10.6, 0.03, 13.4, 14.0, 0.06, 1.9);
    clumps += B.plantBed(sx * 10.6 - 7.0, sx * 10.6 + 7.0, 12.45, 14.35, 0.05, { back: 'z-', seed: 3 + sx, low: underWindow('z+'), phase: sx > 0 ? 1.7 : 0 });
    // (the east border stops at the conservatory, which stands over the south end of that side: its soil and its foxgloves had run
    //  on under the glass, over the tiled floor and the iron grating)
    const bz1 = sx > 0 ? 4.3 : 10.5;
    B.box('soil', sx * 19.4, 0.03, (-10.5 + bz1) / 2, 1.9, 0.06, bz1 + 10.5);
    clumps += B.plantBed(sx * 19.4 - 0.95, sx * 19.4 + 0.95, -10.5, bz1, 0.05, { back: sx < 0 ? 'x+' : 'x-', seed: 7 + sx, low: underWindow(sx < 0 ? 'x-' : 'x+'), phase: sx > 0 ? 0 : 1.7 });
  }

  /* ---- shrubbery inside the boundary wall: blackthorn and its neighbours, in loose groups ---- */
  const SHRUBS = ['searsia_a', 'didelta_l', 'othonna_b', 'searsia_a'];
  const group = (x, z) => {
    if (!free(x, z, 1.2, 0)) return;
    const n = 2 + Math.floor(rnd() * 2);
    for (let k = 0; k < n; k++) { const a = rnd() * 6.283, r = k ? 0.9 + rnd() * 0.9 : 0; put(SHRUBS[Math.floor(rnd() * SHRUBS.length)], x + Math.cos(a) * r, z + Math.sin(a) * r, 0.95 + rnd() * 0.35); }
    if (rnd() < 0.6) put('fern_clump', x + (rnd() - 0.5) * 2.4, z + (rnd() - 0.5) * 2.4, 0.9);
  };
  for (let z = -48; z <= 82; z += 8.5 + rnd() * 3) { group(-61.6 - rnd() * 0.6, z); group(61.6 + rnd() * 0.6, z + 3); }
  for (let x = -58; x <= 58; x += 8.5 + rnd() * 3) if (Math.abs(x) > 12 && (x < -18 || x > -2)) group(x, 83.2 + rnd() * 0.6);
  // blackthorn out on the lawns, in twos and threes
  scatter(12, 1.2, 5, (x, z) => { put('searsia_a', x, z, 1.05); put('searsia_e', x + 1.0, z + 0.6, 1.1); if (rnd() < 0.5) put('othonna_e', x - 0.7, z + 0.9, 1.0); });

  /* ---- under the trees: rougher grass round each bole, ferns in the shade, a few fallen leaves, toadstools ---- */
  for (const t of game.deadTrees) {
    if (t.z > 100) continue;                                   // (the lane's own verge is planted with it)
    const shade = Math.min(4.5, Math.max(1.6, (t.r || 2.5) * 0.55));
    for (let k = 0; k < 3; k++) { const a = rnd() * 6.283, r = 0.6 + rnd() * 0.5; const x = t.x + Math.cos(a) * r, z = t.z + Math.sin(a) * r; if (!nearPath(x, z, 0.4)) put('grass_clump', x, z, 0.7); }
    if (rnd() < 0.45) { const a = rnd() * 6.283, x = t.x + Math.cos(a) * shade * 0.6, z = t.z + Math.sin(a) * shade * 0.6; if (!nearPath(x, z, 0.5)) put('fern_clump', x, z, 0.95); }
    for (let k = 0; k < 6; k++) {
      const a = rnd() * 6.283, r = 0.5 + rnd() * shade;
      const x = t.x + Math.cos(a) * r, z = t.z + Math.sin(a) * r;
      if (nearPath(x, z, 0)) continue;
      { const ry = rnd() * 3; if (k % 3 === 0) BM.softPatch(B, k ? 'leaves' : 'leaves2', x, 0.014, z, 1.15, 1.0, ry); }   // a drift of fallen leaves (31c-fittings), not a brown card
    }
    if (rnd() < 0.4) for (let k = 0; k < 3; k++) {
      const a = rnd() * 6.283, r = 0.45 + rnd() * 0.4, x = t.x + Math.cos(a) * r, z = t.z + Math.sin(a) * r, h = 0.06 + rnd() * 0.08;
      B.mesh(G.post, 'fungusStem', x, h / 2, z, 0.025, h, 0.025);
      B.mesh(G.lowSphere, 'fungus', x, h, z, 0.1, 0.05, 0.1);
    }
  }

  /* ---- ivy on the house and the estate wall, never over a window ---- */
  const clearOfWindows = (face, along, y) => !wins.some(w => {
    const onFace = face === 'z+' ? w.nz > 0 : face === 'z-' ? w.nz < 0 : face === 'x+' ? w.nx > 0 : w.nx < 0;
    if (!onFace) return false;
    const c = face[0] === 'z' ? w.x : w.z;
    return Math.abs(along - c) < w.w / 2 + 0.45 && y > w.sill - 0.6 && y < w.head + 0.5;
  });
  // (real ivy: mats of scanned leaves lying like slates, tips down, thinning to single climbing shoots at the top: 33-plants)
  const ivyRnd = BM.mulberry32(4411);
  const ivy = (face, plane, along, y0, height) => {
    const out = face[1] === '+' ? 1 : -1, ry = face === 'z+' ? 0 : face === 'z-' ? Math.PI : face === 'x+' ? Math.PI / 2 : -Math.PI / 2;
    const clear = (a, y, half, h) => [[a - half, y + 0.1], [a + half, y + 0.1], [a - half, y + h], [a + half, y + h], [a, y + h / 2]].every(q => clearOfWindows(face, q[0], q[1]) &&
      !(B.doorways || []).some(d => { const dc = d.axis === 'x' ? d.z : d.x, da = d.axis === 'x' ? d.x : d.z;   // nor over a door you need to use
        return (face[0] === 'z') === (d.axis === 'x') && Math.abs(dc - plane) < 0.6 && Math.abs(q[0] - da) < (d.width || 1.2) / 2 + 0.4 && q[1] < (d.y || 0) + 2.7; }));
    for (let y = y0 - 0.25; y < y0 + height; y += 0.5) {
      const t = Math.max(0, (y - y0) / height), spread = 0.4 + 0.75 * (1 - t), n = Math.max(1, Math.round(spread * 2 / 0.62));
      for (let k = 0; k < n; k++) {
        const top = t > 0.74 || (n > 2 && (k === 0 || k === n - 1) && ivyRnd() < 0.45);
        const w = top ? 0.5 + ivyRnd() * 0.2 : 0.78 + ivyRnd() * 0.4, h = top ? 0.8 + ivyRnd() * 0.35 : w * (0.85 + ivyRnd() * 0.3);
        const a = along + (n === 1 ? 0 : ((k + 0.5) / n - 0.5) * spread * 2) + (ivyRnd() - 0.5) * 0.24, yy = Math.max(0.02, y + (ivyRnd() - 0.5) * 0.2), flip = ivyRnd() < 0.5;
        if (!clear(a, yy, w / 2, h)) continue;
        const off = plane + out * (0.012 + ivyRnd() * 0.012);
        if (face[0] === 'z') B.leafPanel(top ? 'ivy_trail' : 'ivy', a, yy, off, w, h, ry, flip); else B.leafPanel(top ? 'ivy_trail' : 'ivy', off, yy, a, w, h, ry, flip);
        ivyN++;
      }
    }
  };
  let ivyN = 0;
  for (const x of [-17.4, -12, -6.2, 6.2, 12, 17.4]) ivy('z+', 12.2, x, 0.3, 2 + rnd() * 5.5);
  for (const z of [-11, -5, 4, 11]) { ivy('x-', -18.2, z, 0.3, 2 + rnd() * 5); ivy('x+', 18.2, z, 0.3, 2 + rnd() * 5); }
  for (const x of [-15, -6, 6, 15]) ivy('z-', -12.2, x, 0.3, 2 + rnd() * 5);
  for (let x = -60; x <= 60; x += 7 + rnd() * 6) if (Math.abs(x) > 7.5 && (x < -16 || x > -4)) ivy('z-', 87.8, x, 0.3, 1.6 + rnd() * 0.6);   // (not on the gate screens' railings)
  for (let z = -50; z <= 84; z += 8 + rnd() * 7) { ivy('x+', -64, z, 0.3, 1.5 + rnd() * 0.8); ivy('x-', 64, z, 0.3, 1.5 + rnd() * 0.8); }

  /* ---- crows in the dead branches ---- */
  game.crows = [];
  const trees = game.deadTrees.slice();
  for (let i = 0; i < trees.length && game.crows.length < 9; i += 3) {
    const t = trees[i], tip = t.tips[Math.floor(rnd() * t.tips.length)];
    if (!tip) continue;
    const [x, y, z] = tip, ry = rnd() * 6.28;
    B.mesh(G.sphere, 'crow', x, y + 0.14, z, 0.18, 0.2, 0.32, ry);
    B.mesh(G.sphere, 'crow', x + Math.sin(ry) * 0.14, y + 0.27, z + Math.cos(ry) * 0.14, 0.12);
    B.mesh(G.cone, 'crow', x - Math.sin(ry) * 0.2, y + 0.14, z - Math.cos(ry) * 0.2, 0.12, 0.25, 0.04, ry);
    game.crows.push({ x, y: y + 0.2, z });
  }
  game.haunted = { trees: game.deadTrees.length, yews, treesMade, clumps, crows: game.crows.length, ivy: ivyN };
  game.garden = game.haunted;
};
})();
