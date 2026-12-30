/* ==========================================================================
   BLACKTHORN MANOR — 3c. REAL OBJECTS
   Furniture and other things that were modelled or scanned from real ones
   (Poly Haven, CC0), instead of being put together from boxes. The build packs
   each one into the page (assets/models): its shape thinned to a few thousand
   triangles and stored as 16-bit steps across its own bounding box, with its
   own colour, relief and gloss maps.
   A piece is set down to fill a box: the same box the game already uses for
   collisions, so nothing about where you can walk changes. Where no real piece
   suits a box, the built one (31-furniture) is drawn as before.
   ========================================================================== */
(function () {
'use strict';
const BM = window.BM;
const DATA = (window.BM_ASSETS && window.BM_ASSETS.models) || {};
const GEO = {}, MAT = {};
BM.MODELS = DATA;
BM.hasModel = id => !BM.noModels && !!DATA[id];

/* the packed shape, unpacked: centred on its own footprint and standing on y = 0 */
function unpack(id) {
  const e = DATA[id], bin = atob(e.g), n = bin.length, u8 = new Uint8Array(n);
  for (let i = 0; i < n; i++) u8[i] = bin.charCodeAt(i);
  const nv = e.nv, dv = new DataView(u8.buffer), P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), UV = new Float32Array(nv * 2);
  const I = new Uint16Array(e.ni), bb = e.bb, uv = e.uv;
  const off = [(bb[0] + bb[3]) / 2, bb[1], (bb[2] + bb[5]) / 2];
  let o = 0;
  for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) { P[i * 3 + k] = bb[k] + dv.getUint16(o, true) / 65535 * (bb[3 + k] - bb[k]) - off[k]; o += 2; }
  for (let i = 0; i < nv; i++) { for (let k = 0; k < 3; k++) N[i * 3 + k] = dv.getInt8(o + k) / 127; o += 4; }
  // (its maps are loaded the way every other picture in the game is, bottom row first: so the mapping is turned to match)
  for (let i = 0; i < nv; i++) { UV[i * 2] = uv[0] + dv.getUint16(o, true) / 65535 * (uv[2] - uv[0]); UV[i * 2 + 1] = 1 - (uv[1] + dv.getUint16(o + 2, true) / 65535 * (uv[3] - uv[1])); o += 4; }
  for (let i = 0; i < e.ni; i++) { I[i] = dv.getUint16(o, true); o += 2; }
  const g = new THREE.BufferGeometry(), uvA = new THREE.BufferAttribute(UV, 2);
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  g.setAttribute('uv', uvA); g.setAttribute('uv2', uvA);     // (the shading baked into the gloss map is read through the second set)
  g.setIndex(new THREE.BufferAttribute(I, 1));
  const w = bb[3] - bb[0], h = bb[4] - bb[1], d = bb[5] - bb[2];
  g.boundingBox = new THREE.Box3(new THREE.Vector3(-w / 2, 0, -d / 2), new THREE.Vector3(w / 2, h, d / 2));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, h / 2, 0), Math.hypot(w, h, d) / 2);
  g.userData.canonical = 'model:' + id;
  e.g = null;   // (the packed copy is not needed again)
  return g;
}
BM.modelGeo = id => GEO[id] || (GEO[id] = unpack(id));
BM.modelSize = id => { const e = DATA[id]; return e ? [e.bb[3] - e.bb[0], e.bb[4] - e.bb[1], e.bb[5] - e.bb[2]] : null; };

/* its own material: colour, relief, and one map holding baked shading (r), roughness (g) and metal (b) */
BM.modelMat = function (id) {
  if (MAT[id]) return MAT[id];
  const e = DATA[id], b8 = v => Math.round(v * 255), lite = BM.photoLite, res = e.res || [512, 512, 256];
  const arm = !lite && e.r ? BM.photoTex(e.r, [b8(e.ao === undefined ? 1 : e.ao), b8(e.rough === undefined ? 0.7 : e.rough), b8(e.metal || 0)], false, 2, res[2]) : null;
  const m = new THREE.MeshStandardMaterial({
    map: BM.photoTex(e.a, (e.mean || [0.5, 0.5, 0.5]).map(b8), true, 4, res[0]),
    normalMap: !lite && e.n ? BM.photoTex(e.n, [128, 128, 255], false, 2, res[1]) : null,
    aoMap: arm, roughnessMap: arm, metalnessMap: arm,
    roughness: arm ? 1 : (e.rough === undefined ? 0.7 : e.rough), metalness: arm ? 1 : (e.metal || 0),
  });
  if (e.alpha) { m.alphaTest = 0.5; m.side = THREE.DoubleSide; }
  m.name = 'model:' + id; m.userData.model = id;
  return MAT[id] = m;
};

