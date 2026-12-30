/* ==========================================================================
   BLACKTHORN MANOR — 6o. THE POOL GARDEN
   West of the drive, a sunken pool garden: a terrace of pale stone below
   the lawn, reached down steps from the pool walk, with planted beds at
   the foot of its walls.

   Two pools, one above the other. The upper pool is raised in a stone
   basin and spills over a weir, down four stone steps of white water, into
   the lower pool: the swimming pool, tiled in pale blue, a metre deep at
   its broad entry steps and nearly two where the slide comes in. Both are
   clear water (34-poolwater): you see the tiles through it. Six jets on
   the east kerb throw glassy arcs out over the water when the pumps run.
   A moulded blue slide comes down off a rockery at the north end.

   East of the water, the place to stop: four teak loungers under two
   parasols facing the pool, and beyond the steps a fire circle (two
   garden sofas and a rocking chair round a stone fire pit, under strings
   of festoon lamps and the old tree). A table and chairs stand by the
   upper pool, a bench in the corner.

   The pool group lights it all, the way a pool garden is lit: lamps under
   the water, which warm up slowly as they always did, and the rest low
   and warm and out of your eyes: path lights along the beds, a glow under
   the rim of the upper pool, the trees lit from below, lanterns on the
   tables. The pumps have their own switch (49y-water).
   ========================================================================== */
(function () {
'use strict';
const BM = window.BM;
const G = BM.G;

const D = { x0: -46, x1: -19, z0: 53, z1: 71, y: -0.8 };                                    // the sunken terrace
const UP = { x0: -44, x1: -36, z0: 56, z1: 68, rim: 0.3, water: 0.18, floor: -0.76 };       // the raised pool
const LO = { x0: -34, x1: -26, z0: 55, z1: 69, water: -0.93, floor: -1.88, deep: -2.83 };   // the swimming pool: shallow at the south end
const WEIR = { z0: 59, z1: 65 };
const FALLS = [0.15, -0.08, -0.31, -0.54, -0.74];                                           // the crest of the weir, and each step down from it
const JETS = [57.6, 59.6, 61.6, 63.6, 65.6, 67.6], JET = { x: -25.5, reach: 3.0, rise: 1.3 };
const PIT = { x: -22.2, z: 67.1 };
const WARM = 0xffd9a8;
BM.POOLGARDEN = { D, UP, LO, PIT };

BM.MAT_EXTRA = BM.MAT_EXTRA || {};
Object.assign(BM.MAT_EXTRA, {
  // name: [tint, texture, metres-to-texture scale, shininess, extra]
  poolPaving: [0xffffff, 'limestone', 0.25, 5],
  poolCoping: [0xf4eee0, 'limestone', 0.5, 12],
  poolWetStone: [0x9c978c, 'limestone', 0.5, 70],
  poolGelcoat: [0x2f86c9, null, 0, 140, { specular: 0x8899aa }],
  poolBronze: [0x2c2620, null, 0, 30],
});
Object.assign(BM.PBR, {
  poolPaving: { p: 'slab', s: 1.8, r: 0.95, c: 0.5 }, poolCoping: { p: 'limestone', s: 1.6, r: 0.8, c: 0.6 }, poolWetStone: { p: 'limestone', s: 1.6, r: 0.3, c: 0.7 },
  poolGelcoat: { r: 0.16 }, poolBronze: { m: 0.3, r: 0.6 },
});

/* ---------------- shapes made once ---------------- */
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function buffer(pos, uv, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (idx) g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
function merge(list) {
  const pos = [], nor = [], uv = [], idx = []; let base = 0;
  for (const g of list) {
    const p = g.attributes.position.array, n = g.attributes.normal.array, u = g.attributes.uv.array, ix = g.index.array;
    for (let i = 0; i < p.length; i++) { pos.push(p[i]); nor.push(n[i]); }
    for (let i = 0; i < u.length; i++) uv.push(u[i]);
    for (let i = 0; i < ix.length; i++) idx.push(ix[i] + base);
    base += p.length / 3;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}
/* a bent tube: straight runs between the points, each corner turned on a radius */
function bentTube(pts, r, bend, seg, sides) {
  const out = [pts[0].clone()];
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1], b = pts[i], c = pts[i + 1], ua = a.clone().sub(b).normalize(), uc = c.clone().sub(b).normalize();
    const k = Math.min(bend, a.distanceTo(b) * 0.45, c.distanceTo(b) * 0.45);
    out.push(b.clone().addScaledVector(ua, k), b.clone().addScaledVector(ua, k * 0.3).addScaledVector(uc, k * 0.3), b.clone().addScaledVector(uc, k));
  }
  out.push(pts[pts.length - 1].clone());
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(out, false, 'centripetal'), seg, r, sides || 6, false);
}

/* the line the slide takes: off the platform on the lawn, round to the left over the rocks, and out over the deep end */
const slideCurve = () => new THREE.CatmullRomCurve3([V(-30.85, 1.22, 71.76), V(-32.3, 0.84, 71.5), V(-33.2, 0.27, 70.3), V(-32.5, -0.36, 69.0), V(-31.2, -0.83, 68.0)], false, 'centripetal');
/* frames along it: the trough stays level across its width */
function slideFrames(n) {
  const c = slideCurve(), up = V(0, 1, 0), out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = c.getPoint(t), T = c.getTangent(t).normalize();
    const S = new THREE.Vector3().crossVectors(up, T).normalize(), N = new THREE.Vector3().crossVectors(T, S).normalize();
    out.push({ p, T, S, N, t });
  }
  return out;
}
BM.poolSlideFrames = slideFrames;
/* a section ([across, up] points) carried along the frames. closed: the section is a ring (a shell with a thickness),
   and its two ends are filled in. uv: across, and 1 at the top of the slide to 0 at the bottom. */
