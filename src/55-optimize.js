/* ==========================================================================
   BLACKTHORN MANOR — 9. PERFORMANCE
   Start-up: de-duplicate geometry and materials, then merge any 12+ static
   copies of the same geometry+material in a zone into one InstancedMesh.
   Runtime: adaptive quality on the MEDIAN frame time.
   ========================================================================== */
(function () {
'use strict';
const BM = window.BM;

function geoKey(g) {
  if (g.userData && g.userData.canonical) return 'canon:' + g.userData.canonical;
  if (g.parameters) return g.type + ':' + JSON.stringify(g.parameters);
  return null;
}
function matKey(m) {
  if (m.isShaderMaterial || m.userData.unique) return null;
  const c = m.color ? m.color.getHexString() : '';
  const e = m.emissive ? m.emissive.getHexString() : '';
  const s = BM.surfaceOf && BM.surfaceOf(m);   // how it is drawn: the photographed relief and gloss, whose space it is laid in
  return [m.type, c, e, m.map ? m.map.uuid : '', m.transparent, m.opacity, m.side, m.blending, m.depthWrite, m.depthTest,
    m.shininess, m.roughness, m.metalness, m.userData.texScale || 0, m.vertexColors, m.wireframe,
    s ? [s.normal ? s.normal.uuid : '', s.arm ? s.arm.uuid : '', s.local ? 1 : 0, s.weather ? 1 : 0, s.sway ? s.sway.base + '/' + s.sway.amount : 0].join(',') : ''].join('|');
}

/* Replace geometries and materials that are equal in all but identity. */
BM.dedupe = function (root) {
  const geos = new Map(), mats = new Map();
  let geoMerged = 0, matMerged = 0;
  root.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh) return;
    const gk = geoKey(o.geometry);
    if (gk) {
      const have = geos.get(gk);
      if (!have) geos.set(gk, o.geometry);
      else if (have !== o.geometry) { o.geometry = have; geoMerged++; }
    }
    if (o.userData.dynamic) return; // per-object materials that animate
    const mk = matKey(o.material);
    if (mk) {
      const have = mats.get(mk);
      if (!have) mats.set(mk, o.material);
      else if (have !== o.material) { o.material = have; matMerged++; }
    }
  });
  return { geoMerged, matMerged, uniqueGeometries: geos.size, uniqueMaterials: mats.size };
};

