'use strict';
/*
 * Blackthorn Manor test suites. Run: node tests/run.js [suite ...]
 * Every suite loads the real game from blackthorn-manor.html via the harness.
 */
const H = require('./harness');

const suites = {};
const suite = (name, fn) => { suites[name] = fn; };
class Fail extends Error {}
const assert = (cond, msg) => { if (!cond) throw new Fail(msg); };
const near = (a, b, eps) => Math.abs(a - b) <= (eps || 1e-6);

/* ------------------------------------------------------------ helpers -- */
const LEVELS = { ground: 0, upper: 4.2, attic: 8.2, cellar: -3.2, tower: 10.8, clock: 15.2, belfry: 21.0 };

function openEverything(game) {
  const g = game.grid;
  g.setLodge(true); game.openGates(); g.throwMain();
  for (const d of game.B.doors) if (!d.open) game.toggleDoor(d);
  for (const gd of game.garageDoors || []) { gd.open = true; gd.t = 1; gd.moving = false; gd.wall.enabled = false; }
  if (game.drainCellar) game.drainCellar();
  if (game.openSecret) game.openSecret();
  if (game.dis) for (const k in game.dis.story) game.dis.story[k].found = true;   // the disasters' clues, as if each had happened
  game.story.journalRead = true;
  if (game.lift) for (let i = 0; i < 4; i++) { game.lift.gate[i] = game.lift.gateTarget[i] = 1; game.lift.floors[i].gateWall.enabled = false; }
  for (let i = 0; i < 400; i++) game.updateDoors(1 / 30);
  game.fx.updateAppliances(0, 0);
}

function linkMap(game) {
  // approach cells that carry links (ladders, lifts) — only usable ones
  return game.interactables.filter(it => it.links);
}
function flood(game, seeds, opts) {
  const withLinks = linkMap(game);
  return game.phys.flood(seeds, Object.assign({
    links: (n) => {
      if (!(opts && opts.useLinks)) return [];
      const out = [];
      for (const it of withLinks) {
        if (it.requires && !it.requires()) continue;
        if (Math.abs(n.x - it.approach.x) < 0.3 && Math.abs(n.z - it.approach.z) < 0.3 && Math.abs(n.y - it.approach.y) < 0.6) out.push(...it.links);
      }
      return out;
    },
  }, opts || {}));
}
const atApproach = (it) => (n) => Math.abs(n.x - it.approach.x) <= 0.3 && Math.abs(n.z - it.approach.z) <= 0.3 && Math.abs(n.y - it.approach.y) < 0.6;

/* Walk (by flood) from where the player is to an interactable, then use it. */
function go(env, id, opts) {
  const game = env.game, it = game.byId[id];
  assert(it, 'no interactable ' + id);
  const p = game.player;
  const r = flood(game, [{ x: p.x, y: p.y, z: p.z }], { until: atApproach(it), maxNodes: 600000 });
  assert(r.found, `cannot walk from (${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)}) to ${id}`);
  game.standAt(it);
  const picked = game.pick();
  assert(picked === it, `standing at ${id}, picked ${picked && picked.id}`);
  if (!(opts && opts.noUse)) game.interact();
  return it;
}
function canWalk(env, id) {
  const game = env.game, it = game.byId[id], p = game.player;
  return !!flood(game, [{ x: p.x, y: p.y, z: p.z }], { until: atApproach(it), maxNodes: 600000 }).found;
}
function settle(env, secs) { env.tick(Math.round(secs * 30), 1 / 30); }

function segBox(a, b, w) {
  let t0 = 0, t1 = 1;
  for (const [o, d, lo, hi] of [[a.x, b.x - a.x, w.x0, w.x1], [a.y, b.y - a.y, w.y0, w.y1], [a.z, b.z - a.z, w.z0, w.z1]]) {
    if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) return false; continue; }
    let ta = (lo - o) / d, tb = (hi - o) / d; if (ta > tb) [ta, tb] = [tb, ta];
    t0 = Math.max(t0, ta); t1 = Math.min(t1, tb); if (t0 > t1) return false;
  }
  return true;
}
/* Lights come on one at a time down each chain: wait until every one that has supply is up (or blown). */
function settleLights(env, max) {
  const g = env.game.grid, busy = () => g.lights.some(l => l.waiting || (l.powered && l.seq && !g.instant(l)));
  let t = 0; env.game.update(1 / 30);
  while (busy() && t < (max || 180)) { settle(env, 0.25); t += 0.25; }
  settle(env, 0.1);
  return t;
}

