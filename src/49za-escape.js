/* ==========================================================================
   BLACKTHORN MANOR — THE ESCAPE: TRAPPED, KEYS, TOOLS, THE PLAN, A HINT,
   THE JOURNAL
   - The house traps you: once you are in the hall, the front doors swing
     shut by themselves and the lock turns. Every outer door of the house is
     locked. The house lets you go when the gate motor runs (or you find the
     house keys, in the drawer of the writing desk in the drawing room).
     The cellar storm doors, bolted from inside, are the other way out.
   - Keys hidden round the house, each on a tag: the coach house key and the
     ice house key on the hooks in the kitchen; the chapel key in the pocket
     of the green coat on the hall stand; the house keys in the desk drawer.
   - The coach house is locked, its doors down: the wheel and the battery are
     inside it.
   - Changing the wheel needs a jack (in the coach house) and a wheel brace
     (in the stables' tack room). They go in your pockets, not your hands.
   - A plan of the house hangs on the library wall, with Eleanor's notes in
     the margins: it says where everything is.
   - Q: a clue, if you are stuck. J: the journal, every document you have
     read, to read again.
   Kept easy: the objective and the hint always say where the next thing is.
   ========================================================================== */
(function () {
'use strict';
const BM = window.BM;
const G = BM.G;

const KEYS = {
  'house keys': { tag: 'HOUSE', where: 'in the drawer of the writing desk in the drawing room' },
  'coach house key': { tag: 'COACH HOUSE', where: 'on the hooks in the kitchen' },
  'ice house key': { tag: 'ICE HOUSE', where: 'on the hooks in the kitchen' },
  'chapel key': { tag: 'CHAPEL', where: 'in the pocket of the green coat on the hall stand' },
};
const LOCKED_AT_START = { 'garage-side-door': 'coach house key', 'annexe-door': 'coach house key', 'chapel-door': 'chapel key', 'icehouse-door': 'ice house key' };
const HOUSE_DOORS = ['front-doors', 'kitchen-door', 'yard-door', 'back-door'];
BM.ESCAPE_KEYS = KEYS;

/* a small iron key on a ring, with a buff paper tag */
function keyMesh(B, x, y, z, ry, hang) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry || 0; B.root.add(g);
  B.box('iron', 0, hang ? -0.05 : 0.005, 0, 0.012, hang ? 0.09 : 0.01, hang ? 0.01 : 0.09, 0, g);
  B.mesh(G.ring, 'iron', 0, hang ? 0.005 : 0.006, hang ? 0 : -0.05, 0.035, 0.035, 0.035, 0, g).rotation.x = hang ? 0 : -Math.PI / 2;
  B.box('iron', 0.012, hang ? -0.085 : 0.005, hang ? 0 : 0.035, 0.02, hang ? 0.018 : 0.01, hang ? 0.01 : 0.018, 0, g);
  B.box('paper', 0.03, hang ? -0.03 : 0.004, hang ? 0.012 : -0.06, 0.035, hang ? 0.055 : 0.004, hang ? 0.004 : 0.055, 0, g);
  g.traverse(o => { o.userData.dynamic = true; o.matrixAutoUpdate = true; });
  return g;
}
/* the plan of the house, drawn on a sheet: the rooms, and her pencil in the margins */
function planTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 360;
  const g = c.getContext && c.getContext('2d');
  if (g) {
    g.fillStyle = '#e6dcc0'; g.fillRect(0, 0, 512, 360);
    g.strokeStyle = '#3a3a5a'; g.lineWidth = 3; g.strokeRect(40, 60, 432, 250);
    g.lineWidth = 1.5;
    for (const [x0, y0, x1, y1] of [[40, 160, 472, 160], [40, 210, 472, 210], [160, 60, 160, 310], [352, 60, 352, 310], [210, 160, 210, 310], [302, 160, 302, 310]]) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
    g.fillStyle = '#2a2a4a'; g.font = '13px serif';
    for (const [t, x, y] of [['KITCHEN', 62, 110], ['PANTRY', 62, 140], ['STAIR HALL', 180, 110], ['LIBRARY', 380, 110], ['DINING', 62, 260], ['HALL', 236, 260], ['DRAWING ROOM', 362, 260], ['SITTING', 170, 190], ['BATH', 320, 190]]) g.fillText(t, x, y);
    g.font = 'bold 18px serif'; g.fillText('BLACKTHORN MANOR — GROUND FLOOR', 90, 40);
    g.fillStyle = '#8a2a20'; g.font = 'italic 13px serif';
    for (const [t, x, y] of [['keys — hooks →', 60, 78], ['the switch is in the CELLAR', 170, 150], ['house keys: the desk drawer!', 350, 300], ['green coat — chapel', 236, 300]]) g.fillText(t, x, y);
    g.save(); g.translate(492, 80); g.rotate(Math.PI / 2); g.fillText('jack: coach house · brace: tack room', 0, 0); g.restore();
    g.strokeStyle = '#8a2a20'; g.beginPath(); g.arc(400, 285, 22, 0, 7); g.stroke();
  }
  return new THREE.CanvasTexture(c);
}

