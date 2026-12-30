/* ==========================================================================
   BLACKTHORN MANOR — 3d. REAL PLANTS
   Trees, shrubs, flowers, ferns and pot plants scanned from real ones
   (Poly Haven, CC0). A scanned tree is millions of triangles, far too many to
   draw, so the build keeps what matters of each one (assets/plants):
     its wood   the real trunk and limbs, thinned, and the larger branches
                redrawn as tapering tubes wearing a patch of the same bark;
     its leaves every twig and leaf gathered into a few hundred boughs, a
                handful of them photographed from the scan itself onto one
                sheet, and each bough then drawn as two crossing cards cut
                from that sheet, turned the way the real bough lay.
   The leaves are lit the way leaves are: the sun shows through them from
   behind, the inside of the crown is darker than its outside (worked out
   once from how much sky each bough could see), and the cut-out keeps its
   fullness at a distance instead of thinning away. Everything sways.
   ========================================================================== */
(function () {
'use strict';
const BM = window.BM;
const DATA = (window.BM_ASSETS && window.BM_ASSETS.plants) || {};
const GEO = {}, MAT = {}, DEP = {};
BM.PLANTS = DATA;
BM.hasPlant = id => !!(DATA[id + '_l'] || DATA[id + '_w']);
BM.plantInfo = id => DATA[id + '_w'] || DATA[id + '_l'] || null;

/* the packed shape, unpacked: kept about its own foot (the wood and the leaves of one plant line up), standing on y = 0 */
function unpack(pid) {
  const e = DATA[pid], bin = atob(e.g), n = bin.length, u8 = new Uint8Array(n);
  for (let i = 0; i < n; i++) u8[i] = bin.charCodeAt(i);
  const nv = e.nv, dv = new DataView(u8.buffer), P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), UV = new Float32Array(nv * 2), SH = new Float32Array(nv);
  const I = new Uint16Array(e.ni), bb = e.bb, uv = e.uv;
  let o = 0;
  for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) { P[i * 3 + k] = bb[k] + dv.getUint16(o, true) / 65535 * (bb[3 + k] - bb[k]); o += 2; }
  // (the spare byte beside each normal: how much of the sky that part of the crown can see)
  for (let i = 0; i < nv; i++) { for (let k = 0; k < 3; k++) N[i * 3 + k] = dv.getInt8(o + k) / 127; SH[i] = dv.getUint8(o + 3) / 255; o += 4; }
  for (let i = 0; i < nv; i++) { UV[i * 2] = uv[0] + dv.getUint16(o, true) / 65535 * (uv[2] - uv[0]); UV[i * 2 + 1] = 1 - (uv[1] + dv.getUint16(o + 2, true) / 65535 * (uv[3] - uv[1])); o += 4; }
  for (let i = 0; i < e.ni; i++) { I[i] = dv.getUint16(o, true); o += 2; }
  const g = new THREE.BufferGeometry(), uvA = new THREE.BufferAttribute(UV, 2);
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  g.setAttribute('uv', uvA); g.setAttribute('uv2', uvA);
  if (e.leaf) g.setAttribute('bmShade', new THREE.BufferAttribute(SH, 1));
  g.setIndex(new THREE.BufferAttribute(I, 1));
  g.boundingBox = new THREE.Box3(new THREE.Vector3(bb[0], bb[1], bb[2]), new THREE.Vector3(bb[3], bb[4], bb[5]));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3((bb[0] + bb[3]) / 2, (bb[1] + bb[4]) / 2, (bb[2] + bb[5]) / 2), Math.hypot(bb[3] - bb[0], bb[4] - bb[1], bb[5] - bb[2]) / 2);
  g.userData.canonical = 'plant:' + pid;
  e.g = null;
  return g;
}
BM.plantGeo = pid => GEO[pid] || (GEO[pid] = unpack(pid));