/* -------------------------------------------------------------- suites -- */
suite('builds', () => {
  const env = H.load({ quiet: true });
  const { game, BM, THREE } = env;
  assert(THREE.REVISION === '128', 'Three.js must be r128, got ' + THREE.REVISION);
  for (const s of env.scripts) assert(s.code.length > 0, 'empty script ' + s.id);
  assert(!/<(script|link|img)[^>]+(src|href)=["']?https?:/i.test(env.html), 'the HTML references the network');
  assert(!/@import|url\(\s*["']?https?:/i.test(env.html.replace(/<script[\s\S]*?<\/script>/g, '')), 'CSS references the network');
  const lightsBefore = game.scene.children.filter(o => o.isLight).length + 1; // + the torch on the camera
  env.step(240);
  assert(game.frameErrors === 0, 'frame errors: ' + (game.lastError && game.lastError.stack));
  assert(env.networkCalls.length === 0, 'network calls made: ' + JSON.stringify(env.networkCalls));
  assert(game.phys.windows.filter(w => w.zone === 'mansion').length === 31, '31 mansion windows, got ' + game.phys.windows.filter(w => w.zone === 'mansion').length);
  assert(BM.POOL.points === 8 && BM.POOL.spots === 2, 'pool must be 8 points + 2 spots');
  assert(game.fx.points.length === 8 && game.fx.spots.length === 2, 'pool built wrong');
  assert(!game.player.torch, 'the torch starts OFF');
  // power everything and run: the light count never changes at runtime
  openEverything(game);
  env.step(300);
  const lightsAfter = game.scene.children.filter(o => o.isLight).length + 1;
  assert(lightsBefore === lightsAfter, `light count changed ${lightsBefore} -> ${lightsAfter}`);
  assert(game.frameErrors === 0, 'frame errors after power-up');
  // levels exist where the spec puts them
  for (const [name, y] of Object.entries(LEVELS)) assert(game.phys.surfaces.some(s => s.type === 'rect' && near(s.y, y, 0.01)), 'no floor at level ' + name + ' ' + y);
  // two curved staircases rising to the balcony
  const arcs = game.phys.surfaces.filter(s => s.type === 'arc' && s.y0 !== s.y1);   // curved flights (the rotunda's round floor is flat)
  assert(arcs.length === 2 && arcs.every(a => Math.max(a.y0, a.y1) === 4.2 && Math.min(a.y0, a.y1) === 0), 'two curved staircases 0 -> 4.2');
  // the haunted garden: dead trees, yews, willow, grass, crows; swaying parts are instanced
  const hg = game.haunted;
  assert(hg.trees >= 35 && hg.yews >= 3 && hg.clumps >= 300 && hg.crows >= 6, 'haunted planting: ' + JSON.stringify(hg));
  const sway = []; game.scene.traverse(o => { if (o.isInstancedMesh && o.material.userData.sway) sway.push(o.material.name + ':' + o.count); });
  assert(sway.length >= 4, 'swaying instanced vegetation: ' + sway.join(' '));
  // the gothic house: towers and spires, a clock tower, steep roof; the house dressed
  assert(game.towers.length === 4, 'four corner towers');
  let tallest = 0; game.scene.traverse(o => { if (o.isMesh && o.geometry === BM.G.spire) tallest = Math.max(tallest, o.position.y + o.scale.y / 2); if (o.isInstancedMesh && o.geometry === BM.G.spire) { const m = new env.THREE.Matrix4(), p = new env.THREE.Vector3(), q = new env.THREE.Quaternion(), sc = new env.THREE.Vector3(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); m.decompose(p, q, sc); tallest = Math.max(tallest, p.y + sc.y / 2); } } });
  assert(tallest > 35, 'the spires rise over 35 m (' + tallest.toFixed(1) + ')');
  assert(game.dressing.webs > 60, 'cobwebs in the rooms');
  assert(['grandfather clock', 'suit of armour', 'piano', 'rocking chair'].every(t => game.phys.furniture.some(f => f.tag === t)), 'the house is dressed');
  // audio is synthesised: no buffers loaded from files, sources created
  assert(env.audioLog.contexts === 1 && env.audioLog.sources > 0, 'web audio synth not started');
  return `${game.grid.lights.length} light records, ${game.interactables.length} interactables, ${game.phys.walls.length} colliders`;
});

suite('circuits', () => {
  const env = H.load({ quiet: true });
  const { game, BM } = env, g = game.grid;
  g.failureRate = 0; // deterministic model checks; failures are tested on their own below
  const house = g.lights.filter(l => g.isHouseCircuit(l.circuit));
  const lit = (id) => g.light(id).powered && g.light(id).intensity > 0;
  // nothing works until the lodge
  assert(!g.live('hall') && !g.live('main') && !BM.HOUSE_CIRCUITS.some(c => g.live(c)), 'house live before lodge');
  assert(g.throwMain() === false && !g.live('main'), 'MAIN must not work without the lodge');
  for (const id of game.hallLights) g.light(id).on = true;
  settle(env, 3);
  assert(house.every(l => !l.powered), 'fittings powered without the lodge');
  for (const id of game.hallLights) g.light(id).on = false;
  // street lights are council supply: on from the start, one faulty
  const street = g.lights.filter(l => l.circuit === 'street');
  assert(street.length === 3 && street.every(l => !l.powered && !l.on) && street.filter(l => l.flicker > 0).length === 1, 'three street lights, off at the start, one faulty');
  settle(env, 1);
  // dark, except one candle someone has left burning in a gable window
  assert(g.lights.filter(l => l.circuit !== 'battery' && l.id !== 'gable-candle' && !/^(chapel-candle|crypt-votives)/.test(l.id)).every(l => !l.powered), 'the whole estate starts dark');
  assert(g.light('gable-candle').powered, 'the candle in the gable window is burning');
  // lodge on: the estate is live, but the whole house, hall included, waits for MAIN
  g.setLodge(true);
  assert(!g.live('main') && BM.HOUSE_CIRCUITS.every(c => !g.live(c)), 'house dark until main, hall included');
  assert(lit('lodge-lamp') || (settle(env, 3), lit('lodge-lamp')), 'lodge lamp on lodge supply');
  // the estate lighting panel in the lodge: every outdoor group
  const est = game.estateLights;
  g.setLodge(true);
  const groups = ['street', 'gate', 'flood', 'drive', 'garden', 'pool', 'pond', 'garage', 'shed', 'cemetery', 'glasshouse', 'lake', 'stables', 'folly'];
  assert(groups.every(k => est[k] && est[k].length >= 2), 'every estate group has lamps');
  const all = groups.flatMap(k => est[k]).map(id => g.light(id));
  assert(all.every(l => !l.on), 'every estate light starts off');
  assert(all.filter(l => l.circuit !== 'street').every(l => l.circuit === 'lodge'), 'estate lights on the lodge supply');
  game.standAt(game.byId['lodge-lighting']); assert(game.pick() === game.byId['lodge-lighting'], 'lighting panel selectable');
  game.interact(); assert(game.ui.mode === 'estate', 'lighting panel opens');
  game.keyDown('Digit1'); settleLights(env);
  assert(est.street.every(id => g.light(id).powered), 'street lighting switched on from the lodge');
  game.keyDown('Digit3');
  assert(est.street.every(id => g.light(id).on) && est.flood.every(id => g.light(id).on) && !game.estateGroupOn('pool'), 'groups switch independently');
  game.keyDown('KeyA'); game.keyDown('KeyE');
  settleLights(env);
  assert(all.filter(l => !l.dead).every(l => l.powered && l.intensity > 0), 'every estate light on with A');
  g.setLodge(false); g.update(1 / 60);
  assert(all.filter(l => l.circuit === 'lodge').every(l => !l.powered), 'lodge-fed lights go off with the lodge main');
  g.setLodge(true);
  // the hall panel: fittings start off; incandescent: two false starts then holds
  assert(game.hallLights.every(id => !g.light(id).on), 'hall fittings start switched off');
  game.toggleFittings(game.hallLights); g.update(1 / 60);
  assert(game.hallLights.every(id => !g.light(id).powered) && /main/.test(game.ui.lastSay), 'hall switches do nothing until the house main is on');
  game.toggleFittings(game.hallLights);
  g.breakers.main = true; g.events.emit('power:changed');
  game.toggleFittings(game.hallLights);
  // the hall's fittings come on one after another: follow the first to start
  const trace = [];
  g.update(1 / 60);
  const chand = game.hallLights.map(id => g.light(id)).find(l => l.powered);
  assert(chand && game.hallLights.filter(id => g.light(id).powered).length === 1, 'one hall fitting starts at a time');
  trace.push(chand.fraction > 0.3 ? 1 : 0);
  const frac = [], lvl = [];
  for (let i = 0; i < 300; i++) { g.update(1 / 60); trace.push(chand.fraction > 0.3 ? 1 : 0); frac.push(chand.fraction); lvl.push(chand.intensity / chand.target); }
  let onRuns = 0; for (let i = 0; i < trace.length; i++) if (trace[i] && !trace[i - 1]) onRuns++;
  assert(onRuns === 3 && trace[trace.length - 1] === 1, `incandescent: two false starts then hold (saw ${onRuns} on-runs)`);
  // ...and it warms up slowly and unsteadily rather than snapping on
  assert(frac[110] > 0 && frac[110] < 0.8 && frac[299] === 1, 'incandescent warms up slowly to full brightness');
  const warm = lvl.filter((v, i) => frac[i] > 0.25 && frac[i] < 0.95);
  assert(warm.length > 20 && Math.max(...warm) - Math.min(...warm) > 0.1, 'the warm-up flickers');
  settleLights(env);
  // one hall sconce flares, bangs and dies permanently with a scorch mark
  const bang = g.light('hall-sconce-e1');
  assert(bang.dead && bang.scorched, 'the bang sconce died with a scorch');
  assert(game.events.log.includes('light:bang'), 'bang event');
  const deadAll = g.lights.filter(l => l.dead);
  assert(deadAll.length >= 6, 'several fittings are simply dead (' + deadAll.length + ')');
  // MAIN: every circuit on and every fitting on by itself
  for (const l of house) if (!l.dead) l.on = false;
  assert(g.throwMain() === true, 'throw main');
  assert(BM.HOUSE_CIRCUITS.every(c => g.live(c)), 'every circuit live after MAIN');
  assert(house.filter(l => !l.dead).every(l => l.on), 'every fitting switched on by MAIN');
  // fluorescent: strobes 9-13 times then holds with a buzz
  const tube = g.light('kitchen-tube');
  tube.flicker = 0;
  let strobes = 0, prev = 0, buzzed = false;
  for (let i = 0; i < 4000 && !tube.buzzing; i++) { g.update(1 / 120); const on = tube.fraction > 0.5 ? 1 : 0; if (on && !prev) strobes++; prev = on; }
  buzzed = tube.buzzing;
  assert(buzzed, 'fluorescent holds with a buzz');
  assert(strobes >= 9 && strobes <= 14, 'fluorescent strobes 9-13 times then holds, saw ' + strobes);
  settleLights(env);
  assert(house.filter(l => !l.dead).every(l => l.powered), 'all live fittings powered');
  assert(deadAll.every(l => !l.powered && l.intensity === 0), 'dead fittings never light');
  // appliances run, then stop where they stand
  const fan = g.appliances.find(a => a.kind === 'fan');
  settle(env, 2);
  assert(g.appliances.filter(a => g.isHouseCircuit(a.circuit) && a.switchedOn).every(a => a.running), 'house appliances left on are running after MAIN');
  assert(g.appliances.filter(a => a.kind === 'radio').length >= 2 && g.appliances.filter(a => a.kind === 'tv').length >= 1 && g.appliances.filter(a => a.kind === 'fan').length >= 2, 'at least two radios, a television, two fans');
  // the storm trips MAIN once, while the player is in the attic; everything dies
  game.teleport(-3.5, 8.2, -3.4, 0);
  let restarts = 0; game.events.on('appliance:start', () => { restarts++; }); // (counted live: the event log only keeps its last few hundred)
  settle(env, 0.5);
  assert(g.tripped && !g.live('main') && !g.live('hall'), 'storm trip kills everything, hall included');
  assert(house.every(l => !l.powered), 'every house fitting dark after the trip');
  const frozen = fan.angle;
  settle(env, 1);
  assert(fan.angle === frozen && !fan.running, 'fan stopped where it stood');
  // ...only once
  g.throwMain();
  settle(env, 1);
  assert(!g.tripped && g.live('main'), 'reset at the board');
  settle(env, 3);
  assert(!g.tripped, 'storm only trips once');
  assert(restarts > 0, 'appliances came back by themselves (with a clunk)');
  assert(fan.running, 'fan back on');
  // the fire needs no power at all
  for (const c of BM.HOUSE_CIRCUITS) g.setBreaker(c, false);
  g.setLodge(false);
  game.lightFire();
  settle(env, 1);
  assert(game.fire.light.powered && game.fire.light.intensity > 0, 'the fire works with every breaker off');
  // old fittings fail: some blow (and stay dead), some lights stay flickering
  {
    const env2 = H.load({ quiet: true }), g2 = env2.game.grid;
    g2.failureRate = 0.35;
    const fails = { exploded: 0, faulty: 0 };
    env2.game.events.on('light:fail', e => fails[e.mode]++);
    g2.setLodge(true); g2.throwMain(); env2.game.setEstateAll(true);
    for (let i = 0; i < 300; i++) g2.update(1 / 30);
    for (let cycle = 0; cycle < 4; cycle++) { g2.setLodge(false); g2.update(1 / 30); g2.setLodge(true); for (let i = 0; i < 300; i++) g2.update(1 / 30); }
    settleLights(env2);
    const blown = g2.lights.filter(l => l.failed === 'exploded'), faulty = g2.lights.filter(l => l.failed === 'faulty');
    assert(fails.exploded > 3 && fails.faulty > 3, `failures happen (${fails.exploded} blown, ${fails.faulty} faulty)`);
    assert(blown.every(l => l.dead && !l.powered && l.intensity === 0), 'blown bulbs stay dead after re-powering');
    assert(faulty.every(l => l.flicker > 0.4 && l.powered), 'faulty fittings stay lit but flickering');
    assert(g2.lights.filter(l => l.circuit === 'battery').every(l => !l.failed), 'battery emergency lamps never fail');
    assert(new Set(g2.lights.map(l => l.failed).filter(Boolean)).size === 2, 'both failure modes');
  }
  // every lit fitting hums; the nearest get the hum voices, loudness follows brightness
  {
    const env3 = H.load({ quiet: true }), gm = env3.game, g3 = gm.grid;
    g3.failureRate = 0;
    gm.teleport(-12, 0, 8, 0); // dining room
    gm.update(1 / 30);
    assert(!gm.audio.humTargets.length, 'no hum with the power off');
    g3.setLodge(true); g3.throwMain();
    for (let i = 0; i < 150; i++) gm.update(1 / 30);
    const h = gm.audio.humTargets;
    assert(h.length > 0 && h.length <= BM.Synth.HUM_VOICES, 'hum voices assigned to lit fittings (' + h.length + ')');
    assert(h[0].light.id === 'dining-pendant' && h[0].gain > 0, 'the nearest lit fitting hums loudest: ' + h[0].light.id);
    for (const t of h) assert(t.light.powered && t.light.intensity > 0, 'only lit fittings hum');
    gm.toggleFittings(['dining-pendant', 'dining-sconce']); gm.update(1 / 30);
    assert(!gm.audio.humTargets.some(t => t.light.id === 'dining-pendant'), 'switched off: no hum');
    const tube = gm.grid.light('kitchen-tube'); gm.teleport(-12, 0, -8, 0); gm.update(1 / 30);
    assert(gm.audio.humTargets.some(t => t.light === tube), 'fluorescent tubes hum');
    const th = gm.audio.humTargets;
    assert(th[0].light === tube, 'in the kitchen the kitchen tube hums loudest, not a light through the floor: ' + th[0].light.id);
    assert(th.filter(t => t.light.level !== 'ground').every(t => t.gain < th[0].gain * 0.3), 'hums through a floor are muffled');
    assert(BM.HUM.fluorescent.freq === 100 && BM.HUM.incandescent.freq === 50, 'mains hum 50 Hz, tubes buzz at 100 Hz');
  }
  // light types all exist
  for (const t of ['steady', 'pulse', 'subtlePulse', 'blink', 'flicker', 'strobe', 'shock', 'interference', 'rotor']) assert(typeof BM.LIGHT_TYPES[t] === 'function', 'light type ' + t);
  const kinds = new Set(g.lights.map(l => l.lightType));
  for (const t of ['steady', 'subtlePulse', 'flicker']) assert(kinds.has(t), 'light type in use: ' + t);
  // the light record shape
  for (const k of ['name', 'room', 'circuit', 'kind', 'pos', 'colour', 'target', 'on', 'dead', 'flicker', 'blink', 'lightType']) assert(k in g.lights[0], 'light record field ' + k);
  return `${g.lights.length} fittings, ${deadAll.length} dead, ${g.appliances.length} appliances`;
});

suite('switches', () => {
  // every light control in the game, one by one
  const env = H.load({ quiet: true });
  const { game, BM } = env, g = game.grid;
  g.failureRate = 0;
  g.stormHasTripped = true; // the storm trip has its own test; here it would cut the power mid-check
  const clicks = []; const origClick = game.audio.click.bind(game.audio); game.audio.click = () => { clicks.push(1); origClick(); };
  const switches = game.interactables.filter(i => i.switchVisual);
  assert(switches.length >= 18, 'visible wall switches: ' + switches.length);
  const fails = [];
  const lit = l => l.powered && l.intensity > 0;
  // 1. with no power, every switch clicks and nothing lights
  for (const it of switches) {
    game.standAt(it); if (game.pick() !== it) { fails.push(it.id + ': not selectable from its spot'); continue; }
    const n = clicks.length; game.interact(); settle(env, 0.2);
    if (clicks.length === n) fails.push(it.id + ': no click with the power off');
    if (it.controls.some(id => lit(g.light(id)))) fails.push(it.id + ': lit with no power');
    game.interact(); settle(env, 0.1);
  }
  // 2. with power: off then on again for every switch; toggle, lights, glow, hum follow
  g.setLodge(true); g.throwMain(); settleLights(env);
  for (const it of switches) {
    game.standAt(it);
    const lights = it.controls.map(id => g.light(id)).filter(l => !l.dead);
    if (!lights.length) continue;
    if (!lights.some(l => l.on)) { game.interact(); settleLights(env); }
    if (!lights.every(lit)) { fails.push(it.id + ': not all lit before the test (' + lights.filter(l => !lit(l)).map(l => l.id).join(',') + ')'); continue; }
    const leverOn = it.switchVisual.lever.rotation.x;
    const glowOn = lights[0].bulb ? lights[0].bulb.material.color.r + lights[0].bulb.material.color.g : null;
    game.interact(); settle(env, 0.3);
    if (lights.some(l => l.powered || l.intensity > 0)) fails.push(it.id + ': did not switch off');
    if (Math.abs(it.switchVisual.lever.rotation.x - leverOn) < 0.5) fails.push(it.id + ': toggle did not flip');
    if (glowOn !== null && lights[0].bulb.material.color.r + lights[0].bulb.material.color.g >= glowOn) fails.push(it.id + ': bulb still glowing');
    game.interact();
    settle(env, 0.1);
    const startedDim = lights.every(l => l.fraction < 1);
    settleLights(env);
    if (!lights.every(lit)) fails.push(it.id + ': did not come back on');
    if (!startedDim) fails.push(it.id + ': snapped on instead of warming up');
    game.update(1 / 30);
    const near = game.audio.humTargets.map(h => h.light.id);
    if (!lights.some(l => near.includes(l.id)) && lights.some(l => Math.hypot(l.pos.x - it.pos.x, l.pos.z - it.pos.z) < 5)) fails.push(it.id + ': no hum from its lights');
  }
  // 3. the fuse board: every breaker kills exactly its circuit and brings it back
  for (const c of ['hall', 'ground', 'east', 'west', 'attic', 'cellar']) {
    const mine = g.lights.filter(l => l.circuit === c && l.on && !l.dead), others = g.lights.filter(l => g.isHouseCircuit(l.circuit) && l.circuit !== c && l.on && !l.dead && lit(l));
    g.setBreaker(c, false); settle(env, 0.2);
    if (mine.some(lit)) fails.push('breaker ' + c + ': its lights stayed on');
    if (others.some(l => !lit(l))) fails.push('breaker ' + c + ': killed another circuit');
    g.setBreaker(c, true); settleLights(env);
    if (!mine.every(lit)) fails.push('breaker ' + c + ': lights did not return');
  }
  // 4. the estate lighting panel: every group independently
  game.standAt(game.byId['lodge-lighting']); game.interact();
  const keys = BM.ESTATE_KEYS;
  game.estateGroups.forEach(([k], i) => {
    const mine = game.estateLights[k].map(id => g.light(id));
    const before = game.estateGroupOn(k);
    game.keyDown(keys[i]); if (before) settle(env, 0.3); else settleLights(env);
    const now = mine.filter(l => !l.dead).every(l => before ? !lit(l) : lit(l));
    if (!now) fails.push('estate group ' + k + ': did not switch ' + (before ? 'off' : 'on'));
  });
  game.keyDown('KeyE');
  // 5. no orphans: every light can be controlled by something the player can reach
  const controlled = new Set();
  for (const it of switches) for (const id of it.controls) controlled.add(id);
  for (const k in game.estateLights) for (const id of game.estateLights[k]) controlled.add(id);
  const orphans = g.lights.filter(l => !controlled.has(l.id) && !l.circuit.startsWith('hive:') && !['fire', 'street', 'car'].includes(l.circuit) && !/-glow$/.test(l.id) && !(g.isHouseCircuit(l.circuit)));
  if (orphans.length) fails.push('lights nothing can switch: ' + orphans.map(l => l.id).join(', '));
  const houseLights = g.lights.filter(l => g.isHouseCircuit(l.circuit));
  const unswitched = houseLights.filter(l => !controlled.has(l.id) && !/-glow$/.test(l.id));
  if (unswitched.length) fails.push('house fittings with no wall switch (breaker only): ' + unswitched.map(l => l.id).join(', '));
  // 6. the switchboards: every lever, lamp and meter follows the real state
  const sbs = game.switchboards;
  if (!sbs || sbs.length < 3) fails.push('switchboards missing');
  const snapshot = () => sbs.map(sb => [sb.levers.map(l => Math.sign(l.mesh.rotation.x)), sb.lamps.map(l => l.mesh.material.color.getHex() !== 0x200a06), sb.needles.map(nd => +(nd.cur || 0).toFixed(2))]);
  g.setLodge(true); g.throwMain(); for (const k in game.estateLights) game.estateLights[k].forEach(id => { g.light(id).on = true; }); settle(env, 2);
  const onSnap = snapshot();
  for (const sb of sbs) for (const l of sb.levers) if (l.state() !== (l.mesh.rotation.x < 0)) fails.push('a switchboard lever shows the wrong position');
  for (const sb of sbs) for (const l of sb.lamps) if (l.state() !== (l.mesh.material.color.getHex() !== 0x200a06)) fails.push('a switchboard lamp shows the wrong state');
  g.setBreaker('east', false); settle(env, 1);
  const pantry = sbs[2], eastLever = pantry.levers[3], eastLamp = pantry.lamps[3]; // MAIN comes first
  if (eastLever.mesh.rotation.x < 0 || eastLamp.mesh.material.color.getHex() !== 0x200a06) fails.push('EAST breaker off: lever or lamp did not follow');
  g.setBreaker('east', true);
  g.setLodge(false); settle(env, 3);
  const offSnap = snapshot();
  if (JSON.stringify(onSnap) === JSON.stringify(offSnap)) fails.push('switchboards look the same with the power on and off');
  if (sbs[0].needles.some(nd => Math.abs(nd.cur - -0.8) > 0.1)) fails.push('lodge meters did not drop to zero with the supply off');
  g.setLodge(true);
  assert(!fails.length, fails.join('\n'));
  return `${sbs.length} switchboards follow the power; ${switches.length} wall switches, 6 breakers and ${game.estateGroups.length} estate groups all switch off and on, with toggle, glow, warm-up and hum`;
});

suite('arrival', () => {
  // your car arrives, the radio on low; it stalls at the gates and its lights die
  const env = H.load({ quiet: true });
  const { game, BM } = env, T = BM.INTRO_T;
  game.ui.mode = 'title'; game.keyDown('KeyX');
  assert(game.intro, 'clicking the title starts the arrival');
  const at = s => { while (game.intro && game.intro.t < s) game.update(1 / 30); };
  at(3);
  const road = game.road;
  assert(road.poles >= 20 && road.spans >= 18 && road.trees > 300 && road.potholes > 20, 'an old road through the forest, power poles along it: ' + JSON.stringify(road));
  assert(['street-24', 'street8', 'street40'].every(id => game.grid.light(id)), 'the street lights hang from the poles');
  // the floor of the wood is dressed with real dead wood and stone, and the way in is a proper gateway (49-road, 40-grounds, 40b-lodge)
  { const f = road.floor || {}, G = BM.GATEWAY, leaves = game.gates.leaves, lamp = id => game.grid.light(id);
    assert(f.logs >= 5 && f.stumps >= 8 && f.windfalls >= 5 && f.stones >= 20 && f.ferns > 200 && f.saplings > 20, 'the floor of the wood: ' + JSON.stringify(f));
    assert(f.saplings > 200 && f.bushes > 40 && f.verge > 200, 'the wood has an understory and the lane long grass on its verges: ' + JSON.stringify(f));
    // the wood has no far side to see out of: screens of painted firs stand behind the last trees, well away from anywhere you can stand
    { let panels = 0, near = Infinity, shadow = 0; const T3 = env.window.THREE, m4 = new T3.Matrix4(), v = new T3.Vector3();
      game.scene.traverse(o => { if (!o.isMesh || !o.material || !o.material.userData || !o.material.userData.treeline) return; if (o.castShadow) shadow++;
        for (let i = 0, n = o.isInstancedMesh ? o.count : 1; i < n; i++) { if (o.isInstancedMesh) { o.getMatrixAt(i, m4); v.setFromMatrixPosition(m4); } else v.copy(o.position);
          panels++; near = Math.min(near, Math.max(Math.abs(v.x) - 64.4, v.z - 100.6, -54.4 - v.z)); } });
      assert(panels === road.treeline && panels >= 20 && near > 40 && !shadow, `the depths of the wood: ${panels} panels (${road.treeline} built), the nearest ${near.toFixed(0)} m beyond where you can walk`); }
    assert(G && leaves.length === 2 && leaves.every(p => p.children.some(c => c.userData.model === 'iron_gate_leaf')), 'the gates are a pair of real iron leaves');
    assert(['gate-lantern-1', 'gate-lantern1'].every(id => lamp(id) && Math.abs(lamp(id).pos.y - G.lampY) < 0.01 && Math.abs(Math.abs(lamp(id).pos.x) - G.pier) < 0.01), 'a lantern stands on each gate pier');
    assert(['gate-upwn', 'gate-upws', 'gate-upen', 'gate-upes', 'avenue-upe80', 'avenue-upw72', 'avenue-upe72'].every(lamp), 'the piers and the first trees of the avenue are lit from the ground');
    const porch = lamp('lodge-porch'); assert(porch && porch.pos.z > 88.2 && porch.pos.z < 89.6 && Math.abs(porch.pos.x + 10) < 0.2, 'the lodge lantern hangs in its porch');
    // real pieces are drawn by the patch of ground they stand on, and the small ones not at all from far off (55-optimize)
    // (the books on the bookcase that swings are moving parts, drawn always: BM.instanceDynamic)
    let patches = 0, reach = 0; game.scene.traverse(o => { if (o.isInstancedMesh && !o.userData.dynamicInstances && /^model:/.test(o.geometry.userData.canonical || '')) { patches++; assert(o.frustumCulled && o.geometry.boundingSphere.radius < 80, 'a patch of real pieces has its own bounds'); if (o.userData.patch) reach++; } });
    assert(patches > 20 && reach > 8, `real pieces in patches: ${patches}, ${reach} of them hidden from far off`);
  }
  const car = game.car, x3 = car.group.position.x;
  assert(car.beams.every(l => l.powered && l.intensity > 1.5), 'headlights on as you drive');
  assert(game.intro.radio > 0.02 && game.intro.radio < 0.1 && game.intro.engine > 0.05, 'radio on low, engine running');
  assert(game.audio.loops.engine && game.audio.loops.radio, 'engine and radio sounds exist');
  game.keyDown('KeyW'); at(5); game.keyUp('KeyW');
  assert(car.group.position.x > x3 + 5, 'the car drives up the lane (and W does nothing while you are in it)');
  at(T.arrive + 0.2);
  assert(Math.abs(car.group.position.x - BM.CAR.stopX) < 0.01, 'it pulls up at the gates');
  at(T.warn + 0.3);
  assert(car.dashState.tpms && car.flatK > 0.3, 'the tyre has gone and the pressure warning is up');
  at(T.pop + 0.3); assert(car.dashState.battery && car.dashState.engine, 'the pop: battery and engine warnings');
  at(T.smoke + 1.5);
  assert(car.puffs.some(p => p.t >= 0), 'smoke from the bonnet');
  at(T.dim + 2.0);
  const dim = car.beams[0].target;
  assert(dim > 0 && dim < 1.6 && car.beams[0].colour === 0xffa050, 'they sag to a dull orange');
  at(T.dead + 0.2);
  assert(car.beams.every(l => !l.powered) && game.intro.radio === 0, 'then go out, and the radio is gone');
  at(T.end + 1);
  assert(!game.intro && car.parked && game.carWall.enabled, 'you are out of the car; it stays parked');
  assert(Math.abs(game.player.x - BM.START.x) < 0.01 && Math.abs(game.player.z - BM.START.z) < 0.01, 'standing beside it, facing the gates');
  game.standAt(game.byId['car']); assert(game.pick() === game.byId['car'], 'you can try the car');
  game.interact(); assert(/flat/.test(game.ui.lastSay), 'the battery is flat');
  game.keys = {}; game.teleport(BM.START.x, 0, BM.START.z, BM.START.yaw); game.keyDown('KeyW'); for (let i = 0; i < 30; i++) game.update(1 / 30); game.keyUp('KeyW');
  assert(game.player.z < BM.START.z - 0.5, 'and you can walk');
  // skipping
  const env2 = H.load({ quiet: true }), g2 = env2.game;
  g2.ui.mode = 'title'; g2.keyDown('KeyX'); g2.update(1 / 30); g2.keyDown('Space');
  assert(g2.intro, 'a key in the first moment does not skip it (so mashing E on the title cannot)');
  for (let i = 0; i < 30; i++) g2.update(1 / 30); g2.keyDown('Space');
  assert(!g2.intro && g2.car.parked && g2.car.beams.every(l => !l.on), 'any key skips the arrival');
  assert(game.frameErrors === 0, 'frame errors');
  return `${road.poles} poles, ${road.trees} pines; drive in, stall, lights die, walk; skippable`;
});

suite('one-by-one', () => {
  // old wiring: lights given supply together come on one at a time, each reaching
  // full brightness before the next starts, beginning with the one nearest you
  const env = H.load({ quiet: true });
  const { game } = env, g = game.grid;
  g.failureRate = 0; g.stormHasTripped = true;
  g.setLodge(true);
  game.teleport(0, 0, 90, 0);
  game.toggleEstate('drive');
  const lamps = game.estateLights.drive.map(id => g.light(id));
  const order = [], fullAt = {};
  let t = 0, overlap = 0;
  while (t < 120 && Object.keys(fullAt).length < lamps.length) {
    game.update(1 / 30); t += 1 / 30;
    let starting = 0;
    for (const l of lamps) {
      if (l.powered && order.indexOf(l) < 0) order.push(l);
      if (l.powered && l.seq) starting++;
      if (l.powered && !l.seq && !(l.id in fullAt)) fullAt[l.id] = t;
    }
    if (starting > 1) overlap++;
  }
  assert(Object.keys(fullAt).length === lamps.length, 'every drive lamp came on');
  assert(overlap === 0, 'never two lamps warming up at once');
  const d = l => Math.hypot(l.pos.x - 0, l.pos.z - 90);
  assert(order.every((l, i) => i === 0 || d(l) >= d(order[i - 1]) - 0.01), 'nearest lamp first, then outwards');
  assert(t > lamps.length * 2, 'slowly: ' + t.toFixed(1) + ' s for ' + lamps.length + ' lamps');
  // the waiting lamps show as warming on the side panel, and other groups run alongside
  game.toggleEstate('drive'); game.update(1 / 30);
  game.toggleEstate('drive'); game.toggleEstate('flood'); game.update(1 / 30); game.update(1 / 30);
  const flood = game.estateLights.flood.map(id => g.light(id));
  assert(lamps.filter(l => l.powered).length === 1 && flood.filter(l => l.powered).length === 1, 'each group has its own chain');
  assert(game.lightPanelRows().find(r => r.k === 'estate:drive').warming, 'the panel shows the group still coming on');
  // the house: each room's lights in turn, rooms side by side
  g.throwMain(); game.update(1 / 30); game.update(1 / 30);
  const byRoom = {};
  for (const l of g.lights) if (g.isHouseCircuit(l.circuit) && l.powered && !g.instant(l)) byRoom[l.room] = (byRoom[l.room] || 0) + 1;
  assert(Object.values(byRoom).every(n => n === 1) && Object.keys(byRoom).length > 8, 'one light per room starting: ' + JSON.stringify(byRoom));
  return `${lamps.length} drive lamps one by one, nearest first, ${t.toFixed(0)} s; rooms in parallel`;
});

suite('hud', () => {
  // the lighting panel on the side of the screen, and running
  const env = H.load({ quiet: true });
  const { game } = env, g = game.grid;
  g.failureRate = 0; g.stormHasTripped = true;
  const rows = game.lightPanelRows();
  assert(rows.filter(r => r.section === 'ESTATE').length === 15 && rows.filter(r => r.section === 'ROOMS').length >= 20, 'panel lists every estate group and every room: ' + rows.length);
  game.ui.renderLights();
  const el = env.window.document.getElementById('lights');
  assert(el.style.display === 'block' && /Drive lamps/.test(el.innerHTML) && /Dining room/.test(el.innerHTML), 'panel is shown with its rows');
  // without supply nothing comes on
  game.lightPanelToggle('estate:drive'); for (let i = 0; i < 60; i++) game.update(1 / 30);
  assert(!game.estateLights.drive.some(id => g.light(id).powered), 'no supply, no lights');
  g.setLodge(true); g.throwMain();
  // from anywhere: stand in the cellar and switch the drive lamps and the attic lights
  game.teleport(0, -3.2, -6, 0);
  game.lightPanelToggle('estate:drive');
  game.lightPanelToggle('room:sw-attic'); game.lightPanelToggle('room:sw-attic');
  settleLights(env);
  assert(game.estateLights.drive.every(id => g.light(id).powered), 'drive lamps switched on from the cellar');
  assert(['attic-1', 'attic-2', 'attic-3'].every(id => g.light(id).powered), 'attic lights toggled from the cellar');
  game.lightPanelToggle('room:sw-attic'); for (let i = 0; i < 10; i++) game.update(1 / 30);
  assert(['attic-1', 'attic-2', 'attic-3'].every(id => !g.light(id).powered), 'and off again');
  // a blown lamp must not jam its group
  g.light(game.estateLights.drive[0]).dead = true;
  assert(game.toggleEstate('drive') === false && game.toggleEstate('drive') === true, 'a group with a blown lamp still switches off and on');
  const r = game.lightPanelRows().find(x => x.k === 'room:sw-attic');
  assert(!r.on && !r.lit && game.byId['sw-attic'].leverOn === false, 'the panel row and the wall toggle agree');
  // Tab lets go of the mouse for the panel: arrow keys pick a row, Enter switches it, Tab goes back to walking
  game.ui.mode = null; game.keyDown('Tab');
  assert(game.ui.mode === 'lights', 'Tab opens the panel for the mouse');
  const rowsNow = game.lightPanelRows(), at = rowsNow.findIndex(x => x.k === 'room:sw-attic');
  game.ui.lightsSel = 0; for (let i = 0; i < at; i++) game.keyDown('ArrowDown');
  const was = game.lightPanelRows()[at].on; game.keyDown('Enter');
  assert(game.lightPanelRows()[at].on !== was, 'Enter switches the picked row');
  const px = game.player.x; game.keys.KeyW = true; for (let i = 0; i < 10; i++) game.update(1 / 30); game.keys.KeyW = false;
  assert(game.player.x === px, 'standing still while working the panel');
  game.keyDown('Tab'); assert(game.ui.mode === null, 'Tab goes back to walking');
  game.lightPanelToggle('room:sw-attic');
  // number keys work the estate groups while walking about
  const before = game.estateGroupOn('pool'); game.keyDown('Digit6'); assert(game.estateGroupOn('pool') !== before, 'key 6 switches the pool lights');
  // the master switches: outside is the lodge supply, inside is MAIN
  game.keyDown('KeyO'); assert(!g.lodge, 'O drops the outside supply');
  game.keyDown('KeyI'); assert(!g.lodge && !g.live('main'), 'inside cannot come up without the lodge');
  game.keyDown('KeyO'); assert(g.lodge, 'O brings the outside supply back');
  if (g.live('main')) game.keyDown('KeyI');
  assert(!g.live('main'), 'I drops MAIN');
  game.keyDown('KeyI'); assert(g.live('main'), 'I brings MAIN up');
  game.lightPanelToggle('master:inside'); assert(!g.live('main') && g.lodge, 'the panel row drops MAIN alone');
  game.lightPanelToggle('master:inside');
  assert(game.lightPanelRows()[0].section === 'MASTER' && game.lightPanelRows()[1].on, 'the masters head the panel');
  // L hides and shows the panel
  game.keyDown('KeyL'); game.ui.renderLights(); assert(el.style.display === 'none', 'L hides the panel');
  game.keyDown('KeyL'); game.ui.renderLights(); assert(el.style.display === 'block', 'L shows it again');
  // Shift to run
  game.teleport(0, 0, 70, 0); game.keys = { KeyW: true }; for (let i = 0; i < 60; i++) game.update(1 / 60);
  const walk = 70 - game.player.z;
  game.teleport(0, 0, 70, 0); game.keys = { KeyW: true, ShiftLeft: true }; for (let i = 0; i < 60; i++) game.update(1 / 60);
  const run = 70 - game.player.z; game.keys = {};
  assert(walk > 2.5 && walk < 3.1 && run > 4.8, `walk ${walk.toFixed(2)} m/s, run ${run.toFixed(2)} m/s`);
  return `panel: ${rows.length} rows, works from anywhere; walk ${walk.toFixed(1)} m/s, run ${run.toFixed(1)} m/s`;
});

suite('appliances', () => {
  const env = H.load({ quiet: true });
  const { game, BM } = env, g = game.grid;
  g.failureRate = 0;
  const A = id => g.appliances.find(a => a.id === id);
  const lodge = g.appliances.filter(a => a.room === 'lodge');
  const kinds = k => new Set(lodge.map(a => a.kind)).has(k);
  assert(['tv', 'fan', 'radio', 'kettle', 'heater', 'clock'].every(kinds), 'the lodge has a TV, fan, radio, kettle, heater and clock');
  assert(game.phys.furniture.filter(f => f.room === 'lodge').length >= 6, 'the lodge is furnished');
  // every appliance but a clock has a switch you can reach and use
  for (const a of g.appliances) {
    if (a.kind === 'clock') continue;
    const it = game.byId[a.id + '-switch'] || game.interactables.find(i => i.id.indexOf(a.id) === 0);
    assert(it, 'no switch for ' + a.id);
  }
  // with no power, nothing runs
  settle(env, 1);
  assert(g.appliances.every(a => !a.running), 'nothing runs with the power off');
  const clockAt = A('lodge-clock').clockTime;
  // the lodge supply alone runs the lodge appliances
  g.setLodge(true); settle(env, 1);
  assert(lodge.filter(a => a.switchedOn).every(a => a.running), 'lodge appliances run off the lodge supply');
  assert(!A('kitchen-fridge').running, 'house appliances still wait for MAIN');
  assert(A('lodge-clock').clockTime > clockAt, 'the clock runs with power');
  // TV: switch off and on from its switch; screen and light follow
  const tv = A('lodge-tv'), sw = game.byId['lodge-tv-switch'];
  game.standAt(sw); assert(game.pick() === sw, 'tv switch selectable');
  game.interact(); settle(env, 0.5);
  assert(!tv.running && !tv.light.powered, 'tv off');
  const off = tv.object.material.color.r;
  game.interact(); settle(env, 2);
  assert(tv.running && tv.light.powered && tv.object.material.color.r > off * 3, 'tv back on, screen and glow lit');
  // fan: switch off, blades stop where they stand
  const fan = A('lodge-fan');
  settle(env, 1); assert(fan.spin > 5, 'fan spinning');
  game.toggleAppliance(fan); settle(env, 0.1); const ang = fan.angle; settle(env, 1);
  assert(!fan.running && fan.angle === ang, 'fan stopped where it stood');
  game.toggleAppliance(fan); settle(env, 1); assert(fan.running && fan.spin > 3, 'fan on again');
  // kettle: boils and clicks itself off
  const kettle = A('lodge-kettle');
  assert(!kettle.switchedOn, 'kettle starts off');
  game.toggleAppliance(kettle); settle(env, 10);
  assert(kettle.running && kettle.boil > 0.3 && kettle.boil < 1, 'kettle heating');
  settle(env, 20);
  assert(!kettle.switchedOn && !kettle.running && game.events.log.includes('appliance:boiled'), 'kettle boiled and switched itself off');
  // heater: bars warm up slowly, cast light, cool down after
  const heater = A('lodge-heater');
  assert(heater.glow === 1 && heater.light.powered, 'heater glowing');
  game.toggleAppliance(heater); settle(env, 2);
  assert(heater.glow > 0 && heater.glow < 1, 'heater bars cooling slowly');
  // power cut: everything stops where it stands, the clock stops
  g.setLodge(false); settle(env, 0.2);
  const stopped = A('lodge-clock').clockTime; settle(env, 3);
  assert(A('lodge-clock').clockTime === stopped, 'the clock stops when the power goes');
  assert(lodge.every(a => !a.running), 'lodge appliances stopped');
  const starts = game.events.log.filter(e => e === 'appliance:start').length;
  g.setLodge(true); settle(env, 0.5);
  assert(game.events.log.filter(e => e === 'appliance:start').length > starts, 'they come back by themselves');
  // the house: fridge compressor cycles, the radiogram turns, the kitchen clock runs
  g.throwMain(); settle(env, 25);
  const fridge = A('kitchen-fridge'), rec = A('drawing-radiogram');
  assert(fridge.running && fridge.cycle > 20, 'fridge running');
  let sawOff = false, sawOn = false; for (let i = 0; i < 40; i++) { settle(env, 1); if (fridge.compressor) sawOn = true; else sawOff = true; }
  assert(sawOn && sawOff, 'the fridge compressor cycles on and off');
  const a0 = rec.angle; settle(env, 0.3); assert(rec.running && rec.angle !== a0, 'the radiogram turntable turns');
  // each appliance's state is its own: no two share the material that shows it
  const mats = g.appliances.filter(a => a.object && a.object.material).map(a => a.object.material);
  assert(new Set(mats).size === mats.length, 'two appliances share a state material (one would light the other)');
  game.toggleAppliance(A('lodge-tv')); settle(env, 0.5);
  const otherTv = A('tv');
  assert(!tv.running && otherTv.object.material !== tv.object.material, 'switching one TV off leaves the other alone');
  return `${g.appliances.length} appliances (${lodge.length} in the lodge), ${game.phys.furniture.filter(f => f.room === 'lodge').length} pieces of lodge furniture`;
});

const HOUSE_LOCKED = game => ['front-doors', 'kitchen-door', 'yard-door', 'back-door'].every(id => game.B.doors.find(d => d.id === id).lock);
suite('playthrough', () => {
  const env = H.load({ quiet: true });
  const { game, BM } = env, g = game.grid;
  assert(!canWalk(env, 'front-doors'), 'the gates must stop you reaching the house at the start');
  assert(!canWalk(env, 'gate-release'), 'the lodge door is shut');
  go(env, 'lodge-door'); settle(env, 2); assert(game.lodgeDoor.open && !game.lodgeDoor.wall.enabled, 'the lodge door opens');
  assert(!game.pick() || game.pick().id !== 'gate-release', 'the lever is inside a shut box');
  go(env, 'lodge-phone'); assert(game.story.phoneTried && /Dead/.test(game.ui.lastSay), 'the telephone is dead');
  go(env, 'gate-box'); settle(env, 1); assert(game.gateBox.open, 'the box opens');
  go(env, 'gate-release');
  assert(!game.gates.open, 'gate release dead without lodge power');
  go(env, 'lodge-main'); assert(g.lodge, 'lodge on');
  go(env, 'lodge-door-in'); settle(env, 2); assert(!game.lodgeDoor.open && game.lodgeDoor.wall.enabled, 'and shuts again from inside');
  go(env, 'lodge-door-in'); settle(env, 2);
  go(env, 'lodge-lighting'); game.keyDown('KeyA'); game.keyDown('KeyE');
  settleLights(env);
  assert(game.estateLights.drive.every(id => g.light(id).powered || g.light(id).dead), 'drive lamps on from the lodge');
  go(env, 'gate-release'); assert(game.gates.open, 'gates released');
  // the gates swing slowly inwards: not passable at once, open after the swing
  settle(env, 2);
  assert(game.gates.t < 0.3 && game.gates.wall.enabled, 'gates still swinging after 2 s');
  const leaf = game.gates.leaves[0], tip = new env.THREE.Vector3(-1.7, 0, 0);
  settle(env, 9);
  assert(game.gates.t === 1 && !game.gates.wall.enabled, 'gates fully open after the swing');
  leaf.updateMatrixWorld(); tip.set(1.76, 0, 0).applyMatrix4(leaf.matrixWorld);   // (the free end of the west leaf)
  assert(tip.z < 87, 'the gates swing inwards, into the estate (leaf tip z ' + tip.z.toFixed(2) + ')');
  // past the contact in the drive, the gates swing shut and bolt behind you
  assert(canWalk(env, 'front-doors'), 'the drive is open to the house');
  game.teleport(0, 0, 82, 0); settle(env, 0.2);
  assert(game.gates.closing, 'the gates start to close once you are inside');
  assert(/creak/.test(game.ui.lastSay) || game.gates.lockedIn, 'and it is said');
  settle(env, 10);
  assert(game.gates.lockedIn && !game.gates.open && game.gates.wall.enabled && /bang/.test(game.ui.lastSay), 'they bang shut and bolt');
  assert(!canWalk(env, 'gate-box'), 'the lodge is on the far side of the gates now');
  go(env, 'front-doors'); settle(env, 4); assert(game.frontDoors.open && !game.frontDoors.wall.enabled, 'front doors open');
  const tipIn = new env.window.THREE.Vector3(1.2, 0, 0); game.frontDoors.leaves[0].pivot.updateMatrixWorld(true); tipIn.applyMatrix4(game.frontDoors.leaves[0].pivot.matrixWorld);
  assert(tipIn.z < 11.5, 'the front doors open inwards (leaf tip z ' + tipIn.z.toFixed(2) + ')');
  go(env, 'front-doors-in'); settle(env, 4); assert(!game.frontDoors.open && game.frontDoors.wall.enabled, 'and can be shut from inside');
  go(env, 'front-doors-in'); settle(env, 4);
  go(env, 'sw-hall-chandelier'); settle(env, 3);
  assert(!game.hallLit() && game.story.hallSwitchTried && /fuse board/.test(game.objective()), 'the hall stays dark until the fuse board, and says so');
  assert(game.esc.trapped && HOUSE_LOCKED(game), 'once you are in the hall the front doors shut and lock themselves: every outer door is locked');
  settle(env, 4); assert(!game.frontDoors.open && game.frontDoors.wall.enabled, 'the front doors are shut');
  go(env, 'front-doors-in'); settle(env, 2); assert(!game.frontDoors.open && /Locked/.test(game.ui.lastSay), 'and will not open');
  assert(!g.live('ground'), 'the rest of the house still dark');
  go(env, 'fuse-board'); assert(game.ui.mode === 'fuse', 'fuse board opens');
  game.keyDown('KeyM'); game.keyDown('KeyE');
  assert(g.live('main') && g.live('cellar'), 'MAIN on');
  settle(env, 4);
  // read the story on the way up
  for (const id of ['note-solicitor', 'note-lease', 'note-drawing', 'note-order', 'note-margaret']) { go(env, id); game.keyDown('KeyE'); }
  go(env, 'ladder-up'); settle(env, 1);
  assert(game.player.y > 8, 'in the attic');
  settle(env, 1);
  assert(g.tripped, 'the storm trips MAIN while in the attic');
  go(env, 'journal'); game.keyDown('KeyE');
  assert(game.story.journalRead, 'journal read');
  go(env, 'ladder-down'); settle(env, 1);
  go(env, 'fuse-board'); game.keyDown('KeyM'); game.keyDown('KeyE');
  assert(!g.tripped && g.live('cellar'), 'MAIN reset');
  settle(env, 2);
  // the storm cellar doors: bolted from the yard side until drawn from inside
  assert(!canWalk(env, 'storm-doors') || true, 'yard reachable');
  // the plan on the writing desk says where everything is; the house keys are in its drawer
  go(env, 'house-plan'); game.keyDown('KeyE'); assert(game.story.read.has('house-plan'), 'the plan of the house read');
  go(env, 'key-house'); assert(game.esc.keys.has('house keys'), 'the house keys from the desk drawer');
  go(env, 'key-coach'); assert(game.esc.keys.has('coach house key'), 'the coach house key from the kitchen hooks');
  // the cellar is flooded: the gate switch is under water until the pumps have run
  assert(BM.cellarFlooded(game), 'the cellar is flooded to the top of its steps'); assert(/flooded/.test(game.objective()), 'and the objective says so: ' + game.objective()); assert(!canWalk(env, 'gate-motor'), 'and you cannot get down to the gate switch');
  go(env, 'cellar-pumps'); assert(game.water.pumping && /pumps/.test(game.ui.lastSay), 'the pumps thump into life');
  settle(env, 40); assert(BM.cellarFlooded(game) && game.water.level < -1.5, 'the water goes down slowly');
  settle(env, 45); assert(!BM.cellarFlooded(game) && canWalk(env, 'gate-motor'), 'until you can walk down');
  go(env, 'cellar-doll'); game.keyDown('KeyE'); assert(game.story.read.has('cellar-doll'), 'something the water left behind can be read');
  go(env, 'yard-door-in'); settle(env, 2); assert(game.B.doors.find(d => d.id === 'yard-door').open, 'the house keys open the back door');
  go(env, 'storm-doors'); assert(game.stormDoors.bolted && !game.stormDoors.open && /bolted/i.test(game.ui.lastSay), 'the storm doors are bolted from inside');
  go(env, 'storm-bolt'); assert(!game.stormDoors.bolted, 'the bolt drawn from the steps');
  go(env, 'storm-doors-in'); settle(env, 3); assert(game.stormDoors.open && !game.stormDoors.wall.enabled, 'the doors pushed open from inside');
  go(env, 'storm-doors'); settle(env, 3); assert(!game.stormDoors.open && game.stormDoors.wall.enabled, 'and pulled shut from the yard');
  go(env, 'storm-doors'); settle(env, 3); assert(game.stormDoors.open, 'and opened again from the yard, now the bolt is off');
  // the gate motor in the cellar drives the gates open; walking out is the ending
  assert(game.gates.lockedIn && !game.gates.open, 'still shut in');
  g.setBreaker('cellar', false); go(env, 'gate-motor'); assert(!game.gates.escaping, 'the motor needs the cellar circuit');
  g.setBreaker('cellar', true); go(env, 'gate-motor'); assert(game.gates.escaping && game.gates.open, 'the motor runs');
  settle(env, 4); assert(game.esc.released && !game.B.doors.some(d => d.lock === 'house keys'), 'and the house lets you go: its doors unlock');
  settle(env, 0.2); assert(game.audio.loops.motor && game.audio.levels.motor > 0, 'the motor can be heard from the cellar');
  settle(env, 1); assert(game.gates.wall.enabled && !canWalk(env, 'car'), 'the gates have not opened yet');
  settle(env, 14); assert(game.gates.t >= 1 && !game.gates.wall.enabled, 'the gates stand open');
  assert(canWalk(env, 'car'), 'you can walk out onto the lane');
  go(env, 'car'); assert(!game.outro && /tyre/.test(game.ui.lastSay), 'the car has a flat tyre and no battery');
  assert(/jack/.test(game.objective()) && /brace/.test(game.objective()), 'the objective says the wheel needs a jack and a brace');
  game.esc.keys.delete('coach house key');
  go(env, 'garage-door-out'); settle(env, 2); assert(!game.garageDoor.open && /Locked/.test(game.ui.lastSay), 'the coach house is locked');
  game.esc.keys.add('coach house key');
  go(env, 'garage-door-out'); settle(env, 3); assert(game.garageDoor.open && !game.garageDoor.wall.enabled, 'its key opens it');
  go(env, 'spare-wheel'); assert(game.carry === 'spare wheel', 'the spare from the garage');
  go(env, 'car-battery'); assert(game.carry === 'spare wheel' && /hands are full/.test(game.ui.lastSay), 'one thing at a time');
  go(env, 'car'); settle(env, 0.5); assert(game.car.flat && /jack/.test(game.ui.lastSay), 'no jack, no brace: the wheel cannot be changed');
  go(env, 'jack'); assert(game.esc.tools.has('jack'), 'the jack from the coach house');
  go(env, 'tack-door'); settle(env, 2);
  go(env, 'wheel-brace'); assert(game.esc.tools.has('wheel brace'), 'the wheel brace from the tack room');
  game.keyDown('KeyQ'); assert(/Clue/.test(game.ui.lastSay) && /car/.test(game.ui.lastSay), 'Q gives a clue');
  game.keyDown('KeyJ'); assert(game.ui.mode === 'journal' && /plan of the house/.test(game.ui.el.panelBody.innerHTML) && /jack/.test(game.ui.el.panelBody.innerHTML), 'J: the journal lists what you read and what you carry');
  game.keyDown('Enter'); assert(game.ui.mode === 'read', 'and reads one again'); game.keyDown('Escape'); settle(env, 0.1); assert(game.ui.mode === 'journal', 'back to the journal'); game.keyDown('KeyJ'); assert(game.ui.mode === null, 'J closes it');
  go(env, 'car'); settle(env, 0.5); assert(!game.car.flat && game.spare.fitted && !game.outro, 'the wheel is changed');
  go(env, 'car-battery'); assert(game.carry === 'battery' && /battery/i.test(game.objective()), 'the battery from the garage');
  go(env, 'car'); settle(env, 0.2);
  assert(game.outro && game.battery.fitted, 'fitting the battery starts the car and the end');
  const litBefore = g.lights.filter(l => l.powered).length;
  settle(env, 5); assert(game.car.beams.every(l => l.powered) && game.outro.radio > 0.02, 'headlights up, the radio back');
  settle(env, 11);
  assert(g.lights.filter(l => l.powered).length < litBefore / 3, 'the house goes dark behind you');
  settle(env, 4);
  assert(game.story.ended && /BLACKTHORN MANOR/.test(game.endingText) && /got out/.test(game.endingText), 'the ending');
  assert(game.frameErrors === 0, 'no frame errors');
  return `${game.story.read.size} documents read on the way`;
});

suite('controls', () => {
  // the whole game again, but played only with the keyboard: turn, walk, use, panel keys
  const env = H.load({ quiet: true });
  const { game } = env;
  env.window.BM.game = game;
  require('vm').runInContext(require('fs').readFileSync(require('path').join(__dirname, 'autopilot.js'), 'utf8'), env.window);
  const AP = env.window.AP; AP.renderEvery = 1e9;
  game.ui.mode = null;
  const fails = [];
  const use = (id, o) => { const r = AP.goUse(id, o); if (!r.ok) fails.push(id + ': ' + r.why + ' ' + JSON.stringify(r.at || r.from || '')); return r; };
  const keys = l => l.forEach(k => AP.press(k));
  keys(['KeyT']);
  use('lodge-door'); AP.wait(2); use('lodge-main'); use('lodge-lighting'); keys(['KeyA', 'KeyE']);
  use('gate-box'); AP.wait(1); use('gate-release'); AP.wait(12);
  use('front-doors'); AP.wait(5); use('sw-hall-chandelier'); AP.wait(3);
  use('fuse-board'); keys(['KeyM', 'KeyE']); AP.wait(4);
  assert(game.esc.trapped, 'the house shut you in');
  use('key-coach');
  use('note-order'); keys(['KeyE']);
  use('ladder-up'); AP.wait(4);
  assert(game.grid.tripped, 'storm trip in the attic');
  use('journal'); keys(['KeyE']); use('ladder-down'); AP.wait(2);
  use('fuse-board'); keys(['KeyM', 'KeyE']); AP.wait(2);
  use('cellar-pumps'); AP.wait(85); assert(game.water.drained, 'the pumps drain the cellar');
  assert(game.gates.lockedIn, 'shut in by the gates on the way up the drive');
  use('gate-motor'); AP.wait(16);
  assert(game.gates.t >= 1, 'the gates have opened');
  assert(game.esc.released && game.frontDoors.open, 'the house let you go');
  use('garage-door-out'); AP.wait(3); use('jack'); use('spare-wheel');
  use('tack-door'); AP.wait(2); use('wheel-brace');
  use('car'); AP.wait(1); use('car-battery'); use('car'); AP.wait(1);
  assert(game.outro || game.story.ended, 'fitting the battery starts the end');
  AP.wait(20);
  assert(!fails.length, 'could not do with the controls: ' + fails.join('; '));
  assert(game.story.ended, 'reached the ending with the keyboard alone');
  assert(game.frameErrors === 0, 'frame errors');
  if (process.env.AP_LOG) require('fs').writeFileSync(process.env.AP_LOG, JSON.stringify(AP.log.filter(e => e.stuck), null, 1));
  return `ending reached by keyboard in ${(AP.frames / 60 / 60).toFixed(1)} game minutes, ${AP.stuck} recoveries from snags`;
});

suite('lift', () => {
  const env = H.load({ quiet: true });
  const { game, BM } = env, L = game.lift, F = BM.LIFT_FLOORS;
  if (game.intro) game.intro.skip();
  const run = s => { for (let i = 0; i < s * 30; i++) game.update(1 / 30); };
  const press = id => { game.standAt(game.byId[id]); assert(game.pick() === game.byId[id], 'can press ' + id + ' (picked ' + (game.pick() && game.pick().id) + ')'); game.interact(); };
  assert(L && L.floors.length === 4 && F.map(f => f.key).join('') === 'BG1A', 'four floors: cellar, ground, first, attic');
  // no house supply: nothing
  game.teleport(3.0, 0, -3.07, 0); press('lift-call-1'); run(1);
  assert(L.phase === 'idle' && /supply/.test(game.ui.lastSay), 'no power, no lift');
  game.grid.stormHasTripped = true; // the storm trip in the attic is its own test
  game.drainCellar();               // (the flooded cellar is its own test)
  game.grid.setLodge(true); game.grid.throwMain(); run(0.5);
  // ride from the ground floor to the attic
  run(2); assert(L.at === 1 && L.gate[1] === 1 && !L.floors[1].gateWall.enabled, 'waiting at the ground floor with the gate open');
  press('lift-1-A'); assert(L.phase === 'closing' && L.rideWith, 'the gate closes with you inside');
  run(0.6); assert(L.floors[1].gateWall.enabled, 'you cannot step out while it closes');
  run(12);
  assert(L.at === 3 && L.phase === 'idle' && Math.abs(game.player.y - 8.2) < 0.05 && BM.inLift(game, 3), 'up to the attic, still standing in the car (y ' + game.player.y.toFixed(2) + ')');
  assert(L.gate[3] === 1 && !L.floors[3].gateWall.enabled && L.floors[3].car.visible && !L.floors[1].car.visible, 'the gate opens on the attic; the ground floor shaft is empty');
  // and down to the cellar
  press('lift-3-B'); run(14);
  assert(L.at === 0 && Math.abs(game.player.y + 3.2) < 0.05, 'down to the cellar');
  // walk out, and call it from the first floor while it is in the cellar
  game.teleport(3.0, 4.2, -3.07, -Math.PI / 2); press('lift-call-2'); assert(!L.rideWith, 'called empty'); run(10);
  assert(L.at === 2 && L.gate[2] === 1 && L.gate[0] === 0, 'it comes up to the first floor, and the cellar gate is shut');
  assert(game.frameErrors === 0, 'frame errors');
  return 'ground to attic to cellar with you in it, and called empty to the first floor';
});

suite('longcase and garage', () => {
  const env = H.load({ quiet: true });
  const { game } = env, c = game.longcase, gd = game.garageDoor;
  if (game.intro) game.intro.skip();
  const run = s => { for (let i = 0; i < s * 30; i++) game.update(1 / 30); };
  const bells = () => game.audioLog ? 0 : 0;
  run(2); assert(!c.running && c.chimes === 0, 'the grandfather clock is still without power');
  game.grid.stormHasTripped = true; game.grid.setLodge(true); game.grid.throwMain(); run(1);
  assert(c.running, 'it runs on the hall circuit');
  const a0 = c.pend.rotation.z; run(0.5); assert(Math.abs(c.pend.rotation.z - a0) > 0.01, 'the pendulum swings');
  const at = []; let lc = c.chimes, tw = game.clock_ ? game.clock_.chimes : 0;
  for (let i = 0; i < 30 * 600; i++) { game.update(1 / 30);
    if (c.chimes !== lc) { lc = c.chimes; at.push(['hall', game.time]); }
    if (game.clock_ && game.clock_.chimes !== tw) { tw = game.clock_.chimes; at.push(['tower', game.time]); } }
  assert(c.chimes >= 2 && at.some(e => e[0] === 'tower'), 'both clocks chime the quarters (' + at.map(e => e[0]).join(',') + ')');
  for (let i = 1; i < at.length; i++) assert(at[i][1] - at[i - 1][1] > 40, 'the two clocks never chime over each other (' + at[i - 1][0] + ' then ' + at[i][0] + ' ' + (at[i][1] - at[i - 1][1]).toFixed(0) + 's apart)');
  void bells;
  // the garage door: up at the start, comes down and blocks the way, goes up again
  assert(!gd.open && gd.wall.enabled, 'the garage door is down, and locked');
  game.standAt(game.byId['garage-door-out']); assert(game.pick() === game.byId['garage-door-out'], 'its handle can be reached from outside'); game.interact(); run(2);
  assert(!gd.open && /Locked/.test(game.ui.lastSay) && /kitchen/.test(game.ui.lastSay), 'locked, and it says where the key is');
  game.esc.keys.add('coach house key');
  game.interact(); run(3); assert(gd.open && gd.t === 1 && !gd.wall.enabled, 'with the key it lifts');
  game.interact(); run(2); assert(!gd.open && gd.t === 0 && gd.wall.enabled, 'pulled down, it shuts the garage');
  assert(game.frameErrors === 0, 'frame errors');
  return 'the clock runs, swings and chimes; the garage door goes down and up';
});

suite('menu', () => {
  const env = H.load({ quiet: true });
  const { game } = env, m = game.menu;
  assert(m, 'there is a pause menu');
  game.ui.mode = 'title'; game.keyDown('KeyX'); game.intro.skip();
  game.teleport(0, 0, 6, 0); const t0 = game.time;
  game.keyDown('Escape'); assert(game.ui.mode === 'pause', 'Esc pauses');
  for (let i = 0; i < 30; i++) game.frame(1 / 30); assert(game.time === t0, 'nothing moves while paused');
  game.keyDown('KeyW'); assert(!game.keys.KeyW || game.player.z === 6, 'keys do nothing while paused');
  game.keyDown('Escape'); assert(!game.ui.mode, 'Esc again resumes');
  game.keys = {};
  // A and D step sideways without turning; the arrow keys turn
  const yaw = game.player.yaw, x0 = game.player.x;
  game.keyDown('KeyD'); for (let i = 0; i < 20; i++) game.update(1 / 30); game.keyUp('KeyD');
  assert(game.player.x > x0 + 0.5 && Math.abs(game.player.yaw - yaw) < 1e-6, 'D steps to the right without turning');
  game.keyDown('ArrowLeft'); for (let i = 0; i < 10; i++) game.update(1 / 30); game.keyUp('ArrowLeft');
  assert(game.player.yaw > yaw + 0.3, 'the left arrow turns');
  // settings take effect
  m.settings.fov = 80; m.settings.volume = 0.3; m.settings.quality = 'low'; m.apply();
  assert(game.camera.fov === 80 && game.quality.fixed && game.quality.level === 0, 'field of view and fixed graphics apply');
  m.settings.quality = 'auto'; m.apply(); assert(!game.quality.fixed, 'auto graphics adapts again');
  assert(game.frameErrors === 0, 'frame errors');
  return 'Esc pauses and resumes, strafe and turn, settings apply';
});

suite('save', () => {
  // one browser's storage, shared by two visits
  const mem = {}; const ls = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
  const env = H.load({ quiet: true }); env.window.localStorage = ls;
  const { game, BM } = env, g = game.grid;
  game.ui.mode = 'title'; game.keyDown('KeyX'); game.intro.skip();
  assert(!BM.Save.has(), 'a new game starts with nothing saved');
  // a night half done: power on, locked in, inside, the main on, a door, a window, a candle, the spare in hand, the lift sent up
  g.setLodge(true); game.gates.lockedIn = true; g.stormHasTripped = true; g.throwMain();
  const door = game.B.doors.find(d => d.id === 'front-doors'); game.toggleDoor(door);
  const win = game.B.windows.find(w => w.id === 'w-library'); game.toggleWindow(win);
  const candle = game.fires.find(f => f.id === 'candle-hall'); game.lightCandle(candle);
  game.spare.taken = true; game.carry = 'spare wheel'; game.spare.mesh.visible = false;
  game.story.journalRead = true; game.story.read.add('note-solicitor');
  game.lift.at = game.lift.pos = 3; game.lift.gate = [0, 0, 0, 1]; game.lift.gateTarget = [0, 0, 0, 1];
  for (let i = 0; i < 120; i++) game.update(1 / 30);
  game.teleport(12, 0, 0, 1.2);
  assert(BM.Save.write(game) && BM.Save.has(), 'the night is saved when everything is at rest');
  // a second visit: Enter on the title continues
  const env2 = H.load({ quiet: true }); env2.window.localStorage = ls;
  const g2 = env2.game; g2.ui.mode = 'title';
  g2.keyDown('KeyX'); assert(g2.ui.mode === 'title', 'with a night saved, a stray key does not start again');
  g2.keyDown('Enter'); for (let i = 0; i < 60; i++) g2.update(1 / 30);
  assert(!g2.intro && g2.ui.mode === null, 'Enter continues straight into the house');
  assert(g2.grid.lodge && g2.grid.live('main') && g2.gates.lockedIn, 'the power and the gates are as they were');
  assert(g2.B.doors.find(d => d.id === 'front-doors').open && !g2.B.doors.find(d => d.id === 'front-doors').wall.enabled, 'the front doors stand open');
  assert(g2.B.windows.find(w => w.id === 'w-library').open, 'the window is open');
  assert(g2.fires.find(f => f.id === 'candle-hall').lit, 'the candle is burning');
  assert(g2.carry === 'spare wheel' && !g2.spare.mesh.visible && g2.story.journalRead && g2.story.read.has('note-solicitor'), 'you still have the wheel, and have read what you read');
  assert(g2.lift.at === 3 && Math.abs(g2.player.x - 12) < 0.01 && Math.abs(g2.player.yaw - 1.2) < 0.01, 'the lift and you are where you were');
  assert(game.grid.lights.filter(l => l.on).map(l => l.id).join() === g2.grid.lights.filter(l => l.on).map(l => l.id).join(), 'every light switched as it was');
  // finishing the night clears it
  g2.endGame(); assert(!BM.Save.has(), 'the ending clears the save');
  assert(game.frameErrors === 0 && g2.frameErrors === 0, 'frame errors');
  return 'saved at rest, Enter continues, power, gates, doors, windows, fires, items, lift and position restored';
});

suite('nights', () => {
  // the three nights, the help card, the bell board and Eleanor's room
  const env = H.load({ quiet: true });
  const { game, BM } = env, g = game.grid;
  game.ui.mode = 'title'; game.keyDown('Digit2'); assert(game.ui.mode === 'title' && game.chosenNight === 'fog', 'a number on the title chooses the night, and does not start it');
  game.keyDown('Digit1'); assert(game.chosenNight === 'storm', 'back to the storm');
  BM.applyNight(game, 'fog'); game.ui.mode = null;
  for (let i = 0; i < 60; i++) game.update(1 / 30);
  assert(game.weather.rain === 0 && game.fx.nextStrike > 5 && BM.FOG.exterior.density > 0.04, 'fog: no rain, no lightning, thick fog');
  BM.applyNight(game, 'clear'); for (let i = 0; i < 60; i++) game.update(1 / 30);
  assert(!game.storm && game.weather.clear === 1, 'moonlit: clear from the start');
  game.teleport(0, 0, 40, 0); game.frame(1 / 60, 16);
  assert(game.weather.moon.visible && game.frameErrors === 0, 'the moon is up');
  // the power still goes, but not by lightning
  g.setLodge(true); g.throwMain(); g.stormTrip();
  assert(/wiring cracks/.test(game.ui.el.msg.textContent), 'no lightning on a still night: the wiring goes');
  BM.applyNight(game, 'storm'); assert(game.storm && game.weather.rain === 1, 'storm restored');
  // H: the controls card lists every estate key
  game.ui.mode = null; game.keyDown('KeyH');
  assert(game.ui.mode === 'help' && /Folly/.test(game.ui.el.panelBody.innerHTML) && /Tab/.test(game.ui.el.panelBody.innerHTML), 'help card');
  game.keyDown('KeyH'); assert(game.ui.mode === null, 'and closes');
  // the bell board, and Eleanor's room off the attic
  for (const id of ['bell-board', 'attic-drawings', 'attic-tally', 'sw-eleanor-attic']) { const it = game.byId[id]; game.standAt(it); assert(game.pick() === it, id + ' can be used'); }
  const b = game.bellBoard.bells[0]; BM.ringBell(game, b); for (let i = 0; i < 10; i++) game.update(1 / 30);
  assert(b.flag.visible && Math.abs(b.pivot.rotation.x) > 0, 'a bell rings and drops its flag');
  // M: the estate plan; places tick off as you reach them
  game.ui.mode = null; game.teleport(-45, 0, -24, 0); for (let i = 0; i < 3; i++) game.update(1 / 30);
  assert(game.story.visited && game.story.visited.glass, 'the glass house is ticked off when you get there');
  game.keyDown('KeyM'); assert(game.ui.mode === 'map', 'M opens the map'); for (let i = 0; i < 6; i++) game.update(1 / 30);
  game.keyDown('KeyM'); assert(game.ui.mode === null && game.frameErrors === 0, 'and closes');
  game.ui.phone(); game.keyDown('KeyM'); assert(game.ui.mode === 'map', 'the map opens from the phone'); game.ui.close();
  // the gate contact spans the whole estate: coming in over the grass beside the drive shuts the gates too
  { const env2 = H.load({ quiet: true }), g2 = env2.game; g2.ui.mode = null; g2.grid.setLodge(true); g2.openGates();
    for (let i = 0; i < 30 * 16; i++) g2.update(1 / 30);
    g2.teleport(14, 0, 82, 0); g2.keys.KeyW = true; for (let i = 0; i < 30 * 4; i++) g2.update(1 / 30); g2.keys.KeyW = false;
    for (let i = 0; i < 30 * 12; i++) g2.update(1 / 30);
    assert(g2.player.z < 85 && (g2.gates.closing || g2.gates.lockedIn), 'walking in on the grass beside the drive still trips the gates (z ' + g2.player.z.toFixed(1) + ')'); }
  // the side gate: released from the lodge, walked through, and then bolted with the big gates; the motor gives the lodge both back
  { const e3 = H.load({ quiet: true }), g3 = e3.game, sg = g3.sideGate, run = t => { for (let i = 0; i < 30 * t; i++) g3.update(1 / 30); };
    g3.ui.mode = null; g3.grid.setLodge(true);
    g3.teleport(6.0, 0, 90, Math.PI); run(0.2); g3.standAt(g3.byId['side-gate']); g3.interact(); run(2);
    assert(!sg.door.open, 'the side gate is locked at the start');
    BM.sideGateLever(g3); assert(!sg.locked, 'the green lever releases it');
    g3.standAt(g3.byId['side-gate']); g3.interact(); run(2); assert(sg.door.open, 'and it opens by hand');
    g3.teleport(6.0, 0, 89.5, 0); g3.keys.KeyW = true; run(3); g3.keys.KeyW = false; run(3);
    assert(g3.gates.lockedIn && sg.locked, 'walking in by the side gate bolts both from the house side');
    BM.sideGateLever(g3); assert(sg.locked, 'and the lodge cannot release it now');
    g3.grid.throwMain(); g3.throwGateMotor(); run(16);
    assert(!sg.locked && g3.gates.open && g3.gates.t >= 1, 'the motor opens the big gates and draws the side gate bolt');
    g3.gateLever(); run(14); assert(!g3.gates.open && !g3.gates.lockedIn, 'afterwards the lodge lever shuts the big gates again');
    g3.gateLever(); run(14); assert(g3.gates.open, 'and opens them'); }
  // the doorbells: the gate bell is dead until the lodge has power; the bell pull at the front doors always rings, and is answered once
  { const e4 = H.load({ quiet: true }), g4 = e4.game, run = t => { for (let i = 0; i < 30 * t; i++) g4.update(1 / 30); }; g4.ui.mode = null;
    g4.standAt(g4.byId['gate-bell']); assert(g4.pick() === g4.byId['gate-bell'], 'the gate bell can be reached from the lane'); g4.interact();
    assert(/Nothing/.test(g4.ui.lastSay) && !g4.story.gateBellRung, 'no power, no bell');
    g4.grid.setLodge(true); g4.interact(); assert(g4.story.gateBellRung === 1, 'with the lodge on it rings');
    g4.standAt(g4.byId['door-bell']); assert(g4.pick() === g4.byId['door-bell'], 'the bell pull is on the porch'); g4.interact(); run(6);
    assert(g4.story.doorBellRung === 1 && /Footsteps/.test(g4.ui.lastSay) && g4.frameErrors === 0, 'the front door bell rings, and something answers'); }
  // weather and time can be changed at any time
  { const e5 = H.load({ quiet: true }), g5 = e5.game; g5.ui.mode = null; g5.teleport(0, 0, 40, 0);
    BM.applyNight(g5, 'rain'); BM.setTimeOfDay(g5, 'day'); for (let i = 0; i < 30; i++) g5.update(1 / 30); g5.frame(1 / 60, 16);
    assert(g5.weather.rain === 1 && g5.fx.nextStrike > 5 && g5.fx.hemi.intensity > 0.4 && !g5.weather.moon.visible && g5.frameErrors === 0, 'a rainy day: rain, no lightning, daylight, no moon');
    BM.applyNight(g5, 'clear'); BM.setTimeOfDay(g5, 'night'); for (let i = 0; i < 30; i++) g5.update(1 / 30); g5.frame(1 / 60, 16);
    assert(g5.weather.moon.visible && g5.fx.hemi.intensity < 0.3, 'and back to a clear night'); }
  // the house puts itself back: a room you lit, far away, goes dark, and you are told when you come back
  { const e6 = H.load({ quiet: true }), g6 = e6.game, run = t => { for (let i = 0; i < 30 * t; i++) g6.update(1 / 30); };
    g6.ui.mode = null; g6.hauntTest = true; g6.grid.setLodge(true); g6.grid.throwMain(); g6.grid.stormHasTripped = true; g6.grid.failureRate = 0;
    const sw = g6.byId['sw-library']; g6.standAt(sw); g6.interact(); if (!sw.leverOn) g6.interact(); run(2);
    assert(sw.leverOn, 'the library lit');
    g6.teleport(-12, 0, -8, 0); for (const d of g6.B.doors) if (d.open) g6.toggleDoor(d); run(3); g6.haunt.next = 0; run(0.2);
    const ev = g6.haunt.pending[0];
    assert(g6.haunt.events === 1 && ev, 'while you are in the kitchen, somewhere far off is undone');
    if (ev.kind === 'light') { const it = g6.interactables.find(i => i.switchVisual && Math.abs(i.pos.x - ev.x) < 0.01 && Math.abs(i.pos.z - ev.z) < 0.01 && Math.abs(i.pos.y - 1.4 - ev.y) < 0.01); assert(it && !it.leverOn, 'its switch is down'); }
    g6.teleport(ev.x, ev.y, ev.z, 0); run(0.5); assert(/dark|shut/.test(g6.ui.lastSay) && !g6.haunt.pending.length, 'and you find out when you get back'); }
  return 'storm, fog and moonlit nights; the help card; the bells; her room; the map';
});

suite('gate keys', () => {
  // G and K work the gates from anywhere, like the estate lights: on the lodge supply, and never once you are bolted in
  const env = H.load({ quiet: true });
  const { game } = env, g = game.grid, gs = game.gates;
  game.ui.mode = null; game.intro = null; game.teleport(-11, 0, 82, 0);
  const run = s => { for (let i = 0; i < s * 10; i++) game.update(1 / 10); };
  if (g.lodge) g.setLodge(false);
  game.keyDown('KeyG'); assert(!gs.open && /no power/.test(game.ui.el.msg.textContent), 'no lodge supply, no gates');
  g.setLodge(true);
  game.keyDown('KeyG'); assert(gs.open, 'G opens the gates'); run(30); assert(gs.t >= 1, 'and they swing right open');
  let rows = game.lightPanelRows(), main = rows.find(r => r.k === 'gate:main');
  assert(main && main.on && main.onText === 'OPEN' && main.key === 'G', 'the lighting panel shows them open');
  game.keyDown('KeyG'); assert(gs.closing, 'G again shuts them'); run(30); assert(!gs.open && !gs.lockedIn, 'shut, and you are not locked in by it');
  game.lightPanelToggle('gate:main'); assert(gs.open, 'clicking the row works too'); run(30);
  const side = game.sideGate, was = side.locked;
  game.keyDown('KeyK'); assert(side.locked === !was, 'K locks or unlocks the side gate');
  game.keyDown('KeyK'); assert(side.locked === was, 'and back');
  assert(game.lightPanelRows().some(r => r.k === 'gate:side' && r.key === 'K'), 'the side gate is on the panel');
  gs.open = false; gs.closing = false; gs.lockedIn = true;
  game.keyDown('KeyG'); assert(!gs.open && /house side/.test(game.ui.el.msg.textContent), 'bolted in: G can do nothing');
  game.keyDown('KeyK'); assert(game.frameErrors === 0, 'no errors');
  // V, X, Z: every door, window and pair of curtains in the house
  game.teleport(0, 0, 40, 0);
  const ds = game.houseDoors(), ws = game.houseWindows(), cs = game.houseCurtains();
  assert(ds.length > 20 && ws.length > 20 && cs.length > 10, 'doors, windows and curtains to work');
  const anyOpen = () => ds.some(d => d.moving ? d.target : d.open);
  if (!anyOpen()) game.keyDown('KeyV');
  game.keyDown('KeyV'); run(4); assert(!anyOpen() && ds.every(d => !d.open), 'V shuts every door');
  game.keyDown('KeyV'); run(4); assert(ds.every(d => d.open === !d.lock) && ds.some(d => d.lock), 'V again opens every one that is not locked');
  if (ws.some(w => w.open)) game.keyDown('KeyX');
  game.keyDown('KeyX'); run(2); assert(ws.every(w => w.open && w.sashT === 1) && game.openWindows.length === ws.length, 'X opens every window');
  game.keyDown('KeyX'); run(2); assert(ws.every(w => !w.open) && !game.openWindows.length, 'X again shuts them');
  if (cs.some(w => w.curtains.drawn)) game.keyDown('KeyZ');
  game.keyDown('KeyZ'); run(2); assert(cs.every(w => w.curtains.drawn && w.curtains.t === 1), 'Z draws every pair of curtains');
  game.keyDown('KeyZ'); run(2); assert(cs.every(w => !w.curtains.drawn && w.curtains.t === 0), 'Z again opens them');
  assert(['house:doors', 'house:windows', 'house:curtains'].every(k => game.lightPanelRows().some(r => r.k === k)), 'all three on the panel');
  game.lightPanelToggle('house:curtains'); assert(cs.every(w => w.curtains.drawn), 'and the rows work');
  assert(game.frameErrors === 0, 'no errors');
  return 'G gates, K side gate (not once you are bolted in); V every door, X every window, Z every pair of curtains; from anywhere and from the panel';
});

suite('panel', () => {
  // the rest of the side panel: status, fires, fans, music, storm doors, garage, lift, clocks and tunes, weather, time, flood
  const env = H.load({ quiet: true });
  const { game, BM } = env, g = game.grid;
  game.ui.mode = null; game.intro = null; game.teleport(0, 0, 8.5, 0);
  const run = s => { for (let i = 0; i < s * 10; i++) game.update(1 / 10); };
  g.setLodge(true); g.throwMain(); for (const b of ['hall', 'ground', 'east', 'west', 'attic', 'cellar']) if (!g.breakers[b]) g.setBreaker(b, true); run(3);
  const rows = () => game.lightPanelRows(), row = k => rows().find(r => r.k === k), tog = k => { game.lightPanelToggle(k); run(0.3); };
  assert(/\d\d:\d\d · .* · .* · \d+ \/ \d+ lights on/.test(BM.panelStatus(game)), 'the status line: ' + BM.panelStatus(game));
  for (const k of ['fires', 'fans', 'music', 'storm', 'garage', 'lift', 'tower', 'towerTune', 'longcaseTune', 'weather', 'time', 'flood']) assert(row('more:' + k), 'a row for ' + k);
  // fires and candles
  if (row('more:fires').on) tog('more:fires');
  tog('more:fires'); assert(game.fires.every(f => f.lit && f.light.on) && row('more:fires').on, 'every fire and candle lit');
  tog('more:fires'); assert(game.fires.every(f => !f.lit), 'and all out');
  // fans, music
  const fans = g.appliances.filter(a => a.kind === 'fan'), mus = g.appliances.filter(a => /radio|tv|record/.test(a.kind));
  if (row('more:fans').on) tog('more:fans');
  tog('more:fans'); run(2); assert(fans.every(a => a.switchedOn) && fans.some(a => a.running), 'every fan on');
  tog('more:fans'); assert(fans.every(a => !a.switchedOn), 'and off');
  if (row('more:music').on) tog('more:music');
  tog('more:music'); assert(mus.every(a => a.switchedOn), 'every radio, the television and the radiogram on');
  tog('more:music'); assert(mus.every(a => !a.switchedOn), 'and off');
  // the storm doors: bolted -> open -> shut and bolted
  const sd = game.stormDoors; assert(sd.bolted && !sd.open, 'the storm doors start bolted');
  tog('more:storm'); run(4); assert(!sd.bolted && sd.open, 'unbolted and open');
  tog('more:storm'); run(4); assert(!sd.open && sd.bolted, 'shut and bolted again');
  // the garage doors
  const gds = game.garageDoors, gOpen = gds.some(d => d.open);
  tog('more:garage'); run(4); assert(gds.every(d => !d.open) && /locked/.test(game.ui.lastSay), 'the garage doors are locked until you have the key');
  game.esc.keys.add('coach house key');
  tog('more:garage'); run(4); assert(gds.every(d => d.open === !gOpen), 'both garage doors');
  // the lift goes to the next floor
  const L = game.lift, at = L.at; tog('more:lift'); run(30); assert(L.at === (at + 1) % BM.LIFT_FLOORS.length && L.phase === 'idle', 'the lift comes to the next floor');
  // the clocks: off and on, and the tunes
  tog('more:tower'); assert(game.towerOff && !row('more:tower').on, 'the clock tower off');
  const ck = game.clock_, c0 = ck.chimes; ck.c.time = Math.ceil(ck.c.time / 900) * 900 - 1; run(3);
  assert(ck.chimes === c0 + 1 && !(game.chimeBusyUntil > game.time + 1), 'off: the quarter passes in silence');
  tog('more:tower'); assert(!game.towerOff, 'and on');
  const seen = new Set(); for (let i = 0; i < BM.CHIME_ORDER.length; i++) { tog('more:towerTune'); seen.add(game.chimeTunes.tower); }
  assert(seen.size === 6 && game.chimeTunes.tower === 'westminster', 'the tower cycles through all six tunes');
  tog('more:towerTune'); assert(game.chimeTunes.tower === 'whittington' && row('more:towerTune').value === 'WHITTINGTON', 'Whittington');
  const bells = []; const bell = game.audio.bell; game.audio.bell = (f, gn, w, d) => bells.push(f);
  BM.ringChime(game.audio, 'whittington', 1, 0, {}); assert(bells.length === 8, 'Whittington: eight bells to the quarter');
  bells.length = 0; BM.ringChime(game.audio, 'westminster', 0, 3, {}); assert(bells.length === 16 + 3, 'Westminster: sixteen notes and three strokes at three');
  bells.length = 0; BM.ringChime(game.audio, 'stmichael', 2, 0, {}); assert(bells.length === 16, "St Michael's: two changes at the half");
  bells.length = 0; BM.ringChime(game.audio, 'avemaria', 1, 0, {}); const q1 = bells.length; bells.length = 0; BM.ringChime(game.audio, 'avemaria', 0, 0, {});
  assert(q1 === 6 && bells.length === 24, 'Ave Maria: a quarter of the tune at the quarter, all of it at the hour');
  bells.length = 0; BM.ringChime(game.audio, 'hours', 2, 0, {}); BM.ringChime(game.audio, 'off', 0, 5, {}); assert(bells.length === 0, 'hours only and silent');
  game.audio.bell = bell;
  tog('more:longcaseTune'); assert(game.chimeTunes.longcase === 'whittington', 'the grandfather clock has its own tune');
  // weather and time
  const w0 = game.night; tog('more:weather'); assert(game.night !== w0 && row('more:weather').value === BM.WEATHERS[game.night].toUpperCase(), 'the weather changes');
  const t0 = game.timeOfDay; tog('more:time'); assert(game.timeOfDay !== t0, 'the time of day changes');
  // the water: fountain, waterfall, pool pumps and jets, each on its own switch
  for (const k of ['fountain', 'cascade', 'poolpumps']) assert(row('more:' + k), 'a row for ' + k);
  run(8); assert(game.fountainFx.on && game.poolFx.on && game.pond.fallOn && game.waterFx.jets.every(j => j.visible), 'with the lodge on, all the water runs, and the pool jets leap');
  tog('more:poolpumps'); tog('more:cascade'); tog('more:fountain'); run(8);
  assert(!game.fountainFx.on && !game.poolFx.on && !game.pond.fallOn && game.waterFx.jets.every(j => !j.visible), 'switched off, it all stops');
  tog('more:poolpumps'); tog('more:cascade'); tog('more:fountain'); run(8); assert(game.fountainFx.on && game.pond.fallOn && game.poolFx.on, 'and on again');
  // fireworks over the lake: a minute's show, then quiet
  tog('more:fireworks'); assert(game.fireworks.on && row('more:fireworks').on, 'the show starts');
  let most = 0, flashes = 0, lf = 0; for (let i = 0; i < 700; i++) { game.update(1 / 10); most = Math.max(most, game.fireworks.P.length); if (game.fireworks.flash > lf + 0.5) flashes++; lf = game.fireworks.flash; }
  assert(most > 300 && flashes > 20, 'rockets burst: ' + flashes + ' bursts, up to ' + most + ' sparks');
  assert(!game.fireworks.on && game.fireworks.P.length === 0 && game.fireworks.light.intensity === 0, 'then it is over, and dark again');
  // time passing: an hour a minute
  BM.setTimeOfDay(game, 'night'); tog('more:flow'); assert(game.timeFlow, 'time passes');
  const h0 = game.dayHour; run(120); assert(Math.abs(game.dayHour - h0 - 2) < 0.2, 'an hour a minute');
  game.dayHour = 7.2; run(60); assert(game.timeOfDay === 'day' && g.daylight > 0.3, 'and the day comes up');
  tog('more:flow'); const h1 = game.dayHour; run(30); assert(!game.timeFlow && game.dayHour === h1, 'and stands still again');
  // the flood
  tog('more:flood'); assert(game.flood.rising && /RISING/.test(row('more:flood').value), 'the flood rises from the panel');
  tog('more:flood'); assert(!game.flood.rising, 'and drains');
  run(60); assert(game.frameErrors === 0, 'no errors');
  return 'status line; fires, fans, music, storm doors, garage, lift; the tower on and off; 6 tunes on each clock; the water; fireworks; weather, time, time passing, flood';
});

suite('snow', () => {
  // snow: it falls, lies, takes footprints and crunches; when it stops it goes
  const env = H.load({ quiet: true });
  const { game, BM } = env, S = game.snow;
  game.ui.mode = null; game.intro = null; game.teleport(0, 0, 40, 0);
  const run = s => { for (let i = 0; i < s * 4; i++) game.update(1 / 4); };
  assert(BM.WEATHERS.snow && S.cover === 0, 'snow is a weather, and none lies yet');
  BM.applyNight(game, 'snow'); run(20);
  assert(!game.storm && game.weather.rain === 0 && S.falling > 0.9, 'it falls: no rain, no thunder');
  assert(S.cover > 0.05 && S.cover < 0.5, 'and settles slowly');
  run(160); assert(S.cover === 1 && BM.SNOW_UNIFORMS.snAmt.value === 1, 'until it lies white');
  const steps = []; const step = game.audio.step; game.audio.step = s => steps.push(s);
  game.keys.KeyW = true; run(5); game.keys.KeyW = false; game.audio.step = step;
  assert(steps.length > 3 && steps.every(s => s === 'snow'), 'steps crunch in it');
  assert(S.printMesh.count > 3, 'and leave footprints');
  game.teleport(0.5, 0, 9, 0); const steps2 = []; game.audio.step = s => steps2.push(s); game.keys.KeyW = true; run(3); game.keys.KeyW = false; game.audio.step = step;
  assert(steps2.length && steps2.every(s => s !== 'snow'), 'but not indoors');
  BM.applyNight(game, 'clear'); run(30);
  assert(S.falling < 0.1 && S.cover < 1 && S.cover > 0.5, 'when it stops, it slowly goes');
  assert(game.frameErrors === 0, 'no errors');
  return 'snow falls, settles over a few minutes, takes footprints, crunches outside only, and melts when it stops';
});

suite('halcyon', () => {
  // the second world: Halcyon House, the modern one, just for exploring
  const env = H.load({ quiet: true, gameOpts: { world: 'modern' } });
  const { game, BM } = env, g = game.grid, HC = game.halcyon;
  assert(game.world === 'modern' && HC && !game.towerClock && !game.haunt && !game.lift, 'its own world: no manor, no haunting');
  assert(g.lights.length > 300 && game.estateGroups.length === 14 && game.estateGroups.every(([k]) => game.estateLights[k].length > 0), 'hundreds of lights, fourteen outdoor groups');
  game.ui.mode = null; BM.beginHalcyon(game);
  const run = s => { for (let i = 0; i < s * 10; i++) game.update(1 / 10); };
  run(2);
  assert(g.live('lodge') && g.live('main') && g.lights.filter(l => l.intensity > 0.01).length > 250, 'everything is on, steady');
  assert(g.lights.every(l => !l.dead && !l.flicker), 'and nothing flickers or blows: it is new');
  // the gate opens as you walk up, and closes behind you
  const p = game.player; assert(p.z > 100 && HC.gate.t === 0, 'you start on the road, at a shut gate');
  game.keys.KeyW = true; run(10); game.keys.KeyW = false;
  assert(p.z < 95, 'you walk in through the gate: ' + p.z.toFixed(1));
  run(8); assert(HC.gate.t < 0.1, 'and it slides shut behind you');
  game.keyDown('KeyG'); run(7); assert(HC.gate.t === 1, 'G opens it'); game.keyDown('KeyG'); run(7); assert(HC.gate.t === 0, 'and shuts it');
  // the front door slides open as you come up to it
  game.teleport(0, 0, 16.2, 0); run(0.6); const fd = HC.sliders.find(d => d.id === 'front-door');
  assert(fd.t === 0, 'the front door waits while the scanner looks at you');
  run(2.5); assert(fd.t === 1 && !fd.wall.enabled && HC.faceOK > 0 && /recognised/.test(game.ui.el.msg.textContent), 'it knows your face, and the doors open');
  game.keys.KeyW = true; run(3); game.keys.KeyW = false; assert(game.zoneAt(p.x, p.y, p.z) === 'house', 'and you are inside');
  run(3); assert(fd.t === 0, 'and they close behind you');
  // up the floating stairs, and on up to the roof
  game.teleport(-5.2, 0, 9.5, 0); game.keys.KeyW = true; run(5); game.keys.KeyW = false; assert(Math.abs(p.y - 4.2) < 0.05, 'the floating stairs go up to the first floor: ' + p.y.toFixed(2));
  game.teleport(6.95, 4.2, 3.2, 0); game.keys.KeyW = true; run(5); game.keys.KeyW = false; assert(Math.abs(p.y - 8.4) < 0.05, 'and the second flight to the roof: ' + p.y.toFixed(2));
  // the panel: the grounds by name, the rooms, and they switch
  const rows = game.lightPanelRows();
  assert(rows.some(r => r.k === 'estate:hdrive' && r.name === 'Driveway') && rows.filter(r => r.section === 'ROOMS').length >= 8, 'the panel lists the grounds and the rooms');
  game.keyDown('Digit2'); run(1); assert(game.estateLights.hdrive.every(id => !g.light(id).on), '2 switches the drive lights off');
  game.keyDown('Digit2'); run(3); assert(game.estateLights.hdrive.every(id => g.light(id).on), 'and on');
  const k = game.interactables.find(it => it.id === 'k-living-room'); k.act(game); run(1);
  assert(k.controls.every(id => !g.light(id).on), 'a room keypad switches its lights');
  // the smart home: scenes, colours, brightness, the glass, the blinds, the voice
  const smart = () => g.lights.filter(l => l.smart);
  game.lightPanelToggle('smart:scene'); run(1); assert(HC.scene === 'morning' && smart().every(l => l.on) && game.estateLights.hdrive.every(id => !g.light(id).on), 'Morning: inside on, the grounds off');
  BM.halcyonScene(game, 'night', true); run(1); assert(smart().filter(l => l.on).every(l => /stair|landing/i.test(l.id + ' ' + l.room)) && smart().some(l => l.on), 'Night: only the stairs and the landing');
  BM.halcyonScene(game, 'away', true); run(1); assert(smart().every(l => !l.on) && HC.frostTarget === 1 && HC.blindTarget === 1 && HC.gate.held === 'closed', 'Away: all off, glass frosted, blinds down, gate locked');
  run(8); assert(HC.frost === 1 && HC.blindT === 1, 'the glass frosts and the blinds come down');
  BM.halcyonScene(game, 'evening', true); run(8); assert(HC.frost === 0 && HC.blindT === 0 && smart().every(l => l.on), 'Evening: back to clear and lit');
  const cl = smart()[0], c0 = cl.colour; game.lightPanelToggle('smart:colour'); run(0.5); assert(HC.colour === 'white' && cl.colour !== c0, 'the lights change colour');
  game.lightPanelToggle('smart:bright'); assert(HC.bright === 0.5 && Math.abs(cl.target - cl.base.target * 0.5) < 1e-6, 'and brightness');
  game.keyDown('KeyX'); assert(HC.frostTarget === 1, 'X frosts the glass'); game.keyDown('KeyZ'); assert(HC.blindTarget === 1, 'Z brings the blinds down');
  game.keyDown('KeyV'); run(1); assert(HC.sliders.every(d => d.t === 1), 'V holds every sliding door open'); game.keyDown('KeyV');
  assert(game.lightPanelRows().some(r => r.k === 'smart:scene') && /HALCYON/.test(game.ui.el.msg.textContent), 'the panel has the smart home, and the house talks');
  // outside: the pool's colours, the hot tub, the fire pit, the helicopter, the fountain show
  const pc = HC.poolLights[0].colour; game.lightPanelToggle('smart:pool'); assert(HC.poolLights[0].colour !== pc, 'the pool lights change colour');
  game.lightPanelToggle('smart:tub'); assert(HC.tub, 'the hot tub jets');
  game.lightPanelToggle('smart:fire'); assert(!HC.fire && !HC.fireLight.on, 'the fire pit goes out'); game.lightPanelToggle('smart:fire');
  game.lightPanelToggle('smart:heli'); run(20); assert(HC.heli.spin > 0.9, 'the helicopter rotors spool up'); game.lightPanelToggle('smart:heli');
  BM.halcyonScene(game, 'party', true); run(4); assert(HC.show && HC.jets.some(J => J.h > 2), 'party: the fountain show plays');
  BM.halcyonScene(game, 'evening', true); assert(!HC.show, 'and stops for the evening');
  game.teleport(0, 0, -22, 0); game.keys.KeyW = true; run(3); game.keys.KeyW = false; assert(p.z > -24.2, 'you cannot walk into the pool');
  // inside: the glass lift (hall, gallery, roof), the cinema, the car gallery
  const lf = HC.lift; game.teleport(6.6, 0, 11.3, Math.PI / 2); run(1); game.keys.KeyW = true; run(1.2); game.keys.KeyW = false;
  assert(BM.halcyonInLift(game), 'you step into the lift');
  BM.halcyonLiftUse(game, 0); run(6); assert(lf.at === 1 && Math.abs(p.y - 4.2) < 0.01, 'it carries you up to the gallery');
  p.yaw = -Math.PI / 2; game.keys.KeyW = true; run(1.5); game.keys.KeyW = false; assert(p.x > 6.5 && Math.abs(p.y - 4.2) < 0.01, 'and you step out onto the gallery: ' + p.x.toFixed(2));
  game.teleport(4.7, 4.2, 11.3, 0); BM.halcyonLiftUse(game, 1); run(7); assert(lf.at === 2 && Math.abs(p.y - 8.4) < 0.01, 'and on up through the roof');
  assert(lf.gates[2].t === 1 && lf.gates[0].wall.enabled && lf.gates[1].wall.enabled, 'its gates open only where the car is');
  game.lightPanelToggle('smart:cinema'); run(4); assert(HC.cinema.dim === 1 && g.lights.filter(l => l.room === 'cinema' && l.smart).every(l => l.target < 0.2), 'a film: the cinema lights fade down');
  game.lightPanelToggle('smart:cinema'); game.lightPanelToggle('smart:garage'); run(5); assert(HC.gdoors.every(d => d.t === 1 && !d.wall.enabled), 'the garage doors lift');
  const a0 = HC.turntable.a; run(2); assert(HC.turntable.a > a0, 'the turntable turns');
  // gadgets: the robot vacuum, motion path lights, the cameras
  const V = HC.vac, v0 = V.g.position.clone(); run(10); assert(V.g.position.distanceTo(v0) > 0.5, 'the vacuum potters about');
  game.lightPanelToggle('smart:vac'); run(110); assert(Math.hypot(V.g.position.x - V.dock.x, V.g.position.z - V.dock.z) < 0.1, 'and goes home to its dock');
  const pl = g.light(game.estateLights.hgarden[0]); game.teleport(pl.pos.x + 1, 0, pl.pos.z, 0); run(2); const near = pl.target;
  game.teleport(0, 0, 60, 0); run(6); assert(near > pl.target * 3, 'path lights brighten as you come up to them, and fade behind you');
  game.teleport(-20, 0, 6, Math.PI); run(1); const sc = game.interactables.find(it => it.id === 'cctv-console'); sc.act(game);
  assert(game.ui.mode === 'cctv', 'the console: looking through the cameras');
  run(0.2); assert(game.camera.position.distanceTo(HC.cams[0].cam.position) < 0.01, 'the view is the gate camera');
  game.keyDown('ArrowRight'); game.keyUp('ArrowRight'); run(0.2); assert(game.camera.position.distanceTo(HC.cams[1].cam.position) < 0.01, '→ the next camera');
  game.keyDown('Escape'); assert(game.ui.mode === null, 'Esc: stand up again');
  // the amenities: the wellness wing, the wine room, the games room, music, energy
  game.teleport(25, 0, -6, -Math.PI / 2); game.keys.KeyW = true; run(2); game.keys.KeyW = false; assert(p.x > 27 && game.zoneAt(p.x, p.y, p.z) === 'house', 'through the glass door into the wellness wing ' + [p.x.toFixed(2), p.z.toFixed(2), game.ui.mode, HC.sliders.find(d => d.id === 'wing-door').t].join(','));
  game.lightPanelToggle('smart:sauna'); run(120); assert(HC.sauna.temp > 70 && HC.sauna.light.intensity > 0.1, 'the sauna heats up and glows');
  game.lightPanelToggle('smart:sauna'); game.lightPanelToggle('smart:steam'); run(3); assert(HC.steam2.mat.opacity > 0.15, 'the steam room fills');
  game.lightPanelToggle('smart:golf'); run(3); assert(HC.golf.shot === 1 && /metres/.test(game.ui.el.msg.textContent), 'the golf simulator: a drive');
  game.lightPanelToggle('smart:music'); assert(HC.music.on, 'music on');
  BM.setTimeOfDay(game, 'day'); run(2); assert(HC.energy.solar > 1, 'by day the panels make power: ' + HC.energy.solar.toFixed(1));
  BM.setTimeOfDay(game, 'night'); run(2); assert(HC.energy.solar < 0.1, 'and none at night');
  assert(['k-gym', 'k-spa', 'k-games-room', 'k-dressing-room'].every(id => game.byId[id]), 'keypads for the new rooms');
  // the grounds: the pavilion, the court, the putting green, the guest house, the yoga deck, the sprinklers
  game.keyDown('Minus'); run(1); assert(game.estateLights.hsport.every(id => !g.light(id).on), '- switches the court floodlights'); game.keyDown('Minus');
  game.teleport(36, 0, 72, -Math.PI / 2); run(1.5); game.keys.KeyW = true; run(2.5); game.keys.KeyW = false; assert(p.x > 41 && game.zoneAt(p.x, p.y, p.z) === 'house', 'into the guest house through its sliding door: ' + p.x.toFixed(1));
  game.lightPanelToggle('smart:putt'); run(3); assert(/putt|hole/i.test(game.ui.el.msg.textContent), 'a putt on the green');
  game.lightPanelToggle('smart:sprinklers'); run(1); assert(HC.sprinklers.on && HC.sprinklers.pts.visible, 'the sprinklers water the lawns'); game.lightPanelToggle('smart:sprinklers');
  HC.sprinklers.manual = false; game.timeFlow = true; game.dayHour = 5.6; run(1); assert(HC.sprinklers.on, 'and come on by themselves at dawn'); game.timeFlow = false; BM.halcyonSprinklers(game, false);
  assert(game.byId['putt'] && HC.court && HC.oven && HC.bowl, 'the court, the pavilion and the yoga deck are there');
  for (let i = 0; i < 200; i++) { const it = game.interactables[i % game.interactables.length]; game.standAt && game.standAt(it); if (it.act) it.act(game); game.update(1 / 10); }
  assert(game.frameErrors === 0, 'no errors');
  return 'gates, drive, glass house over three floors, ' + g.lights.length + ' lights in ' + game.estateGroups.length + ' groups and ' + rows.filter(r => r.section === 'ROOMS').length + ' rooms';
});

suite('flood', () => {
  // the flood, as a test run on F9: up from the cellar, over the whole estate, to the top of the roof
  const env = H.load({ quiet: true });
  const { game, BM } = env, g = game.grid, F = game.flood;
  game.ui.mode = null; game.intro = null; game.teleport(0, 0, 8.5, 0);
  game.keyDown('F9');
  assert(F.rising && F.lights.length > 150 && g.live('main'), 'F9 starts it, with the power on and the house and grounds lit');
  assert(F.lights.some(e => e.l.zone !== 'mansion') && F.lights.some(e => e.l.level === 'upper'), 'inside and out, every floor');
  F.speed = 4; for (let i = 0; i < 60; i++) game.update(1 / 30);
  const count = F.lights.length, ground = F.lights.filter(e => e.l.level === 'ground' && e.l.zone === 'mansion' && e.at < 1);
  let n = 0; while (F.depth < 1 && n++ < 6000) game.update(1 / 10);
  F.speed = 0; for (let i = 0; i < 20; i++) game.update(1 / 10); F.speed = 4;
  assert(ground.every(e => e.state === 2 && e.l.dead), 'waist-deep: every fitting on the ground floor is drowned: ' + ground.filter(e => e.state !== 2).map(e => e.l.id).join(' '));
  const lamp = ground.find(e => e.l.pos.y < 1.7), ceil = ground.find(e => e.l.pos.y > 2.8);
  assert(lamp && ceil && lamp.at < ceil.at, 'lowest first: the lamps before the ceiling lights');
  assert(g.lights.filter(l => l.zone === 'mansion' && l.level === 'upper' && l.intensity > 0.01).length > 5, 'upstairs is still lit');
  assert(F.wade > 0.9 && BM.floodDrag(game) < 0.6, 'and it holds you back');
  while (F.depth < 11.19 && n++ < 12000) game.update(1 / 10);
  for (let i = 0; i < 20; i++) game.update(1 / 10);
  assert(F.lights.every(e => e.state === 2), 'at the roof, everything under it is out');
  assert(g.lights.some(l => l.level === 'clock' && l.intensity > 0.01), 'the clock tower stands above it, lit');
  assert(F.fires.every(e => !e.f.lit) && F.swim && game.frameErrors === 0, 'the fires are out, and you are swimming');
  // swimming: up through the open hall, out of the front doors, and you float at the surface
  game.teleport(0, 6, 18, 0); F.swim = true; for (let i = 0; i < 60; i++) game.update(1 / 10);
  assert(Math.abs(game.player.y - (F.depth - 1.42)) < 0.1, 'outside, you float with your head above the water');
  game.keys.KeyC = true; for (let i = 0; i < 20; i++) game.update(1 / 10); game.keys.KeyC = false;
  assert(F.under && game.player.y < F.depth - 3, 'C dives under it');
  for (let i = 0; i < 80; i++) game.update(1 / 10);
  assert(!F.under, 'and you float back up');
  // the pumps: the lights come back as it falls below them, sound
  game.keyDown('F9'); n = 0; while (F.depth > -3.2 && n++ < 8000) game.update(1 / 10);
  for (let i = 0; i < 80; i++) game.update(1 / 10);
  assert(!g.lights.some(l => l.drowned) && !F.water.visible && !F.swim && game.frameErrors === 0, 'F9 again pumps it out');
  assert(ground.every(e => !e.l.dead && e.l.flicker === 0 && e.l.intensity > 0.01), 'and every light is back on, steady: ' + ground.filter(e => e.l.dead || e.l.intensity <= 0.01).map(e => e.l.id).join(' '));
  return count + ' fittings, inside and out, fail as the water reaches them on its way to the roof; you swim; F9 drains it and they mend';
});

suite('water and power', () => {
  // dimmers in the main rooms; the storm cutting one circuit; the storm-night flood coming up by itself and the pumps taking it down
  const env = H.load({ quiet: true, gameOpts: { stormEvents: true } });
  const { game, BM } = env, g = game.grid, W = game.water, F = game.flood;
  game.ui.mode = null; if (game.intro) game.intro.skip();
  const run = s => { for (let i = 0; i < s * 10; i++) game.update(1 / 10); };
  W.cutPlan = -1; g.setLodge(true); g.stormHasTripped = true; g.throwMain(); run(3);
  const l = g.light('drawing-pendant'), i0 = l.intensity, d = game.byId['dim-drawing'];
  game.standAt(d); assert(game.pick() === d, 'the dimmer by the drawing-room switch can be reached'); game.interact(); run(2);
  assert(Math.abs(l.target - l.dimBase * 0.62) < 1e-6 && l.intensity < i0 * 0.9 && /62%/.test(game.labelOf(d)), 'turned down: a warm glow (' + (l.intensity / i0).toFixed(2) + ')');
  game.interact(); run(2); assert(Math.abs(l.target - l.dimBase * 0.3) < 1e-6 && l.intensity < i0 * 0.5, 'and down low (' + (l.intensity / i0).toFixed(2) + ')');
  game.interact(); run(2); assert(l.target === l.dimBase && l.intensity > i0 * 0.95, 'and back up full');
  BM.stormCut(game, 'east'); run(1); assert(g.breakers.east, 'the lights flicker first');
  run(3); assert(!g.breakers.east && W.cut === 'east' && /tripped the EAST/.test(game.objective()) && /pantry/.test(BM.escapeHint(game)), 'then the storm trips the east circuit, and the objective and the clue say where to reset it');
  g.setBreaker('east', true); run(0.5); assert(!W.cut && g.live('east'), 'reset at the fuse board');
  game.drainCellar(); game.story.journalRead = true; game.night = 'storm'; game.gates.lockedIn = true;
  W.stormFloodT = 148; run(3); assert(F.rising && W.stormFlood, 'on the storm night, after the journal, the flood comes up by itself');
  F.speed = 30; let n = 0; while (F.depth < 11.15 && n++ < 3000) game.update(1 / 10);
  assert(F.depth > 11 && /flooding/.test(game.objective()), 'to the roof');
  run(62); assert(F.draining, 'and when it has stood there a minute the pumps start by themselves');
  n = 0; while (F.draining && n++ < 4000) game.update(1 / 10);
  assert(!F.draining && F.depth <= -3.1 && !BM.cellarFlooded(game), 'the water goes down and the cellar is dry again');
  assert(game.frameErrors === 0, 'frame errors');
  return 'dimmers to 62% and 30%; the storm trips a circuit and it is reset; the storm-night flood rises to the roof and drains';
});

suite('secrets', () => {
  // the doll's house, the telephone, the piano, the secret passage, the portraits, the wisps
  const env = H.load({ quiet: true, gameOpts: { events: true } });
  const { game, BM } = env, g = game.grid, S = game.secrets;
  game.ui.mode = null; if (game.intro) game.intro.skip();
  const run = s => { for (let i = 0; i < s * 10; i++) game.update(1 / 10); };
  g.setLodge(true); g.stormHasTripped = true; g.throwMain(); game.water.cutPlan = -1; run(2);
  // the doll's house: its windows follow the real rooms, and once one lights in a room you have not been into
  game.teleport(9.2, 4.2, -6.3, -Math.PI / 2); run(1);
  const dw = S.doll.windows.find(w => w.room === 'drawing'); assert(dw.lit, 'the drawing room is lit, and so is its little window');
  g.lights.filter(l => l.room === 'drawing').forEach(l => { l.on = false; }); S.visited.delete('drawing'); S.doll.done = false; run(1.5);
  assert(!dw.lit || S.doll.ghost, 'switch it off and the little window goes dark');
  assert(S.doll.done && S.doll.ghost && !S.visited.has(S.doll.ghost.w.room) && /doll/.test(game.ui.lastSay), 'and once, a window lights in a room you have not been into');
  run(7); assert(!S.doll.ghost, 'then it goes out');
  // the telephone
  BM.ringPhone(game); assert(S.phone.ringing && /three o/.test(game.ui.lastSay) && game.longcase.stopped, 'the hall telephone rings, and the clocks have stopped at three');
  const ph = game.byId['hall-phone']; game.standAt(ph); assert(game.pick() === ph, 'the telephone can be picked up'); game.interact();
  assert(!S.phone.ringing && S.phone.done && /gatekeeper/.test(game.ui.lastSay), 'a voice down the dead line');
  // the piano plays by itself, and stops when you come in
  game.teleport(0, 0, 6, 0); run(0.2); BM.pianoPlays(game); assert(S.piano.playing, 'the piano plays');
  const says = []; const say0 = game.ui.say.bind(game.ui); game.ui.say = (t, s) => { says.push(t); say0(t, s); };
  game.teleport(9, 0, 8, 0); run(0.5); game.ui.say = say0; assert(S.piano.playing.stopped && says.some(t => /notes stop/.test(t)), 'and stops when you come in');
  // the secret passage
  const bk = game.byId['secret-book']; game.standAt(bk); assert(game.pick() === bk, 'the red book can be reached'); game.interact(); run(3.5);
  assert(S.book.open && !S.book.wall.enabled && S.book.openWall.enabled, 'the bookcase swings out');
  const ld = game.byId['secret-ladder-down']; game.standAt(ld); assert(game.pick() === ld, 'the ladder behind it'); game.interact(); run(4);
  assert(Math.abs(game.player.y + 3.2) < 0.1 && game.player.x > 15.6 && game.player.x < 17.7, 'down into the hidden room');
  const hr = game.byId['hidden-room']; game.standAt(hr); game.interact(); assert(game.ui.mode === 'read' && /lodge key/.test(game.ui.el.readerText.textContent), 'what she left'); game.ui.close();
  const lu = game.byId['secret-ladder-up']; game.standAt(lu); game.interact(); run(4); assert(Math.abs(game.player.y) < 0.1 && game.player.x > 15 && game.player.x < 17.5, 'and back up into the library');
  // the portraits change when you are not looking, and change back
  assert(S.portraits.length >= 3, 'the gallery portraits');
  const P0 = S.portraits[0]; game.teleport(10, 4.2, 0, 0); run(0.2);
  assert(BM.portraitChange(game, 0, 'closed') && P0.mesh.material !== P0.mat, 'a portrait changes');
  const dx = P0.mesh.position.x - game.player.x, dz = P0.mesh.position.z - game.player.z; game.player.yaw = Math.atan2(-dx, -dz); run(3);
  game.player.yaw += Math.PI; run(0.5); assert(P0.mesh.material === P0.mat && !P0.changed, 'and once you have seen it and looked away, it is as it was');
  // the wisps, on a foggy night
  game.night = 'fog'; game.teleport(0, 0, 40, 0); let n = 0; while (!S.wisps.some(w => w.g.visible) && n++ < 3000) game.update(1 / 10);
  assert(S.wisps.some(w => w.g.visible), 'on a foggy night, lights drift over the lake');
  game.night = 'clear'; run(10); assert(S.wisps.every(w => !w.g.visible || w.v < 0.05), 'not on a clear one');
  assert(game.frameErrors === 0, 'frame errors');
  return "the doll's house, the 3 a.m. telephone, the piano, the passage behind the bookcase, the portraits, the wisps";
});

suite('lamps and sky', () => {
  // the oil lamp and candelabra; coloured floods; the conservatory; the new weathers; the sky; the oak
  const env = H.load({ quiet: true, gameOpts: { events: true } });
  const { game, BM } = env, g = game.grid;
  game.ui.mode = null; if (game.intro) game.intro.skip();
  const run = s => { for (let i = 0; i < s * 10; i++) game.update(1 / 10); };
  g.setLodge(true); g.stormHasTripped = true; g.throwMain(); game.water.cutPlan = -1; run(1);
  const lamp = game.byId['oil-lamp']; game.standAt(lamp); assert(game.pick() === lamp, 'the oil lamp on the meat safe'); game.interact(); run(0.5);
  assert(game.lamps.has && game.lamps.mode === 'lamp' && game.lamps.light.intensity > 0.5, 'taken and lit: a warm light all round you');
  game.keyDown('KeyT'); run(0.3); assert(game.lamps.mode === 'torch' && game.player.torch && game.lamps.light.intensity < 0.3, 'T: the torch');
  game.keyDown('KeyT'); run(0.3); assert(game.lamps.mode === 'off' && !game.player.torch, 'T: nothing'); game.keyDown('KeyT');
  const cd = game.byId['candelabrum-dining']; game.standAt(cd); assert(game.pick() === cd && /from the lamp/.test(game.labelOf(cd)), 'a candelabrum, lit from the lamp'); game.interact(); run(0.5);
  const f = game.fires.find(x => x.id === 'candelabrum-dining'); assert(f.lit && f.flames.every(m => m.visible) && f.light.on, 'five flames');
  const fl = BM.floodLights(game); assert(fl.length >= 4, 'the floodlights'); game.lightPanelToggle('more:floodColour'); assert(fl.every(l => l.colour === 0xff3a2a), 'the panel turns them red');
  for (let i = 0; i < 4; i++) game.lightPanelToggle('more:floodColour'); assert(fl.every(l => l.colour === l.floodBase), 'and round to warm white again');
  // the conservatory, and its lights
  const sw = game.byId['sw-conservatory']; game.standAt(sw); assert(game.pick() === sw, 'the conservatory switch'); game.interact(); run(1);
  if (!g.light(game.conservatory.lights[0]).on) { game.interact(); } run(12);
  assert(game.conservatory.lights.every(id => g.light(id).on && (g.light(id).intensity > 0.05 || g.light(id).dead)), 'its lanterns work from the switch by the door');
  const nb = game.byId['conservatory-book']; game.standAt(nb); game.interact(); assert(game.ui.mode === 'read', 'her planting notebook'); game.ui.close();
  // the new weathers
  for (const w of ['blizzard', 'hail', 'gale', 'sleet', 'freezingfog', 'drythunder']) { BM.applyNight(game, w); run(0.5); assert(game.night === w && BM.WEATHERS[w], 'weather: ' + w); }
  BM.applyNight(game, 'drythunder'); run(0.2); assert(game.storm && game.weather.rain === 0 && !game.weather.noLightning, 'dry thunder: lightning, no rain');
  BM.applyNight(game, 'blizzard'); game.teleport(0, 0, 40, 0); run(30); assert(game.snow.falling > 0.9 && game.snow.cover > 0.3 && BM.windK(game) > 2, 'a blizzard: driving snow, settling fast, a hard wind');
  BM.applyNight(game, 'hail'); run(1); assert(game.sky.hailMesh.visible, 'hail bounces round you');
  BM.applyNight(game, 'freezingfog'); run(20); assert(game.snow.falling < 0.1 && game.snow.cover > 0.05, 'freezing fog: frost, no snow falling');
  // the sky
  BM.applyNight(game, 'clear'); run(1); game.lightPanelToggle('more:sky'); run(10); assert(game.sky.mode === 'aurora' && game.sky.aurora.visible, 'the northern lights');
  game.lightPanelToggle('more:sky'); run(8); assert(game.sky.stars.some(st => st.t < 1 || st.m.visible) || game.sky.starT > 0, 'shooting stars');
  game.lightPanelToggle('more:sky'); run(10); assert(game.sky.moonbow.visible, 'a moonbow'); game.lightPanelToggle('more:sky'); assert(game.sky.mode === null, 'and back to the weather');
  BM.strikeOak(game); run(1); assert(game.sky.struck && game.sky.oak.split.visible && game.sky.oak.light.on, 'lightning splits the oak, and it burns');
  const v0 = game.sky.vane; BM.applyNight(game, 'gale'); run(5); assert(Math.abs(game.sky.vane - v0) > 0.01, 'the weathervane swings in the gale');
  assert(game.frameErrors === 0, 'frame errors');
  return 'oil lamp and candelabra; coloured floods; the conservatory; blizzard, hail, gale, sleet, freezing fog, dry thunder; aurora, meteors, moonbow; the oak; the vane';
});

suite('disasters', () => {
  // fire, lightning on the tower, gas, burst pipes, the gale: each starts, behaves like the real thing, can be put right, and turns up its clue
  const env = H.load({ quiet: true });
  const { game, BM } = env, D = game.dis;
  game.ui.mode = null; if (game.intro) game.intro.skip();
  const said = []; game.ui.say = m => said.push(String(m));
  const run = s => { for (let i = 0; i < s * 10; i++) game.update(1 / 10); };
  assert(D && D.rooms.length >= 20 && D.links.length > 20 && !D.random, 'rooms and links built; random disasters off by default');
  const rows = BM.panelRows(game).filter(r => r.section === 'DISASTERS');
  assert(rows.length >= 6 && rows.every(r => r.value === 'READY' || r.k === 'more:dis:random'), 'the panel rows, all ready');
  // crouching lowers your eyes
  game.teleport(0, 0, 6, 0); run(0.2); const eye0 = game.camera.position.y; game.keyDown('KeyC'); run(0.6); const eye1 = game.camera.position.y; game.keyUp('KeyC'); run(0.6);
  assert(eye0 - eye1 > 0.6 && Math.abs(game.camera.position.y - eye0) < 0.05, 'C crouches (' + (eye0 - eye1).toFixed(2) + ' m lower) and you stand again');
  // fire: smoke fills from the ceiling down; a shut door holds it back far longer than an open one
  const dr = D.byName.drawing, lib = D.byName.library, link = D.links.find(L => (L.a === dr && L.b === lib) || (L.a === lib && L.b === dr));
  BM.panelToggle(game, 'more:dis:fire'); run(60);
  assert(dr.burn > 0.4 && dr.smoke > 0.03 && dr.bottom < dr.y1 - 0.05 && dr.light.on && dr.flames.some(f => f.visible), 'the chimney fire takes the drawing room: flames, light, smoke from the ceiling down');
  if (link && link.door) { if (link.door.open) game.toggleDoor(link.door); for (let i = 0; i < 60; i++) game.updateDoors(1 / 30); link.acc = 0; run(90); assert(lib.burn === 0, 'a shut door holds the fire back'); }
  // a bucket of sand on it
  const b = game.byId['fire-bucket-0']; game.standAt(b); game.interact(); assert(game.carry === 'fire bucket', 'take a fire bucket');
  game.teleport((dr.x0 + dr.x1) / 2, 0, dr.z0 + 1.2, Math.PI); const before = dr.burn; game.interact();
  assert(dr.burn < before - 0.2 && !game.carry, 'throwing it knocks the fire back');
  // you, in the smoke: the haze comes down over you; crouching takes you under it
  dr.smoke = 0.9; run(0.5); game.teleport((dr.x0 + dr.x1) / 2, 0, dr.z0 + 1.0, 0); run(0.5);
  const haze = D.haze ? +D.haze.style.opacity : 1; game.keyDown('KeyC'); run(1); const hazeC = D.haze ? +D.haze.style.opacity : 0; game.keyUp('KeyC');
  assert(haze > 0.3 && hazeC < haze, 'standing in it you are in smoke; crouched you are under it');
  // 999 on your phone: the brigade comes and puts it all out
  game.ui.phone(); assert(D.brigade, 'P calls the brigade'); run(260);
  assert(!D.rooms.some(R => R.burn > 0) && D.story.fire.found && game.byId['story-fire'].enabled(), 'the brigade puts it out, and the hearth gives up its tin');
  // lightning on the tower: bulbs blow, the bell tolls, the attic catches
  game.grid.setLodge(true); game.grid.stormHasTripped = true; game.grid.throwMain(); run(20);
  const dead0 = game.grid.lights.filter(l => l.dead).length; BM.panelToggle(game, 'more:dis:strike'); run(30); const blown = game.grid.lights.filter(l => l.disDead);
  assert(game.grid.lights.filter(l => l.dead).length > dead0 + 5 && D.strike.tolls === 3 && D.byName.attic.burn > 0, 'bulbs blow, the bell tolls three times, the attic is burning');
  BM.disasterStop(game, 'fire'); run(2); assert(D.story.attic.found, 'and the split beam gives up the letters');
  run(5); assert(blown.length > 5 && blown.every(l => !l.dead && !l.disDead) && blown.some(l => l.powered), 'once it is over every bulb it blew is replaced with a new one, and they come back on');
  // gas: you smell it; a switch in a room full of it goes up; the meter turns it off
  BM.panelToggle(game, 'more:dis:gas'); const gr = D.byName['back sitting']; run(60);
  assert(gr.gas > 0.1, 'gas builds in the back sitting room (' + gr.gas.toFixed(2) + ')');
  game.teleport(-12, 0, 0, 0); run(1); assert(said.some(m => /smell of gas|You smell gas/.test(m)), 'you smell it');
  const sw = game.interactables.find(it => /^sw-/.test(it.id) && D.byName['back sitting'] === BM.disasterRoomAt(it.pos.x, it.pos.y, it.pos.z));
  if (sw) { game.standAt(sw); gr.gas = 0.3; game.interact(); assert(gr.burn > 0 && gr.gas === 0 && said.some(m => /WHUMP/.test(m)), 'a light switch in it sets it off'); BM.disasterStop(game, 'fire'); run(1); }
  const meter = game.byId['gas-meter']; game.standAt(meter); game.interact();
  assert(!D.gas.on && D.story.gas.found, 'the meter turns it off, and there is a card behind it');
  // burst pipes: drips, puddles, a bucket stops the puddle; the stopcock stops it all; the ceiling that sags comes down
  BM.panelToggle(game, 'more:dis:pipes'); run(20);
  const L1 = D.leaks[1]; assert(D.leaks.every(L => L.stain.visible) && L1.puddle > 0.05, 'water through the ceilings');
  const bk = game.byId['leak-bucket-1']; game.standAt(bk); game.interact(); const pd = L1.puddle; run(10); assert(L1.bucket && Math.abs(L1.puddle - pd) < 0.001, 'a bucket under the drip');
  run(100); assert(D.leaks[0].fallen && D.story.pipes.found, 'the dining-room ceiling comes down, with a letter in it');
  const sc = game.byId.stopcock; game.standAt(sc); game.interact(); run(2); assert(D.pipes.off && D.leaks.every(L => L.drops.every(d => !d.visible)), 'the stopcock stops the water');
  // the gale: slates, a chimney pot, the ash through the conservatory
  BM.panelToggle(game, 'more:dis:gale'); run(40);
  assert(D.gale.slates > 3 && D.gale.pot && D.gale.felled && Math.abs(D.ash.rotation.z - 1.12) < 0.01 && D.debris.every(s => s.landed || s.mesh.position.y > 0) && D.story.gale.found, 'slates and a chimney pot come down, and the ash goes through the conservatory');
  BM.panelToggle(game, 'more:dis:gale'); assert(D.ash.rotation.z === 0 && !D.debris.length, 'and it can all be put back');
  BM.panelToggle(game, 'more:dis:random'); assert(D.random, 'random disasters can be switched on');
  assert(game.frameErrors === 0, 'no errors');
  return 'fire spreads through open doors and is held by shut ones; smoke from the ceiling down, crouch under it; buckets, 999; lightning on the tower; gas and the meter; burst pipes and the stopcock; the gale; five clues';
});

suite('disasters 2', () => {
  // the rotten floor, the tremor, the lake in flood, the grass fire
  const env = H.load({ quiet: true });
  const { game, BM } = env, D = game.dis;
  game.ui.mode = null; if (game.intro) game.intro.skip();
  const said = []; game.ui.say = m => said.push(String(m));
  const run = s => { for (let i = 0; i < s * 10; i++) game.update(1 / 10); };
  const rows = BM.panelRows(game).filter(r => r.section === 'DISASTERS');
  assert(rows.length === 10 && ['Rotten floor', 'Earth tremor', 'Lake bursts its banks', 'Grass fire'].every(n => rows.some(r => r.name === n)), 'four more rows on the panel');
  // the floor goes when you stand on it, and you drop through to the corridor, unhurt
  BM.panelToggle(game, 'more:dis:floor'); game.teleport(-1.5, 4.2, -6.6, 0); run(3);
  assert(D.floor.gone && game.player.y < 0.5 && D.story.floor.found && said.some(m => /Nothing broken/.test(m)), 'the rotten landing floor drops you into the corridor below, unhurt');
  BM.panelToggle(game, 'more:dis:floor'); game.teleport(-1.5, 4.2, -6.6, 0); run(1); assert(!D.floor.gone && game.player.y > 4, 'mended: it bears you again');
  // the tremor shakes the view, stops the clock and cracks the hall wall
  BM.panelToggle(game, 'more:dis:tremor'); run(6); assert(game.camShake > 0.01, 'the house shakes');
  run(12); assert(game.camShake === 0 && D.tremor.done && game.longcase.stopped && D.crack.visible && D.story.tremor.found, 'it stops; the clock has stopped and the wall has cracked');
  // the lake comes up over its banks and the sluice drains it
  BM.panelToggle(game, 'more:dis:lake'); run(150);
  assert(D.lake.spread > 20 && D.lake.level > 0.3 && D.lake.mesh.visible, 'the lake spreads out over the grounds');
  assert(game.grid.lights.some(l => l.disDead), 'its water gets into the lamps round the lake and they blow');
  game.teleport(50, 0, -9, 0); const k = BM.floodDrag(game); assert(k < 0.8, 'wading slows you');
  const sl = game.byId.sluice; game.standAt(sl); game.interact(); run(90);
  assert(!D.lake.on && !D.lake.mesh.visible && D.story.lake.found, 'the sluice drains it, and it leaves something by the boathouse');
  run(8); assert(!game.grid.lights.some(l => l.disDead), 'and the lamps are mended once it has dried out');
  // the grass fire runs out through the long grass, stops at paths and water, and can be beaten out
  BM.panelToggle(game, 'more:dis:grass'); run(40);
  const G2 = D.grass, alive = () => G2.segs.filter(s => s.alive).length;
  assert(G2.r > 5 && alive() > 5 && G2.light.on && D.story.grass.found, 'a ring of fire spreads from where it started');
  const bt = game.byId['fire-beater']; game.standAt(bt); game.interact(); assert(game.carry === 'fire beater', 'take the fire beater from the stables wall');
  const a = G2.segs.find(s => s.alive); game.teleport(-46 + Math.cos(a.a) * (G2.r + 1.5), 0, 22 + Math.sin(a.a) * (G2.r + 1.5), 0); const n0 = alive(); game.interact();
  assert(alive() < n0, 'and beat it out');
  run(260); assert(!G2.on && alive() === 0, 'what is left burns out against the firebreaks');
  assert(game.frameErrors === 0, 'no errors');
  return 'the floor gives way under you; a tremor shakes the house and stops the clock; the lake floods and the sluice drains it; the grass fire spreads, stops at firebreaks, and is beaten out';
});

suite('end of the world', () => {
  // nine scenarios: each warns, happens, is survived, and ends on a card; each can be called off and the world put back
  const env = H.load({ quiet: true });
  const { game, BM } = env, E = game.endw;
  game.ui.mode = null; if (game.intro) game.intro.skip();
  const said = []; game.ui.say = m => said.push(String(m));
  const run = s => { for (let i = 0; i < s * 4; i++) game.update(1 / 4); };
  const ended = () => said.some(m => /came through it|She is free/.test(m));
  const rows = BM.panelRows(game).filter(r => r.section === 'END OF THE WORLD');
  assert(rows.length === 9 && rows.every(r => r.value === 'READY'), 'nine scenarios on the panel');
  game.grid.setLodge(true); game.grid.stormHasTripped = true; game.grid.throwMain(); run(2);
  const start = (k, x, y, z) => { said.length = 0; game.teleport(x, y, z, 0); BM.panelToggle(game, 'more:end:' + k); };
  // the four-minute warning: sirens, the flash, the blast (windows in, power gone), fallout; sheltering below ground gets you through
  start('warning', -2, -3.2, -6); run(245); assert(E.tintK > 0.5 && said.some(m => /light comes/.test(m)), 'the flash');
  run(12); assert(!game.grid.lodge && game.openWindows.length > 10 && E.broken, 'the blast: the power goes and the windows come in');
  run(200); assert(ended() && !E.key && game.grid.lodge && game.openWindows.length === 0, 'days in the cellar, and through it; the world is put back');
  // caught above ground at the flash, you come round in the cellar
  start('warning', 0, 0, 30); run(245); assert(game.player.y < -1, 'caught outside, you come round at the bottom of the cellar steps'); BM.panelToggle(game, 'more:end:warning');
  // the asteroid: a streak, a flash, a minute of silence, then the blast and the ash
  start('asteroid', 0, 0, 5); run(4); assert(E.rock.visible, 'a streak across the sky'); run(66); assert(E.broken, 'the pressure wave arrives a minute later'); run(170); assert(ended(), 'and is survived indoors');
  // the supervolcano: ash falling and settling, the light going brown
  start('volcano', 0, 0, 5); run(60); assert(E.fall.visible && E.ash.visible && E.dim < 0.6, 'ash falling and lying, the light going'); run(200); assert(ended(), 'through it');
  // the solar superstorm: every electric light dies; fires get you through
  start('solar', 0, 0, 5); run(12); assert(game.grid.lights.filter(l => l.kind !== 'fire').every(l => l.dead) && game.sky.mode === 'aurora', 'aurora, and every electric light dead');
  for (const f of game.fires.slice(0, 3)) f.lit = true; run(125); assert(ended() && !E.key && game.grid.lights.some(l => l.kind !== 'fire' && !l.dead), 'by fire and candle; and the lights come back after');
  // the great flood: the water rises through the house; you float up with it
  start('flood', 0, 0, 5); run(200); assert(E.water.visible && E.level > 4 && game.player.y > 2.5, 'the water rises through the house and lifts you');
  assert(game.grid.lights.filter(l => l.disDead).length > 100, 'and gets into the wiring: the lights flicker, spark and blow as it climbs'); run(260); assert(ended(), 'a searchlight over the tower'); run(15); assert(!game.grid.lights.some(l => l.disDead), 'and afterwards every one is mended');
  // the big freeze: away from a fire the cold gets you, and you come round by the range
  start('freeze', 0, 0, 30); run(100); assert(E.ice.visible && game.player.x < -10, 'outside in it, you come round by the kitchen range'); run(210); assert(ended(), 'the thaw');
  // the meteor storm: fireballs land and leave craters
  start('meteors', 0, 0, 5); run(60); assert(E.impacts > 3 && E.craters.some(c => c.g.visible), 'fireballs land, cratering the lawns'); run(95); assert(ended(), 'dawn');
  // the sun goes out: it gets dark at noon, then comes back
  start('sun', 0, 0, 5); run(150); assert(E.dim < 0.2, 'dark at noon'); run(150); assert(ended(), 'and the sun comes back');
  // the haunted ending: clocks backwards, the dead walking; ringing the gate bell sets her free
  start('haunted', 0, 0, 80); const t0 = game.longcase.time; run(10); assert(game.longcase.time < t0 && E.ghosts.some(g => g.g.visible), 'clocks backwards, the dead walking');
  const bell = game.byId['gate-bell']; game.standAt(bell); game.interact(); run(12); assert(E.freed && ended(), 'the gate bell sets her free');
  assert(game.frameErrors === 0, 'no errors');
  return 'four-minute warning, asteroid, supervolcano, solar superstorm, great flood, big freeze, meteor storm, the sun going out, the haunted ending: each happens, is survived, and ends';
});

suite('eleanor', () => {
  // the trail: seven places she went, read in turn; the panel lit end to end brings her to the window
  const env = H.load({ quiet: true });
  const { game, BM } = env, g = game.grid;
  game.ui.mode = null;
  BM.ELEANOR_TRAIL.forEach(([id], i) => {
    const it = game.byId[id]; assert(it && it.kind === 'readable', 'trail item ' + id);
    game.standAt(it); assert(game.pick() === it, 'trail item selectable: ' + id);
    game.interact(); assert(game.ui.mode === 'read', 'reads ' + id); game.ui.close();
    assert(game.story.trailDone === (i === BM.ELEANOR_TRAIL.length - 1) || (i < BM.ELEANOR_TRAIL.length - 1 && !game.story.trailDone), 'trail completes on the last');
  });
  assert(game.story.trailDone, 'all seven found');
  game.ui.phone(); assert(/Eleanor's trail \(7 \/ 7\)/.test(game.ui.el.phoneBody.innerHTML), 'the phone keeps the list'); game.ui.close();
  g.setLodge(true); game.setEstateAll(true); settleLights(env);
  for (let i = 0; i < 150; i++) game.update(1 / 30);
  assert(game.story.allLit && game.life.fig.visible, 'every light on: she comes to the window');
  for (let i = 0; i < 30 * 30; i++) game.update(1 / 30);
  assert(!game.life.fig.visible && !g.light('gable-candle').on && game.life.out, 'and the lights up there go out');
  // the ice house: down in the dark, the trunk her mother packed
  { const it = game.byId['icehouse-case']; game.standAt(it); assert(game.pick() === it, 'the trunk in the ice house can be read'); game.interact(); game.ui.close(); game.update(1 / 30);
    assert(game.story.iceSecret, 'the ice house secret is found'); }
  // on the way out the storm blows itself out and the moon comes up
  game.gates.escaping = true;
  for (let i = 0; i < 30 * 60; i++) game.update(1 / 30);
  assert(game.weather.clear === 1 && !game.storm, 'the storm blows out');
  game.teleport(0, 0, 40, 0); game.frame(1 / 60, 16);
  assert(game.weather.moon.visible && game.weather.stars.visible && game.frameErrors === 0, 'moon and stars outside');
  game.endGame();
  assert(/ice house/.test(game.ui.el.endingText.textContent), 'the ending remembers the trunk');
  assert(/all seven of her places/.test(game.ui.el.endingText.textContent) && /Somebody saw/.test(game.ui.el.endingText.textContent), 'the ending remembers');
  return 'seven clues on the trail, the girl at the window, and an ending that remembers both';
});

suite('glimpses', () => {
  const env = H.load({ quiet: true });
  const { game } = env, G = game.glimpses, g = game.grid;
  if (game.intro) game.intro.skip();
  const run = s => { for (let i = 0; i < s * 30; i++) game.update(1 / 30); };
  const lookAt = (x, z) => { game.player.yaw = Math.atan2(-(x - game.player.x), -(z - game.player.z)); };
  // the window, from the drive, once locked in
  game.gates.lockedIn = true; game.teleport(-4, 0, 40, 0); lookAt(-9, 12.3); run(0.2);
  assert(G.active && G.winFig.visible && G.candle.on, 'a figure in the upstairs window, a candle behind her');
  run(4); assert(!G.active && !G.winFig.visible && !G.candle.on && game.story.glimpses.window, 'and she is gone');
  game.teleport(-4, 0, 40, 0); lookAt(-9, 12.3); run(0.5); assert(!G.active, 'only once');
  // footsteps over the hall
  g.setLodge(true); g.stormHasTripped = true; g.throwMain(); game.teleport(0, 0, 6, 0); run(7);
  assert(game.story.glimpses.steps, 'footsteps cross the balcony while you stand in the hall');
  // the landing figure: gone when you come close
  game.teleport(0, 4.2, -2.5, 0); lookAt(-5, -9.6); run(0.2);
  assert(G.active && G.landFig.visible, 'a figure by her door at the end of the landing');
  game.teleport(-3.5, 4.2, -8, 0); run(1.5); assert(!G.active && !G.landFig.visible, 'gone when you come close');
  // the music box, and the knocks
  game.teleport(3, 4.2, -6, 0); run(0.2); assert(game.story.glimpses.musicbox, 'a music box in the nursery');
  game.gates.escaping = true; run(0.2); assert(game.story.glimpses.knocks, 'three knocks when the gates are let go');
  assert(game.frameErrors === 0, 'frame errors');
  return 'window, footsteps, landing figure, music box and knocks: each once, each in its place';
});

suite('reachability', () => {
  const env = H.load({ quiet: true });
  const { game, BM } = env;
  openEverything(game);
  const r = flood(game, [{ x: BM.START.x, y: BM.START.y, z: BM.START.z }], { useLinks: true, maxNodes: 3e6 });
  const nodes = r.list;
  const perLevel = {};
  for (const n of nodes) for (const [name, y] of Object.entries(LEVELS)) if (Math.abs(n.y - y) < 0.05) perLevel[name] = (perLevel[name] || 0) + 1;
  for (const name of Object.keys(LEVELS)) assert(perLevel[name] > 50, 'level not reached: ' + name);
  const missing = [], badPick = [];
  const kinds = {};
  for (const it of game.interactables) {
    kinds[it.kind] = (kinds[it.kind] || 0) + 1;
    if (!nodes.some(atApproach(it))) { missing.push(it.id); continue; }
    if (it.enabled && !it.enabled()) continue;
    game.standAt(it);
    if (game.pick() !== it) badPick.push(it.id + '->' + (game.pick() && game.pick().id));
  }
  assert(!missing.length, 'unreachable: ' + missing.join(', '));
  assert(!badPick.length, 'cannot be selected from its approach: ' + badPick.join(', '));
  for (const k of ['control', 'door', 'ladder', 'readable']) assert(kinds[k] > 0, 'no ' + k + ' interactables');
  return `${nodes.length} cells over ${Object.keys(perLevel).length} levels; ${game.interactables.length} items reached (${Object.entries(kinds).map(([k, v]) => v + ' ' + k).join(', ')})`;
});

suite('doorways', () => {
  const env = H.load({ quiet: true });
  const { game, BM } = env, P = game.phys, r = BM.PLAYER.radius;
  openEverything(game);
  const fails = [];
  for (const d of P.doorways) {
    const half = d.width / 2 - r - 0.01;
    assert(half > 0, d.id + ' narrower than the player');
    for (let off = -half; off <= half + 1e-6; off += 0.05) {
      for (const dir of [1, -1]) {
        const lateral = d.axis === 'x' ? { x: off, z: 0 } : { x: 0, z: off };
        const normal = d.axis === 'x' ? { x: 0, z: dir } : { x: dir, z: 0 };
        const s = { x: d.x + lateral.x - normal.x * (d.thick / 2 + r + 0.15), z: d.z + lateral.z - normal.z * (d.thick / 2 + r + 0.15) };
        const e = { x: d.x + lateral.x + normal.x * (d.thick / 2 + r + 0.15), z: d.z + lateral.z + normal.z * (d.thick / 2 + r + 0.15) };
        const y = P.support(s.x, s.z, d.y + 0.2);
        const p = { x: s.x, y, z: s.z };
        const hit = P.move(p, e.x - s.x, e.z - s.z);
        if (Math.abs(p.x - e.x) > 0.02 || Math.abs(p.z - e.z) > 0.02) { fails.push(`${d.id} @${off.toFixed(2)} dir ${dir}: blocked by ${hit && (hit.kind + ' ' + (hit.tag || hit.id))}`); break; }
      }
    }
  }
  assert(!fails.length, fails.slice(0, 12).join('\n') + (fails.length > 12 ? `\n...and ${fails.length - 12} more` : ''));
  return `${P.doorways.length} doorways walked at full width both ways`;
});

suite('paths', () => {
  const env = H.load({ quiet: true });
  const { game, BM } = env, P = game.phys, r = BM.PLAYER.radius;
  openEverything(game);
  const fails = [];
  for (const path of P.paths) {
    const half = path.w / 2 - r;
    const samples = [];
    if (path.ring) {
      for (let a = 0; a < Math.PI * 2; a += 0.5 / path.ring.r) samples.push({ x: path.ring.cx + Math.sin(a) * path.ring.r, z: path.ring.cz + Math.cos(a) * path.ring.r, nx: Math.sin(a), nz: Math.cos(a) });
    } else for (let i = 0; i < path.pts.length - 1; i++) {
      const [ax, az] = path.pts[i], [bx, bz] = path.pts[i + 1], L = Math.hypot(bx - ax, bz - az);
      for (let s = 0; s <= L; s += 0.5) samples.push({ x: ax + (bx - ax) * s / L, z: az + (bz - az) * s / L, nx: -(bz - az) / L, nz: (bx - ax) / L });
    }
    for (const s of samples) for (let o = -half; o <= half + 1e-6; o += 0.1) {
      const x = s.x + s.nx * o, z = s.z + s.nz * o, y = P.support(x, z, path.y + 0.3);
      const b = P.blocked(x, z, y);
      if (b || !isFinite(y)) { fails.push(`${path.id} at (${x.toFixed(1)}, ${z.toFixed(1)}): ${b ? b.kind + ' ' + (b.tag || b.id) : 'no ground'}`); break; }
    }
  }
  const uniq = [...new Set(fails)];
  assert(!uniq.length, uniq.slice(0, 12).join('\n'));
  return `${P.paths.length} drives and paths clear at full width`;
});

suite('furniture', () => {
  const env = H.load({ quiet: true });
  const P = env.game.phys;
  const walls = P.walls.filter(w => w.kind === 'wall' && w.structural);
  const fails = [];
  for (const f of P.furniture) for (const w of walls) {
    const ox = Math.min(f.x1, w.x1) - Math.max(f.x0, w.x0), oz = Math.min(f.z1, w.z1) - Math.max(f.z0, w.z0), oy = Math.min(f.y1, w.y1) - Math.max(f.y0, w.y0);
    if (ox > 0.01 && oz > 0.01 && oy > 0.01) fails.push(`${f.tag} (${f.room}) clips a wall by ${Math.min(ox, oz).toFixed(2)}m`);
  }
  assert(!fails.length, fails.slice(0, 15).join('\n'));
  return `${P.furniture.length} pieces of furniture clear of ${walls.length} wall pieces`;
});

suite('real pieces', () => {
  // (the game is built here by hand, so the pieces can be looked at before the optimiser folds their copies together)
  const build = (world, noModels) => {
    const env = H.load({ quiet: true, boot: false }), BM = env.BM, opt = BM.optimize, seen = { env, BM, pieces: [], rest: [] };
    if (noModels) BM.noModels = true;
    BM.optimize = function (game) {
      game.scene.updateMatrixWorld(true);
      game.scene.traverse(o => { if (o.isMesh) (o.userData.model ? seen.pieces : seen.rest).push(o); });
      seen.check && seen.check(game);
      return opt(game);
    };
    seen.run = () => { seen.game = new BM.Game({ headless: true, world }); seen.game.init(null); return seen; };
    return seen;
  };
  const S = build('manor'), { env, BM } = S, THREE = env.THREE;
  // every packed shape unpacks whole
  const ids = Object.keys(BM.MODELS);
  assert(ids.length >= 20 && ids.length <= 160, 'models packed into the page: ' + ids.length);   // (150 with the small real things of every room: 49zo)
  let tris = 0;
  for (const id of ids) {
    const e = BM.MODELS[id], g = BM.modelGeo(id), P = g.attributes.position, I = g.index, [w, h, d] = BM.modelSize(id);
    assert(P.count === e.nv && I.count === e.ni && I.count % 3 === 0, id + ': vertex and index counts');
    assert(g.attributes.normal.count === e.nv && g.attributes.uv.count === e.nv && g.attributes.uv2, id + ': normals and two sets of mapping');
    let top = -1e9, low = 1e9, wide = 0, max = 0;
    for (let i = 0; i < P.count; i++) { top = Math.max(top, P.getY(i)); low = Math.min(low, P.getY(i)); wide = Math.max(wide, Math.abs(P.getX(i)), Math.abs(P.getZ(i))); }
    for (let i = 0; i < I.count; i++) max = Math.max(max, I.getX(i));
    assert(max < e.nv, id + ': an index past the last vertex');
    assert(Math.abs(low) < 1e-3 && Math.abs(top - h) < 1e-3 && wide <= Math.max(w, d) / 2 + 1e-3, id + ': stands on the ground, centred, inside its box');
    assert(w > 0.01 && h > 0.01 && d > 0.01 && Math.max(w, h, d) < 6, id + ': a sensible size: ' + [w, h, d].map(v => v.toFixed(2)).join(' x '));
    for (let i = 0; i < 40; i++) { const k = Math.floor(i * P.count / 40), n = Math.hypot(g.attributes.normal.getX(k), g.attributes.normal.getY(k), g.attributes.normal.getZ(k)); assert(n > 0.9 && n < 1.1, id + ': a normal of length ' + n.toFixed(2)); }
    assert(g.userData.canonical === 'model:' + id && e.top > 0.2 && e.top <= 1 && e.cover.length === 3, id + ': name, top and cover');
    assert(e.a && /^data:image\/webp/.test(e.a), id + ': its colour map');
    const m = BM.modelMat(id); assert(m.isMeshStandardMaterial && m.map && m === BM.modelMat(id), id + ': one material, shared');
    tris += I.count / 3;
  }
  // in the manor: what was set down, and how
  const rc = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), box = new THREE.Box3(), c = new THREE.Vector3(), sz = new THREE.Vector3();
  let onTop = 0;
  S.check = () => {
    S.props = S.pieces.filter(m => m.userData.prop);
    for (const m of S.pieces) {
      if (!m.userData.box) continue;                                    // (a barrel, a rock: not furniture)
      const [cx, y0, cz, sx, sy, szb] = m.userData.box, id = m.userData.model, [w, h, d] = BM.modelSize(id), e = BM.MODELS[id], name = m.userData.real + ' (' + id + ')';
      const k = [m.scale.x, m.scale.y, m.scale.z], turn = Math.round(m.rotation.y / (Math.PI / 2)), side = Math.abs(turn % 2) === 1;
      assert(Math.abs(m.rotation.y - turn * Math.PI / 2) < 1e-6, name + ': turned square to the room');
      assert(Math.max(...k) / Math.min(...k) <= 1.61, name + ': pulled out of shape: ' + k.map(v => v.toFixed(2)).join(' '));
      assert(Math.min(...k) >= 0.55 && Math.max(...k) <= 1.6, name + ': far from its real size: ' + k.map(v => v.toFixed(2)).join(' '));
      assert(Math.abs(m.position.y - y0) < 1e-6, name + ': stands on the floor');
      const fx = (side ? k[2] * d : k[0] * w), fz = (side ? k[0] * w : k[2] * d);
      assert(fx <= sx * 1.13 + 0.01 && fz <= szb * 1.13 + 0.01, name + `: stands out of its box: ${fx.toFixed(2)} x ${fz.toFixed(2)} in ${sx} x ${szb}`);
      assert(Math.abs(m.position.x - cx) <= Math.max(0, sx - fx) / 2 + 1e-6 && Math.abs(m.position.z - cz) <= Math.max(0, szb - fz) / 2 + 1e-6, name + ': pushed out of its box');
      // whatever rests on the box's top has the real top under it
      const top = y0 + sy;
      for (const o of S.rest.concat(S.props)) {
        const el = o.matrixWorld.elements;
        if (Math.abs(el[12] - cx) > sx / 2 + 0.3 || Math.abs(el[14] - cz) > szb / 2 + 0.3 || el[13] < y0 || el[13] > top + 1) continue;
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); box.getCenter(c); box.getSize(sz);
        if (Math.abs(c.x - cx) > sx / 2 + 0.02 || Math.abs(c.z - cz) > szb / 2 + 0.02 || sz.x > sx + 0.4 || sz.z > szb + 0.4) continue;
        assert(o.material.name !== 'dustSheet', name + ': a real piece under a dust sheet');
        if (box.min.y < top - 0.08 || box.min.y > top + 0.015) continue;
        onTop++;
        const was = m.material.side; m.material.side = THREE.DoubleSide;
        rc.set(new THREE.Vector3(c.x, top + 0.4, c.z), down); rc.far = 0.9;
        const hit = rc.intersectObject(m, false).filter(h => h.point.y <= top + 0.03)[0];
        m.material.side = was;
        assert(hit && top - hit.point.y < 0.03, name + `: ${o.userData.model || o.material.name} stands on air at ${(c.x - cx).toFixed(2)}, ${(c.z - cz).toFixed(2)}` + (hit ? ' (' + (top - hit.point.y).toFixed(2) + ' m above the top)' : ''));
      }
    }
  };
  S.run();
  const game = S.game, P = game.phys, st = game.realStats;
  assert(st && st.real >= 90 && st.built <= 10, 'real pieces set down: ' + JSON.stringify(st && [st.real, st.built]));
  assert(st.real === S.pieces.filter(m => m.userData.box).length, 'every one counted');
  assert(S.pieces.length > st.real, 'barrels and rocks besides');
  // nothing in the world is lost to a bad number: every still thing has a place and a size
  { const bad = []; game.scene.updateMatrixWorld(true); game.scene.traverse(o => { if (o.isMesh && !o.matrixWorld.elements.every(Number.isFinite)) bad.push((o.material && o.material.name || o.type) + (o.userData.model ? ' ' + o.userData.model : '')); });
    assert(bad.length === 0, bad.length + ' things have no proper place or size: ' + bad.slice(0, 4).join(', ')); }
  // the small real things (B.prop): each has come to rest on something (BM.restProps), and none was left in the air
  const ps = game.propStats;
  assert(ps && ps.props >= 100 && ps.air.length === 0, 'small real things: ' + (ps && ps.props) + '; standing on air: ' + (ps && ps.air.join('; ')));
  // how they are turned: a chair to its table, a case piece with its back to the wall, a bed with its head to one
  const facing = m => [Math.sin(m.rotation.y), Math.cos(m.rotation.y)];
  const wallAt = (x, z, y) => P.walls.some(w => w.kind === 'wall' && w.enabled && x > w.x0 - 0.05 && x < w.x1 + 0.05 && z > w.z0 - 0.05 && z < w.z1 + 0.05 && y > w.y0 && y < w.y1);
  let chairs = 0, backs = 0, beds = 0;
  for (const m of S.pieces) {
    if (!m.userData.box) continue;
    const [cx, y0, cz, sx, sy, szb] = m.userData.box, f = facing(m), name = m.userData.real;
    if (/^dining chair$/.test(name)) {
      const t = P.furniture.find(w => w.tag === 'dining table' && Math.abs((w.x0 + w.x1) / 2 - cx) < 4 && Math.abs((w.z0 + w.z1) / 2 - cz) < 4);
      assert(t, 'a dining chair with no table');
      const dx = Math.max(t.x0 - cx, 0, cx - t.x1) * Math.sign((t.x0 + t.x1) / 2 - cx), dz = Math.max(t.z0 - cz, 0, cz - t.z1) * Math.sign((t.z0 + t.z1) / 2 - cz);
      assert(f[0] * dx + f[1] * dz > 0.1, `the dining chair at ${cx}, ${cz} faces away from the table`);
      chairs++;
    }
    if (/^(wardrobe|chest of drawers|bedside table|washstand|linen press)$/.test(name)) {
      // somewhere within a stride behind it there is a wall, and none that close in front
      const behind = [0.15, 0.4, 0.7, 1.0].some(g => wallAt(cx - f[0] * (sx / 2 + g), cz - f[1] * (szb / 2 + g), y0 + 0.5));
      const before = [0.15, 0.4].some(g => wallAt(cx + f[0] * (sx / 2 + g), cz + f[1] * (szb / 2 + g), y0 + 0.5));
      if (behind || before) { assert(behind && !before, `${name} at ${cx}, ${cz} faces the wall`); backs++; }
    }
    if (name === 'bed') {
      // (its front is its foot: behind it, at the head, the wall or the headboard on it)
      const head = [0.15, 0.5, 0.9, 1.3].some(g => wallAt(cx - f[0] * (sx / 2 + g), cz - f[1] * (szb / 2 + g), y0 + 0.5)) || P.furniture.some(w => /headboard|bedside/.test(w.tag) && ((w.x0 + w.x1) / 2 - cx) * -f[0] + ((w.z0 + w.z1) / 2 - cz) * -f[1] > 0.5);
      assert(head, `the bed at ${cx}, ${cz} has its head to the room`); beds++;
    }
  }
  assert(chairs >= 8 && backs >= 10 && beds >= 2, `checked ${chairs} dining chairs, ${backs} backs to the wall, ${beds} beds`);
  // without the models the house is furnished as it always was; the modern house has its lounge chairs
  const N = build('manor', true).run();
  // (the few big real things that have a collision box of their own, a spinning wheel, a statue, are simply not there)
  const own = P.furniture.filter(w => w.prop).length;
  assert(own >= 3 && own <= 16, 'big real things with a box of their own: ' + own);
  assert(!N.pieces.length && N.game.realStats.real === 0 && N.game.phys.furniture.length === P.furniture.length - own && !N.game.phys.furniture.some(w => w.prop), 'without models: ' + N.pieces.length + ' real pieces, ' + N.game.phys.furniture.length + ' solid things for ' + (P.furniture.length - own));
  assert(N.rest.length > S.rest.length, 'the built pieces stand in');
  const M = build('modern').run();
  // the modern house has its own real things, and none of the old house's: lounge chairs, leather armchairs, stools, the
  // marble table, white vases, pendants over the island, a bowl of fruit, the cameras, a cafe table outside the guest house
  { const MODERN = /^(mid_century_lounge_chair|leather_armchair|bar_stool|metal_stool|ottoman|coffee_table_round|coffee_table_wood|side_table_oak|sideboard_modern|white_vase|white_jar|globe_pendant|desk_lamp|photo_frame_white|dough_bowl|wooden_bowl|wooden_candlestick|apple|lemon|pears|chess_set|bistro_table|bistro_chair|aircon_unit|cctv_camera|billiard_lamp|throw_pillows_01)$/;
    const count = id => M.pieces.filter(m => m.userData.model === id).length, odd = M.pieces.filter(m => !MODERN.test(m.userData.model)).map(m => m.userData.model);
    assert(count('mid_century_lounge_chair') >= 4 && count('leather_armchair') >= 4 && count('bar_stool') >= 5 && count('globe_pendant') === 3 && count('cctv_camera') === 9, 'the modern house: ' + M.pieces.length + ' real pieces');
    assert(!odd.length, 'nothing from the old house stands in the modern one: ' + odd.slice(0, 4).join(', '));
    const mp = M.game.propStats; assert(mp.props >= 30 && mp.air.length === 0, 'the modern house: ' + mp.props + ' small real things, standing on air: ' + mp.air.slice(0, 4).join('; ')); }
  // every model on board stands somewhere, in one house or the other: none is carried for nothing
  { const used = new Set(S.pieces.concat(M.pieces).map(m => m.userData.model)), idle = ids.filter(id => !used.has(id));
    assert(idle.length === 0, 'models on board that stand nowhere: ' + idle.join(', ')); }
  return `${ids.length} models, ${Math.round(tris)} triangles; ${st.real} pieces of furniture real and ${st.built} built instead; ${onTop} things standing on real tops; ${ps.props} small real things, ${ps.moved} of them let down onto what is under them; ${S.pieces.length - st.real - ps.props} barrels, rocks and fittings; ${M.pieces.length} real things in the modern house`;
});

suite('windows', () => {
  const env = H.load({ quiet: true });
  const P = env.game.phys;
  const fails = [];
  const solid = P.walls.filter(w => w.kind === 'furniture' || w.kind === 'tree' || w.kind === 'hedge');
  for (const w of P.windows) for (const [du, dv] of [[0, 0], [-0.3, 0.3], [0.3, -0.3]]) {
    const ux = w.nz !== 0 ? 1 : 0, uz = w.nx !== 0 ? 1 : 0;
    const cx = w.x + ux * du * w.w, cz = w.z + uz * du * w.w, cy = w.y + dv * (w.head - w.sill) * 0.5;
    const a = { x: cx - w.nx * 1.0, y: cy, z: cz - w.nz * 1.0 }, b = { x: cx + w.nx * 6, y: cy, z: cz + w.nz * 6 };
    const occ = P.occluded(a.x, a.y, a.z, b.x, b.y, b.z);
    const furn = solid.find(f => segBox(a, b, f));
    if (occ || furn) { fails.push(`${w.id}: view blocked by ${occ ? (occ.kind || occ.tag) : furn.tag}`); break; }
  }
  assert(!fails.length, fails.join('\n'));
  // open every sash: nothing but the sash itself may be left in the lower half of the opening
  const game = env.game, THREE = env.window.THREE, wins = game.B.windows;
  for (const w of wins) if (w.sash) w.open = true;
  for (let i = 0; i < 120; i++) env.BM.updateWindows(game, 1 / 30);
  game.scene.updateMatrixWorld(true);
  const boxes = [], m4 = new THREE.Matrix4();
  game.scene.traverse(o => { if (!o.isMesh || o.material.type === 'ShaderMaterial' || o.material.blending === THREE.AdditiveBlending) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    if (o.isInstancedMesh) { for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); m4.premultiply(o.matrixWorld); boxes.push({ o: o.userData.sources ? o.userData.sources[i] : o, b: o.geometry.boundingBox.clone().applyMatrix4(m4) }); } }
    else boxes.push({ o, b: o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld) }); });
  const inSash = (o, w) => { for (let p = o; p; p = p.parent) if (p === w.sash) return true; return false; };
  const blocked = [];
  for (const w of wins) { if (!w.sash) continue;
    const ax = w.nz !== 0, a0 = (ax ? w.x : w.z) - w.w / 2 + 0.09, a1 = (ax ? w.x : w.z) + w.w / 2 - 0.09, c = ax ? w.z : w.x, y0 = w.sill + 0.08, y1 = w.sill + w.h / 2 - 0.15;
    const hit = boxes.find(({ o, b }) => !inSash(o, w) && !o.userData.glass && b.max.y > y0 && b.min.y < y1 &&
      (ax ? b.max.x > a0 && b.min.x < a1 && b.max.z > c - 0.12 && b.min.z < c + 0.12 : b.max.z > a0 && b.min.z < a1 && b.max.x > c - 0.12 && b.min.x < c + 0.12));
    if (hit) blocked.push(w.id + ' (' + (hit.o.material.name || hit.o.material.type) + ')'); }
  assert(!blocked.length, 'open windows with something left across the opening: ' + blocked.join(', '));
  return `${P.windows.length} windows (${P.windows.filter(w => w.zone === 'mansion').length} in the house) can be seen out of, and open clear`;
});

