/* ==========================================================================
   BLACKTHORN MANOR — 3c. LIGHT FITTINGS
   The fittings themselves, made properly: a ceiling rose, a flex and an
   opal-glass tulip shade for a pendant; a brass chandelier with eight
   candle arms and glass drops; a sconce with a backplate, a curved arm and
   a little silk shade; coach lanterns with glass panes on iron brackets;
   cast-iron lamp posts; caged bulkheads; turned table lamps. The glass and
   the shades glow with the light they hold, so a lit fitting reads as lit
   from across a room and an unlit one is plain glass and cloth.
   ========================================================================== */
(function () {
'use strict';
const BM = window.BM;
const G = BM.G;
const V = (x, y) => new THREE.Vector2(x, y);
const cache = {};
const geo = (k, f) => { if (!cache[k]) { cache[k] = f(); cache[k].userData.canonical = 'fitting:' + k; } return cache[k]; };
// a profile drawn downwards would turn its faces inwards: always lathe it bottom to top
const lathe = (k, pts, seg) => geo(k, () => { const q = pts[0][1] > pts[pts.length - 1][1] ? pts.slice().reverse() : pts; const g = new THREE.LatheGeometry(q.map(p => V(p[0], p[1])), seg || 16); g.computeVertexNormals(); return g; });

const _u = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3(), _q = new THREE.Quaternion();
function rod(B, mat, a, b, r) {
  _d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const len = _d.length(); if (len < 1e-3) return null; _d.divideScalar(len);
  const m = B.mesh(G.post, mat, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, r * 2, len, r * 2);
  m.quaternion.copy(_q.setFromUnitVectors(_u, _d)); m.updateMatrix();
  return m;
}
BM.rod = rod;

/* A banjo barometer hung on a wall: a slim stem with a thermometer up it, a round case below with the dial in a brass ring, a cap
   and finial on the top. (x, z) is a point on the wall's face, (nx, nz) the way the wall faces, y the middle of the stem. */
BM.barometer = function (B, x, z, nx, nz, y) {
  const P = d => [x + nx * d, z + nz * d];
  const bx = (mat, yy, d, w, h, t) => { const p = P(d); return B.box(mat, p[0], yy, p[1], nz ? w : t, h, nz ? t : w); };
  const face = (mat, yy, d, dia, t) => { const p = P(d), m = B.mesh(G.cyl, mat, p[0], yy, p[1], dia, t, dia); if (nz) m.rotation.x = Math.PI / 2; else m.rotation.z = Math.PI / 2; m.updateMatrix(); return m; };
  bx('darkWood', y + 0.2, 0.016, 0.085, 0.62, 0.032); bx('darkWood', y + 0.525, 0.018, 0.12, 0.04, 0.036);
  { const p = P(0.018); B.mesh(G.sphere, 'brass', p[0], y + 0.565, p[1], 0.035, 0.045, 0.035); }
  face('darkWood', y - 0.24, 0.022, 0.28, 0.044); face('darkWood', y - 0.43, 0.016, 0.1, 0.032);
  face('brass', y - 0.24, 0.05, 0.225, 0.012);
  { const p = P(0.0568); B.mesh(G.disc, BM.labelMat('CHANGE\nRAIN          FAIR\n\n\nSTORMY        V. DRY', { w: 256, h: 256, size: 19, bg: '#e9e2cc', fg: '#2a2418', border: '#e9e2cc' }), p[0], y - 0.24, p[1], 0.2, 0.2, 1, Math.atan2(nx, nz)); }
  { const n = bx('black', y - 0.24, 0.0585, 0.004, 0.13, 0.003); if (nz) n.rotation.z = -0.7 * nz; else n.rotation.x = -0.7 * nx; n.updateMatrix(); }   // the hand
  bx('paper', y + 0.23, 0.0335, 0.032, 0.36, 0.003); bx('black', y + 0.17, 0.0355, 0.005, 0.2, 0.002);                                       // the thermometer
};

/* An umbrella stand: a tube with a rolled rim on a drip tray, dark inside, and in it two furled umbrellas and a walking stick, each
   leaning its own way against the rim. (There had been a solid drum with two black rods standing up out of its lid.)
   away = the direction, in radians about y, that the things in it lean: out from the wall. */
BM.umbrellaStand = function (B, x, z, mat, away) {
  B.mesh(G.cyl, mat, x, 0.012, z, 0.31, 0.024, 0.31);                                                             // the drip tray
  B.mesh(G.cyl, mat, x, 0.29, z, 0.235, 0.53, 0.235);                                                             // the tube
  B.mesh(G.cyl, mat, x, 0.553, z, 0.262, 0.022, 0.262); B.mesh(G.cyl, mat, x, 0.1, z, 0.25, 0.02, 0.25);          // its rolled rim, and a band
  { const d = B.mesh(G.disc, 'black', x, 0.5648, z, 0.2, 0.2, 1); d.rotation.x = -Math.PI / 2; d.updateMatrix(); }   // (dark inside)
  const lean = (a, tilt, kind) => {
    const dx = Math.sin(a), dz = Math.cos(a), s = Math.sin(tilt), c = Math.cos(tilt);
    const p = (t, side, drop) => [x - dx * 0.045 + dx * s * t + dz * (side || 0), 0.03 + c * t - (drop || 0), z - dz * 0.045 + dz * s * t - dx * (side || 0)];   // t metres up it from its foot
    if (kind === 'stick') { rod(B, 'darkWood', p(0), p(0.9), 0.011); const k = p(0.915); B.mesh(G.sphere, 'brass', k[0], k[1], k[2], 0.042, 0.042, 0.042); return; }
    rod(B, 'chrome', p(0), p(0.09), 0.006);                                                                       // the ferrule
    { const a0 = p(0.08), a1 = p(0.68), m = B.mesh(G.cone, kind, (a0[0] + a1[0]) / 2, (a0[1] + a1[1]) / 2, (a0[2] + a1[2]) / 2, 0.075, 0.6, 0.075);   // the furled cover, its point down
      _d.set(a0[0] - a1[0], a0[1] - a1[1], a0[2] - a1[2]).normalize(); m.quaternion.copy(_q.setFromUnitVectors(_u, _d)); m.updateMatrix(); }
    rod(B, 'black', p(0.7), p(0.8), 0.007);
    rod(B, 'darkWood', p(0.79), p(0.875), 0.012); rod(B, 'darkWood', p(0.868), p(0.868, 0.075), 0.012); rod(B, 'darkWood', p(0.868, 0.068), p(0.868, 0.068, 0.055), 0.012);   // the crook
  };
  lean(away - 0.75, 0.2, 'black'); lean(away + 0.55, 0.17, BM.M('fabricGreen')); lean(away + 2.6, 0.12, 'stick');
};
/* Glass and cloth that glow with their light: one material per fitting, lit from the record by the effects pass. */
function glowing(rec, hex, shin) {
  const m = new THREE.MeshPhongMaterial({ color: hex, shininess: shin || 30, specular: 0x222222, side: THREE.DoubleSide });
  (rec.glass || (rec.glass = [])).push(m);
  return m;
}
const bulbMat = () => new THREE.MeshBasicMaterial({ color: 0x15110c });
function dyn(m) { m.userData.dynamic = true; return m; }
/* Several small shapes as one: the flames of a chandelier's candles are a single mesh, so they light together and
   cost one draw. `pts` are where they go, in the fitting's own frame. */
function cluster(key, base, pts, sx, sy, sz) {
  return geo(key, () => {
    const P = base.attributes.position, N = base.attributes.normal, I = base.index, n = P.count, ic = I ? I.count : n, m = pts.length;
    const pos = new Float32Array(n * m * 3), nor = new Float32Array(n * m * 3), idx = new Uint16Array(ic * m);
    for (let k = 0; k < m; k++) {
      const [px, py, pz] = pts[k];
      for (let i = 0; i < n; i++) { const o = (k * n + i) * 3; pos[o] = P.getX(i) * sx + px; pos[o + 1] = P.getY(i) * sy + py; pos[o + 2] = P.getZ(i) * sz + pz; nor[o] = N.getX(i); nor[o + 1] = N.getY(i); nor[o + 2] = N.getZ(i); }
      for (let i = 0; i < ic; i++) idx[k * ic + i] = (I ? I.getX(i) : i) + k * n;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  });
}
const has = id => !!(BM.hasModel && BM.hasModel(id));
function piece(B, id, x, y0, z, k, ry) { const m = B.mesh(BM.modelGeo(id), BM.modelMat(id), x, y0, z, k, k, k, ry || 0); m.userData.model = id; return m; }
/* Where the lights sit on the scanned fittings (measured on the models, each in its own frame: centred, standing on 0). */
const CANDLES18 = [[0.105, 0.2], [-0.115, -0.199], [0.226, 0.007], [-0.23, -0.003], [-0.109, 0.2], [0.111, -0.199]].map(p => [p[0], 0.486, p[1]])
  .concat([[0.069, 0.338], [0.239, 0.248], [-0.084, -0.338], [-0.251, -0.243], [0.327, 0.108], [0.335, -0.084], [-0.334, -0.1], [-0.336, 0.093], [-0.243, 0.247], [-0.074, 0.338], [0.248, -0.242], [0.081, -0.338]].map(p => [p[0], 0.409, p[1]]));
const BULBS6 = [[-0.114, 0.259, 0.233], [-0.262, 0.259, -0.009], [-0.152, 0.259, -0.218], [0.263, 0.259, -0.027], [0.131, 0.259, -0.233], [0.133, 0.259, 0.224]];
BM.FLAMES = {   // candle holders that stand about the house: where each one's flames are
  candelabra_5: [[0.001, 0.819, 0], [0.172, 0.734, 0], [-0.172, 0.734, 0], [0.087, 0.739, 0.148], [-0.088, 0.739, -0.15], [0.086, 0.739, -0.151], [-0.088, 0.741, 0.147]],
  candelabra_3: [[0.002, 0.389, 0], [-0.104, 0.371, 0], [0.108, 0.37, 0]],
  candlestick_brass: [[0, 0.354, 0]], wooden_candlestick: [[0, 0.235, 0]], oil_lamp: [[0, 0.497, 0]],
};

/* A real lamp (assets/models): a Victorian cast-iron post with its ladder bar and its lantern ('street'), or the lantern
   alone, to stand on a gate pier ('pier'). The scan's lantern is an open frame: the panes that glow, and the bulb, are
   put into it here. The light itself hangs in the middle of the glass, so a post is scaled to bring its lantern to the
   height asked for. Returns false where the piece is not on board (the drawn lantern stands in). */
const LAMPS = { street: { id: 'street_lamp_01', mid: 3.3 }, pier: { id: 'pier_lantern', mid: 0.395 } };
function realLamp(B, style, o, rec) {
  const K = LAMPS[style];
  if (!K || !BM.hasModel || !BM.hasModel(K.id)) return false;
  const [x, y, z] = o.pos, k = style === 'pier' ? (o.size || 1) : y / K.mid, y0 = y - K.mid * k, ry = o.ry || 0;
  const m = B.mesh(BM.modelGeo(K.id), BM.modelMat(K.id), x, y0, z, k, k, k, ry); m.userData.model = K.id;
  const pane = glowing(rec, 0xf2e2b8, 80);
  B.mesh(lathe('lanternGlass', [[0.1, -0.16], [0.13, 0.14]], 4), pane, x, y + 0.011 * k, z, 1.5 * k, 1.1 * k, 1.5 * k, Math.PI / 4 + ry);
  rec.bulb = dyn(B.mesh(G.lowSphere, bulbMat(), x, y - 0.05 * k, z, 0.075 * k, 0.12 * k, 0.075 * k));
  return true;
}

/* Returns the bulb size the builder should add itself (0 when the fitting made its own), or undefined to fall back. */
BM.drawFitting = function (B, style, o, rec) {
  const [x, y, z] = o.pos, nx = o.nx || 0, nz = o.nz || 0;
  if ((style === 'street' || style === 'pier') && realLamp(B, style, o, rec)) return 0;
  if (style === 'pier') style = 'lantern';
  const ceilingOf = () => o.ceiling || Math.ceil((y + 0.6) / 4) * 4;
  switch (style) {
    case 'pendant': {
      const c = ceilingOf();
      if (o.lantern && has('hall_lantern')) {
        // a real wrought-iron hall lantern (assets/models), hung on a rod from a rose; its lamp is put in the middle of the cage
        const k = Math.max(0.75, Math.min(1.2, (c - 0.12 - y) / 0.53)), y0 = y - 0.35 * k, top = y0 + 0.877 * k, ry = (x * 0.37 + z * 0.61) % 1;
        piece(B, 'hall_lantern', x, y0, z, k, ry);
        B.mesh(lathe('rose', [[0.001, 0], [0.13, 0], [0.12, -0.02], [0.08, -0.035], [0.03, -0.05], [0.001, -0.05]], 20), 'plaster', x, c, z, 1, 1, 1);
        if (c - 0.05 - top > 0.01) B.mesh(G.post, 'iron', x, (c - 0.05 + top) / 2, z, 0.02, c - 0.05 - top, 0.02);
        B.mesh(G.cyl, 'porcelain', x, y - 0.1 * k, z, 0.035 * k, 0.12 * k, 0.035 * k);                          // the lamp holder, a candle of white china
        rec.bulb = dyn(B.mesh(G.lowSphere, bulbMat(), x, y + 0.01 * k, z, 0.07 * k, 0.11 * k, 0.07 * k));
        return 0;
      }
      if ((o.range || 0) >= 9 && !o.plain && has('chandelier_shade')) {
        // the larger rooms: a real six-armed brass fitting, a shade to each lamp (assets/models), hung on its rod from a rose
        const k = Math.max(0.8, Math.min(1.15, (c - 0.07 - y) / 0.589)), y0 = y - 0.259 * k, top = y0 + 0.848 * k, ry = (x * 0.37 + z * 0.61) % 1;
        piece(B, 'chandelier_shade', x, y0, z, k, ry);
        B.mesh(lathe('rose', [[0.001, 0], [0.13, 0], [0.12, -0.02], [0.08, -0.035], [0.03, -0.05], [0.001, -0.05]], 20), 'plaster', x, c, z, 1, 1, 1);
        if (c - 0.05 - top > 0.01) B.mesh(G.post, 'brass', x, (c - 0.05 + top) / 2, z, 0.016, c - 0.05 - top, 0.016);
        rec.bulb = dyn(B.mesh(cluster('bulbs6', G.lowSphere, BULBS6, 0.05, 0.075, 0.05), bulbMat(), x, y0, z, k, k, k, ry));
        return 0;
      }
      B.mesh(lathe('rose', [[0.001, 0], [0.13, 0], [0.12, -0.02], [0.08, -0.035], [0.03, -0.05], [0.001, -0.05]], 20), 'plaster', x, c, z, 1, 1, 1);
      B.mesh(G.post, 'black', x, (c - 0.05 + y + 0.24) / 2, z, 0.01, c - 0.05 - (y + 0.24), 0.01);       // the flex
      B.mesh(lathe('gallery', [[0.02, 0.06], [0.035, 0.05], [0.045, 0.0], [0.06, -0.02], [0.001, -0.02]], 14), 'brass', x, y + 0.22, z, 1, 1, 1);
      const shade = glowing(rec, 0xf3ede0, 60);                                                                // an opal glass tulip
      B.mesh(lathe('tulip', [[0.055, 0.2], [0.07, 0.17], [0.11, 0.1], [0.15, 0.03], [0.175, -0.01], [0.185, -0.02], [0.17, -0.012]], 24), shade, x, y, z, 1, 1, 1);
      rec.bulb = dyn(B.mesh(G.lowSphere, bulbMat(), x, y + 0.04, z, 0.08, 0.1, 0.08));
      return 0;
    }
    case 'chandelier': {
      if (has('chandelier_candle')) {
        // a real brass chandelier (assets/models): eighteen candle lamps in two tiers. Its flames are put on here.
        const c = ceilingOf(), k = o.size || Math.max(0.9, Math.min((o.range || 11) >= 14 ? 1.75 : 1.3, (c - 0.14 - y) / 0.64)), y0 = y - 0.4 * k, top = y0 + 1.04 * k, ry = (x * 0.37 + z * 0.61) % 1;
        piece(B, 'chandelier_candle', x, y0, z, k, ry);
        B.mesh(lathe('canopy', [[0.001, 0], [0.16, 0], [0.12, -0.05], [0.04, -0.1], [0.001, -0.1]], 18), 'brass', x, c, z, 1, 1, 1);
        if (c - 0.1 - top > 0.01) B.mesh(G.post, 'brass', x, (c - 0.1 + top) / 2, z, 0.02, c - 0.1 - top, 0.02);
        rec.bulb = dyn(B.mesh(cluster('flames18', G.lowSphere, CANDLES18, 0.03, 0.07, 0.03), bulbMat(), x, y0, z, k, k, k, ry));
        return 0;
      }
      const c = ceilingOf(), r = 0.58, bm = bulbMat();
      B.mesh(lathe('canopy', [[0.001, 0], [0.16, 0], [0.12, -0.05], [0.04, -0.1], [0.001, -0.1]], 18), 'brass', x, c, z, 1, 1, 1);
      B.mesh(G.post, 'brass', x, (c - 0.1 + y + 0.45) / 2, z, 0.02, c - 0.1 - (y + 0.45), 0.02);                   // the chain
      B.mesh(lathe('stem', [[0.03, 0.45], [0.05, 0.4], [0.035, 0.32], [0.06, 0.22], [0.045, 0.12], [0.1, 0.02], [0.14, -0.04], [0.12, -0.1], [0.05, -0.16], [0.02, -0.24], [0.001, -0.26]], 18), 'brass', x, y, z, 1, 1, 1);
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
        rod(B, 'brass', [x + ca * 0.1, y - 0.04, z + sa * 0.1], [x + ca * (r - 0.06), y - 0.12, z + sa * (r - 0.06)], 0.012);
        rod(B, 'brass', [x + ca * (r - 0.06), y - 0.12, z + sa * (r - 0.06)], [x + ca * r, y + 0.0, z + sa * r], 0.012);
        B.mesh(lathe('cup', [[0.001, 0], [0.06, 0.0], [0.065, 0.015], [0.03, 0.02], [0.025, 0.04], [0.001, 0.04]], 12), 'brass', x + ca * r, y, z + sa * r, 1, 1, 1);
        B.mesh(G.cyl, 'porcelain', x + ca * r, y + 0.09, z + sa * r, 0.035, 0.1, 0.035);                       // the candle sleeve
        const flame = dyn(B.mesh(G.lowSphere, bm, x + ca * r, y + 0.175, z + sa * r, 0.05, 0.1, 0.05)); // a candle bulb, flame-shaped
        if (!i) rec.bulb = flame;
        // a glass drop hanging between the arms
        const b = a + Math.PI / 8;
        B.mesh(G.cone, 'glass', x + Math.cos(b) * (r - 0.15), y - 0.24, z + Math.sin(b) * (r - 0.15), 0.04, -0.09, 0.04);
      }
      B.mesh(G.cone, 'glass', x, y - 0.33, z, 0.07, -0.14, 0.07);
      return 0;
    }
    case 'sconce': {
      // a brass backplate on the wall, an arm curving up, a candle cup and a small silk shade
      const wx = x - nx * 0.13, wz = z - nz * 0.13;
      const bp = B.mesh(lathe('backplate', [[0.001, 0], [0.055, 0], [0.06, 0.012], [0.04, 0.025], [0.001, 0.025]], 16), 'brass', wx, y - 0.16, wz, 1, 2.0, 1);
      bp.rotation.set(nz ? Math.PI / 2 * nz : 0, 0, nx ? -Math.PI / 2 * nx : 0); bp.updateMatrix();
      rod(B, 'brass', [wx + nx * 0.02, y - 0.16, wz + nz * 0.02], [x - nx * 0.03, y - 0.13, z - nz * 0.03], 0.011);
      rod(B, 'brass', [x - nx * 0.03, y - 0.13, z - nz * 0.03], [x, y - 0.06, z], 0.011);
      B.mesh(geo('cupS', () => lathe('cup', [[0.001, 0], [0.06, 0.0], [0.065, 0.015], [0.03, 0.02], [0.025, 0.04], [0.001, 0.04]], 12)), 'brass', x, y - 0.06, z, 0.8, 0.8, 0.8);
      B.mesh(G.cyl, 'porcelain', x, y - 0.01, z, 0.03, 0.08, 0.03);
      const opal = glowing(rec, 0xf1e9d8, 60);                      // a frosted tulip, mouth up
      B.mesh(lathe('tulipUp', [[0.035, -0.02], [0.05, 0.0], [0.085, 0.06], [0.115, 0.13], [0.13, 0.16], [0.125, 0.165]], 20), opal, x, y - 0.02, z, 1, 1, 1);
      rec.bulb = dyn(B.mesh(G.lowSphere, bulbMat(), x, y + 0.05, z, 0.06, 0.08, 0.06));
      return 0;
    }
    case 'lamp': {
      if (has('oil_lamp')) {
        // a real oil lamp, wired for the mains (assets/models): a brass foot, a painted font, the burner; its glass
        // chimney and the light in it are put on here. It stands half a metre below its light, as the built one did.
        const k = 1.0, y0 = y - 0.5;
        const m = piece(B, 'oil_lamp', x, y0, z, k, 0); m.userData.noShadow = true; m.userData.prop = true; m.userData.reach = 16;   // (it stands on a table: counted with what stands there)
        const glass = glowing(rec, 0xf4ecd8, 90);
        const ch = B.mesh(lathe('chimney', [[0.026, 0.0], [0.033, 0.05], [0.03, 0.1], [0.02, 0.2], [0.019, 0.37]], 12), glass, x, y0 + 0.43 * k, z, k, k, k);
        rec.bulb = dyn(B.mesh(G.lowSphere, bulbMat(), x, y0 + 0.5 * k, z, 0.026, 0.07, 0.026));
        m.userData.with = [ch, rec.bulb];        // (they come to rest on the table with it: 32-models, restProps)
        return 0;
      }
      // a table lamp: a turned brass column and a pleated drum shade
      B.mesh(lathe('lampBase', [[0.001, 0], [0.1, 0], [0.1, 0.02], [0.06, 0.04], [0.03, 0.08], [0.025, 0.2], [0.045, 0.26], [0.02, 0.36], [0.015, 0.42], [0.001, 0.42]], 16), 'brass', x, y - 0.5, z, 1, 1, 1);
      const shade = glowing(rec, 0xe8d6b0, 4);
      B.mesh(lathe('drum', [[0.12, 0.16], [0.13, 0.15], [0.19, -0.02], [0.185, -0.03]], 20), shade, x, y - 0.04, z, 1, 1, 1);
      rec.bulb = dyn(B.mesh(G.lowSphere, bulbMat(), x, y - 0.02, z, 0.07));
      return 0;
    }
    case 'lantern': case 'street': {
      // a coach lantern: an iron frame round four glass panes, a cap, a finial; on a bracket from the wall or atop a post
      const ln = new THREE.Group(); ln.position.set(x, y, z); B.root.add(ln);
      const S = style === 'street' ? 1.35 : 1;
      ln.scale.setScalar(S);
      const pane = glowing(rec, 0xf2e2b8, 80);
      B.mesh(lathe('lanternGlass', [[0.1, -0.16], [0.13, 0.14]], 4), pane, 0, 0, 0, 1, 1, 1, Math.PI / 4, ln);
      for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2; B.box('iron', Math.cos(a) * 0.115 * 1.414 / 1.414, 0, Math.sin(a) * 0.115, 0.018, 0.32, 0.018, 0, ln); }
      B.mesh(G.pyramid, 'iron', 0, 0.21, 0, 0.36, 0.14, 0.36, 0, ln);
      B.box('iron', 0, 0.145, 0, 0.3, 0.025, 0.3, 0, ln);
      B.box('iron', 0, -0.17, 0, 0.22, 0.03, 0.22, 0, ln);
      B.mesh(G.sphere, 'iron', 0, 0.31, 0, 0.05, 0.05, 0.05, 0, ln);
      B.mesh(lathe('lanternFoot', [[0.001, 0], [0.06, 0], [0.03, -0.06], [0.012, -0.1], [0.001, -0.1]], 10), 'iron', 0, -0.18, 0, 1, 1, 1, 0, ln);
      rec.bulb = dyn(B.mesh(G.lowSphere, bulbMat(), 0, 0.0, 0, 0.09, 0.12, 0.09, 0, ln));
      if (style === 'street') {
        // a fluted cast-iron post with a base, a collar and a ladder bar
        B.mesh(lathe('postBase', [[0.001, 0], [0.2, 0], [0.2, 0.08], [0.15, 0.14], [0.13, 0.5], [0.09, 0.62], [0.001, 0.62]], 12), 'iron', x, 0, z, 1, 1, 1);
        B.mesh(G.post, 'iron', x, (0.62 + y - 0.36) / 2, z, 0.1, y - 0.36 - 0.62, 0.1);
        B.mesh(lathe('collar', [[0.001, 0], [0.08, 0], [0.11, 0.04], [0.06, 0.08], [0.001, 0.08]], 12), 'iron', x, y - 0.38, z, 1, 1, 1);
        B.box('iron', x, y - 0.55, z, 0.5, 0.03, 0.03);
      } else if (nx || nz) {
        // a scrolled bracket from the wall
        rod(B, 'iron', [x - nx * 0.32, y + 0.12, z - nz * 0.32], [x, y + 0.3, z], 0.015);
        rod(B, 'iron', [x - nx * 0.32, y - 0.1, z - nz * 0.32], [x - nx * 0.05, y + 0.27, z - nz * 0.05], 0.012);
        B.box('iron', x - nx * 0.33, y + 0.0, z - nz * 0.33, nz ? 0.1 : 0.02, 0.32, nx ? 0.1 : 0.02);
      }
      return 0;
    }
    case 'works':
      if (has('works_lamp')) {
        // a real workshop pendant (assets/models): an enamelled bell with a wire guard, on its chain from the roof
        const c = ceilingOf(), k = Math.max(0.6, Math.min(1.3, (c - y) / 1.2)), y0 = y - 0.15 * k;
        piece(B, 'works_lamp', x, y0, z, k, (x * 0.37 + z * 0.61) % 1);
        rec.bulb = dyn(B.mesh(G.lowSphere, bulbMat(), x, y, z, 0.1 * k, 0.13 * k, 0.1 * k));
        return 0;
      }
      // falls through: a caged bulb where the model is not on board
    case 'cage': {
      // a bare bulb in a wire cage under a cast cap: cellars and outbuildings. Where it is told how high the ceiling is, it hangs
      // from it: on a length of conduit from a box on the ceiling, or, for a long drop, on its flex
      if (o.ceiling && o.ceiling - (y + 0.17) > 0.02) { const len = o.ceiling - (y + 0.17), flex = len > 0.7;
        B.mesh(G.post, flex ? 'black' : 'metalDark', x, y + 0.17 + len / 2, z, flex ? 0.012 : 0.026, len, flex ? 0.012 : 0.026).userData.noShadow = true;
        B.mesh(G.cyl, 'metalDark', x, o.ceiling - 0.012, z, 0.09, 0.024, 0.09); }
      B.mesh(lathe('cageCap', [[0.001, 0.06], [0.05, 0.06], [0.1, 0.02], [0.11, 0.0], [0.001, 0.0]], 14), 'metalDark', x, y + 0.12, z, 1, 1, 1);
      const glass = glowing(rec, 0xd8dcd0, 90);
      B.mesh(lathe('cageGlass', [[0.08, 0.12], [0.09, 0.05], [0.08, -0.04], [0.04, -0.09], [0.001, -0.1]], 14), glass, x, y, z, 1, 1, 1);
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4; const w = B.box('iron', x, y + 0.01, z, 0.006, 0.22, 0.2); w.rotation.y = a; w.updateMatrix(); }
      B.mesh(G.ring, 'iron', x, y - 0.03, z, 0.22, 0.22, 0.22).rotation.x = Math.PI / 2;   // (the hoop round the glass, its face down to whoever looks up at it)
      rec.bulb = dyn(B.mesh(G.lowSphere, bulbMat(), x, y + 0.01, z, 0.07, 0.09, 0.07));
      return 0;
    }
    case 'bulkhead': {
      if (has('bulkhead_lamp')) {
        // a real cast bulkhead with its guard (assets/models), its back to the wall; the glass and the lamp are put in here
        const ry = Math.atan2(nx, nz), k = o.size || 1, bx = x - nx * 0.045, bz = z - nz * 0.045;
        piece(B, 'bulkhead_lamp', bx, y - 0.215 * k, bz, k, ry);
        const glass = glowing(rec, 0xe8e6da, 70);
        B.mesh(G.sphere, glass, bx + nx * 0.006 * k, y, bz + nz * 0.006 * k, (nz ? 0.184 : 0.098) * k, 0.34 * k, (nz ? 0.098 : 0.184) * k);
        rec.bulb = dyn(B.mesh(G.lowSphere, bulbMat(), bx + nx * 0.01 * k, y, bz + nz * 0.01 * k, 0.06 * k, 0.11 * k, 0.06 * k));
        return 0;
      }
      // an oval cast bulkhead on the wall: a ribbed frame over ribbed glass
      const g = new THREE.Group(); g.position.set(x - nx * 0.06, y, z - nz * 0.06); g.rotation.y = Math.atan2(nx, nz); B.root.add(g);
      B.box('metalDark', 0, 0, -0.03, 0.34, 0.22, 0.05, 0, g);
      const glass = glowing(rec, 0xe8e6da, 70);
      const dome = B.mesh(G.sphere, glass, 0, 0, 0.0, 0.28, 0.17, 0.1, 0, g);
      for (const yy of [-0.04, 0, 0.04]) B.box('metalDark', 0, yy, 0.05, 0.27, 0.012, 0.012, 0, g);
      B.box('metalDark', 0, 0, 0.05, 0.012, 0.15, 0.012, 0, g);
      rec.bulb = dyn(B.mesh(G.lowSphere, bulbMat(), 0, 0, 0.0, 0.08, 0.06, 0.04, 0, g));
      void dome;
      return 0;
    }
  }
  return undefined;
};
/* A looking-glass, old and foxed: pale silvering with dark spots and a cloudy edge, shiny enough to catch the lamps. */
let mirrorMat = null;
BM.mirrorGlass = function () {
  if (mirrorMat) return mirrorMat;
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d'), rnd = BM.mulberry32(41);
  const gr = g.createLinearGradient(0, 0, 128, 128); gr.addColorStop(0, '#9aa4aa'); gr.addColorStop(0.5, '#6c767c'); gr.addColorStop(1, '#8a9298'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const edge = g.createRadialGradient(64, 64, 30, 64, 64, 92); edge.addColorStop(0, 'rgba(40,36,30,0)'); edge.addColorStop(1, 'rgba(40,36,30,0.75)'); g.fillStyle = edge; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 90; i++) { g.fillStyle = 'rgba(30,26,20,' + (0.2 + rnd() * 0.5) + ')'; g.beginPath(); g.arc(rnd() * 128, rnd() * 128, 0.5 + rnd() * rnd() * 4, 0, 6.3); g.fill(); }
  g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 6; g.beginPath(); g.moveTo(10, 118); g.lineTo(118, 10); g.stroke();
  const t = new THREE.CanvasTexture(c);
  mirrorMat = new THREE.MeshPhongMaterial({ map: t, color: 0xffffff, shininess: 140, specular: 0xdddddd });
  return mirrorMat;
};
/* Soft-edged damp: a stain that fades out at its edges. */
BM.softenDamp = function () {
  const m = BM.M('damp'); if (m.alphaMap) return;
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d'), rnd = BM.mulberry32(7);
  const gr = g.createRadialGradient(32, 26, 4, 32, 32, 31); gr.addColorStop(0, '#fff'); gr.addColorStop(0.55, '#999'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(0,0,0,' + rnd() * 0.4 + ')'; g.beginPath(); g.arc(rnd() * 64, rnd() * 64, 2 + rnd() * 6, 0, 6.3); g.fill(); }
  m.alphaMap = new THREE.CanvasTexture(c); m.opacity = 0.6; m.needsUpdate = true;
};
/* Moss and creeping soil, as they lie on paving: a ragged cushion that thins to nothing at its edge, with crumbs of it round about
   and bare stone showing through in places. (The patches had been flat boxes with square corners, and lay on the setts, the lane
   and the tennis court like rubber mats.) The colour is the named material's; the shape is this one mask, turned and stretched. */
BM.MAT_EXTRA = BM.MAT_EXTRA || {};
BM.MAT_EXTRA.mossPatch = [0x2c3a22, 'grass', 0.4, 2, { transparent: true, opacity: 0.95, depthWrite: false }];
BM.MAT_EXTRA.soilPatch = [0x2a1e16, 'gravel', 0.4, 2, { transparent: true, opacity: 0.95, depthWrite: false }];
/* Fallen leaves, the same way: a drift of two dozen of them, each a pointed oval lying its own way, thickest in the middle. (They had
   been flat tan cards up to 30 cm long, 260 of them on the lane and six under every tree.) */
BM.MAT_EXTRA.leafDrift = [0x6e4b24, null, 0, 2, { transparent: true, opacity: 1, depthWrite: false }];
BM.MAT_EXTRA.leafDrift2 = [0x4d2f17, null, 0, 2, { transparent: true, opacity: 1, depthWrite: false }];
/* And standing water, the same way: a pool with a soft uneven edge, lying over whatever patch of earth it stands in. (A separate
   sheet of water a hair above a patch could not be relied on to show: these patches are drawn pulled toward the eye, and from any
   distance the earth came out on top, with the water only glinting through it.) */
BM.MAT_EXTRA.puddlePatch = [0x8fb3c4, 'water', 0.15, 90, { transparent: true, opacity: 0.92, depthWrite: false }];
if (BM.PBR) BM.PBR.puddlePatch = { r: 0.1 };
const PATCH_MAT = { moss: 'mossPatch', soil: 'soilPatch', leaves: 'leafDrift', leaves2: 'leafDrift2', puddle: 'puddlePatch' };
let patchMask = null, leafMask = null, poolMask = null;
const puddleMask = () => {
  if (!poolMask) {
    const S = 128, c = document.createElement('canvas'); c.width = S; c.height = S; const g = c.getContext('2d'), rnd = BM.mulberry32(4471);
    g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 22; i++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * 20, px = 64 + Math.cos(a) * d * 1.1, py = 64 + Math.sin(a) * d, r = 20 + rnd() * 14;
      const gr = g.createRadialGradient(px, py, 0, px, py, r); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.72, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(px, py, r, 0, 6.3); g.fill(); }
    poolMask = new THREE.CanvasTexture(c);
  }
  return poolMask;
};
const softMask = () => {
  if (!patchMask) {
      const S = 128, c = document.createElement('canvas'); c.width = S; c.height = S; const g = c.getContext('2d'), rnd = BM.mulberry32(1887);
      g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
      const dab = (px, py, r, a) => { const gr = g.createRadialGradient(px, py, 0, px, py, r); gr.addColorStop(0, 'rgba(255,255,255,' + a + ')'); gr.addColorStop(0.55, 'rgba(255,255,255,' + a * 0.7 + ')'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(px, py, r, 0, 6.3); g.fill(); };
      for (let i = 0; i < 34; i++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * 30; dab(64 + Math.cos(a) * d * 1.15, 64 + Math.sin(a) * d * 0.9, 9 + rnd() * 15, 0.55 + rnd() * 0.45); }   // the cushion
      for (let i = 0; i < 150; i++) { const a = rnd() * 6.283, d = 26 + rnd() * 32; dab(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 1 + rnd() * 2.6, 0.5 + rnd() * 0.5); }                    // crumbs round it
      for (let i = 0; i < 46; i++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * 44, px = 64 + Math.cos(a) * d, py = 64 + Math.sin(a) * d, r = 1.5 + rnd() * 4.5;                          // bare stone through it
        const gr = g.createRadialGradient(px, py, 0, px, py, r); gr.addColorStop(0, 'rgba(0,0,0,' + (0.5 + rnd() * 0.5) + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(px, py, r, 0, 6.3); g.fill(); }
      patchMask = new THREE.CanvasTexture(c);
  }
  return patchMask;
};
const leavesMask = () => {
  if (!leafMask) {
    const S = 128, c = document.createElement('canvas'); c.width = S; c.height = S; const g = c.getContext('2d'), rnd = BM.mulberry32(733);
    g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 26; i++) { const a = rnd() * 6.283, d = Math.pow(rnd(), 0.8) * 50, px = 64 + Math.cos(a) * d, py = 64 + Math.sin(a) * d, len = 5 + rnd() * 3.5, wid = len * (0.42 + rnd() * 0.2), v = Math.round(150 + rnd() * 105);
      g.save(); g.translate(px, py); g.rotate(rnd() * 6.283); g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
      g.beginPath(); g.moveTo(-len, 0); g.quadraticCurveTo(0, -wid * 1.5, len, 0); g.quadraticCurveTo(0, wid * 1.5, -len, 0); g.fill(); g.restore(); }
    leafMask = new THREE.CanvasTexture(c);
  }
  return leafMask;
};
BM.softPatch = function (B, kind, x, y, z, sx, sz, ry) {
  const leaves = kind === 'leaves' || kind === 'leaves2', m = BM.M(PATCH_MAT[kind] || 'mossPatch');
  if (!m.alphaMap) {
    const pool = kind === 'puddle';
    m.alphaMap = leaves ? leavesMask() : pool ? puddleMask() : softMask(); if (leaves) m.alphaTest = 0.3;
    m.polygonOffset = true; m.polygonOffsetFactor = pool ? -4 : -2; m.polygonOffsetUnits = pool ? -4 : -2; m.needsUpdate = true;
  }
  const p = B.mesh(G.ground, m, x, y, z, sx, 1, sz, ry); p.userData.instanceOK = true; p.castShadow = false;
  return p;
};
})();
