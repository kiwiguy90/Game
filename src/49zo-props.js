/* ==========================================================================
   BLACKTHORN MANOR — THE SMALL REAL THINGS
   What stands about a house that was lived in, modelled or scanned from real
   things (assets/models: Poly Haven, CC0) and set down room by room: a bust
   on the bookcase and a magnifying glass on the library table, copper on the
   range and a churn in the pantry, a spinning wheel and a wheelchair under
   the roof, the Rover under its cover in the garage, a queen in bronze in
   the chapel.
   Small things are decoration only (32-models: B.prop, and BM.restProps,
   which brings each to rest on what is under it). The few big ones have a
   collision box, in corners clear of every door and path.
   Nothing here is needed by the game: where a model is not packed, the place
   is simply left as it was.
   ========================================================================== */
(function () {
'use strict';
const BM = window.BM;

BM.buildProps = function (B, game) {
  if (!BM.hasModel || !B.prop) return;
  const P = B.phys, PI = Math.PI, G = BM.G, zone0 = B.zone, level0 = B.levelName, room0 = B.room;
  const at = (room, level, zone) => { B.room = room; B.levelName = level || 'ground'; B.zone = zone || 'mansion'; };
  const put = (id, x, y, z, k, ry, o) => B.prop(id, x, y, z, k, ry, o);
  const solid = (x0, x1, z0, z1, y0, h, tag) => { const w = P.addWall(x0, x1, z0, z1, y0, y0 + h, { kind: 'furniture', tag }); w.prop = true; w.room = B.room; return w; };   // (marked: it is there only with its model)

  /* The face of the wall behind a point, looking back along -n (the way the thing hung there will face). */
  const wallFace = (x, y, z, nx, nz) => {
    let best = null;
    for (const w of P.walls) {
      if (w.kind !== 'wall' || w.enabled === false || y < w.y0 || y > w.y1) continue;
      let f, d;
      if (nx) { if (z < w.z0 || z > w.z1) continue; f = nx > 0 ? w.x1 : w.x0; d = (x - f) * nx; }
      else { if (x < w.x0 || x > w.x1) continue; f = nz > 0 ? w.z1 : w.z0; d = (z - f) * nz; }
      if (d >= -0.06 && d < 1.2 && (best === null || d < best.d)) best = { d, f };
    }
    return best ? best.f : null;
  };
  /* Is that piece of wall bare? (Anything standing out from it there — a frame, a bracket, a curtain, a shelf — and it is not.) */
  const box = new THREE.Box3();
  const bare = (x0, x1, y0, y1, z0, z1) => {
    let free = true;
    B.root.updateMatrixWorld(true);
    B.root.traverse(o => {
      if (!free || !o.isMesh || !o.geometry || o.material.isMeshBasicMaterial || o.material.isShaderMaterial) return;   // (a wash of light on the wall is not a thing hung on it)
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
      if (box.max.x > x0 && box.min.x < x1 && box.max.y > y0 && box.min.y < y1 && box.max.z > z0 && box.min.z < z1) free = false;
    });
    return free;
  };
  /* Hang something flat on a wall: its middle at height y, its back to the wall behind x, z. Nothing is hung where
     there is no wall (a doorway, a window) or where the wall is already taken. */
  const hang = (id, x, y, z, nx, nz, k, o) => {
    if (!BM.hasModel(id)) return null;
    k = k || 1;
    const f = wallFace(x, y, z, nx, nz); if (f === null) return null;
    const [w, h, d] = BM.modelSize(id), hw = w * k / 2 + 0.06, hh = h * k / 2 + 0.06;
    // (the wall's own paper and panelling lie within 2 cm of it; whatever stands further out is in the way)
    if (!(nx ? bare(Math.min(f + nx * 0.025, f + nx * 0.3), Math.max(f + nx * 0.025, f + nx * 0.3), y - hh, y + hh, z - hw, z + hw)
             : bare(x - hw, x + hw, y - hh, y + hh, Math.min(f + nz * 0.025, f + nz * 0.3), Math.max(f + nz * 0.025, f + nz * 0.3)))) return null;
    const out = d * k / 2 + 0.006;
    return put(id, nx ? f + nx * out : x, y - h * k / 2, nz ? f + nz * out : z, k, Math.atan2(nx, nz), Object.assign({ hung: true }, o || {}));
  };

  /* ---------------------------------------------------------------- THE HOUSE: GROUND FLOOR ---- */
  at('dining');
  put('goblet', -6.92, 0.85, 11.4, 0.7, 0.4); put('goblet', -6.74, 0.85, 11.46, 0.7, 1.9);        // on the serving table, by the plates
  put('brass_urn', -17.35, 0.9, 9.0, 1.4, 0.3);                                                       // at the end of the sideboard

  at('drawing');
  put('chess_set', 12.07, 0.45, 8.3, 0.75, 0.12);                                                    // a game left on the tea table
  put('desk_photo_a', 16.52, 0.8, 10.92, 0.8, PI);                                                   // a photograph on the writing desk
  hang('painting_town', 12.0, 2.3, 11.6, 0, -1, 1.25, { reach: 26 });                                // an old town in its carved frame, over the sofa

  at('library');
  put('magnifier', 9.55, 0.786, 0.6, 1.0, 0.6, { lay: true });
  put('spectacles', 9.62, 0.786, 1.05, 1.0, 2.2);
  put('pocket_watch', 9.28, 0.786, 0.52, 1.0, -0.4, { lay: true });
  put('marble_bust', 14.9, 2.86, -3.68, 1.0, 0, { reach: 26 });                                      // along the top of the long bookcase
  put('horse_head', 16.5, 2.86, -3.68, 0.9, 0, { reach: 26 });
  put('brass_vase_tall', 15.7, 2.86, -3.68, 0.6, 0, { reach: 22 });

  at('back sitting');
  put('horse_statue', -14.0, 1.22, 3.58, 1.0, PI + 0.3);                                             // on the chimneypiece: a china horse, a photograph
  put('desk_photo_b', -13.5, 1.22, 3.6, 0.75, -PI / 2);
  hang('painting_landscape', -14.0, 2.15, 3.7, 0, -1, 1.5, { reach: 24 });                           // and a landscape over it

  at('kitchen');
  put('enamel_pot', -13.5, 0.95, -8.55, 1.0, 0.3); put('copper_pot', -13.52, 0.95, -10.5, 0.9, 1.2);   // on the range
  put('tin_kettle', -13.5, 0.95, -9.5, 1.0, -0.6);
  put('dough_bowl', -10.6, 0.9, -8.22, 1.0, 0.2); put('wooden_spoon', -10.24, 0.9, -8.34, 1.0, 0.7);     // on the table
  put('cutting_board', -9.45, 0.9, -7.74, 1.0, 0.08); put('china_jug', -9.4, 0.9, -8.3, 0.9, -0.8);

  at('pantry');
  put('copper_basin', -17.45, 0.85, -10.95, 1.0, 1.4);                                               // on the meat safe
  put('wicker_basket', -17.4, 1.15, -11.15, 1.0, 1.6);                                               // on the slate keeping-shelf
  put('stone_crock', -17.45, 0, -9.35, 0.75, 1.57);
  put('wicker_hamper', -14.55, 0, -9.7, 1.3, 0.3);
  put('mousetrap', -14.32, 0.001, -4.85, 1.6, 0.9);

  at('service');
  put('wicker_hamper', 11.3, 0.45, -4.45, 1.2, 0.06);                                                // the picnic hamper, on the bench
  put('wooden_bucket', 14.25, 0, -11.2, 1.0, 0.4);

  /* ---------------------------------------------------------------- UPSTAIRS ---- */
  at('bedroom1', 'upper');
  put('desk_photo_a', -8.78, 5.0, 4.42, 0.75, -PI / 2);                                              // on the dressing table
  put('alarm_clock', -14.0, 5.42, 4.4, 1.0, 0);                                                      // on the chimneypiece, between two brass urns
  put('brass_urn', -14.6, 5.42, 4.4, 1.3, 0.4); put('brass_urn', -13.4, 5.42, 4.4, 1.3, 2.1);
  hang('ornate_mirror', -14.0, 6.3, 4.3, 0, 1, 1.25, { reach: 22 });                                 // and a glass in a carved frame over it
  at('bedroom2', 'upper');
  put('white_jar', 8.62, 5.0, 4.5, 0.6, 0.5); put('desk_photo_b', 9.42, 5.0, 4.46, 0.7, -PI / 2);     // on the chest of drawers
  hang('painting_landscape', 14.0, 6.3, 4.3, 0, 1, 1.5, { reach: 24 });                              // over the guest room's fire
  at("eleanor's sitting room", 'upper');
  put('spectacles', -9.0, 4.96, 0.32, 1.0, 0.9);                                                     // her mother's, on the writing table
  at('nursery', 'upper');
  hang('photo_frame_oval', 9.0, 6.2, -4.3, 0, -1, 1.1, { reach: 20 });                               // a photograph in an oval frame, over the nursery fire

  /* ---------------------------------------------------------------- THE HALL ---- */
  at('hall');
  { // a trophy of arms over the front door, inside: a kite shield, and two long swords crossed behind it
    const cy = 4.22, f = wallFace(0, cy, 11.6, 0, -1);
    if (f !== null && BM.hasModel('kite_shield') && BM.hasModel('estoc') && bare(-0.95, 0.95, cy - 0.85, cy + 0.85, f - 0.4, f - 0.025)) {
      const L = BM.modelSize('estoc')[1], dS = BM.modelSize('estoc')[2], [, hS, dK] = BM.modelSize('kite_shield');
      for (const s of [-1, 1]) { const roll = s * 0.66;           // (turned in the plane of the wall about its foot: the foot is set so its middle is behind the shield)
        put('estoc', -Math.sin(roll) * L / 2, cy - Math.cos(roll) * L / 2, f - dS / 2 - 0.006, 1.0, PI, { roll, hung: true, reach: 30 }); }
      put('kite_shield', 0, cy - hS / 2, f - dS - dK / 2 - 0.012, 1.0, PI, { hung: true, reach: 30 });
    }
  }

  /* ---------------------------------------------------------------- THE ATTIC ---- */
  at('attic', 'attic');
  if (put('spinning_wheel', -10.3, 8.2, 4.6, 1.0, 0.4, { shadow: true, reach: 26 })) solid(-10.65, -9.95, 4.1, 5.1, 8.2, 1.0, 'spinning wheel');
  if (put('wheelchair', 11.0, 8.2, 3.6, 1.0, 2.5, { shadow: true, reach: 26 })) solid(10.5, 11.5, 3.1, 4.1, 8.2, 1.1, 'wheelchair');
  put('suitcase', 12.2, 8.2, -2.55, 1.0, 0.2); put('suitcase', 12.15, 8.2, -2.2, 0.85, 0.05);         // cases stood beside the trunk
  let boxes = 0;
  for (const [x, z, y, r] of [[-9.6, -4.9, 0, 0.1], [-9.05, -4.95, 0, -0.2], [-9.4, -4.85, 0.34, 0.5], [-8.5, -4.8, 0, 0.3], [-10.2, -4.7, 0, 1.4]]) if (put('cardboard_box', x, 8.2 + y, z, 1.0, r, { reach: 24 })) boxes++;
  if (boxes) solid(-10.5, -8.2, -5.25, -4.45, 8.2, 0.7, 'boxes');

  /* ---------------------------------------------------------------- THE CELLAR ---- */
  at('cellar', 'cellar');
  if (put('milk_churn', 3.3, -3.2, -9.6, 1.7, 0.4)) { put('milk_churn', 3.62, -3.2, -9.18, 1.7, 2.0); solid(3.05, 3.86, -9.78, -8.94, -3.2, 0.5, 'churns'); }   // by the copper
  put('toolbox', -2.2, -3.2, -1.75, 1.0, 0.5);                                                       // the boilerman's, by the boiler

  /* ---------------------------------------------------------------- THE GARAGE ---- */
  at('garage', 'ground', 'exterior');
  put('toolbox', 36.45, 0.9, -5.42, 1.0, 0.1); put('bench_vice', 37.25, 0.9, -5.28, 1.0, PI);
  put('jerrycan', 34.95, 0, -5.45, 1.0, 0.2); put('jerrycan', 35.0, 0, -5.02, 1.0, -0.3);
  if (put('hand_truck', 41.9, 0, -5.2, 1.0, PI, { shadow: true })) solid(41.6, 42.2, -5.55, -4.85, 0, 1.4, 'sack truck');
  if (put('wooden_ladder', 43.52, 0.04, 1.9, 1.0, PI / 2, { shadow: true })) solid(43.25, 43.8, 1.4, 2.4, 0, 1.35, 'step ladder');     // steps stood by the east wall
  hang('dartboard', 38.65, 1.73, -5.6, 0, 1, 1.0, { reach: 26 });                                                                    // the chauffeur's board, bull at 5 ft 8
  hang('garden_hose', 33.6, 1.05, -0.9, -1, 0, 1.0, { reach: 26 });                                                                  // a hose on its reel by the side door, outside
  put('old_tyre', 43.05, 0, 3.2, 1.0, 0.2, { lay: true }); put('old_tyre', 43.02, 0.16, 3.22, 1.0, 1.1, { lay: true });   // two tyres, one on the other

  /* ---------------------------------------------------------------- THE CHAPEL ---- */
  at('chapel', 'ground', 'exterior');
  // a queen in bronze with a branch of candles, on a stone plinth in the corner of the sanctuary
  if (BM.hasModel('gothic_statue')) {
    B.box('stone', 59.9, 0.17 + 0.3, 35.85, 0.74, 0.6, 0.7); B.box('stone', 59.9, 0.17 + 0.63, 35.85, 0.84, 0.06, 0.8);
    put('gothic_statue', 59.9, 0.83, 35.85, 0.6, -PI / 2, { shadow: true, reach: 0 });
    solid(59.45, 60.35, 35.4, 36.3, 0.17, 1.8, 'statue');
  }

  /* ---------------------------------------------------------------- THE GROUNDS ---- */
  at('grounds', 'ground', 'exterior');
  put('stone_cat', -12.08, 0.9, 31.3, 1.0, 1.9);                                                    // a stone cat on the wall of the well

  B.zone = zone0; B.levelName = level0; B.room = room0;
};
})();
