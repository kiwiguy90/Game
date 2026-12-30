/* ==========================================================================
   BLACKTHORN MANOR — 6b. FURNITURE AND APPLIANCES
   The lodge is furnished and its appliances run off the lodge supply; the
   house gains a fridge, kettle and clock in the kitchen, a radiogram in the
   drawing room and a bar heater upstairs. Every appliance is on a real
   circuit: it stops where it stands when the power goes and comes back on
   by itself, with a clunk, when it returns.
   ========================================================================== */
(function () {
'use strict';
const BM = window.BM;
const G = BM.G;

BM.buildAppliances = function (B, game) {
  const grid = B.grid;
  const group = (x, y, z, ry) => {
    const g = new THREE.Group(); g.position.set(x, y, z); if (ry) g.rotation.y = ry;
    B.root.add(g); return g;
  };
  const dyn = (o) => { o.traverse(c => { c.userData.dynamic = true; }); return o; };
  /* A switch for an appliance. `n` is the side the player stands on. */
  const control = (a, pos, n, o) => B.interactable(Object.assign({
    id: a.id + '-switch', pos, n,
    label: () => a.name + (a.switchedOn ? ': switch off' : ': switch on'),
    act: g => g.toggleAppliance(a),
  }, o || {}));

  /* ---- builders: each returns the appliance record ---- */
  const tv = (id, name, circuit, x, y, z, nx, nz) => {
    // set on a cabinet, screen facing (nx, nz)
    const along = nx !== 0;
    B.box('darkWood', x, y + 0.28, z, along ? 0.5 : 0.62, 0.52, along ? 0.62 : 0.5);
    const screen = B.box(BM.Own(0x0a0c0c), x + nx * 0.26, y + 0.3, z + nz * 0.26, along ? 0.02 : 0.42, 0.34, along ? 0.42 : 0.02);
    screen.userData.dynamic = true;
    B.mesh(G.cyl, 'brass', x + nx * 0.26 + (along ? 0 : 0.24), y + 0.12, z + nz * 0.26 + (along ? 0.24 : 0), 0.05, 0.02, 0.05);
    const a = grid.addAppliance({ id, name, kind: 'tv', circuit, room: B.room, pos: [x, y + 0.3, z] });
    a.object = screen;
    // the screen throws a flickering blue-grey light into the room
    a.light = B.fixture({ id: id + '-glow', name: name + ' screen', circuit, kind: 'emergency', style: 'none', pos: [x + nx * 0.6, y + 0.3, z + nz * 0.6], colour: 0x9fb8ff, target: 0.55, range: 5, lightType: 'flicker', on: false, noFail: true, corona: 0 });
    return a;
  };
  const deskFan = (id, name, circuit, x, y, z, facing) => {
    const g = group(x, y, z, facing);
    const df = BM.deskFan(B, g);
    const a = grid.addAppliance({ id, name, kind: 'fan', circuit, room: B.room, pos: [x, y + 0.3, z] });
    a.object = df.rotor; a.axis = 'z'; a.head = df.head;
    return a;
  };
  const radio = (id, name, circuit, x, y, z, nx, nz, station) => {
    B.box('wood', x, y + 0.14, z, nx ? 0.22 : 0.42, 0.28, nx ? 0.42 : 0.22);
    const dial = B.box(BM.Own(0x221608), x + nx * 0.115, y + 0.17, z + nz * 0.115, nx ? 0.02 : 0.3, 0.08, nx ? 0.3 : 0.02);
    dial.userData.dynamic = true;
    const a = grid.addAppliance({ id, name, kind: 'radio', circuit, room: B.room, pos: [x, y + 0.14, z], station: station || 0 });
    a.object = dial;
    return a;
  };
  const kettle = (id, name, circuit, x, y, z, ry) => {
    const g = group(x, y, z, ry);
    B.mesh(G.cyl, 'chrome', 0, 0.12, 0, 0.18, 0.24, 0.18, 0, g);
    B.mesh(G.sphere, 'chrome', 0, 0.24, 0, 0.18, 0.1, 0.18, 0, g);
    B.box('black', 0, 0.22, -0.12, 0.03, 0.16, 0.06, 0, g);
    B.box('chrome', 0, 0.16, 0.12, 0.03, 0.03, 0.1, 0, g);
    const lamp = B.box(BM.Own(0x200606), 0.06, 0.06, 0.088, 0.03, 0.03, 0.01, 0, g);
    dyn(g);
    const a = grid.addAppliance({ id, name, kind: 'kettle', circuit, room: B.room, pos: [x, y + 0.15, z], switchedOn: false });
    a.object = lamp;
    return a;
  };
  const heater = (id, name, circuit, x, y, z, nx, nz) => {
    const along = nx !== 0;
    B.box('metalDark', x, y + 0.3, z, along ? 0.25 : 0.8, 0.6, along ? 0.8 : 0.25);
    const bars = [];
    for (let i = 0; i < 2; i++) {
      const b = B.box(BM.Own(0x1a0804), x + nx * 0.13, y + 0.25 + i * 0.16, z + nz * 0.13, along ? 0.03 : 0.62, 0.035, along ? 0.62 : 0.03);
      b.userData.dynamic = true; bars.push(b);
    }
    bars[1].material = bars[0].material;
    const a = grid.addAppliance({ id, name, kind: 'heater', circuit, room: B.room, pos: [x, y + 0.3, z] });
    a.object = bars[0];
    a.light = B.fixture({ id: id + '-glow', name: name + ' glow', circuit, kind: 'emergency', style: 'none', pos: [x + nx * 0.5, y + 0.35, z + nz * 0.5], colour: 0xff6a20, target: 0.6, range: 4.5, on: false, noFail: true, corona: 0 });
    return a;
  };
  /* A refrigerator of the sixties, drawn on the box that B.furniture has stood there (x, z its middle; w across its front, d deep, h high; it
     faces nx, nz): the door a finger proud of the cabinet, a long chrome pull on two stand-offs, the maker's name on a strip, two hinges, a dark
     kick strip, and the pilot lamp that glows while it runs. */
  const fridge = (id, name, circuit, x, y, z, nx, nz, w, d, h) => {
    const g = group(x + nx * d / 2, y, z + nz * d / 2, Math.atan2(nx, nz));                 // (local +z is out of the front)
    B.box('white', 0, 0.14 + (h - 0.18) / 2, 0.013, w - 0.03, h - 0.18, 0.026, 0, g);
    B.box('metalDark', 0, 0.065, 0.004, w - 0.04, 0.09, 0.008, 0, g);
    B.box('chrome', w / 2 - 0.09, h * 0.62, 0.062, 0.026, 0.34, 0.022, 0, g);
    for (const e of [-1, 1]) B.box('chrome', w / 2 - 0.09, h * 0.62 + e * 0.14, 0.04, 0.022, 0.03, 0.03, 0, g);
    for (const yy of [0.3, h - 0.2]) B.box('chrome', -w / 2 + 0.012, yy, 0.02, 0.02, 0.07, 0.03, 0, g);
    B.mesh(G.plane, BM.labelMat('COLDHARBOUR', { w: 256, h: 40, size: 26, bg: '#b9bec4', fg: '#2a2e34' }), -0.05, h - 0.13, 0.0275, 0.2, 0.032, 1, 0, g);
    const tell = B.box(BM.Own(0x101010), w / 2 - 0.09, h - 0.13, 0.03, 0.022, 0.022, 0.012, 0, g);
    tell.userData.dynamic = true;
    const a = grid.addAppliance({ id, name, kind: 'fridge', circuit, room: B.room, pos: [x, y + 0.8, z] });
    a.object = tell;
    return a;
  };
  const clock = (id, name, circuit, x, y, z, nx, nz) => {
    const g = group(x, y, z, Math.atan2(nx, nz));
    B.mesh(G.cyl, 'darkWood', 0, 0, -0.02, 0.34, 0.04, 0.34, 0, g).rotation.x = Math.PI / 2;
    g.children[0].updateMatrix();
    B.mesh(G.disc, 'white', 0, 0, 0.005, 0.3, 0.3, 0.3, 0, g);
    for (let i = 0; i < 12; i++) { const m = B.box('black', Math.sin(i / 12 * Math.PI * 2) * 0.12, Math.cos(i / 12 * Math.PI * 2) * 0.12, 0.012, 0.012, 0.025, 0.004, 0, g); m.rotation.z = -i / 12 * Math.PI * 2; m.updateMatrix(); }
    const hands = {};
    for (const [k, len, w, zz] of [['hour', 0.07, 0.012, 0.016], ['minute', 0.11, 0.008, 0.02], ['second', 0.12, 0.003, 0.024]]) {
      const pivot = new THREE.Group(); pivot.position.z = zz; g.add(pivot);
      B.box(k === 'second' ? BM.Basic(0x8a1010) : 'black', 0, len / 2, 0, w, len, 0.003, 0, pivot);
      hands[k] = pivot;
    }
    dyn(g);
    const a = grid.addAppliance({ id, name, kind: 'clock', circuit, room: B.room, pos: [x, y, z] });
    // stopped at 11:41 — when the last of the power went in 1974
    a.clockTime = (11 * 3600 + 41 * 60 + 12);
    a.object = hands;
    return a;
  };
  /* A radiogram of the fifties: a long low walnut cabinet on four turned legs; the speaker behind cloth and gilt bars along most of its front, the
     wireless's dial, its knobs and its push keys at one end; and that end's lid stood open on its stay over the record deck in its well.
     (x, z its middle; it faces nx, nz.) */
  const radiogram = (id, name, circuit, x, y, z, nx, nz) => {
    const c = group(x, y, z, Math.atan2(nx, nz)), W = 1.2, D = 0.5, box = (m, X, Y, Z, sx, sy, sz) => B.box(m, X, Y, Z, sx, sy, sz, 0, c);
    box('darkWood', 0, 0.48, 0, W, 0.64, D);
    for (const ex of [-1, 1]) for (const ez of [-1, 1]) { B.mesh(G.post, 'darkWood', ex * (W / 2 - 0.08), 0.085, ez * (D / 2 - 0.07), 0.05, 0.15, 0.05, 0, c); B.mesh(G.post, 'brass', ex * (W / 2 - 0.08), 0.012, ez * (D / 2 - 0.07), 0.042, 0.024, 0.042, 0, c); }
    box('darkWood', -0.27, 0.83, 0, 0.66, 0.06, D);                                              // the fixed top, over the speaker
    for (const ez of [-1, 1]) box('darkWood', 0.33, 0.83, ez * (D / 2 - 0.012), 0.54, 0.06, 0.024);  // the well's rim
    box('darkWood', 0.588, 0.83, 0, 0.024, 0.06, D - 0.048);
    box('cream', 0.318, 0.804, 0, 0.516, 0.008, D - 0.048);                                      // the deck plate in the bottom of it
    { const lid = box('darkWood', 0.33, 1.106, -0.207, 0.54, 0.02, D); lid.rotation.x = -1.396; lid.updateMatrix(); }
    { const stay = box('brass', 0.57, 0.975, -0.09, 0.006, 0.318, 0.006); stay.rotation.x = -0.763; stay.updateMatrix(); }
    // the front: the cloth and its bars; the dial, three knobs and the wave-change keys
    box(BM.matte({ color: 0x8f7a4e }), -0.26, 0.48, D / 2 + 0.003, 0.62, 0.5, 0.006);                           // (a tan weave: it had been white as a sheet)
    for (const bx of [-0.47, -0.33, -0.19, -0.05]) box('gilt', bx, 0.48, D / 2 + 0.008, 0.008, 0.5, 0.004);
    B.mesh(G.plane, BM.labelMat('LONG    MEDIUM    SHORT    VHF', { w: 256, h: 64, size: 17, bg: '#e8dcae', fg: '#3a2a18' }), 0.34, 0.66, D / 2 + 0.004, 0.36, 0.09, 1, 0, c);
    box('gilt', 0.34, 0.607, D / 2 + 0.004, 0.38, 0.008, 0.006);
    for (const kx of [0.2, 0.34, 0.48]) { const k = B.mesh(G.cyl, 'cream', kx, 0.52, D / 2 + 0.018, 0.045, 0.036, 0.045, 0, c); k.rotation.x = Math.PI / 2; k.updateMatrix(); }
    for (let i = 0; i < 5; i++) box('cream', 0.22 + i * 0.06, 0.4, D / 2 + 0.01, 0.045, 0.022, 0.02);
    // the record on its platter (it turns), the spindle, and the pick-up arm on its pivot
    const g = new THREE.Group(); g.position.set(0.25, 0.808, 0.01); c.add(g);
    B.mesh(G.cyl, 'black', 0, 0.01, 0, 0.3, 0.02, 0.3, 0, g);
    B.mesh(G.cyl, 'fabricRed', 0, 0.022, 0, 0.1, 0.005, 0.1, 0, g);
    B.box('cream', 0.028, 0.0252, 0, 0.026, 0.001, 0.008, 0, g);
    B.mesh(G.post, 'chrome', 0, 0.03, 0, 0.008, 0.03, 0.008, 0, g);
    dyn(g);
    B.mesh(G.cyl, 'chrome', 0.5, 0.833, -0.15, 0.034, 0.05, 0.034, 0, c);
    { const arm = box('chrome', 0.43, 0.856, -0.075, 0.012, 0.008, 0.205); arm.rotation.y = -0.751; arm.updateMatrix(); const head = box('black', 0.36, 0.849, 0, 0.022, 0.014, 0.036); head.rotation.y = -0.751; head.updateMatrix(); }
    const a = grid.addAppliance({ id, name, kind: 'record', circuit, room: B.room, pos: [x, y + 0.9, z] });
    a.object = g;
    return a;
  };
  game.applianceBuilders = { tv, deskFan, radio, kettle, heater, fridge, clock, radiogram };

  /* ======================= THE LODGE ======================= */
  B.zone = 'exterior'; B.levelName = 'ground'; B.room = 'lodge';
  // furniture: armchair, TV cabinet, side cabinet, filing cabinet, coat stand, rug
  B.boxE('carpet', -12.6, -8.6, 0.04, 0.05, 84.1, 86.5); BM.layRug(B, -10.6, 85.3, 4.0, 2.4, 0.0525, 'red');   // (a hearth rug of the right shape: it had been nearly square)
  B.furniture('fabricGreen', -11.3, 85.6, 0, 0.8, 0.9, 0.8, 'lodge armchair');
  B.furniture('darkWood', -13.4, 86.9, 0, 0.6, 0.7, 0.8, 'tv cabinet');
  B.furniture('darkWood', -7.1, 80.4, 0, 1.4, 1.0, 0.4, 'lodge cabinet');
  B.furniture('metalDark', -13.5, 82.1, 0, 0.5, 1.3, 0.6, 'filing cabinet');
  B.furniture('darkWood', -6.5, 87.4, 0, 0.3, 1.8, 0.3, 'coat stand');
  BM.coat(B, 'canvas', -6.5 - 0.175, 1.69, 87.4, -Math.PI / 2, { len: 1.05 });   // (a keeper's drab canvas coat: in cream it hung there like a doctor's)   // the keeper's mackintosh on it (this had been a cream box)
  // the estate plan on the wall, framed: the surveyor's sheet (49p), every building and path on it. (It had been a sheet of blank
  // paper, and that was behind its own frame, inside the plaster.)
  B.box('frame', -6.215, 1.9, 81.2, 0.03, 1.0, 0.84);
  B.mesh(G.plane, BM.estatePlanMat(), -6.2315, 1.9, 81.2, 0.74, 0.9, 1, -Math.PI / 2);
  // appliances on the lodge supply
  const lTv = tv('lodge-tv', 'Television', 'lodge', -13.4, 0.7, 86.9, 1, 0);
  control(lTv, [-13.05, 0.95, 86.9], [1, 0]);
  const lFan = deskFan('lodge-fan', 'Desk fan', 'lodge', -7.3, 0.78, 81.85, 0);
  control(lFan, [-7.3, 0.9, 82.2], [0, 1], { approachDist: 1.0 });
  const lRadio = radio('lodge-radio', 'Radio', 'lodge', -7.65, 1.0, 80.42, 0, 1, 2);
  control(lRadio, [-7.65, 1.1, 80.6], [0, 1], { approachDist: 0.6 });
  const lKettle = kettle('lodge-kettle', 'Kettle', 'lodge', -6.55, 1.0, 80.42, Math.PI);
  control(lKettle, [-6.55, 1.1, 80.6], [0, 1], { approachDist: 0.6 });
  // (under the window, between the curtains: it had stood with the foot of one curtain hanging through its top)
  const lHeater = heater('lodge-heater', 'Bar heater', 'lodge', -12.4, 0, 87.62, 0, -1);
  B.furniture(null, -12.4, 87.62, 0, 0.8, 0.6, 0.25, 'bar heater');
  control(lHeater, [-12.06, 0.5, 87.42], [0, -1], { approachDist: 0.9 });   // (its switch at the end of it, clear of the window catch above)
  clock('lodge-clock', 'Wall clock', 'lodge', -6.22, 2.3, 85.6, -1, 0);

  /* ======================= THE HOUSE ======================= */
  B.zone = 'mansion'; B.levelName = 'ground';
  B.room = 'kitchen';
  B.room = 'pantry';   // (the refrigerator stands in the pantry; its handle and its lamp used to hang in the air in the kitchen, where it once stood)
  B.furniture('white', -17.4, -6.55, 0, 0.7, 1.6, 0.68, 'fridge');
  const kFridge = fridge('kitchen-fridge', 'Fridge', 'ground', -17.4, 0, -6.55, 1, 0, 0.68, 0.7, 1.6);
  control(kFridge, [-17.0, 1.0, -6.55], [1, 0]);
  B.room = 'kitchen';
  const kKettle = kettle('kitchen-kettle', 'Kettle', 'ground', -8.9, 0.9, -11.4, 0);
  control(kKettle, [-9.3, 1.0, -11.3], [0, 1]);
  clock('kitchen-clock', 'Kitchen clock', 'ground', -11, 3.3, -4.13, 0, -1);   // (on the wall above the cupboards: it had been behind them)
  B.room = 'drawing';
  B.furniture(null, 6.36, 5.0, 0, 0.52, 0.86, 1.2, 'radiogram');
  const record = radiogram('drawing-radiogram', 'Radiogram', 'east', 6.36, 0, 5.0, 1, 0);
  control(record, [6.66, 0.85, 5.0], [1, 0]);
  // the back sitting room television throws its light too
  const oldTv = grid.appliances.find(a => a.id === 'tv');
  if (oldTv) { B.room = 'back sitting'; oldTv.light = B.fixture({ id: 'tv-glow', name: 'Television screen', circuit: oldTv.circuit, kind: 'emergency', style: 'none', pos: [-15.7, 1.05, 2.7], colour: 0x9fb8ff, target: 0.55, range: 5, lightType: 'flicker', on: false, noFail: true, corona: 0 }); }
  B.levelName = 'upper'; B.room = 'bedroom1';
  const bHeater = heater('bedroom-heater', 'Bar heater', 'west', -17.62, 4.2, 10.2, 1, 0);
  B.furniture(null, -17.62, 10.2, 4.2, 0.25, 0.6, 0.8, 'bar heater');
  control(bHeater, [-17.4, 4.7, 10.2], [1, 0]);
};
})();
