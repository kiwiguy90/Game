/* ==========================================================================
   BLACKTHORN MANOR — LIGHT
   How the place is lit, beyond the lamps themselves. Four things, all of them
   worked out per pixel rather than once for wherever you happen to stand:

   1. Under the sky or under a roof. The snow's sky map (49x) says, for any
      point, whether the sky can see it. Open ground takes the sky's light and
      the sun's; a room takes its share through the windows and no more — and
      that is true of a room seen from the lawn, and of the lawn seen from a room.
   2. Sun and moon shadows. One shadow map that travels with you, drawn only
      when you have walked on, the sun has moved or a zone has come into view.
      Walls stand in the sun's way, so it falls through the windows in patches.
   3. The scene's own light. A small picture of everything around you, one face
      of a cube at a time, is the light that has bounced: lamplit plaster warms
      the ceiling, a sunlit floor lifts the room, polished wood and brass
      reflect what is really there.
   4. The eye. Exposure follows how much light there is where you stand: it
      opens slowly in the dark and shuts quickly in the sun.

   Medium and High draw all four; Low keeps 1 and 4, which cost nothing.
   The passes in 2 and 3 are counted apart from the frame's own draw calls
   (sunCalls, faceCalls): they are spread thin, never both in one frame.
   ========================================================================== */
