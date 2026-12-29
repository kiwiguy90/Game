/* ==========================================================================
   BLACKTHORN MANOR — THE END OF THE WORLD AT FULL STRENGTH
   - Four-minute warning: a mushroom cloud rising over the hills, the blast
     wave you can see coming across the estate, every tree flattened by it,
     a red-orange sky.
   - Asteroid: a fireball that lights the whole sky, a shockwave ring racing
     out from the horizon, then a black sky with burning debris coming down.
   - Supervolcano: lightning flickering inside the ash cloud overhead, the ash
     deepening on the ground, near-darkness at midday.
   - Solar superstorm: aurora round the whole sky, sparks spitting off every
     outdoor lamp and wire, bulbs bursting one after another.
   - The great flood: rain twice as heavy, waves, lightning, furniture and
     timber floating past you through the house.
   - The big freeze: icicles growing all along the eaves, frost over every
     pane of glass, your breath smoking, the wind howling.
   - Meteor storm: many fireballs at once, bigger craters, trees catching
     fire where they land.
   - The sun goes out: a black disc in a ring of white fire, and a sudden
     plunge into near-total dark.
   - The haunted ending: the dead everywhere, doors slamming by themselves,
     the lights stuttering, whispering, Eleanor's face at the windows.
   ========================================================================== */