BM.buildEscape = function (B, game) {
  const E = game.esc = { keys: new Set(), tools: new Set(), trapped: false, released: false, garageLocked: true, said: {}, meshes: {} };
  const P = B.phys;
  B.zone = 'mansion'; B.levelName = 'ground';

  /* ---- doors locked from the start ---- */
  for (const d of game.B.doors) if (LOCKED_AT_START[d.id]) d.lock = LOCKED_AT_START[d.id];
  // the coach house: both doors down and locked
  for (const gd of game.garageDoors || []) { gd.open = false; gd.t = 0; gd.moving = false; gd.wall.enabled = true; }
  for (const id of ['garage-door-out', 'garage-door-out-2']) {
    const it = B.interactables.find(i => i.id === id); if (!it) continue;
    const act = it.act; it.act = g => { if (BM.garageLocked(g)) { g.audio.rattle ? g.audio.rattle() : g.audio.click(); g.ui.say('Locked. The handle will not turn. A coach house like this will have its key ' + KEYS['coach house key'].where + '.', 5); return; } act(g); };
    const lab = it.label; it.label = () => BM.garageLocked(game) ? 'The garage door (locked)' : (typeof lab === 'function' ? lab() : lab);
  }

  /* ---- the keys ---- */
  const pickKey = (id, name, pos, n, label, mesh, say) => {
    E.meshes[name] = mesh;
    B.interactable({ id, label, pos, n, approachDist: 0.9, enabled: () => !E.keys.has(name),
      act: g => { E.keys.add(name); mesh.visible = false; g.audio.click(); g.audio.burst && g.audio.burst(g.audio.white, 'highpass', 6000, 1, 0.05, 0.002, 0.08); g.ui.say(say, 6); } });
  };
  // the kitchen hooks: a little board of brass hooks on the wall by the stair-hall door, keys on tags
  B.box('darkWood', -8.1, 1.62, -4.115, 0.5, 0.34, 0.03);
  for (let i = 0; i < 5; i++) B.box('brass', -8.3 + i * 0.1, 1.68, -4.14, 0.012, 0.012, 0.04);
  B.mesh(G.plane, BM.labelMat('KEYS', { w: 128, h: 32, size: 20, bg: '#3a2a1a', fg: '#d8c8a0' }), -8.1, 1.84, -4.13, 0.3, 0.075, 1, Math.PI);
  pickKey('key-coach', 'coach house key', [-8.2, 1.6, -4.2], [0, -1], 'Take the key tagged COACH HOUSE', keyMesh(B, -8.2, 1.68, -4.16, 0, true),
    'A heavy key on a buff tag, in the gatekeeper\'s capitals: COACH HOUSE. Both garage doors and the side door.');
  pickKey('key-icehouse', 'ice house key', [-8.0, 1.6, -4.2], [0, -1], 'Take the key tagged ICE HOUSE', keyMesh(B, -8.0, 1.68, -4.16, 0, true),
    'A long old key, the tag gone soft with damp: ICE HOUSE. Down the path beyond the stables.');
  // the green coat on the hall stand: a key in its pocket
  pickKey('key-chapel', 'chapel key', [5.2, 1.3, 11.05], [0, -1], 'Feel in the pocket of the green coat', keyMesh(B, 5.2, 1.26, 11.25, 0, true),
    'In the pocket, a hymn sheet folded small and a key on a black ribbon. The tag says CHAPEL, in a woman\'s hand.');
  E.meshes['chapel key'].visible = false;   // (it is in the pocket: you do not see it until you look)
  // the writing desk in the drawing room: the house keys in its drawer, the plan on top
  B.box('darkWood', 17.2, 0.68, 10.49, 0.5, 0.12, 0.03);
  B.box('brass', 17.2, 0.68, 10.47, 0.08, 0.02, 0.02);
  pickKey('key-house', 'house keys', [17.2, 0.72, 10.42], [0, -1], 'Open the desk drawer', keyMesh(B, 17.2, 0.69, 10.62, 0.3, false),
    'In the drawer, under a bundle of bills, a ring of keys on a tag marked HOUSE: front doors, kitchen, back doors. The way out.');
  // the plan: pinned to the panelling on the library wall in a plain frame
  B.box('darkWood', 6.13, 1.62, 0.1, 0.04, 0.72, 1.0);
  B.mesh(G.plane, new THREE.MeshPhongMaterial({ map: planTexture(), shininess: 4 }), 6.156, 1.62, 0.1, 0.92, 0.65, 1, Math.PI / 2);
  B.readable('house-plan', 'A plan of the house', [
    'A surveyor\'s plan of the ground floor, 1931, pinned flat under a glass paperweight. Someone has been over it in red pencil.',
    'Over the kitchen: "keys on the hooks by the door — COACH HOUSE, ICE HOUSE. Father keeps the HOUSE keys in the writing desk in the drawing room, drawer on the right."',
    'In the stair hall, ringed twice: "the GATE switch is in the CELLAR, by the boiler. On the house supply. He thinks I don\'t know."',
    'Down the margin: "If the car won\'t go — the jack is in the coach house by the bench. The wheel brace hangs in the tack room at the stables. The Rover\'s spare is by the garage doors."',
    'By the front door: "Chapel key — Mother\'s green coat, on the stand. She never took it off the ring."',
    'In the library, against the east wall, very small: "the red book. My place. Nobody knows but Grandfather and he is dead."',
    'At the bottom, smaller: "The doors shut by themselves now. They open again when the gates do. — E."',
  ].join('\n\n'), [6.16, 1.62, 0.1], [1, 0], { visual: false });

  /* ---- the tools: the jack by the coach house bench, the wheel brace in the tack room ---- */
  const tool = (id, name, pos, n, label, build, say) => {
    const g = new THREE.Group(); g.position.set(pos[0], pos[1], pos[2]); B.root.add(g); build(g); g.traverse(o => { o.userData.dynamic = true; o.matrixAutoUpdate = true; });
    E.meshes[name] = g;
    B.interactable({ id, label, pos: [pos[0], pos[1] + 0.2, pos[2]], n, approachDist: 0.95, enabled: () => !E.tools.has(name),
      act: gm => { E.tools.add(name); g.visible = false; gm.audio.clunk ? gm.audio.clunk(0.4) : gm.audio.click(); gm.ui.say(say, 5); } });
  };
  tool('jack', 'jack', [35.0, 0.05, -4.35], [1, 0], 'Take the jack', g => {
    B.box('garageGreen', 0, 0.06, 0, 0.5, 0.1, 0.18, 0, g); B.box('metalDark', 0.1, 0.16, 0, 0.12, 0.14, 0.1, 0, g); B.box('metalDark', 0.1, 0.25, 0, 0.16, 0.03, 0.12, 0, g);
    B.box('iron', -0.38, 0.1, 0, 0.5, 0.025, 0.025, 0, g);
  }, 'A little scissor jack, green paint and rust. It goes in your coat pocket — just.');
  B.box('iron', -55.12, 1.515, -1.1, 0.04, 0.012, 0.012);                                               // (the nail it hangs on)
  tool('wheel-brace', 'wheel brace', [-55.105, 1.25, -1.1], [-1, 0], 'Take the wheel brace', g => {
    g.rotation.z = Math.PI / 2;
    B.box('iron', 0, 0.015, 0, 0.5, 0.025, 0.025, 0, g); B.box('iron', 0, 0.015, 0, 0.025, 0.025, 0.5, 0, g);
    for (const e of [-1, 1]) { B.box('iron', e * 0.25, 0.015, 0, 0.05, 0.04, 0.04, 0, g); B.box('iron', 0, 0.015, e * 0.25, 0.04, 0.04, 0.05, 0, g); }   // a socket on each arm
  }, 'A cross-shaped wheel brace, four sizes of socket. Somebody wrote ROVER on it in white paint.');
  B.levelName = 'ground'; B.room = null;

  /* the objective and the hint know about all this */
  const base = game.objective.bind(game);
  game.objective = () => BM.escapeObjective(game, base());
  game.useDoor = d => BM.useDoor(game, d);
};

