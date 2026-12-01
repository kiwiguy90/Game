/* ==========================================================================
   BLACKTHORN MANOR — NO FLICKERING SURFACES
   Wherever two different surfaces lie in exactly the same plane, facing the
   same way and overlapping (a sill flush with the wall top under it, a rug
   level with the floor, an architrave flush with the panelling), the GPU
   cannot tell which is in front and they flicker as you move. At start-up,
   before the meshes are merged, every visible pair like that is found and
   the smaller piece (by volume) — the detail — is lifted 2 mm proud of the larger, so it
   always sits cleanly on top. Faces hidden by something lying flat against
   them (a foot on the floor, a back against a wall) are left alone.
   ========================================================================== */
(function () {
'use strict';
const BM = window.BM;
const EPS = 0.002;

BM.resolveCoplanar = function (game) {
  const G = BM.G, items = [], box = new THREE.Box3();
  const aligned = e => [[e[0], e[1], e[2]], [e[4], e[5], e[6]], [e[8], e[9], e[10]]].every(c => c.filter(v => Math.abs(v) > 1e-4).length === 1);
  for (const root of Object.values(game.B.zones)) {
    root.updateMatrixWorld(true);
    const rootIdentity = root.matrixWorld.equals(new THREE.Matrix4());
    if (!rootIdentity) continue;
    for (const m of root.children) {
      if (!m.isMesh || m.isInstancedMesh || m.userData.dynamic) continue;
      const geo = m.geometry, canon = geo.userData && geo.userData.canonical;
      if (canon !== 'box' && canon !== 'plane') continue;
      const mat = m.material; if (!mat || mat.transparent || mat.isShaderMaterial) continue;
      if (!aligned(m.matrixWorld.elements)) continue;
      if (!geo.boundingBox) geo.computeBoundingBox();
      box.copy(geo.boundingBox).applyMatrix4(m.matrixWorld);
      items.push({ m, b: box.clone(), mat, isBox: canon === 'box' });
    }
  }
  /* every face, bucketed by its plane */
  const faces = new Map(), key = (axis, dir, v) => axis + (dir > 0 ? '+' : '-') + Math.round(v * 500);
  const add = (it, axis, dir, v) => { const k = key(axis, dir, v); (faces.get(k) || faces.set(k, []).get(k)).push({ it, axis, dir, v }); };
  for (const it of items) {
    const b = it.b;
    for (const a of ['x', 'y', 'z']) {
      if (it.isBox) { add(it, a, -1, b.min[a]); add(it, a, 1, b.max[a]); }
      else if (b.max[a] - b.min[a] < 1e-4) { add(it, a, 1, b.min[a]); add(it, a, -1, b.min[a]); }   // a plane covers both ways
    }
  }
  const others = a => ['x', 'y', 'z'].filter(q => q !== a);
  const area = (p, q, a) => { let s = 1; for (const k of others(a)) { const d = Math.min(p.b.max[k], q.b.max[k]) - Math.max(p.b.min[k], q.b.min[k]); if (d <= 0.01) return 0; s *= d; } return s; };
  const vol = p => (p.b.max.x - p.b.min.x + 0.001) * (p.b.max.y - p.b.min.y + 0.001) * (p.b.max.z - p.b.min.z + 0.001);
  const lift = new Map();   // mesh -> [[axis, dir]]
  const done = new Set();
  for (const [k, list0] of faces) {
    const list = list0.concat(faces.get(k.replace(/-?\d+$/, m => String(+m + 1))) || []);
    if (list.length < 2) continue;
    for (let i = 0; i < list0.length; i++) for (let j = i + 1; j < list.length; j++) {
      const A = list[i], C = list[j]; if (A.it === C.it || A.it.mat === C.it.mat || Math.abs(A.v - C.v) > 0.0011) continue;
      if (!A.it.isBox && !C.it.isBox) continue;
      const ar = area(A.it, C.it, A.axis); if (ar <= 0.0004) continue;
      // hidden if something solid lies flat against this face, facing it
      const R = { min: {}, max: {} }; for (const q of ['x', 'y', 'z']) { R.min[q] = Math.max(A.it.b.min[q], C.it.b.min[q]); R.max[q] = Math.min(A.it.b.max[q], C.it.b.max[q]); }
      const opp = faces.get(key(A.axis, -A.dir, A.v)) || [];
      if (opp.some(f => f.it !== A.it && f.it !== C.it && others(A.axis).every(q => f.it.b.min[q] <= R.min[q] + 0.01 && f.it.b.max[q] >= R.max[q] - 0.01))) continue;
      if (A.axis === 'y' && A.dir < 0 && A.v < 0.06) continue;
      // lift the smaller face's box (a plane cannot be lifted: lift the box against it)
      let small = vol(A.it) <= vol(C.it) ? A : C;
      if (!small.it.isBox) small = small === A ? C : A;
      const l = lift.get(small.it) || lift.set(small.it, []).get(small.it);
      if (!l.some(x => x[0] === small.axis && x[1] === small.dir)) l.push([small.axis, small.dir]);
    }
  }
  let n = 0;
  for (const [it, dirs] of lift) {
    const m = it.m, e = m.matrixWorld.elements;
    for (const [axis, dir] of dirs) {
      const ai = axis === 'x' ? 0 : axis === 'y' ? 1 : 2;
      // which local axis of the box maps onto this world axis
      const col = [0, 1, 2].find(c => Math.abs(e[c * 4 + ai]) > 1e-4);
      const sc = ['x', 'y', 'z'][col], world = Math.abs(e[col * 4 + ai]);
      m.scale[sc] += EPS / (world / m.scale[sc]);
      m.position[axis] += dir * EPS / 2;
    }
    m.updateMatrix(); n++;
  }
  return n;
};
})();
