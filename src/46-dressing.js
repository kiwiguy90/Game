/* ==========================================================================
   BLACKTHORN MANOR — 6e. DRESSING THE HOUSE
   Fifty years of neglect: dust sheets over the furniture, cobwebs in every
   corner, damp coming through the ceilings, wallpaper peeling down in long
   strips, fallen plaster, heavy drapes, candelabras burnt down to stubs.
   And the things people remember about a house like this: a grandfather
   clock, a suit of armour, a stag's head, portraits whose eyes catch the
   light, a piano no one plays, a four-poster bed, dolls, a rocking chair.
   ========================================================================== */
(function () {
'use strict';
const BM = window.BM;
const G = BM.G;

/* Plaster that has come down lies on the floor: and the floor, once the house is finished, is the hall's tiles, a carpet, a
   rug or the parquet round one, each standing a little over the boards. Every piece was laid at the level of the boards and
   lay half sunk in whatever covered them. So, when everything is built, each is let down onto (lifted up to) what is under it. */
const fallen = [];
BM.settleFallen = function (B) {
  if (!fallen.length) return;
  const slabs = [], box = new THREE.Box3();
  B.root.updateMatrixWorld(true);
  B.root.traverse(o => {
    if (!o.isMesh || (o.geometry !== G.box && o.geometry !== G.ground) || o.userData.dynamic || !o.visible) return;
    if (!o.material || o.material.transparent || o.material.isShaderMaterial) return;                                          // (not a stain or a puddle)
    const e = o.matrixWorld.elements;
    if (Math.abs(e[1]) + Math.abs(e[2]) + Math.abs(e[4]) + Math.abs(e[6]) + Math.abs(e[8]) + Math.abs(e[9]) > 1e-6) return;   // (lying square)
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
    if (box.max.y - box.min.y > 0.06 || (box.max.x - box.min.x) * (box.max.z - box.min.z) < 0.4) return;   // (thin, and wide: a floor's covering)
    slabs.push([box.min.x, box.max.x, box.min.z, box.max.z, box.max.y]);
  });
  for (const [m, py] of fallen) {
    const x = m.position.x, z = m.position.z; let top = py;
    for (const s of slabs) if (x > s[0] && x < s[1] && z > s[2] && z < s[3] && s[4] > top && s[4] < py + 0.07) top = s[4];
    if (top > py) { m.position.y += top - py; m.updateMatrix(); }
  }
  fallen.length = 0;
};

BM.buildDressing = function (B, game) {
  BM.softenDamp();
  const P = B.phys, rnd = BM.mulberry32(1974);
  B.zone = 'mansion';

  /* rooms: [name, level, x0, x1, z0, z1, floor, ceiling] (inner faces) */
  const R = [
    ['dining', 'ground', -17.8, -6.1, 4.1, 11.8, 0, 4.0], ['drawing', 'ground', 6.1, 17.8, 4.1, 11.8, 0, 4.0],
    ['library', 'ground', 6.1, 17.8, -3.9, 3.9, 0, 4.0], ['back sitting', 'ground', -17.8, -6.1, -3.9, 3.9, 0, 4.0],
    ['kitchen', 'ground', -13.9, -6.1, -11.8, -4.1, 0, 4.0], ['pantry', 'ground', -17.8, -14.1, -11.8, -4.1, 0, 4.0],
    ['bathroom', 'ground', 6.1, 9.9, -11.8, -4.1, 0, 4.0], ['service', 'ground', 10.1, 17.8, -11.8, -4.1, 0, 4.0],
    ['corridor', 'ground', -5.9, 5.9, -11.8, -0.1, 0, 4.0], ['hall', 'ground', -5.9, 5.9, 0.1, 11.8, 0, 8.0],
    ['bedroom1', 'upper', -17.8, -6.1, 4.1, 11.8, 4.2, 8.0], ['bedroom2', 'upper', 6.1, 17.8, 4.1, 11.8, 4.2, 8.0],
    ["eleanor's sitting room", 'upper', -17.8, -6.1, -3.9, 3.9, 4.2, 8.0], ['gallery', 'upper', 6.1, 17.8, -3.9, 3.9, 4.2, 8.0],
    ["eleanor's bedroom", 'upper', -17.8, -6.1, -11.8, -4.1, 4.2, 8.0],
    ['nursery', 'upper', 6.1, 17.8, -11.8, -4.1, 4.2, 8.0], ['upper corridor', 'upper', -5.9, 5.9, -11.8, -0.1, 4.2, 8.0],
    ['cellar w', 'cellar', -17.8, -6.1, -11.8, 1.8, -3.2, -0.2], ['cellar', 'cellar', -5.9, 5.9, -11.8, 1.8, -3.2, -0.2],
    ['cellar e', 'cellar', 6.1, 17.8, -11.8, 1.8, -3.2, -0.2],
  ];
  BM.MANOR_ROOMS = R;
  const LIFT_SHAFT = { x0: 3.9, z0: -4.1 };   // the lift shaft, in the south-east corner of the stair hall on both floors (41-mansion)

  /* ---- cobwebs in the ceiling corners of every room ---- */
  const web = (x, y, z, tx, ty, tz, s) => {
    const m = new THREE.Mesh(G.plane, BM.M('cobweb'));
    m.position.set(x, y, z); m.scale.set(s, s, s);
    m.lookAt(tx, ty, tz);
    m.matrixAutoUpdate = false; m.updateMatrix();
    m.userData.instanceOK = true;
    B.root.add(m);
    return m;
  };
  let webs = 0;
  for (const [name, , x0, x1, z0, z1, , c] of R) {
    // (the stair hall on both floors: the lift shaft stands in its south-east corner, so that web hangs where the shaft meets the east wall)
    const se = /corridor/.test(name) ? LIFT_SHAFT.z0 : z1;
    for (const [cx, cz, sx, sz] of [[x0, z0, 1, 1], [x1, z0, -1, 1], [x0, z1, 1, -1], [x1, se, -1, -1]]) {
      if (rnd() < 0.15) continue;
      const s = 0.8 + rnd() * 0.7;
      web(cx + sx * s * 0.32, c - s * 0.32, cz + sz * s * 0.32, cx + sx * 3, c - 3, cz + sz * 3, s);
      webs++;
    }
  }
  // the attic is thick with them, strung between the rafters
  for (let i = 0; i < 26; i++) {
    const x = -16 + rnd() * 32, z = (rnd() < 0.5 ? -1 : 1) * (2 + rnd() * 4), y = 8.2 + 2.6 - Math.abs(z) * 0.18;
    web(x, y, z, x + (rnd() - 0.5) * 4, y - 2, 0, 1 + rnd()); webs++;
  }

  /* ---- damp through the ceilings, wallpaper peeling in strips, fallen plaster ---- */
  for (const [name, , x0, x1, z0, z1, f, c] of R) {
    if (/cellar/.test(name)) continue;
    const n = name === 'hall' ? 4 : 2;
    for (let i = 0; i < n; i++) {
      const side = Math.floor(rnd() * 4), t = 0.2 + rnd() * 0.6;
      const w = 0.7 + rnd() * 1.2, h = 0.5 + rnd() * 0.8, y = c - h / 2 - 0.05;
      let x, z, ry;
      if (side === 0) { x = x0 + (x1 - x0) * t; z = z0 + 0.012; ry = 0; }
      else if (side === 1) { x = x0 + (x1 - x0) * t; z = z1 - 0.012; ry = Math.PI; }
      else if (side === 2) { x = x0 + 0.012; z = z0 + (z1 - z0) * t; ry = Math.PI / 2; }
      else { x = x1 - 0.012; z = z0 + (z1 - z0) * t; ry = -Math.PI / 2; }
      if (/corridor/.test(name)) {
        // the stair hall: the lift shaft fills its south-east corner, so the east wall is the shaft's south of it, and the south wall the shaft's east of it
        if (side === 3 && z + w / 2 > LIFT_SHAFT.z0 - 0.15) z = LIFT_SHAFT.z0 - 0.15 - w / 2;
        if (side === 1 && x + w / 2 > LIFT_SHAFT.x0 - 0.1) x = LIFT_SHAFT.x0 - 0.1 - w / 2;
      }
      const st = B.mesh(G.plane, 'damp', x, y, z, w, h, 1, ry); st.userData.instanceOK = true;
      // the stain on the ceiling above it
      // (the ceiling's plaster is 2 cm thick and its face is at c - 0.02: the stains had been laid 1.2 cm under c, inside the plaster, and not one of them showed)
      B.mesh(G.ground, 'damp', x + Math.sin(ry) * 0.5, c - 0.026, z + Math.cos(ry) * 0.5, w * 1.2, 1, 1.1, ry).userData.instanceOK = true;
      // a strip of wallpaper hanging away from the wall
      if (name !== 'kitchen' && name !== 'pantry' && name !== 'bathroom' && name !== 'service') {
        const len = 0.6 + rnd() * 0.5, peel = B.box('peel', x + Math.sin(ry) * 0.025 + Math.cos(ry) * (w * 0.3), c - 0.15 - len / 2, z + Math.cos(ry) * 0.025 - Math.sin(ry) * (w * 0.3), 0.22, len, 0.004, ry);
        peel.rotation.set(0.05 + rnd() * 0.06, ry, (rnd() - 0.5) * 0.12, 'YXZ'); peel.updateMatrix(); // curling just off the wall
      }
      // plaster fallen on the floor beneath
      for (let k = 0; k < 4; k++) {
        let px = x + Math.sin(ry) * (0.3 + rnd() * 0.5) + (rnd() - 0.5) * 0.6, pz = z + Math.cos(ry) * (0.3 + rnd() * 0.5) + (rnd() - 0.5) * 0.6, py = f;
        if (/corridor/.test(name)) {
          if (px > LIFT_SHAFT.x0 - 0.2 && pz > LIFT_SHAFT.z0 - 0.2) { if (side === 1) px = LIFT_SHAFT.x0 - 0.2; else pz = LIFT_SHAFT.z0 - 0.2; }   // (not inside the lift shaft)
          // over the cellar stairs it has fallen onto the treads (41-mansion: sixteen of them, going down to the west)
          if (name === 'corridor' && px > -2.38 && px < 3.58 && pz < -10.05) py = -3.2 * (Math.min(15, Math.floor((3.6 - px) / 0.375)) + 1) / 16 + 0.025;
          else if (name === 'corridor' && px > -2.6 && px < 3.7 && pz < -9.8) pz = -9.75;                                   // (nor balanced on the balustrade)
        }
        // (broken pieces, thin, lying as they fell with their crumbs round them: they had been neat white tiles laid flat)
        { const pc = B.box('plaster', px, py + 0.022, pz, 0.1 + rnd() * 0.15, 0.03, 0.08 + rnd() * 0.12, rnd() * 3), q = BM.mulberry32((Math.round(px * 977 + pz * 613 + py * 131) >>> 0) + 7);
          pc.rotation.set((q() - 0.5) * 0.34, pc.rotation.y, (q() - 0.5) * 0.34, 'YXZ'); pc.updateMatrix(); fallen.push([pc, py]);
          for (let j = 0; j < 3; j++) { const cr = B.box('plaster', px + (q() - 0.5) * 0.36, py + 0.011, pz + (q() - 0.5) * 0.36, 0.02 + q() * 0.045, 0.018, 0.02 + q() * 0.04, q() * 3); cr.rotation.set((q() - 0.5) * 0.5, cr.rotation.y, (q() - 0.5) * 0.5, 'YXZ'); cr.updateMatrix(); fallen.push([cr, py]); } }
      }
    }
  }

  /* ---- dust sheets over the furniture (fitted to each piece's collision box) ---- */
  const sheet = new Set(['piano', 'tea chest', 'hall chest']);
  const sheetOver = (f) => {
    const w = f.x1 - f.x0, d = f.z1 - f.z0, h = f.y1 - f.y0;
    if (f.tag === 'piano') B.dustSheet((f.x0 + f.x1) / 2, f.y0, (f.z0 + f.z1) / 2, w + 0.1, h + 0.03, d + 0.1, 'piano', Math.PI);   // (over a grand piano's own shape, its keyboard to the room)
    else B.dustSheet((f.x0 + f.x1) / 2, f.y0, (f.z0 + f.z1) / 2, w + 0.1, h + 0.03, d + 0.1);     // (it lies on the top and hangs to the floor in folds)
  };

  /* ---- the grand piano in the drawing room, under its sheet ---- */
  B.room = 'drawing'; B.levelName = 'ground';
  // (its keyboard is to the room and its tail to the wall, the bentside on the player's right hand; and its stool is left out)
  B.furniture(null, 10.2, 5.4, 0, 1.5, 1.0, 1.8, 'piano');
  for (const [dx, dz] of [[-0.6, 0.72], [0.6, 0.72], [0.3, -0.72]]) B.mesh(G.post, 'piano', 10.2 + dx, 0.3, 5.4 + dz, 0.08, 0.6, 0.08);
  B.mesh(G.post, 'piano', 10.2, 0.25, 5.95, 0.04, 0.5, 0.04);
  { const sx = 10.2, sz = 6.78;                                                        // the stool: turned legs, a rail, a buttoned seat
    for (const dx of [-0.24, 0.24]) for (const dz of [-0.14, 0.14]) { B.mesh(G.post, 'darkWood', sx + dx, 0.21, sz + dz, 0.045, 0.42, 0.045); B.mesh(G.sphere, 'darkWood', sx + dx, 0.3, sz + dz, 0.07, 0.05, 0.07); }
    B.box('darkWood', sx, 0.4, sz, 0.56, 0.07, 0.36); B.box('fabricRed', sx, 0.455, sz, 0.52, 0.05, 0.32);
    for (const dx of [-0.14, 0, 0.14]) B.mesh(G.sphere, 'brass', sx + dx, 0.482, sz, 0.018, 0.008, 0.018);
    P.addWall(sx - 0.28, sx + 0.28, sz - 0.18, sz + 0.18, 0, 0.48, { kind: 'furniture', tag: 'piano stool' }); }
  for (const f of P.furniture) if (sheet.has(f.tag)) sheetOver(f);

  /* ---- the stag's head over the drawing room fire ---- */
  { const x = 15.5, y = 3.35, z = 4.13;
    B.box('darkWood', x, y, z + 0.03, 0.5, 0.6, 0.06);
    B.mesh(G.sphere, 'bark', x, y - 0.05, z + 0.22, 0.32, 0.36, 0.38);
    B.mesh(G.sphere, 'bark', x, y - 0.18, z + 0.5, 0.18, 0.18, 0.36);
    for (const h of [-1, 1]) {
      let p = [x + h * 0.1, y + 0.12, z + 0.25];
      for (let k = 0; k < 4; k++) {
        const q = [p[0] + h * 0.16, p[1] + 0.14, p[2] + 0.02];
        B.mesh(G.post, 'fungusStem', (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, 0.035, 0.22, 0.035).rotation.z = -h * 0.85;
        B.root.children[B.root.children.length - 1].updateMatrix();
        B.mesh(G.post, 'fungusStem', q[0], q[1] + 0.09, q[2], 0.025, 0.16, 0.025);
        p = q;
      }
    }
  }

  /* ---- candelabras, burnt down to stubs ---- */
  const candelabra = (x, y, z, arms) => {
    // a real brass one (assets/models): a tall one of seven lights for a table, a three-light one for a shelf
    { const id = y < 1.1 ? 'candelabra_5' : 'candelabra_3', k = y < 1.1 ? 0.74 : 1.05;
      if (B.prop(id, x, y, z, k, y < 1.1 ? 0.4 : 0, { reach: 20 })) return; }
    B.mesh(G.cyl, 'brass', x, y + 0.02, z, 0.18, 0.04, 0.18);
    B.mesh(G.post, 'brass', x, y + 0.25, z, 0.04, 0.46, 0.04);
    B.box('brass', x, y + 0.46, z, 0.5, 0.03, 0.03);
    for (let i = 0; i < arms; i++) {
      const dx = (i - (arms - 1) / 2) * 0.24, h = 0.04 + rnd() * 0.14;
      B.mesh(G.cyl, 'brass', x + dx, y + 0.49, z, 0.07, 0.03, 0.07);
      B.mesh(G.cyl, 'wax', x + dx, y + 0.5 + h / 2, z, 0.045, h, 0.045);
      B.mesh(G.cyl, 'wax', x + dx + 0.03, y + 0.47, z, 0.03, 0.08, 0.03); // a drip
    }
  };
  candelabra(-13.2, 0.78, 8, 3); candelabra(-10.8, 0.78, 8, 3);
  candelabra(16.3, 1.42, 4.45, 3);   // (its pair, at the other end of the drawing-room mantel, is the one you can light: 49zd-lamps)
  B.levelName = 'upper'; candelabra(-9.9, 5.0, 4.4, 3); B.levelName = 'ground';

  /* ---- the hall: grandfather clock, suit of armour, portraits ---- */
  B.room = 'hall';
  BM.buildLongcase(B, game); // the longcase clock, in 46c
  B.zone = 'mansion'; B.levelName = 'ground'; B.room = 'hall';
  /* A suit of plate on a stone plinth, with a halberd: a close helm with its visor and comb, the breast and the skirt of
     plates under it, pauldrons, arms hanging in their vambraces and gauntlets, legs with knee cops, pointed sabatons.
     Each part is turned from a profile (one shape for each kind of part, shared by both suits), and flattened where a
     man is: no model of one is to be had, so it is made as carefully as a turner would make it. */
  const turn = (k, pts) => BM.statuaryGeo('plate-' + k, () => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), 14); g.computeVertexNormals(); return g; });
  const HELM = [[0.075, 0], [0.09, 0.025], [0.07, 0.065], [0.097, 0.1], [0.118, 0.16], [0.122, 0.22], [0.11, 0.28], [0.08, 0.32], [0.04, 0.345], [0.001, 0.35]];
  const CUIRASS = [[0.001, 0], [0.2, 0], [0.205, 0.03], [0.18, 0.15], [0.16, 0.2], [0.2, 0.3], [0.218, 0.42], [0.2, 0.52], [0.16, 0.58], [0.09, 0.62], [0.075, 0.635]];
  const LEG = [[0.001, 0], [0.052, 0], [0.05, 0.06], [0.064, 0.25], [0.05, 0.4], [0.072, 0.44], [0.077, 0.48], [0.06, 0.52], [0.072, 0.56], [0.087, 0.75], [0.08, 0.85], [0.001, 0.85]];
  const ARM = [[0.001, 0], [0.03, 0], [0.05, 0.03], [0.048, 0.12], [0.062, 0.17], [0.042, 0.19], [0.05, 0.3], [0.066, 0.36], [0.069, 0.39], [0.05, 0.43], [0.056, 0.47], [0.062, 0.58], [0.092, 0.62], [0.102, 0.68], [0.07, 0.73], [0.001, 0.75]];
  const armour = (x, y, z, ang, room) => {
    B.room = room;
    B.furniture(null, x, z, y, 0.55, 1.9, 0.55, 'suit of armour');
    const c = Math.cos(ang), sn = Math.sin(ang), at = (u, v) => [x + u * c + v * sn, z - u * sn + v * c], y0 = y + 0.1;   // (u to its left, v the way it faces)
    B.box('darkWood', x, y + 0.05, z, 0.62, 0.1, 0.62, ang); B.box('darkWood', x, y + 0.11, z, 0.52, 0.02, 0.52, ang);   // an oak plinth (it had been a block of the mossy stone of the garden walls)
    for (const h of [-1, 1]) {
      const [lx, lz] = at(h * 0.105, 0), [fx, fz] = at(h * 0.105, 0.07), [ax, az] = at(h * 0.275, 0);
      B.mesh(turn('leg', LEG), 'armour', lx, y0 + 0.04, lz, 1, 1, 1, ang);
      B.mesh(G.sphere, 'armour', fx, y0 + 0.045, fz, 0.105, 0.085, 0.27, ang);                       // the sabaton
      B.mesh(turn('arm', ARM), 'armour', ax, y0 + 0.74, az, 1, 1, 1, ang);
    }
    B.mesh(turn('cuirass', CUIRASS), 'armour', x, y0 + 0.83, z, 1, 1, 0.74, ang);
    { const [bx, bz] = at(0, 0.1); B.box('armour', bx, y0 + 1.2, bz, 0.012, 0.3, 0.1, ang); }       // the ridge down the breast
    B.mesh(turn('helm', HELM), 'armour', x, y0 + 1.44, z, 1, 1, 1.08, ang);
    { const [vx, vz] = at(0, 0.105); B.mesh(G.sphere, 'armour', vx, y0 + 1.62, vz, 0.15, 0.13, 0.12, ang); }                   // the visor, standing out
    { const [ex, ez] = at(0, 0.163); B.box('black', ex, y0 + 1.655, ez, 0.11, 0.012, 0.012, ang); }                            // the sight
    for (const k of [-1, 0, 1]) { const [hx, hz] = at(k * 0.03, 0.16); B.box('black', hx, y0 + 1.6, hz, 0.008, 0.035, 0.012, ang); }   // the breaths
    B.box('armour', x, y0 + 1.775, z, 0.014, 0.05, 0.22, ang);                                      // the comb
    // the halberd in its right hand: an ash staff, the axe blade, the spike and the fluke behind
    { const [px, pz] = at(-0.36, 0.06);
      B.mesh(G.post, 'darkWood', px, y + 1.15, pz, 0.036, 2.1, 0.036);
      B.mesh(G.cone, 'armour', px, y + 2.36, pz, 0.045, 0.34, 0.02, ang);
      { const [wx, wz] = at(-0.36, 0.06 + 0.11); B.mesh(G.wedge, 'armour', wx, y + 2.0, wz, 0.012, 0.24, 0.2, ang); }
      { const [kx, kz] = at(-0.36, 0.06 - 0.07); B.box('armour', kx, y + 2.1, kz, 0.012, 0.03, 0.1, ang); }
      B.mesh(G.cyl, 'armour', px, y + 2.16, pz, 0.05, 0.1, 0.05); }
  };
  armour(-1.95, 0, 11.35, Math.PI, 'hall');
  B.levelName = 'upper'; armour(5.3, 4.2, 0.45, 0, 'hall'); B.levelName = 'ground';
  const portrait = (x, y, z, ry, w, h, style) => B.picture(x, y, z, ry, w, h, style || 'portrait');
  portrait(-5.88, 2.6, 5.9, Math.PI / 2, 1.0, 1.4);
  portrait(5.88, 2.6, 5.9, -Math.PI / 2, 1.0, 1.4);
  B.levelName = 'upper';
  portrait(-3.6, 6.3, 0.12, 0, 0.9, 1.2); portrait(3.6, 6.6, 0.12, 0, 0.9, 1.2);
  portrait(-15.5, 6.3, 4.12, 0, 1.0, 1.3, 'landscape');        // bedroom 1
  B.picture(-17.78, 6.3, -11.0, Math.PI / 2, 0.7, 0.9, 'portrait', 81); // eleanor's bedroom: a child's portrait (it had been hung inside the wall: an empty frame)
  B.levelName = 'ground';
  portrait(-15.6, 2.5, 4.12, 0, 1.2, 0.9, 'house');         // dining
  portrait(-15.0, 2.2, -3.88, 0, 1.1, 0.8, 'stilllife');          // back sitting, west of the other picture

  function roomAt(w) { const r = R.find(q => w.x > q[2] - 0.6 && w.x < q[3] + 0.6 && w.z > q[4] - 0.6 && w.z < q[5] + 0.6 && w.y > q[6] && w.y < q[7]); return r ? r[0] : ''; }

  /* ---- bedroom 1: a four-poster ---- */
  B.levelName = 'upper'; B.room = 'bedroom1';
  for (const [x, z] of [[-13.0, 8.5], [-11.0, 8.5], [-13.0, 11.3], [-11.0, 11.3]]) B.mesh(G.post, 'darkWood', x, 4.2 + 1.2, z, 0.12, 2.4, 0.12);
  B.boxE('darkWood', -13.06, -10.94, 6.55, 6.65, 8.44, 11.36);
  // the hangings: a valance round the top, and the curtains drawn back and tied to each post, so the bed shows
  for (const [x0, x1, z0, z1] of [[-13.08, -10.92, 8.44, 8.5], [-13.08, -13.02, 8.44, 11.36], [-10.98, -10.92, 8.44, 11.36]]) B.boxE('drape', x0, x1, 6.25, 6.55, z0, z1);
  for (const [x, z] of [[-13.0, 8.5], [-11.0, 8.5], [-13.0, 11.3], [-11.0, 11.3]]) {
    const inX = x < -12 ? 1 : -1, inZ = z < 10 ? 1 : -1;
    B.mesh(G.cyl, 'drape', x + inX * 0.12, 5.3, z + inZ * 0.05, 0.26, 2.3, 0.2);                        // gathered against the post
    B.mesh(G.sphere, 'drape', x + inX * 0.13, 5.2, z + inZ * 0.05, 0.3, 0.16, 0.24);                   // pinched in by the tie
    B.box('gilt', x + inX * 0.1, 5.2, z + inZ * 0.05, 0.05, 0.04, 0.24);                                // the tasselled tie-back
  }

  /* A doll, sitting (x, z where it sits, y what it sits on; ry the way it faces): a china head with painted eyes under a cap of
     hair, a frock, its arms down into its lap, two stockinged legs straight out in front, black shoes. */
  const doll = (x, y, z, ry, parent, k) => {
    k = k || 1; ry = ry || 0;
    const c = Math.cos(ry), sn = Math.sin(ry);
    const put = (geo, mat, u, v, w, sx, sy, sz, rx) => {
      const m = B.mesh(geo, mat, x + (c * u + sn * w) * k, y + v * k, z + (-sn * u + c * w) * k, sx * k, sy * k, sz * k, ry, parent);
      if (rx) { m.rotation.set(rx, ry, 0, 'YXZ'); m.updateMatrix(); }
      return m;
    };
    put(G.cone, 'dollDress', 0, 0.12, 0, 0.24, 0.24, 0.2);                     // the skirt of the frock
    put(G.cyl, 'dollDress', 0, 0.2, 0, 0.1, 0.12, 0.08);                       // its bodice
    put(G.sphere, 'doll', 0, 0.33, 0, 0.15, 0.16, 0.15);                       // the head
    put(G.sphere, 'darkWood', 0, 0.35, -0.018, 0.165, 0.15, 0.15);             // its hair
    for (const e of [-1, 1]) {
      put(G.sphere, 'black', e * 0.035, 0.34, 0.068, 0.022, 0.022, 0.022);     // eyes
      put(G.post, 'doll', e * 0.075, 0.17, 0.04, 0.03, 0.14, 0.03, 0.5);       // arms
      put(G.post, 'porcelain', e * 0.045, 0.025, 0.15, 0.035, 0.16, 0.035, Math.PI / 2);   // legs
      put(G.sphere, 'black', e * 0.045, 0.035, 0.235, 0.04, 0.06, 0.05);       // shoes
    }
  };

  /* ---- the nursery: a rocking chair that rocks, and dolls ---- */
  B.room = 'nursery';
  const rock = new THREE.Group(); rock.position.set(10.0, 4.2, -8.5); rock.rotation.y = 0.6; B.root.add(rock);
  {
    // a nursing chair on bow rockers: turned legs and stretchers, a spindle back under a crest rail, two arms
    const W = 'darkWood', R = 1.4, yr = z => R - Math.sqrt(R * R - z * z);       // the bow of the rockers
    const tilt = (m, a) => { m.rotation.x = a; m.updateMatrix(); return m; };
    const lean = 0.14, zb = y => 0.2 + (y - 0.46) * Math.tan(lean);              // the back leans; everything in it lies on this line
    for (const h of [-0.22, 0.22]) {
      for (let i = 0; i < 5; i++) {                                              // each rocker in five short lengths round the bow
        const z0 = -0.52 + i * 0.208, z1 = z0 + 0.208, dy = yr(z1) - yr(z0);
        tilt(B.mesh(G.box, W, h, (yr(z0) + yr(z1)) / 2 + 0.02, (z0 + z1) / 2, 0.035, 0.04, Math.hypot(0.208, dy) + 0.004, 0, rock), -Math.atan2(dy, 0.208));
      }
      for (const z of [-0.2, 0.2]) { const y0 = yr(z) + 0.036; B.mesh(G.post, W, h, (y0 + 0.445) / 2, z, 0.04, 0.445 - y0, 0.04, 0, rock); }   // legs
      B.box(W, h, 0.22, 0, 0.02, 0.02, 0.4, 0, rock);                             // side stretcher
      tilt(B.mesh(G.post, W, h * 1.09, 0.79, zb(0.79), 0.04, 0.68, 0.04, 0, rock), lean);                    // back post
      B.box(W, h * 1.14, 0.68, 0.015, 0.045, 0.028, 0.46, 0, rock);               // arm
      B.mesh(G.post, W, h * 1.14, 0.573, -0.19, 0.03, 0.186, 0.03, 0, rock);      // and the post under its front end
    }
    for (const z of [-0.2, 0.2]) B.box(W, 0, 0.27, z, 0.44, 0.02, 0.02, 0, rock);
    B.box(W, 0, 0.4625, 0, 0.52, 0.035, 0.46, 0, rock);                           // the seat
    tilt(B.box(W, 0, 1.1, zb(1.1), 0.56, 0.1, 0.03, 0, rock), lean);              // crest rail
    tilt(B.box(W, 0, 0.6, zb(0.6), 0.46, 0.04, 0.025, 0, rock), lean);            // lower rail
    for (let i = 0; i < 5; i++) tilt(B.mesh(G.post, W, -0.16 + i * 0.08, 0.835, zb(0.835), 0.018, 0.44, 0.018, 0, rock), lean);   // spindles
  }
  doll(0, 0.48, 0.03, Math.PI, rock, 1.3);   // a doll sits in it
  rock.traverse(o => { o.userData.dynamic = true; });
  B.furniture(null, 10.0, -8.5, 4.2, 0.8, 1.2, 0.8, 'rocking chair');
  game.rockers = [{ obj: rock }];
  doll(15.86, 4.72, -10.5, -0.4);  // in the cot, sat up at its end
  doll(13.0, 4.2, -6.9, Math.PI);  // on the floor, facing the door
  B.room = "eleanor's bedroom";
  doll(-15.6, 4.7, -9.85, 0.4);    // on the lid of her toy chest
  B.room = 'attic'; B.levelName = 'attic';
  doll(-5.6, 8.2, 3.6, -0.6);

  /* ---- the cellar: barrels; the attic: stacked frames ---- */
  B.levelName = 'cellar'; B.room = 'cellar e';
  for (const [x, z] of [[17.2, 0.9], [16.35, 1.1], [17.2, 0.05]]) {
    B.furniture(null, x, z, -3.2, 0.78, 1.0, 0.78, 'barrel');
    if (B.barrel && B.barrel(x, -3.2, z, 0.8, 1.0, x * 3 + z)) continue;     // (a real one: 32-models)
    B.mesh(G.cyl, 'wood', x, -2.7, z, 0.8, 1.0, 0.8);
    for (const y of [-3.0, -2.4]) B.mesh(G.cyl, 'iron', x, y, z, 0.82, 0.05, 0.82);
  }
  B.levelName = 'attic'; B.room = 'attic';
  for (let i = 0; i < 4; i++) { const f = B.box('gilt', 9.5 + i * 0.12, 8.2 + 0.55, -3.2, 0.06, 1.1 - i * 0.12, 0.9 - i * 0.1); f.rotation.z = -0.25; f.updateMatrix(); }

  game.dressing = { webs };
};
})();
