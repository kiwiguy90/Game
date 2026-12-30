/* ==========================================================================
   BLACKTHORN MANOR — 3e. POOL WATER
   A swimming pool is clear water over tile, and nearly everything you see
   of it is the tile. So a pool here is two things:

   - the shell: the floor and walls, tiled (squares with pale grout, each
     tile its own shade, a band of small dark tiles at the waterline). Under
     the water its lines wobble as the ripples bend your line of sight, the
     sun lies on it in a moving net of light, and it takes the water's
     colour: red is soaked up first, so deep water is bluer. At night the
     lamps under the water make the whole shell glow.
   - the surface: no colour of its own at all. Looking down you look
     through it; across it, it mirrors the sky and whatever stands round
     the pool, more and more the lower you look. It moves in long swells
     and short chop, harder when the pumps run, and rings spread from
     wherever water lands on it. The sun glints off it. In rain it rings
     with drops; in snow it freezes over.

   new BM.PoolWater({ level, tile }) makes a pool; its shell() and surface()
   are the two materials; clear() is the same water for anything that is
   not a flat surface (a jet: a rod of glass that carries a lamp's light
   down its length); fall() is water broken white: a sheet over a weir, the
   film running down a slide. That one is lit like anything else in the
   garden, so it is grey at night until a lamp finds it.
   ========================================================================== */
