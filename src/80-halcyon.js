/* ==========================================================================
   HALCYON HOUSE — a second world, chosen on the title screen
   Not haunted: just a modern house to explore and to play with. A long,
   lit drive from automatic gates on the road, up through a big section of
   lawns and specimen trees to a glass-and-stone house on the shore of a
   lake. Everything is lit and everything is switchable: the house's smart
   lights (scenes, colours, brightness) and a dozen groups of outdoor
   lighting on the number keys.
   Layout (metres): the road runs along z = 108, the gates are at z = 100,
   the drive climbs north to a forecourt round a fountain at z = 30, the
   house stands from z = 14 (front) to z = -18 (the glass wall to the lake),
   x -26..26, with the garage wing west of it (x -46..-26). The pool terrace
   runs down to the lake edge at z = -40.
   ========================================================================== */
(function () {
'use strict';
const BM = window.BM;
const G = BM.G;

const H = { x0: -26, x1: 26, z0: -18, z1: 14 };          // the house
const GA = { x0: -46, x1: -26, z0: -12, z1: 14, h: 4.6 }; // the garage wing
const F1 = 4.2, ROOF = 8.4;                               // floor levels
const VOID = [-6, 6, 2, 14];                              // the atrium, open to the roof slab
const ST1 = { x0: -6, x1: -4.5, z0: 2, z1: 8.4 };         // the floating stairs, ground to first floor
const ST2 = { x0: 6.2, x1: 7.7, z0: -4, z1: 2.4 };         // and on up to the roof, off the landing
const SECTION = { x0: -70, x1: 70, z0: -40, z1: 100 };
const LIFT = { x0: 3.8, x1: 5.6, z0: 10.4, z1: 12.2 };       // the glass lift, in the atrium (83-halcyon-inside.js)
const START = { x: 0, y: 0, z: 107, yaw: 0 };
const LAKE = { cx: 0, cz: -110, y: -0.45 };

BM.HALCYON = { H, GA, F1, ROOF, START, LAKE, SECTION, LIFT, VOID };
BM.storedWorld = () => { try { return window.localStorage.getItem('bm-world') || 'manor'; } catch (e) { return 'manor'; } };
BM.chooseWorld = w => { try { window.localStorage.setItem('bm-world', w); } catch (e) { /* only this visit */ } };

/* ---- finishes: clean, flat colours ---- */
const phong = (c, sh, o) => new THREE.MeshPhongMaterial(Object.assign({ color: c, shininess: sh || 10, specular: 0x222222 }, o || {}));
const MAT = {};
function mats() {
  if (MAT.ready) return MAT;
  Object.assign(MAT, {
    ready: true,
    // (the real surfaces come from the kit, 79-halcyon-kit.js: drawn textures laid in world space)
    concrete: BM.M('hConcrete'), render: BM.M('hPlaster'), charcoal: phong(0x2a2a2a, 20), timber: BM.M('hBattens'),
    oak: BM.M('hOak'), floor: BM.M('hSlabIn'), steel: phong(0x1c1c1c, 90, { specular: 0x666666 }),
    glass: phong(0x9cc0d0, 140, { transparent: true, opacity: 0.16, depthWrite: false, specular: 0xffffff }),
    glazing: phong(0x9cc0d0, 140, { transparent: true, opacity: 0.16, depthWrite: false, specular: 0xffffff }),   // the house's own windows: these can frost
    paver: BM.M('hSlab'), deck: BM.M('hDeck'), white: phong(0xf2f0ec, 20), sofa: BM.M('hFabricStone'), rug: BM.M('hRugCream'),
    black: phong(0x0c0c0e, 60), stone: BM.M('hStone'), kitchen: BM.M('hWalnut'), marble: BM.M('hMarble'), setts: BM.M('hSetts'), limestone: BM.M('hTravertine'), anthracite: phong(0x383e42, 24),
    asphalt: phong(0x2c2c2e, 4), line: phong(0xd8d4c8, 4), lawn: null,
  });
  return MAT;
}

/* ---- the lights: modern fittings, every one switchable, dimmable and colourable ---- */
function led(B, game, o) {
  const grp = o.group;
  const rec = B.fixture(Object.assign({ circuit: grp ? 'lodge' : 'main', kind: 'led', style: 'none', on: true, noFail: true, corona: 0.5 }, o, grp ? { chain: 'estate:' + grp } : {}));
  if (grp) game.estateLights[grp].push(rec.id);
  if (o.glow) {
    const g = o.glow, m = B.box(new THREE.MeshBasicMaterial({ color: 0x111111 }), g[0], g[1], g[2], g[3], g[4], g[5], g[6] || 0);
    m.userData.dynamic = true; rec.bulbBox = m;
    if (o.glowGeo) { m.geometry = G[o.glowGeo]; }
    for (const e of o.glowMore || []) { const k = B.mesh(G[e[0]], m.material, e[1], e[2], e[3], e[4], e[5], e[6]); k.userData.dynamic = true; }
  }
  rec.base = { colour: rec.colour, target: rec.target };
  rec.smart = !grp;
  return rec;
}
const downlight = (B, game, id, name, x, y, z, o) => led(B, game, Object.assign({ id, name, pos: [x, y - 0.05, z], colour: 0xfff0dc, target: 0.9, range: 7, corona: 0.2, glow: [x, y - 0.015, z, 0.16, 0.02, 0.16] }, o || {}));

/* a modern switch: a white glass keypad with a little light that shows what it does */
function keypad(B, game, id, label, pos, n, ids) {
  const [x, y, z] = pos, ry = Math.atan2(n[0], n[1]);
  B.box(mats().white, x + n[0] * 0.006, y, z + n[1] * 0.006, 0.09, 0.13, 0.012, ry);
  const dot = B.box(new THREE.MeshBasicMaterial({ color: 0x40a0ff }), x + n[0] * 0.014, y + 0.04, z + n[1] * 0.014, 0.012, 0.012, 0.004, ry); dot.userData.dynamic = true;
  const it = B.interactable({ id, label, pos: [x + n[0] * 0.02, y, z + n[1] * 0.02], n, act: g => { it.leverOn = g.toggleFittings(ids); } });
  it.switchVisual = { lever: new THREE.Group(), ids, ry, dot };
  it.controls = ids;
  it.leverOn = true;
  return it;
}

/* a solid wall or slab by extents, and glass the same way (both stop you) */
const solid = (B, mat, x0, x1, y0, y1, z0, z1, tag) => B.solid(mat, x0, x1, y0, y1, z0, z1, { kind: 'wall', tag: tag || 'wall' });
function glassWall(B, axis, c, a0, a1, y0, y1, step) {
  // full-height glazing between slim black mullions
  const M = mats(), t = 0.04;
  if (axis === 'x') solid(B, M.glazing, a0, a1, y0, y1, c - t, c + t, 'glass'); else solid(B, M.glazing, c - t, c + t, y0, y1, a0, a1, 'glass');
  for (let a = a0; a <= a1 + 0.01; a += step || 3.25) {
    if (axis === 'x') B.boxE(M.steel, a - 0.04, a + 0.04, y0, y1, c - 0.07, c + 0.07); else B.boxE(M.steel, c - 0.07, c + 0.07, y0, y1, a - 0.04, a + 0.04);
  }
}
/* an automatic sliding glass door: it opens as you walk up to it */
function slider(B, game, o) {
  const M = mats(), panels = [];
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); B.root.add(g);
    const w = o.w / 2;
    if (o.axis === 'x') { g.position.set(o.at + s * w / 2, o.y0, o.c); B.box(M.glass, 0, o.h / 2, 0, w, o.h, 0.04, 0, g); }
    else { g.position.set(o.c, o.y0, o.at + s * w / 2); B.box(M.glass, 0, o.h / 2, 0, 0.04, o.h, w, 0, g); }
    // frame: a slim black edge
    if (o.axis === 'x') { B.box(M.steel, s * w / 2, o.h / 2, 0, 0.05, o.h, 0.06, 0, g); B.box(M.steel, 0, 0.03, 0, w, 0.06, 0.06, 0, g); }
    else { B.box(M.steel, 0, o.h / 2, s * w / 2, 0.06, o.h, 0.05, 0, g); B.box(M.steel, 0, 0.03, 0, 0.06, 0.06, w, 0, g); }
    g.traverse(m => { m.userData.dynamic = true; m.matrixAutoUpdate = true; });
    panels.push({ g, s, home: o.axis === 'x' ? g.position.x : g.position.z });
  }
  const wall = o.axis === 'x' ? B.phys.addWall(o.at - o.w / 2, o.at + o.w / 2, o.c - 0.1, o.c + 0.1, o.y0, o.y0 + o.h, { kind: 'door', tag: o.id })
    : B.phys.addWall(o.c - 0.1, o.c + 0.1, o.at - o.w / 2, o.at + o.w / 2, o.y0, o.y0 + o.h, { kind: 'door', tag: o.id });
  const d = Object.assign({ panels, wall, t: 0 }, o);
  game.halcyon.sliders.push(d);
  return d;
}

