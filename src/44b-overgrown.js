/* ==========================================================================
   BLACKTHORN MANOR — 6c'. FIFTY YEARS OF NOBODY
   The grounds as they would be after half a century: lawns gone to long
   grass and tussock, brambles in arcs over the beds and up the walls,
   nettles and hogweed, birch and sycamore seeded in the gravel, the box
   and the maze grown out into lumpy shapes, beards of lichen hanging from
   the dead trees, green water in the pool with leaves on it, the cemetery
   knee-deep with its stones leaning. The fountain still runs, if the garden
   circuit is on. Everything here is decoration: none of it blocks you.
   ========================================================================== */
(function () {
'use strict';
const BM = window.BM;
const G = BM.G;
const UP = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3(), _q = new THREE.Quaternion();

BM.buildOvergrown = function (B, game) {
  const P = B.phys, rnd = BM.mulberry32(1974 * 3);
  B.zone = 'exterior'; B.levelName = 'ground'; B.room = 'grounds';
  const stats = { tufts: 0, brambles: 0, weeds: 0, saplings: 0, bulges: 0, moss: 0 };

  /* where nothing grows: buildings, water, the lane */
  const NOGO = [
    [-18.4, 18.4, -12.4, 12.4], [-17.6, -5.6, 79.6, 88.4], [33.6, 50.4, -6.4, 9.2], [-52.4, -37.6, -28.4, -19.6], [-58.4, -39.6, -4.4, 12], [45.6, 52.4, -22.4, -13.6], [37.8, 47.8, -34.2, -31.8], [50.6, 54.6, 70.8, 78.0], [-54, -42, -50, -30.5], [52.5, 57.5, -40, -35], [-34, -26, -6, 4],
    [-50.5, -21.5, 50.8, 75.2], [-64, 64, 88, 101], [33, 43, 21, 29.5], [52.4, 61.6, 30.4, 37.6], [31.4, 47.4, 13.6, 25.4], [-17.6, 17.6, -51.2, -33.0], [-18, -6, -24, -12], [-6, 18, -15, -12], [-5.3, -3.7, -30, -15], [-6, 16, -22.7, -21.3], [5.3, 6.7, -30, -15], [12, 18, -30, -23.4],
  ];
  const WATER = [[0, 24, 3.4], [37, 63, 10], [50, -24, 8.5], [50, -33, 11.2], [50, -42, 8.5]];
  const nearWall = (x, z) => P.walls.some(w => w.kind === 'wall' && w.y1 > 0.3 && w.y0 < 1 && x > w.x0 - 0.9 && x < w.x1 + 0.9 && z > w.z0 - 0.9 && z < w.z1 + 0.9);
  const grows = (x, z) => !nearWall(x, z) && Math.abs(x) < 63.5 && z > -53.5 && z < 87.5 && !NOGO.some(q => x > q[0] && x < q[1] && z > q[2] && z < q[3]) && !WATER.some(c => Math.hypot(x - c[0], z - c[1]) < c[2]);
  const onPath = (x, z, m) => P.paths.some(p => {
    if (p.ring) return Math.abs(Math.hypot(x - p.ring.cx, z - p.ring.cz) - p.ring.r) < p.w / 2 + m;
    if (!p.pts) return false;
    for (let i = 0; i < p.pts.length - 1; i++) {
      const [ax, az] = p.pts[i], [bx, bz] = p.pts[i + 1], vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / L2));
      if (Math.hypot(x - ax - vx * t, z - az - vz * t) < p.w / 2 + m) return true;
    }
    return false;
  });
  const stem = (mat, a, b, r, geo) => {
    _d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const len = _d.length(); if (len < 1e-3) return null; _d.divideScalar(len);
    const m = new THREE.Mesh(geo || G.post, BM.M(mat));
    m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); m.quaternion.copy(_q.setFromUnitVectors(UP, _d));
    m.scale.set(r * 2, len, r * 2); m.matrixAutoUpdate = false; m.updateMatrix(); B.root.add(m); return m;
  };

  /* ---- the lawns are mown: grass is left long only where a mower does not go ---- */
  const put = (id, x, z, sc) => { const t = B.plant(id, x, z, sc * (0.85 + rnd() * 0.3), rnd() * 6.283, { soft: true }); if (t) stats.tufts++; return t; };
  // the water's edge: ferns and rough grass round the pond and along the lake
  for (const [cx, cz, r, n] of [[37, 63, 10.9, 20], [50, -24, 9.3, 9], [50, -33, 12.0, 12], [50, -42, 9.3, 9]]) for (let i = 0; i < n; i++) {
    const a = (i + rnd() * 0.7) / n * 6.283, x = cx + Math.cos(a) * (r + rnd() * 0.9), z = cz + Math.sin(a) * (r + rnd() * 0.9);
    if (!grows(x, z) || onPath(x, z, 0.5)) continue;
    put(i % 3 ? 'grass_clump' : 'fern_clump', x, z, 0.9);
  }
  // rough corners: behind the stables, the ice house, the far side of the maze
  for (let i = 0; i < 900 && stats.weeds < 46; i++) {
    const x = (rnd() * 2 - 1) * 62, z = -52 + rnd() * 138;
    if (!(Math.abs(x) > 52 || z < -40 || z > 78) || !grows(x, z) || onPath(x, z, 0.8)) continue;
    put('grass_clump', x, z, 0.9); stats.weeds++;
  }

  /* ---- the fountain runs clear ---- */
  B.room = 'grounds';

  /* ---- the cemetery: kept, but the grass is let grow between the stones, and ferns have come in ---- */
  B.room = 'cemetery';
  for (let i = 0; i < 16; i++) put(i % 4 === 3 ? 'fern_clump' : 'grass_clump', 30.6 + rnd() * 14.8, 30.6 + rnd() * 12.8, 0.75);
  for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) {
    const x = 33.5 + k * 2.2, z = 32.5 + r * 4.5;
    if (z > 35.5 && z < 38.5 && x < 35) continue;
    if (rnd() < 0.5) { const ix = x + (rnd() - 0.5) * 0.4, ih = 0.4 + rnd() * 0.4; B.leafPanel('ivy', ix, 0.02, z - 0.12, 0.62, ih + 0.3, Math.PI, k % 2 === 0); }   // (real ivy up the back of the stone: 33-plants)
  }
  B.room = 'grounds';

  /* ---- the heart of the maze: a bench, a sundial, and flowers in the four corners ---- */
  if (game.maze) {
    const hx = game.maze.x0 + 10.5, hz = game.maze.z0 + 10.5;
    B.box('boards', hx - 1.0, 0.42, hz + 0.9, 0.4, 0.05, 1.1); for (const dz of [-0.45, 0.45]) B.box('stone', hx - 1.0, 0.2, hz + 0.9 + dz, 0.35, 0.4, 0.12);
    B.box('boards', hx - 1.18, 0.75, hz + 0.9, 0.05, 0.5, 1.1);
    B.mesh(G.cyl, 'stone', hx + 0.9, 0.45, hz - 0.9, 0.3, 0.9, 0.3); B.mesh(G.cyl, 'brass', hx + 0.9, 0.92, hz - 0.9, 0.5, 0.03, 0.5);
    { const gn = B.box('brass', hx + 0.9, 1.0, hz - 0.9, 0.02, 0.16, 0.22); gn.rotation.y = 0.6; gn.updateMatrix(); }
    for (let k = 0; k < 4; k++) put(['periwinkle_clump', 'leipoldtia', 'gazania_clump', 'periwinkle_clump'][k], hx + (k < 2 ? -1.05 : 1.05), hz + (k % 2 ? 1.05 : -1.05), 0.6);
  }

  game.overgrown = stats;
};

/* per frame: the fountain runs while the garden circuit does; the pool glows under its lights */
BM.updateOvergrown = function (game, dt, t) {
  const grid = game.grid;
  BM.updateFountain(game, dt, t);
  BM.updatePoolGarden(game, dt, t);
};
})();
