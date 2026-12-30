/* ==========================================================================
   BLACKTHORN MANOR — 6f. HEARTHS AND CANDLES
   None of this needs electricity. Every main room has a fireplace you can
   light (the kitchen its range, the lodge its stove), and every room has a
   candle you can light with a match and snuff again. When the storm takes
   the power, this is what you have.
   ========================================================================== */
(function () {
'use strict';
const BM = window.BM;
const G = BM.G;

BM.buildHearths = function (B, game) {
  const P = B.phys;
  game.fires = [];
  BM.MAT_EXTRA = BM.MAT_EXTRA || {};
  BM.MAT_EXTRA.fireback = [0x40382f, 'brick', 0.5, 3, { bump: 3 }];   // sooted firebrick
  BM.MAT_EXTRA.slipStone = [0x4a4d52, 'limestone', 0.6, 70];          // the dark polished slip round a fire's opening, and its hearth
  const flameMat = () => BM.Basic(0xff8a2a, { transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending });

  /* A fireplace set into a wall. pos = a point on the wall's face at floor level, n = out into the room.
     style: 'marble' (reception rooms), 'iron' (bedrooms), 'stone' (the hall). */
  const hearth = (o) => {
    const [x, y0, z] = o.pos, n = { x: o.n[0], z: o.n[1] }, ry = Math.atan2(n.x, n.z);
    const w = o.w || 2.0, h = o.h || 1.3, d = 0.5, iron = o.style === 'iron', mat = iron ? 'metalDark' : o.style === 'stone' ? 'gothicTrim' : 'marble';
    const cx = x + n.x * d / 2, cz = z + n.z * d / 2;
    const along = (len) => (n.x ? [d, len] : [len, d]);
    const [sx, sz] = along(w);
    B.solid(null, cx - sx / 2, cx + sx / 2, y0, y0 + h, cz - sz / 2, cz + sz / 2, { kind: 'furniture', tag: 'fireplace' });
    /* The chimneypiece, as one is made: two jambs and a frieze round a real opening, a pilaster on each jamb standing
       on a plinth block under a corner block, a tablet in the middle of the frieze, and a shelf on its bed mould. The
       firebox behind is sooted brick; a slip of dark stone (in a bedroom, a cast register plate) frames the opening,
       and a slab lies on the floor before it. Pieces are set out along the wall (u), up (v) and out into the room (t). */
    const ux = n.z, uz = -n.x;
    const pc = (m, u0, u1, v0, v1, t0, t1) => B.box(m, x + ux * (u0 + u1) / 2 + n.x * (t0 + t1) / 2, y0 + (v0 + v1) / 2, z + uz * (u0 + u1) / 2 + n.z * (t0 + t1) / 2, n.x ? t1 - t0 : u1 - u0, v1 - v0, n.x ? u1 - u0 : t1 - t0);
    const ow = w * 0.5, oh = h * 0.62, jw = (w - ow) / 2, T = d - 0.05;
    pc(mat, -w / 2, -ow / 2, 0, h, 0, T); pc(mat, ow / 2, w / 2, 0, h, 0, T); pc(mat, -ow / 2, ow / 2, oh, h, 0, T);
    const pw = jw * 0.6, pu = w / 2 - jw / 2;
    for (const sg of [-1, 1]) {
      pc(mat, sg * pu - pw / 2, sg * pu + pw / 2, 0.17, oh + 0.03, T, d);
      pc(mat, sg * pu - pw / 2 - 0.03, sg * pu + pw / 2 + 0.03, 0, 0.17, T, d + 0.03);
      pc(mat, sg * pu - pw / 2 - 0.025, sg * pu + pw / 2 + 0.025, oh + 0.03, h, T, d + 0.025);
    }
    pc(mat, -ow * 0.3, ow * 0.3, oh + 0.08, h - 0.07, T, d - 0.01);
    pc(mat, -w / 2 - 0.06, w / 2 + 0.06, h, h + 0.06, 0, d + 0.05);
    pc(mat, -w / 2 - 0.15, w / 2 + 0.15, h + 0.06, h + 0.12, 0, d + 0.1);
    // the firebox, and what frames it
    pc('fireback', -ow / 2, ow / 2, 0, oh, 0, 0.05);
    pc('fireback', -ow / 2, -ow / 2 + 0.04, 0, oh, 0.05, T - 0.02); pc('fireback', ow / 2 - 0.04, ow / 2, 0, oh, 0.05, T - 0.02);
    pc('fireback', -ow / 2 + 0.04, ow / 2 - 0.04, oh - 0.04, oh, 0.05, T - 0.02); pc('black', -ow / 2 + 0.04, ow / 2 - 0.04, 0, 0.015, 0.05, T - 0.02);
    const slip = iron ? 'iron' : 'slipStone', sw = iron ? 0.09 : 0.06;
    pc(slip, -ow / 2, -ow / 2 + sw, 0, oh, T - 0.02, T + 0.004); pc(slip, ow / 2 - sw, ow / 2, 0, oh, T - 0.02, T + 0.004); pc(slip, -ow / 2 + sw, ow / 2 - sw, oh - sw, oh, T - 0.02, T + 0.004);
    pc(iron ? 'slate' : 'slipStone', -w / 2 - 0.1, w / 2 + 0.1, 0, 0.025, d, d + 0.42);                              // the hearth slab
    pc('brass', -ow / 2 - 0.02, ow / 2 + 0.02, 0.025, 0.07, d + 0.36, d + 0.38);                                     // a low fender along its edge
    for (const sg of [-1, 1]) pc('brass', sg * (ow / 2 + 0.02) - 0.01, sg * (ow / 2 + 0.02) + 0.01, 0.025, 0.07, d + 0.02, d + 0.38);
    if (o.style === 'marble' && o.glass !== false) {
      // the looking-glass over it, in a real carved and gilt frame where there is one (assets/models)
      const has = BM.hasModel && BM.hasModel('frame_gilt_heavy'), gw = 1.04, gh = 0.82, my = h + 0.95;
      if (has) {
        // (the frame lies on its side: its long way along the wall)
        const kx = gh / 0.392, ky = gw / 0.5, kz = Math.min(kx, ky), t = 0.0445 * kz + 0.003;
        const fm = B.mesh(BM.modelGeo('frame_gilt_heavy'), BM.modelMat('frame_gilt_heavy'), x + ux * ky * 0.387 + n.x * t, y0 + my, z + uz * ky * 0.387 + n.z * t, kx, ky, kz, ry);
        fm.rotation.z = Math.PI / 2; fm.updateMatrix(); fm.userData.model = 'frame_gilt_heavy';
        const gt = 0.012 * kz + 0.006;
        B.mesh(G.plane, BM.mirrorGlass(), x + n.x * gt, y0 + my, z + n.z * gt, gw + 0.02, gh + 0.02, 1, ry);
      } else {
        B.box('gilt', x + n.x * 0.04, y0 + my, z + n.z * 0.04, n.x ? 0.06 : 1.5, 1.4, n.x ? 1.5 : 0.06);
        B.box(BM.mirrorGlass(), x + n.x * 0.075, y0 + my, z + n.z * 0.075, n.x ? 0.01 : 1.3, 1.2, n.x ? 1.3 : 0.01);
      }
    }
    // the grate: bars, and the logs behind them
    { const bw = ow * 0.78, gy = 0.1;                       // a fire basket: front bars between two standards with brass heads, on feet
      for (let i = -3; i <= 3; i++) pc('iron', i * bw / 6 - 0.011, i * bw / 6 + 0.011, gy, gy + 0.2, 0.36, 0.382);
      pc('iron', -bw / 2 - 0.02, bw / 2 + 0.02, gy, gy + 0.025, 0.1, 0.385); pc('iron', -bw / 2 - 0.02, bw / 2 + 0.02, gy + 0.2, gy + 0.225, 0.36, 0.385);
      for (const sg of [-1, 1]) { pc('iron', sg * (bw / 2 + 0.02) - 0.014, sg * (bw / 2 + 0.02) + 0.014, 0.015, gy + 0.34, 0.36, 0.388);
        B.mesh(G.sphere, 'brass', x + ux * sg * (bw / 2 + 0.02) + n.x * 0.374, y0 + gy + 0.37, z + uz * sg * (bw / 2 + 0.02) + n.z * 0.374, 0.06, 0.06, 0.06);
        pc('iron', sg * (bw / 2 - 0.03) - 0.012, sg * (bw / 2 - 0.03) + 0.012, 0.015, gy, 0.11, 0.135); }
      // round logs lying in it
      for (let i = 0; i < 4; i++) { const lg = B.mesh(G.cyl, 'bark', x + ux * (i % 2 ? 0.03 : -0.02) + n.x * (0.17 + (i % 3) * 0.06), y0 + gy + 0.07 + (i > 1 ? 0.085 : 0), z + uz * (i % 2 ? 0.03 : -0.02) + n.z * (0.17 + (i % 3) * 0.06), 0.1 - i * 0.008, bw * (0.86 - i * 0.07), 0.1 - i * 0.008);
        lg.rotation.set(0, ry + (i - 1.5) * 0.09, Math.PI / 2); lg.updateMatrix(); } }
    const f = { id: o.id, name: o.name, kind: 'hearth', lit: false, flames: [], pos: { x: x + n.x * 0.25, y: y0 + 0.4, z: z + n.z * 0.25 } };
    f.light = B.fixture({ id: o.id + '-fire', name: o.name, circuit: 'fire', kind: 'fire', style: 'fire', pos: [f.pos.x, f.pos.y, f.pos.z], colour: 0xff7a2a, target: o.target || 1.5, range: o.range || 9, on: false, lightType: 'flicker', noFail: true });
    for (let i = 0; i < 5; i++) {
      const fl = B.mesh(G.cone, flameMat(), x + n.x * 0.25 + (n.x ? 0 : (i - 2) * 0.17), y0 + 0.32, z + n.z * 0.25 + (n.z ? 0 : (i - 2) * 0.17), 0.25, 0.6, 0.25);
      fl.userData.dynamic = true; fl.matrixAutoUpdate = true; f.flames.push(fl);
    }
    B.interactable({ id: o.id === 'drawing' ? 'fire' : 'fire-' + o.id, label: () => f.lit ? o.name + ': burning' : 'Light the ' + o.name.toLowerCase(), pos: [x + n.x * (d + 0.12), y0 + 0.6, z + n.z * (d + 0.12)], n: o.n, act: g => g.lightHearth(f) });
    game.fires.push(f);
    return f;
  };

  /* A fire that lives inside something already built (the range, the stove): just the glow and the door. */
  const firebox = (o) => {
    const [x, y, z] = o.pos, n = { x: o.n[0], z: o.n[1] };
    const f = { id: o.id, name: o.name, kind: o.kind || 'range', lit: false, flames: [], pos: { x, y, z } };
    B.box('black', x - n.x * 0.02, y, z - n.z * 0.02, n.x ? 0.02 : 0.5, 0.36, n.x ? 0.5 : 0.02);
    f.light = B.fixture({ id: o.id + '-fire', name: o.name, circuit: 'fire', kind: 'fire', style: 'fire', pos: [x + n.x * 0.15, y, z + n.z * 0.15], colour: 0xff6a20, target: o.target || 0.9, range: 6, on: false, lightType: 'flicker', noFail: true });
    for (let i = 0; i < 3; i++) {
      const fl = B.mesh(G.cone, flameMat(), x + n.x * 0.03 + (n.x ? 0 : (i - 1) * 0.12), y - 0.08, z + n.z * 0.03 + (n.z ? 0 : (i - 1) * 0.12), 0.14, 0.3, 0.14);
      fl.userData.dynamic = true; fl.matrixAutoUpdate = true; f.flames.push(fl);
    }
    B.interactable({ id: 'fire-' + o.id, label: () => f.lit ? o.name + ': burning' : 'Light the ' + o.name.toLowerCase(), pos: [x + n.x * 0.1, y, z + n.z * 0.1], n: o.n, act: g => g.lightHearth(f) });
    game.fires.push(f);
    return f;
  };

  /* A candle in a brass stick, standing on something. pos = where the stick's foot goes. */
  const candle = (o) => {
    const [x, y, z] = o.pos; let stick = null;
    if (BM.hasModel && BM.hasModel('candlestick_brass')) {    // a real brass chamber stick with its candle (assets/models)
      stick = B.prop('candlestick_brass', x, y, z, 1.2, (x * 1.7 + z * 2.3) % 6.28, { reach: 18 });
    } else {
      B.mesh(G.cyl, 'brass', x, y + 0.004, z, 0.1, 0.008, 0.1); B.mesh(G.cyl, 'brass', x, y + 0.06, z, 0.03, 0.12, 0.03);
      B.mesh(G.cyl, 'brass', x, y + 0.13, z, 0.07, 0.03, 0.07);
      B.mesh(G.cyl, 'wax', x, y + 0.26, z, 0.028, 0.24, 0.028);
    }
    const f = { id: o.id, name: 'Candle', kind: 'candle', lit: false, flames: [], pos: { x, y: y + 0.45, z } };
    f.light = B.fixture({ id: o.id + '-flame', name: 'Candle', circuit: 'fire', kind: 'fire', style: 'none', pos: [x, y + 0.45, z], colour: 0xffb060, target: o.target || 0.55, range: 5, on: false, lightType: 'flicker', noFail: true, corona: 0.6 });
    const fl = B.mesh(G.cone, flameMat(), x, y + 0.44, z, 0.05, 0.12, 0.05);
    fl.userData.dynamic = true; fl.matrixAutoUpdate = true; f.flames.push(fl);
    if (stick) stick.userData.with = [fl];
    B.interactable({ id: o.id, label: () => f.lit ? 'Snuff the candle' : 'Light the candle', pos: [x, y + 0.3, z], n: o.n || [0, 1], reach: 1.8, approachDist: o.approach || 0.7, act: g => g.lightCandle(f) });
    game.fires.push(f);
    return f;
  };

  /* ---- the house's fireplaces ---- */
  B.zone = 'mansion'; B.levelName = 'ground';
  B.room = 'drawing';
  game.fire = hearth({ id: 'drawing', name: 'Drawing room fire', pos: [15.5, 0, 4.1], n: [0, 1], style: 'marble' });
  B.room = 'dining';
  hearth({ id: 'dining', name: 'Dining room fire', pos: [-15.5, 0, 4.1], n: [0, 1], style: 'marble', glass: false });   // (the painting of the house hangs over this one)
  B.room = 'library';
  hearth({ id: 'library', name: 'Library fire', pos: [15.5, 0, 3.9], n: [0, -1], style: 'marble', w: 1.8, glass: false });   // (one of the tall pier glasses stands over this one: 41-mansion)
  B.room = 'back sitting';
  hearth({ id: 'sitting', name: 'Sitting room fire', pos: [-14.0, 0, 3.9], n: [0, -1], style: 'iron', w: 1.4, h: 1.1 });
  B.room = 'kitchen';
  firebox({ id: 'range', name: 'Kitchen range', pos: [-13.1, 0.42, -9.6], n: [1, 0], kind: 'range', target: 1.0 });
  B.levelName = 'upper';
  B.room = 'bedroom1';
  hearth({ id: 'bedroom1', name: 'Bedroom fire', pos: [-14.0, 4.2, 4.1], n: [0, 1], style: 'iron', w: 1.3, h: 1.1 });
  B.room = 'bedroom2';
  hearth({ id: 'bedroom2', name: 'Guest room fire', pos: [14.0, 4.2, 4.1], n: [0, 1], style: 'iron', w: 1.3, h: 1.1 });
  B.room = "eleanor's sitting room";
  hearth({ id: 'eleanor', name: "Eleanor's fire", pos: [-15.5, 4.2, 3.9], n: [0, -1], style: 'iron', w: 1.3, h: 1.1 });
  B.room = 'nursery';
  hearth({ id: 'nursery', name: 'Nursery fire', pos: [9.0, 4.2, -4.1], n: [0, -1], style: 'iron', w: 1.2, h: 1.0 });

  /* ---- the lodge's stove ---- */
  B.zone = 'exterior'; B.levelName = 'ground'; B.room = 'lodge';
  // a cast-iron stove on four short legs: a plate over it for the kettle, the fire door in its east face, an ash drawer under that
  B.furniture(null, -13.3, 81.2, 0, 0.7, 0.9, 0.6, 'stove');
  for (const ex of [-1, 1]) for (const ez of [-1, 1]) B.mesh(G.post, 'iron', -13.3 + ex * 0.27, 0.06, 81.2 + ez * 0.22, 0.06, 0.12, 0.06);
  B.boxE('castIron', -13.62, -12.98, 0.12, 0.84, 80.93, 81.47); B.boxE('castIron', -13.66, -12.94, 0.84, 0.9, 80.89, 81.51);
  for (const [x, z] of [[-13.14, 81.36], [-13.46, 81.06]]) B.mesh(G.cyl, 'iron', x, 0.902, z, 0.22, 0.006, 0.22);
  B.boxE('castIron', -12.98, -12.965, 0.24, 0.68, 80.93, 81.47); B.boxE('metalDark', -12.98, -12.955, 0.13, 0.22, 80.98, 81.42); B.box('brass', -12.945, 0.175, 81.2, 0.02, 0.03, 0.08);
  B.mesh(G.cyl, 'metalDark', -13.3, 2.0, 81.2, 0.14, 2.2, 0.14); B.mesh(G.cyl, 'castIron', -13.3, 0.93, 81.2, 0.2, 0.06, 0.2);
  firebox({ id: 'stove', name: 'Lodge stove', pos: [-12.935, 0.45, 81.2], n: [1, 0], kind: 'stove', target: 0.8 });

  /* ---- a candle in every room ---- */
  const C = (id, room, pos, n, level, zone) => { B.zone = zone || 'mansion'; B.levelName = level || 'ground'; B.room = room; candle({ id, pos, n }); };
  C('candle-hall', 'hall', [5.45, 1.0, 6.0], [-1, 0]);
  B.zone = 'mansion'; B.levelName = 'ground'; B.room = 'dining';
  candle({ id: 'candle-dining', pos: [-12.42, 0.78, 7.46], n: [0, -1], approach: 0.95 });   // (clear of the epergne)
  B.zone = 'mansion'; B.levelName = 'ground'; B.room = 'drawing';
  candle({ id: 'candle-drawing', pos: [16.9, 0.8, 10.8], n: [-1, 0], approach: 1.05 });
  B.room = 'library';
  B.furniture('darkWood', 13.5, 2.6, 0, 0.5, 0.8, 0.5, 'library stand'); candle({ id: 'candle-library', pos: [13.5, 0.8, 2.6], n: [0, -1] });
  C('candle-sitting', 'back sitting', [-14.5, 1.22, 3.56], [0, -1]);                  // on the chimneypiece (the lamp has the side table)
  C('candle-kitchen', 'kitchen', [-8.95, 0.9, -8.3], [1, 0]);
  C('candle-pantry', 'pantry', [-16.0, 1.4, -4.58], [0, -1]);                       // on the third shelf, in front of the preserves
  B.zone = 'mansion'; B.levelName = 'ground'; B.room = 'bathroom';
  candle({ id: 'candle-bathroom', pos: [9.82, 1.21, -7.76], n: [-1, 0], approach: 1.0 });   // on the glass shelf over the basin, before the looking-glass
  B.zone = 'mansion'; B.levelName = 'ground'; B.room = 'service';
  B.furniture('wood', 14.5, -7.0, 0, 0.5, 0.8, 0.5, 'stand'); candle({ id: 'candle-service', pos: [14.5, 0.8, -7.0], n: [-1, 0] });
  B.room = 'corridor';
  B.furniture('wood', -5.45, -9.5, 0, 0.5, 0.8, 0.5, 'hall stand'); candle({ id: 'candle-corridor', pos: [-5.45, 0.8, -9.5], n: [1, 0] });
  B.levelName = 'upper'; B.room = 'upper corridor';
  B.furniture('darkWood', 5.0, -4.37, 4.2, 0.5, 0.8, 0.5, 'landing table'); candle({ id: 'candle-landing', pos: [4.9, 5.0, -4.37], n: [0, -1] });   // (against the lift shaft's north wall)
  C('candle-bedroom1', 'bedroom1', [-14.17, 4.95, 11.3], [0, -1], 'upper');           // beside the bedside lamp
  B.levelName = 'upper'; B.room = 'bedroom2';
  B.furniture('wood', 14.3, 11.3, 4.2, 0.5, 0.75, 0.5, 'bedside table'); candle({ id: 'candle-bedroom2', pos: [14.3, 4.95, 11.3], n: [0, -1] });
  B.levelName = 'upper'; B.room = "eleanor's sitting room";
  B.furniture('darkWood', -15.5, -0.5, 4.2, 0.4, 0.75, 0.4, 'side table'); candle({ id: 'candle-eleanor', pos: [-15.5, 4.95, -0.5], n: [1, 0] });
  B.levelName = 'upper'; B.room = 'gallery';
  B.furniture('darkWood', 13.0, 3.45, 4.2, 0.5, 0.8, 0.5, 'gallery stand'); candle({ id: 'candle-gallery', pos: [13.0, 5.0, 3.45], n: [0, -1] });   // (against the wall between two of the portraits: it had stood in the middle of the gallery, on the runner)
  B.levelName = 'upper'; B.room = "eleanor's bedroom";
  B.furniture('wood', -13.95, -11.4, 4.2, 0.4, 0.7, 0.4, 'bedside stand'); candle({ id: 'candle-eleanor-bed', pos: [-13.95, 4.9, -11.4], n: [1, 0] });
  B.levelName = 'upper'; B.room = 'nursery';
  B.furniture('wood', 12.5, -8.5, 4.2, 0.5, 0.8, 0.5, 'nursery table'); candle({ id: 'candle-nursery', pos: [12.5, 5.0, -8.5], n: [0, 1] });
  C('candle-linen', 'linen', [1.68, 5.15, -11.36], [0, 1], 'upper');                   // on the second shelf, in the place left among the sheets
  C('candle-attic', 'attic', [-12.4, 8.8, 2.15], [0, -1], 'attic');
  B.levelName = 'cellar'; B.room = 'cellar';
  B.furniture('wood', -10.0, -11.5, -3.2, 0.5, 0.8, 0.5, 'cellar stand'); candle({ id: 'candle-cellar', pos: [-10.0, -2.4, -11.5], n: [0, 1] });
  C('candle-clock', 'clock room', [2.6, 15.7, 11.2], [0, -1], 'clock');
  B.zone = 'exterior'; B.levelName = 'ground'; B.room = 'lodge';
  B.furniture('wood', -13.5, 85.0, 0, 0.5, 0.9, 0.5, 'shelf'); candle({ id: 'candle-lodge', pos: [-13.5, 0.9, 85.0], n: [1, 0] });
  B.zone = 'mansion'; B.levelName = 'ground'; B.room = 'house';
};
})();