BM.garageLocked = g => !!(g.esc && g.esc.garageLocked && !g.esc.keys.has('coach house key'));
/* a door, with its lock */
BM.useDoor = function (game, d) {
  const E = game.esc;
  if (d.lock && !d.open && !d.moving) {
    if (!E.keys.has(d.lock)) {
      game.audio.rattle ? game.audio.rattle() : game.audio.click();
      const trap = HOUSE_DOORS.includes(d.id);
      game.ui.say(trap ? 'Locked. The handle turns but the door does not move — the lock turned on its own when the front doors shut. The house keys would open it' + (E.keys.size ? '' : '; or perhaps the house will let you go when the gates open') + '.'
        : 'Locked. The tag for this one says ' + KEYS[d.lock].tag + ': the key is ' + KEYS[d.lock].where + '.', 6);
      return;
    }
    game.ui.say('The ' + d.lock + ' turns, stiff, and the lock gives.', 3);
    d.lock = null;
  }
  game.toggleDoor(d);
};

/* the objective, with what the car needs spelled out */
BM.escapeNeeds = function (game) {
  const E = game.esc, need = [];
  if (!game.spare.fitted && !game.spare.taken && BM.garageLocked(game)) need.push('the coach house key (' + KEYS['coach house key'].where + ')');
  if (!game.spare.fitted) {
    if (!E.tools.has('jack')) need.push('the jack (in the coach house, by the bench)');
    if (!E.tools.has('wheel brace')) need.push('the wheel brace (in the tack room at the stables)');
  }
  return need;
};
BM.escapeObjective = function (game, base) {
  const E = game.esc; if (!E || game.story.ended) return base;
  if (E.trapped && !E.released && E.trapT !== undefined && game.time - E.trapT < 25 && !game.grid.live('main')) return 'The front doors have shut and locked themselves behind you. You are in the house now. Find the fuse board, and a way out.';
  if (/garage|wheel|car needs/.test(base)) { const n = BM.escapeNeeds(game); if (n.length) return base + ' To change the wheel you also need ' + n.join(', ') + '.'; }
  return base;
};