/* the wind: the same sum the grass and the old boughs use (30-build), so wood and leaf move as one */
function sway(vs, base, amount) {
  return vs.replace('#include <common>', '#include <common>\nuniform float bmTime;\nuniform float bmAmp;')
    .replace('#include <project_vertex>', [
      'vec4 bmS = vec4(transformed, 1.0);',
      '#ifdef USE_INSTANCING',
      'bmS = instanceMatrix * bmS;',
      '#endif',
      'bmS = modelMatrix * bmS;',
      // (how high this is above the plant's own foot, wherever that stands: a bench, a rock, a raised bed)
      'vec4 bmF = vec4(0.0, 0.0, 0.0, 1.0);',
      '#ifdef USE_INSTANCING',
      'bmF = instanceMatrix * bmF;',
      '#endif',
      base < 0 ? 'float bmH = 1.0;' : 'float bmH = max(0.0, bmS.y - (modelMatrix * bmF).y - ' + base.toFixed(2) + ');',   // (a leaf skin on a wall or hedge only flutters)
      'float bmG = (0.6 + 0.4 * sin(bmTime * 0.37 + bmS.x * 0.05)) * bmAmp;',
      'bmS.x += sin(bmTime * 1.7 + bmS.z * 0.31 + bmS.y * 0.4) * ' + amount.toFixed(3) + ' * bmH * bmG;',
      'bmS.z += cos(bmTime * 1.3 + bmS.x * 0.27) * ' + (amount * 0.7).toFixed(3) + ' * bmH * bmG;',
      'vec4 mvPosition = viewMatrix * bmS;',
      'gl_Position = projectionMatrix * mvPosition;',
    ].join('\n'));
}
/* the cut-out, kept full at a distance: as the sheet is read at coarser and coarser levels its edges blur away, so the
   coverage is pushed back up by how coarse the level in use is */
const MAPFRAG = ['#ifdef USE_MAP', 'vec4 texelColor = texture2D( map, vUv );', 'texelColor = mapTexelToLinear( texelColor );',
  '{ vec2 bmT = vUv * bmTexSize; vec2 bmDx = dFdx(bmT), bmDy = dFdy(bmT); float bmLod = max(0.0, 0.5 * log2(max(dot(bmDx, bmDx), dot(bmDy, bmDy)))); texelColor.a *= 1.0 + bmLod * bmLeaf.x; }',
  'diffuseColor *= texelColor;', '#endif'].join('\n');
/* the sun coming through the leaf from behind: strongest looking towards the sun. Where the lighting pass (58-light)
   has run, it is the sun as it reaches this spot (shadowed, or shut out indoors); otherwise the bare sun. */
const THRU = ['#if NUM_DIR_LIGHTS > 0', '{ vec3 bmL = directionalLights[0].direction; float bmBack = saturate(dot(-geometry.normal, bmL)); float bmTow = pow(saturate(dot(geometry.viewDir, -bmL)), 4.0);',
  '#ifdef BM_LIT', '  vec3 bmSunC = bmSunLit;', '#else', '  vec3 bmSunC = directionalLights[0].color;', '#endif',
  '  reflectedLight.directDiffuse += bmSunC * material.diffuseColor * vec3(0.95, 1.0, 0.5) * (bmLeaf.y * bmBack + bmLeaf.z * bmTow * (0.35 + 0.65 * bmBack)) * vBmShade; }', '#endif'].join('\n');

