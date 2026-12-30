/* ==========================================================================
   BLACKTHORN MANOR — WATER AND POWER
   - The cellar is flooded. The storm has filled it nearly to the top of its
     steps; the gate motor switch is down there. Go down with the torch and
     you stop at the water's edge. The pump switch is on the wall at the top
     of the cellar stairs: with the house supply on, the pumps thump into
     life and the water drains away slowly, until you can walk down. Things
     the water carried are left on the floor as it goes: letters, a doll, a
     chair — and some of them can be read.
   - On the storm night, a while after you have read Eleanor's journal, the
     flood comes up by itself, across the whole estate to the roof (the
     flood engine, 49v-flood.js). The pump switch drains it — you can swim
     down to it — and if you do not, the pumps start on their own float
     switches once it has stood at the top for a minute.
   - Dimmer switches: a brass knob beside the switch in the main rooms (the
     hall, the drawing room, the dining room, the library, the back sitting
     room) turns the lights down and up: full, two-thirds, a third.
   - Rarely, on the storm night, the storm cuts one part of the house: the
     lights there flicker, then go out. Reset that breaker at the pantry
     fuse board.
   ========================================================================== */
(function () {
'use strict';
const BM = window.BM;
const G = BM.G;

const CELLAR = { x0: -18, x1: 18, z0: -12, z1: 2, floor: -3.2, flood: -0.9 };
const PUMP = { x: 3.7, y: 1.35, z: -11.78 };
const DRAIN = 1 / 30;            // m/s: a little over a minute from the top of the steps to the floor
const DIMS = [1, 0.62, 0.3];
const DIMMERS = [['sw-hall-chandelier', [2.42, 1.4, 11.77]], ['sw-drawing', [6.13, 1.4, 10.58]], ['sw-dining', [-6.13, 1.4, 10.58]], ['sw-library', [6.13, 1.4, 1.28]], ['sw-backsitting', [-6.13, 1.4, 3.38]]];

BM.buildWater = function (B, game) {
  const W = game.water = { level: CELLAR.flood, pumping: false, drained: false, stormFloodT: 0, stormFloodDone: false, topT: 0, dims: {}, cut: null, cutPlan: null, thump: 0 };
  const P = B.phys;
  B.zone = 'mansion'; B.levelName = 'cellar';
  /* the water in the cellar: black, still, lapping at the steps */
  const nm = BM.rippleNormals(); nm.repeat.set(9, 3.5);
  const mat = new THREE.MeshPhongMaterial({ color: 0x0b0a07, specular: 0xb8b4a4, shininess: 150, transparent: true, opacity: 0.86, normalMap: nm, normalScale: new THREE.Vector2(0.5, 0.5) });
  const w = W.mesh = B.mesh(G.plane, mat, (CELLAR.x0 + CELLAR.x1) / 2, CELLAR.flood, (CELLAR.z0 + CELLAR.z1) / 2, CELLAR.x1 - CELLAR.x0, CELLAR.z1 - CELLAR.z0, 1);
  w.rotation.x = -Math.PI / 2; w.userData.dynamic = true; w.matrixAutoUpdate = true; w.renderOrder = 2;
  W.nm = nm;
  // the water's edge on the steps: you can go no further while it is up
  W.edge = P.addWall(-2.5, 1.95, -11.8, -10.0, CELLAR.floor - 0.2, CELLAR.flood + 0.3, { kind: 'wall', tag: 'flood water', occludes: false });
  /* the pump switch: an iron box with a big lever, on the back wall at the top of the steps */
  B.levelName = 'ground';
  B.box('iron', PUMP.x, PUMP.y, PUMP.z + 0.06, 0.32, 0.44, 0.1);
  B.mesh(G.plane, BM.labelMat('SUMP PUMPS', { w: 160, h: 32, size: 18, bg: '#2a2a26', fg: '#d8c890' }), PUMP.x, PUMP.y + 0.3, PUMP.z + 0.015, 0.34, 0.07, 1);
  const lever = new THREE.Group(); lever.position.set(PUMP.x + 0.1, PUMP.y, PUMP.z + 0.13); B.root.add(lever);
  B.box('iron', 0, 0.12, 0, 0.04, 0.26, 0.04, 0, lever); B.box('black', 0, 0.26, 0, 0.07, 0.07, 0.07, 0, lever);
  lever.traverse(o => { o.userData.dynamic = true; o.matrixAutoUpdate = true; }); lever.rotation.x = 0.7;
  W.lever = lever;
  B.interactable({ id: 'cellar-pumps', label: () => W.pumping ? 'Sump pumps: running' : (game.flood && (game.flood.rising || game.flood.depth > -0.5)) ? 'Sump pumps: run them' : W.drained ? 'Sump pumps (the cellar is dry)' : 'Sump pumps: switch on', pos: [PUMP.x - 0.05, PUMP.y, PUMP.z + 0.1], n: [0, 1], act: g => BM.cellarPumps(g) });
  /* what the water leaves behind on the cellar floor: hidden until it has gone */
  B.levelName = 'cellar';
  const left = W.left = new THREE.Group(); B.root.add(left); left.visible = false;
  const y0 = CELLAR.floor;
  // an overturned kitchen chair
  { const c = new THREE.Group(); c.position.set(-2.6, y0 + 0.22, -7.6); c.rotation.set(0, 0.6, Math.PI / 2); left.add(c);
    B.box('wood', 0, 0, 0, 0.44, 0.04, 0.42, 0, c); for (const [x, z] of [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]]) B.box('wood', x, -0.22, z, 0.035, 0.44, 0.035, 0, c); B.box('wood', 0, 0.25, -0.19, 0.42, 0.5, 0.03, 0, c); }
  // a doll face down in the silt: a porcelain head, a sodden dress
  { const d = new THREE.Group(); d.position.set(-4.4, y0 + 0.05, -8.6); d.rotation.y = 0.8; left.add(d);
    B.box('fabricCream', 0, 0, 0, 0.14, 0.06, 0.22, 0, d); B.mesh(G.sphere, 'porcelain', 0, 0.02, -0.15, 0.09, 0.08, 0.09, 0, d); B.box('fabricCream', 0.09, 0, -0.03, 0.12, 0.03, 0.04, 0, d); }
  // letters in a sodden heap, a few spread out
  //  (each on the flags, or on the ones it lies across: they had hung a finger and more above the floor)
  { const laid = [];
    for (let i = 0; i < 9; i++) { const x = -6.2 + Math.sin(i * 2.1) * 0.5, z = -6.4 + Math.cos(i * 1.7) * 0.4; let base = y0 + 0.0006;
      for (const [px, pz, top] of laid) if (Math.hypot(px - x, pz - z) < 0.25) base = Math.max(base, top + 0.0004);
      B.box('paper', x, base + 0.0015, z, 0.2, 0.003, 0.14, i * 0.7, left); laid.push([x, z, base + 0.003]); } }
  B.box('wood', -7.4, y0 + 0.14, -5.6, 0.5, 0.28, 0.36, 0.3, left);   // a drawer, washed out of somewhere
  left.traverse(o => { o.userData.dynamic = true; });
  const after = () => W.drained;
  B.readable('cellar-letters', 'Letters, out of the water', 'A bundle of letters tied with a ribbon, the ink run but most of it still there. All addressed to Eleanor, all from the same hand, a boy called Tom at the farm over the hill. None of them opened.\n\nThe top one: "I waited at the gate on Sunday like you said. Your father\'s man sent me off. Write if you can. I will wait again next Sunday, and the one after that."',
    [-6.2, y0 + 0.02, -6.4], [0, 1], { visual: false, enabled: after });
  B.readable('cellar-doll', 'A doll', 'A porcelain doll in a christening dress, face down in the silt. Under the dress, sewn into the cloth body with big careful stitches, a name tape: ELEANOR MARY BLACKTHORN, 1956. Somebody put it down here on purpose, a long time before the water came.',
    [-4.4, y0 + 0.08, -8.6], [0, 1], { visual: false, enabled: after });
  B.levelName = 'ground'; B.room = null;

  /* the dimmers: a brass knob beside the switch in each of the main rooms */
  for (const [swId, pos] of DIMMERS) {
    const sw = B.interactables.find(i => i.id === swId); if (!sw) continue;
    const n = sw.n, ry = Math.atan2(n.x !== undefined ? n.x : n[0], n.z !== undefined ? n.z : n[1]);
    const nx = n.x !== undefined ? n.x : n[0], nz = n.z !== undefined ? n.z : n[1];
    B.box('brass', pos[0] - nx * 0.01, pos[1], pos[2] - nz * 0.01, 0.08, 0.12, 0.01, ry);
    const knob = B.mesh(G.cyl, 'brass', pos[0] + nx * 0.015, pos[1], pos[2] + nz * 0.015, 0.05, 0.03, 0.05, 0); knob.rotation.set(Math.PI / 2, ry, 0, 'YXZ'); knob.updateMatrix();
    const ids = sw.controls || [], key = swId.replace('sw-', '');
    W.dims[key] = 0;
    B.interactable({ id: 'dim-' + key, label: () => 'Dimmer: ' + Math.round(DIMS[W.dims[key]] * 100) + '% — turn it ' + (W.dims[key] === DIMS.length - 1 ? 'up' : 'down'), pos: [pos[0] + nx * 0.03, pos[1], pos[2] + nz * 0.03], n: [nx, nz], act: g => BM.dim(g, key, ids) });
    W.dims[key + ':ids'] = ids;
  }

  game.drainCellar = () => BM.cellarDrain(game);
  /* the objective and the clue know about the water and the power */
  const base = game.objective; game.objective = () => BM.waterObjective(game, base());
};

BM.cellarFlooded = g => !!(g.water && !g.water.drained);
BM.cellarPumps = function (game) {
  const W = game.water, F = game.flood, A = game.audio;
  if (F && (F.rising || (F.depth > -0.5 && !F.draining))) { W.lever.rotation.x = -0.7; BM.floodDrain(game); return; }
  if (W.drained) { A.click(); game.ui.say('The pumps hum for a moment and stop. The cellar is dry.', 3); return; }
  if (W.pumping) { game.ui.say('The pumps are running. Give the water time.', 3); return; }
  if (!game.grid.live('cellar')) { A.click(); game.ui.say('You pull the lever down. Nothing — the pumps are on the house supply: MAIN, and the CELLAR circuit, at the pantry fuse board.', 6); return; }
  W.pumping = true; W.lever.rotation.x = -0.7;
  A.lever ? A.lever() : A.clunk();
  game.ui.say('You haul the lever down. Somewhere under the water a motor coughs, catches — and the pumps thump into life. Slowly, the water begins to go down.', 7);
};
BM.cellarDrain = function (game) { const W = game.water; if (!W) return; W.level = CELLAR.floor; W.pumping = false; W.drained = true; W.mesh.visible = false; W.edge.enabled = false; W.left.visible = true; W.lever.rotation.x = -0.7; };

BM.dim = function (game, key, ids) {
  const W = game.water, k = W.dims[key] = (W.dims[key] + 1) % DIMS.length;
  for (const id of ids) { const l = game.grid.light(id); if (!l) continue; if (l.dimBase === undefined) l.dimBase = l.target; l.target = l.dimBase * DIMS[k]; }
  game.audio.click();
  game.ui.say(k === 0 ? 'You turn the knob right round: the lights come up full.' : k === 1 ? 'The lights sink to a warm glow.' : 'Down low: just enough to see by.', 3);
};

BM.waterObjective = function (game, base) {
  const W = game.water, F = game.flood; if (!W || game.story.ended) return base;
  if (W.cut) return 'The storm has tripped the ' + W.cut.toUpperCase() + ' circuit. Reset it at the fuse board in the pantry. — ' + base;
  if (F && F.rising && W.stormFlood) return 'The house is flooding! Get above the water — swim if you have to (Space up, C down). The pump switch at the top of the cellar stairs will drain it.';
  if (F && F.draining && W.stormFlood) return 'The pumps are running. The water is going down.';
  if (!W.drained && /cellar/i.test(base) && game.story.journalRead) return W.pumping ? 'The pumps are running: the water in the cellar is going down. Wait for it, then go down to the gate switch by the boiler.' : 'The cellar is flooded nearly to the top of its steps, and the gate switch is down there. The pump switch is on the wall at the top of the cellar stairs.';
  return base;
};
BM.waterHint = function (game) {
  const W = game.water; if (!W) return null;
  if (W.cut) return 'The ' + W.cut.toUpperCase() + ' breaker tripped in the storm: the fuse board is in the pantry, through the kitchen.';
  if (game.flood && game.flood.rising) return 'Pull the pump lever at the top of the cellar stairs (swim down to it), or wait: the pumps start by themselves once the water stops rising.';
  if (!W.drained && game.story.journalRead && !game.gates.escaping) return W.pumping ? 'The pumps are draining the cellar. Wait at the top of the steps.' : 'The cellar is flooded. Pull the SUMP PUMPS lever on the wall at the top of the cellar stairs (the back of the stair hall).';
  return null;
};

BM.updateWater = function (game, dt) {
  const W = game.water; if (!W || game.world === 'modern') return;
  const F = game.flood, A = game.audio, g = game.grid;
  W.nm.offset.x += dt * 0.004; W.nm.offset.y += dt * 0.0025;
  /* the big flood swallows the cellar's own water; when it drains, the cellar is dry */
  if (F && (F.rising || F.draining) && !W.drained) { W.mesh.visible = false; if (F.depth > CELLAR.flood) W.edge.enabled = false; if (F.draining && F.depth <= CELLAR.floor + 0.05) BM.cellarDrain(game); }
  /* the cellar draining */
  if (W.pumping && !W.drained) {
    if (!g.live('cellar')) { W.pumping = false; game.ui.say('The pumps die with the power. The water stops going down.', 4); }
    else {
      W.level -= DRAIN * dt * (W.speed || 1);
      W.mesh.position.y = W.level;
      W.thump += dt; if (W.thump > 0.9 && A.ctx) { W.thump = 0; const p = game.player, v = Math.max(0, 1 - Math.hypot(p.x - 2, p.z + 9) / 25); if (v > 0) { A.tone('sine', 48, 40, 0.18 * v, 0.01, 0.3); A.burst(A.brown, 'lowpass', 300, 1, 0.06 * v, 0.02, 0.5); } }
      if (W.level <= CELLAR.flood - 0.4) W.edge.enabled = false;
      if (W.level <= CELLAR.floor + 0.02) { BM.cellarDrain(game); game.ui.say('The last of the water sucks away down the drains. The cellar floor is black silt, and things the water carried lie where it left them.', 7); }
    }
  }
  /* the storm night: a while after the journal, the flood comes up by itself */
  const storm = (game.night || game.chosenNight || 'storm') === 'storm';
  const live = !game.headless || (game.opts && game.opts.stormEvents);
  if (live && storm && F && !W.stormFloodDone && W.drained && game.story.journalRead && !game.gates.escaping && !game.outro && !F.rising && !F.draining && game.ui.mode !== 'title') {
    W.stormFloodT += dt;
    if (W.stormFloodT > 150) { W.stormFloodDone = true; W.stormFlood = true; BM.floodStart(game); game.ui.say('A roar from under the house. The cellar is filling again — faster than the pumps can take it — and then the water is coming up the steps and under every door, inside and out. This time it does not stop.', 8); }
  }
  if (W.stormFlood && F && F.rising && F.depth >= 11.1) { W.topT += dt; if (W.topT > 60) { BM.floodDrain(game); game.ui.say('Somewhere under all that water the float switches lift, and the pumps start by themselves. The flood begins to go down.', 7); } }
  /* rarely, the storm cuts one part of the house */
  if (live && storm && g.live('main') && !g.tripped && !W.cut && !game.outro && !(F && (F.rising || F.draining))) {
    if (W.cutPlan === null) W.cutPlan = Math.random() < 0.35 ? 240 + Math.random() * 360 : -1;
    if (W.cutPlan > 0) { W.cutT = (W.cutT || 0) + dt; if (W.cutT > W.cutPlan) { W.cutPlan = -1; BM.stormCut(game); } }
  }
  if (W.cutting) {
    W.cutting.t += dt;
    if (W.cutting.t > 2.6) { const c = W.cutting.c; for (const [l, f] of W.cutting.was) l.flicker = f; W.cutting = null; g.setBreaker(c, false); W.cut = c; A.clunk && A.clunk(0.3);
      game.ui.say('— and out. Every light in the ' + ({ ground: 'ground-floor rooms', east: 'east side of the house', west: 'west side of the house', attic: 'attic' })[c] + ' is gone. A breaker has tripped: the fuse board in the pantry.', 7); }
  }
  if (W.cut && g.breakers[W.cut]) { W.cut = null; game.ui.say('The breaker goes back on, and the lights with it.', 3); }
};
/* the storm cuts one circuit: a flicker first, then dark */
BM.stormCut = function (game, which) {
  const W = game.water, g = game.grid;
  const choices = ['ground', 'east', 'west', 'attic'].filter(c => g.breakers[c] && g.lights.some(l => l.circuit === c && l.on && !l.dead));
  const c = which || choices[Math.floor(Math.random() * choices.length)]; if (!c) return;
  const ls = g.lights.filter(l => l.circuit === c && !l.dead);
  W.cutting = { c, t: 0, was: ls.map(l => [l, l.flicker]) };
  for (const l of ls) l.flicker = Math.max(l.flicker, 0.85);
  game.fx.strike && game.fx.strike(false);
  game.ui.say('A crack of thunder right on top of the house, and the lights stutter —', 3);
};

BM.waterSave = g => g.water ? { drained: g.water.drained || g.water.pumping, stormFloodDone: g.water.stormFloodDone, dims: Object.fromEntries(Object.entries(g.water.dims).filter(([k]) => !k.includes(':'))), cut: g.water.cut } : null;
BM.waterLoad = function (g, s) {
  const W = g.water; if (!W || !s) return;
  if (s.drained) BM.cellarDrain(g);
  W.stormFloodDone = s.stormFloodDone; W.cut = s.cut;
  for (const [k, v] of Object.entries(s.dims || {})) { W.dims[k] = (v + DIMS.length - 1) % DIMS.length; if (v) BM.dim(g, k, W.dims[k + ':ids'] || []); }
};
})();