/* Q: a clue — the next thing to do, and exactly where it is */
BM.escapeHint = function (game) {
  const E = game.esc, g = game.grid, s = game.story, gates = game.gates, p = game.player;
  let h = BM.waterHint ? BM.waterHint(game) : null;
  if (h) {}
  else if (!g.lodge) h = s.phoneTried ? 'The lodge main switch is on the left wall inside the lodge, by the gates.' : 'Go into the gatekeeper\'s lodge, to the left of the gates: there is a telephone.';
  else if (!gates.open && !gates.lockedIn && !gates.escaping) h = 'In the lodge, open the grey box on the wall and pull the gate release.';
  else if (!gates.lockedIn && !gates.escaping) h = 'Walk up the drive to the house and in at the front doors.';
  else if (!game.frontDoors.opened) h = 'The front doors are at the top of the steps, in the middle of the house.';
  else if (!g.live('main') && !g.stormHasTripped) h = 'The fuse board is in the pantry: through the kitchen, at the back of the house on the left (west). Throw MAIN.';
  else if (g.tripped) h = 'The storm tripped MAIN. Back to the pantry fuse board, and throw MAIN again.';
  else if (!s.journalRead) h = 'Eleanor\'s journal is in the attic: up the main stairs, through her rooms on the left, and up the ladder.';
  else if (!gates.escaping) h = 'The gate motor switch is in the cellar, by the boiler: the cellar stairs are off the back of the stair hall. The CELLAR circuit must be on.';
  else {
    const n = BM.escapeNeeds(game);
    if (n.length) h = 'Next: ' + n[0] + '.';
    else if (!game.spare.fitted) h = game.carry === 'spare wheel' ? 'Take the spare down the drive to your car by the lane, and fit it.' : 'The Rover\'s spare wheel leans by the doors inside the coach house.';
    else if (!game.battery.fitted) h = game.carry === 'battery' ? 'Take the battery down to your car.' : 'The battery is on charge on the coach house bench.';
    else h = 'Get in the car.';
  }
  if (E && E.trapped && !E.released && game.zoneAt(p.x, p.y, p.z) === 'house' && /lodge|drive/.test(h)) h += ' (You are locked in: the house keys are in the drawing-room desk drawer.)';
  game.ui.say('Clue: ' + h, 9);
  return h;
};

