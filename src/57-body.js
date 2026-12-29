/* ==========================================================================
   BLACKTHORN MANOR — YOUR OWN BODY
   A gloved right hand holds the torch out in front of you when it is on, and
   the left hand carries the oil lamp when that is lit. They sway as you walk,
   lag a little as you turn, and come up or go down when you switch with T.
   Look down and there are your own feet, stepping as you walk.
   They live in a small scene of their own, lit to match the room you are in
   (the sky light and the two strongest lamps near you, the torch's spill and
   the lamp's glow), and are drawn after the world: the feet against the
   world's depth, the hands on top of everything so they never sink into a
   wall. They are not part of the world's draw budget.
   ========================================================================== */
(function () {
'use strict';
const BM = window.BM;
const G = BM.G;

const phong = (color, o) => new THREE.MeshPhongMaterial(Object.assign({ color, shininess: 12, specular: 0x111111 }, o || {}));
function part(geo, mat, x, y, z, sx, sy, sz, parent, rx, ry, rz) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz);
  if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
  m.frustumCulled = false; parent.add(m); return m;
}

class Body {
  constructor(game) {
    this.game = game;
    const S = this.scene = new THREE.Scene();
    // the lights it shares with the world
    this.hemi = new THREE.HemisphereLight(0x50607a, 0x0a0806, 0.1); S.add(this.hemi);
    this.lamps = [new THREE.PointLight(0xffffff, 0, 10, 2), new THREE.PointLight(0xffffff, 0, 10, 2)]; this.lamps.forEach(l => S.add(l));
    this.spill = new THREE.PointLight(0xfff2dc, 0, 1.2, 2); S.add(this.spill);       // the torch's own light on the glove
    this.glow = new THREE.PointLight(0xffa64a, 0, 2.5, 2); S.add(this.glow);         // the lamp's light on your hand and feet
    this.dir = new THREE.DirectionalLight(0xffffff, 0); S.add(this.dir); S.add(this.dir.target);
    const coat = phong(0x2a2622, { shininess: 6 }), cuff = phong(0x3a3530, { shininess: 6 }), glove = phong(0x3b2516, { shininess: 30, specular: 0x2a2018 });
    const rubber = phong(0x16171a, { shininess: 40, specular: 0x333333 }), chrome = phong(0xb8bcc0, { shininess: 120, specular: 0x999999 });
    const brass = phong(0x9a7430, { shininess: 90, specular: 0x6a5530 });
    this.lens = new THREE.MeshBasicMaterial({ color: 0x222222 });
    /* the right arm and the torch */
    const R = this.right = new THREE.Group(); S.add(R);
    const ra = new THREE.Group(); R.add(ra); this.rightArm = ra;
    part(G.cyl, coat, 0, 0, 0.2, 0.095, 0.42, 0.095, ra, Math.PI / 2);                  // sleeve
    part(G.cyl, cuff, 0, 0, -0.005, 0.1, 0.03, 0.1, ra, Math.PI / 2);                   // the cuff's turned edge
    // the gloved hand round the barrel: the rounded back of it, four knuckles, the fingers curled underneath, the thumb along the top
    part(G.sphere, glove, 0, 0.0, -0.058, 0.098, 0.082, 0.118, ra);
    for (let i = 0; i < 4; i++) part(G.sphere, glove, 0.036 - i * 0.004, 0.012 - i * 0.012, -0.094 + i * 0.024, 0.036, 0.034, 0.03, ra);
    part(G.cyl, glove, 0.0, -0.036, -0.06, 0.05, 0.088, 0.05, ra, Math.PI / 2);
    part(G.sphere, glove, -0.032, 0.03, -0.082, 0.034, 0.03, 0.084, ra, 0, 0.3, 0);
    part(G.cyl, cuff, 0, 0, -0.012, 0.084, 0.02, 0.084, ra, Math.PI / 2);               // the glove's wrist band
    part(G.cyl, rubber, 0, 0.0, -0.11, 0.044, 0.22, 0.044, ra, Math.PI / 2);             // the barrel
    part(G.cyl, chrome, 0, 0.0, -0.235, 0.062, 0.06, 0.062, ra, Math.PI / 2);            // the head
    part(G.cyl, rubber, 0, 0.026, -0.07, 0.016, 0.03, 0.016, ra);                       // the switch
    const lens = part(G.cyl, this.lens, 0, 0, -0.2655, 0.052, 0.004, 0.052, ra, Math.PI / 2);
    lens.renderOrder = 1;
    /* the left arm and the oil lamp */
    const L = this.left = new THREE.Group(); S.add(L);
    const la = new THREE.Group(); L.add(la); this.leftArm = la;
    part(G.cyl, coat, 0, -0.03, 0.2, 0.095, 0.42, 0.095, la, Math.PI / 2 - 0.25);
    part(G.sphere, glove, 0, 0.022, -0.04, 0.09, 0.108, 0.094, la);                     // the fist round the lamp's handle
    for (let i = 0; i < 4; i++) part(G.sphere, glove, 0.0, 0.052 - i * 0.022, -0.078, 0.07, 0.026, 0.034, la);   // its fingers, one above another
    const lamp = new THREE.Group(); lamp.position.set(0, -0.03, -0.05); lamp.scale.setScalar(0.8); la.add(lamp);
    part(G.cyl, brass, 0, 0.06, 0, 0.11, 0.02, 0.11, lamp); part(G.sphere, brass, 0, 0.13, 0, 0.1, 0.08, 0.1, lamp);
    part(G.cyl, brass, 0, 0.19, 0, 0.05, 0.03, 0.05, lamp);
    part(G.cyl, new THREE.MeshPhongMaterial({ color: 0xffffff, transparent: true, opacity: 0.22, shininess: 140, depthWrite: false }), 0, 0.28, 0, 0.036, 0.15, 0.036, lamp);
    this.flame = part(G.cone, new THREE.MeshBasicMaterial({ color: 0xffc070, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), 0, 0.245, 0, 0.022, 0.06, 0.022, lamp);
    part(G.sphere, new THREE.MeshPhongMaterial({ color: 0xf4ecdc, transparent: true, opacity: 0.55, shininess: 40, emissive: 0x6a4a20, depthWrite: false }), 0, 0.26, 0, 0.12, 0.1, 0.12, lamp);
    /* the feet: trousers and boots */
    const F = this.feet = new THREE.Group(); S.add(F);
    const trouser = phong(0x24231f, { shininess: 6 }), boot = phong(0x1c130c, { shininess: 50, specular: 0x2a2018 });
    this.legs = [];
    for (const side of [-1, 1]) {
      const g = new THREE.Group(); g.position.x = side * 0.11; F.add(g);
      part(G.cyl, trouser, 0, 0.29, -0.1, 0.115, 0.46, 0.115, g, -0.08);                // the shin
      part(G.sphere, trouser, 0, 0.52, -0.12, 0.13, 0.12, 0.14, g);                      // the knee
      part(G.cyl, trouser, 0, 0.72, 0.0, 0.14, 0.5, 0.14, g, 0.52);                      // the thigh, running back up under you
      part(G.box, boot, 0, 0.05, -0.05, 0.11, 0.1, 0.28, g);                             // the boot
      part(G.sphere, boot, 0, 0.052, -0.175, 0.112, 0.104, 0.13, g);                     // its rounded toe
      part(G.box, boot, 0, 0.012, -0.05, 0.115, 0.024, 0.29, g);                         // its sole
      part(G.cyl, boot, 0, 0.13, 0.03, 0.12, 0.1, 0.12, g);                              // the ankle
      this.legs.push(g);
    }
    this.raiseR = 0; this.raiseL = 0;
    this.lagYaw = 0; this.lagPitch = 0; this.lastYaw = null; this.lastPitch = 0;
    this.q = new THREE.Quaternion(); this.v = new THREE.Vector3(); this.e = new THREE.Euler();
  }

  /* what is in your hands, and whether the feet can be seen */
  state() {
    const g = this.game, p = g.player;
    const busy = g.ui && (g.ui.mode === 'title' || g.ui.mode === 'ending') || g.intro || g.outro || g.climbing || (g.car && g.car.driving) || (g.story && g.story.ended);
    const lampOn = g.lamps && g.lamps.has && g.lamps.mode === 'lamp';
    const swim = g.flood && (g.flood.swim || g.flood.under);
    return { torch: !busy && p.torch, lamp: !busy && lampOn, feet: !busy && !swim && p.pitch < -0.4 };
  }

  update(dt) {
    const g = this.game, p = g.player, cam = g.camera, st = this.state();
    // up or down (a quarter of a second)
    this.raiseR = Math.max(0, Math.min(1, this.raiseR + (st.torch ? 1 : -1) * dt * 4));
    this.raiseL = Math.max(0, Math.min(1, this.raiseL + (st.lamp ? 1 : -1) * dt * 3.5));
    // the hands lag behind a quick turn, and settle back
    if (this.lastYaw === null) { this.lastYaw = p.yaw; this.lastPitch = p.pitch; }
    let dy = p.yaw - this.lastYaw; if (dy > Math.PI) dy -= Math.PI * 2; if (dy < -Math.PI) dy += Math.PI * 2;
    const dp = p.pitch - this.lastPitch; this.lastYaw = p.yaw; this.lastPitch = p.pitch;
    this.lagYaw = Math.max(-0.12, Math.min(0.12, (this.lagYaw + dy * 0.5) * Math.max(0, 1 - dt * 9)));
    this.lagPitch = Math.max(-0.1, Math.min(0.1, (this.lagPitch + dp * 0.5) * Math.max(0, 1 - dt * 9)));
    const walk = p.grounded ? 1 : 0, bx = Math.cos(p.bob * 0.5) * 0.012 * walk, by = Math.abs(Math.sin(p.bob * 0.5)) * 0.012 * walk;
    const ease = k => k * k * (3 - 2 * k);
    // follow the camera
    for (const H of [this.right, this.left]) { H.position.copy(cam.position); H.quaternion.copy(cam.quaternion); }
    const r = ease(this.raiseR), l = ease(this.raiseL);
    this.right.visible = r > 0.001; this.left.visible = l > 0.001;
    this.rightArm.position.set(0.2 + this.lagYaw * 0.35 + bx, -0.21 - (1 - r) * 0.35 + this.lagPitch * 0.3 - by, -0.38);
    this.rightArm.rotation.set(0.04 + (1 - r) * 0.5, 0.02 - this.lagYaw * 0.6, -0.05);
    this.leftArm.position.set(-0.3 + this.lagYaw * 0.35 - bx, -0.38 - (1 - l) * 0.4 + this.lagPitch * 0.3 - by * 1.2, -0.42);
    this.leftArm.rotation.set(0.05 + (1 - l) * 0.4 + Math.sin(p.bob * 0.5) * 0.03 * walk, -0.1, 0.06 + Math.sin(p.bob) * 0.02 * walk);
    this.lens.color.setHex(st.torch ? 0xfff6e0 : 0x222222);
    this.flame.scale.set(0.022, 0.06 * (0.9 + Math.random() * 0.2), 0.022);
    // the feet: under you, facing where you face, stepping as you walk
    const F = this.feet; F.visible = st.feet;
    if (F.visible) {
      const fy = p.y - (p.crouch || 0) * 0.0;
      F.position.set(p.x, fy, p.z); F.rotation.set(0, p.yaw, 0);
      const moving = g.keys && (g.keys.KeyW || g.keys.KeyS || g.keys.KeyA || g.keys.KeyD || g.keys.ArrowUp || g.keys.ArrowDown);
      const s = moving && p.grounded ? Math.sin(p.bob * 0.5) : 0;
      this.legs[0].position.set(-0.11, Math.max(0, s) * 0.06, -s * 0.2 - 0.06);
      this.legs[1].position.set(0.11, Math.max(0, -s) * 0.06, s * 0.2 - 0.06);
      // the eye sits a little behind the toes: push them forward of the camera
      F.translateZ(-0.05);
    }
    // light them like the room: the sky light, the two strongest lamps, the torch, the oil lamp
    const fx = g.fx;
    if (fx && fx.hemi) { this.hemi.color.copy(fx.hemi.color); this.hemi.groundColor.copy(fx.hemi.groundColor); this.hemi.intensity = fx.hemi.intensity * (g.light ? g.light.eyeSky : 1) * 1.3 + 0.03; }
    if (fx && fx.moon) { this.dir.position.copy(fx.moon.position).add(cam.position); this.dir.target.position.copy(cam.position); this.dir.color.copy(fx.moon.color); this.dir.intensity = (g.light && g.light.on ? 0.15 + 0.85 * g.light.open : (g.ctx && g.ctx.zone === 'exterior' ? 1 : 0.3)) * fx.moon.intensity; }
    for (let i = 0; i < 2; i++) {
      const src = fx && fx.points ? fx.points[i] : null, L = this.lamps[i];
      if (src && src.intensity > 0) { L.position.copy(src.position); L.color.copy(src.color); L.intensity = src.intensity; L.distance = src.distance; L.decay = src.decay; }
      else L.intensity = 0;
    }
    this.spill.intensity = st.torch ? 0.6 * r : 0;
    this.spill.position.copy(cam.position); this.v.set(0.2, -0.1, -0.7).applyQuaternion(cam.quaternion); this.spill.position.add(this.v);
    this.glow.intensity = st.lamp ? 1.4 * l * (0.92 + Math.random() * 0.12) : 0;
    this.glow.position.copy(cam.position); this.v.set(-0.24, -0.1, -0.42).applyQuaternion(cam.quaternion); this.glow.position.add(this.v);
  }

  /* drawn after the world, into whatever the world was drawn into */
  render(r) {
    const any = this.right.visible || this.left.visible || this.feet.visible; if (!any) return;
    const cam = this.game.camera, auto = r.autoClear;
    r.autoClear = false;
    const rv = this.right.visible, lv = this.left.visible;
    if (this.feet.visible) { this.right.visible = this.left.visible = false; r.render(this.scene, cam); this.right.visible = rv; this.left.visible = lv; }
    if (rv || lv) {
      const fv = this.feet.visible; this.feet.visible = false;
      r.clearDepth(); r.render(this.scene, cam);
      this.feet.visible = fv;
    }
    r.autoClear = auto;
  }
}
BM.Body = Body;
})();