const TEX = {};
const tex = (key, make) => TEX[key] || (TEX[key] = make());
/* v.still: no sway (a plant indoors); v.tint: [r, g, b] its colour is multiplied by (the red maple by the pond) */
BM.plantMat = function (pid, v) {
  const key = pid + (v && v.still ? '|still' : '') + (v && v.tint ? '|' + v.tint.join(',') : '');
  if (MAT[key]) return MAT[key];
  const e = DATA[pid], tid = (e.tex && DATA[e.tex]) ? e.tex : pid, t = DATA[tid], b8 = x => Math.round(x * 255), lite = BM.photoLite, res = t.res || [512, 512, 256];
  const top = e.bb[4], sw = (e.still || (v && v.still)) ? null : e.flutter ? [-1, 0.011] : top < 1.1 ? [0.03, 0.06] : top < 3.2 ? [0.3, 0.028] : [1.0, 0.016];
  let m;
  if (e.leaf) {
    m = new THREE.MeshStandardMaterial({ map: tex(tid + '|a', () => BM.photoTex(t.a, (t.mean || [0.25, 0.33, 0.15]).map(b8), true, 4, res[0])), alphaTest: 0.5, side: THREE.DoubleSide, roughness: t.rough === undefined ? 0.62 : t.rough, metalness: 0 });
  } else {
    const arm = !lite && t.r ? tex(tid + '|r', () => BM.photoTex(t.r, [b8(t.ao === undefined ? 1 : t.ao), b8(t.rough === undefined ? 0.8 : t.rough), b8(t.metal || 0)], false, 2, res[2])) : null;
    m = new THREE.MeshStandardMaterial({
      map: tex(tid + '|a', () => BM.photoTex(t.a, (t.mean || [0.3, 0.26, 0.2]).map(b8), true, 4, res[0])),
      normalMap: !lite && t.n ? tex(tid + '|n', () => BM.photoTex(t.n, [128, 128, 255], false, 2, res[1])) : null,
      aoMap: arm, roughnessMap: arm, metalnessMap: arm, roughness: arm ? 1 : (t.rough === undefined ? 0.8 : t.rough), metalness: arm ? 1 : (t.metal || 0),
    });
  }
  if (v && v.tint) m.color.setRGB(v.tint[0], v.tint[1], v.tint[2]);
  const size = e.atlas || res[0] || 512, U = { bmTexSize: { value: new THREE.Vector2(size, size) }, bmLeaf: { value: new THREE.Vector3(0.3, 0.3, 0.5) } };
  m.userData.leafUniforms = U;
  m.onBeforeCompile = sh => {
    let vs = sh.vertexShader, fs = sh.fragmentShader;
    if (sw) { sh.uniforms.bmTime = BM.wind; sh.uniforms.bmAmp = BM.windAmp; vs = sway(vs, sw[0], sw[1]); }
    if (e.leaf) {
      sh.uniforms.bmTexSize = U.bmTexSize; sh.uniforms.bmLeaf = U.bmLeaf;
      vs = vs.replace('#include <common>', '#include <common>\nattribute float bmShade;\nvarying float vBmShade;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBmShade = bmShade;');
      fs = fs.replace('#include <common>', '#include <common>\nvarying float vBmShade;\nuniform vec2 bmTexSize;\nuniform vec3 bmLeaf;')
        .replace('#include <map_fragment>', MAPFRAG)
        // (a card is seen from both sides, but its shading belongs to the bough: the normal is not turned to face the eye)
        .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0;\nvec3 normal = normalize( vNormal );\nvec3 geometryNormal = normal;')
        .replace('#include <lights_fragment_end>', THRU + '\nreflectedLight.directSpecular *= 0.3;\n#include <lights_fragment_end>\nreflectedLight.indirectSpecular *= 0.45;')
        .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= vBmShade; reflectedLight.directDiffuse *= mix(1.0, vBmShade, 0.5);');
    }
    sh.vertexShader = vs; sh.fragmentShader = fs;
  };
  m.customProgramCacheKey = () => 'plant|' + (e.leaf ? 1 : 0) + '|' + (sw ? sw.join('/') : 0);
  m.name = 'plant:' + pid; m.userData.plant = pid; if (v && (v.still || v.tint)) m.userData.variant = { still: !!v.still, tint: v.tint || null };
  m.userData.sway = true;     // (the wet and snow passes leave swaying things alone, and so these)
  return MAT[key] = m;
};
/* what a leaf throws as a shadow: its own cut-out shape, not the whole card */
function depthMat(pid) {
  if (DEP[pid]) return DEP[pid];
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: BM.plantMat(pid).map, alphaTest: 0.5, side: THREE.DoubleSide });
  m.name = 'plantDepth:' + pid;
  return DEP[pid] = m;
}

/* Plant one: at (x, z), `s` times its real size, turned `ry`. o.y: the ground it stands on (0); o.still: it does not
   sway (indoors); o.tint: [r, g, b] over its colour; o.tall: drawn that many times taller (reeds, from grass); o.bare: the wood only
   (a tree in winter, or a dead one); o.soft: nothing to bump into. Returns where it stands, how tall and wide it is,
   and its perches: branch ends high in the crown, for the crows. */
BM.Builder.prototype.plant = function (id, x, z, s, ry, o) {
  o = o || {}; s = s || 1; ry = ry || 0;
  const W = DATA[id + '_w'], L = DATA[id + '_l']; if (!W && !L) return null;
  const y = o.y || 0, out = { id, x, z, s, ry, y, tips: [], h: 0, r: 0, meshes: [] };
  for (const pid of [id + '_w', id + '_l']) {
    const e = DATA[pid]; if (!e || (e.leaf && o.bare)) continue;
    const m = this.mesh(BM.plantGeo(pid), BM.plantMat(pid, (o.still || o.tint) ? o : null), x, y, z, s, s * (o.tall || 1), s, ry, o.parent);
    if (e.leaf) m.customDepthMaterial = depthMat(pid);
    m.userData.plant = id; if (o.reach) m.userData.reach = o.reach;   // (reach: not drawn from further off than this: the field, below)
    // (a plant shades the ground from the sun and from nothing else: no lamp indoors is troubled with the garden, and
    //  flowers and grass are too low for their shadows to be missed at all. See 58-light for which is which.)
    m.userData.noShadow = true; if (e.bb[4] < 0.85) m.userData.noSun = true;
    out.meshes.push(m);
    out.h = Math.max(out.h, e.bb[4] * s * (o.tall || 1)); out.r = Math.max(out.r, Math.max(-e.bb[0], e.bb[3], -e.bb[2], e.bb[5]) * s);
  }
  const c = Math.cos(ry), sn = Math.sin(ry);
  if (W && W.perch) for (const p of W.perch) out.tips.push([x + (p[0] * c + p[2] * sn) * s, y + p[1] * s, z + (-p[0] * sn + p[2] * c) * s]);
  if (W && W.girth && !o.soft && this.phys) { const r = Math.max(0.12, Math.min(0.6, W.girth * s)); this.phys.addWall(x - r, x + r, z - r, z + r, y, y + Math.min(out.h, 4), { kind: 'tree' }); }
  return out;
};
/* ---- the field: everything that is planted many times over -------------------------------------------------------
   A garden is thousands of plants, and millions of triangles if every one of them is drawn whole. So each kind of
   plant is one instanced draw (two where it has a far form), refilled every frame with only the copies the camera
   can see: the near ones whole, the distant ones as their simple far form (<id>_far, baked from the same scan), and
   low plants not at all beyond a distance at which they are a few specks. Copies that are out of view but within
   reach of the sun's shadow map ride at the end of each list and are drawn into that map alone (a tree behind you
   still throws its shadow in front of you): the shadow pass draws the whole list, the picture only its head. */
