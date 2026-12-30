/* ==========================================================================
   BLACKTHORN MANOR — 6zg. THE WATER, ON ITS OWN SWITCHES
   The fountain on the turning circle, the waterfall at the pond and the
   pumps in the pool garden each have a switch on the side panel (WATER).
   They all run on the lodge supply. The pool's water itself (the stairs
   of white water, the six jets, the slide, the moving surfaces) is built
   with the pool garden (49g-pool.js); this file keeps the switches, and
   runs the pond's waterfall.
   ========================================================================== */
(function () {
'use strict';
const BM = window.BM;

BM.buildWaterSwitches = function (B, game) {
  const s = (game.menu && game.menu.settings) || {};
  game.waterSw = { fountain: s.waterFountain !== false, cascade: s.waterCascade !== false, pool: s.waterPool !== false };
  if (game.poolFx) game.waterFx = { jets: game.poolFx.jets };
};

/* what is running: the pumps need the lodge supply and their switch */
BM.waterRunning = function (game, which) { return game.grid.live('lodge') && !!(game.waterSw && game.waterSw[which]); };

BM.toggleWater = function (game, which) {
  const W = game.waterSw; W[which] = !W[which];
  const s = game.menu && game.menu.settings; if (s) { s['water' + which.charAt(0).toUpperCase() + which.slice(1)] = W[which]; game.menu.save && game.menu.save(); }
  game.audio.clunk && game.audio.clunk(0.5);
  const live = game.grid.live('lodge');
  const say = {
    fountain: W.fountain ? (live ? 'Out on the turning circle the fountain gurgles, coughs, and begins to play.' : 'The fountain is switched on — but there is no power at the lodge for its pump.') : 'The fountain sinks back into its bowls and stops.',
    cascade: W.cascade ? (live ? 'At the pond the waterfall starts to run again, over the rocks in two white steps.' : 'The waterfall pump is on — but there is no power to run it.') : 'The waterfall at the pond thins to a trickle and stops. The pond goes still.',
    pool: W.pool ? (live ? 'In the pool garden the pumps start: white water comes down the steps from the upper pool, and six jets leap out over the swimming pool in glassy arcs.' : 'The pool pumps are on — but there is no power at the lodge.') : 'The pool pumps run down. The jets fall back, the water stairs run dry, and both pools go flat.',
  }[which];
  game.ui.say(say, 4);
};

BM.updateWaterSwitches = function (game, dt, t) {
  if (!game.waterSwLoaded && game.menu && game.waterSw) {   // the switches as you left them last time
    game.waterSwLoaded = true; const s = game.menu.settings;
    for (const k of ['fountain', 'cascade', 'pool']) { const v = s['water' + k.charAt(0).toUpperCase() + k.slice(1)]; if (v !== undefined) game.waterSw[k] = v; }
  }
  const pd = game.pond;
  // the pond's waterfall
  if (pd) {
    const on = BM.waterRunning(game, 'cascade');
    pd.fallLevel = (pd.fallLevel === undefined ? (on ? 1 : 0) : pd.fallLevel) + ((on ? 1 : 0) - (pd.fallLevel || 0)) * Math.min(1, dt * (on ? 0.8 : 1.2));
    pd.fallOn = pd.fallLevel > 0.05;
    pd.fallMat.uniforms.level.value = pd.fallLevel;
    for (const s of pd.sheets) s.visible = pd.fallLevel > 0.01;
    pd.foam.visible = pd.fallLevel > 0.05; pd.foam.material.opacity *= pd.fallLevel;
    if (!pd.fallPos && pd.sheets[1]) pd.fallPos = pd.sheets[1].position.clone();
  }
};
})();