/* Set a piece down in a box (sx wide, sy high, sz deep, centred on cx, cz and standing on y0), turned to face `ry`
   (0: its front looks along +z). How it fills the box, o.fit:
     'box'   its top is level with the box's, so whatever stands on it still does; its width and depth give towards
             the box's, but never more than `stretch` (1.3) out of its true proportions;
     'true'  it stays the size it really is (a chair is a chair's size, whatever room was left for it): made smaller
             only where it would stand more than a hand's width out of the box, and larger only as far as `max` (1)
             allows; `stretch` (1: none) lets it give in width and depth as above;
   and where that leaves it shallower than the box, o.back (a unit [x, z]) says which side it stands against.
   Null where the box asks too much of it: smaller than `min` (0.8) of its real size, or further out of shape. */
BM.Builder.prototype.model = function (id, cx, y0, cz, sx, sy, sz, ry, o) {
  if (!BM.hasModel(id)) return null;
  o = o || {}; ry = ry || 0;
  const [w, h, d] = BM.modelSize(id), real = o.fit === 'true', lim = o.stretch || (real ? 1 : 1.3);
  const q = Math.round(ry / (Math.PI / 2)), side = Math.abs(q % 2) === 1;
  const bx = side ? sz : sx, bz = side ? sx : sz;       // the box, in the piece's own frame
  const within = (v, s) => Math.max(s / lim, Math.min(s * lim, v));
  let kx, ky, kz;
  if (real) { ky = Math.min(o.max || 1, Math.min(bx / w, bz / d) * 1.12); if (ky < (o.min || 0.8)) return null; kx = within(bx / w, ky); kz = within(bz / d, ky); }
  else {
    ky = sy / (h * (DATA[id].top || 1)); kx = within(bx / w, ky); kz = within(bz / d, ky);   // (its flat top, not a rim or a rail above it, comes level with the box's)
    // if that still leaves it standing well out of the box, it is made smaller in plan instead
    const over = Math.max(kx * w / bx, kz * d / bz) / 1.12;
    if (over > 1) { kx /= over; kz /= over; }
  }
  // (its width and depth keep within the same bound of each other; and if the box asks more of it than that, it is not used)
  if (kx > kz * lim) kx = kz * lim; else if (kz > kx * lim) kz = kx * lim;
  if (Math.max(kx, ky, kz) > Math.min(kx, ky, kz) * lim * 1.005) return null;
  let px = cx, pz = cz;
  if (o.back) {
    const slackX = Math.max(0, sx - (side ? kz * d : kx * w)), slackZ = Math.max(0, sz - (side ? kx * w : kz * d));
    px += o.back[0] * slackX / 2; pz += o.back[1] * slackZ / 2;
  }
  const m = this.mesh(BM.modelGeo(id), BM.modelMat(id), px, y0 + (o.lift || 0), pz, kx, ky, kz, ry, o.parent);
  m.userData.model = id;
  return m;
};

/* A small real thing set down where it is told: an ornament on a table, a pan on a shelf, a case on the floor. It keeps
   its true proportions, `k` times its real size, and stands on `y`. Small things throw no shadow of their own and are
   not drawn from further off than they could be made out (o.reach, or by their size). Whatever stands on a piece of
   furniture is counted with the built things there when the furniture is settled (`gather`, below). */
