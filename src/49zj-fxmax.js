/* ==========================================================================
   BLACKTHORN MANOR — DISASTERS AT FULL STRENGTH
   The look and the sound of the disasters turned all the way up, layered on
   the working parts in 49zg/49zh/49zi:
   - Two pools of particles shared by everything: a glowing one (sparks,
     embers, burning debris) and a dull one (dust, smoke, spray, leaves, ash).
   - The house fire: twice the flames, flames up the walls and curtains,
     showers of sparks, smoke boiling out, a roar, windows cracking in the
     heat, rooms that burn charred black.
   - Lightning on the tower: a real bolt down out of the cloud onto the
     spire, sparks pouring down the tower, the house jumping.
   - Gas: a shimmer low over the floor; when it goes, a ball of fire that
     fills the room and blows the windows out.
   - Burst pipes: water pouring in streams, spray off the floor, every
     unprotected ceiling coming down.
   - The gale: every tree and every blade of grass thrashing, leaves and
     twigs streaming past, branches tumbling across the lawns, a chimney
     stack coming apart, slates by the dozen.
   ========================================================================== */
(function () {
'use strict';
const BM = window.BM;
const G = BM.G;

/* ------------------------------------------------------- the particles */
let SOFT = null;   // a soft round spot, so particles are glowing points and puffs, not squares
function softTex() {
  if (SOFT) return SOFT;
  try { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); const gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32); SOFT = new THREE.CanvasTexture(c); } catch (e) { SOFT = null; }
  return SOFT;
}
function pool(game, name, n, size, additive) {
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) pos[i * 3 + 1] = -999;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.userData.canonical = 'fitting:fx-' + name;
  const m = new THREE.PointsMaterial({ size, map: softTex(), vertexColors: true, transparent: true, opacity: additive ? 0.95 : 0.7, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.visible = false; pts.userData.dynamic = true; game.scene.add(pts);
  return { pts, pos, col, n, v: new Float32Array(n * 3), life: new Float32Array(n), grav: new Float32Array(n), drag: new Float32Array(n), next: 0, live: 0 };
}
const _c = new THREE.Color();
BM.fxEmit = function (game, which, x, y, z, n, o) {
  const F = game.fxm; if (!F) return;
  const P = F[which]; o = o || {};
  _c.setHex(o.color === undefined ? 0xffa040 : o.color);
  const sp = o.spread === undefined ? 0.5 : o.spread, sv = o.speed === undefined ? 1 : o.speed;
  for (let k = 0; k < n; k++) {
    const i = P.next; P.next = (P.next + 1) % P.n;
    P.pos[i * 3] = x + (Math.random() - 0.5) * sp; P.pos[i * 3 + 1] = y + (Math.random() - 0.5) * sp * (o.flat ? 0.2 : 1); P.pos[i * 3 + 2] = z + (Math.random() - 0.5) * sp;
    P.v[i * 3] = (o.vx || 0) + (Math.random() - 0.5) * sv; P.v[i * 3 + 1] = (o.vy || 0) + (Math.random() - 0.5) * sv; P.v[i * 3 + 2] = (o.vz || 0) + (Math.random() - 0.5) * sv;
    P.life[i] = (o.life || 1.5) * (0.6 + Math.random() * 0.8); P.grav[i] = o.gravity === undefined ? 0 : o.gravity; P.drag[i] = o.drag || 0;
    const j = o.jitter === undefined ? 0.15 : o.jitter;
    P.col[i * 3] = Math.min(1, _c.r * (1 - j + Math.random() * j * 2)); P.col[i * 3 + 1] = Math.min(1, _c.g * (1 - j + Math.random() * j * 2)); P.col[i * 3 + 2] = Math.min(1, _c.b * (1 - j + Math.random() * j * 2));
  }
  P.live = 2;
};
function stepPool(P, dt) {
  if (P.live <= 0) { P.pts.visible = false; return; }
  let any = false;
  for (let i = 0; i < P.n; i++) {
    if (P.life[i] <= 0) continue;
    P.life[i] -= dt; if (P.life[i] <= 0) { P.pos[i * 3 + 1] = -999; continue; }
    any = true;
    const d = Math.max(0, 1 - P.drag[i] * dt);
    P.v[i * 3] *= d; P.v[i * 3 + 2] *= d; P.v[i * 3 + 1] = P.v[i * 3 + 1] * d - P.grav[i] * dt;
    P.pos[i * 3] += P.v[i * 3] * dt; P.pos[i * 3 + 1] += P.v[i * 3 + 1] * dt; P.pos[i * 3 + 2] += P.v[i * 3 + 2] * dt;
  }
  P.pts.visible = any; if (!any) P.live = 0;
  P.pts.geometry.attributes.position.needsUpdate = true; P.pts.geometry.attributes.color.needsUpdate = true;
}

/* A white (or coloured) flash over the whole view. */
BM.fxFlash = function (game, k, hex) {
  const F = game.fxm; if (!F || !F.flashEl) return;
  F.flashEl.style.background = '#' + new THREE.Color(hex || 0xfff8ee).getHexString();
  F.flashV = Math.max(F.flashV || 0, k);
};

/* ------------------------------------------------------------------ build */
BM.buildFxMax = function (B, game) {
  const F = game.fxm = { glow: pool(game, 'glow', 2400, 0.14, true), dust: pool(game, 'dust', 2400, 0.35, false), flashV: 0 };
  try { const el = document.createElement('div'); el.style.cssText = 'position:fixed;inset:0;pointer-events:none;opacity:0;z-index:7;background:#fff8ee'; (document.body || document.documentElement).appendChild(el); F.flashEl = el; } catch (e) { F.flashEl = null; }
  const D = game.dis; if (!D) return;
  const rnd = BM.mulberry32(4242);
  const hide = o => { o.visible = false; o.traverse(c => { c.userData.dynamic = c.userData.noInstance = true; }); return o; };
  const orange = new THREE.MeshBasicMaterial({ color: 0xc8300c, transparent: true, opacity: 0.9, depthWrite: false });
  const yellow = new THREE.MeshBasicMaterial({ color: 0xff9a20, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
  F.orange = orange; F.yellow = yellow;

  /* the fire: tall tongues of flame up each wall, and char on the walls once a room has gone */
  for (const R of D.rooms) {
    R.wallFlames = [];
    const sides = [['x', R.x0 + 0.15], ['x', R.x1 - 0.15], ['z', R.z0 + 0.15], ['z', R.z1 - 0.15]];
    for (let i = 0; i < 8; i++) {
      const [ax, c] = sides[i % 4], u = 0.15 + rnd() * 0.7, x = ax === 'x' ? c : R.x0 + u * (R.x1 - R.x0), z = ax === 'z' ? c : R.z0 + u * (R.z1 - R.z0);
      const f = new THREE.Mesh(G.cone, orange); f.position.set(x, R.y0, z); const core = new THREE.Mesh(G.cone, yellow); core.scale.set(0.5, 0.6, 0.5); core.position.y = -0.15; f.add(core);
      f.userData.h = 0.6 + rnd() * 0.6; B.root.add(hide(f)); R.wallFlames.push(f);
    }
    const char = new THREE.MeshBasicMaterial({ color: 0x0c0907, transparent: true, opacity: 0, depthWrite: false });
    R.char = new THREE.Group(); B.root.add(R.char);
    const h = R.y1 - R.y0, cy = R.y0 + h / 2;
    for (const [x, z, sx, sz] of [[R.x0 + 0.04, (R.z0 + R.z1) / 2, 0.01, R.z1 - R.z0], [R.x1 - 0.04, (R.z0 + R.z1) / 2, 0.01, R.z1 - R.z0], [(R.x0 + R.x1) / 2, R.z0 + 0.04, R.x1 - R.x0, 0.01], [(R.x0 + R.x1) / 2, R.z1 - 0.04, R.x1 - R.x0, 0.01]]) {
      const w = new THREE.Mesh(G.box, char); w.position.set(x, cy + h * 0.15, z); w.scale.set(sx, h * 0.7, sz); R.char.add(w);
    }
    R.charMat = char; hide(R.char);
  }

  /* lightning: a jagged bolt of thin bright segments, made fresh for each strike */
  F.bolt = new THREE.Group(); F.boltMat = new THREE.MeshBasicMaterial({ color: 0xf4f0ff, fog: false });
  for (let i = 0; i < 22; i++) { const s = new THREE.Mesh(G.box, F.boltMat); F.bolt.add(s); }
  game.scene.add(hide(F.bolt));

  /* the gas: a ball of fire that swells to fill the room */
  F.ball = new THREE.Mesh(G.lowSphere, new THREE.MeshBasicMaterial({ color: 0xff7a2a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  game.scene.add(hide(F.ball)); F.ballT = -1;

  /* burst pipes: a stream of water from each leak to the floor */
  for (const L of D.leaks || []) {
    L.stream = new THREE.Mesh(G.cyl, BM.M('water')); L.stream.position.set(L.x, (L.top + L.room.y0) / 2, L.z); L.stream.scale.set(0.05, L.top - L.room.y0, 0.05);
    B.root.add(hide(L.stream));
  }

  /* the gale: branches torn off, tumbling over the grass; a chimney stack coming apart */
  F.branches = [];
  for (let i = 0; i < 6; i++) { const g = new THREE.Group(); const b = new THREE.Mesh(G.post, BM.M('bark')); b.scale.set(0.1, 1.6 + rnd(), 0.1); b.rotation.z = Math.PI / 2; g.add(b); for (let k = 0; k < 3; k++) { const t = new THREE.Mesh(G.post, BM.M('deadTwig')); t.scale.set(0.03, 0.6, 0.03); t.position.set((k - 1) * 0.5, 0.2, 0); t.rotation.z = 0.6 * (k - 1); g.add(t); } const l = new THREE.Mesh(G.lowSphere, BM.M('leaves')); l.scale.set(0.8, 0.5, 0.7); l.position.x = 0.7; g.add(l); game.scene.add(hide(g)); F.branches.push({ g, on: false }); }
  F.bricks = [];
  for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(G.box, BM.M('brick')); m.scale.set(0.32, 0.16, 0.22); game.scene.add(hide(m)); F.bricks.push({ m, on: false }); }

  /* hooks into the disasters */
  if (BM.strikeTower) { const s0 = BM.strikeTower; BM.strikeTower = function (g) { const r = s0.apply(this, arguments); bolt(g, 0, 25.5, 9.4); BM.fxEmit(g, 'glow', 0, 25, 9.4, 260, { color: 0xffe0a0, speed: 9, vy: 2, gravity: 9, life: 2.4, spread: 1 }); g.camShake = 0.18; g.fxm.shakeT = 1.2; return r; }; }
  BM.onWhoomph = function (g, R) {
    const F = g.fxm; F.ball.position.set((R.x0 + R.x1) / 2, R.y0 + 1.3, (R.z0 + R.z1) / 2); F.ballR = Math.max(R.x1 - R.x0, R.z1 - R.z0) * 0.6; F.ballT = 0; F.ball.visible = true;
    BM.fxEmit(g, 'glow', F.ball.position.x, F.ball.position.y, F.ball.position.z, 400, { color: 0xff8a30, speed: 10, gravity: 3, life: 1.4, spread: 2 });
    BM.fxFlash(g, 0.85, 0xffb060); g.camShake = 0.22; F.shakeT = 1.0;
    // the blast takes the windows out of the room
    const ws = (g.houseWindows ? g.houseWindows() : []).filter(w => w.x > R.x0 - 0.5 && w.x < R.x1 + 0.5 && w.z > R.z0 - 0.5 && w.z < R.z1 + 0.5 && w.y > R.y0 && w.y < R.y1);
    for (const w of ws) { w.open = true; if (g.openWindows.indexOf(w) < 0) g.openWindows.push(w); }
    if (ws.length) for (let i = 0; i < 10; i++) g.audio.tone && g.audio.tone('sine', 2600 + Math.random() * 3000, 1800 + Math.random() * 2000, 0.06, 0.001, 0.45, 0.04 * i);
  };
  BM.onCeilingDown = function (g, L) {
    BM.fxEmit(g, 'dust', L.x, L.top - 0.3, L.z, 220, { color: 0xc8c0b0, speed: 2.2, vy: -1, gravity: 1.2, drag: 1.5, life: 3.5, spread: 1.4 });
    BM.fxEmit(g, 'dust', L.x, L.room.y0 + 0.2, L.z, 120, { color: 0x8a9aa0, speed: 3, vy: 1.5, gravity: 6, life: 1.2, spread: 0.8 });   // the water it brings down
    g.camShake = Math.max(g.camShake || 0, Math.hypot(g.player.x - L.x, g.player.z - L.z) < 8 ? 0.1 : 0); g.fxm.shakeT = 0.6;
  };
};

/* the bolt, jagged, from high in the cloud down onto (x, y, z) */
function bolt(game, x, y, z) {
  const F = game.fxm, segs = F.bolt.children;
  let px = x + (Math.random() - 0.5) * 30, py = y + 110, pz = z + (Math.random() - 0.5) * 30;
  for (let i = 0; i < segs.length; i++) {
    const u = (i + 1) / segs.length, nx = (i === segs.length - 1) ? x : x + (px - x) * 0.5 * (1 - u) + (Math.random() - 0.5) * 6 * (1 - u), ny = y + 110 * (1 - u), nz = (i === segs.length - 1) ? z : z + (pz - z) * 0.5 * (1 - u) + (Math.random() - 0.5) * 6 * (1 - u);
    const s = segs[i], dx = nx - px, dy = ny - py, dz = nz - pz, len = Math.hypot(dx, dy, dz);
    s.position.set((px + nx) / 2, (py + ny) / 2, (pz + nz) / 2); s.scale.set(0.6 * (1 - u * 0.4), len, 0.6 * (1 - u * 0.4));
    s.lookAt(nx, ny, nz); s.rotateX(Math.PI / 2);
    px = nx; py = ny; pz = nz;
  }
  F.bolt.visible = true; F.boltT = 0;
  BM.fxFlash(game, 0.45, 0xf4f2ff);
}
BM.fxBolt = bolt;

/* ------------------------------------------------------------- update */
BM.updateFxMax = function (game, dt) {
  const F = game.fxm; if (!F) return;
  const p = game.player, t = game.time, A = game.audio, D = game.dis;
  stepPool(F.glow, dt); stepPool(F.dust, dt);
  if (F.flashEl) { F.flashEl.style.opacity = Math.max(0, F.flashV).toFixed(2); }
  F.flashV = Math.max(0, F.flashV - dt / 1.2);
  if (F.shakeT > 0) { F.shakeT -= dt; game.camShake = Math.max(0, (game.camShake || 0) - dt * 0.15); if (F.shakeT <= 0) game.camShake = 0; }
  if (F.bolt.visible) { F.boltT += dt; F.bolt.visible = F.boltT < 0.45 && (Math.floor(F.boltT * 22) % 3 !== 1); if (F.boltT > 0.45) F.bolt.visible = false; }
  if (F.ballT >= 0) { F.ballT += dt; const u = F.ballT / 0.8; F.ball.scale.setScalar(Math.max(0.1, F.ballR * 2 * Math.min(1, u * 1.6))); F.ball.material.opacity = Math.max(0, 0.9 * (1 - u)); F.ball.matrixAutoUpdate = true; if (u >= 1) { F.ballT = -1; F.ball.visible = false; } }
  if (!D || game.world === 'modern') return;

  /* ---- the fire ---- */
  let roarV = 0;
  for (const R of D.rooms) {
    const lit = R.burn > 0.01, d = Math.hypot((R.x0 + R.x1) / 2 - p.x, (R.y0 + 1) - p.y, (R.z0 + R.z1) / 2 - p.z);
    for (let i = 0; i < R.wallFlames.length; i++) {
      const f = R.wallFlames[i], on = lit && R.burn > 0.25 && i < Math.floor(R.burn * 9);
      f.visible = on; if (!on) continue;
      const h = f.userData.h * (1 + R.burn * 2.4) * (0.85 + 0.2 * Math.sin(t * 7 + i * 1.7));
      f.scale.set(h * 0.45, h * 1.6, h * 0.45); f.position.y = R.y0 + h * 0.8; f.matrixAutoUpdate = true;
    }
    if (R.scorched) { R.char.visible = true; R.charMat.opacity = Math.min(0.8, R.charMat.opacity + dt * 0.06); }
    if (!lit) continue;
    roarV = Math.max(roarV, Math.max(0, 1 - d / 24) * R.burn);
    if (d < 45 && Math.random() < dt * 30 * R.burn) {   // sparks and embers whirling up; smoke boiling off
      const x = R.x0 + 0.5 + Math.random() * (R.x1 - R.x0 - 1), z = R.z0 + 0.5 + Math.random() * (R.z1 - R.z0 - 1);
      BM.fxEmit(game, 'glow', x, R.y0 + 0.3, z, 6, { color: Math.random() < 0.5 ? 0xffb040 : 0xff6a20, speed: 1.2, vy: 2.4, gravity: -0.3, drag: 0.6, life: 2.2, spread: 0.6 });
      if (Math.random() < 0.5) BM.fxEmit(game, 'dust', x, R.y0 + 1.2, z, 3, { color: 0x2a2622, speed: 0.6, vy: 1.4, drag: 0.4, life: 3.5, spread: 0.8 });
    }
    // the heat cracks the windows in a well-alight room
    if (R.burn > 0.8 && !R.windowsGone) { R.windowsGone = true; const ws = (game.houseWindows ? game.houseWindows() : []).filter(w => w.x > R.x0 - 0.5 && w.x < R.x1 + 0.5 && w.z > R.z0 - 0.5 && w.z < R.z1 + 0.5 && w.y > R.y0 && w.y < R.y1);
      if (ws.length) { for (const w of ws) { w.open = true; if (game.openWindows.indexOf(w) < 0) game.openWindows.push(w); } if (d < 30) { for (let i = 0; i < 6; i++) A.tone && A.tone('sine', 2200 + Math.random() * 3000, 1600 + Math.random() * 1500, 0.05, 0.001, 0.4, i * 0.07); if (d < 14) game.ui.say('With a sharp crack the windows in the ' + R.name + ' burst in the heat, and the fire roars up as the air gets to it.', 5); } } }
  }
  if (roarV > 0.02 && A.ctx && Math.random() < dt * 2.5) { const v = roarV * (0.4 + 0.6 * (A.exposure === undefined ? 1 : Math.max(0.4, A.exposure))); A.burst(A.brown, 'lowpass', 140, 1, 0.55 * v, 0.2, 1.2); if (Math.random() < 0.5) A.burst(A.white, 'highpass', 2600, 1, 0.1 * v, 0.002, 0.05); }

  /* ---- gas: a faint shimmer low over the floor of a room full of it ---- */
  for (const R of D.rooms) if (R.gas > 0.05 && Math.hypot((R.x0 + R.x1) / 2 - p.x, (R.z0 + R.z1) / 2 - p.z) < 14 && Math.random() < dt * 10 * R.gas) BM.fxEmit(game, 'dust', R.x0 + Math.random() * (R.x1 - R.x0), R.y0 + 0.2 + Math.random() * 0.4, R.z0 + Math.random() * (R.z1 - R.z0), 1, { color: 0xb4bc98, speed: 0.15, drag: 0.5, life: 3, spread: 0.3, jitter: 0.05 });

  /* ---- burst pipes: streams and spray ---- */
  const Pp = D.pipes;
  for (const L of D.leaks || []) {
    const run = Pp && Pp.on && !Pp.off && (L.fallen || Pp.t > 25);
    L.stream.visible = !!run; if (!run) continue;
    const w = L.fallen ? 0.22 : 0.05 + Math.min(0.06, Pp.t / 1500); L.stream.scale.set(w, L.top - L.room.y0, w); L.stream.matrixAutoUpdate = true;
    if (L.drops) L.drops.forEach(dr => dr.visible = false);
    if (Math.hypot(L.x - p.x, L.z - p.z) < 18 && Math.random() < dt * 25) BM.fxEmit(game, 'dust', L.x, L.room.y0 + (L.bucket ? 0.32 : 0.05), L.z, 2, { color: 0x9aaab0, speed: 1.6, vy: 1.2, gravity: 7, life: 0.6, spread: 0.15, jitter: 0.08 });
    L.puddle = Math.min(1.6, L.puddle + (L.bucket ? 0 : dt / 160));   // and the water spreading further across the floor
    if (L.pool) { L.pool.scale.set(0.2 + L.puddle * 2.2, 0.008, 0.2 + L.puddle * 2.0); L.pool.matrixAutoUpdate = true; }
  }

  /* ---- the gale ---- */
  const Ga = D.gale;
  BM.windAmp.value += ((Ga && Ga.on ? 3.4 : 1) - BM.windAmp.value) * Math.min(1, dt * 0.5);
  if (Ga && Ga.on) {
    const out = A.exposure === undefined ? 1 : A.exposure;
    // leaves and twigs streaming past outside
    if (out > 0.3 && Math.random() < dt * 40) { const a = 0.6; BM.fxEmit(game, 'dust', p.x - 14 + Math.random() * 6, p.y + 0.3 + Math.random() * 5, p.z - 10 + Math.random() * 20, 1, { color: Math.random() < 0.5 ? 0x3a4a22 : 0x5a4020, vx: 12 * Math.cos(a), vz: 12 * Math.sin(a) * 0.3, vy: 0.5, speed: 2, gravity: 1, life: 2.2, spread: 0.5 }); }
    // a branch torn off and bowling across the grass now and then
    if (Math.random() < dt * 0.12) { const b = F.branches.find(b => !b.on); if (b) { b.on = true; b.t = 0; b.x = p.x - 25 + Math.random() * 10; b.z = p.z - 15 + Math.random() * 30; b.g.position.set(b.x, 0.4, b.z); b.g.visible = true; } }
    // a chimney stack comes apart, brick by brick
    if (Ga.t > 18 && !F.stackDone) { F.stackDone = true; F.bricks.forEach((br, i) => { br.on = true; br.landed = false; br.m.position.set(15.5 + (Math.random() - 0.5) * 1.2, 19 + i * 0.3, 6 + (Math.random() - 0.5) * 1); br.v = [-(2 + Math.random() * 3), 1 + Math.random() * 2, (Math.random() - 0.2) * 3]; br.m.visible = true; });
      if (Math.hypot(p.x - 15.5, p.z - 6) < 60) game.ui.say('Up on the roof a whole chimney stack sways — and comes apart, bricks tumbling down the slates and over the edge into the garden.', 6); }
  } else if (F.stackDone && !(Ga && Ga.on)) { F.stackDone = false; F.bricks.forEach(br => { br.on = false; br.m.visible = false; }); }
  for (const b of F.branches) { if (!b.on) continue; b.t += dt; b.x += dt * 7; b.g.position.set(b.x, 0.35 + Math.abs(Math.sin(b.t * 5)) * 0.6, b.z); b.g.rotation.z -= dt * 6; b.g.rotation.y = b.t * 0.7; b.g.traverse(o => { o.matrixAutoUpdate = true; }); if (b.t > 6) { b.on = false; b.g.visible = false; } }
  for (const br of F.bricks) { if (!br.on || br.landed) continue; br.v[1] -= 18 * dt; br.m.position.x += br.v[0] * dt; br.m.position.y += br.v[1] * dt; br.m.position.z += br.v[2] * dt; br.m.rotation.x += dt * 5; br.m.matrixAutoUpdate = true;
    if (br.m.position.y < 0.1) { br.landed = true; br.m.position.y = 0.08; if (A.burst) { const d = Math.hypot(p.x - br.m.position.x, p.z - br.m.position.z); const v = Math.max(0, 1 - d / 50); if (v > 0.02) A.burst(A.brown, 'lowpass', 500, 1, 0.5 * v, 0.003, 0.25); } } }
};
})();