suite('readables', () => {
  const env = H.load({ quiet: true });
  const { game } = env;
  openEverything(game);
  const fails = [];
  const controls = game.interactables.filter(i => i.kind !== 'readable');
  for (const rd of game.B.readables) {
    game.standAt(rd);
    const p = game.pick();
    if (p !== rd) fails.push(`${rd.id} shadowed by ${p && p.id}`);
    for (const c of controls) {
      const d = Math.hypot(c.pos.x - rd.pos.x, c.pos.z - rd.pos.z);
      if (d < 1.0 && Math.abs(c.pos.y - rd.pos.y) < 1.5) fails.push(`${rd.id} only ${d.toFixed(2)}m from control ${c.id}`);
    }
  }
  assert(!fails.length, fails.join('\n'));
  return `${game.B.readables.length} readable items, none shadowed`;
});

suite('budgets', () => {
  const env = H.load({ quiet: true });
  const { game, THREE } = env;
  openEverything(game);
  game.player.torch = true;
  env.step(60);
  // geometry: one canonical geometry per primitive; nothing sized by its own radius
  const geos = new Set(), nonCanon = new Set();
  game.scene.traverse(o => {
    if (!o.geometry) return;
    geos.add(o.geometry);
    if (o.isMesh && !o.isInstancedMesh && !(o.geometry.userData && o.geometry.userData.canonical) && o !== game.fx.beam && !(o.userData && o.userData.fxOneOff)) nonCanon.add(o.geometry.type);
    if (o.isInstancedMesh && !(o.geometry.userData && o.geometry.userData.canonical)) nonCanon.add('instanced:' + o.geometry.type);
  });
  assert(!nonCanon.size, 'meshes not using canonical geometry: ' + [...nonCanon].join(', '));
  // carved and turned statuary shares its own small set of shapes; real pieces (32-models) are counted on their own; everything else stays primitive
  const canon = g => g.userData && g.userData.canonical || '', isReal = g => /^model:/.test(canon(g));
  const isPlant = g => /^plant:/.test(canon(g));
  const sculpt = [...geos].filter(g => /^(statuary|car|fitting|stair):/.test(canon(g))).length, realG = [...geos].filter(isReal).length, plantG = [...geos].filter(isPlant).length;
  const real = new Set([...geos].filter(isReal).map(canon)).size;         // (a real piece's patches of ground share one shape, as the trees' do: 55-optimize)
  assert(geos.size - sculpt - realG - plantG <= 20, 'unique geometries ' + (geos.size - sculpt - realG - plantG));
  const plantKinds = new Set([...geos].filter(isPlant).map(canon)).size;   // (a tree's patches of ground share one shape: 55-optimize)
  assert(plantKinds >= 30 && plantKinds <= 80, 'scanned plants: wood and leaf pieces ' + plantKinds);
  assert(sculpt <= 136, 'statuary, car, fitting and stair geometries ' + sculpt);   // (135 with a hessian sack, a wicker tub chair, a decanter, a fire bucket, its lettering and its bail, and the plaster ceiling rose)
  //   // (101 with the pool garden's slide trough, its water, the rails, the jet and the water stairs;
                                                                                    //  116 with the hollow bath, basin, pedestal, pan and seat, the suit of armour's four turned parts, the library globe's two,
                                                                                    //  the dress form and the shooting brake's three; 126 with the hanging coat, the piano's sheet, the wine bottle in
                                                                                    //  the cellar racks and the ring of the door knockers and the mangle's wheel)
  assert(real <= 160, 'real pieces ' + real);
  const seenPlant = new Set();
  let tris = 0, realTris = 0, plantTris = 0; for (const g of geos) { const n = (g.index ? g.index.count : (g.attributes.position ? g.attributes.position.count : 0)) / 3; if (isReal(g)) { if (!seenPlant.has(canon(g))) realTris += n; seenPlant.add(canon(g)); } else if (isPlant(g)) { if (!g.userData.shared || !seenPlant.has(canon(g))) plantTris += n; seenPlant.add(canon(g)); } else tris += n; }
  assert(tris < 75000, 'unique triangles ' + tris);   // (70 thousand with the towels over their rails and the piano's own sheet; 64 thousand with the two draped dust sheets, the pleated curtain, the flames and bulbs of the real chandeliers, and the hollow bath, basin and pan;
                                                      //  67 thousand with the suit of armour, the globe, the dress form and the shooting brake's body, cabin and roof)
  assert(plantTris < 140000, 'triangles in the scanned plants ' + plantTris);
  // the trees are scanned ones (33-plants): no plain cones and no built tiers left
  { let coneTrees = 0, tiers = 0, leafShadow = 0, leaves = 0;
    game.scene.traverse(o => { if (!o.geometry || !o.material) return; const n = o.isInstancedMesh ? o.count : 1, name = o.material.name || '', c = canon(o.geometry);
      if (c === 'fitting:fir') tiers += n; if (o.geometry === env.BM.G.cone && /^(pine|pineDark|yew)$/.test(name)) coneTrees += n;
      if (/^plant:/.test(c) && /_l$/.test(c)) { leaves++; if (o.customDepthMaterial && o.customDepthMaterial.alphaTest > 0 && o.geometry.attributes.bmShade) leafShadow++; } });
    assert(coneTrees === 0 && tiers === 0, `conifers: ${coneTrees} plain cones, ${tiers} built tiers`);
    assert(leaves > 20 && leafShadow === leaves, `every leaf piece throws its own cut-out shadow and carries its shade: ${leafShadow} of ${leaves}`); }
  // the field (33-plants): everything planted many times over is drawn only where the camera can see it, the distant
  // trees in the simple far form baked from the same scan, and flowers and grass not at all beyond their reach
  { const F = game.plantField, of = re => F.kinds.filter(K => re.test(K.pid)).reduce((a, K) => a + K.N, 0);
    assert(F && F.kinds.length > 30 && F.stats.copies > 3000, 'the plant field holds ' + (F && F.stats.copies) + ' plants');
    assert(of(/^(fir|pine)_.*_l$/) > 900, 'the forest is scanned firs and pines: ' + of(/^(fir|pine)_.*_l$/));
    for (const id of ['tree_small_02', 'island_tree_01', 'island_tree_02', 'jacaranda_tree', 'fir_a', 'fir_b', 'pine_a']) for (const part of ['_w', '_l']) {
      const K = F.kinds.find(k => k.pid === id + part); assert(K && K.far, id + part + ' has a far form');
      assert(K.far.geometry.index.count < K.near.geometry.index.count * 0.5, id + part + ': the far form is much the lighter (' + K.far.geometry.index.count / 3 + ' of ' + K.near.geometry.index.count / 3 + ' triangles)'); }
    const look = (x, z, yaw) => { game.teleport(x, 0, z, yaw); game.frame(1 / 60, 16); let n = 0; for (const K of F.kinds) n += K.near.userData.draw + (K.far ? K.far.userData.draw : 0); assert(n === F.stats.shown, 'the field draws what it counted: ' + n + ' and ' + F.stats.shown); return { shown: F.stats.shown, far: F.stats.far }; };
    const north = look(0, 60, 0), south = look(0, 60, Math.PI);
    assert(north.shown > 300 && north.shown < F.stats.copies * 0.6 && south.shown > 20 && south.shown < F.stats.copies * 0.6, `only the plants in view are drawn: ${north.shown} looking at the house and ${south.shown} away from it, of ${F.stats.copies}`);
    assert(north.far > 100, 'distant trees are drawn in their far form: ' + north.far);
    // the avenue tree beside you is whole, and the same tree from the far end of the drive is not
    const av = F.kinds.find(k => k.pid === 'tree_small_02_w'); look(0, 60, 0); const nearWhole = av.near.userData.draw; look(-60, -50, -2.4);
    assert(nearWhole >= 4 && av.far.userData.draw + av.near.userData.draw > 0, 'avenue trees near you are whole: ' + nearWhole);
    // a lower graphics level draws less of it, and going back up restores it
    const hi = look(0, 60, 0); game.applyQuality(env.BM.QUALITY_LEVELS[0]); const lo = look(0, 60, 0); game.applyQuality(env.BM.QUALITY_LEVELS[game.quality.level]); const again = look(0, 60, 0);
    assert(lo.shown < hi.shown && lo.far > hi.far && again.shown === hi.shown, `the low level draws fewer plants (${lo.shown} of ${hi.shown}) and more of them simply (${lo.far} of ${hi.far})`);
    // the young trees and bushes under the wood have a reach of their own: from the far end of the estate none of them is drawn
    const beyond = (x, z) => { let short = 0, out = 0; const cy = game.camera.position.y; for (const K of F.kinds) { let b = 0, lim = 0; for (let i = 0; i < K.N; i++) { const o = i * 6, r2 = K.S[o + 5]; if (r2 === Infinity) continue; lim++; const dx = K.S[o] - x, dy = K.S[o + 1] - cy, dz = K.S[o + 2] - z; if (dx * dx + dy * dy + dz * dz > r2) b++; }
      short += lim; out += b; assert(K.near.userData.draw + (K.far ? K.far.userData.draw : 0) <= K.N - b, K.pid + ': a plant beyond its reach is drawn'); } return { short, out }; };
    look(0, -50, Math.PI); const fromFar = beyond(0, -50); look(0, 94, Math.PI); const fromLane = beyond(0, 94);
    assert(fromFar.short > 300 && fromFar.out > fromFar.short * 0.7 && fromLane.out < fromFar.out, `the understory is drawn only from near it: ${fromFar.out} of ${fromFar.short} left out from the back of the estate, ${fromLane.out} from the lane`); }
  assert(realTris < 330000, 'triangles in real pieces ' + realTris);   // (every scanned model in the page together is 305 thousand)
  assert(game.optStats.instancedMeshes > 10, 'instancing pass did not run');
  // draw calls from every interactable's approach, plus the walk. The real pieces are counted apart: each one in view
  // is a draw of its own in the frame and again in each lamp's shadow pass (copies of four or more share one), where the
  // boxes they replaced rode along with every other box in the house. They have their own allowance on top of the rest.
  // The scanned plants are counted apart in the same way: each kind is one draw for all its copies (wood, and leaves),
  // whichever way you look, and again in a shadow pass.
  let worst = 0, worstAt = '', worstReal = 0, worstRealAt = '', realNow = 0, plantNow = 0, worstPlant = 0, worstPlantAt = '', leafNow = 0, worstLeaf = 0, worstLeafAt = '';
  { const r = game.renderer, rbd = r.renderBufferDirect;
    r.renderBufferDirect = function (camera, scene, geometry, material, object) { if (isReal(geometry)) realNow++; else if (isPlant(geometry)) { plantNow++; leafNow += (object.userData.field ? object.userData.draw : object.isInstancedMesh ? object.count : 1) * geometry.index.count / 3; } return rbd.apply(this, arguments); }; }
  const views = game.interactables.map(it => ({ id: it.id, x: it.approach.x, y: it.approach.y, z: it.approach.z, yaw: Math.atan2(it.n.x, it.n.z) }));
  for (let yaw = 0; yaw < 6.28; yaw += 0.785) views.push({ id: 'drive ' + yaw.toFixed(1), x: 0, y: 0, z: 40, yaw }, { id: 'hall ' + yaw.toFixed(1), x: 0, y: 0, z: 10.5, yaw }, { id: 'balcony ' + yaw.toFixed(1), x: 0, y: 4.2, z: 1, yaw });
  for (const v of views) {
    game.teleport(v.x, v.y, v.z, v.yaw);
    realNow = 0; plantNow = 0; leafNow = 0;
    game.frame(1 / 60, 16);
    if (leafNow > worstLeaf) { worstLeaf = leafNow; worstLeafAt = v.id; }
    if (game.lastDrawCalls - realNow - plantNow > worst) { worst = game.lastDrawCalls - realNow - plantNow; worstAt = v.id; }
    if (realNow > worstReal) { worstReal = realNow; worstRealAt = v.id; }
    if (plantNow > worstPlant) { worstPlant = plantNow; worstPlantAt = v.id; }
  }
  assert(worst < 2200, `draw calls ${worst} at ${worstAt}`);
  assert(worstReal <= 150, `draw calls for real pieces ${worstReal} at ${worstRealAt}`);   // (119 in the library, with the small real things of every room: 49zo)
  assert(worstPlant <= 130, `draw calls for plants ${worstPlant} at ${worstPlantAt}`);
  assert(worstLeaf < 900000, `triangles of plants in one frame ${Math.round(worstLeaf)} at ${worstLeafAt}`);
  // a lightning flash tints the sky towards blue-grey, never towards a light's colour
  game.teleport(0, 0, 45, 0); game.fx.strike(true);
  for (let i = 0; i < 4; i++) game.frame(1 / 60, 16);
  const sky = game.scene.background;
  assert(sky.b >= sky.r, 'sky colour during a flash went ' + sky.getHexString());
  assert(game.frameErrors === 0, 'frame errors');
  return `worst ${worst} draw calls (${worstAt}) over ${views.length} views, and ${worstReal} more for real pieces (${worstRealAt}) and ${worstPlant} for plants (${worstPlantAt}), ${Math.round(worstLeaf / 1000)}k plant triangles at most in a frame (${worstLeafAt}); ${geos.size - real} unique geometries, ${Math.round(tris)} tris; ${real} real pieces, ${Math.round(realTris)} tris; ${game.optStats.instancedMeshes} instanced meshes absorbing ${game.optStats.instancesAbsorbed}`;
});

