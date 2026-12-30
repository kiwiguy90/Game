/* ==========================================================================
   The sky itself.

   Until now the sky was one flat colour: the colour of the murk in the air.
   This draws a real one behind everything.
     - The blue deepens overhead and pales toward the horizon, and at the
       horizon it is exactly the haze the far trees fade into (the fog's own
       colour and thickness), so the land and the sky meet without a seam.
     - The sun has a disc and a glow round it, wide and warm when it is low.
     - Cloud: drifting fair-weather cloud on a clear day, bright on the side
       toward the sun and grey underneath; a low lid of it, mottled and
       moving, under rain, storm, fog and snow; a little, thin and dim, on a
       clear night, so the stars and the moon (49n-wild) stay out.
     - Lightning lights the lid from inside.
   The colours come from what the weather and the time of day already decide
   (49n-wild: the haze, the sun, how much cloud), so every weather, every
   hour and every end of the world (49zi) has its own sky without being told.

   It is one shape drawn round whichever camera is looking (so the mirrors and
   the security cameras see the same sky), at the far plane, after the solid
   world: only the pixels of sky that actually show are worked out. It writes
   no depth, so the screen effects still know sky from land, and the light's
   own probe (58-light) does not see it: that takes the sky as light, as before.
   Like the fog and the old flat sky, its colours are the colours on the
   screen: they are not tone-mapped.
   ========================================================================== */