BM.PlantField = class {
  constructor() {
    this.kinds = []; this.k = 6.5; this.cap = 46; this.reach = 75; this.stats = { kinds: 0, copies: 0, shown: 0, far: 0, tail: 0 };
    this._inv = new THREE.Matrix4(); this._pm = new THREE.Matrix4(); this._fr = new THREE.Frustum(); this._pl = new Float32Array(24); this._key = new Float32Array(20); this.dirty = true;
  }
  /* what 55-optimize hands over: the static copies of one piece (one geometry, one material) in a zone */
  add(zoneGroup, list) {
    const g = list[0].geometry, mat = list[0].material, pid = g.userData.canonical.slice(6), e = DATA[pid]; if (!e || e.flutter) return false;
    const N = list.length, M = new Float32Array(N * 16), S = new Float32Array(N * 6), bs = g.boundingSphere, c = new THREE.Vector3();
    const id = pid.replace(/_(w|l)$/, ''), tall = Math.max(DATA[id + '_w'] ? DATA[id + '_w'].bb[4] : 0, DATA[id + '_l'] ? DATA[id + '_l'].bb[4] : 0);
    // (how far off a tree keeps its whole form goes by the spread of its crown: a tall thin fir needs less than a broad oak)
    const lf = DATA[id + '_l'] || e, wide = Math.max(lf.bb[3] - lf.bb[0], lf.bb[5] - lf.bb[2]);
    list.forEach((m, i) => {
      m.updateMatrix(); m.matrix.toArray(M, i * 16); c.copy(bs.center).applyMatrix4(m.matrix);
      const sc = Math.max(Math.abs(m.scale.x), Math.abs(m.scale.y), Math.abs(m.scale.z));
      S[i * 6] = c.x; S[i * 6 + 1] = c.y; S[i * 6 + 2] = c.z; S[i * 6 + 3] = bs.radius * sc * 1.04 + 0.3; S[i * 6 + 4] = wide * Math.abs(m.scale.x);
      S[i * 6 + 5] = m.userData.reach ? m.userData.reach * m.userData.reach : Infinity;      // (its own reach, where its planter gave it one: the young firs under a wood)
    });
    const farPid = pid.replace(/_(w|l)$/, '_far_$1'), hasFar = farPid !== pid && !!DATA[farPid];
    const sun = !list[0].userData.noSun, self = this;
    const make = (geo, material, dep) => {
      const im = new THREE.InstancedMesh(geo, material, N);
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.instanceMatrix.array.set(M); im.instanceMatrix.needsUpdate = true;
      if (dep) im.customDepthMaterial = dep;
      im.userData.noShadow = true; if (!sun) im.userData.noSun = true;
      im.userData.dynamic = true; im.userData.field = true; im.userData.instanced = N; im.userData.plant = id;
      im.userData.draw = N; im.userData.all = N;
      // (the picture draws the head of the list; the sun's map, which does not come this way, draws all of it)
      im.onBeforeRender = function () { this.count = this.userData.draw; };
      im.onAfterRender = function () { this.count = this.userData.all; };
      im.castShadow = false; im.receiveShadow = true; im.frustumCulled = false; im.matrixAutoUpdate = false; im.updateMatrix();
      zoneGroup.add(im); return im;
    };
    const near = make(g, mat, list[0].customDepthMaterial || null);
    const far = hasFar ? make(BM.plantGeo(farPid), BM.plantMat(farPid, mat.userData.variant || null), e.leaf ? depthMat(farPid) : null) : null;
    for (const m of list) zoneGroup.remove(m);
    this.kinds.push({ pid, N, M, S, near, far, zone: zoneGroup, sun, low: tall < 0.85 ? 1 : tall < 3.2 ? 2.4 : 0 });
    this.stats.kinds = this.kinds.length; this.stats.copies += N; this.dirty = true;
    return true;
  }
  setLevel(q) { if (!q) return; if (q.plantK) this.k = q.plantK; if (q.plantCap) this.cap = q.plantCap; if (q.plantReach) this.reach = q.plantReach; this.dirty = true; }
  /* once a frame, before the picture is drawn */
  update(game, camera) {
    if (!this.kinds.length) return;
    const cam = camera || game.camera, L = game.light, key = this._key;
    cam.updateMatrixWorld();
    const cw = cam.matrixWorld.elements, pe = cam.projectionMatrix.elements;
    const sunR = L && L.sunOn && L.reach ? L.reach * 1.25 : 0, sc = L && L.centre;
    let same = !this.dirty && key[16] === pe[0] && key[17] === pe[5] && key[18] === sunR && key[19] === (sc ? sc.x + sc.z * 3 : 0);
    for (let i = 0; i < 16 && same; i++) if (key[i] !== cw[i]) same = false;
    if (same) { for (const K of this.kinds) if (K.zone.visible !== K.was) { same = false; break; } }
    if (same) return;
    key.set(cw); key[16] = pe[0]; key[17] = pe[5]; key[18] = sunR; key[19] = sc ? sc.x + sc.z * 3 : 0; this.dirty = false;
    this._fr.setFromProjectionMatrix(this._pm.multiplyMatrices(cam.projectionMatrix, this._inv.copy(cam.matrixWorld).invert()));
    const pl = this._pl; for (let i = 0; i < 6; i++) { const q = this._fr.planes[i]; pl[i * 4] = q.normal.x; pl[i * 4 + 1] = q.normal.y; pl[i * 4 + 2] = q.normal.z; pl[i * 4 + 3] = q.constant; }
    const cx = cw[12], cy = cw[13], cz = cw[14], k = this.k, cap = this.cap, st = this.stats; st.shown = st.far = st.tail = 0;
    const sx = sc ? sc.x : 0, sy = sc ? sc.y : 0, sz = sc ? sc.z : 0;
    for (const K of this.kinds) {
      K.was = K.zone.visible; if (!K.was) continue;
      const S = K.S, M = K.M, A = K.near.instanceMatrix.array, B = K.far ? K.far.instanceMatrix.array : A, N = K.N;
      const max2 = K.low ? (this.reach * K.low) * (this.reach * K.low) : Infinity, tailOn = K.sun && sunR > 0;
      let na = 0, nb = 0; const tail = K.tail || (K.tail = new Uint32Array(N)); let nt = 0;
      for (let i = 0; i < N; i++) {
        const o = i * 6, x = S[o], y = S[o + 1], z = S[o + 2], r = S[o + 3], dx = x - cx, dy = y - cy, dz = z - cz, d2 = dx * dx + dy * dy + dz * dz;
        if (d2 > max2 || d2 > S[o + 5]) continue;
        let inside = true;
        for (let q = 0; q < 24; q += 4) if (pl[q] * x + pl[q + 1] * y + pl[q + 2] * z + pl[q + 3] < -r) { inside = false; break; }
        if (!inside) { if (tailOn) { const ex = x - sx, ey = y - sy, ez = z - sz, rr = sunR + r; if (ex * ex + ey * ey + ez * ez < rr * rr) tail[nt++] = i; } continue; }
        const lim = Math.min(k * S[o + 4], cap), src = i * 16;
        if (K.far && d2 > lim * lim) { const t = nb * 16; for (let j = 0; j < 16; j++) B[t + j] = M[src + j]; nb++; }
        else { const t = na * 16; for (let j = 0; j < 16; j++) A[t + j] = M[src + j]; na++; }
      }
      // (what only the sun's map needs: in the far form where there is one)
      const drawA = na, drawB = nb;
      for (let q = 0; q < nt; q++) { const src = tail[q] * 16; if (K.far) { const t = nb * 16; for (let j = 0; j < 16; j++) B[t + j] = M[src + j]; nb++; } else { const t = na * 16; for (let j = 0; j < 16; j++) A[t + j] = M[src + j]; na++; } }
      const set = (im, draw, all) => { im.userData.draw = draw; im.userData.all = all; im.count = all; im.visible = all > 0; const at = im.instanceMatrix; at.updateRange.offset = 0; at.updateRange.count = Math.max(16, all * 16); at.needsUpdate = true; };
      if (K.far) { set(K.near, drawA, na); set(K.far, drawB, nb); st.far += drawB; } else set(K.near, drawA, na);
      st.shown += drawA + drawB; st.tail += nt;
    }
  }
};
BM.plantField = null;
/* A panel of leaves (ivy, ivy_trail, hedge_face: each made lying in its own x-y plane, a metre square or so, facing +z)
   hung on an upright face: centred across at (x, z), its foot at y, `w` across and `h` high, facing the way `ry` turns +z.
   Leaves flat on a wall throw no shadow worth drawing. */
