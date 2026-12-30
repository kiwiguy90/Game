/* ==========================================================================
   BLACKTHORN MANOR — WET WEATHER
   In rain everything the sky can reach gets wet: stone, brick, gravel and
   slate go dark and start to shine, lamplight smears across the drive, and
   puddles gather in the low places on flat ground, each one a little mirror
   of the sky with rings spreading where the drops land. Never indoors and
   never under a roof or the eaves: the snow's map of what can see the sky
   (49x) decides. When the rain stops it all slowly dries.
   Water itself — the lake, the pond, the fountain bowls, the puddles in the
   yard — picks up the sky at a glancing angle and rings with rain.
   Rain splashes jump off the open ground around you.
   ========================================================================== */
(function () {
'use strict';
const BM = window.BM;

const DRY = 300;          // seconds to dry after the rain stops
const WET = 50;           // seconds of rain to soak through
const MAP = { top: 60, depth: 80 };   // the snow's sky map (49x)
const S = BM.SNOW_UNIFORMS;
const U = BM.WET_UNIFORMS = {
  wtAmt: { value: 0 }, wtRain: { value: 0 }, wtTime: { value: 0 }, wtSky: { value: new THREE.Color(0x101418) },
};

const FRAG_PARS = [
  '#define wtWP bmWP',
  '#define wtWN bmWN',
  'uniform float wtAmt; uniform float wtRain; uniform float wtTime; uniform vec3 wtSky;',
  '#define wtMap snMap', '#define wtMat snMat', '#define wtReady snReady',   // (the sky map, declared once: BM.skyMapPars)
  'float wtHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
  'float wtNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(wtHash(i), wtHash(i + vec2(1.0, 0.0)), f.x), mix(wtHash(i + vec2(0.0, 1.0)), wtHash(i + vec2(1.0, 1.0)), f.x), f.y); }',
  // can the sky see this point? (the air half a metre out from it is open to the clouds)
  'float wtOpenAt(vec3 p, vec3 n) {',
  '  if (wtReady < 0.5) return 0.0;',
  '  vec3 q = p + n * 0.5; vec4 c = wtMat * vec4(q, 1.0); vec2 uv = c.xy * 0.5 + 0.5;',
  '  if (uv.x <= 0.0 || uv.x >= 1.0 || uv.y <= 0.0 || uv.y >= 1.0) return 0.0;',
  '  vec4 v = texture2D(wtMap, uv); float top = ' + (MAP.top - MAP.depth).toFixed(1) + ' + (v.r * 255.0 + v.g) / 255.0 * ' + MAP.depth.toFixed(1) + ';',
  '  return smoothstep(top - 0.3, top + 0.05, q.y);',
  '}',
  // rings spreading where raindrops land: two layers of cells, each with its own drop
  'vec2 wtRipple(vec2 p, float t) {',
  '  vec2 acc = vec2(0.0);',
  '  for (int k = 0; k < 2; k++) {',
  '    vec2 pp = p * 2.6 + float(k) * 17.3; vec2 cell = floor(pp); vec2 f = fract(pp) - 0.5;',
  '    float h = wtHash(cell + float(k) * 3.1);',
  '    vec2 off = (vec2(wtHash(cell + 1.7), wtHash(cell + 4.3)) - 0.5) * 0.5;',
  '    float ph = fract(t * 1.15 + h); float ring = ph * 0.42;',
  '    vec2 d = f - off; float r = length(d);',
  '    float w = (1.0 - ph) * (1.0 - smoothstep(0.0, 0.07, abs(r - ring)));',
  '    acc += d / max(r, 0.001) * sin((r - ring) * 70.0) * w;',
  '  }',
  '  return acc;',
  '}',
].join('\n');
// in colour: how wet, where the puddles are, darker for it
const FRAG_COLOR = [
  'float wtK = 0.0; float wtP = 0.0; float wtO = 0.0;',
  '#ifdef WT_WATER',
  'wtK = 1.0; wtP = 1.0; if (wtRain > 0.001) wtO = wtOpenAt(wtWP, vec3(0.0, 1.0, 0.0));',
  '#else',
  'if (wtAmt > 0.001) {',
  '  vec3 wtNn = normalize(wtWN); wtO = wtOpenAt(wtWP, wtNn);',
  '  float wtUp = wtNn.y;',
  '  wtK = wtO * wtAmt * (0.6 + 0.4 * smoothstep(-0.2, 0.8, wtUp));',
  // puddles: in the low patches of flat open ground, spreading as the rain goes on
  '  float wtPn = wtNoise(wtWP.xz * 0.42) * 0.65 + wtNoise(wtWP.xz * 1.9) * 0.35;',
  '  float wtT = 0.34 * smoothstep(0.3, 1.0, wtAmt);',
  '  wtP = wtO * smoothstep(0.92, 0.98, wtUp) * (1.0 - smoothstep(wtT - 0.035, wtT + 0.02, wtPn));',
  // (grass, moss and leaves soak it up: darker and a little richer, with few puddles and no film to mirror the sky)
  '#ifdef WT_SOFT',
  '  wtP *= smoothstep(0.75, 1.0, wtAmt) * (1.0 - smoothstep(wtT * 0.45 - 0.03, wtT * 0.45 + 0.02, wtPn));',
  '  diffuseColor.rgb *= mix(1.0, 0.74, wtK);',
  '#else',
  '  diffuseColor.rgb *= mix(1.0, 0.56, wtK);',
  '#endif',
  '  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.32 + vec3(0.006, 0.008, 0.01), wtP * 0.9);',
  '}',
  '#endif',
].join('\n');
// in the normal: puddles are flat, and ring with rain
const FRAG_NORMAL = [
  '#if defined( PHONG ) || defined( STANDARD )',
  'if (wtP > 0.01) {',
  '#ifndef FLAT_SHADED',
  '  normal = normalize(mix(normal, normalize(vNormal) * faceDirection, wtP * 0.85));',
  '#endif',
  '  if (wtRain > 0.001 && wtO > 0.01) { vec2 wtR = wtRipple(wtWP.xz, wtTime); normal = normalize(normal + mat3(viewMatrix) * vec3(-wtR.x, 0.0, -wtR.y) * 0.5 * wtRain * wtP * wtO); }',
  '}',
  '#endif',
].join('\n');
// in the light: wet things shine, puddles like glass
const FRAG_LIGHT = [
  '#ifdef WT_SOFT',
  'float wtFilm = wtK * 0.2;',
  '#else',
  'float wtFilm = wtK;',
  '#endif',
  '#if defined( PHONG )',
  'material.specularColor = mix(material.specularColor, vec3(0.32), wtFilm * 0.85);',
  'material.specularShininess = mix(material.specularShininess, 60.0, wtFilm);',
  'material.specularColor = mix(material.specularColor, vec3(0.85), wtP);',
  'material.specularShininess = mix(material.specularShininess, 500.0, wtP);',
  '#elif defined( STANDARD )',
  // a film of water fills the grain of a surface: smoother (a coarse one, gravel or rough stone, less so: its grain stands out of the film), and a puddle is a mirror
  'material.specularRoughness = mix(material.specularRoughness, min(material.specularRoughness, 0.3 + 0.3 * smoothstep(0.7, 1.0, material.specularRoughness)), wtFilm * 0.85);',
  'material.specularRoughness = mix(material.specularRoughness, 0.045, wtP);',
  'material.specularColor = mix(material.specularColor, max(material.specularColor, vec3(0.04)), max(wtK, wtP));',
  '#endif',
].join('\n');
// and the sky, mirrored at a glancing angle
const FRAG_OUT = [
  '#if defined( PHONG ) || defined( STANDARD )',
  '#ifdef WT_SOFT',
  '{ float wtR = wtP;',
  '#else',
  '{ float wtR = max(wtP, wtK * 0.2);',
  '#endif',
  '  if (wtR > 0.01) { float wtF = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 5.0); gl_FragColor.rgb += wtSky * wtR * (0.04 + 0.96 * wtF) * 0.9; } }',
  '#endif',
].join('\n');

const SOFT = /grass|turf|lawn|moss|hedge|leaves|ivy|yew|fern|shrub|planting|meadow|forest/i;   // ground and growth that soaks the rain up
function patch(mat, water) {
  if (!mat || mat.userData.wet || !(mat.isMeshPhongMaterial || mat.isMeshLambertMaterial || mat.isMeshStandardMaterial)) return;
  if (mat.userData.sway) return;   // grass and leaves stay as they are
  mat.userData.wet = true;
  const soft = !water && SOFT.test(mat.name || '');
  if (water) mat.defines = Object.assign({}, mat.defines, { WT_WATER: '' });
  if (soft) mat.defines = Object.assign({}, mat.defines, { WT_SOFT: '' });
  const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
  mat.onBeforeCompile = function (shader, renderer) {
    if (prev) prev.call(this, shader, renderer);
    Object.assign(shader.uniforms, U);
    BM.worldVaryings(shader); BM.skyMapPars(shader);
    let f = shader.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG_PARS).replace('#include <color_fragment>', '#include <color_fragment>\n' + FRAG_COLOR);
    if (mat.isMeshPhongMaterial || mat.isMeshStandardMaterial) {
      const lit = mat.isMeshPhongMaterial ? '#include <lights_phong_fragment>' : '#include <lights_physical_fragment>';
      f = f.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + FRAG_NORMAL)
        .replace(lit, lit + '\n' + FRAG_LIGHT)
        .replace('#include <tonemapping_fragment>', FRAG_OUT + '\n#include <tonemapping_fragment>');
    }
    shader.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => prevKey + '|wet' + (water ? 'W' : soft ? 'S' : '');
  mat.needsUpdate = true;
}
const isWater = m => m && (m.name === 'water' || (m.isMeshPhongMaterial && m.color && m.color.getHex() === 0x08262c));
function patchAll(game) {
  for (const z of Object.values(game.B.zones)) z.traverse(o => {
    if (!o.material) return;
    const ms = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of ms) patch(m, isWater(m));
  });
}

