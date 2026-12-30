/* ==========================================================================
   BLACKTHORN MANOR — 6p. THE COACH HOUSE
   East of the house, on the old stable yard: a brick coach house of two
   storeys. Below, a big double garage behind two green up-and-over doors,
   with the Rover laid up under its sheet in one bay and Eleanor's shooting
   brake in the other, and beside it a guest room with its own front door
   and a stair. Above, across the whole building, the annexe: a sitting room
   with a kitchen corner over the garage, a bedroom and a bathroom. The
   garage lights are on the estate panel; the annexe has its own switches.
   ========================================================================== */
(function () {
'use strict';
const BM = window.BM;
const G = BM.G;

const CH = { x0: 34, xm: 44, x1: 50, z0: -6, z1: 4, g: 3.0, up: 3.2, top: 5.8, ridge: 8.0 };
BM.COACH_HOUSE = CH;

/* the up-and-over door: a ribbed steel panel that swings up into the roof on its runners */
function upAndOver(B, game, id, x, z, w, h) {
  const P = B.phys;
  const pivot = new THREE.Group(); pivot.position.set(x, h, z + 0.02); B.root.add(pivot);
  B.box('garageGreen', 0, -h / 2, 0, w, h, 0.05, 0, pivot);
  for (let k = 1; k < 12; k++) B.box('garageGreen', -w / 2 + k * w / 12, -h / 2, 0.035, 0.05, h - 0.1, 0.02, 0, pivot);   // the pressed ribs
  B.box('chrome', 0, -h + 0.35, 0.06, 0.24, 0.05, 0.04, 0, pivot);                                                       // the handle
  B.box('black', 0, -h + 0.32, 0.05, 0.05, 0.05, 0.02, 0, pivot);
  pivot.traverse(o => { o.userData.dynamic = true; }); pivot.matrixAutoUpdate = true;
  for (const sx of [-1, 1]) B.box('metalDark', x + sx * (w / 2 + 0.03), h - 0.05, z - 1.2, 0.04, 0.05, 2.4);             // the runners inside
  const wall = P.addWall(x - w / 2, x + w / 2, z - 0.15, z + 0.15, 0, h, { kind: 'door', tag: id, enabled: false });
  const gd = { id, pivot, wall, open: true, t: 1, moving: false, z };
  const act = g2 => g2.toggleGarageDoor(gd);
  const suffix = id === 'garage-door' ? '' : '-2';
  B.interactable({ id: 'garage-door-out' + suffix, label: () => gd.open ? 'Pull the garage door down' : 'Lift the garage door', pos: [x + w / 2 - 0.9, 1.0, z + 0.1], n: [0, 1], act });
  B.interactable({ id: 'garage-door-in' + suffix, label: () => gd.open ? 'Pull the garage door down' : 'Lift the garage door', pos: [x - w / 2 + 0.9, 1.0, z - 0.1], n: [0, -1], act });
  return gd;
}

/* Eleanor's car: a long, low shooting brake in deep maroon, chrome and glass, nose to the back wall. The body is its
   side view cut out (the bonnet falling to the nose, the wings over two wheel arches, the tail) and carried across the
   car with its edges rounded; the cabin is a second, narrower shape of dark glass under a painted roof, raked at the
   screen and at the tailgate. u runs forward from the middle of the car. */
const brakeGeo = {};
const carGeo = (k, f) => { if (!brakeGeo[k]) { brakeGeo[k] = f(); brakeGeo[k].userData.canonical = 'car:brake-' + k; } return brakeGeo[k]; };
function sideExtrude(pts, width, bevel) {
  const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
  const g = new THREE.ExtrudeGeometry(sh, { depth: width - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelSegments: 3, curveSegments: 8 });
  g.rotateY(Math.PI / 2); g.translate(-(width - 2 * bevel) / 2, 0, 0); g.computeVertexNormals();
  return g;
}
function shootingBrake(B, cx, cz) {
  const paint = new THREE.MeshPhongMaterial({ color: 0x3e1013, specular: 0x777777, shininess: 120 });
  const L = 4.5, W = 1.74, zu = u => cz - u;
  const arch = (P, cu) => { for (let i = 0; i <= 10; i++) { const a = Math.PI * i / 10; P.push([cu + Math.cos(a) * 0.41, 0.33 + Math.sin(a) * 0.41]); } };
  B.mesh(carGeo('body', () => {
    const P = [[-2.18, 0.4], [-2.25, 0.55], [-2.24, 0.84], [-2.16, 0.92], [-0.3, 0.935], [0.85, 0.945], [1.4, 0.91], [1.9, 0.83], [2.15, 0.73], [2.24, 0.63], [2.25, 0.5], [2.19, 0.38], [1.85, 0.3]];
    arch(P, 1.4); P.push([0.95, 0.3], [-0.85, 0.3]); arch(P, -1.3); P.push([-1.75, 0.3]);
    return sideExtrude(P, W, 0.07);
  }), paint, cx, 0, cz, 1, 1, 1);
  B.mesh(carGeo('glass', () => sideExtrude([[0.86, 0.93], [0.2, 1.33], [-0.1, 1.37], [-1.5, 1.37], [-1.85, 1.3], [-2.17, 0.91]], W - 0.2, 0.05)), 'darkGlass', cx, 0, cz, 1, 1, 1);
  B.mesh(carGeo('roof', () => sideExtrude([[0.16, 1.325], [-0.1, 1.385], [-1.5, 1.385], [-1.88, 1.31], [-1.84, 1.285], [-1.5, 1.355], [-0.1, 1.355], [0.14, 1.3]], W - 0.24, 0.03)), paint, cx, 0, cz, 1, 1, 1);
  B.boxE('carTrim', cx - W / 2 + 0.14, cx + W / 2 - 0.14, 0.24, 0.5, zu(1.9), zu(-1.8));        // the floorpan, deep in shadow under the arches
  for (const sx of [-1, 1]) {
    const x = cx + sx * (W / 2 - 0.092);                                   // (just proud of the glass)
    // the pillars: the screen's, raked; the door's; the quarter's; the tailgate's, raked the other way
    { const a = B.box(paint, x, 1.135, zu(0.525), 0.05, 0.76, 0.05); a.rotation.x = 1.03; a.updateMatrix(); }
    B.box(paint, x, 1.14, zu(-0.55), 0.05, 0.44, 0.07); B.box(paint, x, 1.13, zu(-1.45), 0.05, 0.42, 0.06);
    { const d = B.box(paint, x, 1.11, zu(-2.005), 0.05, 0.5, 0.05); d.rotation.x = -0.684; d.updateMatrix(); }
    B.box(paint, x, 1.352, zu(-0.82), 0.05, 0.05, 2.12);                 // the cant rail over the side windows
    // chrome: a strip along the flank, the door handle, a mirror on the wing; the door's shut lines
    B.box('chrome', cx + sx * (W / 2 + 0.003), 0.67, zu(0.05), 0.008, 0.018, 3.7);
    B.box('chrome', cx + sx * (W / 2 + 0.012), 0.85, zu(-0.36), 0.022, 0.025, 0.14);
    for (const u of [0.78, -0.55]) B.box('carTrim', cx + sx * (W / 2 + 0.001), 0.62, zu(u), 0.004, 0.6, 0.012);
    B.mesh(G.cyl, 'chrome', cx + sx * (W / 2 - 0.12), 0.97, zu(1.25), 0.014, 0.1, 0.014); B.mesh(G.sphere, 'chrome', cx + sx * (W / 2 - 0.12), 1.035, zu(1.25), 0.1, 0.075, 0.035);
    // the lamps: two round ones a side at the nose, in chrome rims; a tall red one a side at the tail
    for (const dx of [0.5, 0.71]) {
      const h = B.mesh(G.cyl, 'chrome', cx + sx * dx, 0.6, zu(2.2), 0.18, 0.08, 0.18); h.rotation.x = Math.PI / 2; h.updateMatrix();
      const lens = B.mesh(G.disc, 'white', cx + sx * dx, 0.6, zu(2.243), 0.15, 0.15, 1); lens.rotation.y = Math.PI; lens.updateMatrix();
    }
    B.box(BM.Basic(0x3a0806), cx + sx * 0.7, 0.7, zu(-2.252), 0.13, 0.22, 0.02); B.box('chrome', cx + sx * 0.7, 0.7, zu(-2.246), 0.15, 0.24, 0.012);
    for (const [u, r] of [[2.29, 1], [-2.29, -1]]) B.box('chrome', cx + sx * 0.42, 0.47, zu(u), 0.05, 0.16, 0.05);    // the overriders
    // the wheels: the tyre, a steel rim, a chrome hub cap
    for (const u of [1.4, -1.3]) {
      const w = B.mesh(G.cyl, 'rubber', cx + sx * (W / 2 - 0.13), 0.33, zu(u), 0.66, 0.2, 0.66); w.rotation.z = Math.PI / 2; w.updateMatrix();
      const rim = B.mesh(G.cyl, 'metalDark', cx + sx * (W / 2 - 0.035), 0.33, zu(u), 0.38, 0.02, 0.38); rim.rotation.z = Math.PI / 2; rim.updateMatrix();
      B.mesh(G.lowSphere, 'chrome', cx + sx * (W / 2 - 0.03), 0.33, zu(u), 0.06, 0.24, 0.24);
    }
  }
  // the bumpers, slim and chromed; the grille, wide and low, with its bars; the number plates
  for (const u of [2.27, -2.27]) B.box('chrome', cx, u > 0 ? 0.44 : 0.46, zu(u), W + 0.04, 0.085, 0.06);
  B.box('carTrim', cx, 0.6, zu(2.222), 0.78, 0.14, 0.03);
  for (const y of [0.55, 0.6, 0.65]) B.box('chrome', cx, y, zu(2.24), 0.8, 0.012, 0.015);
  B.box('chrome', cx, 0.6, zu(2.243), 0.03, 0.15, 0.015);
  if (BM.labelMat) {
    const plate = BM.labelMat('EBT 449G', { w: 256, h: 64, size: 44, bg: '#0c0c0c', fg: '#d6d6cc', border: '#6a6a6a' });
    const f = B.mesh(G.plane, plate, cx, 0.36, zu(2.262), 0.46, 0.1, 1); f.rotation.y = Math.PI; f.updateMatrix();
    B.mesh(G.plane, plate, cx, 0.62, zu(-2.262), 0.46, 0.1, 1);
  }
  // the wipers, parked along the foot of the screen (the card is under the nearside one); the filler cap; the tail pipe
  // (lying on the glass a hand's breadth up from where it meets the scuttle, tilted to it: they had been set where the bonnet's
  //  rounded edge covers them, and the card with them)
  for (const dx of [-0.45, 0.3]) { const w = B.box('black', cx + dx, 1.0324, zu(0.75), 0.44, 0.012, 0.02); w.rotation.x = -0.574; w.updateMatrix(); B.mesh(G.cyl, 'chrome', cx + dx + 0.2, 1.008, zu(0.8), 0.03, 0.02, 0.03); }
  { const c = B.box('paper', cx - 0.57, 1.0401, zu(0.725), 0.13, 0.002, 0.09); c.rotation.set(-0.574, 0.25, 0); c.updateMatrix(); }   // the card, its foot under the nearside blade
  B.mesh(G.cyl, 'chrome', cx - W / 2 + 0.02, 0.8, zu(-1.9), 0.09, 0.02, 0.09).rotation.z = Math.PI / 2;
  { const t = B.mesh(G.cyl, 'chrome', cx - 0.5, 0.3, zu(-2.22), 0.05, 0.2, 0.05); t.rotation.x = Math.PI / 2; t.updateMatrix(); }
  B.phys.addWall(cx - W / 2 - 0.05, cx + W / 2 + 0.05, cz - L / 2, cz + L / 2 + 0.05, 0, 1.46, { kind: 'furniture', tag: 'shooting brake' });
}

BM.buildCoachHouse = function (B, game) {
  const P = B.phys;
  B.zone = 'exterior'; B.levelName = 'ground';
  const { x0, xm, x1, z0, z1 } = CH;
  const win = (at, id, o) => Object.assign({ at, w: 1.2, type: 'window', id }, o || {});
  const GUEST = { t: 0.3, mat: 'plaster', matOut: 'brick' };

  /* ======================= GROUND: THE GARAGE ======================= */
  B.room = 'garage';
  const G1 = 36.6, G2 = 41.4, GW = 3.0, GH = 2.5;
  B.wall('x', z1, x0, xm, { t: 0.3, mat: 'brick', y1: CH.up }, [
    { at: G1, w: GW, type: 'door', head: GH, id: 'garage-door', casing: 'iron' }, { at: G2, w: GW, type: 'door', head: GH, id: 'garage-door-2', casing: 'iron' }]);
  B.wall('x', z0, x0, xm, { t: 0.3, mat: 'brick', y1: CH.up }, [win(39.8, 'w-garage-back', { sill: 1.2, head: 2.3 })]);
  B.wall('z', x0, z0, z1, { t: 0.3, mat: 'brick', y1: CH.up }, [{ at: -3.0, w: 1.0, type: 'door', head: 2.1, id: 'garage-side-door' }]);
  game.garageSideDoor = B.hingedDoor({ id: 'garage-side-door', axis: 'z', at: -3.0, c: x0, w: 1.0, h: 2.1, hinge: 'low', swing: 1, outside: -1, style: 'ledged', mat: 'shutter', dur: 1.3, sound: 'creak', label: 'the garage side door', wallT: 0.3 });
  B.boxE('concrete', x0 - 1.2, x0 - 0.15, 0, 0.05, -3.8, -2.2);                                         // the step outside it
  B.wall('z', xm, z0 + 0.15, z1 - 0.15, { t: 0.2, mat: 'brick', y1: CH.g }, [{ at: -4, w: 0.9, type: 'door', head: 2.1, id: 'garage-annexe' }]);
  B.boxE('concrete', x0 + 0.15, xm - 0.1, 0, 0.04, z0 + 0.15, z1 - 0.15);
  B.boxE('plaster', x0 + 0.15, xm - 0.1, CH.g - 0.02, CH.g, z0 + 0.15, z1 - 0.15);                      // the garage ceiling
  B.boxE('concrete', 34.6, 43.4, 0, 0.05, 4.15, 9.0);                                                    // the apron
  // the doors
  const d1 = upAndOver(B, game, 'garage-door', G1, z1, GW - 0.1, GH - 0.02);
  const d2 = upAndOver(B, game, 'garage-door-2', G2, z1, GW - 0.1, GH - 0.02);
  game.garageDoor = d1; game.garageDoors = [d1, d2];

  // bay one: the Rover, laid up under a fitted cover: the sheet takes the car's shape, bonnet, screen, roof and boot, and hangs to the hubs
  const RZ = -1.2;
  P.addWall(G1 - 0.95, G1 + 0.95, RZ - 2.2, RZ + 2.2, 0, 1.45, { kind: 'furniture', tag: 'car under a sheet' });
  // (a real car under its cover, where there is one: assets/models)
  if (!(B.prop && B.prop('covered_car', G1, 0, RZ, 1.0, 0, { shadow: true, reach: 0 }))) {
  { const geo = BM.statuaryGeo('sheetedCar', () => {
      const pts = [[-2.2, 0.32], [-2.24, 0.62], [-2.15, 0.86], [-1.2, 0.98], [-0.55, 1.02], [0.05, 1.42], [1.0, 1.45], [1.45, 1.08], [2.1, 1.0], [2.24, 0.78], [2.2, 0.32]];
      const sh = new THREE.Shape(pts.map(q => new THREE.Vector2(q[0], q[1])));
      const g = new THREE.ExtrudeGeometry(sh, { depth: 1.6, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.1, bevelSegments: 4, curveSegments: 8 });
      g.translate(0, 0, -0.8); g.rotateY(Math.PI / 2);
      // the cloth: let it sag between the high points, and ripple at the hem
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        pos.setY(i, y - 0.03 * Math.sin(z * 3.1) * Math.sin(x * 2.3) - (y < 0.5 ? 0.02 * Math.sin(z * 11 + x * 7) : 0)); }
      g.computeVertexNormals();
      return g; });
    B.mesh(geo, 'dustSheet', G1, 0, RZ, 1, 1, 1); }
  for (const [dx, dz] of [[-0.85, -1.4], [0.85, -1.4], [-0.85, 1.4], [0.85, 1.4]]) { const w = B.mesh(G.cyl, 'rubber', G1 + dx, 0.35, RZ + dz, 0.7, 0.25, 0.7); w.rotation.z = Math.PI / 2; w.updateMatrix(); }
  }
  // bay two: the shooting brake, uncovered, the dust on it like felt
  shootingBrake(B, G2, -1.15);
  B.readable('note-brake', 'A card under the wiper', 'Pencil, on the back of a garage bill:\n\n"E. — the keys are with your father and they are staying there. You are not to take it out again. Not in this weather and not on your own. — M."\n\nThe car has not moved since. The tyres have sat flat on the concrete in the same four places for fifty years.', [G2 - 0.57, 1.04, -1.875], [-1, 0], { visual: false });   // (the card itself is drawn with the wipers, on the screen)

  // the back wall: a bench, a battery on charge, shelves, a pegboard of tools
  B.furniture('wood', 36.8, -5.42, 0, 3.0, 0.9, 0.7, 'workbench');
  if (B.prop && B.prop('metal_stool', 38.72, 0.04, -5.42, 0.86, 0.7, { shadow: true })) P.addWall(38.55, 38.89, -5.59, -5.25, 0, 0.8, { kind: 'furniture', tag: 'stool' }).prop = true;   // (an iron stool pushed back at the end of it, out of the way of the bench: a real one)
  B.box('wood', 36.8, 1.55, -5.8, 2.4, 0.9, 0.04);                                                        // the pegboard
  for (let i = 0; i < 9; i++) B.box(i % 3 ? 'metalDark' : 'iron', 35.8 + i * 0.25, 1.5 + (i % 2) * 0.15, -5.76, 0.04, 0.32 + (i % 3) * 0.08, 0.02);
  // the store shelves: real steel racking where there is some (assets/models: its shelves at 0.14, 0.64, 1.14 and 1.66), else boards
  { const real = !!(B.prop && BM.hasModel && BM.hasModel('steel_shelves'));
    if (real) { B.furniture(null, 42.9, -5.5, 0, 1.14, 2.14, 0.5, 'store shelves'); B.prop('steel_shelves', 42.9, 0.04, -5.5, 1.0, 0, { shadow: true, reach: 0 }); }
    else B.furniture('metalDark', 42.9, -5.5, 0, 1.6, 1.9, 0.5, 'store shelves');
    const L = real ? [0.18, 0.68, 1.18, 1.7] : BM.shelfLevels(1.9);      // (the garage floor is a slab 4 cm up)
    for (const [x, l] of real ? [[42.6, 0], [43.18, 0], [42.62, 1], [43.2, 2], [42.7, 3]] : [[42.4, 0], [43.2, 0], [42.6, 1], [43.3, 2]])
      B.box(['rust', 'garageGreen', 'wood', 'metal'][Math.floor(x * 7 + l * 3) % 4], x, L[l] + 0.13, -5.5, 0.32, 0.26, 0.28); }
  // on the bench, a car battery on charge: the gatekeeper kept the Rover's spare topped up
  { const bat = new THREE.Group(); bat.position.set(37.9, 0.9, -5.45); B.root.add(bat);
    B.box('black', 0, 0.1, 0, 0.26, 0.2, 0.17, 0, bat); B.box('black', 0, 0.2, 0, 0.26, 0.015, 0.17, 0, bat);
    for (const dz of [-0.06, 0.06]) B.mesh(G.cyl, 'metalDark', 0.08, 0.225, dz, 0.03, 0.03, 0.03, 0, bat);
    B.box(BM.Basic(0xd8c040), 0, 0.14, 0.086, 0.18, 0.06, 0.003, 0, bat);
    bat.traverse(o => { o.userData.dynamic = true; });
    game.battery = { mesh: bat, carried: false, fitted: false };
    B.box('metalDark', 37.9, 1.42, -5.8, 0.26, 0.3, 0.14); for (const lx of [37.84, 37.96]) { const r = B.box('iron', lx, 1.21, -5.605, 0.012, 0.32, 0.012); r.rotation.x = Math.atan2(0.27, -0.18) - Math.PI; r.updateMatrix(); } // the charger on the wall and its leads
    B.interactable({
      id: 'car-battery', label: 'Take the car battery', pos: [37.9, 1.0, -5.45], n: [0, 1], approachDist: 0.85, enabled: () => !game.battery.carried && !game.battery.fitted,
      act: g => { if (g.carry) { g.ui.say('Your hands are full with the ' + g.carry + '.'); return; } g.battery.carried = true; g.carry = 'battery'; g.battery.mesh.visible = false; g.audio.clunk(0.7); g.ui.say('Heavy, and the terminals are clean. The charger\'s needle was still over on the right: it has been trickle-charging for fifty years. Get it to the car.', 6); },
    });
  }
  B.readable('note-garage', 'Logbook from the glovebox', 'Rover 3500. Last entry, 18 October 1974, in a careful round hand:\n\n"Drove E. to the station. She would not get on the train. Drove her back. Father furious. Car stays here."\n\nThe keys are still in it.', [35.7, 0.92, -5.4], [0, 1], { book: true });
  // a spare wheel leaning on the wall by the doors, the tyre still good
  { const sw = new THREE.Group(); sw.position.set(34.55, 0.36, 2.2); sw.rotation.set(0, 0, 0.18); B.root.add(sw);
    const tyre = B.mesh(G.cyl, 'rubber', 0, 0, 0, 0.7, 0.22, 0.7, 0, sw); tyre.rotation.z = Math.PI / 2; tyre.updateMatrix();
    const rim = B.mesh(G.cyl, 'chrome', 0, 0, 0, 0.42, 0.24, 0.42, 0, sw); rim.rotation.z = Math.PI / 2; rim.updateMatrix();
    sw.traverse(o => { o.userData.dynamic = true; });
    game.spare = { mesh: sw, taken: false, fitted: false };
    B.interactable({
      id: 'spare-wheel', label: 'Take the spare wheel', pos: [34.6, 0.5, 2.2], n: [1, 0], approachDist: 0.9, enabled: () => !game.spare.taken,
      act: g => { if (g.carry) { g.ui.say('Your hands are full with the ' + g.carry + '.'); return; } g.spare.taken = true; g.carry = 'spare wheel'; g.spare.mesh.visible = false; g.audio.clunk(0.5); g.ui.say('The tyre is hard and the tread is good. A Rover wheel, but a wheel. You roll it out into the rain.', 5); },
    });
  }
  // the garage lights, on the estate panel, and a switch by the doors
  for (const gx of [G1, G2]) for (const dz of [-0.6, 0.6]) B.box('white', gx, 2.84, -1.2 + dz, 0.02, 0.3, 0.02);
  B.fixture({ id: 'garage-tube', name: 'Garage tube', circuit: 'lodge', on: false, kind: 'fluorescent', style: 'tube', pos: [G1, 2.66, -1.2], colour: 0xe6f2ff, target: 1.6, range: 10, ry: Math.PI / 2, len: 1.6 });
  B.fixture({ id: 'garage-tube-2', name: 'Garage tube', circuit: 'lodge', on: false, kind: 'fluorescent', style: 'tube', pos: [G2, 2.66, -1.2], colour: 0xe6f2ff, target: 1.5, range: 10, ry: Math.PI / 2, len: 1.6 });
  B.fixture({ id: 'garage-lantern', name: 'Garage lantern', circuit: 'lodge', on: false, kind: 'incandescent', style: 'lantern', pos: [(G1 + G2) / 2, 2.5, 4.3], nz: 1, colour: 0xffb866, target: 0.9, range: 7 });
  B.fixture({ id: 'annexe-lantern', name: 'Annexe lantern', circuit: 'lodge', on: false, kind: 'incandescent', style: 'lantern', pos: [45.9, 2.3, 4.3], nz: 1, colour: 0xffb866, target: 0.8, range: 6 });
  B.fixture({ id: 'garage-side-lamp', name: 'Garage side lamp', circuit: 'lodge', on: false, kind: 'incandescent', style: 'lantern', pos: [x0 - 0.3, 2.4, -1.9], nx: -1, colour: 0xffb866, target: 0.7, range: 6 });
  // over the bench, a workshop lamp on its chain: an enamelled bell with a guard (31c: 'works')
  B.fixture({ id: 'garage-bench-lamp', name: 'Bench lamp', circuit: 'lodge', on: false, kind: 'incandescent', style: 'works', pos: [36.6, 1.92, -5.3], ceiling: 3.0, colour: 0xffd49a, target: 1.0, range: 6 });
  game.estateLights.garage.push('garage-tube', 'garage-tube-2', 'garage-bench-lamp', 'garage-lantern', 'annexe-lantern', 'garage-side-lamp');
  B.lightSwitch('garage-switch', 'Garage light', [34.17, 1.4, 3.1], [1, 0], ['garage-tube', 'garage-tube-2', 'garage-bench-lamp']);

  /* ======================= GROUND: THE GUEST ROOM ======================= */
  B.room = 'annexe room';
  B.wall('x', z1, xm, x1, Object.assign({ outSign: 1, y1: CH.up }, GUEST), [{ at: 46.8, w: 1.0, type: 'door', head: 2.1, id: 'annexe-door' }, win(49.0, 'w-annexe-s', { w: 1.0 })]);
  B.wall('x', z0, xm, x1, Object.assign({ outSign: -1, y1: CH.up }, GUEST), [win(47.6, 'w-annexe-n', { w: 1.0 })]);
  B.wall('z', x1, z0, z1, Object.assign({ outSign: 1, y1: CH.up }, GUEST), [win(0, 'w-annexe-e')]);
  B.boxE('floor', xm + 0.1, x1 - 0.15, 0, 0.04, z0 + 0.15, z1 - 0.15);
  B.boxE('plaster', xm + 0.1, x1 - 0.15, CH.g - 0.02, CH.g, z0 + 0.15, -2.0);
  B.boxE('plaster', 45.3, x1 - 0.15, CH.g - 0.02, CH.g, -2.0, z1 - 0.15);
  game.annexeDoor = B.hingedDoor({ id: 'annexe-door', axis: 'x', at: 46.8, c: z1, w: 1.0, h: 2.1, hinge: 'low', swing: -1, style: 'ledged', mat: 'shutter', dur: 1.3, sound: 'creak', label: 'the annexe door', wallT: 0.3 });
  // the stair: a straight flight up beside the garage wall, from the front door end
  const SX0 = 44.12, SX1 = 45.22, SZ0 = -2.0, SZ1 = 3.0;
  P.ramp(SX0, SX1, SZ0, SZ1, 'z', CH.up, 0, 0, 'annexe stair');
  for (let i = 0; i < 16; i++) { const zz = SZ1 - (i + 0.5) * (SZ1 - SZ0) / 16, top = CH.up * (i + 1) / 16, d = (SZ1 - SZ0) / 32;
    B.boxE('darkWood', SX0, SX1, Math.max(0, top - 0.2), top, zz - d, zz + d); }
  B.solid('panel', 45.22, 45.32, 0, CH.g, SZ0, 1.0, { kind: 'wall' });                                  // the stair's side, panelled
  P.addWall(45.22, 45.32, 1.0, 2.5, 0, 1.0, { kind: 'rail' });
  B.boxE('darkWood', 45.22, 45.32, 0.95, 1.02, 1.0, 2.5); B.mesh(G.post, 'darkWood', 45.27, 0.55, 2.45, 0.1, 1.1, 0.1);
  for (let zz = 1.15; zz < 2.4; zz += 0.3) B.mesh(G.post, 'darkWood', 45.27, 0.48, zz, 0.035, 0.95, 0.035);
  // a guest bedroom
  B.furniture('fabricCream', 49.3, -4.8, 0, 1.0, 0.65, 2.0, 'bed');
  B.furniture('wood', 48.35, -5.5, 0, 0.45, 0.6, 0.45, 'bedside table');
  B.furniture('darkWood', 46.4, -5.5, 0, 1.2, 2.0, 0.6, 'wardrobe');
  B.furniture('fabricGreen', 48.6, 1.6, 0, 0.8, 0.85, 0.8, 'armchair');
  B.box('fabricRed', 47.6, 0.045, -0.8, 2.2, 0.01, 1.6);                                                  // a rag rug
  B.fixture({ id: 'annexe-room-light', name: 'Annexe room light', circuit: 'lodge', on: false, kind: 'incandescent', style: 'pendant', pos: [47.6, 2.55, -0.6], ceiling: CH.g, colour: 0xffc27a, target: 1.0, range: 7 });
  B.fixture({ id: 'annexe-stair-light', name: 'Annexe stair light', circuit: 'lodge', on: false, kind: 'incandescent', style: 'pendant', pos: [45.4, 2.6, -4.0], ceiling: CH.g, colour: 0xffc27a, target: 0.7, range: 6 });
  B.lightSwitch('sw-annexe-room', 'Annexe room light', [47.65, 1.4, z1 - 0.17], [0, -1], ['annexe-room-light', 'annexe-stair-light']);

  /* ======================= UPSTAIRS: THE ANNEXE ======================= */
  B.levelName = 'annexe';
  const U = CH.up, UH = CH.top - CH.up;
  B.floor('boards', x0 + 0.15, x1 - 0.15, z0 + 0.15, z1 - 0.15, U, 0.2, [[SX0 - 0.02, SX1, SZ0, SZ1]]);
  // the outer walls, upstairs
  B.room = 'annexe flat';
  B.wall('x', z1, x0, x1, Object.assign({ outSign: 1, y0: U, y1: CH.top }, GUEST), [win(36.5, 'w-flat-s1'), win(41.5, 'w-flat-s2'), win(47.0, 'w-bedroom-s', { w: 1.0 })]);
  B.wall('x', z0, x0, x1, Object.assign({ outSign: -1, y0: U, y1: CH.top }, GUEST), [win(39.5, 'w-flat-n')]);
  B.wall('z', x0, z0, z1, Object.assign({ outSign: -1, y0: U, y1: CH.top }, GUEST), [win(1.6, 'w-flat-w')]);
  B.wall('z', x1, z0, z1, Object.assign({ outSign: 1, y0: U, y1: CH.top }, GUEST), [win(1.0, 'w-bedroom-e', { w: 1.0 }), win(-4.0, 'w-bath-e', { w: 0.7, sill: 1.3, head: 2.3 })]);
  // the walls inside
  B.wall('z', xm, z0 + 0.15, z1 - 0.15, { t: 0.2, mat: 'wallpaper', y0: U, y1: CH.top }, [{ at: -4, w: 0.9, type: 'door', head: 2.1, id: 'd-annexe-sitting' }]);
  B.wall('z', 45.27, SZ0, z1 - 0.15, { t: 0.1, mat: 'wallpaperBlue', y0: U, y1: CH.top });
  B.wall('x', SZ0, 45.22, x1 - 0.15, { t: 0.2, mat: 'wallpaperBlue', y0: U, y1: CH.top }, [{ at: 46.2, w: 0.9, type: 'door', head: 2.1, id: 'd-annexe-bedroom' }]);
  B.wall('z', 47.0, z0 + 0.15, SZ0, { t: 0.2, mat: 'tile', y0: U, y1: CH.top }, [{ at: -4.0, w: 0.8, type: 'door', head: 2.1, id: 'd-annexe-bath' }]);
  B.boxE('plaster', x0 + 0.15, x1 - 0.15, CH.top - 0.02, CH.top, z0 + 0.15, z1 - 0.15);                  // the ceilings
  P.rect(x0 - 0.3, x1 + 0.3, z0 - 0.3, z1 + 0.3, CH.top + 0.2, CH.top, 'coach-house-roof');

  // the sitting room over the garage: a sofa and chairs round a rug, a table by the back window, a kitchen corner
  B.box('carpet', 39.2, U + 0.01, 0.6, 4.4, 0.01, 3.0); BM.layRug(B, 39.2, 0.6, 4.4, 3.0, U + 0.0175, 'blue');
  B.furniture('fabricGreen', 39.2, 2.6, U, 2.4, 0.9, 0.9, 'sofa');
  B.furniture('fabricCream', 36.3, 0.3, U, 0.85, 0.9, 0.85, 'armchair');
  B.furniture('fabricCream', 42.2, 0.3, U, 0.85, 0.9, 0.85, 'armchair');
  B.furniture('darkWood', 39.2, 0.4, U, 1.1, 0.45, 0.6, 'side table');
  B.furniture('wood', 38.4, -4.3, U, 1.6, 0.76, 0.9, 'dining table');
  B.furniture('wood', 37.25, -4.3, U, 0.45, 0.9, 0.45, 'kitchen chair');
  B.furniture('wood', 39.55, -4.3, U, 0.45, 0.9, 0.45, 'kitchen chair');
  B.furniture('wood', 34.45, -2.4, U, 0.5, 2.0, 2.0, 'dresser');
  B.furniture('darkWood', 43.6, 1.6, U, 0.4, 1.9, 1.4, 'bookcase');
  // a portable television on a little table in the corner, turned to the sofa: real ones (32-models)
  if (B.prop && B.prop('small_wooden_table_01', 34.72, U, -0.62, 0.85, 0.953, { shadow: true, reach: 0 })) {
    B.prop('old_tv', 34.72, U + 0.46, -0.62, 1, 0.953, { reach: 20 });
    P.addWall(34.3, 35.12, -0.98, -0.26, U, U + 0.87, { kind: 'furniture', tag: 'television' }).prop = true;
  }
  B.readable('annexe-guestbook', "The visitors' book", 'A fat book bound in green cloth. "THE COACH HOUSE — VISITORS". Fifty years of names: shooting parties, a bishop, a cousin from Kenya who stayed a whole summer.\n\nThe last entry is October 1974, and it is not a visitor\'s:\n\n"E.B. — a week. Would not sleep in the house. Would not say why. Left the light on every night." \n\nUnder it, in another hand: "Not to be let again."', [38.0, U + 0.78, -4.1], [0, 1], { book: true });
  B.fixture({ id: 'annexe-flat-1', name: 'Annexe sitting room light', circuit: 'lodge', on: false, kind: 'incandescent', style: 'pendant', pos: [39.2, CH.top - 0.5, 0.6], ceiling: CH.top, colour: 0xffc27a, target: 1.1, range: 8 });
  B.fixture({ id: 'annexe-flat-2', name: 'Annexe table light', circuit: 'lodge', on: false, kind: 'incandescent', style: 'pendant', pos: [38.4, CH.top - 0.6, -4.3], ceiling: CH.top, colour: 0xffc27a, target: 0.8, range: 6 });
  B.lightSwitch('sw-annexe-flat', 'Annexe flat lights', [43.86, U + 1.4, -3.1], [-1, 0], ['annexe-flat-1', 'annexe-flat-2']);
  // the landing at the stair head
  B.room = 'annexe landing';
  B.fixture({ id: 'annexe-landing', name: 'Annexe landing light', circuit: 'lodge', on: false, kind: 'incandescent', style: 'pendant', pos: [45.5, CH.top - 0.45, -4.0], ceiling: CH.top, colour: 0xffc27a, target: 0.7, range: 5 });
  B.lightSwitch('sw-annexe-landing', 'Annexe landing light', [46.88, U + 1.4, -2.7], [-1, 0], ['annexe-landing']);
  // the bedroom
  B.room = 'annexe bedroom';
  B.furniture('fabricRed', 48.4, -0.85, U, 1.6, 0.7, 2.0, 'bed');
  B.furniture('wood', 49.55, -1.55, U, 0.45, 0.6, 0.45, 'bedside table');
  B.furniture('darkWood', 45.72, 0.2, U, 0.6, 2.0, 1.4, 'wardrobe');
  B.furniture('darkWood', 48.4, 3.55, U, 1.1, 0.85, 0.55, 'chest of drawers');
  B.fixture({ id: 'annexe-bedroom', name: 'Annexe bedroom light', circuit: 'lodge', on: false, kind: 'incandescent', style: 'pendant', pos: [47.6, CH.top - 0.5, 0.8], ceiling: CH.top, colour: 0xffc27a, target: 0.9, range: 6 });
  B.lightSwitch('sw-annexe-bedroom', 'Annexe bedroom light', [47.0, U + 1.4, SZ0 + 0.13], [0, 1], ['annexe-bedroom']);
  // the bathroom
  B.room = 'annexe bath';
  B.furniture('porcelain', 48.6, -5.45, U, 1.7, 0.6, 0.75, 'bath');
  B.furniture('porcelain', 49.55, -3.0, U, 0.5, 0.85, 0.6, 'basin');
  B.fixture({ id: 'annexe-bath', name: 'Annexe bathroom light', circuit: 'lodge', on: false, kind: 'incandescent', style: 'pendant', pos: [48.4, CH.top - 0.4, -4.0], ceiling: CH.top, colour: 0xfff0d8, target: 0.8, range: 5 });
  B.lightSwitch('sw-annexe-bath', 'Annexe bathroom light', [46.88, U + 1.4, -4.9], [-1, 0], ['annexe-bath']);

  /* ======================= THE ROOF ======================= */
  B.levelName = 'ground'; B.room = 'grounds';
  const midZ = (z0 + z1) / 2, half = (z1 - z0) / 2 + 0.45, rise = CH.ridge - CH.top, ang = Math.atan2(rise, half - 0.45);
  for (const s of [-1, 1]) {
    const r = B.box('roof', (x0 + x1) / 2, CH.top + rise / 2 + 0.05, midZ + s * half / 2, x1 - x0 + 0.8, 0.18, half / Math.cos(ang) + 0.1);
    r.rotation.x = s * ang; r.updateMatrix();
  }
  B.box('slate', (x0 + x1) / 2, CH.ridge + 0.05, midZ, x1 - x0 + 0.85, 0.16, 0.3);
  for (const x of [x0, x1]) B.mesh(G.wedge, 'brick', x, CH.top, midZ, 0.3, rise, z1 - z0 + 0.3);
  B.box('brick', 48.2, CH.ridge + 0.4, -3.4, 0.8, 1.6, 0.7);                                             // a chimney stack
  B.box('gothicTrim', 48.2, CH.ridge + 1.2, -3.4, 0.95, 0.12, 0.85);
  B.boxE('gothicTrim', x0 - 0.05, x1 + 0.05, U - 0.12, U + 0.04, z1 + 0.15, z1 + 0.25);                 // a string course between the storeys
};

/* the doors: up, or down on their springs */
BM.updateCoachHouse = function (game, dt) {
  const A = game.audio;
  for (const gd of game.garageDoors || []) {
    if (gd.moving) {
      gd.t += (gd.open ? 1 : -1) * dt / (gd.open ? 1.6 : 1.1);
      if (gd.t >= 1 || gd.t <= 0) { gd.t = Math.max(0, Math.min(1, gd.t)); gd.moving = false; if (!gd.open && A.gateBang) A.gateBang(0.35); }
      gd.wall.enabled = gd.t < 0.85;
    }
    const e = gd.t * gd.t * (3 - 2 * gd.t); gd.pivot.rotation.x = e * Math.PI / 2; gd.pivot.position.z = gd.z + 0.02 - e * 0.9;
  }
};
})();
