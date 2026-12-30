/* ==========================================================================
   BLACKTHORN MANOR — HAUNTINGS AND SECRETS
   - A doll's house of the manor in the nursery: its tiny windows light as
     the real rooms are lit. Once, one of them lights in a room you have not
     been into yet.
   - The hall telephone rings, once, a long while into the night. The line
     has been dead for fifty years, and every clock in the house has stopped
     at three.
   - The piano in the drawing room plays a few notes by itself — rarely —
     and stops when you come in.
   - A secret passage: pull the red book on the library bookcase and the
     whole bookcase swings out; behind it an iron ladder drops into a hidden
     room in the cellar, walled off from the billiard room. Eleanor's place.
   - The portraits in the gallery change, subtly, when you are not looking:
     eyes closed, eyes turned towards you. They go back when you look away.
   - On foggy nights, will-o'-the-wisps drift low over the lake; they fade
     as you come near.
   (The rare ones only happen in play, not in the automated tests, unless
   the game is started with events on.)
   ========================================================================== */
(function () {
'use strict';
const BM = window.BM;
const G = BM.G;

const DOLL = { x: 11.0, z: -6.3, y: 4.2 };
const PHONE = { x: -4.3, y: 0.97, z: 11.05 };
const PIANO = { x: 10.2, z: 5.4 };
const BC = { x0: 17.3, x1: 17.8, z0: -3.7, z1: -1.5 };          // the library bookcase that is a door
const HIDE = { x0: 15.6, x1: 17.72, z0: -3.9, z1: -1.3, y: -3.2 };  // the hidden room under it
const live = g => !g.headless || (g.opts && g.opts.events);
const roomOf = (x, y, z) => { for (const r of BM.MANOR_ROOMS || []) if (x > r[2] && x < r[3] && z > r[4] && z < r[5] && y > r[6] - 0.5 && y < r[7]) return r[0]; return null; };

BM.buildSecrets = function (B, game) {
  const S = game.secrets = { visited: new Set(), visT: 0, doll: null, phone: { done: false, ringing: false, t: 0, inT: 0, ringT: 0 }, piano: { n: 0, t: 0, nextAt: 260, playing: null }, book: { open: false, t: 0 }, portraits: [], wisps: [] };
  const P = B.phys;
  B.zone = 'mansion';

  /* ================= THE DOLL'S HOUSE ================= */
  B.levelName = 'upper'; B.room = 'nursery';
  { const x = DOLL.x, z = DOLL.z, y = DOLL.y;
    B.furniture('wood', x, z, y, 0.75, 0.62, 1.5, 'toy table');
    const ty = y + 0.62, w = 1.3, d = 0.5, h = 0.8;   // the house faces west, the way you come in
    B.boxE('plaster', x - d / 2, x + d / 2, ty, ty + h, z - w / 2, z + w / 2);
    B.boxE('brick', x - d / 2 - 0.005, x - d / 2, ty, ty + 0.06, z - w / 2, z + w / 2);
    { const r = B.mesh(G.wedge, 'slate', x, ty + h, z, d + 0.06, 0.32, w + 0.06); r.rotation.y = Math.PI / 2; r.updateMatrix(); }
    for (const dz of [-0.45, 0.45]) B.box('brick', x + 0.05, ty + h + 0.12, z + dz, 0.08, 0.3, 0.08);   // (rising out of the roof)
    B.box('darkWood', x - d / 2 - 0.008, ty + 0.11, z, 0.01, 0.2, 0.12);   // the front door
    const rows = [[ty + 0.2, ['dining', 'hall', 'drawing']], [ty + 0.48, ['bedroom1', 'upper corridor', 'bedroom2']], [ty + 0.74, ["eleanor's attic"]]];
    S.doll = { windows: [], t: 0, ghost: null, done: false };
    for (const [wy, rooms] of rows) rooms.forEach((room, i) => {
      const wz = rooms.length === 1 ? z : z + (i - 1) * 0.4;
      B.box('darkWood', x - d / 2 - 0.004, wy, wz, 0.008, 0.15, 0.12);
      const m = new THREE.MeshBasicMaterial({ color: 0x0c0a08 });
      const pane = B.box(m, x - d / 2 - 0.009, wy, wz, 0.004, 0.12, 0.09); pane.userData.dynamic = true;
      B.box('darkWood', x - d / 2 - 0.012, wy, wz, 0.003, 0.12, 0.01);
      S.doll.windows.push({ room, mat: m, lit: false, pos: { x: x - d / 2, y: wy, z: wz } });
    });
  }

  /* ================= THE HALL TELEPHONE ================= */
  B.levelName = 'ground'; B.room = 'hall';
  B.interactable({ id: 'hall-phone', label: () => S.phone.ringing ? 'Answer the telephone' : 'The telephone', pos: [PHONE.x, PHONE.y, PHONE.z - 0.1], n: [0, -1], act: g => BM.hallPhone(g) });

  /* ================= THE SECRET PASSAGE ================= */
  B.room = 'library';
  // (the library steps stood in front of it: they go to the other side of the room, out of the way of the ladder)
  { const st = P.walls.find(w => w.tag === 'library steps'); if (st) { const dx = -6;
      B.root.children.forEach(m => { if (m.isMesh && m.position.x > st.x0 - 0.05 && m.position.x < st.x1 + 0.05 && m.position.z > st.z0 - 0.05 && m.position.z < st.z1 + 0.05 && m.position.y < st.y1 + 0.1) { m.position.x += dx; m.updateMatrix(); } });
      st.x0 += dx; st.x1 += dx; P._insert(P.wgrid, st, st.x0, st.x1, st.z0, st.z1); } }
  // the bookcase and everything on it go onto a hinge at its north end, so it can swing out into the room
  const hinge = new THREE.Group(); hinge.position.set(BC.x0, 0, BC.z1); B.root.add(hinge);
  const moving = [];
  B.root.children.forEach(m => { if (!m.isMesh) return; const p = m.position; if (p.x > BC.x0 - 0.06 && p.x < BC.x1 + 0.02 && p.z > BC.z0 - 0.02 && p.z < BC.z1 + 0.02 && p.y > -0.05 && p.y < 3.5) moving.push(m); });
  for (const m of moving) { m.position.x -= BC.x0; m.position.z -= BC.z1; hinge.add(m); }
  // the red book that is a lever
  const book = B.box('fabricRed', 0.02, 1.38, -0.8, 0.05, 0.27, 0.05, 0, hinge);
  hinge.traverse(o => { o.userData.dynamic = true; o.matrixAutoUpdate = true; });
  S.book.hinge = hinge; S.book.wall = P.walls.find(w => w.kind === 'furniture' && w.tag === 'bookcase' && Math.abs(w.x0 - BC.x0) < 0.05 && Math.abs(w.z0 - BC.z0) < 0.05);
  S.book.openWall = P.addWall(15.1, 17.3, -2.0, -1.5, 0, 3.4, { kind: 'furniture', tag: 'bookcase (open)', enabled: false });
  S.book.holeWall = P.addWall(17.32, 17.8, -3.55, -1.65, 0, 0.4, { kind: 'furniture', tag: 'the hidden ladder', enabled: false });
  // the shaft behind it: a black drop in the floor, iron rungs going down into it
  const shaft = S.book.shaft = new THREE.Group(); B.root.add(shaft); shaft.visible = false;
  B.boxE(BM.Basic(0x030303), 17.32, 17.78, 0.004, 0.012, -3.55, -1.65, shaft);
  for (let i = 0; i < 4; i++) { B.box('iron', 17.7, -0.05 - i * 0.28, -2.6, 0.03, 0.025, 0.5, 0, shaft); for (const e of [-1, 1]) B.box('iron', 17.75, -0.05 - i * 0.28, -2.6 + e * 0.2375, 0.1, 0.025, 0.025, 0, shaft); }   // (staples, let into the wall)
  shaft.traverse(o => { o.userData.dynamic = true; });
  B.interactable({ id: 'secret-book', label: () => S.book.open ? 'The red book (it is a lever)' : 'A red book that will not come off the shelf', pos: [BC.x0 - 0.03, 1.38, -2.3], n: [-1, 0], act: g => BM.secretBook(g) });
  const down = { x: 16.4, y: HIDE.y, z: -2.6 }, up = { x: 16.7, y: 0, z: -2.8 };
  B.interactable({ id: 'secret-ladder-down', kind: 'ladder', label: 'Climb down the hidden ladder', pos: [17.5, 0.5, -2.6], n: [-1, 0], approachDist: 0.9, enabled: () => S.book.open,
    requires: () => S.book.open, links: [down], act: g => { g.climb(down, Math.PI / 2); if (!S.hideSaid) { S.hideSaid = true; g.ui.say('Down a narrow shaft in the thickness of the wall, into a room that is on no plan of the house. Brick on four sides. It is very cold.', 7); } } });
  /* the hidden room: walled off in the corner of the billiard room, brick from outside */
  B.levelName = 'cellar'; B.room = 'hidden room';
  const wall = (x0, x1, z0, z1) => B.solid('brick', x0, x1, HIDE.y, -0.2, z0, z1, { kind: 'wall', tag: 'wall' });
  wall(HIDE.x0 - 0.2, HIDE.x0, HIDE.z0 - 0.2, HIDE.z1 + 0.2); wall(HIDE.x0, HIDE.x1, HIDE.z0 - 0.2, HIDE.z0); wall(HIDE.x0, HIDE.x1, HIDE.z1, HIDE.z1 + 0.2);
  for (let i = 0; i < 11; i++) { const y = HIDE.y + 0.25 + i * 0.28; B.box('iron', 17.66, y, -2.6, 0.03, 0.025, 0.5); for (const e of [-1, 1]) B.box('iron', 17.73, y, -2.6 + e * 0.2375, 0.14, 0.025, 0.025); }   // the rungs up the wall: iron staples let into the brick
  B.interactable({ id: 'secret-ladder-up', kind: 'ladder', label: 'Climb the iron ladder', pos: [17.55, HIDE.y + 1.2, -2.6], n: [-1, 0], approachDist: 0.9, links: [up], act: g => g.climb(up, Math.PI) });
  // what she kept down here: a camp bed and a blanket, a little table, a candle stub, a biscuit tin, drawings pinned to the brick
  B.furniture('wood', 16.0, -3.4, HIDE.y, 0.7, 0.4, 0.9, 'camp bed'); B.box('fabricGreen', 16.0, HIDE.y + 0.42, -3.45, 0.66, 0.05, 0.86);
  B.furniture('darkWood', 15.95, -1.75, HIDE.y, 0.6, 0.7, 0.5, 'little table');
  B.mesh(G.cyl, 'cream', 16.05, HIDE.y + 0.76, -1.65, 0.05, 0.1, 0.05); B.mesh(G.sphere, BM.Basic(0x221100), 16.05, HIDE.y + 0.82, -1.65, 0.012, 0.02, 0.012);
  B.box('metal', 15.8, HIDE.y + 0.76, -1.85, 0.22, 0.1, 0.16);
  for (let i = 0; i < 3; i++) B.box('paper', 15.62, HIDE.y + 1.6 + (i % 2) * 0.25, -2.9 + i * 0.4, 0.004, 0.28, 0.21);
  B.readable('hidden-room', 'In the biscuit tin', 'Inside the tin, wrapped in a handkerchief: a key to the lodge, stolen; a train ticket to London, never used, dated 22 October 1974; and a note in pencil on a page torn from a school book.\n\n"If anyone finds this it means I got out. This was my room when theirs were not mine. Father had it bricked up from the cellar side when I was nine, after I hid down here for two days. He never knew Grandfather\'s ladder was still behind the books.\n\nI have left the lodge key for whoever comes next. — E."',
    [15.85, HIDE.y + 0.75, -1.85], [1, 0], { visual: false });
  B.levelName = 'ground'; B.room = null;

  game.openSecret = () => BM.openSecret(game);

  /* ================= THE PORTRAITS ================= */
  for (const seed of [11, 12, 13, 61, 62, 63, 64, 65, 66]) {
    const mat = BM.painting('portrait', seed); let mesh = null;
    B.root.traverse(m => { if (!mesh && m.isMesh && m.material === mat) mesh = m; });
    if (mesh) S.portraits.push({ mesh, mat, alt: null, changed: false, seen: 0 });
  }

  /* ================= THE WISPS ================= */
  const LK = BM.ESTATE_PLACES && BM.ESTATE_PLACES.LK;
  if (LK) {
    const root = B.zones.exterior;
    for (let i = 0; i < 4; i++) {
      const core = new THREE.MeshBasicMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
      const halo = new THREE.MeshBasicMaterial({ color: 0x5ab0d8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
      const g = new THREE.Group(); root.add(g);
      const c = new THREE.Mesh(G.sphere, core); c.scale.setScalar(0.09); g.add(c);
      const h = new THREE.Mesh(G.sphere, halo); h.scale.setScalar(0.5); g.add(h);
      g.traverse(o => { o.userData.dynamic = true; });
      const a = i / 4 * Math.PI * 2 + 0.4;
      S.wisps.push({ g, core, halo, a, r: 0.75 + (i % 2) * 0.12, ph: Math.random() * 10, v: 0, LK });
      g.visible = false;
    }
  }
};

/* the bookcase swings */
BM.secretBook = function (game) {
  const S = game.secrets.book;
  if (S.open || S.moving) { game.ui.say('The red book is fixed to a rod in the back of the shelf. The bookcase stands open.', 3); return; }
  S.moving = true; S.t = 0;
  game.audio.groan ? game.audio.groan() : game.audio.click();
  game.ui.say('You pull the red book — and it does not come out. It tips, on a rod, and something clunks inside the wall. The whole bookcase swings out on a hinge, books and all.', 7);
};
BM.openSecret = function (game) { const S = game.secrets.book; S.open = true; S.moving = false; S.t = 1; S.hinge.rotation.y = Math.PI / 2 * 0.92; if (S.wall) S.wall.enabled = false; S.openWall.enabled = true; S.holeWall.enabled = true; S.shaft.visible = true; };

/* the telephone */
BM.hallPhone = function (game) {
  const Ph = game.secrets.phone, A = game.audio;
  if (!Ph.ringing) { A.click(); game.ui.say(Ph.done ? 'You lift the receiver. Nothing at all now — not even the hiss.' : 'A heavy cream telephone. You lift the receiver: silence. The line has been dead for fifty years.', 4); return; }
  Ph.ringing = false; Ph.done = true;
  if (A.ctx) { A.burst(A.white, 'bandpass', 1800, 2, 0.08, 0.05, 2.5); A.burst(A.white, 'bandpass', 900, 4, 0.04, 0.5, 3.5, 1.5); }
  game.ui.say('You lift the receiver. A long hiss, like rain on a window, and far down the line a girl\'s voice, very small: "Is somebody there? Please — tell the gatekeeper I\'m still here." Then a click, and nothing.', 9);
};
BM.ringPhone = function (game) {
  const Ph = game.secrets.phone; if (Ph.done || Ph.ringing) return;
  Ph.ringing = true; Ph.ringT = 0; Ph.t = 0;
  game.ui.say('Downstairs in the hall, the telephone is ringing. The line has been dead for fifty years. And every clock in the house has stopped — at three o\'clock.', 8);
  if (game.longcase) game.longcase.stopped = true;
};

/* the piano, by itself */
const PHRASES = [[[64, 0], [62, 0.5], [60, 1], [62, 1.5], [64, 2], [64, 2.5], [64, 3]], [[57, 0], [60, 0.6], [64, 1.2], [62, 2.0], [60, 2.6], [59, 3.2], [57, 4.0]], [[69, 0], [67, 0.4], [65, 0.8], [64, 1.6], [62, 2.0], [64, 2.8]]];
BM.pianoPlays = function (game) {
  const A = game.audio, Pn = game.secrets.piano; if (!A.ctx || !A.pianoNote) { Pn.playing = { t: 0, dur: 4 }; return; }
  const bus = A.ctx.createGain(), p = game.player, d = Math.hypot(p.x - PIANO.x, p.z - PIANO.z);
  bus.gain.value = Math.max(0.15, 1 - d / 22) * 0.8; bus.connect(A.master);
  const ph = PHRASES[Pn.n % PHRASES.length];
  for (const [m, t] of ph) A.pianoNote(m, t * 0.7, 0.4, bus);
  Pn.playing = { t: 0, dur: ph[ph.length - 1][1] * 0.7 + 2, bus };
  Pn.n++;
  if (!Pn.said) { Pn.said = true; game.ui.say('From the drawing room, a few notes on the piano: slow and careful, like a child practising.', 6); }
};

/* the portraits: a changed copy, drawn over the painting */
function portraitAlt(P, kind) {
  const src = P.mat.map.image, c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
  const g = c.getContext && c.getContext('2d'); if (!g) return null;
  g.drawImage(src, 0, 0);
  const E = P.mat.userData.sitter; if (!E) return null;
  for (const [ex, ey] of E.eyes) {
    const r = E.er; let skin = 'rgb(150,110,80)';
    try { const d = g.getImageData(Math.round(ex), Math.round(ey + r * 1.5), 1, 1).data; skin = `rgb(${d[0]},${d[1]},${d[2]})`; } catch (e) { /* (no pixels in the test stub) */ }
    g.fillStyle = skin; g.beginPath(); g.ellipse(ex, ey, r * 1.25, r * 0.75, 0, 0, 7); g.fill();
    g.strokeStyle = 'rgba(40,20,15,0.9)'; g.lineWidth = Math.max(0.9, r * 0.22);
    if (kind === 'closed') { g.beginPath(); g.moveTo(ex - r * 1.05, ey); g.quadraticCurveTo(ex, ey + r * 0.55, ex + r * 1.05, ey); g.stroke(); }
    else {                                                              // looking hard to one side
      g.fillStyle = 'rgba(214,204,184,1)'; g.beginPath(); g.ellipse(ex, ey, r, r * 0.52, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(15,8,5,1)'; g.beginPath(); g.arc(ex + kind * r * 0.55, ey, r * 0.42, 0, 7); g.fill();
      g.beginPath(); g.moveTo(ex - r * 1.05, ey + r * 0.05); g.quadraticCurveTo(ex, ey - r * 0.78, ex + r * 1.05, ey + r * 0.05); g.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  const m = P.mat.clone(); m.map = t; m.userData.unique = true;
  return m;
}

BM.updateSecrets = function (game, dt) {
  const S = game.secrets; if (!S || game.world === 'modern') return;
  const p = game.player, A = game.audio, g = game.grid, inHouse = game.zoneAt(p.x, p.y, p.z) === 'house';
  /* where you have been */
  S.visT += dt; if (S.visT > 0.5) { S.visT = 0; const r = roomOf(p.x, p.y, p.z); if (r) S.visited.add(r); }
  /* the doll's house windows follow the real rooms */
  const D = S.doll; D.t += dt;
  if (D.t > 0.3 && Math.abs(p.y - 4.2) < 2 && Math.hypot(p.x - DOLL.x, p.z - DOLL.z) < 12) {
    D.t = 0;
    for (const w of D.windows) {
      const lit = g.lights.some(l => l.room === w.room && l.intensity > 0.05) || (D.ghost && D.ghost.w === w);
      if (lit !== w.lit) { w.lit = lit; w.mat.color.setHex(lit ? 0xffc870 : 0x0c0a08); }
    }
    // once: a window lights in a room you have not been in
    const near = Math.hypot(p.x - DOLL.x, p.z - DOLL.z) < 2.6;
    if (!D.done && near && live(game)) {
      const dark = D.windows.filter(w => !w.lit && !S.visited.has(w.room));
      if (dark.length) { D.done = true; D.ghost = { w: dark[Math.floor(Math.random() * dark.length)], t: 0 }; game.ui.say('In the doll\'s house, one little window lights up — a room you have not been into. Then, while you watch, it goes out again.', 7); }
    }
  }
  if (D.ghost) { D.ghost.t += dt; if (D.ghost.t > 6) D.ghost = null; }
  /* the telephone rings, once, a long while into the night */
  const Ph = S.phone;
  if (inHouse && game.gates.lockedIn) Ph.inT += dt;
  if (!Ph.done && !Ph.ringing && live(game) && Ph.inT > 420 && p.y > -1 && !game.outro && !(game.flood && game.flood.rising)) BM.ringPhone(game);
  if (Ph.ringing) {
    Ph.ringT += dt; Ph.t += dt;
    const cyc = Ph.t % 3, on = cyc < 0.4 || (cyc > 0.6 && cyc < 1.0);
    if (on && A.ctx && (Ph.last === undefined || Ph.t - Ph.last > 0.05)) { Ph.last = Ph.t; const v = Math.max(0.04, 1 - Math.hypot(p.x - PHONE.x, p.y - PHONE.y, p.z - PHONE.z) / 30) * 0.05; A.tone('square', 400, 400, v, 0.002, 0.05); A.tone('square', 450, 450, v * 0.8, 0.002, 0.05); }
    if (Ph.ringT > 40) { Ph.ringing = false; Ph.done = true; if (game.longcase) game.longcase.stopped = false; }
  }
  /* the piano, by itself */
  const Pn = S.piano, inDrawing = p.y > -1 && p.y < 3 && p.x > 6.1 && p.x < 17.8 && p.z > 4.1 && p.z < 11.8;
  if (inHouse) Pn.t += dt;
  if (Pn.playing) {
    Pn.playing.t += dt;
    if (inDrawing && !Pn.playing.stopped) { Pn.playing.stopped = true; if (Pn.playing.bus) Pn.playing.bus.gain.setTargetAtTime(0, A.ctx.currentTime, 0.05); game.ui.say('The notes stop the moment you come in. The piano stands under its dust sheet, as it has for fifty years.', 6); }
    if (Pn.playing.t > Pn.playing.dur) Pn.playing = null;
  } else if (live(game) && Pn.n < 3 && Pn.t > Pn.nextAt && inHouse && !inDrawing && p.y > -1 && p.y < 7 && Math.hypot(p.x - PIANO.x, p.z - PIANO.z) < 20 && !game.outro) {
    Pn.nextAt = Pn.t + 300 + Math.random() * 300; if (Math.random() < 0.6) BM.pianoPlays(game);
  }
  /* the bookcase swings out */
  const Bk = S.book;
  if (Bk.moving) {
    Bk.t = Math.min(1, Bk.t + dt / 2.6);
    const e = Bk.t * Bk.t * (3 - 2 * Bk.t); Bk.hinge.rotation.y = e * Math.PI / 2 * 0.92;
    if (Bk.t > 0.2 && Bk.wall) Bk.wall.enabled = false;
    if (Bk.t >= 1) { BM.openSecret(game); game.ui.say('Where it stood, a black slot in the floor along the wall, and iron rungs going down into it.', 5); }
  }
  /* the portraits: when you are in the gallery, one may change while it is behind you, and change back the same way */
  const inGallery = p.y > 3.5 && p.y < 8 && p.x > 6.1 && p.x < 17.8 && p.z > -3.9 && p.z < 3.9;
  if (inGallery && S.portraits.length) {
    const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw);
    for (const P of S.portraits) {
      const dx = P.mesh.position.x - p.x, dz = P.mesh.position.z - p.z, dist = Math.hypot(dx, dz) || 1, looking = (dx * fx + dz * fz) / dist > 0.5;
      if (P.changed && looking) P.seen += dt;
      if (P.changed && !looking && P.seen > 2.5) { P.changed = false; P.seen = 0; P.mesh.material = P.mat; }
      else if (!P.changed && !looking && live(game) && !S.portraits.some(q => q.changed) && Math.random() < dt * 0.015) {
        if (!P.alt) P.alt = portraitAlt(P, Math.random() < 0.5 ? 'closed' : (Math.random() < 0.5 ? -1 : 1));
        if (P.alt) { P.mesh.material = P.alt; P.changed = true; P.seen = 0; }
      }
    }
  }
  /* will-o'-the-wisps over the lake, on a foggy night */
  const fog = (game.night || game.chosenNight) === 'fog';
  for (const w of S.wisps) {
    const LK = w.LK, t = game.time + w.ph;
    const cycle = (Math.sin(t * 0.045) + Math.sin(t * 0.017 + w.ph)) * 0.5, want = fog && cycle > 0.15 ? Math.min(1, (cycle - 0.15) * 3) : 0;
    const x = LK.cx + Math.sin(w.a + t * 0.03) * LK.rx * w.r + Math.sin(t * 0.4) * 0.6, z = LK.cz + Math.cos(w.a + t * 0.025) * LK.rz * w.r + Math.cos(t * 0.33) * 0.6;
    const near = Math.hypot(p.x - x, p.z - z), shy = near < 14 ? Math.max(0, (near - 6) / 8) : 1;
    w.v += (want * shy - w.v) * Math.min(1, dt * 0.8);
    w.g.visible = w.v > 0.01;
    if (w.g.visible) { w.g.position.set(x, LK.y + 0.7 + Math.sin(t * 0.7) * 0.25, z); const fl = 0.75 + 0.25 * Math.sin(t * 9.3) * Math.sin(t * 3.1); w.core.opacity = 0.9 * w.v * fl; w.halo.opacity = 0.22 * w.v * fl; }
  }
};

BM.portraitChange = function (game, i, kind) { const P = game.secrets.portraits[i]; if (!P) return false; P.alt = P.alt || portraitAlt(P, kind || 'closed'); if (!P.alt) return false; P.mesh.material = P.alt; P.changed = true; P.seen = 0; return true; };
BM.secretsSave = g => g.secrets ? { open: g.secrets.book.open || g.secrets.book.moving, phone: g.secrets.phone.done, doll: g.secrets.doll.done, visited: [...g.secrets.visited], piano: g.secrets.piano.n } : null;
BM.secretsLoad = function (g, s) { const S = g.secrets; if (!S || !s) return; if (s.open) BM.openSecret(g); S.phone.done = s.phone; S.doll.done = s.doll; for (const r of s.visited || []) S.visited.add(r); S.piano.n = s.piano || 0; };
})();