BM.Builder.prototype.prop = function (id, x, y, z, k, ry, o) {
  if (!BM.hasModel(id)) return null;
  o = o || {}; k = k || 1;
  const [w, h, d] = BM.modelSize(id), size = Math.max(w, h, d) * k;
  // (o.lay: it lies on its back, its face up, the middle of it over x, z: a watch on a desk, a case on a stand)
  if (o.lay) { const r = ry || 0; x += h * k / 2 * Math.sin(r); z += h * k / 2 * Math.cos(r); y += d * k / 2; o.tilt = -Math.PI / 2; }
  const m = this.mesh(BM.modelGeo(id), BM.modelMat(id), x, y, z, k, k, k, ry || 0, o.parent);
  m.userData.model = id; m.userData.prop = true;
  if (o.shadow === undefined ? size < 0.8 : !o.shadow) m.userData.noShadow = true;
  if (o.reach !== 0) m.userData.reach = o.reach || Math.round(7 + size * 16);
  if (o.tilt || o.roll) { m.rotation.set(o.tilt || 0, ry || 0, o.roll || 0, 'YXZ'); m.updateMatrix(); }
  if (o.hung) m.userData.hung = true;            // (on a wall, from a hook: it does not stand on anything)
  if (o.with) m.userData.with = o.with;          // (what goes with it when it is set down: its flame, its glass)
  return m;
};

/* Small real things are put down by eye. This lets each come to rest on what is really under it — the table top, the
   cloth on the table, the carpet — a short way only (a correction, not a fall), taking with it whatever belongs to it.
   What finds nothing under it is listed (stats.air), and the tests read the list. */
BM.restProps = function (B) {
  const stats = { props: 0, moved: 0, air: [] }, box = new THREE.Box3(), v = new THREE.Vector3();
  for (const z in B.zones) {
    const root = B.zones[z]; root.updateMatrixWorld(true);
    const tops = [], props = [];
    root.traverse(o => {
      if (!o.isMesh || !o.geometry) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
      const e = { o, x0: box.min.x, x1: box.max.x, y0: box.min.y, y1: box.max.y, z0: box.min.z, z1: box.max.z };
      if (o.userData.prop) props.push(e);
      const m = o.material;
      // (nothing rests on a flame, a pane of glass, a stain on the wall, a pool of light)
      if (o.userData.dynamic || !m || m.isMeshBasicMaterial || m.transparent || /^(glass|water|cobweb|damp|peel|plant:)/.test(m.name || '')) return;
      if (!(e.y1 > -1e6 && e.y1 < 1e6)) return;                      // (a shape gone wrong is nothing to stand on)
      tops.push(e);
    });
    for (const p of props) {
      stats.props++;
      const u = p.o.userData; if (u.hung) continue;
      const cx = (p.x0 + p.x1) / 2, cz = (p.z0 + p.z1) / 2; let top = null;
      for (const t of tops) {
        if (t.o === p.o || (u.with && u.with.includes(t.o))) continue;
        if (cx < t.x0 || cx > t.x1 || cz < t.z0 || cz > t.z1 || t.y1 < p.y0 - 0.14 || t.y1 > p.y0 + 0.07) continue;
        if (top === null || t.y1 > top) top = t.y1;
      }
      if (top === null) { stats.air.push(u.model + ' at ' + cx.toFixed(2) + ', ' + p.y0.toFixed(2) + ', ' + cz.toFixed(2)); continue; }
      const dy = top - p.y0; if (Math.abs(dy) < 0.002) continue;
      // (a thing made of several parts in a group of its own moves as one: the group; else the piece and what goes with it)
      let mover = p.o; while (mover.parent && mover.parent !== root) mover = mover.parent;
      for (const m of [mover].concat(mover === p.o ? u.with || [] : [])) {
        m.position.y += dy / (m.parent ? m.parent.getWorldScale(v).y || 1 : 1); m.updateMatrix(); m.updateMatrixWorld(true);
      }
      p.y0 += dy; p.y1 += dy; stats.moved++;
    }
  }
  return stats;
};

