/* ==========================================================================
   BLACKTHORN MANOR — 6za. THE POND
   The old pond, made over the way a big estate pond is really done:
   - a naturalistic shore of weathered stones of all sizes, softened by
     marginal planting: reeds, yellow flag iris, bulrushes, ferns; lily pads
     with white and pink flowers lying on the water;
   - a rock cascade on the north-west bank, falling in two steps from a
     small upper pool, with foam where it lands;
   - a flagged viewing terrace on the south bank with a bench, under two
     lamp posts, off the walk to the folly;
   - koi turning slowly under the surface; mallards (green-headed drakes
     with their white collars and chestnut breasts, mottled brown hens)
     paddling about, now and then tipping up to feed;
   - layered lighting on the pond group, as pond designers advise: warm
     underwater lights that make the water glow, a spotlight on the cascade
     and a light at its foot, the willow and a red maple uplit from the
     ground, aimed away from where you stand, and lamps along the terrace.
   ========================================================================== */
(function () {
'use strict';
const BM = window.BM;
const G = BM.G;

const PD = { cx: 37, cz: 63, rx: 8.5, rz: 6.2, y: 0.07 };
BM.POND = PD;
const shore = (a, k) => { const w = 1 + 0.07 * Math.sin(a * 3 + 1.3) + 0.05 * Math.sin(a * 5 + 0.4); k = (k || 1) * w; return [PD.cx + Math.sin(a) * PD.rx * k, PD.cz + Math.cos(a) * PD.rz * k]; };
BM.inPond = (x, z, k) => { const a = Math.atan2(x - PD.cx, z - PD.cz), [sx, sz] = shore(a, k); return Math.hypot(x - PD.cx, z - PD.cz) < Math.hypot(sx - PD.cx, sz - PD.cz); };
const FALL = 5.55;                     // the angle round the shore of the cascade: north-west
const TERRACE = Math.PI;               // and of the terrace: due south

function glowTex() {
  if (glowTex.t) return glowTex.t;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return (glowTex.t = new THREE.CanvasTexture(c));
}

BM.buildPond = function (B, game) {
  const P = B.phys;
  B.zone = 'exterior'; B.levelName = 'ground'; B.room = 'pond';
  const rnd = BM.mulberry32(4242);
  const estate = o => { const l = B.fixture(Object.assign({ circuit: 'lodge', on: false, chain: 'estate:pond' }, o)); game.estateLights.pond.push(l.id); return l; };
  const glows = [];
  const glow = (l, x, y, z, r, tint, k) => {
    const m = new THREE.MeshBasicMaterial({ map: glowTex(), color: 0x000000, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    const mesh = B.mesh(G.disc, m, x, y, z, r * 2, r * 2, 1); mesh.rotation.x = -Math.PI / 2; mesh.updateMatrix(); mesh.userData.dynamic = true; mesh.renderOrder = 5;
    glows.push({ l, m, tint: new THREE.Color(tint), k: k || 0.6 });
  };

  /* ---- the water: a dark deep middle under a clearer margin ---- */
  const N = 72, pts = []; for (let i = 0; i < N; i++) pts.push(shore(i / N * Math.PI * 2));
  const flat = (k, key) => BM.statuaryGeo(key, () => {
    const sh = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(PD.cx + (x - PD.cx) * k, -(PD.cz + (z - PD.cz) * k))));
    const g = new THREE.ShapeGeometry(sh, 2); g.rotateX(-Math.PI / 2); return g; });
  B.mesh(flat(0.99, 'pondBed'), 'soil', 0, 0.03, 0, 1, 1, 1);
  const water = B.mesh(flat(1.0, 'pondWater'), 'water', 0, PD.y, 0, 1, 1, 1); water.userData.dynamic = true;
  B.mesh(flat(0.55, 'pondDeep'), BM.Basic(0x0a1418), 0, PD.y - 0.005, 0, 1, 1, 1);

  /* ---- the shore: stones of every size, the ring you cannot cross ---- */
  const per = []; let L = 0;
  for (let i = 0; i < N; i++) { const a = pts[i], b = pts[(i + 1) % N]; per.push([a, b, L]); L += Math.hypot(b[0] - a[0], b[1] - a[1]); }
  const at = s => { s = ((s % L) + L) % L; for (const [a, b, l0] of per) { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (s <= l0 + d) { const t = (s - l0) / d; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; } } return pts[0]; };
  const angAt = (x, z) => Math.atan2(x - PD.cx, z - PD.cz);
  const nearAng = (a, b, w) => { let d = Math.abs(a - b) % (Math.PI * 2); if (d > Math.PI) d = Math.PI * 2 - d; return d < w; };
  let k = 0;
  for (let s = 0; s < L; s += 0.55, k++) {
    const [x, z] = at(s), a = angAt(x, z);
    // mostly small and flat, a few big ones; dark and wet, some green with moss
    const big = rnd() < 0.12, w = big ? 0.65 + rnd() * 0.35 : 0.28 + rnd() * 0.3, ox2 = (rnd() - 0.5) * 0.25;
    // (the big ones are real stones, scanned, green with moss: 32-models; the small ones between them are the bank's own pebbles)
    const hh = w * (0.3 + rnd() * 0.35), dd = w * (0.6 + rnd() * 0.4), ry = rnd() * 3;
    const boulder = big && B.prop && B.prop(['mossy_rock_a', 'mossy_rock_b', 'mossy_rock_c'][k % 3], x + ox2, -0.07, z - ox2, w * 1.5 / 2.1, ry * 2, { shadow: true, reach: 70 });
    if (!boulder) { const st = B.mesh(G.lowSphere, k % 4 === 0 ? 'moss' : 'stone', x + ox2, 0.04 + w * 0.1, z - ox2, w, hh, dd); st.rotation.y = ry; st.updateMatrix(); }
    if (rnd() < 0.5) { const w2 = 0.2 + rnd() * 0.2, s2 = B.mesh(G.lowSphere, 'stone', x - ox2 * 2, 0.03, z + ox2 * 2, w2, w2 * 0.35, w2); s2.rotation.y = rnd() * 3; s2.updateMatrix(); }
    if (!nearAng(a, TERRACE, 0.28)) P.addWall(x - 0.35, x + 0.35, z - 0.35, z + 0.35, 0, 0.9, { kind: 'wall', occludes: false, structural: false, tag: 'the pond\'s edge' });
    else P.addWall(x - 0.35, x + 0.35, z - 0.35, z + 0.35, 0, 0.9, { kind: 'rail', occludes: false, tag: 'the pond\'s edge' });
    if (nearAng(a, TERRACE, 0.28) || nearAng(a, FALL, 0.3)) continue;
    // marginal planting in drifts: reeds, flag iris, bulrushes
    const kind = Math.floor((s / 3.3) % 3), ox = (x - PD.cx) / Math.hypot(x - PD.cx, z - PD.cz), oz = (z - PD.cz) / Math.hypot(x - PD.cx, z - PD.cz);
    if (k % 2) continue;
    const px = x - ox * 0.45, pz = z - oz * 0.45;
    // (real planting, 33-plants: tall sedge drawn from scanned grass, ferns on the bank, a low yellow flower in the shallows like kingcup)
    const bx = x + ox * 0.6, bz = z + oz * 0.6;
    if (kind === 0) { for (let r = 0; r < 18; r++) rnd(); B.plant('grass_clump', px, pz, 0.5, s, { tall: 3.2, soft: true, y: -0.05 }); B.plant('grass_clump', px - oz * 0.5, pz + ox * 0.5, 0.42, s + 2, { tall: 2.4, soft: true, y: -0.05 }); }
    else if (kind === 1) { for (let r = 0; r < 24; r++) rnd(); B.plant('celandine_clump', px, pz, 0.62, s, { soft: true, y: -0.02 }); B.plant('fern_clump', bx, bz, 0.75, s + 1, { soft: true }); }
    else { for (let r = 0; r < 12; r++) rnd(); B.plant('grass_clump', px, pz, 0.45, s, { tall: 4.0, soft: true, y: -0.05 }); B.plant('fern_clump', bx, bz, 0.6, s + 3, { soft: true }); }
  }
  // lily pads, some in flower, in drifts on the open water
  // A pad is a round leaf with a V cut to the middle where the stalk joins, lying flat on the water, veined from that
  // point, its rim a little wavy; the young ones are bright, the old ones bronzed. A bloom is three rings of pointed
  // petals, the outer ones lying nearly flat, the inner ones cupped round a yellow heart.
  const padGeo = BM.statuaryGeo('lily-pad', () => {
    const n = 22, a0 = 0.17, pos = [0, 0, 0], uv = [0.5, 0.5], idx = [];
    for (let i = 0; i <= n; i++) { const a = a0 + (Math.PI * 2 - a0 * 2) * i / n, r = 0.5 * (1 + 0.035 * Math.sin(a * 5 + 1)); pos.push(Math.sin(a) * r, 0, Math.cos(a) * r); uv.push(0.5 + Math.sin(a) * 0.5, 0.5 + Math.cos(a) * 0.5); }
    for (let i = 1; i <= n; i++) idx.push(0, i, i + 1);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  });
  const bloomGeo = BM.statuaryGeo('lily-bloom', () => {
    const pos = [], idx = []; let v = 0;
    const ring = (n, r0, r1, lift, tip, a0) => { for (let i = 0; i < n; i++) {
      const a = a0 + i / n * Math.PI * 2, sn = Math.sin(a), cs = Math.cos(a), rm = r0 + (r1 - r0) * 0.5, w = (r1 - r0) * 0.3;
      pos.push(sn * r0, lift, cs * r0, sn * rm + cs * w, lift + tip * 0.4, cs * rm - sn * w, sn * r1, lift + tip, cs * r1, sn * rm - cs * w, lift + tip * 0.4, cs * rm + sn * w);
      idx.push(v, v + 1, v + 2, v, v + 2, v + 3); v += 4; } };
    ring(9, 0.07, 0.5, 0.0, 0.1, 0); ring(8, 0.05, 0.38, 0.03, 0.2, 0.35); ring(6, 0.03, 0.25, 0.06, 0.27, 0.1);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  });
  const padTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext && c.getContext('2d'); if (!g) return null;
    const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, '#6f9a4a'); gr.addColorStop(0.55, '#4f7d38'); gr.addColorStop(1, '#3c6630'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    g.strokeStyle = 'rgba(190,215,140,0.55)'; g.lineWidth = 1;
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; g.beginPath(); g.moveTo(32, 32); g.lineTo(32 + Math.sin(a) * 31, 32 + Math.cos(a) * 31); g.stroke(); }
    g.fillStyle = 'rgba(30,50,20,0.25)'; for (let i = 0; i < 40; i++) g.fillRect((i * 37) % 64, (i * 53) % 64, 2, 2);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
  })();
  const padMats = [BM.matte({ color: 0xffffff, map: padTex }), BM.matte({ color: 0xd6c69a, map: padTex }), BM.matte({ color: 0xb9d0a0, map: padTex })];
  const petal = [new THREE.MeshPhongMaterial({ color: 0xf6f2e8, specular: 0x222222, shininess: 12, side: THREE.DoubleSide }), new THREE.MeshPhongMaterial({ color: 0xe9a4bc, specular: 0x222222, shininess: 12, side: THREE.DoubleSide })];
  const heart = BM.matte({ color: 0xe6b422 });
  const lay = (x, z, s, turn, mat) => { const pad = B.mesh(padGeo, mat, x, PD.y + 0.008, z, s, 1, s, turn); return pad; };
  const rl = BM.mulberry32(9191);   // (the pads' own dice: the planting round the bank keeps the throws it always had)
  for (let i = 0; i < 46; i++) {
    const a = rnd() * Math.PI * 2, r = 0.3 + rnd() * 0.55, [x, z] = shore(a, r);
    if (Math.hypot(x - PD.cx, z - PD.cz) < 2.2 && rnd() < 0.7) continue;
    const s = 0.3 + rnd() * 0.3, turn = rnd() * 6;
    lay(x, z, s, turn, padMats[i % 5 === 0 ? 1 : i % 3 === 0 ? 2 : 0]);
    // (pads grow in rafts: two or three lesser ones crowd each big one)
    for (let j = 0, n = 1 + Math.floor(rl() * 3); j < n; j++) { const b = rl() * 6.283, d = s * (0.55 + rl() * 0.35), s2 = s * (0.5 + rl() * 0.35); lay(x + Math.sin(b) * d, z + Math.cos(b) * d, s2, rl() * 6, padMats[(i + j) % 4 === 0 ? 1 : 0]); }
    const ch = rnd(), white = ch < 0.22 ? rnd() < 0.5 : rl() < 0.6;
    if (ch < 0.27) { const k = 0.2 + rl() * 0.08, bx = x + Math.sin(turn) * s * 0.3, bz = z + Math.cos(turn) * s * 0.3;
      B.mesh(bloomGeo, petal[white ? 0 : 1], bx, PD.y + 0.012, bz, k, k, k, rl() * 6); B.mesh(G.lowSphere, heart, bx, PD.y + 0.012 + k * 0.12, bz, k * 0.2, k * 0.14, k * 0.2); }
  }

  /* ---- the cascade: rocks stepping down from a small upper pool, water falling in two steps ---- */
  const [fx, fz] = shore(FALL, 1.12), [ix, iz] = shore(FALL, 0.86), dir = Math.atan2(ix - fx, iz - fz);
  const along = (d, side) => [fx + Math.sin(dir) * d + Math.cos(dir) * side, fz + Math.cos(dir) * d - Math.sin(dir) * side];
  // a back rock holding the upper pool, a step stone half way, and rocks either side of the falls (never in front of them)
  for (const [d, side, w, h] of [[-2.0, 0, 2.2, 1.95], [-1.8, -1.6, 1.5, 1.6], [-1.8, 1.6, 1.5, 1.4], [-0.3, 0, 0.75, 1.0], [-0.4, -1.0, 1.0, 1.2], [-0.4, 1.0, 0.95, 1.05], [0.4, -0.95, 0.8, 0.6], [0.4, 0.95, 0.75, 0.5]]) {
    const [x, z] = along(d, side);
    // (real boulders, scanned: 32-models. The back one is the mass the upper pool lies on.)
    const big = d === -2.0 && !side;
    if (!(B.rock && B.rock(x, big ? -0.1 : -0.06, z, w * (big ? 1.25 : 1.12), h * (big ? 0.96 : 1.06) + 0.1, w * (big ? 1.2 : 1.02), d + side))) { const r = B.mesh(G.lowSphere, side ? 'stone' : 'statueWorn', x, h * 0.48, z, w, h, w * 0.9); r.rotation.y = d + side; r.updateMatrix(); }
    P.addWall(x - w * 0.42, x + w * 0.42, z - w * 0.42, z + w * 0.42, 0, h, { kind: 'wall', occludes: false, structural: false, tag: 'cascade rocks' });
  }
  // the upper pool: held in a ring of stones on the back rock, open at the front where it spills
  { const [ux, uz] = along(-2.0, 0); const pool = B.mesh(G.cyl, 'water', ux, 1.97, uz, 1.0, 0.04, 1.12, dir); pool.userData.dynamic = true;
    if (B.rock) for (const [d, side, w, h] of [[-2.74, 0, 0.7, 0.56], [-2.52, 0.62, 0.62, 0.5], [-2.52, -0.62, 0.66, 0.54], [-1.95, 0.8, 0.6, 0.5], [-1.95, -0.8, 0.58, 0.46], [-1.42, 0.62, 0.5, 0.36], [-1.42, -0.62, 0.48, 0.34]]) {
      const [x, z] = along(d, side); B.rock(x, 1.6, z, w, h, w * 0.9, d * 3 + side * 5); } }
  const fallMat = BM.waterMaterial(); fallMat.uniforms.level.value = 1; fallMat.uniforms.speed.value = 2.6;
  const sheets = [];
  for (const [d0, d1, y0, y1, w] of [[-0.95, -0.62, 1.95, 1.0, 0.8], [0.06, 0.5, 1.0, PD.y + 0.02, 0.95]]) {
    const [x0, z0] = along(d0, 0), [x1, z1] = along(d1, 0), len = Math.hypot(Math.hypot(x1 - x0, z1 - z0), y1 - y0);
    const sh = new THREE.Mesh(G.plane, fallMat); sh.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); sh.scale.set(w, len, 1);
    sh.rotation.set(-Math.atan2(Math.hypot(x1 - x0, z1 - z0), y0 - y1) + Math.PI / 2, dir, 0, 'YXZ'); sh.userData.dynamic = true; sh.renderOrder = 4; B.root.add(sh); sheets.push(sh);
  }
  const [bx, bz] = along(0.75, 0), foam = B.mesh(G.disc, new THREE.MeshBasicMaterial({ color: 0xd8e4e8, transparent: true, opacity: 0.55, depthWrite: false }), bx, PD.y + 0.02, bz, 1.4, 1.0, 1);
  foam.rotation.set(-Math.PI / 2, 0, dir); foam.updateMatrix(); foam.userData.dynamic = true;

  /* ---- the terrace on the south bank, with a bench and two lamps ---- */
  const [tx, tz] = shore(TERRACE, 1.2);
  B.boxE('limestone', tx - 3, tx + 3, 0.02, 0.06, tz - 1.6, tz + 0.6);
  for (let i = 0; i < 6; i++) B.boxE('gothicTrim', tx - 3 + i, tx - 3 + i + 0.02, 0.06, 0.065, tz - 1.6, tz + 0.6);
  B.furniture('wood', tx, tz - 0.9, 0, 1.8, 0.48, 0.5, 'garden bench');
  B.box('wood', tx, 0.78, tz - 1.13, 1.8, 0.6, 0.06);
  for (const s of [-1, 1]) {
    estate({ id: 'pond-terrace-' + (s < 0 ? 'w' : 'e'), name: 'Terrace lamp', kind: 'incandescent', style: 'street', pos: [tx + s * 2.6, 2.4, tz - 1.2], colour: 0xffc27a, target: 0.75, range: 8 });
    P.addWall(tx + s * 2.6 - 0.12, tx + s * 2.6 + 0.12, tz - 1.32, tz - 1.08, 0, 2.4, { kind: 'tree', occludes: false, tag: 'lamp post' });
  }

  /* ---- trees and shrubs round the water ---- */
  // a Japanese maple by the cascade, red even at night, uplit
  const [mx, mz] = along(-1.2, -3.0);
  B.plant('island_tree_02', mx, mz, 0.9, 0.7, { soft: true, tint: [2.3, 0.42, 0.3] });   // (a real small tree, its leaves turned crimson: 33-plants)
  P.addWall(mx - 0.2, mx + 0.2, mz - 0.2, mz + 0.2, 0, 2, { kind: 'tree', tag: 'maple' });
  // clipped box and rounded shrubs in groups round the back of the pond
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * Math.PI * 2 + 0.2; if (nearAng(a, TERRACE, 0.55) || nearAng(a, FALL, 0.45) || nearAng(a, 0.75, 0.3) || nearAng(a, 4.71, 0.4)) continue;   // (not on the terrace, the cascade, under the willow, or where the walk arrives)
    const [x, z] = shore(a, 1.32), s = 0.8 + rnd() * 0.6;
    B.plant(i % 3 ? 'searsia_a' : 'didelta_l', x, z, s * (i % 3 ? 0.55 : 0.6), a * 3, { soft: true });   // (real shrubs: 33-plants)
    P.addWall(x - s * 0.45, x + s * 0.45, z - s * 0.45, z + s * 0.45, 0, s, { kind: 'hedge', tag: 'shrub' });
    if (i % 2) { for (let f = 0; f < 6; f++) rnd(); B.plant('fern_clump', x + Math.cos(i * 2.1) * 0.9, z + Math.sin(i * 2.1) * 0.9, 0.7, i, { soft: true }); }   // ferns at their feet
  }

  /* ---- the lights ---- */
  const under = [];
  for (const [a, r] of [[0.7, 0.55], [2.2, 0.5], [3.9, 0.6], [5.0, 0.45]]) {
    const [x, z] = shore(a, r);
    const l = estate({ id: 'pond-under-' + under.length, name: 'Underwater light', kind: 'incandescent', style: 'none', pos: [x, PD.y + 0.25, z], colour: 0xffe0a0, target: 0.5, range: 5, corona: 0 });
    glow(l, x, PD.y + 0.012, z, 2.6, 0xffd890, 0.55); under.push(l);
  }
  { const [x, z] = along(0.8, 0.6), l = estate({ id: 'pond-fall-up', name: 'Cascade light', kind: 'incandescent', style: 'none', pos: [x, 0.4, z], spot: true, dir: [-Math.sin(dir), 0.8, -Math.cos(dir)], colour: 0xfff0d8, target: 0.9, range: 7, corona: 0 });
    glow(l, bx, PD.y + 0.015, bz, 1.4, 0xe8f4ff, 0.35); }
  { const [x, z] = along(2.6, -1.4), l = estate({ id: 'pond-fall-spot', name: 'Cascade spotlight', kind: 'incandescent', style: 'flood', pos: [x, 0.5, z], spot: true, dir: [-Math.sin(dir) * 0.8, 0.4, -Math.cos(dir) * 0.8], colour: 0xfff4e0, target: 0.9, range: 9 });
    void l; }
  { const l = estate({ id: 'pond-willow-up', name: 'Willow uplight', kind: 'incandescent', style: 'none', pos: [41.6, 0.3, 68.4], spot: true, dir: [0.25, 1, 0.3], colour: 0xe8ffd0, target: 0.9, range: 8, corona: 0 });
    B.box('metalDark', 41.6, 0.06, 68.4, 0.22, 0.12, 0.22); glow(l, 42.3, 0.03, 69.2, 2.2, 0xd8ffb0, 0.35); }
  { const l = estate({ id: 'pond-maple-up', name: 'Maple uplight', kind: 'incandescent', style: 'none', pos: [mx + 0.6, 0.3, mz + 0.6], spot: true, dir: [-0.3, 1, -0.3], colour: 0xffd8b0, target: 0.8, range: 6, corona: 0 });
    B.box('metalDark', mx + 0.6, 0.06, mz + 0.6, 0.22, 0.12, 0.22); }

  /* ---- koi under the surface ---- */
  const koi = [];
  const koiCol = [0xe86a1c, 0xf0f0e8, 0xd84020, 0xe8a030, 0xf0f0e8];
  for (let i = 0; i < 5; i++) {
    const g = new THREE.Group(); B.root.add(g);
    B.mesh(G.sphere, BM.Basic(koiCol[i]), 0, 0, 0, 0.12, 0.06, 0.42, 0, g);
    if (i % 2) B.mesh(G.sphere, BM.Basic(0xd83018), 0, 0.012, -0.05, 0.08, 0.05, 0.16, 0, g);                      // a red saddle
    const tail = B.mesh(G.cone, BM.Basic(koiCol[i]), 0, 0, 0.25, 0.14, 0.14, 0.02, 0, g); tail.rotation.x = Math.PI / 2;
    g.traverse(o => { o.userData.dynamic = true; o.matrixAutoUpdate = true; });
    koi.push({ g, tail, r: 0.25 + i * 0.07, w: 0.12 + i * 0.03, ph: i * 1.3 });
  }

  /* ---- mallards ---- */
  const drakeHead = new THREE.MeshPhongMaterial({ color: 0x0e4a24, specular: 0x3a8a50, shininess: 70 });
  const grey = BM.matte({ color: 0x9a9890 }), chestnut = BM.matte({ color: 0x5a2c18 });
  const hen = BM.matte({ color: 0x7a5a38 }), henDark = BM.matte({ color: 0x4a3420 });
  const billY = BM.Basic(0xc8b030), billO = BM.Basic(0xc87020), black = BM.Basic(0x141414), white = BM.Basic(0xe8e8e0), speculum = BM.Basic(0x2a3aa0);
  const ducks = [];
  for (let i = 0; i < 6; i++) {
    const drake = i % 3 !== 2, d = new THREE.Group(); B.root.add(d);
    const body = new THREE.Group(); d.add(body);
    B.mesh(G.sphere, drake ? grey : hen, 0, 0.1, 0.02, 0.3, 0.18, 0.48, 0, body);                                     // body, low in the water
    B.mesh(G.sphere, drake ? chestnut : hen, 0, 0.13, -0.15, 0.24, 0.18, 0.18, 0, body);                             // breast
    B.mesh(G.sphere, drake ? black : henDark, 0, 0.15, 0.24, 0.14, 0.1, 0.16, 0, body);                              // tail
    if (drake) B.mesh(G.sphere, black, 0, 0.21, 0.29, 0.03, 0.06, 0.03, 0, body);                                    // the drake's curl
    for (const s of [-1, 1]) B.box(speculum, s * 0.13, 0.15, 0.05, 0.02, 0.04, 0.12, 0, body);                       // the blue wing patch
    const head = new THREE.Group(); head.position.set(0, 0.24, -0.22); body.add(head);
    B.mesh(G.sphere, drake ? drakeHead : hen, 0, 0.06, 0, 0.13, 0.14, 0.15, 0, head);
    if (drake) B.mesh(G.cyl, white, 0, -0.03, 0.01, 0.1, 0.018, 0.1, 0, head);                                       // the white collar
    B.box(drake ? billY : billO, 0, 0.04, -0.11, 0.05, 0.025, 0.09, 0, head);
    for (const s of [-1, 1]) B.mesh(G.sphere, black, s * 0.055, 0.08, -0.04, 0.02, 0.02, 0.02, 0, head);
    d.traverse(o => { o.userData.dynamic = true; o.matrixAutoUpdate = true; });
    ducks.push({ obj: d, body, head, own: true, a: rnd() * 6, r: 0.35 + rnd() * 0.4, w: (0.05 + rnd() * 0.05) * (i % 2 ? 1 : -1), dip: 0, next: 4 + rnd() * 12, ph: rnd() * 6 });
  }
  game.ducks = ducks;
  game.pond = { glows, koi, sheets, fallMat, under, foam };
  B.room = 'grounds';
};

