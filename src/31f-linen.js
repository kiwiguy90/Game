/* ==========================================================================
   BLACKTHORN MANOR — 3f. LINEN
   A towel hung over a rail is not a board. It goes up the back of the rail,
   over it, and down the front, a finger thick, with the long soft creases a
   towel hangs in (deeper towards the hem) and a hem that is never quite
   straight.

   BM.towel(B, mat, x, y, z, w, front, { back, r, ry }) hangs one over a rail
   whose middle is at x, y, z: w wide, front long down the side you see, back
   long behind (0.8 of the front unless given); r is how far its middle
   stands off the rail's (the rail's half thickness and a little); ry turns
   its front to face the room (0: towards +z).
   ========================================================================== */
(function () {
'use strict';
const BM = window.BM;

function towelGeo(w, front, back, r) {
  return BM.statuaryGeo('towel:' + [w, front, back, r].join(':'), () => {
    const NX = Math.max(6, Math.round(w / 0.06)), T = 0.011, NB = 3, NF = 4, NR = 6;   // (a few hundred triangles: it is a towel)
    // the way it runs: up the back, over the rail, down the front. n is the way its outside faces; k how freely it hangs there
    const path = [];
    for (let i = 0; i <= NB; i++) path.push({ y: -back * (1 - i / NB), z: -r, ny: 0, nz: -1, k: (1 - i / NB) * 0.25 });
    for (let i = 1; i < NF; i++) { const a = Math.PI - i / NF * Math.PI; path.push({ y: Math.sin(a) * r, z: Math.cos(a) * r, ny: Math.sin(a), nz: Math.cos(a), k: 0 }); }
    for (let i = 0; i <= NR; i++) path.push({ y: -front * i / NR, z: r, ny: 0, nz: 1, k: i / NR });
    const NP = path.length, pos = [], uv = [], idx = [], row = NX + 1;
    let len = 0;
    for (let side = 0; side < 2; side++) {                      // its outside, then its inside
      len = 0;
      for (let j = 0; j < NP; j++) {
        const p = path[j]; if (j) len += Math.hypot(p.y - path[j - 1].y, p.z - path[j - 1].z);
        for (let i = 0; i <= NX; i++) {
          const x = (i / NX - 0.5) * w;
          const crease = p.k * (0.010 * Math.sin(x / 0.24 * 6.2832 + 0.6 + front * 3) + 0.005 * Math.sin(x / 0.41 * 6.2832 + 2.1));
          const hem = p.k * p.k * 0.007 * Math.sin(x / 0.33 * 6.2832 + 1 + back * 5);
          const o = (side ? -1 : 1) * T / 2;
          pos.push(x, p.y + p.ny * o - hem, p.z + p.nz * o + crease * (p.nz < 0 ? -1 : 1));
          uv.push(x / 0.4, len / 0.4);
        }
      }
    }
    const O = (j, i) => j * row + i, I = (j, i) => NP * row + j * row + i;
    for (let j = 0; j < NP - 1; j++) for (let i = 0; i < NX; i++) {
      idx.push(O(j, i), O(j + 1, i), O(j, i + 1), O(j, i + 1), O(j + 1, i), O(j + 1, i + 1));     // the outside
      idx.push(I(j, i), I(j, i + 1), I(j + 1, i), I(j, i + 1), I(j + 1, i + 1), I(j + 1, i));     // the inside
    }
    for (let j = 0; j < NP - 1; j++) {                          // its two edges
      idx.push(O(j, 0), I(j, 0), O(j + 1, 0), O(j + 1, 0), I(j, 0), I(j + 1, 0));
      idx.push(O(j, NX), O(j + 1, NX), I(j, NX), O(j + 1, NX), I(j + 1, NX), I(j, NX));
    }
    for (let i = 0; i < NX; i++) {                              // and its two hems
      idx.push(O(0, i), O(0, i + 1), I(0, i), O(0, i + 1), I(0, i + 1), I(0, i));
      idx.push(O(NP - 1, i), I(NP - 1, i), O(NP - 1, i + 1), O(NP - 1, i + 1), I(NP - 1, i), I(NP - 1, i + 1));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  });
}

BM.towel = function (B, mat, x, y, z, w, front, o) {
  o = o || {};
  const back = o.back === undefined ? Math.round(front * 80) / 100 : o.back, r = o.r || 0.03;
  return B.mesh(towelGeo(w, front, back, r), mat, x, y, z, 1, 1, 1, o.ry || 0);
};
})();