function sweep(frames, section, closed) {
  const M = section.length, pos = [], uv = [], idx = [];
  frames.forEach(f => section.forEach(([u, v], j) => {
    pos.push(f.p.x + f.S.x * u + f.N.x * v, f.p.y + f.S.y * u + f.N.y * v, f.p.z + f.S.z * u + f.N.z * v); uv.push(j / (M - 1), 1 - f.t);
  }));
  const R = closed ? M : M - 1;
  for (let i = 0; i < frames.length - 1; i++) for (let j = 0; j < R; j++) {
    const a = i * M + j, b = i * M + (j + 1) % M, c = (i + 1) * M + j, d = (i + 1) * M + (j + 1) % M;
    idx.push(a, b, c, b, d, c);
  }
  if (closed) {
    const tri = THREE.ShapeUtils.triangulateShape(section.map(p => new THREE.Vector2(p[0], p[1])), []);
    for (const end of [0, frames.length - 1]) {
      const base = pos.length / 3, f = frames[end];
      section.forEach(([u, v]) => { pos.push(f.p.x + f.S.x * u + f.N.x * v, f.p.y + f.S.y * u + f.N.y * v, f.p.z + f.S.z * u + f.N.z * v); uv.push(0, 0); });   // (its own corners: the end is flat)
      for (const [i, j, k] of tri) {
        const ccw = (section[j][0] - section[i][0]) * (section[k][1] - section[i][1]) - (section[j][1] - section[i][1]) * (section[k][0] - section[i][0]) > 0;
        if (ccw === (end > 0)) idx.push(base + i, base + j, base + k); else idx.push(base + i, base + k, base + j);
      }
    }
  }
  return buffer(pos, uv, idx);
}
/* the moulded trough: a U a hand's breadth deep in the middle and a forearm at the sides, with a rolled lip */
function flumeSection() {
  const half = [[0, 0], [0.2, 0.014], [0.275, 0.066], [0.305, 0.135], [0.318, 0.205], [0.325, 0.27]], mid = [];
  for (let i = half.length - 1; i > 0; i--) mid.push([-half[i][0], half[i][1]]);
  for (const p of half) mid.push(p);
  const t = 0.012, outer = [], inner = [];
  mid.forEach((p, i) => {
    const a = mid[Math.max(0, i - 1)], b = mid[Math.min(mid.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
    outer.push([p[0] + dy / l * t, p[1] - dx / l * t]); inner.push([p[0] - dy / l * t, p[1] + dx / l * t]);
  });
  const lipR = [[0.345, 0.268], [0.349, 0.286], [0.334, 0.298], [0.316, 0.290]], lipL = lipR.map(p => [-p[0], p[1]]).reverse();
  return outer.concat(lipR, inner.reverse(), lipL);    // under and up the outside, over the lip, back along the inside
}
const SHAPES = {
  poolFlume: () => sweep(slideFrames(32), flumeSection(), true),
  poolFlumeWater: () => sweep(slideFrames(32), [[-0.23, 0.05], [-0.1, 0.02], [0.1, 0.02], [0.23, 0.05]], false),
  // the two handrails of the slide: up beside the ladder, over the platform, and down to the lips of the trough
  poolSlideRail: () => merge([71.43, 72.09].map(z => bentTube([V(-28.98, 0.02, z), V(-29.0, 0.8, z), V(-29.9, 2.05, z), V(-30.7, 2.05, z), V(-31.3, 1.4, z)], 0.019, 0.16, 28, 6))),
  // a grab rail: a post on the terrace, over the edge, and down along the steps into the water (y from the terrace, z out from the edge)
  poolGrab: () => bentTube([V(0, 0, -0.55), V(0, 0.84, -0.55), V(0, 0.84, -0.05), V(0, 0.2, 0.9), V(0, -0.85, 0.9)], 0.021, 0.13, 28, 6),
  // a ladder rail: a post on the terrace, over the edge, and straight down into the water
  poolLadder: () => bentTube([V(0, 0, -0.24), V(0, 0.72, -0.24), V(0, 0.72, 0.32), V(0, -1.0, 0.32)], 0.021, 0.14, 24, 6),
  // one jet: a rod of water thrown up and out (along z), falling to the pool a little below where it left
  poolJet: () => { const pts = [], drop = (D.y + 0.03) - LO.water; for (let i = 0; i <= 24; i++) { const s = i / 24; pts.push(V(0, 4 * JET.rise * s * (1 - s) - drop * s, JET.reach * s)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 36, 0.017, 6, false); },
  // the water coming down the steps: one ribbon over every tread and down every fall, a unit wide
  poolCascade: () => {
    const prof = [[UP.x1 - 0.36, UP.water + 0.004], [UP.x1, FALLS[0] + 0.016]];
    for (let i = 1; i < FALLS.length; i++) { const x0 = UP.x1 + (i - 1) * 0.5, x1 = i === FALLS.length - 1 ? LO.x0 + 0.05 : UP.x1 + i * 0.5; prof.push([x0 + 0.07, FALLS[i] + 0.016], [x1, FALLS[i] + 0.012]); }
    prof.push([LO.x0 + 0.13, LO.water + 0.003]);
    let L = 0; const acc = [0]; for (let i = 1; i < prof.length; i++) { L += Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]); acc.push(L); }
    const pos = [], uv = [];
    for (let i = 0; i < prof.length - 1; i++) {
      const [ax, ay] = prof[i], [bx, by] = prof[i + 1], va = 1 - acc[i] / L, vb = 1 - acc[i + 1] / L;
      pos.push(ax, ay, -0.5, ax, ay, 0.5, bx, by, -0.5, bx, by, -0.5, ax, ay, 0.5, bx, by, 0.5);
      uv.push(0, va, 1, va, 0, vb, 0, vb, 1, va, 1, vb);
    }
    return buffer(pos, uv, null);
  },
};
const shape = k => BM.statuaryGeo(k, SHAPES[k]);

BM.buildPoolGarden = function (B, game) {
  const P = B.phys, rnd = BM.mulberry32(1962), K = BM.KIT;
  B.zone = 'exterior'; B.levelName = 'ground'; B.room = 'sunken pool';
  const group = game.estateLights.pool;
  /* the lamps under the water are as old as the pools, and warm up as slowly as they always did… */
  const estate = (o) => { const l = B.fixture(Object.assign({ circuit: 'lodge', on: false, chain: 'estate:pool' }, o)); group.push(l.id); return l; };
  /* …the garden's own lighting is new: low, warm, and on at once */
  const led = (o) => estate(Object.assign({ kind: 'led', style: 'none', noFail: true, chain: 'estate:pool-garden', colour: WARM, corona: 0.12 }, o));
  const glowMat = () => { const m = new THREE.MeshBasicMaterial({ color: 0x0f0d0a }); m.userData.unique = true; return m; };   // (its colour follows a lamp: never merged with another)
  const haloMat = () => { const m = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); m.userData.unique = true; return m; };   // (…and one that only adds light: off, it is not there)
  /* the light a lamp throws on the paving: only ten lamps really shine at once, the rest are these (52-lightlook) */
  const GY = D.y + 0.03;
  const wash = (rec, r, gain, x, z, y) => { (rec.pool = rec.pool || []).push({ x, z, y: y === undefined ? GY : y, r, gain }); return rec; };
  const up3 = V(0, 1, 0), v3 = V(0, 0, 0);
  const rod = (geo, mat, ax, ay, az, bx, by, bz, r) => {                                  // a rod from a to b
    const dx = bx - ax, dy = by - ay, dz = bz - az, len = Math.hypot(dx, dy, dz);
    const m = B.mesh(geo, mat, (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, r * 2, len, r * 2);
    m.quaternion.setFromUnitVectors(up3, v3.set(dx / len, dy / len, dz / len)); m.updateMatrix();
    return m;
  };
  const turn = (m, rx, ry, rz) => { m.rotation.set(rx || 0, ry || 0, rz || 0, 'YXZ'); m.updateMatrix(); return m; };
  const real = (id, x, y, z, k, ry) => { if (!BM.hasModel(id)) return null; const m = B.mesh(BM.modelGeo(id), BM.modelMat(id), x, y, z, k, k, k, ry || 0); m.userData.model = id; return m; };
  const flat = (mat, x0, x1, z0, z1, y) => { const m = B.mesh(G.plane, mat, (x0 + x1) / 2, y, (z0 + z1) / 2, x1 - x0, z1 - z0, 1); m.rotation.x = -Math.PI / 2; m.updateMatrix(); return m; };
  const block = (x, z, r, h, tag, y) => P.addWall(x - r, x + r, z - r, z + r, y === undefined ? D.y : y, (y === undefined ? D.y : y) + h, { kind: 'furniture', tag: tag || 'furniture' });
  /* a run of capping stones from a to b along one axis, c0..c1 across, with joints between them */
  const capRun = (mat, axis, a, b, c0, c1, y0, y1, len) => {
    const n = Math.max(1, Math.round((b - a) / (len || 0.62))), L = (b - a) / n;
    for (let i = 0; i < n; i++) { const s0 = a + i * L + 0.003, s1 = a + (i + 1) * L - 0.003; if (axis === 'x') B.boxE(mat, s0, s1, y0, y1, c0, c1); else B.boxE(mat, c0, c1, y0, y1, s0, s1); }
  };
  /* the coping of the swimming pool: stones laid along its edge (the line c; `out` is the way the terrace lies from the
     water), a finger proud of the paving, oversailing the water a little with a rounded nose */
  const coping = (axis, a, b, c, out) => {
    const w = 0.36, t = 0.078, over = 0.04, y1 = D.y + 0.018, y0 = y1 - t, n = Math.max(1, Math.round((b - a) / 0.62)), L = (b - a) / n;
    const eIn = c - out * (over - t / 2), eOut = c + out * (w - over), lo = Math.min(eIn, eOut), hi = Math.max(eIn, eOut);
    for (let i = 0; i < n; i++) {
      const s0 = a + i * L + 0.003, s1 = a + (i + 1) * L - 0.003;
      if (axis === 'x') { B.boxE('poolCoping', s0, s1, y0, y1, lo, hi); const m = B.mesh(G.cyl, 'poolCoping', (s0 + s1) / 2, y0 + t / 2, eIn, t, s1 - s0, t); m.rotation.z = Math.PI / 2; m.updateMatrix(); }
      else { B.boxE('poolCoping', lo, hi, y0, y1, s0, s1); const m = B.mesh(G.cyl, 'poolCoping', eIn, y0 + t / 2, (s0 + s1) / 2, t, s1 - s0, t); m.rotation.x = Math.PI / 2; m.updateMatrix(); }
    }
  };

  /* ---- the terrace: pale stone below the lawn, a retaining wall all round it, steps down from the walk ---- */
  B.floor('poolPaving', D.x0, D.x1, D.z0, D.z1, D.y, 0.3, [[LO.x0, LO.x1, LO.z0, LO.z1]]);
  for (const [a0, a1, b0, b1] of [[D.x0, D.x1, D.z0 - 0.2, D.z0], [D.x0, D.x1, D.z1, D.z1 + 0.2], [D.x0 - 0.2, D.x0, D.z0 - 0.2, D.z1 + 0.2], [D.x1, D.x1 + 0.2, D.z0 - 0.2, 60.76], [D.x1, D.x1 + 0.2, 63.24, D.z1 + 0.2]]) {
    B.boxE('gothicStone', a0, a1, D.y, 0, b0, b1); B.boxE('gothicTrim', a0 - 0.05, a1 + 0.05, 0, 0.08, b0 - 0.05, b1 + 0.05);
  }
  P.ramp(D.x1 - 1.6, D.x1, 61, 63, 'x', D.y, 0, D.y - 0.3, 'pool steps');
  for (let i = 0; i < 4; i++) {
    const x0 = D.x1 - 1.6 + i * 0.4, top = D.y + (i + 1) * 0.2, last = i === 3;
    B.boxE('gothicStone', x0, D.x1 + (last ? 0.2 : 0), D.y, top - 0.05, 61, 63);
    B.boxE('poolCoping', x0 - 0.025, last ? D.x1 + 0.2 : x0 + 0.4, top - 0.05, top + (last ? 0.012 : 0), 60.98, 63.02);          // the tread, with a nosing
    for (const [z0, z1] of [[60.76, 61], [63, 63.24]]) { B.boxE('gothicStone', x0, last ? D.x1 + 0.2 : x0 + 0.4, D.y, top + 0.14, z0, z1); B.boxE('gothicTrim', x0 - 0.02, (last ? D.x1 + 0.2 : x0 + 0.4) + 0.02, top + 0.14, top + 0.2, z0 - 0.03, z1 + 0.03); }
  }
  for (const z of [60.88, 63.12]) P.addWall(D.x1 - 1.6, D.x1 + 0.2, z - 0.12, z + 0.12, D.y, 0.3, { kind: 'rail' });

  /* ---- the two waters ---- */
  const up = new BM.PoolWater({ level: UP.water, tile: 0.1, tileA: 0xa6dcdc, tileB: 0xbfe8e6, band: 0x1f6f7c, grout: 0xe4f0ee });
  const lo = new BM.PoolWater({ level: LO.water, tile: 0.12, tileA: 0xb9e0ee, tileB: 0xd0ecf4, band: 0x1d5c8c, grout: 0xe8f1f2 });
  game.poolWaters = [lo, up];
  /* a lamp let into a pool wall under the water: a steel ring and a lens (n: the way it faces; lx, lz: where the water glows from) */
  const niche = (water, x, y, z, nx, nz, lx, lz, o) => {
    const ry = Math.atan2(nx, nz);
    turn(B.mesh(G.cyl, 'chrome', x + nx * 0.012, y, z + nz * 0.012, 0.3, 0.024, 0.3), Math.PI / 2, ry, 0);
    B.mesh(G.disc, 'white', x + nx * 0.026, y, z + nz * 0.026, 0.24, 0.24, 1, ry);
    const lens = B.mesh(G.disc, haloMat(), x + nx * 0.034, y, z + nz * 0.034, 0.34, 0.34, 1, ry); lens.userData.dynamic = true; lens.renderOrder = 4;
    const rec = estate(Object.assign({ name: 'Underwater light', kind: 'led', noFail: true, chain: 'estate:pool-under', style: 'none', pos: [x + nx * 0.6, y, z + nz * 0.6], target: 1.3, range: 8, corona: 0.2, lightType: 'subtlePulse' }, o));   // (sealed units, new with the garden's lighting)
    rec.bulbBox = lens; water.lamp(lx, y, lz, rec);
    return rec;
  };

  /* ---- the upper pool: a raised basin of dressed stone, tiled inside, its east lip lowered to a weir ---- */
  const t = 0.3, zc = (WEIR.z0 + WEIR.z1) / 2, wz = WEIR.z1 - WEIR.z0;
  for (const [a0, a1, b0, b1] of [[UP.x0, UP.x1, UP.z0, UP.z0 + t], [UP.x0, UP.x1, UP.z1 - t, UP.z1], [UP.x0, UP.x0 + t, UP.z0 + t, UP.z1 - t], [UP.x1 - t, UP.x1, UP.z0 + t, WEIR.z0], [UP.x1 - t, UP.x1, WEIR.z1, UP.z1 - t]]) {
    B.solid('gothicStone', a0, a1, D.y, UP.rim - 0.07, b0, b1, { kind: 'wall', structural: false });
    // its coping: the long sides run through to the corners, the others stop against them (and at the weir)
    if (a1 - a0 > b1 - b0) capRun('poolCoping', 'x', a0 - 0.06, a1 + 0.06, b0 - 0.06, b1 + 0.06, UP.rim - 0.07, UP.rim);
    else capRun('poolCoping', 'z', b0 + (b0 === UP.z0 + t ? 0.06 : 0), b1 - (b1 === UP.z1 - t ? 0.06 : 0), a0 - 0.06, a1 + 0.06, UP.rim - 0.07, UP.rim);
  }
  B.solid('gothicStone', UP.x1 - t, UP.x1, D.y, FALLS[0] - 0.05, WEIR.z0, WEIR.z1, { kind: 'wall', structural: false });     // the weir, a thumb's depth under the water
  B.boxE('poolWetStone', UP.x1 - t - 0.04, UP.x1 + 0.03, FALLS[0] - 0.05, FALLS[0], WEIR.z0, WEIR.z1);
  P.addWall(UP.x1 - t, UP.x1, WEIR.z0, WEIR.z1, D.y, UP.rim, { kind: 'rail' });
  { const s = up.shell(), x0 = UP.x0 + t, x1 = UP.x1 - t, z0 = UP.z0 + t, z1 = UP.z1 - t, yT = UP.rim - 0.072, e = 0.02;
    B.boxE(s, x0, x1, D.y + 0.004, UP.floor, z0, z1);
    B.boxE(s, x0, x0 + e, UP.floor, yT, z0, z1); B.boxE(s, x0 + e, x1 - e, UP.floor, yT, z0, z0 + e); B.boxE(s, x0 + e, x1 - e, UP.floor, yT, z1 - e, z1);
    B.boxE(s, x1 - e, x1, UP.floor, yT, z0, WEIR.z0); B.boxE(s, x1 - e, x1, UP.floor, yT, WEIR.z1, z1); B.boxE(s, x1 - e, x1, UP.floor, FALLS[0] - 0.052, WEIR.z0, WEIR.z1);
    flat(up.surface(), x0, x1, z0, z1, UP.water).renderOrder = 5;
    flat(up.surface(), x1, UP.x1, WEIR.z0, WEIR.z1, UP.water).renderOrder = 5;                          // (and over the weir)
    niche(up, x0 + e, UP.water - 0.45, zc, 1, 0, x0 + 2.6, zc, { id: 'pool-under-up', colour: 0xb4f0e4, target: 1.1, range: 7 });
  }

  /* ---- the water stairs: from the weir down four stone steps into the swimming pool, between stepped cheeks ---- */
  for (let i = 1; i < FALLS.length; i++) {
    const x0 = UP.x1 + (i - 1) * 0.5, last = i === FALLS.length - 1, x1 = last ? LO.x0 + 0.05 : x0 + 0.5;
    B.boxE('gothicStone', x0, last ? LO.x0 : x1, D.y, FALLS[i] - 0.05, WEIR.z0, WEIR.z1);
    B.boxE('poolWetStone', x0, x1 + (last ? 0 : 0.025), FALLS[i] - 0.05, FALLS[i], WEIR.z0, WEIR.z1);     // the tread, with a nosing (the last one is the lip over the pool)
    for (const [z0, z1] of [[WEIR.z0 - 0.26, WEIR.z0], [WEIR.z1, WEIR.z1 + 0.26]]) {
      B.boxE('gothicStone', x0, x0 + 0.5, D.y, FALLS[i] + 0.22, z0, z1); B.boxE('poolCoping', x0 - 0.02, x0 + 0.52, FALLS[i] + 0.22, FALLS[i] + 0.28, z0 - 0.03, z1 + 0.03);
    }
  }
  P.addWall(UP.x1, LO.x0, WEIR.z0 - 0.26, WEIR.z1 + 0.26, D.y, 0.4, { kind: 'rail' });
  const fall = lo.fall({ speed: 1.0, streak: [90, 13], thin: 0.36 });
  const sheet = B.mesh(shape('poolCascade'), fall, 0, 0, zc, 1, 1, wz - 0.04); sheet.userData.dynamic = true; sheet.renderOrder = 6;
  const froth = lo.fall({ speed: 0.5, streak: [60, 3], thin: 0.3 });
  const frothM = turn(B.mesh(G.plane, froth, LO.x0 + 0.6, LO.water + 0.005, zc, wz, 1.0, 1), -Math.PI / 2, Math.PI / 2, 0); frothM.userData.dynamic = true; frothM.renderOrder = 6;
  lo.ring(LO.x0 + 0.5, zc, 0.05);

  /* ---- the swimming pool: sunk in the terrace, tiled, a metre deep at its steps and nearly two under the slide ---- */
  { const s = lo.shell(), sl = Math.hypot(LO.z1 - LO.z0, LO.floor - LO.deep), e = 0.012, yB = LO.deep - 0.12, yT = D.y - 0.058;
    const fl = B.box(s, (LO.x0 + LO.x1) / 2, (LO.floor + LO.deep) / 2 - 0.05, (LO.z0 + LO.z1) / 2, LO.x1 - LO.x0 + 0.08, 0.1, sl + 0.1); fl.rotation.x = Math.asin((LO.floor - LO.deep) / sl); fl.updateMatrix();
    B.boxE(s, LO.x0 - 0.05, LO.x0 + e, yB, yT, LO.z0 - 0.05, LO.z1 + 0.05); B.boxE(s, LO.x1 - e, LO.x1 + 0.05, yB, yT, LO.z0 - 0.05, LO.z1 + 0.05);
    B.boxE(s, LO.x0 + e, LO.x1 - e, yB, yT, LO.z0 - 0.05, LO.z0 + e); B.boxE(s, LO.x0 + e, LO.x1 - e, yB, yT, LO.z1 - e, LO.z1 + 0.05);
    // the entry steps: right across the shallow end, a line of dark tiles along the nose of each
    const nose = lo.shellOf(0x1f5f8f, 0x2a6c9c);
    for (let i = 0; i < 3; i++) {
      const top = LO.water - 0.22 - i * 0.27, z1 = LO.z0 + 0.36 * (i + 1);
      B.boxE(s, LO.x0 + e, LO.x1 - e, LO.floor - 0.3, top, LO.z0 + e, z1);
      B.boxE(nose, LO.x0 + e, LO.x1 - e, top - 0.03, top + 0.002, z1 - 0.05, z1 + 0.003);
    }
    flat(lo.surface(), LO.x0 + e, LO.x1 - e, LO.z0 + e, LO.z1 - e, LO.water).renderOrder = 5;
    // its lamps: two in the east wall, facing away from where you sit, and one in the deep end
    niche(lo, LO.x1 - e, LO.water - 0.5, 60.6, -1, 0, LO.x1 - 2.6, 60.2, { id: 'pool-under-34', colour: 0xbfe8ff });
    niche(lo, LO.x1 - e, LO.water - 0.5, 64.6, -1, 0, LO.x1 - 2.6, 65.0, { id: 'pool-under-30', colour: 0xbfe8ff });
    niche(lo, -29.2, LO.water - 0.6, LO.z1 - e, 0, -1, -31.0, LO.z1 - 2.4, { id: 'pool-under-n', colour: 0xbfe8ff, target: 1.1 });
  }
  coping('z', LO.z0 - 0.32, LO.z1 + 0.32, LO.x1, 1);
  coping('z', LO.z0 - 0.32, WEIR.z0 - 0.29, LO.x0, -1); coping('z', WEIR.z1 + 0.29, LO.z1 + 0.32, LO.x0, -1);
  coping('x', LO.x0 + 0.04, LO.x1 - 0.04, LO.z0, -1); coping('x', LO.x0 + 0.04, LO.x1 - 0.04, LO.z1, 1);
  for (const [a0, a1, b0, b1] of [[LO.x0 - 0.3, LO.x1 + 0.3, LO.z0 - 0.3, LO.z0], [LO.x0 - 0.3, LO.x1 + 0.3, LO.z1, LO.z1 + 0.3], [LO.x1, LO.x1 + 0.3, LO.z0, LO.z1], [LO.x0 - 0.3, LO.x0, LO.z0, WEIR.z0 - 0.26], [LO.x0 - 0.3, LO.x0, WEIR.z1 + 0.26, LO.z1]]) P.addWall(a0, a1, b0, b1, D.y, D.y + 0.5, { kind: 'rail' });
  // grab rails either side of the steps, a ladder out of the deep end, and the lids of the skimmers
  for (const x of [-31.9, -28.1]) { B.mesh(shape('poolGrab'), 'chrome', x, D.y + 0.018, LO.z0, 1, 1, 1, 0); B.mesh(G.cyl, 'chrome', x, D.y + 0.024, LO.z0 - 0.55, 0.09, 0.012, 0.09); P.addWall(x - 0.05, x + 0.05, LO.z0 - 0.6, LO.z0 - 0.5, D.y, D.y + 0.9, { kind: 'tree', occludes: false }); }
  for (const dz of [-0.25, 0.25]) { B.mesh(shape('poolLadder'), 'chrome', LO.x1, D.y + 0.018, 68.35 + dz, 1, 1, 1, -Math.PI / 2); B.mesh(G.cyl, 'chrome', LO.x1 + 0.24, D.y + 0.024, 68.35 + dz, 0.09, 0.012, 0.09); }
  for (let k = 0; k < 3; k++) B.box('chrome', LO.x1 - 0.32, LO.water - 0.22 - k * 0.27, 68.35, 0.09, 0.025, 0.5);
  P.addWall(LO.x1 + 0.2, LO.x1 + 0.3, 68.05, 68.65, D.y, D.y + 0.8, { kind: 'tree', occludes: false });
  for (const z of [57.3, 66.9]) B.box('white', LO.x0 - 0.62, D.y + 0.004, z, 0.26, 0.008, 0.26);

  /* ---- the jets: six flush brass nozzles in the east terrace, each throwing a rod of clear water out over the pool ---- */
  const jetMat = lo.clear({ grow: true, body: 0.14, rough: 0.04 }), jets = [];
  for (const z of JETS) {
    B.mesh(G.cyl, 'brass', JET.x, D.y + 0.006, z, 0.16, 0.012, 0.16); B.mesh(G.cyl, 'black', JET.x, D.y + 0.013, z, 0.045, 0.004, 0.045);
    const j = B.mesh(shape('poolJet'), jetMat, JET.x, D.y + 0.03, z, 1, 1, 1, -Math.PI / 2); j.userData.dynamic = true; j.renderOrder = 7; j.frustumCulled = false; j.visible = false; jets.push(j);
    lo.ring(JET.x - JET.reach, z, 0.028);
  }

  /* ---- the slide: a platform on the lawn above the north wall, a ladder up to it, and a moulded blue trough that
          swings round over a rockery and out over the deep end ---- */
  B.mesh(shape('poolFlume'), 'poolGelcoat', 0, 0, 0, 1, 1, 1);
  const film = lo.fall({ speed: 1.6, streak: [14, 30], thin: 0.1 });
  const filmM = B.mesh(shape('poolFlumeWater'), film, 0, 0, 0, 1, 1, 1); filmM.userData.dynamic = true; filmM.renderOrder = 6;
  lo.ring(-31.0, 67.75, 0.04);
  { const PX0 = -30.9, PX1 = -29.9, PZ0 = 71.4, PZ1 = 72.12, PY = 1.25, LAD = -29.0;
    B.boxE('poolGelcoat', PX0, PX1, PY - 0.05, PY, PZ0, PZ1);                                                           // the platform, on four legs
    for (const [x, z] of [[PX0 + 0.06, PZ0 + 0.04], [PX0 + 0.06, PZ1 - 0.04], [PX1 - 0.06, PZ0 + 0.04], [PX1 - 0.06, PZ1 - 0.04]]) { rod(G.post, 'chrome', x, 0, z, x, PY - 0.05, z, 0.022); B.mesh(G.cyl, 'chrome', x, 0.008, z, 0.11, 0.016, 0.11); }
    for (const z of [PZ0 + 0.04, PZ1 - 0.04]) rod(G.post, 'chrome', LAD, 0, z, PX1, PY - 0.03, z, 0.022);              // the ladder: two stringers and five treads
    for (let k = 1; k <= 5; k++) { const u = k / 6; B.box('poolGelcoat', LAD + (PX1 - LAD) * u, (PY - 0.03) * u, (PZ0 + PZ1) / 2, 0.17, 0.03, PZ1 - PZ0 - 0.1); }
    B.mesh(shape('poolSlideRail'), 'chrome', 0, 0, 0, 1, 1, 1);                                                          // the handrails, and their balusters on the platform
    for (const z of [71.43, 72.09]) for (const x of [PX1 - 0.04, PX0 + 0.3]) rod(G.post, 'chrome', x, PY, z, x, 2.05, z, 0.014);
    // steel legs under the trough where it crosses the wall and the rocks
    const fr = slideFrames(10);
    for (const i of [3, 5, 7]) { const f = fr[i], y0 = f.p.z > D.z1 ? 0 : D.y; rod(G.post, 'chrome', f.p.x, y0, f.p.z, f.p.x, f.p.y - 0.02, f.p.z, 0.028); }
  }
  // the rockery under it: real boulders on the terrace and on the lawn above, ferns and grasses in the cracks
  const rocks = [[-33.3, 70.4, 1.7, 0.9, 0], [-31.75, 70.55, 1.5, 1.3, 0], [-34.35, 70.6, 1.2, 0.8, 0], [-30.75, 70.3, 1.3, 0.95, 0], [-34.0, 69.78, 1.0, 0.55, 0], [-32.6, 69.72, 0.9, 0.5, 0], [-30.0, 70.5, 1.0, 0.6, 0], [-34.95, 70.05, 0.8, 0.45, 0],
    [-32.7, 72.0, 1.4, 0.6, 1], [-33.9, 71.75, 1.1, 0.5, 1], [-31.6, 72.45, 0.9, 0.45, 1], [-34.7, 71.6, 0.8, 0.4, 1]];
  for (const [x, z, s, h, lawn] of rocks) {
    const sx = s * (1 + rnd() * 0.3), sz = s * (0.9 + rnd() * 0.3), ry = rnd() * 3, y0 = (lawn ? 0 : D.y) - h * 0.1;
    if (!(B.rock && B.rock(x, y0, z, sx, h * 1.1, sz, ry))) B.mesh(G.lowSphere, 'stone', x, y0 + h * 0.55, z, sx, h * 1.1, sz, ry);
  }
  P.addWall(-35.5, -28.8, 69.45, 72.9, D.y, 1.6, { kind: 'furniture', tag: 'rocks' });
  for (const [x, z, y, id, s] of [[-33.0, 69.45, D.y, 'fern_clump', 0.5], [-34.55, 69.6, D.y, 'grass_clump', 0.55], [-31.3, 69.6, D.y, 'fern_clump', 0.55], [-29.5, 69.9, D.y, 'grass_clump', 0.6], [-30.3, 71.5, 0, 'fern_clump', 0.6],
    [-33.2, 72.7, 0, 'grass_clump', 0.7], [-34.6, 72.3, 0, 'fern_clump', 0.6], [-32.2, 71.1, 0.1, 'fern_clump', 0.45], [-35.2, 70.9, D.y + 0.3, 'grass_clump', 0.5], [-30.9, 72.9, 0, 'grass_clump', 0.65], [-29.3, 70.9, D.y + 0.2, 'fern_clump', 0.5]]) B.plant(id, x, z, s, rnd() * 6.283, { y, soft: true });

  /* ---- things to sit and lie on ---- */
  const lanternGlow = haloMat(); let lanterns = 0;
  const lantern = (x, y, z) => {                                             // a real oil lantern (32-models), its flame a lamp of the garden's
    real('Lantern_01', x, y, z, 1.25, rnd() * 6.283) || B.mesh(G.cyl, 'iron', x, y + 0.16, z, 0.1, 0.32, 0.1);
    const fl = B.mesh(G.lowSphere, lanternGlow, x, y + 0.155, z, 0.115, 0.125, 0.115); fl.renderOrder = 4;   // (the scan's glass is solid: the flame is a glow laid over it)
    const rec = wash(led({ id: 'pool-lantern-' + lanterns, name: 'Lantern', pos: [x, y + 0.18, z], colour: 0xffb060, target: 0.42, range: 3.4, corona: 0.1 }), 1.5, 0.3);
    if (!lanterns++) rec.bulbBox = fl;
  };
  const sideTable = (x, z, ry) => {
    const f = K.frame(B, x, z, D.y, ry || 0);
    f.box('hTeak', 0, 0.425, 0, 0.46, 0.035, 0.46); f.box('hTeak', 0, 0.15, 0, 0.36, 0.02, 0.36);
    for (const [lx, lz] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) f.box('hTeak', lx, 0.205, lz, 0.04, 0.41, 0.04);
    block(x, z, 0.23, 0.44, 'table');
    return D.y + 0.443;
  };
  const parasol = (x, z) => {
    B.mesh(G.cyl, 'poolCoping', x, D.y + 0.04, z, 0.5, 0.08, 0.5); rod(G.post, 'hTeak', x, D.y + 0.08, z, x, D.y + 2.46, z, 0.024);
    B.mesh(G.cone, 'hFabricSand', x, D.y + 2.27, z, 2.9, 0.5, 2.9); B.mesh(G.sphere, 'hTeak', x, D.y + 2.55, z, 0.07, 0.08, 0.07);
    for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5 + 0.3; rod(G.post, 'hTeak', x, D.y + 2.44, z, x + Math.cos(a) * 1.38, D.y + 2.03, z + Math.sin(a) * 1.38, 0.009); }
    block(x, z, 0.25, 0.5, 'parasol');
  };
  /* a piece that seats people: the real thing, and its cushions (lx, lz in its own frame, front to +z) */
  const seat = (id, x, z, k, ry, w, d, h, tag, pillows) => {
    real(id, x, D.y, z, k, ry);
    const f = K.frame(B, x, z, D.y, ry); f.collide(w, d, h, tag);
    for (const [lx, lz, y, da] of pillows || []) { const [px, pz] = f.at(lx, lz); real('throw_pillows_01', px, D.y + y, pz, 0.8, ry + da); }
  };
  // the sun terrace, east of the water: four teak loungers in two pairs, feet to the pool, a parasol and a table to each pair
  const LX = -22.0;
  [55.35, 58.35].forEach((zp, i) => {
    for (const s of [-1, 1]) {
      K.lounger(B, LX, zp + s * 0.6, D.y, -Math.PI / 2, { wood: 'hTeak', mat: 'hFabricWhite' });
      const tw = B.mesh(G.cyl, i ? 'hTowel' : 'hTowelGrey', LX - 0.72, D.y + 0.395, zp + s * 0.6, 0.13, 0.52, 0.13); tw.rotation.x = Math.PI / 2; tw.updateMatrix();     // a rolled towel at the foot
    }
    lantern(LX + 0.42, sideTable(LX + 0.42, zp), zp);
    parasol(LX + 1.05, zp);
  });
  // the fire circle, north of the steps: two garden sofas and a rocking chair round a stone fire pit
  seat('painted_wooden_sofa', PIT.x, 69.5, 0.8, Math.PI, 1.96, 0.66, 0.9, 'sofa', [[-0.52, -0.06, 0.5, 0.1], [0.55, -0.06, 0.5, -0.15]]);
  seat('painted_wooden_sofa', -19.72, PIT.z, 0.8, -Math.PI / 2, 1.96, 0.66, 0.9, 'sofa', [[0.5, -0.06, 0.5, 0.12]]);
  seat('Rockingchair_01', PIT.x - 0.15, 64.75, 1, 0.1, 0.72, 0.85, 0.9, 'rocking chair');
  lantern(-20.25, sideTable(-20.25, 69.45, 0.2), 69.45);
  lantern(-24.05, sideTable(-24.05, 69.3, -0.15), 69.3);
  real('stone_fire_pit', PIT.x, D.y, PIT.z, 1, 0.4) || B.mesh(G.cyl, 'stone', PIT.x, D.y + 0.15, PIT.z, 1.4, 0.3, 1.4);
  B.mesh(G.cyl, 'black', PIT.x, D.y + 0.1, PIT.z, 0.84, 0.02, 0.84);                                                    // the ash, and four split logs laid across it
  for (let i = 0; i < 4; i++) { const a = i * 0.8 + 0.3; turn(B.mesh(G.post, 'bark', PIT.x + Math.cos(a) * 0.07, D.y + 0.19 + i * 0.035, PIT.z + Math.sin(a) * 0.07, 0.1, 0.56, 0.1), Math.PI / 2 - 0.2, a, 0); }
  // more logs, stacked against the wall with their cut ends out
  for (let row = 0, k = 0; row < 3; row++) for (let i = 0; i < 5 - row; i++, k++) {
    const z = 64.9 + row * 0.0575 + i * 0.115, y = D.y + 0.056 + row * 0.098, d = 0.1 + (k % 3) * 0.008;
    turn(B.mesh(G.post, 'bark', -19.52, y, z, d, 0.5, d), 0, 0, Math.PI / 2);
    B.mesh(G.disc, 'hOakLight', -19.772, y, z, d * 0.9, d * 0.9, 1, -Math.PI / 2);
  }
  P.addWall(-19.8, -19.25, 64.82, 65.45, D.y, D.y + 0.34, { kind: 'furniture', tag: 'logs' });
  const fire = { id: 'pool-pit', name: 'The fire pit', kind: 'pit', lit: false, flames: [], pos: { x: PIT.x, y: D.y + 0.45, z: PIT.z } };
  fire.light = B.fixture({ id: 'pool-pit-fire', name: 'The fire pit', circuit: 'fire', kind: 'fire', style: 'fire', pos: [PIT.x, D.y + 0.6, PIT.z], colour: 0xff7a2a, target: 1.7, range: 10, on: false, lightType: 'flicker', noFail: true });
  { const fm = new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });   // (its own: the hearths indoors share theirs)
    for (let i = 0; i < 5; i++) { const a = i * 1.257, fl = B.mesh(G.cone, fm, PIT.x + Math.cos(a) * 0.14, D.y + 0.42, PIT.z + Math.sin(a) * 0.14, 0.25, 0.6, 0.25); fl.userData.dynamic = true; fl.matrixAutoUpdate = true; fl.visible = false; fire.flames.push(fl); } }
  B.interactable({ id: 'fire-pool-pit', label: () => fire.lit ? 'The fire pit: burning' : 'Light the fire pit', pos: [PIT.x - 0.75, D.y + 0.5, PIT.z], n: [-1, 0], floorY: D.y, act: g => g.lightHearth(fire) });
  game.fires.push(fire);
  wash(fire.light, 3.7, 0.55, PIT.x, PIT.z);
  block(PIT.x, PIT.z, 0.66, 0.4, 'fire pit');
  // a table and chairs by the upper pool, and a bench in the south-west corner
  real('garden_table', -40.0, D.y, 69.15, 1, 0);
  for (const [dx, dz, ry] of [[-0.66, 0, Math.PI / 2], [0.66, 0, -Math.PI / 2], [0, -0.66, 0], [0, 0.66, Math.PI]]) real('garden_chair', -40.0 + dx, D.y, 69.15 + dz, 1, ry + (rnd() - 0.5) * 0.3);
  P.addWall(-40.95, -39.05, 68.25, 70.05, D.y, D.y + 0.8, { kind: 'furniture', tag: 'table and chairs' });
  lantern(-40.05, D.y + 0.726, 69.2);
  seat('painted_wooden_bench', -40.0, 54.3, 1, 0, 1.17, 0.5, 0.9, 'bench');

  /* ---- planting: beds at the foot of the walls, ivy down them, clay pots, and the garden above looking in ---- */
  B.room = 'grounds';
  const bed = (x0, x1, z0, z1, back, o) => {
    B.boxE('soil', x0, x1, D.y, D.y + 0.09, z0, z1);
    const kerb = (a0, a1, b0, b1) => B.boxE('poolCoping', a0, a1, D.y, D.y + 0.13, b0, b1);                 // a stone kerb along its open side
    if (back === 'z-') kerb(x0, x1, z1, z1 + 0.08); else if (back === 'z+') kerb(x0, x1, z0 - 0.08, z0); else if (back === 'x-') kerb(x1, x1 + 0.08, z0, z1); else kerb(x0 - 0.08, x0, z0, z1);
    P.addWall(x0 - (back === 'x+' ? 0.08 : 0), x1 + (back === 'x-' ? 0.08 : 0), z0 - (back === 'z+' ? 0.08 : 0), z1 + (back === 'z-' ? 0.08 : 0), D.y, D.y + 0.45, { kind: 'rail', tag: 'bed' });
    B.plantBed(x0, x1, z0, z1, D.y + 0.09, Object.assign({ back }, o));
  };
  const SMALL = ['othonna_e', 'searsia_e'];                                    // (beside the narrow walks nothing that would hang across them)
  bed(D.x0 + 1.05, D.x1 - 0.95, D.z0, D.z0 + 0.85, 'z-', { seed: 3, tall: SMALL });
  bed(D.x0, D.x0 + 1.0, D.z0, D.z1, 'x-', { seed: 5, phase: 1.2, tall: SMALL });
  bed(D.x0 + 1.05, -35.7, D.z1 - 0.85, D.z1, 'z+', { seed: 7, phase: 2.1 });
  bed(-28.6, D.x1 - 0.95, D.z1 - 0.85, D.z1, 'z+', { seed: 9 });
  bed(D.x1 - 0.9, D.x1, D.z0, 60.55, 'x+', { seed: 11, phase: 0.7 });
  // ivy on the walls: here and there behind the beds, and thick behind the sofa where there is no bed
  { const ivy = (x, z, ry, i) => B.leafPanel(i % 2 ? 'ivy' : 'ivy_trail', x, D.y + 0.04, z, i % 2 ? 1.3 : 0.9, 0.84, ry, i % 3 === 0);
    let i = 0;
    for (let x = D.x0 + 2.2; x < D.x1 - 1; x += 3.3) { ivy(x, D.z0 + 0.03, 0, i++); if (Math.abs(x + 32) > 3.6) ivy(x + 1.4, D.z1 - 0.03, Math.PI, i++); }
    for (let z = D.z0 + 1.6; z < D.z1 - 1; z += 3.1) ivy(D.x0 + 0.03, z, Math.PI / 2, i++);
    for (let z = D.z0 + 2.0; z < 60; z += 3.0) ivy(D.x1 - 0.03, z, -Math.PI / 2, i++);
    for (let z = 63.95; z < D.z1 - 0.5; z += 1.22) ivy(D.x1 - 0.03, z, -Math.PI / 2, i++);
  }
  /* a big clay pot (a real one: 32-models), planted */
  const pot = (x, z, k, plant, ps) => {
    real('planter_pot_clay', x, D.y, z, k, rnd() * 6.283) || B.mesh(G.cyl, 'terracottaPot', x, D.y + 0.11 * k, z, 0.26 * k, 0.22 * k, 0.26 * k);
    B.mesh(G.cyl, 'soil', x, D.y + 0.2 * k, z, 0.2 * k, 0.012, 0.2 * k);
    if (plant) B.plant(plant, x, z, ps || 1, rnd() * 6.283, { y: D.y + 0.19 * k, soft: true });
    block(x, z, 0.13 * k, 0.22 * k, 'pot');
  };
  pot(-20.95, 60.4, 2.6, 'pachira', 0.62); pot(-20.95, 63.6, 2.6, 'pachira', 0.62);                 // either side of the foot of the steps
  pot(-41.1, 54.3, 2.0, 'othonna_e', 0.75); pot(-38.9, 54.3, 2.0, 'othonna_e', 0.75);               // at the ends of the bench
  pot(-38.3, 69.85, 2.2, 'fern_clump', 0.6); pot(-35.35, 55.55, 2.4, 'searsia_e', 0.8); pot(-35.35, 68.45, 2.4, 'searsia_e', 0.8);
  // on the lawn above: young firs down the west side, an old tree at two corners, shrubs along the rim
  for (let z = D.z0 + 1.2; z < D.z1; z += 3.0) { const h = 4.6 + rnd() * 1.6; B.plant('fir_b', D.x0 - 1.4, z, h / 12.5, z * 1.3); }
  BM.gardenTree(B, D.x0 - 2.0, D.z0 - 2.2, 0.56, game, 5, 'old'); BM.gardenTree(B, D.x0 - 2.0, D.z1 + 2.2, 0.56, game, 5, 'old');
  { const shrub = (x, z, i) => B.plant(rnd() < 0.5 ? 'searsia_e' : (i % 2 ? 'othonna_e' : 'didelta_s'), x + (rnd() - 0.5) * 0.3, z + (rnd() - 0.5) * 0.3, 0.95 + rnd() * 0.3, rnd() * 6.283, { soft: true });
    for (let i = 0; i < 17; i++) { const x = D.x0 + 0.6 + i / 16 * (D.x1 - D.x0 - 1.2); shrub(x, D.z0 - 0.9, i); if (Math.abs(x + 32) > 3.9) shrub(x, D.z1 + 0.9, i); }
    for (let i = 0; i < 11; i++) { const z = D.z0 + 0.8 + i / 10 * (D.z1 - D.z0 - 1.6); if (Math.abs(z - 62) > 3.2) shrub(D.x1 + 0.95, z, i); }
  }

  /* ---- the lights ---- */
  B.room = 'sunken pool';
  // path lights: low bronze hats along the kerbs of the beds, every few paces
  { const glow = glowMat(); let n = 0;
    const path = (x, z, r) => {
      rod(G.post, 'poolBronze', x, D.y, z, x, D.y + 0.45, z, 0.012); B.mesh(G.cone, 'poolBronze', x, D.y + 0.48, z, 0.21, 0.075, 0.21);
      const lens = B.mesh(G.cyl, glow, x, D.y + 0.428, z, 0.075, 0.03, 0.075);
      const rec = wash(led({ id: 'pool-path-' + n, name: 'Path light', pos: [x, D.y + 0.4, z], target: 0.5, range: 4.4 }), r || 1.45, 0.5); if (!n++) rec.bulbBox = lens;
      P.addWall(x - 0.04, x + 0.04, z - 0.04, z + 0.04, D.y, D.y + 0.5, { kind: 'tree', occludes: false });
    };
    for (const x of [-43.2, -37.6, -32.0, -26.6]) path(x, D.z0 + 1.03, x > -35 ? 0.95 : 1.45);   // (…short of the water)
    for (const x of [-42.6, -37.0, -27.4, -24.7, -20.9]) path(x, D.z1 - 1.03, x > -28 && x < -26 ? 0.95 : 1.45);
    for (const z of [54.9, 59.5, 64.5, 69.1]) path(D.x0 + 1.18, z);
    for (const z of [56.85, 59.9]) path(D.x1 - 1.08, z);
  }
  // a line of light under the coping of the upper pool, washing down its stone
  { const glow = glowMat(), y0 = UP.rim - 0.086, y1 = UP.rim - 0.072, q = 0.014;
    const first = B.boxE(glow, UP.x0, UP.x1, y0, y1, UP.z0 - q, UP.z0); B.boxE(glow, UP.x0, UP.x1, y0, y1, UP.z1, UP.z1 + q);
    B.boxE(glow, UP.x0 - q, UP.x0, y0, y1, UP.z0, UP.z1); B.boxE(glow, UP.x1, UP.x1 + q, y0, y1, UP.z0, WEIR.z0 - 0.3); B.boxE(glow, UP.x1, UP.x1 + q, y0, y1, WEIR.z1 + 0.3, UP.z1);
    const recs = [['s', -40, UP.z0 - 0.3], ['n', -40, UP.z1 + 0.3], ['w', UP.x0 - 0.3, 62]].map(([k, x, z]) => led({ id: 'pool-rim-' + k, name: 'Rim light', pos: [x, UP.rim - 0.3, z], target: 0.5, range: 5, corona: 0 }));
    recs[0].bulbBox = first; first.userData.dynamic = true;
    for (const x of [-42.6, -40.0, -37.4]) { wash(recs[0], 1.25, 0.24, x, UP.z0 - 0.55); wash(recs[1], 1.25, 0.24, x, UP.z1 + 0.55); }
    for (const z of [57.6, 60.5, 63.5, 66.4]) wash(recs[2], 1.25, 0.24, UP.x0 - 0.55, z);
  }
  // lights let into the cheeks of the garden steps
  { const glow = glowMat();
    [[61.0, 1, 's'], [63.0, -1, 'n']].forEach(([z, n, k]) => {
      let first = null;
      for (const i of [0, 2]) { const x = D.x1 - 1.6 + i * 0.4 + 0.2, y = D.y + (i + 1) * 0.2 + 0.075; B.box('poolBronze', x, y, z + n * 0.004, 0.2, 0.07, 0.012); const l = B.box(glow, x, y - 0.004, z + n * 0.009, 0.16, 0.034, 0.012); first = first || l; }
      const rec = led({ id: 'pool-step-' + k, name: 'Step light', pos: [D.x1 - 0.9, D.y + 0.5, z + n * 0.3], target: 0.45, range: 3.5, corona: 0 });
      if (k === 's') { rec.bulbBox = first; first.userData.dynamic = true; wash(rec, 1.5, 0.3, D.x1 - 2.1, 62); }
    });
  }
  // the trees lit from below: a can in the ground at the foot of each, its light up in the boughs
  { const glow = glowMat(); let n = 0;
    const uplight = (id, x, z, tx, tz, y, o) => {
      B.mesh(G.cyl, 'poolBronze', x, 0.05, z, 0.15, 0.1, 0.15);
      const lens = turn(B.mesh(G.disc, glow, x, 0.102, z, 0.11, 0.11, 1), -Math.PI / 2, 0, 0);
      const rec = wash(led(Object.assign({ id, name: 'Tree uplight', pos: [x + (tx - x) * 0.6, y, z + (tz - z) * 0.6], target: 0.95, range: 7.5, corona: 0 }, o)), 1.3, 0.28, x, z, 0.06); if (!n++) { rec.bulbBox = lens; lens.userData.dynamic = true; }
    };
    uplight('pool-tree-s', D.x0 - 0.9, D.z0 - 2.2, D.x0 - 2.0, D.z0 - 2.2, 2.4); uplight('pool-tree-n', D.x0 - 0.9, D.z1 + 2.2, D.x0 - 2.0, D.z1 + 2.2, 2.4);
    uplight('pool-tree-e', -18.3, 70.2, -17.3, 70.8, 3.0, { range: 9, target: 1.1 }); uplight('pool-tree-se', -18.4, 52.4, -17.8, 51.9, 2.6);
    uplight('pool-tree-w', D.x0 - 0.55, 60.2, D.x0 - 1.4, 60.2, 1.9, { target: 0.8, range: 6 });
    uplight('pool-fir-s', D.x0 - 0.55, 54.2, D.x0 - 1.4, 54.2, 1.9, { target: 0.8, range: 6 }); uplight('pool-fir-n', D.x0 - 0.55, 69.2, D.x0 - 1.4, 69.2, 1.9, { target: 0.8, range: 6 });
  }
  // the water stairs and the slide: a small lamp to each side
  for (const [z, k] of [[58.4, 's'], [65.6, 'n']]) { B.mesh(G.cyl, 'poolBronze', -34.9, D.y + 0.06, z, 0.1, 0.12, 0.1); led({ id: 'pool-cascade-' + k, name: 'Cascade light', pos: [-34.7, D.y + 0.55, z + (z < 62 ? 1.0 : -1.0)], colour: 0xfff0d8, target: 0.7, range: 5, corona: 0 }); }
  B.mesh(G.cyl, 'poolBronze', -28.55, D.y + 0.06, 69.75, 0.1, 0.12, 0.1);
  led({ id: 'pool-slide-spot', name: 'Slide light', pos: [-30.4, D.y + 1.3, 69.0], colour: 0xfff0d8, target: 0.9, range: 6.5, corona: 0 });
  // strings of festoon lamps over the fire circle, slung between four posts
  { const top = D.y + 2.75, posts = [[-24.75, 64.4], [-19.32, 64.4], [-19.32, 70.42], [-24.75, 70.42]], glow = glowMat(); let first = null;
    for (const [x, z] of posts) { rod(G.post, 'poolBronze', x, D.y, z, x, top + 0.05, z, 0.03); B.mesh(G.cyl, 'poolBronze', x, D.y + 0.01, z, 0.16, 0.02, 0.16); P.addWall(x - 0.05, x + 0.05, z - 0.05, z + 0.05, D.y, D.y + 2.6, { kind: 'tree', occludes: false }); }
    const span = (a, b, sag) => {
      const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.46), at = u => [a[0] + (b[0] - a[0]) * u, top - sag * 4 * u * (1 - u), a[1] + (b[1] - a[1]) * u];
      for (let i = 0; i < 6; i++) { const p = at(i / 6), q = at((i + 1) / 6); rod(G.post, 'black', p[0], p[1], p[2], q[0], q[1], q[2], 0.005); }
      for (let i = 0; i < n; i++) { const p = at((i + 0.5) / n); B.mesh(G.post, 'black', p[0], p[1] - 0.025, p[2], 0.022, 0.05, 0.022); const m = B.mesh(G.lowSphere, glow, p[0], p[1] - 0.078, p[2], 0.062, 0.076, 0.062); first = first || m; }
    };
    for (let i = 0; i < 4; i++) span(posts[i], posts[(i + 1) % 4], 0.26);
    span(posts[0], posts[2], 0.42); span(posts[1], posts[3], 0.42);
    wash(led({ id: 'pool-festoon-a', name: 'Festoon lamps', pos: [PIT.x, top - 0.35, 65.9], colour: 0xffc98a, target: 0.85, range: 7.5, corona: 0 }), 3.3, 0.3).bulbBox = first;
    wash(led({ id: 'pool-festoon-b', name: 'Festoon lamps', pos: [PIT.x, top - 0.35, 68.9], colour: 0xffc98a, target: 0.85, range: 7.5, corona: 0 }), 3.3, 0.3);
  }

  game.poolFx = { lo, up, falls: [fall, froth, film], wet: [sheet, frothM, filmM], jets, jetMat, fire, level: 0, on: false, pos: { x: -35, y: -0.4, z: 62 } };
  B.room = 'grounds';
};