(function () {
'use strict';
const BM = window.BM;
const PROBE_LAYER = 2;
const LEVELS = [
  null,
  { map: 1024, reach: 36, face: 64, every: 4 },    // medium
  { map: 2048, reach: 48, face: 128, every: 2 },   // high
  { map: 4096, reach: 64, face: 256, every: 1 },   // ultra
];
/* the numbers a look is made of */
const K = BM.LIGHT_TUNE = {
  sunCover: 0.2,            // the sun on a roofed surface beyond the shadow map's reach
  skyNight: 0.6,            // by night a roofed surface keeps this share of the sky's light
  roomDay: 0.74, lampDay: 0.3,            // by day it has what the windows let in: an amount of its own, whatever the sky outside is doing
  warm: [1.12, 1.0, 0.86],  // …which comes in off sunlit ground and stone as much as from the blue above: warmer than the open sky
  roomWarm: [1.1, 1.0, 0.84],     // the colour of a room's own fill (Light.room: a lit modern house glows from its ceilings)
  skyWhite: 0.3, skyGain: 1.3,    // the sky a window shows to the room (the probe's own): the sky light itself, a little paler and brighter by day
  ground: 0.1,              // how much of the sun comes back up off the ground
  bounceIn: 0.9,            // the scene's own light on roofed surfaces, seen from under a roof
  bounceAcross: 0.3,        //   …the share kept when eye and surface are on opposite sides of a roof
  bounceOut: 0.12,          // …and on open ground, seen from the open
  shine: 1.0,               // reflections of the scene
  shineAcross: 0.35,
  eyeMin: 0.9, eyeMax: 1.6, // how far the eye closes and opens
  eyePow: 0.5,              // …and how readily
  eyeDark: 0.6, eyeBright: 2.2,   // how fast (per second) it opens and closes
};
const S = BM.SNOW_UNIFORMS;
const U = BM.LIGHT_UNIFORMS = {
  bmLight: { value: new THREE.Vector4(1, 1, 0, 0) },   // x: the sun on a roofed surface where no shadow map speaks; y: a roofed surface's share of the sky's light
  bmTint: { value: new THREE.Vector3(1, 1, 1) },       // that share, coloured
  bmEnv: { value: null }, bmEnv0: { value: null },    // the newest whole picture of the scene, and the one before it
  bmEnvMix: { value: 1 },                              // how far the light has moved from the older to the newer
  bmProbe: { value: new THREE.Vector4(0, 0, 0, 0) },   // the scene's own light: (bounce under cover, bounce in the open, shine under cover, shine in the open)
  bmMips: { value: 5 },                                // how many levels of blur the probe has
};

const FRAG_PARS = [
  'uniform vec4 bmLight; uniform vec3 bmTint;',
  '#ifdef BM_PROBE',
  'uniform samplerCube bmEnv, bmEnv0; uniform vec4 bmProbe; uniform float bmMips, bmEnvMix;',
  // The picture is stored as the screen would show it (exposure 1): undo the screen's curve to get back the light that made it.
  'vec3 bmEnvRGB(vec3 d, float lod) {',
  '  vec3 y = sRGBToLinear(vec4(min(mix(textureCubeLodEXT(bmEnv0, d, lod).rgb, textureCubeLodEXT(bmEnv, d, lod).rgb, bmEnvMix), vec3(0.93)), 1.0)).rgb;',
  '  vec3 a = 0.983729 * y - 1.0, b = 0.432951 * y - 0.0245786, c = 0.238081 * y + 0.000090537;',
  '  return max((-b - sqrt(max(b * b - 4.0 * a * c, vec3(0.0)))) / (2.0 * a) - 0.0033, vec3(0.0)) * 0.6;',
  '}',
  '#endif',
].join('\n');
const FRAG_OPEN = [
  'float bmOpen = bmSkyOpen(bmWP + normalize(bmWN) * 0.6);',
  'float bmSunMask = mix(bmLight.x, 1.0, bmOpen);',
  // The floor of a wood is under its trees wherever it is. Near you the shadow map draws their shadows on it; beyond the
  // map's reach it would lie in full sun, a bright carpet with trees standing on it, so there it has the share of the
  // sun that comes down through a canopy (a material's `canopy`: 30-build), which is what the near floor averages.
  '#ifdef BM_CANOPY',
  'bmSunMask *= BM_CANOPY;',
  '#endif',
  'vec3 bmSunLit = vec3(0.0);',     // (the sun as it reaches this spot, kept for leaves that let it through: 33-plants)
  '#if defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 )',
  // where the sun's shadow map reaches, it alone decides what the sun touches
  '{ vec3 bmSC = vDirectionalShadowCoord[ 0 ].xyz / vDirectionalShadowCoord[ 0 ].w;',
  '  if (bmSC.x > 0.0 && bmSC.x < 1.0 && bmSC.y > 0.0 && bmSC.y < 1.0 && bmSC.z < 1.0) bmSunMask = 1.0; }',
  '#endif',
].join('\n');
const DIR_LINE = 'getDirectionalDirectLightIrradiance( directionalLight, geometry, directLight );';
const RE_LINE = 'RE_Direct( directLight, geometry, material, reflectedLight );';
const CHUNK = (function () {
  const c = THREE.ShaderChunk.lights_fragment_begin.replace(DIR_LINE, DIR_LINE + '\n\t\tdirectLight.color *= bmSunMask;');
  const at = c.indexOf(RE_LINE, c.indexOf(DIR_LINE));
  return at < 0 ? c : c.slice(0, at) + 'bmSunLit = directLight.color;\n\t\t' + c.slice(at);
})();
BM.LIGHT_CHUNK = CHUNK;
const FRAG_AMBIENT = leaf => [
  '#if defined( RE_IndirectDiffuse )',
  // What faces the ground has no sky to light it: it is lit from below, as anything under a roof is. The map is squares
  // seen from above, and along the rim of whatever such a surface is the underside of (a parasol, the eaves) its squares
  // fall half on and half off: read alone, it left a saw-edge of unlit slivers there. (Leaves are left to the map: light
  // comes down through them.)
  leaf ? '  float bmOpenD = bmOpen;' : '  float bmOpenD = (gl_FrontFacing ? bmWN.y : -bmWN.y) < -0.75 * length(bmWN) ? 0.0 : bmOpen;',
  '  irradiance *= mix(bmTint, vec3(1.0), bmOpenD);',
  '  #ifdef BM_PROBE',
  '  vec3 bmNw = inverseTransformDirection(geometry.normal, viewMatrix);',
  '  irradiance += PI * bmEnvRGB(bmNw, bmMips - 0.5) * mix(bmProbe.x, bmProbe.y, bmOpenD);',
  '  #endif',
  '#endif',
  '#if defined( RE_IndirectSpecular ) && defined( BM_PROBE )',
  '{ float bmRr = material.specularRoughness;',
  '  vec3 bmRw = inverseTransformDirection(reflect(-geometry.viewDir, geometry.normal), viewMatrix);',
  '  bmRw = normalize(mix(bmRw, bmNw, bmRr * bmRr));',
  '  radiance += bmEnvRGB(bmRw, bmRr * bmMips) * mix(bmProbe.z, bmProbe.w, bmOpen); }',
  '#endif',
].join('\n');
const FRAG_AMBIENT_ALL = FRAG_AMBIENT(false), FRAG_AMBIENT_LEAF = FRAG_AMBIENT(true);

const DONE = new WeakSet();
function patch(L, mat) {
  if (!mat || DONE.has(mat) || !(mat.isMeshPhongMaterial || mat.isMeshStandardMaterial)) return;
  DONE.add(mat); L.mats.push(mat);
  const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '', leaf = /^plant:/.test(mat.name || '');
  const canopy = mat.userData && mat.userData.canopy ? '#define BM_CANOPY ' + (+mat.userData.canopy).toFixed(3) + '\n' : '';
  mat.onBeforeCompile = function (shader, renderer) {
    if (prev) prev.call(this, shader, renderer);
    Object.assign(shader.uniforms, U);
    BM.worldVaryings(shader); BM.skyMapPars(shader);
    const probe = L.probeOn ? '#define BM_PROBE\n#define BM_SKYLIGHT\n' : '';
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n#define BM_LIT\n' + probe + canopy + FRAG_PARS)
      .replace('#include <lights_fragment_begin>', FRAG_OPEN + '\n' + CHUNK + '\n' + (leaf ? FRAG_AMBIENT_LEAF : FRAG_AMBIENT_ALL));
  };
  mat.customProgramCacheKey = () => prevKey + '|lt' + (L.probeOn ? 1 : 0) + (leaf ? 'f' : '') + (canopy ? 'c' : '');
  mat.needsUpdate = true;
}

const lum = c => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
/* the screen's curve at exposure 1, forwards: light in, the value a picture holds out (the surfaces' bmEnvRGB is its inverse) */
function screen(L) {
  const v = Math.max(0, L) / 0.6, y = Math.max(0, Math.min(1, (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.432951) + 0.238081)));
  return Math.min(0.93, y < 0.0031308 ? y * 12.92 : 1.055 * Math.pow(y, 1 / 2.4) - 0.055);
}
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _b = new THREE.Box3(), _pm = new THREE.Matrix4(), _fr = new THREE.Frustum();
/* An instanced set is never culled by the renderer (it has no bounds of its own): here are its bounds, so the
   light's own passes can leave out the sets that are nowhere near what they are drawing. */
function worldSphere(o) {
  const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox();
  const box = new THREE.Box3();
  o.updateWorldMatrix(true, false);
  for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, _m); _m.premultiply(o.matrixWorld); box.union(_b.copy(g.boundingBox).applyMatrix4(_m)); }
  return box.getBoundingSphere(new THREE.Sphere());
}
/* How big a thing is: its length, and the area of its broadest side (an instanced set: its biggest member's).
   A rail is long but has no side to speak of; a wall has both. */