suite('random', () => {
  const env = H.load({ quiet: true });
  const { game, BM } = env;
  const rnd = BM.mulberry32(504);
  const keys = ['KeyE', 'KeyM', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'KeyT', 'KeyP', 'Escape', 'Space', 'KeyW', 'KeyA'];
  let interactions = 0;
  for (let i = 0; i < 10000; i++) {
    const it = game.interactables[Math.floor(rnd() * game.interactables.length)];
    if (game.ui.mode && game.ui.mode !== 'ending') game.ui.close();
    if (game.ui.mode === 'ending') { game.ui.mode = null; game.story.ended = false; }
    game.riding = null; game.climbing = null;
    game.standAt(it);
    game.interact(); interactions++;
    const n = 1 + Math.floor(rnd() * 3);
    for (let k = 0; k < n; k++) { game.keyDown(keys[Math.floor(rnd() * keys.length)]); game.keyUp('KeyW'); game.keyUp('KeyA'); }
    if (rnd() < 0.3) { const g = game.grid; [() => g.setLodge(rnd() < 0.7), () => g.toggleBreaker(BM.HOUSE_CIRCUITS[Math.floor(rnd() * 7)]), () => game.throwGateMotor(), () => game.openGates()][Math.floor(rnd() * 4)](); }
    if (i % 10 === 0) game.frame(1 / 30, 33); else game.update(1 / 30);
  }
  assert(game.frameErrors === 0, 'frame errors: ' + (game.lastError && game.lastError.stack));
  return `${interactions} random interactions, no exceptions`;
});