/* A rock filling a box (any shape will do for a rock), and a barrel standing in one: null where there is no real one. */
BM.Builder.prototype.rock = function (x, y0, z, sx, sy, sz, ry) {
  if (!BM.hasModel('boulder_01')) return null;
  const [w, h, d] = BM.modelSize('boulder_01'), m = this.mesh(BM.modelGeo('boulder_01'), BM.modelMat('boulder_01'), x, y0, z, sx / w, sy / h, sz / d, ry || 0);
  m.userData.model = 'boulder_01';
  return m;
};
BM.Builder.prototype.barrel = function (x, y0, z, w, h, ry) { return this.model('wine_barrel_01', x, y0, z, w, h, w, ry || 0, { fit: 'box' }); };

/* ---- which real piece stands in for a piece of furniture, by its name, its room and its box ----
   fit: as above. face: how it is turned —
     'case'  its back to the nearest wall (cupboards, chests, consoles);
     'seat'  its back to the wall behind it, or else turned to the fire or the table;
     'chair' facing the table it is drawn up to, or else with its back to the wall;
     'bed'   its head to the headboard on the wall, the wall itself, or the bedside table;
     'long'  it has no front: its length lies along the box's. */
const SEAT = { fit: 'true', face: 'seat' }, SOFA = { fit: 'true', face: 'seat', max: 1.1, stretch: 1.25 }, CHAIR = { fit: 'true', face: 'chair' };
const PAINTED = { fit: 'true', face: 'chair', min: 0.72, max: 0.8 };
const CASE = { fit: 'box', face: 'case', stretch: 1.5 }, LONG = { fit: 'box', face: 'long' }, STOOL = { fit: 'true', face: 'long' };
const REAL = [
  [/^sofa$|^settee$/, q => q.room === 'drawing' ? 'sofa_03' : 'sofa_02', SOFA],
  [/^chaise$/, 'vintage_day_bed', SOFA],
  [/^(lodge )?armchair$|^reading chair$/, q => /drawing|annexe flat/.test(q.room) ? 'ArmChair_01' : 'GreenChair_01', SEAT],
  // (the two at the ends of the long table are tall carved ones)
  [/^dining chair$/, q => q.sy > 1 ? 'WoodenChair_01' : 'dining_chair_02', q => q.sy > 1 ? { fit: 'true', face: 'chair', min: 0.66, max: 0.66 } : CHAIR],
  // (the painted one is a big farmhouse chair: it is used a size smaller)
  [/^chair$/, q => /attic|bathroom/.test(q.room) ? 'painted_wooden_chair_02' : 'gallinera_chair', q => /attic|bathroom/.test(q.room) ? PAINTED : CHAIR],
  [/^kitchen chair$/, 'painted_wooden_chair_02', PAINTED],
  [/^(lodge|winder's) stool$/, 'wooden_stool_01', STOOL],
  [/^hall table$/, 'WoodenTable_03', CASE],
  [/^(console|serving) table$|^sideboard$/, 'ClassicConsole_01', CASE],
  [/^tea table$/, 'gothic_coffee_table', { fit: 'box', face: 'long', stretch: 1.35 }],
  [/^table$|^dining table$|^lodge desk$/, q => Math.max(q.sx, q.sz) <= 2 ? 'wooden_table_02' : null, { fit: 'box', face: 'long', stretch: 1.45 }],
  [/^lamp stand$|^(hall|library|gallery|cellar|bedside) stand$|^stand$|^(landing|nursery|side) table$/, q => q.sy >= 0.62 && Math.max(q.sx, q.sz) <= 0.55 ? 'side_table_tall_01' : q.sy < 0.5 ? 'small_wooden_table_01' : null, { fit: 'box', face: 'long', stretch: 1.6 }],
  [/^bedside table$/, 'ClassicNightstand_01', CASE],
  [/^wardrobe$|^linen press$/, 'GothicCabinet_01', CASE],
  [/^chest of drawers$|^(drinks|lodge) cabinet$/, 'GothicCommode_01', CASE],
  [/^dressing table$/, 'WoodenTable_03', CASE],
  [/^washstand$/, 'painted_wooden_cabinet', CASE],
  [/^bed$/, q => Math.min(q.sx, q.sz) >= 1.5 ? 'GothicBed_01' : null, { fit: 'true', face: 'bed', max: 1.08, stretch: 1.22 }],
  [/^servant bed$/, 'iron_bedstead', { fit: 'true', face: 'bed', max: 1.0, stretch: 1.15 }],
  [/^trunk$|^toy chest$|^linen chest$|^tack chest$/, 'treasure_chest', CASE],
  [/^(garden |yard )?bench$/, 'WoodenTable_01', LONG],
  [/^(hall )?settle$/, 'painted_wooden_bench', { fit: 'true', face: 'case', max: 1.15, stretch: 1.4 }],
];
function realFor(q) {
  const n = (q.name || '').toLowerCase();
  for (const [re, id, how] of REAL) {
    if (!re.test(n)) continue;
    const m = typeof id === 'function' ? id(q) : id;
    return m && BM.hasModel(m) ? Object.assign({ id: m }, typeof how === 'function' ? how(q) : how) : null;
  }
  return null;
}

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
/* the nearest wall standing beside a box: which way it lies, and how far off. A wall here is a thin, long piece of
   one (not a pillar, nor a piano under a sheet) that the box stands alongside for a good part of its width. */
function nearWall(P, q, reach, dirs) {
  let best = null;
  const x0 = q.cx - q.sx / 2, x1 = q.cx + q.sx / 2, z0 = q.cz - q.sz / 2, z1 = q.cz + q.sz / 2;
  for (const w of P.walls) {
    if (w.kind !== 'wall' || !w.enabled || w.y0 > q.y0 + 0.6 || w.y1 < q.y0 + 0.3) continue;
    for (const [nx, nz] of dirs) {
      const thick = nx ? w.x1 - w.x0 : w.z1 - w.z0, len = nx ? w.z1 - w.z0 : w.x1 - w.x0;
      if (thick > 0.7 || len < 0.6) continue;
      const lap = nx ? Math.min(z1, w.z1) - Math.max(z0, w.z0) : Math.min(x1, w.x1) - Math.max(x0, w.x0);
      if (lap < 0.4 * (nx ? q.sz : q.sx)) continue;
      const gap = nx ? (nx > 0 ? w.x0 - x1 : x0 - w.x1) : (nz > 0 ? w.z0 - z1 : z0 - w.z1);
      if (gap < -0.1 || gap > reach) continue;
      if (!best || gap < best.gap) best = { n: [nx, nz], gap };
    }
  }
  return best;
}
/* the nearest piece of furniture of some kind, on the same floor: the way to it */
function nearest(P, q, re, reach, inSight, low, edge) {
  let best = null, bd = reach * reach;
  for (const f of P.furniture) {
    if (f === q.w || !re.test(f.tag || '') || Math.abs(f.y0 - q.y0) > 1.5 || (low && f.y1 - f.y0 > low)) continue;
    // (to its middle; or with `edge` to the nearest part of it: a chair half way down a long table faces the table, not its middle)
    const fx = edge ? Math.max(f.x0, Math.min(f.x1, q.cx)) : (f.x0 + f.x1) / 2, fz = edge ? Math.max(f.z0, Math.min(f.z1, q.cz)) : (f.z0 + f.z1) / 2, dx = fx - q.cx, dz = fz - q.cz, d = dx * dx + dz * dz;
    if (d >= bd || d < 1e-6) continue;
    if (inSight && P.occluded(q.cx, q.y0 + 1.2, q.cz, fx, q.y0 + 1.2, fz, 1.2)) continue;   // (not the one through the wall)
    bd = d; best = [dx, dz];
  }
  return best;
}
const toward = (v, dirs) => { let best = dirs[0], bd = -1e9; for (const d of dirs) { const k = d[0] * v[0] + d[1] * v[1]; if (k > bd) { bd = k; best = d; } } return best; };

function place(B, q) {
  const r = q.r, P = B.phys, long = q.sx > q.sz * 1.2 ? 'x' : q.sz > q.sx * 1.2 ? 'z' : null;
  const across = long === 'x' ? [[0, 1], [0, -1]] : long === 'z' ? [[1, 0], [-1, 0]] : DIRS;   // the ways a long piece can face
  const [mw, , md] = BM.modelSize(r.id);
  let f = null, back = null;
  if (r.face === 'chair') {
    const t = nearest(P, q, /table|desk/, 3.2, false, 0, true);
    if (t) f = toward(t, DIRS);
    else { const wl = nearWall(P, q, 1.2, DIRS); if (wl) f = [-wl.n[0], -wl.n[1]]; }
  } else if (r.face === 'bed') {
    const ends = long === 'x' ? [[1, 0], [-1, 0]] : [[0, 1], [0, -1]];
    const hb = nearest(P, q, /headboard/, 2.2), wl = nearWall(P, q, 1.4, ends), bs = nearest(P, q, /bedside/, 2.6);
    const head = hb ? toward(hb, ends) : wl ? wl.n : bs ? toward(bs, ends) : ends[1];
    f = [-head[0], -head[1]];
  } else if (r.face === 'long') {
    // (its own length along the box's)
    f = (long === 'z') === (mw >= md) ? [1, 0] : [0, 1];
  } else {
    const wl = nearWall(P, q, r.face === 'seat' ? 0.9 : 1.3, across);
    if (wl) { f = [-wl.n[0], -wl.n[1]]; back = wl.n; }
    else if (r.face === 'seat') { const t = nearest(P, q, /fireplace/, 9, true) || nearest(P, q, /table$/, 4.5, false, 0.56); if (t) f = toward(t, across); }   // (the fire, or the low table they are drawn up to)
  }
  if (!f) f = long === 'z' ? [1, 0] : [0, 1];
  const m = B.model(r.id, q.cx, q.y0, q.cz, q.sx, q.sy, q.sz, Math.atan2(f[0], f[1]), { fit: r.fit, stretch: r.stretch, min: r.min, max: r.max, back, parent: q.root });
  if (m) { m.userData.real = q.name; m.userData.box = [q.cx, q.y0, q.cz, q.sx, q.sy, q.sz]; }
  return m;
}

/* What is standing on each box, now the house is built: `on` its top, `in` it (lying on a seat, a bed), and whether
   it is under a dust sheet. One pass over everything built, with the boxes in a coarse grid. */
function gather(B, Q) {
  const cell = 2, grid = new Map(), key = (i, j) => (i + 2048) * 4096 + (j + 2048);
  for (const q of Q) {
    q.on = []; q.in = 0; q.sheet = false; q.papers = [];
    for (let i = Math.floor((q.cx - q.sx / 2 - 0.1) / cell); i <= Math.floor((q.cx + q.sx / 2 + 0.1) / cell); i++)
      for (let j = Math.floor((q.cz - q.sz / 2 - 0.1) / cell); j <= Math.floor((q.cz + q.sz / 2 + 0.1) / cell); j++) { const k = key(i, j); let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(q); }
  }
  const box = new THREE.Box3(), c = new THREE.Vector3(), s = new THREE.Vector3();
  for (const z in B.zones) {
    const root = B.zones[z];
    root.updateMatrixWorld(true);
    root.traverse(o => {
      if (!o.isMesh || (o.userData.model && !o.userData.prop)) return;     // (the real furniture itself is not standing on anything; a real ornament is)
      const e = o.matrixWorld.elements, l = grid.get(key(Math.floor(e[12] / cell), Math.floor(e[14] / cell)));
      if (!l) return;
      let done = false;
      for (const q of l) {
        const top = q.y0 + q.sy;
        if (Math.abs(e[12] - q.cx) > q.sx / 2 + 0.3 || Math.abs(e[14] - q.cz) > q.sz / 2 + 0.3 || e[13] < q.y0 - 0.3 || e[13] > top + 1.2) continue;
        if (!done) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); box.getCenter(c); box.getSize(s); done = true; }
        if (Math.abs(c.x - q.cx) > q.sx / 2 + 0.02 || Math.abs(c.z - q.cz) > q.sz / 2 + 0.02) continue;
        if (s.x > q.sx + 0.4 || s.z > q.sz + 0.4) continue;     // (a carpet, a floor, the wall behind)
        if (o.material.name === 'dustSheet') { if (box.max.y > q.y0 + 0.2 && box.min.y < top) q.sheet = true; }
        else if (box.min.y >= top - 0.08 && box.min.y <= top + (o.userData.prop ? 0.07 : 0.015)) q.on.push(c.x, c.z);   // (a real ornament set down a little high still stands there: restProps)
        else if (box.min.y > q.y0 + 0.2 && box.min.y < top - 0.08 && box.max.y < top + 0.4) { if (o.userData.paper) q.papers.push(o); else q.in++; }   // (a paper left on a seat is laid on the real seat: below)
      }
    });
  }
}
/* Will the real piece carry what stands on the box? Its flat top covers only so much of its plan (assets/models:
   `cover`, across its width and its depth, as a rectangle or an oval). */
