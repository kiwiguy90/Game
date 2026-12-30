/* ==========================================================================
   BLACKTHORN MANOR — SCREEN EFFECTS (post-processing)
   The scene is drawn once into an HDR target with a depth texture, then a
   handful of full-screen passes turn it into a film-like picture:
     ambient occlusion  — corners, skirting, under furniture go dark (depth only,
                          half resolution, no second scene draw)
     bloom              — lamps, fires, lightning glow and bleed (dual-filter
                          blur, five levels)
     light shafts       — the moon or sun streaming past trees, through windows
     depth of field     — the eye focuses where you look (centre of screen)
     motion blur        — from the camera's own movement, per pixel, using depth
     lens flare         — ghosts and a horizontal streak from bright lamps
     heat shimmer       — air above fires and flames ripples
     film colour        — a gentle grade, vignette, grain, a touch of
                          chromatic aberration
   The scene target holds exactly the picture the screen would have shown
   (three.js tone-maps and encodes it, and the game's fog and sky colours are
   meant for that space), so with effects off nothing changes.
     anti-aliasing      — FXAA on the finished picture
   Quality levels: low = off (plain renderer), medium = everything but AO,
   depth of field and motion blur, high = everything.
   Only the scene pass counts as draw calls (lastDrawCalls is taken right after).
   ========================================================================== */
