/* ==========================================================================
   BLACKTHORN MANOR — PERIOD DETAIL AND THE CONSERVATORY
   From research into Victorian and Gothic Revival country houses (sources
   in the README):
   - The conservatory, a lean-to of cast iron and glass on the east side of
     the house, outside the drawing-room window: a brick plinth, slender
     iron columns, glazing bars at about half a metre, a geometric tiled
     floor with iron heating gratings round the edge, slatted staging with
     terracotta pots, a Pachira grown to the glass, a tree fern, citrus
     in Versailles tubs, a vine trained under the roof. Fifty years on:
     broken panes, green algae on the glass, a collapsed run of staging,
     smashed pots, dead fronds. Rain is loud on the glass.
   - In the house: disused gas brackets in pairs either side of the
     chimney breasts, their etched tulip shades turned up; pale rectangles
     where pictures hung, hooks still on the rail; marble-topped washstands
     with jug and bowl; a dinner gong in the hall; a 1970s two-bar electric
     fire; black mould in damp corners; a child's footprints in the dust of
     the upstairs corridor, going to Eleanor's door.
   ========================================================================== */
(function () {
'use strict';
const BM = window.BM;
const G = BM.G;

const CV = { x0: 18.25, x1: 24.0, z0: 4.6, z1: 11.6, eave: 3.2, top: 4.5, door: [7.4, 8.8] };
BM.CONSERVATORY = CV;

// geometric tiles: red, buff and black squares on the diagonal, inside a key border
BM.TEX_EXTRA = BM.TEX_EXTRA || {};
BM.TEX_EXTRA.geoTile = { size: 128, draw(g, s, r) {
  const c = ['#9e3b26', '#c9a46a', '#2a2522', '#e3d8bf'];
  g.fillStyle = '#3a302a'; g.fillRect(0, 0, s, s);
  const n = 8, w = s / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    g.fillStyle = c[((i + j) % 2) * 2 + ((Math.floor(i / 2) + Math.floor(j / 2)) % 2)];
    g.fillRect(i * w + 0.6, j * w + 0.6, w - 1.2, w - 1.2);
    if ((i + j) % 4 === 0) { g.fillStyle = c[3]; g.beginPath(); g.moveTo(i * w + w / 2, j * w + 2); g.lineTo(i * w + w - 2, j * w + w / 2); g.lineTo(i * w + w / 2, j * w + w - 2); g.lineTo(i * w + 2, j * w + w / 2); g.fill(); }
    g.fillStyle = 'rgba(0,0,0,' + r() * 0.15 + ')'; g.fillRect(i * w, j * w, w, w);
  }
} };
BM.MAT_EXTRA = BM.MAT_EXTRA || {};
Object.assign(BM.MAT_EXTRA, {
  geoTile: [0xffffff, 'geoTile', 0.9, 30],
  algaeGlass: [0x7e8f5a, null, 0, 120, { transparent: true, opacity: 0.32, specular: 0xaaaaaa, depthWrite: false }],
  castIron: [0x22241f, null, 0, 30],
  palmFrond: [0x3d5a2c, null, 0, 8], deadFrond: [0x7a5a33, null, 0, 4], fernGreen: [0x2f5a2a, null, 0, 6],
  orangeFruit: [0xe07a1a, null, 0, 40], terracottaPot: [0xa85a3a, null, 0, 6],
});

BM.buildPeriod = function (B, game) {
  const P = B.phys, C = game.conservatory = { rainT: 0 };
  const solid = (mat, x0, x1, y0, y1, z0, z1, tag) => B.solid(mat, x0, x1, y0, y1, z0, z1, { kind: 'wall', tag: tag || 'wall' });
  B.zone = 'exterior'; B.levelName = 'ground'; B.room = 'conservatory';
  const { x0, x1, z0, z1, eave, top } = CV;
  /* clear the weeds and twigs that grew here before the glass went up (they would poke through the panes) */
  { const veg = /deadTwig|deadBark|deadStalk|sapLeaves|leavesDark|thorn|tuft|grass|weed|nettle|bramble|flowers|longGrass|beardMoss/i, kill = [];
    for (const m of B.zones.exterior.children) { if (!m.isMesh) continue; const n = (m.material && m.material.name) || ''; const p = m.position;
      if (veg.test(n) && p.x > x0 - 0.6 && p.x < x1 + 0.6 && p.z > z0 - 0.6 && p.z < z1 + 0.6) kill.push(m); }
    for (const m of kill) m.parent.remove(m); }
  /* the floor, and the iron gratings over the heating pipes round its edge */
  B.boxE('geoTile', x0, x1, 0, 0.03, z0, z1);
  for (const [a0, a1, b0, b1] of [[x0, x1, z0, z0 + 0.3], [x0, x1, z1 - 0.3, z1], [x1 - 0.3, x1, z0 + 0.3, z1 - 0.3]]) {
    B.boxE('castIron', a0, a1, 0.03, 0.035, b0, b1);
    for (let k = 0; k < 40; k++) { const along = (b1 - b0) > (a1 - a0); if (along) B.boxE('black', a0 + 0.02, a1 - 0.02, 0.035, 0.037, b0 + k * (b1 - b0) / 40, b0 + k * (b1 - b0) / 40 + 0.03); else B.boxE('black', a0 + k * (a1 - a0) / 40, a0 + k * (a1 - a0) / 40 + 0.03, 0.035, 0.037, b0 + 0.02, b1 - 0.02); }
  }
  /* the brick plinth, the glass over it between iron bars, the door at the east end */
  const PL = 0.6, glass = BM.M('algaeGlass'), rnd = BM.mulberry32(1874);
  const run = (axis, c, a0, a1) => {
    if (axis === 'x') solid('brick', a0, a1, 0, PL, c - 0.12, c + 0.12); else solid('brick', c - 0.12, c + 0.12, 0, PL, a0, a1);
    if (axis === 'x') solid(null, a0, a1, PL, eave, c - 0.03, c + 0.03, 'glass'); else solid(null, c - 0.03, c + 0.03, PL, eave, a0, a1, 'glass');
    const n = Math.max(1, Math.round((a1 - a0) / 0.5)), step = (a1 - a0) / n;
    for (let i = 0; i < n; i++) {
      const a = a0 + i * step;
      if (rnd() > 0.12) { if (axis === 'x') B.boxE(glass, a, a + step, PL, eave, c - 0.005, c + 0.005); else B.boxE(glass, c - 0.005, c + 0.005, PL, eave, a, a + step); }   // (a few panes long gone)
      if (axis === 'x') B.boxE('castIron', a - 0.015, a + 0.015, PL, eave, c - 0.025, c + 0.025); else B.boxE('castIron', c - 0.025, c + 0.025, PL, eave, a - 0.015, a + 0.015);
    }
    for (const y of [PL, 1.9, eave - 0.03]) if (axis === 'x') B.boxE('castIron', a0, a1, y, y + 0.04, c - 0.03, c + 0.03); else B.boxE('castIron', c - 0.03, c + 0.03, y, y + 0.04, a0, a1);
  };
  run('x', z0, x0, x1); run('x', z1, x0, x1); run('z', x1, z0, CV.door[0]); run('z', x1, CV.door[1], z1);
  B.boxE('castIron', x1 - 0.04, x1 + 0.04, 2.5, eave, CV.door[0], CV.door[1]);
  solid(null, x1 - 0.03, x1 + 0.03, 2.5, eave, CV.door[0], CV.door[1], 'glass');
  // the door: one glazed leaf hanging open off its top hinge, the other gone
  { const g = new THREE.Group(); g.position.set(x1, 0, CV.door[0]); g.rotation.y = -1.9; B.root.add(g);
    for (const [y0, y1, z0, z1] of [[0, 2.45, 0, 0.05], [0, 2.45, 0.65, 0.7], [0, 0.1, 0.05, 0.65], [2.35, 2.45, 0.05, 0.65], [0.98, 1.03, 0.05, 0.65]]) B.boxE('castIron', 0, 0.04, y0, y1, z0, z1, g);   // its stiles and rails
    B.boxE(glass, 0.015, 0.025, 0.1, 2.35, 0.05, 0.65, g);
    g.rotation.z = 0.05; g.traverse(o => { o.matrixAutoUpdate = true; }); }
  // the columns, and the roof: a lean-to of glass on iron rafters, from the house wall down to the eave
  for (const [x, z] of [[x1, z0], [x1, z1], [x1, CV.door[0]], [x1, CV.door[1]], [x0 + 2.3, z0], [x0 + 4.5, z0], [x0 + 2.3, z1], [x0 + 4.5, z1]]) {
    B.mesh(G.cyl, 'castIron', x, eave / 2, z, 0.09, eave, 0.09); B.mesh(G.sphere, 'castIron', x, eave + 0.05, z, 0.14, 0.1, 0.14);
  }
  const slope = Math.atan2(top - eave, x1 - x0), len = Math.hypot(top - eave, x1 - x0), mx = (x0 + x1) / 2, my = (top + eave) / 2;
  { const r = B.box(glass, mx, my, (z0 + z1) / 2, len, 0.01, z1 - z0); r.rotation.z = slope; r.updateMatrix(); }
  for (let z = z0; z <= z1 + 0.01; z += 0.5) { const r = B.box('castIron', mx, my + 0.02, z, len, 0.05, 0.03); r.rotation.z = slope; r.updateMatrix(); }
  B.boxE('castIron', x0, x1, eave - 0.06, eave, z0 - 0.04, z0 + 0.04); B.boxE('castIron', x0, x1, eave - 0.06, eave, z1 - 0.04, z1 + 0.04);
  for (let z = z0; z < z1; z += 0.35) { B.mesh(G.cone, 'castIron', x1, eave + 0.12, z, 0.06, 0.2, 0.06); }   // cresting along the eave
  BM.addRoofBox(x0 - 0.1, x1 + 0.1, z0 - 0.1, z1 + 0.1, top + 0.1);
  /* the staging: slatted benches round the north and east sides; one run collapsed */
  const stage = (sx0, sx1, sz0, sz1, fallen) => {
    const h = 0.85, g = new THREE.Group(); B.root.add(g);
    for (const [lx, lz] of [[sx0 + 0.05, sz0 + 0.05], [sx1 - 0.05, sz0 + 0.05], [sx0 + 0.05, sz1 - 0.05], [sx1 - 0.05, sz1 - 0.05]]) B.box('wood', lx, h / 2, lz, 0.05, h, 0.05, 0, g);
    const along = sx1 - sx0 > sz1 - sz0, n = 7;
    for (let i = 0; i < n; i++) { if (along) B.boxE('wood', sx0, sx1, h - 0.03, h, sz0 + i * (sz1 - sz0) / n + 0.01, sz0 + (i + 1) * (sz1 - sz0) / n - 0.01, g); else B.boxE('wood', sx0 + i * (sx1 - sx0) / n + 0.01, sx0 + (i + 1) * (sx1 - sx0) / n - 0.01, h - 0.03, h, sz0, sz1, g); }
    if (fallen) { g.position.set(0, -0.2, 0); g.rotation.z = 0.12; g.children.forEach(m => m.matrixAutoUpdate = true); }
    P.addWall(sx0, sx1, sz0, sz1, 0, h, { kind: 'furniture', tag: 'staging' });
    // pots along it: ferns and seedlings long dead, a few shattered
    for (let k = 0; ; k++) {
      const t = 0.25 + k * 0.45; if (t > (along ? sx1 - sx0 : sz1 - sz0) - 0.2) break;
      const px = along ? sx0 + t : (sx0 + sx1) / 2, pz = along ? (sz0 + sz1) / 2 : sz0 + t, py = fallen ? h - 0.2 - (px - sx0) * 0.12 : h;
      if (rnd() < 0.2) { for (let q = 0; q < 4; q++) B.box('terracottaPot', px + (rnd() - 0.5) * 0.25, py + 0.02, pz + (rnd() - 0.5) * 0.25, 0.08, 0.03, 0.06, rnd() * 3); continue; }
      B.mesh(G.cyl, 'terracottaPot', px, py + 0.08, pz, 0.2, 0.16, 0.2);
      const dead = rnd() < 0.5;
      for (let q = 0; q < 20; q++) rnd();   // (the draws the old paper fronds took: what comes after keeps its place)
      // a real plant in the pot (33-plants); some pots stand empty
      { const kinds = [['fern_clump', 0.3], ['calathea', 0.5], ['anthurium', 0.42], ['fern_clump', 0.36]], kd = kinds[(k + (along ? 0 : 2)) % 4];
        if (!dead || k % 2) B.plant(kd[0], px, pz, kd[1], k * 1.7, { y: py + 0.14, soft: true, still: true }); }
    }
  };
  stage(x0 + 0.35, x1 - 1.6, z0 + 0.35, z0 + 0.95, false);
  stage(x1 - 0.95, x1 - 0.35, z0 + 1.1, CV.door[0] - 0.4, true);
  stage(x1 - 0.95, x1 - 0.35, CV.door[1] + 0.4, z1 - 0.4, false);
  /* the plants that lived: a Pachira (Guiana chestnut) grown to the glass, a tree fern, citrus in their tubs; a vine under the roof */
  const palm = (x, z, h, dead) => {
    B.mesh(G.cyl, 'terracottaPot', x, 0.3, z, 0.7, 0.6, 0.7); B.mesh(G.cyl, 'hSoil', x, 0.59, z, 0.62, 0.02, 0.62);
    B.plant('pachira', x, z, h / 1.9, x * 3, { y: 0.56, soft: true, still: true });   // (a real one, scanned: 33-plants)
    P.addWall(x - 0.36, x + 0.36, z - 0.36, z + 0.36, 0, 0.6, { kind: 'furniture', tag: 'pot plant' });
  };
  palm(x0 + 1.2, z1 - 1.75, 2.9, false); palm(x0 + 3.4, z1 - 1.6, 2.2, true);
  // the tree fern: a thick fibrous trunk and a crown of long fronds
  { const x = x0 + 2.75, z = 8.9; B.mesh(G.post, 'bark', x, 0.9, z, 0.32, 1.8, 0.32);
    B.plant('fern_clump', x, z, 1.7, 0.4, { y: 1.72, soft: true, still: true }); B.plant('fern_clump', x, z, 1.3, 2.2, { y: 1.8, soft: true, still: true });   // (real fronds: 33-plants)
    P.addWall(x - 0.2, x + 0.2, z - 0.2, z + 0.2, 0, 1.8, { kind: 'tree', occludes: false, tag: 'tree fern' }); }
  // citrus in white Versailles tubs either side of the drawing-room window
  for (const z of [6.0, 10.0]) { const x = x0 + 0.6;
    B.box('hWhite', x, 0.3, z, 0.55, 0.6, 0.55); for (const [dx, dz] of [[-0.28, -0.28], [0.28, -0.28], [-0.28, 0.28], [0.28, 0.28]]) B.mesh(G.sphere, 'hWhite', x + dx, 0.65, z + dz, 0.07);
    B.plant('searsia_e', x, z, 0.95, z * 2, { y: 0.6, soft: true, still: true });   // (a real shrub: 33-plants)
    for (let i = 0; i < 7; i++) B.mesh(G.sphere, 'orangeFruit', x + Math.cos(i * 0.9) * 0.36, 1.3 + (i % 3) * 0.12, z + Math.sin(i * 0.9) * 0.36, 0.07);
    P.addWall(x - 0.28, x + 0.28, z - 0.28, z + 0.28, 0, 0.6, { kind: 'furniture', tag: 'orange tree' }); }
  // the vine: old woody stems along the rafters, leaves hanging down through the roof
  for (let z = z0 + 0.5; z < z1; z += 1.0) for (let k = 0; k < 6; k++) { const t = k / 6, x = x0 + 0.2 + t * (x1 - x0 - 0.4), y = top - (top - eave) * t - 0.1; B.leafPanel('ivy_trail', x, y, z + (k % 2 ? 0.15 : -0.15), 0.55, -(0.4 + (k % 3) * 0.14), (k + Math.round(z)) % 2 ? 0 : Math.PI / 2, k % 2 === 0); }   // (real leaves, hanging: 33-plants)
  // a wicker chair, a watering can, Eleanor's notebook
  B.furniture(null, x0 + 3.2, z0 + 2.2, 0, 0.7, 0.9, 0.7, 'wicker armchair'); BM.wickerChair(B, x0 + 3.2, 0.02, z0 + 2.2, 0.6);   // (a real one, woven: 31f)
  if (!(B.prop && B.prop('watering_can', x0 + 4.4, 0.02, z0 + 2.0, 1.5, 2.4))) {   // (a real one, where the model is packed: it had been a grey drum with a stick for a spout)
    B.mesh(G.cyl, 'metal', x0 + 4.4, 0.15, z0 + 2.0, 0.24, 0.26, 0.24); { const sp = B.box('metal', x0 + 4.62, 0.25, z0 + 2.0, 0.3, 0.03, 0.03); sp.rotation.z = 0.5; sp.updateMatrix(); } }
  B.readable('conservatory-book', 'A planting notebook', 'A school exercise book, swollen with damp. Rows of names in a careful hand — Pachira, Dicksonia, Calamondin, Black Hamburg — and the dates they were potted on.\n\nThe last page, 1974:\n\n"Mother says the orangery is the only room in the house that is properly warm. I come here because nobody else does. The palm is taller than the glass now. If I am gone, somebody please water it."',
    [x0 + 1.3, 0.88, z0 + 0.65], [0, 1]);
  /* lights: two lanterns on chains from the rafters, an uplight in the palm; a brass switch by the door */
  const lights = [];
  for (const x of [x0 + 2.0, x0 + 4.6]) lights.push(B.fixture({ id: 'conservatory-lantern-' + Math.round(x), name: 'Conservatory lantern', circuit: 'east', kind: 'incandescent', style: 'lantern', pos: [x, 2.6, (z0 + z1) / 2], colour: 0xffb870, target: 0.9, range: 8, on: false }).id);
  for (const x of [x0 + 2.0, x0 + 4.6]) { const roof = top - (top - eave) * (x - x0) / (x1 - x0) - 0.03; B.mesh(G.post, 'iron', x, (2.93 + roof) / 2, (z0 + z1) / 2, 0.016, roof - 2.93, 0.016).userData.noShadow = true; }
  lights.push(B.fixture({ id: 'conservatory-uplight', name: 'Palm uplight', circuit: 'east', kind: 'incandescent', style: 'none', pos: [x0 + 1.5, 0.15, z1 - 1.0], spot: true, dir: [-0.2, 1, -0.1], colour: 0xffd8a0, target: 0.8, range: 6, on: false }).id);
  B.lightSwitch('sw-conservatory', 'Conservatory lights', [x1 - 0.06, 1.4, CV.door[1] + 0.25], [-1, 0], lights);
  C.lights = lights;

  /* ================= IN THE HOUSE ================= */
  B.zone = 'mansion';
  // disused gas brackets in pairs either side of the chimney breasts: a swan-neck arm, an etched tulip shade turned up
  const bracket = (x, y, z, nx, nz) => {
    const ry = Math.atan2(nx, nz);
    B.box('brass', x + nx * 0.01, y, z + nz * 0.01, nx ? 0.02 : 0.1, 0.14, nz ? 0.02 : 0.1, ry);
    B.box('brass', x + nx * 0.14, y + 0.02, z + nz * 0.14, nx ? 0.26 : 0.018, 0.018, nz ? 0.26 : 0.018);
    B.mesh(G.cyl, 'brass', x + nx * 0.27, y + 0.08, z + nz * 0.27, 0.025, 0.12, 0.025);
    B.mesh(G.cone, new THREE.MeshPhongMaterial({ color: 0xeee6d6, transparent: true, opacity: 0.75, shininess: 60 }), x + nx * 0.27, y + 0.2, z + nz * 0.27, 0.14, -0.13, 0.14);
  };
  B.levelName = 'ground';
  for (const [x, z, nz] of [[14.1, 4.13, 1], [16.9, 4.13, 1], [-16.9, 4.13, 1], [-14.1, 4.13, 1], [14.1, 3.87, -1], [16.9, 3.87, -1], [-15.1, 3.87, -1], [-12.9, 3.87, -1]]) bracket(x, 1.85, z, 0, nz);
  B.levelName = 'upper';
  for (const [x, z, nz] of [[-15.1, 4.13, 1], [-12.9, 4.13, 1], [12.9, 4.13, 1], [15.1, 4.13, 1]]) bracket(x, 4.2 + 1.8, z, 0, nz);
  // pale rectangles on the drawing-room paper where pictures hung, the hooks and cords still on the rail
  B.levelName = 'ground';
  const ghost = new THREE.MeshBasicMaterial({ color: 0x3a3010, transparent: true, opacity: 0.09, depthWrite: false });
  for (const [x, w, h] of [[8.3, 0.8, 1.0], [9.9, 0.45, 0.6]]) {
    B.mesh(G.plane, ghost, x, 2.35, 4.13, w, h, 1, 0);
    B.box('brass', x, 3.32, 4.14, 0.03, 0.04, 0.03);
    B.box('brass', x, 3.22, 4.14, 0.006, 0.2, 0.006);   // a length of picture chain left on the hook
  }
  // the dinner gong in its oak frame, by the stairs
  { const x = 5.25, z = 1.2; for (const s of [-1, 1]) B.box('darkWood', x, 0.55, z + s * 0.32, 0.1, 1.1, 0.06); B.box('darkWood', x, 1.12, z, 0.1, 0.08, 0.72);
    const gg = B.mesh(G.cyl, 'brass', x, 0.68, z, 0.5, 0.03, 0.5); gg.rotation.z = Math.PI / 2; gg.updateMatrix(); B.mesh(G.sphere, 'brass', x - 0.02, 0.68, z, 0.12, 0.12, 0.12);
    B.box('darkWood', x + 0.05, 0.85, z + 0.25, 0.02, 0.35, 0.02); B.mesh(G.sphere, 'leather', x + 0.05, 1.03, z + 0.25, 0.06);
    P.addWall(x - 0.1, x + 0.1, z - 0.36, z + 0.36, 0, 1.15, { kind: 'furniture', tag: 'gong' });
    B.interactable({ id: 'gong', label: 'Strike the dinner gong', pos: [x - 0.1, 0.8, z], n: [-1, 0], act: g => { const A = g.audio; if (A.ctx) { for (const [f, a] of [[82, 0.3], [123, 0.2], [167, 0.15], [233, 0.1], [311, 0.07]]) A.tone('sine', f, f * 0.995, a, 0.004, 6); A.burst(A.white, 'bandpass', 600, 2, 0.08, 0.004, 1.5); } g.ui.say('The gong booms through the whole house, and goes on, and on, long after it should have stopped.', 5); } }); }
  // the washstands: a marble top, a tiled splashback, a ewer in its basin, a soap dish
  B.levelName = 'upper';
  for (const x of [-6.6, 6.6]) { const s = x < 0 ? 1 : -1;
    B.boxE('hMarble', x - 0.27, x + 0.27, 5.05, 5.08, 6.07, 7.13); B.boxE('geoTile', x - s * 0.24 - 0.02, x - s * 0.24 + 0.02, 5.08, 5.5, 6.1, 7.1);
    B.mesh(G.lowSphere, 'porcelain', x, 5.12, 6.6, 0.4, 0.09, 0.4); B.mesh(G.sphere, 'porcelain', x, 5.24, 6.6, 0.18, 0.26, 0.18); B.mesh(G.cyl, 'porcelain', x, 5.38, 6.6, 0.09, 0.08, 0.09);
    B.mesh(G.cyl, 'porcelain', x, 5.09, 6.95, 0.12, 0.02, 0.09); }
  // a 1970s two-bar electric fire in Eleanor's sitting room, unplugged, its flex coiled on top
  { const x = -9.5, z = -3.4, y = 4.2; B.box('metalDark', x, y + 0.2, z, 0.55, 0.4, 0.18); B.box('chrome', x, y + 0.22, z + 0.095, 0.48, 0.3, 0.01);
    for (const dy of [0.14, 0.28]) B.mesh(G.cyl, 'porcelain', x, y + dy, z + 0.1, 0.03, 0.42, 0.03).rotation.z = Math.PI / 2;
    B.mesh(G.ring, 'black', x + 0.1, y + 0.405, z, 0.16, 0.16, 0.16).rotation.x = -Math.PI / 2; }
  // black mould in the damp corners of the attic and the cellar
  const mould = new THREE.MeshBasicMaterial({ color: 0x1b1c16, transparent: true, opacity: 0.45, depthWrite: false });
  for (const [x, y, z, ry] of [[-17.785, 6.4, -11.2, Math.PI / 2], [17.785, 6.8, -11.0, -Math.PI / 2], [-17.785, -1.2, -11.3, Math.PI / 2], [17.785, -0.9, 1.2, -Math.PI / 2]]) {
    for (let i = 0; i < 9; i++) B.mesh(G.disc, mould, x, y + (rnd() - 0.5) * 0.8, z + (rnd() - 0.5) * 0.8, 0.12 + rnd() * 0.3, 0.1 + rnd() * 0.25, 1, ry);
  }
  // a child's footprints in the dust of the upstairs corridor, going to Eleanor's door
  const foot = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false });
  // (each lies on what it treads: the ones that cross the runner are on the runner, where they had been under it, and a print
  //  that would have straddled the runner's edge is set a little on along the line, to one side of it)
  { const a = [2.0, -1.2], b = [-5.6, -7.6], n = 16, len = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / len, uz = (b[1] - a[1]) / len, RUN = 0.45, HALF = 0.09;
    const overRunner = z => z > -10.4 && z < -0.6;
    for (let i = 0; i < n; i++) { const t = i / (n - 1), ang = Math.atan2(b[0] - a[0], b[1] - a[1]), side = i % 2 ? 1 : -1;
      let x = a[0] + (b[0] - a[0]) * t + Math.cos(ang) * side * 0.07, z = a[1] + (b[1] - a[1]) * t - Math.sin(ang) * side * 0.07;
      const off = Math.abs(x) - RUN;
      if (Math.abs(off) < HALF && overRunner(z)) { const want = (off < 0 ? RUN - HALF : RUN + HALF) * (x < 0 ? -1 : 1), s = (want - x) / ux; x += ux * s; z += uz * s; }
      const m = B.mesh(G.disc, foot, x, Math.abs(x) < RUN && overRunner(z) ? 4.2195 : 4.202, z, 0.07, 0.16, 1); m.rotation.set(-Math.PI / 2, 0, ang, 'YXZ'); m.updateMatrix(); } }
  B.levelName = 'ground'; B.room = null;
};

BM.updatePeriod = function (game, dt) {
  const C = game.conservatory; if (!C) return;
  const p = game.player, W = game.weather, A = game.audio;
  const inside = p.x > CV.x0 && p.x < CV.x1 && p.z > CV.z0 && p.z < CV.z1 && p.y < 3;
  const rain = W ? W.rain * (1 - (W.clear || 0)) : 0;
  if (inside && rain > 0.05 && A.ctx) { C.rainT += dt * 40 * rain; while (C.rainT > 1) { C.rainT -= 1; A.burst(A.white, 'highpass', 3500 + Math.random() * 3000, 2, 0.03 * rain, 0.001, 0.03 + Math.random() * 0.04); } }
  if (inside && !C.said) { C.said = true; game.ui.say('The conservatory: iron and glass, the rain drumming on it. The old Guiana chestnut has grown right up into the roof.', 5); }
};
})();