function carries(m, q) {
  const e = DATA[m.userData.model], cv = e.cover || [1, 1, 0], [w, , d] = BM.modelSize(m.userData.model);
  const cs = Math.cos(m.rotation.y), sn = Math.sin(m.rotation.y);
  for (let i = 0; i < q.on.length; i += 2) {
    const dx = q.on[i] - m.position.x, dz = q.on[i + 1] - m.position.z;
    const lx = (dx * cs - dz * sn) / (m.scale.x * w / 2), lz = (dx * sn + dz * cs) / (m.scale.z * d / 2);
    if (cv[2] ? Math.pow(lx / (cv[0] + 0.03), 2) + Math.pow(lz / (cv[1] + 0.03), 2) > 1 : Math.abs(lx) > cv[0] + 0.03 || Math.abs(lz) > cv[1] + 0.03) return false;
  }
  return true;
}

/* The furniture call asks here first. A piece is settled once the whole house is built, when every wall, table and
   fireplace it might turn to is there to be found, and everything that will stand on it is standing there: it is the
   real one if that will carry all of it, and the built one (`built` draws it) if not: under a dust sheet, with
   something lying on its seat, or with a kettle that would hang in the air past the end of a shorter top. */
BM.Builder.prototype.realPiece = function (name, w, cx, cz, y0, sx, sy, sz, built) {
  if (this.realSettled) return false;
  const q = { name, w, cx, cz, y0, sx, sy, sz, built, room: this.room || '', zone: this.zone, root: this.root };
  q.r = realFor(q);
  if (!q.r) return false;
  (this.realQueue || (this.realQueue = [])).push(q);
  return true;
};
/* The top of a real piece under a point: the highest part of it below the height `under`, found in the piece's own
   triangles (its box would give the tips of its finials). */