/* ---- splashes: drops bursting on the open ground around you (one instanced draw of the shared ring) ---- */
const NS = 600;
BM.buildWet = function (B, game) {
  const W = game.wet = { amt: 0, rain: 0, started: false, ready: false, splashes: null };
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const pts = W.splashes = new THREE.InstancedMesh(BM.G.ring, mat, NS);
  pts.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const c0 = new THREE.Color(0, 0, 0); for (let i = 0; i < NS; i++) pts.setColorAt(i, c0);
  pts.frustumCulled = false; pts.visible = false; pts.userData.dynamic = pts.userData.noInstance = true; pts.renderOrder = 6;
  W.age = new Float32Array(NS).fill(-1); W.life = new Float32Array(NS); W.px = new Float32Array(NS * 3);
  B.zones.mansion.parent.add(pts);
};

/* how hard it is raining right now, 0..1 */
BM.rainNow = function (game) {
  const Wx = game.weather;
  if (!Wx || !game.storm || game.night === 'snow' || game.night === 'fog' || game.night === 'clear') return 0;
  return (Wx.rain || 0) * (1 - (Wx.clear || 0));
};

BM.updateWet = function (game, dt) {
  const W = game.wet; if (!W) return;
  if (!W.ready) { W.ready = true; patchAll(game); }
  const rain = BM.rainNow(game);
  // it has been raining all evening: a storm night starts soaked
  if (!W.started) { W.started = true; W.amt = rain > 0.2 ? rain : 0; }
  if (rain > 0.02) W.amt = Math.min(1, W.amt + dt / WET * rain);
  else W.amt = Math.max(0, W.amt - dt / DRY * (game.timeOfDay === 'day' ? 2 : 1));
  if (game.snow && game.snow.cover > 0.3) W.amt = Math.max(0, W.amt - dt / 20);
  W.rain += (rain - W.rain) * Math.min(1, dt / 2);
  U.wtAmt.value = W.amt; U.wtRain.value = W.rain; U.wtTime.value += dt;
  if ((W.amt > 0 || W.rain > 0) && BM.ensureSkyMap) BM.ensureSkyMap(game);
  // the sky to mirror: the fog's colour, brighter in a lightning flash (linear light)
  const fog = game.scene.fog, fl = game.fx ? game.fx.flash || 0 : 0;
  if (fog) { U.wtSky.value.copy(fog.color).convertSRGBToLinear().multiplyScalar(1.6); U.wtSky.value.r += fl * 0.5; U.wtSky.value.g += fl * 0.55; U.wtSky.value.b += fl * 0.65; }
  // splashes
  const P = W.splashes; if (!P) return;
  const out = game.ctx && game.ctx.visibleZones ? game.ctx.visibleZones.exterior : true;
  P.visible = W.rain > 0.05 && out && !game.headless && !!(game.snow && game.snow.px);
  if (!P.visible) return;
  const cam = game.camera.position, age = W.age, px = W.px;
  const n = Math.floor(NS * Math.min(1, W.rain) * Math.min(1, (game.fx && game.fx.quality ? game.fx.quality.rain : 9000) / 6000));
  const lit = 0.18 + 0.5 * (game.grid.daylight || 0) + (game.fx ? game.fx.flash || 0 : 0) * 0.8;
  const m4 = W.m4 || (W.m4 = new THREE.Matrix4()), q = W.q || (W.q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0))), v = W.v || (W.v = new THREE.Vector3()), sc = W.sc || (W.sc = new THREE.Vector3()), col = W.col || (W.col = new THREE.Color());
  for (let i = 0; i < NS; i++) {
    let a = age[i];
    if (a >= 0) { a += dt / W.life[i]; if (a >= 1) a = -1; age[i] = a; }
    if (a < 0 && i < n && Math.random() < dt * 4) {
      const x = cam.x + (Math.random() - 0.5) * 24, z = cam.z + (Math.random() - 0.5) * 24;
      const top = BM.snowSkyTop(game, x, z);
      if (top > -10 && top < cam.y + 4) { px[i * 3] = x; px[i * 3 + 1] = top + 0.02; px[i * 3 + 2] = z; age[i] = a = 0; W.life[i] = 0.2 + Math.random() * 0.15; }
    }
    if (a >= 0) { v.set(px[i * 3], px[i * 3 + 1], px[i * 3 + 2]); const r = 0.02 + 0.09 * a; sc.set(r, r, r); col.setScalar(lit * (1 - a)); }
    else { v.set(0, -1000, 0); sc.set(0.0001, 0.0001, 0.0001); col.setScalar(0); }
    m4.compose(v, q, sc); P.setMatrixAt(i, m4); P.setColorAt(i, col);
  }
  P.instanceMatrix.needsUpdate = true; if (P.instanceColor) P.instanceColor.needsUpdate = true;
};
})();