BM.buildHalcyon = function (B, game) {
  const M = mats(), P = B.phys, rnd = BM.mulberry32(2026);
  M.lawn = 'grass'; B.plain = true;
  const HC = game.halcyon = { sliders: [], trees: [], scene: 'evening', colour: 'warm', bright: 1, t: 0 };
  game.estateLights = {};
  game.estateGroups = [['hgate', 'Gates & entry'], ['hdrive', 'Driveway'], ['htrees', 'Tree uplights'], ['hgarden', 'Garden & paths'], ['hfacade', 'House facade'],
    ['hfence', 'Boundary wash'], ['hcourt', 'Forecourt & fountain'], ['hlake', 'Lake & jetty'], ['hroof', 'Roof terrace'], ['hpool', 'Pool terrace']];
  for (const [k] of game.estateGroups) game.estateLights[k] = [];
  BM.ESTATE_PLACES = { LK: { cx: LAKE.cx, cz: -75, rx: 40, rz: 25, y: LAKE.y } };   // (where the fireworks go up)
  BM.ROOF_BOXES.manor.value = 0;
  BM.addRoofBox(H.x0 - 1.5, H.x1 + 1.5, H.z0 - 1.5, H.z1 + 1.5, ROOF + 0.2); BM.addRoofBox(GA.x0 - 0.5, GA.x1 + 0.5, GA.z0 - 0.5, GA.z1 + 0.5, GA.h + 0.6);
  game.gates = { open: false, t: 0, closing: false, lockedIn: false, escaping: false };

  /* ================= THE GROUND ================= */
  B.zone = 'exterior'; B.levelName = 'ground'; B.room = 'grounds';
  // the section and the road outside it: one walkable plane; the lawn, the road and the verge laid over it
  B.floor(null, -150, 150, SECTION.z0, 130, 0, 0.3);
  // (the lawn stops at the back of the house: the terrace behind it is all stone, with the pool cut into it; and either side of the terrace)
  { const lawn = B.mesh(G.plane, 'grass', 0, 0.001, (H.z0 + SECTION.z1) / 2, SECTION.x1 - SECTION.x0 + 60, SECTION.z1 - H.z0, 1); lawn.rotation.x = -Math.PI / 2; lawn.updateMatrix(); }
  for (const s of [-1, 1]) { const x0 = s < 0 ? SECTION.x0 - 30 : H.x1 + 4, x1 = s < 0 ? H.x0 - 4 : SECTION.x1 + 30, l2 = B.mesh(G.plane, 'grass', (x0 + x1) / 2, 0.001, (SECTION.z0 + H.z0) / 2, x1 - x0, H.z0 - SECTION.z0, 1); l2.rotation.x = -Math.PI / 2; l2.updateMatrix(); }
  { const v = B.mesh(G.plane, 'grass', 0, 0.001, 118, 300, 30, 1); v.rotation.x = -Math.PI / 2; v.updateMatrix(); }
  B.boxE(M.asphalt, -150, 150, -0.02, 0.012, 103.5, 112.5);                     // the road
  for (let x = -146; x < 150; x += 6) B.boxE(M.line, x, x + 3, 0.012, 0.016, 107.9, 108.1);
  B.boxE(M.paver, -150, 150, 0, 0.02, 100.6, 103.5);                            // the footpath
  // the lake, beyond a stone edge with a glass balustrade
  { const w = B.mesh(G.plane, 'water', LAKE.cx, LAKE.y, -160, 600, 240, 1); w.rotation.x = -Math.PI / 2; w.updateMatrix(); }
  B.boxE(M.stone, -150, 150, LAKE.y - 1, 0.04, -40.6, -40);
  solid(B, M.glass, -70, 70, 0, 1.1, -40.3, -40.25, 'balustrade'); B.boxE(M.steel, -70, 70, 1.08, 1.12, -40.32, -40.22);
  for (const x of [-150, 150]) solid(B, null, x - 0.5, x + 0.5, 0, 3, SECTION.z0, 130);
  solid(B, null, -150, 150, 0, 3, 129.5, 130.5);
  solid(B, null, -150, -70, 0, 3, -40.6, -40);  solid(B, null, 70, 150, 0, 3, -40.6, -40);
  // the jetty: a timber deck out over the water, lit along both sides
  const JX = 34;
  B.floor(M.deck, JX - 1.6, JX + 1.6, -66, -40, 0.15, 0.2);
  for (let z = -64; z <= -42; z += 2.2) for (const s of [-1, 1]) B.box(M.deck, JX + s * 1.45, -0.4, z, 0.2, 1.2, 0.2);
  solid(B, M.glass, JX - 1.65, JX - 1.6, 0.15, 1.2, -66, -40.6); solid(B, M.glass, JX + 1.6, JX + 1.65, 0.15, 1.2, -66, -40.6); solid(B, M.glass, JX - 1.6, JX + 1.6, 0.15, 1.2, -66.05, -66);
  P.ramp(JX - 1.6, JX + 1.6, -40.2, -39.8, 'z', 0.15, 0, -0.3, 'jetty step');
  B.boxE(M.glass, JX - 1.65, JX - 1.6, 0.15, 1.2, -40, -40.6);
  for (let z = -64; z <= -42; z += 4.4) for (const s of [-1, 1]) {
    B.box(M.steel, JX + s * 1.62, 0.6, z, 0.08, 0.9, 0.08);
    led(B, game, { group: 'hlake', id: 'jetty-' + z + '-' + s, name: 'Jetty light', pos: [JX + s * 1.62, 1.08, z], colour: 0xfff0d8, target: 0.6, range: 5, corona: 0.8, glow: [JX + s * 1.62, 1.06, z, 0.07, 0.04, 0.07] });
  }
  led(B, game, { group: 'hlake', id: 'jetty-end', name: 'Jetty end light', pos: [JX, 0.4, -65.6], colour: 0x80c8ff, target: 1.0, range: 8, corona: 0.8, glow: [JX, 0.25, -65.8, 3, 0.04, 0.06] });
  // the lake edge: a line of uplights in the stone, and the glass rail lit from below
  for (let x = -66; x <= 66; x += 6) led(B, game, { group: 'hlake', id: 'edge-' + x, name: 'Lake edge light', pos: [x, 0.08, -40.1], spot: x % 12 === 0, dir: [0, 1, 0.1], colour: 0xd8ecff, target: 0.45, range: 4, corona: 0.5, glow: [x, 0.045, -40.1, 0.5, 0.01, 0.08] });

  /* ---- the boundary: a rendered wall with a black slatted fence on top; inside it a tall clipped hedge, washed with light
     from its foot (86-halcyon-grounds plants the hedge) ---- */
  const fence = (axis, c, a0, a1) => {
    if (axis === 'x') { solid(B, M.render, a0, a1, 0, 0.9, c - 0.15, c + 0.15, 'boundary'); for (let a = a0; a < a1; a += 0.12) B.boxE(M.charcoal, a, a + 0.07, 0.9, 2.1, c - 0.04, c + 0.04); B.boxE(M.charcoal, a0, a1, 2.08, 2.14, c - 0.06, c + 0.06); solid(B, null, a0, a1, 0.9, 2.1, c - 0.05, c + 0.05); }
    else { solid(B, M.render, c - 0.15, c + 0.15, 0, 0.9, a0, a1, 'boundary'); for (let a = a0; a < a1; a += 0.12) B.boxE(M.charcoal, c - 0.04, c + 0.04, 0.9, 2.1, a, a + 0.07); B.boxE(M.charcoal, c - 0.06, c + 0.06, 2.08, 2.14, a0, a1); solid(B, null, c - 0.05, c + 0.05, 0.9, 2.1, a0, a1); }
  };
  fence('x', 100, SECTION.x0, -7); fence('x', 100, 7, SECTION.x1);
  fence('z', SECTION.x0, SECTION.z0, 100); fence('z', SECTION.x1, SECTION.z0, 100);
  for (let a = SECTION.z0 + 6; a < 100; a += 10) for (const x of [SECTION.x0 + 1.3, SECTION.x1 - 1.3]) led(B, game, { group: 'hfence', id: 'fence-' + x + '-' + a, name: 'Hedge wash', pos: [x, 0.1, a], spot: false, colour: 0xfff1e0, target: 0.5, range: 4.5, corona: 0.2, glow: [x, 0.05, a, 0.12, 0.06, 0.12] });
  for (let a = SECTION.x0 + 6; a < 100 && a < SECTION.x1; a += 10) if (Math.abs(a) > 9) led(B, game, { group: 'hfence', id: 'fence-f' + a, name: 'Hedge wash', pos: [a, 0.1, 98.7], colour: 0xfff1e0, target: 0.5, range: 4.5, corona: 0.2, glow: [a, 0.05, 98.7, 0.12, 0.06, 0.12] });

  /* ---- the gates: one wide sliding gate of black slats, on a motor, between two stone pillars ---- */
  for (const s of [-1, 1]) {
    solid(B, M.limestone, s * 7 - 0.6, s * 7 + 0.6, 0, 2.8, 99.4, 100.6, 'gate pillar');
    B.boxE(M.charcoal, s * 7 - 0.7, s * 7 + 0.7, 2.8, 2.9, 99.3, 100.7);
    led(B, game, { group: 'hgate', id: 'pillar-' + s, name: 'Pillar light', pos: [s * 7, 2.6, 100.7], colour: 0xfff0dc, target: 0.9, range: 7, corona: 0.6, glow: [s * 7, 2.55, 100.62, 1.0, 0.04, 0.02] });
    led(B, game, { group: 'hgate', id: 'pillar-in-' + s, name: 'Pillar light', pos: [s * 7, 2.6, 99.3], colour: 0xfff0dc, target: 0.7, range: 6, corona: 0.6, glow: [s * 7, 2.55, 99.38, 1.0, 0.04, 0.02] });
  }
  // the house number, lit
  B.mesh(G.plane, BM.labelMat('HALCYON', { w: 256, h: 64, size: 30, bg: '#1a1a1c', fg: '#e8e0d0' }), 7, 1.8, 100.62, 0.9, 0.22, 1);
  // the intercom and a camera on the east pillar
  B.box(M.steel, 6.55, 1.35, 100.62, 0.14, 0.22, 0.04);
  const gate = new THREE.Group(); gate.position.set(0, 0, 100); B.root.add(gate);
  // horizontal slats, 120 x 16 mm with 15 mm gaps, in a slim frame (as the real sliding gates are made)
  for (let y = 0.2; y < 2.05; y += 0.135) B.box(M.anthracite, 0, y, 0, 13.4, 0.12, 0.03, 0, gate);
  for (const x of [-6.7, 6.7]) B.box(M.anthracite, x, 1.1, 0, 0.08, 2.1, 0.08, 0, gate);
  B.box(M.anthracite, 0, 2.12, 0, 13.6, 0.08, 0.08, 0, gate); B.box(M.anthracite, 0, 0.08, 0, 13.6, 0.08, 0.08, 0, gate);
  const strip = B.box(new THREE.MeshBasicMaterial({ color: 0x111111 }), 0, 2.18, 0.0, 13.4, 0.03, 0.03, 0, gate);
  gate.traverse(m => { m.userData.dynamic = true; m.matrixAutoUpdate = true; });
  const gateLed = led(B, game, { group: 'hgate', id: 'gate-strip', name: 'Gate light strip', pos: [0, 2.3, 100], colour: 0xffffff, target: 0.5, range: 5, corona: 0 }); gateLed.bulbBox = strip;
  HC.gate = { g: gate, wall: P.addWall(-6.4, 6.4, 99.85, 100.15, 0, 2.2, { kind: 'door', tag: 'gate' }), t: 0, target: 0, auto: true, held: null };
  // the track it runs along, west of the opening, behind the wall
  B.boxE(M.steel, -20, 7, 0, 0.04, 99.9, 100.1);

  /* ---- the drive: pale pavers curving up through the lawns, bollards every few metres ---- */
  const DRIVE = [[0, 103], [0, 92], [4, 80], [8, 68], [7, 56], [3, 46], [0, 42]];
  HC.drive = DRIVE;
  let bi = 0;
  { // the soapstone band and the limestone kerb along each side, as one line with mitred corners (no overruns crossing on the bends)
    const n0 = DRIVE.length, dir = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); return [dx / L, dz / L]; };
    const d0 = dir(DRIVE[0], DRIVE[1]), d1 = dir(DRIVE[n0 - 2], DRIVE[n0 - 1]);
    const pts = [[DRIVE[0][0] - d0[0] * 1.6, DRIVE[0][1] - d0[1] * 1.6], ...DRIVE, [DRIVE[n0 - 1][0] + d1[0] * 1.6, DRIVE[n0 - 1][1] + d1[1] * 1.6]];
    const nrm = (a, b) => { const [dx, dz] = dir(a, b); return [dz, -dx]; };
    const offAt = (i, off) => {
      const P = pts[i], na = i > 0 ? nrm(pts[i - 1], P) : null, nb = i < pts.length - 1 ? nrm(P, pts[i + 1]) : null;
      if (!na || !nb) { const n = na || nb; return [P[0] + n[0] * off, P[1] + n[1] * off]; }
      let mx = na[0] + nb[0], mz = na[1] + nb[1]; const ml = Math.hypot(mx, mz); mx /= ml; mz /= ml; const k = 1 / (mx * na[0] + mz * na[1]);
      return [P[0] + mx * k * off, P[1] + mz * k * off];
    };
    for (const sd of [-1, 1]) for (const [off, w, y, h, mat] of [[2.85, 0.3, 0.016, 0.02, 'hSoapstone'], [3.08, 0.15, 0.05, 0.1, M.limestone]])
      for (let i = 0; i < pts.length - 1; i++) {
        const A = offAt(i, sd * off), Bp = offAt(i + 1, sd * off), L = Math.hypot(Bp[0] - A[0], Bp[1] - A[1]);
        B.box(mat, (A[0] + Bp[0]) / 2, y, (A[1] + Bp[1]) / 2, w, h, L + w * 0.5, Math.atan2(Bp[0] - A[0], Bp[1] - A[1]));
      }
  }
  for (let i = 0; i < DRIVE.length - 1; i++) {
    const [ax, az] = DRIVE[i], [bx, bz] = DRIVE[i + 1], len = Math.hypot(bx - ax, bz - az), ang = Math.atan2(bx - ax, bz - az);
    const seg = B.box(M.setts, (ax + bx) / 2, 0.01 + i * 0.0015, (az + bz) / 2, 6, 0.02, len + 3.2, ang);   // (each a hair above the last, so the overlaps at the bends never flicker)
    for (let d = 0; d < len; d += 6) for (const s of [-1, 1]) {
      const t = d / len, x = ax + (bx - ax) * t + Math.cos(ang) * s * 3.6, z = az + (bz - az) * t - Math.sin(ang) * s * 3.6;
      // a slim bronze bollard: the light comes out of a slot under its cap and only points down
      B.mesh(G.cyl, M.anthracite, x, 0.4, z, 0.16, 0.8, 0.16); B.mesh(G.cyl, M.anthracite, x, 0.86, z, 0.2, 0.04, 0.2);
      led(B, game, { group: 'hdrive', id: 'bollard-' + (bi++), name: 'Drive bollard', pos: [x, 0.7, z], colour: 0xffd2a0, target: 0.55, range: 5, corona: 0.2, glow: [x, 0.82, z, 0.17, 0.05, 0.17], glowGeo: 'cyl' });
    }
  }
  /* ---- the forecourt: a paved circle round a round fountain pool, and a side apron to the garage ---- */
  { const fc = B.mesh(G.cyl, M.setts, 0, 0.005, 30, 28, 0.02, 28); fc.userData.ground = true; const band = B.mesh(G.cyl, 'hSoapstone', 0, 0.004, 30, 28.6, 0.02, 28.6); band.userData.ground = true; }
  B.boxE(M.paver, -24, 24, 0, 0.02, 14, 22);
  B.boxE(M.paver, GA.x0, GA.x1, 0, 0.02, 14, 24);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; solid(B, null, Math.sin(a) * 5 - 0.9, Math.sin(a) * 5 + 0.9, 0, 0.5, 30 + Math.cos(a) * 5 - 0.9, 30 + Math.cos(a) * 5 + 0.9, 'fountain basin'); }   // (a ring of stops round the round pool)
  B.mesh(G.cyl, M.limestone, 0, 0.25, 30, 10.4, 0.5, 10.4); B.mesh(G.cyl, M.limestone, 0, 0.51, 30, 10.6, 0.04, 10.6);
  { const lin = B.mesh(G.cyl, phong(0x0e1113, 160, { specular: 0xffffff }), 0, 0.44, 30, 9.7, 0.02, 9.7); }   // (a black lining: the basin reads as a mirror)
  { const fw = B.mesh(G.cyl, 'water', 0, 0.46, 30, 9.6, 0.02, 9.6); fw.userData.dynamic = true; HC.fountainWater = fw; }
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; led(B, game, { group: 'hcourt', id: 'fountain-' + i, name: 'Fountain light', pos: [Math.sin(a) * 3.6, 0.42, 30 + Math.cos(a) * 3.6], colour: 0x9fd8ff, target: 0.6, range: 4, corona: 0.3 }); }
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; if (Math.abs(Math.sin(a)) < 0.2 && Math.cos(a) > 0) continue; const x = Math.sin(a) * 13.6, z = 30 + Math.cos(a) * 13.6; led(B, game, { group: 'hcourt', id: 'court-' + i, name: 'Forecourt light', pos: [x, 0.05, z], colour: 0xfff0dc, target: 0.4, range: 4, corona: 0.4, glow: [x, 0.025, z, 0.18, 0.01, 0.18] }); }

  /* ---- the lawns: specimen trees, each uplit; low hedges; paths with step lights ---- */
  const tree = (x, z, s, kind) => {
    BM.KIT.tree(B, x, z, s, kind === 'round' ? (HC.trees.length % 3 === 2 ? 'multi' : 'round') : 'pine', HC.trees.length % 5 === 4 ? { leaf: 'hMaple', leaf2: 'leavesDark' } : {});
    // two uplights to a tree, either side of the trunk and aimed into the crown (3000K: warm, but not orange)
    for (const [ox, oz, k] of [[0.9, 0.9, ''], [-0.8, 0.7, 'b']]) led(B, game, { group: 'htrees', id: 'uplight-' + HC.trees.length + k, name: 'Tree uplight', pos: [x + ox, 0.1, z + oz], spot: true, dir: [-ox * 0.3, 1, -oz * 0.3], colour: 0xffe2c0, target: k ? 0.6 : 1.0, range: 9, corona: 0.2, glow: [x + ox, 0.04, z + oz, 0.16, 0.04, 0.16] });
    HC.trees.push({ x, z });
  };
  const avoid = (x, z) => (x > 24 && x < 50 && z > -24 && z < 8) || (x > -68 && x < -46 && z > 26 && z < 70) || (x > -48 && x < -30 && z > -40 && z < -22) || (x > 37 && x < 57 && z > 62 && z < 82) || (x > 28 && x < 48 && z > 24 && z < 42) || (Math.abs(x) < 16 && z > 14 && z < 46) || (x > -10 && x < 16 && z > 40 && z < 104) || (x > GA.x0 - 3 && x < H.x1 + 3 && z > H.z0 - 22 && z < 26);
  for (const [x, z, s, k] of [[-22, 70, 1.1, 'round'], [26, 72, 1.0, 'round'], [-30, 52, 1.2, 'round'], [34, 52, 1.1, 'round'], [-50, 86, 1.0, 'pine'], [52, 86, 1.0, 'pine'],
    [-58, 60, 1.1, 'pine'], [58, 60, 1.2, 'pine'], [-58, 30, 1.0, 'round'], [58, 30, 1.0, 'round'], [-60, 2, 1.1, 'pine'], [60, 2, 1.0, 'pine'], [-18, 88, 0.9, 'round'], [22, 90, 0.9, 'round'],
    [56, 15, 1.0, 'round'], [-60, -26, 1.0, 'round'], [60, -28, 1.0, 'round'], [46, -20, 0.9, 'pine']]) if (!avoid(x, z)) tree(x, z, s, k);
  // a ring of pines outside the section, dark against the sky
  for (let i = 0; i < 70; i++) { const a = rnd() * Math.PI * 2, r = 120 + rnd() * 50, x = Math.sin(a) * r, z = 30 + Math.cos(a) * r; if (z < -40) continue; BM.KIT.pine(B, x, z, 1.6 + rnd() * 0.8, { dark: true, noCollide: true }); }
  // hedges along the drive and round the forecourt
  for (const [x, z, w, d] of [[-14, 40, 0.8, 10], [14, 40, 0.8, 10], [-14, 26, 6, 0.8], [14, 26, 6, 0.8]]) B.furniture('hedge', x, z, 0, w, 1.0, d, 'hedge');
  // clipped box balls and olives in big pots either side of the door
  for (const s of [-1, 1]) { BM.KIT.plant(B, s * 4.2, H.z1 + 3.4, 0, 'olive', 2.6, { pot: 'hConcrete', out: true }); // the box balls stand in a long, low concrete trough on the paving, not on the bare slab
    const tx = s * 10.3, tz = H.z1 + 1.2;
    B.box('hConcrete', tx, 0.22, tz, 4.1, 0.44, 1.1); B.box('soil', tx, 0.43, tz, 3.9, 0.02, 0.9); P.addWall(tx - 2.05, tx + 2.05, tz - 0.55, tz + 0.55, 0, 0.44, { kind: 'furniture', tag: 'planter' });
    for (let k = 0; k < 3; k++) B.mesh(G.lowSphere, 'hedge', s * (9 + k * 1.3), 0.82, tz, 0.95, 0.85, 0.95); }
  // paths: from the forecourt round the east of the house to the lake, with step lights in the edge
  const PATH = [[16, 22], [30, 18], [50, 12], [52, -20], [48, -38]];   // (round the east of the wellness wing to the lake)
  for (let i = 0; i < PATH.length - 1; i++) {
    const [ax, az] = PATH[i], [bx, bz] = PATH[i + 1], len = Math.hypot(bx - ax, bz - az), ang = Math.atan2(bx - ax, bz - az);
    B.box(M.paver, (ax + bx) / 2, 0.008, (az + bz) / 2, 1.6, 0.016, len + 1.6, ang);
    for (let d = 1; d < len; d += 3) { const t = d / len, x = ax + (bx - ax) * t + Math.cos(ang) * 0.95, z = az + (bz - az) * t - Math.sin(ang) * 0.95; led(B, game, { group: 'hgarden', id: 'path-' + i + '-' + d, name: 'Path light', pos: [x, 0.06, z], colour: 0xfff0dc, target: 0.35, range: 3, corona: 0.3, glow: [x, 0.03, z, 0.14, 0.03, 0.06, ang] }); }
  }
  HC.path = PATH;

  /* ================= THE HOUSE ================= */
  B.zone = 'mansion'; B.room = 'house';
  // slabs: the ground floor, the first floor with the atrium and stairs open, the roof
  B.levelName = 'ground';
  B.boxE(M.floor, H.x0, H.x1, 0, 0.02, H.z0, H.z1);
  B.levelName = 'upper';
  B.floor(M.concrete, H.x0, H.x1, H.z0, H.z1, F1, 0.3, [VOID]);
  B.boxE(M.oak, H.x0, VOID[0], F1 - 0.005, F1 + 0.01, H.z0, H.z1); B.boxE(M.oak, VOID[1], H.x1, F1 - 0.005, F1 + 0.01, H.z0, H.z1); B.boxE(M.oak, VOID[0], VOID[1], F1 - 0.005, F1 + 0.01, H.z0, VOID[2]);
  B.levelName = 'attic';
  B.floor(M.deck, H.x0 - 1.5, H.x1 + 1.5, H.z0 - 1.5, H.z1 + 1.5, ROOF, 0.3, [[ST2.x0, ST2.x1, ST2.z0, ST2.z1], [LIFT.x0, LIFT.x1, LIFT.z0, LIFT.z1]]);
  // the deep fascia round the overhang: the roof seems to float
  for (const [x0, x1, z0, z1] of [[H.x0 - 1.5, H.x1 + 1.5, H.z1, H.z1 + 1.5], [H.x0 - 1.5, H.x1 + 1.5, H.z0 - 1.5, H.z0], [H.x1, H.x1 + 1.5, H.z0, H.z1], [H.x0 - 1.5, H.x0, H.z0, H.z1]]) B.boxE(M.charcoal, x0, x1, ROOF - 0.6, ROOF - 0.3, z0, z1);
  B.levelName = 'ground';

  /* ---- the ground floor ---- */
  B.room = 'living room';
  glassWall(B, 'x', H.z0, H.x0, -2.2, 0, F1 - 0.3); glassWall(B, 'x', H.z0, 2.2, H.x1, 0, F1 - 0.3);
  slider(B, game, { id: 'terrace-door', axis: 'x', at: 0, c: H.z0, w: 4.4, h: F1 - 0.3, y0: 0 });
  B.boxE(M.steel, -2.2, 2.2, F1 - 0.3, F1 - 0.24, H.z0 - 0.08, H.z0 + 0.08);
  // the front: stone either side, the atrium all glass, the front doors in the middle
  B.room = 'atrium';
  solid(B, M.stone, H.x0, VOID[0], 0, ROOF - 0.3, H.z1 - 0.3, H.z1, 'front wall'); solid(B, M.stone, VOID[1], H.x1, 0, ROOF - 0.3, H.z1 - 0.3, H.z1, 'front wall');
  glassWall(B, 'x', H.z1 - 0.15, VOID[0], -1.4, 0, ROOF - 0.3, 2.3); glassWall(B, 'x', H.z1 - 0.15, 1.4, VOID[1], 0, ROOF - 0.3, 2.3);
  solid(B, M.glass, -1.4, 1.4, 2.8, ROOF - 0.3, H.z1 - 0.19, H.z1 - 0.11); B.boxE(M.steel, -1.4, 1.4, 2.76, 2.84, H.z1 - 0.2, H.z1 - 0.1);
  slider(B, game, { id: 'front-door', axis: 'x', at: 0, c: H.z1 - 0.15, w: 2.8, h: 2.76, y0: 0 });
  // a deep canopy over the door
  B.boxE(M.charcoal, -6, 6, 3.2, 3.45, H.z1, H.z1 + 4.5);
  // the sides
  solid(B, M.stone, H.x0 - 0.3, H.x0, 0, ROOF - 0.3, H.z0, 6.5, 'west wall'); solid(B, M.stone, H.x0 - 0.3, H.x0, 0, ROOF - 0.3, 8.1, H.z1, 'west wall'); solid(B, M.stone, H.x0 - 0.3, H.x0, 2.4, ROOF - 0.3, 6.5, 8.1, 'west wall');
  // the east glass: a sliding door through it on the ground floor, into the wellness wing
  glassWall(B, 'z', H.x1, H.z0, -7.6, 0, F1 - 0.3); glassWall(B, 'z', H.x1, -4.4, 2, 0, F1 - 0.3); glassWall(B, 'z', H.x1, H.z0, 2, F1, ROOF - 0.3);
  slider(B, game, { id: 'wing-door', axis: 'z', at: -6, c: H.x1, w: 3.2, h: F1 - 0.3, y0: 0 });
  solid(B, M.stone, H.x1, H.x1 + 0.3, 0, ROOF - 0.3, 2, H.z1, 'east wall');
  // inner rooms: the security room by the front door, the cinema across the hall
  B.room = 'security room';
  solid(B, M.render, -14.15, -13.95, 0, F1 - 0.3, 2, 9.9); solid(B, M.render, -14.15, -13.95, 0, F1 - 0.3, 11.1, H.z1 - 0.3); solid(B, M.render, -14.15, -13.95, 2.3, F1 - 0.3, 9.9, 11.1);
  solid(B, M.render, H.x0, -14.15, 0, F1 - 0.3, 1.9, 2.1);
  B.room = 'cinema';
  solid(B, M.charcoal, 13.95, 14.15, 0, F1 - 0.3, 2, 3.2); solid(B, M.charcoal, 13.95, 14.15, 0, F1 - 0.3, 4.4, H.z1 - 0.3); solid(B, M.charcoal, 13.95, 14.15, 2.3, F1 - 0.3, 3.2, 4.4);
  solid(B, M.charcoal, 14.15, H.x1, 0, F1 - 0.3, 1.9, 2.1);
  // the floating stairs: oak treads cantilevered off the atrium wall, a light under each
  B.room = 'atrium';
  P.ramp(ST1.x0, ST1.x1, ST1.z0, ST1.z1, 'z', F1, 0, -0.3, 'floating stairs');
  { const n = 23; for (let i = 0; i < n; i++) { const z = ST1.z1 - (i + 0.5) * (ST1.z1 - ST1.z0) / n, y = (i + 1) * F1 / n; B.boxE(M.oak, ST1.x0, ST1.x1, y - 0.1, y, z - 0.14, z + 0.14);
    if (i % 3 === 1) led(B, game, { id: 'stair-' + i, name: 'Stair light', room: 'atrium', pos: [ST1.x1 - 0.7, y - 0.1, z], colour: 0xfff0dc, target: 0.25, range: 2.5, corona: 0, glow: [(ST1.x0 + ST1.x1) / 2, y - 0.105, z + 0.1, ST1.x1 - ST1.x0 - 0.1, 0.008, 0.03] }); } }
  solid(B, M.glass, ST1.x1, ST1.x1 + 0.03, 0, F1 + 1.0, ST1.z0, ST1.z1, 'stair rail');
  // the second flight, to the roof
  B.levelName = 'upper'; B.room = 'landing';
  P.ramp(ST2.x0, ST2.x1, ST2.z0, ST2.z1, 'z', ROOF, F1, F1 - 0.3, 'roof stairs');
  { const n = 23; for (let i = 0; i < n; i++) { const z = ST2.z1 - (i + 0.5) * (ST2.z1 - ST2.z0) / n, y = F1 + (i + 1) * (ROOF - F1) / n; B.boxE(M.oak, ST2.x0, ST2.x1, y - 0.1, y, z - 0.14, z + 0.14); } }
  solid(B, M.glass, ST2.x0 - 0.03, ST2.x0, F1, ROOF + 1.0, ST2.z0, ST2.z1, 'stair rail');
  B.levelName = 'ground';

  /* ---- the first floor ---- */
  B.levelName = 'upper';
  glassWall(B, 'x', H.z0, H.x0, H.x1, F1, ROOF - 0.3);
  // the gallery round the atrium: a glass balustrade
  solid(B, M.glass, ST1.x1, VOID[1], F1, F1 + 1.05, VOID[2] - 0.02, VOID[2] + 0.02, 'balustrade');
  solid(B, M.glass, VOID[1] - 0.02, VOID[1] + 0.02, F1, F1 + 1.05, VOID[2], LIFT.z0, 'balustrade'); solid(B, M.glass, VOID[1] - 0.02, VOID[1] + 0.02, F1, F1 + 1.05, LIFT.z1, H.z1 - 0.3, 'balustrade');   // (open where the lift's bridge meets it)
  solid(B, M.glass, VOID[0] - 0.02, VOID[0] + 0.02, F1, F1 + 1.05, ST1.z1, H.z1 - 0.3, 'balustrade');
  // bedrooms on the lake side, a study and a bathroom at the front
  B.room = 'master suite';
  solid(B, M.render, 7.9, 8.1, F1, ROOF - 0.3, H.z0, -4.6); solid(B, M.render, 7.9, 8.1, F1, ROOF - 0.3, -3.4, 1.9); solid(B, M.render, 7.9, 8.1, F1 + 2.3, ROOF - 0.3, -4.6, -3.4);
  solid(B, M.render, 8.1, 20, F1, ROOF - 0.3, 1.9, 2.1); solid(B, M.render, 21.2, H.x1, F1, ROOF - 0.3, 1.9, 2.1); solid(B, M.render, 20, 21.2, F1 + 2.3, ROOF - 0.3, 1.9, 2.1);   // (a door through to the dressing room)
  // the bathroom: across the lake end of the suite, behind a wall with a wide opening
  solid(B, M.render, 17.9, 18.1, F1, ROOF - 0.3, H.z0, -5.2); solid(B, M.render, 17.9, 18.1, F1, ROOF - 0.3, -3.6, 1.9); solid(B, M.render, 17.9, 18.1, F1 + 2.4, ROOF - 0.3, -5.2, -3.6);
  B.room = 'guest room';
  solid(B, M.render, -8.1, -7.9, F1, ROOF - 0.3, H.z0, -4.6); solid(B, M.render, -8.1, -7.9, F1, ROOF - 0.3, -3.4, 1.9); solid(B, M.render, -8.1, -7.9, F1 + 2.3, ROOF - 0.3, -4.6, -3.4);
  solid(B, M.render, H.x0, -8.1, F1, ROOF - 0.3, 1.9, 2.1);
  B.levelName = 'ground';

  /* ---- the roof terrace: a glass balustrade all round ---- */
  B.levelName = 'attic'; B.room = 'roof terrace';
  const RX0 = H.x0 - 1.5, RX1 = H.x1 + 1.5, RZ0 = H.z0 - 1.5, RZ1 = H.z1 + 1.5;
  solid(B, M.glass, RX0, RX1, ROOF, ROOF + 1.1, RZ0, RZ0 + 0.05, 'balustrade'); solid(B, M.glass, RX0, RX1, ROOF, ROOF + 1.1, RZ1 - 0.05, RZ1, 'balustrade');
  solid(B, M.glass, RX0, RX0 + 0.05, ROOF, ROOF + 1.1, RZ0, RZ1, 'balustrade'); solid(B, M.glass, RX1 - 0.05, RX1, ROOF, ROOF + 1.1, RZ0, RZ1, 'balustrade');
  for (const [x0, x1, z0, z1] of [[RX0, RX1, RZ0, RZ0 + 0.06], [RX0, RX1, RZ1 - 0.06, RZ1], [RX0, RX0 + 0.06, RZ0, RZ1], [RX1 - 0.06, RX1, RZ0, RZ1]]) {
    const len = Math.max(x1 - x0, z1 - z0), ax = x1 - x0 > z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    led(B, game, { group: 'hroof', id: 'roofstrip-' + Math.round(cx) + '-' + Math.round(cz), name: 'Roof edge strip', pos: [cx, ROOF + 0.2, cz], colour: 0xfff0dc, target: 0.6, range: 6, corona: 0, glow: [cx, ROOF + 0.03, cz, ax ? len : 0.04, 0.03, ax ? 0.04 : len] });
  }
  // a hatch-box over the top of the stairs
  solid(B, M.charcoal, ST2.x0 - 0.3, ST2.x1 + 0.3, ROOF, ROOF + 2.6, ST2.z1, ST2.z1 + 0.3); solid(B, M.charcoal, ST2.x0 - 0.3, ST2.x0, ROOF, ROOF + 2.6, ST2.z0, ST2.z1); solid(B, M.charcoal, ST2.x1, ST2.x1 + 0.3, ROOF, ROOF + 2.6, ST2.z0, ST2.z1);
  B.boxE(M.charcoal, ST2.x0 - 0.3, ST2.x1 + 0.3, ROOF + 2.6, ROOF + 2.8, ST2.z0, ST2.z1 + 0.3);
  B.levelName = 'ground';

  /* ---- the garage wing ---- */
  B.room = 'garage';
  B.boxE(M.floor, GA.x0, GA.x1, 0, 0.02, GA.z0, GA.z1);
  solid(B, M.stone, GA.x0, GA.x1, 0, GA.h, GA.z0, GA.z0 + 0.3); solid(B, M.stone, GA.x0, GA.x0 + 0.3, 0, GA.h, GA.z0, GA.z1);
  B.floor(M.charcoal, GA.x0 - 0.5, GA.x1, GA.z0 - 0.5, GA.z1 + 0.5, GA.h + 0.3, 0.3);
  // the front: two wide openings onto the apron (their doors come with the cars)
  solid(B, M.stone, GA.x0, GA.x0 + 1, 0, GA.h, GA.z1 - 0.3, GA.z1); solid(B, M.stone, -36.6, -35.4, 0, GA.h, GA.z1 - 0.3, GA.z1); solid(B, M.stone, GA.x1 - 0.6, GA.x1, 0, GA.h, GA.z1 - 0.3, GA.z1);
  solid(B, M.stone, GA.x0 + 1, GA.x1 - 0.6, 3.2, GA.h, GA.z1 - 0.3, GA.z1);
  HC.garageOpenings = [[GA.x0 + 1, -36.6], [-35.4, GA.x1 - 0.6]];

  /* ---- the facade lights: washers along the front, a glowing strip under the floating roof, and the canopy ---- */
  B.zone = 'exterior'; B.room = 'grounds';
  // the upper floor clad in vertical cedar battens over the stacked stone; a timber soffit under the floating roof
  for (const [x0, x1] of [[H.x0, VOID[0]], [VOID[1], H.x1]]) { B.boxE(M.timber, x0, x1, F1, ROOF - 0.3, H.z1, H.z1 + 0.05); B.boxE(M.charcoal, x0, x1, F1 - 0.06, F1, H.z1, H.z1 + 0.08); }
  B.boxE(M.timber, H.x0 - 1.5, H.x1 + 1.5, ROOF - 0.32, ROOF - 0.3, H.z1, H.z1 + 1.5); B.boxE(M.timber, H.x0 - 1.5, H.x1 + 1.5, ROOF - 0.32, ROOF - 0.3, H.z0 - 1.5, H.z0);
  // grazing lights: narrow beams set close to the stone and aimed straight up it, so every course throws a shadow
  for (let x = H.x0 + 1; x < H.x1; x += 2) {
    if (Math.abs(x) < 6.5) continue;
    led(B, game, { group: 'hfacade', id: 'washer-' + x, name: 'Stone grazer', pos: [x, 0.1, H.z1 + 0.22], spot: true, dir: [0, 1, 0.04], colour: 0xffd8b0, target: 1.2, range: 9, corona: 0.2, glow: [x, 0.03, H.z1 + 0.22, 0.14, 0.04, 0.14], glowGeo: 'cyl' });
  }
  led(B, game, { group: 'hfacade', id: 'soffit-front', name: 'Roof soffit strip', pos: [0, ROOF - 0.8, H.z1 + 1.2], colour: 0xfff0dc, target: 0.8, range: 12, corona: 0, glow: [0, ROOF - 0.61, H.z1 + 1.4, H.x1 - H.x0 + 2.8, 0.02, 0.06] });
  led(B, game, { group: 'hfacade', id: 'soffit-back', name: 'Roof soffit strip', pos: [0, ROOF - 0.8, H.z0 - 1.2], colour: 0xfff0dc, target: 0.8, range: 12, corona: 0, glow: [0, ROOF - 0.61, H.z0 - 1.4, H.x1 - H.x0 + 2.8, 0.02, 0.06] });
  led(B, game, { group: 'hfacade', id: 'soffit-east', name: 'Roof soffit strip', pos: [H.x1 + 1.2, ROOF - 0.8, -2], colour: 0xfff0dc, target: 0.6, range: 10, corona: 0, glow: [H.x1 + 1.4, ROOF - 0.61, -2, 0.06, 0.02, H.z1 - H.z0 + 2.8] });
  { const more = []; for (let x = -4.2; x <= 4.21; x += 1.4) for (const z of [H.z1 + 1.4, H.z1 + 3.2]) if (x !== -4.2 || z !== H.z1 + 1.4) more.push(['disc', x, 3.195, z, 0.14, 0.14, 1]);
    B.boxE(M.timber, -6, 6, 3.19, 3.2, H.z1, H.z1 + 4.5);   // a timber soffit to the canopy
    const cl = led(B, game, { group: 'hfacade', id: 'canopy', name: 'Canopy downlights', pos: [0, 3.0, H.z1 + 2.2], colour: 0xffd8b0, target: 1.1, range: 8, corona: 0.2, glow: [-4.2, 3.19, H.z1 + 1.4, 0.14, 0.14, 1], glowGeo: 'disc', glowMore: more });
    for (const k of [cl.bulbBox]) { k.rotation.x = Math.PI / 2; k.updateMatrix(); }
    B.root.traverse(m => { if (m.material === cl.bulbBox.material && m !== cl.bulbBox) { m.rotation.x = Math.PI / 2; m.updateMatrix(); } }); }
  for (const x of [-40, -31]) led(B, game, { group: 'hfacade', id: 'garage-wash-' + x, name: 'Garage wash', pos: [x, GA.h - 0.2, GA.z1 + 0.4], colour: 0xfff0dc, target: 0.7, range: 7, corona: 0.2, glow: [x, GA.h - 0.15, GA.z1 + 0.35, 2.5, 0.03, 0.06] });

  /* ---- the pool terrace: stone from the house to the lake edge ---- */
  // (laid round the infinity pool, which is cut into it: see 82-halcyon-outside.js)
  const PL = BM.HALCYON_POOL = { x0: -16, x1: 16, z0: -34, z1: -24, trough: -35.4 };
  B.boxE(M.paver, H.x0 - 4, H.x1 + 4, 0, 0.02, PL.z1, H.z0); B.boxE(M.paver, H.x0 - 4, H.x1 + 4, 0, 0.02, -40, PL.trough);
  B.boxE(M.paver, H.x0 - 4, PL.x0, 0, 0.02, PL.trough, PL.z1); B.boxE(M.paver, PL.x1, H.x1 + 4, 0, 0.02, PL.trough, PL.z1);
  for (let x = -24; x <= 24; x += 8) for (const z of [-21, -38]) led(B, game, { group: 'hpool', id: 'terrace-' + x + '-' + z, name: 'Terrace light', pos: [x, 0.05, z], colour: 0xfff0dc, target: 0.35, range: 4, corona: 0.3, glow: [x, 0.025, z, 0.16, 0.01, 0.16] });

  /* ================= INSIDE: THE SMART LIGHTS ================= */
  B.zone = 'mansion';
  const room = (name, level, x0, x1, z0, z1, ceil, sw, step, move) => {
    B.room = name; B.levelName = level; const ids = []; step = step || 3.2;
    // (move: a row of the grid that would land on a partition is set to one side of it, keeping its name)
    for (let x = x0 + step / 2; x < x1; x += step) for (let z = z0 + step / 2; z < z1; z += step) ids.push(downlight(B, game, name.replace(/\W+/g, '-') + '-' + Math.round(x * 10) + '-' + Math.round(z * 10), 'Downlight', move && move[x] !== undefined ? move[x] : x, ceil, z).id);
    return ids;
  };
  const sw = (name, level, ids, pos, n) => keypad(B, game, 'k-' + name.replace(/\W+/g, '-'), name.charAt(0).toUpperCase() + name.slice(1) + ' lights', pos, n, ids);
  // ground floor
  const living = room('living room', 'ground', -26, 6, -18, 2, F1 - 0.3, 0, 4);
  const cove = led(B, game, { id: 'living-cove', name: 'Cove light', room: 'living room', pos: [-10, F1 - 0.6, -2], colour: 0xffe6c8, target: 0.8, range: 14, corona: 0, glow: [-10, F1 - 0.32, 1.7, 32, 0.03, 0.06] });
  sw('living room', 'ground', living.concat(cove.id), [H.x0 + 0.02, 1.3, -6], [1, 0]);
  const kitchen = room('kitchen', 'ground', 6, 26, -18, 2, F1 - 0.3, 0, 4);
  B.room = 'kitchen';
  const pend = []; for (const x of [13.5, 15, 16.5]) { B.box(M.steel, x, (F1 - 0.3 + 1.98) / 2, -8, 0.008, F1 - 0.3 - 1.98, 0.008); B.mesh(G.cyl, M.steel, x, F1 - 0.31, -8, 0.12, 0.02, 0.12); pend.push(led(B, game, { id: 'island-' + x, name: 'Island pendant', room: 'kitchen', pos: [x, 1.72, -8], colour: 0xffc890, target: 0.7, range: 5, corona: 0.4, glow: [x, 1.82, -8, 0.34, 0.34, 0.34], glowGeo: 'sphere' }).id); }
  sw('kitchen', 'ground', kitchen.concat(pend), [20, 1.3, 1.88], [0, -1]);
  const atrium = room('atrium', 'ground', -6, 6, 2, 14, ROOF - 0.35, 0, 4);
  sw('atrium', 'ground', atrium, [-8, 1.3, H.z1 - 0.32], [0, -1]);
  const sec = room('security room', 'ground', -26, -14, 2, 14, F1 - 0.3);
  sw('security room', 'ground', sec, [-14.17, 1.3, 12.2], [-1, 0]);
  const cin = room('cinema', 'ground', 14, 26, 2, 14, F1 - 0.3);
  sw('cinema', 'ground', cin, [14.17, 1.3, 5.2], [1, 0]);
  const gar = room('garage', 'ground', GA.x0, GA.x1, GA.z0, GA.z1, GA.h, 0, 4);
  sw('garage', 'ground', gar, [GA.x1 - 0.32, 1.3, 9.0], [-1, 0]);
  // first floor
  const master = room('master suite', 'upper', 8, 26, -18, 2, ROOF - 0.3, 0, 4, { 18: 17.3 });   // (the row at x 18 was inside the wall between the bedroom and its bathroom)
  sw('master suite', 'upper', master, [8.12, F1 + 1.3, -2.8], [1, 0]);
  const guest = room('guest room', 'upper', -26, -8, -18, 2, ROOF - 0.3, 0, 4);
  sw('guest room', 'upper', guest, [-8.12, F1 + 1.3, -2.8], [-1, 0]);
  const land = room('landing', 'upper', -8, 8, -18, 2, ROOF - 0.3, 0, 4);
  sw('landing', 'upper', land, [7.88, F1 + 1.3, -8], [-1, 0]);
  const games = room('games room', 'upper', -26, -6, 2, 14, ROOF - 0.3, 0, 4);
  sw('games room', 'upper', games, [-12, F1 + 1.3, 2.12], [0, 1]);
  const dress = room('dressing room', 'upper', 6, 26, 2, 14, ROOF - 0.3, 0, 4);
  sw('dressing room', 'upper', dress, [12, F1 + 1.3, 2.12], [0, 1]);
  B.levelName = 'ground'; B.room = 'house';

  B.levelName = 'ground'; B.room = 'house';
  BM.buildHalcyonSmart(B, game);
  BM.buildHalcyonOutside(B, game);
  BM.buildHalcyonInside(B, game);
  BM.buildHalcyonTech(B, game);
  BM.buildHalcyonAmenities(B, game);
  BM.buildHalcyonGrounds(B, game);
  BM.buildHalcyonRooms(B, game);
  BM.buildHalcyonDetail(B, game);
};
BM.halcyonMats = mats;
BM.halcyonLed = (B, game, o) => led(B, game, o);
BM.halcyonSlider = (B, game, o) => slider(B, game, o);