function topUnder(m, x, z, under) {
  const P = m.geometry.attributes.position, I = m.geometry.index; if (!I) return null;
  m.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(m.matrixWorld).invert(), q = new THREE.Vector3(x, under, z).applyMatrix4(inv); let best = -Infinity;
  for (let i = 0; i < I.count; i += 3) {
    const a = I.getX(i), b = I.getX(i + 1), c = I.getX(i + 2);
    const ax = P.getX(a), az = P.getZ(a), bx = P.getX(b), bz = P.getZ(b), cx = P.getX(c), cz = P.getZ(c);
    const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(d) < 1e-12) continue;
    const u = ((bz - cz) * (q.x - cx) + (cx - bx) * (q.z - cz)) / d, v = ((cz - az) * (q.x - cx) + (ax - cx) * (q.z - cz)) / d, w = 1 - u - v;
    if (u < 0 || v < 0 || w < 0) continue;
    const y = u * P.getY(a) + v * P.getY(b) + w * P.getY(c); if (y > best && y < q.y) best = y;
  }
  return best === -Infinity ? null : new THREE.Vector3(q.x, best, q.z).applyMatrix4(m.matrixWorld).y;
}
/* A paper left lying on a seat: put it on the real seat, wherever that is under it. */
function layOn(m, paper) {
  paper.updateMatrixWorld(true);
  const p = new THREE.Vector3().setFromMatrixPosition(paper.matrixWorld), top = topUnder(m, p.x, p.z, p.y + 0.3);
  if (top === null) return;
  paper.position.y += top + 0.0026 - p.y; paper.updateMatrix(); paper.updateMatrixWorld(true);
}
/* Every loose note comes to rest: on the highest thing under it (a built top, or a real piece's own top), a hair
   above it. They had been set a finger's breadth over where the tops were thought to be, and hung there. */