/* Merge 12+ static copies of the same geometry+material into an InstancedMesh. */
const UPY = new THREE.Vector3(0, 1, 0);
BM.instance = function (zoneGroup, min) {
  min = min || 12;
  const groups = new Map();
  for (const o of zoneGroup.children) {
    if (!o.isMesh || o.isInstancedMesh || o.userData.dynamic || o.userData.mirror || o.matrixAutoUpdate) continue;
    if (o.material.transparent && !o.userData.glass && !o.userData.instanceOK) continue;
    const k = o.geometry.uuid + '|' + o.material.uuid;
    let l = groups.get(k); if (!l) groups.set(k, l = []);
    l.push(o);
  }
  let made = 0, absorbed = 0;
  const one = (list, geo, cull) => {
    const im = new THREE.InstancedMesh(geo, list[0].material, list.length);
    if (list[0].customDepthMaterial) im.customDepthMaterial = list[0].customDepthMaterial;   // (leaves throw their own cut-out shadow)
    if (list[0].userData.noShadow) im.userData.noShadow = true;
    if (list[0].userData.noSun) im.userData.noSun = true;
    list.forEach((m, i) => { m.updateMatrix(); im.setMatrixAt(i, m.matrix); });
    im.instanceMatrix.needsUpdate = true;
    im.castShadow = list.some(m => m.castShadow); im.receiveShadow = true;
    im.frustumCulled = cull;
    im.userData.instanced = list.length;
    im.matrixAutoUpdate = false; im.updateMatrix();
    for (const m of list) zoneGroup.remove(m);
    zoneGroup.add(im);
    made++; absorbed += list.length;
  };
  for (const list of groups.values()) {
    // plants go to the field (33-plants), which draws of each kind only the copies in view, the far ones in a simpler
    // form: every kind planted often, and any big tree however few of it there are
    { const g0 = list[0].geometry, c0 = (g0.userData && g0.userData.canonical) || '';
      if (BM.plantField && /^plant:/.test(c0) && g0.index && (list.length >= min || g0.index.count / 3 >= 1500) && BM.plantField.add(zoneGroup, list)) { made++; absorbed += list.length; continue; } }
    if (list.length < min) continue;
    const g = list[0].geometry, canon = (g.userData && g.userData.canonical) || '';
    const heavy = /^plant:/.test(canon) && g.index && g.index.count / 3 * list.length > 40000, piece = /^model:/.test(canon) && !!g.index;
    if (!heavy && !piece) { one(list, g, false); continue; }
    // The trees are the one thing here with enough triangles for it to matter which of them are in view: they are
    // instanced by the patch of ground they stand on, each patch with its own bounds, so a patch behind you is not drawn.
    // (The patches share the one set of buffers; only the bounds are their own.)
    // The real pieces (32-models) go the same way: a scanned lamp post or a mossed stone is thousands of triangles where
    // the thing it replaced was a dozen, and there are lamp posts all over the estate and stones the length of the lane.
    // Their patches are laid so that the house sits whole inside one (a set of chairs is not cut in two down the hall).
    const cells = new Map(), off = piece ? 32 : 0;
    if (!g.boundingSphere) g.computeBoundingSphere();
    const R = g.boundingSphere;
    for (const m of list) { const k = Math.floor((m.position.x + off) / 64) + ',' + Math.floor((m.position.z + off) / 64); let l = cells.get(k); if (!l) cells.set(k, l = []); l.push(m); }
    for (const l of cells.values()) {
      const c = new THREE.Vector3(), q = new THREE.Vector3(); let r = 0;
      const centre = piece ? m => (m.updateMatrix(), q.copy(R.center).applyMatrix4(m.matrix))      // (a windfall lies at a tilt: the whole placing, not just the turn)
        : m => q.copy(R.center).multiply(m.scale).applyAxisAngle(UPY, m.rotation.y).add(m.position);
      for (const m of l) c.add(centre(m)); c.divideScalar(l.length);
      for (const m of l) r = Math.max(r, centre(m).distanceTo(c) + R.radius * Math.max(Math.abs(m.scale.x), Math.abs(m.scale.y), Math.abs(m.scale.z)));
      const sg = new THREE.BufferGeometry(); sg.setIndex(g.index); for (const k in g.attributes) sg.setAttribute(k, g.attributes[k]);
      sg.userData = Object.assign({}, g.userData, { shared: true }); sg.boundingSphere = new THREE.Sphere(c, r * 1.03 + 0.5);
      one(l, sg, true);
      // how far off a patch of real pieces is still worth drawing: as far as its builder said (the brash on the floor of
      // the wood), or, for small things, as far as a single one of them would be (the details below); big things, always
      if (piece) {
        const im = zoneGroup.children[zoneGroup.children.length - 1];
        let reach = 0, size = 0;
        for (const m of l) { reach = Math.max(reach, m.userData.reach || 0); size = Math.max(size, R.radius * Math.max(Math.abs(m.scale.x), Math.abs(m.scale.y), Math.abs(m.scale.z))); }
        if (!reach && size <= 0.9) reach = 16 + size * 70;
        if (reach) im.userData.patch = { x: c.x, y: c.y, z: c.z, d: sg.boundingSphere.radius + reach };
      }
    }
  }
  return { made, absorbed };
};

/* The moving parts — sashes, door leaves, shutters, curtains, knobs — can't be baked into the static
   instancing, but most of them stand still nearly all the time and come in many identical copies. Each
   set of identical moving parts becomes one InstancedMesh whose instance matrices are copied from the
   real parts every frame. The real parts stay where they are (the game moves and hides them as it
   always has) but move to a layer no camera draws. */
const HIDDEN_LAYER = 31;
BM.instanceDynamic = function (game, min) {
  min = min || 3;
  const sets = [];
  for (const z in game.B.zones) {
    const zg = game.B.zones[z], groups = new Map();
    zg.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || !o.userData.dynamic || o === zg) return;
      const m = o.material;
      if (!m || Array.isArray(m) || m.isShaderMaterial || m.isMeshBasicMaterial || m.transparent) return;   // lamps, glows, glass: left as they are
      if (!o.geometry.userData || !o.geometry.userData.canonical || o.userData.noInstance || o.userData.mirror) return;
      const k = o.geometry.uuid + '|' + m.uuid;
      let l = groups.get(k); if (!l) groups.set(k, l = []);
      l.push(o);
    });
    for (const list of groups.values()) {
      if (list.length < min) continue;
      const im = new THREE.InstancedMesh(list[0].geometry, list[0].material, list.length); if (list[0].customDepthMaterial) im.customDepthMaterial = list[0].customDepthMaterial;   // (leaves throw their own cut-out shadow)
    if (list[0].userData.noShadow) im.userData.noShadow = true;
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      im.frustumCulled = false; im.castShadow = list.some(o => o.castShadow); im.receiveShadow = true;
      im.matrixAutoUpdate = false; im.updateMatrix();
      im.userData.dynamicInstances = true; im.userData.sources = list;
      for (const o of list) o.layers.set(HIDDEN_LAYER);
      zg.add(im);
      sets.push({ im, list, zg });
    }
  }
  game.dynInstances = sets;
  BM.updateDynamicInstances(game, true);
  return { sets: sets.length, absorbed: sets.reduce((n, s) => n + s.list.length, 0) };
};
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
BM.updateDynamicInstances = function (game, force) {
  const S = game.dynInstances; if (!S || !S.length) return;
  game.scene.updateMatrixWorld();
  for (const s of S) {
    if (!s.zg.visible && !force) continue;
    const arr = s.im.instanceMatrix.array;
    let changed = force;
    for (let i = 0; i < s.list.length; i++) {
      const o = s.list[i];
      let shown = true;
      for (let p = o; p && p !== s.zg; p = p.parent) if (!p.visible) { shown = false; break; }
      const e = (shown ? o.matrixWorld : ZERO).elements, off = i * 16;
      for (let j = 0; j < 16; j++) if (arr[off + j] !== e[j]) { arr[off + j] = e[j]; changed = true; }
    }
    if (changed) s.im.instanceMatrix.needsUpdate = true;
  }
};