BM.Builder.prototype.leafPanel = function (id, x, y, z, w, h, ry, flip, parent) {
  const pid = id + '_l', e = DATA[pid]; if (!e) return null;
  const c = Math.cos(ry), sn = Math.sin(ry), f = flip ? -1 : 1, wide = e.bb[3] > 0.9 ? 1 : 0.6, half = w / 2 * f;
  const m = this.mesh(BM.plantGeo(pid), BM.plantMat(pid), x - c * half, y, z + sn * half, w / wide * f, h, Math.min(1, Math.max(w, h)), ry, parent);
  m.userData.noShadow = true; m.userData.noSun = true; m.userData.plant = id; m.customDepthMaterial = depthMat(pid);
  return m;
};
/* Where a scanned tree's trunk runs: how far its middle has wandered from its foot at each height (a real trunk leans),
   for whatever has to follow it up: the fire in the oak. Returns h => [x, z], for the tree at scale s turned ry. */
BM.plantTrunk = function (id, s, ry) {
  const e = DATA[id + '_w']; if (!e) return () => [0, 0];
  const P = BM.plantGeo(id + '_w').attributes.position, n = P.count, step = 0.2, line = [];
  let cx = 0, cz = 0;
  for (let y = 0; y < e.bb[4]; y += step) {
    let sx = 0, sz = 0, k = 0;
    for (let i = 0; i < n; i++) { const py = P.getY(i); if (py < y - step || py > y + step) continue; const px = P.getX(i), pz = P.getZ(i); if (Math.hypot(px - cx, pz - cz) > 0.55) continue; sx += px; sz += pz; k++; }
    if (k) { cx = sx / k; cz = sz / k; }
    line.push([cx, cz]);
  }
  const c = Math.cos(ry), sn = Math.sin(ry);
  return h => { const q = line[Math.max(0, Math.min(line.length - 1, Math.round(h / s / step)))] || [0, 0]; return [(q[0] * c + q[1] * sn) * s, (-q[0] * sn + q[1] * c) * s]; };
};
/* Leaves lying over the ground: the same panels (ivy, hedge_face), laid flat, each turned its own way. The carpet a
   planted bed stands in, and the ground cover under trees. `cover` 0..1: how much of the rectangle is clothed. */