BM.settleNotes = function (B) {
  const notes = B.notes || [], stats = { notes: notes.length, moved: 0, air: [] }; if (!notes.length) return stats;
  const G = BM.G, box = new THREE.Box3(), inv = new THREE.Matrix4(), q = new THREE.Vector3(), p = new THREE.Vector3(), tops = [];
  for (const z in B.zones) { const root = B.zones[z]; root.updateMatrixWorld(true);
    root.traverse(o => {
      if (!o.isMesh || !o.visible || !o.geometry || o.userData.dynamic || o.userData.paper) return;
      const m = o.material; if (!m || m.isMeshBasicMaterial || m.isShaderMaterial || m.transparent || /^(glass|water|cobweb|damp|peel|plant:)/.test(m.name || '')) return;
      const real = o.userData.model && o.geometry.index, flat = o.geometry === G.box || o.geometry === G.ground || o.geometry === G.cyl;
      if (!real && !flat) return;
      const e = o.matrixWorld.elements;
      if (flat && Math.abs(e[1]) + Math.abs(e[4]) + Math.abs(e[6]) + Math.abs(e[9]) > 1e-6) return;          // (standing level, whichever way it is turned)
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
      tops.push({ o, real, x0: box.min.x, x1: box.max.x, y0: box.min.y, y1: box.max.y, z0: box.min.z, z1: box.max.z });
    }); }
  for (const n of notes) {
    n.updateMatrixWorld(true); p.setFromMatrixPosition(n.matrixWorld); const under = p.y - 0.002; let best = -Infinity;
    for (const [dx, dz] of [[0, 0], [0.05, 0.07], [-0.05, 0.07], [0.05, -0.07], [-0.05, -0.07]]) {             // (its middle, and four places about it: a slatted bench has gaps)
      const x = p.x + dx, z = p.z + dz;
      for (const t of tops) {
        if (x < t.x0 || x > t.x1 || z < t.z0 || z > t.z1 || t.y0 > under + 0.012 || t.y1 < under - 0.3) continue;
        let top;
        if (t.real) { top = topUnder(t.o, x, z, under + 0.012); if (top === null) continue; }
        else { inv.copy(t.o.matrixWorld).invert(); q.set(x, p.y, z).applyMatrix4(inv);
          if (t.o.geometry === G.cyl ? q.x * q.x + q.z * q.z > 0.25 : Math.abs(q.x) > 0.5 || Math.abs(q.z) > 0.5) continue; top = t.y1; }
        if (top < under + 0.012 && top > under - 0.3 && top > best) best = top;
      }
    }
    if (best === -Infinity) { stats.air.push(p.x.toFixed(2) + ', ' + p.y.toFixed(2) + ', ' + p.z.toFixed(2)); continue; }
    const dy = best + 0.0006 - under; if (Math.abs(dy) < 1e-4) continue;
    n.position.y += dy; n.updateMatrix(); n.updateMatrixWorld(true); stats.moved++;
  }
  return stats;
};
BM.settleReal = function (B) {
  const Q = B.realQueue || [], stats = { real: 0, built: 0, why: [] };
  B.realQueue = null; B.realSettled = true;
  if (!Q.length) return stats;
  gather(B, Q);
  for (const q of Q) {
    let why = q.sheet ? 'under a dust sheet' : q.r.fit === 'true' && (q.in || q.on.length) ? 'something lies on it' : '';
    let m = why ? null : place(B, q);
    if (!m && !why) why = 'the box would pull it out of shape';
    else if (m && !carries(m, q)) { m.parent.remove(m); m = null; why = 'its top is too small for what stands there'; }
    if (m) { stats.real++; for (const p of q.papers) layOn(m, p); continue; }
    stats.why.push(q.name + ' (' + q.room + '): ' + why);
    const zone = B.zone, room = B.room;
    B.zone = q.zone; B.room = q.room;
    try { q.built(); } finally { B.zone = zone; B.room = room; }
    stats.built++;
  }
  return stats;
};
})();