/* J: the journal — every document you have read, to read again */
BM.openJournal = function (game) {
  const ui = game.ui, read = game.story.read;
  const docs = game.B.readables.filter(r => read.has(r.id));
  ui.mode = 'journal'; ui.el.panel.style.display = 'block'; ui.el.panelTitle.textContent = 'JOURNAL — WHAT YOU HAVE READ';
  game.journal = { docs, sel: Math.min(game.journal ? game.journal.sel : 0, Math.max(0, docs.length - 1)) };
  BM.renderJournal(game);
};
BM.renderJournal = function (game) {
  const J = game.journal, ui = game.ui, E = game.esc;
  const have = E ? [...E.keys].map(k => k).concat([...E.tools]) : [];
  ui.el.panelBody.style.fontSize = '13px';
  ui.el.panelBody.innerHTML = (J.docs.length ? J.docs.map((r, i) => `<div class="row" style="${i === J.sel ? 'background:rgba(255,220,160,.15)' : ''}"><span class="key">${i < 9 ? i + 1 : ''}</span><span>${r.title}</span></div>`).join('') : '<div class="row"><span>Nothing read yet.</span></div>') +
    `<div class="hint" style="margin-top:8px">In your pockets: ${have.length ? have.join(', ') : 'nothing yet'}${game.carry ? ' · in your hands: the ' + game.carry : ''}</div>` +
    '<div class="hint">↑ ↓ to choose · Enter to read · 1–9 to jump · J or Esc to close</div>';
};
BM.journalKey = function (game, code) {
  const J = game.journal, ui = game.ui;
  if (code === 'KeyJ' || code === 'Escape' || code === 'KeyE') { ui.close(); return; }
  if (!J.docs.length) return;
  if (code === 'ArrowUp' || code === 'KeyW') J.sel = (J.sel - 1 + J.docs.length) % J.docs.length;
  else if (code === 'ArrowDown' || code === 'KeyS') J.sel = (J.sel + 1) % J.docs.length;
  else { const i = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9'].indexOf(code); if (i >= 0 && i < J.docs.length) J.sel = i; else if (code !== 'Enter' && code !== 'Space') return; else { ui.close(); ui.read(J.docs[J.sel]); game.journalBack = true; return; } }
  BM.renderJournal(game);
};

/* the trap, and the house letting go */
BM.updateEscape = function (game, dt) {
  const E = game.esc; if (!E || game.world === 'modern') return;
  const p = game.player, fd = game.frontDoors;
  // a moment after you step into the hall, the doors swing shut behind you
  const inHall = !E.trapped && game.gates.lockedIn && fd.opened && game.zoneAt(p.x, p.y, p.z) === 'house' && p.y > -1 && p.y < 3 && p.z < 11.2 && !game.inDoorway(fd);
  E.inT = inHall ? (E.inT || 0) + dt : 0;
  if (inHall && E.inT > 1.2) {
    E.trapped = true; E.trapT = game.time;
    for (const d of game.B.doors) if (HOUSE_DOORS.includes(d.id) && !E.keys.has('house keys')) { d.lock = 'house keys'; if (d.open && !d.moving && !game.inDoorway(d)) game.toggleDoor(d); }
    game.audio.gateBang && game.audio.gateBang(0.6);
    game.ui.say('Behind you the front doors swing shut on their own, hard. The bang goes up through the whole house — and then, quite clearly, the key turns in the lock.', 7);
  }
  if (E.trapped && !E.released && game.gates.escaping) {
    E.releaseT = (E.releaseT || 0) + dt;
    if (E.releaseT > 3) {
      E.released = true;
      for (const d of game.B.doors) if (HOUSE_DOORS.includes(d.id) && d.lock === 'house keys') d.lock = null;
      if (!fd.open && !fd.moving && !game.inDoorway(fd)) game.toggleDoor(fd);
      game.ui.say('Somewhere above you, all through the house, locks turn back one after another. The house is letting you go.', 6);
    }
  }
  if (game.journalBack && game.ui.mode === null) { game.journalBack = false; BM.openJournal(game); }
};

/* the car: the wheel needs the jack and the brace */
BM.wheelTools = function (game) {
  const E = game.esc; if (!E) return true;
  const miss = ['jack', 'wheel brace'].filter(t => !E.tools.has(t));
  if (!miss.length) return true;
  game.audio.click();
  game.ui.say('You kneel by the flat with the spare — and there is nothing to lift the car with, nothing to undo the nuts. You need ' + miss.map(t => t === 'jack' ? 'the jack (in the coach house, by the bench)' : 'a wheel brace (in the tack room at the stables)').join(' and ') + '.', 7);
  return false;
};

/* save and load */
BM.escapeSave = g => g.esc ? { keys: [...g.esc.keys], tools: [...g.esc.tools], trapped: g.esc.trapped, released: g.esc.released, locks: g.B.doors.filter(d => d.lock).map(d => [d.id, d.lock]) } : null;
BM.escapeLoad = function (g, s) {
  const E = g.esc; if (!E || !s) return;
  s.keys.forEach(k => E.keys.add(k)); s.tools.forEach(t => E.tools.add(t));
  E.trapped = s.trapped; E.released = s.released;
  const L = new Map(s.locks);
  for (const d of g.B.doors) d.lock = L.get(d.id) || null;
  for (const [n, m] of Object.entries(E.meshes)) if (E.keys.has(n) || E.tools.has(n)) m.visible = false;
};
})();