BM.Builder.prototype.leafCarpet = function (ids, x0, x1, z0, z1, y, rnd, cover, keep) {
  ids = (Array.isArray(ids) ? ids : [ids]).filter(id => DATA[id + '_l']); if (!ids.length) return 0;
  const step = 0.82; let n = 0;
  for (let x = x0 + 0.3; x < x1 - 0.15; x += step) for (let z = z0 + 0.3; z < z1 - 0.15; z += step) {
    const id = ids[Math.floor(rnd() * ids.length)], pid = id + '_l', sz = 0.95 + rnd() * 0.4, yaw = rnd() * 6.283, cx = x + (rnd() - 0.5) * 0.3, cz = z + (rnd() - 0.5) * 0.3;
    if (rnd() > (cover === undefined ? 1 : cover) || (keep && !keep(cx, cz))) continue;
    const c = Math.cos(yaw), sn = Math.sin(yaw), h = sz / 2;
    const m = this.mesh(BM.plantGeo(pid), BM.plantMat(pid), cx - (h * c - h * sn), y, cz - (-h * sn - h * c), sz, sz, 0.8, yaw);
    m.rotation.order = 'YXZ'; m.rotation.x = -Math.PI / 2; m.updateMatrix();
    m.userData.noShadow = true; m.userData.noSun = true; m.userData.plant = id; m.customDepthMaterial = depthMat(pid);
    n++;
  }
  return n;
};
/* A planted bed, filled the way a border is (RHS: tall at the back, low in front, the same few plants in drifts that
   repeat down its length, and no bare soil): a carpet of leaves over the earth, flowers in drifts through it, ferns and
   grasses between, shrubs standing along the back. o.back: where its back is ('x-', 'x+', 'z-', 'z+'; none: an island
   bed, tall in the middle); o.low(x, z): true where nothing tall may stand (under a window); o.skip(x, z): leave clear. */