/* the pumps: the water comes down the steps and the slide, the jets grow out along their arcs, both surfaces move;
   and the running water takes the light of the lamps near it */
BM.updatePoolGarden = function (game, dt, t) {
  const f = game.poolFx; if (!f) return;
  f.on = BM.waterRunning ? BM.waterRunning(game, 'pool') : game.grid.live('lodge') && game.estateGroupOn('pool');   // the pumps have their own switch (49y-water.js)
  f.level += ((f.on ? 1 : 0) - f.level) * Math.min(1, dt * (f.on ? 0.8 : 1.5));
  const lv = f.level, vis = lv > 0.02;
  f.lo.pump = lv; f.up.pump = lv * 0.7;
  for (const m of f.falls) m.userData.pw.pwFlow.value = lv;
  for (const o of f.wet) o.visible = vis;
  for (const j of f.jets) j.visible = vis;
  f.jetMat.userData.pw.pwReach.value = Math.min(1.06, lv * 1.2);
  const lit = id => { const l = game.grid.light(id); return l && l.target > 0 ? Math.min(1.2, l.intensity / l.target) : 0; };
  const u = Math.max(lit('pool-under-34'), lit('pool-under-30')), c = Math.max(lit('pool-cascade-s'), lit('pool-cascade-n')), s = lit('pool-slide-spot');
  f.jetMat.userData.pw.pwGlow.value.setRGB(0.10 * u, 0.40 * u, 0.60 * u);
  f.falls[0].userData.pw.pwGlow.value.setRGB(0.30 * c + 0.03 * u, 0.26 * c + 0.10 * u, 0.20 * c + 0.14 * u);
  f.falls[1].userData.pw.pwGlow.value.setRGB(0.04 * u, 0.16 * u, 0.22 * u);
  f.falls[2].userData.pw.pwGlow.value.setRGB(0.22 * s, 0.20 * s, 0.16 * s);
};
})();