(function () {
'use strict';
const BM = window.BM;

const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

const DEPTH_FN = `
uniform float uNear; uniform float uFar;
float viewZ(float d) { return (uNear * uFar) / ((uFar - uNear) * d - uFar); }
float linDepth(vec2 uv) { return -viewZ(texture2D(tDepth, uv).x); }
`;

/* ---- ambient occlusion (half resolution) ---- */
const AO_FRAG = `
uniform sampler2D tDepth; uniform vec2 uTexel; uniform vec2 uTan; uniform float uRadius; uniform float uStrength;
varying vec2 vUv;
${DEPTH_FN}
vec3 viewPos(vec2 uv) { float z = viewZ(texture2D(tDepth, uv).x); return vec3((uv * 2.0 - 1.0) * uTan * (-z), z); }
float hash(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
void main() {
  float d = texture2D(tDepth, vUv).x;
  if (d >= 0.9999) { gl_FragColor = vec4(1.0); return; }
  vec3 P = viewPos(vUv);
  if (-P.z > 45.0) { gl_FragColor = vec4(1.0); return; }
  vec3 Pr = viewPos(vUv + vec2(uTexel.x, 0.0)), Pl = viewPos(vUv - vec2(uTexel.x, 0.0));
  vec3 Pu = viewPos(vUv + vec2(0.0, uTexel.y)), Pd = viewPos(vUv - vec2(0.0, uTexel.y));
  vec3 dx = abs(Pr.z - P.z) < abs(P.z - Pl.z) ? Pr - P : P - Pl;
  vec3 dy = abs(Pu.z - P.z) < abs(P.z - Pd.z) ? Pu - P : P - Pd;
  vec3 N = normalize(cross(dx, dy));
  float rad = min(0.12, uRadius / (-P.z) / (2.0 * uTan.y));
  float asp = uTan.y / uTan.x;
  float a0 = hash(gl_FragCoord.xy) * 6.2832;
  float occ = 0.0;
  for (int i = 0; i < AO_N; i++) {
    float f = (float(i) + 0.5) / float(AO_N);
    float a = a0 + float(i) * 2.39996;
    vec2 off = vec2(cos(a) * asp, sin(a)) * rad * sqrt(f);
    vec3 v = viewPos(vUv + off) - P;
    float vv = dot(v, v);
    float fall = 1.0 - smoothstep(uRadius * uRadius * 0.6, uRadius * uRadius * 2.5, vv);
    occ += max(0.0, dot(v, N) * inversesqrt(vv + 1e-4) - 0.12) * fall;
  }
  float ao = clamp(1.0 - occ / float(AO_N) * uStrength, 0.0, 1.0);
  ao = mix(ao, 1.0, smoothstep(25.0, 45.0, -P.z));
  gl_FragColor = vec4(ao, ao, ao, 1.0);
}`;

/* ---- bloom ---- */
const PREFILTER_FRAG = `
uniform sampler2D tScene; uniform vec2 uTexel; uniform float uThreshold; uniform float uKnee;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(tScene, vUv + uTexel * vec2(-1.0, -1.0)).rgb + texture2D(tScene, vUv + uTexel * vec2(1.0, -1.0)).rgb
         + texture2D(tScene, vUv + uTexel * vec2(-1.0, 1.0)).rgb + texture2D(tScene, vUv + uTexel * vec2(1.0, 1.0)).rgb;
  c = min(c * 0.25, vec3(24.0));
  float br = dot(c, vec3(0.2126, 0.7152, 0.0722)) * 0.6 + max(c.r, max(c.g, c.b)) * 0.4;
  float soft = clamp(br - uThreshold + uKnee, 0.0, 2.0 * uKnee);
  soft = soft * soft / (4.0 * uKnee + 1e-4);
  float k = max(soft, br - uThreshold) / max(br, 1e-4);
  gl_FragColor = vec4(c * k, 1.0);
}`;
const DOWN_FRAG = `
uniform sampler2D tSrc; uniform vec2 uTexel; varying vec2 vUv;
void main() {
  vec3 s = texture2D(tSrc, vUv).rgb * 4.0;
  s += texture2D(tSrc, vUv - uTexel).rgb + texture2D(tSrc, vUv + uTexel).rgb;
  s += texture2D(tSrc, vUv + vec2(uTexel.x, -uTexel.y)).rgb + texture2D(tSrc, vUv - vec2(uTexel.x, -uTexel.y)).rgb;
  gl_FragColor = vec4(s / 8.0, 1.0);
}`;
const UP_FRAG = `
uniform sampler2D tSrc; uniform sampler2D tAdd; uniform vec2 uTexel; varying vec2 vUv;
void main() {
  vec3 s = texture2D(tSrc, vUv + vec2(-uTexel.x * 2.0, 0.0)).rgb + texture2D(tSrc, vUv + vec2(uTexel.x * 2.0, 0.0)).rgb
         + texture2D(tSrc, vUv + vec2(0.0, -uTexel.y * 2.0)).rgb + texture2D(tSrc, vUv + vec2(0.0, uTexel.y * 2.0)).rgb;
  s += (texture2D(tSrc, vUv + uTexel).rgb + texture2D(tSrc, vUv - uTexel).rgb
      + texture2D(tSrc, vUv + vec2(uTexel.x, -uTexel.y)).rgb + texture2D(tSrc, vUv - vec2(uTexel.x, -uTexel.y)).rgb) * 2.0;
  gl_FragColor = vec4(s / 12.0 + texture2D(tAdd, vUv).rgb, 1.0);
}`;

/* ---- light shafts (quarter resolution) ---- */
const RAYS_FRAG = `
uniform sampler2D tScene; uniform sampler2D tDepth; uniform vec2 uLight; uniform vec3 uSun; uniform float uAspect;
varying vec2 vUv;
void main() {
  vec2 delta = (vUv - uLight) * (0.92 / float(RAY_N));
  vec2 tc = vUv; float decay = 1.0; vec3 acc = vec3(0.0);
  for (int i = 0; i < RAY_N; i++) {
    tc -= delta;
    float sky = step(0.99995, texture2D(tDepth, tc).x);
    float dl = length((tc - uLight) * vec2(uAspect, 1.0));
    vec3 s = texture2D(tScene, tc).rgb * 0.08 + uSun * exp(-dl * 12.0);
    acc += s * sky * decay;
    decay *= RAY_DECAY;
  }
  gl_FragColor = vec4(acc / float(RAY_N), 1.0);
}`;

/* ---- depth of field helpers ---- */
const FOCUS_FRAG = `
uniform sampler2D tDepth; uniform sampler2D tPrev; uniform float uK; uniform float uReset;
varying vec2 vUv;
${DEPTH_FN}
void main() {
  float d = 0.0;
  d += min(linDepth(vec2(0.5, 0.5)), 60.0) * 2.0;
  d += min(linDepth(vec2(0.47, 0.5)), 60.0) + min(linDepth(vec2(0.53, 0.5)), 60.0);
  d += min(linDepth(vec2(0.5, 0.46)), 60.0) + min(linDepth(vec2(0.5, 0.54)), 60.0);
  d /= 6.0;
  float enc = sqrt(d / 60.0);
  float prev = texture2D(tPrev, vec2(0.5)).r;
  gl_FragColor = vec4(mix(prev, enc, uReset > 0.5 ? 1.0 : uK), 0.0, 0.0, 1.0);
}`;
const HALF_FRAG = `
uniform sampler2D tSrc; uniform vec2 uTexel; varying vec2 vUv;
void main() {
  vec3 c = texture2D(tSrc, vUv + uTexel * vec2(-0.5, -0.5)).rgb + texture2D(tSrc, vUv + uTexel * vec2(0.5, -0.5)).rgb
         + texture2D(tSrc, vUv + uTexel * vec2(-0.5, 0.5)).rgb + texture2D(tSrc, vUv + uTexel * vec2(0.5, 0.5)).rgb;
  gl_FragColor = vec4(min(c * 0.25, vec3(16.0)), 1.0);
}`;

/* ---- the composite: everything meets here ---- */
const COMPOSITE_FRAG = `
uniform sampler2D tScene; uniform sampler2D tDepth; uniform sampler2D tBloom; uniform sampler2D tAO; uniform sampler2D tRays;
uniform sampler2D tHalf; uniform sampler2D tFocus;
uniform vec2 uRes; uniform float uTime; uniform float uBloom; uniform float uAOAmt; uniform float uRaysAmt;
uniform float uVig; uniform float uGrain; uniform float uCA; uniform float uSat; uniform float uTone; uniform float uAspect;
uniform mat4 uInvProj; uniform mat4 uCamWorld; uniform mat4 uPrevVP; uniform float uMotion; uniform float uDof;
uniform vec4 uHeat[4]; uniform vec4 uFlare[4]; uniform vec3 uFlareCol[4]; uniform float uFlareAmt;
varying vec2 vUv;
${DEPTH_FN}
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 sceneAt(vec2 uv) {
#if CA
  vec2 o = (uv - 0.5) * uCA;
  return vec3(texture2D(tScene, uv + o).r, texture2D(tScene, uv).g, texture2D(tScene, uv - o).b);
#else
  return texture2D(tScene, uv).rgb;
#endif
}
void main() {
  vec2 uv = vUv;
  /* heat shimmer: the air above a fire bends what is behind it */
  vec2 sh = vec2(0.0);
  for (int i = 0; i < 4; i++) {
    vec4 h = uHeat[i];
    if (h.w <= 0.0) continue;
    vec2 d = (uv - h.xy) * vec2(uAspect, 1.0);
    float up = smoothstep(-0.35 * h.z, 0.25 * h.z, d.y) * (1.0 - smoothstep(1.6 * h.z, 3.2 * h.z, d.y));
    float w = exp(-d.x * d.x / (h.z * h.z * 0.5)) * up * h.w;
    float n1 = sin(uv.y * 140.0 - uTime * 9.0 + sin(uv.x * 60.0 + uTime * 2.3) * 2.0);
    float n2 = sin(uv.y * 95.0 - uTime * 6.5 + uv.x * 40.0);
    sh += w * vec2(n1 * 0.0045, n2 * 0.0025);
  }
  uv += sh;
  vec3 col;
#if MOTION
  /* motion blur: where was this pixel last frame? */
  float dz = min(texture2D(tDepth, uv).x, 0.9999);
  vec4 vp = uInvProj * vec4(uv * 2.0 - 1.0, dz * 2.0 - 1.0, 1.0); vp /= vp.w;
  vec4 wp = uCamWorld * vp;
  vec4 pc = uPrevVP * wp;
  vec2 prev = pc.xy / pc.w * 0.5 + 0.5;
  vec2 vel = (uv - prev) * uMotion * smoothstep(0.5, 0.9, -viewZ(dz));   // (not your own hands: they move with you)
  float vl = length(vel);
  if (vl > 0.05) vel *= 0.05 / vl;
  if (vl > 0.0008) {
    col = vec3(0.0);
    for (int i = 0; i < 8; i++) col += texture2D(tScene, uv + vel * (float(i) / 7.0 - 0.5)).rgb;
    col /= 8.0;
  } else col = sceneAt(uv);
#else
  col = sceneAt(uv);
#endif
#if DOF
  /* depth of field: things far from where you are looking go soft */
  float f = texture2D(tFocus, vec2(0.5)).r; f = f * f * 60.0;
  float ld = linDepth(uv);
  // only when you look at something close (a note, a keyhole) does what lies behind it go soft
  float coc = clamp((ld - f) / max(ld, 0.1) * uDof - 0.1, 0.0, 1.0) * (1.0 - smoothstep(0.9, 2.2, f));
  if (coc > 0.01) {
    vec2 t = 2.2 / uRes * 2.0;
    vec3 b = texture2D(tHalf, uv).rgb * 2.0;
    b += texture2D(tHalf, uv + t * vec2(1.0, 0.0)).rgb + texture2D(tHalf, uv + t * vec2(-1.0, 0.0)).rgb;
    b += texture2D(tHalf, uv + t * vec2(0.0, 1.0)).rgb + texture2D(tHalf, uv + t * vec2(0.0, -1.0)).rgb;
    b += texture2D(tHalf, uv + t * vec2(0.7, 0.7)).rgb + texture2D(tHalf, uv + t * vec2(-0.7, 0.7)).rgb;
    b += texture2D(tHalf, uv + t * vec2(0.7, -0.7)).rgb + texture2D(tHalf, uv + t * vec2(-0.7, -0.7)).rgb;
    col = mix(col, b / 10.0, coc);
  }
#endif
#if AO
  vec2 at = 2.0 / uRes;
  float ao = texture2D(tAO, uv).r * 2.0 + texture2D(tAO, uv + at).r + texture2D(tAO, uv - at).r
           + texture2D(tAO, uv + vec2(at.x, -at.y)).r + texture2D(tAO, uv - vec2(at.x, -at.y)).r;
  ao /= 6.0;
  float lum0 = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col *= mix(1.0, ao, uAOAmt * (1.0 - smoothstep(0.6, 2.5, lum0)));
#endif
  vec3 add = texture2D(tBloom, uv).rgb * uBloom + texture2D(tRays, uv).rgb * uRaysAmt;
  /* lens flare: ghosts along the line through the centre, and a streak */
  for (int i = 0; i < 4; i++) {
    vec4 L = uFlare[i];
    if (L.w <= 0.0) continue;
    float vis = 0.0;
    vec2 e = vec2(0.004, 0.006);
    vis += step(L.z, linDepth(L.xy)); vis += step(L.z, linDepth(L.xy + e)); vis += step(L.z, linDepth(L.xy - e));
    vis += step(L.z, linDepth(L.xy + vec2(e.x, -e.y))); vis += step(L.z, linDepth(L.xy - vec2(e.x, -e.y)));
    vis *= 0.2 * L.w * uFlareAmt;
    if (vis <= 0.0) continue;
    vec3 c = uFlareCol[i] * vis;
    vec2 axis = vec2(0.5) - L.xy;
    vec2 p = (uv - L.xy) * vec2(uAspect, 1.0);
    add += c * exp(-abs(p.y) * 260.0) * exp(-abs(p.x) * 4.0) * 0.2;
    vec2 g1 = (uv - (L.xy + axis * 0.55)) * vec2(uAspect, 1.0);
    vec2 g2 = (uv - (L.xy + axis * 1.35)) * vec2(uAspect, 1.0);
    vec2 g3 = (uv - (L.xy + axis * 1.9)) * vec2(uAspect, 1.0);
    vec2 g4 = (uv - (L.xy + axis * 0.25)) * vec2(uAspect, 1.0);
    add += c * vec3(0.5, 0.7, 1.0) * smoothstep(0.05, 0.035, length(g1)) * 0.10;
    add += c * vec3(1.0, 0.6, 0.35) * smoothstep(0.11, 0.08, length(g2)) * 0.06;
    add += c * vec3(0.5, 1.0, 0.6) * smoothstep(0.025, 0.012, length(g3)) * 0.12;
    float ring = abs(length(g4) - 0.07);
    add += c * vec3(0.8, 0.5, 1.0) * smoothstep(0.012, 0.0, ring) * 0.05;
  }
  /* light adds on top of the picture without blowing it out */
  col = col + add * (1.0 - min(col, vec3(1.0)) * 0.65);
  col = min(col, vec3(1.0));
  /* film: grade, vignette, grain */
  float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(vec3(l), col, uSat);
  col *= mix(vec3(1.0), mix(vec3(0.93, 0.99, 1.08), vec3(1.05, 1.0, 0.93), smoothstep(0.04, 0.5, l)), uTone);
  col = clamp(col, 0.0, 1.0);
  col = mix(col, col * col * (3.0 - 2.0 * col), 0.06);
  vec2 vc = (vUv - 0.5) * vec2(uAspect, 1.0);
  col *= mix(1.0 - uVig, 1.0, smoothstep(0.95, 0.25, length(vc)));
  float g = hash(vUv * uRes + fract(uTime * 7.31) * 157.0) - 0.5;
  col += g * uGrain * (1.0 - l * 0.7);
  gl_FragColor = vec4(col, 1.0);
}`;

/* ---- FXAA on the finished picture ---- */
const FXAA_FRAG = `
uniform sampler2D tSrc; uniform vec2 uTexel; varying vec2 vUv;
float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
void main() {
  vec3 rgbNW = texture2D(tSrc, vUv + vec2(-1.0, -1.0) * uTexel).rgb;
  vec3 rgbNE = texture2D(tSrc, vUv + vec2(1.0, -1.0) * uTexel).rgb;
  vec3 rgbSW = texture2D(tSrc, vUv + vec2(-1.0, 1.0) * uTexel).rgb;
  vec3 rgbSE = texture2D(tSrc, vUv + vec2(1.0, 1.0) * uTexel).rgb;
  vec3 rgbM = texture2D(tSrc, vUv).rgb;
  float lNW = luma(rgbNW), lNE = luma(rgbNE), lSW = luma(rgbSW), lSE = luma(rgbSE), lM = luma(rgbM);
  float lMin = min(lM, min(min(lNW, lNE), min(lSW, lSE)));
  float lMax = max(lM, max(max(lNW, lNE), max(lSW, lSE)));
  if (lMax - lMin < max(0.0312, lMax * 0.125)) { gl_FragColor = vec4(rgbM, 1.0); return; }
  vec2 dir = vec2(-((lNW + lNE) - (lSW + lSE)), ((lNW + lSW) - (lNE + lSE)));
  float red = max((lNW + lNE + lSW + lSE) * 0.03125, 1.0 / 128.0);
  float rcp = 1.0 / (min(abs(dir.x), abs(dir.y)) + red);
  dir = clamp(dir * rcp, vec2(-8.0), vec2(8.0)) * uTexel;
  vec3 a = 0.5 * (texture2D(tSrc, vUv + dir * (1.0 / 3.0 - 0.5)).rgb + texture2D(tSrc, vUv + dir * (2.0 / 3.0 - 0.5)).rgb);
  vec3 b = a * 0.5 + 0.25 * (texture2D(tSrc, vUv + dir * -0.5).rgb + texture2D(tSrc, vUv + dir * 0.5).rgb);
  float lB = luma(b);
  gl_FragColor = vec4((lB < lMin || lB > lMax) ? a : b, 1.0);
}`;

function mat(frag, uniforms, defines) {
  return new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms, defines: defines || {}, depthTest: false, depthWrite: false, toneMapped: false });
}

