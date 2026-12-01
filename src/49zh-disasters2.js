/* ==========================================================================
   BLACKTHORN MANOR — MORE DISASTERS
   - Rotten floor: a patch of the landing floor, eaten through by fifty years
     of damp and beetle, gives way when you walk on it and drops you — unhurt,
     in a fall of boards and plaster — into the corridor below. (If nobody
     goes up, it goes by itself.)
   - Earth tremor: Britain has a few hundred a year and every so often one is
     big enough to feel. The house shudders for a quarter of a minute: dust
     sifts down, things rattle, the grandfather clock stops, and a crack runs
     up the hall wall.
   - The lake bursts its banks: after rain on rain the water comes up over
     the paths and through the boathouse and creeps across the lawns towards
     the house. Open the sluice at the south end and it drains away; leave it
     and it goes down by itself in time.
   - Grass fire: in a dry summer the long grass west of the house catches and
     a ring of flame goes out across the estate. Paths, gravel and water stop
     it, as they do in real life. Beat it out with the fire beater from the
     stables wall, or call the brigade.
   Each leaves something for Eleanor's story.
   ========================================================================== */
(function () {
'use strict';
const BM = window.BM;
const G = BM.G;

const HOLE = { x: -1.5, z: -6.6, w: 1.1, d: 1.3, y: 4.2 };         // the landing over the back corridor
const CRACK = { x: -4.0, y: 0.6, z: 0.13 };                        // on the hall's back wall, by the corridor arch
const LK = { cx: 50, cz: -33, rx: 10.5, rz: 14, grow: 28, top: 0.85 };   // (at its height it is up against the back of the house)
const SLUICE = { x: 50, y: 0.7, z: -49.6 };
const GRASS = { x: -46, z: 22, max: 30, rate: 0.17, n: 40 };
const BEATER = { x: -47.5, y: 0.9, z: 2.32 };

const STORY = {
  floor: ['Under the boards', 'In the rubble from the landing floor, a small cloth-bound diary that must have been pushed down between the joists. Most of the pages have gone to mould. One has not:\n\n"Tuesday. They have put a bolt on the outside of my door. Father did it himself, badly. If I lie on the floor by the bed I can hear the kitchen. Cook sings when she thinks nobody is listening. I sing back, very quietly, so she won\'t know."', [-0.6, 0.05, -5.6], [0, 1]],
  tremor: ['Behind the cracked plaster', 'Where the tremor has opened the plaster on the hall wall, a strip of the old brick shows behind it — and scratched into one brick, small and deep, as if with a hairpin over a long time:\n\nE. B.   I AM STILL HERE.   1974\n\nThe plaster over it was newer than the rest. Somebody covered it up.', [CRACK.x, 1.3, CRACK.z + 0.02], [0, 1]],
  lake: ['A cushion on the bank', 'The water going down has left the boathouse punt\'s seat cushion on the grass, swollen and green. The stitching along one edge has been unpicked and sewn up again by hand, and inside, wrapped in a plastic bread bag, is a letter:\n\n"To whoever finds the punt. I rowed out to the island every day I was allowed. I am not allowed now. Please go out there for me once and tell the folly that Eleanor says hello."', [48.4, 0.05, -11.4], [0, 1]],
  grass: ['A stone in the burnt grass', 'The fire has burned the long grass back from a small flat stone that nobody would ever have found. Letters cut in it by someone who did not know how to cut letters:\n\nBRAMBLE\nMY PONY\n1962–1973\nGOOD GIRL\n\nAnd under it, very small: E.'],
};

/* ------------------------------------------------------------------ build */
BM.buildDisasters2 = function (B, game) {
  const D = game.dis; if (!D) return;
  const P = B.phys, rnd = BM.mulberry32(1931);
  const dyn = o => { o.traverse(c => { c.userData.dynamic = c.userData.noInstance = true; }); return o; };
  const grp = (zone) => { B.zone = zone; const g = new THREE.Group(); g.visible = false; B.root.add(g); return g; };
  const box = (g, mat, x, y, z, sx, sy, sz, rx, ry, rz) => { const m = new THREE.Mesh(G.box, typeof mat === 'string' ? BM.M(mat) : mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx || 0, ry || 0, rz || 0); g.add(m); return m; };
  const black = new THREE.MeshBasicMaterial({ color: 0x050403 });

  /* --- the rotten floor: the hole from above, the hole from below, the boards and plaster on the corridor floor --- */
  { const F = D.floor = { armed: false, gone: false, t: 0 };
    const g = F.g = grp('mansion'), { x, z, w, d, y } = HOLE;
    box(g, black, x, y + 0.004, z, w, 0.006, d);                     // looking down into it
    box(g, black, x, y - 0.225, z, w - 0.1, 0.006, d - 0.1);         // looking up into it from the corridor
    for (const [ox, oz, a] of [[-w / 2, 0.2, 0.7], [w / 2, -0.25, -0.6], [0.2, d / 2, 0.5], [-0.3, -d / 2, -0.8]]) box(g, 'wood', x + ox * 0.9, y - 0.25, z + oz * 0.9, ox ? 0.1 : 0.5, 0.025, oz && !ox ? 0.1 : 0.5, ox ? 0 : a, 0, ox ? a : 0);   // broken boards hanging into it
    for (let i = 0; i < 5; i++) box(g, 'plaster', x + (rnd() - 0.5) * (w - 0.2), y - 0.45 - rnd() * 0.3, z + (rnd() - 0.5) * (d - 0.2), 0.03, 0.4 + rnd() * 0.4, 0.02, 0.2, 0, 0.3);   // laths and plaster, hanging
    for (let i = 0; i < 9; i++) box(g, i % 3 ? 'plaster' : 'wood', x + (rnd() - 0.5) * 1.6, 0.04 + rnd() * 0.08, z + (rnd() - 0.5) * 1.8, 0.2 + rnd() * 0.6, 0.04, 0.1 + rnd() * 0.3, 0, rnd() * 3, (rnd() - 0.5) * 0.4);   // the heap below
    dyn(g);
    // while it is gone, the floor there is not there: you go through
    const sup0 = P.support.bind(P);
    P.support = function (px, pz, py, step) { if (F.gone && py > HOLE.y - 1.2 && Math.abs(px - HOLE.x) < HOLE.w / 2 && Math.abs(pz - HOLE.z) < HOLE.d / 2) return sup0(px, pz, HOLE.y - 1.2, step); return sup0(px, pz, py, step); };   // (from below the joists: the corridor floor)
  }

  /* --- the tremor's crack in the hall wall --- */
  { const g = D.crack = grp('mansion');
    let cx = CRACK.x, cy = CRACK.y;
    for (let i = 0; i < 9; i++) { const nx = cx + (rnd() - 0.5) * 0.35, ny = cy + 0.25 + rnd() * 0.15, len = Math.hypot(nx - cx, ny - cy); box(g, black, (cx + nx) / 2, (cy + ny) / 2, CRACK.z, 0.012 + rnd() * 0.01, len + 0.01, 0.006, 0, 0, Math.atan2(cx - nx, ny - cy)); cx = nx; cy = ny; }
    box(g, 'brick', CRACK.x + 0.1, 1.35, CRACK.z - 0.005, 0.3, 0.22, 0.004);   // the brick showing through
    dyn(g);
    D.tremor = { on: false, t: 0, dust: [] };
    const dm = BM.M('plaster');
    B.zone = 'mansion';
    for (let i = 0; i < 24; i++) { const m = new THREE.Mesh(G.box, dm); m.scale.set(0.025, 0.025, 0.025); m.visible = false; m.userData.dynamic = m.userData.noInstance = true; B.root.add(m); D.tremor.dust.push({ m, vy: 0 }); }
  }

  /* --- the lake: a sheet of water that spreads out over its banks --- */
  { B.zone = 'exterior';
    const W = D.lake = { on: false, t: 0, level: 0, spread: 0, sluice: false, draining: false };
    const m = W.mesh = new THREE.Mesh(G.cyl, BM.M('water')); m.position.set(LK.cx, 0.04, LK.cz); m.scale.set(LK.rx * 2, 0.02, LK.rz * 2); m.visible = false; m.userData.dynamic = m.userData.noInstance = true; B.root.add(m);
    // the sluice: a little iron gate in a stone frame where the lake's outfall runs off south
    box(B.root, 'gothicStone', SLUICE.x - 0.9, 0.5, SLUICE.z, 0.3, 1.0, 0.6); box(B.root, 'gothicStone', SLUICE.x + 0.9, 0.5, SLUICE.z, 0.3, 1.0, 0.6);
    const gate = W.gate = box(B.root, 'iron', SLUICE.x, 0.45, SLUICE.z, 1.5, 0.9, 0.06); gate.userData.dynamic = gate.userData.noInstance = true;
    box(B.root, 'iron', SLUICE.x, 1.15, SLUICE.z, 0.5, 0.5, 0.04);   // the wheel on the screw
    B.levelName = 'ground';
    B.interactable({ id: 'sluice', kind: 'control', pos: [SLUICE.x, 1.0, SLUICE.z - 0.35], n: [0, -1], approachDist: 0.9, label: () => W.on && !W.sluice ? 'Wind up the sluice gate' : 'The sluice gate', act: g2 => sluice(g2) });
  }

  /* --- the grass fire: a ring of flame round where it started, burnt ground inside it --- */
  { B.zone = 'exterior';
    const F = D.grass = { on: false, r: 0, segs: [], t: 0 };
    const orange = new THREE.MeshBasicMaterial({ color: 0xe8501a, transparent: true, opacity: 0.75, depthWrite: false });
    const core = new THREE.MeshBasicMaterial({ color: 0xffc04a, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false });
    for (let i = 0; i < GRASS.n; i++) {
      const f = new THREE.Mesh(G.cone, orange); f.visible = false; f.userData.dynamic = f.userData.noInstance = true; B.root.add(f);
      const c = new THREE.Mesh(G.cone, core); c.position.y = -0.1; c.scale.set(0.5, 0.6, 0.5); f.add(c);
      F.segs.push({ a: i / GRASS.n * Math.PI * 2, alive: true, f, h: 0.7 + rnd() * 0.6 });
    }
    F.burnt = new THREE.Mesh(G.cyl, new THREE.MeshBasicMaterial({ color: 0x15110d, transparent: true, opacity: 0.88, depthWrite: false })); F.burnt.position.set(GRASS.x, 0.02, GRASS.z); F.burnt.visible = false; F.burnt.userData.dynamic = F.burnt.userData.noInstance = true; B.root.add(F.burnt);
    F.smoke = []; for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(G.lowSphere, new THREE.MeshBasicMaterial({ color: 0x4a4640, transparent: true, opacity: 0.35, depthWrite: false })); s.visible = false; s.userData.dynamic = s.userData.noInstance = true; B.root.add(s); F.smoke.push({ m: s, k: i / 4 }); }
    F.light = B.fixture({ id: 'grass-fire', name: 'Grass fire', circuit: 'fire', kind: 'fire', style: 'none', pos: [GRASS.x, 2, GRASS.z], colour: 0xff6a1c, target: 3, range: 45, on: false, lightType: 'flicker', noFail: true });
    // the stone that only the fire finds
    F.stone = new THREE.Mesh(G.box, BM.M('gothicStone')); F.stone.position.set(GRASS.x + 1.2, 0.06, GRASS.z + 0.6); F.stone.scale.set(0.5, 0.12, 0.35); F.stone.visible = false; F.stone.userData.dynamic = F.stone.userData.noInstance = true; B.root.add(F.stone);
    // the fire beater: a birch broom on a long handle, on hooks on the stables wall
    const bg = D.beater = new THREE.Group(); bg.position.set(BEATER.x, BEATER.y, BEATER.z); B.root.add(bg);
    { const h = new THREE.Mesh(G.post, BM.M('wood')); h.scale.set(0.04, 1.7, 0.04); h.rotation.z = 0.12; bg.add(h); const br = new THREE.Mesh(G.cone, BM.M('deadTwig')); br.scale.set(0.3, 0.5, 0.12); br.position.set(-0.08, -0.95, 0); br.rotation.z = Math.PI + 0.12; bg.add(br); }
    dyn(bg);
    B.interactable({ id: 'fire-beater', kind: 'control', pos: [BEATER.x, 1.1, BEATER.z + 0.1], n: [0, 1], label: () => D.heldBeater ? 'Hang the fire beater back up' : 'Take the fire beater', act: g2 => beater(g2) });
  }

  /* --- the clues --- */
  const at = { grass: [[GRASS.x + 1.2, 0.08, GRASS.z + 1.0], [0, 1]] };
  for (const k in STORY) {
    const [title, text, pos0, n0] = STORY[k], [pos, n] = pos0 ? [pos0, n0] : at[k];
    B.levelName = 'ground'; B.zone = k === 'lake' || k === 'grass' ? 'exterior' : 'mansion';
    D.story[k] = { found: false };
    const m = new THREE.Mesh(G.box, BM.M('paper')); m.position.set(pos[0], pos[1] + 0.01, pos[2]); m.scale.set(0.22, 0.02, 0.3); m.rotation.y = 0.3; m.visible = false; m.userData.dynamic = m.userData.noInstance = true;
    if (k !== 'tremor' && k !== 'grass') B.root.add(m);
    D.story[k].mesh = m;
    B.readable('story-' + k, title, text, pos, n, { visual: false, enabled: () => D.story[k].found });
  }
  B.zone = 'mansion'; B.levelName = 'ground';

  // the beater beats out the fire in front of you; it chains on to the first module's E
  const interact1 = game.interact;
  game.interact = function () {
    if (D.heldBeater && D.grass.on) { const p = game.player; let hit = 0; for (const s of D.grass.segs) { if (!s.alive) continue; const px = GRASS.x + Math.cos(s.a) * D.grass.r, pz = GRASS.z + Math.sin(s.a) * D.grass.r; if (Math.hypot(px - p.x, pz - p.z) < 3.2) { s.alive = false; hit++; } }
      if (hit) { game.audio.burst && game.audio.burst(game.audio.brown, 'lowpass', 600, 1, 0.4, 0.005, 0.25); BM.disHelpers.say(game, hit > 1 ? 'You flail at the flames with the birch broom and they go down in a shower of sparks and black smoke.' : 'A few hard blows and that stretch of it is out.', 3); return null; } }
    return interact1.apply(this, arguments);
  };
  // wading through the flood slows you down
  if (!BM._floodDrag0) { BM._floodDrag0 = BM.floodDrag; BM.floodDrag = function (g) { const k = BM._floodDrag0(g); const W = g.dis && g.dis.lake; if (W && W.level > 0.12 && inLake(g.player.x, g.player.z, W.spread) && g.player.y < W.level) return k * 0.6; return k; }; }
};

/* --------------------------------------------------------------- helpers */
const inLake = (x, z, spread) => { const dx = (x - LK.cx) / (LK.rx + spread), dz = (z - LK.cz) / (LK.rz + spread); return dx * dx + dz * dz < 1; };
// where the lake's flood water stands, for the lights it gets into (49zm): its surface height there, or nothing
BM.lakeWaterAt = (game, x, z) => { const W = game.dis && game.dis.lake; if (!W || !(W.spread > 0.05) || !W.mesh.visible) return -Infinity; return inLake(x, z, W.spread) ? 0.05 + W.level : -Infinity; };
function sluice(game) {
  const W = game.dis.lake;
  if (!W.on || W.sluice) { BM.disHelpers.say(game, 'A cast-iron sluice gate on a screw, where the lake runs off south through the wall. ' + (W.sluice ? 'It is wound up: the water is pouring away under it.' : 'It is wound down.'), 4); return; }
  W.sluice = true; W.draining = true;
  game.audio.crank && game.audio.crank();
  BM.disHelpers.say(game, 'You heave on the wheel and the screw grinds round; the gate rises a foot, two, and the lake starts to roar away underneath it into the culvert.', 6);
}
function beater(game) {
  const D = game.dis;
  if (D.heldBeater) { D.heldBeater = false; D.beater.visible = true; game.carry = null; BM.disHelpers.say(game, 'Back on its hooks.', 2); return; }
  if (game.carry) { BM.disHelpers.say(game, 'Your hands are full with the ' + game.carry + '.', 3); return; }
  D.heldBeater = true; D.beater.visible = false; game.carry = 'fire beater';
  BM.disHelpers.say(game, 'A fire beater: a bundle of birch twigs on a long handle, kept for exactly this. Get up close to the flames and press E to beat them out.', 5);
}
const reveal = (game, k) => { const S = game.dis.story[k]; if (!S || S.found) return; S.found = true; if (S.mesh.parent) S.mesh.visible = true; };

/* ------------------------------------------------------- the disasters */
const EXTRA = [
  { k: 'floor', name: 'Rotten floor',
    active: g => g.dis.floor.armed || g.dis.floor.gone,
    status: g => g.dis.floor.gone ? 'GIVEN WAY' : g.dis.floor.armed ? 'ROTTEN' : 'READY',
    start: g => { const F = g.dis.floor; F.armed = true; F.t = 0; BM.disHelpers.say(g, 'Somewhere upstairs a board gives a long, soft crack, like a knee. The landing floor over the back corridor has gone rotten — it will not bear anyone for long.', 6); },
    stop: g => { const F = g.dis.floor; F.armed = F.gone = false; F.g.visible = false; BM.disHelpers.say(g, 'New boards on the landing, and the ceiling below patched.', 3); } },
  { k: 'tremor', name: 'Earth tremor',
    active: g => g.dis.tremor.on, status: g => g.dis.tremor.on ? 'SHAKING' : g.dis.tremor.done ? 'OVER' : 'READY',
    start: g => { const T = g.dis.tremor; T.on = true; T.t = 0; T.done = false; const A = g.audio; A.burst && A.burst(A.brown, 'lowpass', 70, 1, 1.0, 0.8, 14); A.burst && A.burst(A.brown, 'lowpass', 160, 1, 0.5, 0.3, 10, 1); },
    stop: g => { const T = g.dis.tremor; T.on = false; g.camShake = 0; } },
  { k: 'lake', name: 'Lake bursts its banks',
    active: g => g.dis.lake.on, status: g => { const W = g.dis.lake; return !W.on ? 'READY' : W.draining ? 'DRAINING' : W.spread > LK.grow - 1 ? 'IN FLOOD' : 'RISING'; },
    start: g => { const W = g.dis.lake; W.on = true; W.t = 0; W.level = 0; W.spread = 0; W.sluice = false; W.draining = false; if (BM.applyNight && g.night !== 'storm' && g.night !== 'rain') BM.applyNight(g, 'rain'); BM.disHelpers.say(g, 'Days of rain have filled the hills, and the lake has had enough: it is coming up over its banks, across the paths and into the boathouse.', 7); },
    stop: g => { const W = g.dis.lake; W.on = false; W.mesh.visible = false; W.level = 0; W.spread = 0; W.gate.position.y = 0.45; } },
  { k: 'grass', name: 'Grass fire',
    active: g => g.dis.grass.on, burning: g => g.dis.grass.on && g.dis.grass.segs.some(s => s.alive),
    status: g => { const F = g.dis.grass; return !F.on ? (F.r > 0 ? 'OUT' : 'READY') : 'BURNING ' + F.segs.filter(s => s.alive).length; },
    start: g => { const F = g.dis.grass; F.on = true; F.r = 0.6; F.t = 0; for (const s of F.segs) s.alive = true; F.burnt.visible = true; F.light.on = true; BM.disHelpers.say(g, 'Weeks without rain, and the long grass west of the house is as dry as paper. A wisp of smoke, a crackle — and then a line of fire running out through it faster than you could walk.', 7); },
    stop: g => { const F = g.dis.grass; F.on = false; for (const s of F.segs) { s.alive = false; s.f.visible = false; } F.light.on = false; F.smoke.forEach(s => s.m.visible = false); },
    douse: (g, dt) => { const F = g.dis.grass; for (const s of F.segs) if (s.alive && Math.random() < dt * 0.25) s.alive = false; } },
];
BM.DIS_EXTRA = (BM.DIS_EXTRA || []).concat(EXTRA);

/* ------------------------------------------------------------- update */
BM.updateDisasters2 = function (game, dt) {
  const D = game.dis; if (!D || !D.floor || game.world === 'modern') return;
  const A = game.audio, p = game.player, t = game.time, say = BM.disHelpers.say;

  /* the rotten floor */
  const F = D.floor;
  if (F.armed && !F.gone) {
    F.t += dt;
    const onIt = Math.abs(p.x - HOLE.x) < HOLE.w / 2 + 0.1 && Math.abs(p.z - HOLE.z) < HOLE.d / 2 + 0.1 && Math.abs(p.y - HOLE.y) < 0.3;
    if (onIt && A.ctx && Math.random() < dt * 3) A.burst(A.brown, 'bandpass', 300, 4, 0.25, 0.01, 0.2);
    if ((onIt && (F.onT = (F.onT || 0) + dt) > 0.6) || F.t > 150) {
      F.gone = true; F.armed = false; F.g.visible = true;
      A.burst && A.burst(A.brown, 'lowpass', 300, 1, 1.0, 0.005, 1.4); A.burst && A.burst(A.white, 'lowpass', 1800, 1, 0.4, 0.01, 1.0);
      if (onIt) { p.grounded = false; p.vy = 0; say(game, 'The boards go out from under you with a crack like a pistol shot and you drop straight through, in a roar of laths and plaster, onto the corridor floor below. You lie there a moment. Nothing broken. You were lucky.', 8); }
      else say(game, 'A splintering crash from the back of the house: the rotten landing floor has given way by itself, down into the corridor.', 6);
      reveal(game, 'floor');
    }
  }

  /* the tremor */
  const T = D.tremor;
  if (T.on) {
    T.t += dt;
    const dur = 15, e = T.t < dur ? Math.sin(Math.PI * T.t / dur) * (0.7 + 0.3 * Math.sin(T.t * 7)) : 0;
    game.camShake = 0.07 * e;
    if (A.ctx && Math.random() < dt * 6 * e) { const f = 1800 + Math.random() * 2600; A.tone && A.tone('sine', f, f * 0.98, 0.03 * e, 0.001, 0.12); }   // china and glass rattling
    if (T.t > 1 && !T.said) { T.said = true; say(game, 'A deep grinding rumble — and the whole house shudders. The chandeliers swing and chink, dust pours from the cornices, the floor moves under your feet: an earth tremor.', 7); }
    // dust sifting down round you indoors
    const inside = BM.shelterAt && BM.shelterAt(p.x, p.y, p.z);
    for (const d of T.dust) {
      if (!d.m.visible && inside && e > 0.2 && Math.random() < dt * 3) { d.m.visible = true; d.m.position.set(p.x + (Math.random() - 0.5) * 5, p.y + 3.6, p.z + (Math.random() - 0.5) * 5); d.vy = 0; }
      if (d.m.visible) { d.vy -= 4 * dt; d.m.position.y += d.vy * dt; d.m.matrixAutoUpdate = true; if (d.m.position.y < p.y) d.m.visible = false; }
    }
    if (T.t > dur) {
      T.on = false; T.done = true; game.camShake = 0;
      if (game.longcase) game.longcase.stopped = true;
      D.crack.visible = true; reveal(game, 'tremor');
      say(game, 'It dies away. In the hall the grandfather clock has stopped dead, and a crack has run up the plaster by the corridor arch.', 6);
    }
  }

  /* the lake */
  const W = D.lake;
  if (W.on) {
    W.t += dt;
    if (!W.draining) { W.spread = Math.min(LK.grow, W.spread + dt * LK.grow / 150); W.level = Math.min(LK.top, W.level + dt * LK.top / 150); if (W.t > 360) { W.draining = true; say(game, 'The rain has stopped, and the flood water is starting to go down by itself.', 5); } }
    else { const k = W.sluice ? 1 / 70 : 1 / 160; W.spread = Math.max(0, W.spread - dt * LK.grow * k); W.level = Math.max(0, W.level - dt * LK.top * k); if (W.sluice) W.gate.position.y = Math.min(1.25, W.gate.position.y + dt * 0.4);
      if (W.spread <= 0) { W.on = false; W.mesh.visible = false; reveal(game, 'lake'); D.story.lake.mesh.visible = true; say(game, 'The lake is back inside its banks, leaving mud and weed over everything — and something washed up by the boathouse.', 6); } }
    W.mesh.visible = W.spread > 0.05;
    W.mesh.scale.set((LK.rx + W.spread) * 2, 0.02 + W.level, (LK.rz + W.spread) * 2); W.mesh.position.y = 0.04 + W.level / 2; W.mesh.matrixAutoUpdate = true; W.gate.matrixAutoUpdate = true;
    if (inLake(p.x, p.z, W.spread) && W.level > 0.12 && !(BM.shelterAt && BM.shelterAt(p.x, p.y, p.z) && p.y > W.level)) { if (W.wadeSaid === undefined || t - W.wadeSaid > 40) { W.wadeSaid = t; say(game, 'Cold brown water over your shoes, then over your ankles. Slow going.', 3); } }
  }

  /* the grass fire */
  const Gf = D.grass;
  if (Gf.on) {
    Gf.t += dt;
    const alive = Gf.segs.filter(s => s.alive);
    if (alive.length) Gf.r = Math.min(GRASS.max, Gf.r + dt * GRASS.rate);
    const P = game.phys;
    for (const s of Gf.segs) {
      const x = GRASS.x + Math.cos(s.a) * Gf.r, z = GRASS.z + Math.sin(s.a) * Gf.r;
      if (s.alive && (Gf.r >= GRASS.max || onBreak(game, x, z))) s.alive = false;   // a path, gravel, water, a wall: a firebreak
      s.f.visible = s.alive;
      if (!s.alive) continue;
      const h = s.h * (0.8 + 0.25 * Math.sin(t * 8 + s.a * 5));
      s.f.position.set(x, h * 0.55, z); s.f.scale.set(h * 0.7, h * 1.3, h * 0.7); s.f.matrixAutoUpdate = true;
      const d = Math.hypot(p.x - x, p.z - z); if (d < 0.9 && d > 0.01 && p.y < 1.5) { P.move(p, (p.x - x) / d * dt * 1.6, (p.z - z) / d * dt * 1.6); if (Gf.hotT === undefined || t - Gf.hotT > 6) { Gf.hotT = t; say(game, 'The heat of it drives you back.', 2); } }
    }
    Gf.burnt.scale.set(Math.max(0.1, Gf.r * 2 - 0.6), 0.01, Math.max(0.1, Gf.r * 2 - 0.6)); Gf.burnt.matrixAutoUpdate = true;
    Gf.light.target = 0.5 + 3 * alive.length / GRASS.n;
    if (Gf.r > 2 && !D.story.grass.found) { D.story.grass.found = true; Gf.stone.visible = true; }
    // smoke rolling up off the front
    for (const s of Gf.smoke) { s.k += dt * 0.08; if (s.k > 1) s.k -= 1; s.m.visible = alive.length > 0; const a = alive[Math.floor(s.k * 997) % Math.max(1, alive.length)];
      if (a) { s.m.position.set(GRASS.x + Math.cos(a.a) * Gf.r, 1 + s.k * 14, GRASS.z + Math.sin(a.a) * Gf.r); const sz = 3 + s.k * 8; s.m.scale.set(sz, sz * 0.7, sz); s.m.material.opacity = 0.35 * (1 - s.k); s.m.matrixAutoUpdate = true; } }
    if (A.ctx && alive.length && Math.random() < dt * 5) { const a = alive[Math.floor(Math.random() * alive.length)]; const d = Math.hypot(GRASS.x + Math.cos(a.a) * Gf.r - p.x, GRASS.z + Math.sin(a.a) * Gf.r - p.z); const v = Math.max(0, 1 - d / 40) * (A.exposure === undefined ? 1 : 0.3 + 0.7 * A.exposure); if (v > 0.02) A.burst(A.white, 'highpass', 2200, 1, 0.12 * v, 0.002, 0.06); }
    if (!alive.length) { Gf.on = false; Gf.light.on = false; Gf.smoke.forEach(s => s.m.visible = false); say(game, 'The last of the grass fire dies out against the paths and the gravel, leaving a great black scar across the grounds that smokes in the dusk.', 6); }
  }
};
function onBreak(game, x, z) {
  if (Math.abs(x) > 63 || z < -53 || z > 87) return true;                       // the estate wall
  if (BM.shelterAt && BM.shelterAt(x, 0.5, z)) return true;                     // a building
  for (const [cx, cz, r] of [[0, 24, 3.6], [37, 63, 9], [50, -33, 12]]) if (Math.hypot(x - cx, z - cz) < r) return true;   // the fountain, the pond, the lake
  if (x > -46 && x < -24 && z > 53 && z < 71) return true;                       // the pool deck
  const P = game.phys;
  for (const p of P.paths || []) {
    if (p.ring) { if (Math.abs(Math.hypot(x - p.ring.cx, z - p.ring.cz) - p.ring.r) < p.w / 2 + 0.2) return true; continue; }
    if (!p.pts) continue;
    for (let i = 0; i < p.pts.length - 1; i++) { const [ax, az] = p.pts[i], [bx, bz] = p.pts[i + 1], vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz || 1; const tt = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / L2)); if (Math.hypot(x - ax - vx * tt, z - az - vz * tt) < p.w / 2 + 0.2) return true; }
  }
  for (const w of P.walls) if ((w.kind === 'wall' || w.kind === 'hedge') && w.y0 < 0.5 && x > w.x0 - 0.2 && x < w.x1 + 0.2 && z > w.z0 - 0.2 && z < w.z1 + 0.2) return true;
  return false;
}
})();
