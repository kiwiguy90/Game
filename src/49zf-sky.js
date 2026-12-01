/* ==========================================================================
   BLACKTHORN MANOR — MORE WEATHER, AND THE SKY
   New weathers (the pause menu and the panel's Weather row):
   - Blizzard: driving snow, white-out fog, a howling wind, it settles fast.
   - Hail: rain with hard white pellets that bounce and rattle on the roofs.
   - Gale: a roaring wind, the trees thrashing, thin rain, no thunder.
   - Sleet: rain and wet snow together; it does not settle.
   - Freezing fog: a dense white fog, still air, frost on everything.
   - Dry thunder: lightning and thunder, and not a drop of rain.
   The sky (a SKY row on the panel cycles them; some come by themselves):
   - Northern lights: slow green and violet curtains over the north.
   - Shooting stars, on clear nights.
   - A moonbow: when the storm blows itself out at night, a pale white bow
     of moonlight across the rain going away over the lake.
   - A lightning-struck tree: once in the storm, a bolt splits the old oak
     by the drive; it burns for a while and smoulders.
   - A weathervane on the clock tower turns to the wind, and wind chimes on
     the porch ring in it.
   ========================================================================== */
(function () {
'use strict';
const BM = window.BM;
const G = BM.G;

Object.assign(BM.WEATHERS, { blizzard: 'Blizzard', hail: 'Hail', gale: 'Gale', sleet: 'Sleet', freezingfog: 'Freezing fog', drythunder: 'Dry thunder' });
BM.WEATHER_SAYS = {
  blizzard: 'The wind gets up and the snow comes sideways out of the dark: a blizzard. You can barely see the lamps.',
  hail: 'A rattle on the roofs like gravel thrown — hail, bouncing white off the steps and the drive.',
  gale: 'The wind rises to a roar. The trees thrash, slates lift and clatter, every door in the house bangs in its frame.',
  sleet: 'The rain turns grey and heavy: sleet, half snow, half water, and colder than either.',
  freezingfog: 'Everything goes still, and a white fog comes down, so cold it freezes where it touches. Frost creeps over the lawns.',
  drythunder: 'Thunder all round the house, and lightning — and not a single drop of rain. The air smells of iron.',
};
// each weather: rain (0..1), snow (falling 0..1), settle (max snow cover), lightning, wind (tree sway and gusts), fog colour and density
const W_SPEC = {
  blizzard: { rain: 0, snow: 1, settle: 1, fast: true, lightning: false, wind: 2.6, fog: 0xa8b0bc, dens: 0.09 },
  hail: { rain: 0.8, hail: 1, lightning: true, wind: 1.4 },
  gale: { rain: 0.35, lightning: false, wind: 3.2 },
  sleet: { rain: 0.55, snow: 0.6, settle: 0.12, lightning: false, wind: 1.6 },
  freezingfog: { rain: 0, snow: 0, settle: 0.35, frost: true, lightning: false, wind: 0.2, fog: 0x6a7480, dens: 0.065 },
  drythunder: { rain: 0, lightning: true, wind: 1.2, storm: true },
};
BM.WEATHER_SPEC = W_SPEC;
BM.windK = game => { const s = W_SPEC[game.night]; return s ? s.wind : game.night === 'storm' ? 1 : game.night === 'rain' ? 0.6 : game.night === 'snow' ? 0.3 : 0.15; };
BM.snowFall = game => { const s = W_SPEC[game.night]; return game.night === 'snow' ? 1 : s && s.snow ? s.snow : 0; };
BM.snowSettle = game => { const s = W_SPEC[game.night]; return game.night === 'snow' ? 1 : s && s.settle !== undefined ? s.settle : 0; };

const applyNight0 = BM.applyNight;
BM.applyNight = function (game, night) {
  const s = W_SPEC[night];
  applyNight0(game, s ? 'storm' : night);
  if (!s) return;
  const W = game.weather; game.night = night; game.story.night = night;
  if (!W) return;
  W.rain = s.rain; W.noLightning = !s.lightning;
  game.storm = s.rain > 0 || s.lightning || !!s.hail;   // (the rain shader and the thunder run off this)
  if (!game.storm) W.said = 2;
  if (s.fog) { W.fog0.setHex(s.fog); W.dens0 = s.dens; }
};

BM.buildSky = function (B, game) {
  const S = game.sky = { mode: null, auroraV: 0, stars: [], starT: 8, moonbowV: 0, moonbowSaid: false, struck: false, burn: 0, vane: 0, vaneTarget: 0, chimeT: 0, hailT: 0, gustT: 0 };
  const root = B.zones.exterior;
  /* ---- the northern lights: tall curtains of light, far off, curving round the north ---- */
  const auroraMat = new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, amt: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: [
      'uniform float time; uniform float amt; varying vec2 vUv;',
      'void main(){',
      '  float x = vUv.x * 9.0, t = time * 0.05;',
      '  float folds = 0.5 + 0.5 * sin(x * 2.3 + sin(x * 0.7 + t * 3.0) * 2.0 + t * 4.0);',
      '  float rays = 0.6 + 0.4 * sin(x * 31.0 + sin(x * 5.0 + t) * 3.0);',
      '  float bottom = smoothstep(0.0, 0.12, vUv.y), top = 1.0 - smoothstep(0.35, 1.0, vUv.y);',
      '  vec3 green = vec3(0.25, 1.0, 0.55), violet = vec3(0.6, 0.25, 0.9);',
      '  vec3 c = mix(green, violet, smoothstep(0.35, 0.9, vUv.y));',
      '  float a = folds * rays * bottom * top * amt * 0.55;',
      '  gl_FragColor = vec4(c * a, 1.0);',
      '}'].join('\n'),
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
  });
  const ag = new THREE.CylinderGeometry(260, 260, 120, 48, 1, true, -Math.PI * 0.45, Math.PI * 0.9); ag.userData.canonical = 'fitting:aurora';
  const aurora = S.aurora = new THREE.Mesh(ag, auroraMat); aurora.position.set(0, 95, 0); aurora.rotation.y = Math.PI; aurora.renderOrder = -1; aurora.frustumCulled = false;
  aurora.userData.dynamic = true; aurora.visible = false; root.add(aurora); S.auroraMat = auroraMat;
  /* ---- shooting stars: a pool of thin streaks ---- */
  for (let i = 0; i < 3; i++) {
    const m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const s = new THREE.Mesh(G.box, m); s.scale.set(0.15, 0.15, 14); s.userData.dynamic = true; s.visible = false; s.frustumCulled = false; root.add(s);
    S.stars.push({ m: s, mat: m, t: 1, dur: 0.8, from: new THREE.Vector3(), dir: new THREE.Vector3() });
  }
  /* ---- the moonbow: a pale arc over the lake ---- */
  { const L = BM.ESTATE_PLACES && BM.ESTATE_PLACES.LK, cx = L ? L.cx : 50, cz = L ? L.cz - 60 : -90;
    const mat = new THREE.ShaderMaterial({ uniforms: { amt: { value: 0 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float amt; varying vec2 vUv; void main(){ float r = vUv.y; float band = smoothstep(0.0, 0.35, r) * (1.0 - smoothstep(0.65, 1.0, r)); vec3 c = mix(vec3(0.75,0.8,1.0), vec3(1.0,0.95,0.85), r); float fade = smoothstep(0.0, 0.15, vUv.x) * (1.0 - smoothstep(0.85, 1.0, vUv.x)); gl_FragColor = vec4(c * band * fade * amt * 0.35, 1.0); }',
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
    const bg = new THREE.RingGeometry(70, 78, 64, 1, 0, Math.PI); bg.userData.canonical = 'fitting:moonbow';
    const bow = S.moonbow = new THREE.Mesh(bg, mat);
    bow.position.set(cx, -8, cz); bow.userData.dynamic = true; bow.visible = false; bow.frustumCulled = false; root.add(bow); S.moonbowMat = mat; }
  /* ---- hail: white pellets falling and bouncing round you ---- */
  { const N = 220, hm = new THREE.MeshBasicMaterial({ color: 0xe8eef2 });
    const im = S.hailMesh = new THREE.InstancedMesh(G.sphere, hm, N); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.userData.dynamic = true; im.frustumCulled = false; im.visible = false; root.add(im);
    S.hail = Array.from({ length: N }, () => ({ x: 0, y: -10, z: 0, vy: 0, bounced: 0 })); }
  /* ---- the oak by the drive that the lightning will find ---- */
  { const x = -26, z = 46; const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g);
    B.mesh(G.post, 'bark', 0, 2.2, 0, 0.9, 4.4, 0.9, 0, g);
    for (const [a, l, t] of [[0.4, 3.6, 0.7], [2.3, 3.2, 0.8], [4.1, 3.8, 0.6], [5.4, 2.8, 0.9]]) { const m = B.mesh(G.post, 'bark', Math.cos(a) * Math.sin(t) * l / 2, 4.0 + Math.cos(t) * l / 2, Math.sin(a) * Math.sin(t) * l / 2, 0.35, l, 0.35, 0, g); m.rotation.set(Math.sin(a) * t, 0, -Math.cos(a) * t); }
    for (let i = 0; i < 10; i++) { const a = i * 0.63; B.mesh(G.lowSphere, i % 2 ? 'leaves' : 'leavesDark', Math.cos(a) * 2.4, 6.2 + (i % 3) * 0.6, Math.sin(a) * 2.4, 3.2, 2.0, 3.0, 0, g); }
    g.traverse(o => { o.userData.dynamic = true; o.matrixAutoUpdate = true; });
    B.phys.addWall(x - 0.45, x + 0.45, z - 0.45, z + 0.45, 0, 4, { kind: 'tree', occludes: false, tag: 'oak' });
    // the split: hidden until it happens — a scorched cleft, a fallen limb, embers
    const split = new THREE.Group(); split.position.set(x, 0, z); split.visible = false; root.add(split);
    // two halves of the trunk, leaning apart from a charred cleft; a limb down on the grass
    for (const sd of [-1, 1]) { const h = B.box('bark', sd * 0.3, 2.1, 0, 0.42, 4.2, 0.9, 0, split); h.rotation.z = -sd * 0.18; const c = B.box('black', sd * 0.08, 2.1, 0, 0.06, 4.0, 0.8, 0, split); c.rotation.z = -sd * 0.18;   // leaning apart
      // what is left of the crown rides on each half: a limb out from the top, and a ragged clump of leaves on it
      const tx = sd * (0.3 + Math.sin(0.18) * 2.1), ty = 2.1 + Math.cos(0.18) * 2.1;
      const lm = B.mesh(G.post, 'bark', tx + sd * 0.55, ty + 0.3, 0, 0.26, 1.4, 0.26, 0, split); lm.rotation.z = -sd * 0.9;
      B.mesh(G.lowSphere, 'leavesDark', tx + sd * 1.15, ty + 0.75, 0.2, 2.2, 1.3, 1.9, 0, split); B.mesh(G.lowSphere, 'leaves', tx + sd * 0.8, ty + 1.05, -0.5, 1.4, 0.9, 1.3, 0, split); }
    { const lb = B.mesh(G.post, 'bark', 2.6, 0.3, 1.2, 0.38, 4.2, 0.38, 0, split); lb.rotation.set(0.25, 0, Math.PI / 2 - 0.12); }
    const ember = new THREE.MeshBasicMaterial({ color: 0xff5010 }); for (let i = 0; i < 7; i++) B.mesh(G.lowSphere, ember, (Math.random() - 0.5) * 0.15, 0.6 + i * 0.45, (Math.random() - 0.5) * 0.5, 0.1, 0.22, 0.1, 0, split);
    split.traverse(o => { o.userData.dynamic = true; o.matrixAutoUpdate = true; });
    const flames = new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const fl = []; for (let i = 0; i < 8; i++) { const f = new THREE.Mesh(G.cone, flames); f.position.set(x + (Math.random() - 0.5) * 0.2, 1.2 + i * 0.42, z + (i % 2 ? 0.5 : -0.5)); f.scale.set(0.5, 1.0, 0.5); f.userData.dynamic = true; root.add(f); fl.push(f); }
    S.oak = { g, x, z, split, ember, flames, fl, light: B.fixture({ id: 'oak-fire', name: 'Burning oak', circuit: 'fire', kind: 'fire', style: 'none', pos: [x, 2.5, z], colour: 0xff7a2a, target: 2.2, range: 18, on: false, lightType: 'flicker', noFail: true }) };
  }
  /* ---- the weathervane on the clock tower, and wind chimes in the porch ---- */
  { const v = S.vaneG = new THREE.Group(); v.position.set(0, 18.9, 11.8); root.add(v);
    B.mesh(G.post, 'iron', 0, -0.4, 0, 0.04, 0.9, 0.04);
    v.position.y = 19.3;
    B.box('iron', 0, 0, 0, 1.2, 0.03, 0.03, 0, v); B.mesh(G.cone, 'iron', 0.62, 0, 0, 0.12, 0.2, 0.12, 0, v).rotation.z = -Math.PI / 2;
    B.box('iron', -0.5, 0.06, 0, 0.25, 0.2, 0.02, 0, v);   // the tail
    // the cockerel on top
    const ck = new THREE.Group(); ck.position.set(0, 0.25, 0); v.add(ck); B.mesh(G.sphere, 'iron', 0, 0, 0, 0.32, 0.22, 0.06, 0, ck); B.mesh(G.sphere, 'iron', 0.15, 0.14, 0, 0.1, 0.12, 0.05, 0, ck); B.box('iron', -0.18, 0.12, 0, 0.12, 0.22, 0.03, 0, ck);
    for (const [dx, dz, t] of [[0.5, 0, 'E'], [-0.5, 0, 'W'], [0, 0.5, 'S'], [0, -0.5, 'N']]) { B.box('iron', dx / 2, -0.25, dz / 2, Math.abs(dx) || 0.02, 0.02, Math.abs(dz) || 0.02); }
    v.traverse(o => { o.userData.dynamic = true; o.matrixAutoUpdate = true; });
    // the wind chimes: a wrought-iron bracket off the front wall, a wooden disc on a chain, five tubes on their strings
    const cx = 1.9, cz = 12.75;
    S.chimes = { pos: { x: cx, y: 2.5, z: cz } };
    B.box('iron', cx, 2.8, (12.22 + cz) / 2, 0.03, 0.03, cz - 12.2); B.box('iron', cx, 2.8, 12.23, 0.1, 0.14, 0.02);
    B.box('iron', cx, 2.73, cz, 0.008, 0.13, 0.008);
    B.mesh(G.cyl, 'darkWood', cx, 2.65, cz, 0.22, 0.03, 0.22);
    for (let i = 0; i < 5; i++) { const tx = cx + Math.cos(i * 1.26) * 0.08, tz = cz + Math.sin(i * 1.26) * 0.08, h = 0.3 + i * 0.05, top = 2.55 - i * 0.02;
      B.box('linen', tx, (2.635 + top) / 2, tz, 0.004, 2.635 - top, 0.004); B.mesh(G.cyl, 'brass', tx, top - h / 2, tz, 0.02, h, 0.02); }
  }
};

/* the panel's sky row */
BM.SKY_MODES = [[null, 'NONE'], ['aurora', 'NORTHERN LIGHTS'], ['meteors', 'SHOOTING STARS'], ['moonbow', 'MOONBOW']];
BM.skyCycle = function (game) {
  const S = game.sky, i = BM.SKY_MODES.findIndex(m => m[0] === S.mode), next = BM.SKY_MODES[(i + 1) % BM.SKY_MODES.length];
  S.mode = next[0];
  game.ui.say({ aurora: 'Over the north the sky begins to move: green curtains of light, folding and unfolding, violet at the top.', meteors: 'You look up just in time: a shooting star — and another.', moonbow: 'Across the lake, a pale white arch of moonlight on the going rain: a moonbow.' }[S.mode] || 'The sky goes back to the weather.', 5);
  return next[1];
};
BM.strikeOak = function (game) {
  const S = game.sky, O = S.oak; if (S.struck) return;
  S.struck = true; S.burn = 1;
  O.split.visible = true; O.g.visible = false;   // the old trunk, its limbs and its crown go; the split halves keep a little of it (built above)
  O.light.on = true;
  if (game.fx && game.fx.strike) game.fx.strike(true);
  const p = game.player, d = Math.hypot(p.x - O.x, p.z - O.z), A = game.audio;
  if (A.bang) A.bang(Math.max(0.3, 1 - d / 80));
  game.ui.say('A blinding white crack — right on top of the old oak by the drive. It splits from the crown down, and the heart of it is burning.', 7);
};

BM.updateSky = function (game, dt) {
  const S = game.sky; if (!S || game.world === 'modern') return;
  const W = game.weather, p = game.player, A = game.audio, t = game.time, cam = game.camera.position;
  const night = (game.grid.daylight || 0) < 0.3, clear = W ? W.clear : 0, outside = game.ctx && game.ctx.zone === 'exterior';
  const ex = A && A.exposure !== undefined ? A.exposure : (outside ? 1 : 0.3);   // how much of the outdoors reaches you (60-audio.js)
  const spec = W_SPEC[game.night], wind = BM.windK(game);
  /* the wind: faster sway in the trees, gusts in the audio */
  S.windT = (S.windT || 0) + dt * (0.6 + wind * 0.8); if (BM.wind) BM.wind.value = S.windT;
  if (A.ctx && A.loops && A.loops.wind && wind > 1.3) { S.gustT -= dt; if (S.gustT <= 0) { S.gustT = 2 + Math.random() * 4; A.burst(A.brown, 'bandpass', 180 + Math.random() * 200, 1.5, 0.06 * wind * ex, 0.8, 2.5); } }
  /* hail: pellets round you, a rattle on the roofs */
  const hailing = spec && spec.hail && (!W || W.clear < 0.5);
  S.hailMesh.visible = !!hailing && outside;
  if (hailing) {
    const m4 = S._m || (S._m = new THREE.Matrix4()), q = S._q || (S._q = new THREE.Quaternion()), v = S._v || (S._v = new THREE.Vector3()), sc = S._s || (S._s = new THREE.Vector3());
    S.hail.forEach((h, i) => {
      if (h.y < -1 || Math.abs(h.x - cam.x) > 14 || Math.abs(h.z - cam.z) > 14) { h.x = cam.x + (Math.random() - 0.5) * 24; h.z = cam.z + (Math.random() - 0.5) * 24; h.y = cam.y + 6 + Math.random() * 10; h.vy = -14; h.bounced = 0; }
      h.vy -= 9.8 * dt; h.y += h.vy * dt;
      const ground = 0.03; if (h.y < ground && h.bounced < 2) { h.y = ground; h.vy = -h.vy * 0.3; h.bounced++; } else if (h.y < ground) h.y = -2;
      v.set(h.x, h.y, h.z); sc.setScalar(0.025); m4.compose(v, q, sc); S.hailMesh.setMatrixAt(i, m4);
    });
    S.hailMesh.instanceMatrix.needsUpdate = true;
    if (A.ctx && ex > 0.02) { S.hailT += dt * 90 * ex; while (S.hailT > 1) { S.hailT -= 1; A.burst(A.white, 'highpass', 4000 + Math.random() * 4000, 2, 0.025 * ex, 0.001, 0.02); } }
  }
  /* the northern lights: by themselves sometimes on a clear night; always when chosen */
  const auroraWant = (S.mode === 'aurora' || (game.night === 'clear' && night && Math.sin(t * 0.0035 - 2.2) > 0.85)) ? (night ? 1 : 0.15) : 0;
  S.auroraV += (auroraWant - S.auroraV) * Math.min(1, dt * 0.3);
  S.aurora.visible = S.auroraV > 0.01; if (S.aurora.visible) { S.aurora.position.set(cam.x, 95, cam.z); S.auroraMat.uniforms.time.value = t; S.auroraMat.uniforms.amt.value = S.auroraV; }
  /* shooting stars */
  const starsOn = night && (S.mode === 'meteors' || (clear > 0.8 && !game.storm));
  S.starT -= dt;
  if (starsOn && S.starT <= 0) {
    S.starT = S.mode === 'meteors' ? 1.5 + Math.random() * 3 : 20 + Math.random() * 40;
    const st = S.stars.find(s => s.t >= 1);
    if (st) { const a = Math.random() * 6.28; st.from.set(cam.x + Math.cos(a) * 150, 90 + Math.random() * 30, cam.z + Math.sin(a) * 150); st.dir.set(-Math.cos(a) + (Math.random() - 0.5), -0.35, -Math.sin(a) + (Math.random() - 0.5)).normalize(); st.t = 0; st.dur = 0.6 + Math.random() * 0.6; st.m.visible = true; }
  }
  for (const st of S.stars) {
    if (st.t >= 1) { st.m.visible = false; continue; }
    st.t += dt / st.dur; const k = Math.min(1, st.t);
    st.m.position.copy(st.from).addScaledVector(st.dir, k * 70); st.m.lookAt(st.m.position.clone().add(st.dir)); st.mat.opacity = Math.sin(k * Math.PI) * 0.9;
  }
  /* the moonbow: when the storm clears at night, while the last rain goes away over the lake */
  const goingRain = W && W.started && W.clear > 0.35 && W.clear < 0.95 && game.night === 'storm';
  if (goingRain && night && !S.moonbowSaid && outside) { S.moonbowSaid = true; game.ui.say('Over the lake, against the last of the rain going away, a pale white arch: a moonbow. You have heard of them. You have never seen one.', 7); }
  const bowWant = (S.mode === 'moonbow' || (goingRain && night)) ? 1 : 0;
  S.moonbowV += (bowWant - S.moonbowV) * Math.min(1, dt * 0.4);
  S.moonbow.visible = S.moonbowV > 0.01; if (S.moonbow.visible) { S.moonbowMat.uniforms.amt.value = S.moonbowV; S.moonbow.lookAt(cam.x, S.moonbow.position.y, cam.z); }
  /* the oak: once in the storm, a while after you have come in at the gates */
  const live = !game.headless || (game.opts && game.opts.events);
  if (live && !S.struck && game.storm && !(W && W.noLightning) && game.gates.lockedIn && p.z < 70) { S.oakT = (S.oakT || 0) + dt; if (S.oakT > 300) BM.strikeOak(game); }
  if (S.burn > 0) {
    const O = S.oak, rainy = W ? W.rain * (1 - W.clear) : 0;
    S.burn = Math.max(0, S.burn - dt / (rainy > 0.4 ? 150 : 400));
    O.flames.opacity = Math.min(0.9, S.burn * 1.4);
    O.fl.forEach((f, i) => { const h = 0.6 + 0.5 * Math.abs(Math.sin(t * (3 + i * 0.4) + i)); f.scale.set(0.5 * S.burn + 0.1, h * S.burn + 0.1, 0.5 * S.burn + 0.1); f.visible = S.burn > 0.02; });
    O.light.target = 0.4 + 1.8 * S.burn; O.ember.color.setHex(0xff5010).multiplyScalar(0.3 + 0.7 * Math.abs(Math.sin(t * 1.7)));
    if (S.burn <= 0) O.light.target = 0.25;   // and then it smoulders
  }
  /* the weathervane follows the wind; in a gale it swings about */
  if (Math.random() < dt * 0.05) S.vaneTarget += (Math.random() - 0.5) * 0.8;
  const gust = wind > 1.3 ? Math.sin(t * 2.3) * 0.25 * wind : 0;
  S.vane += (S.vaneTarget + gust - S.vane) * Math.min(1, dt * (0.4 + wind * 0.3));
  S.vaneG.rotation.y = S.vane;
  /* the wind chimes: a note now and then in a breeze, a jangle in a gale; none when it is still */
  if (A.ctx && wind > 0.4) {
    const d = Math.hypot(p.x - S.chimes.pos.x, p.z - S.chimes.pos.z), v = Math.max(0, 1 - d / 26) * (A.exposure === undefined ? (outside ? 1 : 0.3) : A.exposure);   // through shut windows, nothing
    S.chimeT -= dt * wind;
    if (v > 0.01 && S.chimeT <= 0) { S.chimeT = 0.6 + Math.random() * (3 / wind); const notes = [1047, 1175, 1319, 1568, 1760]; const n = notes[Math.floor(Math.random() * notes.length)]; A.tone('sine', n, n, 0.04 * v, 0.002, 2.2); A.tone('sine', n * 2.76, n * 2.76, 0.012 * v, 0.002, 0.8); }
  }
};

BM.skySave = g => g.sky ? { mode: g.sky.mode, struck: g.sky.struck } : null;
BM.skyLoad = function (g, s) { const S = g.sky; if (!S || !s) return; S.mode = s.mode || null; if (s.struck) { const say = g.ui.say, fs = g.fx.strike, bang = g.audio.bang; g.ui.say = () => {}; g.fx.strike = () => {}; g.audio.bang = null; BM.strikeOak(g); S.burn = 0; S.oak.light.target = 0.25; g.ui.say = say; g.fx.strike = fs; g.audio.bang = bang; } };
})();