const _sz = new THREE.Vector3(), _big = { len: 0, area: 0 };
function measure(o) {
  const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox();
  g.boundingBox.getSize(_sz); const gx = _sz.x, gy = _sz.y, gz = _sz.z;
  let len = 0, area = 0;
  const take = (sx, sy, sz) => {
    const x = gx * Math.abs(sx), y = gy * Math.abs(sy), z = gz * Math.abs(sz), hi = Math.max(x, y, z), lo = Math.min(x, y, z), mid = x + y + z - hi - lo;
    if (hi > len) len = hi; if (hi * mid > area) area = hi * mid;
  };
  o.updateWorldMatrix(true, false); _s.setFromMatrixScale(o.matrixWorld);
  if (o.isInstancedMesh) {
    const wx = _s.x, wy = _s.y, wz = _s.z;
    for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, _m); _m.decompose(_p, _q, _s); take(_s.x * wx, _s.y * wy, _s.z * wz); }
    if (o.userData.sources) for (const src of o.userData.sources) { _s.setFromMatrixScale(src.matrixWorld); take(_s.x, _s.y, _s.z); }
  } else take(_s.x, _s.y, _s.z);
  _big.len = len; _big.area = area; return _big;
}

class Light {
  constructor(game) {
    const cap = game.renderer.capabilities;
    this.game = game;
    this.capable = !!(game.opts.light || (cap.isWebGL2 && cap.maxTextures >= 16));
    this.level = 0; this.on = false; this.probeOn = false; this.sunOn = false; this.mips = 5;
    this.exposure = 1; this.lum = 0.5; this.open = 1; this.eyeSky = 1; this.frameN = 0;
    this.room = 0;      // a fill the rooms make for themselves this frame (set by whoever lights them, used once)
    this.pale = 1;      // how much more of their light this house's rooms throw back than panelled ones do (white plaster, pale stone)
    this.fill = 0;
    this.sunCalls = 0; this.faceCalls = 0; this.sunPasses = 0; this.faces = 0; this.sunWorst = 0; this.faceWorst = 0;
    this.mats = []; this.castOn = []; this.castOff = []; this.sets = []; this.culled = [];
    this.centre = new THREE.Vector3(0, -1e6, 0); this.sunDir = new THREE.Vector3(0, 1, 0); this.sunAge = 1e9; this.sunFrame = -1e9; this.zoneKey = '';
    this.probe = null; this.probeK = 0;
    this._d = new THREE.Vector3(); this._c = new THREE.Vector3(); this._sky = new THREE.Color(); this._look = new THREE.Vector3();
    this.setup();
  }