/* ---- once the game is up: the power on, the lights steady, you at the gate ---- */
BM.afterHalcyonInit = function (game) {
  const g = game.grid;
  if (game.light) game.light.pale = 1.8;   // (58-light: white ceilings and pale oak, where the manor is panelled and papered)
  g.failureRate = 0; g.stormHasTripped = true;
  g.setLodge(true); g.throwMain();
  for (const l of g.lights) { l.noFail = true; if (l.base) l.on = true; }
  const p = game.player; p.x = START.x; p.y = START.y; p.z = START.z; p.yaw = START.yaw; p.safe = { x: START.x, y: START.y, z: START.z };
  game.clock = 20 * 60 + 3600 * -3;   // (the phone's clock reads about eight in the evening)
  BM.halcyonScene(game, 'evening', true);
};

BM.beginHalcyon = function (game) {
  game.audio.stopTheme && game.audio.stopTheme(4);
  game.ui.mode = null;
  if (game.ui.el.title) game.ui.el.title.style.display = 'none';
  game.audio.start();
  BM.applyNight(game, game.chosenNight || (game.menu && game.menu.settings.night) || 'clear');
  BM.setTimeOfDay(game, (game.menu && game.menu.settings.time) || 'night');
  if (game.menu) game.menu.lock();
  game.ui.say('Halcyon House. The gate slides open as you walk up to it. Every light here is yours to play with: Tab for the panel, 1–0 for the grounds, H for all the keys.', 8);
};

