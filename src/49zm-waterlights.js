/* ==========================================================================
   BLACKTHORN MANOR — WATER IN THE WIRING
   The way the F9 flood treats the lights, for every other flood: the great
   flood, the lake over its banks, and the burst pipes coming through the
   ceilings. When water reaches a fitting's wiring (the skirting sockets and
   ground lights first, then the wall lights and lamp-post bases, then the
   ceiling junction boxes), the light flickers and buzzes and spits sparks
   for a few seconds, and then either sputters out with a sizzle or flares,
   arcs and blows with a bang. Each flood puts the power on when it starts
   so you can watch them go. Once the water has gone, every fitting is dried
   out and given a new bulb (49zg's repair), and comes on again.
   ========================================================================== */
(function () {
'use strict';
const BM = window.BM;
const TOP = 10.6;   // the towers stand above any of it

/* where a fitting's wiring is: the floor under it, and how high above that floor it hangs (as in 49v) */
function failHeight(game, l) {
  const floor = game.B.phys.support(l.pos.x, l.pos.z, l.pos.y - 0.05, 0);
  const fl = isFinite(floor) && floor > -4 ? floor : 0, rel = l.pos.y - fl;
  if (rel < 1.7) return fl + 0.1 + Math.random() * 0.25;   // plugged into the skirting sockets, or low in the ground
  if (rel < 2.8) return fl + 0.38 + Math.random() * 0.3;   // wall lights and lamp posts: the wiring drops to the switch, the post's base
  return fl + 0.62 + Math.random() * 0.3;                  // ceilings: the water gets into the junction boxes
}
const vol = (game, pos, r) => { const p = game.player, A = game.audio, d = Math.hypot(pos.x - p.x, pos.y - p.y - 1.6, pos.z - p.z); return Math.max(0, 1 - d / (r || 22)) * (0.4 + 0.6 * (A.exposure === undefined ? 1 : Math.max(0.3, A.exposure))); };
function crackle(A, v) { if (!A.ctx || v < 0.01) return; for (let i = 0; i < 4; i++) A.burst(A.white, 'bandpass', 2500 + Math.random() * 3000, 3, 0.06 * v, 0.001, 0.03, i * 0.04 + Math.random() * 0.03); }
function zap(A, v) { if (!A.ctx || v < 0.01) return; A.burst(A.white, 'highpass', 1800, 1, 0.55 * v, 0.001, 0.06); A.burst(A.white, 'bandpass', 900, 2, 0.25 * v, 0.01, 0.6, 0.05); }
function sparks(game, pos, n, hot) { if (BM.fxEmit) BM.fxEmit(game, 'glow', pos.x, pos.y - 0.05, pos.z, n, { color: hot ? 0xffe8b0 : 0xbcd4ff, speed: hot ? 5 : 3, gravity: 9, life: hot ? 1.1 : 0.6, spread: 0.1 }); }

/* the power on and every light switched on, quietly, as the F9 flood does */
function powerUp(game, indoors) {
  const g = game.grid, A = game.audio, ui = game.ui, click = A.click, say = ui.say, lever = A.lever, clunk = A.clunk;
  A.click = A.lever = A.clunk = () => {}; ui.say = () => {};
  try {
    if (!g.lodge) g.setLodge(true);
    if (indoors) { if (!g.live('main')) g.throwMain(); for (const it of game.interactables) if (it.switchVisual && !it.leverOn && it.zone === 'mansion' && (it.controls || []).length) it.act(game); }
    if (game.setEstateAll) game.setEstateAll(true);
  } finally { A.click = click; A.lever = lever; A.clunk = clunk; ui.say = say; }
}

BM.updateWaterLights = function (game, dt) {
  if (game.world === 'modern' || !game.dis || !game.grid) return;
  const WL = game.waterLights || (game.waterLights = { m: new Map(), was: {}, dryT: 0 });
  const A = game.audio, E = game.endw, D = game.dis;
  const great = !!(E && E.key === 'flood' && E.water && E.water.visible && !E.ended);
  const lake = !!(D.lake && D.lake.spread > 0.05 && D.lake.mesh && D.lake.mesh.visible);
  const pipes = !!(D.pipes && D.pipes.on && !D.pipes.off);
  // as each flood begins: the power on, so you can watch the lights go
  if (great && !WL.was.great) powerUp(game, true);
  if (lake && !WL.was.lake) powerUp(game, false);
  if (pipes && !WL.was.pipes) { powerUp(game, true); }
  WL.was = { great, lake, pipes };

  if (great || lake || pipes) {
    WL.dryT = 0;
    for (const l of game.grid.lights) {
      if (l.kind === 'fire' || l.circuit === 'car' || l.level === 'clock' || l.level === 'belfry' || l.pos.y > TOP) continue;
      // how wet its wiring is: the water's height there, against the height of the wiring
      let w = -Infinity;
      if (great) w = E.level;
      if (lake) w = Math.max(w, BM.lakeWaterAt(game, l.pos.x, l.pos.z));
      let e = WL.m.get(l);
      // a ceiling fitting under a burst pipe: the water comes down onto it rather than up
      let soak = 0;
      if (pipes) for (const L of D.leaks) { if (L.room && l.pos.x > L.room.x0 && l.pos.x < L.room.x1 && l.pos.z > L.room.z0 && l.pos.z < L.room.z1 && l.pos.y > L.room.y0 + 1.6 && l.pos.y < L.room.y1 + 0.3) soak = Math.max(soak, Math.min(1, (D.pipes.t - 15) / 50)); }
      if (w === -Infinity && soak <= 0 && !e) continue;
      if (!e) { e = { at: failHeight(game, l), state: 0, next: 0, bang: Math.random() < 0.45 }; WL.m.set(l, e); }
      const wet = soak > 0 ? soak : (w - (e.at - 0.2)) / 0.2;   // 0 dry .. 1 the wiring under water
      if (e.state === 0 && wet > 0) { e.state = 1; if (l.disLT === undefined) l.disLT = l.lightType; BM.disFlickerLight(l, 0.75 + Math.random() * 0.2); l.lightType = 'flicker'; e.next = 0; }
      if (e.state === 1) {
        e.next -= dt;
        if (e.next <= 0) { e.next = 0.15 + Math.random() * 0.55; if (l.powered) { crackle(A, vol(game, l.pos)); if (Math.random() < 0.4) sparks(game, l.pos, 3 + Math.floor(Math.random() * 5), false); } }
        if (wet >= 1) {
          e.state = 2;
          if (l.powered && e.bang && !l.dead) {   // it flares, arcs and blows
            l.disDead = true;
            l.seq = [{ d: 0.05, v: 1.6 }, { d: 0.04, v: 0.2 }, { d: 0.14, v: 3.4, ramp: true }, { d: 0.01, v: 0, bang: true }]; l.seqIndex = 0; l.seqT = 0;
            zap(A, vol(game, l.pos, 30)); sparks(game, l.pos, 30, true);
          } else {                               // it sputters out with a sizzle
            if (l.powered) { zap(A, 0.55 * vol(game, l.pos)); sparks(game, l.pos, 12, false); }
            BM.disBreakLight(l);
          }
        }
      }
    }
  } else if (WL.m.size) {
    // the water has gone: give the wiring a little while to dry, then every fitting is put right
    WL.dryT += dt;
    if (WL.dryT > 6) { WL.m.clear(); WL.dryT = 0; if (BM.disRepairLights) BM.disRepairLights(game); }
  }
};
})();