  /* once the world stands: teach every lit surface, and sort out what the sun and the probe need to see */
  setup() {
    const g = this.game, flat = n => BM.PBR && BM.PBR[n] && BM.PBR[n].flat;
    let seen = 0;
    for (const z of Object.values(g.B.zones)) z.traverse(o => {
      if (!o.isMesh || !o.material) return;
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of ms) patch(this, m);
      const m = ms[0];
      if (ms.length > 1 || m.transparent || m.isShaderMaterial || m.depthWrite === false || !o.geometry) return;
      const big = measure(o), grass = flat(m.name);
      // the probe sees what has side enough to matter to the light of a room: walls, floors, ceilings, doors, curtains, the big furniture
      const plant = /^plant:/.test((o.geometry.userData && o.geometry.userData.canonical) || '');   // (trees are not worth the probe's while)
      const probe = big.area >= 1.2 && !grass && !plant;
      if (probe) { o.layers.enable(PROBE_LAYER); seen++; }
      if (o.isInstancedMesh && !o.userData.dynamic && o.count > 0) this.sets.push({ o, s: worldSphere(o), probe, inP: probe });
      // the sun is stopped by walls, floors and roofs (a lamp's own shadows leave those out), and is not troubled by trinkets or grass
      const lit = m.isMeshPhongMaterial || m.isMeshStandardMaterial;
      if (!o.castShadow && lit && big.len >= 0.5 && !o.userData.noSun) this.castOn.push(o);
      else if (o.castShadow && (big.len < 0.45 || grass)) this.castOff.push(o);
    });
    this.seen = seen;
    const sun = g.fx.moon, sh = sun.shadow, self = this, pm = new THREE.Matrix4(), right = new THREE.Vector3(), up = new THREE.Vector3();
    sh.autoUpdate = false; sh.needsUpdate = false;
    /* the shadow camera stands over you, not over the middle of the map; it moves in whole texels so the edges do not swim */
    sh.updateMatrices = function (light) {
      const cam = this.camera, c = self._c.copy(self.centre), d = self._d.setFromMatrixPosition(light.matrixWorld).sub(self._look.setFromMatrixPosition(light.target.matrixWorld)).normalize();
      cam.position.copy(c).addScaledVector(d, 200); cam.lookAt(c); cam.updateMatrixWorld();
      const texel = (cam.right - cam.left) / this.mapSize.x;
      right.setFromMatrixColumn(cam.matrixWorld, 0); up.setFromMatrixColumn(cam.matrixWorld, 1);
      const x = c.dot(right), y = c.dot(up);
      c.addScaledVector(right, Math.round(x / texel) * texel - x).addScaledVector(up, Math.round(y / texel) * texel - y);
      cam.position.copy(c).addScaledVector(d, 200); cam.updateMatrixWorld();
      pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
      this._frustum.setFromProjectionMatrix(pm);
      this.matrix.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
      this.matrix.multiply(cam.projectionMatrix); this.matrix.multiply(cam.matrixWorldInverse);
    };
    this.built = true;
  }

  setLevel(n) {
    const g = this.game;
    n = this.capable && this.built ? Math.max(0, Math.min(LEVELS.length - 1, n | 0)) : 0;
    const Q = LEVELS[n], sun = g.fx.moon, sh = sun.shadow, was = this.probeOn;
    this.level = n;
    if (Q) {
      if (sh.mapSize.x !== Q.map) { sh.mapSize.set(Q.map, Q.map); if (sh.map) { sh.map.dispose(); sh.map = null; } }
      const c = sh.camera; c.left = -Q.reach; c.right = Q.reach; c.top = Q.reach; c.bottom = -Q.reach; c.near = 1; c.far = 420; c.updateProjectionMatrix();
      sh.bias = -0.0005; sh.normalBias = 0.05;
      if (!this.probe || this.probe.size !== Q.face) {
        if (this.probe) for (const t of this.probe.rts) t.dispose();
        // Three cubes. A picture cannot be read while it is being drawn, so one is drawn (a face at a time) while every
        // surface reads the two whole ones before it, sliding from the older to the newer: the light moves, it does not jump.
        const mk = () => new THREE.WebGLCubeRenderTarget(Q.face, { format: THREE.RGBAFormat, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, encoding: THREE.sRGBEncoding });
        const rts = [mk(), mk(), mk()], cube = new THREE.CubeCamera(0.15, 160, rts[0]);
        cube.layers.set(PROBE_LAYER);   // (its six cameras share these)
        for (const c2 of cube.children) c2.layers.set(PROBE_LAYER);
        this.probe = { rts, cube, size: Q.face, face: 0, back: 0, front: 1, old: 2, done: 0, at: new THREE.Vector3() };
        this.probeK = 0;
      }
      U.bmEnv.value = this.probe.rts[this.probe.front].texture; U.bmEnv0.value = this.probe.rts[this.probe.old].texture;
      U.bmMips.value = this.mips = Math.round(Math.log2(Q.face)) - 1;
    }
    this.sunOn = this.probeOn = !!Q; this.reach = Q ? Q.reach : 0;
    if (sun.castShadow !== this.sunOn) { sun.castShadow = this.sunOn; this.sunAge = 1e9; }
    // with or without the probe is two ways of drawing every surface
    if (this.probeOn !== was) for (const m of this.mats) m.needsUpdate = true;
    if (!this.probeOn) U.bmProbe.value.set(0, 0, 0, 0);
  }

  /* each frame, before anything is drawn */
  before(r) {
    const g = this.game, fx = g.fx, Q = LEVELS[this.level];
    this.frameN++; this.sunCalls = 0; this.faceCalls = 0; this.due = false;
    if (!this.built || !fx) return;
    if (!this.triedMap) { this.triedMap = true; if (BM.ensureSkyMap) BM.ensureSkyMap(g); }
    this.on = S.snReady.value > 0.5 || !!g.opts.light;
    const dt = Math.min(0.1, g.lastDt || 1 / 60), cam = g.camera.getWorldPosition(this._c);
    if (!this.on) { U.bmLight.value.set(1, 1, 0, 0); U.bmTint.value.set(1, 1, 1); U.bmProbe.value.set(0, 0, 0, 0); this.exposure = 1; this.eyeSky = 1; return; }
    // is the eye itself under the sky?
    let open = g.ctx && g.ctx.zone === 'exterior' ? 1 : 0;
    if (g.snow && g.snow.px && BM.snowSkyTop) open = BM.snowSkyTop(g, cam.x, cam.z) <= cam.y + 0.4 ? 1 : 0;
    this.open += (open - this.open) * (this.snap ? 1 : Math.min(1, dt * 3));
    const o = this.open, day = (g.grid && g.grid.daylight) || 0, sunL = Math.min(1, fx.moon.intensity * lum(fx.moon.color));
    // under a roof: by night a share of the sky, by day the windows' own light, and any fill the rooms make for themselves
    const hemiI = Math.max(0.03, fx.hemi.intensity), d2 = day * day, nightPart = K.skyNight * (1 - d2) * hemiI, dayPart = K.roomDay * d2;
    const room = this.room * (1 - (1 - K.lampDay) * d2);   // (lamps left on by day count for little beside the windows)
    const sky = (nightPart + dayPart + room) / hemiI, W = K.warm, RW = K.roomWarm;
    U.bmLight.value.set(K.sunCover, sky, 0, 0);
    U.bmTint.value.set((nightPart + dayPart * W[0] + room * RW[0]) / hemiI, (nightPart + dayPart * W[1] + room * RW[1]) / hemiI, (nightPart + dayPart * W[2] + room * RW[2]) / hemiI);
    this.eyeSky = sky + (1 - sky) * o; this.fill = nightPart + dayPart + room; this.room = 0;
    // what the sun does to the ground comes back up off it
    fx.hemi.groundColor.setRGB(0.039 + K.ground * sunL, 0.031 + K.ground * 0.94 * sunL, 0.024 + K.ground * 0.67 * sunL);
    this.adapt(dt, cam);
    if (!Q) return;
    // the bounce and the shine: strongest for a roofed surface when you stand under the same roof, and the other way about
    this.probeK = this.probe.done >= 12 ? Math.min(1, this.probeK + dt * 2) : 0;   // (nothing until two cubes are whole)
    U.bmEnvMix.value = Math.min(1, U.bmEnvMix.value + 1 / (6 * Q.every));
    const k = this.probeK, mixTo = (a, t) => a + (1 - a) * t;
    U.bmProbe.value.set(k * K.bounceIn * mixTo(K.bounceAcross, 1 - o), k * K.bounceOut * o, k * K.shine * mixTo(K.shineAcross, 1 - o), k * K.shine * mixTo(K.shineAcross, o));
    // does the sun's map need drawing again?
    const sun = fx.moon, dir = this._d.copy(sun.position).sub(sun.target.position).normalize();
    let zk = ''; if (g.ctx && g.ctx.visibleZones) for (const z in g.ctx.visibleZones) if (g.ctx.visibleZones[z]) zk += z + ',';
    this.sunAge += dt;
    const lim = Q.reach * 0.25;
    this.due = this.sunOn && sun.intensity > 0.015 && this.frameN - this.sunFrame > 12 &&
      (this.centre.distanceToSquared(cam) > lim * lim || dir.dot(this.sunDir) < 0.99997 || zk !== this.zoneKey || this.sunAge > 6);
    if (this.due) { this.centre.copy(cam); this.sunDir.copy(dir); this.zoneKey = zk; }
    else if (this.frameN % Q.every === 0) this.drawFace(r);
  }

  /* inside the frame, once the game has said which lamps' shadows it wants: a sun frame redraws the sun's map and no other */
  shadows(r) {
    if (!this.due) return;
    const g = this.game, fx = g.fx, sun = fx.moon, SL = g.fireShadow, self = this;
    if (fx.torch) fx.torch.shadow.needsUpdate = false;
    if (SL && SL.shadow) SL.shadow.needsUpdate = false;
    sun.shadow.needsUpdate = true; r.shadowMap.needsUpdate = true;
    for (const o of this.castOn) o.castShadow = true;
    for (const o of this.castOff) o.castShadow = false;
    // instanced sets the sun's map cannot see are left out of it
    sun.updateMatrixWorld(); sun.target.updateMatrixWorld(); sun.shadow.updateMatrices(sun);
    const fr = sun.shadow._frustum; this.culled.length = 0;
    for (const e of this.sets) if (e.o.castShadow && !fr.intersectsSphere(e.s)) { e.o.castShadow = false; this.culled.push(e.o); }
    const cam = sun.shadow.camera, rbd = r.renderBufferDirect;
    this._rbd = rbd; this.sunNow = true; this.sunAge = 0; this.sunFrame = this.frameN;
    r.renderBufferDirect = function (camera) { if (camera === cam) self.sunCalls++; return rbd.apply(this, arguments); };
  }

  /* after the frame */
  after(r) {
    if (!this.sunNow) return;
    this.sunNow = false; r.renderBufferDirect = this._rbd;
    for (const o of this.culled) o.castShadow = true;
    for (const o of this.castOn) o.castShadow = false;
    for (const o of this.castOff) o.castShadow = true;
    this.game.fx.moon.shadow.needsUpdate = false;
    this.sunPasses++; this.sunWorst = Math.max(this.sunWorst, this.sunCalls);
  }

  /* one face of the cube around you: what the room looks like from where you stand, in that direction */
  drawFace(r) {
    const g = this.game, P = this.probe, i = P.face, scene = g.scene;
    // new lights are few and far between; any there are must be seen by the probe too, or its surfaces would be drawn another way
    if (!this.lightScan || this.frameN - this.lightScan > 240) { this.lightScan = this.frameN; scene.traverse(o => { if (o.isLight) o.layers.enable(PROBE_LAYER); }); }
    // all six faces of one cube are taken from one place
    if (i === 0) g.camera.getWorldPosition(P.at);
    P.cube.position.copy(P.at); P.cube.updateMatrixWorld(true);
    // instanced sets this face cannot see are left out of it
    const fc = P.cube.children[i]; _fr.setFromProjectionMatrix(_pm.multiplyMatrices(fc.projectionMatrix, fc.matrixWorldInverse));
    for (const e of this.sets) if (e.probe) { const inP = _fr.intersectsSphere(e.s); if (inP !== e.inP) { e.inP = inP; if (inP) e.o.layers.enable(PROBE_LAYER); else e.o.layers.disable(PROBE_LAYER); } }
    const rt0 = r.getRenderTarget(), f0 = r.getActiveCubeFace(), m0 = r.getActiveMipmapLevel(), sm = r.shadowMap.needsUpdate, bg = scene.background, c0 = r.info.render.calls, e0 = r.toneMappingExposure;
    r.shadowMap.needsUpdate = false; r.toneMappingExposure = 1;
    // the murk in the air is for the eye, not for the light: the probe sees clear through it, out of the windows and all
    const fog = scene.fog, fd = fog ? fog.density : 0; if (fog) fog.density = 0;
    // through a window the probe sees the sky itself, whatever the air indoors is doing
    if (bg && bg.isColor) {
      // …as light (the sky light's own colour and strength), written the way the screen would show it so the surfaces read it back as light
      const day = (g.grid && g.grid.daylight) || 0, h = g.fx.hemi, c = this._sky.copy(h.color).multiplyScalar(h.intensity * (1 + (K.skyGain - 1) * day)), w = K.skyWhite * day, m = Math.max(c.r, c.g, c.b);
      c.r = screen(c.r + (m - c.r) * w); c.g = screen(c.g + (m - c.g) * w); c.b = screen(c.b + (m - c.b) * w);
      scene.background = c;
    }
    r.setRenderTarget(P.rts[P.back], i);
    if (BM.PROBE_DRAW) BM.PROBE_DRAW.value = 1;   // (what glows of itself may want to count for less in this picture: 34-poolwater)
    r.render(scene, fc);
    if (BM.PROBE_DRAW) BM.PROBE_DRAW.value = 0;
    r.setRenderTarget(rt0, f0, m0);
    scene.background = bg; r.shadowMap.needsUpdate = sm; r.toneMappingExposure = e0; if (fog) fog.density = fd;
    this.faceCalls = r.info.render.calls - c0; this.faces++; P.done++; this.faceWorst = Math.max(this.faceWorst, this.faceCalls);
    P.face = (i + 1) % 6;
    if (P.face === 0) {   // a cube is whole: it becomes the newer, the newer the older, and the oldest is drawn over next
      const o = P.old; P.old = P.front; P.front = P.back; P.back = o;
      U.bmEnv.value = P.rts[P.front].texture; U.bmEnv0.value = P.rts[P.old].texture; U.bmEnvMix.value = 0;
    }
  }

  /* the eye: how much light is there where you stand? */
  adapt(dt, cam) {
    const fx = this.game.fx;
    // (a pale room is brighter to stand in than a panelled one under the same light: the eye shuts further for it)
    const pale = 1 + (this.pale - 1) * (1 - this.open);
    let L = fx.hemi.intensity * lum(fx.hemi.color) * this.eyeSky * 1.6 * pale;
    L += fx.moon.intensity * lum(fx.moon.color) * (0.1 + 0.5 * this.open);
    for (const p of fx.points) if (p.intensity > 0) L += p.intensity * lum(p.color) * 0.35 / (1 + p.position.distanceToSquared(cam) * 0.12);
    for (const p of fx.spots) if (p.intensity > 0) L += p.intensity * lum(p.color) * 0.2 / (1 + p.position.distanceToSquared(cam) * 0.12);
    const SL = this.game.fireShadow; if (SL && SL.intensity > 0) L += SL.intensity * lum(SL.color) * 0.35 / (1 + SL.position.distanceToSquared(cam) * 0.12);
    if (fx.torch) L += fx.torch.intensity * 0.22;
    this.lum = L;
    const want = Math.max(K.eyeMin * Math.pow(pale, -K.eyePow), Math.min(K.eyeMax, 0.99 * Math.pow(L + 0.15, -K.eyePow)));
    // it opens slowly in the dark and shuts quickly in the light
    this.exposure += (want - this.exposure) * (this.snap ? 1 : Math.min(1, dt * (want > this.exposure ? K.eyeDark : K.eyeBright)));
    this.snap = false;
  }

  /* you have been set down somewhere else: the eye is already used to it, and the sun's map is drawn at once */
  settle() { this.snap = true; this.sunAge = 1e9; this.sunFrame = -1e9; }
}
BM.Light = Light;
BM.LIGHT_LEVELS = LEVELS;
BM.lightScreen = screen;
})();
