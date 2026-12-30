/* ==========================================================================
   BLACKTHORN MANOR — DISASTERS
   Things that really happen to old houses, from the panel (DISASTERS), or now
   and then by themselves if you switch random disasters on. Nothing here can
   kill you: smoke that would overcome you puts you outside on the gravel
   instead, and every disaster can be put right or switched off again.

   - House fire: it starts as a chimney fire in the drawing room. Smoke rises
     and fills each room from the ceiling down; hold C to crouch under it. Fire
     spreads room to room through open doors far faster than through shut ones
     (shut doors are what really saves houses). Fire buckets hang in the hall
     and the kitchen, extinguishers in the kitchen and on the landing: carry
     one to the fire and press E. Your phone (P) calls 999: the brigade comes.
   - Lightning hits the clock tower: half the lit bulbs blow, the bell tolls by
     itself, and a little later something in the attic is burning.
   - Gas leak: one of the old gas brackets lets go. You smell it first. Gas is
     heavier than air: it creeps low through open doors. A switch, a match or a
     lamp in a room full of it sets it off. Turn it off at the meter in the
     cellar, and open windows to clear it.
   - Burst pipes: a frozen pipe splits between the floors. Water comes through
     the ceilings; put buckets under the drips, and turn the stopcock off under
     the kitchen sink before the ceilings come down.
   - Gale: slates fly off the roof, a chimney pot comes down in the garden, and
     the big ash by the conservatory goes over through its glass roof.
   Each one turns something up for Eleanor's story: a tin under the drawing-room
   hearth, letters behind an attic beam, a card on the gas meter, a letter in
   the dining-room ceiling, something buried under the ash's roots.
   ========================================================================== */