const GROUND = { asphalt: 1, tarPatch: 1, gravel: 1, gravelOld: 1, grass: 1, turf: 1, soil: 1, forestFloor: 1, setts: 1, flag: 1, tile: 1, concrete: 1 };
BM.optimize = function (game) {
  const stats = { before: 0, after: 0 };
  game.scene.traverse(o => { if (o.isMesh) stats.before++; });
  Object.assign(stats, BM.dedupe(game.scene));
  stats.instancedMeshes = 0; stats.instancesAbsorbed = 0;
  for (const z in game.B.zones) {
    const r = BM.instance(game.B.zones[z], 4);
    stats.instancedMeshes += r.made; stats.instancesAbsorbed += r.absorbed;
  }
  { const d = BM.instanceDynamic(game); stats.dynamicSets = d.sets; stats.dynamicAbsorbed = d.absorbed; }
  // shadows: everything receives; furniture-scale things cast
  game.scene.traverse(o => {
    if (!o.isMesh) return;
    o.receiveShadow = !o.material.transparent;
    if (o.userData.wall === undefined && !o.userData.noShadow && !o.material.transparent && !(o.material.isMeshBasicMaterial)) o.castShadow = true;
    // the ground itself casts nothing: a road, a lawn, a paved floor laid on the slab has nothing beneath it to shade
    if (o.castShadow && !o.isInstancedMesh && GROUND[o.material.name] && o.scale.y <= 0.4 && o.scale.x * o.scale.z >= 9 && o.geometry === BM.G.box) o.castShadow = false;
  });
  game.scene.traverse(o => { if (o.isMesh) stats.after++; });
  // small static details: drawn only within a distance that grows with their size
  const details = [], v = new THREE.Vector3();
  game.scene.updateMatrixWorld(true);
  game.scene.traverse(o => {
    if (o.isInstancedMesh && o.userData.patch) { const p = o.userData.patch; details.push({ o, x: p.x, y: p.y, z: p.z, d2: p.d * p.d }); return; }   // (a patch of real pieces, above)
    if (!o.isMesh || o.isInstancedMesh || o.userData.dynamic || o.material.isMeshBasicMaterial || o.material.transparent || o.frustumCulled === false) return;
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    const s = o.matrixWorld.getMaxScaleOnAxis(), r = o.geometry.boundingSphere.radius * s;
    if (o.userData.reach) { v.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld); details.push({ o, x: v.x, y: v.y, z: v.z, d2: Math.pow(o.userData.reach + r, 2) }); return; }
    if (r > 0.9) return;
    v.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld);
    details.push({ o, x: v.x, y: v.y, z: v.z, d2: Math.pow(16 + r * 70, 2) });
  });
  game.details = details; stats.details = details.length;
  return stats;
};
/* Hide the small details that are too far away to see. Cheap enough to run on a slice of them each frame. */
BM.cullDetails = function (game, cam) {
  const D = game.details; if (!D || !D.length) return;
  const n = Math.ceil(D.length / 6), start = game.detailCursor || 0;
  for (let i = 0; i < n; i++) {
    const d = D[(start + i) % D.length], dx = d.x - cam.x, dy = d.y - cam.y, dz = d.z - cam.z;
    d.o.visible = dx * dx + dy * dy + dz * dz < d.d2;
  }
  game.detailCursor = (start + n) % D.length;
};
/* Put every detail right at once (after a teleport). */
BM.cullDetailsAll = function (game, cam) { const D = game.details; if (!D) return; for (const d of D) { const dx = d.x - cam.x, dy = d.y - cam.y, dz = d.z - cam.z; d.o.visible = dx * dx + dy * dy + dz * dz < d.d2; } };