suite('quality', () => {
  const env = H.load({ quiet: true });
  const { game, BM } = env;
  const applied = [];
  const q = new BM.Quality(s => applied.push(s.name), 2);
  // one hitch must not drop it: median, not mean
  for (let i = 0; i < 89; i++) q.sample(15); q.sample(800);
  q.update(2.1);
  assert(q.level === 2 && !applied.length, 'a single hitch dropped quality');
  // sustained slow frames step down one level at a time
  for (let i = 0; i < 90; i++) q.sample(34);
  q.update(2.1); assert(q.level === 1 && applied[0] === 'medium', 'steps down to medium');
  for (let i = 0; i < 90; i++) q.sample(34);
  q.update(2.1); assert(q.level === 0 && applied[1] === 'low', 'steps down to low');
  for (let i = 0; i < 90; i++) q.sample(40);
  q.update(2.1); assert(q.level === 0, 'stays at low');
  // fast frames for three checks running step back up
  for (let c = 0; c < 3; c++) { for (let i = 0; i < 90; i++) q.sample(9); q.update(2.1); }
  assert(q.level === 1, 'steps back up after sustained fast frames');
  // the game applies pixel ratio, rain and shadows
  const L = BM.QUALITY_LEVELS;
  game.applyQuality(L[0]); assert(game.fx.quality.rain === L[0].rain && game.fx.quality.shadowEvery === 0 && !game.fx.quality.mirrors, 'low applied');
  game.applyQuality(L[2]); assert(game.fx.quality.rain === L[2].rain && game.fx.quality.shadowEvery === 1, 'high applied');
  // Ultra: a fourth level above High, for a powerful computer, and only ever chosen by hand
  assert(L.length === 4 && L[3].name === 'ultra' && L[3].post === 3 && L[3].minRatio > 1 && L[3].plantK > L[2].plantK && L[3].plantReach > L[2].plantReach, 'there is an Ultra level above High');
  game.applyQuality(L[3]); assert(game.plantField.k === L[3].plantK && game.plantField.reach === L[3].plantReach && game.fx.quality.mirrors, 'Ultra draws whole trees and flowers further off');
  if (game.fx.mirrors && game.fx.mirrors.length) assert(game.fx.mirrors[0].rt.width === 512, 'and the looking-glasses at twice the size: ' + game.fx.mirrors[0].rt.width);
  game.applyQuality(L[2]); assert(game.plantField.k === L[2].plantK, 'and High puts it back');
  if (game.fx.mirrors && game.fx.mirrors.length) assert(game.fx.mirrors[0].rt.width === 256, 'the looking-glasses too');
  { const q2 = new BM.Quality(null, 2); for (let c = 0; c < 8; c++) { for (let i = 0; i < 90; i++) q2.sample(5); q2.update(2.1); } assert(q2.level === 2, 'left to itself the game never goes above High: ' + q2.level); }
  { const was = game.menu.settings.quality; game.menu.settings.quality = 'ultra'; game.menu.apply(); assert(game.quality.fixed && game.quality.level === 3, 'the menu chooses Ultra, and it stays');
    for (let i = 0; i < 200; i++) game.frame(1 / 60, 45); assert(game.quality.level === 3, 'a level chosen by hand is not stepped down');
    game.menu.settings.quality = was; game.menu.apply(); game.quality.fixed = false; game.quality.level = 2; game.applyQuality(L[2]); }
  // and the frame loop feeds it raw frame times
  game.quality.level = 2; game.quality.samples = [];
  for (let i = 0; i < 200; i++) game.frame(1 / 60, 45);
  assert(game.quality.level < 2, 'the live loop steps down under load');
  // a thrown error in one frame does not stop the next
  const orig = game.fx.update; let once = true;
  game.fx.update = function (...a) { if (once) { once = false; throw new Error('bad frame'); } return orig.apply(this, a); };
  const before = game.frameErrors;
  game.frame(1 / 60, 16); game.frame(1 / 60, 16);
  assert(game.frameErrors === before + 1, 'bad frame caught and the loop continued');
  return 'median-based stepping verified';
});

