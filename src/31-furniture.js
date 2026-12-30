/* ==========================================================================
   BLACKTHORN MANOR — 3b. FURNITURE AND PICTURES
   Every piece of furniture keeps its simple collision box, but is drawn as
   the thing it is: a table on four turned legs with an apron, a chair with
   a seat, legs, uprights and rails, a bed with a headboard, mattress and
   bedding, a wardrobe with doors and a cornice, chests with drawer fronts
   and knobs, bookcases full of books. Paintings are painted: a procedural
   landscape, portrait or still life under crazed varnish, in a gilt frame.
   ========================================================================== */
(function () {
'use strict';
const BM = window.BM;
const G = BM.G;
const B = BM.Builder.prototype;

/* ---- the pieces. Each gets (b, mat, cx, cz, y0, sx, sy, sz): the box it must fill. ---- */
const legs = (b, mat, cx, cz, y0, sx, sz, h, r, inset) => {
  for (const [ex, ez] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.mesh(G.post, mat, cx + ex * (sx / 2 - inset), y0 + h / 2, cz + ez * (sz / 2 - inset), r, h, r);
};
const turned = (b, mat, x, y0, z, h, r) => {
  b.mesh(G.post, mat, x, y0 + h / 2, z, r, h, r);
  b.mesh(G.sphere, mat, x, y0 + h * 0.3, z, r * 1.7, r * 1.4, r * 1.7);
  b.mesh(G.sphere, mat, x, y0 + h * 0.62, z, r * 1.5, r * 1.2, r * 1.5);
};
/* A swept shape, turned but not round: a profile of [radius, height, shift] swept round a plan somewhere between an
   ellipse and a rounded oblong (n: 2 is an ellipse, more gives squarer shoulders). `shift` moves a ring towards the
   front (+z), so a basin can keep a deck at the back for its taps. One metre across at radius 1, and as high as the
   profile says: the piece is scaled to its box. Walked up the outside, over the rim and down the inside, the shape is
   hollow. For the bath, the basin and the pan. */
const TURNED = {};
function swept(key, pts, n, seg) {
  if (TURNED[key]) return TURNED[key];
  seg = seg || 20; n = n || 2;
  const P = pts.length, pos = [], uv = [], idx = [];
  for (let i = 0; i < P; i++) for (let j = 0; j <= seg; j++) {
    const a = j / seg * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
    const ex = Math.sign(c) * Math.pow(Math.abs(c), 2 / n), ez = Math.sign(sn) * Math.pow(Math.abs(sn), 2 / n);
    pos.push(pts[i][0] * 0.5 * ex, pts[i][1], pts[i][0] * 0.5 * ez + (pts[i][2] || 0) * 0.5);
    uv.push(j / seg, i / (P - 1));
  }
  for (let i = 0; i < P - 1; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + 1, c = a + seg + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeVertexNormals();
  // (the seam: the first and the last of each ring are one place, and share a normal)
  const N = g.attributes.normal;
  for (let i = 0; i < P; i++) { const a = i * (seg + 1), b = a + seg, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); }
  g.computeBoundingBox(); g.computeBoundingSphere();
  g.userData.canonical = 'statuary:' + key;
  return TURNED[key] = g;
}
// a dress form: from the hips up through the waist to the bust (set forward), the shoulders, the neck
const FORM = [[0, 0], [0.82, 0], [0.95, 0.04], [1.0, 0.14], [0.94, 0.26], [0.76, 0.4], [0.73, 0.47], [0.84, 0.58, 0.08], [0.93, 0.68, 0.13], [0.95, 0.76, 0.08], [0.93, 0.84], [0.74, 0.9], [0.36, 0.935], [0.3, 0.975], [0.31, 1.0], [0, 1.0]];
// a roll-top bath: the round of the bottom, the wall leaning out, the rolled rim, and down inside to the floor of the tub
const BATH = [[0, 0.24], [0.5, 0.24], [0.76, 0.29], [0.9, 0.44], [0.955, 0.7], [0.975, 0.92], [1.0, 0.955], [1.0, 0.985], [0.975, 1.0], [0.945, 0.985], [0.93, 0.92], [0.9, 0.62], [0.82, 0.4], [0.64, 0.32], [0.35, 0.3], [0, 0.3]];
// a pedestal basin: the bowl, with a flat deck round it (wider at the back, where the taps stand), and its pedestal
const BASIN = [[0.3, 0.72], [0.62, 0.76], [0.88, 0.86], [0.97, 0.95], [1.0, 0.985], [0.99, 1.0], [0.9, 1.0], [0.82, 0.985, 0.1], [0.74, 0.9, 0.13], [0.54, 0.83, 0.15], [0.25, 0.8, 0.15], [0, 0.795, 0.15]];
const PEDESTAL = [[0, 0], [0.95, 0], [1.0, 0.02], [0.9, 0.05], [0.62, 0.12], [0.5, 0.3], [0.48, 0.5], [0.56, 0.66], [0.85, 0.74]];
// a lavatory pan on its foot, and the wooden seat that lies on it
const PAN = [[0, 0], [0.6, 0], [0.62, 0.05], [0.5, 0.12], [0.4, 0.3], [0.46, 0.5], [0.72, 0.75], [0.94, 0.92], [1.0, 0.97], [0.99, 1.0], [0.88, 1.0], [0.8, 0.95, 0.03], [0.66, 0.75, 0.06], [0.42, 0.56, 0.1], [0.2, 0.5, 0.12], [0, 0.49, 0.12]];
const SEAT = [[0.6, 0], [1.0, 0], [1.03, 0.5], [1.0, 1.0], [0.6, 1.0], [0.57, 0.5], [0.6, 0]];
/* A pillar tap: its body, a spout turned to (fx, fz), a cross head and its china button. */
function pillarTap(b, x, y, z, fx, fz) {
  const ry = Math.atan2(fx, fz);
  b.mesh(G.cyl, 'brass', x, y + 0.035, z, 0.034, 0.07, 0.034);
  b.box('brass', x + fx * 0.04, y + 0.06, z + fz * 0.04, 0.022, 0.022, 0.09, ry);
  b.box('brass', x + fx * 0.08, y + 0.045, z + fz * 0.08, 0.02, 0.035, 0.02, ry);
  b.mesh(G.cyl, 'brass', x, y + 0.085, z, 0.014, 0.03, 0.014);
  b.box('brass', x, y + 0.105, z, 0.085, 0.012, 0.014, ry); b.box('brass', x, y + 0.105, z, 0.014, 0.012, 0.085, ry);
  b.mesh(G.cyl, 'porcelain', x, y + 0.115, z, 0.026, 0.008, 0.026);
}
/* Which way is the wall, from a box: the nearest within reach, as [nx, nz, how far from the box's side], or null. */
function wallBy(b, cx, cz, y, sx, sz, reach) {
  let best = null;
  for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const h = nx ? sx / 2 : sz / 2, hit = b.phys.occluded(cx + nx * (h - 0.02), y, cz + nz * (h - 0.02), cx + nx * (h + reach), y, cz + nz * (h + reach));
    if (!hit || hit.kind !== 'wall') continue;
    const d = (nx ? Math.abs((nx > 0 ? hit.x0 : hit.x1) - cx) : Math.abs((nz > 0 ? hit.z0 : hit.z1) - cz)) - h;
    if (!best || d < best[2]) best = [nx, nz, d];
  }
  return best;
}
const PIECES = {
  table(b, mat, cx, cz, y0, sx, sy, sz) {
    const top = 0.04, apron = Math.min(0.12, sy * 0.15);
    b.box(mat, cx, y0 + sy - top / 2, cz, sx, top, sz);
    b.box(mat, cx, y0 + sy - top - apron / 2, cz, sx - 0.16, apron, sz - 0.16);
    const r = Math.min(0.08, sx * 0.08);
    for (const [ex, ez] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) turned(b, mat, cx + ex * (sx / 2 - 0.1), y0, cz + ez * (sz / 2 - 0.1), sy - top, r);
    if (sx > 3) for (const ex of [-1, 1]) turned(b, mat, cx + ex * sx / 6, y0, cz, sy - top, r); // a long table has six legs
  },
  desk(b, mat, cx, cz, y0, sx, sy, sz) {
    b.box(mat, cx, y0 + sy - 0.02, cz, sx, 0.04, sz);
    b.box('leather', cx, y0 + sy + 0.001, cz, sx * 0.7, 0.004, sz * 0.7);
    // pedestals of drawers either side of the kneehole
    const pw = Math.min(0.5, sx * 0.3);
    for (const ex of [-1, 1]) {
      const px = cx + ex * (sx / 2 - pw / 2);
      b.box(mat, px, y0 + (sy - 0.04) / 2, cz, pw, sy - 0.04, sz);
      for (let i = 0; i < 3; i++) { const y = y0 + 0.14 + i * (sy - 0.2) / 3; b.box('darkWood', px, y, cz + sz / 2 + 0.005, pw - 0.08, (sy - 0.2) / 3 - 0.04, 0.01); b.mesh(G.sphere, 'brass', px, y, cz + sz / 2 + 0.02, 0.018); }
    }
  },
  /* A hall stand for coats and hats: a turned post on a heavy round foot, a ball on the top of it, and eight bentwood hooks in two
     rows, each curling out and up to a knob. (It had been built as a side table 1.9 m high: a post with a board on the top.)
     The upper hooks point along the axes, their knobs 0.153 m out and 0.098 m below the top; the lower ones between them. */
  coatstand(b, mat, cx, cz, y0, sx, sy, sz) {
    const r = Math.min(sx, sz, 0.5) / 2;
    const foot = Math.max(r * 1.7, 0.38);
    b.mesh(G.cyl, mat, cx, y0 + 0.02, cz, foot, 0.04, foot); b.mesh(G.sphere, mat, cx, y0 + 0.04, cz, foot * 0.68, 0.1, foot * 0.68);      // the foot: a turned disc, a boss on it
    b.mesh(G.post, mat, cx, y0 + sy / 2, cz, 0.048, sy - 0.04, 0.048);                                                                    // the post
    for (const [f, k] of [[0.14, 1.9], [0.5, 1.6], [0.72, 1.7]]) b.mesh(G.sphere, mat, cx, y0 + sy * f, cz, 0.048 * k, 0.075, 0.048 * k);  // its turnings
    b.mesh(G.sphere, mat, cx, y0 + sy - 0.01, cz, 0.085, 0.085, 0.085);                                                                    // the ball on the top
    for (const [row, a0] of [[0.12, 0], [0.36, Math.PI / 4]]) for (let i = 0; i < 4; i++) {
      const a = a0 + i * Math.PI / 2, dx = Math.sin(a), dz = Math.cos(a), y = y0 + sy - row;
      BM.rod(b, mat, [cx + dx * 0.015, y - 0.07, cz + dz * 0.015], [cx + dx * 0.1, y - 0.045, cz + dz * 0.1], 0.009);
      BM.rod(b, mat, [cx + dx * 0.096, y - 0.048, cz + dz * 0.096], [cx + dx * 0.15, y + 0.015, cz + dz * 0.15], 0.009);
      b.mesh(G.sphere, mat, cx + dx * 0.153, y + 0.022, cz + dz * 0.153, 0.03, 0.03, 0.03);
    }
  },
  stand(b, mat, cx, cz, y0, sx, sy, sz) {
    b.box(mat, cx, y0 + sy - 0.02, cz, sx, 0.04, sz);
    b.mesh(G.post, mat, cx, y0 + sy / 2, cz, 0.06, sy - 0.04, 0.06);
    b.mesh(G.sphere, mat, cx, y0 + sy * 0.45, cz, 0.11, 0.09, 0.11);
    b.mesh(G.cyl, mat, cx, y0 + 0.02, cz, sx * 0.8, 0.04, sz * 0.8);
  },
  chair(b, mat, cx, cz, y0, sx, sy, sz, back) {
    const seatY = y0 + Math.min(0.46, sy * 0.48);
    b.box(mat, cx, seatY, cz, sx, 0.04, sz);
    b.box('fabricRed', cx, seatY + 0.04, cz, sx - 0.06, 0.05, sz - 0.06);
    legs(b, mat, cx, cz, y0, sx, sz, seatY - y0, 0.035, 0.04);
    // the back: two uprights and three rails, on the side away from the table
    const bx = back ? back[0] : 0, bz = back ? back[1] : -1;
    const ux = cx + bx * (sx / 2 - 0.03), uz = cz + bz * (sz / 2 - 0.03);
    const along = bx ? [0, 1] : [1, 0];
    for (const e of [-1, 1]) b.mesh(G.post, mat, ux + along[0] * e * (sx / 2 - 0.03), y0 + sy / 2, uz + along[1] * e * (sz / 2 - 0.03), 0.035, sy, 0.035);
    for (let i = 0; i < 3; i++) b.box(mat, ux, seatY + 0.14 + i * (sy - (seatY - y0) - 0.2) / 2, uz, along[0] ? sx - 0.06 : 0.025, 0.05, along[1] ? sz - 0.06 : 0.025);
  },
  stool(b, mat, cx, cz, y0, sx, sy, sz) {
    b.mesh(G.cyl, mat, cx, y0 + sy - 0.025, cz, sx, 0.05, sz);
    for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3; b.mesh(G.post, mat, cx + Math.cos(a) * sx * 0.35, y0 + (sy - 0.05) / 2, cz + Math.sin(a) * sz * 0.35, 0.035, sy - 0.05, 0.035); }
  },
  // an iron bedstead: four posts, a taller head end and a foot of bars, side rails and a sprung base (the mattress is laid on by the caller)
  ironbed(b, mat, cx, cz, y0, sx, sy, sz) {
    const along = sx >= sz, L = along ? sx : sz, W = along ? sz : sx, top = y0 + sy;
    const at = (u, v) => along ? [cx + u, cz + v] : [cx + v, cz + u];
    for (const eu of [-1, 1]) {
      const ph = sy + (eu < 0 ? 0.6 : 0.32), u = eu * (L / 2 - 0.03);
      for (const ev of [-1, 1]) { const [x, z] = at(u, ev * (W / 2 - 0.03)); b.mesh(G.post, mat, x, y0 + ph / 2, z, 0.045, ph, 0.045); b.mesh(G.sphere, 'brass', x, y0 + ph + 0.02, z, 0.07, 0.07, 0.07); }
      const [x, z] = at(u, 0);
      b.box(mat, x, y0 + ph - 0.03, z, along ? 0.03 : W - 0.06, 0.035, along ? W - 0.06 : 0.03);
      b.box(mat, x, top - 0.04, z, along ? 0.03 : W - 0.06, 0.035, along ? W - 0.06 : 0.03);
      for (let k = 1; k < 7; k++) { const [bx, bz] = at(u, -W / 2 + k * W / 7); b.mesh(G.post, mat, bx, top + (ph - sy) / 2 - 0.03, bz, 0.016, ph - sy, 0.016); }
    }
    for (const ev of [-1, 1]) { const [x, z] = at(0, ev * (W / 2 - 0.03)); b.box(mat, x, top - 0.05, z, along ? L - 0.06 : 0.035, 0.05, along ? 0.035 : L - 0.06); }
    b.box(mat, cx, top - 0.06, cz, along ? L - 0.1 : W - 0.1, 0.012, along ? W - 0.1 : L - 0.1);   // the spring mesh
  },
  // a folding camp bed: crossed legs at the ends and the middle, two side poles, canvas slung between
  campbed(b, mat, cx, cz, y0, sx, sy, sz) {
    const along = sx >= sz, L = along ? sx : sz, W = along ? sz : sx, top = y0 + sy;
    const at = (u, v) => along ? [cx + u, cz + v] : [cx + v, cz + u];
    for (const ev of [-1, 1]) { const [x, z] = at(0, ev * (W / 2 - 0.02)); b.box(mat, x, top - 0.03, z, along ? L : 0.03, 0.03, along ? 0.03 : L); }
    for (const u of [-L / 2 + 0.08, 0, L / 2 - 0.08]) for (const e of [-1, 1]) {
      const [x, z] = at(u, 0), leg = b.mesh(G.post, mat, x, y0 + sy / 2 - 0.02, z, 0.025, Math.hypot(sy, W - 0.06), 0.025);
      const ang = e * Math.atan2(W - 0.06, sy); if (along) leg.rotation.x = ang; else leg.rotation.z = ang; leg.updateMatrix();
    }
    b.box('fabricGreen', cx, top - 0.035, cz, along ? L - 0.04 : W - 0.04, 0.012, along ? W - 0.04 : L - 0.04);
  },
  // a rocking horse on bow rockers: dappled body, arched neck, a red saddle
  rockinghorse(b, mat, cx, cz, y0, sx, sy, sz) {
    const along = sx >= sz, L = Math.max(sx, sz), at = (u, v) => along ? [cx + u, cz + v] : [cx + v, cz + u], rot = 0;   // (the body and the head are stretched along its length; they are not turned as well)
    for (const ev of [-1, 1]) for (let k = 0; k < 5; k++) {   // the bows: a shallow arc in five pieces
      const t = (k + 0.5) / 5 - 0.5, [x, z] = at(t * L * 0.95, ev * 0.14), y = y0 + 0.03 + Math.pow(t * 2, 2) * 0.09;
      const p = b.box('darkWood', x, y, z, along ? L * 0.95 / 5 + 0.02 : 0.04, 0.05, along ? 0.04 : L * 0.95 / 5 + 0.02); if (along) p.rotation.z = -t * 0.75; else p.rotation.x = t * 0.75; p.updateMatrix();
    }
    for (const u of [-0.25, 0.25]) { const [x, z] = at(u, 0); b.box('darkWood', x, y0 + 0.07, z, along ? 0.05 : 0.32, 0.03, along ? 0.32 : 0.05); }   // the stretchers
    const by = y0 + sy * 0.6;
    for (const eu of [-1, 1]) for (const ev of [-1, 1]) {   // legs, splayed fore and aft
      const [x, z] = at(eu * 0.22, ev * 0.09), leg = b.mesh(G.post, 'darkWood', x, (y0 + 0.08 + by) / 2, z, 0.04, by - y0 - 0.05, 0.04);
      if (along) leg.rotation.z = -eu * 0.35; else leg.rotation.x = eu * 0.35; leg.updateMatrix();
    }
    { const [x, z] = at(0, 0); b.mesh(G.sphere, 'darkWood', x, by, z, along ? 0.62 : 0.24, 0.24, along ? 0.24 : 0.62, rot); b.box(mat, x, by + 0.11, z, along ? 0.22 : 0.26, 0.03, along ? 0.26 : 0.22); }
    { const [x, z] = at(0.3, 0), n = b.mesh(G.post, 'darkWood', x, by + 0.17, z, 0.1, 0.34, 0.13); if (along) n.rotation.z = -0.55; else n.rotation.x = 0.55; n.updateMatrix(); }
    { const [x, z] = at(0.41, 0); b.mesh(G.sphere, 'darkWood', x, by + 0.34, z, along ? 0.26 : 0.11, 0.12, along ? 0.11 : 0.26, rot); }
    { const [x, z] = at(0.29, 0); b.box('darkWood', x, by + 0.3, z, along ? 0.2 : 0.03, 0.05, along ? 0.03 : 0.2); }   // the mane
    { const [x, z] = at(-0.33, 0), tl = b.mesh(G.post, 'darkWood', x, by - 0.05, z, 0.04, 0.3, 0.04); if (along) tl.rotation.z = -0.4; else tl.rotation.x = 0.4; tl.updateMatrix(); }
  },
  // a kitchen range of cast iron, the length of a wall: the fire in the middle behind its bars with the ash pit under,
  // ovens and hot closets either side with strap hinges and brass latches, a polished hot plate with its round lids,
  // a brass rail to hang cloths on, and the flue going back into the chimney
  range(b, mat, cx, cz, y0, sx, sy, sz, front) {
    const f = front || [0, 1], ry = Math.atan2(f[0], f[1]), W = f[0] ? sz : sx, D = f[0] ? sx : sz;
    const at = (u, v) => [cx + u * f[1] + v * f[0], cz - u * f[0] + v * f[1]];
    const bx = (m, u, y, v, w, h, d) => { const [x, z] = at(u, v); return b.box(m, x, y, z, w, h, d, ry); };
    const face = D / 2 - 0.03;                                            // the front of the body (the fire's own black mouth stands just proud of it: 47-hearths)
    bx('black', 0, y0 + 0.04, -0.03, W - 0.06, 0.08, D - 0.1);
    bx('iron', 0, y0 + 0.08 + (sy - 0.13) / 2, -0.015, W - 0.02, sy - 0.13, D - 0.03);
    bx(mat, 0, y0 + sy - 0.025, 0, W, 0.05, D);                           // the hot plate
    bx('iron', 0, y0 + sy - 0.07, face + 0.008, W - 0.04, 0.04, 0.016);   // a moulding under it
    // the fire: its bars, the frame round the mouth, the ash pit's door under it
    for (let i = 0; i < 5; i++) bx('iron', 0, y0 + 0.29 + i * 0.065, face + 0.034, 0.52, 0.02, 0.02);
    for (const e of [-1, 1]) { bx('iron', e * 0.275, y0 + 0.42, face + 0.02, 0.05, 0.46, 0.04); bx('iron', 0, y0 + 0.42 + e * 0.21, face + 0.02, 0.6, 0.05, 0.04); }
    bx('iron', 0, y0 + 0.135, face + 0.012, 0.44, 0.09, 0.024); { const [x, z] = at(0, face + 0.035); b.mesh(G.sphere, 'brass', x, y0 + 0.135, z, 0.04, 0.04, 0.04); }
    // the doors: two ovens and two hot closets
    for (const [u, w, hinge] of [[-(W / 2 - 0.45), 0.72, -1], [-(W / 2 - 1.14), 0.5, -1], [W / 2 - 1.14, 0.5, 1], [W / 2 - 0.45, 0.72, 1]]) {
      const h = sy - 0.4, y = y0 + 0.14 + h / 2;
      bx('iron', u, y, face + 0.012, w, h, 0.024);
      for (const e of [-1, 1]) { bx('iron', u + e * (w / 2 - 0.02), y, face + 0.03, 0.04, h, 0.014); bx('iron', u, y + e * (h / 2 - 0.02), face + 0.03, w, 0.04, 0.014); }
      for (const e of [-1, 1]) bx('metal', u + hinge * (w / 2 - 0.09), y + e * h * 0.3, face + 0.04, 0.2, 0.032, 0.008);       // strap hinges, bright with blacklead worn off
      { const [x, z] = at(u - hinge * (w / 2 - 0.07), face + 0.05); b.mesh(G.sphere, 'brass', x, y + 0.04, z, 0.05, 0.05, 0.05); }
      bx('brass', u - hinge * (w / 2 - 0.1), y - 0.02, face + 0.036, 0.12, 0.022, 0.012);
      { const [x, z] = at(u, face + 0.03), d = b.mesh(G.cyl, 'metalDark', x, y + h * 0.18, z, 0.1, 0.014, 0.1); d.rotation.set(Math.PI / 2, ry, 0, 'YXZ'); d.updateMatrix(); }   // the damper's boss
    }
    // the lids in the hot plate
    for (const u of [-1.45, -1.05, -0.55, -0.1, 0.4, 0.9, 1.4]) if (Math.abs(u) < W / 2 - 0.2) {
      const [x, z] = at(u, 0.04); b.mesh(G.cyl, 'iron', x, y0 + sy + 0.002, z, 0.27, 0.005, 0.27); b.mesh(G.cyl, mat, x, y0 + sy + 0.004, z, 0.05, 0.006, 0.05);
    }
    // the rail, on four brass arms
    { const [x, z] = at(0, face + 0.1), r = b.mesh(G.cyl, 'brass', x, y0 + sy - 0.13, z, 0.026, W - 0.3, 0.026); r.rotation.set(0, ry, Math.PI / 2, 'YXZ'); r.updateMatrix();
      for (const k of [-1.5, -0.5, 0.5, 1.5]) bx('brass', k * (W - 0.4) / 3, y0 + sy - 0.13, face + 0.05, 0.02, 0.02, 0.1); }
    // the flue: a collar at the back of the plate, an elbow, and into the wall
    { const [x, z] = at(0, -D / 2 + 0.15), [ex, ez] = at(0, -D / 2 + 0.06);
      b.mesh(G.cyl, 'iron', x, y0 + sy + 0.16, z, 0.19, 0.32, 0.19); b.mesh(G.sphere, 'iron', x, y0 + sy + 0.33, z, 0.2, 0.2, 0.2);
      const s = b.mesh(G.cyl, 'iron', ex, y0 + sy + 0.33, ez, 0.18, 0.2, 0.18); s.rotation.set(Math.PI / 2, ry, 0, 'YXZ'); s.updateMatrix(); }
  },
  // a dressmaker's dummy: a padded torso covered in holland (hips, waist, bust, the shoulders cut off square, a stub of
  // neck under a turned wooden cap) on a pole and three splayed feet
  dressform(b, mat, cx, cz, y0, sx, sy, sz) {
    const hip = y0 + sy * 0.47, th = sy * 0.44;
    b.mesh(swept('dressform', FORM, 2, 16), mat, cx, hip, cz, 0.4, th, 0.27);
    b.mesh(G.cyl, 'darkWood', cx, hip + th + 0.01, cz, 0.125, 0.022, 0.125); b.mesh(G.sphere, 'darkWood', cx, hip + th + 0.04, cz, 0.05, 0.05, 0.05);
    b.mesh(G.cyl, 'darkWood', cx, y0 + (hip - y0) / 2 + 0.02, cz, 0.038, hip - y0, 0.038);
    b.mesh(G.cyl, 'darkWood', cx, y0 + 0.2, cz, 0.075, 0.06, 0.075); b.mesh(G.cyl, 'brass', cx, hip - 0.06, cz, 0.055, 0.05, 0.055);
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.4, f = b.box('darkWood', cx + Math.sin(a) * 0.13, y0 + 0.09, cz + Math.cos(a) * 0.13, 0.04, 0.04, 0.32, a); f.rotation.set(0.5, a, 0, 'YXZ'); f.updateMatrix(); }
  },
  // a cast-iron garden seat: scrolled ends, wooden slats for the seat and the back
  gardenseat(b, mat, cx, cz, y0, sx, sy, sz, front) {
    const along = sx >= sz, L = along ? sx : sz, D = along ? sz : sx, fs = (along ? front[1] : front[0]) || 1;
    const at = (u, v) => along ? [cx + u, cz + v] : [cx + v, cz + u], seatY = y0 + 0.44;
    for (const eu of [-1, 1]) {
      const u = eu * (L / 2 - 0.04);
      for (const v of [D / 2 - 0.06, -(D / 2 - 0.06)]) { const [x, z] = at(u, v * fs), h = v > 0 ? seatY - y0 + 0.2 : sy; b.mesh(G.post, mat, x, y0 + h / 2, z, 0.045, h, 0.045); }
      { const [x, z] = at(u, 0); b.box(mat, x, seatY - 0.03, z, along ? 0.04 : D - 0.08, 0.04, along ? D - 0.08 : 0.04); b.box(mat, x, seatY + 0.2, z + (along ? fs * 0.05 : 0), along ? 0.04 : 0.3, 0.035, along ? 0.3 : 0.04); }   // the seat bearer and the arm
    }
    for (let i = 0; i < 5; i++) { const v = (D / 2 - 0.08) - i * (D - 0.2) / 4, [x, z] = at(0, v * fs); b.box('wood', x, seatY, z, along ? L - 0.1 : 0.07, 0.025, along ? 0.07 : L - 0.1); }
    for (let i = 0; i < 4; i++) { const [x, z] = at(0, -(D / 2 - 0.05) * fs); b.box('wood', x, seatY + 0.1 + i * 0.1, z, along ? L - 0.1 : 0.025, 0.07, along ? 0.025 : L - 0.1); }
  },
  // a box mangle: two cast-iron side frames, a stretcher and a top bar (the rollers and wheel are fitted by the caller)
  mangle(b, mat, cx, cz, y0, sx, sy, sz) {
    for (const e of [-1, 1]) {
      const x = cx + e * (sx / 2 - 0.04);
      for (const v of [-1, 1]) { const l = b.mesh(G.post, mat, x, y0 + sy * 0.42, cz + v * (sz / 2 - 0.1), 0.05, sy * 0.84, 0.05); l.rotation.x = v * 0.12; l.updateMatrix(); }
      b.box(mat, x, y0 + sy * 0.82, cz, 0.06, 0.32, 0.18);   // the cheek that carries the rollers
      b.box(mat, x, y0 + 0.04, cz, 0.06, 0.06, sz);           // the foot
    }
    b.box(mat, cx, y0 + 0.09, cz, sx - 0.1, 0.04, 0.04);    // the stretcher, on the feet
    b.box(mat, cx, y0 + sy - 0.03, cz, sx - 0.04, 0.05, 0.08);
    b.box('wood', cx, y0 + sy * 0.58, cz + sz * 0.15, sx - 0.12, 0.02, sz * 0.5);   // the board the washing comes out on
  },
  // a tea trolley: four posts on castors, two wooden trays, a push bar
  trolley(b, mat, cx, cz, y0, sx, sy, sz) {
    legs(b, mat, cx, cz, y0 + 0.05, sx, sz, sy - 0.05, 0.02, 0.03);
    for (const [ex, ez] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.mesh(G.sphere, 'black', cx + ex * (sx / 2 - 0.03), y0 + 0.03, cz + ez * (sz / 2 - 0.03), 0.06, 0.06, 0.06);
    for (const y of [y0 + 0.2, y0 + sy - 0.0125]) { b.box('darkWood', cx, y, cz, sx - 0.02, 0.025, sz - 0.02); for (const e of [-1, 1]) b.box(mat, cx, y + 0.025, cz + e * (sz / 2 - 0.01), sx - 0.02, 0.025, 0.012); }
    b.box(mat, cx + sx / 2 + 0.04, y0 + sy + 0.06, cz, 0.02, 0.02, sz - 0.04);
    for (const e of [-1, 1]) b.box(mat, cx + sx / 2 + 0.02, y0 + sy + 0.03, cz + e * (sz / 2 - 0.03), 0.04, 0.06, 0.015);
  },
  seating(b, mat, cx, cz, y0, sx, sy, sz, kind) {
    const wide = sx >= sz, len = wide ? sx : sz, dep = wide ? sz : sx;
    const seatH = Math.min(0.42, sy * 0.47);
    // the frame, the seat cushions, the back, the arms, turned feet
    b.box(mat, cx, y0 + seatH / 2, cz, sx, seatH, sz);
    const nCush = Math.max(1, Math.round(len / 0.75));
    for (let i = 0; i < nCush; i++) {
      const u = (i + 0.5) / nCush - 0.5;
      b.box(mat, wide ? cx + u * len : cx, y0 + seatH + 0.06, wide ? cz : cz + u * len, wide ? len / nCush - 0.05 : dep - 0.1, 0.12, wide ? dep - 0.1 : len / nCush - 0.05);
    }
    if (kind !== 'chaise') {
      const bt = 0.16;
      b.box(mat, wide ? cx : cx - (sx / 2 - bt / 2), y0 + sy / 2 + seatH / 4, wide ? cz - (sz / 2 - bt / 2) : cz, wide ? sx : bt, sy - seatH / 2, wide ? bt : sz);
      for (const e of [-1, 1]) b.box(mat, wide ? cx + e * (sx / 2 - 0.08) : cx, y0 + seatH + 0.14, wide ? cz : cz + e * (sz / 2 - 0.08), wide ? 0.16 : sx, 0.28, wide ? sz : 0.16);
    } else {
      b.box(mat, cx - (sx / 2 - 0.12), y0 + seatH + 0.22, cz, 0.24, 0.44, sz); // one scrolled end
    }
    for (const [ex, ez] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.mesh(G.sphere, 'darkWood', cx + ex * (sx / 2 - 0.1), y0 + 0.05, cz + ez * (sz / 2 - 0.1), 0.1, 0.1, 0.1);
  },
  bed(b, mat, cx, cz, y0, sx, sy, sz) {
    const frameH = Math.min(0.3, sy * 0.45);
    b.box('darkWood', cx, y0 + frameH / 2 + 0.1, cz, sx, frameH, sz);
    legs(b, 'darkWood', cx, cz, y0, sx, sz, 0.12, 0.05, 0.06);
    b.box('linen', cx, y0 + frameH + 0.1 + 0.09, cz, sx - 0.08, 0.18, sz - 0.08);               // mattress
    b.box('drape', cx, y0 + frameH + 0.1 + 0.19, cz + sz * 0.12, sx - 0.06, 0.05, sz * 0.72);     // the cover, turned back
    b.mesh(G.sphere, 'linen', cx, y0 + frameH + 0.1 + 0.24, cz - sz / 2 + 0.3, sx * 0.4, 0.12, 0.3); // pillow
    b.box('darkWood', cx, y0 + sy * 0.75, cz - sz / 2 + 0.04, sx, sy * 1.5, 0.08);               // headboard
  },
  cot(b, mat, cx, cz, y0, sx, sy, sz) {
    b.box(mat, cx, y0 + 0.4, cz, sx, 0.04, sz);
    b.box('linen', cx, y0 + 0.47, cz, sx - 0.1, 0.1, sz - 0.1);
    legs(b, mat, cx, cz, y0, sx, sz, sy, 0.035, 0.03);
    for (const side of [-1, 1]) for (let i = 0; i < Math.floor(sx / 0.12); i++) b.mesh(G.post, mat, cx - sx / 2 + 0.08 + i * 0.12, y0 + sy * 0.6, cz + side * (sz / 2 - 0.03), 0.015, sy * 0.8, 0.015);
    for (const side of [-1, 1]) b.box(mat, cx, y0 + sy - 0.02, cz + side * (sz / 2 - 0.03), sx, 0.04, 0.04);
  },
  cupboard(b, mat, cx, cz, y0, sx, sy, sz, front) {
    b.box(mat, cx, y0 + sy / 2, cz, sx, sy, sz);
    const fx = front[0], fz = front[1];
    const faceX = cx + fx * (sz / 2 + 0.006), faceZ = cz + fz * (sz / 2 + 0.006);
    // two doors with raised panels, a cornice and a plinth
    const w = fx ? sz : sx;
    for (const e of [-1, 1]) {
      const px = fx ? faceX : cx + e * w / 4, pz = fz ? faceZ : cz + e * w / 4;
      b.box('panel', fx ? cx + fx * (sx / 2 + 0.006) : px, y0 + sy * 0.55, fz ? pz : cz + e * w / 4 * 0 + (fx ? cz + e * w / 4 : 0) * 0 + (fx ? e * w / 4 : 0), fx ? 0.012 : w / 2 - 0.08, sy * 0.72, fz ? 0.012 : w / 2 - 0.08);
      b.mesh(G.sphere, 'brass', fx ? cx + fx * (sx / 2 + 0.02) : cx + e * 0.06, y0 + sy * 0.5, fz ? cz + fz * (sz / 2 + 0.02) : cz + e * 0.06 * 0 + (fx ? e * 0.06 : 0), 0.018);
    }
    b.box(mat, cx, y0 + sy + 0.03, cz, sx + 0.1, 0.06, sz + 0.1);
    b.box('darkWood', cx, y0 + 0.05, cz, sx + 0.04, 0.1, sz + 0.04);
  },
  /* A steel filing cabinet: deep drawers one over another, each with its pull and a card in a holder, a lock at the top. */
  // a lectern: a stepped foot, a turned pillar with its collars, a sloped desk with a ledge, and a great book lying open on it
  lectern(b, mat, cx, cz, y0, sx, sy, sz, front) {
    const fx = front[0], fz = front[1], ry = Math.atan2(fx, fz), w = Math.min(sx, sz), a = 0.42;
    b.box(mat, cx, y0 + 0.03, cz, w * 0.82, 0.06, w * 0.82); b.box(mat, cx, y0 + 0.085, cz, w * 0.6, 0.05, w * 0.6);
    const top = y0 + sy - 0.2;                                                   // where the pillar ends, under the desk
    b.mesh(G.post, mat, cx, (y0 + 0.11 + top) / 2, cz, 0.1, top - y0 - 0.11, 0.1);
    for (const [y, d, h] of [[y0 + 0.14, 0.16, 0.06], [y0 + 0.11 + (top - y0 - 0.11) * 0.45, 0.14, 0.04], [top - 0.03, 0.17, 0.06]]) b.mesh(G.post, mat, cx, y, cz, d, h, d);
    b.box(mat, cx, top + 0.04, cz, w * 0.42, 0.08, w * 0.42, ry);
    // the desk, sloped down to the reader: (u across, v down the slope, n off its face)
    const cy = y0 + sy - 0.1, ca = Math.cos(a), sa = Math.sin(a), c = Math.cos(ry), sn = Math.sin(ry);
    const on = (m, u, v, n, su, st, sv, tilt) => {
      const lz = v * ca + n * sa, ly = -v * sa + n * ca;
      const o = b.mesh(G.box, m, cx + c * u + sn * lz, cy + ly, cz - sn * u + c * lz, su, st, sv, 0);
      o.rotation.set(a, ry, tilt || 0, 'YXZ'); o.updateMatrix(); return o;
    };
    const dw = w * 1.02, dd = w * 0.86;
    on(mat, 0, 0, 0, dw, 0.03, dd);                                              // the board
    on(mat, 0, dd / 2 - 0.012, 0.03, dw, 0.035, 0.024);                          // the ledge the book rests against
    // the book: its boards, the two blocks of leaves falling away from the gutter, a ribbon down the page
    const bw = Math.min(0.5, dw - 0.06), bh = Math.min(0.34, dd - 0.08), v0 = dd / 2 - 0.03 - bh / 2;
    on('leather', 0, v0, 0.021, bw, 0.012, bh);
    on('paper', -bw / 4, v0, 0.042, bw / 2 - 0.012, 0.03, bh - 0.02, 0.05); on('paper', bw / 4, v0, 0.042, bw / 2 - 0.012, 0.03, bh - 0.02, -0.05);
    on('fabricRed', 0.03, v0 + 0.02, 0.06, 0.012, 0.002, bh - 0.02);
    for (const sgn of [-1, 1]) for (let i = 0; i < 6; i++) on('black', sgn * bw / 4, v0 - bh / 2 + 0.05 + i * (bh - 0.1) / 5, 0.0585, bw / 2 - 0.07, 0.001, 0.008, sgn * -0.05);   // lines of writing
  },
  /* A meat safe: a cupboard on short legs, its two doors and both its ends filled with perforated zinc, to let the air
     through and keep the flies out. (u along its front, v out toward the front, y up.) */
  meatsafe(b, mat, cx, cz, y0, sx, sy, sz, front) {
    const fx = front[0], fz = front[1], w = fx ? sz : sx, d = fx ? sx : sz, leg = 0.16, top = y0 + sy;
    const put = (m, u, v, y, su, sh, sv) => b.box(m, cx + (fx ? fx * v : u), y, cz + (fx ? u : fz * v), fx ? sv : su, sh, fx ? su : sv);
    for (const u of [-1, 1]) for (const v of [-1, 1]) put(mat, u * (w / 2 - 0.04), v * (d / 2 - 0.04), y0 + leg / 2, 0.06, leg, 0.06);
    const ch = sy - leg - 0.03, yc = y0 + leg + ch / 2, dh = ch - 0.04, dw = (w - 0.06) / 2;
    put(mat, 0, 0, yc, w - 0.02, ch, d - 0.02);                                  // the carcass
    put(mat, 0, 0, top - 0.015, w + 0.03, 0.03, d + 0.03);                        // its top
    for (const e of [-1, 1]) {
      const uc = e * (dw / 2 + 0.005);                                            // a door: zinc in a frame of four rails
      put('zinc', uc, d / 2 - 0.007, yc, dw - 0.09, dh - 0.09, 0.006);
      for (const k of [-1, 1]) { put(mat, uc + k * (dw / 2 - 0.03), d / 2 + 0.001, yc, 0.06, dh, 0.022); put(mat, uc, d / 2 + 0.001, yc + k * (dh / 2 - 0.03), dw - 0.12, 0.06, 0.022); }
      put('darkWood', e * 0.035, d / 2 + 0.02, yc + 0.06, 0.028, 0.028, 0.02);      // its knob
      put('zinc', e * (w / 2 - 0.007), 0, yc, 0.006, dh - 0.09, d - 0.15);         // and the end of the safe, the same
      for (const k of [-1, 1]) { put(mat, e * (w / 2 + 0.001), k * (d / 2 - 0.045), yc, 0.022, dh, 0.07); put(mat, e * (w / 2 + 0.001), 0, yc + k * (dh / 2 - 0.03), 0.022, 0.06, d - 0.16); }
    }
    put('darkWood', 0, d / 2 + 0.018, yc + dh / 2 - 0.07, 0.09, 0.022, 0.012);     // the turn-button that holds the doors shut
  },
  filing(b, mat, cx, cz, y0, sx, sy, sz, front) {
    b.box(mat, cx, y0 + sy / 2, cz, sx, sy, sz);
    const fx = front[0], fz = front[1], w = fx ? sz : sx, d = fx ? sx : sz;
    const n = Math.max(2, Math.round(sy / 0.32)), dh = (sy - 0.06) / n;
    const at = (m, u, y, out, su, sv, st) => b.box(m, cx + fx * (d / 2 + out) + (fz ? u : 0), y, cz + fz * (d / 2 + out) + (fx ? u : 0), fx ? st : su, sv, fz ? st : su);
    for (let i = 0; i < n; i++) {
      const y = y0 + 0.04 + dh * (i + 0.5);
      at(mat, 0, y, 0.006, w - 0.05, dh - 0.025, 0.012);                  // the drawer's front
      at('metal', 0, y + dh * 0.2, 0.024, w * 0.36, 0.02, 0.024);         // its pull
      at('brass', 0, y - dh * 0.1, 0.0135, 0.1, 0.05, 0.003);             // the card holder
      at('paper', 0, y - dh * 0.1, 0.0155, 0.084, 0.034, 0.002);          // and its card
    }
    at('brass', w / 2 - 0.06, y0 + sy - 0.045, 0.014, 0.02, 0.02, 0.006);   // the lock
  },
  /* A dining-room sideboard: a pedestal at each end with a panelled cupboard door, the middle set back between them with
     a pair of doors of its own, a drawer over each, brass knobs, a plinth below and a moulded top. (It had been a plain
     brown block with a board on it: three drawers of its own wood drawn on its own wood, which did not show.) The top is
     level with its height, so that what stands on it stands on it. */
  sideboard(b, mat, cx, cz, y0, sx, sy, sz, front) {
    const fx = front[0], fz = front[1], w = fx ? sz : sx, dep = fx ? sx : sz;
    // (u along its length, v up from the floor, t out from its back)
    const pc = (m, u0, u1, v0, v1, t0, t1) => { const u = (u0 + u1) / 2, t = (t0 + t1) / 2 - dep / 2; return b.box(m, cx + fz * u + fx * t, y0 + (v0 + v1) / 2, cz - fx * u + fz * t, fx ? t1 - t0 : u1 - u0, v1 - v0, fx ? u1 - u0 : t1 - t0); };
    const knob = (u, v, t) => { const pl = b.mesh(G.cyl, 'brass', cx + fz * u + fx * (t - dep / 2 + 0.002), y0 + v, cz - fx * u + fz * (t - dep / 2 + 0.002), 0.03, 0.004, 0.03); pl.rotation.set(Math.PI / 2, Math.atan2(fx, fz), 0, 'YXZ'); pl.updateMatrix();
      b.mesh(G.lowSphere, 'brass', cx + fz * u + fx * (t - dep / 2 + 0.016), y0 + v, cz - fx * u + fz * (t - dep / 2 + 0.016), 0.026); };
    const pw = Math.min(0.64, w * 0.27), set = 0.055, P = 0.09, fr = sy - 0.05, dr = 0.15;   // a pedestal's width; how far the middle sits back; the plinth; under the top; a drawer's height
    const bays = [[-w / 2, -w / 2 + pw, dep - 0.014], [-w / 2 + pw, w / 2 - pw, dep - 0.014 - set], [w / 2 - pw, w / 2, dep - 0.014]];
    for (let i = 0; i < 3; i++) {
      const [u0, u1, face] = bays[i];
      pc(mat, u0 + (i === 0 ? 0.015 : 0), u1 - (i === 2 ? 0.015 : 0), 0, P, 0.02, face - 0.02);                       // the plinth, a little in from the case
      pc(mat, u0, u1, P, sy - 0.035, 0, face);                                                                        // the case
      // the drawer under the top: a dark line round it, its front, two knobs (one on a pedestal's)
      const d0 = fr - dr, d1 = fr - 0.012;
      pc('black', u0 + 0.014, u1 - 0.014, d0, d1, face, face + 0.0015);
      pc('frame', u0 + 0.02, u1 - 0.02, d0 + 0.006, d1 - 0.006, face, face + 0.014);
      if (i === 1) { knob(u0 + (u1 - u0) * 0.22, (d0 + d1) / 2, face + 0.014); knob(u1 - (u1 - u0) * 0.22, (d0 + d1) / 2, face + 0.014); } else knob((u0 + u1) / 2, (d0 + d1) / 2, face + 0.014);
      // the doors below: one to a pedestal, a pair in the middle, each a frame with a raised panel in it
      const n = i === 1 ? 2 : 1, dw = (u1 - u0 - 0.028) / n, v0 = P + 0.022, v1 = d0 - 0.02;
      for (let k = 0; k < n; k++) {
        const a = u0 + 0.014 + dw * k, z = a + dw;
        pc('black', a, z, v0, v1, face, face + 0.0015);
        pc(mat, a + 0.005, z - 0.005, v0 + 0.005, v1 - 0.005, face, face + 0.012);
        pc('frame', a + 0.07, z - 0.07, v0 + 0.07, v1 - 0.07, face + 0.012, face + 0.02);                               // the raised panel
        pc(mat, a + 0.1, z - 0.1, v0 + 0.1, v1 - 0.1, face + 0.02, face + 0.0235);                                      // and its field
        // the knob at the edge the door opens by: the inner edge on a pedestal, the meeting edges in the middle
        const ku = i === 0 ? z - 0.04 : i === 2 ? a + 0.04 : k === 0 ? z - 0.04 : a + 0.04;
        knob(ku, (v0 + v1) / 2 + 0.06, face + 0.012);
        pc('brass', ku - 0.006, ku + 0.006, (v0 + v1) / 2 - 0.03, (v0 + v1) / 2 + 0.005, face + 0.012, face + 0.0135);   // the keyhole's plate
      }
    }
    pc(mat, -w / 2 - 0.008, w / 2 + 0.008, sy - 0.05, sy - 0.03, 0, dep - 0.004);            // the moulding under the top
    pc(mat, -w / 2 - 0.022, w / 2 + 0.022, sy - 0.03, sy, 0, dep + 0.014);                   // the top
    // a low gallery along the back of it, a brass rail on little posts, to keep a plate from the wall
    for (let k = 0; k <= 6; k++) { const u = -w / 2 + 0.05 + (w - 0.1) * k / 6; pc('brass', u - 0.006, u + 0.006, sy, sy + 0.07, 0.014, 0.026); }
    pc('brass', -w / 2 + 0.03, w / 2 - 0.03, sy + 0.07, sy + 0.082, 0.014, 0.026);
  },
  drawers(b, mat, cx, cz, y0, sx, sy, sz, front) {
    b.box(mat, cx, y0 + sy / 2, cz, sx, sy, sz);
    const fx = front[0], fz = front[1], w = fx ? sz : sx;
    const n = Math.max(2, Math.round(sy / 0.26)), dh = (sy - 0.12) / n;
    for (let i = 0; i < n; i++) {
      const y = y0 + 0.08 + dh * (i + 0.5);
      b.box('darkWood', cx + fx * (sx / 2 + 0.006), y, cz + fz * (sz / 2 + 0.006), fx ? 0.012 : w - 0.1, dh - 0.03, fz ? 0.012 : w - 0.1);
      for (const e of [-1, 1]) b.mesh(G.sphere, 'brass', cx + fx * (sx / 2 + 0.02) + (fz ? e * w * 0.25 : 0), y, cz + fz * (sz / 2 + 0.02) + (fx ? e * w * 0.25 : 0), 0.016);
    }
    b.box(mat, cx, y0 + sy + 0.015, cz, sx + 0.04, 0.03, sz + 0.04);
  },
  /* A wine rack in a cellar: a deal frame of bins on stout shelves, the bottles laid down in them on their sides, necks
     to the front, a row nestled on a row where a bin is still full. A good many bins are empty: the cellar was drunk
     half dry before the house was shut, and nothing has been laid down since. */
  winerack(b, mat, cx, cz, y0, sx, sy, sz, front) {
    const fx = front[0], fz = front[1];
    const w = fx ? sz : sx, dep = fx ? sx : sz, ry = Math.atan2(fx, fz), rnd = BM.mulberry32(Math.round(cx * 31 + cz * 17) + 5);
    // (u along its width, v up, t from its back to its front)
    const at = (u, t) => [cx + fz * u + fx * (t - dep / 2), cz - fx * u + fz * (t - dep / 2)];
    const pc = (m, u0, u1, v0, v1, t0, t1) => { const [px, pz] = at((u0 + u1) / 2, (t0 + t1) / 2); return b.box(m, px, y0 + (v0 + v1) / 2, pz, fx ? t1 - t0 : u1 - u0, v1 - v0, fx ? u1 - u0 : t1 - t0); };
    const T = 0.03, nb = Math.max(1, Math.round((w - T) / 0.5)), bw = (w - T) / nb, n = Math.max(2, Math.round((sy - 0.1) / 0.35)), sh = (sy - 0.1 - T) / n;
    for (let i = 0; i <= nb; i++) pc(mat, -w / 2 + i * bw, -w / 2 + i * bw + T, 0, sy, 0, dep);                              // the uprights
    for (let j = 0; j < n; j++) pc(mat, -w / 2 + T, w / 2 - T, 0.1 - T + sh * j, 0.1 + sh * j, 0.012, dep - 0.012);               // the shelves
    pc(mat, -w / 2 - 0.02, w / 2 + 0.02, sy - T, sy, 0, dep + 0.02);                                                         // the top
    // a claret bottle, lying along +z from its base to its lip
    const geo = BM.statuaryGeo('bottle', () => { const g = new THREE.LatheGeometry([[0.001, 0], [0.038, 0.004], [0.038, 0.19], [0.016, 0.235], [0.015, 0.3], [0.001, 0.3]].map(p => new THREE.Vector2(p[0], p[1])), 8); g.rotateX(Math.PI / 2); return g; });
    const R = 0.038, pitch = 0.082, per = Math.max(1, Math.floor((bw - T - 0.012) / pitch));
    const lay = (u, v, m) => {
      const back = rnd() < 0.12, t = dep - 0.34 + (rnd() - 0.5) * 0.03, [px, pz] = at(u, back ? t + 0.3 : t);
      b.mesh(geo, m, px, y0 + v + R, pz, 1, 1, 1, back ? ry + Math.PI : ry).userData.noShadow = true;
    };
    for (let j = 0; j < n; j++) for (let i = 0; i < nb; i++) {
      const fill = rnd(), mats = rnd() < 0.5 ? 'bottleDust' : 'darkGlass', uc = -w / 2 + T + (i + 0.5) * bw - T / 2, v = 0.1 + sh * j, from = rnd() < 0.5 ? -1 : 1;
      if (fill < 0.42) continue;                                                              // an empty bin
      const rows = fill < 0.62 ? [1 + Math.floor(rnd() * per)] : fill < 0.84 ? [per, Math.floor(rnd() * per)] : [per, per - 1, Math.floor(rnd() * (per - 1))];
      rows.forEach((count, r) => { const full = r % 2 ? per - 1 : per;
        for (let q = 0; q < Math.min(count, full); q++) lay(uc + from * ((q - (full - 1) / 2) * pitch), v + r * pitch * 0.866, rnd() < 0.25 ? (mats === 'darkGlass' ? 'bottleDust' : 'darkGlass') : mats); });
    }
  },
  bookcase(b, mat, cx, cz, y0, sx, sy, sz, front, name) {
    const fx = front[0], fz = front[1], rack = /wine|jar/.test(name || '');
    const w = fx ? sz : sx, dep = fx ? sx : sz, ry = Math.atan2(fx, fz), rnd = BM.mulberry32(Math.round(cx * 31 + cz * 17));
    // a real case: a back, two sides, a plinth and a top, the shelves set back between them, the books standing in it
    // (u along its width, v up, t from its back to its front)
    const at = (u, t) => [cx + fz * u + fx * (t - dep / 2), cz - fx * u + fz * (t - dep / 2)];
    const pc = (m, u0, u1, v0, v1, t0, t1) => { const [px, pz] = at((u0 + u1) / 2, (t0 + t1) / 2); return b.box(m, px, y0 + (v0 + v1) / 2, pz, fx ? t1 - t0 : u1 - u0, v1 - v0, fx ? u1 - u0 : t1 - t0); };
    pc(mat, -w / 2, w / 2, 0, sy, 0, 0.03);
    pc(mat, -w / 2, -w / 2 + 0.04, 0, sy, 0.03, dep); pc(mat, w / 2 - 0.04, w / 2, 0, sy, 0.03, dep);
    pc(mat, -w / 2 + 0.04, w / 2 - 0.04, 0, 0.1, 0.03, dep - 0.02); pc(mat, -w / 2 + 0.04, w / 2 - 0.04, sy - 0.04, sy, 0.03, dep);
    const n = Math.max(3, Math.round((sy - 0.14) / 0.36)), sh = (sy - 0.14) / n, in0 = -w / 2 + 0.05, in1 = w / 2 - 0.05;
    const cols = rack ? ['fabricRed', 'fabricGreen', 'darkWood', 'leather', 'fabricCream', 'frame'] : ['leather', 'darkWood', 'fabricRed', 'leather', 'fabricGreen', 'frame', 'darkWood', 'leather'];
    const real = !rack && BM.hasModel && BM.hasModel('book_row'), RL = 0.5513, RH = 0.2374, RD = 0.1619;
    for (let i = 0; i < n; i++) {
      const v = 0.1 + sh * i;
      if (i) pc('darkWood', in0 + 0.01, in1 - 0.01, v - 0.025, v, 0.03, dep - 0.012);
      let u = in0 + 0.01;
      // bound sets in rows at the heights the eye falls on (assets/models), single books above and below and between
      const sets = real && v > 0.55 && v < 2.05;
      const loose = (to) => { while (u < to - 0.035) {
        const bw = Math.min(to - u, 0.028 + rnd() * 0.036), bh = (sh - 0.05) * (0.62 + rnd() * 0.34), bd = Math.min(dep - 0.07, 0.15 + rnd() * 0.06);
        if (rnd() < 0.07) { u += bw * 2.5; continue; } // a gap where a book was taken
        const [px, pz] = at(u + bw / 2, dep - 0.035 - bd / 2);
        b.box(cols[Math.floor(rnd() * cols.length)], px, y0 + v + bh / 2, pz, fx ? bd : bw, bh, fx ? bw : bd);
        u += bw + 0.003; } };
      if (sets) {
        while (u < in1 - 0.3) {
          const k = Math.max(0.78, Math.min(1.5, (sh - 0.05) / RH * (0.8 + rnd() * 0.2)));
          if (u + RL * k > in1 || rnd() < 0.22) { loose(Math.min(in1, u + 0.12 + rnd() * 0.3)); continue; }
          const [px, pz] = at(u + RL * k / 2, Math.min(dep - 0.03 - RD * k / 2, 0.05 + RD * k / 2 + 0.06));
          const m = b.mesh(BM.modelGeo('book_row'), BM.modelMat('book_row'), px, y0 + v, pz, k, k, k, ry); m.userData.model = 'book_row'; m.userData.noShadow = true; m.userData.reach = 22;
          u += RL * k + 0.004;
        }
      }
      loose(in1);
    }
    b.box(mat, cx, y0 + sy + 0.03, cz, sx + 0.08, 0.06, sz + 0.08);
  },
  /* A whatnot: open shelves on four turned posts, a knob on each (things stand on its shelves and on its top). */
  whatnot(b, mat, cx, cz, y0, sx, sy, sz) {
    for (const ex of [-1, 1]) for (const ez of [-1, 1]) { const px = cx + ex * (sx / 2 - 0.025), pz = cz + ez * (sz / 2 - 0.025);
      b.mesh(G.cyl, mat, px, y0 + sy / 2, pz, 0.032, sy, 0.032); b.mesh(G.sphere, mat, px, y0 + sy + 0.03, pz, 0.05, 0.06, 0.05); }
    for (const v of [0.07, 0.3, 0.64, 1]) b.box(mat, cx, y0 + sy * v - 0.012, cz, sx, 0.024, sz);
  },
  /* Open shelving (a pantry's, a linen room's, a store's): ends and uprights, a boarded back, and the shelves at
     BM.shelfLevels — what stands on them is put there by the room. */
  shelves(b, mat, cx, cz, y0, sx, sy, sz, front) {
    const fx = front[0], fz = front[1], w = fx ? sz : sx, dep = fx ? sx : sz;
    const at = (u, t) => [cx + fz * u + fx * (t - dep / 2), cz - fx * u + fz * (t - dep / 2)];
    const pc = (m, u0, u1, v0, v1, t0, t1) => { const [px, pz] = at((u0 + u1) / 2, (t0 + t1) / 2); return b.box(m, px, y0 + (v0 + v1) / 2, pz, fx ? t1 - t0 : u1 - u0, v1 - v0, fx ? u1 - u0 : t1 - t0); };
    const bays = Math.max(1, Math.round(w / 1.3));
    // the two ends stand the whole height; between them each shelf is carried on bearers (things stand anywhere along it)
    for (const e of [-1, 1]) pc(mat, e * (w / 2 - 0.02) - 0.02, e * (w / 2 - 0.02) + 0.02, 0, sy, 0, dep);
    pc(mat, -w / 2, w / 2, 0.06, sy, 0, 0.016);
    for (const v of BM.shelfLevels(sy)) { pc(mat, -w / 2 + 0.04, w / 2 - 0.04, v - 0.028, v, 0.016, dep - 0.008);
      for (let i = 1; i < bays; i++) { const u = -w / 2 + w * i / bays; pc(mat, u - 0.02, u + 0.02, v - 0.13, v - 0.028, 0.016, dep - 0.03); } }
    pc(mat, -w / 2 - 0.02, w / 2 + 0.02, sy - 0.03, sy, 0, dep + 0.015);
  },
  /* A kitchen dresser: a base of cupboards with a drawer over each door and a board top, and standing on the back of that an open
     rack: two shelves between two sides, a rail along the front of each to keep the plates from sliding, a cornice. (u along its
     front, v out toward the front, y up. The top of the base is 0.95 above the floor; the shelves' tops 1.215 and 1.635.) */
  dresser(b, mat, cx, cz, y0, sx, sy, sz, front) {
    const fx = front[0], fz = front[1], w = fx ? sz : sx, d = fx ? sx : sz, dr = 0.2, T = 0.95;
    const put = (m, u, v, y, su, sh, sv) => b.box(m, cx + (fx ? fx * v : u), y, cz + (fx ? u : fz * v), fx ? sv : su, sh, fx ? su : sv);
    const knob = (u, y) => b.mesh(G.sphere, 'brass', cx + (fx ? fx * (d / 2 + 0.024) : u), y, cz + (fx ? u : fz * (d / 2 + 0.024)), 0.028);
    put('darkWood', 0, -0.01, y0 + 0.04, w - 0.04, 0.08, d - 0.04);
    put(mat, 0, 0, y0 + 0.5, w, 0.84, d);
    put(mat, 0, 0.012, y0 + T - 0.015, w + 0.04, 0.03, d + 0.03);
    const n = Math.max(2, Math.round(w / 0.8)), bw = w / n;
    for (let i = 0; i < n; i++) {
      const u = -w / 2 + (i + 0.5) * bw;
      put(mat, u, d / 2 + 0.006, y0 + 0.81, bw - 0.06, 0.15, 0.012); knob(u, y0 + 0.81);                      // a drawer
      put(mat, u, d / 2 + 0.006, y0 + 0.41, bw - 0.06, 0.58, 0.012); put('darkWood', u, d / 2 + 0.013, y0 + 0.41, bw - 0.22, 0.42, 0.003);   // the door under it, its sunk panel
      knob(u + (i % 2 ? -1 : 1) * (bw / 2 - 0.09), y0 + 0.46);
    }
    const vr = -d / 2 + dr / 2, yr = y0 + (T + sy) / 2, hr = sy - T;
    put(mat, 0, -d / 2 + 0.01, yr, w, hr, 0.02);
    for (const e of [-1, 1]) put(mat, e * (w / 2 - 0.015), vr, yr, 0.03, hr, dr);
    for (const ys of [1.2, 1.62]) { put(mat, 0, vr, y0 + ys, w - 0.06, 0.03, dr); put('darkWood', 0, -d / 2 + dr - 0.012, y0 + ys + 0.05, w - 0.06, 0.012, 0.012); }
    put(mat, 0, vr + 0.02, y0 + sy - 0.03, w + 0.06, 0.06, dr + 0.06);
  },
  /* A blanket box: a plinth, the case with two sunk panels in its front, a flat lid that oversails it, a lock plate, and a drop
     handle on each end. (What a toy chest is where the scanned one will not fit it: it had been a bare block.) */
  chest(b, mat, cx, cz, y0, sx, sy, sz, front) {
    const fx = front[0], fz = front[1], w = fx ? sz : sx, d = fx ? sx : sz;
    b.box('darkWood', cx, y0 + 0.03, cz, sx + 0.02, 0.06, sz + 0.02);
    b.box(mat, cx, y0 + 0.06 + (sy - 0.1) / 2, cz, sx, sy - 0.1, sz);
    b.box(mat, cx, y0 + sy - 0.02, cz, sx + 0.04, 0.04, sz + 0.04);
    const at = (m, u, y, out, su, sv, st) => b.box(m, cx + fx * (d / 2 + out) + (fz ? u : 0), y, cz + fz * (d / 2 + out) + (fx ? u : 0), fx ? st : su, sv, fz ? st : su);
    for (const e of [-1, 1]) at('darkWood', e * w / 4, y0 + sy / 2, 0.003, w / 2 - 0.1, sy - 0.24, 0.006);
    at('brass', 0, y0 + sy - 0.11, 0.006, 0.05, 0.07, 0.006);
    for (const e of [-1, 1]) b.box('iron', cx + (fx ? 0 : e * (sx / 2 + 0.012)), y0 + sy * 0.6, cz + (fx ? e * (sz / 2 + 0.012) : 0), fx ? 0.12 : 0.02, 0.02, fx ? 0.02 : 0.12);
  },
  trunk(b, mat, cx, cz, y0, sx, sy, sz) {
    // a box four fifths of its height and a barrel lid over it, lying along its long side; iron straps; a brass hasp
    const lx = sx >= sz;
    b.box(mat, cx, y0 + sy * 0.4, cz, sx, sy * 0.8, sz);
    const lid = lx ? b.mesh(G.cyl, mat, cx, y0 + sy * 0.8, cz, sy * 0.4, sx, sz * 0.98) : b.mesh(G.cyl, mat, cx, y0 + sy * 0.8, cz, sx * 0.98, sz, sy * 0.4);
    if (lx) lid.rotation.z = Math.PI / 2; else lid.rotation.x = Math.PI / 2; lid.updateMatrix();
    for (const e of [-1, 1]) { if (lx) b.box('iron', cx + e * sx * 0.3, y0 + sy * 0.4, cz, 0.04, sy * 0.82, sz + 0.02); else b.box('iron', cx, y0 + sy * 0.4, cz + e * sz * 0.3, sx + 0.02, sy * 0.82, 0.04); }
    if (lx) b.box('brass', cx, y0 + sy * 0.55, cz + sz / 2 + 0.01, 0.1, 0.1, 0.02); else b.box('brass', cx + (cx > 0 ? -1 : 1) * (sx / 2 + 0.01), y0 + sy * 0.55, cz, 0.02, 0.1, 0.1);
  },
  bath(b, mat, cx, cz, y0, sx, sy, sz, front, name) {
    // a tin bath is the tub alone, in its own metal; the bathroom's is cast iron, enamelled, a roll top on four feet
    if (/tin/.test(name || '')) { b.mesh(swept('bath', BATH, 2.7, 24), mat, cx, y0 - sy * 0.22, cz, sx, sy * 1.22, sz); return; }
    const lx = sx >= sz;
    b.mesh(swept('bath', BATH, 2.7, 24), 'porcelain', cx, y0, cz, sx, sy, sz);
    for (const [ex, ez] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const fx = cx + ex * (sx / 2 - (lx ? 0.3 : 0.16)), fz = cz + ez * (sz / 2 - (lx ? 0.16 : 0.3));
      b.mesh(G.sphere, 'brass', fx, y0 + 0.045, fz, 0.09, 0.09, 0.09); b.mesh(G.sphere, 'brass', fx, y0 + 0.16, fz, 0.1, 0.24, 0.1);
    }
    // the taps: on standpipes at the end nearer a wall, their spouts over the rim; the plug hole under them
    let e = -1;
    { const w = wallBy(b, cx, cz, y0 + 0.3, sx, sz, 1.4); if (w && (lx ? w[0] : w[1])) e = lx ? w[0] : w[1]; }
    for (const s of [-1, 1]) {
      const px = lx ? cx + e * (sx / 2 + 0.03) : cx + s * 0.09, pz = lx ? cz + s * 0.09 : cz + e * (sz / 2 + 0.03);
      b.mesh(G.post, 'brass', px, y0 + (sy + 0.1) / 2, pz, 0.03, sy + 0.1, 0.03);
      pillarTap(b, px, y0 + sy + 0.1, pz, lx ? -e : 0, lx ? 0 : -e);
    }
    b.mesh(G.cyl, 'black', lx ? cx + e * (sx / 2 - 0.3) : cx, y0 + sy * 0.3 + 0.004, lx ? cz : cz + e * (sz / 2 - 0.3), 0.05, 0.006, 0.05);
  },
  basin(b, mat, cx, cz, y0, sx, sy, sz, front) {
    // a pedestal basin, its back to the wall: the bowl is sunk in a flat deck, with the taps at the back and a splashback
    const f = front || [0, 1], ry = Math.atan2(f[0], f[1]), W = f[0] ? sz : sx, D = f[0] ? sx : sz;
    const at = (u, v) => [cx + u * f[1] + v * f[0], cz - u * f[0] + v * f[1]];
    b.mesh(swept('pedestal', PEDESTAL, 2, 14), 'porcelain', cx - f[0] * D * 0.06, y0, cz - f[1] * D * 0.06, 0.3, sy, 0.3);
    b.mesh(swept('basin', BASIN, 2.5, 20), 'porcelain', cx, y0, cz, W, sy, D, ry);
    { const [x, z] = at(0, -D / 2 + 0.014); b.box('porcelain', x, y0 + sy + 0.035, z, W * 0.92, 0.07, 0.028, ry); }
    for (const u of [-1, 1]) { const [x, z] = at(u * W * 0.25, -D / 2 + 0.055); pillarTap(b, x, y0 + sy, z, f[0], f[1]); }
    { const [x, z] = at(0, D * 0.075); b.mesh(G.cyl, 'black', x, y0 + sy * 0.795 + 0.003, z, 0.04, 0.005, 0.04); }
  },
  wc(b, mat, cx, cz, y0, sx, sy, sz, front) {
    // a pan on its foot with a mahogany seat, the lid up; behind it on the wall a high cistern on brackets, the flush
    // pipe coming down, and the chain with its handle
    const f = front || [0, 1], ry = Math.atan2(f[0], f[1]), W = (f[0] ? sz : sx) - 0.04, D = (f[0] ? sx : sz) - 0.1, h = sy - 0.02;
    const at = (u, v) => [cx + u * f[1] + v * f[0], cz - u * f[0] + v * f[1]];
    const [px, pz] = at(0, 0.05);
    b.mesh(swept('pan', PAN, 2.2, 20), 'porcelain', px, y0, pz, W, h, D, ry);
    { const [x, z] = at(0, 0.05 + D * 0.06); b.mesh(G.cyl, 'darkGlass', x, y0 + h * 0.5 + 0.004, z, W * 0.3, 0.005, D * 0.3); }      // the water in the trap
    b.mesh(swept('seat', SEAT, 2.2, 20), 'darkWood', px, y0 + h, pz, W + 0.03, 0.022, D + 0.02, ry);
    { const L = D + 0.02, [x, z] = at(0, 0.05 - L / 2 - 0.085 * L + 0.02);                                                             // the lid, up, leaning back
      const lid = b.mesh(G.cyl, 'darkWood', x, y0 + h + 0.03 + 0.49 * L, z, W + 0.03, 0.018, L); lid.rotation.set(1.4, ry, 0, 'YXZ'); lid.updateMatrix(); }
    const w = wallBy(b, cx, cz, y0 + 1.0, sx, sz, 0.6), back = (f[0] ? sx : sz) / 2;
    if (w && w[0] === -f[0] && w[1] === -f[1]) {
      const wall = -(back + w[2]), top = y0 + 2.2;
      { const [x, z] = at(0, wall + 0.11); b.box('porcelain', x, top - 0.15, z, 0.5, 0.3, 0.2, ry); b.box('porcelain', x, top + 0.01, z, 0.53, 0.025, 0.23, ry); }
      for (const u of [-0.19, 0.19]) { const [x, z] = at(u, wall + 0.09), [x2, z2] = at(u, wall + 0.02); b.box('iron', x, top - 0.33, z, 0.03, 0.06, 0.18, ry); b.box('iron', x2, top - 0.42, z2, 0.03, 0.18, 0.03, ry); }
      { const [x, z] = at(0, wall + 0.05); b.mesh(G.post, 'brass', x, (top - 0.3 + y0 + h * 0.8) / 2, z, 0.04, top - 0.3 - (y0 + h * 0.8), 0.04); }      // the flush pipe
      { const v0 = wall + 0.05, v1 = 0.05 - D / 2 + 0.03, [x, z] = at(0, (v0 + v1) / 2); b.box('brass', x, y0 + h * 0.8, z, 0.04, 0.04, v1 - v0 + 0.04, ry); }
      { const [x, z] = at(0.33, wall + 0.11); b.box('iron', x, top - 0.02, z, 0.2, 0.015, 0.02, ry); }                                                  // the lever
      { const [x, z] = at(0.42, wall + 0.11); b.mesh(G.post, 'iron', x, top - 0.02 - 0.45, z, 0.008, 0.9, 0.008); b.mesh(G.sphere, 'darkWood', x, top - 0.98, z, 0.045, 0.11, 0.045); }
    }
  },
  panel(b, mat, cx, cz, y0, sx, sy, sz) {
    b.box(mat, cx, y0 + sy / 2, cz, sx, sy, sz);
    b.box('panel', cx, y0 + sy * 0.55, cz + sz / 2 + 0.006, sx - 0.2, sy * 0.6, 0.012);
    b.box(mat, cx, y0 + sy + 0.03, cz, sx + 0.06, 0.06, sz + 0.04);
  },
};

/* Which piece a name is. */
/* The heights of the shelves of open shelving of a given height (their top faces, from its foot). */
BM.shelfLevels = function (sy) { const l = []; for (let v = 0.5; v <= sy - 0.3; v += 0.45) l.push(+v.toFixed(3)); return l; };
function pieceOf(name) {
  const n = (name || '').toLowerCase();
  if (/rocking horse/.test(n)) return 'rockinghorse';
  if (/dress form/.test(n)) return 'dressform';
  if (/camp bed/.test(n)) return 'campbed';
  if (/servant bed|iron bed/.test(n)) return 'ironbed';
  if (/garden seat/.test(n)) return 'gardenseat';
  if (/mangle/.test(n)) return 'mangle';
  if (/trolley/.test(n)) return 'trolley';
  if (/dining chair|^chair|kitchen chair|windsor/.test(n)) return 'chair';
  if (/stool/.test(n)) return 'stool';
  if (/sofa|settee|settle|armchair|reading chair|chaise/.test(n)) return 'seating';
  if (/narrow bed|^bed$|^bed /.test(n) || n === 'bed') return 'bed';
  if (/cot/.test(n)) return 'cot';
  if (/headboard/.test(n)) return 'panel';
  if (/pantry shelves|linen shelves|store shelves|jar shelves/.test(n)) return 'shelves';
  if (/whatnot/.test(n)) return 'whatnot';
  if (/filing cabinet/.test(n)) return 'filing';
  if (/meat safe/.test(n)) return 'meatsafe';
  if (/dresser/.test(n)) return 'dresser';
  if (/wardrobe|press|cabinet/.test(n)) return 'cupboard';
  if (/^sideboard$/.test(n)) return 'sideboard';
  if (/sideboard|chest of drawers|dressing table/.test(n)) return 'drawers';
  if (/wine rack/.test(n)) return 'winerack';
  if (/bookcase/.test(n)) return 'bookcase';
  if (/toy chest|linen chest|tack chest|blanket box/.test(n)) return 'chest';
  if (/trunk|tea chest|hall chest/.test(n)) return 'trunk';
  if (/bath$/.test(n)) return 'bath';
  if (/basin/.test(n)) return 'basin';
  if (/^wc$|lavatory/.test(n)) return 'wc';
  if (/^range$/.test(n)) return 'range';
  if (/desk/.test(n)) return 'desk';
  if (/coat stand|hat stand/.test(n)) return 'coatstand';
  if (/stand$|side table|bedside|landing table|nursery table|shelf$/.test(n)) return 'stand';
  if (/lectern/.test(n)) return 'lectern';
  if (/table|bench|lectern/.test(n)) return 'table';
  return null;
}

/* The furniture call: the same collision box, a real piece on top of it. */
B.furniture = function (mat, cx, cz, y0, sx, sy, sz, name) {
  const w = this.phys.addWall(cx - sx / 2, cx + sx / 2, cz - sz / 2, cz + sz / 2, y0, y0 + sy, { kind: 'furniture', tag: name || 'furniture' });
  w.room = this.room;
  if (!mat) return w;
  const piece = this.plain ? null : pieceOf(name);   // (the modern house: clean, plain pieces)
  const built = () => {
    // which way a case piece faces: away from the nearest wall
    let front = [0, 1];
    if (piece === 'cupboard' || piece === 'dresser' || piece === 'filing' || piece === 'meatsafe' || piece === 'chest' || piece === 'drawers' || piece === 'sideboard' || piece === 'bookcase' || piece === 'winerack' || piece === 'shelves' || piece === 'chair' || piece === 'gardenseat' || piece === 'basin' || piece === 'wc' || piece === 'range') {
      let best = Infinity;
      for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const hit = this.phys.occluded(cx + nx * (sx / 2 + 0.05), y0 + 1.0, cz + nz * (sz / 2 + 0.05), cx + nx * (sx / 2 + 1.2), y0 + 1.0, cz + nz * (sz / 2 + 1.2));
        if (hit && hit.kind === 'wall') { const d = nx ? Math.abs((nx > 0 ? hit.x0 : hit.x1) - cx) : Math.abs((nz > 0 ? hit.z0 : hit.z1) - cz); if (d < best) { best = d; front = [-nx, -nz]; } }
      }
      // (a sideboard stands with its back to a wall along its length: and under a window, where the wall is only breast high
      // and the look-out above finds none, it had turned its doors to the end of the room)
      if (piece === 'sideboard') {
        const across = sx < sz ? [[1, 0], [-1, 0]] : [[0, 1], [0, -1]]; let near = Infinity; front = across[0].map(v => -v);
        for (const [nx, nz] of across) for (const h of [0.3, 1.0]) {
          const hit = this.phys.occluded(cx + nx * (sx / 2 - 0.05), y0 + h, cz + nz * (sz / 2 - 0.05), cx + nx * (sx / 2 + 1.2), y0 + h, cz + nz * (sz / 2 + 1.2));
          if (hit && hit.kind === 'wall') { const d = nx ? Math.abs((nx > 0 ? hit.x0 : hit.x1) - cx) : Math.abs((nz > 0 ? hit.z0 : hit.z1) - cz); if (d < near) { near = d; front = [-nx, -nz]; } }
        }
      }
    }
    if (piece && PIECES[piece]) {
      if (piece === 'chair') {
        // a chair's back is away from the table it sits at
        let back = front;
        const t = this.phys.furniture.find(f => f !== w && /table|desk/.test(f.tag) && Math.abs((f.x0 + f.x1) / 2 - cx) < 3 && Math.abs((f.z0 + f.z1) / 2 - cz) < 3);
        if (t) { const dx = (t.x0 + t.x1) / 2 - cx, dz = (t.z0 + t.z1) / 2 - cz; back = Math.abs(dx) > Math.abs(dz) ? [-Math.sign(dx), 0] : [0, -Math.sign(dz)]; }
        PIECES.chair(this, mat, cx, cz, y0, sx, sy, sz, back);
      } else if (piece === 'seating') PIECES.seating(this, mat, cx, cz, y0, sx, sy, sz, /chaise/.test(name) ? 'chaise' : 'sofa');
      else PIECES[piece](this, mat, cx, cz, y0, sx, sy, sz, front, name);
      return;
    }
    const m = this.boxE(mat, cx - sx / 2, cx + sx / 2, y0, y0 + sy, cz - sz / 2, cz + sz / 2);
    m.userData.wall = w.id;
  };
  // a real piece of furniture, where one suits this box (32-models): it is chosen once the house is built, and the
  // built one above is drawn then if the real one will not do; the built ones are for all the rest
  if (!this.plain && this.realPiece && this.realPiece(name, w, cx, cz, y0, sx, sy, sz, built)) return w;
  built();
  return w;
};

/* ---- a dust sheet thrown over something: a cloth lying on its top and hanging to the floor in folds. One shape for a
   box, one for a sofa (its back, its arms and its seat showing through, the back along -z), each made for a box one
   metre each way standing on the floor, and scaled to the piece. ---- */
const DRAPE = {};
BM.drapeGeo = function (kind) {
  if (DRAPE[kind]) return DRAPE[kind];
  const N = 72, top = [0, 0.4, 0.72, 0.92, 1.0], skirt = [[0.012, 0.9], [0.03, 0.62], [0.045, 0.3], [0.06, 0.04], [0.11, 0.012]];
  let R = th => Math.pow(Math.pow(Math.abs(Math.cos(th)) / 0.5, 6) + Math.pow(Math.abs(Math.sin(th)) / 0.5, 6), -1 / 6);   // a box's plan, its corners rounded
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const H = kind === 'sofa' ? (u, v) => Math.max(0.5, sm(-0.14, -0.3, v), 0.74 * sm(0.3, 0.42, Math.abs(u))) + 0.012 * Math.cos(u * 9) * Math.cos(v * 7)
    : kind === 'piano' ? (u, v) => (1 - 0.24 * sm(-0.4, -0.46, v)) * (1 - 0.012 * (1 - Math.cos(u * 6.283) * Math.cos(v * 6.283)))   // (the lid, and the step down over the keys)
    : (u, v) => 1 - 0.0175 * (1 - Math.cos(u * 6.283) * Math.cos(v * 6.283));
  if (kind === 'piano') {
    // a grand piano's plan: the keyboard across one end (v = -0.5), the straight spine down the bass side (u = -0.5), the
    // bentside curving in from the treble side to a narrow tail. Where a ray from the middle leaves it, corners softened.
    const O = [[-0.5, -0.5], [0.5, -0.5], [0.5, -0.12], [0.47, 0.02], [0.37, 0.16], [0.23, 0.28], [0.1, 0.39], [0.0, 0.46], [-0.12, 0.5], [-0.4, 0.5], [-0.5, 0.45]];
    const ray = th => { const c = Math.cos(th), s = Math.sin(th); let best = 0.5;
      for (let i = 0; i < O.length; i++) { const a = O[i], b = O[(i + 1) % O.length], ex = b[0] - a[0], ey = b[1] - a[1], den = c * ey - s * ex; if (Math.abs(den) < 1e-9) continue;
        const t = (a[0] * ey - a[1] * ex) / den, q = (a[0] * s - a[1] * c) / den; if (t > 0 && q >= -1e-6 && q <= 1 + 1e-6) best = t; }
      return best; };
    const dth = Math.PI * 2 / N;
    R = th => (ray(th - dth) + 2 * ray(th) + ray(th + dth)) / 4;
  }
  const rows = top.length + skirt.length, pos = [], uv = [], idx = [];
  for (let k = 0; k < rows; k++) for (let i = 0; i <= N; i++) {
    const th = i / N * Math.PI * 2, r = R(th), ca = Math.cos(th), sa = Math.sin(th);
    if (k < top.length) { const f = top[k], u = ca * r * f, v = sa * r * f; pos.push(u, H(u, v), v); }
    else {
      const [o, y] = skirt[k - top.length], edge = H(ca * r, sa * r), fold = (1 - y) * (0.028 * Math.sin(th * 17 + 1.3) + 0.016 * Math.sin(th * 29));
      pos.push(ca * (r + o + fold), Math.max(0.012, edge * y), sa * (r + o + fold));
    }
    uv.push(i / N * 6, k / rows * 2);
  }
  for (let k = 0; k < rows - 1; k++) for (let i = 0; i < N; i++) { const a = k * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
  g.userData.canonical = 'statuary:drape-' + kind;
  return DRAPE[kind] = g;
};
/* The sheet over a box w wide, h high and d deep standing on y0 (ry turns a sofa's back to where it should be). */
B.dustSheet = function (cx, y0, cz, w, h, d, kind, ry) { return this.mesh(BM.drapeGeo(kind || 'box'), 'dustSheet', cx, y0, cz, w, h, d, ry || 0); };

/* The map on a library globe: the seas the colour of old paper, the land in faded washes, the lines of latitude and
   longitude, the equator and the ecliptic, the whole under a brown varnish. Drawn flat, wrapped round the ball. */
let GLOBE = null;
BM.globeMat = function () {
  if (GLOBE) return GLOBE;
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const g = c.getContext('2d'), W = 512, H = 256, X = lon => (lon + 180) / 360 * W, Y = lat => (90 - lat) / 180 * H;
  g.fillStyle = '#b9ad84'; g.fillRect(0, 0, W, H);
  const LAND = [
    ['#a98f5a', [[-165, 65], [-140, 70], [-95, 72], [-80, 62], [-60, 50], [-78, 35], [-82, 25], [-97, 18], [-88, 14], [-80, 8], [-105, 22], [-118, 33], [-125, 48], [-150, 58]]],
    ['#9c9a62', [[-80, 10], [-62, 10], [-50, 0], [-35, -8], [-40, -22], [-55, -35], [-68, -52], [-75, -45], [-71, -18], [-81, -5]]],
    ['#b08a66', [[-10, 36], [0, 44], [-5, 48], [5, 52], [10, 56], [5, 60], [15, 70], [30, 70], [42, 66], [40, 48], [28, 42], [22, 36], [12, 44], [3, 42]]],
    ['#b39a58', [[-17, 15], [-10, 30], [10, 37], [32, 31], [42, 12], [51, 11], [40, -5], [38, -20], [30, -32], [19, -35], [13, -18], [9, 3], [-8, 5]]],
    ['#a3936a', [[42, 66], [70, 72], [105, 77], [140, 72], [170, 66], [160, 58], [142, 50], [128, 38], [120, 24], [108, 12], [100, 5], [98, 18], [88, 22], [78, 8], [72, 20], [60, 25], [50, 28], [38, 36], [40, 48]]],
    ['#ac8c5c', [[114, -22], [130, -12], [142, -11], [153, -27], [147, -38], [132, -33], [116, -34]]],
    ['#bdb294', [[-55, 60], [-22, 70], [-25, 82], [-60, 80]]], ['#b08a66', [[-5, 50], [1, 51], [-2, 58], [-6, 56]]],
    ['#a3936a', [[131, 31], [141, 36], [142, 44], [136, 36]]], ['#ac8c5c', [[167, -46], [174, -41], [178, -37], [173, -35]]], ['#b39a58', [[44, -24], [50, -15], [48, -25]]],
    ['#bdb294', [[-180, -72], [-120, -74], [-60, -66], [0, -70], [60, -67], [120, -66], [180, -72], [180, -90], [-180, -90]]],
  ];
  for (const [col, pts] of LAND) {
    g.fillStyle = col; g.beginPath(); pts.forEach(([lo, la], i) => i ? g.lineTo(X(lo), Y(la)) : g.moveTo(X(lo), Y(la))); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(70,50,25,0.7)'; g.lineWidth = 1; g.stroke();
  }
  g.strokeStyle = 'rgba(70,55,30,0.35)'; g.lineWidth = 0.6;
  for (let lo = -180; lo <= 180; lo += 15) { g.beginPath(); g.moveTo(X(lo), 0); g.lineTo(X(lo), H); g.stroke(); }
  for (let la = -75; la <= 75; la += 15) { g.beginPath(); g.moveTo(0, Y(la)); g.lineTo(W, Y(la)); g.stroke(); }
  g.strokeStyle = 'rgba(60,40,20,0.8)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, Y(0)); g.lineTo(W, Y(0)); g.stroke();
  g.strokeStyle = 'rgba(120,40,20,0.55)'; g.lineWidth = 1; g.beginPath(); for (let lo = -180; lo <= 180; lo += 6) { const y = Y(23.4 * Math.sin(lo * Math.PI / 180)); lo === -180 ? g.moveTo(X(lo), y) : g.lineTo(X(lo), y); } g.stroke();   // the ecliptic
  for (const la of [23.4, -23.4, 66.6, -66.6]) { g.setLineDash && g.setLineDash([4, 3]); g.strokeStyle = 'rgba(60,40,20,0.5)'; g.beginPath(); g.moveTo(0, Y(la)); g.lineTo(W, Y(la)); g.stroke(); }
  g.setLineDash && g.setLineDash([]);
  const rnd = BM.mulberry32(1851);
  for (let i = 0; i < 140; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '60,40,15' : '230,215,170'},${0.04 + rnd() * 0.06})`; g.beginPath(); g.ellipse(rnd() * W, rnd() * H, 4 + rnd() * 22, 3 + rnd() * 10, rnd() * 3, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(70,45,10,0.22)'; g.fillRect(0, 0, W, H);
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
  GLOBE = new THREE.MeshPhongMaterial({ map: t, shininess: 70, specular: 0x4a4030 }); GLOBE.userData.unique = true;
  return GLOBE;
};

/* ---- paintings: painted on a canvas, varnished, crazed, framed ---- */
const PAINT = {};
/* Who sits for the portraits that have names under them (41-mansion: the gallery) or a story (Eleanor as a child). */
const SITTERS = {
  11: { woman: false, age: 0.75, stern: true, coat: [0, 0, 7] }, 12: { woman: true, age: 0.5 }, 13: { woman: false, age: 0.2 },
  61: { woman: false, wig: true, age: 0.8, stern: true, coat: [350, 40, 16] }, 62: { woman: false, wig: true, age: 0.6, coat: [225, 30, 14] },
  63: { woman: false, stock: true, age: 0.5 }, 64: { woman: false, beard: true, age: 0.75 }, 65: { woman: false, uniform: true, moustache: true, age: 0.1, coat: [48, 32, 24] },
  81: { child: true, woman: true, age: 0 },
};
/* A half-length portrait in oils. ar is how much taller than wide a dot of the canvas is on the wall; who says who sits. */
function paintPortrait(g, W, H, rnd, ar, who, wide) {
  who = who || {};
  const hsl = (h, s, l, a) => `hsla(${h},${s}%,${l}%,${a === undefined ? 1 : a})`;
  const turn = who.turn || (rnd() < 0.5 ? -1 : 1);                       // the way the sitter is turned; the light falls from the other side
  const woman = who.woman !== undefined ? who.woman : rnd() < 0.35, child = !!who.child;
  const age = who.age !== undefined ? who.age : rnd();                    // 0 young … 1 old
  const hairH = 18 + rnd() * 18, hairL = who.wig ? 78 : age > 0.7 ? 55 + rnd() * 20 : 8 + rnd() * 22, hairS = who.wig || age > 0.7 ? 6 : 35;
  const skinL = 58 + rnd() * 10, skinH = 22 + rnd() * 8;
  const coat = who.coat || [[0, 0, 7], [225, 30, 14], [150, 25, 12], [350, 40, 16], [30, 20, 14]][Math.floor(rnd() * 5)];
  // the ground: umber, lighter behind the shoulder on the lit side
  g.fillStyle = hsl(28, 24, 8 + rnd() * 3); g.fillRect(0, 0, W, H);
  const gx = W * (0.5 - turn * 0.2), gl = g.createRadialGradient(gx, H * 0.36, 2, gx, H * 0.36, H * 0.62);
  gl.addColorStop(0, hsl(34, 30, 34, 0.75)); gl.addColorStop(0.5, hsl(30, 28, 20, 0.35)); gl.addColorStop(1, hsl(30, 20, 8, 0));
  g.fillStyle = gl; g.fillRect(0, 0, W, H);
  const hh = H * (child ? 0.13 : 0.115) * (wide ? 1.55 : 1), hw = hh * 0.74 * ar, cx = W * (0.5 + turn * 0.03), cy = H * (wide ? 0.4 : child ? 0.42 : 0.35);
  const sw = hw * (woman || child ? 2.35 : 3.05), sy = cy + hh * (child ? 1.45 : 1.6);
  const lit = (x0, y0, r, stops) => { const q = g.createRadialGradient(x0, y0, 1, x0, y0, r); for (const [t, c] of stops) q.addColorStop(t, c); return q; };
  // the coat or gown: shoulders falling away from the neck, down out of the picture
  const body = () => { g.beginPath(); g.moveTo(cx - hw * 0.5, cy + hh * 0.95); g.quadraticCurveTo(cx - sw * (woman || child ? 0.45 : 0.7), sy - hh * (woman || child ? 0.1 : 0.18), cx - sw, sy + hh * 0.3);
    g.quadraticCurveTo(cx - sw * 1.18, sy + hh * 1.4, cx - sw * 1.22, H + 2); g.lineTo(cx + sw * 1.22, H + 2);
    g.quadraticCurveTo(cx + sw * 1.18, sy + hh * 1.4, cx + sw, sy + hh * 0.3); g.quadraticCurveTo(cx + sw * (woman || child ? 0.45 : 0.7), sy - hh * (woman || child ? 0.1 : 0.18), cx + hw * 0.5, cy + hh * 0.95); g.closePath(); };
  body(); g.fillStyle = lit(cx - turn * sw * 0.7, sy + hh * 0.6, sw * 2.4, [[0, hsl(coat[0], coat[1], coat[2] + 13)], [0.45, hsl(coat[0], coat[1], coat[2] + 3)], [1, hsl(coat[0], coat[1], Math.max(2, coat[2] - 5))]]); g.fill();
  g.save(); body(); g.clip();
  if (who.uniform) {                                                       // khaki: a collar, a cross belt, buttons
    g.strokeStyle = hsl(28, 45, 16); g.lineWidth = hw * 0.34; g.beginPath(); g.moveTo(cx + turn * sw * 0.95, sy + hh * 0.2); g.lineTo(cx - turn * sw * 0.5, H); g.stroke();
    for (let i = 0; i < 4; i++) { g.fillStyle = hsl(44, 60, 52); g.beginPath(); g.arc(cx, sy + hh * (0.75 + i * 0.75), hw * 0.07, 0, 7); g.fill(); }
  } else if (!woman && !child) {                                           // lapels: two long dark folds to the first button
    for (const e of [-1, 1]) { g.fillStyle = hsl(coat[0], coat[1], Math.max(2, coat[2] - 4), 0.9); g.beginPath(); g.moveTo(cx + e * hw * 0.62, cy + hh * 1.05); g.lineTo(cx + e * sw * 0.62, sy + hh * 1.5); g.lineTo(cx + e * hw * 0.08, sy + hh * 2.6); g.lineTo(cx, sy + hh * 0.7); g.closePath(); g.fill();
      g.strokeStyle = hsl(coat[0], coat[1], coat[2] + 16, 0.5); g.lineWidth = 0.8; g.beginPath(); g.moveTo(cx + e * sw * 0.62, sy + hh * 1.5); g.lineTo(cx + e * hw * 0.08, sy + hh * 2.6); g.stroke(); }
  }
  g.restore();
  const skin = (l, a) => hsl(skinH, 42, l, a);
  // the neck, and what is worn at it
  g.fillStyle = skin(skinL - 16); g.beginPath(); g.ellipse(cx, cy + hh * 1.02, hw * 0.46, hh * 0.5, 0, 0, 7); g.fill();
  if (woman || child) {                                                    // an open neck, a lace edge, a string of pearls
    g.fillStyle = lit(cx - turn * hw * 0.5, sy - hh * 0.2, sw, [[0, skin(skinL - 3)], [1, skin(skinL - 20)]]);
    g.beginPath(); g.moveTo(cx - sw * 0.62, sy + hh * 0.12); g.quadraticCurveTo(cx, sy + hh * 1.25, cx + sw * 0.62, sy + hh * 0.12); g.quadraticCurveTo(cx, sy - hh * 0.75, cx - sw * 0.62, sy + hh * 0.12); g.fill();
    g.strokeStyle = hsl(42, 25, 84, 0.9); g.lineWidth = Math.max(1.4, hh * 0.09); g.beginPath(); g.moveTo(cx - sw * 0.64, sy + hh * 0.1); g.quadraticCurveTo(cx, sy + hh * 1.3, cx + sw * 0.64, sy + hh * 0.1); g.stroke();
    if (woman) for (let i = -5; i <= 5; i++) { const t = i / 5; g.fillStyle = hsl(45, 30, 86); g.beginPath(); g.arc(cx + t * hw * 0.62, cy + hh * (1.42 - t * t * 0.3), Math.max(0.9, hh * 0.035), 0, 7); g.fill(); }
  } else if (who.stock || who.wig) {                                       // a white stock and a fall of linen
    g.fillStyle = hsl(42, 18, 84); g.beginPath(); g.ellipse(cx, cy + hh * 1.18, hw * 0.52, hh * 0.24, 0, 0, 7); g.fill();
    g.beginPath(); g.moveTo(cx - hw * 0.36, cy + hh * 1.25); g.lineTo(cx + hw * 0.36, cy + hh * 1.25); g.lineTo(cx + hw * 0.2, sy + hh * 1.3); g.lineTo(cx - hw * 0.2, sy + hh * 1.3); g.closePath(); g.fill();
    g.strokeStyle = hsl(40, 12, 62, 0.8); g.lineWidth = 0.7; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(cx - hw * 0.3, cy + hh * (1.42 + i * 0.26)); g.quadraticCurveTo(cx, cy + hh * (1.52 + i * 0.26), cx + hw * 0.3, cy + hh * (1.42 + i * 0.26)); g.stroke(); }
  } else {                                                                 // a collar and a tie
    g.fillStyle = hsl(42, 15, 86);
    for (const e of [-1, 1]) { g.beginPath(); g.moveTo(cx, cy + hh * 1.5); g.lineTo(cx + e * hw * 0.56, cy + hh * 1.08); g.lineTo(cx + e * hw * 0.6, cy + hh * 1.4); g.lineTo(cx + e * hw * 0.2, cy + hh * 1.86); g.closePath(); g.fill(); }
    g.fillStyle = who.uniform ? hsl(40, 30, 28) : hsl([350, 220, 140, 30][Math.floor(rnd() * 4)], 45, 20);
    g.beginPath(); g.moveTo(cx - hw * 0.12, cy + hh * 1.5); g.lineTo(cx + hw * 0.12, cy + hh * 1.5); g.lineTo(cx + hw * 0.17, sy + hh * 1.5); g.lineTo(cx, sy + hh * 1.75); g.lineTo(cx - hw * 0.17, sy + hh * 1.5); g.closePath(); g.fill();
  }
  // the hair behind the head
  const hair = (l, a) => hsl(hairH, hairS, l, a);
  g.fillStyle = hair(hairL - 4);
  if (who.wig) { g.beginPath(); g.ellipse(cx, cy - hh * 0.08, hw * 1.34, hh * 1.2, 0, 0, 7); g.fill(); for (const e of [-1, 1]) for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(cx + e * hw * 1.12, cy + hh * (0.25 + i * 0.36), hw * 0.34, hh * 0.21, 0, 0, 7); g.fill(); } }
  else if (woman) { g.beginPath(); g.ellipse(cx, cy - hh * 0.12, hw * 1.2, hh * 1.14, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(cx + turn * hw * 0.3, cy - hh * 1.12, hw * 0.52, hh * 0.3, 0, 0, 7); g.fill(); }
  else if (child) { g.beginPath(); g.ellipse(cx, cy - hh * 0.05, hw * 1.22, hh * 1.2, 0, 0, 7); g.fill(); }
  else { g.beginPath(); g.ellipse(cx, cy - hh * 0.2, hw * 1.1, hh * 1.0, 0, 0, 7); g.fill(); }
  // the head: lit on one side, falling into shadow on the other, the jaw narrower than the brow
  const face = () => { g.beginPath(); g.moveTo(cx - hw, cy - hh * 0.2); g.bezierCurveTo(cx - hw, cy - hh * 1.25, cx + hw, cy - hh * 1.25, cx + hw, cy - hh * 0.2);
    g.bezierCurveTo(cx + hw, cy + hh * 0.5, cx + hw * 0.55, cy + hh * 1.02, cx, cy + hh * 1.04); g.bezierCurveTo(cx - hw * 0.55, cy + hh * 1.02, cx - hw, cy + hh * 0.5, cx - hw, cy - hh * 0.2); g.closePath(); };
  face(); g.fillStyle = lit(cx - turn * hw * 0.45, cy - hh * 0.3, hw * 2.3, [[0, skin(skinL + 9)], [0.4, skin(skinL)], [0.75, skin(skinL - 17)], [1, skin(skinL - 30)]]); g.fill();
  g.save(); face(); g.clip();
  // the shadowed side of the face, the hollows of the eyes, under the nose and the lip, the cheeks
  g.fillStyle = lit(cx + turn * hw * 1.25, cy + hh * 0.1, hw * 1.25, [[0, hsl(skinH - 6, 40, skinL - 36, 0.75)], [1, hsl(skinH, 40, skinL - 30, 0)]]); g.fillRect(cx - hw * 2, cy - hh * 2, hw * 4, hh * 4);
  const ey = cy - hh * 0.1, ex = hw * 0.4, er = Math.max(1.6, hw * 0.17);
  for (const e of [-1, 1]) { g.fillStyle = lit(cx + e * ex, ey - hh * 0.02, hw * 0.42, [[0, hsl(skinH - 8, 35, skinL - 26, 0.62)], [1, hsl(skinH, 35, skinL - 20, 0)]]); g.fillRect(cx - hw * 2, cy - hh * 2, hw * 4, hh * 4);
    g.fillStyle = hsl(350, 45, skinL - 6, 0.16); g.beginPath(); g.ellipse(cx + e * hw * 0.52, cy + hh * 0.34, hw * 0.3, hh * 0.2, 0, 0, 7); g.fill(); }
  g.fillStyle = hsl(skinH - 6, 38, skinL - 26, 0.5); g.beginPath(); g.ellipse(cx + turn * hw * 0.13, cy + hh * 0.2, hw * 0.1, hh * 0.3, 0, 0, 7); g.fill();          // the side of the nose
  g.fillStyle = skin(skinL + 13, 0.5); g.beginPath(); g.ellipse(cx - turn * hw * 0.04, cy + hh * 0.2, hw * 0.06, hh * 0.24, 0, 0, 7); g.fill();                  // its ridge
  g.fillStyle = hsl(skinH - 8, 38, skinL - 30, 0.6); g.beginPath(); g.ellipse(cx + turn * hw * 0.04, cy + hh * 0.43, hw * 0.17, hh * 0.045, 0, 0, 7); g.fill();     // under it
  g.fillStyle = hsl(skinH - 6, 38, skinL - 28, 0.4); g.beginPath(); g.ellipse(cx, cy + hh * 0.74, hw * 0.2, hh * 0.05, 0, 0, 7); g.fill();                        // under the lip
  if (age > 0.55) { g.strokeStyle = hsl(skinH - 6, 35, skinL - 26, 0.4); g.lineWidth = 0.8; for (const e of [-1, 1]) { g.beginPath(); g.moveTo(cx + e * hw * 0.24, cy + hh * 0.4); g.quadraticCurveTo(cx + e * hw * 0.42, cy + hh * 0.56, cx + e * hw * 0.36, cy + hh * 0.72); g.stroke(); } }
  g.restore();
  // the mouth, the eyes and the brows
  g.strokeStyle = hsl(358, 42, skinL - 30, 0.9); g.lineWidth = Math.max(1, hh * 0.05); g.lineCap = 'round';
  g.beginPath(); g.moveTo(cx - hw * 0.25, cy + hh * 0.6); g.quadraticCurveTo(cx, cy + hh * (0.63 - (who.stern ? 0.03 : 0)), cx + hw * 0.25, cy + hh * 0.6); g.stroke();
  g.strokeStyle = hsl(356, 45, skinL - 14, 0.55); g.lineWidth = Math.max(1, hh * 0.045); g.beginPath(); g.moveTo(cx - hw * 0.17, cy + hh * 0.655); g.quadraticCurveTo(cx, cy + hh * 0.7, cx + hw * 0.17, cy + hh * 0.655); g.stroke();
  const eyes = [];
  for (const e of [-1, 1]) {
    const x = cx + e * ex + turn * hw * 0.03;
    g.fillStyle = hsl(40, 12, 76); g.beginPath(); g.ellipse(x, ey, er, er * 0.52, 0, 0, 7); g.fill();
    g.fillStyle = hsl(who.eyes || [210, 30, 100, 25][Math.floor(rnd() * 4)], 30, 22); g.beginPath(); g.arc(x + turn * er * 0.12, ey, er * 0.5, 0, 7); g.fill();
    g.fillStyle = '#080503'; g.beginPath(); g.arc(x + turn * er * 0.12, ey, er * 0.24, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,250,235,0.85)'; g.beginPath(); g.arc(x - turn * er * 0.1, ey - er * 0.14, Math.max(0.5, er * 0.11), 0, 7); g.fill();
    g.strokeStyle = hsl(skinH - 8, 35, skinL - 40, 0.9); g.lineWidth = Math.max(0.9, er * 0.2); g.beginPath(); g.moveTo(x - er * 1.05, ey + er * 0.05); g.quadraticCurveTo(x, ey - er * 0.78, x + er * 1.05, ey + er * 0.05); g.stroke();   // the lid
    g.strokeStyle = hair(Math.min(hairL, 30) - 2, 0.85); g.lineWidth = Math.max(1.2, hh * 0.055); g.beginPath(); g.moveTo(x - e * er * 1.15, ey - er * 1.25); g.quadraticCurveTo(x, ey - er * 1.75, x + e * er * 1.3, ey - er * 1.1); g.stroke();   // the brow
    eyes.push([x, ey]);
  }
  // the hair over the brow and the temples; whiskers, a beard, a cap
  g.fillStyle = hair(hairL);
  if (who.wig) { g.beginPath(); g.moveTo(cx - hw * 1.08, cy + hh * 0.1); g.bezierCurveTo(cx - hw * 1.2, cy - hh * 1.5, cx + hw * 1.2, cy - hh * 1.5, cx + hw * 1.08, cy + hh * 0.1); g.bezierCurveTo(cx + hw * 0.86, cy - hh * 0.95, cx - hw * 0.86, cy - hh * 0.95, cx - hw * 1.08, cy + hh * 0.1); g.fill();
    g.strokeStyle = hsl(30, 8, 58, 0.5); g.lineWidth = 0.7; for (const e of [-1, 1]) for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(cx + e * hw * 1.12, cy + hh * (0.25 + i * 0.36), hw * 0.26, hh * 0.13, 0, 0, 7); g.stroke(); } }
  else if (woman) { g.beginPath(); g.moveTo(cx - hw * 1.06, cy + hh * 0.3); g.bezierCurveTo(cx - hw * 1.2, cy - hh * 1.45, cx + hw * 1.2, cy - hh * 1.45, cx + hw * 1.06, cy + hh * 0.3);
    g.bezierCurveTo(cx + hw * 0.95, cy - hh * 0.5, cx + hw * 0.5, cy - hh * 0.86, cx, cy - hh * 0.9); g.bezierCurveTo(cx - hw * 0.5, cy - hh * 0.86, cx - hw * 0.95, cy - hh * 0.5, cx - hw * 1.06, cy + hh * 0.3); g.fill(); }
  else { g.beginPath(); g.moveTo(cx - hw * 1.04, cy - hh * 0.05); g.bezierCurveTo(cx - hw * 1.12, cy - hh * 1.42, cx + hw * 1.12, cy - hh * 1.42, cx + hw * 1.04, cy - hh * 0.05);
    g.bezierCurveTo(cx + hw * 0.92, cy - hh * 0.62, cx + turn * hw * 0.3, cy - hh * (age > 0.6 ? 0.98 : 0.74), cx - turn * hw * 0.5, cy - hh * 0.8); g.bezierCurveTo(cx - hw * 0.8, cy - hh * 0.7, cx - hw * 0.96, cy - hh * 0.5, cx - hw * 1.04, cy - hh * 0.05); g.fill(); }
  if (who.beard) { g.fillStyle = hair(hairL, 0.95); g.beginPath(); g.moveTo(cx - hw * 0.98, cy + hh * 0.15); g.bezierCurveTo(cx - hw * 1.0, cy + hh * 1.2, cx - hw * 0.4, cy + hh * 1.5, cx, cy + hh * 1.52); g.bezierCurveTo(cx + hw * 0.4, cy + hh * 1.5, cx + hw * 1.0, cy + hh * 1.2, cx + hw * 0.98, cy + hh * 0.15);
    g.bezierCurveTo(cx + hw * 0.7, cy + hh * 0.55, cx + hw * 0.36, cy + hh * 0.46, cx, cy + hh * 0.5); g.bezierCurveTo(cx - hw * 0.36, cy + hh * 0.46, cx - hw * 0.7, cy + hh * 0.55, cx - hw * 0.98, cy + hh * 0.15); g.fill();
    g.strokeStyle = hsl(358, 40, skinL - 28, 0.9); g.lineWidth = Math.max(1, hh * 0.045); g.beginPath(); g.moveTo(cx - hw * 0.2, cy + hh * 0.66); g.lineTo(cx + hw * 0.2, cy + hh * 0.66); g.stroke(); }
  else if (who.moustache) { g.fillStyle = hair(hairL, 0.95); g.beginPath(); g.ellipse(cx, cy + hh * 0.53, hw * 0.34, hh * 0.07, 0, 0, 7); g.fill(); }
  if (who.uniform) {                                                       // a service cap: the crown, the band, the peak
    g.fillStyle = hsl(coat[0], coat[1], coat[2] + 6); g.beginPath(); g.ellipse(cx, cy - hh * 1.02, hw * 1.5, hh * 0.34, 0, 0, 7); g.fill();
    g.fillStyle = hsl(coat[0], coat[1], coat[2] - 2); g.fillRect(cx - hw * 1.08, cy - hh * 0.98, hw * 2.16, hh * 0.3);
    g.fillStyle = hsl(25, 40, 9); g.beginPath(); g.ellipse(cx, cy - hh * 0.66, hw * 1.02, hh * 0.13, 0, 0, 7); g.fill();
    g.fillStyle = hsl(44, 55, 48); g.beginPath(); g.arc(cx, cy - hh * 0.86, hw * 0.12, 0, 7); g.fill();
  }
  // the brush: short strokes of the same paint dragged across every edge
  for (let i = 0; i < 220; i++) { const x = rnd() * W, y = rnd() * H, a = rnd() * 3.14; g.strokeStyle = `rgba(${rnd() < 0.5 ? '255,235,200' : '20,10,0'},${0.012 + rnd() * 0.02})`; g.lineWidth = 1.5 + rnd() * 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * (4 + rnd() * 9), y + Math.sin(a) * (4 + rnd() * 9)); g.stroke(); }
  return { eyes, er };
}
function painting(style, seed, aspect) {
  const key = style + ':' + seed;
  if (PAINT[key]) return PAINT[key];
  const tall = style === 'portrait' && aspect && aspect < 1;      // a portrait is painted upright
  const c = document.createElement('canvas'); c.width = tall ? 192 : 256; c.height = tall ? 256 : 192;
  const g = c.getContext('2d'), rnd = BM.mulberry32(seed * 977 + 13), W = c.width, H = c.height;
  let sitter = null;
  const hsl = (h, s, l) => `hsl(${h},${s}%,${l}%)`;
  if (style === 'landscape' || style === 'house') {
    const sky = g.createLinearGradient(0, 0, 0, H * 0.6); sky.addColorStop(0, hsl(215 + rnd() * 20, 30, 40 + rnd() * 20)); sky.addColorStop(1, hsl(35 + rnd() * 20, 45, 70));
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 4; i++) { g.fillStyle = `rgba(255,250,240,${0.15 + rnd() * 0.2})`; g.beginPath(); g.ellipse(rnd() * W, H * (0.1 + rnd() * 0.3), 40 + rnd() * 50, 10 + rnd() * 12, 0, 0, 7); g.fill(); }
    for (let k = 0; k < 3; k++) { g.fillStyle = hsl(200 - k * 30, 20 + k * 10, 55 - k * 14); g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 16) g.lineTo(x, H * (0.5 + k * 0.08) - Math.sin(x * 0.02 + k + rnd() * 0.3) * 18 - rnd() * 8); g.lineTo(W, H); g.fill(); }
    g.fillStyle = hsl(85, 30, 30); g.fillRect(0, H * 0.72, W, H * 0.28);
    if (style === 'house') { g.fillStyle = hsl(30, 15, 22); g.fillRect(W * 0.35, H * 0.42, W * 0.3, H * 0.3); g.beginPath(); g.moveTo(W * 0.33, H * 0.42); g.lineTo(W * 0.5, H * 0.28); g.lineTo(W * 0.67, H * 0.42); g.fill(); g.fillRect(W * 0.47, H * 0.2, W * 0.06, H * 0.25); }
    for (let i = 0; i < 6; i++) { const x = rnd() * W, y = H * (0.68 + rnd() * 0.1), s = 10 + rnd() * 22; g.fillStyle = hsl(100 + rnd() * 30, 25, 14 + rnd() * 10); g.beginPath(); g.ellipse(x, y - s, s * 0.6, s, 0, 0, 7); g.fill(); g.fillRect(x - 2, y - s * 0.4, 4, s * 0.5); }
    if (rnd() < 0.6) { g.fillStyle = hsl(205, 25, 50); g.beginPath(); g.ellipse(W * 0.5, H * 0.86, W * 0.3, H * 0.06, 0, 0, 7); g.fill(); }
  } else if (style === 'portrait') {
    sitter = paintPortrait(g, W, H, rnd, (W / H) / (aspect || W / H), SITTERS[seed], !tall);
  } else {
    g.fillStyle = hsl(30, 25, 14); g.fillRect(0, 0, W, H);
    g.fillStyle = hsl(28, 30, 30); g.fillRect(0, H * 0.6, W, H * 0.4);
    g.fillStyle = hsl(40, 25, 70); g.beginPath(); g.ellipse(W * 0.5, H * 0.62, W * 0.38, H * 0.06, 0, 0, 7); g.fill();
    for (let i = 0; i < 6; i++) { g.fillStyle = hsl([0, 40, 100, 280][Math.floor(rnd() * 4)], 50, 40 + rnd() * 15); g.beginPath(); g.arc(W * (0.25 + rnd() * 0.5), H * (0.52 + rnd() * 0.06), 10 + rnd() * 12, 0, 7); g.fill(); }
    g.fillStyle = hsl(200, 20, 55); g.fillRect(W * 0.62, H * 0.3, W * 0.14, H * 0.32); g.beginPath(); g.ellipse(W * 0.69, H * 0.3, W * 0.07, H * 0.03, 0, 0, 7); g.fill();
  }
  // varnish: a warm, dark, crazed skin over everything
  const v = g.createRadialGradient(W / 2, H / 2, W * 0.2, W / 2, H / 2, W * 0.75); v.addColorStop(0, 'rgba(60,40,10,0.15)'); v.addColorStop(1, 'rgba(20,10,0,0.7)');
  g.fillStyle = v; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 0.7;
  for (let i = 0; i < 70; i++) { let x = rnd() * W, y = rnd() * H; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (rnd() - 0.5) * 16; y += (rnd() - 0.5) * 16; g.lineTo(x, y); } g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  const m = new THREE.MeshPhongMaterial({ map: t, shininess: 60, specular: 0x333322 }); m.userData.unique = true;
  if (sitter) m.userData.sitter = sitter;                         // where its eyes are (49zc: they move)
  return PAINT[key] = m;
}

/* A child's drawing in wax crayon on a sheet of paper (Eleanor's): a house with the sun out, a pony, a girl, an apple tree, and the big house
   under a black sky with one window lit. BM.crayonMat(n) is the n-th of the five. */
const CRAYON = {};
BM.crayonMat = function (n) {
  n = ((n | 0) % 5 + 5) % 5;
  if (CRAYON[n]) return CRAYON[n];
  const c = document.createElement('canvas'); c.width = 128; c.height = 96;
  const g = c.getContext('2d'), r = BM.mulberry32(n * 31 + 7), W = 128, H = 96;
  g.fillStyle = '#ece4cf'; g.fillRect(0, 0, W, H);
  g.lineCap = 'round'; g.lineJoin = 'round';
  // a crayon line: gone over three times, never quite in the same place
  const line = (col, w, pts) => { g.strokeStyle = col; for (let k = 0; k < 3; k++) { g.globalAlpha = 0.55; g.lineWidth = w * (0.7 + r() * 0.5); g.beginPath(); pts.forEach((p, i) => { const x = p[0] + (r() - 0.5) * 2.2, y = p[1] + (r() - 0.5) * 2.2; if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke(); } g.globalAlpha = 1; };
  const scribble = (col, x0, y0, x1, y1, k) => { const pts = []; for (let i = 0; i <= k; i++) pts.push([x0 + (x1 - x0) * (i / k), i % 2 ? y0 : y1]); line(col, 3, pts); };
  const ring = (col, cx, cy, rad) => { const pts = []; for (let i = 0; i <= 14; i++) pts.push([cx + Math.cos(i / 14 * 6.283) * rad, cy + Math.sin(i / 14 * 6.283) * rad]); line(col, 2.5, pts); };
  scribble('#4f8a3a', 4, 84, 124, 92, 26);                                                    // the grass along the bottom
  if (n === 0) {          // a house, smoke from its chimney, the sun
    line('#b03a2a', 3, [[38, 82], [38, 46], [90, 46], [90, 82], [38, 82]]); line('#7a3a1c', 3, [[32, 46], [64, 22], [96, 46]]);
    line('#3a4a8a', 2.5, [[58, 82], [58, 62], [70, 62], [70, 82]]); line('#3a4a8a', 2.5, [[44, 52], [54, 52], [54, 60], [44, 60], [44, 52]]); line('#3a4a8a', 2.5, [[74, 52], [84, 52], [84, 60], [74, 60], [74, 52]]);
    line('#555555', 2.5, [[80, 34], [80, 22], [86, 22], [86, 38]]); line('#777777', 2, [[84, 18], [90, 12], [86, 8], [94, 4]]);
    ring('#e0b020', 18, 16, 8); for (let i = 0; i < 8; i++) line('#e0b020', 2, [[18 + Math.cos(i * 0.785) * 11, 16 + Math.sin(i * 0.785) * 11], [18 + Math.cos(i * 0.785) * 16, 16 + Math.sin(i * 0.785) * 16]]);
  } else if (n === 1) {   // a pony
    line('#8a5a2a', 4, [[34, 50], [84, 48], [88, 60], [36, 62], [34, 50]]); scribble('#8a5a2a', 38, 52, 84, 60, 16);
    for (const x of [40, 50, 74, 84]) line('#8a5a2a', 3, [[x, 62], [x + (x < 60 ? -2 : 2), 84]]);
    line('#8a5a2a', 4, [[84, 50], [96, 30], [106, 28], [108, 38], [98, 40]]); line('#3a2a1a', 2.5, [[92, 34], [86, 44]]); line('#3a2a1a', 2.5, [[96, 28], [98, 22]]); line('#3a2a1a', 3, [[34, 52], [24, 60], [26, 72]]);
    line('#2a2a2a', 2, [[102, 32], [103, 33]]); line('#b03a2a', 2.5, [[52, 20], [58, 14], [64, 20], [70, 14], [76, 20]]);
  } else if (n === 2) {   // a girl in a triangle of a dress, her arms out
    ring('#d89a7a', 64, 26, 9); line('#6a4a1a', 3, [[54, 22], [58, 14], [70, 14], [74, 22]]); line('#2a2a2a', 2, [[60, 25], [61, 26]]); line('#2a2a2a', 2, [[67, 25], [68, 26]]); line('#b03a2a', 2, [[60, 30], [64, 32], [68, 30]]);
    line('#3a5aa8', 3, [[64, 36], [46, 70], [82, 70], [64, 36]]); scribble('#3a5aa8', 52, 62, 78, 68, 10);
    line('#d89a7a', 2.5, [[58, 46], [40, 40]]); line('#d89a7a', 2.5, [[70, 46], [88, 40]]); line('#2a2a2a', 2.5, [[56, 70], [56, 84]]); line('#2a2a2a', 2.5, [[72, 70], [72, 84]]);
    ring('#e0b020', 108, 14, 7);
  } else if (n === 3) {   // a tree with apples on it, flowers under it
    line('#6a4220', 5, [[62, 84], [62, 50]]); line('#6a4220', 5, [[66, 84], [66, 50]]); ring('#3f8a3a', 64, 34, 22); ring('#3f8a3a', 64, 34, 15); scribble('#3f8a3a', 46, 24, 82, 44, 14);
    for (const [x, y] of [[54, 30], [70, 26], [74, 42], [58, 44], [64, 34]]) ring('#c0281c', x, y, 2.4);
    for (const x of [22, 34, 96, 108]) { line('#4f8a3a', 2, [[x, 84], [x, 72]]); ring(x % 3 ? '#c03a8a' : '#e0b020', x, 69, 3); }
  } else {                // the big house with its towers, under a black sky; one window lit, high up
    line('#555555', 3, [[30, 82], [30, 44], [98, 44], [98, 82]]); line('#555555', 3, [[22, 82], [22, 26], [34, 26], [34, 44]]); line('#555555', 3, [[94, 44], [94, 26], [106, 26], [106, 82]]);
    line('#555555', 3, [[20, 26], [28, 14], [36, 26]]); line('#555555', 3, [[92, 26], [100, 14], [108, 26]]);
    for (const [x, y] of [[40, 52], [56, 52], [72, 52], [86, 52], [40, 66], [86, 66]]) line('#2a2a2a', 2.5, [[x, y], [x + 5, y], [x + 5, y + 6], [x, y + 6], [x, y]]);
    line('#2a2a2a', 3, [[60, 82], [60, 66], [68, 66], [68, 82]]);
    for (let k = 0; k < 5; k++) scribble('#1c1c22', 4 + k * 4, 2 + k * 2, 124 - k * 5, 10 + k * 2, 30);
    line('#e0b020', 3, [[97, 30], [103, 30], [103, 37], [97, 37], [97, 30]]); scribble('#e0b020', 98, 31, 102, 36, 4);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  const m = new THREE.MeshPhongMaterial({ map: t, shininess: 4 }); m.userData.unique = true;
  return CRAYON[n] = m;
};
BM.painting = painting;

/* A framed picture on a wall: x,y,z its centre on the wall face, ry facing into the room. */
/* A real frame (assets/models), carved and gilt, hung at x, y, z on a wall it faces away from (ry), round something
   w wide and h high. A small thing has the heavy one, deep and scrolled at the corners; a large one (`big`) the narrow
   one. Either is turned on its side for a picture the other way up, and its opening is brought to what it holds. Null
   where there is none, or the thing is too far from the frame's own shape. Otherwise its outer size [ow, oh] and how
   far out from the wall the thing in it lies (ct). F: the frame's size and its opening, [wide, high]. */
B.frame = function (x, y, z, ry, w, h, big) {
  const s = Math.sin(ry), c = Math.cos(ry), id = big ? 'frame_gilt_thin' : 'frame_gilt_heavy';
  if (!(BM.hasModel && BM.hasModel(id))) return null;
  const F = big ? { W: 0.603, H: 0.4641, ow: 0.539, oh: 0.4, mid: 0.232, back: 0.01, face: 0.006 } : { W: 0.6606, H: 0.7709, ow: 0.392, oh: 0.5, mid: 0.387, back: 0.0445, face: 0.01 };
  const roll = (F.ow > F.oh) !== (w >= h);                 // the frame lies the other way to the picture
  const kx = roll ? h / F.ow : w / F.ow, ky = roll ? w / F.oh : h / F.oh, kz = Math.min(kx, ky);
  if (Math.max(kx, ky) / Math.min(kx, ky) >= 1.45) return null;
  const t = F.back * kz + 0.003;
  const m = roll ? this.mesh(BM.modelGeo(id), BM.modelMat(id), x + c * ky * F.mid + s * t, y, z - s * ky * F.mid + c * t, kx, ky, kz, ry)
    : this.mesh(BM.modelGeo(id), BM.modelMat(id), x + s * t, y - ky * F.mid, z + c * t, kx, ky, kz, ry);
  if (roll) { m.rotation.z = Math.PI / 2; m.updateMatrix(); }
  m.userData.model = id; m.userData.noShadow = true;
  return { ow: roll ? F.H * ky : F.W * kx, oh: roll ? F.W * kx : F.H * ky, ct: F.face * kz + 0.006 };
};

B.picture = function (x, y, z, ry, w, h, style, seed) {
  const s = Math.sin(ry), c = Math.cos(ry), fw = 0.09;
  const paint = () => painting(style || 'landscape', seed || Math.round(x * 7 + y * 3 + z * 11), w / h);
  let canvas = null, ow = w + fw * 2, oh = h + fw * 2;
  // a real frame where one suits it: the picture in the heavy one is itself a little smaller for it. A canvas in a
  // stack (this.plainFrames) keeps the built frame.
  const big = Math.max(w, h) > 0.95, cw = big ? w : w * 0.8, ch = big ? h : h * 0.8;
  const f = this.plainFrames ? null : this.frame(x, y, z, ry, cw, ch, big);
  if (f) {
    canvas = this.mesh(G.plane, paint(), x + s * f.ct, y, z + c * f.ct, cw + 0.02, ch + 0.02, 1, ry);
    ow = f.ow; oh = f.oh;
  } else {
    // a moulded gilt frame: four bars, stepped
    for (const [u, v, bw, bh] of [[0, h / 2 + fw / 2, w + fw * 2, fw], [0, -h / 2 - fw / 2, w + fw * 2, fw], [-w / 2 - fw / 2, 0, fw, h], [w / 2 + fw / 2, 0, fw, h]]) {
      this.box('gilt', x + c * u + s * 0.04, y + v, z - s * u + c * 0.04, bw, bh, 0.08, ry);
      this.box('frame', x + c * u + s * 0.075, y + v, z - s * u + c * 0.075, bw * 0.96, bh * 0.5, 0.012, ry);
    }
    canvas = this.mesh(G.plane, paint(), x + s * 0.035, y, z + c * 0.035, w, h, 1, ry);
  }
  canvas.userData.picture = true;
  (this.pictures || (this.pictures = [])).push({ x, y, z, ry, w: ow, h: oh, level: this.levelName, room: this.room });
  return canvas;
};
})();