(function () {
'use strict';
const BM = window.BM;
const G = BM.G;
const emit = (g, w, x, y, z, n, o) => BM.fxEmit && BM.fxEmit(g, w, x, y, z, n, o);
const BLAST = { x: -195, z: 30 };   // where the bomb falls, and the asteroid: beyond the western hills (clear of the towers from the front lawn)

const b0 = BM.buildFxMax, u0 = BM.updateFxMax;
BM.buildFxMax = function (B, game) {
  b0.apply(this, arguments);
  const F = game.fxm, E = game.endw; if (!E) return;
  const hide = o => { o.visible = false; o.traverse(c => { c.userData.dynamic = c.userData.noInstance = true; }); return o; };
  const basic = (hex, add, op) => new THREE.MeshBasicMaterial({ color: hex, fog: false, transparent: true, opacity: op === undefined ? 1 : op, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending });

  /* the mushroom cloud: a column, a boiling cap, a skirt round the column */
  { const g = F.mush = new THREE.Group(); g.position.set(BLAST.x, 0, BLAST.z);
    F.mushMat = basic(0xff8a3a, false, 0.95);
    const stem = new THREE.Mesh(G.cyl, F.mushMat); stem.scale.set(14, 60, 14); stem.position.y = 30; g.add(stem);
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, c = new THREE.Mesh(G.lowSphere, F.mushMat); c.scale.set(34, 24, 34); c.position.set(Math.cos(a) * 18, 66 + (i % 2) * 6, Math.sin(a) * 18); g.add(c); }
    const top = new THREE.Mesh(G.lowSphere, F.mushMat); top.scale.set(58, 30, 58); top.position.y = 72; g.add(top);
    const skirt = new THREE.Mesh(G.ring, F.mushMat); skirt.scale.set(30, 30, 6); skirt.rotation.x = Math.PI / 2; skirt.position.y = 34; g.add(skirt);
    game.scene.add(hide(g)); }
  /* a ring of dust and air racing outwards across the ground */
  F.wave = new THREE.Mesh(G.ring, basic(0xd8c8a8, false, 0.55)); F.wave.rotation.x = Math.PI / 2; game.scene.add(hide(F.wave));
  /* aurora round the whole sky: a second sheet, facing the first */
  if (game.sky && game.sky.aurora) { const a = game.sky.aurora, b = F.aurora2 = new THREE.Mesh(a.geometry, a.material); b.position.copy(a.position); b.rotation.y = 0; b.renderOrder = -1; b.frustumCulled = false; game.scene.add(hide(b)); }
  /* the flood's flotsam inside the house: chairs, a table, crates, timber */
  F.drift = [];
  for (let i = 0; i < 8; i++) { const g = new THREE.Group();
    if (i % 4 === 0) { const s = new THREE.Mesh(G.box, BM.M('darkWood')); s.scale.set(0.5, 0.06, 0.5); g.add(s); const bk = new THREE.Mesh(G.box, BM.M('darkWood')); bk.scale.set(0.5, 0.6, 0.05); bk.position.set(0, 0.3, -0.25); g.add(bk); }
    else if (i % 4 === 1) { const c = new THREE.Mesh(G.box, BM.M('boards')); c.scale.set(0.7, 0.5, 0.6); g.add(c); }
    else if (i % 4 === 2) { const l = new THREE.Mesh(G.post, BM.M('bark')); l.scale.set(0.25, 2.4, 0.25); l.rotation.z = Math.PI / 2; g.add(l); }
    else { const tb = new THREE.Mesh(G.box, BM.M('wood')); tb.scale.set(1.2, 0.05, 0.8); g.add(tb); }
    game.scene.add(hide(g)); F.drift.push({ g, a: Math.random() * 6.3, r: 3 + Math.random() * 7, w: (Math.random() - 0.5) * 0.2 }); }
  /* icicles all along the eaves: one instanced mesh, grown as the freeze goes on */
  { const pts = []; for (let x = -17.6; x <= 17.6; x += 0.45) for (const z of [12.45, -12.45]) pts.push([x, 8.1, z, 0.4 + ((x * 7.3) % 1 + 1) % 1 * 0.9]);
    for (let z = -12; z <= 12; z += 0.45) for (const x of [18.45, -18.45]) pts.push([x, 8.1, z, 0.4 + ((z * 5.1) % 1 + 1) % 1 * 0.9]);
    const im = F.icicles = new THREE.InstancedMesh(G.cone, new THREE.MeshPhongMaterial({ color: 0xe4f0f8, shininess: 120, transparent: true, opacity: 0.85 }), pts.length);
    im.userData.pts = pts; im.frustumCulled = false; im.userData.dynamic = im.userData.noInstance = true; im.visible = false; game.scene.add(im); }
  /* the eclipse: a black disc in a ring of white fire */
  { const g = F.eclipse = new THREE.Group(); const d = new THREE.Mesh(G.sphere, basic(0x000000, false, 1)); d.scale.setScalar(28); g.add(d);
    const ring = new THREE.Mesh(G.ring, basic(0xfff4d8, true, 0.9)); ring.scale.set(16.4, 16.4, 4); g.add(ring);
    const halo = new THREE.Mesh(G.ring, basic(0xffe8c0, true, 0.35)); halo.scale.set(22, 22, 12); g.add(halo); F.eclipseRing = ring; F.eclipseHalo = halo;
    g.position.set(0, -600, 0);   // (parked far below the world until the sun goes)
    game.scene.add(hide(g)); }
  /* the meteors' trees on fire: a few blazes to set in crowns */
  F.treeFires = [];
  for (let i = 0; i < 6; i++) { const g = new THREE.Group(); for (let k = 0; k < 5; k++) { const f = new THREE.Mesh(G.cone, F.orange); f.position.set(Math.cos(k * 1.3) * 1.2, 4 + (k % 3) * 1.1, Math.sin(k * 1.3) * 1.2); f.scale.set(1.0, 2.2, 1.0); const c = new THREE.Mesh(G.cone, F.yellow); c.scale.set(0.5, 0.6, 0.5); c.position.y = -0.15; f.add(c); g.add(f); } game.scene.add(hide(g)); F.treeFires.push({ g, t: 0, on: false }); }
  /* Eleanor's face at a window */
  { const g = F.face = new THREE.Group(); const m = basic(0xe6ecff, false, 0.55); const head = new THREE.Mesh(G.sphere, m); head.scale.set(0.24, 0.3, 0.24); head.position.y = 1.55; g.add(head); const body = new THREE.Mesh(G.cone, m); body.scale.set(0.55, 1.4, 0.55); body.position.y = 0.7; g.add(body); for (const e of [-1, 1]) { const eye = new THREE.Mesh(G.sphere, basic(0x10141c, false, 0.9)); eye.scale.setScalar(0.04); eye.position.set(e * 0.07, 1.58, 0.11); g.add(eye); } game.scene.add(hide(g)); }
  /* more of the dead, walking */
  if (E.ghosts) { const gm = E.ghostMat; for (const [x, y, z, r, w] of [[12, 0, 8, 2.4, 0.3], [-12, 0, 8, 2.6, -0.25], [-12, 4.2, -8, 2.2, 0.28], [12, 4.2, -8, 2.0, -0.3], [-12, 4.2, 8, 2.4, 0.22], [0, 4.2, -6, 3, 0.2], [0, -3.2, -5, 3, -0.25], [40, 0, 37, 5, 0.12], [-30, 0, 40, 6, 0.1], [-12, 0, -8, 2, 0.35]]) {
    const g = new THREE.Group(); const body = new THREE.Mesh(G.cone, gm); body.scale.set(0.55, 1.5, 0.55); body.position.y = 0.75; g.add(body); const head = new THREE.Mesh(G.sphere, gm); head.scale.setScalar(0.24); head.position.y = 1.62; g.add(head);
    g.position.set(x, y, z); g.visible = false; game.scene.add(g); E.ghosts.splice(E.ghosts.length - 1, 0, { g, cx: x, cz: z, y, r, w, a: Math.random() * 6 }); } }
  /* more fireballs at once, and bigger craters */
  if (E.balls) { const proto = E.balls[0].g; for (let i = 0; i < 5; i++) { const g = proto.clone(); g.visible = false; game.scene.add(g); E.balls.push({ g, on: false }); } }
  if (E.craters) for (const c of E.craters) c.g.scale.set(1.8, 1.3, 1.8);
};

BM.updateFxMax = function (game, dt) {
  u0.apply(this, arguments);
  const F = game.fxm, E = game.endw; if (!F || !E || game.world === 'modern') return;
  const key = E.key, t = E.t || 0, p = game.player, A = game.audio, cam = game.camera.position;
  const on = k => key === k && !E.ended;

  /* ---- the four-minute warning ---- */
  if (key === 'warning' && t > 240) {
    const u = Math.min(1, (t - 240) / 50);
    F.mush.visible = true; F.mush.scale.set(0.3 + u * 0.9, 0.15 + u * 1.0, 0.3 + u * 0.9); F.mush.traverse(o => { o.matrixAutoUpdate = true; });
    F.mushMat.color.setHex(t < 260 ? 0xffc070 : t < 290 ? 0xd06030 : 0x7a5a48);
    blastWave(game, t - 244, 26);
  } else if (key !== 'warning' && key !== 'asteroid') F.mush.visible = false;
  /* ---- the asteroid ---- */
  if (key === 'asteroid') {
    if (t < 9) { E.rock.scale.setScalar(2.4); E.rock.matrixAutoUpdate = true; BM.fxFlash(game, Math.min(0.35, t / 25), 0xffd8a0); }   // its light filling the sky as it comes
    if (t > 9 && t < 11) BM.fxFlash(game, 1, 0xffe0b0);
    blastWave(game, t - 9, 190 / 59);   // (crossing the country to arrive about a minute later)
    if (t > 75 && Math.random() < dt * 25) emit(game, 'glow', p.x + (Math.random() - 0.5) * 60, 40 + Math.random() * 20, p.z + (Math.random() - 0.5) * 60, 1, { color: 0xff7a2a, vy: -9, speed: 1, life: 5, gravity: 2 });   // burning debris coming down
  }
  if (key !== 'warning' && key !== 'asteroid') F.wave.visible = false;
  /* ---- the supervolcano ---- */
  if (on('volcano')) {
    if (Math.random() < dt * 0.25) { const a = Math.random() * 6.3; BM.fxBolt && BM.fxBolt(game, cam.x + Math.cos(a) * 90, 70, cam.z + Math.sin(a) * 90); BM.fxFlash(game, 0.12, 0xc0b0ff); if (A.thunder) A.thunder(0.5 + Math.random(), 0.5); }   // dry lightning in the ash cloud
    E.ash.position.y = 0.03 + Math.min(0.12, t / 2000);
  }
  /* ---- the solar superstorm ---- */
  if (F.aurora2) { const a = game.sky.aurora; F.aurora2.visible = key === 'solar' && a.visible; if (key === 'solar') { a.visible = true; if (game.sky.auroraV !== undefined) game.sky.auroraV = 1; } }
  if (on('solar')) {
    if (t > 8 && Math.random() < dt * 6) { const ls = game.grid.lights.filter(l => l.zone !== 'mansion' && l.kind !== 'fire' && Math.hypot(l.pos.x - p.x, l.pos.z - p.z) < 70); const l = ls[Math.floor(Math.random() * ls.length)];
      if (l) { emit(game, 'glow', l.pos.x, l.pos.y, l.pos.z, 25, { color: Math.random() < 0.5 ? 0xa8c8ff : 0xffffff, speed: 5, gravity: 9, life: 0.9, spread: 0.2 }); if (A.ctx) { const d = Math.hypot(l.pos.x - p.x, l.pos.z - p.z); A.burst(A.white, 'highpass', 3000, 1, 0.12 * Math.max(0, 1 - d / 70), 0.001, 0.08); } } }
    if (t > 9.5 && t < 13 && Math.random() < dt * 14) { const ls = game.grid.lights.filter(l => l.zone === 'mansion' && Math.hypot(l.pos.x - p.x, l.pos.y - p.y - 1.5, l.pos.z - p.z) < 18); const l = ls[Math.floor(Math.random() * ls.length)];
      if (l) { emit(game, 'glow', l.pos.x, l.pos.y, l.pos.z, 30, { color: 0xffffff, speed: 3, gravity: 8, life: 0.7, spread: 0.1 }); A.bang && A.bang(0.25); } }   // the bulbs bursting
  }
  /* ---- the great flood ---- */
  if (on('flood')) {
    if (game.fx && game.fx.rain) { const u = game.fx.rain.material.uniforms; if (u && u.density) u.density.value = Math.max(u.density.value, 1) * 1.8; }
    E.water.position.y = E.level + Math.sin(game.time * 1.1) * 0.08; E.water.rotation.y = Math.sin(game.time * 0.15) * 0.03;
    if (Math.random() < dt * 0.12) { const a = Math.random() * 6.3; BM.fxBolt && BM.fxBolt(game, cam.x + Math.cos(a) * 80, E.level, cam.z + Math.sin(a) * 80); if (A.thunder) A.thunder(0.3, 0.9); }
    for (const d of F.drift) { const show = E.level > -0.2 && Math.abs(E.level - p.y - 1) < 3; d.g.visible = show; if (!show) continue; d.a += d.w * dt; d.g.position.set(p.x + Math.cos(d.a) * d.r, E.level + 0.05 + Math.sin(game.time * 1.7 + d.r) * 0.06, p.z + Math.sin(d.a) * d.r); d.g.rotation.y += dt * d.w; d.g.traverse(o => { o.matrixAutoUpdate = true; }); }
  } else F.drift.forEach(d => d.g.visible = false);
  /* ---- the big freeze ---- */
  const glass = BM.M('glass');
  if (on('freeze')) {
    const u = Math.min(1, t / 120), im = F.icicles, m4 = F._m4 || (F._m4 = new THREE.Matrix4()), q = new THREE.Quaternion();
    im.visible = true;
    im.userData.pts.forEach((pt, i) => { const len = pt[3] * u; m4.compose(new THREE.Vector3(pt[0], pt[1] - len / 2, pt[2]), q.setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI), new THREE.Vector3(0.09, Math.max(0.01, len), 0.09)); im.setMatrixAt(i, m4); });
    im.instanceMatrix.needsUpdate = true;
    if (F.glass0 === undefined) F.glass0 = { o: glass.opacity, c: glass.color.getHex() };
    glass.opacity = F.glass0.o + (0.7 - F.glass0.o) * u; glass.color.setHex(0xe8f2f8);   // frost over every pane
    const cold = (A.exposure === undefined ? 1 : A.exposure) > 0.4 || E.warmth < 0.7;
    if (cold && Math.random() < dt * 0.6) { const f = game.forward(); emit(game, 'dust', cam.x + f.x * 0.4, cam.y - 0.1, cam.z + f.z * 0.4, 12, { color: 0xeef2f4, vx: f.x * 0.6, vz: f.z * 0.6, vy: 0.15, speed: 0.15, drag: 1.2, life: 1.4, spread: 0.06 }); }   // your breath
    if (A.ctx && Math.random() < dt * 0.35 && A.whistle) A.whistle();   // the wind in the eaves
    BM.windAmp.value = Math.max(BM.windAmp.value, 2.2);
  } else { if (F.icicles.visible) F.icicles.visible = false; if (F.glass0 !== undefined) { glass.opacity = F.glass0.o; glass.color.setHex(F.glass0.c); F.glass0 = undefined; } }
  /* ---- the meteor storm ---- */
  if (on('meteors')) {
    if (E.nextBall > 2.5) E.nextBall = 0.6 + Math.random() * 1.8;   // far more of them
    if ((E.impacts || 0) !== F.impSeen) { F.impSeen = E.impacts || 0; const c = E.craters[(F.impSeen - 1 + E.craters.length) % E.craters.length], cx = c.g.position.x, cz = c.g.position.z;
      emit(game, 'dust', cx, 1, cz, 160, { color: 0x5a4a3a, speed: 8, vy: 6, gravity: 9, life: 2.5, spread: 2 }); emit(game, 'glow', cx, 1, cz, 120, { color: 0xffa040, speed: 10, vy: 5, gravity: 9, life: 1.6, spread: 1.5 });
      const tree = game.phys.walls.find(w => w.kind === 'tree' && Math.hypot((w.x0 + w.x1) / 2 - cx, (w.z0 + w.z1) / 2 - cz) < 9);
      if (tree) { const tf = F.treeFires.find(f => !f.on) || F.treeFires[0]; tf.on = true; tf.t = 0; tf.g.position.set((tree.x0 + tree.x1) / 2, 0, (tree.z0 + tree.z1) / 2); tf.g.visible = true; } }
  }
  for (const tf of F.treeFires) { if (!tf.on) continue; tf.t += dt; const s = Math.max(0, 1 - tf.t / 60); tf.g.children.forEach((f, i) => { const k = s * (0.85 + 0.25 * Math.sin(game.time * 8 + i)); f.scale.set(k, 2.2 * k, k); f.matrixAutoUpdate = true; }); if (Math.random() < dt * 8 * s) emit(game, 'glow', tf.g.position.x, 6, tf.g.position.z, 2, { color: 0xffa040, vy: 2, speed: 1.2, life: 2, spread: 2 }); if (s <= 0 || key !== 'meteors') { tf.on = false; tf.g.visible = false; } }
  /* ---- the sun goes out ---- */
  if (on('sun')) {
    const d = new THREE.Vector3().fromArray(BM.TIMES.day.dir).normalize();   // (where the day's sun stands: 49n)
    F.eclipse.visible = t > 15; F.eclipse.position.copy(cam).addScaledVector(d, 200); F.eclipse.lookAt(cam);
    const corona = t < 32 ? 0.3 : t < 260 ? 0.9 : 0.5; F.eclipseRing.material.opacity = corona * (0.85 + 0.15 * Math.sin(game.time * 3)); F.eclipseHalo.material.opacity = corona * 0.4;
    F.eclipse.traverse(o => { o.matrixAutoUpdate = true; });
  } else F.eclipse.visible = false;
  /* ---- the haunted ending ---- */
  if (on('haunted') && !E.freed) {
    // doors slamming of their own accord
    F.slamT = (F.slamT === undefined ? 4 : F.slamT) - dt;
    if (F.slamT <= 0) { F.slamT = 4 + Math.random() * 6; const ds = (game.houseDoors ? game.houseDoors() : []).filter(d => !d.moving && Math.hypot(d.at - p.x, d.c - p.z) + Math.hypot(d.c - p.x, d.at - p.z) < 40 && !(game.inDoorway && game.inDoorway(d)));
      const d = ds[Math.floor(Math.random() * ds.length)]; if (d) { const c0 = A.doorCreak, g0 = A.groan; A.doorCreak = A.groan = () => {}; try { game.toggleDoor(d); } finally { A.doorCreak = c0; A.groan = g0; } A.bang && A.bang(0.5); } }
    // the lights stuttering
    if (Math.random() < dt * 2) for (const l of game.grid.lights) if (l.zone === 'mansion' && Math.hypot(l.pos.x - p.x, l.pos.z - p.z) < 14) BM.disFlickerLight(l, 0.5);
    // whispering, just behind you
    if (A.ctx && Math.random() < dt * 0.4) for (let i = 0; i < 6; i++) A.burst(A.white, 'bandpass', 2400 + Math.random() * 2400, 6, 0.03, 0.02, 0.15 + Math.random() * 0.15, i * 0.17, (Math.random() - 0.5) * 2);
    // her face at a window near you, for a moment
    F.faceT = (F.faceT === undefined ? 6 : F.faceT) - dt;
    if (F.faceT <= 0) { F.faceT = 9 + Math.random() * 8; const ws = (game.houseWindows ? game.houseWindows() : []).filter(w => Math.hypot(w.x - p.x, w.z - p.z) < 12 && Math.hypot(w.x - p.x, w.z - p.z) > 2.5);
      const w = ws[Math.floor(Math.random() * ws.length)]; if (w) { F.face.position.set(w.x + w.nx * 0.5, w.sill - 0.9, w.z + w.nz * 0.5); F.face.rotation.y = Math.atan2(-w.nx, -w.nz); F.face.visible = true; F.faceShow = 1.6; F.face.traverse(o => { o.matrixAutoUpdate = true; }); } }
  }
  if (F.faceShow > 0) { F.faceShow -= dt; if (F.faceShow <= 0 || key !== 'haunted') F.face.visible = false; }
};

/* a ring of dust and air racing outwards from the blast, and the trees going flat as it passes */
function blastWave(game, s, speed) {
  const F = game.fxm, p = game.player; if (s < 0) { F.wave.visible = false; return; }
  const r = s * speed, dp = Math.hypot(p.x - BLAST.x, p.z - BLAST.z);
  F.wave.visible = r < dp + 60; F.wave.position.set(BLAST.x, 2, BLAST.z); F.wave.scale.set(r, r, 6 + r * 0.04); F.wave.matrixAutoUpdate = true;
  F.wave.material.opacity = Math.max(0, 0.6 - Math.max(0, r - dp) / 100);
  if (Math.abs(r - dp) < 30) BM.windAmp.value = Math.max(BM.windAmp.value, 8 * (1 - Math.abs(r - dp) / 30));   // everything bent flat
  if (Math.abs(r - dp) < 12 && Math.random() < 0.6) emit(game, 'dust', p.x - 8 + Math.random() * 16, p.y + Math.random() * 3, p.z - 8 + Math.random() * 16, 6, { color: 0xa89878, vx: (p.x - BLAST.x) / dp * 25, vz: (p.z - BLAST.z) / dp * 25, speed: 3, life: 1.5, spread: 1 });
}
})();