(function () {
'use strict';
const BM = window.BM;
const G = BM.G;
BM.MAT_EXTRA = BM.MAT_EXTRA || {};
BM.MAT_EXTRA.fireRed = [0xa8231c, null, 0.35, 40];         // fire-bucket and extinguisher red

const ATTIC = ['attic', 'attic', -17.8, 17.5, -5, 5, 8.2, 11.2];
const GAS = { room: 'back sitting', x: -15.1, y: 1.95, z: 3.6 };
const METER = { x: 5.79, y: -2.0, z: -6.5 };           // on the cellar wall, under the back stairs
const STOPCOCK = { x: -9.25, y: 0.3, z: -11.2 };       // under the Belfast sink
const LEAKS = [['dining', -8.0, 5.0], ['back sitting', -9.6, -1.4], ['library', 10.8, -1.8]];
const ASH = { x: 28, z: 8, h: 10.5, fall: 1.12 };      // the ash east of the conservatory, and how far over it comes to rest
const BRIGADE = { x: 0, y: 3.0, z: 86.2 };

const STORY = {
  fire: ['A tin under the hearth', 'The heat has lifted a loose board in front of the drawing-room hearth. Under it, a flat toffee tin, scorched on top, and inside it a photograph and a folded note.\n\nThe photograph: a girl of about fourteen on the front steps, squinting into the sun. On the back, in pencil: "E., June 1974. The last day I was allowed out."\n\nThe note, in the same hand: "If the house burns I hope it burns from here. This is where they sat and decided what to do with me."'],
  attic: ['Letters behind a beam', 'The strike has split one of the attic beams and a bundle of letters has dropped out of the gap behind it, tied with hair ribbon. Every one is addressed to "The Gatekeeper, The Lodge, Blackthorn" and every one is unopened, unstamped, never sent.\n\nThe top one says only: "The bell rang on its own last night. I think the house is on my side."'],
  gas: ['A card on the meter', 'Wedged behind the gas meter, a Gas Board card, 1961: "Supply to the gas brackets disconnected at the owner\'s request. Meter left in service for the kitchen range."\n\nAcross the bottom, in a girl\'s careful handwriting: "Not disconnected. Mother had the man leave the sitting-room bracket on. She says it is so I can read at night. I know what it is for."'],
  pipes: ['A letter in the ceiling', 'Down with the wet plaster from the dining-room ceiling has come a folded sheet of exercise paper, pushed up between the joists from the room above years ago, dry until tonight.\n\n"I can hear them at dinner through the floor. They talk about me as if I am already gone. Father says the doctor will come in the spring. Mother says there is no need for a doctor. Nobody says my name."'],
  gale: ['A tin in the roots', 'The ash has torn up a great plate of earth with its roots, and caught in them is a small biscuit tin, rusted through. Inside, wrapped in oilcloth: a locket, and in the locket a curl of fair hair and a tiny photograph of the lodge.\n\nScratched inside the lid with a pin: "Buried by E.B. so that something of me stays outside the walls."'],
};

/* ------------------------------------------------------------------ build */
BM.buildDisasters = function (B, game) {
  const D = game.dis = { rooms: [], byName: {}, links: [], fire: { on: false }, gas: { on: false, level: 0 }, pipes: { on: false }, gale: { on: false }, strike: { on: false },
    random: false, randomT: 600, brigade: null, smokeT: 0, hintT: 0, sprayT: 0, charge: {}, story: {}, flames: [], debris: [] };
  const P = B.phys;
  B.zone = 'mansion';
  // rooms, as boxes; and the links between them, from the doorways
  for (const r of (BM.MANOR_ROOMS || []).concat([ATTIC])) {
    const [name, level, x0, x1, z0, z1, y0, y1] = r;
    const R = { name, level, x0, x1, z0, z1, y0, y1, burn: 0, fuel: 1, smoke: 0, gas: 0, scorched: false, links: [] };
    D.rooms.push(R); D.byName[name] = R;
  }
  const roomAt = BM.disasterRoomAt = (x, y, z) => { for (const R of D.rooms) if (x > R.x0 - 0.05 && x < R.x1 + 0.05 && z > R.z0 - 0.05 && z < R.z1 + 0.05 && y > R.y0 - 0.3 && y < R.y1) return R; return null; };
  for (const d of B.doorways || []) {
    const y = (d.y || 0) + 1, o = 0.6;
    const a = d.axis === 'x' ? roomAt(d.x, y, d.z - o) : roomAt(d.x - o, y, d.z), b = d.axis === 'x' ? roomAt(d.x, y, d.z + o) : roomAt(d.x + o, y, d.z);
    if (a === b || (!a && !b)) continue;
    const along = d.axis === 'x' ? d.x : d.z, across = d.axis === 'x' ? d.z : d.x;
    const door = (B.doors || []).find(q => q.axis === d.axis && Math.abs(q.at - along) < 0.2 && Math.abs(q.c - across) < 0.35 && Math.abs(q.y0 - (d.y || 0)) < 0.5);
    const L = { a, b, door, acc: 0, x: d.x, y, z: d.z };
    D.links.push(L); if (a) a.links.push(L); if (b) b.links.push(L);
  }

  // per room: smoke (a dark box from the ceiling down), soot on the ceiling, flames, and a fire light
  const smokeMat = () => new THREE.MeshBasicMaterial({ color: 0x2e2a27, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: true });
  const flameMat = () => new THREE.MeshBasicMaterial({ color: 0xc8300c, transparent: true, opacity: 0, depthWrite: false });
  const coreMat = () => new THREE.MeshBasicMaterial({ color: 0xffc04a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const rnd = BM.mulberry32(1974);
  for (const R of D.rooms) {
    R.smokeMesh = new THREE.Mesh(G.box, smokeMat()); R.smokeMesh.visible = false; R.smokeMesh.userData.dynamic = R.smokeMesh.userData.noInstance = true; R.smokeMesh.renderOrder = 5; B.root.add(R.smokeMesh);
    R.soot = new THREE.Mesh(G.box, new THREE.MeshBasicMaterial({ color: 0x0c0a08, transparent: true, opacity: 0, depthWrite: false }));
    R.soot.position.set((R.x0 + R.x1) / 2, R.y1 - 0.03, (R.z0 + R.z1) / 2); R.soot.scale.set(R.x1 - R.x0 - 0.1, 0.02, R.z1 - R.z0 - 0.1); R.soot.visible = false; R.soot.userData.dynamic = R.soot.userData.noInstance = true; B.root.add(R.soot);
    R.flameMat = flameMat(); R.coreMat = coreMat(); R.flames = [];
    for (let i = 0; i < 7; i++) {
      let fx = R.x0 + 0.8 + rnd() * (R.x1 - R.x0 - 1.6), fz = R.z0 + 0.8 + rnd() * (R.z1 - R.z0 - 1.6);
      if (/corridor/.test(R.name)) {
        if (fx > 3.5 && fz > -4.5) fx = 3.1;                                              // (the stair hall: not inside the lift shaft,
        if (R.name === 'corridor' && fz < -9.6 && fx > -2.8 && fx < 3.9) fz = -9.3;        //  nor in the air over the cellar stairs)
      }
      const f = new THREE.Mesh(G.cone, R.flameMat); f.position.set(fx, R.y0, fz); f.visible = false; f.userData.dynamic = f.userData.noInstance = true; f.userData.base = 0.6 + rnd() * 0.8; B.root.add(f);
      const c = new THREE.Mesh(G.cone, R.coreMat); c.position.set(0, -0.12, 0); c.scale.set(0.55, 0.6, 0.55); f.add(c);   // the hot yellow heart of it
      R.flames.push(f);
    }
    R.light = B.fixture({ id: 'blaze-' + R.name.replace(/\W+/g, '-'), name: 'Fire', circuit: 'fire', kind: 'fire', style: 'none', pos: [(R.x0 + R.x1) / 2, R.y0 + 1.2, (R.z0 + R.z1) / 2], colour: 0xff6a1c, target: 2.4, range: 14, on: false, lightType: 'flicker', noFail: true });
  }

  // fire buckets in the hall and the kitchen, extinguishers in the kitchen and on the landing
  const carryItem = (id, kind, pos, n, build) => {
    B.levelName = pos[1] < -1 ? 'cellar' : pos[1] > 7.5 ? 'attic' : pos[1] > 3.5 ? 'upper' : 'ground';
    const g = new THREE.Group(); g.position.set(pos[0], pos[1], pos[2]); B.root.add(g); build(g);
    g.traverse(o => { o.userData.dynamic = o.userData.noInstance = true; });
    const item = { id, kind, g, home: true, used: false };
    D.charge[id] = kind === 'extinguisher' ? 1 : 1;
    B.interactable({ id, kind: 'control', pos: [pos[0] + n[0] * 0.15, pos[1] + 0.35, pos[2] + n[1] * 0.15], n, reach: 2.0,
      label: () => item.home ? (item.used ? (kind === 'bucket' ? 'An empty fire bucket' : 'An empty extinguisher') : 'Take the ' + (kind === 'bucket' ? 'fire bucket' : 'fire extinguisher')) : 'Put the ' + (kind === 'bucket' ? 'bucket' : 'extinguisher') + ' back',
      enabled: () => item.home || D.held === item,
      act: g2 => takeOrReturn(g2, item) });
    (D.items = D.items || []).push(item);
    return item;
  };
  // (a fire bucket: wider at the brim than the foot, hollow, a rolled rim, sand to within a finger of it, FIRE lettered round
  //  the side and an iron bail it hangs by. It had been a plain red drum, and three of them on their rail read as lampshades.)
  const sandM = BM.matte({ color: 0x8f7a52 });
  const fireCard = (() => {      // (the letters alone, in cream paint: the red between them is the bucket's own)
    const c = document.createElement('canvas'); c.width = 128; c.height = 64; const q = c.getContext('2d');
    q.clearRect(0, 0, 128, 64); q.fillStyle = '#e6d9b4'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = 'bold 46px Georgia, "Times New Roman", serif'; q.fillText('FIRE', 64, 34);
    const m = new THREE.MeshPhongMaterial({ map: new THREE.CanvasTexture(c), transparent: true, alphaTest: 0.45, shininess: 12, specular: 0x222222 }); m.userData.unique = true; return m;
  })();
  const bucketGeo = () => BM.statuaryGeo('fireBucket', () => { const q = new THREE.LatheGeometry([[0.001, 0], [0.108, 0], [0.116, 0.012], [0.148, 0.296], [0.157, 0.3], [0.159, 0.31], [0.154, 0.32], [0.144, 0.318], [0.14, 0.3], [0.11, 0.014], [0.001, 0.014]].map(p => new THREE.Vector2(p[0], p[1])), 16); q.computeVertexNormals(); return q; });
  const letterGeo = () => BM.statuaryGeo('fireBucketLetters', () => new THREE.CylinderGeometry(0.1401, 0.1299, 0.09, 10, 1, true, Math.PI / 2 - 0.65, 1.3));   // (a patch bent to the bucket's side, facing the room)
  const bailGeo = () => BM.statuaryGeo('fireBucketBail', () => {      // (three bars in one piece)
    const pos = [];
    for (const [cx, cy, cz, sx, sy, sz] of [[0, 0.36, -0.152, 0.012, 0.085, 0.012], [0, 0.36, 0.152, 0.012, 0.085, 0.012], [0, 0.4, 0, 0.012, 0.012, 0.316]]) { const b = new THREE.BoxGeometry(sx, sy, sz).toNonIndexed(); b.translate(cx, cy, cz); for (const v of b.attributes.position.array) pos.push(v); b.dispose(); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.computeVertexNormals(); return q;
  });
  const bucket = g => {
    B.mesh(bucketGeo(), 'fireRed', 0, 0, 0, 1, 1, 1, 0, g);
    g.userData.sand = B.mesh(G.cyl, sandM, 0, 0.289, 0, 0.276, 0.012, 0.276, 0, g);
    B.mesh(letterGeo(), fireCard, 0, 0.17, 0, 1, 1, 1, 0, g);
    B.mesh(bailGeo(), 'iron', 0, 0, 0, 1, 1, 1, 0, g);        // the bail: up from each side of the rim and over, onto the rail's hook
  };
  // (an old water extinguisher: a domed top, a brass cap with the knob you strike, a short hose down its side, a band of instructions)
  const extinguisher = g => {
    B.mesh(G.cyl, 'fireRed', 0, 0.31, 0, 0.17, 0.58, 0.17, 0, g); B.mesh(G.sphere, 'fireRed', 0, 0.6, 0, 0.17, 0.11, 0.17, 0, g);
    B.mesh(G.cyl, 'black', 0, 0.013, 0, 0.178, 0.026, 0.178, 0, g); B.mesh(G.cyl, 'paper', 0, 0.36, 0, 0.173, 0.13, 0.173, 0, g);
    B.mesh(G.cyl, 'brass', 0, 0.665, 0, 0.06, 0.05, 0.06, 0, g); B.mesh(G.lowSphere, 'brass', 0, 0.71, 0, 0.05, 0.05, 0.05, 0, g);
    B.box('black', 0.092, 0.44, 0, 0.022, 0.38, 0.022, 0, g);
  };
  // (each bucket's bail sits on an iron hook that stands out from the rail)
  const hook = (x, y, z) => { B.box('iron', x + 0.1, y - 0.013, z, 0.24, 0.014, 0.016); B.box('iron', x + 0.215, y + 0.004, z, 0.012, 0.034, 0.016); };
  for (let i = 0; i < 3; i++) hook(-5.86, 1.36, 0.55 + i * 0.4);
  hook(-13.86, 1.36, -4.52);   // (clear of the pantry door: it had hung across the door's casing, a hand into the doorway)
  B.box('iron', -5.86, 1.35, 0.95, 0.04, 0.04, 1.1); for (let i = 0; i < 3; i++) carryItem('fire-bucket-' + i, 'bucket', [-5.66, 0.96, 0.55 + i * 0.4], [1, 0], bucket);
  B.box('iron', -13.86, 1.35, -4.52, 0.04, 0.04, 0.4); carryItem('fire-bucket-3', 'bucket', [-13.66, 0.96, -4.52], [1, 0], bucket);
  carryItem('extinguisher-kitchen', 'extinguisher', [-8.34, 0.0, -11.66], [0, 1], extinguisher);
  carryItem('extinguisher-landing', 'extinguisher', [5.72, 4.2, -5.2], [-1, 0], extinguisher);
  carryItem('extinguisher-cellar', 'extinguisher', [-5.7, -3.2, -4.0], [1, 0], extinguisher);

  // the gas meter in the cellar, and the stopcock under the kitchen sink
  B.levelName = 'cellar';
  B.box('metalDark', METER.x, METER.y, METER.z, 0.22, 0.42, 0.36); B.box('black', METER.x - 0.115, METER.y + 0.08, METER.z, 0.01, 0.12, 0.24);
  B.mesh(G.cyl, 'brass', METER.x - 0.05, METER.y - 0.3, METER.z, 0.05, 0.2, 0.05); B.box('metalDark', METER.x - 0.1, METER.y - 0.3, METER.z, 0.03, 0.03, 0.14);
  B.interactable({ id: 'gas-meter', kind: 'control', pos: [METER.x - 0.15, METER.y, METER.z], n: [-1, 0], label: () => D.gas.on ? 'Turn the gas off at the meter' : 'The gas meter', act: g => gasOff(g) });
  B.levelName = 'ground';
  { // (on the rising main in the open bay under the sink: 41-mansion. A brass body, a spindle out to the front, a red wheel on it.)
    const red = BM.matte({ color: 0xa01c14 });
    B.mesh(G.cyl, 'brass', STOPCOCK.x, STOPCOCK.y, STOPCOCK.z, 0.06, 0.09, 0.06);
    { const sp = B.mesh(G.post, 'brass', STOPCOCK.x, STOPCOCK.y, STOPCOCK.z + 0.02, 0.02, 0.04, 0.02); sp.rotation.x = Math.PI / 2; sp.updateMatrix(); }
    B.mesh(BM.ringGeo(), red, STOPCOCK.x, STOPCOCK.y, STOPCOCK.z + 0.04, 0.1, 0.1, 0.25);
    B.box(red, STOPCOCK.x, STOPCOCK.y, STOPCOCK.z + 0.04, 0.09, 0.014, 0.012); B.box(red, STOPCOCK.x, STOPCOCK.y, STOPCOCK.z + 0.04, 0.014, 0.09, 0.012);
  }
  B.interactable({ id: 'stopcock', kind: 'control', pos: [STOPCOCK.x, STOPCOCK.y + 0.1, STOPCOCK.z + 0.1], n: [0, 1], approachDist: 0.8, label: () => D.pipes.on && !D.pipes.off ? 'Turn off the stopcock' : 'The stopcock, under the sink', act: g => stopcock(g) });

  // the leaks: a stain spreading on the ceiling, drops, a puddle (or a bucket), and a belly of wet plaster that can come down
  D.leaks = LEAKS.map(([room, x, z], i) => {
    const R = D.byName[room], top = R.y1 - 0.02;
    const L = { room: R, x, z, top, puddle: 0, bucket: false, sag: 0, fallen: false, drops: [] };
    const mk = (geo, mat, sx, sy, sz, px, py, pz) => { const m = new THREE.Mesh(geo, typeof mat === 'string' ? BM.M(mat) : mat); m.scale.set(sx, sy, sz); m.position.set(px, py, pz); m.visible = false; m.userData.dynamic = m.userData.noInstance = true; B.root.add(m); return m; };
    L.stain = mk(G.cyl, new THREE.MeshBasicMaterial({ color: 0x5a4a30, transparent: true, opacity: 0.55, depthWrite: false }), 1, 0.01, 1, x, top - 0.005, z);
    L.pool = mk(G.cyl, 'water', 1, 0.008, 1, x, R.y0 + 0.006, z);
    L.can = mk(G.cyl, 'metal', 0.32, 0.3, 0.32, x, R.y0 + 0.15, z);
    L.belly = mk(G.lowSphere, 'plaster', 1, 1, 1, x, top - 0.05, z);
    L.chunks = new THREE.Group(); L.chunks.visible = false; B.root.add(L.chunks);
    for (let k = 0; k < 6; k++) { const c = new THREE.Mesh(G.box, BM.M('plaster')); c.position.set(x + (rnd() - 0.5) * 1.2, R.y0 + 0.04, z + (rnd() - 0.5) * 1.2); c.scale.set(0.2 + rnd() * 0.3, 0.05, 0.2 + rnd() * 0.25); c.rotation.y = rnd() * 3; L.chunks.add(c); }
    L.chunks.traverse(o => { o.userData.dynamic = o.userData.noInstance = true; });
    for (let k = 0; k < 4; k++) L.drops.push(mk(G.sphere, 'water', 0.03, 0.05, 0.03, x, top, z));
    B.interactable({ id: 'leak-bucket-' + i, kind: 'control', pos: [x, R.y0 + 0.5, z], n: [0, 1], approachDist: 0.9, reach: 2.2,
      label: () => L.bucket ? 'A bucket under the drip' : 'Put a bucket under the drip', enabled: () => D.pipes.on && !L.fallen,
      act: g => { if (L.bucket) return; L.bucket = true; L.can.visible = true; g.audio.clunk && g.audio.clunk(0.4); g.ui.say('You fetch a bucket from the scullery and stand it under the drip. Plink. Plink. Plink.', 3); } });
    return L;
  });

  // the ash by the conservatory: it stands until the gale
  B.zone = 'exterior';   // (outside, with the other trees: its parts share their draw calls)
  { const g = D.ash = new THREE.Group(); g.position.set(ASH.x, 0, ASH.z); B.root.add(g);
    // (a real tree, scanned: 33-plants; it goes over whole, leaves and all)
    if (!B.plant || !B.plant('tree_small_02', 0, 0, ASH.h / 4.6, 0, { parent: g, soft: true })) B.mesh(G.post, 'bark', 0, ASH.h * 0.36, 0, 0.55, ASH.h * 0.72, 0.55, 0, g);
    g.traverse(o => { o.userData.dynamic = true; o.matrixAutoUpdate = true; });
    D.ashWall = P.addWall(ASH.x - 0.3, ASH.x + 0.3, ASH.z - 0.3, ASH.z + 0.3, 0, 4, { kind: 'tree', occludes: false, tag: 'ash' });
    // the root plate it tears up, and the broken glass, hidden until it goes
    D.ashRoots = new THREE.Group(); D.ashRoots.visible = false; B.root.add(D.ashRoots);
    { const rp = new THREE.Mesh(G.cyl, BM.M('soil')); rp.position.set(ASH.x + 0.6, 0.9, ASH.z); rp.scale.set(2.6, 0.5, 2.4); rp.rotation.z = -1.2; D.ashRoots.add(rp); }
    for (let i = 0; i < 14; i++) { const s = new THREE.Mesh(G.box, BM.M('glass')); s.position.set(18.6 + rnd() * 5, 0.02, 5.2 + rnd() * 6); s.scale.set(0.1 + rnd() * 0.25, 0.008, 0.08 + rnd() * 0.2); s.rotation.y = rnd() * 3; D.ashRoots.add(s); }
    D.ashRoots.traverse(o => { o.userData.dynamic = o.userData.noInstance = true; });
  }
  B.zone = 'mansion';

  // the brigade's blue lamp at the gates, off until they come
  D.blue = B.fixture({ id: 'brigade-lamp', name: 'Fire engine', circuit: 'fire', kind: 'fire', style: 'none', pos: [BRIGADE.x, BRIGADE.y, BRIGADE.z], colour: 0x3a6aff, target: 2.5, range: 30, on: false, lightType: 'flicker', noFail: true });

  // what each disaster turns up (hidden until it does)
  const storyAt = { fire: [[16.5, 0.05, 5.6], [0, 1]], attic: [[3.5, 8.25, -1.5], [0, 1]], gas: [[METER.x - 0.4, -3.15, METER.z + 1.3], [-1, 0]], pipes: [[-9.1, 0.05, 6.0], [0, 1]], gale: [[ASH.x - 0.4, 0.05, ASH.z - 1.4], [0, -1]] };
  for (const k in STORY) {
    const [pos, n] = storyAt[k];
    B.levelName = pos[1] < -1 ? 'cellar' : pos[1] > 7.5 ? 'attic' : pos[1] > 3.5 ? 'upper' : 'ground'; B.zone = k === 'gale' ? 'exterior' : 'mansion';
    D.story[k] = { found: false };
    const m = new THREE.Mesh(G.box, BM.M('paper')); m.position.set(pos[0], pos[1] + 0.01, pos[2]); m.scale.set(0.22, 0.02, 0.3); m.rotation.y = 0.3; m.visible = false; m.userData.dynamic = m.userData.noInstance = true; B.root.add(m);
    D.story[k].mesh = m;
    B.readable('story-' + k, STORY[k][0], STORY[k][1], pos, n, { visual: false, enabled: () => D.story[k].found });
  }

  B.levelName = 'ground'; B.zone = 'mansion';
  // the smoke you are standing in, over the whole view
  try {
    const el = document.createElement('div');
    el.style.cssText = 'position:fixed;inset:0;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center, rgba(70,64,58,0.55) 0%, rgba(40,36,32,0.92) 100%);z-index:5';
    (document.body || document.documentElement).appendChild(el); D.haze = el;
  } catch (e) { D.haze = null; }

  // hooks: E with a bucket or an extinguisher in your hands fights the nearest fire; a spark in a room full of gas sets it off; P calls 999
  const interact0 = game.interact.bind(game);
  game.interact = function () {
    if (D.held && !D.held.used) { const R = fireNear(game); if (R) return fight(game, R); }
    const it = game.pick();
    if (it && sparks(it)) { const R = roomAt(game.player.x, game.player.y + 1, game.player.z); if (R && R.gas > 0.1) { const r = interact0(); whoomph(game, R); return r; } }
    return interact0();
  };
  if (BM.cycleLight) { const c0 = BM.cycleLight; BM.cycleLight = function (g) { const r = c0.apply(this, arguments); const R = roomAt(g.player.x, g.player.y + 1, g.player.z); if (R && R.gas > 0.1 && g.lamps && g.lamps.mode === 'lamp') whoomph(g, R); return r; }; }   // (lighting the oil lamp means striking a match)
};

/* --------------------------------------------------------------- helpers */
// more disasters can register here (49zh-disasters2.js): { k, name, start, stop, active, status, burning? }
BM.DIS_EXTRA = BM.DIS_EXTRA || [];
const anyFire = game => game.dis && (game.dis.rooms.some(R => R.burn > 0.01) || BM.DIS_EXTRA.some(X => X.burning && X.burning(game)));
const say = (game, s, t) => game.ui.say(s, t || 5);
function sparks(it) {
  const l = (typeof it.label === 'function' ? it.label() : it.label) || '';
  return !!(it.switchVisual || /^sw-/.test(it.id) || (/light|candle|lamp|fire|match|switch/i.test(l) && !/^read/i.test(l)));
}
function takeOrReturn(game, item) {
  const D = game.dis;
  if (!item.home) { item.home = true; item.g.visible = true; D.held = null; game.carry = null; game.audio.clunk && game.audio.clunk(0.4); say(game, 'You put it back on its hook.', 2); return; }
  if (item.used) { say(game, item.kind === 'bucket' ? 'Empty. The sand has gone.' : 'Empty: the gauge is down on red.', 3); return; }
  if (game.carry) { say(game, 'Your hands are full with the ' + game.carry + '.', 3); return; }
  item.home = false; item.g.visible = false; D.held = item; game.carry = item.kind === 'bucket' ? 'fire bucket' : 'fire extinguisher';
  game.audio.clunk && game.audio.clunk(0.5);
  say(game, item.kind === 'bucket' ? 'A red fire bucket, full of sand. Take it to the fire and press E to throw it.' : 'A red water extinguisher, the old kind: strike the knob and point. Take it to the fire and press E.', 5);
}
function fireNear(game) {
  const D = game.dis, p = game.player, f = game.forward(); let best = null, bd = 1e9;
  for (const R of D.rooms) {
    if (R.burn < 0.01) continue;
    const cx = Math.max(R.x0, Math.min(R.x1, p.x + f.x * 1.5)), cz = Math.max(R.z0, Math.min(R.z1, p.z + f.z * 1.5));
    const d = Math.hypot(cx - p.x, cz - p.z) + Math.abs((R.y0 + 0.5) - p.y);
    if (d < 4.5 && d < bd) { bd = d; best = R; }
  }
  return best;
}
function fight(game, R) {
  const D = game.dis, it = D.held, A = game.audio;
  if (it.kind === 'bucket') {
    R.burn = Math.max(0, R.burn - 0.32); R.fuel *= 0.85; it.used = true; if (it.g.userData.sand) it.g.userData.sand.visible = false;   // (the sand is gone out of it)
    A.burst && A.burst(A.white, 'lowpass', 1200, 1, 0.35, 0.01, 0.5);
    say(game, R.burn <= 0 ? 'The sand smothers the last of it in the ' + R.name + '.' : 'The sand goes over the flames with a hiss and a cough of smoke. It is beaten back — not out.', 4);
    it.home = true; it.g.visible = true; D.held = null; game.carry = null;   // (the empty bucket goes back on its hook)
    return it;
  }
  if (D.charge[it.id] <= 0) { it.used = true; say(game, 'The extinguisher coughs and gives out. Empty.', 3); return it; }
  D.sprayT = 2.5; D.sprayRoom = R;
  say(game, 'You strike the knob and a hard jet of water hisses into the fire.', 3);
  return it;
}
function ignite(game, R, b) {
  if (!R || R.fuel <= 0.05) return;
  if (R.burn <= 0) { R.burn = b || 0.05; R.started = game.time; }
}
function whoomph(game, R) {
  const A = game.audio;
  R.gas = 0; for (const L of R.links) { const o = L.a === R ? L.b : L.a; if (o) o.gas *= 0.5; }
  ignite(game, R, 0.35);
  if (BM.onWhoomph) BM.onWhoomph(game, R);   // (the fireball and the windows: 49zj)
  if (game.fx && game.fx.strike) game.fx.strike(true);
  A.bang && A.bang(0.9); A.burst && A.burst(A.brown, 'lowpass', 300, 1, 1.0, 0.01, 1.2);
  const p = game.player, f = game.forward(); game.phys.move(p, -f.x * 1.2, -f.z * 1.2);
  say(game, 'WHUMP. The air itself catches — a sheet of blue flame rolls across the ceiling and throws you back against the wall. The room is burning.', 6);
}
function gasOff(game) {
  const D = game.dis;
  if (!D.gas.on) { say(game, 'A big grey gas meter, the dial still. The tap on the inlet is turned across: off.', 3); return; }
  D.gas.on = false; D.gas.off = true;
  game.audio.clunk && game.audio.clunk(0.6);
  say(game, 'You put a hand on the tap and heave it a quarter-turn across the pipe. The meter\'s dial shudders and stops. Somewhere upstairs the hiss dies away. Now open the windows.', 6);
  reveal(game, 'gas');
}
function stopcock(game) {
  const D = game.dis;
  if (!D.pipes.on || D.pipes.off) { say(game, 'The main stopcock, red handle, under the sink.', 2); return; }
  D.pipes.off = true;
  game.audio.clunk && game.audio.clunk(0.4);
  say(game, 'You get down under the sink and turn the stopcock until it will not turn any more. The pipes knock once, twice, and go quiet. The drips slow, and stop.', 6);
}
function call999(game) {
  const D = game.dis;
  D.brigade = { t: 0, arrived: false, done: false };
  say(game, 'You get one bar standing by the window. "Emergency, which service?" — "Fire." You give the address. "Blackthorn Manor? ... Stay out of the house if you can. They\'re on their way." About three minutes, they think, up that lane.', 8);
}
BM.disHelpers = { ignite: (g, R, b) => ignite(g, R, b), reveal: (g, k) => reveal(g, k), say: (g, s, t) => say(g, s, t), anyFire: g => anyFire(g) };
/* Everything a disaster broke, mended: every bulb it blew back in its holder (it lights again as soon as its
   switch and its supply allow), and every light it set flickering steady again. The house's own blown bulbs are
   not the disasters' doing, and stay as they were. */
function repairLights(game, quiet) {
  let n = 0;
  for (const l of game.grid.lights) {
    if (l.disDead) { l.dead = false; l.scorched = false; l.seq = null; l.fraction = 0; l.warming = false; l.powered = false; l.disDead = false; l.failed = null; l.noFail = true; n++; }   // (a new bulb: it does not fail like the old ones)
    if (l.disFlick !== undefined) { l.flicker = l.disFlick; l.disFlick = undefined; }
    if (l.disLT !== undefined) { l.lightType = l.disLT; l.disLT = undefined; }
    if (l.scorch && !l.scorched) l.scorch.visible = false;
  }
  if (n) game.grid.events.emit('power:changed');
  if (n && !quiet) say(game, 'Every bulb the disaster blew has been replaced: ' + n + ' of them. The lights will come on again wherever they are switched on and there is power.', 6);
  return n;
}
BM.disRepairLights = repairLights;
BM.disBreakLight = l => { if (!l.dead) l.disDead = true; l.dead = true; l.scorched = true; l.powered = false; l.fraction = 0; l.seq = null; l.warming = false; };
BM.disFlickerLight = (l, k) => { if (l.disFlick === undefined) l.disFlick = l.flicker || 0; l.flicker = Math.max(l.flicker || 0, k); };
function reveal(game, k) {
  const S = game.dis.story[k]; if (!S || S.found) return;
  S.found = true; S.mesh.visible = true;
}

/* ------------------------------------------------------- the disasters */
BM.disasterStart = function (game, k) {
  const D = game.dis; if (!D) return;
  if (k === 'fire') {
    if (anyFire(game)) return;
    const R = D.byName.drawing; R.fuel = Math.max(R.fuel, 0.8); ignite(game, R, 0.08);
    const hearth = (game.fires || []).find(f => f.id === 'drawing'); if (hearth) { hearth.lit = true; hearth.light.on = true; }
    say(game, 'A roar from the drawing-room chimney like a train in a tunnel: a chimney fire. Soot is falling into the grate in burning lumps — and the hearthrug has caught.', 7);
  } else if (k === 'strike') {
    BM.strikeTower(game);
  } else if (k === 'gas') {
    if (D.gas.on) return;
    D.gas.on = true; D.gas.off = false; D.gas.t = 0;
    say(game, 'Somewhere a pipe gives with a soft tick, and then — so faint you might be imagining it — a hiss.', 5);
  } else if (k === 'pipes') {
    if (D.pipes.on) return;
    D.pipes.on = true; D.pipes.off = false; D.pipes.t = 0;
    for (const L of D.leaks) { L.puddle = 0; L.sag = 0; L.bucket = false; L.can.visible = false; L.fallen = false; L.chunks.visible = false; }
    say(game, 'A crack like a gunshot from inside the walls: in the hard frost a pipe has split between the floors. Water is running somewhere you cannot see.', 6);
  } else if (k === 'gale') {
    if (D.gale.on) return;
    D.gale.on = true; D.gale.t = 0; D.gale.slates = 0; D.gale.pot = false; D.gale.felled = false;
    if (BM.WEATHERS && BM.WEATHERS.gale) BM.applyNight(game, 'gale');
    say(game, 'The wind gets up all at once and does not stop: a full gale, booming in the chimneys and roaring in the trees.', 6);
  }
};
BM.disasterStop = function (game, k) {
  const D = game.dis; if (!D) return;
  repairLights(game, true);
  if (k === 'fire') {
    for (const R of D.rooms) { R.burn = 0; R.smoke *= 0.3; }
    D.brigade = null;
    say(game, 'Hoses, men in helmets, a long hiss of steam: the brigade has it out. The smoke will take a while to clear.', 6);
  } else if (k === 'gas') { if (D.gas.on) gasOff(game); for (const R of D.rooms) R.gas = 0; }
  else if (k === 'pipes') { D.pipes.on = false; D.pipes.off = false; for (const L of D.leaks) { L.puddle = 0; L.sag = 0; for (const m of [L.stain, L.pool, L.can, L.belly]) m.visible = false; L.drops.forEach(d => d.visible = false); } say(game, 'The leaks are mended; the stains will dry out in time.', 4); }
  else if (k === 'gale') {
    D.gale.on = false; D.ash.rotation.x = 0; D.ash.rotation.z = 0; D.ash.visible = true; D.ashRoots.visible = false; D.ashWall.enabled = true; D.gale.felled = false;
    for (const s of D.debris) s.mesh.parent && s.mesh.parent.remove(s.mesh); D.debris = [];
    say(game, 'The wind drops. The roof is patched and the ash is gone to the woodpile — and somehow, here it is again.', 4);
  }
};

/* Lightning on the clock tower. */
BM.strikeTower = function (game) {
  const D = game.dis, A = game.audio; if (!D) return;
  D.strike = { on: true, t: 0, tolls: 0, attic: false };
  if (game.fx && game.fx.strike) game.fx.strike(true);
  A.bang && A.bang(1);
  let n = 0;
  for (const l of game.grid.lights) {
    if (l.zone !== 'mansion' || l.kind === 'fire' || l.dead || !l.powered || l.fraction < 0.2) continue;
    if ((l.id.length * 7 + n) % 3 === 0) continue;   // about two in three
    BM.disBreakLight(l); n++;
    game.grid.events.emit('light:bang', l);
  }
  say(game, 'The world goes white and the house jumps under you — the lightning has hit the clock tower. All through the house bulbs go off like gunshots' + (n ? ` (${n} of them).` : '.'), 7);
};

/* ------------------------------------------------------------- update */
BM.updateDisasters = function (game, dt) {
  const D = game.dis; if (!D || game.world === 'modern') return;
  const A = game.audio, p = game.player, t = game.time;
  if (!D.phoneHooked && game.ui && game.ui.phone) {   // (the UI is made after the house: P, your phone, calls 999 while anything is burning)
    D.phoneHooked = true; const phone0 = game.ui.phone.bind(game.ui);
    game.ui.phone = function () { if (anyFire(game) && !D.brigade) return call999(game); return phone0.apply(this, arguments); };
  }
  const eyeY = p.y + BM.PLAYER.eye - 0.75 * (p.crouch || 0);
  const here = BM.disasterRoomAt(p.x, p.y + 0.5, p.z);

  /* --- fire and smoke in each room --- */
  let burning = 0;
  for (const R of D.rooms) {
    if (R.burn > 0) {
      burning++;
      if (R.fuel > 0) { R.burn = Math.min(1, R.burn + dt / 70 * (0.3 + R.burn)); R.fuel = Math.max(0, R.fuel - dt * R.burn / 220); }
      else R.burn = Math.max(0, R.burn - dt / 25);
      R.smoke = Math.min(1, R.smoke + dt * R.burn / 40);
      if (R.burn > 0.55) R.scorched = true;
      if (R.burn <= 0) R.out = t;
    } else if (R.smoke > 0) R.smoke = Math.max(0, R.smoke - dt * 0.003);
    if (R.gas > 0) R.gas = Math.max(0, R.gas - dt * 0.0015);
  }
  // through the links: smoke and gas flow, fire creeps; shut doors hold all of it back
  for (const L of D.links) {
    const open = L.door ? Math.min(1, L.door.t || 0) : 1, k = 0.02 + 0.98 * open, a = L.a, b = L.b;
    if (a && b) {
      const ds = (a.smoke - b.smoke) * k * 0.05 * dt; a.smoke -= ds; b.smoke += ds;
      const dg = (a.gas - b.gas) * k * 0.035 * dt * (b.y0 <= a.y0 + 0.5 && a.y0 <= b.y0 + 0.5 ? 1 : 0.3); a.gas -= dg; b.gas += dg;   // (gas is heavy: it creeps across, not up)
      for (const [s, d] of [[a, b], [b, a]]) if (s.burn > 0.6 && d.burn <= 0 && d.fuel > 0.1) { L.acc += dt * (open > 0.3 ? 1 : 0.04); if (L.acc > 75) { ignite(game, d); L.acc = 0; if (d === here) say(game, 'The fire has come through into the ' + d.name + '.', 4); } }
    } else {
      const R = a || b; R.smoke -= R.smoke * k * 0.03 * dt; R.gas -= R.gas * k * 0.04 * dt;   // out through an open outside door
    }
  }
  for (const w of game.openWindows || []) { const R = BM.disasterRoomAt(w.x, w.y, w.z); if (R) { R.smoke -= R.smoke * 0.09 * dt; R.gas -= R.gas * 0.1 * dt; } }

  // the extinguisher's jet
  if (D.sprayT > 0) {
    D.sprayT -= dt; const R = D.sprayRoom, it = D.held;
    if (R && it) { R.burn = Math.max(0, R.burn - dt * 0.17); D.charge[it.id] -= dt / 20; if (D.charge[it.id] <= 0) { it.used = true; D.sprayT = 0; say(game, 'The jet sputters and stops. The extinguisher is empty.', 3); } }
    if (A.ctx && Math.random() < dt * 20) A.burst(A.white, 'highpass', 2500, 1, 0.05, 0.002, 0.08);
    if (R && R.burn <= 0 && D.sprayT > 0) { D.sprayT = 0; say(game, 'Out — the fire in the ' + R.name + ' dies under the jet in a cloud of steam.', 4); }
  }

  /* --- what you see: the smoke layer, the soot, the flames, the light --- */
  for (const R of D.rooms) {
    const h = R.y1 - R.y0, bottom = Math.max(R.y0 + 1.0, R.y1 - R.smoke * h);
    R.bottom = bottom;
    const sm = R.smokeMesh, show = R.smoke > 0.02;
    sm.visible = show;
    if (show) { sm.position.set((R.x0 + R.x1) / 2, (bottom + R.y1) / 2, (R.z0 + R.z1) / 2); sm.scale.set(R.x1 - R.x0 - 0.06, R.y1 - bottom, R.z1 - R.z0 - 0.06); sm.updateMatrix(); sm.matrixAutoUpdate = true; sm.material.opacity = Math.min(0.88, 0.4 + R.smoke * 0.6); }
    if (R.scorched && !R.soot.visible) { R.soot.visible = true; R.soot.material.opacity = 0.55; }
    const lit = R.burn > 0.01;
    R.light.on = lit; R.light.target = 0.6 + 2.4 * R.burn;
    R.flameMat.opacity = lit ? 0.86 + 0.1 * Math.sin(t * 13) : 0; R.coreMat.opacity = lit ? 0.6 + 0.25 * Math.sin(t * 17 + 1) : 0;
    for (let i = 0; i < R.flames.length; i++) {
      const f = R.flames[i], on = lit && i < 1 + Math.floor(R.burn * R.flames.length);
      f.visible = on; if (!on) continue;
      const s = f.userData.base * (0.4 + R.burn * 1.6) * (0.85 + 0.15 * Math.sin(t * 9 + i * 2.1));
      f.scale.set(s * 0.6, s * 1.8, s * 0.6); f.position.y = R.y0 + s * 0.9; f.matrixAutoUpdate = true;
    }
  }
  if (burning && A.ctx && Math.random() < dt * 4) { const R = D.rooms.find(r => r.burn > 0.2); if (R) { const d = Math.hypot((R.x0 + R.x1) / 2 - p.x, (R.z0 + R.z1) / 2 - p.z); const v = Math.max(0, 1 - d / 30) * R.burn; if (v > 0.02) A.burst(A.brown, 'lowpass', 700, 1, 0.25 * v, 0.02, 0.4); } }

  /* --- you, in the smoke --- */
  let inSmoke = 0;
  if (here && here.smoke > 0.05 && eyeY > here.bottom) inSmoke = Math.min(1, (eyeY - here.bottom) / 0.8) * Math.min(1, here.smoke * 2);
  if (D.haze) D.haze.style.opacity = (inSmoke * 0.85).toFixed(2);
  if (inSmoke > 0.2) {
    D.smokeT += dt * inSmoke;
    if (A.ctx && Math.random() < dt * 0.6) { A.burst(A.brown, 'bandpass', 380, 3, 0.35, 0.005, 0.18); A.burst(A.brown, 'bandpass', 420, 3, 0.25, 0.005, 0.15, 0.25); }   // a cough
    if (D.hintT <= 0) { D.hintT = 30; say(game, 'Smoke — it is thickest at the top of the room. Hold C to crouch and keep under it. Shut doors behind you to hold the fire back.', 6); }
    if (D.smokeT > 30) { D.smokeT = 0; game.teleport(-2, 0, 21, Math.PI); say(game, 'Your eyes stream and your chest locks, and the next thing you know you are on your knees on the gravel outside, coughing, with the rain on your face. You must have found the door.', 8); }
  } else D.smokeT = Math.max(0, D.smokeT - dt * 0.5);
  D.hintT -= dt;
  // too hot to go nearer
  if (here && here.burn > 0.35) for (const f of here.flames) { if (!f.visible) continue; const dx = p.x - f.position.x, dz = p.z - f.position.z, d = Math.hypot(dx, dz); if (d < 0.9 && d > 0.01) { game.phys.move(p, dx / d * dt * 1.6, dz / d * dt * 1.6); if (D.hotT === undefined || t - D.hotT > 6) { D.hotT = t; say(game, 'The heat stops you like a wall.', 2); } } }

  /* --- the brigade --- */
  const Bg = D.brigade;
  if (Bg) {
    Bg.t += dt;
    const gd = Math.hypot(p.x - BRIGADE.x, p.z - BRIGADE.z);
    if (Bg.t > 120 && !Bg.arrived && A.ctx && Math.random() < dt * 2.5) { const hi = Math.floor(Bg.t * 1.2) % 2; const v = Math.max(0.03, 0.25 - gd / 600) * Math.min(1, (Bg.t - 120) / 30) * (0.3 + 0.7 * (A.exposure === undefined ? 1 : A.exposure)); A.tone('square', hi ? 900 : 700, hi ? 900 : 700, v * 0.25, 0.01, 0.4); }
    if (Bg.t > 165 && !Bg.arrived) { Bg.arrived = true; D.blue.on = true; say(game, 'Blue light sweeping across the ceilings, a bell, men shouting at the gates: the fire brigade. Hoses come snaking up the drive.', 7); }
    if (Bg.arrived) {
      D.blue.target = (Math.floor(t * 3) % 2) ? 2.8 : 0.2;
      for (const R of D.rooms) { R.burn = Math.max(0, R.burn - dt / 14); R.smoke = Math.max(0, R.smoke - dt / 50); }
      for (const X of BM.DIS_EXTRA) if (X.douse) X.douse(game, dt);   // (and a grass fire outside)
      if (!anyFire(game) && !Bg.done) { Bg.done = true; Bg.doneT = t; say(game, 'It is out. A fireman with a blackened face gives you a thumbs-up from the steps, and they start rolling the hoses back down the drive.', 7); }
      if (Bg.done && t - Bg.doneT > 60) { D.blue.on = false; D.brigade = null; }
    }
  }
  // what a fire turns up, once the drawing room has burned and is out
  if (!D.story.fire.found && D.byName.drawing.scorched && D.byName.drawing.burn <= 0) reveal(game, 'fire');

  /* --- the tower strike: the bell tolls on its own, and then the attic --- */
  const S = D.strike;
  if (S && S.on) {
    S.t += dt;
    if (S.tolls < 3 && S.t > 2 + S.tolls * 2.6) { S.tolls++; if (A.bell) { const d = Math.hypot(p.x, p.y + 1.6 - 21, p.z - 9.5); A.bell(110, Math.max(0.05, 0.7 - d / 120) * (0.35 + 0.65 * (A.exposure === undefined ? 1 : A.exposure)), 0, 7); } if (S.tolls === 1) say(game, 'And in the tower, with nobody near it, the bell begins to toll.', 5); }
    if (S.t > 24 && !S.attic) { S.attic = true; ignite(game, D.byName.attic, 0.06); say(game, 'A smell of burning, from high up: something in the attic, under the tower, has caught.', 6); }
    if (S.attic && D.byName.attic.burn <= 0 && D.byName.attic.started) { reveal(game, 'attic'); S.on = false; repairLights(game); }   // and once it is all over, the bulbs replaced
  }

  /* --- the gas leak --- */
  const Gs = D.gas;
  if (Gs.on) {
    Gs.t += dt; const R = D.byName[GAS.room]; R.gas = Math.min(1, R.gas + dt / 75);
    const d = Math.hypot(p.x - GAS.x, p.y + 1.6 - GAS.y, p.z - GAS.z);
    if (A.ctx && d < 9 && Math.random() < dt * 3) A.burst(A.white, 'highpass', 5200, 1, 0.03 * (1 - d / 9), 0.05, 0.4);
    // a lit hearth or candle in a room thick with it is a spark too
    for (const f of game.fires || []) if (f.lit && f.pos) { const FR = BM.disasterRoomAt(f.pos.x, f.pos.y, f.pos.z); if (FR && FR.gas > 0.15) { whoomph(game, FR); break; } }
  }
  if (here && here.gas > 0.03) {
    if (D.gasSaid === undefined || t - D.gasSaid > 25) { D.gasSaid = t; say(game, here.gas > 0.1 ? 'The smell of gas is thick enough to make your head swim. Do not touch a switch or strike a light. Turn it off at the meter in the cellar, and open the windows.' : 'You smell gas — sharp and sour, like rotten cabbage.', 6); }
  }

  /* --- burst pipes --- */
  const Pp = D.pipes;
  if (Pp.on) {
    Pp.t += dt;
    for (const L of D.leaks) {
      const run = !Pp.off && !L.fallen;
      const st = Math.min(1, Pp.t / 80);
      L.stain.visible = true; L.stain.scale.set(0.3 + st * 1.4, 0.01, 0.3 + st * 1.2); L.stain.matrixAutoUpdate = true;
      if (run && !L.bucket) L.puddle = Math.min(1, L.puddle + dt / 120);
      L.pool.visible = L.puddle > 0.02; L.pool.scale.set(0.2 + L.puddle * 1.6, 0.008, 0.2 + L.puddle * 1.4); L.pool.matrixAutoUpdate = true;
      for (let i = 0; i < L.drops.length; i++) {
        const dr = L.drops[i]; dr.visible = run;
        if (!run) continue;
        const ph = ((t * 0.9 + i / L.drops.length) % 1), y = L.top - ph * ph * (L.top - L.room.y0 - (L.bucket ? 0.3 : 0.02));
        dr.position.y = y; dr.matrixAutoUpdate = true;
      }
      if (run && A.ctx && Math.random() < dt * 1.2) { const d = Math.hypot(p.x - L.x, p.z - L.z); if (d < 10 && A.drip) A.drip(0); }
      // the ceiling bellies, and then comes down (only where there is no bucket and nobody turned it off in time)
      if (run && (L === D.leaks[0] || !L.bucket)) {
        L.sag = Math.min(1, L.sag + dt / (L === D.leaks[0] ? 110 : 150));
        L.belly.visible = L.sag > 0.1; L.belly.scale.set(0.6 + L.sag * 0.9, 0.1 + L.sag * 0.35, 0.6 + L.sag * 0.8); L.belly.position.y = L.top - L.sag * 0.15; L.belly.matrixAutoUpdate = true;
        if (L.sag >= 1) {
          L.fallen = true; L.belly.visible = false; L.chunks.visible = true; L.puddle = Math.max(L.puddle, 0.6);
          A.burst && A.burst(A.brown, 'lowpass', 400, 1, 0.9, 0.005, 1.4); A.burst && A.burst(A.white, 'lowpass', 2000, 1, 0.3, 0.01, 0.8);
          const near = Math.hypot(p.x - L.x, p.z - L.z) < 14;
          if (BM.onCeilingDown) BM.onCeilingDown(game, L);
          if (L === D.leaks[0]) { if (near) say(game, 'With a wet sigh the bulge in the dining-room ceiling gives way and comes down in a slab of sodden plaster — and something papery comes down with it.', 7); reveal(game, 'pipes'); }
          else if (near) say(game, 'Another ceiling comes down — the ' + L.room.name + ' this time, in a roar of wet plaster and a cascade of dirty water.', 6);
        }
      }
    }
  }

  /* --- the gale --- */
  const Ga = D.gale;
  if (Ga.on) {
    Ga.t += dt;
    // slates off the roof: one every few seconds for a while, sliding off the eaves and smashing on the ground
    if (Ga.slates < 40 && Ga.t > 6 && Math.random() < dt * 0.9) { Ga.slates++; const side = Math.random() < 0.5 ? 1 : -1; spawn(game, 'slate', -16 + Math.random() * 32, 8.6, side * 12.9, (Math.random() - 0.5) * 2, side * (2 + Math.random() * 2)); }
    if (!Ga.pot && Ga.t > 14) { Ga.pot = true; spawn(game, 'pot', 10.4, 22.4, 0, 0, -8.2); }
    if (!Ga.felled && Ga.t > 24) { Ga.felled = true; Ga.fallT = 0; D.ashWall.enabled = false; }
    if (Ga.felled && Ga.fallT !== undefined && Ga.fallT < 1) {
      Ga.fallT = Math.min(1, Ga.fallT + dt / 2.4); const e = Ga.fallT * Ga.fallT;
      D.ash.rotation.z = e * ASH.fall;    // over to the west, onto the conservatory roof
      if (Ga.fallT >= 1) {
        D.ashRoots.visible = true;
        A.bang && A.bang(0.8); for (let i = 0; i < 12; i++) A.tone && A.tone('sine', 2200 + Math.random() * 3000, 1800 + Math.random() * 2000, 0.05, 0.001, 0.4, i * 0.05);   // the glass
        say(game, 'A long tearing crack and the big ash by the conservatory goes over — straight through the glass roof, in an explosion of panes. Its roots have torn up half the lawn.', 7);
        reveal(game, 'gale');
      }
    }
  }
  for (const s of D.debris) {
    if (s.landed) continue;
    s.vy -= 18 * dt; s.mesh.position.x += s.vx * dt; s.mesh.position.y += s.vy * dt; s.mesh.position.z += s.vz * dt; s.mesh.rotation.x += dt * 6; s.mesh.rotation.z += dt * 4;
    if (s.mesh.position.y <= 0.03) {
      s.landed = true; s.mesh.position.y = 0.03; s.mesh.rotation.set(0, Math.random() * 3, 0);
      if (s.kind === 'pot') s.mesh.scale.set(0.5, 0.15, 0.5);
      const d = Math.hypot(p.x - s.mesh.position.x, p.z - s.mesh.position.z), v = Math.max(0, 1 - d / 60) * (0.3 + 0.7 * (A.exposure === undefined ? 1 : A.exposure));
      if (v > 0.02) { A.burst && A.burst(A.white, 'bandpass', s.kind === 'pot' ? 900 : 2600, 2, (s.kind === 'pot' ? 0.7 : 0.25) * v, 0.002, 0.3); if (s.kind === 'pot') A.burst && A.burst(A.brown, 'lowpass', 300, 1, 0.6 * v, 0.005, 0.6); }
      if (s.kind === 'pot' && d < 40) say(game, 'A crash from behind the house: a chimney pot has come down into the walled garden in pieces.', 5);
    }
  }

  /* --- random disasters, if you want them --- */
  if (D.random && !game.intro) {
    D.randomT -= dt;
    if (D.randomT <= 0) {
      D.randomT = 600 + Math.random() * 600;
      const can = ['fire', 'strike', 'gas', 'pipes', 'gale'].filter(k => k === 'fire' ? !anyFire(game) : k === 'strike' ? !(D.strike && D.strike.on) : !D[k].on);
      for (const X of BM.DIS_EXTRA) if (!X.active(game)) can.push(X);
      if (can.length) { const c = can[Math.floor(Math.random() * can.length)]; if (typeof c === 'string') BM.disasterStart(game, c); else c.start(game); }
    }
  }
};
function spawn(game, kind, x, y, z, vx, vz) {
  const m = new THREE.Mesh(kind === 'pot' ? G.cyl : G.box, BM.M(kind === 'pot' ? 'brick' : 'slate'));
  if (kind === 'pot') m.scale.set(0.36, 0.9, 0.36); else m.scale.set(0.3, 0.012, 0.5);
  m.position.set(x, y, z); m.userData.dynamic = m.userData.noInstance = true; game.scene.add(m);
  game.dis.debris.push({ kind, mesh: m, vx: vx || 0, vy: 1, vz: vz || 0, landed: false });
}

/* ------------------------------------------------------------- the panel */
const ROWS = [['fire', 'House fire'], ['strike', 'Lightning on the tower'], ['gas', 'Gas leak'], ['pipes', 'Burst pipes'], ['gale', 'Gale damage']];
const status = (game, k) => {
  const D = game.dis;
  if (k === 'fire') { const n = D.rooms.filter(R => R.burn > 0.01).length; return n ? 'BURNING ' + n + (n > 1 ? ' ROOMS' : ' ROOM') : D.rooms.some(R => R.scorched) ? 'OUT' : 'READY'; }
  if (k === 'strike') return D.strike && D.strike.on ? 'STRUCK' : 'READY';
  if (k === 'gas') return D.gas.on ? 'LEAKING' : D.gas.off ? 'OFF AT METER' : 'READY';
  if (k === 'pipes') return D.pipes.on ? (D.pipes.off ? 'STOPCOCK OFF' : 'LEAKING') : 'READY';
  if (k === 'gale') return D.gale.on ? (D.gale.felled ? 'DAMAGE DONE' : 'BLOWING') : 'READY';
  return '';
};
const active = (game, k) => { const D = game.dis; return k === 'fire' ? anyFire(game) : k === 'strike' ? !!(D.strike && D.strike.on) : !!D[k].on; };
if (BM.panelRows) {
  const rows0 = BM.panelRows;
  BM.panelRows = function (game) {
    const rows = rows0.apply(this, arguments);
    if (!game.dis || game.world === 'modern') return rows;
    for (const [k, name] of ROWS) rows.push({ section: 'DISASTERS', supply: '', k: 'more:dis:' + k, name, value: status(game, k), on: true, lit: active(game, k), warming: active(game, k), live: true });
    for (const X of BM.DIS_EXTRA) { const a = X.active(game); rows.push({ section: 'DISASTERS', supply: '', k: 'more:dis:' + X.k, name: X.name, value: X.status(game), on: true, lit: a, warming: a, live: true }); }
    rows.push({ section: 'DISASTERS', supply: '', k: 'more:dis:random', name: 'Random disasters', on: !!game.dis.random, onText: 'ON', offText: 'OFF', lit: !!game.dis.random, warming: false, live: true });
    return rows;
  };
}
if (BM.panelToggle) {
  const tog0 = BM.panelToggle;
  BM.panelToggle = function (game, k) {
    if (k && k.indexOf('more:dis:') === 0 && game.dis) {
      const id = k.slice(9);
      if (id === 'random') { game.dis.random = !game.dis.random; game.dis.randomT = 600; game.ui.say(game.dis.random ? 'Random disasters ON: now and then, something will go wrong by itself.' : 'Random disasters OFF.', 4); return true; }
      if (id === 'strike') { const S = game.dis.strike; if (S && S.on) { S.on = false; const at = game.dis.byName.attic; at.burn = 0; repairLights(game); } else BM.strikeTower(game); return true; }   // (again: put out and mended)
      const X = BM.DIS_EXTRA.find(x => x.k === id); if (X) { if (X.active(game)) X.stop(game); else X.start(game); return true; }
      if (active(game, id)) BM.disasterStop(game, id); else if (id === 'gale' && game.dis.gale.felled) BM.disasterStop(game, id); else BM.disasterStart(game, id);
      return true;
    }
    return tog0.apply(this, arguments);
  };
}
})();