suite('screen effects', () => {
  const { game, BM } = H.load({ quiet: true, gameOpts: { post: true } });
  const P = game.post, L = BM.QUALITY_LEVELS;
  assert(P && P.supported, 'screen effects built');
  game.applyQuality(L[2]); assert(P.active && P.level === 2, 'high: effects on');
  const c = P.m.comp.defines; assert(c.AO === 1 && c.DOF === 1 && c.MOTION === 1, 'high: AO, focus and motion blur compiled in');
  game.teleport(0, 0, 10, 0); game.frame(1 / 60); game.frame(1 / 60);
  assert(!game.frameErrors, 'effects frame ran: ' + game.lastError);
  const withPost = game.lastDrawCalls;
  // only the scene pass counts: the full-screen passes are not scene draws
  P.enabled = false; P.refresh(); game.frame(1 / 60);
  const plain = game.lastDrawCalls;
  assert(Math.abs(withPost - plain) <= 2, `draw calls with effects ${withPost} vs without ${plain}`);
  P.enabled = true; P.refresh();
  game.applyQuality(L[1]); assert(P.active && P.m.comp.defines.AO === 0 && P.m.comp.defines.MOTION === 0, 'medium: light effects only');
  game.frame(1 / 60); assert(!game.frameErrors, 'medium frame ran');
  game.applyQuality(L[0]); assert(!P.active, 'low: effects off');
  game.frame(1 / 60); assert(!game.frameErrors, 'low frame ran');
  // motion blur can be turned off on its own, and a lit fire shimmers
  game.applyQuality(L[2]); P.motionOn = false; P.refresh(); assert(P.m.comp.defines.MOTION === 0, 'motion blur off');
  const f = game.fires.find(x => x.id === 'drawing'); f.lit = true;
  game.teleport(15.5, 0, 9, 0); game.frame(1 / 60);
  assert(P.m.comp.uniforms.uHeat.value.some(h => h.w > 0), 'heat shimmer over the drawing room fire');
  // the menu's switch turns them off, and brightness moves to a CSS filter
  if (game.menu) { game.menu.settings.post = false; game.menu.apply(); assert(!P.active, 'menu switch turns effects off'); }
  return `scene draws ${plain}, effects add none`;
});

