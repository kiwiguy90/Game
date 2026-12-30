/* ==========================================================================
   BLACKTHORN MANOR — LAMPS, CANDLES AND COLOURED FLOODLIGHTS
   - An oil lamp to carry: a brass Duplex lamp with a glass chimney, on the
     pantry shelf. Take it, and T turns between the torch, the lamp and
     nothing. The lamp throws a warm, low, moving light all round you
     (about 2000K), not a beam.
   - More candles to light: a five-branch candelabrum on the dining-room sideboard
     and a three-branch one on the drawing-room mantel.
     With the lamp in your hand you light them from its flame.
   - Coloured floodlights: a panel row (and the C key on the panel) turns
     the house floodlights, the tower and the clock tower floods and the
     folly's: warm white, red, blue, green, purple.
   ========================================================================== */
(function () {
'use strict';
const BM = window.BM;
const G = BM.G;

const FLOOD_COLOURS = [['WARM WHITE', null], ['RED', 0xff3a2a], ['BLUE', 0x3a6aff], ['GREEN', 0x3aff6a], ['PURPLE', 0xb04aff]];
BM.FLOOD_COLOURS = FLOOD_COLOURS;

BM.buildLamps = function (B, game) {
  const L = game.lamps = { has: false, mode: 'off', light: null, floodK: 0, candelabra: [] };
  B.zone = 'mansion'; B.levelName = 'ground';
  /* the oil lamp on the pantry shelf */
  B.room = 'pantry';
  const lampAt = { x: -17.45, y: 0.85, z: -10.2 };   // on top of the meat safe
  const lg = new THREE.Group(); lg.position.set(lampAt.x, lampAt.y, lampAt.z); B.root.add(lg);
  BM.oilLampModel(B, lg);
  lg.traverse(o => { o.userData.dynamic = true; o.matrixAutoUpdate = true; });
  L.mesh = lg;
  B.interactable({ id: 'oil-lamp', label: 'Take the oil lamp', pos: [lampAt.x, lampAt.y + 0.25, lampAt.z], n: [1, 0], approachDist: 0.85, enabled: () => !L.has,
    act: g => { L.has = true; lg.visible = false; if (g.esc) g.esc.tools.add('oil lamp'); BM.lampMode(g, 'lamp'); g.audio.click(); g.ui.say('A brass oil lamp, still half full of paraffin. You light the wick, lower the chimney over it, and it gives a soft gold light all round you. T turns between the lamp, the torch and nothing.', 7); } });
  /* the lamp light itself: carried, low, warm, all round */
  const pl = L.light = new THREE.PointLight(0xffa64a, 0, 9, 2);
  pl.position.set(0.25, -0.35, -0.3); game.camera.add(pl);
  /* candelabra */
  const candelabrum = (id, room, x, y, z, arms, ry, level, n) => {
    B.room = room; B.levelName = level || 'ground';
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry || 0; B.root.add(g);
    const flames = [], tips = [];
    // a real brass one where there is one (assets/models): seven lights for the sideboard, three for the mantel; a
    // flame stands on each of its candles
    const rid = arms > 3 ? 'candelabra_5' : 'candelabra_3', rk = arms > 3 ? 0.74 : 1.05, real = BM.hasModel && BM.hasModel(rid) && BM.FLAMES && BM.FLAMES[rid];
    if (real) {
      B.prop(rid, x, y, z, rk, ry || 0, { reach: 20 });
      for (const [fx, fy, fz] of BM.FLAMES[rid]) {
        const fl = B.mesh(G.cone, new THREE.MeshBasicMaterial({ color: 0xffc070, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), fx * rk, fy * rk + 0.035, fz * rk, 0.04, 0.1, 0.04, 0, g);
        fl.visible = false; flames.push(fl);
      }
    } else { B.mesh(G.cyl, 'brass', 0, 0.01, 0, 0.16, 0.02, 0.16, 0, g); B.mesh(G.cyl, 'brass', 0, 0.16, 0, 0.03, 0.3, 0.03, 0, g); }
    for (let i = 0; i < arms && !real; i++) {
      const a = arms === 1 ? 0 : (i / (arms - 1) - 0.5) * 0.5, ox = arms === 1 ? 0 : Math.sin(a * Math.PI) * 0.2, oy = arms === 1 ? 0.3 : (i === (arms - 1) / 2 ? 0.38 : 0.3);
      if (ox) B.box('brass', ox / 2, 0.3, 0, Math.abs(ox), 0.015, 0.015, 0, g);
      B.mesh(G.cyl, 'brass', ox, oy, 0, 0.05, 0.03, 0.05, 0, g);
      B.mesh(G.cyl, 'wax', ox, oy + 0.11, 0, 0.022, 0.2, 0.022, 0, g);
      const fl = B.mesh(G.cone, new THREE.MeshBasicMaterial({ color: 0xffc070, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), ox, oy + 0.24, 0, 0.04, 0.1, 0.04, 0, g);
      fl.visible = false; flames.push(fl); tips.push([ox, oy + 0.24]);
    }
    g.traverse(o => { o.userData.dynamic = true; o.matrixAutoUpdate = true; });
    const f = { id, name: 'Candelabrum', kind: 'candle', lit: false, flames, pos: { x, y: y + 0.5, z } };
    f.light = B.fixture({ id: id + '-flame', name: 'Candelabrum', circuit: 'fire', kind: 'fire', style: 'none', pos: [x, y + 0.6, z], colour: 0xffa850, target: 0.25 + 0.12 * (real ? flames.length : arms), range: 7, on: false, lightType: 'flicker', noFail: true });
    B.interactable({ id, label: () => f.lit ? 'Snuff the candles' : (L.has && L.mode === 'lamp' ? 'Light the candles from the lamp' : 'Light the candles'), pos: [x, y + 0.35, z], n: n || [0, 1], reach: 2.0, approachDist: 0.9, act: gm => gm.lightCandle(f) });
    game.fires.push(f); L.candelabra.push(f);
    return f;
  };
  candelabrum('candelabrum-dining', 'dining', -17.35, 0.9, 8.3, 5, Math.PI / 2, 'ground', [1, 0]);   // on the sideboard, between two of the decanters
  candelabrum('candelabrum-drawing', 'drawing', 14.7, 1.42, 4.45, 3);   // on the mantel shelf, the pair of the one at its other end (46-dressing)
  B.levelName = 'ground'; B.room = null;
};

/* the lamp, as a model: a brass font and foot, a burner, a tall glass chimney, an etched glass shade */
BM.oilLampModel = function (B, g) {
  if (BM.hasModel && BM.hasModel('oil_lamp')) {     // a real one (assets/models), with a glass chimney over its burner
    const m = B.mesh(BM.modelGeo('oil_lamp'), BM.modelMat('oil_lamp'), 0, 0, 0, 0.8, 0.8, 0.8, 0, g); m.userData.model = 'oil_lamp'; m.userData.noShadow = true;
    B.mesh(G.cyl, new THREE.MeshPhongMaterial({ color: 0xffffff, transparent: true, opacity: 0.25, shininess: 140 }), 0, 0.47, 0, 0.05, 0.26, 0.05, 0, g);
    return;
  }
  B.mesh(G.cyl, 'brass', 0, 0.01, 0, 0.16, 0.02, 0.16, 0, g); B.mesh(G.cyl, 'brass', 0, 0.07, 0, 0.05, 0.12, 0.05, 0, g);
  B.mesh(G.sphere, 'brass', 0, 0.17, 0, 0.14, 0.11, 0.14, 0, g);
  B.mesh(G.cyl, 'brass', 0, 0.24, 0, 0.07, 0.04, 0.07, 0, g);
  B.mesh(G.cyl, new THREE.MeshPhongMaterial({ color: 0xffffff, transparent: true, opacity: 0.25, shininess: 140 }), 0, 0.36, 0, 0.05, 0.2, 0.05, 0, g);
  B.mesh(G.sphere, new THREE.MeshPhongMaterial({ color: 0xf4ecdc, transparent: true, opacity: 0.6, shininess: 40, emissive: 0x2a1a08 }), 0, 0.33, 0, 0.17, 0.14, 0.17, 0, g);
};

/* T: torch, lamp, nothing */
BM.lampMode = function (game, mode) {
  const L = game.lamps; if (!L) return;
  L.mode = mode; game.player.torch = mode === 'torch';
};
BM.cycleLight = function (game) {
  const L = game.lamps;
  if (!L || !L.has) { game.player.torch = !game.player.torch; game.audio.click(); return; }
  const next = L.mode === 'lamp' ? 'torch' : L.mode === 'torch' ? 'off' : 'lamp';
  BM.lampMode(game, next); game.audio.click();
  game.ui.say(next === 'lamp' ? 'The oil lamp, turned up.' : next === 'torch' ? 'The torch. (The lamp turned down low.)' : 'Lamp and torch both out. Your eyes take a while.', 2);
};

/* the floodlights' colour */
BM.floodLights = game => game.grid.lights.filter(l => /^flood|^yard-flood|^tower-flood|^clock-flood|^folly-flood/.test(l.id));
BM.floodColour = function (game, k) {
  const L = game.lamps; L.floodK = k === undefined ? (L.floodK + 1) % FLOOD_COLOURS.length : k;
  const [name, hex] = FLOOD_COLOURS[L.floodK];
  for (const l of BM.floodLights(game)) { if (l.floodBase === undefined) l.floodBase = l.colour; l.colour = hex === null ? l.floodBase : hex; }
  game.ui.say(L.floodK ? 'The floodlights on the house and the towers turn ' + name.toLowerCase() + '.' : 'The floodlights go back to their own warm white.', 3);
  return name;
};

BM.updateLamps = function (game, dt) {
  const L = game.lamps; if (!L) return;
  const on = L.has && L.mode === 'lamp' && !game.outro;
  const t = game.time, fl = 0.88 + 0.06 * Math.sin(t * 7.1) + 0.04 * Math.sin(t * 13.3 + 1) + 0.02 * Math.sin(t * 29);
  const want = on ? 1.25 * fl : 0;
  L.light.intensity += (want - L.light.intensity) * Math.min(1, dt * 8);
  L.light.visible = L.light.intensity > 0.01;
  // the candelabra's flames
  for (const f of L.candelabra) for (let i = 0; i < f.flames.length; i++) { const m = f.flames[i]; m.visible = f.lit; if (f.lit) { const k = 0.9 + 0.15 * Math.sin(t * (9 + i) + i * 2); m.scale.set(0.04, 0.1 * k, 0.04); } }
};

BM.lampsSave = g => g.lamps ? { has: g.lamps.has, mode: g.lamps.mode, floodK: g.lamps.floodK } : null;
BM.lampsLoad = function (g, s) { const L = g.lamps; if (!L || !s) return; L.has = s.has; if (L.has) L.mesh.visible = false; BM.lampMode(g, s.mode || 'off'); if (s.floodK) { const say = g.ui.say; g.ui.say = () => {}; BM.floodColour(g, s.floodK); g.ui.say = say; } };
})();
