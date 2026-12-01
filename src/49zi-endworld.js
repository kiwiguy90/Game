/* ==========================================================================
   BLACKTHORN MANOR — THE END OF THE WORLD
   Nine ways for it all to end, each one a scenario with a warning, the thing
   itself, a stretch to get through, and then a quiet ending card. Chosen
   from the panel (END OF THE WORLD); choosing one again calls it off and puts
   the world back. Nothing kills you: if you are caught out you come round
   somewhere safer.

   - Four-minute warning (1974): the sirens, the BBC, four minutes to get
     below ground; the flash, the blast, the fallout; the Wartime
     Broadcasting Service; days in the cellar (three minutes here).
   - Asteroid: a streak, a flash beyond the hills, a minute's silence while
     the pressure wave crosses the country, then the windows, then ash.
   - Supervolcano: grey ash falling for days, settling over everything,
     roofs creaking, the light going brown and the sunsets blood red.
   - Solar superstorm: a Carrington event. Aurora over the whole sky, every
     wire on the estate sparking, every electric light dead for good: live
     by fire and candle.
   - The great flood: rain without end; the water comes up the drive, through
     the ground floor and up the stairs. Get to the clock tower.
   - The big freeze: the temperature falls through the floor; the lake turns
     to ice and frost grows up the inside of the glass. Keep near a fire.
   - Meteor storm: shooting stars, then fireballs, then fireballs that land,
     cratering the lawns. Stay under a roof.
   - The sun goes out: an eclipse that does not end. The light drains to
     copper, then to dark; the birds stop; the stars come out at noon.
   - The haunted ending: Eleanor's world comes through. Clocks run backwards,
     the mist rises, the dead walk openly. Tell the gatekeeper she is still
     here — ring the bell at the gates — and set her free.
   ========================================================================== */
