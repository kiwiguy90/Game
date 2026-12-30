/* ==========================================================================
   BLACKTHORN MANOR — 4. THE GROUNDS
   The lane, the gates and lodge, the limestone carriage drive, the maze,
   fountain, sunken pool, pond, cemetery, garage and shed.
   Coordinates: x east, z south (towards the lane), y up. House front z=12.
   ========================================================================== */
(function () {
'use strict';
const BM = window.BM;
const G = BM.G;

BM.buildGrounds = function (B, game) {
  const P = B.phys, grid = B.grid;
  B.zone = 'exterior'; B.levelName = 'ground'; B.room = 'grounds';

  /* ---- ground ---- */
  B.floor('grass', -64, 64, -54, 100, 0, 0.5, [[-18, 18, -12, 12], [-46, -19, 53, 71], [-13.4, -10.6, -16.8, -12], [-50.5, -45.5, -46.5, -38.8]]);
  // the lane's verges (the road itself, out into the forest, is laid in 49-road)
  B.boxE('grass', -64, 64, 0, 0.02, 89.5, 100.6, null);   // (the lane's verges are grass)
  // limestone carriage drive, turning circle ring and paths (visual overlays)
  B.boxE('limestone', -3, 3, 0, 0.03, 33, 89.5);
  // the turning circle: one smooth ring of limestone, kerbed round the lawn in its middle
  B.mesh(BM.statuaryGeo('circleRoad', () => new THREE.RingGeometry(4.75, 8.75, 72, 1).rotateX(-Math.PI / 2)), 'limestone', 0, 0.03, 24, 1, 1, 1);
  B.mesh(BM.statuaryGeo('circleKerb', () => new THREE.LatheGeometry([new THREE.Vector2(4.6, 0), new THREE.Vector2(4.78, 0), new THREE.Vector2(4.8, 0.09), new THREE.Vector2(4.62, 0.11), new THREE.Vector2(4.6, 0)], 72)), 'stone', 0, 0, 24, 1, 1, 1);
  B.boxE('limestone', -6, 6, 0, 0.03, 12, 16.5); // forecourt
  const gravelPath = (pts, w) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
      B.boxE('gravel', Math.min(ax, bx) - (az === bz ? 0 : w / 2), Math.max(ax, bx) + (az === bz ? 0 : w / 2), 0, 0.025,
        Math.min(az, bz) - (ax === bx ? 0 : w / 2), Math.max(az, bz) + (ax === bx ? 0 : w / 2));
    }
  };
  const PATHS = [
    { id: 'drive', pts: [[0, 86.8], [0, 33]], w: 6, y: 0 },
    { id: 'gateway', pts: [[0, 92], [0, 86.8]], w: 3.4, y: 0 },   // (between the gate piers: the way in is narrower than the drive)
    { id: 'forecourt', pts: [[0, 15.2], [0, 16.4]], w: 6, y: 0 },
    { id: 'turning-circle', ring: { cx: 0, cz: 24, r: 6.75 }, w: 4, y: 0 },
    { id: 'maze-walk', pts: [[-9, 24], [-20, 24], [-20, 38.5], [-39.3, 38.5]], w: 2, y: 0 },
    { id: 'cemetery-walk', pts: [[9, 24], [24, 24], [24, 37], [29.6, 37]], w: 2, y: 0 },
    { id: 'tennis-walk', pts: [[-4.5, -30.3], [-4.5, -34.4]], w: 1.6, y: 0 },
    { id: 'mausoleum-walk', pts: [[30, 19.5], [31.6, 19.5]], w: 1.8, y: 0 },
    { id: 'chapel-walk', pts: [[24, 37], [24, 46.2], [50.6, 46.2], [50.6, 34], [52.4, 34]], w: 1.8, y: 0 },
    { id: 'garage-walk', pts: [[24, 24], [30, 24], [30, 7.0], [34.4, 7.0]], w: 2, y: 0 },
    { id: 'shed-walk', pts: [[-20, 24], [-29.5, 24], [-29.5, 2.7]], w: 2, y: 0 },
    { id: 'house-walk', pts: [[-26, 24], [-26, -31.45], [26, -31.45], [26, 24]], w: 1.8, y: 0 },   // right round the house and its walled garden
    { id: 'garage-side-walk', pts: [[26, -3], [32.7, -3]], w: 1.6, y: 0 },
    { id: 'glasshouse-walk', pts: [[-26, -24], [-37.6, -24]], w: 1.8, y: 0 },
    { id: 'stables-walk', pts: [[-26, 8], [-40, 8]], w: 2, y: 0 },
    { id: 'lake-walk', pts: [[26, -33], [38.4, -33]], w: 1.8, y: 0 },
    { id: 'jetty', pts: [[38.7, -33], [47.0, -33]], w: 1.6, y: 0.35 },
    { id: 'boathouse-walk', pts: [[26, -11], [49, -11], [49, -13.5]], w: 1.8, y: 0 },
    { id: 'folly-walk', pts: [[16, 62], [16, 53.6], [53.2, 53.6], [53.2, 70.2]], w: 1.6, y: 0 },
    { id: 'icehouse-walk', pts: [[-26, -31.45], [-48, -31.45], [-48, -37.4]], w: 1.8, y: 0 },
    { id: 'pond-walk', pts: [[3.1, 62], [27, 62]], w: 2, y: 0 },
    { id: 'pool-walk', pts: [[-3.1, 62], [-18.8, 62]], w: 2, y: 0 },
    { id: 'lane', pts: [[-60, 94], [60, 94]], w: 4.2, y: 0 }, // your car is parked on the far verge
  ];
  for (const p of PATHS) { if (p.pts && p.id !== 'drive' && p.id !== 'gateway' && p.id !== 'lane' && p.id !== 'forecourt' && p.id !== 'jetty') gravelPath(p.pts, p.w); B.paths.push(p); }

  /* ---- boundary ---- */
  const wallH = 2.4;
  B.solid('stone', -64.4, -64, 0, wallH, -54, 88.2);
  B.solid('stone', 64, 64.4, 0, wallH, -54, 88.2);
  B.solid('stone', -64, 64, 0, wallH, -54.4, -54);
  // the lane runs on for miles through the forest; you are not walking back
  P.addWall(-64, 64, 100.6, 101.2, 0, 4, { kind: 'hedge', tag: 'forest' });
  for (const x of [-64.6, 64]) P.addWall(x, x + 0.6, 88.2, 100.6, 0, 4, { kind: 'hedge', tag: 'the road on' });
  B.solid('stone', -64, -14, 0, wallH, 87.8, 88.2);             // estate wall
  B.solid('stone', -6, -5.4, 0, wallH, 87.8, 88.2);              // (between the lodge and the west end of the gate screen)
  B.solid('stone', 6.6, 64, 0, wallH, 87.8, 88.2);               // (the side gate for people on foot stands in the gap before it; built in 49r)
  // a coping of dressed stone along the top of the wall on the lane, and a pier every so often to break its length
  for (const [a, b] of [[-64.4, -14], [-6, -5.4], [6.9, 64.4]]) B.boxE('gothicTrim', a, b, wallH, wallH + 0.09, 87.72, 88.28);
  for (const x of [-56, -46, -36, -26, -18, 14, 22, 32, 42, 52, 60]) {
    B.boxE('stone', x - 0.35, x + 0.35, 0, wallH + 0.09, 88.2, 88.36);
    B.boxE('gothicTrim', x - 0.41, x + 0.41, wallH + 0.09, wallH + 0.2, 87.7, 88.42);
  }

  /* ---- the entrance: an ashlar pier either side, a screen of railings on a low wall out to a smaller pier, and the gates ----
     Set out the way such gateways are (Historic England's list entries for country-house gates and lodges): square piers
     with a moulded plinth, sunk panels and a stepped cap; wrought-iron leaves rising to the middle; railings on a dwarf wall
     either side. The opening is a carriage's width, twelve feet, not the full breadth of the drive. */
  const GATE = BM.GATEWAY = { half: 1.78, pier: 2.34, cap: 3.76, lantern: 1.05, open: 1.5 };   // (half the opening; where the piers stand; the top of a pier; the lanterns' size; how far the leaves swing)
  GATE.lampY = GATE.cap + 0.395 * GATE.lantern;
  for (const sx of [-1, 1]) {
    const px = sx * GATE.pier;
    B.solid('gothicStone', px - 0.5, px + 0.5, 0, 3.2, 87.5, 88.5);
    B.boxE('gothicTrim', px - 0.6, px + 0.6, 0, 0.28, 87.4, 88.6);                    // the plinth, in two steps
    B.boxE('gothicTrim', px - 0.55, px + 0.55, 0.28, 0.42, 87.45, 88.55);
    for (const ax of [-1, 1]) for (const az of [-1, 1]) B.box('gothicTrim', px + ax * 0.46, 1.78, 88 + az * 0.46, 0.16, 2.36, 0.16);   // the margins round a sunk panel on each face
    B.boxE('gothicTrim', px - 0.54, px + 0.54, 0.42, 0.6, 87.46, 88.54);
    B.boxE('gothicTrim', px - 0.54, px + 0.54, 2.96, 3.2, 87.46, 88.54);
    B.boxE('gothicTrim', px - 0.56, px + 0.56, 3.2, 3.3, 87.44, 88.56);               // the cap: a neck, a cornice, a weathered top
    B.boxE('gothicTrim', px - 0.66, px + 0.66, 3.3, 3.44, 87.34, 88.66);
    B.boxE('gothicTrim', px - 0.6, px + 0.6, 3.44, 3.5, 87.4, 88.6);
    B.mesh(G.pyramid, 'gothicTrim', px, 3.61, 88, 1.7, 0.22, 1.7);
    B.boxE('gothicTrim', px - 0.17, px + 0.17, 3.62, GATE.cap, 87.83, 88.17);         // the lantern's seat
    for (const y of [0.55, 2.7]) B.box('iron', sx * (GATE.half + 0.01), y, 88, 0.07, 0.09, 0.07);   // the hinge pins
  }
  // the house's name, cut in a slate let into the west pier
  B.box('slate', -GATE.pier, 1.72, 88.508, 0.66, 0.4, 0.016);
  B.mesh(G.plane, BM.labelMat('BLACKTHORN\nMANOR', { w: 256, h: 150, size: 40, bg: '#2c3036', fg: '#c9c2a8' }), -GATE.pier, 1.72, 88.518, 0.6, 0.35, 1);
  // the smaller pier at the west end of the screen, to match the side gate's at the east end (49r)
  B.solid('stone', -5.4, -5.1, 0, 2.6, 87.75, 88.25, { kind: 'wall' });
  B.box('gothicTrim', -5.25, 2.66, 88, 0.4, 0.12, 0.6); B.mesh(G.pyramid, 'stone', -5.25, 2.86, 88, 0.3, 0.3, 0.3);
  // the screens: a low wall with a dressed coping, and spear-headed railings standing on it
  for (const [a, b] of [[-5.1, -GATE.pier - 0.5], [GATE.pier + 0.5, 5.1]]) {
    B.solid('stone', a, b, 0, 0.7, 87.78, 88.22);
    B.boxE('gothicTrim', a, b, 0.7, 0.79, 87.72, 88.28);
    P.addWall(a, b, 87.9, 88.1, 0.7, 2.6, { kind: 'gate', occludes: false });
    const n = Math.round((b - a) / 0.14), step = (b - a) / n;
    for (let i = 0; i < n; i++) {
      const x = a + step * (i + 0.5);
      B.mesh(G.post, 'iron', x, 1.57, 88, 0.028, 1.56, 0.028);
      B.mesh(G.cone, 'iron', x, 2.42, 88, 0.06, 0.14, 0.06);
    }
    for (const y of [0.94, 2.22]) B.boxE('iron', a, b, y - 0.02, y + 0.02, 87.98, 88.02);
  }
  // the gates: two wrought-iron leaves hinged on the piers. The leaf is a real one (assets/models: iron_gate_leaf), scanned
  // hanging from its left edge and rising to its right: as it comes for the west leaf, turned over for the east
  const gateWall = P.addWall(-GATE.half, GATE.half, 87.85, 88.15, 0, 3.2, { kind: 'gate', occludes: false });
  const gates = [];
  GATE.len = GATE.half - 0.016;
  for (const sx of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(sx * GATE.half, 0, 88); B.root.add(pivot);
    pivot.userData.dynamic = true;
    if (BM.hasModel('iron_gate_leaf')) {
      const [w] = BM.modelSize('iron_gate_leaf'), k = GATE.len / w;
      const m = B.mesh(BM.modelGeo('iron_gate_leaf'), BM.modelMat('iron_gate_leaf'), -sx * GATE.len / 2, 0.04, 0, -sx * k, k, k, 0, pivot);
      m.userData.model = 'iron_gate_leaf';
    } else {
      for (let i = 0; i < 8; i++) B.mesh(G.post, 'iron', -sx * (0.08 + i * 0.23), 1.45 + i * 0.03, 0, 0.04, 2.9 + i * 0.06, 0.04, 0, pivot);
      B.box('iron', -sx * GATE.len / 2, 0.25, 0, GATE.len, 0.07, 0.05, 0, pivot);
      B.box('iron', -sx * GATE.len / 2, 2.4, 0, GATE.len, 0.07, 0.05, 0, pivot);
    }
    pivot.traverse(o => { o.userData.dynamic = true; });
    gates.push(pivot);
  }
  B.boxE('gothicTrim', -0.14, 0.14, 0, 0.035, 87.86, 88.14);                          // the stop the leaves shut against, let into the drive
  B.box('iron', 0, 0.04, 88, 0.07, 0.02, 0.07);
  game.gates = { wall: gateWall, leaves: gates, open: false, t: 0, closing: false, lockedIn: false, escaping: false };
  B.interactable({
    id: 'gates', label: () => game.gates.open ? '' : game.gates.lockedIn ? 'Gates: shut and bolted' : 'Gates: locked', pos: [0, 1.4, 88.2], n: [0, 1], kind: 'door',
    enabled: () => !game.gates.open,
    act: g => { g.ui.say(g.gates.lockedIn ? 'Shut, and bolted on the far side. You are not going out this way. Not yet.' : 'The gates are locked. A release is worked from the lodge.'); g.audio.rattle(); },
  });
  // the closing contact let into the drive: a worn brass strip, and the cable duct to the gate post
  B.room = 'drive';
  B.box('brass', 0, 0.035, 85.0, 6.0, 0.012, 0.12);
  B.box('metalDark', 2.62, 0.03, 86.25, 0.06, 0.01, 2.5);
  B.room = 'grounds';

  /* ---- the lane's street lights (council supply; one is faulty) ---- */
  B.room = 'lane';
  // old sodium lanterns on arms from the timber power poles (the poles are built in 49-road)
  const LANE = BM.LANE = { poleZ: 99.6, armZ: 97.1, lampY: 6.4, span: 16, from: -168, to: 168 };
  const street = [[-24, LANE.armZ, false], [8, LANE.armZ, false], [40, LANE.armZ, true]];
  LANE.lampXs = street.map(s => s[0]);
  for (const [x, z, faulty] of street) {
    B.fixture({
      id: 'street' + x, name: 'Street light', circuit: 'street', on: false, kind: 'sodium', style: 'cobra', pos: [x, LANE.lampY, z],
      colour: 0xffa04a, target: 2.4, range: 16, spot: true, dir: [0, -1, -0.2], flicker: faulty ? 0.7 : 0, blink: faulty ? 0.35 : 0,
      lightType: faulty ? 'flicker' : 'steady',
    });
  }

  /* ---- the gatekeeper's lodge (door on the lane) ---- */
  B.room = 'lodge';
  const L = { x0: -14, x1: -6, z0: 80, z1: 88, h: 3.2 };
  B.wall('x', 88, L.x0, L.x1, { t: 0.4, mat: 'plaster', matOut: 'brick', outSign: 1, y1: L.h }, [
    { at: -10, w: 1.2, type: 'door', id: 'lodge-door' }, { at: -12.4, w: 1.0, type: 'window', id: 'lodge-window-s', sill: 1.0, head: 2.3 }]);
  B.wall('x', 80, L.x0, L.x1, { t: 0.4, mat: 'plaster', matOut: 'brick', outSign: -1, y1: L.h }, [
    { at: -10, w: 1.2, type: 'window', id: 'lodge-window-n', sill: 1.0, head: 2.3 }]);
  B.wall('z', L.x0, L.z0, L.z1, { t: 0.4, mat: 'plaster', matOut: 'brick', outSign: -1, y1: L.h }, [{ at: 83.05, w: 0.9, type: 'door', head: 2.1, id: 'lodge-back' }]);
  B.wall('z', L.x1, L.z0, L.z1, { t: 0.4, mat: 'plaster', matOut: 'brick', outSign: 1, y1: L.h });
  B.boxE('flag', L.x0 + 0.2, L.x1 - 0.2, 0, 0.04, L.z0 + 0.2, L.z1 - 0.2);                        // stone flags underfoot
  // the lodge door: a plain four-panel door, hinged on the left, opening into the room
  game.lodgeDoor = B.hingedDoor({ id: 'lodge-door', axis: 'x', at: -10, c: 88, w: 1.2, h: 2.1, hinge: 'low', swing: -1, style: 'ledged', mat: 'shutter', dur: 1.4, sound: 'creak', label: 'the lodge door', wallT: 0.4 });
  P.rect(L.x0 - 0.4, L.x1 + 0.4, L.z0 - 0.4, L.z1 + 0.4, L.h + 0.2, L.h, 'lodge-roof');
  B.boxE('plaster', L.x0, L.x1, L.h, L.h + 0.2, L.z0, L.z1);
  // the roof, the gables, the chimney, the porch and the stone dressings: 40b-lodge
  const lodgeOut = BM.lodgeOutside(B, game, L);
  B.furniture('darkWood', -8.0, 82.0, 0, 1.6, 0.78, 0.8, 'lodge desk');
  B.furniture('wood', -7.0, 86.6, 0, 0.6, 0.45, 0.6, 'lodge stool');
  const lodgeLamp = B.fixture({ id: 'lodge-lamp', name: 'Lodge lamp', circuit: 'lodge', kind: 'incandescent', style: 'pendant', pos: [-10, 2.5, 84], ceiling: L.h, colour: 0xffc27a, target: 1.4, range: 8 });
  B.lightSwitch('sw-lodge', 'Lodge light', [-8.9, 1.4, 87.75], [0, -1], ['lodge-lamp']);
  { // the lantern hung in the porch: its light lies on the step and on the wall either side of the door
    const l = B.fixture({ id: 'lodge-porch', name: 'Lodge porch lantern', circuit: 'lodge', on: false, kind: 'incandescent', style: 'lantern', pos: lodgeOut.porch, colour: 0xffb060, target: 1.2, range: 7 });
    const [lx, , lz] = lodgeOut.porch;
    if (l) l.pool = [{ x: lx, z: lz + 0.1, y: 0.09, r: 1.9, gain: 0.5 },
      { wall: [0, 1], x: lx - 0.92, z: 88.262, y: 0.34, h: 2.3, r: 0.36, gain: 0.34, down: true }, { wall: [0, 1], x: lx + 0.92, z: 88.262, y: 0.34, h: 2.3, r: 0.36, gain: 0.34, down: true }];
  }
  /* ---- estate lighting, all controlled from the lodge lighting panel ---- */
  const ESTATE_GROUPS = [
    ['street', 'Street lighting (lane)'], ['gate', 'Gate lights'], ['flood', 'Floodlights (house and yard)'],
    ['drive', 'Drive lamps'], ['garden', 'Garden lights (fountain, maze)'], ['pool', 'Pool lights'],
    ['pond', 'Pond lights'], ['garage', 'Coach house lights'], ['shed', 'Shed lights'], ['cemetery', 'Cemetery and chapel lights'],
    ['glasshouse', 'Glass house lights'], ['lake', 'Lake and boathouse lights'], ['stables', 'Stable lights'], ['folly', 'Folly tower lights'],
  ];
  const estate = {}; for (const [k] of ESTATE_GROUPS) estate[k] = [];
  const estateLight = (group, o) => { const l = B.fixture(Object.assign({ circuit: 'lodge', on: false, chain: 'estate:' + group }, o)); estate[group].push(l.id); return l; };
  B.room = 'grounds';
  for (const [x] of street) estate.street.push('street' + x);
  /* The gate's own lights, set out the way a gateway is lit (see the README's sources): a lantern on each pier, a matching
     pair, about a quarter of the pier's height; a small lamp let into the ground at the foot of each pier, washing the
     stone from below, so the gateway reads from the lane without a glare in a driver's eyes; and the first trees of the
     avenue lit from their roots, to draw the eye up the drive to the house. All one warm colour. */
  const wellMat = () => { const m = new THREE.MeshBasicMaterial({ color: 0x15110c }); m.userData.unique = true; return m; };
  const uplight = (group, o, tilt) => {
    const l = estateLight(group, Object.assign({ kind: 'led', style: 'none', noFail: true, colour: 0xffc890, corona: 0.16 }, o));
    const [x, y, z] = o.pos;
    if (tilt) {   // a spike lamp in the grass, its head turned up at a tree
      B.mesh(G.post, 'metalDark', x, y / 2, z, 0.03, y, 0.03);
      const h = B.mesh(G.cyl, 'metalDark', x, y, z, 0.13, 0.16, 0.13); h.rotation.set(tilt[1] * 0.5, 0, -tilt[0] * 0.5); h.updateMatrix();
      l.bulb = B.mesh(G.lowSphere, wellMat(), x + tilt[0] * 0.035, y + 0.075, z + tilt[1] * 0.035, 0.11, 0.05, 0.11);
    } else {      // a well light: a bronze ring flush with the ground, the lens in it
      B.mesh(G.cyl, 'brass', x, 0.045, z, 0.24, 0.03, 0.24);
      l.bulb = B.mesh(G.cyl, wellMat(), x, 0.052, z, 0.17, 0.022, 0.17);
    }
    l.bulb.userData.dynamic = true;
    return l;
  };
  for (const sx of [-1, 1]) {
    const px = sx * GATE.pier;
    const top = estateLight('gate', { id: 'gate-lantern' + sx, name: 'Gate lantern', kind: 'incandescent', style: 'pier', size: GATE.lantern, pos: [px, GATE.lampY, 88], colour: 0xffb866, target: 1.25, range: 10 });
    top.pool = [{ x: px + sx * 0.4, z: 90.6, y: 0.06, r: 3.6, gain: 0.34 }, { x: px + sx * 0.4, z: 85.5, y: 0.06, r: 3.6, gain: 0.34 }];
    for (const sz of [-1, 1]) {
      const z = 88 + sz * 1.0, wz = 88 + sz * 0.56;
      const l = uplight('gate', { id: 'gate-up' + (sx < 0 ? 'w' : 'e') + (sz < 0 ? 'n' : 's'), name: 'Gate pier uplight', pos: [px, 0.12, z], target: 0.7, range: 4.5 });
      l.pool = [{ wall: [0, sz], x: px, z: wz, y: 0.42, h: 3.0, r: 0.56, gain: 0.5 }, { x: px, z, y: 0.05, r: 0.9, gain: 0.26 }];
    }
    // …and one at the outer pier of each screen, on the lane side
    const ox = sx * 5.25, o = uplight('gate', { id: 'gate-up-outer' + (sx < 0 ? 'w' : 'e'), name: 'Gate screen uplight', pos: [ox, 0.12, 88.75], target: 0.55, range: 4 });
    o.pool = [{ wall: [0, 1], x: ox, z: 88.27, y: 0.1, h: 2.5, r: 0.3, gain: 0.45 }, { wall: [0, 1], x: sx * 4.0, z: 88.24, y: 0.05, h: 0.7, r: 1.2, gain: 0.3 }];
  }
  estate.gate.push('lodge-porch');
  for (const [tx, tz] of [[6.5, 80], [-6.5, 72], [6.5, 72]]) {
    const dx = tx > 0 ? -1 : 1, l = uplight('drive', { id: 'avenue-up' + (tx > 0 ? 'e' : 'w') + tz, name: 'Avenue tree uplight', pos: [tx + dx * 0.75, 0.22, tz + 0.2], target: 1.15, range: 9, corona: 0.1 }, [-dx, 0]);
    l.pool = [{ x: tx + dx * 0.3, z: tz + 0.1, y: 0.05, r: 1.3, gain: 0.3 }];
  }
  for (const x of [-14, -7.5, 7.5, 14]) {
    estateLight('flood', { id: 'flood' + x, name: 'Floodlight', kind: 'incandescent', style: 'flood', pos: [x, 0.35, 14.2], colour: 0xe8eeff, target: 2.6, range: 18, spot: true, dir: [0, 0.75, -0.66] });
  }
  for (const [x, px] of [[27, 34.9], [33, 43.1]]) estateLight('flood', { id: 'yard-flood' + x, name: 'Yard floodlight', kind: 'incandescent', style: 'bulkhead', pos: [px, 2.9, 4.25], nz: 1, colour: 0xe8eeff, target: 2.2, range: 16, spot: true, dir: [0, -0.6, 0.8] });
  // (the last pair stood at the gates themselves, hard by the piers and their lanterns; they stand four metres in now. Each keeps its name)
  for (const [z, tag] of [[39, 39], [56, 56], [68, 68], [84, 87]]) for (const sx of [-1, 1]) {
    estateLight('drive', { id: 'drive-lamp' + sx * tag, name: 'Drive lamp', kind: 'incandescent', style: 'street', pos: [sx * 4.6, 3.2, z], colour: 0xffc070, target: 1.3, range: 10 });
    P.addWall(sx * 4.6 - 0.1, sx * 4.6 + 0.1, z - 0.1, z + 0.1, 0, 3, { kind: 'tree', occludes: false });
  }
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + i * Math.PI / 2, x = Math.sin(a) * 9.8, z = 24 + Math.cos(a) * 9.8;
    estateLight('drive', { id: 'circle-lamp' + i, name: 'Turning circle lamp', kind: 'incandescent', style: 'street', pos: [x, 3.2, z], colour: 0xffc070, target: 1.3, range: 10 });
    P.addWall(x - 0.1, x + 0.1, z - 0.1, z + 0.1, 0, 3, { kind: 'tree', occludes: false });
  }
  const bollard = (group, id, name, x, z, colour) => {
    estateLight(group, { id, name, kind: 'incandescent', style: 'bollard', pos: [x, 0.9, z], colour: colour || 0xffd08a, target: 0.9, range: 7 });
    P.addWall(x - 0.1, x + 0.1, z - 0.1, z + 0.1, 0, 0.9, { kind: 'tree', occludes: false });
  };
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; bollard('garden', 'fountain-light' + i, 'Fountain light', Math.sin(a) * 4.0, 24 + Math.cos(a) * 4.0, 0xbfe0ff); }
  bollard('garden', 'maze-light-n', 'Maze lantern', -38.2, 36.6); bollard('garden', 'maze-light-s', 'Maze lantern', -38.2, 40.4);
  bollard('pool', 'pool-light-n', 'Pool light', -18.2, 59.9, 0xffd9a8); bollard('pool', 'pool-light-s', 'Pool light', -18.2, 64.1, 0xffd9a8);   // at the head of the steps down
  bollard('pond', 'pond-light-n', 'Pond light', 26.6, 59.5); bollard('pond', 'pond-light-s', 'Pond light', 26.6, 64.5);
  bollard('cemetery', 'cemetery-light-n', 'Cemetery gate lantern', 29.4, 35.3); bollard('cemetery', 'cemetery-light-s', 'Cemetery gate lantern', 29.4, 38.7);
  bollard('cemetery', 'eleanor-light', 'Lamp by the small stone', 49.4, 38.6, 0xffe0b0);
  B.room = 'lodge';
  game.estateLights = estate;
  game.estateGroups = ESTATE_GROUPS;
  B.interactable({
    id: 'lodge-lighting', label: 'Estate lighting panel', pos: [-12.2, 1.45, 80.36], n: [0, 1],
    act: g => g.ui.openEstate(),
  });
  B.interactable({
    id: 'lodge-main', label: () => grid.lodge ? 'Lodge main switch: ON' : 'Throw the lodge main switch', pos: [-13.62, 1.6, 84.4], n: [1, 0],
    act: g => {
      if (grid.lodge) { g.ui.say('The lodge switch is on. The estate has a supply.'); return; }
      grid.setLodge(true); g.audio.lever(); g.ui.say('A heavy clunk. Somewhere up the drive, something hums. Under the window, the estate lighting panel.');
    },
  });
  /* ---- the gate control box: a steel box on the wall; open its door, then pull the lever ---- */
  {
    const bx = -6.22, by = 1.45, bz = 83.2, wallX = -6.2, front = -6.32;       // (the wall's face; the front of the box, 12 cm off it)
    // a steel box standing off the wall: a back plate, four sides, the levers inside it and the door shut across its front. (It had been
    // a block sunk in the wall with a door 1 cm in front of a black sheet, and the levers stood through the shut door.)
    B.box('metalDark', wallX - 0.006, by, bz, 0.012, 0.62, 0.42);                                   // the back plate
    B.box('black', wallX - 0.0135, by, bz, 0.003, 0.59, 0.39);                                      // (dark inside)
    for (const s of [-1, 1]) { B.box('metalDark', (wallX + front) / 2, by + s * 0.3025, bz, 0.12, 0.015, 0.42);   // top and bottom
      B.box('metalDark', (wallX + front) / 2, by, bz + s * 0.2025, 0.12, 0.59, 0.015); }                            // the two sides
    const door = new THREE.Group(); door.position.set(front, by, bz - 0.21); B.root.add(door);
    B.box('metalDark', -0.008, 0, 0.21, 0.016, 0.62, 0.42, 0, door);
    B.mesh(G.sphere, 'brass', -0.026, -0.05, 0.36, 0.025, 0.025, 0.025, 0, door);
    for (const hy of [-0.2, 0.2]) B.mesh(G.post, 'iron', -0.008, hy, 0, 0.018, 0.07, 0.018, 0, door);   // its hinges
    door.traverse(o => { o.userData.dynamic = true; });
    const mkLever = (dz, knob) => {
      const lever = new THREE.Group(); lever.position.set(wallX - 0.035, by - 0.04, bz + dz); lever.rotation.order = 'YXZ'; B.root.add(lever);
      B.mesh(G.post, 'iron', 0, 0.085, 0, 0.022, 0.17, 0.022, 0, lever); B.mesh(G.sphere, BM.M(knob), 0, 0.18, 0, 0.035, 0.035, 0.035, 0, lever);
      const hub = B.mesh(G.cyl, 'brass', 0, 0, 0, 0.06, 0.04, 0.06, 0, lever); hub.rotation.z = Math.PI / 2; hub.updateMatrix();   // (its spindle comes out of the back plate)
      lever.traverse(o => { o.userData.dynamic = true; }); return lever;
    };
    const lever = mkLever(-0.08, 'fabricRed'), sideLever = mkLever(0.09, 'garageGreen');
    game.gateBox = { door, lever, sideLever, open: false, t: 0, leverT: 0, sideT: 0 };
    B.interactable({
      id: 'gate-box', label: () => game.gateBox.open ? 'Close the gate control box' : 'Open the gate control box', pos: [front - 0.03, by - 0.05, bz + 0.15], n: [-1, 0], approachDist: 0.85,
      act: g => { g.gateBox.open = !g.gateBox.open; g.audio.latch(0.6); g.ui.say(g.gateBox.open ? 'The steel door swings open on a lever marked GATES: UP locked, DOWN released.' : 'You shut the box.', 3); },
    });
    B.interactable({
      id: 'gate-release', label: () => !game.gateBox.open ? '' : game.gates.lockedIn ? 'Pull the lever (gates bolted from the house)' : game.gates.open ? 'Push the lever up: lock the gates' : 'Pull the lever down: release the gates',
      pos: [bx - 0.06, by - 0.04, bz - 0.08], n: [-1, 0], approachDist: 0.85, enabled: () => game.gateBox.open,
      act: g => { if (!grid.lodge) { g.ui.say('The lever moves, but the gates do not. No power to the lodge.'); g.audio.click(); return; } g.gateLever(); },
    });
    B.interactable({
      id: 'side-release', label: () => !game.gateBox.open ? '' : game.sideGate && game.sideGate.locked ? 'Green lever down: release the side gate' : 'Green lever up: lock the side gate',
      pos: [bx - 0.06, by - 0.04, bz + 0.09], n: [-1, 0], approachDist: 0.85, enabled: () => game.gateBox.open,
      act: g => { if (!grid.lodge) { g.ui.say('The lever moves, but nothing clicks. No power to the lodge.'); g.audio.click(); return; } BM.sideGateLever(g); },
    });
  }
  // the gatekeeper's telephone on the wall by the door: an extension from the house, dead these fifty years
  // (between the curtain and the door frame, flat to the wall, its dial to the room: it had hung behind the curtain a finger off the wall, and its dial faced the bricks)
  B.box('cream', -10.98, 1.5, 87.75, 0.2, 0.3, 0.1); B.box('black', -11.1, 1.5, 87.71, 0.05, 0.24, 0.06); B.mesh(G.disc, 'black', -10.95, 1.55, 87.698, 0.12, 0.12, 1, Math.PI); B.box('black', -10.98, 1.2, 87.73, 0.01, 0.3, 0.01);
  B.interactable({
    id: 'lodge-phone', label: 'Pick up the telephone', pos: [-10.98, 1.5, 87.69], n: [0, -1], approachDist: 0.9,
    act: g => { g.story.phoneTried = true; g.audio.click(); g.audio.tone('sine', 400, 400, 0.0, 0.01, 0.1); g.ui.say('Dead. Not a crackle, not a dial tone. The line comes down from the house, and nobody has paid for it since 1974.', 5); },
  });
  B.readable('note-lodge', "Gatekeeper's log", [
    '14 October 1974.',
    'The doctor\'s car again after dark. Mr Blackthorn says I am not to log it. I am logging it.',
    '19 October. The solicitor from London. The big house had every light burning all night, like a liner.',
    '21 October. Told to lock up and go home and not come back. Miss Eleanor came down the drive in the rain with no coat on and asked me to open the gates. I told her they shut from the house now and there was nothing I could do. I am ashamed of that.',
    'Main switch is on the left wall. Gate release by the door: it draws the bolt, that is all it does. Mind the contact in the drive. God help whoever comes next.',
  ].join('\n\n'), [-8.4, 0.78, 82.1], [0, 1]);

  /* ---- avenue trees, box and flower beds ---- */
  B.room = 'grounds';
  // an avenue of young standards down the drive, and specimen trees about the lawns (see 44-haunted)
  const tree = (x, z, s) => BM.deadTree(B, x, z, s || 1, game);
  for (let z = 40; z <= 84; z += 8) { if (z < 78) BM.deadTree(B, -6.5, z, 1, game, 0, 'avenue'); BM.deadTree(B, 6.5, z, 1, game, 0, 'avenue'); }   // (the lodge stands where the last west one would)
  for (const [x, z, s] of [[-24, 12, 1.2], [-35, 14, 1.3], [53, 9, 1.2], [-50, 70, 1.1], [52, 52, 1.3], [-52, -20, 1.4], [40, -30, 1.2], [-26, -42, 1.3], [16, 78, 0.9], [-24, 77.5, 1.0]]) tree(x, z, s);   // (the last one stands well clear of the lodge's back window)
  // clipped box along the drive (gaps where the walks cross at z=62)
  for (let z = 34; z <= 86; z += 2) {
    if (z >= 60 && z <= 64) continue;
    // clipped box, a block every two paces
    for (const sx of [-1, 1]) { B.box('hedge', sx * 3.6, 0.34, z, 0.64, 0.68, 0.64, 0); P.addWall(sx * 3.6 - 0.3, sx * 3.6 + 0.3, z - 0.3, z + 0.3, 0, 0.6, { kind: 'hedge', occludes: false }); }
  }
  // flower beds between the trees
  for (let z = 42; z <= 82; z += 8) {
    if (z >= 58 && z <= 66) continue;
    for (const sx of [-1, 1]) {
      B.box('soil', sx * 4.8, 0.08, z + 2, 1.0, 0.16, 5.0);
      // bedding in blocks of one colour, a different one in each bed down the drive
      const kind = ['gazania_clump', 'periwinkle_clump', 'celandine_clump', 'leipoldtia'][((z - 42) / 8 + (sx > 0 ? 2 : 0)) % 4];
      B.plantBed(sx * 4.8 - 0.5, sx * 4.8 + 0.5, z - 0.5, z + 4.5, 0.15, { seed: z + sx, flowers: [kind], heart: 'didelta_s', spacing: 0.8 });   // (33-plants)
    }
  }

  /* ---- turning circle and fountain ---- */
  B.mesh(G.cyl, 'grass', 0, 0.06, 24, 9.3, 0.12, 9.3);
  B.mesh(G.cyl, 'water', 0, 0.42, 24, 5.8, 0.05, 5.8).userData.dynamic = true;
  BM.buildFountain(B, game, 0, 24);
  for (let i = 0; i < 40; i++) {
    const a = i / 40 * Math.PI * 2;
    const x = Math.sin(a) * 3.05, z = 24 + Math.cos(a) * 3.05;
    P.addWall(x - 0.28, x + 0.28, z - 0.28, z + 0.28, 0, 0.5, { kind: 'wall', occludes: false, structural: false });
  }
  game.fountain = { x: 0, z: 24 };

  /* ---- the yew maze, 7 x 7, statue at its heart ---- */
  const MZ = { x0: -60, z0: 28, n: 7, c: 3 };
  const rnd = BM.mulberry32(1961);
  const cells = []; for (let i = 0; i < 49; i++) cells.push({ n: true, s: true, e: true, w: true, v: false });
  const at = (i, j) => cells[j * 7 + i];
  const stack = [[3, 3]]; at(3, 3).v = true;
  while (stack.length) {
    const [i, j] = stack[stack.length - 1];
    const nb = [];
    if (j > 0 && !at(i, j - 1).v) nb.push([i, j - 1, 'n', 's']);
    if (j < 6 && !at(i, j + 1).v) nb.push([i, j + 1, 's', 'n']);
    if (i > 0 && !at(i - 1, j).v) nb.push([i - 1, j, 'w', 'e']);
    if (i < 6 && !at(i + 1, j).v) nb.push([i + 1, j, 'e', 'w']);
    if (!nb.length) { stack.pop(); continue; }
    const [ni, nj, d, od] = nb[Math.floor(rnd() * nb.length)];
    at(i, j)[d] = false; at(ni, nj)[od] = false; at(ni, nj).v = true; stack.push([ni, nj]);
  }
  at(6, 3).e = false; // entrance on the east, facing the walk
  const hedgeT = 0.6, hedgeH = 2.4;
  const hedge = (x0, x1, z0, z1) => B.solid('hedge', x0, x1, 0, hedgeH, z0, z1, { kind: 'hedge' });
  for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) {
    const c = at(i, j), x = MZ.x0 + i * 3, z = MZ.z0 + j * 3;
    if (c.n) hedge(x - hedgeT / 2, x + 3 + hedgeT / 2, z - hedgeT / 2, z + hedgeT / 2);
    if (c.w) hedge(x - hedgeT / 2, x + hedgeT / 2, z - hedgeT / 2, z + 3 + hedgeT / 2);
    if (j === 6 && c.s) hedge(x - hedgeT / 2, x + 3 + hedgeT / 2, z + 3 - hedgeT / 2, z + 3 + hedgeT / 2);
    if (i === 6 && c.e) hedge(x + 3 - hedgeT / 2, x + 3 + hedgeT / 2, z - hedgeT / 2, z + 3 + hedgeT / 2);
  }
  game.maze = { cells, x0: MZ.x0, z0: MZ.z0 };
  const hx = MZ.x0 + 10.5, hz = MZ.z0 + 10.5;
  P.addWall(hx - 0.35, hx + 0.35, hz - 0.35, hz + 0.35, 0, 1.0, { kind: 'furniture', tag: 'statue plinth' });
  BM.plinth(B, hx, hz, 0.7, 1.0, 'stone');
  const heart = at(3, 3), hn = !heart.s ? [0, 1] : !heart.n ? [0, -1] : !heart.e ? [1, 0] : [-1, 0];
  BM.figure(B, hx, 1.0, hz, Math.atan2(hn[0], hn[1]), { pose: 'reach', scale: 1.05 }); // Mercy, holding out her hand to whoever finds the way in
  B.readable('plaque-statue', 'Plaque on the statue', 'MERCY, WHO WAITS\n\nGiven to the house by E.B., 1971.\n\nSomeone has scratched underneath, small, with a nail: "she is the only one of them who looked at us"', [hx + hn[0] * 0.37, 0.7, hz + hn[1] * 0.37], hn, { plaque: true });

  /* (the pool garden is built in 49g) */

  /* (the pond is built in 49s) */

  /* ---- cemetery (Eleanor lies outside the fence) ---- */
  B.room = 'cemetery';
  const C = { x0: 30, x1: 46, z0: 30, z1: 44 };
  const rail = (x0, x1, z0, z1) => {
    B.solid(null, x0, x1, 0, 1.2, z0, z1, { kind: 'rail' });
    const len = Math.max(x1 - x0, z1 - z0);
    for (let s = 0; s <= len; s += 0.25) {
      const x = x1 - x0 > z1 - z0 ? x0 + s : (x0 + x1) / 2, z = x1 - x0 > z1 - z0 ? (z0 + z1) / 2 : z0 + s;
      B.mesh(G.post, 'iron', x, 0.6, z, 0.03, 1.2, 0.03);
    }
    B.boxE('iron', x0, x1, 1.12, 1.18, z0, z1);
  };
  rail(C.x0, C.x1, C.z0 - 0.05, C.z0 + 0.05);
  rail(C.x0, C.x1, C.z1 - 0.05, C.z1 + 0.05);
  rail(C.x1 - 0.05, C.x1 + 0.05, C.z0, C.z1);
  rail(C.x0 - 0.05, C.x0 + 0.05, C.z0, 36.2);
  rail(C.x0 - 0.05, C.x0 + 0.05, 37.8, C.z1);
  for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) {
    const x = 33.5 + k * 2.2, z = 32.5 + r * 4.5;
    if (z > 35.5 && z < 38.5 && x < 35) continue;
    B.solid('statue', x - 0.35, x + 0.35, 0, 1.0, z - 0.09, z + 0.09, { kind: 'furniture', tag: 'headstone' });
    B.boxE('grass', x - 0.45, x + 0.45, 0, 0.12, z + 0.1, z + 1.9);
  }
  B.readable('grave-family', 'The family stone', 'BLACKTHORN\n\nCHARLES 1911–1979\nMARGARET 1915–1983\nEDMUND 1913–1981\n\n"Their works do follow them."\n\nThere are five names carved for the family. There were six of them.', [44.738, 0.95, 35.8], [-1, 0], { plaque: true });
  B.solid('statue', 44.75, 45.3, 0, 1.6, 34.8, 36.8, { kind: 'furniture', tag: 'family stone' });
  // Eleanor's marker: outside the fence line, on the far side
  B.solid('statue', 48.6, 48.8, 0, 0.7, 36.6, 37.4, { kind: 'furniture', tag: 'eleanor marker' });
  B.readable('eleanor-marker', "A marker outside the fence", 'E.B.\n1949 – 1975\n\nShe would not sign.\n\nThe stone is small and has been set outside the railings, facing away from the family. Somebody keeps the grass round it cut short.', [48.812, 0.55, 37.0], [1, 0], { plaque: true });

  /* the garage is in the coach house (49h) */

  /* ---- garden shed (walk-in, lit) ---- */
  B.room = 'shed';
  const SH = { x0: -32, x1: -27, z0: -4, z1: 2, h: 2.6 };
  B.wall('z', SH.x0, SH.z0, SH.z1, { t: 0.15, mat: 'wood', y1: SH.h });
  B.wall('z', SH.x1, SH.z0, SH.z1, { t: 0.15, mat: 'wood', y1: SH.h });
  B.wall('x', SH.z0, SH.x0, SH.x1, { t: 0.15, mat: 'wood', y1: SH.h });
  B.wall('x', SH.z1, SH.x0, SH.x1, { t: 0.15, mat: 'wood', y1: SH.h }, [{ at: -29.5, w: 1.2, type: 'door', head: 2.1, id: 'shed-door' }]);
  B.boxE('floor', SH.x0, SH.x1, 0, 0.05, SH.z0, SH.z1);
  P.rect(SH.x0 - 0.2, SH.x1 + 0.2, SH.z0 - 0.2, SH.z1 + 0.2, SH.h + 0.12, SH.h, 'shed-roof');
  B.boxE('roof', SH.x0 - 0.2, SH.x1 + 0.2, SH.h, SH.h + 0.12, SH.z0 - 0.2, SH.z1 + 0.2);
  B.furniture('wood', -31.5, -1.0, 0, 0.8, 0.9, 3.6, 'potting bench');
  for (let i = 0; i < 5; i++) B.mesh(G.cyl, 'brick', -31.5, 1.0, -2.4 + i * 0.6, 0.22, 0.2, 0.22);
  B.fixture({ id: 'shed-bulb', name: 'Shed bulb', circuit: 'lodge', on: false, kind: 'incandescent', style: 'pendant', pos: [-29.5, 2.0, -1], ceiling: SH.h, colour: 0xffc070, target: 1.0, range: 6 });
  B.fixture({ id: 'shed-lantern', name: 'Shed lantern', circuit: 'lodge', on: false, kind: 'incandescent', style: 'lantern', pos: [-30.7, 2.0, 2.15], nz: 1, colour: 0xffb866, target: 0.8, range: 6 });
  game.estateLights.shed.push('shed-bulb', 'shed-lantern');
  B.lightSwitch('shed-switch', 'Shed light', [-28.7, 1.4, 1.9], [0, -1], ['shed-bulb']);
  B.readable('note-shed', "Gardener's list", 'Box along the drive — clip.\nYew — clip.\nPond — ducks fed, 2 handfuls.\nThe little stone outside the railings — cut round it. Miss E. asked. Told not to. Doing it anyway.\n\n— T.H., Nov 1975', [-27.082, 1.4, -2.5], [-1, 0], { plaque: true });

  return { paths: PATHS };
};
})();