/* After the light: lit rooms fill with their own bounce, and from outside the glass glows warm */
BM.halcyonAfterFx = function (game) {
  const HC = game.halcyon; if (!HC || !game.fx || !game.fx.hemi) return;
  let n = 0, on = 0; const k = HC.inside || (HC.inside = game.grid.lights.filter(l => l.smart));
  for (const l of k) { n++; if (l.intensity > 0.05) on += Math.min(1, l.intensity / Math.max(0.01, l.target || 1)); }
  const f = n ? on / n : 0, inHouse = game.ctx && game.ctx.zone === 'house';
  const p = game.player, inCinema = HC.cinema && p.x > 14 && p.z > 2 && p.y < 4 && inHouse;
  const fill = f * HC.bright * (inCinema ? 1 - 0.9 * HC.cinema.dim : 1);
  // (58-light: the fill belongs to the roofed surfaces themselves, so the garden beyond the glass stays as dark as the night is)
  if (game.light && game.light.on) game.light.room = 0.5 * fill;
  else {
    game.fx.hemi.intensity += (inHouse ? 0.55 : 0.08) * fill;
    if (inHouse) game.fx.hemi.color.lerp(HC.tint || (HC.tint = new THREE.Color(0xffe2c0)), 0.5 * f);
  }
  if (HC.ceilMat) HC.ceilMat.emissive.setHex(0x3a3228).multiplyScalar(f * HC.bright * (inCinema ? 1 - HC.cinema.dim : 1));
  const gl = mats().glazing; gl.emissive.setHex(HC.glow || 0xffd9a8).multiplyScalar(0.11 * f * HC.bright * (1 + 2.5 * (HC.frost || 0)));
};
BM.halcyonZone = function (x, y, z) {
  if (y > -1 && y < ROOF - 0.2 && x > H.x0 && x < H.x1 && z > H.z0 && z < H.z1) return 'house';
  if (y > -1 && y < GA.h && x > GA.x0 && x < GA.x1 && z > GA.z0 && z < GA.z1) return 'house';
  if (y > -1 && y < 3.8 && x > 26 && x < 44 && z > -18 && z < 4) return 'house';   // the wellness wing
  if (y > -1 && y < 3.4 && x > 40 && x < 54 && z > 66 && z < 78) return 'house';   // the guest house
  return 'exterior';
};
BM.halcyonObjective = function (game) {
  const p = game.player;
  if (p.z > 100) return 'Halcyon House. Walk up to the gates.';
  return 'Explore. Tab: the lighting panel · 1–0: the grounds · G: the gates · H: every key.';
};

