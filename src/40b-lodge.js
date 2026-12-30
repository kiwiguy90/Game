/* ==========================================================================
   BLACKTHORN MANOR — 4b. THE GATE LODGE
   The gatekeeper's lodge, dressed as such lodges were. A lodge was built to
   be looked at: it told the lane what kind of house stood at the end of the
   drive, so a Gothic house had a Gothic lodge. The usual marks (from the
   surveys of surviving lodges; see the README's sources): a steep slated
   roof, fretted bargeboards and finials on the gables, a tall chimney, an
   open gabled porch on timber posts, stone dressings in the big house's own
   stone. Inside it was two rooms, and somebody lived in them: a table laid
   for tea under the window, a kettle on the stove, an iron bed at the back.

   The shell (walls, door, windows) is built in 40-grounds; this dresses it.
   The furniture and tools are real ones (assets/models).
   ========================================================================== */
(function () {
'use strict';
const BM = window.BM;
const G = BM.G;

const turn = (m, rx, ry, rz) => { m.rotation.set(rx || 0, ry || 0, rz || 0, 'YXZ'); m.updateMatrix(); return m; };
const real = (B, id, x, y, z, k, ry) => {
  if (!BM.hasModel || !BM.hasModel(id)) return null;
  const m = B.mesh(BM.modelGeo(id), BM.modelMat(id), x, y, z, k, k, k, ry || 0); m.userData.model = id; return m;
};
/* Small things a long way from the house go in with the outlying buildings ('estate': not drawn from indoors, 70-game). */
const outlying = (B, build) => { const zone = B.zone; B.zone = 'estate'; try { return build(); } finally { B.zone = zone; } };
BM.outlying = outlying;
BM.realPiece = real;

/* The outside. L: the lodge's plan, { x0, x1, z0, z1, h } along its walls' middle lines. */
BM.lodgeOutside = function (B, game, L) {
  const P = B.phys, room = B.room;
  const xm = (L.x0 + L.x1) / 2, zm = (L.z0 + L.z1) / 2, T = 0.2;
  const S = L.z1 + T, N = L.z0 - T, E = L.x1 + T, W = L.x0 - T;     // the walls' outer faces: lane, garden, drive, back

  /* ---- the roof: steep and slated, a clay ridge with a crest along it ---- */
  const tan = 0.8, ang = Math.atan(tan), cos = Math.cos(ang), sin = Math.sin(ang);
  const plate = L.h + 0.2, half = S - zm, ridge = plate + half * tan, over = 0.45, verge = 0.5, run = half + over, len = run / cos;
  const slopeY = d => ridge - d * tan;                                // how high the roof is, d metres out from the ridge
  for (const s of [-1, 1]) turn(B.box('roof', xm, slopeY(run / 2) + 0.05, zm + s * run / 2, E - W + 2 * verge, 0.16, len), s * ang);
  B.box('terracotta', xm, ridge + 0.15, zm, E - W + 2 * verge, 0.14, 0.26);
  for (let x = W - verge + 0.24; x < E + verge - 0.1; x += 0.43) B.mesh(G.pyramid, 'terracotta', x, ridge + 0.29, zm, 0.13, 0.15, 0.13);
  // the gables, in the wall's own brick
  const gh = ridge - plate - 0.06;
  for (const x of [L.x0, L.x1]) B.mesh(G.wedge, 'brick', x, plate, zm, 2 * T, gh, 2 * gh / tan);
  // bargeboards under the roof's edge at each gable, cut to a row of drops; a finial post at the point, a collar across
  for (const x of [W - verge + 0.02, E + verge - 0.02]) {
    for (const s of [-1, 1]) {
      turn(B.box('white', x, slopeY(run / 2) - 0.1, zm + s * run / 2, 0.05, 0.28, len + 0.06), s * ang);
      for (let u = 0.32; u < len - 0.1; u += 0.34) {
        turn(B.mesh(G.pyramid, 'white', x, ridge - u * sin - 0.1 - 0.2 * cos, zm + s * (u * cos - 0.2 * sin), 0.05, 0.13, 0.15), s * ang + Math.PI);
      }
    }
    B.box('white', x, ridge - 0.05, zm, 0.09, 1.3, 0.09);
    B.mesh(G.pyramid, 'white', x, ridge + 0.73, zm, 0.16, 0.26, 0.16);
    turn(B.mesh(G.pyramid, 'white', x, ridge - 0.79, zm, 0.14, 0.18, 0.14), Math.PI);
    B.box('white', x, ridge - 0.72, zm, 0.05, 0.1, 1.62);
  }
  // the fascia along each eave
  for (const s of [-1, 1]) B.box('white', xm, slopeY(run) + 0.02, zm + s * (run - 0.02), E - W + 2 * verge - 0.1, 0.16, 0.035);

  /* ---- the chimney: a tall brick stack over the stove, a stone cap, two clay pots ---- */
  { const cx = -13.3, cz = 81.2;
    const top = ridge + 1.7;                                           // (well clear of the ridge, so that it draws: and so that it shows from the lane)
    B.boxE('brick', cx - 0.36, cx + 0.36, slopeY(zm - cz) - 0.35, top, cz - 0.36, cz + 0.36);
    B.boxE('gothicTrim', cx - 0.4, cx + 0.4, top - 0.5, top - 0.4, cz - 0.4, cz + 0.4);
    B.boxE('gothicTrim', cx - 0.44, cx + 0.44, top, top + 0.14, cz - 0.44, cz + 0.44);
    for (const o of [-0.17, 0.17]) { B.mesh(G.cyl, 'terracotta', cx + o, top + 0.39, cz, 0.24, 0.5, 0.24); B.mesh(G.cyl, 'black', cx + o, top + 0.641, cz, 0.17, 0.002, 0.17); }
  }

  /* ---- stone dressings: a band under the eaves, a plinth at the foot, quoins at the corners, heads over the openings ---- */
  B.boxE('gothicTrim', W - 0.04, E + 0.04, L.h, plate, L.z1, S + 0.04); B.boxE('gothicTrim', W - 0.04, E + 0.04, L.h, plate, N - 0.04, L.z0);
  B.boxE('gothicTrim', L.x1, E + 0.04, L.h, plate, L.z0, L.z1); B.boxE('gothicTrim', W - 0.04, L.x0, L.h, plate, L.z0, L.z1);
  const pl = (x0, x1, z0, z1) => B.boxE('gothicTrim', x0, x1, 0, 0.32, z0, z1);
  pl(W - 0.05, xm - 0.62, S, S + 0.05); pl(xm + 0.62, E + 0.05, S, S + 0.05);       // (the door stands between)
  pl(W - 0.05, E + 0.05, N - 0.05, N); pl(E, E + 0.05, N, S);
  pl(W - 0.05, W, N, 80.84); pl(W - 0.05, W, 86.66, S);                              // (the back room is built on between)
  for (const [qx, qz, ex, ez] of [[E, S, 1, 1], [E, N, 1, -1], [W, S, -1, 1], [W, N, -1, -1]]) {
    let i = 0;
    for (let y = 0.32; y < L.h - 0.25; y += 0.3, i++) {
      const a = i % 2 ? 0.52 : 0.27, b = i % 2 ? 0.27 : 0.52, xa = qx + ex * 0.03, xb = qx - ex * a, za = qz + ez * 0.03, zb = qz - ez * b;   // long on one face, then on the other
      B.boxE('gothicTrim', Math.min(xa, xb), Math.max(xa, xb), y + 0.01, y + 0.29, Math.min(za, zb), Math.max(za, zb));
    }
  }
  // a square stone head over each opening, with a drop at either end, as over the big house's windows
  const head = (x, y, plane, w, out) => {
    const z0 = Math.min(plane, plane + out * 0.05), z1 = Math.max(plane, plane + out * 0.05);
    B.boxE('gothicTrim', x - w / 2 - 0.2, x + w / 2 + 0.2, y, y + 0.2, z0, z1);
    for (const e of [-1, 1]) B.boxE('gothicTrim', x + e * (w / 2 + 0.2) - 0.06, x + e * (w / 2 + 0.2) + 0.06, y - 0.2, y, z0, z1);
  };
  head(-12.4, 2.3, S, 1.0, 1); head(xm, 2.3, S, 1.2, 1); head(xm, 2.3, N, 1.2, -1);   // (the door's had hung 20 cm down across the top of its own doorway)

  /* ---- the porch: open, gabled, on two timber posts, its ridge running back into the roof ---- */
  const pw = 1.05, pz = S + 1.25, pr = 3.55;                         // half its width; where its posts stand; its ridge
  B.boxE('flag', xm - pw - 0.12, xm + pw + 0.12, 0, 0.07, S, pz + 0.22);
  for (const e of [-1, 1]) {
    const x = xm + e * pw;
    B.boxE('gothicTrim', x - 0.11, x + 0.11, 0.07, 0.3, pz - 0.11, pz + 0.11);                        // a stone pad under the post
    B.box('white', x, 1.37, pz, 0.12, 2.14, 0.12);
    P.addWall(x - 0.08, x + 0.08, pz - 0.08, pz + 0.08, 0, 2.5, { kind: 'tree', occludes: false });
    B.box('white', x, 2.5, (S + pz) / 2 + 0.03, 0.1, 0.12, pz - S + 0.06);                            // the plate, from the wall out to the post
    turn(B.box('white', xm + e * (pw - 0.24), 2.2, pz, 0.62, 0.07, 0.07), 0, 0, e * 0.9);            // a brace up to the tie beam
    turn(B.box('white', x, 2.2, pz - 0.24, 0.07, 0.07, 0.62), -0.9);                                  // and one back along the plate
    turn(B.box('white', xm + e * pw / 2, 3.0, pz, 1.46, 0.1, 0.08), 0, 0, -e * Math.atan2(1.0, pw)); // the rafter of the open gable
    turn(B.box('roof', xm + e * 0.6, pr - 0.6, (S - 0.2 + pz + 0.3) / 2, 1.7, 0.1, pz + 0.5 - S), 0, 0, -e * Math.PI / 4);
    turn(B.box('white', xm + e * 0.61, pr - 0.72, pz + 0.3, 1.74, 0.2, 0.045), 0, 0, -e * Math.PI / 4);  // its bargeboard
    for (let u = 0.3; u < 1.6; u += 0.3) turn(B.mesh(G.pyramid, 'white', xm + e * (u * 0.7071 - 0.11), pr - 0.1 - u * 0.7071 - 0.19, pz + 0.3, 0.13, 0.11, 0.045), 0, 0, Math.PI - e * Math.PI / 4);
  }
  B.box('white', xm, 2.5, pz, 2 * pw + 0.12, 0.12, 0.1);                                               // the tie beam
  B.box('white', xm, 2.99, pz, 0.09, 0.86, 0.09);                                                      // the king post
  B.box('terracotta', xm, pr + 0.07, (S - 0.2 + pz + 0.3) / 2, 0.2, 0.09, pz + 0.5 - S);
  B.box('white', xm, pr + 0.02, pz + 0.3, 0.07, 0.8, 0.07);                                            // the finial
  B.mesh(G.pyramid, 'white', xm, pr + 0.53, pz + 0.3, 0.13, 0.22, 0.13);
  B.mesh(G.post, 'iron', xm, 3.2, S + 0.75, 0.014, 0.5, 0.014);                                        // the chain the lantern hangs by
  // a flagged path from the lane to the step
  B.boxE('flag', xm - 0.65, xm + 0.65, 0, 0.03, pz + 0.22, 91.95);

  /* ---- what a keeper leaves outside his door ---- */
  B.room = 'grounds';
  outlying(B, () => {
    B.furniture('wood', -7.2, S + 0.3, 0, 1.4, 0.9, 0.5, 'settle');
    for (const [x, kind] of [[-12.4, 'gazania_clump'], [-8.5, 'periwinkle_clump']]) {
      if (!real(B, 'planter_box', x, 0, S + 0.27, 1, 0)) B.boxE('shutter', x - 0.45, x + 0.45, 0, 0.42, S + 0.07, S + 0.47);
      P.addWall(x - 0.45, x + 0.45, S + 0.06, S + 0.48, 0, 0.43, { kind: 'furniture', tag: 'planter' });
      B.boxE('soil', x - 0.39, x + 0.39, 0.3, 0.37, S + 0.12, S + 0.42);
    }
    real(B, 'rubber_boots', xm + 0.8, 0.07, S + 0.24, 1, 0.3);
    real(B, 'wooden_bucket', -6.15, 0, S + 0.34, 1, 0.5);
    { const m = real(B, 'old_spade', -13.25, 0, S + 0.21, 1, 0); if (m) turn(m, -0.17, 0.3); }
    real(B, 'watering_can', -11.62, 0, S + 0.78, 1.6, 2.2);
  });
  for (const [x, kind] of [[-12.4, 'gazania_clump'], [-8.5, 'periwinkle_clump']]) for (const o of [-0.26, 0, 0.26]) B.plant(kind, x + o, S + 0.27, 0.62, x * 3 + o * 7, { soft: true, y: 0.36 });
  // ivy on the drive gable and round the lane corner (33-plants)
  if (B.leafPanel) {
    const rnd = BM.mulberry32(8812);
    const climb = (onX, plane, a0, a1, y1, out) => {
      for (let y = 0.05; y < y1; y += 0.48) {
        // (up a gable it leans in towards the middle as it climbs, and stops short of the roof's edge: no leaf stands clear of the wall)
        const t = y / y1, w = (a1 - a0) * (1 - 0.55 * t), n = Math.max(1, Math.round(w / 0.7)), mid = (a0 + a1) / 2 + (onX ? (zm - 1.3 - (a0 + a1) / 2) * t * t : 0) + (a1 - a0) * 0.18 * t * (rnd() - 0.2);
        for (let k = 0; k < n; k++) {
          const top = t > 0.72, pw2 = top ? 0.55 + rnd() * 0.2 : 0.8 + rnd() * 0.35, ph = top ? 0.85 + rnd() * 0.3 : pw2 * (0.85 + rnd() * 0.3);
          const a = mid + (n === 1 ? 0 : ((k + 0.5) / n - 0.5) * w) + (rnd() - 0.5) * 0.2, off = plane + out * (0.05 + rnd() * 0.012), yy = Math.max(0.02, y + (rnd() - 0.5) * 0.18);
          if (onX && Math.abs(a - zm) + pw2 / 2 > (ridge - 0.45 - (yy + ph)) / tan) continue;
          if (onX) B.leafPanel(top ? 'ivy_trail' : 'ivy', off, yy, a, pw2, ph, out * Math.PI / 2, rnd() < 0.5);
          else B.leafPanel(top ? 'ivy_trail' : 'ivy', a, yy, off, pw2, ph, out > 0 ? 0 : Math.PI, rnd() < 0.5);
        }
      }
    };
    climb(true, E, N + 0.3, N + 3.4, 4.6, 1);            // up the drive gable from its garden corner
    climb(false, S, E - 1.5, E - 0.1, 2.6, 1);          // and round the corner onto the lane front
  }
  // a cottage border under the estate wall west of the lodge, and low flowers either side of the path
  B.boxE('soil', -17.6, W - 0.1, 0, 0.05, 88.25, 89.45);
  B.plantBed(-17.6, W - 0.1, 88.25, 89.45, 0.05, { back: 'z-', seed: 53, spacing: 0.8 });
  for (let z = pz + 0.6; z < 91.7; z += 0.58) for (const e of [-1, 1]) B.plant(e < 0 ? 'periwinkle_clump' : 'celandine_clump', xm + e * 0.92, z + (e > 0 ? 0.2 : 0), 0.7, z * 2.3 + e, { soft: true });
  for (const [x, z, s] of [[E - 0.25, S + 0.3, 1.0], [W + 0.3, S + 0.28, 0.9], [E + 0.25, N + 0.2, 1.1], [-13.0, N - 0.3, 1.0], [-7.4, N - 0.35, 0.9]]) B.plant('fern_clump', x, z, s, x + z, { soft: true });
  B.room = room;
  return { ridge, porch: [xm, 2.62, S + 0.75] };
};

/* The inside, once the furniture and the appliances are in (46b-furnish, 43-appliances): the things of a life there. */
BM.lodgeInside = function (B, game) {
  const zone = B.zone, level = B.levelName, room = B.room, F = 0.04;      // (the floor's top)
  B.zone = 'estate'; B.levelName = 'ground'; B.room = 'lodge';             // (small things, 80 m from the house: not drawn from indoors)
  // a table under the garden window, laid for tea; two painted chairs
  // (where the real ones are not on board, the game's own built table and chairs stand in the same places: 31-furniture)
  const table = real(B, 'round_table', -10.3, F, 81.3, 1, 0.4);
  B.furniture(table ? null : 'wood', -10.3, 81.3, 0, 0.66, 0.75, 0.66, 'lodge table');
  real(B, 'tea_set', -10.3, F + (table ? 0.748 : 0.71), 81.3, 0.78, 0.45);
  for (const [x, z, ry] of [[-11.12, 81.36, Math.PI / 2 - 0.12], [-9.5, 81.28, -Math.PI / 2 + 0.3]]) {
    const chair = real(B, 'painted_chair', x, F, z, 1, ry);
    B.furniture(chair ? null : 'wood', x, z, 0, 0.4, chair ? 0.46 : 0.9, 0.4, 'windsor chair');
  }
  real(B, 'tin_kettle', -13.14, 0.9, 81.36, 0.72, 2.0);                   // the kettle, on the stove
  real(B, 'wooden_bucket', -12.62, F, 80.62, 0.9, 1.1);                   // the coal bucket beside it
  real(B, 'sun_hat', -6.5, 1.8, 87.4, 1, 0.7);                            // his hat, on the stand by the door
  B.room = 'lodge back room';
  real(B, 'rubber_boots', -15.1, F, 81.42, 1, 0.25);
  real(B, 'alarm_clock', -14.95, 0.85, 85.84, 1, -0.5);
  real(B, 'wooden_crate', -15.9, F, 81.42, 0.85, 0.08);
  B.zone = zone; B.levelName = level; B.room = room;
};

/* The keeper's bed in the back room: an iron bedstead, a mattress, a blanket turned down. Returns false where the
   bedstead is not on board (the old camp bed is built in its place). */
BM.lodgeBed = function (B, x, z) {
  const k = 0.97, F = 0.04;
  if (!outlying(B, () => real(B, 'iron_bed', x, F, z, k, Math.PI / 2))) return false;
  B.furniture(null, x, z, 0, 2.0 * k, 0.62, 0.9 * k, 'camp bed');
  B.box('linen', x, F + 0.565, z, 1.8, 0.13, 0.8);                         // the mattress, on the springs
  B.box('fabricGreen', x + 0.36, F + 0.645, z, 1.08, 0.03, 0.84);          // a blanket…
  B.box('linen', x - 0.24, F + 0.648, z, 0.14, 0.03, 0.84);                // …the sheet turned down over it
  B.mesh(G.sphere, 'linen', x - 0.64, F + 0.68, z, 0.36, 0.13, 0.6);       // and the pillow
  return true;
};
})();