/* How sharp the photographed surfaces stay at a glancing angle. Textures are made at 4 (30-build); Ultra asks for 16
   (or the most the graphics card has). Only pictures are touched: never a render target or a data texture. */
BM.setAnisotropy = function (game, want) {
  const r = game.renderer, max = r && r.capabilities && r.capabilities.getMaxAnisotropy ? r.capabilities.getMaxAnisotropy() : 1;
  const a = Math.max(1, Math.min(want, max || 1));
  if (game.anisoNow === undefined) game.anisoNow = 4;
  if (a === game.anisoNow || (a <= 4 && game.anisoNow <= 4)) return 0;
  const seen = new Set(), KEYS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'bumpMap', 'emissiveMap'];
  let n = 0;
  game.scene.traverse(o => {
    if (!o.material) return;
    for (const m of (Array.isArray(o.material) ? o.material : [o.material])) for (const k of KEYS) {
      const t = m[k]; if (!t || seen.has(t)) continue; seen.add(t);
      const im = t.image; if (!im || t.isDataTexture || t.isCompressedTexture || !(im.tagName || (typeof ImageBitmap !== 'undefined' && im instanceof ImageBitmap))) continue;
      if (t.anisotropy <= 1 && a > 4) continue;   // (one that was made plain on purpose stays plain)
      const next = a > 4 ? a : 4; if (t.anisotropy !== next) { t.anisotropy = next; t.needsUpdate = true; n++; }
    }
  });
  game.anisoNow = a; return n;
};

/* --------------------------------------------------------------------------
   Adaptive quality. Watches the MEDIAN of recent frame times so a single
   hitch cannot drop the level; steps pixel ratio, rain density, shadows.
   -------------------------------------------------------------------------- */
const LEVELS = [
  // (plantK, plantCap: a tree is drawn whole within that many times the spread of its crown (and no further than the
  //  cap, in metres), and as its simple far form beyond;
  //  plantReach: metres beyond which flowers, ferns and grass are not drawn at all: 33-plants)
  { name: 'low', pixelRatio: 0.7, rain: 1500, shadowEvery: 0, mirrors: false, post: 0, plantK: 3.2, plantCap: 24, plantReach: 34 },
  { name: 'medium', pixelRatio: 1.0, rain: 4500, shadowEvery: 3, mirrors: true, post: 1, plantK: 4.6, plantCap: 34, plantReach: 52 },
  { name: 'high', pixelRatio: 1.5, rain: 9000, shadowEvery: 1, mirrors: true, post: 2, plantK: 6.5, plantCap: 46, plantReach: 75 },
  // Ultra is for a powerful computer and is only ever chosen in the menu: the picture is drawn finer than the screen
  // and scaled down (minRatio), the sun's shadows are twice as sharp and reach further, every tree is whole out to
  // twice the distance, textures stay sharp at a glancing angle, and the looking-glasses are drawn at twice the size.
  { name: 'ultra', pixelRatio: 2, minRatio: 1.5, rain: 9000, shadowEvery: 1, mirrors: true, post: 3, plantK: 14, plantCap: 95, plantReach: 130, aniso: 16, mirror: 2 },
];
const AUTO_MAX = 2;   // (left to itself the game goes no higher than High)
BM.QUALITY_LEVELS = LEVELS;

class Quality {
  constructor(apply, start) {
    this.apply = apply || (() => {});
    this.level = start === undefined ? 2 : start;
    this.samples = [];
    this.window = 90;
    this.timer = 0;
    this.goodStreak = 0;
    this.slowMs = 24;   // median above this: step down
    this.fastMs = 13;   // median below this three checks running: step up
    this.history = [];
  }
  get settings() { return LEVELS[this.level]; }
  sample(ms) {
    this.samples.push(ms);
    if (this.samples.length > this.window) this.samples.shift();
  }
  median() {
    if (!this.samples.length) return 0;
    const s = this.samples.slice().sort((a, b) => a - b), m = s.length >> 1;
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }
  update(dt) {
    this.timer += dt;
    if (this.timer < 2) return false;
    this.timer = 0;
    if (this.samples.length < 30) return false;
    const med = this.median();
    if (med > this.slowMs && this.level > 0) {
      this.level--; this.goodStreak = 0; this.samples.length = 0;
      this.history.push({ to: this.level, median: med }); this.apply(this.settings);
      return true;
    }
    if (med < this.fastMs) {
      if (++this.goodStreak >= 3 && this.level < Math.min(AUTO_MAX, LEVELS.length - 1)) {
        this.level++; this.goodStreak = 0; this.samples.length = 0;
        this.history.push({ to: this.level, median: med }); this.apply(this.settings);
        return true;
      }
    } else this.goodStreak = 0;
    return false;
  }
}
BM.Quality = Quality;
})();