/* the gate: G opens or closes it; it also opens by itself as you walk up, and closes behind you */
BM.halcyonGate = function (game) {
  const G0 = game.halcyon.gate;
  G0.held = G0.target ? 'closed' : 'open'; G0.target = G0.target ? 0 : 1;
  game.audio.clunk && game.audio.clunk(0.4);
  game.ui.say(G0.target ? 'The gate slides open on its motor, its light strip running ahead of it.' : 'The gate slides shut. (It will stay shut until you open it again.)', 4);
};
BM.halcyonDoors = function (game) {
  const HC = game.halcyon; HC.doorsHeld = !HC.doorsHeld;
  BM.halcyonSay(game, HC.doorsHeld ? 'Holding the doors open.' : 'Doors back on automatic.', 3);
};

BM.updateHalcyon = function (game, dt) {
  const HC = game.halcyon, p = game.player; if (!HC) return;
  HC.t += dt;
  // the gate: walk up to it and it opens; walk away and it closes (unless you have told it otherwise with G)
  const G0 = HC.gate, near = Math.abs(p.x) < 9 && Math.abs(p.z - 100) < 7;
  if (G0.held === null) G0.target = near ? 1 : 0;
  else if (G0.held === 'open' && !near && Math.abs(p.z - 100) > 30) { /* stays open */ }
  const was = G0.t;
  G0.t += Math.sign(G0.target - G0.t) * Math.min(Math.abs(G0.target - G0.t), dt / 5.5);
  if (G0.t !== was && game.audio.ctx && Math.random() < dt * 3) game.audio.tone('sawtooth', 70, 70, 0.012 * Math.max(0, 1 - Math.hypot(p.x, p.z - 100) / 30), 0.05, 0.35);
  G0.g.position.x = -12.9 * G0.t;
  G0.wall.enabled = G0.t < 0.55;
  game.gates.open = G0.t > 0.5; game.gates.t = G0.t; game.gates.closing = G0.target === 0 && G0.t > 0;
  // the sliding doors: they open as you come up to them, at their own level
  for (const d of HC.sliders) {
    const dx = d.axis === 'x' ? p.x - d.at : p.z - d.at, dc = d.axis === 'x' ? p.z - d.c : p.x - d.c;
    // (the front door opens from outside only for a face it knows: the scanner beside it, 85-halcyon-amenities.js)
    const want = HC.doorsHeld || (Math.abs(dx) < d.w / 2 + 1.0 && Math.abs(dc) < 3.0 && Math.abs(p.y - d.y0) < 1.5 && (d.id !== 'front-door' || dc < 0 || HC.faceOK > 0)) ? 1 : 0;
    const before = d.t;
    d.t += Math.sign(want - d.t) * Math.min(Math.abs(want - d.t), dt / 0.9);
    if (before === 0 && d.t > 0 && game.audio.ctx) game.audio.burst(game.audio.white, 'bandpass', 900, 1, 0.05, 0.05, 0.5);
    const e = (1 - Math.cos(d.t * Math.PI)) / 2;
    for (const pn of d.panels) { const off = pn.s * e * (d.w / 2 - 0.05); if (d.axis === 'x') pn.g.position.x = pn.home + off; else pn.g.position.z = pn.home + off; }
    d.wall.enabled = d.t < 0.6;
  }
  // a glass house: inside, the air is as clear as outside
  const FE = BM.FOG.exterior, FH = BM.FOG.house; FH.colour.copy(FE.colour); FH.density = FE.density * 0.6;
  // the fountain's water shimmers
  if (HC.fountainWater) HC.fountainWater.position.y = 0.46 + Math.sin(HC.t * 2) * 0.004;
  BM.updateHalcyonSmart(game, dt);
  BM.updateHalcyonOutside(game, dt);
  BM.updateHalcyonInside(game, dt);
  BM.updateHalcyonTech(game, dt);
  BM.updateHalcyonAmenities(game, dt);
  BM.updateHalcyonGrounds(game, dt);
  BM.updateHalcyonRooms(game, dt);
  BM.updateHalcyonDetail(game, dt);
};
})();