(function () {
const VERT = `
varying vec3 vDir;
void main() {
  vDir = position;
  vec4 p = viewMatrix * vec4(position, 0.0);          // turned with the camera, never moved: it is always round you
  gl_Position = projectionMatrix * vec4(p.xyz, 1.0);
  gl_Position.z = gl_Position.w;                      // at the far plane
}`;
const FRAG = `
uniform vec3 uZen, uHor, uSunDir, uSunCol, uLit, uDark;
uniform float uSun, uCover, uTime, uDens, uFlash;
varying vec3 vDir;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
  float a = 0.5, s = 0.0;
  for (int i = 0; i < OCT; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= 0.5; }
  return s / (1.0 - a * 2.0);
}
void main() {
  vec3 d = normalize(vDir);
  float h = d.y, hp = max(h, 0.0);
  // the clear sky: deepest overhead
  vec3 col = mix(mix(uHor, uZen, 0.3), uZen, pow(hp, 0.8));
  float sd = max(dot(d, uSunDir), 0.0);
  // cloud: a layer overhead, seen flatter and flatter toward the horizon
  float cl = 0.0, n = 0.5;
  if (uCover > 0.01 && h > -0.02) {
    vec2 p = d.xz / (hp + 0.16) * 0.85 + vec2(uTime * 0.013, uTime * 0.006);
    n = fbm(p);
    float lo = mix(0.80, 0.22, uCover);
    cl = smoothstep(lo, lo + 0.24, n);
#ifdef SHADE
    // bright where it thins toward the sun, grey in its thick middle and on the far side
    vec2 sdir = uSunDir.xz / max(length(uSunDir.xz), 0.05);
    float lit = clamp(0.55 + (n - fbm(p + sdir * 0.2)) * 3.2, 0.0, 1.0) * (1.0 - 0.5 * smoothstep(lo + 0.12, lo + 0.5, n));
#else
    float lit = 1.0 - smoothstep(lo, lo + 0.5, n);
#endif
    vec3 cc = mix(uDark, uLit, lit) + uSunCol * pow(sd, 10.0) * 0.28 * uSun * (1.0 - cl * 0.5);   // (and a silver lining near the sun)
    cl *= smoothstep(-0.02, 0.05, h);
    col = mix(col, cc, cl);
  }
  // the haze lies low: thick along the ground, thin overhead
  float f = uDens * min(20.0 / max(h, 0.02), 900.0), haze = 1.0 - exp(-f * f);
  col = mix(col, uHor, haze);
  // the sun: its glow, and the disc where the cloud and the haze let it through
  float low = 1.0 - clamp(uSunDir.y * 2.4, 0.0, 1.0), through = (1.0 - cl * 0.93) * uSun;
  col += uSunCol * (pow(sd, 6.0) * (0.07 + 0.2 * low) + pow(sd, 48.0) * 0.22 + pow(sd, 600.0) * 0.45) * through * (1.0 - haze * 0.45);
  col = mix(col, mix(uSunCol, vec3(1.0), 0.6), smoothstep(0.99960, 0.99976, sd) * through * (1.0 - haze * 0.6));
  // lightning, inside the cloud
  col += uFlash * vec3(0.50, 0.56, 0.70) * (0.3 + 0.7 * n) * (0.35 + 0.65 * uCover);
  col += (hash(gl_FragCoord.xy + 0.37) - 0.5) / 255.0;   // (no bands in the slow gradients)
  gl_FragColor = vec4(col, 1.0);
}`;

const _c = new THREE.Color();
class Dome {
  constructor(game) {
    this.game = game; this.t = 0; this.level = 2;
    const U = v => ({ value: v }), C = () => new THREE.Color();
    this.u = { uZen: U(C()), uHor: U(C()), uSunDir: U(new THREE.Vector3(0, 1, 0)), uSunCol: U(C()), uLit: U(C()), uDark: U(C()), uSun: U(0), uCover: U(0), uTime: U(0), uDens: U(0.01), uFlash: U(0) };
    this.mat = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VERT, fragmentShader: FRAG, defines: { OCT: 5, SHADE: '' }, side: THREE.BackSide, depthWrite: false, depthTest: true, depthFunc: THREE.LessEqualDepth, fog: false });
    this.mat.toneMapped = false; this.mat.name = 'sky';
    const m = this.mesh = new THREE.Mesh(BM.G.sphere, this.mat);
    m.frustumCulled = false; m.renderOrder = 900; m.matrixAutoUpdate = false; m.userData.dynamic = true; m.userData.sky = true; m.raycast = () => {};
    if (game && game.scene) game.scene.add(m);
  }
  /* fewer turns of the cloud's grain where the machine is struggling */
  setLevel(level) {
    if (level === this.level) return;
    this.level = level;
    const D = this.mat.defines; D.OCT = level <= 0 ? 3 : level === 1 ? 4 : level === 2 ? 5 : 6;
    if (level <= 0) delete D.SHADE; else D.SHADE = '';
    this.mat.needsUpdate = true;
  }
  /* The sky for a state of things, as plain numbers (so it can be looked at on its own):
       hor, zen  colours of the haze and of the sky overhead;  dens  how thick the haze is
       dir       where the sun (or by night the moon) stands;  sun   its colour
       sw        how much of the light is the sun's (0 by night);  day  how much day there is
       overcast  0 a clear sky … 1 a lid of cloud;  flash  lightning */
  set(s) {
    const u = this.u, oc = Math.max(0, Math.min(1, s.overcast)), sw = Math.max(0, Math.min(1, s.sw));
    u.uHor.value.copy(s.hor); u.uDens.value = s.dens;
    // under a lid the whole sky is the lid's grey
    u.uZen.value.copy(s.zen).lerp(_c.copy(s.hor).multiplyScalar(0.9), oc * 0.85);
    u.uSunDir.value.copy(s.dir).normalize(); u.uSunCol.value.copy(s.sun);
    u.uSun.value = sw * sw * (1 - 0.97 * oc);
    const clear = 0.12 + 0.28 * s.day;
    u.uCover.value = clear + (1 - clear) * oc;
    // cloud takes the sun's colour where it is lit (the moon's, dimly, by night) and is a shade under the haze beneath
    u.uLit.value.copy(s.hor).lerp(_c.copy(s.sun).multiplyScalar(0.5 + 0.5 * sw), 0.1 + 0.8 * (1 - oc));
    u.uDark.value.copy(s.hor).multiplyScalar(0.8 - 0.1 * oc);
    u.uFlash.value = Math.max(0, Math.min(1.5, s.flash || 0)) * 0.5;
  }
  update(dt) {
    const g = this.game, W = g.weather, fx = g.fx, m = this.mesh;
    // under water there is no sky, only the water
    m.visible = !(g.flood && g.flood.under);
    if (!m.visible || !W || !BM.timeNow) return;
    const T = BM.timeNow(g), c = W.clear, overcast = (1 - c) * (g.night === 'clear' ? 0 : 1), F = BM.FOG.exterior, S = this.s || (this.s = { hor: new THREE.Color(), zen: new THREE.Color(), sun: new THREE.Color(), dir: new THREE.Vector3() });
    S.hor.copy(F.colour); S.dens = F.density;
    S.zen.setHex(T.zen === undefined ? 0x0a101c : T.zen);
    // whatever has coloured the air since the weather did (the ends of the world) colours the whole sky with it
    if (W.skyBase) { const b = W.skyBase, k = (a, b0) => Math.max(0.2, Math.min(5, a / Math.max(b0, 0.02))); S.zen.r *= k(F.colour.r, b.r); S.zen.g *= k(F.colour.g, b.g); S.zen.b *= k(F.colour.b, b.b); }
    S.sun.setHex(T.sun); S.sw = Math.min(1, T.mix / 0.8); S.day = T.day; S.overcast = overcast; S.flash = fx ? fx.flash : 0;
    if (fx && fx.moon) S.dir.copy(fx.moon.position); else S.dir.set(T.dir[0], T.dir[1], T.dir[2]);
    this.set(S);
    this.t += dt * (g.storm ? 3 : 1); this.u.uTime.value = this.t;
  }
}
BM.Dome = Dome;
})();