BM.Builder.prototype.plantBed = function (x0, x1, z0, z1, y, o) {
  o = o || {};
  const rnd = BM.mulberry32(Math.floor((o.seed || 1) * 7919 + x0 * 131 + z0 * 311) | 0), W = x1 - x0, D = z1 - z0, back = o.back || null;
  const FL = o.flowers || ['periwinkle_clump', 'gazania_clump', 'celandine_clump', 'leipoldtia'], SH = o.shrubs || ['didelta_s', 'othonna_e', 'searsia_e'], TALL = o.tall || ['othonna_b', 'didelta_l'];
  const skip = o.skip || (() => false), longX = W >= D, driftLen = o.drift || 3.4;
  const depth = (x, z) => back === 'x-' ? (x - x0) / W : back === 'x+' ? (x1 - x) / W : back === 'z-' ? (z - z0) / D : back === 'z+' ? (z1 - z) / D
    : Math.min(1, Math.hypot((x - (x0 + x1) / 2) / (W / 2), (z - (z0 + z1) / 2) / (D / 2)));
  const drift = (x, z) => Math.floor(((longX ? x - x0 : z - z0) + (o.phase || 0)) / driftLen);
  const P = (id, x, z, s) => { if (!DATA[id + '_l'] && !DATA[id + '_w']) return; this.plant(id, x, z, s * (0.9 + rnd() * 0.22), rnd() * 6.283, { soft: true, y, still: o.still }); n++; };
  let n = this.leafCarpet(o.cover || ['hedge_face', 'ivy'], x0, x1, z0, z1, y + 0.02, rnd, 0.94, (x, z) => !skip(x, z));
  // flowers: a staggered grid over the front and middle of the bed, one kind to a drift
  const fs = o.spacing || 0.92; let row = 0;
  for (let a = 0.45; a < (longX ? D : W) - 0.3; a += fs * 0.82, row++) for (let b = 0.5 + (row % 2) * fs / 2; b < (longX ? W : D) - 0.4; b += fs) {
    const x = longX ? x0 + b : x0 + a, z = longX ? z0 + a : z0 + b, d = depth(x, z);
    if (skip(x, z) || (back ? d < 0.3 : d < 0.28)) continue;
    P(FL[((drift(x, z) % FL.length) + FL.length) % FL.length], x + (rnd() - 0.5) * 0.25, z + (rnd() - 0.5) * 0.25, d > 0.75 ? 0.92 : 1.08);
  }
  // ferns and grasses through the middle, for a change of leaf
  for (let b = 1.1; b < (longX ? W : D) - 0.6; b += 2.3) {
    const t = back ? 0.42 : 0.5, x = longX ? x0 + b : (back === 'x+' ? x1 - W * t : x0 + W * t), z = longX ? (back === 'z+' ? z1 - D * t : z0 + D * t) : z0 + b;
    if (!skip(x, z) && (back || depth(x, z) > 0.3)) P(Math.floor(b / 2.3) % 2 ? 'fern_clump' : 'grass_clump', x, z, 0.95);
  }
  // shrubs: along the back of a border (a taller one now and then, where no window is), or one at the heart of an island bed
  if (back) for (let b = 0.8; b < (longX ? W : D) - 0.5; b += 1.55) {
    // (a shrub stands its own half-width out from the wall behind it, and under a window there is a fern in its place:
    //  nothing is planted to grow across the glass)
    const t = Math.max(0.16, 0.6 / (longX ? D : W)), x = longX ? x0 + b : (back === 'x+' ? x1 - W * t : x0 + W * t), z = longX ? (back === 'z+' ? z1 - D * t : z0 + D * t) : z0 + b;
    if (skip(x, z)) continue;
    const under = !!(o.low && o.low(x, z)), k = Math.floor(b / 1.55), tall = k % 3 === 1 && !under;
    P(under ? 'fern_clump' : tall ? TALL[drift(x, z) % TALL.length] : SH[(k + drift(x, z)) % SH.length], x, z, under ? 0.8 : tall ? 0.9 : 1.05);
  } else if (!skip((x0 + x1) / 2, (z0 + z1) / 2)) P(o.heart || TALL[(o.seed || 0) % TALL.length], (x0 + x1) / 2, (z0 + z1) / 2, 1.0);
  return n;
};
/* The hedges: each is a clipped box wearing a photograph of leaves, which is right for its dense inside and wrong for its
   outside: a real hedge face has depth, and its top and corners are ragged. So every face and top is hung with sprays of
   real leaves (a square metre of them at a time, cut from a scanned tree's own sheet: hedge_face), standing a little
   proud of the box. Run once, when everything is built. */