BM.updatePond = function (game, dt, t) {
  const S = game.pond; if (!S) return;
  for (const g of S.glows) { const l = g.l, k = l.target > 0 ? Math.min(1.2, l.intensity / l.target) : 0; g.m.color.copy(g.tint).multiplyScalar(g.k * k * (0.9 + 0.1 * Math.sin(t * 2.1 + g.k * 9))); }
  S.fallMat.uniforms.time.value = t;
  S.foam.material.opacity = 0.22 + 0.08 * Math.sin(t * 7);
  // koi: slow loops under the surface, the tail flicking
  for (const f of S.koi) {
    const a = t * f.w + f.ph, [x, z] = shoreAt(a, f.r + 0.08 * Math.sin(t * 0.3 + f.ph));
    f.g.position.set(x, PD.y - 0.06, z); if (f.lx !== undefined) f.g.rotation.y = Math.atan2(x - f.lx, z - f.lz) + Math.PI; f.lx = x; f.lz = z;
    f.tail.rotation.y = Math.sin(t * 5 + f.ph) * 0.4; f.tail.updateMatrix();
  }
  // mallards: paddling in slow loops, heads bobbing, now and then tipping up to feed
  for (const d of game.ducks || []) {
    if (!d.own) continue;
    d.next -= dt;
    if (d.next <= 0 && d.dip <= 0) { d.dip = 2.4; d.next = 8 + Math.random() * 16; }
    let tip = 0;
    if (d.dip > 0) { d.dip -= dt; tip = Math.sin(Math.min(1, (2.4 - d.dip) / 0.4) * Math.PI / 2) * (d.dip > 0.4 ? 1 : d.dip / 0.4); }
    else d.a += d.w * dt;
    const [x, z] = shoreAt(d.a, d.r + 0.05 * Math.sin(t * 0.2 + d.ph));
    const px = d.obj.position.x, pz = d.obj.position.z;
    d.obj.position.set(x, PD.y - 0.06 + Math.sin(t * 2 + d.ph) * 0.012, z);
    if (Math.hypot(x - px, z - pz) > 1e-4) d.obj.rotation.y = Math.atan2(-(x - px), -(z - pz));
    d.body.rotation.x = -tip * 1.25; d.body.position.y = tip * 0.06;
    d.head.rotation.x = tip ? 0.3 : Math.sin(t * 3 + d.ph) * 0.08;
  }
};
function shoreAt(a, k) { const w = 1 + 0.07 * Math.sin(a * 3 + 1.3) + 0.05 * Math.sin(a * 5 + 0.4); return [PD.cx + Math.sin(a) * PD.rx * k * w, PD.cz + Math.cos(a) * PD.rz * k * w]; }
})();