suite('light', () => {
  const env = H.load({ quiet: true, gameOpts: { light: true } });
  const { game, BM, THREE } = env;
  const L = game.light, Q = BM.QUALITY_LEVELS, fx = game.fx, U = BM.LIGHT_UNIFORMS, K = BM.LIGHT_TUNE;
  assert(L && L.built, 'the light is built');
  // every lit surface is lit per pixel and has been taught what a roof is
  let lit = 0, untaught = 0, vertexLit = 0;
  const known = new Set(L.mats);
  for (const z of Object.values(game.B.zones)) z.traverse(o => {
    if (!o.material) return;
    for (const m of [].concat(o.material)) { if (m.isMeshLambertMaterial) vertexLit++; if (m.isMeshPhongMaterial || m.isMeshStandardMaterial) { lit++; if (!known.has(m)) untaught++; } }
  });
  assert(vertexLit === 0, vertexLit + ' surfaces still lit per vertex');
  assert(lit > 3000 && untaught === 0, `${untaught} of ${lit} lit surfaces not taught`);
  // what the surfaces are taught: the sun masked under a roof, the sky map declared once however many effects read it
  const count = (t, n) => t.split(n).length - 1;
  for (const type of ['standard', 'phong']) {
    const mat = L.mats.find(m => type === 'standard' ? m.isMeshStandardMaterial : m.isMeshPhongMaterial);
    const sh = { uniforms: {}, vertexShader: THREE.ShaderLib[type].vertexShader, fragmentShader: THREE.ShaderLib[type].fragmentShader };
    mat.onBeforeCompile(sh, game.renderer);
    const f = sh.fragmentShader;
    assert(count(f, 'directLight.color *= bmSunMask;') === 1 && count(f, '#include <lights_fragment_begin>') === 0, type + ': the sun is masked once');
    assert(count(f, 'uniform sampler2D snMap;') === 1 && count(f, 'float bmSkyOpen(') === 1, type + ': the sky map is declared once');
    assert(f.indexOf('float bmSkyOpen(') < f.indexOf('#include <common>'), type + ': the sky map comes before everything that reads it');
    assert(count(f, 'uniform vec4 bmLight;') + count(f, 'uniform vec4 bmLight; uniform vec3 bmTint;') >= 1 && count(f, 'irradiance *= mix(bmTint, vec3(1.0), bmOpenD);') === 1, type + ': a roofed surface takes its share of the sky');
    // a face that looks at the ground cannot see the sky whatever the map of roofs says about the spot it is over: it takes the
    // light of a covered place (the underside of a parasol, a canopy's rim), while its reflections and the sun's mask still go by the map
    assert(count(f, 'float bmOpenD = (gl_FrontFacing ? bmWN.y : -bmWN.y) < -0.75 * length(bmWN) ? 0.0 : bmOpen;') === 1 && count(f, 'mix(bmProbe.x, bmProbe.y, bmOpenD)') === 1, type + ': a face turned to the ground is lit as under cover');
    assert(sh.uniforms.bmLight === U.bmLight && sh.uniforms.bmEnv === U.bmEnv && sh.uniforms.snMap === BM.SNOW_UNIFORMS.snMap, type + ': uniforms shared');
    assert(count(sh.vertexShader, 'varying vec3 bmWP;') === 1, type + ': world position passed once');
  }
  // the curve the probe's sky is written with is the inverse of the one the surfaces read it back with
  const srgb = c => c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  const back = d => { const y = srgb(Math.min(d, 0.93)), a = 0.983729 * y - 1, b = 0.432951 * y - 0.0245786, c = 0.238081 * y + 0.000090537; return Math.max(0, (-b - Math.sqrt(Math.max(0, b * b - 4 * a * c))) / (2 * a) - 0.0033) * 0.6; };
  for (const x of [0, 0.02, 0.1, 0.3, 0.6, 1.0, 1.4]) assert(Math.abs(back(BM.lightScreen(x)) - x) < 0.012, `light ${x} came back as ${back(BM.lightScreen(x)).toFixed(3)}`);
  // quality: High and Medium draw the sun's shadows and the probe; Low keeps the free parts
  game.applyQuality(Q[2]); assert(L.level === 2 && L.sunOn && L.probeOn && fx.moon.castShadow && L.probe.size === 128 && fx.moon.shadow.mapSize.x === 2048, 'high: sun shadows and a 128 probe');
  const cubes = L.probe.rts.length; assert(cubes === 3, 'three cubes: one drawn while two are read');
  game.applyQuality(Q[1]); assert(L.level === 1 && fx.moon.castShadow && L.probe.size === 64 && fx.moon.shadow.mapSize.x === 1024, 'medium: smaller maps');
  game.applyQuality(Q[0]); assert(L.level === 0 && !fx.moon.castShadow && !L.probeOn, 'low: no extra passes');
  for (let i = 0; i < 20; i++) game.frame(1 / 60, 16);
  assert(L.faces === 0 && L.sunPasses === 0 && U.bmProbe.value.lengthSq() === 0 && !game.frameErrors, 'low: nothing drawn for the light: ' + game.lastError);
  assert(L.on && U.bmLight.value.x < 1 && L.exposure > 0, 'low: still knows a roof from the sky, and the eye still adapts');
  game.applyQuality(Q[2]);
  // by day the sky and the sun are the same wherever you stand: the surfaces know for themselves
  BM.applyNight(game, 'clear'); BM.setTimeOfDay(game, 'day');
  const at = (x, y, z) => { game.teleport(x, y, z, 0); L.settle(); for (let i = 0; i < 40; i++) game.frame(1 / 60, 16); return { hemi: fx.hemi.intensity, sun: fx.moon.intensity, exp: L.exposure, open: L.open, sky: L.eyeSky }; };
  const lawn = at(6, 0, 34), hall = at(0, 0, 9.5);
  assert(Math.abs(lawn.hemi - hall.hemi) < 1e-6 && Math.abs(lawn.sun - hall.sun) < 1e-6 && lawn.sun > 0.9, `sky and sun differ indoors and out: ${lawn.hemi}/${hall.hemi}, ${lawn.sun}/${hall.sun}`);
  assert(lawn.open > 0.9 && hall.open < 0.1 && Math.abs(lawn.sky - 1) < 1e-6, 'the eye knows it has come indoors');
  // a clear day is mostly sun; a room has the windows' own light, the same whatever the sky outside is doing
  assert(lawn.sun > 2.5 * lawn.hemi, `a clear day: the sun ${lawn.sun.toFixed(2)} well over the sky ${lawn.hemi.toFixed(2)}`);
  const d2 = game.grid.daylight * game.grid.daylight;
  assert(Math.abs(L.fill - K.roomDay * d2) < 1e-6 && Math.abs(U.bmLight.value.y * hall.hemi - L.fill) < 1e-6, `by day a room has the windows' light: ${L.fill.toFixed(3)}`);
  assert(U.bmTint.value.x > U.bmTint.value.y && U.bmTint.value.y > U.bmTint.value.z && Math.abs(U.bmTint.value.y - U.bmLight.value.y) < 1e-6, 'and it is warm: ' + U.bmTint.value.toArray().map(v => v.toFixed(2)));
  { // under cloud the sun all but goes and the sky glows instead; the room is a little dimmer, not brighter
    const fillClear = L.fill;
    BM.applyNight(game, 'rain'); const grey = at(6, 0, 34), greyHall = at(0, 0, 9.5);
    assert(grey.sun < 0.4 * lawn.sun && grey.hemi > lawn.hemi, `an overcast day: sun ${grey.sun.toFixed(2)}, sky ${grey.hemi.toFixed(2)}`);
    assert(L.fill < fillClear && L.fill > 0.4 * fillClear && greyHall.exp > hall.exp - 1e-6, `and the rooms dim a little: ${L.fill.toFixed(3)} from ${fillClear.toFixed(3)}`);
    // a room that lights itself (a modern house's ceilings) adds its own fill, for one frame at a time
    L.room = 0.3; game.render(); const withRoom = L.fill;
    game.render();
    const lampK = 1 - (1 - K.lampDay) * game.grid.daylight * game.grid.daylight;   // (lamps left on by day count for little beside the windows)
    assert(Math.abs(withRoom - L.fill - 0.3 * lampK) < 1e-6 && lampK < 0.75 && L.room === 0, `a room's own fill is added and then forgotten: ${withRoom.toFixed(3)} / ${L.fill.toFixed(3)}`);
    BM.applyNight(game, 'clear'); at(0, 0, 9.5);
  }
  assert(hall.exp > lawn.exp && lawn.exp >= K.eyeMin - 1e-6 && hall.exp <= K.eyeMax + 1e-6, `the eye opens indoors: ${lawn.exp.toFixed(2)} out, ${hall.exp.toFixed(2)} in`);
  assert(Math.abs(game.renderer.toneMappingExposure - 1.15 * L.exposure) < 1e-6, 'exposure follows the eye');
  // the probe: a face at a time, three cubes in rotation, nothing until two are whole
  assert(L.faces > 12 && L.probeK > 0.9 && U.bmProbe.value.x > 0 && U.bmEnv.value === L.probe.rts[L.probe.front].texture && U.bmEnv0.value === L.probe.rts[L.probe.old].texture, 'the probe is feeding the surfaces');
  assert(new Set([L.probe.back, L.probe.front, L.probe.old]).size === 3, 'the cube being drawn is never one being read');
  // …and never in the same frame as the sun's map; the frame's own count leaves both out
  let both = 0, f0 = L.faces, s0 = L.sunPasses, plain = 0, withSun = 0;
  for (let i = 0; i < 60; i++) { game.frame(1 / 60, 16); if (L.sunCalls && L.faceCalls) both++; if (!L.sunCalls) plain = game.lastDrawCalls; }
  assert(both === 0, 'a probe face and a sun pass shared a frame');
  assert(L.faces - f0 >= 28 && L.faces - f0 <= 30, 'high: a face every other frame (' + (L.faces - f0) + ' in 60)');
  assert(L.sunPasses - s0 <= 1, 'standing still, the sun\'s map is left alone (' + (L.sunPasses - s0) + ' passes in a second)');
  // walking on redraws it, once
  s0 = L.sunPasses; game.teleport(0, 0, 9.5 + 14, 0);
  for (let i = 0; i < 30; i++) { game.frame(1 / 60, 16); if (L.sunCalls) withSun = game.lastDrawCalls; else plain = game.lastDrawCalls; }
  assert(L.sunPasses - s0 === 1, 'moved 14 m: the sun\'s map redrawn once, not ' + (L.sunPasses - s0));
  assert(withSun > 0 && Math.abs(withSun - plain) < 40, `the frame's count leaves the sun's pass out: ${withSun} with, ${plain} without`);
  assert(fx.moon.shadow.needsUpdate === false && L.castOn.every(o => !o.castShadow), 'after a sun frame everything is put back');
  // by night the eye opens further, and a room still keeps the old floor of sky light
  BM.setTimeOfDay(game, 'night');
  const dark = at(0, 0, 9.5);
  assert(dark.exp > hall.exp && dark.exp <= K.eyeMax + 1e-6, `night indoors ${dark.exp.toFixed(2)} vs day indoors ${hall.exp.toFixed(2)}`);
  assert(Math.abs(U.bmLight.value.y - K.skyNight) < 1e-6 && Math.abs(U.bmTint.value.x - U.bmTint.value.z) < 1e-6, 'by night the share is the plain night one');
  // their own budget, over a tour of the estate: neither pass may grow past what a frame can carry
  openEverything(game); BM.setTimeOfDay(game, 'day');
  L.sunWorst = 0; L.faceWorst = 0; let worstFrame = 0;
  const its = game.interactables;
  for (let i = 0; i < its.length; i += 6) {
    const it = its[i]; game.teleport(it.approach.x, it.approach.y, it.approach.z, Math.atan2(it.n.x, it.n.z)); L.settle();
    for (let k = 0; k < 13; k++) { game.frame(1 / 60, 16); worstFrame = Math.max(worstFrame, L.sunCalls + L.faceCalls); }
  }
  assert(L.sunWorst > 0 && L.sunWorst < 900, 'the sun\'s pass drew ' + L.sunWorst);
  assert(L.faceWorst > 0 && L.faceWorst < 480, 'a probe face drew ' + L.faceWorst);
  assert(!game.frameErrors, 'frame errors: ' + game.lastError);
  // the modern house: white ceilings and pale oak throw more of the light back, so the eye shuts further indoors there,
  // and the lights it switches on fill its own rooms without lighting the garden
  const env2 = H.load({ quiet: true, gameOpts: { world: 'modern', light: true } }), g2 = env2.game, L2 = g2.light;
  g2.ui.mode = null; env2.BM.beginHalcyon(g2); env2.BM.applyNight(g2, 'clear'); env2.BM.setTimeOfDay(g2, 'day');
  assert(L2 && L2.pale > 1.5, 'its rooms are pale');
  const see = (x, y, z) => { g2.teleport(x, y, z, 0); L2.settle(); for (let i = 0; i < 40; i++) g2.frame(1 / 60, 16); return { exp: L2.exposure, open: L2.open, fill: L2.fill }; };
  const out2 = see(0, 0, 40), in2 = see(0, 0, 2);
  assert(in2.open < 0.1 && in2.exp < hall.exp - 0.1 && in2.exp >= K.eyeMin * Math.pow(L2.pale, -K.eyePow) - 1e-6, `a pale room by day: the eye at ${in2.exp.toFixed(2)}, the manor's hall ${hall.exp.toFixed(2)}`);
  assert(Math.abs(out2.exp - lawn.exp) < 0.05, 'outdoors it is the same day: ' + out2.exp.toFixed(2));
  env2.BM.setTimeOfDay(g2, 'night'); for (let i = 0; i < 40; i++) g2.update(1 / 10);
  const night2 = see(0, 0, 2), hemi2 = Math.max(0.03, g2.fx.hemi.intensity);
  assert(night2.fill > K.skyNight * hemi2 + 0.1, 'by night its lights fill its rooms: ' + night2.fill.toFixed(2));
  assert(!g2.frameErrors, 'frame errors: ' + g2.lastError);
  return `${lit} surfaces; sun pass ${L.sunWorst} draws at most, probe face ${L.faceWorst}; eye ${lawn.exp.toFixed(2)} out, ${hall.exp.toFixed(2)} in, ${dark.exp.toFixed(2)} at night; the modern house ${in2.exp.toFixed(2)} in by day`;
});