(function () {
'use strict';
const BM = window.BM;
const G = BM.G;

const SC = [
  ['warning', 'Four-minute warning'], ['asteroid', 'Asteroid'], ['volcano', 'Supervolcano'], ['solar', 'Solar superstorm'], ['flood', 'The great flood'],
  ['freeze', 'The big freeze'], ['meteors', 'Meteor storm'], ['sun', 'The sun goes out'], ['haunted', 'The haunted ending'],
];
const NAME = Object.fromEntries(SC);
const ENDINGS = {
  warning: ['You came through it.', 'Fourteen days in the cellar — three minutes here. Then the radio says you may go outside for short periods. The sky is a strange colour and the grass is grey, but the house is standing, and so are you.'],
  asteroid: ['You came through it.', 'For weeks the sky stays the colour of rust and the sun is a pale coin. But the house held, and the radio says the worst of the dust is coming down. Spring will be late this year. It will come.'],
  volcano: ['You came through it.', 'The ash stops at last. The estate is grey to the horizon, soft and silent, and the sunsets are the most beautiful anyone has ever seen. The roof held.'],
  solar: ['You came through it.', 'By morning the aurora has faded to a green shimmer in the north. The power will not be back for months — across half the world — but you have fires and candles and an oil lamp, and that is how this house lived for a hundred years.'],
  flood: ['You came through it.', 'The rain stops. Below the tower the whole valley is one grey lake, the house up to its first-floor windows. Then, out of the low cloud, the beat of rotors and a searchlight sweeping across the water towards you.'],
  freeze: ['You came through it.', 'On the fifth morning the icicles along the gutters start to drip. The thaw has come. The house is cold to its bones — but you kept the fires going, and you kept yourself alive.'],
  meteors: ['You came through it.', 'Dawn comes up over a lawn pocked with smoking craters, and somewhere a blackbird starts to sing as if nothing had happened. The house never took a hit.'],
  sun: ['You came through it.', 'A rim of fire at the edge of the black — then a bead, then a sliver, and the light comes back over the estate like a held breath let go. The birds all start at once.'],
  haunted: ['She is free.', 'The bell is still ringing in the lodge when the mist begins to thin. The clocks stop running backwards and start, quietly, to tick forward. At the gates, a girl in a pale dress lifts her hand to you — and walks out through the bars, into the lane, and is gone.'],
};

/* ------------------------------------------------------------------ build */
BM.buildEndWorld = function (B, game) {
  const E = game.endw = { key: null, t: 0, tint: null, tintK: 0, dim: 1, fog: 1, shelterT: 0, broken: false, saved: {} };
  B.zone = 'exterior';
  // falling stuff (fallout, ash, embers) round the camera
  { const N = 1500, pos = new Float32Array(N * 3); for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * 50; pos[i * 3 + 1] = Math.random() * 25; pos[i * 3 + 2] = (Math.random() - 0.5) * 50; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.userData.canonical = 'fitting:endworld-fall';
    E.fall = new THREE.Points(g, new THREE.PointsMaterial({ color: 0x8a8580, size: 0.09, transparent: true, opacity: 0.85, depthWrite: false }));
    E.fall.visible = false; E.fall.frustumCulled = false; E.fall.userData.dynamic = true; game.scene.add(E.fall); E.fallRate = 0; }
  // water for the great flood: one sheet over the whole valley
  E.water = new THREE.Mesh(G.cyl, BM.M('water')); E.water.scale.set(500, 0.02, 500); E.water.visible = false; E.water.userData.dynamic = E.water.userData.noInstance = true; game.scene.add(E.water);
  // ice on the lake for the big freeze, and a grey blanket of ash for the volcano
  E.ice = new THREE.Mesh(G.cyl, new THREE.MeshPhongMaterial({ color: 0xd8e6ee, shininess: 90, transparent: true, opacity: 0 })); E.ice.position.set(50, 0.08, -33); E.ice.scale.set(21.5, 0.02, 28.5); E.ice.visible = false; E.ice.userData.dynamic = E.ice.userData.noInstance = true; game.scene.add(E.ice);
  E.ash = new THREE.Mesh(G.cyl, new THREE.MeshBasicMaterial({ color: 0x9a968e, transparent: true, opacity: 0, depthWrite: false })); E.ash.position.set(0, 0.03, 20); E.ash.scale.set(140, 0.01, 170); E.ash.visible = false; E.ash.userData.dynamic = E.ash.userData.noInstance = true; game.scene.add(E.ash);
  // fireballs and their craters
  E.balls = []; E.craters = [];
  const ballMat = new THREE.MeshBasicMaterial({ color: 0xfff0c0, fog: false }), trailMat = new THREE.MeshBasicMaterial({ color: 0xff8a3a, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });   // (blazing through any haze)
  for (let i = 0; i < 3; i++) { const g = new THREE.Group(); const b = new THREE.Mesh(G.sphere, ballMat); b.scale.setScalar(0.9); g.add(b); const tr = new THREE.Mesh(G.cone, trailMat); tr.scale.set(0.8, 9, 0.8); tr.position.y = 4.5; g.add(tr); g.visible = false; game.scene.add(g); E.balls.push({ g, on: false }); }
  const scorch = new THREE.MeshBasicMaterial({ color: 0x120e0a, transparent: true, opacity: 0.9, depthWrite: false }), flame = new THREE.MeshBasicMaterial({ color: 0xe8501a, transparent: true, opacity: 0.8, depthWrite: false });
  for (let i = 0; i < 18; i++) { const g = new THREE.Group(); const d = new THREE.Mesh(G.cyl, scorch); d.scale.set(5, 0.02, 5); d.position.y = 0.03; g.add(d); const rim = new THREE.Mesh(G.cyl, BM.M('soil')); rim.scale.set(3.2, 0.25, 3.2); rim.position.y = 0.1; g.add(rim);
    const f = []; for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(G.cone, flame); m.position.set(Math.cos(k * 2.1) * 0.7, 0.5, Math.sin(k * 2.1) * 0.7); m.scale.set(0.6, 1.2, 0.6); g.add(m); f.push(m); }
    g.visible = false; game.scene.add(g); E.craters.push({ g, f, t: 0 }); }
  // the streak of the asteroid
  E.rock = new THREE.Group(); { const b = new THREE.Mesh(G.sphere, ballMat); b.scale.setScalar(4); E.rock.add(b); const tr = new THREE.Mesh(G.cone, trailMat); tr.scale.set(3.5, 60, 3.5); tr.position.y = 30; E.rock.add(tr); } E.rock.visible = false; game.scene.add(E.rock);
  // the dead walking: pale shapes that drift through the house and grounds; and Eleanor at the gates
  const ghost = new THREE.MeshBasicMaterial({ color: 0xdfe8ff, transparent: true, opacity: 0, depthWrite: false });
  E.ghostMat = ghost; E.ghosts = [];
  for (const [x, y, z, r, w] of [[0, 0, 6, 2.6, 0.25], [12, 4.2, 0, 2.5, -0.2], [0, 0, 36, 5, 0.12], [-12, 0, 0, 2.2, 0.3], [2.2, 0, 84.5, 0, 0]]) {
    const g = new THREE.Group(); const body = new THREE.Mesh(G.cone, ghost); body.scale.set(0.55, 1.5, 0.55); body.position.y = 0.75; g.add(body); const head = new THREE.Mesh(G.sphere, ghost); head.scale.setScalar(0.24); head.position.y = 1.62; g.add(head);
    g.position.set(x, y, z); g.visible = false; game.scene.add(g); E.ghosts.push({ g, cx: x, cz: z, y, r, w, a: Math.random() * 6 });
  }
  E.eleanor = E.ghosts[E.ghosts.length - 1];
  // overlays: a white flash, frost round the edges, the murk under water, the ending card
  try {
    const mk = css => { const el = document.createElement('div'); el.style.cssText = 'position:fixed;inset:0;pointer-events:none;opacity:0;z-index:6;' + css; (document.body || document.documentElement).appendChild(el); return el; };
    E.flashEl = mk('background:#fff8ee;');
    E.frostEl = mk('background:radial-gradient(ellipse at center, rgba(220,235,245,0) 45%, rgba(225,238,248,0.85) 100%);');
    E.wetEl = mk('background:rgba(40,70,70,0.6);');
    E.card = mk('display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.55);transition:opacity 1.5s;font-family:Georgia,serif;color:#f2ead8;text-align:center;');
    const box = document.createElement('div'); box.style.cssText = 'max-width:560px;padding:24px'; E.card.appendChild(box);
    E.cardTitle = document.createElement('div'); E.cardTitle.style.cssText = 'font-size:30px;margin-bottom:14px'; box.appendChild(E.cardTitle);
    E.cardText = document.createElement('div'); E.cardText.style.cssText = 'font-size:16px;line-height:1.5'; box.appendChild(E.cardText);
  } catch (e) { E.flashEl = E.frostEl = E.wetEl = E.card = null; }
  // the bell at the gates sets Eleanor free, in the haunted ending
  const bell = (B.interactables || game.interactables || []).find(it => it.id === 'gate-bell');
  if (bell) { const act0 = bell.act; bell.act = g => { act0(g); if (g.endw.key === 'haunted' && g.endw.phase === 'haunt') { g.endw.freed = true; g.endw.freeT = 0; } }; }
  B.zone = 'mansion';
};

/* --------------------------------------------------------------- helpers */
const say = (game, s, t) => game.ui.say(s, t || 6);
const below = game => { const p = game.player; if (p.y < -1) return true; const S = BM.shelterAt && BM.shelterAt(p.x, p.y, p.z); return !!(S && S.top <= 0.6); };   // a cellar, the storm cellar, the hidden room, the ice house
const indoors = game => { const p = game.player; return !!(BM.shelterAt && BM.shelterAt(p.x, p.y, p.z)); };
function siren(game, dt, k) {
  const A = game.audio, E = game.endw; if (!A.ctx || k <= 0) return;
  E.sirenT = (E.sirenT || 0) - dt; if (E.sirenT > 0) return; E.sirenT = 0.22;
  const ph = (game.time * 0.18) % 1, f = 380 + 360 * (0.5 - 0.5 * Math.cos(ph * Math.PI * 2)), v = 0.09 * k * (0.35 + 0.65 * (A.exposure === undefined ? 1 : A.exposure));
  A.tone('sawtooth', f, f * 1.01, v * 0.5, 0.05, 0.3); A.tone('sine', f * 1.5, f * 1.52, v * 0.4, 0.05, 0.3);
}
function boom(game, v) { const A = game.audio; if (!A.ctx) return; A.bang && A.bang(v); A.burst(A.brown, 'lowpass', 60, 1, 1.2 * v, 0.05, 6); A.burst(A.brown, 'lowpass', 180, 1, 0.8 * v, 0.02, 3); }
function flash(game, k) { const E = game.endw; E.flashV = Math.max(E.flashV || 0, k); if (game.fx && game.fx.strike) game.fx.strike(true); }
function blast(game, v) {
  const E = game.endw; boom(game, v); game.camShake = 0.35 * v; E.shakeT = 4;
  if (!E.broken) {
    E.broken = true;
    const ws = game.houseWindows ? game.houseWindows() : []; E.saved.windows = ws.filter(w => !w.open);
    for (const w of ws) w.open = true; game.openWindows = ws.slice();
    for (let i = 0; i < 12; i++) game.audio.tone && game.audio.tone('sine', 2400 + Math.random() * 3000, 1600 + Math.random() * 2000, 0.06, 0.001, 0.5, 0.05 * i);
  }
}
function setFall(game, colour, rate, size) { const E = game.endw; E.fall.material.color.setHex(colour); E.fall.material.size = size || 0.09; E.fallRate = rate; E.fall.visible = rate > 0; }
function card(game, key) {
  const E = game.endw, [t, s] = ENDINGS[key];
  E.ended = true; E.cardT = 12;
  say(game, t + ' ' + s, 14);
  if (E.card) { if (E.cardTitle) E.cardTitle.textContent = t; if (E.cardText) E.cardText.textContent = s; E.card.style.opacity = '1'; }
}

/* ------------------------------------------------------------ start, stop */
BM.endWorldStart = function (game, key) {
  const E = game.endw; if (!E) return;
  if (E.key) BM.endWorldStop(game, true);
  Object.assign(E, { key, t: 0, phase: 'start', ended: false, shelterT: 0, freed: false, lc0: undefined, tint: null, tintK: 0, dim: 1, fog: 1, warmth: 1, said: {} });
  E.saved.night = game.night; E.saved.time = game.timeOfDay; E.saved.sky = game.sky && game.sky.mode;
  const A = game.audio;
  if (key === 'warning') say(game, 'Every radio in the house cuts out at once — then a voice: "This is the BBC. Here is an emergency announcement. An attack warning has been issued. Take cover immediately." Across the valley the sirens begin to wind up. Four minutes. Get below ground: the cellars, the storm cellar, the ice house.', 12);
  else if (key === 'asteroid') { E.rock.visible = true; say(game, 'A light in the sky, low in the east and getting brighter — not a plane, not a star: something big, coming in.', 7); }
  else if (key === 'volcano') { say(game, 'On the radio: a supervolcano has erupted on the other side of the world, and the ash cloud has reached Britain. "Stay indoors. Keep doors and windows closed. Do not drive." The light is already going brown.', 10); }
  else if (key === 'solar') { if (game.sky) game.sky.mode = 'aurora'; say(game, 'The whole sky is moving: curtains of red and green light from horizon to horizon, even in the south. The radio is nothing but a roar of static. The wires on the poles down the drive have started to buzz.', 9); }
  else if (key === 'flood') { if (BM.applyNight) BM.applyNight(game, 'storm'); E.level = -0.4; E.water.visible = true; say(game, 'It has rained for nine days. Now the river has come over the fields and up the lane, and the water is in the grounds. It will not stop rising. Get upstairs — and then higher.', 9); }
  else if (key === 'freeze') { if (BM.applyNight) BM.applyNight(game, BM.WEATHERS && BM.WEATHERS.blizzard ? 'blizzard' : 'snow'); E.ice.visible = true; say(game, 'The temperature is falling like a stone: minus ten, minus twenty, and still going. The cold comes through the walls. You will need fires — the hearths, the kitchen range — and to stay near them.', 9); }
  else if (key === 'meteors') { if (game.sky) game.sky.mode = 'meteors'; E.nextBall = 6; E.impacts = 0; say(game, 'Shooting stars — dozens of them, then hundreds, streaking across the whole sky. Something is wrong: they are getting brighter.', 7); }
  else if (key === 'sun') { if (BM.setTimeOfDay) BM.setTimeOfDay(game, 'day'); say(game, 'It is the middle of the day, and the light is wrong — thin and coppery, like an eclipse. The radio says nobody knows why. It is getting darker.', 8); }
  else if (key === 'haunted') { E.phase = 'haunt'; say(game, 'Every clock in the house strikes thirteen — and then, all together, they start to run backwards. Mist pours up out of the ground. Things are walking in the house that are not alive, and they are not hiding any more. Eleanor\'s voice, very close: "Tell the gatekeeper I\'m still here."', 12); }
  A.click && A.click();
};
BM.endWorldStop = function (game, quiet) {
  const E = game.endw; if (!E || !E.key) return;
  const key = E.key; E.key = null; E.ended = false;
  setFall(game, 0x888888, 0); E.water.visible = false; E.ice.visible = false; E.ash.visible = false; E.rock.visible = false;
  for (const b of E.balls) { b.on = false; b.g.visible = false; } for (const c of E.craters) c.g.visible = false;
  for (const gh of E.ghosts) gh.g.visible = false; E.ghostMat.opacity = 0;
  game.camShake = 0; E.flashV = 0;
  for (const el of [E.flashEl, E.frostEl, E.wetEl, E.card]) if (el) el.style.opacity = '0';
  if (E.saved.windows) { for (const w of E.saved.windows) w.open = false; game.openWindows = (game.openWindows || []).filter(w => w.open); E.saved.windows = null; }
  E.broken = false;
  if (E.saved.dead) { for (const l of E.saved.dead) { l.dead = false; l.scorched = false; } E.saved.dead = null; }
  if (E.saved.lodge !== undefined) { game.grid.setLodge(E.saved.lodge); E.saved.lodge = undefined; }
  if (game.sky) game.sky.mode = E.saved.sky || null;
  if (E.saved.night && BM.applyNight && game.night !== E.saved.night) BM.applyNight(game, E.saved.night);
  if (E.saved.time && BM.setTimeOfDay && game.timeOfDay !== E.saved.time) BM.setTimeOfDay(game, E.saved.time);
  if (!quiet) say(game, 'The world comes back to itself.', 3);
};

/* ------------------------------------------------------------- update */
BM.updateEndWorld = function (game, dt) {
  const E = game.endw; if (!E || game.world === 'modern') return;
  if (E.flashEl) E.flashEl.style.opacity = Math.max(0, E.flashV || 0).toFixed(2);
  E.flashV = Math.max(0, (E.flashV || 0) - dt / 2.5);
  if (E.shakeT > 0) { E.shakeT -= dt; game.camShake = Math.max(0, game.camShake - dt * 0.09); if (E.shakeT <= 0) game.camShake = 0; }
  if (E.cardT > 0) { E.cardT -= dt; if (E.cardT <= 0 && E.card) E.card.style.opacity = '0'; }
  if (!E.key) return;
  const key = E.key, p = game.player, A = game.audio, t = (E.t += dt);
  const once = (k, f) => { if (!E.said[k]) { E.said[k] = true; f(); } };

  /* ---------- the scenarios ---------- */
  if (key === 'warning') {
    if (t < 240) {
      siren(game, dt, 1);
      for (const m of [60, 120, 180, 220]) if (t > m) once('m' + m, () => say(game, m === 220 ? 'Twenty seconds.' : (240 - m) / 60 + (m === 180 ? ' minute' : ' minutes') + ' left. The sirens are still going.' + (below(game) ? '' : ' Get below ground.'), 4));
    } else once('flash', () => {
      flash(game, 1); E.tint = 0xffa060; E.tintK = 1;
      if (!below(game)) { game.teleport(-2, -3.2, -6, 0); say(game, 'The light comes through everything — through the walls, through your closed eyes. You do not remember getting to the cellar steps. You are at the bottom of them, on your knees.', 9); }
      else say(game, 'Even down here a light comes, from nowhere, white as a photographer\'s flash — and the house goes utterly silent.', 7);
    });
    if (t > 252) once('blast', () => { blast(game, 1); E.saved.lodge = game.grid.lodge; game.grid.setLodge(false); say(game, 'Then the blast: a long freight-train roar overhead, the whole house heaving. Glass bursting in every room upstairs. Doors slamming. Then dust, falling, and a terrible quiet.', 9); });
    if (t > 262) { setFall(game, 0x9a948a, 0.7, 0.12); E.tint = t < 300 ? 0xb04820 : 0x6a3a28; E.tintK = Math.max(0.8, Math.min(0.9, (t - 262) / 40)); E.dim = 0.5;   // a red-orange sky, going brown
      once('wbs', () => say(game, 'The radio crackles back: "This is the Wartime Broadcasting Service. This country has been attacked with nuclear weapons. Communications have been severely disrupted. Stay in your fall-out room. Do not go outside. Water must not be wasted."', 12));
      if (below(game)) E.shelterT += dt; else if (t - (E.warnT || 0) > 15) { E.warnT = t; say(game, 'Get back below ground — what is coming down outside is fallout.', 4); }
      if (E.shelterT > 180 && !E.ended) card(game, key);
    }
  }
  else if (key === 'asteroid') {
    if (t < 9) { const u = t / 9; E.rock.position.set(100 - 270 * u, 110 - 105 * u, -100 + 125 * u); E.rock.rotation.z = -1.1; E.rock.visible = true; }   // (coming down beyond the western hills, where the blast starts: 49zl)
    else once('flash', () => { E.rock.visible = false; flash(game, 0.9); E.tint = 0xffb070; E.tintK = 0.7; say(game, 'It goes down behind the hills to the west — and the whole horizon flashes white, brighter than noon. Then nothing. No sound at all.', 7); });
    if (t > 12 && t < 68) { E.tintK = Math.max(0.3, 0.7 - (t - 12) / 80); once('wait', () => say(game, 'The sound has not come yet. It is crossing the country at the speed of sound. Get indoors and away from the windows.', 6)); }
    if (t > 68) once('blast', () => { blast(game, 0.85); say(game, 'It arrives: a crack like the sky splitting, a gale out of nowhere bending every tree on the estate flat, every window on the west side bursting inwards.', 8); });
    if (t > 75) { E.tint = t < 120 ? 0xc06030 : 0x141010; E.tintK = t < 120 ? 0.85 : 0.95; E.dim = t < 120 ? Math.max(0.35, 1 - (t - 75) / 70) : 0.15; setFall(game, 0x7a746c, 0.5, 0.11); if (indoors(game)) E.shelterT += dt; if (E.shelterT > 150 && !E.ended) card(game, key); }
  }
  else if (key === 'volcano') {
    const k = Math.min(1, t / 60);
    setFall(game, 0xa09c94, 0.3 + 0.6 * k, 0.13); E.ash.visible = true; E.ash.material.opacity = Math.min(0.88, t / 160);
    E.tint = t % 120 < 20 ? 0x9a3020 : 0x5a5248; E.tintK = 0.8 * k; E.dim = 1 - 0.85 * k;
    if (A.ctx && indoors(game) && Math.random() < dt * 0.15 && A.creakBoard) A.creakBoard(0.7, (Math.random() - 0.5) * 2);
    if (t > 50) once('creak', () => say(game, 'Overhead, the roof creaks under the weight of the ash. It lies on the sills like grey snow and it does not melt.', 6));
    if (indoors(game)) E.shelterT += dt; else if (t - (E.warnT || 0) > 20) { E.warnT = t; say(game, 'The ash catches in your throat and stings your eyes. Get back inside.', 4); }
    if (E.shelterT > 240 && !E.ended) card(game, key);
  }
  else if (key === 'solar') {
    E.tint = (Math.floor(t / 7) % 2) ? 0x40a060 : 0xa03050; E.tintK = 0.35;
    if (t > 10) once('out', () => {
      const dead = []; for (const l of game.grid.lights) { if (l.kind === 'fire' || l.dead) continue; l.dead = true; l.powered = false; l.fraction = 0; l.seq = null; dead.push(l); }
      E.saved.dead = dead; boom(game, 0.3); flash(game, 0.25);
      say(game, 'Blue sparks run along every wire on the estate and the poles down the drive crackle like a fire — and every electric light there is goes out, at once, for good. A Carrington event: the radio called it that, before it died. You have fire, candles and the oil lamp.', 11);
    });
    const lit = (game.fires || []).filter(f => f.lit).length;
    if (t > 40 && lit < 2) once('hint', () => say(game, 'Light fires: the hearths, the kitchen range, the candles. That is your light and your heat now.', 6));
    if (t > 10 && (lit >= 3 ? t > 120 : t > 300) && !E.ended) card(game, key);
  }
  else if (key === 'flood') {
    const peak = 9.4, rise = 360;
    E.level = Math.min(peak, -0.4 + (peak + 0.4) * Math.min(1, t / rise));
    E.water.position.y = E.level; E.water.matrixAutoUpdate = true;
    // in the water you float, head up; Space lifts you a little
    const depth = E.level - p.y;
    if (depth > 1.25) { p.y = Math.max(p.y + Math.min(depth - 1.25, dt * 2.5), E.level - 1.4); p.vy = 0; p.grounded = true; once('swim', () => say(game, 'The water lifts you off your feet. Swim — and keep going up.', 4)); }   // (head and shoulders out, whatever the frame rate)
    for (const [lv, m] of [[0.4, 'The water is in the hall, brown and cold, coming up through the floorboards.'], [2.5, 'The ground floor is going under. Upstairs!'], [5.0, 'It is on the stairs, on the landing. The attic, then — and the clock tower.'], [8.0, 'The attic is flooding. The tower: the clock room, the belfry.']]) if (E.level > lv) once('l' + lv, () => say(game, m, 6));
    if (E.wetEl) E.wetEl.style.opacity = p.y + BM.PLAYER.eye < E.level ? '1' : '0';
    if (t > rise && (p.y > 10 || t > rise + 90) && !E.ended) card(game, key);
  }
  else if (key === 'freeze') {
    E.ice.material.opacity = Math.min(0.95, t / 60);
    E.tint = 0xb8c8d8; E.tintK = Math.min(0.5, t / 120);
    let warmNear = false; for (const f of game.fires || []) if (f.lit && f.kind !== 'candle' && f.pos && Math.hypot(f.pos.x - p.x, f.pos.y - p.y - 0.5, f.pos.z - p.z) < 3.5) warmNear = true;
    const lamp = game.lamps && game.lamps.mode === 'lamp';
    E.warmth = Math.max(0, Math.min(1, E.warmth + dt * (warmNear ? 1 / 20 : indoors(game) ? (lamp ? -1 / 600 : -1 / 300) : -1 / 80)));
    if (E.frostEl) E.frostEl.style.opacity = (1 - E.warmth).toFixed(2);
    if (E.warmth < 0.4) once('cold', () => say(game, 'You cannot feel your fingers. Get to a fire.', 4));
    if (E.warmth <= 0) { const R = (game.fires || []).find(f => f.id === 'range'); if (R) { R.lit = true; R.light.on = true; game.teleport(-12.2, 0, -9.6, -Math.PI / 2); } E.warmth = 0.6; E.said.cold = false; say(game, 'Everything goes slow and white... and you wake on the kitchen floor in front of the range, wrapped in every coat from the hooks, with the fire roaring. You must have got here somehow.', 9); }
    if (t > 300 && !E.ended) { if (BM.applyNight) BM.applyNight(game, 'clear'); card(game, key); }
  }
  else if (key === 'meteors') {
    E.nextBall -= dt;
    if (E.nextBall <= 0 && t < 140) {
      E.nextBall = 3 + Math.random() * 5;
      const b = E.balls.find(b => !b.on);
      if (b) { let x, z; for (let k = 0; k < 20; k++) { x = (Math.random() - 0.5) * 110; z = -40 + Math.random() * 120; if (Math.hypot(x - p.x, z - p.z) > 12 && !(BM.shelterAt && BM.shelterAt(x, 0.5, z))) break; }
        b.on = true; b.t = 0; b.x = x; b.z = z; b.dx = (Math.random() - 0.5) * 90; b.dz = (Math.random() - 0.5) * 90; b.g.visible = true; }
    }
    for (const b of E.balls) {
      if (!b.on) continue; b.t += dt; const u = Math.min(1, b.t / 2.2);
      b.g.position.set(b.x + b.dx * (1 - u), 120 * (1 - u), b.z + b.dz * (1 - u)); b.g.rotation.set(Math.atan2(b.dz, 120) * 0.9, 0, -Math.atan2(b.dx, 120) * 0.9);
      if (u >= 1) {
        b.on = false; b.g.visible = false; E.impacts++;
        const c = E.craters[(E.impacts - 1) % E.craters.length]; c.g.position.set(b.x, 0, b.z); c.g.visible = true; c.t = 0;
        const d = Math.hypot(b.x - p.x, b.z - p.z), v = Math.max(0.1, 1 - d / 90) * (0.4 + 0.6 * (A.exposure === undefined ? 1 : A.exposure));
        boom(game, v); if (d < 50) { game.camShake = 0.12 * (1 - d / 50); E.shakeT = 1.2; } flash(game, 0.15 * Math.max(0, 1 - d / 60));
        if (E.impacts === 1) say(game, 'A fireball comes down out of the sky and hits the grounds with a flash and a thud you feel through your feet. Then another. Stay under a roof.', 7);
      }
    }
    for (const c of E.craters) if (c.g.visible) { c.t += dt; for (const f of c.f) { const s = Math.max(0, 1 - c.t / 40) * (0.8 + 0.3 * Math.sin(game.time * 9 + f.position.x)); f.visible = s > 0.05; f.scale.set(0.6 * s, 1.3 * s, 0.6 * s); } }
    if (indoors(game)) E.shelterT += dt;
    if (t > 150 && !E.ended) card(game, key);
  }
  else if (key === 'sun') {
    const dark = t < 30 ? t / 30 * 0.4 : t < 38 ? 0.4 + (t - 30) / 8 * 0.6 : t < 260 ? 1 : Math.max(0, 1 - (t - 260) / 30);   // copper, then a sudden plunge
    E.tint = dark < 0.5 ? 0xa86a3a : 0x050608; E.tintK = Math.min(0.98, dark); E.dim = 1 - 0.97 * dark;
    if (game.weather && game.weather.stars && dark > 0.7) { game.weather.stars.visible = true; game.weather.starMat.opacity = (dark - 0.7) / 0.3; }
    if (t > 60) once('birds', () => say(game, 'The birds have stopped. Every one. It is so quiet you can hear the house ticking as it cools.', 6));
    if (t > 120) once('stars', () => say(game, 'Noon, and it is night. The stars are out over the estate. Only your lamps are left.', 6));
    if (t > 290 && !E.ended) card(game, key);
  }
  else if (key === 'haunted') {
    E.tint = 0x8aa098; E.tintK = E.freed ? Math.max(0, 0.7 - (E.freeT || 0) / 8) : Math.min(0.7, t / 10); E.fog = E.freed ? 1 : 2.6;
    // clocks running backwards
    if (E.lc0 === undefined) { E.lc0 = game.longcase ? game.longcase.time : 0; E.tc0 = game.clock_ && game.clock_.c ? game.clock_.c.time : 0; }
    if (!E.freed) { if (game.longcase) game.longcase.time = E.lc0 - t * 4; if (game.clock_ && game.clock_.c) game.clock_.c.time = E.tc0 - t * 4; }   // (every clock in the house, winding back)
    // the dead, walking
    E.ghostMat.opacity = E.freed ? Math.max(0, 0.35 - (E.freeT || 0) / 10) : Math.min(0.35, t / 8);
    for (const gh of E.ghosts) { gh.g.visible = E.ghostMat.opacity > 0.01; if (gh.r) { gh.a += gh.w * dt; gh.g.position.set(gh.cx + Math.cos(gh.a) * gh.r, gh.y, gh.cz + Math.sin(gh.a) * gh.r); gh.g.rotation.y = -gh.a; } }
    if (t > 40 && !E.freed) once('hint', () => say(game, 'The bell at the gates. "Tell the gatekeeper." Ring it.', 6));
    if (E.freed) { E.freeT += dt; E.eleanor.g.position.z = 84.5 + (E.freeT || 0) * 0.6; if (E.freeT > 9 && !E.ended) card(game, key); }
  }
  if (E.ended && E.cardT <= 0) { const k = E.key; BM.endWorldStop(game, true); }

  /* ---------- the falling stuff, round the camera ---------- */
  if (E.fall.visible) {
    const arr = E.fall.geometry.attributes.position.array, c = game.camera.position, n = arr.length / 3;
    for (let i = 0; i < n; i++) { let y = arr[i * 3 + 1] - dt * (0.8 + (i % 7) * 0.12) * (E.fallRate > 0 ? 1 : 0); if (y < 0) y += 25; arr[i * 3 + 1] = y; }
    E.fall.position.set(Math.round(c.x / 10) * 10, 0, Math.round(c.z / 10) * 10); E.fall.material.opacity = Math.min(0.9, E.fallRate) * (indoors(game) ? 0 : 1);
    E.fall.geometry.attributes.position.needsUpdate = true;
  }
  /* ---------- the sky and the light, over the weather ---------- */
  if (E.tint !== null && E.tintK > 0 && BM.FOG) {
    const col = E._c || (E._c = new THREE.Color()); col.setHex(E.tint);
    BM.FOG.exterior.colour.lerp(col, E.tintK); BM.FOG.exterior.density *= E.fog;
    if (BM.FOG.house) BM.FOG.house.colour.lerp(col, E.tintK * 0.4);
  }
  if (E.dim < 1 && game.fx) { if (game.fx.hemi) game.fx.hemi.intensity *= E.dim; if (game.fx.moon) game.fx.moon.intensity *= E.dim; if (game.grid) game.grid.daylight = (game.grid.daylight || 0) * E.dim; }
};

/* ------------------------------------------------------------- the panel */
if (BM.panelRows) {
  const rows0 = BM.panelRows;
  BM.panelRows = function (game) {
    const rows = rows0.apply(this, arguments);
    const E = game.endw; if (!E || game.world === 'modern') return rows;
    for (const [k, name] of SC) { const on = E.key === k; rows.push({ section: 'END OF THE WORLD', supply: '', k: 'more:end:' + k, name, value: on ? (E.ended ? 'OVER' : 'HAPPENING') : 'READY', on: true, lit: on, warming: on && !E.ended, live: true }); }
    return rows;
  };
}
if (BM.panelToggle) {
  const tog0 = BM.panelToggle;
  BM.panelToggle = function (game, k) {
    if (k && k.indexOf('more:end:') === 0 && game.endw) { const id = k.slice(9); if (game.endw.key === id) BM.endWorldStop(game); else BM.endWorldStart(game, id); return true; }
    return tog0.apply(this, arguments);
  };
}
})();