class Post {
  constructor(game) {
    this.game = game;
    const r = this.r = game.renderer;
    const caps = r.capabilities || {};
    const ext = r.extensions;
    this.supported = !!(caps.isWebGL2 || (ext && ext.has && ext.has('WEBGL_depth_texture')));
    this.hdr = !!(caps.isWebGL2 || (ext && ext.has && ext.has('OES_texture_half_float') && ext.has('EXT_color_buffer_half_float')));
    this.level = 0;                 // 0 off, 1 medium, 2 high
    this.enabled = true;            // the menu's "Screen effects"
    this.motionOn = true;           // the menu's "Motion blur"
    this.active = false;
    this.w = 0; this.h = 0;
    this.frame = 0;
    this.focusReset = true;
    this.pScene = new THREE.Scene();
    this.pCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.quad.frustumCulled = false;
    this.pScene.add(this.quad);
    this.prevVP = new THREE.Matrix4();
    this.prevValid = false;
    this.v3 = new THREE.Vector3(); this.v3b = new THREE.Vector3(); this.size = new THREE.Vector2();
    const U = (v) => ({ value: v });
    const depthU = () => ({ uNear: U(0.05), uFar: U(240) });
    this.m = {
      ao: mat(AO_FRAG, Object.assign({ tDepth: U(null), uTexel: U(new THREE.Vector2()), uTan: U(new THREE.Vector2()), uRadius: U(0.55), uStrength: U(1.3) }, depthU()), { AO_N: 12 }),
      pre: mat(PREFILTER_FRAG, { tScene: U(null), uTexel: U(new THREE.Vector2()), uThreshold: U(0.78), uKnee: U(0.18) }),
      down: mat(DOWN_FRAG, { tSrc: U(null), uTexel: U(new THREE.Vector2()) }),
      up: mat(UP_FRAG, { tSrc: U(null), tAdd: U(null), uTexel: U(new THREE.Vector2()) }),
      rays: mat(RAYS_FRAG, { tScene: U(null), tDepth: U(null), uLight: U(new THREE.Vector2(0.5, 0.5)), uSun: U(new THREE.Color()), uAspect: U(1) }, { RAY_N: 40, RAY_DECAY: '0.957' }),
      focus: mat(FOCUS_FRAG, Object.assign({ tDepth: U(null), tPrev: U(null), uK: U(0.1), uReset: U(1) }, depthU())),
      half: mat(HALF_FRAG, { tSrc: U(null), uTexel: U(new THREE.Vector2()) }),
      comp: mat(COMPOSITE_FRAG, Object.assign({
        tScene: U(null), tDepth: U(null), tBloom: U(null), tAO: U(null), tRays: U(null), tHalf: U(null), tFocus: U(null),
        uRes: U(new THREE.Vector2()), uTime: U(0), uBloom: U(0.5), uAOAmt: U(0.8), uRaysAmt: U(0),
        uVig: U(0.22), uGrain: U(0.025), uCA: U(0.002), uSat: U(1.06), uTone: U(0.6), uAspect: U(1),
        uInvProj: U(new THREE.Matrix4()), uCamWorld: U(new THREE.Matrix4()), uPrevVP: U(new THREE.Matrix4()), uMotion: U(0.5), uDof: U(1.4),
        uHeat: U([0, 1, 2, 3].map(() => new THREE.Vector4())), uFlare: U([0, 1, 2, 3].map(() => new THREE.Vector4())),
        uFlareCol: U([0, 1, 2, 3].map(() => new THREE.Color())), uFlareAmt: U(1),
      }, depthU()), { AO: 0, DOF: 0, MOTION: 0, CA: 1 }),
      fxaa: mat(FXAA_FRAG, { tSrc: U(null), uTexel: U(new THREE.Vector2()) }),
    };
    this.black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); this.black.needsUpdate = true;
    this.white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); this.white.needsUpdate = true;
    this.targets = null;
  }

  rt(w, h, o) {
    o = o || {};
    const t = new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), {
      minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat,
      type: o.hdr && this.hdr ? THREE.HalfFloatType : THREE.UnsignedByteType, depthBuffer: !!o.depth, stencilBuffer: false,
    });
    t.texture.generateMipmaps = false;
    if (o.depth) { t.depthTexture = new THREE.DepthTexture(t.width, t.height); t.depthTexture.type = THREE.UnsignedIntType; }
    return t;
  }

  dispose() {
    if (!this.targets) return;
    const T = this.targets;
    for (const k in T) { const t = T[k]; if (Array.isArray(t)) t.forEach(x => x.dispose()); else if (t) { if (t.depthTexture) t.depthTexture.dispose(); t.dispose(); } }
    this.targets = null;
  }

  setSize(w, h) {
    w = Math.max(2, w | 0); h = Math.max(2, h | 0);
    if (this.targets && w === this.w && h === this.h) return;
    this.dispose();
    this.w = w; this.h = h;
    const T = this.targets = {};
    T.scene = this.rt(w, h, { depth: true });
    T.scene.texture.encoding = THREE.sRGBEncoding;   // three tone-maps and encodes into it, just as for the screen
    T.ldr = this.rt(w, h);
    T.ao = this.rt(w / 2, h / 2);
    T.half = this.rt(w / 2, h / 2, { hdr: true });
    T.rays = this.rt(w / 4, h / 4, { hdr: true });
    T.down = []; T.up = [];
    for (let i = 0; i < 5; i++) { const s = 2 << i; T.down.push(this.rt(w / s, h / s, { hdr: true })); if (i < 4) T.up.push(this.rt(w / s, h / s, { hdr: true })); }
    T.focus = [this.rt(1, 1), this.rt(1, 1)];
    this.focusReset = true;
  }

  /* level 0/1/2 from the quality setting; the menu can turn effects or motion blur off */
  setLevel(level) {
    this.level = level;
    this.refresh();
  }
  refresh() {
    const on = this.supported && this.enabled && this.level > 0;
    if (on !== this.active) {
      this.active = on;
      if (!on) this.r.toneMappingExposure = 1.15;
      this.prevValid = false; this.focusReset = true;
      if (!on) this.dispose();
      if (this.game.menu) this.game.menu.apply();
    }
    const c = this.m.comp, hi = this.level >= 2 ? 1 : 0, mo = hi && this.motionOn ? 1 : 0;
    if (c.defines.AO !== hi || c.defines.DOF !== hi || c.defines.MOTION !== mo) {
      c.defines.AO = hi; c.defines.DOF = hi; c.defines.MOTION = mo; c.needsUpdate = true;
    }
    // Ultra: more samples in the corner shading, and finer steps in the shafts of light (fading over the same length)
    const ultra = this.level >= 3, ao = this.m.ao, rays = this.m.rays, aoN = ultra ? 20 : 12, rayN = ultra ? 64 : 40;
    if (ao.defines.AO_N !== aoN) { ao.defines.AO_N = aoN; ao.needsUpdate = true; }
    if (rays.defines.RAY_N !== rayN) { rays.defines.RAY_N = rayN; rays.defines.RAY_DECAY = ultra ? '0.9729' : '0.957'; rays.needsUpdate = true; }
  }

  pass(m, target) { this.quad.material = m; this.r.setRenderTarget(target); this.r.render(this.pScene, this.pCam); }

  /* the bright lights worth a lens flare: the sun or moon, and up to three lamps */
  flares(game, cam) {
    const U = this.m.comp.uniforms, F = U.uFlare.value, C = U.uFlareCol.value;
    for (const f of F) f.set(0, 0, 0, 0);
    let n = 0;
    const v = this.v3, cp = cam.position;
    // the sun (or a clear moon)
    const sun = this.sunUV;
    if (sun && sun.k > 0.05 && sun.x > -0.05 && sun.x < 1.05 && sun.y > -0.05 && sun.y < 1.05) {
      F[n].set(sun.x, sun.y, 200, Math.min(1.4, sun.k * 1.6)); C[n].copy(sun.c); n++;
    }
    const cand = [];
    const lights = game.grid ? game.grid.lights : [];
    for (const l of lights) {
      if (!(l.intensity > 0.3) || l.corona === 0) continue;
      const dx = l.pos.x - cp.x, dy = l.pos.y - cp.y, dz = l.pos.z - cp.z, d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > 900 || d2 < 0.5) continue;
      cand.push({ l, s: l.intensity / (1 + d2 * 0.04), d: Math.sqrt(d2) });
    }
    cand.sort((a, b) => b.s - a.s);
    for (const c of cand) {
      if (n >= 4) break;
      v.set(c.l.pos.x, c.l.pos.y, c.l.pos.z).project(cam);
      if (v.z > 1 || v.x < -1.05 || v.x > 1.05 || v.y < -1.05 || v.y > 1.05) continue;
      const edge = Math.min(1, (1.05 - Math.abs(v.x)) * 6, (1.05 - Math.abs(v.y)) * 6);
      F[n].set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5, Math.max(0.1, c.d - 0.45), Math.min(1, c.l.intensity) * 0.55 * Math.max(0, edge));
      C[n].setHex(c.l.colour); n++;
    }
  }

  /* fires near enough to shimmer: hearths, disaster flames, burning grass and trees */
  heat(game, cam) {
    const H = this.m.comp.uniforms.uHeat.value;
    for (const h of H) h.set(0, 0, 0, 0);
    const src = [], cp = cam.position;
    const add = (x, y, z, s) => { const d = Math.hypot(x - cp.x, y - cp.y, z - cp.z); if (d < 26 && d > 0.3) src.push({ x, y, z, s: s || 1, d }); };
    for (const f of game.fires || []) if (f.lit && f.pos) add(f.pos.x, f.pos.y, f.pos.z, 0.8);
    const D = game.dis;
    if (D && D.rooms) for (const R of D.rooms) {
      if (!(R.burn > 0.05) || !R.flames) continue;
      let k = 0; for (const f of R.flames) { if (!f.visible) continue; add(f.position.x, f.position.y, f.position.z, 0.6 + R.burn); if (++k >= 2) break; }
    }
    if (D && D.grass && D.grass.on && D.grass.segs) {
      const G = D.grass; let k = 0;
      for (const s of G.segs) { if (!s.alive || !s.f) continue; const p = s.f.getWorldPosition ? s.f.getWorldPosition(this.v3b) : s.f.position; add(p.x, p.y, p.z, 1.2); if (++k > 24) break; }
    }
    if (game.fxm && game.fxm.treeFires) for (const t of game.fxm.treeFires) if (t.on) add(t.g.position.x, 5, t.g.position.z, 1.5);
    for (const fn of BM.heatExtra || []) { try { fn(game, add); } catch (e) { /* ignore */ } }
    src.sort((a, b) => a.d - b.d);
    const v = this.v3, tanH = Math.tan(cam.fov * Math.PI / 360);
    let n = 0;
    for (const s of src) {
      if (n >= 4) break;
      v.set(s.x, s.y, s.z).project(cam);
      if (v.z > 1 || Math.abs(v.x) > 1.3 || Math.abs(v.y) > 1.3) continue;
      const r = Math.min(0.35, 0.55 / (s.d * tanH * 2));
      H[n++].set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5, r, Math.min(1.4, s.s) * (1 - s.d / 26));
    }
  }

  /* where the sun or moon is on screen, and how strong its shafts are */
  sky(game, cam) {
    const fx = game.fx, R = this.m.rays.uniforms, U = this.m.comp.uniforms;
    this.sunUV = null; U.uRaysAmt.value = 0;
    if (!fx || !fx.moon) return;
    const dir = this.v3.copy(fx.moon.position).normalize();
    if (dir.y < -0.02) return;
    const k = Math.min(1.2, (fx.moon.intensity || 0)) + (fx.flash || 0) * 0.6;
    const p = this.v3b.copy(cam.position).addScaledVector(dir, 200).project(cam);
    if (p.z > 1) return;   // behind you
    const x = p.x * 0.5 + 0.5, y = p.y * 0.5 + 0.5;
    const off = Math.max(0, Math.hypot(x - 0.5, y - 0.5) - 0.5);
    const fade = Math.max(0, 1 - off * 1.6);
    R.uLight.value.set(x, y);
    R.uSun.value.copy(fx.moon.color).multiplyScalar(Math.min(1.2, k) * 0.5);
    U.uRaysAmt.value = Math.min(0.45, k * 0.35) * fade;
    this.sunUV = { x, y, k: (fx.moon.intensity > 0.5 ? fx.moon.intensity - 0.5 : 0) * fade, c: fx.moon.color };
  }

  render() {
    const game = this.game, r = this.r, cam = game.camera, scene = game.scene;
    r.getDrawingBufferSize(this.size);
    this.setSize(this.size.x, this.size.y);
    const T = this.targets, M = this.m, hi = this.level >= 2;
    this.frame++;
    // 1. the scene, once, into colour + depth
    const st = game.menu && game.menu.settings;
    r.toneMappingExposure = 1.15 * (st && st.brightness ? st.brightness : 1) * (this.game.light ? this.game.light.exposure : 1);
    r.setRenderTarget(T.scene);
    r.render(scene, cam);
    const calls = r.info.render.calls;
    if (game.body) game.body.render(r);   // your hands and feet, into the same picture
    const depth = T.scene.depthTexture, sceneTex = T.scene.texture;
    const W = this.w, H = this.h;
    const near = cam.near, far = cam.far;
    for (const k of ['ao', 'focus', 'comp']) { M[k].uniforms.uNear.value = near; M[k].uniforms.uFar.value = far; }
    // 2. ambient occlusion
    if (hi) {
      const u = M.ao.uniforms, tanH = Math.tan(cam.fov * Math.PI / 360);
      u.tDepth.value = depth; u.uTexel.value.set(2 / W, 2 / H); u.uTan.value.set(tanH * cam.aspect, tanH);
      this.pass(M.ao, T.ao);
    }
    // 3. bloom: bright pass, five levels down, four back up
    M.pre.uniforms.tScene.value = sceneTex; M.pre.uniforms.uTexel.value.set(1 / W, 1 / H);
    this.pass(M.pre, T.down[0]);
    for (let i = 1; i < 5; i++) {
      const s = T.down[i - 1]; M.down.uniforms.tSrc.value = s.texture; M.down.uniforms.uTexel.value.set(1 / s.width, 1 / s.height);
      this.pass(M.down, T.down[i]);
    }
    let low = T.down[4];
    for (let i = 3; i >= 0; i--) {
      const u = M.up.uniforms; u.tSrc.value = low.texture; u.tAdd.value = T.down[i].texture; u.uTexel.value.set(1 / low.width, 1 / low.height);
      this.pass(M.up, T.up[i]); low = T.up[i];
    }
    // 4. light shafts from the sun or moon
    this.sky(game, cam);
    const C = M.comp.uniforms;
    if (C.uRaysAmt.value > 0.01) {
      const u = M.rays.uniforms; u.tScene.value = sceneTex; u.tDepth.value = depth; u.uAspect.value = cam.aspect;
      this.pass(M.rays, T.rays);
    }
    // 5. focus and the soft copy for depth of field
    if (hi) {
      const a = T.focus[this.frame & 1], b = T.focus[(this.frame + 1) & 1];
      const u = M.focus.uniforms; u.tDepth.value = depth; u.tPrev.value = b.texture; u.uReset.value = this.focusReset ? 1 : 0;
      u.uK.value = Math.min(1, (game.lastDt || 1 / 60) * 6);
      this.pass(M.focus, a); this.focusReset = false;
      C.tFocus.value = a.texture;
      M.half.uniforms.tSrc.value = sceneTex; M.half.uniforms.uTexel.value.set(1 / W, 1 / H);
      this.pass(M.half, T.half);
    }
    // 6. lights for flares, fires for shimmer
    this.flares(game, cam);
    this.heat(game, cam);
    // 7. the composite
    C.tScene.value = sceneTex; C.tDepth.value = depth; C.tBloom.value = T.up[0].texture;
    C.tAO.value = hi ? T.ao.texture : this.white; C.tRays.value = C.uRaysAmt.value > 0.01 ? T.rays.texture : this.black;
    C.tHalf.value = hi ? T.half.texture : this.black; if (!hi) C.tFocus.value = this.black;
    C.uRes.value.set(W, H); C.uTime.value = game.time || 0; C.uAspect.value = cam.aspect;
    // brightness goes into the renderer's exposure (no CSS filter while effects are on); bloom is gentler by day
    const day = game.grid && game.grid.daylight ? Math.min(1, game.grid.daylight) : 0;
    C.uBloom.value = 0.55 - 0.3 * day;
    cam.updateMatrixWorld();
    C.uInvProj.value.copy(cam.projectionMatrixInverse); C.uCamWorld.value.copy(cam.matrixWorld);
    const vp = this.v4m || (this.v4m = new THREE.Matrix4());
    vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    C.uPrevVP.value.copy(this.prevValid ? this.prevVP : vp);
    // a teleport or a cut is not motion
    const moved = this._lastPos ? this._lastPos.distanceTo(cam.position) : 0;
    const dt = game.lastDt || 1 / 60;
    C.uMotion.value = moved > 3 ? 0 : Math.min(1, (1 / 60) / Math.max(dt, 1 / 240)) * 0.55;
    (this._lastPos || (this._lastPos = new THREE.Vector3())).copy(cam.position);
    this.prevVP.copy(vp); this.prevValid = true;
    this.pass(M.comp, T.ldr);
    // 8. anti-aliasing to the screen
    M.fxaa.uniforms.tSrc.value = T.ldr.texture; M.fxaa.uniforms.uTexel.value.set(1 / W, 1 / H);
    this.pass(M.fxaa, null);
    return calls;
  }
}
BM.Post = Post;
})();