BM.leafHedges = function (B, game) {
  const pid = 'hedge_face_l'; if (!DATA[pid]) return 0;
  const geo = BM.plantGeo(pid), mat = BM.plantMat(pid, { tint: [0.6, 0.95, 0.62] }), list = [];   // (in the clipped hedge's own deeper green)
  const zone = B.zones && B.zones.exterior; if (!zone) return 0;
  const balls = [];
  for (const o of zone.children) { if (!o.isMesh || !o.material || o.material.name !== 'hedge' || o.userData.dynamic) continue; if (o.geometry === BM.G.box) list.push(o); else if (o.geometry === BM.G.lowSphere || o.geometry === BM.G.sphere) balls.push(o); }
  let n = 0;
  const keepZone = B.zone; B.zone = 'exterior';
  // a clipped ball of box: the same leaves, laid round it in three rings and a cap
  { const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), M4 = new THREE.Matrix4();
    for (const o of balls) {
      const a = Math.abs(o.scale.x) / 2, b = Math.abs(o.scale.y) / 2, c = Math.abs(o.scale.z) / 2, R = (a + c) / 2;
      for (const [lat, count] of [[-0.3, 7], [0.42, 6], [1.02, 4], [1.5708, 1]]) for (let i = 0; i < count; i++) {
        const lon = (i + (n % 2) * 0.5) / count * 6.2832 + lat, cl = Math.cos(lat), sl = Math.sin(lat);
        Z.set(Math.cos(lon) * cl, sl, Math.sin(lon) * cl);
        if (count === 1) { X.set(1, 0, 0); Y.set(0, 0, -1); } else { Y.copy(UP).addScaledVector(Z, -sl).normalize(); X.crossVectors(Y, Z); }
        const w = count === 1 ? R * 1.5 : Math.max(0.3, 6.2832 * R * cl / count * 1.45), h = count === 1 ? R * 1.5 : R * 1.05, flip = (i + n) % 2 ? -1 : 1;
        const px = o.position.x + Z.x * a * 0.96 - Y.x * h / 2, py = o.position.y + Z.y * b * 0.96 - Y.y * h / 2, pz = o.position.z + Z.z * c * 0.96 - Y.z * h / 2;
        const m = B.mesh(geo, mat, px, py, pz, w / 1.24 * flip, h / 1.14, 0.7, 0);
        M4.makeBasis(X, Y, Z); m.quaternion.setFromRotationMatrix(M4); m.updateMatrix();
        m.userData.noShadow = true; m.userData.noSun = true; m.userData.plant = 'hedge'; m.customDepthMaterial = depthMat(pid);
        n++;
      }
    } }
  for (const o of list) {
    const hx = Math.abs(o.scale.x) / 2, hy = Math.abs(o.scale.y) / 2, hz = Math.abs(o.scale.z) / 2, ry = o.rotation.y, c = Math.cos(ry), sn = Math.sin(ry);
    if (hy < 0.12 || o.rotation.x || o.rotation.z) continue;
    const long = Math.max(hx, hz) * 2;
    // one face: from corner `at` (in the box's own frame), `L` along and `H` up (or back, for the top), facing `turn`
    const face = (ax, ay, az, L, H, turn, top) => {
      const nu = Math.max(1, Math.round(L / 1.25)), nv = Math.max(1, Math.round(H / 1.25)), su = L / nu, sv = H / nv;
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
        const flip = (i + j + n) % 2 ? -1 : 1, u = (i + (flip < 0 ? 1 : 0)) * su, v = j * sv;
        // the tile's own corner, in the box's frame: along its face by u, and up (or back across the top) by v
        const dx = Math.cos(turn), dz = -Math.sin(turn);
        const lx = ax + dx * u, ly = ay + (top ? 0 : v), lz = az + dz * u + (top ? -v : 0);
        const m = B.mesh(geo, mat, o.position.x + lx * c + lz * sn, o.position.y + ly, o.position.z - lx * sn + lz * c, su * flip, sv, 1, ry + turn);
        if (top) { m.rotation.order = 'YXZ'; m.rotation.x = -Math.PI / 2; m.updateMatrix(); }
        m.userData.noShadow = true; m.userData.noSun = true; m.userData.plant = 'hedge'; m.customDepthMaterial = depthMat(pid);
        n++;
      }
    };
    const endsToo = long < 2.2;                      // (a long hedge's ends are nearly always against another hedge)
    if (hx * 2 > 0.7 || endsToo) { face(-hx, -hy, hz, hx * 2, hy * 2, 0); face(hx, -hy, -hz, hx * 2, hy * 2, Math.PI); }
    if (hz * 2 > 0.7 || endsToo) { face(hx, -hy, hz, hz * 2, hy * 2, Math.PI / 2); face(-hx, -hy, -hz, hz * 2, hy * 2, -Math.PI / 2); }
    face(-hx, hy, hz, hx * 2, hz * 2, 0, true);
  }
  B.zone = keepZone;
  if (game) game.hedgeLeaves = n;
  return n;
};
})();