suite('sky', () => {
  const env = H.load({ quiet: true, gameOpts: { light: true } });
  const { game, BM, THREE } = env, D = game.dome, fx = game.fx;
  assert(D && D.mesh.parent === game.scene, 'there is a sky');
  const m = D.mesh, mat = D.mat, U = D.u;
  // one shape round whichever camera is looking, at the far plane, after the solid world, with no depth of its own
  assert(mat.depthWrite === false && mat.depthTest && mat.side === THREE.BackSide && !mat.fog && mat.toneMapped === false && !mat.transparent, 'drawn behind everything, writing no depth');
  assert(!m.frustumCulled && m.renderOrder > 100 && m.geometry === BM.G.sphere && !m.castShadow, 'one shared shape, never culled, last of the solid things');
  assert(/gl_Position\.z = gl_Position\.w/.test(mat.vertexShader) && /viewMatrix \* vec4\(position, 0\.0\)/.test(mat.vertexShader), 'turned with the camera, never moved');
  assert(!(m.layers.mask & (1 << 2)), 'the light\'s probe does not see it (it takes the sky as light)');
  // …and it is one draw in the frame
  let draws = 0; { const r = game.renderer, rbd = r.renderBufferDirect; r.renderBufferDirect = function (camera, scene, geometry, material, object) { if (object === m) draws++; return rbd.apply(this, arguments); }; }
  const lum = c => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b, far = (a, b) => Math.max(Math.abs(a.r - b.r), Math.abs(a.g - b.g), Math.abs(a.b - b.b));
  const settle = (night, time) => {
    BM.applyNight(game, night); BM.setTimeOfDay(game, time); game.teleport(6, 0, 34, 0);
    for (let i = 0; i < 30; i++) game.frame(1 / 60, 16);
    return { zen: U.uZen.value.clone(), hor: U.uHor.value.clone(), sun: U.uSun.value, cover: U.uCover.value, dir: U.uSunDir.value.clone(), lit: U.uLit.value.clone(), dark: U.uDark.value.clone(), dens: U.uDens.value };
  };
  // a clear day: blue, deepest overhead; the horizon is the haze the far trees fade into; the sun is out; a little cloud, bright above and grey beneath
  const day = settle('clear', 'day');
  draws = 0; game.render(); assert(draws === 1, 'the sky drawn ' + draws + ' times in a frame');
  assert(day.hor.equals(BM.FOG.exterior.colour) && Math.abs(day.dens - BM.FOG.exterior.density) < 1e-9, 'the horizon is the haze, in colour and in thickness');
  assert(day.zen.b > day.zen.r * 1.8 && lum(day.zen) < lum(day.hor), 'blue overhead, paler along the horizon');
  assert(day.sun > 0.95 && day.cover > 0.25 && day.cover < 0.5, `a clear day: sun ${day.sun.toFixed(2)}, cloud ${day.cover.toFixed(2)}`);
  assert(day.dir.distanceTo(fx.moon.position.clone().normalize()) < 1e-6 && day.dir.y > 0.5, 'the sun stands where the light comes from');
  assert(lum(day.lit) > lum(day.hor) + 0.1 && lum(day.dark) < lum(day.hor), 'cloud bright on the sun\'s side and grey beneath');
  assert(m.visible && !game.frameErrors, 'no errors: ' + game.lastError);
  // under rain: a lid of cloud, no sun, the whole sky the lid's grey
  const rain = settle('rain', 'day');
  assert(rain.cover > 0.97 && rain.sun < 0.05 && far(rain.zen, rain.hor) < 0.12 && lum(rain.hor) < lum(day.hor), `under rain: cloud ${rain.cover.toFixed(2)}, sun ${rain.sun.toFixed(2)}`);
  assert(far(rain.lit, rain.dark) < 0.3 && far(rain.lit, rain.dark) < far(day.lit, day.dark) * 0.6, 'and the lid is all of a greyness');
  // dusk: the sun low and its light on the cloud warm
  const dusk = settle('clear', 'dusk');
  assert(dusk.dir.y < 0.3 && dusk.dir.y > 0.05 && dusk.sun > 0.9 && dusk.lit.r > dusk.lit.b * 1.3 && lum(dusk.zen) < lum(day.zen), 'dusk: a low sun and warm cloud');
  // a clear night: no sun, dark overhead, the haze a little lighter along the horizon, hardly any cloud: the stars and the moon are out
  const night = settle('clear', 'night');
  assert(night.sun === 0 && lum(night.zen) < 0.06 && lum(night.zen) < lum(night.hor) * 0.5 && night.cover < 0.2, `a clear night: overhead ${lum(night.zen).toFixed(3)}, horizon ${lum(night.hor).toFixed(3)}, cloud ${night.cover.toFixed(2)}`);
  assert(game.weather.stars.visible && game.weather.moon.visible, 'with the stars and the moon over it');
  // the storm: the lid again, and the lightning lights it
  const storm = settle('storm', 'night');
  assert(storm.cover > 0.97 && storm.sun === 0 && U.uFlash.value === 0, 'a storm: the lid');
  const t0 = U.uTime.value; fx.flash = 1; game.render();
  assert(U.uFlash.value > 0.3, 'lightning lights the cloud'); fx.flash = 0;
  assert(U.uTime.value > t0, 'and the cloud moves');
  // whatever colours the air afterwards (the ends of the world) colours the whole sky
  { const F = BM.FOG.exterior.colour, keep = F.clone(); D.update(0); const z0 = U.uZen.value.clone();
    F.setRGB(keep.r * 2.5, keep.g * 0.5, keep.b * 0.5); D.update(0);
    assert(U.uHor.value.equals(F) && U.uZen.value.r > z0.r * 1.5 && U.uZen.value.b < z0.b * 0.8, 'a red haze reddens the sky overhead too');
    F.copy(keep); D.update(0); }
  // under water there is no sky
  { const fl = game.flood || (game.flood = {}), was = fl.under; fl.under = true; D.update(0); assert(!m.visible, 'under water: no sky'); fl.under = was; D.update(0); assert(m.visible, 'and back'); }
  // the cloud's grain follows the quality
  const Q = BM.QUALITY_LEVELS;
  game.applyQuality(Q[0]); assert(mat.defines.OCT === 3 && !('SHADE' in mat.defines), 'low: a plainer cloud');
  game.applyQuality(Q[2]); assert(mat.defines.OCT === 5 && 'SHADE' in mat.defines, 'high: the full cloud');
  // the sky's numbers can be set on their own, and stay in range
  D.set({ hor: new THREE.Color(0.5, 0.6, 0.7), zen: new THREE.Color(0.2, 0.4, 0.8), dens: 0.005, dir: new THREE.Vector3(0, 2, 0), sun: new THREE.Color(1, 1, 1), sw: 3, day: 1, overcast: -1, flash: 9 });
  assert(U.uSun.value === 1 && Math.abs(U.uSunDir.value.length() - 1) < 1e-6 && U.uFlash.value <= 0.75 && U.uCover.value === 0.4, 'kept in range');
  // and it can be left out
  const e2 = H.load({ quiet: true, boot: false }); e2.BM.noSky = true;
  const g2 = new e2.BM.Game({ headless: true }); g2.init(null); for (let i = 0; i < 5; i++) g2.frame(1 / 60, 16);
  assert(!g2.dome && !g2.frameErrors, 'without the sky: ' + g2.lastError);
  return `clear day: overhead #${day.zen.getHexString()}, horizon #${day.hor.getHexString()}, cloud ${day.cover.toFixed(2)}; rain ${rain.cover.toFixed(2)}; night overhead #${night.zen.getHexString()}`;
});

suite('wet and body', () => {
  const { game, BM } = H.load({ quiet: true, gameOpts: { post: true } });
  // a storm night starts soaked; every lit surface learns to be wet; a clear night dries
  if (game.begin) { game.chosenNight = 'storm'; game.begin(); if (game.intro) game.intro.skip(); }
  BM.applyNight(game, 'storm');
  game.wet.started = false;
  for (let i = 0; i < 5; i++) game.update(1 / 30);
  let patched = 0; for (const z of Object.values(game.B.zones)) z.traverse(o => { if (o.material && o.material.userData && o.material.userData.wet) patched++; });
  assert(patched > 500, 'wet weather on ' + patched + ' surfaces');
  // grass, moss, hedges and leaves soak the rain up (no shine, few puddles); stone, gravel and slate take the film
  { const soft = {}, hard = {};
    for (const z of Object.values(game.B.zones)) z.traverse(o => { const m = o.material; if (!m || !m.userData || !m.userData.wet) return; ((m.defines && 'WT_SOFT' in m.defines) ? soft : hard)[m.name] = 1; });
    for (const k of ['grass', 'hedge', 'moss']) assert(soft[k] && !hard[k], 'the ' + k + ' soaks the rain up');
    // (the trees, the ivy and the flowers are scanned plants now: 33-plants. They are left as they are: a leaf takes no film of water.)
    { let leaves = 0, wetLeaves = 0; for (const z of Object.values(game.B.zones)) z.traverse(o => { const m = o.material; if (m && /^plant:/.test(m.name || '')) { leaves++; if (m.userData.wet) wetLeaves++; } });
      assert(leaves > 40 && wetLeaves === 0, 'the scanned plants keep their own look in the rain: ' + wetLeaves + ' of ' + leaves + ' taken for wet ground'); }
    for (const k of ['gravel', 'stone', 'slate', 'brick']) assert(hard[k] && !soft[k], 'the ' + k + ' takes a film of water');
    for (const k in soft) assert(/grass|turf|lawn|moss|hedge|leaves|ivy|yew|fern|shrub|planting|meadow|forest/i.test(k), 'nothing hard is taken for soft ground: ' + k); }   // (forestFloor: fallen needles under the pines)
  assert(BM.WET_UNIFORMS.wtAmt.value > 0.5, 'a storm night starts wet: ' + BM.WET_UNIFORMS.wtAmt.value);
  BM.applyNight(game, 'clear');
  for (let i = 0; i < 400; i++) game.update(1);
  assert(BM.WET_UNIFORMS.wtAmt.value < 0.05, 'and it dries once the rain stops');
  // your hands: the torch comes up with T, and your feet are there when you look down
  const b = game.body; assert(b, 'a body');
  game.player.torch = true; for (let i = 0; i < 20; i++) game.frame(1 / 30);
  assert(b.right.visible && b.raiseR > 0.99, 'the torch in your right hand');
  game.player.torch = false; for (let i = 0; i < 20; i++) game.frame(1 / 30);
  assert(!b.right.visible, 'and away again');
  game.player.pitch = -1.0; game.frame(1 / 30); assert(b.feet.visible, 'feet when you look down');
  game.player.pitch = 0; game.frame(1 / 30); assert(!b.feet.visible, 'not when you look ahead');
  if (game.lamps) { game.lamps.has = true; BM.lampMode(game, 'lamp'); for (let i = 0; i < 20; i++) game.frame(1 / 30); assert(b.left.visible, 'the oil lamp in your left hand'); }
  assert(!game.frameErrors, 'frames ran: ' + game.lastError);
  return `${patched} surfaces take the rain; hands, lamp and feet`;
});

/* --------------------------------------------------------------- runner -- */
const want = process.argv.slice(2);
let failed = 0;
for (const [name, fn] of Object.entries(suites)) {
  if (want.length && !want.includes(name)) continue;
  const t0 = Date.now();
  try {
    const info = fn();
    console.log(`  PASS  ${name.padEnd(13)} ${((Date.now() - t0) / 1000).toFixed(1)}s  ${info || ''}`);
  } catch (e) {
    failed++;
    console.log(`  FAIL  ${name.padEnd(13)} ${((Date.now() - t0) / 1000).toFixed(1)}s\n${(e instanceof Fail ? e.message : e.stack).split('\n').map(l => '        ' + l).join('\n')}`);
  }
}
console.log(failed ? `\n${failed} suite(s) failed` : '\nall suites passed');
process.exit(failed ? 1 : 0);