(function () {
'use strict';
const BM = window.BM;
const NR = 8, NL = 4;
const SHARED = { pwTime: { value: 0 }, pwIce: { value: 0 }, pwRain: { value: 0 }, pwSky: { value: new THREE.Color(0x101418) }, pwDark: { value: 0 } };
/* 1 while the scene's own picture of its light is being taken (58-light): a lit pool is in that picture for the stone and
   the chairs beside it, but faintly, or every leaf in the park would shine with it */
BM.PROBE_DRAW = BM.PROBE_DRAW || { value: 0 };
BM.POOL_UNIFORMS = SHARED;

const WAVES = [
  '#define PW_NR ' + NR,
  'uniform float pwTime; uniform float pwChop; uniform float pwIce; uniform float pwRain; uniform vec4 pwRing[PW_NR];',
  'float pwHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
  // the slope of the surface at a point: five sines each travelling its own way, and a ring round every place water lands
  'vec2 pwSlope(vec2 p) {',
  '  float t = pwTime; vec2 s = vec2(0.0);',
  '  s += vec2(0.92, 0.39) * 0.030 * cos(dot(p, vec2(0.92, 0.39)) * 3.3 - t * 1.9);',
  '  s += vec2(-0.48, 0.88) * 0.034 * cos(dot(p, vec2(-0.48, 0.88)) * 5.7 - t * 2.6 + 1.3);',
  '  s += vec2(0.26, -0.97) * 0.030 * cos(dot(p, vec2(0.26, -0.97)) * 9.9 - t * 3.7 + 4.1);',
  '  s += vec2(-0.83, -0.56) * 0.024 * cos(dot(p, vec2(-0.83, -0.56)) * 17.0 - t * 5.2 + 2.2);',
  '  s += vec2(0.6, 0.8) * 0.018 * cos(dot(p, vec2(0.6, 0.8)) * 29.0 - t * 7.4 + 0.7);',
  '  s *= pwChop;',
  '  for (int i = 0; i < PW_NR; i++) { vec4 R = pwRing[i]; if (R.z <= 0.0) continue;',
  '    vec2 d = p - R.xy; float r = length(d) + 0.001;',
  '    s += d / r * R.z * cos(r * 15.0 - t * 9.0 + R.w) * exp(-r * 0.75) / (0.6 + r); }',
  '  return s * (1.0 - pwIce);',
  '}',
  // rings where raindrops land
  'vec2 pwDrops(vec2 p) {',
  '  vec2 acc = vec2(0.0);',
  '  for (int k = 0; k < 2; k++) {',
  '    vec2 pp = p * 2.6 + float(k) * 17.3; vec2 cell = floor(pp); vec2 f = fract(pp) - 0.5;',
  '    float h = pwHash(cell + float(k) * 3.1); vec2 off = (vec2(pwHash(cell + 1.7), pwHash(cell + 4.3)) - 0.5) * 0.5;',
  '    float ph = fract(pwTime * 1.15 + h); float ring = ph * 0.42; vec2 d = f - off; float r = length(d);',
  '    acc += d / max(r, 0.001) * sin((r - ring) * 70.0) * (1.0 - ph) * (1.0 - smoothstep(0.0, 0.07, abs(r - ring)));',
  '  }',
  '  return acc;',
  '}',
].join('\n');

const SHELL_PARS = [
  '#define PW_NL ' + NL,
  'uniform float pwLevel; uniform float pwDark; uniform float pwProbe; uniform vec4 pwLamp[PW_NL]; uniform vec3 pwLampCol; uniform vec3 pwTileA; uniform vec3 pwTileB; uniform vec3 pwBand; uniform vec3 pwGrout; uniform float pwSize;',
  // squares with a pale joint between them, each its own shade; a band of small dark tiles where the water meets the wall
  'vec3 pwTile(vec3 p, vec3 n, float depth) {',
  '  vec2 uv = abs(n.y) > 0.6 ? p.xz : (abs(n.x) > 0.6 ? p.zy : p.xy);',
  '  float band = abs(n.y) > 0.6 ? 0.0 : step(-0.20, depth) * step(depth, 0.10);',
  '  float size = mix(pwSize, 0.05, band);',
  '  vec2 g = uv / size; vec2 f = abs(fract(g) - 0.5); float w = max(max(fwidth(g.x), fwidth(g.y)), 0.002);',
  '  float joint = smoothstep(0.47 - w, 0.47 + w, max(f.x, f.y)) * (1.0 - smoothstep(0.15, 0.5, w));',
  '  float near = 1.0 - smoothstep(0.2, 0.9, w);',                       // (far off, a tile is smaller than a pixel: its own shade would only glitter)
  '  float h = mix(0.5, pwHash(floor(g)), near);',
  '  vec3 tile = mix(mix(pwTileA, pwTileB, h), pwBand * (0.75 + 0.5 * h), band) * (0.95 + 0.1 * mix(0.5, pwHash(floor(g) + 7.7), near));',
  '  return mix(tile, pwGrout, joint * mix(0.8, 0.5, band));',
  '}',
  // the net of light the sun makes on the bottom (after Dave Hoskins\' tiling water caustic)
  'float pwCaustic(vec2 p, float t) {',
  '  vec2 q = mod(p * 2.6, 6.28318530718) - 250.0; vec2 i = q; float c = 1.0;',
  '  for (int n = 0; n < 4; n++) {',
  '    float tt = t * (1.0 - (3.5 / float(n + 1)));',
  '    i = q + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));',
  '    c += 1.0 / length(vec2(q.x / (sin(i.x + tt) / 0.005), q.y / (cos(i.y + tt) / 0.005)));',
  '  }',
  '  c = 1.17 - pow(c / 4.0, 1.4);',
  '  return pow(abs(c), 8.0);',
  '}',
].join('\n');
const SHELL_COLOUR = [
  'float pwDepth = pwLevel - bmWP.y;',                                   // metres under the surface
  'float pwUnder = smoothstep(0.0, 0.03, pwDepth);',
  'vec3 pwN = normalize(bmWN);',
  // what the ripples do to your line of sight: more, the deeper the tile lies
  'vec2 pwW = pwSlope(bmWP.xz) * (0.3 * min(pwDepth, 2.5) + 0.02) * pwUnder;',
  'diffuseColor.rgb = pwTile(bmWP + vec3(pwW.x, (pwW.x + pwW.y) * 0.5, pwW.y), pwN, pwDepth);',
].join('\n');
const SHELL_LIGHT = [
  'if (pwUnder > 0.0) {',
  '  vec2 pwPc = abs(pwN.y) > 0.5 ? bmWP.xz : vec2(bmWP.x + bmWP.z, bmWP.y * 1.4);',
  '  float pwC = pwCaustic(pwPc, pwTime * 0.55) * (1.0 - pwIce);',
  '  float pwK = pwUnder * (1.0 - pwIce);',
  '  reflectedLight.directDiffuse *= mix(1.0, 0.62 + 2.4 * pwC * (0.5 + 0.5 * min(pwChop, 1.0)), pwK);',
  // light goes down through the water to the tile and comes back up to you: red goes first
  '  vec3 pwExt = exp(-vec3(0.46, 0.085, 0.05) * (pwDepth * 2.0 + 0.3));',
  '  float pwL = dot(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, vec3(0.3333)) / max(dot(diffuseColor.rgb, vec3(0.3333)), 0.05);',
  '  reflectedLight.directDiffuse *= mix(vec3(1.0), pwExt, pwUnder); reflectedLight.indirectDiffuse *= mix(vec3(1.0), pwExt, pwUnder);',
  '  reflectedLight.indirectDiffuse += vec3(0.05, 0.30, 0.38) * pwL * (1.0 - pwExt.r) * pwUnder * 0.3;',   // …and the water itself scatters a little back
  '  reflectedLight.directSpecular *= 1.0 - pwUnder; reflectedLight.indirectSpecular *= 1.0 - 0.85 * pwUnder;',
  // the lamps under the water: the shell glows, brightest round each lamp, and their light swims
  '  float pwG = 0.0; for (int i = 0; i < PW_NL; i++) { vec4 Lm = pwLamp[i]; vec3 d = bmWP - Lm.xyz; pwG += Lm.w / (1.0 + dot(d, d) * 0.14); }',
  '  pwG = pwG / (1.0 + 3.0 * pwG);',                                   // (evenly: right by a lamp is not ten times the far end)
  '  totalEmissiveRadiance += pwLampCol * diffuseColor.rgb * mix(vec3(1.0), pwExt, 0.7) * pwG * (0.42 + 1.1 * pwC) * pwUnder * (0.95 + 2.0 * pwDark) * (1.0 - 0.85 * pwProbe);',   // (after dark they are all there is: the whole pool glows)
  '}',
].join('\n');

const SURF_NORMAL = [
  '{ vec2 pwS = pwSlope(bmWP.xz) * clamp(1.3 - length(vViewPosition) / 20.0, 0.25, 1.0);',   // (far ripples run together: they do not each flash)
  '  if (pwRain > 0.001) pwS += pwDrops(bmWP.xz) * pwRain * 0.4 * (1.0 - pwIce);',
  '  vec3 pwNw = normalize(vec3(-pwS.x, 1.0, -pwS.y)); if (!gl_FrontFacing) pwNw = -pwNw;',
  '  normal = normalize((viewMatrix * vec4(pwNw, 0.0)).xyz); }',
].join('\n');
const CLEAR_OUT = flat => [
  // how much it mirrors: hardly at all looking straight in, nearly everything along it
  '{ float pwCos = clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0);',
  '  float pwF = 0.02 + 0.98 * pow(1.0 - pwCos, 5.0);',
  '  #ifndef BM_PROBE',
  '  gl_FragColor.rgb += pwSky * pwF * (1.0 - pwIce);',                 // (no picture of the scene to mirror: the sky's own colour)
  '  #else',
  // (the picture of the scene has no trees in it and its far walls stand in shade: seen from low down, far water would
  //  mirror only those and lie black. Its ripples tip some of the sky into every glance.)
  flat ? '  gl_FragColor.rgb += pwSky * pwF * 0.32 * (1.0 - pwIce);'
  // (a rod of water as thick as a thumb is mostly edge, and would mirror the paving all along itself: glass, not milk)
       : '  gl_FragColor.rgb *= 0.5;',
  '  #endif',
  '  gl_FragColor.rgb += pwGlow * (0.35 + 0.65 * pwF) * pwPulse + pwSky * pwBody * 0.6 * (1.0 - pwIce);',   // (a rod of clear water is full of the sky's light)
  flat ? '  gl_FragColor.a = mix(max(pwF, pwBody), 0.94, pwIce);' : '  gl_FragColor.a = mix(max(pwF * 0.72, pwBody), 0.94, pwIce);',
  '  gl_FragColor *= pwGrow; }',
].join('\n');
/* white water: streaks that run the way the water does (towards the low end of uv.y) */
const FALL_PARS = [
  'uniform float pwFlow; uniform float pwSpeed; uniform vec2 pwStreak; uniform vec3 pwGlow;',
  'float pwN2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(pwHash(i), pwHash(i + vec2(1.0, 0.0)), f.x), mix(pwHash(i + vec2(0.0, 1.0)), pwHash(i + vec2(1.0, 1.0)), f.x), f.y); }',
].join('\n');
const FALL_COLOUR = [
  '{ float pwS = pwN2(vec2(vUv.x * pwStreak.x, vUv.y * pwStreak.y + pwTime * pwSpeed * 3.0)) * 0.6 + pwN2(vec2(vUv.x * pwStreak.x * 2.6, vUv.y * pwStreak.y * 2.2 + pwTime * pwSpeed * 5.0)) * 0.4;',
  '  float pwEnds = smoothstep(0.0, 0.1, vUv.y) * (1.0 - smoothstep(0.85, 1.0, vUv.y));',
  '  diffuseColor.rgb = mix(vec3(0.62, 0.74, 0.78), vec3(1.0), smoothstep(0.3, 0.85, pwS));',
  '  diffuseColor.a = pwFlow * pwEnds * (pwThin + (0.78 - pwThin) * smoothstep(0.35, 0.9, pwS)) * (1.0 - pwIce); }',
].join('\n');

function vec4s(n) { const a = []; for (let i = 0; i < n; i++) a.push(new THREE.Vector4(0, 0, 0, 0)); return a; }
const lin = hex => new THREE.Color(hex).convertSRGBToLinear();
/* wet weather and snow (49zn, 49x) patch every material in the grounds: these look after themselves */
function own(m) { m.userData.unique = true; m.userData.wet = true; m.userData.snow = true; m.userData.poolWater = true; return m; }

class PoolWater {
  constructor(o) {
    o = o || {};
    this.level = o.level || 0; this.chop = 0.4; this.pump = 0;
    this.U = {
      pwTime: SHARED.pwTime, pwIce: SHARED.pwIce, pwRain: SHARED.pwRain, pwSky: SHARED.pwSky, pwDark: SHARED.pwDark, pwProbe: BM.PROBE_DRAW,
      pwChop: { value: 0.4 }, pwLevel: { value: this.level }, pwRing: { value: vec4s(NR) }, pwLamp: { value: vec4s(NL) },
      pwLampCol: { value: new THREE.Color(0x000000) }, pwSize: { value: o.tile || 0.2 },
      pwTileA: { value: lin(o.tileA || 0x9fd3e6) }, pwTileB: { value: lin(o.tileB || 0xb4e0ee) }, pwBand: { value: lin(o.band || 0x1f5f8f) }, pwGrout: { value: lin(o.grout || 0xe4eef0) },
    };
    this.lamps = []; this.nRing = 0;
  }
  /* the tiled floor and walls */
  shell() {
    if (this._shell) return this._shell;
    const U = this.U, m = own(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.32, metalness: 0 }));
    m.name = 'poolTile';
    m.onBeforeCompile = PoolWater.shellCompile(U);
    m.customProgramCacheKey = () => 'pwShell';
    return this._shell = m;
  }
  /* clear water. o.flat: a level surface, moving (the pool itself); otherwise a shape of its own (a jet, a falling sheet).
     o.body: the least it hides of what is behind it; o.grow: drawn only as far along its length (uv.x) as the water has got. */
  clear(o) {
    o = o || {};
    const U = Object.assign({}, this.U, { pwGlow: { value: new THREE.Color(0x000000) }, pwBody: { value: o.body || 0 }, pwReach: { value: 1 } });
    const m = own(new THREE.MeshStandardMaterial({ color: 0x000000, roughness: o.rough || 0.05, metalness: 0, transparent: true, depthWrite: false, side: o.flat ? THREE.FrontSide : THREE.DoubleSide }));
    m.name = o.flat ? 'poolSurface' : 'poolJet';
    m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor;
    if (o.grow) m.defines = Object.assign({}, m.defines, { USE_UV: '' });
    m.onBeforeCompile = function (shader) {
      Object.assign(shader.uniforms, U); BM.worldVaryings(shader);
      let f = shader.fragmentShader.replace('#include <common>', '#include <common>\n' + WAVES + '\nuniform vec3 pwSky; uniform vec3 pwGlow; uniform float pwBody; uniform float pwReach;');
      // frozen over, it is ice with snow on it: pale, dull, and you cannot see in
      f = f.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80, 0.86, 0.90), pwIce);')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.6, pwIce);');
      if (o.flat) f = f.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + SURF_NORMAL);
      f = f.replace('#include <tonemapping_fragment>', (o.grow
        ? 'float pwGrow = 1.0 - smoothstep(pwReach - 0.04, pwReach, vUv.x); float pwPulse = 0.55 + 2.2 * pow(0.5 + 0.5 * sin(vUv.x * 11.0 - pwTime * 5.0), 6.0);\n'
        : 'float pwGrow = 1.0; float pwPulse = 1.0;\n') + CLEAR_OUT(!!o.flat) + '\n#include <tonemapping_fragment>');
      shader.fragmentShader = f;
    };
    m.customProgramCacheKey = () => 'pwClear' + (o.flat ? 'F' : '') + (o.grow ? 'G' : '');
    m.userData.pw = U;
    return m;
  }
  surface() { return this._surface || (this._surface = this.clear({ flat: true })); }
  /* the same shell in other tiles (the dark line along the nose of a step) */
  shellOf(a, b) {
    const U = Object.assign({}, this.U, { pwTileA: { value: lin(a) }, pwTileB: { value: lin(b === undefined ? a : b) } });
    const m = own(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.32, metalness: 0 }));
    m.name = 'poolTile';
    m.onBeforeCompile = PoolWater.shellCompile(U);
    m.customProgramCacheKey = () => 'pwShell';
    return m;
  }
  /* white water. o.speed: how fast it runs; o.streak: [across, along] how fine its streaks are over the whole of the
     piece; o.thin: how much of it is there between the streaks. Its `userData.pw.pwFlow` is how hard it runs (0..1). */
  fall(o) {
    o = o || {};
    const U = Object.assign({}, this.U, { pwFlow: { value: 0 }, pwSpeed: { value: o.speed || 1.0 }, pwStreak: { value: new THREE.Vector2((o.streak || [90, 5])[0], (o.streak || [90, 5])[1]) }, pwGlow: { value: new THREE.Color(0x000000) } });
    const m = own(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    m.name = 'poolFall'; m.defines = Object.assign({}, m.defines, { USE_UV: '' });
    const thin = (o.thin === undefined ? 0.14 : o.thin).toFixed(3);
    m.onBeforeCompile = function (shader) {
      Object.assign(shader.uniforms, U); BM.worldVaryings(shader);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\n' + WAVES + '\n' + FALL_PARS + '\n#define pwThin ' + thin)
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + FALL_COLOUR)
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\ntotalEmissiveRadiance += pwGlow * diffuseColor.rgb;');
    };
    m.customProgramCacheKey = () => 'pwFall' + thin;
    m.userData.pw = U;
    return m;
  }
  /* a lamp under the water: where it is, and the light record it follows */
  lamp(x, y, z, rec) { if (this.lamps.length < NL) this.lamps.push({ x, y, z, rec }); return this; }
  /* a place where water lands: rings spread from it while the pumps run (k: how hard) */
  ring(x, z, k) { if (this.nRing < NR) { const v = this.U.pwRing.value[this.nRing++]; v.set(x, z, 0, this.nRing * 1.7); v.k = k === undefined ? 0.05 : k; } return this; }
  update(game, dt) {
    const U = this.U;
    U.pwChop.value += ((0.42 + 0.58 * this.pump) - U.pwChop.value) * Math.min(1, dt * 0.8);
    for (let i = 0; i < this.nRing; i++) { const v = U.pwRing.value[i]; v.z = v.k * this.pump; }
    let r = 0, g = 0, b = 0, n = 0;
    this.lamps.forEach((L, i) => {
      const rec = L.rec, k = rec && rec.target > 0 ? Math.min(1.3, rec.intensity / rec.target) : 0;
      U.pwLamp.value[i].set(L.x, L.y, L.z, k);
      if (k > 0.01 && rec.colour !== undefined) { const c = PoolWater._c.set(rec.colourNow !== undefined ? rec.colourNow : rec.colour).convertSRGBToLinear(); r += c.r; g += c.g; b += c.b; n++; }
    });
    if (n) U.pwLampCol.value.setRGB(r / n * 1.5, g / n * 1.5, b / n * 1.5);
    // after dark the lit water itself shows, from any angle: a glow in the surface, by how many lamps burn under it
    if (this._surface) { let lv = 0; for (let i = 0; i < this.lamps.length; i++) lv += U.pwLamp.value[i].w; lv = Math.min(1.6, lv) * SHARED.pwDark.value * 0.085; const c = U.pwLampCol.value; this._surface.userData.pw.pwGlow.value.setRGB(c.r * lv * 0.45, c.g * lv * 0.95, c.b * lv); }
  }
}
PoolWater._c = new THREE.Color();
PoolWater.shellCompile = U => function (shader) {
  Object.assign(shader.uniforms, U); BM.worldVaryings(shader);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\n' + WAVES + '\n' + SHELL_PARS)
    .replace('#include <color_fragment>', '#include <color_fragment>\n' + SHELL_COLOUR)
    .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + SHELL_LIGHT);
};
BM.PoolWater = PoolWater;

/* every pool: the time, the weather, the sky they mirror */
BM.updatePoolWaters = function (game, dt, t) {
  const all = game.poolWaters; if (!all || !all.length) return;
  SHARED.pwTime.value = t;
  const S = game.snow, W = BM.WET_UNIFORMS;
  const ice = S ? Math.max(0, Math.min(1, (S.cover - 0.25) / 0.45)) : 0;
  SHARED.pwIce.value += (ice - SHARED.pwIce.value) * Math.min(1, dt * 0.5);
  SHARED.pwRain.value = BM.rainNow ? BM.rainNow(game) : 0;
  if (W && W.wtSky) SHARED.pwSky.value.copy(W.wtSky.value);
  { const c = SHARED.pwSky.value, lum = (c.r + c.g + c.b) / 3, dark = 1 - Math.max(0, Math.min(1, (lum - 0.03) / 0.22)); SHARED.pwDark.value += (dark - SHARED.pwDark.value) * Math.min(1, dt * 2); }   // (how dark it is, by the sky)
  for (const p of all) p.update(game, dt);
};
})();
