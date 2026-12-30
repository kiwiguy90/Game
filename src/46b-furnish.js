/* ==========================================================================
   BLACKTHORN MANOR — 6e. THE ROOMS, LIVED IN
   What a family leaves in a house it shuts up in a hurry, room by room:
   coats on the stand and letters on the salver in the hall, decanters on
   the sideboard, a tea trolley nobody cleared in front of the television,
   copper pans and the bells board in the kitchen, a dolls' house and a
   blackboard in Eleanor's room, prams and pictures face to the wall in the
   attic, jars and a mangle in the cellar; and the gatekeeper's back room,
   with his bed, and the little monitor that watched the gates.
   Small things are decoration only; anything you could walk into has a
   collision box, kept clear of doors, switches and documents.
   ========================================================================== */
(function () {
'use strict';
const BM = window.BM;
const G = BM.G;

BM.buildFurnishings = function (B, game) {
  const P = B.phys, rnd = BM.mulberry32(1866);
  const at = (room, level, zone) => { B.room = room; B.levelName = level || 'ground'; B.zone = zone || 'mansion'; };
  const F = (y) => y; // floor heights read better as numbers below

  /* ---- small props ---- */
  // (a rug named for a colouring is an oriental one, its whole design laid over it: 31g)
  const rug = (x, y, z, w, d, ry, mat) => { const way = /^(red|blue|cream)$/.test(mat) ? mat : null, m = B.box(way ? 'carpet' : mat || 'carpet', x, y + 0.012, z, w, 0.012, d, ry || 0); if (way) BM.layRug(B, x, z, w, d, y + 0.0205, way); return m; };
  const runner = (x0, x1, z0, z1, y) => B.boxE('carpet', x0, x1, y + 0.006, y + 0.018, z0, z1);
  // (a real thing where there is one, assets/models: B.prop and B.frame give null where there is none, and the built one is drawn)
  const mirror = (x, y, z, ry, w, h, plain) => {
    const s = Math.sin(ry), c = Math.cos(ry);
    if (plain) {
      // a plain looking-glass for a bathroom or a lodge: a narrow frame of painted or dark wood, mitred, the glass set back in it
      const t = 0.035;
      for (const e of [-1, 1]) { B.box(plain, x + s * 0.012 + c * e * (w / 2 + t / 2), y, z + c * 0.012 - s * e * (w / 2 + t / 2), t, h + 2 * t, 0.024, ry); B.box(plain, x + s * 0.012, y + e * (h / 2 + t / 2), z + c * 0.012, w, t, 0.024, ry); }
      B.mesh(G.plane, BM.mirrorGlass(), x + s * 0.008, y, z + c * 0.008, w, h, 1, ry);
      return;
    }
    const f = B.frame(x, y, z, ry, w, h, false);
    if (f) { B.mesh(G.plane, BM.mirrorGlass(), x + s * f.ct, y, z + c * f.ct, w + 0.02, h + 0.02, 1, ry); return; }
    B.box('gilt', x, y, z, w + 0.16, h + 0.16, 0.05, ry);
    B.box(BM.mirrorGlass(), x + s * 0.03, y, z + c * 0.03, w, h, 0.01, ry);
  };
  const wallClock = (x, y, z, ry, r) => {
    const s = Math.sin(ry), c = Math.cos(ry); r = r || 0.2;
    { const k = r / 0.15; if (B.prop('wall_clock', x + s * 0.02 * k, y - 0.16 * k, z + c * 0.02 * k, k, ry, { reach: 22, hung: true })) return; }
    const face = B.mesh(G.cyl, 'darkWood', x + s * 0.03, y, z + c * 0.03, r * 2.2, 0.06, r * 2.2); face.rotation.set(Math.PI / 2, ry, 0, 'YXZ'); face.updateMatrix();
    const dial = B.mesh(G.disc, 'paper', x + s * 0.065, y, z + c * 0.065, r * 1.8); dial.rotation.set(0, ry, 0); dial.updateMatrix();
    for (const [a, l] of [[2.1, r * 0.55], [5.4, r * 0.8]]) { const h = B.box('black', x + s * 0.07 + c * Math.sin(a) * l / 2, y + Math.cos(a) * l / 2, z + c * 0.07 - s * Math.sin(a) * l / 2, 0.012, l, 0.004, ry); h.rotation.set(0, ry, -a, 'YXZ'); h.updateMatrix(); }
  };
  const bottle = (x, y, z, mat) => { B.mesh(G.cyl, mat || 'darkGlass', x, y + 0.13, z, 0.08, 0.26, 0.08); B.mesh(G.cyl, mat || 'darkGlass', x, y + 0.3, z, 0.03, 0.09, 0.03); };
  // (a decanter: a cut-glass body turned to its shape, a neck, a stopper, the port standing dark in the bottom third of it. It had
  // been a faint ball of glass with a pink puck inside.)
  //  (glass gives back almost nothing but its glints: a pale body laid over the port turned it pink. So the body is a dark, faint
  //  veil with hard white lights on its cut faces, and the port is as dark as port is.)
  const cutGlass = new THREE.MeshPhongMaterial({ color: 0x4a565a, transparent: true, opacity: 0.2, shininess: 200, specular: 0xffffff, depthWrite: false, flatShading: true }), port = new THREE.MeshPhongMaterial({ color: 0x1a0003, shininess: 40, specular: 0x1a0808 });
  const lathe = (key, pts) => BM.statuaryGeo(key, () => { const q = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), 12); q.computeVertexNormals(); return q; });
  const decanter = (x, y, z) => {
    B.mesh(G.cyl, port, x, y + 0.034, z, 0.112, 0.056, 0.112);
    B.mesh(lathe('decanter', [[0.001, 0], [0.052, 0], [0.061, 0.012], [0.064, 0.06], [0.056, 0.1], [0.034, 0.135], [0.019, 0.16], [0.016, 0.215], [0.024, 0.228], [0.024, 0.234], [0.012, 0.236], [0.012, 0.25], [0.024, 0.262], [0.026, 0.285], [0.016, 0.305], [0.001, 0.31]]), cutGlass, x, y, z, 1);   // (body, neck and stopper in one turning)
  };
  const books = (x, y, z, n, ry) => { for (let i = 0; i < n; i++) B.box(['fabricRed', 'fabricGreen', 'leather', 'darkWood'][i % 4], x, y + 0.025 + i * 0.05, z, 0.24 - (i % 2) * 0.03, 0.045, 0.17, (ry || 0) + (rnd() - 0.5) * 0.4); };
  const VASES = [['china_vase', 0.62], ['white_vase', 0.7], ['brass_vase_tall', 0.5], ['white_jar', 0.75]];
  const vase = (x, y, z, dead, which) => {
    const [id, k] = VASES[which === undefined ? Math.abs(Math.round(x * 3 + z * 5)) % VASES.length : which];
    let top = 0.29; const real = B.prop(id, x, y, z, k, x * 2.1), stalks = [];
    if (real) top = BM.modelSize(id)[1] * k;
    else { B.mesh(G.sphere, 'porcelain', x, y + 0.1, z, 0.16, 0.22, 0.16); B.mesh(G.cyl, 'porcelain', x, y + 0.24, z, 0.08, 0.1, 0.08); }
    if (dead) for (let i = 0; i < 4; i++) stalks.push(B.mesh(G.post, 'deadStalk', x + (rnd() - 0.5) * 0.08, y + top + 0.13, z + (rnd() - 0.5) * 0.08, 0.012, 0.4, 0.012));
    if (real) real.userData.with = stalks;
  };
  const oilLamp = (x, y, z) => {
    { const m = B.prop('oil_lamp', x, y, z, 0.8, x * 1.3); if (m) { m.userData.with = [B.mesh(G.cyl, 'glass', x, y + 0.47, z, 0.05, 0.26, 0.05)]; return; } }    // (a glass chimney over its burner)
    B.mesh(G.cyl, 'brass', x, y + 0.05, z, 0.14, 0.1, 0.14); B.mesh(G.sphere, 'brass', x, y + 0.16, z, 0.16, 0.12, 0.16); B.mesh(G.cyl, 'glass', x, y + 0.33, z, 0.07, 0.24, 0.07); B.mesh(G.sphere, 'fabricCream', x, y + 0.28, z, 0.2, 0.14, 0.2);
  };
  const plate = (x, y, z, ry, r) => { const d = B.mesh(G.disc, 'porcelain', x, y, z, r || 0.24); d.rotation.set(0, ry, 0); d.updateMatrix(); B.mesh(G.ring, 'flowersPurple', x, y, z, (r || 0.24) * 0.8, (r || 0.24) * 0.8, 0.02, ry); };
  const label = (text, x, y, z, ry, w, h, o) => B.mesh(G.plane, BM.labelMat(text, Object.assign({ w: 256, h: 128, size: 22 }, o || {})), x, y, z, w, h, 1, ry);
  const coat = (x, y, z, ry, mat) => BM.coat(B, mat === 'darkWood' || !mat ? 'leather' : mat, x, y, z, ry);   // (hanging from its collar: 31f-linen)
  const doll = (x, y, z, ry, dress) => { B.box(dress || 'dollDress', x, y + 0.08, z, 0.1, 0.16, 0.07, ry); B.mesh(G.sphere, 'doll', x, y + 0.2, z, 0.08); B.mesh(G.sphere, 'darkWood', x, y + 0.23, z - 0.01, 0.085, 0.06, 0.08); };
  // (a brass cage: a tray, sixteen wires, a domed top, a perch across and the ring it hangs by. Its floor had been a flat plate standing on edge through the middle of it.)
  const birdcage = (x, y, z) => { B.mesh(G.cyl, 'brass', x, y + 0.012, z, 0.33, 0.024, 0.33); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; B.mesh(G.post, 'brass', x + Math.cos(a) * 0.15, y + 0.235, z + Math.sin(a) * 0.15, 0.006, 0.43, 0.006); }
    B.mesh(G.sphere, 'brass', x, y + 0.45, z, 0.32, 0.14, 0.32); { const p = B.mesh(G.post, 'darkWood', x, y + 0.2, z, 0.012, 0.29, 0.012); p.rotation.z = Math.PI / 2; p.updateMatrix(); } B.mesh(G.ring, 'brass', x, y + 0.56, z, 0.06, 0.06, 0.06); };
  const jars = (x0, x1, y, z) => { for (let x = x0; x < x1; x += 0.16 + rnd() * 0.06) { const h = 0.14 + rnd() * 0.12; B.mesh(G.cyl, rnd() < 0.5 ? 'glass' : 'porcelain', x, y + h / 2, z, 0.11, h, 0.11); if (rnd() < 0.6) B.mesh(G.cyl, rnd() < 0.5 ? 'flowersRed' : 'leafLitter2', x, y + h * 0.35, z, 0.09, h * 0.65, 0.09); } };
  const shelf = (x, y, z, w, d, ry) => B.box('darkWood', x, y, z, w, 0.03, d, ry || 0);
  const pram = (x, y, z, ry) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry || 0; B.root.add(g);
    B.box('carPaint', 0, 0.55, 0, 0.5, 0.32, 0.9, 0, g); B.mesh(G.sphere, 'leather', 0, 0.72, -0.28, 0.52, 0.42, 0.42, 0, g);
    for (const [wx, wz] of [[-0.27, -0.3], [0.27, -0.3], [-0.27, 0.3], [0.27, 0.3]]) { const w = B.mesh(G.ring, 'iron', wx, 0.2, wz, 0.36, 0.36, 0.36, 0, g); w.rotation.y = Math.PI / 2; w.updateMatrix(); }
    B.box('chrome', 0, 0.9, 0.55, 0.4, 0.02, 0.02, 0, g); B.box('chrome', 0, 0.75, 0.48, 0.02, 0.3, 0.02, 0, g);
  };

  /* ================= THE HALL ================= */
  at('hall');
  B.furniture('darkWood', 5.35, 11.4, 0, 0.5, 1.9, 0.5, 'coat stand');
  // (two coats on opposite hooks of it, each hanging from its collar with its back to the post, and a bowler on the top)
  BM.coat(B, 'coatLoden', 5.35 - 0.175, 1.79, 11.4, -Math.PI / 2, { len: 1.05 }); BM.coat(B, 'leather', 5.35 + 0.175, 1.79, 11.4, Math.PI / 2, { len: 0.98 }); BM.bowler(B, 5.35, 1.9, 11.4);
  BM.umbrellaStand(B, 4.6, 11.42, 'iron', Math.PI);                                                // the umbrella stand (31c-fittings), clear of the curtain's hem
  B.mesh(G.cyl, 'brass', -3.5, 0.854, 10.95, 0.3, 0.008, 0.3);                                      // the salver, lying on the table between the vase and the note, letters on it (it had stood on its edge, half in the table top)
  for (let i = 0; i < 4; i++) B.box('paper', -3.5 + (rnd() - 0.5) * 0.06, 0.8597 + i * 0.0032, 10.95 + (rnd() - 0.5) * 0.06, 0.16, 0.003, 0.11, rnd() * 0.6);
  B.box('cream', -4.3, 0.9, 11.05, 0.2, 0.09, 0.2); B.box('cream', -4.3, 0.97, 11.05, 0.18, 0.04, 0.06);   // the telephone
  rug(0, 0.024, 9.6, 2.6, 1.7, 0, 'red');   // (on the tiles: it had been laid under the floor)
  // the barometer by the door; the keys board's empty hooks
  BM.barometer(B, 5.9, 10.98, -1, 0, 1.62);   // (a banjo barometer: 31c-fittings. It had been a plank with a paper disc on it.)
  /* ================= THE STAIR HALL BEHIND THE ENTRANCE HALL ================= */
  at('corridor');
  runner(-0.45, 0.45, -9.4, -0.6, 0); runner(-5.4, -0.45, -6.95, -6.05, 0);
  // the key board and the coats by the garden door
  B.box('darkWood', -5.87, 1.5, -10.6, 0.03, 0.4, 0.5); label('KEYS', -5.85, 1.78, -10.6, Math.PI / 2, 0.18, 0.05, { w: 128, h: 40, size: 24 });
  for (let i = 0; i < 12; i++) { const kz = -10.8 + (i % 6) * 0.08, ky = 1.6 - Math.floor(i / 6) * 0.16; B.box('brass', -5.84, ky, kz, 0.03, 0.01, 0.01); if (rnd() < 0.4) B.box('brass', -5.84, ky - 0.05, kz, 0.004, 0.06, 0.015); }
  for (const x of [-3.2, -2.9]) B.box('brass', x, 1.75, -11.77, 0.02, 0.02, 0.06);   // (the hooks out of the wall they had been sunk in)
  coat(-3.2, 1.72, -11.73, 0, 'canvas');   // (a drab canvas coat for the yard, in cream it hung there like a doctor's; and on a hook and clear of the wall: it had hung between the two hooks, half of it in the plaster)
  // a tradesman's calendar by the kitchen door: the clockmaker's card, and under it the month's sheet with the days struck off to the
  // 21st, the day the house was shut. (It had been a card that said OCTOBER 1974, and that was behind the frame of the estate plan.)
  { const c = document.createElement('canvas'); c.width = 256; c.height = 512; const g = c.getContext('2d');
    g.scale(1, 512 / 384);                                                      // (drawn on a sheet 256 by 384, as it hangs)
    g.fillStyle = '#e9e0c6'; g.fillRect(0, 0, 256, 384);
    g.fillStyle = '#7d2a20'; g.fillRect(8, 8, 240, 150);
    g.fillStyle = '#efe6cc'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'bold 24px Georgia, serif'; g.fillText('PARDOE & SON', 128, 36);
    g.font = 'italic 15px Georgia, serif'; g.fillText('Electrical & Horological', 128, 60);
    g.strokeStyle = '#efe6cc'; g.lineWidth = 2.5; g.beginPath(); g.arc(128, 100, 20, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(128, 100); g.lineTo(128, 86); g.moveTo(128, 100); g.lineTo(138, 106); g.stroke();
    g.font = '13px Georgia, serif'; g.fillText('Clocks wound · Wiring · Wireless', 128, 140);
    g.fillStyle = '#1a1410'; g.font = 'bold 24px Georgia, serif'; g.fillText('OCTOBER 1974', 128, 184);
    g.fillStyle = '#7d2a20'; g.fillRect(14, 202, 228, 2);
    g.font = 'bold 14px Georgia, serif';
    'SMTWTFS'.split('').forEach((d, i) => { g.fillStyle = i ? '#1a1410' : '#a01818'; g.fillText(d, 30 + i * 32.6, 220); });
    g.font = '16px Georgia, serif'; g.strokeStyle = '#a01818'; g.lineWidth = 1.8;
    for (let d = 1; d <= 31; d++) { const k = d + 1, x = 30 + (k % 7) * 32.6, y = 246 + Math.floor(k / 7) * 28;      // (the 1st was a Tuesday)
      g.fillStyle = k % 7 ? '#1a1410' : '#a01818'; g.fillText(String(d), x, y);
      if (d <= 21) { g.beginPath(); g.moveTo(x - 9, y + 8); g.lineTo(x + 9, y - 9); g.stroke(); } }
    const ct = new THREE.CanvasTexture(c); ct.encoding = THREE.sRGBEncoding; ct.anisotropy = 4;
    const m = new THREE.MeshPhongMaterial({ map: ct, shininess: 8, specular: 0x222222 }); m.userData.unique = true;
    B.mesh(G.plane, m, -5.889, 1.72, -4.7, 0.3, 0.45, 1, Math.PI / 2);
    B.box('brass', -5.888, 1.955, -4.7, 0.008, 0.012, 0.012); }
  // a long-case barometer and an umbrella stand by the arch, a settle against the west wall
  B.furniture('darkWood', -5.55, -3.65, 0, 0.5, 0.95, 1.3, 'settle');
  BM.umbrellaStand(B, -1.9, -0.5, 'brass', Math.PI);
  B.picture(-5.88, 2.1, -8.2, Math.PI / 2, 0.8, 0.6, 'landscape', 5);
  B.picture(2.0, 2.2, -0.12, Math.PI, 0.7, 0.55, 'house', 9);

  /* ================= THE DINING ROOM ================= */
  at('dining');
  B.furniture('wood', -15.05, 8.0, 0, 0.55, 1.05, 0.55, 'dining chair');   // the carvers at each end
  B.furniture('wood', -8.95, 8.0, 0, 0.55, 1.05, 0.55, 'dining chair');
  for (const [i, z] of [[0, 7.4], [1, 8.0], [2, 8.6]]) decanter(-17.35, 0.9, z);
  B.box('brass', -17.35, 0.915, 7.0, 0.3, 0.03, 0.4); bottle(-17.3, 0.93, 6.95, 'darkGlass');
  B.furniture('darkWood', -7.25, 11.4, 0, 1.3, 0.85, 0.45, 'serving table');
  for (let i = 0; i < 4; i++) B.mesh(G.cyl, 'porcelain', -7.35, 0.86 + i * 0.015, 11.42, 0.24, 0.012, 0.24);
  // the epergne in the middle, one place laid at the head, a folded newspaper by it
  // (a silver one, turned: a domed foot, a baluster stem, a wide shallow dish with a rolled rim, and a trumpet vase
  // rising out of the middle of it for flowers nobody has put there since 1974)
  B.mesh(BM.statuaryGeo('epergne', () => { const q = new THREE.LatheGeometry([[0.001, 0], [0.11, 0], [0.115, 0.012], [0.09, 0.03], [0.045, 0.05], [0.022, 0.09], [0.03, 0.13], [0.018, 0.17], [0.022, 0.2], [0.06, 0.215], [0.15, 0.235], [0.17, 0.255], [0.172, 0.262], [0.165, 0.262], [0.14, 0.245], [0.05, 0.232], [0.02, 0.24], [0.016, 0.3], [0.03, 0.36], [0.055, 0.4], [0.06, 0.41], [0.05, 0.41], [0.02, 0.37], [0.001, 0.37]].map(p => new THREE.Vector2(p[0], p[1])), 16); q.computeVertexNormals(); return q; }),
    'chrome', -12.0, 0.78, 7.6, 1, 1, 1);
  B.mesh(G.cyl, 'porcelain', -14.1, 0.79, 8.0, 0.27, 0.012, 0.27); B.mesh(G.cyl, 'porcelain', -14.1, 0.8, 8.0, 0.2, 0.01, 0.2); B.box('linen', -14.1, 0.8, 8.25, 0.12, 0.02, 0.2);
  B.box('paper', -13.8, 0.7846, 8.35, 0.3, 0.008, 0.2, 0.3);   // (a folded paper, lying on the table: it had hung a little over it)
  B.picture(-12, 2.2, 11.78, Math.PI, 1.1, 0.75, 'landscape', 21);
  B.picture(-9.0, 2.0, 4.12, 0, 0.8, 0.6, 'stilllife', 22);
  B.box('fabricRed', -14.1, 1.8, 4.13, 0.06, 1.2, 0.02); B.box('brass', -14.1, 1.18, 4.14, 0.08, 0.1, 0.03);   // the bell pull
  rug(-12, 0, 8.0, 6.0, 3.0, 0, 'blue');

  /* ================= THE DRAWING ROOM ================= */
  at('drawing');
  B.furniture('fabricGreen', 13.3, 6.0, 0, 0.85, 0.9, 0.85, 'armchair');
  B.furniture('fabricGreen', 17.2, 6.1, 0, 0.85, 0.9, 0.85, 'armchair');
  B.furniture('darkWood', 6.45, 11.45, 0, 0.5, 1.2, 0.45, 'whatnot');
  vase(6.45, 0.37, 11.45); B.box('frame', 6.4, 0.86, 11.5, 0.12, 0.16, 0.02, 0.4); vase(6.5, 1.2, 11.4);       // (on its shelves: 31-furniture, whatnot)
  B.furniture('darkWood', 7.05, 8.6, 0, 0.5, 0.65, 0.5, 'side table'); oilLamp(7.05, 0.65, 8.6);
  // on the mantel: a clock under a glass dome and a pair of Staffordshire dogs
  if (!B.prop('mantel_clock', 15.5, 1.42, 4.46, 1.15, 0)) { B.box('darkWood', 15.5, 1.5, 4.35, 0.3, 0.16, 0.14); B.mesh(G.sphere, 'glass', 15.5, 1.63, 4.35, 0.32, 0.4, 0.2); }
  for (const x of [15.02, 15.98]) { if (B.prop('china_vase', x, 1.42, 4.46, 0.55, x)) continue; B.box('porcelain', x, 1.5, 4.35, 0.1, 0.14, 0.06); B.mesh(G.sphere, 'porcelain', x, 1.62, 4.35, 0.08); }
  books(12.4, 0.45, 8.0, 3); B.box('paper', 12.7, 0.4546, 7.85, 0.28, 0.008, 0.2, 0.2);
  B.picture(18 - 0.21, 2.3, 10.4, -Math.PI / 2, 0.7, 0.9, 'portrait', 31);

  /* ================= THE LIBRARY ================= */
  at('library');
  B.furniture('darkWood', 15.7, -3.68, 0, 3.0, 2.8, 0.4, 'bookcase');
  B.furniture('darkWood', 9.4, 0.8, 0, 2.0, 0.78, 1.1, 'library table');
  B.box('leather', 9.4, 0.785, 0.8, 1.7, 0.004, 0.85);
  oilLamp(8.7, 0.79, 0.6); books(10.0, 0.79, 1.0, 4, 0.3); decanter(9.9, 0.79, 0.45); B.mesh(G.cyl, 'glass', 10.1, 0.84, 0.35, 0.06, 0.1, 0.06);
  B.box('paper', 9.2, 0.7936, 0.95, 0.42, 0.012, 0.3, 0.1); // the ledger, open (on the leather of the table top)
  B.furniture('wood', 9.4, 1.75, 0, 0.5, 0.95, 0.5, 'chair');
  B.furniture(null, 16.0, -3.05, 0, 0.5, 0.75, 0.6, 'library steps');
  { // (three steps up to the shelves, between two stepped sides, each tread covered in green baize, and a pole to hold at the top:
    //  they had been a solid block with three boards sunk in it. Every part lies inside the footprint, low: 49zc moves them all.)
    const cx = 16.0, zb = -3.35;
    for (let i = 0; i < 3; i++) {
      const y1 = 0.25 * (i + 1), zf = -2.75 - i * 0.2;                           // this step's top, and its front
      for (const e of [-1, 1]) B.boxE('darkWood', cx + e * 0.235 - 0.015, cx + e * 0.235 + 0.015, y1 - 0.25, y1 - 0.03, zb, zf);
      B.boxE('darkWood', cx - 0.22, cx + 0.22, y1 - 0.25, y1 - 0.03, zf - 0.014, zf - 0.002);   // the riser
      B.boxE('darkWood', cx - 0.25, cx + 0.25, y1 - 0.03, y1, zf - 0.22, zf + 0.02);            // the tread, its nosing over the riser
      B.boxE('fabricGreen', cx - 0.21, cx + 0.21, y1, y1 + 0.004, zf - 0.2, zf - 0.01);
    }
    B.boxE('darkWood', cx - 0.22, cx + 0.22, 0, 0.72, zb, zb + 0.012);                                  // the back
    B.mesh(G.post, 'darkWood', cx + 0.215, 0.72, zb + 0.03, 0.035, 1.44, 0.035);
  }
  /* The library globe: a terrestrial globe of the 1850s, its paper gores gone the colour of tea, leaning at the angle
     the Earth does inside a brass meridian, in a mahogany horizon ring on a turned pillar and three feet. */
  { const gx = 14.0, gz = -1.6, gy = 1.02, tilt = 0.41;
    const pillar = BM.statuaryGeo('globe-pillar', () => { const q = new THREE.LatheGeometry([[0.001, 0], [0.11, 0], [0.12, 0.03], [0.05, 0.07], [0.035, 0.16], [0.06, 0.26], [0.065, 0.32], [0.03, 0.4], [0.028, 0.56], [0.05, 0.62], [0.03, 0.66], [0.001, 0.66]].map(p => new THREE.Vector2(p[0], p[1])), 12); q.computeVertexNormals(); return q; });
    B.mesh(pillar, 'darkWood', gx, 0.05, gz);
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; B.box('darkWood', gx + Math.sin(a) * 0.17, 0.045, gz + Math.cos(a) * 0.17, 0.06, 0.05, 0.3, a); B.mesh(G.sphere, 'darkWood', gx + Math.sin(a) * 0.31, 0.03, gz + Math.cos(a) * 0.31, 0.075, 0.06, 0.075); }
    // the cradle: four arms up from the pillar to the horizon ring
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.3, arm = B.box('darkWood', gx + Math.sin(a) * 0.15, 0.86, gz + Math.cos(a) * 0.15, 0.03, 0.36, 0.03, a); arm.rotation.set(-0.72, a, 0, 'YXZ'); arm.updateMatrix(); }
    const hoop = BM.statuaryGeo('globe-hoop', () => new THREE.TorusGeometry(0.5, 0.012, 6, 36));
    const hz = B.mesh(hoop, 'darkWood', gx, gy, gz, 0.6, 0.6, 2.4); hz.rotation.x = Math.PI / 2; hz.updateMatrix();          // the horizon ring: broad and flat
    const mer = B.mesh(hoop, 'brass', gx, gy, gz, 0.51, 0.51, 0.9); mer.rotation.set(0, 0, 0); mer.updateMatrix();            // the meridian, upright, north to south
    const ball = B.mesh(G.sphere, BM.globeMat(), gx, gy, gz, 0.47); ball.rotation.set(0, 2.2, tilt, 'ZYX'); ball.updateMatrix();
    for (const e of [-1, 1]) B.mesh(G.cyl, 'brass', gx - Math.sin(tilt) * 0.245 * e, gy + Math.cos(tilt) * 0.245 * e, gz, 0.022, 0.03, 0.022);   // the pins at the poles
  }
  P.addWall(13.8, 14.2, -1.8, -1.4, 0, 1.3, { kind: 'furniture', tag: 'globe' });

  /* ================= THE BACK SITTING ROOM ================= */
  at('back sitting');
  B.furniture('fabricCream', -13.6, -0.3, 0, 0.8, 0.85, 0.8, 'armchair');
  B.furniture('fabricRed', -11.4, -0.5, 0, 0.8, 0.85, 0.8, 'armchair');
  B.furniture('wood', -12.5, -1.65, 0, 0.6, 0.45, 0.4, 'side table');
  B.mesh(G.cyl, 'porcelain', -12.6, 0.5, -1.6, 0.12, 0.1, 0.12); B.mesh(G.cyl, 'porcelain', -12.35, 0.48, -1.7, 0.08, 0.06, 0.08);
  B.furniture('darkWood', -9.0, 2.7, 0, 0.8, 0.75, 0.45, 'tea trolley');   // a wooden one, as most were
  // (a real tea set on its tray, assets/models: the pot, the jug and the cups as they were left)
  if (!B.prop('tea_set', -9.0, 0.75, 2.7, 0.82, 0, { reach: 20 })) { B.mesh(G.sphere, 'porcelain', -9.2, 0.82, 2.7, 0.2, 0.17, 0.2); for (let i = 0; i < 3; i++) B.mesh(G.cyl, 'porcelain', -8.8 + (i - 1) * 0.12, 0.785, 2.65 + (i % 2) * 0.1, 0.08, 0.07, 0.08); }
  // the knitting, in its basket by the chair: three balls of wool, and the needles through one of them (it had been a red slab
  // on the floor with two rods stood up in it)
  if (!(B.prop && B.prop('wicker_basket', -10.6, 0, -2.9, 1.0, 0.3))) B.mesh(G.cyl, 'wicker', -10.6, 0.06, -2.9, 0.36, 0.12, 0.36);
  for (const [dx, dz, m, d] of [[-0.07, 0.03, 'fabricRed', 0.11], [0.06, -0.05, 'fabricCream', 0.1], [0.02, 0.09, 'fabricGreen', 0.09]]) B.mesh(G.sphere, m, -10.6 + dx, 0.03 + d / 2, -2.9 + dz, d, d * 0.92, d);
  for (const yaw of [0.4, 1.5]) { const pch = 0.95, n = B.mesh(G.post, 'chrome', -10.67 + 0.06 * Math.sin(pch) * Math.sin(yaw), 0.085 + 0.06 * Math.cos(pch), -2.87 + 0.06 * Math.sin(pch) * Math.cos(yaw), 0.006, 0.32, 0.006); n.rotation.set(pch, yaw, 0, 'YXZ'); n.updateMatrix(); }
  B.mesh(G.cyl, 'leafLitter', -7.3, 0.07, 3.1, 0.6, 0.14, 0.45);                                     // the cat's basket
  { const tv = label('TV TIMES', -12.42, 0.456, -1.54, 0, 0.16, 0.2, { w: 96, h: 128, size: 16, bg: '#d8402c', fg: '#fff' }); tv.rotation.set(-Math.PI / 2, 0, 0.3); tv.updateMatrix(); }   // (lying on the table by the armchair)
  B.picture(-9.0, 1.9, -3.89, 0, 0.9, 0.6, 'portrait', 41);
  wallClock(-6.11, 2.2, 0.7, -Math.PI / 2, 0.16);

  /* ================= THE KITCHEN ================= */
  at('kitchen');
  B.furniture('wood', -11.8, -8.0, 0, 0.45, 0.95, 0.45, 'kitchen chair');
  B.furniture('wood', -10.0, -9.05, 0, 0.45, 0.95, 0.45, 'kitchen chair');
  // the dresser's plates and mugs
  // (standing on the two shelves of its rack, leaning back against the boards, and the mugs on its top: they had hung in the air in
  //  front of its doors, each plate's painted rim a hand's breadth to one side of the plate)
  for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { const z = -10.55 + i * 0.38, y = 1.335 + r * 0.42;
    const p = B.mesh(G.disc, 'porcelain', -6.245, y, z, 0.24); p.rotation.set(-0.09, -Math.PI / 2, 0, 'YXZ'); p.updateMatrix();
    const k = B.mesh(G.ring, 'flowersPurple', -6.251, y, z, 0.19, 0.19, 0.02); k.rotation.set(-0.09, -Math.PI / 2, 0, 'YXZ'); k.updateMatrix(); }
  for (let i = 0; i < 5; i++) { const z = -10.2 + i * 0.4; B.mesh(G.cyl, 'porcelain', -6.52, 1.0, z, 0.08, 0.1, 0.08); B.mesh(BM.ringGeo(), 'porcelain', -6.52, 1.0, z + 0.05, 0.06, 0.06, 0.2, Math.PI / 2); }
  // copper pans on the wall above the range, largest to smallest
  for (let i = 0; i < 6; i++) { const r = 0.32 - i * 0.035, z = -11.0 + i * 0.55;
    // (real copper pans, assets/models, hung by their handles from the rail: the open side to the room)
    { const k = (0.3 - i * 0.03) / 0.19; if (B.prop('copper_pan', -13.885, 2.0 - 0.225 * k, z, k, Math.PI / 2, { tilt: Math.PI / 2, reach: 22, hung: true })) { if (!i) B.box('iron', -13.875, 2.02, -9.62, 0.02, 0.025, 3.3); continue; } }
    const p = B.mesh(G.cyl, 'brass', -13.84, 1.75, z, r, 0.07, r); p.rotation.z = Math.PI / 2; p.updateMatrix(); B.box('brass', -13.84, 1.75 + r / 2 + 0.08, z, 0.02, 0.18, 0.025); }
  B.box('iron', -13.86, 2.0, -9.6, 0.02, 0.02, 3.4);
  // the north wall: a run of base cupboards with a cream worktop, wall cupboards over, the calendar, the bread bin and the scales
  B.furniture('white', -10.6, -4.43, 0, 3.4, 0.82, 0.62, 'kitchen cabinet');   // (its own top comes to 0.88: the worktop lies on that, and what stands on the worktop stands on it)
  B.boxE('linen', -12.32, -8.88, 0.88, 0.92, -4.76, -4.1);                                                    // the worktop
  for (let i = 0; i < 4; i++) { const x = -11.9 + i * 0.86;
    B.boxE('white', x - 0.38, x + 0.38, 2.0, 2.72, -4.46, -4.1);                                             // wall cupboards
    B.boxE('linen', x - 0.36, x + 0.36, 2.02, 2.7, -4.47, -4.46); B.box('chrome', x + 0.3, 2.12, -4.48, 0.02, 0.08, 0.015); }
  B.boxE('white', -12.32, -8.88, 2.72, 2.76, -4.48, -4.1);
  B.mesh(G.cyl, 'garageGreen', -12.0, 1.06, -4.4, 0.36, 0.28, 0.3); B.box('garageGreen', -12.0, 1.21, -4.4, 0.36, 0.04, 0.3);        // the bread bin
  B.box('chrome', -11.3, 0.96, -4.38, 0.3, 0.08, 0.2); B.mesh(G.cyl, 'chrome', -11.3, 1.06, -4.38, 0.24, 0.04, 0.24); B.mesh(G.cyl, 'chrome', -11.3, 1.02, -4.38, 0.045, 0.05, 0.045);              // the scales
  if (!B.prop('copper_basin', -10.5, 0.92, -4.42, 0.9, 0.2)) B.mesh(G.sphere, 'porcelain', -10.5, 0.98, -4.42, 0.32, 0.16, 0.32);   // a mixing bowl
  for (let i = 0; i < 4; i++) B.mesh(G.cyl, ['fabricRed', 'porcelain', 'garageGreen', 'brass'][i], -9.95 + i * 0.2, 1.02, -4.33, 0.12, 0.2 - i * 0.02, 0.12);   // the canisters
  if (!B.prop('cutting_board', -9.06, 0.92, -4.42, 1.0, 1.57)) B.box('wood', -9.2, 0.94, -4.42, 0.5, 0.03, 0.34);                    // a bread board
  label('OCTOBER\n1974\n\n  1  2  3  4  5\n 6  7  8  9 10 11 12\n13 14 15 16 17 18 19\n20 21 ×× ×× ×× ×× ××', -7.4, 1.75, -4.12, Math.PI, 0.36, 0.48, { w: 192, h: 256, size: 15, bg: '#ece4cc' });
  wallClock(-13.88, 2.55, -6.4, Math.PI / 2, 0.15);
  // the plate rack on the wall: a back board, a ledge with a lip along its front, seven plates stood along it, leaning back
  B.box('wood', -13.0, 1.7, -11.785, 1.1, 0.6, 0.03); B.box('wood', -13.0, 1.6, -11.72, 1.1, 0.025, 0.11); B.box('wood', -13.0, 1.625, -11.67, 1.1, 0.03, 0.012);
  for (let i = 0; i < 7; i++) { const p = B.mesh(G.disc, 'porcelain', -13.45 + i * 0.15, 1.715, -11.725 + i * 0.002, 0.2); p.rotation.x = -0.22; p.updateMatrix(); }
  label('EGGS\nFLOUR\nCANDLES\nMATCHES', -13.3, 1.5, -4.12, Math.PI, 0.32, 0.4, { w: 160, h: 200, size: 20, bg: '#2a2a2a', fg: '#ddd' }); // the cook's slate
  B.box('black', -10.6, 0.9, -11.45, 0.4, 0.04, 0.3); B.mesh(G.cyl, 'brass', -10.7, 0.98, -11.45, 0.12, 0.14, 0.12); // the scales

  /* ================= THE PANTRY ================= */
  at('pantry');
  jars(-17.6, -14.4, 0.5, -4.42); jars(-17.6, -14.4, 1.4, -4.42);                                  // preserves on the bottom shelf and the third
  for (let i = 0; i < 5; i++) B.mesh(G.cyl, i % 2 ? 'metalDark' : 'flowersRed', -17.4 + i * 0.3, 1.85 + 0.065, -4.42, 0.09, 0.13, 0.09);   // tins on the top one
  B.furniture('wood', -17.45, -10.6, 0, 0.6, 0.85, 1.6, 'meat safe');
  // a pail and a pair of boots by the wall (real ones where the page carries them: the boots had been two black bricks, the pail a
  // plain drum standing half inside a sack)
  if (!(B.prop && B.prop('wooden_bucket', -16.1, 0, -11.45, 0.9, 1.1, { shadow: true }))) B.mesh(G.cyl, 'metalDark', -16.1, 0.18, -11.45, 0.3, 0.36, 0.3);
  if (B.prop) B.prop('rubber_boots', -15.78, 0, -11.52, 0.94, 0.18, { shadow: true });
  // sacks and crocks under the shelves, onions on a nail, a slate keeping-shelf over the meat safe
  // (sacks of hessian, slumped on their bottoms and tied at the neck: they had been smooth white balls with a lid on, and read as jars)
  //  (their weight sits low and spreads; the cloth is gathered into pleats where the string bites, and stands up in a ruff above it)
  { const SEG = 14, PROFILE = [[0.001, 0], [0.36, 0], [0.47, 0.035], [0.5, 0.13], [0.495, 0.3], [0.46, 0.5], [0.43, 0.64], [0.36, 0.75], [0.22, 0.825], [0.1, 0.86], [0.085, 0.875], [0.11, 0.895], [0.19, 0.95], [0.21, 1.0], [0.15, 0.985], [0.05, 0.93], [0.001, 0.925]];
    const sack = BM.statuaryGeo('sack', () => {
      const q = new THREE.LatheGeometry(PROFILE.map(p => new THREE.Vector2(p[0], p[1])), SEG), a = q.attributes.position, rows = PROFILE.length;
      for (let k = 0; k < a.count; k++) {
        const col = Math.floor(k / rows) % SEG, x = a.getX(k), y = a.getY(k), z = a.getZ(k), phi = col / SEG * Math.PI * 2;
        const gather = Math.max(0, Math.min(1, (y - 0.68) / 0.2));                                       // none in the body, full at the neck
        const f = 1 + (1 - gather) * (0.05 * Math.sin(2 * phi + 1.3) + 0.035 * Math.sin(3 * phi + y * 5)) + gather * 0.2 * (col % 2 ? -1 : 1);
        a.setXYZ(k, x * f, y + (y > 0.9 ? 0.025 * Math.sin(3 * phi + 0.7) : 0), z * f);
      }
      q.computeVertexNormals();
      const n = q.attributes.normal;                                                                    // (the two edges of the seam share their normals)
      for (let r = 0; r < rows; r++) { const u = r, v = SEG * rows + r, nx = n.getX(u) + n.getX(v), ny = n.getY(u) + n.getY(v), nz = n.getZ(u) + n.getZ(v), l = Math.hypot(nx, ny, nz) || 1; n.setXYZ(u, nx / l, ny / l, nz / l); n.setXYZ(v, nx / l, ny / l, nz / l); }
      return q;
    });
    [[-15.2, -11.25, 0.8, 0.5, 0.4], [-14.66, -11.28, 0.64, 0.46, 2.1], [-15.0, -10.68, 0.72, 0.5, 4.0]].forEach(([x, z, h, w, ry], i) => {
      const s = B.mesh(sack, 'hessian', x, 0, z, w, h, w * 0.92, ry); s.rotation.set((i - 1) * 0.06, ry, 0, 'YXZ'); s.updateMatrix();
      B.mesh(G.cyl, 'darkWood', x + Math.sin(ry) * (i - 1) * 0.06 * h * 0.87, h * 0.872, z + Math.cos(ry) * (i - 1) * 0.06 * h * 0.87, w * 0.215, 0.016, w * 0.2);   // the string round its neck
    }); }
  P.addWall(-15.5, -14.35, -11.55, -10.4, 0, 0.6, { kind: 'furniture', tag: 'sacks' });
  for (let i = 0; i < 4; i++) { if (i % 2 && B.prop('milk_churn', -17.5 + i * 0.42, 0, -5.05, 1.6, i * 1.3)) continue; B.mesh(G.cyl, 'porcelain', -17.5 + i * 0.42, 0.2, -5.05, 0.3, 0.4, 0.3); B.mesh(G.cyl, 'leather', -17.5 + i * 0.42, 0.42, -5.05, 0.31, 0.04, 0.31); }
  // (the slate shelf: into the corner on two iron brackets, and stopping short of the lamp, whose chimney had come up through it)
  B.boxE('marble', -17.8, -17.0, 1.1, 1.15, -11.8, -10.55);
  for (const z of [-11.5, -10.8]) { B.box('iron', -17.785, 0.98, z, 0.03, 0.24, 0.03); B.box('iron', -17.5, 1.085, z, 0.6, 0.03, 0.03); { const st = B.box('iron', -17.65, 0.985, z, 0.34, 0.02, 0.02); st.rotation.z = -0.62; st.updateMatrix(); } }
  for (let i = 0; i < 6; i++) B.mesh(G.sphere, 'leafLitter', -17.72, 1.45 - i * 0.09, -7.6 + (i % 2) * 0.05, 0.09, 0.08, 0.09);
  B.box('iron', -17.765, 1.52, -7.6, 0.07, 0.02, 0.02);   // (the hook they hang from, in the wall)
  B.box('wood', -17.739, 1.5, -5.55, 0.098, 0.3, 0.6); label('MATCHES', -17.686, 1.5, -5.55, Math.PI / 2, 0.18, 0.05, { w: 128, h: 36, size: 20 });   // (on the wall, clear of the refrigerator)

  /* ================= THE BATHROOM ================= */
  at('bathroom');
  B.furniture('porcelain', 6.47, -9.0, 0, 0.62, 0.42, 0.42, 'wc');        // the pan, its seat and lid, the high cistern and its chain (31-furniture)
  mirror(9.895, 1.62, -7.6, -Math.PI / 2, 0.5, 0.65, 'paintedWood');
  for (const y of [1.0, 0.6]) { B.box('brass', 9.85, y, -5.6, 0.05, 0.05, 0.8); for (const z of [-5.98, -5.22]) B.box('brass', 9.8875, y, z, 0.025, 0.05, 0.04); }   // a double rail, on its brackets
  BM.towel(B, 'linen', 9.85, 1.0, -5.6, 0.5, 0.5, { back: 0.42, r: 0.034, ry: -Math.PI / 2 });                                              // (a towel over the top bar: 31f-linen)
  // a marble shelf under it on two brass brackets: a bottle, a tooth mug, and room for the candle (47-hearths)
  B.box('marble', 9.82, 1.2, -7.6, 0.16, 0.02, 0.62); for (const z of [-7.84, -7.36]) B.box('brass', 9.83, 1.18, z, 0.14, 0.02, 0.02);
  bottle(9.83, 1.21, -7.4, 'glass'); B.mesh(G.cyl, 'porcelain', 9.83, 1.26, -7.57, 0.07, 0.1, 0.07); B.mesh(G.cyl, 'darkGlass', 9.83, 1.28, -7.48, 0.045, 0.14, 0.045);
  B.furniture('wood', 6.55, -11.4, 0, 0.5, 0.85, 0.5, 'chair');
  rug(8.4, 0.016, -9.0, 1.0, 0.7, 0, 'linen');   // (on the tiles, not under them)

  /* ================= THE BOOT ROOM ================= */
  at('service');
  B.furniture('wood', 11.6, -4.45, 0, 1.4, 0.45, 0.4, 'bench');
  // boots kicked off in front of it: real ones where there are any (32-models)
  if (B.prop && BM.hasModel && BM.hasModel('rubber_boots')) { B.prop('rubber_boots', 11.15, 0, -4.9, 0.92, Math.PI + 0.22, { shadow: true }); B.prop('rubber_boots', 12.0, 0, -4.93, 1, Math.PI - 0.15, { shadow: true }); }
  else for (const x of [11.1, 11.6, 12.1]) B.box('black', x, 0.1, -4.9, 0.12, 0.22, 0.3);
  for (const x of [10.9, 11.4, 12.0, 12.5]) { B.box('brass', x, 1.75, -4.13, 0.02, 0.02, 0.06); }
  coat(10.9, 1.72, -4.2, Math.PI, 'coatLoden'); coat(12.0, 1.7, -4.2, Math.PI, 'leather');
  shelf(17.78 - 0.15, 1.3, -11.0, 0.3, 0.9); for (let i = 0; i < 3; i++) oilLamp(17.65, 1.31, -11.3 + i * 0.3);
  B.furniture(null, 13.0, -11.45, 0, 2.0, 0.9, 0.6, 'boot room sink');
  { // (it was a bare block of wood. A deep stoneware trough on two brick piers, its waste away through the wall, a brass bib tap on
    //  the wall over it, and a grooved draining board on a frame beside it, under the window: soap and a scrubbing brush on that.)
    const X0 = 12.1, X1 = 13.2, Z0 = -11.74, Z1 = -11.2;
    B.boxE('porcelain', X0, X1, 0.62, 0.67, Z0, Z1);
    B.boxE('porcelain', X0, X1, 0.67, 0.9, Z1 - 0.045, Z1); B.boxE('porcelain', X0, X1, 0.67, 0.9, Z0, Z0 + 0.045);
    B.boxE('porcelain', X0, X0 + 0.045, 0.67, 0.9, Z0 + 0.045, Z1 - 0.045); B.boxE('porcelain', X1 - 0.045, X1, 0.67, 0.9, Z0 + 0.045, Z1 - 0.045);
    B.mesh(G.cyl, 'brass', 12.65, 0.673, -11.47, 0.07, 0.006, 0.07);
    B.boxE('brick', X0, X0 + 0.22, 0, 0.62, Z0, Z1 - 0.02); B.boxE('brick', X1 - 0.22, X1, 0, 0.62, Z0, Z1 - 0.02);
    B.mesh(G.post, 'metal', 12.65, 0.47, -11.47, 0.05, 0.3, 0.05);
    { const w = B.mesh(G.post, 'metal', 12.65, 0.33, -11.63, 0.05, 0.34, 0.05); w.rotation.x = Math.PI / 2; w.updateMatrix(); }
    // the tap: a plate on the wall, the body, a cross-head, the spout turned down over the trough
    { const pl = B.mesh(G.cyl, 'brass', 12.65, 1.08, -11.79, 0.08, 0.02, 0.08); pl.rotation.x = Math.PI / 2; pl.updateMatrix(); }
    { const st = B.mesh(G.post, 'brass', 12.65, 1.08, -11.72, 0.03, 0.14, 0.03); st.rotation.x = Math.PI / 2; st.updateMatrix(); }
    B.mesh(G.post, 'brass', 12.65, 1.085, -11.64, 0.05, 0.1, 0.05); B.mesh(G.post, 'brass', 12.65, 1.15, -11.64, 0.016, 0.04, 0.016);
    B.box('brass', 12.65, 1.172, -11.64, 0.1, 0.014, 0.014); B.box('brass', 12.65, 1.172, -11.64, 0.014, 0.014, 0.1);
    { const sp = B.box('brass', 12.65, 1.045, -11.585, 0.028, 0.028, 0.11); sp.rotation.x = 0.6; sp.updateMatrix(); }
    B.mesh(G.post, 'metal', 12.65, 0.99, -11.775, 0.025, 0.2, 0.025);
    // the draining board, falling a little toward the trough
    { const d = B.box('wood', 13.6, 0.885, -11.47, 0.82, 0.035, 0.54); d.rotation.z = 0.025; d.updateMatrix();
      for (let k = 0; k < 5; k++) { const gr = B.box('darkWood', 13.6, 0.904, -11.67 + k * 0.1, 0.74, 0.004, 0.014); gr.rotation.z = 0.025; gr.updateMatrix(); } }
    for (const z of [-11.7, -11.25]) B.box('wood', 13.95, 0.44, z, 0.05, 0.88, 0.05);
    B.box('wood', 13.95, 0.8, -11.475, 0.04, 0.07, 0.4); B.box('wood', 13.57, 0.8, -11.7, 0.72, 0.07, 0.03); B.box('wood', 13.57, 0.8, -11.25, 0.72, 0.07, 0.03);
    B.boxE('wood', 13.2, 13.97, 0.24, 0.265, -11.72, -11.23);                                              // a slatted shelf under it
    B.box('cream', 13.42, 0.918, -11.52, 0.09, 0.03, 0.06, 0.3);                                            // the soap
    B.box('wood', 13.72, 0.922, -11.4, 0.16, 0.026, 0.055, -0.4); B.box('linen', 13.72, 0.905, -11.4, 0.14, 0.012, 0.045, -0.4);   // and the brush
  }

  /* ================= BEDROOM 1 ================= */
  at('bedroom1', 'upper');
  B.furniture('darkWood', -6.6, 6.6, 4.2, 0.5, 0.85, 1.0, 'washstand');
  B.box('marble', -6.6, 5.06, 6.6, 0.52, 0.03, 1.02); B.mesh(G.sphere, 'porcelain', -6.6, 5.12, 6.6, 0.42, 0.1, 0.42); if (!B.prop('china_jug', -6.6, 5.075, 6.26, 0.95, 1.2)) B.mesh(G.sphere, 'porcelain', -6.6, 5.28, 6.45, 0.16, 0.3, 0.16);
  B.furniture('wood', -10.0, 6.2, 4.2, 0.5, 0.95, 0.5, 'chair');
  mirror(-9.3, 5.45, 4.13, 0, 0.6, 0.7); B.mesh(G.cyl, 'glass', -9.0, 5.02, 4.55, 0.06, 0.12, 0.06); B.box('darkWood', -9.6, 5.02, 4.55, 0.22, 0.03, 0.06);
  B.picture(-12.0, 6.2, 11.78, Math.PI, 0.5, 0.65, 'portrait', 51);
  label('THOU GOD\nSEEST ME', -17.79, 5.9, 10.5, Math.PI / 2, 0.36, 0.3, { w: 192, h: 160, size: 24, bg: '#e2d6b4', fg: '#6a1018' });
  B.mesh(G.cyl, 'porcelain', -13.4, 4.27, 9.0, 0.24, 0.14, 0.24);                                     // under the bed

  /* ================= BEDROOM 2 (the guest room) ================= */
  at('bedroom2', 'upper');
  B.furniture('darkWood', 6.6, 6.6, 4.2, 0.5, 0.85, 1.0, 'washstand');
  B.box('marble', 6.6, 5.06, 6.6, 0.52, 0.03, 1.02); B.mesh(G.sphere, 'porcelain', 6.6, 5.12, 6.6, 0.42, 0.1, 0.42); B.prop('china_jug', 6.6, 5.075, 6.26, 0.95, 2.0);
  B.furniture('wood', 10.3, 4.6, 4.2, 0.5, 0.95, 0.5, 'chair');                 // (beside the chest of drawers, its back to the wall)
  B.furniture('darkWood', 17.3, 11.0, 4.2, 0.45, 0.45, 0.6, 'luggage stand');
  if (!B.prop('suitcase', 17.3, 4.65, 11.0, 0.82, Math.PI / 2, { lay: true })) { B.box('leather', 17.3, 4.82, 11.0, 0.42, 0.24, 0.62); B.box('brass', 17.08, 4.86, 11.0, 0.02, 0.04, 0.12); }   // a suitcase, still packed
  B.picture(12.0, 6.2, 11.78, Math.PI, 0.6, 0.45, 'landscape', 61);

  /* ================= ELEANOR'S SITTING ROOM ================= */
  at("eleanor's sitting room", 'upper');
  B.furniture('wood', -9.0, -0.3, 4.2, 0.48, 0.95, 0.48, 'chair');
  B.furniture('fabricCream', -13.3, 2.0, 4.2, 0.85, 0.85, 0.85, 'armchair');
  B.mesh(G.post, 'brass', -17.3, 4.9, 1.9, 0.04, 1.4, 0.04); B.mesh(G.cyl, 'brass', -17.3, 4.22, 1.9, 0.36, 0.04, 0.36); birdcage(-17.3, 5.6, 1.9);
  P.addWall(-17.5, -17.1, 1.7, 2.1, 4.2, 6.2, { kind: 'furniture', tag: 'birdcage stand' });
  books(-9.15, 4.96, 0.72, 3, 0.4); B.box('paper', -9.3, 4.9626, 0.3, 0.3, 0.004, 0.22, -0.2); B.mesh(G.cyl, 'black', -8.9, 5.0, 0.75, 0.05, 0.07, 0.05);
  for (let i = 0; i < 5; i++) { const d = B.mesh(G.plane, BM.crayonMat(i), -16.5 + i * 0.36, 5.78 + (i % 2) * 0.18, -3.887, 0.28, 0.21, 1, 0); d.rotation.z = (rnd() - 0.5) * 0.15; d.updateMatrix(); }   // her drawings, in crayon, pinned to the wall over the day bed (31-furniture)

  /* ================= THE GALLERY ================= */
  at('gallery', 'upper');
  // a pair of leather ottomans to sit on before the pictures (scanned: an upholstered bench where the model is not packed)
  if (B.prop && BM.hasModel && BM.hasModel('ottoman')) { B.furniture(null, 11.5, 1.6, 4.2, 1.5, 0.5, 0.52, 'ottoman'); for (const s of [-1, 1]) B.prop('ottoman', 11.5 + s * 0.38, 4.2, 1.6, 0.8, s * 0.04, { shadow: true }); }
  else { B.furniture(null, 11.5, 1.6, 4.2, 1.6, 0.42, 0.5, 'ottoman'); B.box('fabricRed', 11.5, 4.51, 1.6, 1.6, 0.22, 0.5); B.box('darkWood', 11.5, 4.36, 1.6, 1.54, 0.08, 0.44); for (const ex of [-1, 1]) for (const ez of [-1, 1]) B.mesh(G.post, 'darkWood', 11.5 + ex * 0.72, 4.26, 1.6 + ez * 0.19, 0.06, 0.12, 0.06); }
  for (const x of [7.0, 16.8]) {
    B.furniture(null, x, -3.35, 4.2, 0.45, 1.1, 0.45, 'pedestal');             // a marble pedestal: a stepped foot, a square shaft, a moulded cap
    B.box('marble', x, 4.25, -3.35, 0.56, 0.1, 0.56); B.box('marble', x, 4.325, -3.35, 0.5, 0.05, 0.5); B.box('marble', x, 4.785, -3.35, 0.4, 0.87, 0.4);
    B.box('marble', x, 5.235, -3.35, 0.46, 0.03, 0.46); B.box('marble', x, 5.275, -3.35, 0.54, 0.05, 0.54);
    if (B.prop(x < 10 ? 'marble_bust' : 'lion_head', x, 5.3, -3.35, x < 10 ? 0.95 : 0.9, 0, { reach: 24 })) continue;      // a marble head, and a lion's in bronze
    B.mesh(G.sphere, 'statue', x, 5.55, -3.35, 0.26, 0.32, 0.24); B.mesh(G.cyl, 'statue', x, 5.38, -3.35, 0.36, 0.14, 0.24);
  }
  runner(7, 17, -0.45, 0.45, 4.216);   // (on the boards: it had been laid under them)

  /* ================= THE LANDING AND UPPER CORRIDORS ================= */
  at('upper corridor', 'upper');
  B.furniture('wood', -5.45, -1.2, 4.2, 0.48, 0.95, 0.48, 'chair');
  B.furniture('wood', 3.3, -0.45, 4.2, 0.48, 0.95, 0.48, 'chair');
  B.furniture('darkWood', -3.6, -0.4, 4.2, 1.1, 0.55, 0.5, 'linen chest');
  // a second longcase clock against the corridor wall, long stopped (the one that still goes is in the hall): a real one (32-models)
  if (B.prop && B.prop('grandfather_clock', -5.67, 4.2, -4.75, 1, Math.PI / 2, { shadow: true, reach: 0 })) P.addWall(-5.9, -5.45, -5.07, -4.43, 4.2, 6.39, { kind: 'furniture', tag: 'stopped clock' }).prop = true;
  vase(5.13, 5.0, -4.39, true);
  for (const x of [-3.5, 3.5]) B.picture(x, 6.0, -0.12, Math.PI, 0.55, 0.7, 'portrait', 70 + x);
  runner(-0.45, 0.45, -10.4, -0.6, 4.2);
  for (const z of [-6.2, -10.0]) B.picture(-5.88, 6.0, z, Math.PI / 2, 0.5, 0.4, 'landscape', 80 + z);
  // the housemaid's cupboard: a door in its frame on the wall, two sunk panels, a brass knob (the door had been drawn inside the wall)
  //  and a hand's breadth clear of the chest beside it)
  B.box('paintedWood', -17.775, 5.25, -4.8, 0.05, 2.0, 0.8); B.mesh(G.sphere, 'brass', -17.735, 5.2, -4.52, 0.045);
  B.box('white', -17.785, 5.25, -5.24, 0.03, 2.1, 0.08); B.box('white', -17.785, 5.25, -4.36, 0.03, 2.1, 0.08); B.box('white', -17.785, 6.3, -4.8, 0.03, 0.08, 0.96);
  for (const y of [4.85, 5.8]) B.box('white', -17.748, y, -4.8, 0.006, y < 5 ? 0.9 : 0.7, 0.56);

  /* ================= ELEANOR'S BEDROOM ================= */
  at("eleanor's bedroom", 'upper');
  B.furniture('wood', -9.6, -11.45, 4.2, 0.9, 0.7, 0.5, 'dolls house table');
  B.box('brick', -9.6, 5.15, -11.45, 0.7, 0.5, 0.4); { const r = B.mesh(G.wedge, 'slate', -9.6, 5.4, -11.45, 0.74, 0.3, 0.42); }
  for (let i = 0; i < 6; i++) B.box(i === 2 ? 'candleGlow' : 'darkGlass', -9.85 + (i % 3) * 0.25, 5.05 + Math.floor(i / 3) * 0.2, -11.24, 0.08, 0.1, 0.01);
  // the blackboard on its easel, a lesson half rubbed out
  for (const dx of [-0.3, 0.3]) { const l = B.mesh(G.post, 'wood', -7.4 + dx, 5.0, -10.0, 0.04, 1.6, 0.04); l.rotation.x = -0.15; l.updateMatrix(); }
  label('Eleanor Blackthorn\n  5  x  7  =  35\n  I must not tell', -7.4, 5.2, -9.95, 0, 0.7, 0.5, { w: 256, h: 180, size: 20, bg: '#1e2420', fg: '#cfd2c8', border: '#4a3a28' });
  P.addWall(-7.8, -7.0, -10.2, -9.8, 4.2, 5.8, { kind: 'furniture', tag: 'blackboard' });   // (clear of the door's swing)
  // the dolls' tea party: four chairs, three dolls, one place empty
  B.furniture('wood', -10.5, -8.0, 4.2, 0.6, 0.45, 0.6, 'tea party table');
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, x = -10.5 + Math.cos(a) * 0.42, z = -8.0 + Math.sin(a) * 0.42; B.box('wood', x, 4.4, z, 0.2, 0.04, 0.2); for (const [lx, lz] of [[-0.08, -0.08], [0.08, -0.08], [-0.08, 0.08], [0.08, 0.08]]) B.box('wood', x + lx, 4.29, z + lz, 0.025, 0.18, 0.025); { const bx = x + Math.cos(a) * 0.09, bz = z + Math.sin(a) * 0.09; B.box('wood', bx, 4.56, bz, Math.abs(Math.sin(a)) * 0.17 + 0.02, 0.28, Math.abs(Math.cos(a)) * 0.17 + 0.02); } if (i < 3) doll(x, 4.42, z, -a + Math.PI / 2, ['dollDress', 'fabricRed', 'flowersWhite'][i]); }
  for (let i = 0; i < 4; i++) B.mesh(G.cyl, 'porcelain', -10.5 + Math.cos(i * 1.57) * 0.18, 4.68, -8.0 + Math.sin(i * 1.57) * 0.18, 0.06, 0.04, 0.06);
  // her drawings pinned at child height along the wall, the dates rising to 1974
  for (let i = 0; i < 9; i++) { const d = B.mesh(G.plane, BM.crayonMat(i < 5 ? i + 1 : 4), -6.113, 5.0 + (i % 2) * 0.32, -11.4 + i * 0.32, 0.28, 0.21, 1, -Math.PI / 2); d.rotation.set(0, -Math.PI / 2, ((i * 7) % 5 - 2) * 0.03, 'YXZ'); d.updateMatrix(); }   // (the last of them all the same: the house, the black sky, the one window)
  // bars on the window, added later; the bolt on the outside of her door
  for (let i = 0; i < 5; i++) B.mesh(G.post, 'iron', -12.6 + i * 0.3, 6.0, -11.85, 0.03, 1.8, 0.03);   // (let into the stone of the reveal, sill to head, clear of the sash)
  for (const y of [5.55, 6.45]) B.box('iron', -12.0, y, -11.85, 1.4, 0.045, 0.012);
  B.box('iron', -5.86, 5.5, -7.25, 0.05, 0.05, 0.3); B.box('iron', -5.84, 5.5, -7.35, 0.08, 0.12, 0.04);
  label('Thou God\nseest me\nE.B. aged 9', -17.79, 5.8, -7.3, Math.PI / 2, 0.32, 0.28, { w: 192, h: 160, size: 22, bg: '#e2d6b4', fg: '#2a3a6a' });   // (on the open wall: it had hung behind the window's shutter and curtain)
  for (let i = 0; i < 6; i++) B.box('black', -6.111, 4.5 + i * 0.18, -7.24 + (i % 2) * 0.01, 0.004, 0.004, 0.11 - (i % 3) * 0.015); // a height chart: pencil marks on the wall by the door
  rug(-13.0, 4.2, -9.0, 1.4, 1.0, 0, 'red');

  /* ================= THE LINEN ROOM ================= */
  at('upper corridor', 'upper'); // the linen presses along the back of the landing
  for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { const h = 0.12 + rnd() * 0.12;      // folded sheets, a pile to each place on each shelf
    if (r === 1 && i === 4) continue;                                                              // (a place left for the candle)
    B.box(i % 3 ? 'linen' : 'dustSheet', -0.8 + i * 0.62, 4.2 + BM.shelfLevels(2.2)[r] + h / 2, -11.45, 0.5, h, 0.45); }
  B.mesh(G.cyl, 'wicker', 5.56, 4.44, -6.3, 0.58, 0.48, 0.43); B.mesh(G.cyl, 'wicker', 5.56, 4.69, -6.3, 0.62, 0.036, 0.47); B.mesh(G.cyl, 'wicker', 5.56, 4.216, -6.3, 0.6, 0.032, 0.45);   // a wicker linen basket: its foot, its rolled rim
  B.box('linen', 5.56, 4.728, -6.3, 0.46, 0.06, 0.32, 0.15);   // (against the landing's east wall)
  { const ib = B.box('wood', -3.6, 4.95, -7.0, 1.3, 0.04, 0.35, 0.0); ib.rotation.z = 0.0; ib.updateMatrix(); }
  for (const dx of [-0.4, 0.4]) { const l = B.mesh(G.post, 'wood', -3.6 + dx, 4.58, -7.0, 0.03, 0.75, 0.03); l.rotation.z = dx > 0 ? 0.25 : -0.25; l.updateMatrix(); }

  /* ================= THE NURSERY ================= */
  at('nursery', 'upper');
  B.furniture('wood', 16.8, -7.0, 4.2, 0.9, 0.55, 0.5, 'toy chest');
  B.furniture('wood', 6.3, -9.5, 4.2, 0.35, 0.9, 1.2, 'bookcase');
  for (let i = 0; i < 3; i++) doll(15.0 + i * 0.3, 4.72, -10.5, 0, ['dollDress', 'fabricCream', 'flowersPurple'][i]);   // (lying on the cot's mattress)
  B.box('wood', 16.8, 4.81, -7.0, 0.34, 0.12, 0.16); B.mesh(G.wedge, 'darkWood', 16.8, 4.87, -7.0, 0.36, 0.14, 0.17); // Noah's ark on the toy chest
  label('A was an Apple\nB was a Bear', 15.4, 5.7, -11.79, 0, 0.6, 0.4, { w: 256, h: 160, size: 22, bg: '#e8e0c8' });
  rug(12.0, 4.2, -9.4, 2.2, 1.6, 0, 'blue');

  /* ================= THE ATTIC ================= */
  at('attic', 'attic');
  pram(-8.0, 8.2, 5.2, 0.4); pram(8.5, 8.2, -4.0, -2.2);
  P.addWall(-8.4, -7.6, 4.6, 5.8, 8.2, 9.3, { kind: 'furniture', tag: 'pram' }); P.addWall(8.0, 9.0, -4.6, -3.4, 8.2, 9.3, { kind: 'furniture', tag: 'pram' });
  B.furniture(null, -12.0, -4.6, 8.2, 0.6, 0.9, 0.6, 'hat boxes');           // three round hat boxes, their lids on, one on another
  for (let i = 0; i < 3; i++) { const d = 0.55 - i * 0.08, y = 8.2 + i * 0.3, m = ['fabricCream', 'fabricRed', 'leather'][i], hx = -12.0 + [0, 0.03, -0.02][i], hz = -4.6 + [0, -0.02, 0.03][i];
    B.mesh(G.cyl, m, hx, y + 0.115, hz, d, 0.23, d); B.mesh(G.cyl, m, hx, y + 0.265, hz, d + 0.025, 0.07, d + 0.025); }
  for (let i = 0; i < 3; i++) { const c = B.mesh(G.cyl, 'carpet', -15.5, 8.33 + (i === 2 ? 0.26 : 0), -5.25 + i * 0.32 - (i === 2 ? 0.16 : 0), 0.3, 2.4, 0.3); c.rotation.z = Math.PI / 2; c.updateMatrix(); }
  P.addWall(-16.7, -14.3, -5.45, -4.45, 8.2, 8.8, { kind: 'furniture', tag: 'rolled carpets' });
  B.furniture('metalDark', 5.0, -5.4, 8.2, 1.4, 0.45, 0.7, 'tin bath');
  B.furniture('wood', 14.5, 1.8, 8.2, 1.2, 0.8, 0.65, 'broken cot');
  B.furniture('iron', 15.5, -5.0, 8.2, 1.9, 0.5, 0.9, 'servant bed');
  if (!(BM.hasModel && BM.hasModel('iron_bedstead'))) { B.box('linen', 15.5, 8.75, -5.0, 1.8, 0.1, 0.85); B.box('dustSheet', 15.1, 8.82, -5.0, 1.0, 0.05, 0.86); }   // (the real bedstead is bare: its mattress went long ago)
  label('PREPARE TO\nMEET THY GOD', 17.79, 9.1, -5.0, -Math.PI / 2, 0.42, 0.3, { w: 192, h: 140, size: 22, bg: '#e2d6b4', fg: '#222' });
  birdcage(3.0, 10.4, 1.2); B.mesh(G.post, 'iron', 3.0, 11.0, 1.2, 0.01, 1.0, 0.01);
  B.plainFrames = true;   // (a stack of them, face to the wall)
  for (let i = 0; i < 5; i++) B.picture(-4.6 + i * 0.05, 8.75, 5.2 + i * 0.08, Math.PI + 0.06, 0.8, 0.95, 'stilllife', 90 + i);
  B.plainFrames = false;

  /* ================= THE CELLAR ================= */
  at('cellar', 'cellar');
  B.furniture('darkWood', -14.0, 1.55, -3.2, 4.0, 1.9, 0.4, 'jar shelves');
  for (const v of BM.shelfLevels(1.9)) jars(-15.85, -12.15, -3.2 + v, 1.53);   // (open shelves: the preserves stand on their boards)
  /* the boiler: a cast-iron sectional boiler of about 1910 on a brick plinth, six sections drawn together by tie rods, its firing
     and ashpit doors to the east; the flue off the back of its top, up and across into the chimney in the south wall; the flow
     and the return in lagged pipe; and its coal in the corner beside it, a shovel stood in the heap */
  { const C = -3.2, bx0 = -4.2, bx1 = -2.86, bz0 = -1.2, bz1 = 0.2, top = C + 1.82, fx = bx1 + 0.04;
    const along = (m, axis) => { m.rotation[axis] = Math.PI / 2; m.updateMatrix(); return m; };
    B.boxE('brick', -4.3, -2.7, C, C + 0.12, -1.3, 0.3);
    B.boxE('castIron', bx0, bx1, C + 0.12, top, bz0, bz1);
    for (let i = 0; i <= 6; i++) { const x = bx0 + 0.02 + i * (bx1 - bx0 - 0.04) / 6; B.boxE('castIron', x - 0.02, x + 0.02, C + 0.12, top + 0.025, bz0 - 0.025, bz1 + 0.025); }
    for (const z of [bz0 - 0.04, bz1 + 0.04]) for (const y of [C + 0.5, C + 1.45]) { along(B.mesh(G.post, 'iron', (bx0 + bx1) / 2, y, z, 0.026, bx1 - bx0 + 0.1, 0.026), 'z'); for (const x of [bx0 - 0.05, bx1 + 0.05]) B.box('iron', x, y, z, 0.03, 0.05, 0.05); }
    B.boxE('castIron', bx1, fx, C + 0.12, top, bz0 + 0.05, bz1 - 0.05);                                   // the front casting
    for (const [y0, y1, z0, z1] of [[C + 1.0, C + 1.42, -0.82, -0.18], [C + 0.3, C + 0.62, -0.82, -0.18], [C + 1.56, C + 1.72, -0.72, -0.28]]) {   // the firing door, the ashpit door, the cleaning door
      B.boxE('metalDark', fx, fx + 0.03, y0, y1, z0, z1);
      for (const y of [y0 + 0.06, y1 - 0.06]) B.boxE('iron', fx, fx + 0.045, y - 0.025, y + 0.025, z0 - 0.05, z0 + 0.03);
      B.boxE('iron', fx + 0.03, fx + 0.06, (y0 + y1) / 2 - 0.015, (y0 + y1) / 2 + 0.015, z1 - 0.16, z1 + 0.04);
    }
    B.boxE('iron', fx + 0.03, fx + 0.04, C + 0.36, C + 0.44, -0.66, -0.34); B.boxE('brass', fx + 0.04, fx + 0.07, C + 0.385, C + 0.415, -0.52, -0.48);   // the air slide in the ashpit door, and its knob
    along(B.mesh(G.cyl, 'iron', fx + 0.04, C + 1.21, -0.5, 0.13, 0.02, 0.13), 'z');                       // the spy hole in the firing door
    label('HARGREAVE & SONS  LEEDS  No. 6', fx + 0.003, C + 0.81, -0.5, Math.PI / 2, 0.5, 0.09, { w: 448, h: 80, size: 24, bg: '#4a3a16', fg: '#e0c070', border: '#7a6020' });
    along(B.mesh(G.cyl, 'brass', fx + 0.03, C + 1.62, 0.0, 0.17, 0.06, 0.17), 'z');                       // the altitude gauge
    B.mesh(G.disc, 'porcelain', fx + 0.062, C + 1.62, 0.0, 0.14, 0.14, 1, Math.PI / 2);
    { const n = B.box('black', fx + 0.064, C + 1.632, 0.0, 0.003, 0.06, 0.008); n.rotation.x = 0.7; n.updateMatrix(); }
    // the flue
    const ux = -3.85, uz = -0.5, uy = -0.62;
    B.mesh(G.cyl, 'castIron', ux, top + 0.06, uz, 0.4, 0.12, 0.4);
    B.mesh(G.cyl, 'rust', ux, (top + uy) / 2, uz, 0.3, uy - top, 0.3);
    B.mesh(G.lowSphere, 'rust', ux, uy, uz, 0.31, 0.31, 0.31);
    along(B.mesh(G.cyl, 'rust', ux, uy, (uz + 1.8) / 2, 0.3, 1.8 - uz, 0.3), 'x');
    along(B.mesh(G.cyl, 'castIron', ux, uy, 1.785, 0.44, 0.03, 0.44), 'x');
    B.boxE('iron', ux - 0.012, ux + 0.012, top + 0.45, top + 0.475, uz - 0.27, uz + 0.17); B.boxE('iron', ux - 0.012, ux + 0.012, top + 0.4, top + 0.53, uz - 0.31, uz - 0.27);   // the damper, and its handle
    // the flow, off the top and up through the floor, with its stop valve; the return, down the back and in at the bottom
    B.mesh(G.cyl, 'iron', -3.2, top + 0.05, -0.9, 0.12, 0.1, 0.12);
    B.mesh(G.cyl, 'brass', -3.2, top + 0.2, -0.9, 0.15, 0.2, 0.15);
    along(B.mesh(G.post, 'brass', -3.07, top + 0.2, -0.9, 0.03, 0.26, 0.03), 'z');
    B.mesh(BM.ringGeo(), 'flowersRed', -2.94, top + 0.2, -0.9, 0.2, 0.2, 0.2, Math.PI / 2);
    for (const a of [0, Math.PI / 2]) { const sp = B.box('flowersRed', -2.94, top + 0.2, -0.9, 0.012, 0.19, 0.016); sp.rotation.x = a + 0.3; sp.updateMatrix(); }
    B.mesh(G.cyl, 'linen', -3.2, (top + 0.3 - 0.2) / 2, -0.9, 0.16, -0.2 - (top + 0.3), 0.16);
    B.mesh(G.cyl, 'linen', -4.33, (C + 0.45 - 0.2) / 2, -0.9, 0.14, -0.2 - (C + 0.45), 0.14);
    B.mesh(G.lowSphere, 'iron', -4.33, C + 0.45, -0.9, 0.16, 0.16, 0.16); along(B.mesh(G.cyl, 'iron', -4.26, C + 0.45, -0.9, 0.1, 0.14, 0.1), 'z');
    for (const [px, y] of [[-3.2, -0.5], [-3.2, -0.85], [-4.33, -0.6], [-4.33, -1.4], [-4.33, -2.2]]) B.mesh(G.cyl, 'metalDark', px, y, -0.9, px > -4 ? 0.175 : 0.155, 0.025, px > -4 ? 0.175 : 0.155);   // the bands on the lagging
    // the coal
    // (a heap, not a ball: a low spread of it banked up into the corner, and loose lumps all over it and round its foot)
    { const hA = (x, z) => 0.55 * Math.sqrt(Math.max(0, 1 - Math.pow((x + 5.15) / 0.75, 2) - Math.pow((z - 1.05) / 0.75, 2)));
      const hB = (x, z) => { const q = 1 - Math.pow((x + 5.5) / 0.42, 2) - Math.pow((z - 1.4) / 0.42, 2); return q > 0 ? 0.1 + 0.62 * Math.sqrt(q) : 0; };
      B.mesh(G.lowSphere, 'coal', -5.15, C, 1.05, 1.5, 1.1, 1.5); B.mesh(G.lowSphere, 'coal', -5.5, C + 0.1, 1.4, 0.84, 1.24, 0.84);
      const cr = BM.mulberry32(9127);
      for (let i = 0; i < 64; i++) { const x = -5.85 + cr() * 1.6, z = 0.25 + cr() * 1.5, h = Math.max(hA(x, z), hB(x, z)), k = 0.09 + cr() * 0.11, ry = cr() * 3;
        if (h < 0.03 && i % 3) continue;
        B.mesh(G.lowSphere, 'coal', x, C + Math.max(h, 0.02) + k * 0.2, z, k * 1.3, k * 0.8, k, ry); } }
    P.addWall(-5.9, -4.6, 0.55, 1.8, C, C + 0.6, { kind: 'furniture', tag: 'coal' });
    if (BM.hasModel && BM.hasModel('old_spade')) { const m = B.mesh(BM.modelGeo('old_spade'), BM.modelMat('old_spade'), -4.75, C + 0.26, 1.0, 1, 1, 1, 0); m.userData.model = 'old_spade'; m.rotation.set(-0.2, 2.2, 0.12, 'YXZ'); m.updateMatrix(); }
    if (B.prop) B.prop('wooden_bucket', -2.45, C, 0.75, 0.9, 1.3);                                        // the scuttle
  }
  B.furniture('iron', 2.4, -0.2, -3.2, 0.8, 1.3, 0.5, 'mangle');
  for (const y of [-2.2, -2.05]) { const r = B.mesh(G.cyl, 'wood', 2.4, y, -0.2, 0.14, 0.72, 0.14); r.rotation.z = Math.PI / 2; r.updateMatrix(); }
  { const wx = 2.845, wy = -2.125, wz = -0.2;   // its hand wheel, on the axle: a rim, four spokes, a wooden grip
    B.mesh(BM.ringGeo(), 'iron', wx, wy, wz, 0.5, 0.5, 0.5, Math.PI / 2);
    const ax = B.mesh(G.cyl, 'iron', 2.82, wy, wz, 0.035, 0.12, 0.035); ax.rotation.z = Math.PI / 2; ax.updateMatrix();
    for (let k = 0; k < 2; k++) { const sp = B.box('iron', wx, wy, wz, 0.012, 0.48, 0.022); sp.rotation.x = k * Math.PI / 2 + 0.4; sp.updateMatrix(); }
    const gr = B.mesh(G.cyl, 'wood', wx + 0.06, wy + Math.cos(0.4) * 0.22, wz + Math.sin(0.4) * 0.22, 0.03, 0.11, 0.03); gr.rotation.z = Math.PI / 2; gr.updateMatrix(); }
  B.furniture('brick', 4.4, -9.4, -3.2, 0.9, 0.95, 0.9, 'copper');
  B.mesh(G.cyl, 'brass', 4.4, -2.2, -9.4, 0.7, 0.06, 0.7);
  { // (a copper is a boiler set in brick with a fire under it, and this was a brick cube with a disc on top: its fire door and the
    //  ash hole under that in the front, soot up the brick over the door, a wooden lid with a batten for a handle, and an iron flue
    //  up the back corner to the ceiling)
    const fz = -8.95, y = -3.2;
    B.box('castIron', 4.4, y + 0.36, fz + 0.012, 0.32, 0.26, 0.024); B.box('iron', 4.4, y + 0.36, fz + 0.028, 0.26, 0.2, 0.008);
    B.box('iron', 4.53, y + 0.36, fz + 0.04, 0.03, 0.09, 0.02); for (const e of [-1, 1]) B.box('iron', 4.25, y + 0.36 + e * 0.09, fz + 0.03, 0.04, 0.03, 0.012);
    B.box('black', 4.4, y + 0.11, fz + 0.004, 0.3, 0.1, 0.008); B.box('castIron', 4.4, y + 0.17, fz + 0.012, 0.36, 0.02, 0.03);
    B.mesh(G.plane, new THREE.MeshBasicMaterial({ color: 0x0a0806, transparent: true, opacity: 0.4, depthWrite: false }), 4.4, y + 0.7, fz + 0.004, 0.36, 0.42, 1, 0);
    B.mesh(G.cyl, 'wood', 4.4, -2.155, -9.4, 0.62, 0.03, 0.62); B.box('darkWood', 4.4, -2.125, -9.4, 0.44, 0.035, 0.06);
    B.mesh(G.post, 'castIron', 4.72, (-2.25 - 0.2) / 2, -9.72, 0.14, 2.05, 0.14); B.mesh(G.post, 'castIron', 4.72, -2.2, -9.72, 0.19, 0.1, 0.19);
  }
  B.furniture('darkWood', 4.95, -11.55, -3.2, 1.6, 1.8, 0.4, 'jar shelves');
  for (const v of BM.shelfLevels(1.8)) jars(4.3, 5.6, -3.2 + v, -11.53);
  for (const x of [-1.6, -1.2]) { if (B.prop('jerrycan', x, -3.2, -0.9, 1.0, x * 3)) continue; B.mesh(G.cyl, 'flowersRed', x, -2.98, -0.9, 0.3, 0.44, 0.22); B.mesh(G.cyl, 'black', x, -2.72, -0.9, 0.06, 0.08, 0.06); } // paraffin cans by the boiler
  for (let i = 0; i < 6; i++) B.mesh(G.cyl, 'wax', -10.3 + i * 0.07, -2.38, -11.6, 0.03, 0.03 + rnd() * 0.06, 0.03); // candle stubs on the ledge
  B.box('leather', -10.0, -2.38, -11.35, 0.22, 0.04, 0.3); // the wine ledger

  /* ================= THE GATEKEEPER'S LODGE: the back room and the monitor ================= */
  at('lodge', 'ground', 'exterior');
  // the back room, built onto the west side of the lodge through a door by the stove
  const BR = { x0: -17.2, x1: -14, z0: 81.0, z1: 86.5, h: 2.8 };
  B.wall('z', BR.x0, BR.z0, BR.z1, { t: 0.3, mat: 'plaster', matOut: 'brick', outSign: -1, y1: BR.h }, [{ at: 83.6, w: 0.9, type: 'window', id: 'lodge-back-window', sill: 1.0, head: 2.1 }]);
  B.wall('x', BR.z0, BR.x0 - 0.15, BR.x1 - 0.2, { t: 0.3, mat: 'plaster', matOut: 'brick', outSign: -1, y1: BR.h });
  B.wall('x', BR.z1, BR.x0 - 0.15, BR.x1 - 0.2, { t: 0.3, mat: 'plaster', matOut: 'brick', outSign: 1, y1: BR.h });
  B.boxE('floor', BR.x0 + 0.15, BR.x1 - 0.2, 0, 0.04, BR.z0 + 0.15, BR.z1 - 0.15);   // boards underfoot in the bedroom
  P.rect(BR.x0 - 0.3, BR.x1, BR.z0 - 0.3, BR.z1 + 0.3, BR.h + 0.2, BR.h, 'lodge-back-roof');
  B.boxE('plaster', BR.x0, BR.x1 - 0.2, BR.h, BR.h + 0.15, BR.z0, BR.z1);
  { const r = B.box('roof', (BR.x0 + BR.x1) / 2 - 0.1, BR.h + 0.45, (BR.z0 + BR.z1) / 2, 3.8, 0.16, 6.1); r.rotation.z = 0.22; r.updateMatrix(); }
  game.lodgeBackDoor = B.hingedDoor({ id: 'lodge-back-door', axis: 'z', at: 83.05, c: -14, w: 0.9, h: 2.05, hinge: 'high', swing: -1, outside: 1, style: 'ledged', mat: 'shutter', dur: 1.2, sound: 'creak', label: 'the back room door', wallT: 0.4 });
  game.lodgeBackDoor.open = true; game.lodgeBackDoor.opened = true; game.lodgeBackDoor.t = 1; game.lodgeBackDoor.wall.enabled = false; game.lodgeBackDoor.angle(game.lodgeBackDoor.maxAngle);
  B.room = 'lodge back room';
  if (!(BM.lodgeBed && BM.lodgeBed(B, -16.06, 85.88))) {   // (an iron bedstead: 40b-lodge. Without it, the camp bed that stood here)
    B.furniture('iron', -16.1, 85.7, 0, 1.85, 0.5, 0.85, 'camp bed');
    B.box('linen', -16.05, 0.55, 85.7, 1.8, 0.08, 0.8); B.box('fabricGreen', -15.7, 0.62, 85.7, 1.1, 0.05, 0.82); B.mesh(G.sphere, 'linen', -16.75, 0.64, 85.7, 0.4, 0.1, 0.55);
  }
  B.furniture('darkWood', -16.75, 82.0, 0, 0.45, 0.8, 0.9, 'washstand');
  B.mesh(G.sphere, 'porcelain', -16.75, 0.86, 82.0, 0.36, 0.08, 0.36); B.mesh(G.sphere, 'porcelain', -16.7, 1.0, 81.8, 0.12, 0.24, 0.12);
  mirror(-17.02, 1.55, 82.0, Math.PI / 2, 0.36, 0.45, 'darkWood');
  B.furniture('darkWood', -14.65, 85.85, 0, 0.88, 0.85, 0.45, 'chest of drawers');
  B.mesh(G.cyl, 'black', -14.65, 0.95, 85.85, 0.12, 0.2, 0.12); label('Woman\'s Realm', -14.45, 0.86, 85.75, 0.3, 0.2, 0.26, { w: 96, h: 128, size: 14, bg: '#c8384a', fg: '#fff' }).rotation.x = -Math.PI / 2;
  if (!BM.hasModel || !BM.hasModel('rubber_boots')) { B.box('black', -15.2, 0.12, 81.4, 0.14, 0.24, 0.3); B.box('black', -15.0, 0.12, 81.4, 0.14, 0.24, 0.3); } // wellingtons (real ones: 40b-lodge)
  B.box('leather', -17.0, 1.7, 84.8, 0.08, 0.15, 1.1); // the shotgun case on its pegs
  for (const z of [84.4, 85.2]) B.box('darkWood', -17.0, 1.6, z, 0.12, 0.04, 0.04);
  B.fixture({ id: 'lodge-back-bulb', name: 'Back room bulb', circuit: 'lodge', kind: 'incandescent', style: 'pendant', pos: [-15.6, 2.3, 83.8], ceiling: BR.h, colour: 0xffc070, target: 0.9, range: 6 });
  B.lightSwitch('sw-lodge-back', 'Back room light', [-14.3, 1.4, 84.3], [-1, 0], ['lodge-back-bulb']);
  B.room = 'lodge';
  // in the lodge proper: a noticeboard, the keys board, a coat on the door, the calendar
  // (on the wall above the cabinet, clear of the window and its curtains)
  B.box('frame', -7.15, 1.88, 80.22, 0.9, 0.6, 0.03); B.box('fabricGreen', -7.15, 1.88, 80.24, 0.82, 0.52, 0.01);
  for (let i = 0; i < 5; i++) B.box('paper', -7.45 + (i % 3) * 0.26, 2.0 - Math.floor(i / 3) * 0.24, 80.255, 0.18, 0.2, 0.003, (rnd() - 0.5) * 0.2);
  B.box('darkWood', -13.78, 1.5, 86.0, 0.03, 0.5, 0.6); label('GATE KEYS', -13.75, 1.8, 86.0, Math.PI / 2, 0.3, 0.06, { w: 160, h: 36, size: 20 });
  for (let i = 0; i < 16; i++) { const z = 85.78 + (i % 8) * 0.06, y = 1.55 - Math.floor(i / 8) * 0.18; B.box('brass', -13.75, y, z, 0.03, 0.01, 0.01); if (rnd() < 0.5) B.box('brass', -13.74, y - 0.05, z, 0.004, 0.06, 0.012); }
  label('ESSO\n1974\nOCTOBER', -6.21, 1.75, 86.8, -Math.PI / 2, 0.3, 0.42, { w: 128, h: 180, size: 20, bg: '#e8e0c8', fg: '#a01818' });
  // the gate monitor: a small set on a bracket, the picture from the camera on the right-hand pier
  B.box('metalDark', -6.32, 1.62, 85.0, 0.2, 0.06, 0.3); B.box('black', -6.42, 1.82, 85.0, 0.24, 0.3, 0.36);
  const mc = document.createElement('canvas'); mc.width = 128; mc.height = 96;
  const mt = new THREE.CanvasTexture(mc), mm = new THREE.MeshBasicMaterial({ map: mt, color: 0x111111 }); mm.userData.unique = true;
  B.mesh(G.plane, mm, -6.55, 1.82, 85.0, 0.27, 0.2, 1, -Math.PI / 2);
  game.gateMonitor = { on: false, canvas: mc, tex: mt, mat: mm, t: 0 };
  B.interactable({
    id: 'gate-monitor', label: () => game.gateMonitor.on ? 'Switch off the gate monitor' : 'Switch on the gate monitor', pos: [-6.56, 1.66, 85.0], n: [-1, 0], approachDist: 0.9,
    act: g => {
      if (!g.grid.lodge) { g.audio.click(); g.ui.say('The set is dead. No power to the lodge.'); return; }
      g.gateMonitor.on = !g.gateMonitor.on; g.audio.click();
      if (g.gateMonitor.on) { g.audio.tone('sine', 15600, 15600, 0.02, 0.05, 2.5); g.ui.say('The tube warms with a whine, and a grey picture of the gates rolls up out of the snow.', 4); }
    },
  });
  if (BM.lodgeInside) BM.lodgeInside(B, game);   // the table, the tea things, the kettle on the stove: 40b-lodge
  B.zone = 'mansion'; B.levelName = 'ground'; B.room = 'house';
};

