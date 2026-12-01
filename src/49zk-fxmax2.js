/* ==========================================================================
   BLACKTHORN MANOR — DISASTERS AT FULL STRENGTH (2)
   - Rotten floor: the landing goes with a chair, a side table and a chest
     on it, all of it coming down into the corridor in a cloud of dust that
     hangs for a long time; you hit the ground hard.
   - Earth tremor: the house shakes hard; the lights stutter and swing;
     books, vases and pictures come off the walls and shelves round you and
     smash; plaster dust pours from the ceilings.
   - The lake: higher and wider, right up against the back of the house;
     waves on it, logs and branches floating, the punt drifting out of the
     boathouse and away across the lawns.
   - The grass fire: a wall of flame twice the height, a column of brown
     smoke climbing into the sky, sparks streaming off it, ash drifting down
     over the house.
   ========================================================================== */
(function () {
'use strict';
const BM = window.BM;
const G = BM.G;
const emit = (g, w, x, y, z, n, o) => BM.fxEmit && BM.fxEmit(g, w, x, y, z, n, o);

const b0 = BM.buildFxMax, u0 = BM.updateFxMax;
BM.buildFxMax = function (B, game) {
  b0.apply(this, arguments);
  const D = game.dis, F = game.fxm; if (!D || !D.floor) return;
  const hide = o => { o.visible = false; o.traverse(c => { c.userData.dynamic = c.userData.noInstance = true; }); return o; };
  const rnd = BM.mulberry32(77);

  /* the furniture that goes through the floor with you: a chair in pieces, a side table on its back, a tin trunk */
  { const g = F.floorFurn = new THREE.Group(), H = { x: -1.5, z: -6.6 };
    const add = (mesh, mat, x, y, z, sx, sy, sz, rx, ry, rz) => { const m = new THREE.Mesh(mesh, BM.M(mat)); m.position.set(H.x + x, y, H.z + z); m.scale.set(sx, sy, sz); m.rotation.set(rx || 0, ry || 0, rz || 0); m.userData.y = y; g.add(m); return m; };
    add(G.box, 'darkWood', -0.3, 0.25, 0.2, 0.45, 0.04, 0.45, 0.3, 0.4, 0.5);                                       // the chair seat
    for (let i = 0; i < 4; i++) add(G.post, 'darkWood', -0.5 + i * 0.2, 0.06, 0.6 - i * 0.1, 0.035, 0.45, 0.035, Math.PI / 2, i, 0);   // its legs, broken off
    add(G.box, 'darkWood', 0.4, 0.2, -0.3, 0.5, 0.04, 0.5, Math.PI - 0.2, 0.3, 0); for (let i = 0; i < 4; i++) add(G.post, 'darkWood', 0.4 + (i % 2 ? 0.2 : -0.2), 0.45, -0.3 + (i < 2 ? 0.2 : -0.2), 0.03, 0.5, 0.03);   // the side table, upside down
    add(G.box, 'metalDark', 0.1, 0.22, 0.7, 0.8, 0.42, 0.5, 0, 0.6, 0.15);                                           // the trunk
    game.scene.add(hide(g));
  }

  /* things off the walls and shelves in the tremor */
  F.falls = [];
  const kinds = [[G.box, 'fabricRed', 0.16, 0.24, 0.05], [G.cyl, 'porcelain', 0.16, 0.3, 0.16], [G.box, 'frame', 0.6, 0.45, 0.04], [G.box, 'leather', 0.18, 0.26, 0.05], [G.sphere, 'porcelain', 0.2, 0.22, 0.2]];
  for (let i = 0; i < 12; i++) { const [geo, mat, sx, sy, sz] = kinds[i % kinds.length]; const m = new THREE.Mesh(geo, BM.M(mat)); m.scale.set(sx, sy, sz); game.scene.add(hide(m)); F.falls.push({ m, on: false, kind: mat }); }

  /* the lake's flotsam: logs and branches on the water, and the punt adrift */
  F.flot = [];
  for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(G.post, BM.M(i % 2 ? 'bark' : 'deadBark')); m.scale.set(0.22, 1.6 + rnd() * 1.4, 0.22); m.rotation.z = Math.PI / 2; m.rotation.y = rnd() * 3; game.scene.add(hide(m)); F.flot.push({ m, a: rnd() * 6.3, r: 0.4 + rnd() * 0.5, w: (rnd() - 0.5) * 0.05 }); }
  { const g = F.punt = new THREE.Group(); const hull = new THREE.Mesh(G.box, BM.M('boards')); hull.scale.set(3.2, 0.3, 1.0); g.add(hull); for (const e of [-1, 1]) { const s = new THREE.Mesh(G.box, BM.M('darkWood')); s.scale.set(3.2, 0.12, 0.06); s.position.set(0, 0.2, e * 0.5); g.add(s); } const seat = new THREE.Mesh(G.box, BM.M('darkWood')); seat.scale.set(0.3, 0.06, 0.9); seat.position.y = 0.15; g.add(seat); game.scene.add(hide(g)); }

  /* the grass fire: a second, taller rank of flame behind the first */
  F.grassBack = [];
  for (const s of D.grass.segs) { const f = new THREE.Mesh(G.cone, F.orange); const c = new THREE.Mesh(G.cone, F.yellow); c.scale.set(0.5, 0.6, 0.5); c.position.y = -0.15; f.add(c); game.scene.add(hide(f)); F.grassBack.push(f); }
};

BM.updateFxMax = function (game, dt) {
  u0.apply(this, arguments);
  const F = game.fxm, D = game.dis; if (!F || !D || !D.floor || game.world === 'modern') return;
  const p = game.player, t = game.time, A = game.audio;

  /* ---- the rotten floor ---- */
  const Fl = D.floor;
  if (Fl.gone && !F.floorWas) {
    F.floorWas = true; F.floorT = 0; F.floorFurn.visible = true; F.landed = false;
    F.floorFurn.children.forEach(m => { m.position.y = m.userData.y + 4.2; m.matrixAutoUpdate = true; });
    emit(game, 'dust', -1.5, 3.6, -6.6, 500, { color: 0xc4bcae, speed: 3, vy: -0.5, gravity: 0.4, drag: 1.2, life: 6, spread: 2.2 });
  }
  if (!Fl.gone && F.floorWas) { F.floorWas = false; F.floorFurn.visible = false; }
  if (F.floorWas && F.floorT < 8) {
    F.floorT += dt;
    F.floorFurn.children.forEach(m => { m.position.y = Math.max(m.userData.y, m.position.y - dt * Math.min(9, 2 + F.floorT * 14)); });
    if (Math.random() < dt * 20) emit(game, 'dust', -1.5 + (Math.random() - 0.5), 3.9, -6.6 + (Math.random() - 0.5), 3, { color: 0xc8c0b2, speed: 0.3, vy: -0.6, gravity: 0.3, drag: 0.8, life: 4, spread: 0.6 });
    if (!F.landed && Math.abs(p.x + 1.5) < 1.2 && Math.abs(p.z + 6.6) < 1.4 && p.y < 0.3 && F.floorT < 3) { F.landed = true; game.camShake = 0.32; F.shakeT = 0.5; A.burst && A.burst(A.brown, 'lowpass', 200, 1, 0.9, 0.003, 0.4); }
  }

  /* ---- the tremor ---- */
  const T = D.tremor;
  if (T.on) {
    const dur = 15, e = T.t < dur ? Math.sin(Math.PI * T.t / dur) * (0.7 + 0.3 * Math.sin(T.t * 7)) : 0;
    game.camShake = Math.max(game.camShake || 0, 0.15 * e);
    // the lights stutter and swing
    if (!F.flick) { F.flick = []; for (const l of game.grid.lights) if (l.zone === 'mansion' && l.kind !== 'fire' && Math.hypot(l.pos.x - p.x, l.pos.z - p.z) < 30) F.flick.push([l, l.flicker || 0]); }
    for (const [l] of F.flick) l.flicker = Math.max(l.flicker || 0, 0.7 * e);
    if (A.ctx && Math.random() < dt * 5 * e) A.tone && A.tone('sine', 3200 + Math.random() * 1500, 3100, 0.025 * e, 0.001, 0.25);   // crystal drops chinking
    if (A.ctx && Math.random() < dt * 1.2) A.burst(A.brown, 'lowpass', 55, 1, 0.5 * e, 0.3, 2.5);
    // things coming off the walls and shelves round you
    const inside = BM.shelterAt && BM.shelterAt(p.x, p.y, p.z);
    if (inside && e > 0.35 && Math.random() < dt * 1.6) { const f = F.falls.find(f => !f.on); if (f) { f.on = true; f.landed = false; const a = Math.random() * 6.3, r = 1.2 + Math.random() * 2.5; f.m.position.set(p.x + Math.cos(a) * r, p.y + 1.6 + Math.random() * 0.6, p.z + Math.sin(a) * r); f.vy = 0; f.floor = (game.phys.support(f.m.position.x, f.m.position.z, p.y + 0.3) > -100) ? game.phys.support(f.m.position.x, f.m.position.z, p.y + 0.3) : p.y; f.m.visible = true; } }
    if (Math.random() < dt * 30 * e && inside) emit(game, 'dust', p.x + (Math.random() - 0.5) * 8, p.y + 3.4, p.z + (Math.random() - 0.5) * 8, 4, { color: 0xd0c8b8, speed: 0.3, vy: -1, gravity: 0.5, drag: 0.4, life: 4, spread: 0.5 });
  } else if (F.flick) { for (const [l, f0] of F.flick) l.flicker = f0; F.flick = null; }
  for (const f of F.falls) {
    if (!f.on || f.landed) continue;
    f.vy -= 18 * dt; f.m.position.y += f.vy * dt; f.m.rotation.x += dt * 4; f.m.matrixAutoUpdate = true;
    if (f.m.position.y <= f.floor + 0.05) { f.landed = true; f.m.position.y = f.floor + 0.04; f.m.rotation.set(Math.PI / 2, Math.random() * 3, 0);
      const d = Math.hypot(f.m.position.x - p.x, f.m.position.z - p.z), v = Math.max(0, 1 - d / 15);
      if (A.ctx && v > 0.02) { if (f.kind === 'porcelain') for (let i = 0; i < 5; i++) A.tone('sine', 2400 + Math.random() * 3000, 1800 + Math.random() * 1500, 0.06 * v, 0.001, 0.3, i * 0.03); else A.burst(A.brown, 'lowpass', 600, 1, 0.3 * v, 0.003, 0.15); }
      if (f.kind === 'porcelain') emit(game, 'dust', f.m.position.x, f.m.position.y, f.m.position.z, 20, { color: 0xf0ece4, speed: 2, vy: 1, gravity: 9, life: 0.5, spread: 0.1 }); }
  }
  if (!T.on && !T.done) for (const f of F.falls) { f.on = false; f.m.visible = false; }

  /* ---- the lake ---- */
  const W = D.lake;
  const flood = W && (W.on || W.spread > 0.05);
  if (W && W.mesh.visible) { W.mesh.position.y += Math.sin(t * 1.3) * 0.03; W.mesh.rotation.y = Math.sin(t * 0.2) * 0.02; W.mesh.matrixAutoUpdate = true; }   // swell
  for (const fo of F.flot) {
    fo.m.visible = !!flood && W.spread > 3; if (!fo.m.visible) continue;
    fo.a += fo.w * dt; const rx = (10.5 + W.spread) * fo.r, rz = (14 + W.spread) * fo.r;
    fo.m.position.set(50 + Math.cos(fo.a) * rx, 0.04 + W.level + Math.sin(t * 1.6 + fo.a * 3) * 0.06, -33 + Math.sin(fo.a) * rz); fo.m.rotation.y += dt * fo.w * 4; fo.m.matrixAutoUpdate = true;
  }
  if (flood && W.spread > 4) {
    if (F.puntT === undefined) F.puntT = 0; F.puntT += dt; F.punt.visible = true;
    const u = Math.min(1, F.puntT / 120); F.punt.position.set(49 - u * 20, 0.08 + W.level + Math.sin(t * 1.4) * 0.05, -15 + u * 6); F.punt.rotation.y = u * 1.4 + Math.sin(t * 0.7) * 0.1; F.punt.rotation.z = Math.sin(t * 1.9) * 0.04;
    F.punt.traverse(o => { o.matrixAutoUpdate = true; });
    if (Math.random() < dt * 8 && Math.hypot(p.x - 50, p.z + 33) < 70) { const a = Math.random() * 6.3; emit(game, 'dust', 50 + Math.cos(a) * (10.5 + W.spread), W.level + 0.08, -33 + Math.sin(a) * (14 + W.spread), 3, { color: 0xd8dcd4, speed: 0.4, drag: 1, life: 2.5, spread: 0.6, flat: true }); }   // foam at the edge
  } else if (F.punt.visible && !flood) { F.punt.visible = false; F.puntT = undefined; }

  /* ---- the grass fire ---- */
  const Gf = D.grass;
  for (let i = 0; i < Gf.segs.length; i++) {
    const s = Gf.segs[i], f = F.grassBack[i];
    f.visible = Gf.on && s.alive; if (!f.visible) continue;
    // the front rank twice the height, and a taller rank a metre behind it
    const h = s.h * 2.2 * (0.8 + 0.25 * Math.sin(t * 6 + s.a * 7)), r = Math.max(0.5, Gf.r - 1.1);
    f.position.set(-46 + Math.cos(s.a) * r, h * 0.6, 22 + Math.sin(s.a) * r); f.scale.set(h * 0.7, h * 1.5, h * 0.7); f.matrixAutoUpdate = true;
    s.f.scale.multiplyScalar(1.6); s.f.position.y *= 1.6;
  }
  if (Gf.on) {
    const alive = Gf.segs.filter(s => s.alive);
    if (alive.length && Math.random() < dt * 40) { const s = alive[Math.floor(Math.random() * alive.length)], x = -46 + Math.cos(s.a) * Gf.r, z = 22 + Math.sin(s.a) * Gf.r;
      emit(game, 'dust', x, 2.5, z, 3, { color: 0x4a3e34, speed: 0.8, vy: 3.5, drag: 0.15, gravity: -0.2, life: 8, spread: 1.5 });   // the smoke column
      emit(game, 'glow', x, 1.2, z, 3, { color: 0xffa040, speed: 1.5, vy: 3, gravity: -0.4, drag: 0.4, life: 2.5, spread: 1 }); }
    // ash drifting down over the house and grounds
    if (Math.hypot(p.x + 46, p.z - 22) < 80 && Math.random() < dt * 12) emit(game, 'dust', p.x + (Math.random() - 0.5) * 16, p.y + 8, p.z + (Math.random() - 0.5) * 16, 2, { color: 0x6a6660, speed: 0.4, vy: -0.6, drag: 0.2, life: 9, spread: 2 });
  }
};
})();
