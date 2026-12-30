/* ==========================================================================
   BLACKTHORN MANOR — 6h. THE OLD ROAD
   Blackthorn Lane: a country road nobody maintains any more, running for
   miles through pine forest. Cracked, patched tarmac with weeds in the
   seams, potholes full of rain and a centre line worn almost away. Timber
   power poles lean along the far verge, sagging wires between them, and
   the three sodium street lights hang off their arms. Past the estate the
   road runs on into the trees and the fog.
   ========================================================================== */
(function () {
'use strict';
const BM = window.BM;
const G = BM.G;

BM.buildRoad = function (B, game) {
  B.zone = 'exterior'; B.levelName = 'ground'; B.room = 'lane';
  const L = BM.LANE, limb = BM.limb;
  const rnd = BM.mulberry32(1974);
  const X0 = -184, X1 = 184, R0 = 91.9, R1 = 96.1; // the tarmac, either side of the lane's centre (z 94)
  const stats = { poles: 0, spans: 0, trees: 0, potholes: 0 };

  /* ---- the forest floor beyond the estate wall, all round ---- */
  B.boxE('forestFloor', -220, -64.4, -0.02, 0.0, -140, 170);
  B.boxE('forestFloor', 64.4, 220, -0.02, 0.0, -140, 170);
  B.boxE('forestFloor', -64.4, 64.4, -0.02, 0.0, 100.6, 170);
  B.boxE('forestFloor', -64.4, 64.4, -0.02, 0.0, -140, -54.4);
  // the verge beyond the estate, either side of the road
  for (const [a, b] of [[X0, -64], [64, X1]]) B.boxE('grass', a, b, 0, 0.02, 88.2, 100.6);

  /* ---- the road ---- */
  B.boxE('asphalt', X0, X1, 0, 0.035, R0, R1);
  // the apron from the gates, gravel gone to moss
  B.boxE('gravelOld', -3.4, 3.4, 0, 0.03, 88.2, R0 + 0.1);
  // the centre line: what is left of it
  for (let x = X0 + 2; x < X1 - 2; x += 6) {
    if (rnd() < 0.38) continue;
    const len = 1.2 + rnd() * 1.6;
    B.box('roadPaint', x + rnd() * 0.6, 0.037, 94 + (rnd() - 0.5) * 0.06, len, 0.004, 0.11, (rnd() - 0.5) * 0.02);
  }
  // crumbling edges: the verge creeping over the tarmac
  for (let x = X0; x < X1; x += 2.5 + rnd() * 3) {
    for (const edge of [R0, R1]) {
      if (rnd() < 0.45) continue;
      const w = 0.3 + rnd() * 0.6, l = 1 + rnd() * 2.5;
      BM.softPatch(B, rnd() < 0.5 ? 'soil' : 'moss', x, 0.0362, edge + (edge === R0 ? w / 2 - 0.15 : 0.15 - w / 2), l * 1.4, w * 1.7, (rnd() - 0.5) * 0.3);   // (soft patches: they had been square mats)
    }
  }
  // patches of newer tarmac, now cracked themselves
  for (let i = 0; i < 26; i++) {
    const x = X0 + rnd() * (X1 - X0);
    B.box('tarPatch', x, 0.036, 92.6 + rnd() * 2.8, 1.2 + rnd() * 2.4, 0.003, 0.8 + rnd() * 1.4, (rnd() - 0.5) * 0.4);
  }
  // potholes holding rain
  for (let i = 0; i < 46; i++) {
    const x = X0 + rnd() * (X1 - X0), z = 92.3 + rnd() * 3.4, s = 0.35 + rnd() * 0.9;
    if (Math.abs(x - BM.CAR.stopX) < 3 && z > 95) continue;
    // (a ragged patch of broken road and a round pool lying in it: both had been rectangles)
    BM.softPatch(B, 'soil', x, 0.0393, z, s * 2.0, s * 1.7, rnd() * 3);   // (over the newer tarmac and what is left of the white line)
    { const w = B.mesh(G.disc, 'water', x, 0.0398, z, s, s * 0.8, 1); w.rotation.set(-Math.PI / 2, rnd() * 3, 0, 'YXZ'); w.updateMatrix(); }
    stats.potholes++;
  }
  // weeds in the cracks and along the crown, dead leaves blown across
  for (let i = 0; i < 300; i++) {
    const x = X0 + rnd() * (X1 - X0);
    const z = rnd() < 0.35 ? 94 + (rnd() - 0.5) * 0.5 : rnd() < 0.5 ? R0 + rnd() * 0.5 : R1 - rnd() * 0.5;
    for (let k = 0; k < 15; k++) rnd();   // (the draws the old paper blades took, so everything after keeps its place)
    // a real tuft of grass, one for every four of the old ones (33-plants)
    if (i % 4 === 0) B.plant('grass_clump', x, z, 0.2 + (i % 5) * 0.035, i * 2.1, { soft: true, y: 0.02 });
  }
  // fallen leaves: drifts of them, most toward the lane's edges where the wind leaves them (31c-fittings)
  for (let i = 0; i < 260; i++) {
    const x = X0 + rnd() * (X1 - X0), z = R0 + rnd() * (R1 - R0), tone = rnd() < 0.5 ? 'leaves' : 'leaves2', s = 0.55 + rnd() * 0.7, s2 = rnd(), ry = rnd() * 3;
    if (i % 2) continue;
    const zc = (R0 + R1) / 2, hw = (R1 - R0) / 2, d = (z - zc) / hw;
    BM.softPatch(B, tone, x, 0.0402, zc + Math.sign(d) * Math.pow(Math.abs(d), 0.55) * hw, s, s * (0.75 + s2 * 0.5), ry);
  }
  // bracken and long grass on the verges
  for (let i = 0; i < 520; i++) {
    const far = rnd() < 0.6, x = X0 + rnd() * (X1 - X0);
    const z = far ? R1 + 0.2 + rnd() * 4.6 : 88.4 + rnd() * (R0 - 88.6);
    if (!far && Math.abs(x) < 64) continue; // inside the estate the verge is already dressed
    if (far && Math.abs(x - BM.CAR.stopX) < 3 && z < 98.8) continue;
    const h = 0.3 + rnd() * 0.7, kind = rnd() < 0.5 ? 'fern_clump' : rnd() < 0.6 ? 'grass_clump' : 'fern_clump';
    for (let k = 0; k < 16; k++) rnd();
    if (i % 2) continue;                                   // (one real clump stands for two of the old tufts)
    B.plant(kind, x, z, kind === 'fern_clump' ? 0.8 + h * 0.9 : 0.6 + h * 0.6, i * 1.7, { soft: true });
  }

  /* ---- the power poles along the far verge ---- */
  const poles = [];
  for (let x = L.from; x <= L.to; x += L.span) {
    const lamp = L.lampXs.indexOf(x) >= 0, broken = x === 152;
    const h = 8.6;
    // old poles lean: towards the road, away from it, along it
    const lean = lamp ? 0.012 : (rnd() - 0.4) * 0.09, along = lamp ? 0 : (rnd() - 0.5) * 0.05;
    const base = [x, 0, L.poleZ + (rnd() - 0.5) * 0.3];
    if (broken) {
      // snapped in a storm: a stump, and the rest of it down in the bracken
      limb(B, 'pole', base, [x, 2.1, base[2]], 0.14, G.cyl);
      limb(B, 'pole', [x + 0.4, 0.25, base[2] + 0.6], [x + 6.2, 0.35, base[2] + 2.8], 0.13, G.cyl);
      B.box('pole', x + 6.4, 0.4, base[2] + 2.9, 0.12, 0.12, 2.0, 1.2);
      poles.push({ x, broken: true, top: [x, 2.1, base[2]] });
      continue;
    }
    const top = [x + along * h, h, base[2] - lean * h];
    limb(B, 'pole', base, top, 0.14, G.cyl);
    B.mesh(G.cone, 'pole', top[0], h + 0.08, top[2], 0.3, 0.16, 0.3); // weathered cap
    // the crossarm, three glass insulators
    B.box('pole', top[0], h - 0.35, top[2], 0.12, 0.12, 2.1);
    limb(B, 'pole', [top[0], h - 1.1, top[2]], [top[0], h - 0.4, top[2] - 0.8], 0.03);
    limb(B, 'pole', [top[0], h - 1.1, top[2]], [top[0], h - 0.4, top[2] + 0.8], 0.03);
    const ends = [];
    for (const o of [-0.9, 0, 0.9]) {
      const y = h - 0.22 + (o === 0 ? 0.42 : 0);
      B.mesh(G.cyl, 'insulator', top[0], y - 0.06, top[2] + o, 0.09, 0.14, 0.09);
      ends.push([top[0], y, top[2] + o]);
    }
    // a rusted step bolt here and there, and the pole's number plate
    for (let k = 0; k < 5; k++) B.box('rust', x + (k % 2 ? 0.14 : -0.14), 2.6 + k * 0.9, base[2], 0.18, 0.03, 0.03);
    if (lamp) {
      // the lantern's arm reaches out over the road
      const a0 = [x, 7.2, base[2] - 0.1], a1 = [x, 6.75, L.armZ + 0.2];
      limb(B, 'iron', a0, [x, 7.0, (a0[2] + a1[2]) / 2 + 0.3], 0.05);
      limb(B, 'iron', [x, 7.0, (a0[2] + a1[2]) / 2 + 0.3], a1, 0.045);
      limb(B, 'iron', [x, 6.2, base[2] - 0.12], [x, 6.95, (a0[2] + a1[2]) / 2 + 0.4], 0.03);
      limb(B, 'iron', a1, [x, L.lampY + 0.22, L.armZ + 0.1], 0.04);
      // the feed from the lines down the pole to the lantern
      limb(B, 'wire', ends[0], [x - 0.05, 7.2, base[2] - 0.14], 0.012);
      B.box('metalDark', x, 3.0, base[2] - 0.16, 0.22, 0.34, 0.12); // the photocell box, long dead
    }
    poles.push({ x, ends, top });
    stats.poles++;
  }
  // the transformer that fed the house, and the drop across the lane to the lodge
  const feed = poles.find(p => p.x === -8);
  if (feed) {
    const t = feed.top;
    B.mesh(G.cyl, 'metalDark', t[0] + 0.32, 6.2, t[2] + 0.05, 0.62, 1.1, 0.62);
    B.mesh(G.cyl, 'metalDark', t[0] + 0.32, 6.775, t[2] + 0.05, 0.66, 0.05, 0.66);   // its lid (a flat plate standing on edge before)
    for (const o of [-0.15, 0.15]) B.mesh(G.cyl, 'insulator', t[0] + 0.32 + o, 6.88, t[2] + 0.05, 0.08, 0.16, 0.08);
    const a = [t[0] + 0.32, 6.9, t[2] + 0.05], b = [-8.2, 3.5, 88.74], n = 8;   // (to a bracket at the lodge's eaves)
    let prev = a;
    for (let i = 1; i <= n; i++) {
      const u = i / n, p = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - 1.1 * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u];
      limb(B, 'wire', prev, p, 0.014); prev = p;
    }
    B.box('iron', -8.2, 3.3, 88.7, 0.04, 0.44, 0.04); B.mesh(G.cyl, 'insulator', -8.2, 3.5, 88.74, 0.07, 0.12, 0.07);   // the bracket on the fascia, and its insulator
    B.box('metalDark', -8.2, 2.99, 88.45, 0.03, 0.03, 0.5); B.box('metalDark', -8.2, 2.83, 88.22, 0.03, 0.34, 0.03);         // the lead, back under the eaves and down the wall
    B.box('metalDark', -8.2, 2.52, 88.25, 0.26, 0.3, 0.1); // the service head on the lodge wall
  }
  // the lines, sagging between the poles
  const sag = (a, b, s, segs) => {
    let prev = a;
    for (let i = 1; i <= segs; i++) {
      const u = i / segs, p = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - s * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u];
      limb(B, 'wire', prev, p, 0.012); prev = p;
    }
  };
  for (let i = 0; i < poles.length - 1; i++) {
    const p = poles[i], q = poles[i + 1];
    if (p.broken || q.broken) {
      // the lines from the snapped pole lie slack in the verge
      const whole = p.broken ? q : p, down = p.broken ? p : q;
      for (const e of whole.ends) sag(e, [down.x + (whole.x < down.x ? -1.5 : 1.5), 0.15, down.top[2] + 1.2 + e[2] - whole.top[2]], 1.4, 8);
      continue;
    }
    for (let k = 0; k < 3; k++) sag(p.ends[k], q.ends[k], 0.75 + rnd() * 0.5 + (i === 4 && k === 2 ? 2.4 : 0), 6);
    stats.spans++;
  }

  /* ---- the forest: tall black pines, with dead trees leaning out over the road ---- */
  // (whole trees: the field draws the distant ones in their light far form, 33-plants)
  const FOREST = ['fir_a', 'fir_b', 'pine_a', 'pine_c_far', 'fir_a', 'fir_b'];
  const trunks = [];                                    // where every tree of it stands, for what grows and lies at their feet
  const pine = (x, z, s) => {
    const h = (11 + rnd() * 7) * s;
    // (the same sixteen draws as when it was four plain cones, so everything after it falls where it always did)
    const R = []; for (let i = 0; i < 16; i++) R.push(rnd());
    // a scanned fir or pine, grown to the height wanted
    const kind = FOREST[Math.floor(R[1] * FOREST.length)], top = BM.plantInfo(kind);
    if (top) B.plant(kind, x, z, h / (BM.PLANTS[kind + '_l'].bb[4] || 15), R[2] * 6.283, { soft: true });
    stats.trees++; trunks.push([x, z]);
  };
  const clearOf = (x, z) => !(z > 88.2 && z < 101.2) || (Math.abs(x) < 64 ? z > 101.2 : z > 101.6);
  // across the road, the whole length
  for (let x = X0; x < X1; x += 5.5) for (let z = 102.2; z < 140; z += 6) {
    const px = x + rnd() * 4, pz = z + rnd() * 4;
    if (rnd() < 0.12 || !clearOf(px, pz)) continue;
    pine(px, pz, 0.8 + rnd() * 0.45);
  }
  // either side of the estate, right up to its wall, and behind it
  for (const [ax, bx] of [[-150, -66], [66, 150]]) for (let x = ax; x < bx; x += 6) for (let z = -90; z < 88; z += 6.5) {
    const px = x + rnd() * 4, pz = z + rnd() * 4;
    if (rnd() < 0.15 || pz > 87.4) continue;
    pine(px, pz, 0.8 + rnd() * 0.45);
  }
  for (let x = -64; x < 64; x += 7) for (let z = -100; z < -57; z += 7) { if (rnd() < 0.2) continue; pine(x + rnd() * 4, z + rnd() * 4, 0.8 + rnd() * 0.4); }
  // along the road beyond the estate, on the near side too
  for (let x = X0; x < X1; x += 6) {
    if (Math.abs(x) < 70) continue;
    const pz = 82 + rnd() * 5;
    if (rnd() < 0.3) continue;
    pine(x + rnd() * 3, pz, 0.8 + rnd() * 0.4);
  }
  // broadleaved trees right on the verge, reaching over the road
  for (let i = 0; i < 16; i++) {
    const x = X0 + 6 + rnd() * (X1 - X0 - 12), z = 101.8 + rnd() * 1.6;
    if (Math.abs(x - BM.CAR.stopX) < 6) continue;
    BM.deadTree(B, x, z, 0.95 + rnd() * 0.5, game, 40 + i);
    trunks.push([x, z]);
  }

  /* ---- the floor of the wood, and the foot of the estate wall ----
     A wood is not trunks on a swept floor. What makes one read as real (see the README's sources): things in clusters with
     bare ground between; ferns and saplings at the feet of the trees; dead wood everywhere (fallen logs, stumps, a windfall
     hung up in its neighbours, brash); stones in groups, mossed over; low growth rather than tall grass; and all of it
     thickest at eye level and below, along the edge you actually walk past. The logs, stumps and stones are real ones
     (assets/models); the ferns and young firs are the scanned plants (33-plants). Its own dice: nothing else moves. */
  {
    const fr = BM.mulberry32(5309), put = BM.realPiece || (() => null);
    // (with the outlying buildings: not drawn from inside the house; nor from further off than you could make them out)
    const real = (...a) => { const m = BM.outlying ? BM.outlying(B, () => put(...a)) : put(...a); if (m) { m.userData.reach = 85; if (a[0] === 'dry_branches') m.userData.noShadow = true; } return m; };
    const R = (a, b) => a + fr() * (b - a), pick = a => a[Math.floor(fr() * a.length)];
    const clearOfTrunks = (x, z, d) => !trunks.some(t => Math.abs(t[0] - x) < d && Math.abs(t[1] - z) < d && Math.hypot(t[0] - x, t[1] - z) < d);
    const inWood = (x, z) => z > 101.6 || (Math.abs(x) > 66 && z < 87.6);
    const fern = (x, z, s) => { if (inWood(x, z) || z > 96.4) B.plant(fr() < 0.78 ? 'fern_clump' : 'grass_clump', x, z, s, fr() * 6.283, { soft: true }); };
    const counts = { logs: 0, stumps: 0, windfalls: 0, stones: 0, brash: 0, ferns: 0, saplings: 0 };
    // ferns at the feet of the trees along the edge of the wood: most of them have one or two, some a drift
    for (const [tx, tz] of trunks) {
      if (Math.abs(tx) > 150 || !(tz > 101 && tz < 124 || (Math.abs(tx) > 66 && tz > 78 && tz < 88))) continue;
      const n = fr() < 0.3 ? 0 : fr() < 0.6 ? 1 : fr() < 0.8 ? 2 : 4;
      for (let k = 0; k < n; k++) { const a = fr() * 6.283, d = 0.55 + fr() * (n > 2 ? 2.2 : 0.9); fern(tx + Math.cos(a) * d, tz + Math.sin(a) * d, 0.75 + fr() * 0.7); counts.ferns++; }
    }
    // the clusters: one about every nine metres along the far side of the lane, set back among the first trees; fewer on the near side beyond the estate
    const clusters = [];
    for (let x = -150; x < 150; x += 7 + fr() * 5) clusters.push([x + R(-1.5, 1.5), R(102.6, 112)]);
    for (let x = -148; x < 148; x += 15 + fr() * 9) clusters.push([x, R(113, 122)]);
    for (const sx of [-1, 1]) for (let x = 70; x < 150; x += 13 + fr() * 8) clusters.push([sx * x, R(79, 86.5)]);
    for (const [cx, cz] of clusters) {
      const kind = fr(), ry = fr() * 6.283;
      if (kind < 0.3) {            // a fallen log, ferns grown up along it, brash beside it
        const k = R(0.85, 1.35);
        if (real(B, 'fallen_log', cx, -0.06 * k, cz, k, ry)) { counts.logs++; B.phys.addWall(cx - 0.5 * k, cx + 0.5 * k, cz - 0.5 * k, cz + 0.5 * k, 0, 0.6 * k, { kind: 'tree', occludes: false, tag: 'log' }); }
        for (let i = 0; i < 4; i++) { const u = R(-1.8, 1.8) * k, o = (fr() < 0.5 ? -1 : 1) * R(0.5, 0.9); fern(cx + Math.cos(ry) * u + Math.sin(ry) * o, cz - Math.sin(ry) * u + Math.cos(ry) * o, R(0.8, 1.4)); counts.ferns++; }
        if (real(B, 'dry_branches', cx + R(-2, 2), 0, cz + R(-2, 2), R(1.1, 1.8), fr() * 6.283)) counts.brash++;
      } else if (kind < 0.58) {    // a stump, with a young fir come up beside it
        let x = cx, z = cz; for (let t = 0; t < 6 && !clearOfTrunks(x, z, 1.5); t++) { x = cx + R(-2.5, 2.5); z = cz + R(-2, 2.5); }
        const k = R(0.65, 1.15);
        if (real(B, fr() < 0.5 ? 'tree_stump_01' : 'tree_stump_02', x, -0.03, z, k, ry)) { counts.stumps++; B.phys.addWall(x - 0.35 * k, x + 0.35 * k, z - 0.35 * k, z + 0.35 * k, 0, 0.5 * k, { kind: 'tree', occludes: false, tag: 'stump' }); }
        for (let i = 0; i < 3; i++) { const a = fr() * 6.283; fern(x + Math.cos(a) * R(0.8, 1.3) * k, z + Math.sin(a) * R(0.8, 1.3) * k, R(0.7, 1.2)); counts.ferns++; }
        if (fr() < 0.6 && real(B, 'dry_branches', x + R(-1.6, 1.6), 0, z + R(-1.6, 1.6), R(1, 1.6), fr() * 6.283)) counts.brash++;
      } else if (kind < 0.82) {    // stones, in a group: one large, the others lesser, ferns in the gaps and ivy over the ground between
        const n = 2 + Math.floor(fr() * 3);
        for (let i = 0; i < n; i++) {
          const a = fr() * 6.283, d = i ? R(1.0, 2.4) : 0, k = i ? R(0.22, 0.5) : R(0.5, 0.85), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
          if (!clearOfTrunks(x, z, 0.9 + k)) continue;
          if (real(B, pick(['mossy_rock_a', 'mossy_rock_b', 'mossy_rock_c']), x, -0.12 * k, z, k, fr() * 6.283)) { counts.stones++; if (k > 0.4) B.phys.addWall(x - 0.7 * k, x + 0.7 * k, z - 0.7 * k, z + 0.7 * k, 0, 0.7 * k, { kind: 'tree', occludes: false, tag: 'stone' }); }
          if (fr() < 0.8) { fern(x + R(-1, 1) * (0.9 + k), z + R(0.6, 1.1) * (0.9 + k), R(0.8, 1.3)); counts.ferns++; }
        }
        if (B.leafCarpet) B.leafCarpet(['ivy'], cx - 1.6, cx + 1.6, cz - 1.4, cz + 1.4, 0.02, fr, 0.55, (x, z) => inWood(x, z));
      } else {                     // a windfall: a dead trunk gone over, its top caught up in its neighbours
        const k = R(1.7, 2.4), lift = R(0.35, 0.62), half = 1.52 * k;
        const m = real(B, 'dead_tree_trunk', cx, Math.sin(lift) * half - 0.12, cz, k, ry);
        if (m) { m.rotation.set(0, ry, lift, 'YXZ'); m.updateMatrix(); counts.windfalls++; }
        const fx = cx - Math.cos(ry) * Math.cos(lift) * half, fz = cz + Math.sin(ry) * Math.cos(lift) * half;      // (its foot, on the ground)
        for (let i = 0; i < 3; i++) { fern(fx + R(-1, 1), fz + R(-1, 1), R(0.8, 1.3)); counts.ferns++; }
        if (real(B, 'dry_branches', fx + R(-1.2, 1.2), 0, fz + R(-1.2, 1.2), R(1.2, 1.9), fr() * 6.283)) counts.brash++;
      }
    }
    // young firs coming up in the gaps, from knee height to twice a man's
    for (let i = 0; i < 70; i++) {
      const x = R(-150, 150), z = fr() < 0.8 ? R(102.2, 118) : R(118, 128);
      if (!clearOfTrunks(x, z, 1.6)) continue;
      const kind = pick(['fir_a', 'fir_b', 'fir_a', 'pine_a']), e = BM.PLANTS && BM.PLANTS[kind + '_l'];
      if (!e) continue;
      B.plant(kind, x, z, R(0.9, 4.2) / (e.bb[4] || 15), fr() * 6.283, { soft: true, reach: 110 }); counts.saplings++;
    }
    // The understory. Trunks alone never close a wood: you see out between them to the sky on the far side. What closes
    // it is growth at eye level, and there is always some where light gets in along a lane: evergreen bushes in clumps
    // (the laurel and rhododendron of an estate wood), young firs with their boughs still down to the ground, and at
    // the back of it all a thicket of them, so that the wood has no far side to see. Off at a distance each young
    // fir is drawn in its simple far form (33-plants), so a few hundred of them cost little.
    const young = (x, z, h) => {
      const kind = pick(['fir_a', 'fir_b', 'fir_b']), e = BM.PLANTS && BM.PLANTS[kind + '_l']; if (!e) return;
      B.plant(kind, x, z, h / (e.bb[4] || 15), fr() * 6.283, { soft: true, reach: 125 }); counts.saplings++;
      if (h > 4) B.phys.addWall(x - 0.1, x + 0.1, z - 0.1, z + 0.1, 0, 2.2, { kind: 'tree', occludes: false });
    };
    for (let i = 0; i < 120; i++) {
      const x = R(-152, 152), z = R(108, 138);
      if (clearOfTrunks(x, z, 1.7)) young(x, z, R(2.6, 8.5));
    }
    for (let x = -156; x < 156; x += 2.6 + fr() * 1.6) for (const z0 of [139.5, 143.5, 147.5]) {      // the thicket at the back
      if (fr() < 0.28) continue;
      const xx = x + R(-0.9, 0.9), zz = z0 + R(-1.5, 1.5);
      if (clearOfTrunks(xx, zz, 1.3)) young(xx, zz, R(5.5, 11));
    }
    counts.bushes = 0;
    for (let i = 0; i < 46; i++) {
      const cx = R(-150, 150), cz = fr() < 0.6 ? R(103.5, 116) : R(116, 136), n = 1 + Math.floor(fr() * 3);
      for (let k = 0; k < n; k++) {
        const x = cx + R(-2.2, 2.2), z = cz + R(-1.8, 1.8); if (!inWood(x, z) || !clearOfTrunks(x, z, 1.2)) continue;
        if (fr() < 0.62) B.plant('searsia_a', x, z, R(0.75, 1.3), fr() * 6.283, { soft: true, reach: 110 }); else B.plant('searsia_e', x, z, R(1.2, 2.0), fr() * 6.283, { soft: true, reach: 90 });
        counts.bushes++;
        if (fr() < 0.6) { fern(x + R(-1.4, 1.4), z + R(-1.4, 1.4), R(0.8, 1.3)); counts.ferns++; }
      }
    }
    // the foot of the estate wall along the lane: ferns, grasses and the small flowers of a lane's verge in drifts, and ivy over the wall
    const kept = x => (x > -18 && x < -5.2) || (x > -5.7 && x < 7.2) || Math.abs(x + 44) < 0.7;      // (the lodge and its border; the gateway; the milestone)
    let drift = 0;
    for (let x = -63.4; x < 63.4; x += 0.75 + fr() * 0.75) {
      if (fr() < 0.07) drift++;
      if (kept(x) || fr() < 0.2) continue;
      const kind = [['fern_clump', 1.0], ['celandine_clump', 0.9], ['grass_clump', 0.8], ['periwinkle_clump', 0.95], ['fern_clump', 0.85], ['grass_clump', 0.7]][drift % 6];
      B.plant(kind[0], x, 88.5 + fr() * 0.75, kind[1] * R(0.8, 1.25), fr() * 6.283, { soft: true });
      if (fr() < 0.35) B.plant(fr() < 0.5 ? 'grass_clump' : 'celandine_clump', x + R(-0.3, 0.3), 89.3 + fr() * 0.7, R(0.5, 0.8), fr() * 6.283, { soft: true });
    }
    if (B.leafPanel) for (let x = -61; x < 62; x += 5 + fr() * 8) {
      if (kept(x) || kept(x - 1.2) || kept(x + 1.2)) continue;
      const h = R(1.1, 2.2), w0 = R(1.2, 2.4);
      for (let y = 0.05; y < h; y += 0.46) {
        const t = y / h, w = w0 * (1 - 0.6 * t), n = Math.max(1, Math.round(w / 0.7));
        for (let k = 0; k < n; k++) {
          const top = t > 0.7, pw = top ? R(0.5, 0.7) : R(0.78, 1.1), ph = top ? R(0.8, 1.1) : pw * R(0.85, 1.15);
          B.leafPanel(top ? 'ivy_trail' : 'ivy', x + (n === 1 ? 0 : ((k + 0.5) / n - 0.5) * w) + R(-0.12, 0.12), Math.max(0.02, y + R(-0.1, 0.1)), 88.2 + 0.014 + fr() * 0.012, pw, Math.min(ph, 2.45 - y), 0, fr() < 0.5);
        }
      }
    }
    // The verges. Nobody mows a lane like this one: the grass stands long, thickest along the edge of the wood (where
    // bracken comes out from under the trees) and round the feet of the poles, in tussocks out towards the tarmac, and
    // with the small flowers of a hedge bank among it. Low growth is not drawn from far off (33-plants), so it costs
    // only where you are standing.
    counts.verge = 0;
    const parked = (x, z) => Math.abs(x - BM.CAR.stopX) < 3.4 && z < 99.4;          // (where the car stands, on the far verge)
    const tuft = (x, z, s, kind) => { if (parked(x, z)) return; B.plant(kind || 'grass_clump', x, z, s, fr() * 6.283, { soft: true }); counts.verge++; };
    for (let x = -72; x < 72; x += 0.55 + fr() * 0.7) tuft(x, 100.95 - Math.abs(fr() - fr()) * 1.9, R(0.75, 1.35), fr() < 0.3 ? 'fern_clump' : 'grass_clump');
    for (let i = 0; i < 90; i++) tuft(R(-70, 70), R(96.5, 100.2), R(0.45, 0.9), fr() < 0.2 ? 'celandine_clump' : 'grass_clump');
    for (const q of poles) if (Math.abs(q.x) < 84) for (let k = 0; k < 4; k++) { const a = fr() * 6.283; tuft(q.x + Math.cos(a) * R(0.2, 0.55), L.poleZ + Math.sin(a) * R(0.2, 0.55), R(0.8, 1.3)); }
    for (let i = 0; i < 60; i++) { const x = R(-63, 63); if (kept(x) || kept(x - 0.8) || kept(x + 0.8)) continue; tuft(x, R(89.7, 91.6), R(0.45, 0.85), fr() < 0.22 ? 'celandine_clump' : 'grass_clump'); }
    // a post box let into the wall by the lodge, as they were at the gates of big houses: cast iron, red once
    B.box('fabricRed', -19.2, 1.25, 88.215, 0.34, 0.56, 0.05); B.box('black', -19.2, 1.38, 88.243, 0.22, 0.035, 0.006);
    B.mesh(G.plane, BM.labelMat('POST OFFICE\nLETTERS', { w: 128, h: 64, size: 15, bg: '#7a1a14', fg: '#d8c9a0' }), -19.2, 1.2, 88.242, 0.24, 0.12, 1);
    B.box('fabricRed', -19.2, 1.55, 88.225, 0.38, 0.04, 0.07);
    stats.floor = counts;
  }

  /* ---- the depths of the wood ----
     Forty metres of trunks do not close a view: between them you would see daylight on the far side, and the wood
     would read as the belt of trees it is. A real one goes on, and what you see between the near trunks is more
     trunks and boughs, in shadow. Nobody can walk in there (the lane's verge is as far as you get), so the depths
     are painted: two long screens of dark firs standing one behind the other at the back of the trees, right round
     the estate and across the lane where it runs out of sight at either end. Two, so that the front one slides
     against the back one as you walk the lane, the way trees at different distances do. */
  {
    const fr = BM.mulberry32(8123), R = (a, b) => a + fr() * (b - a);
    const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
    const g = c.getContext('2d'), W = c.width, H = c.height;
    const fir = (u, h, half, col) => {                        // a fir's outline: tiers of boughs, drooping, narrower to the tip
      g.fillStyle = col;
      for (const off of [-W, 0, W]) {                         // (drawn again a width either side, so the picture meets itself end to end)
        const x = u + off, tiers = 9, base = H - h * 0.12;
        g.beginPath(); g.moveTo(x, H - h);
        for (let i = 1; i <= tiers; i++) { const t = i / tiers, y = H - h + (base - (H - h)) * t, w = half * (0.12 + 0.88 * t) * (0.8 + 0.4 * ((i * 7 + Math.floor(u)) % 5) / 4); g.lineTo(x + w, y + 3); g.lineTo(x + w * 0.55, y - h * 0.035); }
        g.lineTo(x, base);
        for (let i = tiers; i >= 1; i--) { const t = i / tiers, y = H - h + (base - (H - h)) * t, w = half * (0.12 + 0.88 * t) * (0.8 + 0.4 * ((i * 5 + Math.floor(u)) % 5) / 4); g.lineTo(x - w * 0.55, y - h * 0.035); g.lineTo(x - w, y + 3); }
        g.closePath(); g.fill();
        g.fillRect(x - 2, base - 2, 4, H - base + 2);         // its stem below the boughs
      }
    };
    g.clearRect(0, 0, W, H);
    for (let i = 0; i < 26; i++) fir(R(0, W), R(0.62, 1.0) * H, R(20, 34), '#070b08');                      // the furthest, all but black
    g.fillStyle = '#080c09'; g.fillRect(0, H * 0.52, W, H * 0.48);                                           // and below their tops nothing shows through
    g.fillStyle = '#1a1611'; for (let i = 0; i < 46; i++) { const x = R(0, W), w = R(2, 6); g.fillRect(x, H * R(0.42, 0.6), w, H); }   // stems in the gloom
    for (let i = 0; i < 20; i++) fir(R(0, W), R(0.5, 0.86) * H, R(22, 36), ['#0c150e', '#0e1810', '#0a120c'][i % 3]);
    for (let i = 0; i < 14; i++) fir(R(0, W), R(0.36, 0.68) * H, R(24, 40), ['#122015', '#14241a', '#101c12'][i % 3]);   // the nearest, a little light on them
    const tex = new THREE.CanvasTexture(c); tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.ClampToEdgeWrapping; tex.anisotropy = 4;
    tex.encoding = THREE.sRGBEncoding;                      // (dark paint, as dark as it is drawn: the gloom under the trees)
    const mat = BM.matte({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide }); mat.userData.treeline = true;
    // each screen is a run of upright panels over the ground from corner to corner ([x, z] ...), `tall` high; a panel is
    // one whole width of the picture (they are all the one flat shape, so the whole wood's depths are a single draw),
    // every other one turned about so that the same firs do not come round in the same order
    let panels = 0;
    const screen = (pts, tall) => {
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, az] = pts[i], [bx, bz] = pts[i + 1], len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / (tall * 4))), ry = Math.atan2(-(bz - az), bx - ax);
        for (let k = 0; k < n; k++) {
          const t = (k + 0.5) / n, m = B.mesh(G.plane, mat, ax + (bx - ax) * t, tall / 2 - 0.2, az + (bz - az) * t, (len / n) * (panels % 2 ? -1 : 1), tall, 1, ry);
          m.userData.noShadow = true; m.userData.noSun = true; m.castShadow = false; m.receiveShadow = false; m.userData.treeline = true; panels++;
        }
      }
    };
    // across the lane's far side and round its two ends; then behind the trees either side of the estate, and behind it
    screen([[-158, 79], [-194, 79], [-194, 151], [194, 151], [194, 79], [158, 79]], 13);
    screen([[-162, 75], [-199, 75], [-199, 156], [199, 156], [199, 75], [162, 75]], 16);
    screen([[-158, 79], [-158, -106], [158, -106], [158, 79]], 13);
    screen([[-163, 75], [-163, -111], [163, -111], [163, 75]], 16);
    stats.treeline = panels;
  }

  /* ---- signs ---- */
  const sign = (x, z, ry, text, o, w, h, tilt) => {
    B.mesh(G.post, 'rust', x, 1.1, z, 0.06, 2.2, 0.06);
    const m = B.mesh(G.plane, BM.labelMat(text, o), x, 1.9, z + 0.04 * Math.cos(ry), w, h, 1, ry);
    if (tilt) { m.rotation.z = tilt; m.updateMatrix(); }
  };
  sign(6.2, 100.0, Math.PI, 'BLACKTHORN LANE\nNO THROUGH ROAD', { w: 256, h: 128, bg: '#7d8a7a', fg: '#e2e0d2', border: '#e2e0d2' }, 0.9, 0.45, 0.06);
  sign(-60, 90.2, 0, 'BRIDGE OUT\n3 MILES', { w: 256, h: 128, bg: '#8a6a24', fg: '#1a1408', border: '#1a1408' }, 0.8, 0.4, -0.12);
  // the road was closed, east of the estate, years ago
  for (const z of [92.6, 95.4]) { B.box('wood', 61.5, 0.45, z, 0.08, 0.9, 0.7); }
  B.mesh(G.plane, BM.labelMat('ROAD CLOSED', { w: 256, h: 64, bg: '#a89a88', fg: '#5a1410', border: '#5a1410' }), 61.42, 0.85, 94, 3.0, 0.38, 1, -Math.PI / 2);
  B.box('wood', 61.5, 0.85, 94, 0.05, 0.4, 3.1);
  B.phys.addWall(61.4, 61.6, 92.2, 95.8, 0, 1.1, { kind: 'rail', tag: 'road closed' });
  limb(B, 'deadBark', [63.4, 0.35, 90.2], [62.6, 0.7, 99.5], 0.32, G.cyl); // and a tree came down across it
  // milepost
  B.box('stone', -44, 0.4, 89.0, 0.28, 0.8, 0.2);

  game.road = stats;
};
})();