/* The gate monitor's picture: the two leaves from the camera on the pier, in grey snow. */
BM.updateGateMonitor = function (game, dt) {
  const m = game.gateMonitor; if (!m) return;
  const live = m.on && game.grid.lodge;
  m.mat.color.setHex(live ? 0xffffff : 0x111111);
  if (!live) return;
  m.t += dt; if (m.t < 0.12) return; m.t = 0;
  const c = m.canvas, g = c.getContext('2d'), W = c.width, H = c.height;
  g.fillStyle = '#1c1e1c'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#4a4e4a'; g.fillRect(0, H * 0.62, W, H * 0.38);                  // the drive
  g.fillStyle = '#5a5e58'; g.fillRect(4, H * 0.18, 18, H * 0.6); g.fillRect(W - 22, H * 0.18, 18, H * 0.6); // the piers
  const leaves = game.gates.leaves, a = leaves ? Math.abs(leaves[0].rotation.y) : 0;
  g.strokeStyle = '#8a8e88'; g.lineWidth = 2;
  for (const s of [-1, 1]) {
    const hx = s < 0 ? 22 : W - 22, len = (W / 2 - 22) * Math.cos(a);
    for (let i = 0; i <= 8; i++) { const x = hx - s * len * i / 8; g.beginPath(); g.moveTo(x, H * 0.3 + a * 6 * i / 8); g.lineTo(x, H * 0.72 + a * 4 * i / 8); g.stroke(); }
    g.beginPath(); g.moveTo(hx, H * 0.33); g.lineTo(hx - s * len, H * 0.33 + a * 6); g.stroke();
  }
  // snow, rolling bars, the time stamp
  const img = g.getImageData(0, 0, W, H), d = img.data, roll = (performance.now ? performance.now() : Date.now()) / 40 % H;
  for (let i = 0; i < d.length; i += 4) {
    const y = (i / 4 / W) | 0, n = (Math.random() - 0.5) * 70 + (Math.abs(y - roll) < 6 ? 25 : 0);
    d[i] = d[i + 1] = d[i + 2] = Math.max(0, Math.min(255, (d[i] + d[i + 1] + d[i + 2]) / 3 + n));
  }
  g.putImageData(img, 0, 0);
  g.fillStyle = '#d8d8d8'; g.font = '9px monospace'; g.fillText('CAM 1  GATES', 4, 10);
  m.tex.needsUpdate = true;
};
})();
