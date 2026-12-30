/* ==========================================================================
   BLACKTHORN MANOR — 3. BUILDING BLOCKS
   One canonical geometry per primitive; size is always mesh.scale so the
   start-up pass can de-duplicate and instance. Materials map textures in
   world space so scaled boxes never stretch their texture.
   ========================================================================== */
(function () {
'use strict';
const BM = window.BM;

/* ---------------- canonical geometry ---------------- */
const G = BM.G = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 16),
  post: new THREE.CylinderGeometry(0.5, 0.5, 1, 8),
  sphere: new THREE.SphereGeometry(0.5, 14, 10),
  lowSphere: new THREE.SphereGeometry(0.5, 7, 5),
  cone: new THREE.ConeGeometry(0.5, 1, 10),
  plane: new THREE.PlaneGeometry(1, 1),
  disc: new THREE.CircleGeometry(0.5, 24),
  ring: new THREE.RingGeometry(0.42, 0.5, 32),
};
G.ground = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
/* A wedge (triangular prism): length along x, base width along z, apex at the
   top. Base sits at y = 0. Gables, steep roofs and pointed arches. */
G.wedge = (function () {
  const A = [-0.5, 0, -0.5], B = [-0.5, 0, 0.5], C = [-0.5, 1, 0], D = [0.5, 0, -0.5], E = [0.5, 0, 0.5], F = [0.5, 1, 0];
  const tris = [A, B, C, D, F, E, B, E, F, B, F, C, A, C, F, A, F, D, A, D, E, A, E, B];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([].concat(...tris), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(tris.length * 2).fill(0), 2));
  g.computeVertexNormals();
  return g;
})();
G.pyramid = new THREE.ConeGeometry(0.5, 1, 4).rotateY(Math.PI / 4);   // square spires, pinnacles
G.spire = new THREE.ConeGeometry(0.5, 1, 8).rotateY(Math.PI / 8);     // octagonal tower spires
/* A grass blade: one tapering triangle, base on the ground, tip at y = 1 (drawn from both sides). */
G.blade = (function () { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.08, 1, 0, 0.5, 0, 0, -0.5, 0, 0, 0.08, 1, 0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0.25, 0, 1, 0.25, 0, 1, 0.25, 0, 1, -0.25, 0, 1, -0.25, 0, 1, -0.25], 3)); return g; })(); // both faces, lit like the ground
for (const k in G) G[k].userData.canonical = k;
/* A tier of a fir: a cone the size of G.cone (half a metre across at the foot, one high, centred), but made of boughs:
   seven of them, each a ridge running down from the top and drooping at its tip, with the tree drawn in between them.
   Stacked and turned against each other, tiers of it give a conifer its ragged edge. Closed underneath. */
G.fir = (function () {
  const N = 7, M = N * 2, pos = [], uv = [], idx = [];
  const ring = (t, rBough, rBetween, yBough, yBetween) => { const at = pos.length / 3; for (let i = 0; i <= M; i++) { const a = i / M * Math.PI * 2, bough = i % 2 === 0; pos.push(Math.sin(a) * (bough ? rBough : rBetween), bough ? yBough : yBetween, Math.cos(a) * (bough ? rBough : rBetween)); uv.push(i / M * 3, 1 - t); } return at; };
  const top = ring(0, 0, 0, 0.5, 0.5), mid = ring(0.5, 0.25, 0.17, 0.04, 0.09), rim = ring(1, 0.5, 0.29, -0.5, -0.33);
  for (let i = 0; i < M; i++) {
    idx.push(top + i, mid + i, mid + i + 1);
    idx.push(mid + i, rim + i, rim + i + 1, mid + i, rim + i + 1, mid + i + 1);
  }
  // underneath: the same rim again (its own points, so the shading does not run round the edge), drawn to a point in the middle
  const under = ring(1, 0.5, 0.29, -0.5, -0.33), c = pos.length / 3; pos.push(0, -0.3, 0); uv.push(0.5, 0.5);
  for (let i = 0; i < M; i++) idx.push(c, under + i + 1, under + i);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
  g.userData.canonical = 'fitting:fir';
  return g;
})();
/* (which way a tier is turned: the same wherever it is asked, and no two alike) */
BM.firTurn = (x, z, k) => { const v = Math.sin(x * 12.9898 + z * 78.233 + (k || 0) * 37.719) * 43758.5453; return (v - Math.floor(v)) * Math.PI * 2; };

/* ---------------- procedural textures ---------------- */
function canvasTex(size, draw, repeat) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const rnd = BM.mulberry32(size * 7 + draw.length);
  draw(g, size, rnd);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}
function speckle(g, s, rnd, base, vary, n, sz) {
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  for (let i = 0; i < n; i++) {
    const v = (rnd() - 0.5) * vary;
    g.fillStyle = v > 0 ? 'rgba(255,255,255,' + v + ')' : 'rgba(0,0,0,' + (-v) + ')';
    g.fillRect(rnd() * s, rnd() * s, sz * (0.5 + rnd()), sz * (0.5 + rnd()));
  }
}
const TEX = {};
function tex(name) {
  if (TEX[name]) return TEX[name];
  let t;
  switch (name) {
    case 'plaster': t = canvasTex(128, (g, s, r) => speckle(g, s, r, '#cfc4b0', 0.12, 900, 3)); break;
    case 'wallpaper': t = canvasTex(128, (g, s, r) => {
      speckle(g, s, r, '#7a5a48', 0.08, 500, 2);
      g.strokeStyle = 'rgba(230,200,150,0.35)'; g.lineWidth = 2;
      for (let x = 0; x < s; x += 32) { g.beginPath(); for (let y = 0; y <= s; y += 4) g.lineTo(x + 16 + Math.sin(y / 10) * 8, y); g.stroke(); }
      for (let y = 16; y < s; y += 32) for (let x = 0; x < s; x += 32) { g.fillStyle = 'rgba(240,210,160,0.3)'; g.beginPath(); g.arc(x + 16, y, 4, 0, 7); g.fill(); }
    }); break;
    case 'panel': t = canvasTex(128, (g, s, r) => {
      speckle(g, s, r, '#4a2e1c', 0.1, 600, 2);
      g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 3; g.strokeRect(10, 10, s - 20, s - 20);
      g.strokeStyle = 'rgba(255,220,170,0.12)'; g.strokeRect(14, 14, s - 28, s - 28);
    }); break;
    case 'floorboards': t = canvasTex(128, (g, s, r) => {
      for (let i = 0; i < 8; i++) { const v = 70 + r() * 30; g.fillStyle = 'rgb(' + (v + 40 | 0) + ',' + (v | 0) + ',' + (v * 0.6 | 0) + ')'; g.fillRect(0, i * 16, s, 16); }
      g.fillStyle = 'rgba(0,0,0,0.5)'; for (let i = 0; i < 8; i++) { g.fillRect(0, i * 16, s, 1); g.fillRect(r() * s, i * 16, 1, 16); }
      for (let i = 0; i < 300; i++) { g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(r() * s, r() * s, 8 + r() * 20, 1); }
    }); break;
    case 'carpet': t = canvasTex(128, (g, s, r) => {
      speckle(g, s, r, '#5a1a1e', 0.15, 2500, 1.5);
      // a small all-over figure, as a Wilton has: a trellis of dull gold with a flower at each crossing. (It had been one square and
      // one diamond of thin line, two and a half metres across, repeated over every carpet in the house.)
      g.strokeStyle = 'rgba(200,150,60,0.2)'; g.lineWidth = 1.4;
      for (let i = -s; i < s * 2; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + s, s); g.moveTo(i, s); g.lineTo(i + s, 0); g.stroke(); }
      g.fillStyle = 'rgba(214,170,84,0.42)';
      for (let y = 0; y <= s; y += 16) for (let x = (y / 16 % 2) * 16; x <= s; x += 32) { g.beginPath(); g.arc(x, y, 2.8, 0, Math.PI * 2); g.fill(); }
    }); break;
    case 'stone': t = canvasTex(128, (g, s, r) => {
      speckle(g, s, r, '#8d8678', 0.18, 1500, 2);
      g.fillStyle = 'rgba(40,35,30,0.55)';
      for (let y = 0; y < s; y += 32) { g.fillRect(0, y, s, 2); for (let x = (y / 32 % 2) * 32; x < s; x += 64) g.fillRect(x, y, 2, 32); }
    }); break;
    case 'limestone': t = canvasTex(128, (g, s, r) => speckle(g, s, r, '#b9b29d', 0.16, 2200, 2)); break;
    case 'gravel': t = canvasTex(128, (g, s, r) => speckle(g, s, r, '#8a8273', 0.35, 3500, 2)); break;
    case 'grass': t = canvasTex(256, (g, s, r) => {
      speckle(g, s, r, '#34422a', 0.2, 6000, 2);
      // patches: dead brown, dark moss, a little clover
      for (let i = 0; i < 26; i++) { const x = r() * s, y = r() * s, rad = 10 + r() * 34, col = ['rgba(110,96,60,0.32)', 'rgba(26,40,22,0.4)', 'rgba(70,96,44,0.3)'][i % 3]; const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
      // blades, light and dark, leaning with the wind
      for (let i = 0; i < 2600; i++) { const v = r(); g.strokeStyle = v < 0.25 ? 'rgba(140,128,80,0.55)' : v < 0.6 ? 'rgba(' + (60 + r() * 40 | 0) + ',' + (90 + r() * 50 | 0) + ',42,0.6)' : 'rgba(20,34,18,0.55)'; g.lineWidth = 1; const x = r() * s, y = r() * s, l = 3 + r() * 7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l * 0.35, y - l); g.stroke(); }
    }); break;
    case 'hedge': t = canvasTex(128, (g, s, r) => {
      speckle(g, s, r, '#1d3018', 0.25, 1800, 4);
      for (let i = 0; i < 700; i++) { g.fillStyle = 'rgba(' + (30 + r() * 30 | 0) + ',' + (70 + r() * 50 | 0) + ',30,0.6)'; g.beginPath(); g.arc(r() * s, r() * s, 1 + r() * 2.5, 0, 7); g.fill(); }
    }); break;
    case 'bark': t = canvasTex(64, (g, s, r) => { speckle(g, s, r, '#3a2e24', 0.3, 300, 2); g.fillStyle = 'rgba(0,0,0,0.4)'; for (let i = 0; i < 12; i++) g.fillRect(r() * s, 0, 1 + r() * 2, s); }); break;
    case 'brick': t = canvasTex(128, (g, s, r) => {
      g.fillStyle = '#5a5048'; g.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 16) for (let x = (y / 16 % 2) * 16; x < s + 16; x += 32) {
        const v = 110 + r() * 40; g.fillStyle = 'rgb(' + (v | 0) + ',' + (v * 0.5 | 0) + ',' + (v * 0.38 | 0) + ')'; g.fillRect(x - 16 + 1, y + 1, 30, 14);
      }
    }); break;
    case 'metal': t = canvasTex(128, (g, s, r) => {
      speckle(g, s, r, '#5d6366', 0.12, 1200, 2);
      g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(0, 0, s, 2); g.fillRect(0, 0, 2, s);
      g.fillStyle = 'rgba(255,255,255,0.15)'; for (let i = 8; i < s; i += 30) { g.beginPath(); g.arc(8, i, 2, 0, 7); g.fill(); g.beginPath(); g.arc(s - 8, i, 2, 0, 7); g.fill(); }
      for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(90,50,20,' + r() * 0.3 + ')'; g.fillRect(r() * s, r() * s, 3 + r() * 10, 2 + r() * 20); }
    }); break;
    case 'asphalt': t = canvasTex(256, (g, s, r) => {
      // old tarmac: worn aggregate, patched, and crazed with cracks
      speckle(g, s, r, '#3b3b3a', 0.22, 9000, 2);
      for (let i = 0; i < 5; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.18)' : 'rgba(150,145,130,0.08)'; g.fillRect(r() * s, r() * s, 30 + r() * 70, 20 + r() * 50); }
      g.strokeStyle = 'rgba(8,8,8,0.8)';
      for (let i = 0; i < 14; i++) {
        let x = r() * s, y = r() * s; g.lineWidth = 0.6 + r() * 1.4; g.beginPath(); g.moveTo(x, y);
        for (let k = 0; k < 8; k++) { x += (r() - 0.5) * 34; y += (r() - 0.5) * 34; g.lineTo(x, y); }
        g.stroke();
      }
    }); break
    case 'concrete': t = canvasTex(128, (g, s, r) => { speckle(g, s, r, '#55585a', 0.15, 2000, 2); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(0, s - 2, s, 2); g.fillRect(s - 2, 0, 2, s); }); break;
    case 'tile': t = canvasTex(128, (g, s, r) => {
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#d8d2c0' : '#2a2a2a'; g.fillRect(x * 32, y * 32, 32, 32); }
      speckle(g, s, r, 'rgba(0,0,0,0)', 0.1, 600, 2);
    }); break;
    case 'grate': t = canvasTex(64, (g, s) => { g.fillStyle = '#2b2f30'; g.fillRect(0, 0, s, s); g.fillStyle = '#4c5355'; for (let i = 0; i < s; i += 8) { g.fillRect(i, 0, 3, s); g.fillRect(0, i, s, 3); } }); break;
    case 'water': t = canvasTex(64, (g, s, r) => speckle(g, s, r, '#1d2c33', 0.2, 300, 3)); break;
    case 'roof': t = canvasTex(128, (g, s, r) => {
      g.fillStyle = '#2c2e33'; g.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 12) for (let x = (y / 12 % 2) * 10; x < s; x += 20) { const v = 40 + r() * 20; g.fillStyle = 'rgb(' + (v | 0) + ',' + (v | 0) + ',' + (v + 6 | 0) + ')'; g.fillRect(x + 1, y + 1, 18, 10); }
    }); break;
    case 'ashlar': t = canvasTex(256, (g, s, r) => {
      // coursed gothic stonework: uneven blocks, chipped arrises, lichen, soot
      g.fillStyle = '#3e3c38'; g.fillRect(0, 0, s, s);
      for (let y = 0, row = 0; y < s; y += 32, row++) {
        let x = -(row % 2) * 30;
        while (x < s) {
          const w = 44 + Math.floor(r() * 36), v = 92 + r() * 38, tint = r() * 10;
          g.fillStyle = 'rgb(' + (v + tint | 0) + ',' + (v + 2 | 0) + ',' + (v - 6 | 0) + ')';
          g.fillRect(x + 2, y + 2, w - 3, 29);
          for (let k = 0; k < 40; k++) { g.fillStyle = 'rgba(' + (r() < 0.5 ? '255,255,255' : '0,0,0') + ',' + (r() * 0.12) + ')'; g.fillRect(x + 2 + r() * (w - 4), y + 2 + r() * 28, 1 + r() * 3, 1 + r() * 3); }
          if (r() < 0.35) { g.fillStyle = 'rgba(90,110,60,' + (0.15 + r() * 0.25) + ')'; g.beginPath(); g.arc(x + r() * w, y + r() * 30, 3 + r() * 9, 0, 7); g.fill(); }
          if (r() < 0.2) { g.fillStyle = 'rgba(20,18,16,0.35)'; g.fillRect(x + r() * w, y + 2, 1 + r() * 2, 28); }
          x += w;
        }
      }
    }); break;
    case 'slate': t = canvasTex(128, (g, s, r) => {
      g.fillStyle = '#16181c'; g.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 10) for (let x = (y / 10 % 2) * 8; x < s; x += 16) {
        if (r() < 0.04) continue; // a missing slate
        const v = 44 + r() * 26; g.fillStyle = 'rgb(' + (v | 0) + ',' + (v + 3 | 0) + ',' + (v + 10 | 0) + ')'; g.fillRect(x + 1, y + 1, 14, 9);
        if (r() < 0.12) { g.fillStyle = 'rgba(70,90,50,0.4)'; g.fillRect(x + 1, y + 6, 14, 4); }
      }
    }); break;
    case 'oldwood': t = canvasTex(128, (g, s, r) => {
      speckle(g, s, r, '#2a2018', 0.15, 500, 2);
      g.fillStyle = 'rgba(0,0,0,0.5)'; for (let x = 0; x < s; x += 16) g.fillRect(x, 0, 2, s);
      for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(120,110,90,' + r() * 0.15 + ')'; g.fillRect(r() * s, r() * s, 1, 10 + r() * 30); }
    }); break;
    case 'cobweb': {
      t = canvasTex(128, (g, s, r) => {
        g.clearRect(0, 0, s, s);
        g.strokeStyle = 'rgba(230,230,225,0.55)'; g.lineWidth = 1;
        const cx = 6, cy = 6;
        for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI / 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * 140, cy + Math.sin(a) * 140); g.stroke(); }
        for (let k = 1; k < 12; k++) { g.beginPath(); for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2, rr = k * 11 + (r() - 0.5) * 6; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.stroke(); }
        g.fillStyle = 'rgba(220,220,215,0.12)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(80, 0); g.lineTo(0, 80); g.fill();
      });
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    } break;
    default:
      if (BM.TEX_EXTRA && BM.TEX_EXTRA[name]) { const d = BM.TEX_EXTRA[name]; t = canvasTex(d.size || 128, d.draw); }
      else t = canvasTex(16, (g, s) => { g.fillStyle = '#888'; g.fillRect(0, 0, s, s); });
  }
  t.name = name;
  return TEX[name] = t;
}
BM.tex = tex;

/* A normal map from a texture's own luminance (Sobel), for surface relief. */
const NTEX = {};
function normalTex(name, strength) {
  const k = name + strength;
  if (NTEX[k]) return NTEX[k];
  const src = tex(name).image, s = src.width;
  const c = document.createElement('canvas'); c.width = c.height = s;
  const g = c.getContext('2d');
  const srcData = src.getContext('2d').getImageData(0, 0, s, s).data;
  const out = g.createImageData(s, s);
  if (srcData && out && out.data) {
    const h = (x, y) => { const i = (((y + s) % s) * s + ((x + s) % s)) * 4; return (srcData[i] + srcData[i + 1] + srcData[i + 2]) / 765; };
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
      const dx = (h(x + 1, y - 1) + 2 * h(x + 1, y) + h(x + 1, y + 1)) - (h(x - 1, y - 1) + 2 * h(x - 1, y) + h(x - 1, y + 1));
      const dy = (h(x - 1, y + 1) + 2 * h(x, y + 1) + h(x + 1, y + 1)) - (h(x - 1, y - 1) + 2 * h(x, y - 1) + h(x + 1, y - 1));
      let nx = -dx * strength, ny = -dy * strength, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
      const i = (y * s + x) * 4;
      out.data[i] = (nx * 0.5 + 0.5) * 255; out.data[i + 1] = (ny * 0.5 + 0.5) * 255; out.data[i + 2] = (nz * 0.5 + 0.5) * 255; out.data[i + 3] = 255;
    }
    g.putImageData(out, 0, 0);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return NTEX[k] = t;
}
BM.normalTex = normalTex;

/* ---------------- photographed surfaces (Poly Haven, CC0) ----------------
   Colour, relief and gloss photographed from real stone, brick, timber and cloth, packed into the
   page by the build (assets/tex). Each loads in the background; until it has, a flat tile of its
   average stands in, so nothing ever waits on them. */
const ASSETS = (window.BM_ASSETS && window.BM_ASSETS.tex) || {};
const PHOTO = {};
BM.photoPending = 0;
BM.photoHalf = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || (navigator.deviceMemory && navigator.deviceMemory < 4);
function flatTile(rgb) {
  const c = document.createElement('canvas'); c.width = c.height = 2;
  const g = c.getContext('2d'); g.fillStyle = 'rgb(' + rgb.join(',') + ')'; g.fillRect(0, 0, 2, 2);
  return c;
}
function photoTex(uri, fill, srgb, aniso, res) {
  const t = new THREE.Texture(flatTile(fill));
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso;
  if (srgb) t.encoding = THREE.sRGBEncoding;
  t.needsUpdate = true;
  if (!uri) return t;
  BM.photoPending++;
  const done = (img, flipped) => {
    if (img) { t.image = img; t.flipY = !flipped; t.needsUpdate = true; }
    BM.photoPending--;
    if (img && BM.onPhoto) BM.onPhoto(t);
  };
  const viaImage = () => { const im = new Image(); im.onload = () => done(im, false); im.onerror = () => done(null); im.src = uri; };
  try {
    if (typeof createImageBitmap !== 'function') throw 0;
    const cut = uri.indexOf(','), bin = atob(uri.slice(cut + 1)), n = bin.length, u8 = new Uint8Array(n);
    for (let i = 0; i < n; i++) u8[i] = bin.charCodeAt(i);
    const o = { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
    if (BM.photoHalf && res > 256) { o.resizeWidth = o.resizeHeight = res >> 1; o.resizeQuality = 'medium'; }
    createImageBitmap(new Blob([u8], { type: uri.slice(5, uri.indexOf(';')) }), o).then(b => done(b, true), viaImage);
  } catch (e) { viaImage(); }
  return t;
}
BM.photoTex = photoTex;   // (32-models loads its own maps the same way)
function photo(kind) {
  if (kind in PHOTO) return PHOTO[kind];
  const a = ASSETS[kind];
  if (!a || !a.a || BM.noPhotos) return PHOTO[kind] = null;
  const b8 = v => Math.round(v * 255);
  return PHOTO[kind] = {
    kind, size: a.size, mean: a.mean, grey: !!a.grey, grainU: a.grain < 0.8, rough: a.rough, ao: a.ao,
    map: photoTex(a.a, a.meanS.map(b8), true, 8, a.res[0]),
    normalMap: BM.photoLite ? null : photoTex(a.n, [128, 128, 255], false, 4, a.res[1]),
    armMap: BM.photoLite ? null : photoTex(a.r, [b8(a.ao), b8(a.rough), b8(a.metal)], false, 2, a.res[2]),
  };
}
BM.photo = photo;

/* One small tile of smooth noise, shared by everything: slow blotches (r), finer mottling (g),
   streaks for running damp (b), grain (a). It breaks up the repeat of a photograph over a long
   wall or a lawn. */
BM.noiseTex = (function () {
  const S = 128, d = new Uint8Array(S * S * 4), rnd = BM.mulberry32(4711);
  const lattice = n => { const a = new Float32Array(n * n); for (let i = 0; i < a.length; i++) a[i] = rnd(); return { a, n }; };
  const at = (L, u, v) => {
    const n = L.n, x = u * n, y = v * n, x0 = Math.floor(x), y0 = Math.floor(y);
    let fx = x - x0, fy = y - y0; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const i0 = x0 % n, i1 = (i0 + 1) % n, j0 = y0 % n, j1 = (j0 + 1) % n, a = L.a;
    return (a[j0 * n + i0] * (1 - fx) + a[j0 * n + i1] * fx) * (1 - fy) + (a[j1 * n + i0] * (1 - fx) + a[j1 * n + i1] * fx) * fy;
  };
  const R = [lattice(4), lattice(8), lattice(16)], Gn = [lattice(16), lattice(32), lattice(64)], Bn = [lattice(8), lattice(32)], An = [lattice(64)];
  const st = v => Math.max(0, Math.min(255, Math.round(((v - 0.5) * 2.1 + 0.5) * 255)));
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S, i = (y * S + x) * 4;
    d[i] = st(0.55 * at(R[0], u, v) + 0.3 * at(R[1], u, v) + 0.15 * at(R[2], u, v));
    d[i + 1] = st(0.5 * at(Gn[0], u, v) + 0.3 * at(Gn[1], u, v) + 0.2 * at(Gn[2], u, v));
    d[i + 2] = st(0.65 * at(Bn[0], u, v) + 0.35 * at(Bn[1], u, v));
    d[i + 3] = st(at(An[0], u, v));
  }
  const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
})();

/* ---------------- how a surface is drawn ----------------
   Every material made here is physically based: rough or smooth, metal or not, lit the way real
   surfaces are. Textures are laid in world space (box-projected), so scaled boxes never stretch
   them and a wall of many boxes reads as one wall. Furniture and moving parts are laid in the
   piece's own space instead: the grain stays put when a door swings, and runs along the length
   of each piece of timber. */
BM.wind = { value: 0 }; // shared time uniform for everything that sways in the storm
BM.windAmp = { value: 1 }; // and how hard: a gale bends everything much further
/* where in the world each pixel is, and which way it faces: asked for by the texturing here, and by the snow, the rain and the light */
BM.worldVaryings = function (shader) {
  if (shader.vertexShader.indexOf('varying vec3 bmWP;') >= 0) return;
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 bmWP;\nvarying vec3 bmWN;')
    .replace('#include <fog_vertex>', [
      '#include <fog_vertex>',
      '{ vec4 bmW = vec4(transformed, 1.0); mat3 bmN = mat3(modelMatrix);',
      '#ifdef USE_INSTANCING',
      'bmW = instanceMatrix * bmW; bmN = bmN * mat3(instanceMatrix);',
      '#endif',
      'bmWP = (modelMatrix * bmW).xyz; bmWN = bmN * objectNormal; }',
    ].join('\n'));
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 bmWP;\nvarying vec3 bmWN;');
};
const SURF = new WeakMap();
BM.surfaceOf = m => SURF.get(m);
function surface(mat, o) {
  SURF.set(mat, o);
  const sway = o.sway, weather = !!o.weather, local = !!o.local, ud = mat.userData;
  ud.texScale = o.scale || 0; ud.sway = !!sway; ud.weather = weather; ud.local = local;
  mat.extensions = { derivatives: true, shaderTextureLOD: true };
  mat.onBeforeCompile = (shader) => {
    const lite = BM.photoLite, hasMap = !!mat.map, hasN = !lite && !!o.normal, hasA = !lite && !!o.arm, det = hasMap && !lite ? o.detail : null, hasN2 = hasN && !!o.normal2, uv = hasMap || hasN || hasA, U = shader.uniforms;
    const keep = hasMap && o.keep !== undefined && o.keep < 1 && o.mean;
    BM.worldVaryings(shader);
    U.bmTexScale = { value: o.scale || 1 }; U.bmNoise = { value: BM.noiseTex };
    U.bmMacro = { value: new THREE.Vector2(o.macro === undefined ? 0.2 : o.macro, o.macro === undefined ? 0.09 : o.macro * 0.45) };
    if (keep) U.bmKeep = { value: new THREE.Vector4(o.mean[0], o.mean[1], o.mean[2], o.keep) };
    if (det) { U.bmDetail = { value: det.map }; U.bmDet = { value: new THREE.Vector3(det.scale, det.k, det.amt) }; }
    if (hasN2) { U.bmNormal2 = { value: o.normal2 }; U.bmNormal2K = { value: o.normal2Scale === undefined ? 1 : o.normal2Scale }; }
    if (hasN) { U.bmNormal = { value: o.normal }; U.bmNormalScale = { value: o.normalScale === undefined ? 1 : o.normalScale }; }
    if (hasA) { U.bmArm = { value: o.arm }; U.bmAO = { value: new THREE.Vector2(o.ao === undefined ? 1 : o.ao, o.aoGain || 1) }; }
    let vs = shader.vertexShader;
    if (local && uv) {
      // the piece's own space, in metres; the grain along its longer side
      vs = vs.replace('#include <common>', '#include <common>\nvarying vec2 bmLUV;').replace('#include <fog_vertex>', [
        '#include <fog_vertex>',
        '{ mat4 bmM = modelMatrix;',
        '#ifdef USE_INSTANCING',
        'bmM = bmM * instanceMatrix;',
        '#endif',
        'vec3 bmSc = vec3(length(bmM[0].xyz), length(bmM[1].xyz), length(bmM[2].xyz));',
        'vec3 bmP = position * bmSc; vec3 bmA = abs(normal); vec2 bmS2;',
        'if (bmA.y > 0.6) { bmLUV = bmP.xz; bmS2 = bmSc.xz; } else if (bmA.x > bmA.z) { bmLUV = bmP.zy; bmS2 = bmSc.zy; } else { bmLUV = bmP.xy; bmS2 = bmSc.xy; }',
        o.grainU ? 'if (bmS2.y > bmS2.x) bmLUV = bmLUV.yx; }' : 'if (bmS2.x > bmS2.y) bmLUV = bmLUV.yx; }',
      ].join('\n'));
    }
    if (sway) {
      // branches, grass and willow strands bend with the wind; more the higher they are
      U.bmTime = BM.wind; U.bmAmp = BM.windAmp;
      vs = vs.replace('#include <common>', '#include <common>\nuniform float bmTime;\nuniform float bmAmp;')
        .replace('#include <project_vertex>', [
          'vec4 bmS = vec4(transformed, 1.0);',
          '#ifdef USE_INSTANCING',
          'bmS = instanceMatrix * bmS;',
          '#endif',
          'bmS = modelMatrix * bmS;',
          'float bmH = max(0.0, bmS.y - ' + sway.base.toFixed(2) + ');',
          'float bmG = (0.6 + 0.4 * sin(bmTime * 0.37 + bmS.x * 0.05)) * bmAmp;',
          'bmS.x += sin(bmTime * 1.7 + bmS.z * 0.31 + bmS.y * 0.4) * ' + sway.amount.toFixed(3) + ' * bmH * bmG;',
          'bmS.z += cos(bmTime * 1.3 + bmS.x * 0.27) * ' + (sway.amount * 0.7).toFixed(3) + ' * bmH * bmG;',
          'vec4 mvPosition = viewMatrix * bmS;',
          'gl_Position = projectionMatrix * mvPosition;',
        ].join('\n'));
    }
    shader.vertexShader = vs;

    let fs = shader.fragmentShader;
    const pars = ['uniform float bmTexScale;', 'uniform sampler2D bmNoise;', 'uniform vec2 bmMacro;'];
    if (hasN) pars.push('uniform sampler2D bmNormal;', 'uniform float bmNormalScale;');
    if (hasA) pars.push('uniform sampler2D bmArm;', 'uniform vec2 bmAO;');
    if (keep) pars.push('uniform vec4 bmKeep;');
    if (det) pars.push('uniform sampler2D bmDetail;', 'uniform vec3 bmDet;');
    if (hasN2) pars.push('uniform sampler2D bmNormal2;', 'uniform float bmNormal2K;');
    if (local && uv) pars.push('varying vec2 bmLUV;');
    pars.push(
      // sampled with the slope of the surface itself, so the seam between two projections never shows
      '#if __VERSION__ >= 300 || defined( GL_EXT_shader_texture_lod )',
      '#define bmTex( s, c ) texture2DGradEXT( s, c, bmDx, bmDy )',
      '#define bmTexP( s ) texture2DGradEXT( s, bmUVp, bmPdx, bmPdy )',
      '#else',
      '#define bmTex( s, c ) texture2D( s, c )',
      '#define bmTexP( s ) texture2D( s, bmUVp )',
      '#endif',
      'vec3 bmPerturb(vec3 eye_pos, vec3 surf_norm, vec3 mapN, vec2 st0, vec2 st1, float face) {',
      '  vec3 q0 = dFdx(eye_pos); vec3 q1 = dFdy(eye_pos);',
      '  vec3 N = surf_norm; vec3 q1perp = cross(q1, N); vec3 q0perp = cross(N, q0);',
      '  vec3 T = q1perp * st0.x + q0perp * st1.x; vec3 B = q1perp * st0.y + q0perp * st1.y;',
      '  float det = max(dot(T, T), dot(B, B)); float sc = (det == 0.0) ? 0.0 : face * inversesqrt(det);',
      '  return normalize(T * (mapN.x * sc) + B * (mapN.y * sc) + N * mapN.z);',
      '}');
    fs = fs.replace('#include <common>', '#include <common>\n' + pars.join('\n'));
    const head = !uv ? [] : (local ? [
      'vec2 bmUV0 = bmLUV; vec2 bmDx = dFdx(bmLUV) * bmTexScale; vec2 bmDy = dFdy(bmLUV) * bmTexScale;',
    ] : [
      'vec3 bmA = abs(normalize(bmWN)); vec3 bmPx = dFdx(bmWP); vec3 bmPy = dFdy(bmWP);',
      'vec2 bmUV0; vec2 bmDx; vec2 bmDy;',
      'if (bmA.y > 0.6) { bmUV0 = bmWP.xz; bmDx = bmPx.xz; bmDy = bmPy.xz; }',
      'else if (bmA.x > bmA.z) { bmUV0 = bmWP.zy; bmDx = bmPx.zy; bmDy = bmPy.zy; }',
      'else { bmUV0 = bmWP.xy; bmDx = bmPx.xy; bmDy = bmPy.xy; }',
      'bmDx *= bmTexScale; bmDy *= bmTexScale;',
    ]);
    if (uv) head.push(
      'vec2 bmUV = bmUV0 * bmTexScale;',
      'vec4 bmNz = texture2D(bmNoise, bmUV0 * 0.047);',
      // where the photographed maps are read: at the drawn texture's own scale, or (lent to a drawn pattern) at the photograph's real size
      det ? 'vec2 bmUVp = bmUV0 * bmDet.x; vec2 bmPdx = bmDx * (bmDet.x / bmTexScale); vec2 bmPdy = bmDy * (bmDet.x / bmTexScale);' : 'vec2 bmUVp = bmUV; vec2 bmPdx = bmDx; vec2 bmPdy = bmDy;');
    if (hasMap) head.push(
      'vec4 texelColor = bmTex(map, bmUV);',
      'texelColor = mapTexelToLinear(texelColor);',
      keep ? 'texelColor.rgb = mix(bmKeep.rgb, texelColor.rgb, bmKeep.w);' : '',   // (a stained photograph, calmed toward its own average)
      'diffuseColor *= texelColor;');
    // a drawn pattern (a papered wall, a bordered carpet, a panelled dado) takes the grain of the real thing over it
    if (det) head.push(
      'float bmDl = dot(sRGBToLinear(bmTexP(bmDetail)).rgb, vec3(0.2126, 0.7152, 0.0722)) * bmDet.y;',
      'diffuseColor.rgb *= mix(1.0, clamp(bmDl, 0.25, 2.2), bmDet.z);');
    if (uv) head.push('diffuseColor.rgb *= 1.0 + (bmNz.r - 0.5) * bmMacro.x + (bmNz.g - 0.5) * bmMacro.y;');
    if (uv && weather && !local) head.push(
      // damp rising at the base, moss green; soot and rain streaks running down
      'float bmDamp = (1.0 - smoothstep(0.0, 2.4, bmWP.y)) * (0.55 + 0.9 * bmNz.g);',
      'diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.5, 0.6, 0.42), min(1.0, bmDamp) * 0.75);',
      'float bmStreak = texture2D(bmNoise, vec2((bmWP.x + bmWP.z) * 0.09, bmWP.y * 0.011 + 0.3)).b;',
      'float bmStreak2 = texture2D(bmNoise, vec2((bmWP.x - bmWP.z) * 0.31, bmWP.y * 0.02)).a;',
      'diffuseColor.rgb *= 0.62 + 0.38 * smoothstep(0.3, 0.62, bmStreak) * (0.8 + 0.2 * bmStreak2);');
    fs = fs.replace('#include <map_fragment>', head.join('\n'));
    const gloss = [];
    if (hasA) gloss.push('vec3 bmArmV = bmTexP(bmArm).rgb;', 'roughnessFactor *= bmArmV.g;' + (o.metalMap ? ' metalnessFactor *= bmArmV.b;' : ''));
    if (uv) gloss.push('roughnessFactor = clamp(roughnessFactor * (1.0 + (bmNz.g - 0.5) * bmMacro.y * 1.6), 0.04, 1.0);');
    if (gloss.length) fs = fs.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + gloss.join('\n'));
    if (hasN) fs = fs.replace('#include <normal_fragment_maps>', [
      '{ vec3 bmMapN = bmTexP(bmNormal).xyz * 2.0 - 1.0; bmMapN.xy *= bmNormalScale;',
      hasN2 ? '  bmMapN.xy += (bmTex(bmNormal2, bmUV).xy * 2.0 - 1.0) * bmNormal2K;' : '',
      '  normal = bmPerturb(-vViewPosition, normal, bmMapN, bmPdx, bmPdy, faceDirection); }',
      '#include <normal_fragment_maps>',
    ].join('\n'));
    // what a shine reflects when nothing else is said: the sky overhead, the dark ground below (the light itself says more, later)
    fs = fs.replace('#include <lights_fragment_maps>', [
      '#include <lights_fragment_maps>',
      '#if defined( RE_IndirectSpecular ) && ! defined( BM_SKYLIGHT ) && ( NUM_HEMI_LIGHTS > 0 )',
      '{ vec3 bmR = reflect(-geometry.viewDir, geometry.normal);',
      '  bmR = normalize(mix(bmR, geometry.normal, material.specularRoughness * material.specularRoughness));',
      '  radiance += mix(hemisphereLights[ 0 ].groundColor, hemisphereLights[ 0 ].skyColor, 0.5 + 0.5 * dot(bmR, hemisphereLights[ 0 ].direction)); }',
      '#endif',
    ].join('\n'));
    // the creases of the photographed surface hold less light
    if (hasA) fs = fs.replace('#include <lights_fragment_end>', [
      '#include <lights_fragment_end>',
      '{ float bmOcc = mix(1.0, min(1.0, bmArmV.r * bmAO.y), bmAO.x);',
      '  reflectedLight.indirectDiffuse *= bmOcc; reflectedLight.indirectSpecular *= bmOcc;',
      '  reflectedLight.directDiffuse *= mix(1.0, bmOcc, 0.5); reflectedLight.directSpecular *= mix(1.0, bmOcc, 0.7); }',
    ].join('\n'));
    shader.fragmentShader = fs;
  };
  mat.customProgramCacheKey = () => 'bm3|' + [mat.map ? 1 : 0, o.normal ? 1 : 0, o.arm ? 1 : 0, o.metalMap ? 1 : 0, local ? 1 : 0, o.grainU ? 1 : 0, o.detail ? 1 : 0, o.normal2 ? 1 : 0, o.keep !== undefined && o.keep < 1 ? 1 : 0, BM.photoLite ? 1 : 0,
    sway ? sway.base + '/' + sway.amount : 0, weather ? 1 : 0].join('|');
  // a copy keeps the way it is drawn (three's own clone would drop it)
  mat.clone = function () { const c = Object.getPrototypeOf(this).clone.call(this); surface(c, Object.assign({}, o)); c.name = this.name; return c; };
  return mat;
}
BM.surface = surface;

/* ---------------- materials ---------------- */
const MATS = {};
const MAT_DEFS = {
  // name: [colour, texture, texScale, shininess, extra]
  plaster: [0x9c9282, 'plaster', 0.5, 4],
  wallpaper: [0xa89888, 'wallpaper', 0.6, 6],
  wallpaperGreen: [0x6a8572, 'wallpaper', 0.6, 6],
  wallpaperBlue: [0x6a7896, 'wallpaper', 0.6, 6],
  panel: [0xb09080, 'panel', 0.8, 18, { bump: 2 }],
  // (the panelling of the hall's walls, in panels 62 cm square as old oak wainscot is: at the scale of a door's panels, a metre and a
  //  quarter each, a whole wall of it read as a row of enormous doors)
  panelWall: [0xb09080, 'panel', 1.6, 18, { bump: 2 }],
  floor: [0xb8a890, 'floorboards', 0.5, 20, { bump: 1.5 }],
  carpet: [0xb09090, 'carpet', 1.0, 2],
  stone: [0xb0aca2, 'stone', 0.35, 4, { bump: 2.5, weather: true }],
  flag: [0xb0aca2, 'stone', 0.35, 4, { bump: 2.5 }],   // stone flags underfoot: the cellar, the porch
  limestone: [0xffffff, 'limestone', 0.25, 3],
  gravel: [0xffffff, 'gravel', 0.3, 2],
  grass: [0xffffff, 'grass', 0.2, 2],
  hedge: [0x6a7a62, 'hedge', 0.5, 3],
  bark: [0xffffff, 'bark', 0.8, 2, { bump: 3 }],
  brick: [0xb0a098, 'brick', 0.5, 3, { bump: 3, weather: true }],
  metal: [0xffffff, 'metal', 0.35, 40],
  metalDark: [0x707880, 'metal', 0.35, 40],
  concrete: [0xffffff, 'concrete', 0.25, 6],
  asphalt: [0x8a8986, 'asphalt', 0.22, 8, { bump: 2.5, weather: true }],
  tarPatch: [0x5c5b58, 'asphalt', 0.3, 12, { bump: 1.5 }],
  gravelOld: [0x5e5a50, 'gravel', 0.3, 2],
  weed: [0x3c3e28, null, 0, 2, { sway: { base: 0.0, amount: 0.3 } }],
  roadPaint: [0x8a887c, null, 0, 6],
  pole: [0x5a4a3a, 'oldwood', 0.9, 3, { bump: 2.5, weather: true }],
  wire: [0x0c0c0c, null, 0, 30],
  insulator: [0x6a7a6a, null, 0, 90],
  rust: [0x5a3420, 'metal', 0.6, 10],
  pine: [0x18231a, 'hedge', 0.35, 2, { sway: { base: 1.5, amount: 0.02 } }],
  pineDark: [0x111a13, 'hedge', 0.35, 2, { sway: { base: 1.5, amount: 0.02 } }],
  moss: [0x2c3a22, 'grass', 0.4, 2],
  longGrass: [0x8a9a66, 'grass', 0.5, 2, { sway: { base: 0.0, amount: 0.22 } }],
  dryGrass: [0xa89870, 'grass', 0.5, 2, { sway: { base: 0.0, amount: 0.25 } }],
  beardMoss: [0x6a6e5a, 'hedge', 1.2, 2, { sway: { base: 1.5, amount: 0.05 } }],
  birch: [0xd8d2c4, 'bark', 0.9, 4, { bump: 2 }],
  scum: [0x22341a, 'water', 0.25, 40],
  sapLeaves: [0x3a4a26, 'hedge', 0.6, 3, { sway: { base: 0.8, amount: 0.05 } }],
  tile: [0xffffff, 'tile', 0.8, 30],
  grate: [0xffffff, 'grate', 1.0, 30],
  roof: [0xffffff, 'roof', 0.5, 6, { bump: 2 }],
  water: [0x8fb3c4, 'water', 0.15, 90],
  wood: [0x5a3a24, null, 0, 25],
  darkWood: [0x2e1e14, null, 0, 30],
  fabricRed: [0x6a1f22, null, 0, 4],
  fabricGreen: [0x2f4a3a, null, 0, 4],
  fabricCream: [0xbfb39a, null, 0, 4],
  brass: [0xb08a3e, null, 0, 80],
  iron: [0x1e2124, null, 0, 30],
  white: [0xb8b4aa, null, 0, 40],
  porcelain: [0xf2f0ea, null, 0, 90],
  black: [0x111111, null, 0, 10],
  paper: [0xe9dfc4, null, 0, 2],
  leaves: [0x24361e, 'hedge', 0.4, 3],
  leavesDark: [0x1a2a18, 'hedge', 0.4, 3],
  flowersRed: [0x5a0c12, null, 0, 6],
  flowersWhite: [0x6a645a, null, 0, 6],
  flowersPurple: [0x2e2236, null, 0, 6],
  deadBark: [0x6a625a, 'bark', 0.9, 4, { sway: { base: 1.6, amount: 0.022 }, bump: 3 }],
  deadTwig: [0x5a544e, 'bark', 0.9, 4, { sway: { base: 1.0, amount: 0.04 } }],
  deadGrass: [0x8a7f5e, 'grass', 0.6, 2, { sway: { base: 0.02, amount: 0.25 } }],
  willow: [0x7a8a5e, 'hedge', 0.7, 3, { sway: { base: 0.5, amount: 0.07 } }],
  thorn: [0x3a302a, 'bark', 1.2, 3, { sway: { base: 0.1, amount: 0.05 } }],
  ivy: [0x3a4c2c, 'hedge', 1.4, 3],
  yew: [0x1a2418, 'hedge', 0.5, 2],
  leafLitter: [0x4a3220, null, 0, 2],
  leafLitter2: [0x5e3a1a, null, 0, 2],
  fungus: [0xc8bfa8, null, 0, 20],
  fungusStem: [0x9a9282, null, 0, 6],
  crow: [0x0a0a0c, null, 0, 40],
  gothicStone: [0x9a968c, 'ashlar', 0.42, 6, { bump: 3, weather: true }],
  gothicTrim: [0x8a867c, 'limestone', 0.6, 8, { bump: 2, weather: true }],
  slate: [0x9aa0aa, 'slate', 0.45, 30, { bump: 2.5 }],
  shutter: [0x8a8070, 'oldwood', 0.7, 4, { bump: 2 }],
  boards: [0x9a8c76, 'oldwood', 0.5, 4, { bump: 2 }],
  doorGreen: [0x3b5e48, 'oldwood', 0.55, 14, { bump: 1.2 }],   // a back door in dark Brunswick green, the grain showing through old paint
  darkGlass: [0x0b0d10, null, 0, 120],
  bottleDust: [0x3d4139, null, 0, 6],   // a wine bottle under fifty years of cellar dust
  candleGlow: [0x5a3410, null, 0, 0, { emissive: 0x6a3a10 }],
  dustSheet: [0xa8a49a, 'plaster', 0.9, 2],
  drape: [0x4a1218, 'carpet', 1.6, 6],
  wax: [0xd8d0b8, null, 0, 30],
  armour: [0x8a9096, 'metal', 0.8, 90],
  doll: [0xe0d4c0, null, 0, 40],
  dollDress: [0x6a5a6a, null, 0, 4],
  piano: [0x101010, null, 0, 100],
  damp: [0x2a2418, null, 0, 0, { transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide }],
  cobweb: [0xffffff, null, 0, 0, { transparent: true, depthWrite: false, side: THREE.DoubleSide, alphaTest: 0.02 }],
  peel: [0x9a8a70, null, 0, 2, { side: THREE.DoubleSide }],
  deadStalk: [0x3a3226, null, 0, 2],
  soil: [0x2a1e16, 'gravel', 0.4, 2],
  forestFloor: [0x424242, 'gravel', 0.4, 2],                    // under the pines: fallen needles, cones and twigs, as they lie (a photograph: its own colours)
  terracotta: [0x9c5236, null, 0, 6],                             // chimney pots and ridge tiles
  statue: [0x9a988f, 'limestone', 0.5, 10],
  statueWorn: [0x8e8c84, 'limestone', 0.62, 6, { bump: 2, weather: true }],
  marble: [0xa8a6a0, 'limestone', 0.6, 60],
  rubber: [0x1a1a1a, null, 0, 5],
  leather: [0x3a2418, null, 0, 40],
  linen: [0xcfc6b2, 'plaster', 0.6, 4],
  carPaint: [0x3c4a3a, null, 0, 120],
  garageGreen: [0x5f8268, 'metal', 0.3, 30],
  suvPaint: [0x39444e, null, 0, 160],
  carTrim: [0x0c0d0e, null, 0, 90],
  cladding: [0x19191a, null, 0, 6],
  alloy: [0xb4b8bd, null, 0, 110],
  chrome: [0xcfd4d8, null, 0, 150],
  frame: [0x3a2618, null, 0, 30],
  gilt: [0x8c6a2c, null, 0, 70],
  canvas: [0x3a3028, null, 0, 6], hessian: [0x5e4322, null, 0, 2],
  podGlass: [0x6fdc8a, null, 0, 100, { transparent: true, opacity: 0.28, depthWrite: false }],
  glass: [0x9fb6c2, null, 0, 120, { transparent: true, opacity: 0.16, depthWrite: false }],
  scorch: [0x050403, null, 0, 0, { transparent: true, opacity: 0.85, depthWrite: false }],
};
/* What each material is made of. The table above says what it was designed to look like (its
   colour, the drawn texture it used, how shiny); here is the real thing that now stands in:
     p  the photographed surface            d  a photographed surface lent for relief and gloss only (drawn colour kept)
     s  metres one tile of it covers        r  roughness (times the photograph's own, where there is one)
     m  how metallic (0..1)                 n  strength of the relief
     k  brighter or darker than designed    c  how much of the designed hue to keep (0..1)
     local  laid in the piece's own space   flat  colour only (blades and twigs)   macro  blotchiness over distance */
const KIND = {   // by the drawn texture a material used
  plaster: { p: 'plaster', macro: 0.16 }, distemper: { p: 'distemper', f: 0.4, macro: 0.08 }, hPlaster: { p: 'smooth', macro: 0.1 },
  panel: { d: 'mahogany', r: 0.6, da: 0.9, s: 0.8, macro: 0.1 }, oakpanel: { d: 'oak', r: 0.75, da: 0.9, macro: 0.1 },
  floorboards: { p: 'floorboards', r: 0.66, macro: 0.14 }, parquet: { p: 'parquet', r: 3.2, macro: 0.1 },
  carpet: { d: 'carpet', r: 1.2, da: 0.85, n: 1, macro: 0.1 }, rugPile: { p: 'carpet', r: 1.2, macro: 0.08 },
  stone: { p: 'stone', c: 0.9, r: 1.6 }, ashlar: { p: 'ashlar', c: 0.9 }, limestone: { p: 'limestone', c: 0.9 }, brick: { p: 'brick' },
  gravel: { p: 'gravel', r: 1.7, macro: 0.14 }, grass: { p: 'grass', r: 1.25, c: 1, macro: 0.3 }, turf: { p: 'grass', r: 1.25, c: 1, macro: 0.15 },
  asphalt: { p: 'asphalt', r: 1.1 }, concrete: { p: 'concrete', f: 0.6 }, setts: { p: 'setts', r: 1.3 }, hSetts: { p: 'setts', r: 1.3 },
  bark: { p: 'bark' }, hedge: { p: 'foliage', macro: 0.4 },
  metal: { p: 'metal', m: 0.85, r: 1.35, macro: 0.2 },
  tile: { p: 'tile', s: 1.5, r: 0.8, macro: 0.1 }, roof: { p: 'roof' }, slate: { p: 'slate', r: 1.2 }, oldwood: { p: 'oldwood', r: 1.25 },
  linenWeave: { p: 'linen', r: 1.4, macro: 0.1 }, boucle: { p: 'linen', r: 1.4, macro: 0.1 }, leatherGrain: { p: 'leather', r: 0.8, macro: 0.1 },
  walnutGrain: { p: 'walnut', r: 0.62, macro: 0.1 },
  // papers and tiles with a pattern: the pattern stays as drawn, on a real wall's surface
  wallpaper: { d: 'plaster', r: 0.9, da: 0.5 }, flock: { d: 'plaster', r: 1, da: 0.5 }, damask: { d: 'plaster', r: 0.85, da: 0.5 }, trellis: { d: 'plaster', r: 0.9, da: 0.5 }, daisy: { d: 'plaster', r: 0.9, da: 0.5 },
  willow: { d: 'plaster', r: 0.9, da: 0.5 }, floral: { d: 'plaster', r: 0.9, da: 0.5 }, frieze: { d: 'plaster', r: 0.9, da: 0.5 }, lincrusta: { d: 'plaster', r: 0.6, da: 0.4 }, anaglypta: { d: 'plaster', r: 0.8, da: 0.4 },
  minton: { d: 'smooth', r: 0.4, da: 0.4, n: 0.4 }, whitetile: { d: 'smooth', r: 0.25, da: 0.3, n: 0.3 }, geoTile: { d: 'smooth', r: 0.4, da: 0.4, n: 0.4 },
  // the modern house: drawn boards, battens and slabs, with real grain and stone over them
  oakPlank: { d: 'oak', r: 0.8, da: 0.8 }, battens: { d: 'oak', r: 0.9, da: 0.8 }, fluted: { d: 'oak', r: 0.9, da: 0.7 }, stoneStack: { d: 'limestone', da: 0.7 },
  marbleVein: { d: 'smooth', r: 0.22, da: 0.3, n: 0.3 }, concretePol: { d: 'concrete', r: 0.5, da: 0.6 }, travertine: { d: 'slab', r: 0.9, da: 0.5, n: 0.5 }, soapstone: { d: 'smooth', r: 0.4, da: 0.4, n: 0.4 },
  hSlab: { d: 'concrete', da: 0.5, n: 0.6 },
};
const PBR = {   // and by name, where a material wants something of its own
  floor: { r: 0.6 }, flag: { p: 'flag', r: 1.15, c: 0.9 }, tarPatch: { r: 0.8 }, gravelOld: { r: 1.8 }, soil: { r: 2 }, moss: { p: 'foliage' },
  forestFloor: { p: 'needles', s: 2.6, r: 1.15, c: 0, macro: 0.45, canopy: 0.3 }, terracotta: { r: 0.8 },
  metal: { m: 0.85 }, metalDark: { m: 0.85 }, armour: { m: 1, r: 1.1 }, garageGreen: { m: 0, r: 1.5, c: 1 }, rust: { p: 'rust', m: 0, r: 1.7 },
  longGrass: { flat: true, macro: 0.5 }, dryGrass: { flat: true, macro: 0.5 }, deadGrass: { flat: true, macro: 0.5 }, deadTwig: { flat: true }, thorn: { flat: true },
  pine: { r: 1 }, pineDark: { r: 1 }, birch: { c: 1 },
  dustSheet: { p: 'linen', s: 0.5, r: 1.4 }, drape: { p: 'velvet', s: 0.5, r: 1.25 }, linen: { p: 'linen', s: 0.4, r: 1.4 },
  marble: { p: 'smooth', r: 0.32, s: 2.4 }, statue: { r: 0.9 }, statueWorn: {},
  shutter: { local: true }, boards: { local: true }, doorGreen: { local: true, c: 1, r: 0.8 }, pole: {},
  // what was plain colour: now timber, cloth and hide
  wood: { p: 'walnut', local: true, r: 0.62, macro: 0.1 }, darkWood: { p: 'mahogany', local: true, r: 0.55, s: 0.9, macro: 0.1 }, frame: { p: 'mahogany', local: true, r: 0.5, s: 0.9, macro: 0.1 },
  fabricRed: { p: 'velvet', local: true, s: 0.4, r: 1.25, macro: 0.1 }, fabricGreen: { p: 'velvet', local: true, s: 0.4, r: 1.25, macro: 0.1 }, fabricCream: { p: 'linen', local: true, s: 0.35, r: 1.4, macro: 0.1 },
  leather: { p: 'leather', local: true, r: 0.75, s: 0.6, macro: 0.1 }, dollDress: { p: 'linen', local: true, s: 0.15, r: 1.4 }, canvas: { p: 'linen', local: true, s: 0.3, r: 1.4 }, hessian: { p: 'linen', local: true, s: 0.5, r: 1.5 },
  // metals
  brass: { m: 1, r: 0.36 }, gilt: { m: 1, r: 0.34 }, iron: { m: 0.7, r: 0.52 }, castIron: { m: 0.75, r: 0.6 }, wire: { m: 0.6, r: 0.5 },
  alloy: { m: 1, r: 0.3 }, chrome: { m: 1, r: 0.08 }, carPaint: { m: 0.45, r: 0.24 }, suvPaint: { m: 0.5, r: 0.2 }, carTrim: { r: 0.4 },
  hBronze: { m: 1, r: 0.42 }, hBrass: { m: 1, r: 0.3 }, hBlackSteel: { m: 0.85, r: 0.42 }, hChrome: { m: 1, r: 0.08 }, hMirror: { m: 1, r: 0.05 }, hFoil: { m: 1, r: 0.3 },
  hKettle: { m: 0.8, r: 0.35 }, hRackPerf: { m: 0.7, r: 0.5 },
  // glazes, glass and lacquer
  porcelain: { r: 0.14 }, insulator: { r: 0.18 }, piano: { r: 0.08 }, hPianoBlack: { r: 0.07 }, white: { r: 0.42 }, wax: { r: 0.45 }, doll: { r: 0.3 },
  glass: { r: 0.05 }, darkGlass: { r: 0.06 }, podGlass: { r: 0.06 }, algaeGlass: { r: 0.12 }, hBronzeGlass: { r: 0.05 }, hBlackGlass: { r: 0.05 },
  hBottleGreen: { r: 0.08 }, hBottleRed: { r: 0.08 }, hBottleAmber: { r: 0.08 }, hBottleClear: { r: 0.06 }, hCeramic: { r: 0.2 }, hCeramicDark: { r: 0.2 },
  water: { r: 0.1 }, scum: { r: 0.3 },
};
BM.PBR = PBR; BM.PBR_KIND = KIND;
/* the average colour of each drawn texture, as it was lit (measured once): a photograph is tinted to land on the same */
const OLD_MEAN = {
  plaster: [0.807, 0.764, 0.687], panel: [0.286, 0.18, 0.111], floorboards: [0.466, 0.318, 0.19], carpet: [0.372, 0.126, 0.125], stone: [0.531, 0.504, 0.452],
  limestone: [0.72, 0.693, 0.612], gravel: [0.536, 0.506, 0.452], grass: [0.211, 0.263, 0.161], hedge: [0.155, 0.271, 0.124], bark: [0.2, 0.161, 0.127],
  brick: [0.496, 0.272, 0.214], metal: [0.358, 0.373, 0.379], asphalt: [0.229, 0.229, 0.225], concrete: [0.332, 0.343, 0.351], tile: [0.506, 0.494, 0.459],
  roof: [0.193, 0.195, 0.217], ashlar: [0.415, 0.408, 0.377], slate: [0.191, 0.202, 0.224], oldwood: [0.157, 0.12, 0.09], parquet: [0.477, 0.354, 0.204],
  distemper: [0.834, 0.806, 0.729], setts: [0.367, 0.361, 0.329], oakpanel: [0.337, 0.221, 0.133], walnutGrain: [0.331, 0.211, 0.13], leatherGrain: [0.987, 0.987, 0.987],
  hSetts: [0.383, 0.383, 0.367], hPlaster: [0.776, 0.752, 0.714], turf: [0.242, 0.469, 0.22], linenWeave: [0.947, 0.947, 0.947], boucle: [0.88, 0.86, 0.819], rugPile: [0.993, 0.993, 0.993],
};
const LUMA = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
/* the tint that lands a photograph (average `have`) on the designed colour `want`: all of the brightness, `keep` of the hue */
function tintTo(col, want, have, keep, k) {
  const lw = Math.max(LUMA(want), 1e-3), lh = Math.max(LUMA(have), 1e-3), L = Math.min(2.6, lw / lh) * k, out = [0, 0, 0];   // (a dark photograph is only lifted so far: more and its grain turns harsh)
  for (let i = 0; i < 3; i++) out[i] = Math.min(6, L * (1 + ((want[i] / lw) / Math.max(have[i] / lh, 0.08) - 1) * keep));
  return col.setRGB(out[0], out[1], out[2]);
}
/* how rough a surface the old shine number meant */
function roughOf(shine) {
  let r = Math.pow(2 / ((shine || 0) + 2), 0.25);
  if (shine > 60) r *= 1 - Math.min(1, (shine - 60) / 120) * 0.75;
  return Math.max(0.06, Math.min(1, r));
}
function M(name) {
  if (MATS[name]) return MATS[name];
  if (name === 'cobweb') { const m = new THREE.MeshBasicMaterial({ map: tex('cobweb'), transparent: true, depthWrite: false, side: THREE.DoubleSide, color: 0xb8b8b0 }); m.name = name; return MATS[name] = m; }
  const d = MAT_DEFS[name] || (BM.MAT_EXTRA && BM.MAT_EXTRA[name]) || [0xff00ff, null, 0, 10];
  const extra = Object.assign({}, d[4] || {}), sway = extra.sway, weather = extra.weather, bump = extra.bump;
  delete extra.sway; delete extra.weather; delete extra.bump; delete extra.specular;
  const P = Object.assign({}, KIND[d[1]], PBR[name]);
  const ph = P.p ? photo(P.p) : null, lent = !ph && P.d ? photo(P.d) : null;
  const col = new THREE.Color(d[0]);
  const s = { scale: d[2], sway, weather, local: !!P.local, macro: P.macro };
  let rough = P.r !== undefined ? P.r : roughOf(d[3]), map = null;
  if (ph) {
    const om = OLD_MEAN[d[1]] || [1, 1, 1];
    tintTo(col, [col.r * om[0], col.g * om[1], col.b * om[2]], ph.mean, ph.grey ? 1 : (P.c === undefined ? 0.75 : P.c), P.k || 1);
    map = ph.map; s.scale = 1 / (P.s || ph.size); s.grainU = ph.grainU; s.keep = P.f; s.mean = ph.mean;
    if (!P.flat) { s.normal = ph.normalMap; s.normalScale = P.n; s.arm = ph.armMap; s.metalMap = !!P.m; s.aoGain = Math.min(2.2, Math.pow(1 / Math.max(ph.ao, 0.2), 0.7)); }   // (a deeply creased photograph is not a darker wall)
    rough = P.flat ? 0.9 : (P.r === undefined ? 1 : P.r);
  } else {
    if (d[1]) map = tex(d[1]);
    if (lent && map) {
      // the drawn pattern keeps its colours and its lines; the photograph gives it grain, relief and gloss at its real size
      s.detail = { map: lent.map, k: 1 / Math.max(LUMA(lent.mean), 1e-3), amt: P.da === undefined ? 0.7 : P.da, scale: 1 / (P.s || lent.size) };
      s.normal = lent.normalMap; s.normalScale = P.n === undefined ? 0.8 : P.n; s.arm = lent.armMap; s.ao = 0.7;
      s.aoGain = Math.min(2.2, Math.pow(1 / Math.max(lent.ao, 0.2), 0.7));
      if (bump) { s.normal2 = normalTex(d[1], bump); s.normal2Scale = 0.8; }
      rough = P.r === undefined ? 1 : P.r;
    } else if (d[1] && bump) s.normal = normalTex(d[1], bump);
  }
  const o = Object.assign({ color: col, roughness: rough, metalness: P.m || 0 }, extra);
  if (map) o.map = map;
  const m = surface(new THREE.MeshStandardMaterial(o), s);
  m.name = name;
  if (P.canopy) m.userData.canopy = P.canopy;   // (ground that lies under trees wherever it is: 58-light)
  return MATS[name] = m;
}
BM.M = M;
/* a matt surface of one colour, lit per pixel like everything else (sun shadows, sky light, bounce: 58-light) */
BM.matte = o => new THREE.MeshPhongMaterial(Object.assign({ specular: 0x000000, shininess: 1 }, o));
BM.MATS = MATS;
BM.MAT_DEFS = MAT_DEFS;

/* Self-lit materials for screens and signage (no lighting needed). */
const BASIC = {};
function Basic(colour, opts) {
  const k = colour + JSON.stringify(opts || {});
  if (BASIC[k]) return BASIC[k];
  return BASIC[k] = new THREE.MeshBasicMaterial(Object.assign({ color: colour }, opts || {}));
}
BM.Basic = Basic;
/* A self-lit material of its own, for anything whose colour shows its own state
   (a TV screen, a dial, a lamp): never shared, or one object would light its twins. */
BM.Own = (colour) => new THREE.MeshBasicMaterial({ color: colour });

/* ---------------- builder ---------------- */
/* A printed label: dark text on cream card (or engraved brass). */
const LABELS = {};
function labelMat(text, o) {
  o = o || {};
  const key = text + JSON.stringify(o);
  if (LABELS[key]) return LABELS[key];
  const c = document.createElement('canvas'); c.width = o.w || 256; c.height = o.h || 64;
  const g = c.getContext('2d');
  g.fillStyle = o.bg || '#e2d6b4'; g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = o.border || '#3a2a18'; g.lineWidth = 4; g.strokeRect(3, 3, c.width - 6, c.height - 6);
  g.fillStyle = o.fg || '#1a1410';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const lines = text.split('\n');
  let size = o.size || Math.min(40, Math.floor((c.height - 12) / lines.length * 0.8));
  // shrink until the longest line fits inside the border
  g.font = 'bold ' + size + 'px "Courier New", monospace';
  while (size > 8 && Math.max(...lines.map(l => g.measureText(l).width)) > c.width - 20) { size--; g.font = 'bold ' + size + 'px "Courier New", monospace'; }
  lines.forEach((l, i) => g.fillText(l, c.width / 2, c.height / 2 + (i - (lines.length - 1) / 2) * size * 1.15));
  if (o.bolt) { g.fillStyle = o.fg; g.beginPath(); g.moveTo(40, 20); g.lineTo(24, 70); g.lineTo(38, 70); g.lineTo(26, 112); g.lineTo(58, 56); g.lineTo(44, 56); g.lineTo(56, 20); g.fill(); }
  const t = new THREE.CanvasTexture(c);
  // a lit display label glows on its own; a card label needs light to be read
  const m = o.lit ? new THREE.MeshBasicMaterial({ map: t }) : new THREE.MeshPhongMaterial({ map: t, shininess: o.shiny || 10, specular: 0x222222 });
  m.userData.unique = true;
  return LABELS[key] = m;
}
BM.labelMat = labelMat;

class Builder {
  constructor(scene, phys, grid) {
    this.scene = scene; this.phys = phys; this.grid = grid;
    this.zones = {};
    for (const z of ['exterior', 'mansion', 'estate']) {   // estate: the outlying buildings, not drawn from inside the house
      const g = new THREE.Group(); g.name = 'zone:' + z; g.userData.zone = z;
      scene.add(g); this.zones[z] = g;
    }
    this.zone = 'exterior';
    this.room = 'grounds';
    this.levelName = 'ground';
    this.interactables = [];
    this.windows = phys.windows; this.doorways = phys.doorways; this.paths = phys.paths;
    this.doors = [];
    this.fixtures = [];
    this.animated = [];
    this.readables = [];
    this.labels = {};
  }
  get root() { return this.zones[this.zone]; }

  mesh(geo, mat, x, y, z, sx, sy, sz, ry, parent) {
    const m = new THREE.Mesh(geo, typeof mat === 'string' ? M(mat) : mat);
    m.position.set(x, y, z);
    if (sx === undefined) sx = 1;                                    // (a shape made to size is given none)
    m.scale.set(sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz);
    if (ry) m.rotation.y = ry;
    m.matrixAutoUpdate = false; m.updateMatrix();
    (parent || this.root).add(m);
    return m;
  }
  /* A box by centre and size. */
  box(mat, x, y, z, sx, sy, sz, ry, parent) { return this.mesh(G.box, mat, x, y, z, sx, sy, sz, ry, parent); }
  /* A box by extents. */
  boxE(mat, x0, x1, y0, y1, z0, z1, parent) {
    return this.box(mat, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), 0, parent);
  }
  /* A solid box: visual plus collision. */
  solid(mat, x0, x1, y0, y1, z0, z1, o) {
    o = o || {};
    const m = mat ? this.boxE(mat, x0, x1, y0, y1, z0, z1) : null;
    const w = this.phys.addWall(x0, x1, z0, z1, y0, y1, o);
    if (m) m.userData.wall = w.id;
    return w;
  }
  furniture(mat, cx, cz, y0, sx, sy, sz, name) {
    const w = this.solid(mat, cx - sx / 2, cx + sx / 2, y0, y0 + sy, cz - sz / 2, cz + sz / 2, { kind: 'furniture', tag: name || 'furniture' });
    w.room = this.room;
    return w;
  }
  floor(mat, x0, x1, z0, z1, y, thick, holes) {
    thick = thick || 0.2;
    const rects = this.phys.rectWithHoles(x0, x1, z0, z1, y, y - thick, holes || [], this.room);
    if (mat) for (const r of rects) this.boxE(mat, r.x0, r.x1, y - thick, y, r.z0, r.z1);
    return rects;
  }

  /* A wall along an axis with door and window openings.
     axis 'x': runs along x at z=c. axis 'z': runs along z at x=c.
     openings: [{at, w, type:'door'|'window', head, sill, id}]
     o: {t, mat, matOut, outSign (+1/-1: which side is outdoors), y0, y1} */
  wall(axis, c, a0, a1, o, openings) {
    o = o || {};
    const t = o.t || 0.2, y0 = o.y0 || 0, y1 = o.y1 !== undefined ? o.y1 : y0 + 4.2;
    const mat = o.mat || 'plaster';
    openings = (openings || []).slice().sort((p, q) => p.at - q.at);
    const seg = (s, e, ya, yb, kind) => {
      if (e - s < 0.001 || yb - ya < 0.001) return;
      const ex = axis === 'x' ? [s, e, c - t / 2, c + t / 2] : [c - t / 2, c + t / 2, s, e];
      this.phys.addWall(ex[0], ex[1], ex[2], ex[3], ya, yb, { kind: kind || 'wall' });
      if (o.matOut && o.outSign) {
        // two skins: outside face and inside face
        const h = t / 2;
        const inner = axis === 'x' ? [s, e, c - o.outSign * h, c] : [c - o.outSign * h, c, s, e];
        const outer = axis === 'x' ? [s, e, c, c + o.outSign * h] : [c, c + o.outSign * h, s, e];
        this.boxE(mat, inner[0], inner[1], ya, yb, inner[2], inner[3]);
        this.boxE(o.matOut, outer[0], outer[1], ya, yb, outer[2], outer[3]);
      } else {
        // an inside wall stops just under the floor above, so its top never shows through (and flickers in) that floor
        this.boxE(mat, ex[0], ex[1], ya, yb === y1 ? yb - 0.025 : yb, ex[2], ex[3]);
      }
    };
    // (the outbuildings' and the garden walls' are of one skin: every ground-floor door and archway of theirs has one too)
    // A door between two rooms has a hardwood saddle instead: the tiles of one room and the parquet or carpet of the next had each
    // stopped at its own face of the wall, with a strip of bare boards a step lower between them.
    const threshold = (op, s, e) => {
      if (op.threshold === false) return;
      const outer = (o.matOut && o.outSign) || (this.zone !== 'mansion' && Math.abs(y0) < 0.5);
      if (!outer && op.type !== 'door') return;
      const th = op.threshold || (outer ? 'gothicTrim' : op.casing || 'darkWood'), lip = outer ? 0.015 : 0.012, top = y0 + (outer ? 0.042 : 0.036);
      if (axis === 'x') this.boxE(th, s, e, y0, top, c - t / 2 - lip, c + t / 2 + lip); else this.boxE(th, c - t / 2 - lip, c + t / 2 + lip, y0, top, s, e);
    };
    let cur = a0;
    for (const op of openings) {
      const s = op.at - op.w / 2, e = op.at + op.w / 2;
      seg(cur, s, y0, y1);
      if (op.type === 'door') {
        const head = y0 + (op.head || 2.3);
        seg(s, e, head, y1);
        const d = {
          id: op.id || ('door' + this.doorways.length), x: axis === 'x' ? op.at : c, z: axis === 'x' ? c : op.at,
          y: y0, axis, width: op.w, thick: t, zone: this.zone, room: this.room, head: head - y0,
        };
        this.doorways.push(d);
        // an outside door has a stone threshold through the thickness of its wall. (There had been none: the floors of the rooms
        // stop at the inner face of the wall and the paving at the outer, so under the front doors, the lodge door, the garage
        // doors and the rest a strip of the bare ground showed, grass and all.)
        threshold(op, s, e);
        // casing
        const cm = op.casing || 'darkWood';
        const ct = t + 0.06;
        // (a door in an outside wall of two skins can name one surround for outdoors and another for indoors: the front doors had
        //  been framed in weathered stone inside the hall as well as out.)
        const split = !!(o.matOut && o.outSign && op.casingIn && op.casingIn !== cm), cin = op.casingIn;
        const cased = (a0, a1, ya, yb) => {
          for (const [m, lo, hi] of split ? [[cm, Math.min(c, c + o.outSign * ct / 2), Math.max(c, c + o.outSign * ct / 2)], [cin, Math.min(c, c - o.outSign * ct / 2), Math.max(c, c - o.outSign * ct / 2)]] : [[cm, c - ct / 2, c + ct / 2]])
            if (axis === 'x') this.boxE(m, a0, a1, ya, yb, lo, hi); else this.boxE(m, lo, hi, ya, yb, a0, a1);
        };
        cased(s - 0.08, s, y0, head + 0.08); cased(e, e + 0.08, y0, head + 0.08); cased(s - 0.08, e + 0.08, head, head + 0.1);
      } else if (op.type === 'window') {
        const sill = y0 + (op.sill || 0.9), head = y0 + (op.head || 2.7);
        seg(s, e, y0, sill);
        seg(s, e, head, y1);
        this.windowPane(axis, c, s, e, sill, head, o.outSign || 1, t, op);
      } else if (op.type === 'lancet') {
        // a lancet: a hole from sill to head, glazed by whoever made it (the glass stops you, not the view)
        const sill = y0 + (op.sill || 1.2), head = y0 + (op.head || 3.2);
        seg(s, e, y0, sill); seg(s, e, head, y1);
        const gx = axis === 'x' ? [s, e, c - 0.03, c + 0.03] : [c - 0.03, c + 0.03, s, e];
        this.phys.addWall(gx[0], gx[1], gx[2], gx[3], sill, head, { kind: 'glass' });
      } else if (op.type === 'arch') {
        seg(s, e, y0 + (op.head || 3), y1);
        threshold(op, s, e);
        this.doorways.push({ id: op.id || ('arch' + this.doorways.length), x: axis === 'x' ? op.at : c, z: axis === 'x' ? c : op.at, y: y0, axis, width: op.w, thick: t, zone: this.zone, room: this.room, head: (op.head || 3) - 0.12 });
      }
      cur = e;
    }
    seg(cur, a1, y0, y1);
  }

  /* A real glazed window: glass you can see through, glazing bars, a sill. */
  windowPane(axis, c, s, e, sill, head, outSign, t, op) {
    const w = e - s, h = head - sill, mid = (s + e) / 2, cy = (sill + head) / 2;
    // the upper sash is fixed; the lower sash lives in its own group so it can slide up
    const glass = axis === 'x'
      ? this.box('glass', mid, cy + h / 4, c, w, h / 2, 0.02)
      : this.box('glass', c, cy + h / 4, mid, 0.02, h / 2, w);
    glass.userData.glass = true;
    // the lower sash runs in its own track, just inside the upper one, so it can slide up in front of it
    const inset = -outSign * 0.045;
    const sashG = new THREE.Group(); sashG.position.set(axis === 'x' ? mid : c + inset, sill, axis === 'x' ? c + inset : mid); this.root.add(sashG);
    const sashFm = op.frame || 'white';
    const lower = this.box('glass', 0, h / 4, 0, axis === 'x' ? w : 0.02, h / 2, axis === 'x' ? 0.02 : w, 0, sashG); lower.userData.glass = true;
    this.box(sashFm, 0, h / 4, 0, axis === 'x' ? 0.04 : 0.065, h / 2, axis === 'x' ? 0.065 : 0.04, 0, sashG);                      // its glazing bar
    this.box(sashFm, 0, 0.03, 0, axis === 'x' ? w : 0.08, 0.06, axis === 'x' ? 0.08 : w, 0, sashG);                                 // bottom rail
    this.box(sashFm, 0, h / 2 - 0.035, 0, axis === 'x' ? w : 0.08, 0.07, axis === 'x' ? 0.08 : w, 0, sashG);                       // its meeting rail
    this.box(sashFm, 0, h / 4, 0, axis === 'x' ? w : 0.06, 0.04, axis === 'x' ? 0.06 : w, 0, sashG);                              // its cross bar
    for (const e2 of [-1, 1]) this.box(sashFm, axis === 'x' ? e2 * (w / 2 - 0.03) : 0, h / 4, axis === 'x' ? 0 : e2 * (w / 2 - 0.03), axis === 'x' ? 0.05 : 0.07, h / 2, axis === 'x' ? 0.07 : 0.05, 0, sashG); // its stiles
    sashG.traverse(m => { m.userData.dynamic = true; });
    const g = axis === 'x' ? [s, e, c - 0.03, c + 0.03] : [c - 0.03, c + 0.03, s, e];
    this.phys.addWall(g[0], g[1], g[2], g[3], sill, head, { kind: 'glass' });
    // a sash window: stiles, a stout meeting rail, one glazing bar in each sash, a sill
    const bar = 0.04, fm = op.frame || 'white';
    if (axis === 'x') {
      this.box(fm, mid, cy + h / 4, c, bar, h / 2, 0.07);
      this.box(fm, mid, cy + 0.03, c, w, 0.06, 0.09);
      for (const e of [-1, 1]) this.box(fm, mid + e * (w / 2 - 0.03), cy, c + inset / 2, 0.06, h, 0.15);
      this.box(fm, mid, cy + h / 4, c, w, bar, 0.06);
      this.box(fm, mid, head - 0.03, c, w, 0.06, 0.09);
      this.box('stone', mid, sill - 0.04, c + outSign * 0.05, w + 0.2, 0.08, t + 0.12);
      // the window board: painted wood over the stone, from the sash to a nosing proud of the wall (the weathered stone of the sill had run on into the room)
      if (t / 2 - 0.05 > 0.02) this.box(sashFm, mid, sill + 0.006, c - outSign * (0.08 + (t / 2 - 0.05) / 2), w - 0.004, 0.012, t / 2 - 0.05);
      if (t / 2 - 0.05 > 0.02) { this.box(sashFm, mid, sill + 0.006, c - outSign * (t / 2 + 0.014), w + 0.26, 0.012, 0.032);   // its horns, and the apron under it over the end of the stone
        this.box(sashFm, mid, sill - 0.043, c - outSign * (t / 2 + 0.011), w + 0.22, 0.09, 0.024); }
      // (no shutter leaves: the ninety there were had been drawn inside the wall beside each window, where nothing could see them,
      //  and the curtains hang in that place)
    } else {
      this.box(fm, c, cy + h / 4, mid, 0.07, h / 2, bar);
      this.box(fm, c, cy + 0.03, mid, 0.09, 0.06, w);
      for (const e of [-1, 1]) this.box(fm, c + inset / 2, cy, mid + e * (w / 2 - 0.03), 0.15, h, 0.06);
      this.box(fm, c, cy + h / 4, mid, 0.06, bar, w);
      this.box(fm, c, head - 0.03, mid, 0.09, 0.06, w);
      this.box('stone', c + outSign * 0.05, sill - 0.04, mid, t + 0.12, 0.08, w + 0.2);
      if (t / 2 - 0.05 > 0.02) this.box(sashFm, c - outSign * (0.08 + (t / 2 - 0.05) / 2), sill + 0.006, mid, t / 2 - 0.05, 0.012, w - 0.004);
      if (t / 2 - 0.05 > 0.02) { this.box(sashFm, c - outSign * (t / 2 + 0.014), sill + 0.006, mid, 0.032, 0.012, w + 0.26);
        this.box(sashFm, c - outSign * (t / 2 + 0.011), sill - 0.043, mid, 0.024, 0.09, w + 0.22); }
    }
    const rec = {
      id: op.id || ('window' + this.windows.length), zone: this.zone, room: this.room,
      x: axis === 'x' ? mid : c, y: cy, z: axis === 'x' ? c : mid,
      nx: axis === 'z' ? outSign : 0, nz: axis === 'x' ? outSign : 0, w, h, sill, head,
      sash: sashG, open: false, sashT: 0, curtains: null,
    };
    this.windows.push(rec);
    return rec;
  }

  /* ---------------- light fittings ----------------
     style: pendant|chandelier|sconce|tube|street|lantern|cage|bulkhead|lamp|strip|fire|beacon|none
     The visual fitting carries a bulb mesh whose glow follows the record. */
  fixture(o) {
    const rec = this.grid.addLight(Object.assign({ zone: this.zone, room: this.room, level: this.levelName }, o));
    const [x, y, z] = o.pos;
    const style = o.style || 'pendant';
    rec.style = style;                    // (the room's finishes look for its pendant, to put the ceiling rose over it: 48-interior)
    const nx = o.nx || 0, nz = o.nz || 0; // wall normal for sconces
    let bulbSize = 0.12;
    const drawn = BM.drawFitting ? BM.drawFitting(this, style, o, rec) : undefined; // the finer fittings, in 31c
    if (drawn !== undefined) bulbSize = drawn;
    else switch (style) {
      case 'pendant':
        this.box('iron', x, (y + (o.ceiling || y + 0.8)) / 2 + 0.15, z, 0.015, (o.ceiling || y + 0.8) - y - 0.3, 0.015);
        this.mesh(G.cone, 'fabricCream', x, y + 0.15, z, 0.55, 0.3, 0.55);
        break;
      case 'chandelier':
        this.box('brass', x, y + 0.9, z, 0.03, 1.6, 0.03);
        { const rg = this.mesh(G.ring, 'brass', x, y, z, 1.4, 1.4, 1.4); rg.rotation.x = -Math.PI / 2; rg.updateMatrix(); }
        this.mesh(G.sphere, 'brass', x, y - 0.1, z, 0.25);
        for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; this.mesh(G.cyl, 'porcelain', x + Math.cos(a) * 0.65, y + 0.06, z + Math.sin(a) * 0.65, 0.05, 0.12, 0.05); }
        bulbSize = 0.3;
        break;
      case 'sconce':
        this.box('brass', x - nx * 0.06, y - 0.12, z - nz * 0.06, nz ? 0.14 : 0.04, 0.28, nx ? 0.14 : 0.04);
        this.box('brass', x - nx * 0.02, y - 0.05, z - nz * 0.02, nz ? 0.04 : 0.12, 0.03, nx ? 0.04 : 0.12);
        this.mesh(G.cone, 'fabricCream', x, y + 0.08, z, 0.2, 0.18, 0.2);
        bulbSize = 0.09;
        break;
      case 'tube':
        this.box('white', x, y + 0.04, z, o.len || 1.4, 0.06, 0.18, o.ry || 0);
        bulbSize = 0;
        rec.bulbBox = this.box(Basic(0x111111), x, y - 0.01, z, (o.len || 1.4) - 0.1, 0.05, 0.08, o.ry || 0);
        break;
      case 'street':
        this.mesh(G.post, 'iron', x, (y - 0.4) / 2, z, 0.14, y - 0.4, 0.14);
        this.box('iron', x, y + 0.25, z, 0.42, 0.06, 0.42);
        this.mesh(G.cone, 'iron', x, y + 0.42, z, 0.5, 0.3, 0.5);
        bulbSize = 0.22;
        break;
      case 'lantern':
        this.box('iron', x - nx * 0.15, y, z - nz * 0.15, nz ? 0.06 : 0.3, 0.06, nx ? 0.06 : 0.3);
        this.mesh(G.cone, 'iron', x, y + 0.24, z, 0.32, 0.18, 0.32);
        bulbSize = 0.14;
        break;
      case 'cage':
        this.box('metalDark', x, y + 0.12, z, 0.22, 0.05, 0.22);
        this.mesh(G.post, 'iron', x, y, z, 0.2, 0.22, 0.2).userData.wire = true;
        bulbSize = 0.1;
        break;
      case 'bulkhead':
        this.box('metalDark', x - nx * 0.06, y, z - nz * 0.06, nz ? 0.32 : 0.1, 0.22, nx ? 0.32 : 0.1);
        bulbSize = 0.13;
        break;
      case 'lamp':
        this.mesh(G.cyl, 'brass', x, y - 0.32, z, 0.08, 0.42, 0.08);
        this.mesh(G.cone, 'fabricCream', x, y + 0.04, z, 0.38, 0.3, 0.38);
        bulbSize = 0.08;
        break;
      case 'flood': {
        // a garden floodlight: a ground plate and a stem, a yoke, and a small finned lamp head turned and tilted the way
        // it throws its light (o.dir), its lens to the front
        const d = o.dir || [0, 0.4, 1], hl = Math.hypot(d[0], d[2]) || 1, ry = Math.atan2(d[0], d[2]), tilt = Math.atan2(d[1], hl);
        const f = [Math.sin(ry) * Math.cos(tilt), Math.sin(tilt), Math.cos(ry) * Math.cos(tilt)], u = [-Math.sin(ry) * Math.sin(tilt), Math.cos(tilt), -Math.cos(ry) * Math.sin(tilt)], r = [Math.cos(ry), 0, -Math.sin(ry)];
        const part = (mat, af, au, ar, sx, sy, sz) => { const m = this.mesh(G.box, mat, x + f[0] * af + u[0] * au + r[0] * ar, y + f[1] * af + u[1] * au + r[1] * ar, z + f[2] * af + u[2] * au + r[2] * ar, sx, sy, sz); m.rotation.order = 'YXZ'; m.rotation.set(-tilt, ry, 0); m.updateMatrix(); return m; };
        this.mesh(G.cyl, 'iron', x, 0.012, z, 0.2, 0.024, 0.2);
        this.mesh(G.post, 'iron', x, (y - 0.1) / 2, z, 0.034, y - 0.1, 0.034);
        this.box('iron', x, y - 0.105, z, 0.27, 0.016, 0.034, ry);                                        // the yoke: a bar under the head and a cheek each side
        for (const sd of [-1, 1]) this.box('iron', x + r[0] * sd * 0.127, y - 0.05, z + r[2] * sd * 0.127, 0.012, 0.11, 0.034, ry);
        part('black', -0.01, 0, 0, 0.23, 0.15, 0.09);                                                      // the head
        for (let k = 0; k < 4; k++) part('iron', -0.066, (k - 1.5) * 0.034, 0, 0.2, 0.01, 0.024);         // cooling fins on its back
        part('iron', 0.036, 0, 0, 0.245, 0.165, 0.012);                                                    // the rim round the lens
        bulbSize = 0.11;
        break; }
      case 'bollard':
        this.mesh(G.post, 'iron', x, (y - 0.12) / 2, z, 0.14, y - 0.12, 0.14);
        this.mesh(G.cone, 'iron', x, y + 0.16, z, 0.26, 0.14, 0.26);
        bulbSize = 0.13;
        break;
      case 'beacon':
        this.mesh(G.cyl, 'metalDark', x, y - 0.12, z, 0.26, 0.1, 0.26);
        bulbSize = 0.16;
        break;
      case 'strip':
        bulbSize = 0;
        rec.bulbBox = this.box(Basic(0x111111), x, y, z, o.len || 2, 0.05, 0.05, o.ry || 0);
        break;
      case 'cobra': // a sodium lantern hung from a pole's arm
        this.box('metalDark', x, y + 0.12, z, 0.36, 0.14, 0.62);
        this.box('iron', x, y + 0.22, z + 0.12, 0.2, 0.08, 0.5);
        bulbSize = 0.2;
        break;
      case 'fire': case 'none':
        bulbSize = 0;
        break;
    }
    if (bulbSize > 0) {
      rec.bulb = this.mesh(G.lowSphere, new THREE.MeshBasicMaterial({ color: 0x15110c }), x, y, z, bulbSize);
      rec.bulb.userData.dynamic = true;
    }
    if (rec.bulbBox) rec.bulbBox.material = new THREE.MeshBasicMaterial({ color: 0x15110c }), rec.bulbBox.userData.dynamic = true;
    if (o.scorch) {
      rec.scorch = this.box('scorch', x - nx * 0.0, y + 0.1, z - nz * 0.0, nz ? 0.9 : 0.02, 1.1, nx ? 0.9 : 0.02);
      rec.scorch.position.set(x - nx * 0.11 + (nx ? 0 : 0), y + 0.15, z - nz * 0.11);
      rec.scorch.updateMatrix();
      rec.scorch.visible = false;
      rec.scorch.userData.dynamic = true;
    }
    this.fixtures.push(rec);
    return rec;
  }

  /* A real door in a doorway: one leaf, or two meeting in the middle. It
     swings on its hinge(s), blocks the way while shut, and can be worked from
     either side. o: id, axis ('x': the wall runs along x at z = c; 'z': along
     z at x = c), at (centre along the wall), c, w, h, hinge ('low'|'high'|
     'both'), swing (+1|-1: the side the free edge moves to, along the wall's
     normal), mat, dur, sound ('creak'|'groan'), label, wallT. */
  hingedDoor(o) {
    const y0 = o.y0 !== undefined ? o.y0 : this.levelFloor(), w = o.w, thick = o.thick || 0.07, axis = o.axis;
    // A leaf fills its doorway. Where the opening it hangs in is taller than the height the leaf was given, the leaf is made to fit
    // it, less a crack at the head: doors all over the house and the lodge had stood 5 to 20 cm short of the heads of their frames,
    // with daylight over the top of them. (A garden gate, which need not reach its arch, asks not to be fitted.)
    // And it hangs a finger clear of its threshold, so that it swings over the tiles, parquet and carpet of the rooms and not through them.
    let h = o.h || 2.1, lift = 0;
    { const dw = this.doorways.find(d => d.axis === axis && Math.abs(d.y - y0) < 0.1 && Math.abs((axis === 'x' ? d.x : d.z) - o.at) < 0.06 && Math.abs((axis === 'x' ? d.z : d.x) - o.c) < 0.35);
      if (dw && o.fit !== false) { if (dw.head - h > 0.012 && dw.head - h < 0.3) h = dw.head - 0.004; lift = 0.046; h -= lift; } }
    const hinges = o.hinge === 'both' ? [-1, 1] : [o.hinge === 'high' ? 1 : -1];
    const leafW = o.hinge === 'both' ? w / 2 : w;
    const leaves = [];
    for (const hs of hinges) {
      const pivot = new THREE.Group();
      const along = o.at + hs * w / 2;
      if (axis === 'x') pivot.position.set(along, y0 + lift, o.c); else pivot.position.set(o.c, y0 + lift, along);
      this.root.add(pivot);
      const sign = -hs; // the leaf runs from its hinge towards the door's centre
      const lx = axis === 'x' ? sign * leafW / 2 : 0, lz = axis === 'x' ? 0 : sign * leafW / 2;
      const sx = axis === 'x' ? leafW : thick, sz = axis === 'x' ? thick : leafW;
      // parts of the leaf, placed by distance from the hinge (u), height (y) and offset through the leaf (f)
      const lg = pivot;
      const part = (mat, u, y, f, a, hh, d) => this.box(mat, axis === 'x' ? sign * u : f, y, axis === 'x' ? f : sign * u, axis === 'x' ? a : d, hh, axis === 'x' ? d : a, 0, lg);
      const outS = o.outside || 1;
      if (o.style === 'glazed') {
        // a Victorian back door: stiles and rails, four raised and fielded panels below the lock rail, six panes of glass above
        const m = o.mat || 'doorGreen', lockY = 1.0, bot = 0.24, top = 0.12, st = 0.11, mid = 0.1;
        part(m, st / 2, h / 2, 0, st, h, thick); part(m, leafW - st / 2, h / 2, 0, st, h, thick);
        part(m, leafW / 2, bot / 2, 0, leafW - 2 * st, bot, thick);
        part(m, leafW / 2, lockY, 0, leafW - 2 * st, 0.17, thick);
        part(m, leafW / 2, h - top / 2, 0, leafW - 2 * st, top, thick);
        const pTop = lockY - 0.085, pH = pTop - bot, pW = (leafW - 2 * st - mid) / 2;
        part(m, leafW / 2, bot + pH / 2, 0, mid, pH, thick);
        for (const e of [-1, 1]) {
          const u = leafW / 2 + e * (mid / 2 + pW / 2);
          part(m, u, bot + pH / 2, 0, pW, pH, thick * 0.45);                                   // the panel, thinner than the frame
          part(m, u, bot + pH / 2, 0, pW - 0.07, pH - 0.07, thick * 0.6);   // its raised field, standing proud of the panel on both faces
        }
        const gB = lockY + 0.085, gH = h - top - gB, gW = leafW - 2 * st;
        const gl = part('glass', leafW / 2, gB + gH / 2, 0, gW, gH, 0.008); gl.userData.glass = true;
        part(m, leafW / 2, gB + gH / 2, 0, 0.028, gH, 0.04);
        for (const k of [1, 2]) part(m, leafW / 2, gB + gH * k / 3, 0, gW, 0.028, 0.04);
        part(m, leafW / 2, 0.075, outS * (thick / 2 + 0.025), leafW - 0.02, 0.05, 0.05);   // the weatherboard, throwing rain off the sill
        part('black', leafW - 0.14, lockY, -outS * (thick / 2 + 0.018), 0.16, 0.11, 0.035);   // the rim lock, on the inside face
        for (const face of [-1, 1]) { const f0 = face * (thick / 2 + (face === -outS ? 0.05 : 0.02));
          const [kx, kz] = axis === 'x' ? [sign * (leafW - 0.09), f0] : [f0, sign * (leafW - 0.09)];
          this.mesh(G.sphere, o.knobMat || 'brass', kx, lockY, kz, 0.055, 0.055, 0.055, 0, lg);
          if (face === outS) part('brass', leafW - 0.09, lockY - 0.09, face * (thick / 2 + 0.004), 0.03, 0.05, 0.006); }   // the keyhole escutcheon
      } else if (o.style === 'ledged') {
        // a ledged and braced plank door: tongued boards on the outside, ledges and a brace inside, black strap hinges and a thumb latch
        const m = o.mat || 'shutter', n = Math.max(4, Math.round(leafW / 0.17)), bw = leafW / n, bt = thick * 0.6;
        part(m, leafW / 2, h / 2, outS * (thick / 2 - bt / 2), leafW, h, bt);
        for (let i = 1; i < n; i++) part('darkWood', bw * i, h / 2, outS * (thick / 2 + 0.001), 0.01, h - 0.02, 0.004);   // the dark joints between the boards, on the face
        const ledges = [0.28, h / 2, h - 0.28], inF = -outS * (thick / 2 - (thick - bt) / 2);
        for (const y of ledges) part(m, leafW / 2, y, inF, leafW - 0.05, 0.14, thick - bt);
        for (const [ya, yb] of [[ledges[0], ledges[1]], [ledges[1], ledges[2]]]) {
          const du = leafW - 0.2, dy = yb - ya - 0.14, len = Math.hypot(du, dy), ang = Math.atan2(dy, du);
          const br = part(m, leafW / 2, (ya + yb) / 2, inF, len, 0.11, thick - bt);
          if (axis === 'x') br.rotation.z = sign * -ang; else br.rotation.x = sign * ang;   // the brace climbs away from the hinge, as it should
          br.updateMatrix();
        }
        for (const y of [ledges[0], ledges[2]]) { part('black', leafW * 0.32, y, outS * (thick / 2 + 0.005), leafW * 0.64, 0.045, 0.008);   // strap hinges along the ledges
}
        part('black', leafW - 0.1, 1.05, outS * (thick / 2 + 0.02), 0.04, 0.3, 0.035);   // the latch's grip outside
        part('black', leafW - 0.16, 1.12, -outS * (thick / 2 + 0.03), 0.22, 0.025, 0.02);   // the bar and its keeper inside
      } else {
      this.box(o.mat || 'darkWood', lx, h / 2, lz, sx, h, sz, 0, pivot);
      // raised panels on both faces, a rail between, and a knob at the free edge
      for (const face of [-1, 1]) {
        const off = face * (thick / 2 + 0.012);
        const px = axis === 'x' ? lx : off, pz = axis === 'x' ? off : lz;
        const pw = leafW - 0.22;
        for (const [py, ph] of [[h * 0.3, h * 0.42], [h * 0.76, h * 0.26]]) this.box(o.panelMat || 'panel', px, py, pz, axis === 'x' ? pw : 0.02, ph, axis === 'x' ? 0.02 : pw, 0, pivot);
        const kx = axis === 'x' ? sign * (leafW - 0.12) : off * 1.6, kz = axis === 'x' ? off * 1.6 : sign * (leafW - 0.12);
        this.mesh(G.sphere, o.knobMat || 'brass', kx, 1.0, kz, 0.06, 0.06, 0.06, 0, pivot);
      }
      }
      // the leaf throws a shadow; its hardware, joint lines and mouldings are too small to, and would only cost a draw each
      pivot.traverse(m => { m.userData.dynamic = true; if (m.isMesh && m !== pivot.children[0]) { const sc = m.scale; if (Math.min(sc.x, sc.y, sc.z) < 0.03 || Math.max(sc.x, sc.y, sc.z) < 0.4) m.castShadow = false; } });
      leaves.push({ pivot, sign });
    }
    const wt = o.wallT || 0.3;
    const wall = axis === 'x'
      ? this.phys.addWall(o.at - w / 2, o.at + w / 2, o.c - wt / 2, o.c + wt / 2, y0, y0 + h, { kind: 'door', tag: o.id })
      : this.phys.addWall(o.c - wt / 2, o.c + wt / 2, o.at - w / 2, o.at + w / 2, y0, y0 + h, { kind: 'door', tag: o.id });
    const door = {
      id: o.id, leaves, wall, axis, at: o.at, c: o.c, w, wt, y0, swing: o.swing || -1, maxAngle: o.maxAngle || 1.75,
      open: false, opened: false, t: 0, target: 0, moving: false, dur: o.dur || 1.6, sound: o.sound || 'creak', label: o.label || 'the door',
      angle(a) { for (const l of this.leaves) l.pivot.rotation.y = (this.axis === 'x' ? -l.sign * this.swing : l.sign * this.swing) * a; },
    };
    this.doors.push(door);
    if (o.interact !== false) {
      for (const side of [-1, 1]) {
        const n = axis === 'x' ? [0, side] : [side, 0];
        const pos = axis === 'x' ? [o.at, y0 + 1.1, o.c + side * (wt / 2 + 0.05)] : [o.c + side * (wt / 2 + 0.05), y0 + 1.1, o.at];
        this.interactable({
          id: side === (o.outside || 1) ? o.id : o.id + '-in', kind: 'door', door, pos, n, approachDist: 0.95,
          label: () => (door.open ? 'Close ' : 'Open ') + door.label,
          act: g => (g.useDoor ? g.useDoor(door) : g.toggleDoor(door)),
        });
      }
    }
    return door;
  }

  /* ---------------- interactables ---------------- */
  interactable(o) {
    const it = Object.assign({
      zone: this.zone, room: this.room, level: this.levelName, reach: 2.0, kind: 'control', approachDist: 0.9,
    }, o);
    it.pos = { x: o.pos[0], y: o.pos[1], z: o.pos[2] };
    it.n = { x: (o.n || [0, 1])[0], z: (o.n || [0, 1])[1] };
    it.floorY = o.floorY !== undefined ? o.floorY : (o.pos[1] < 1.9 + this.levelFloor() ? this.levelFloor() : this.levelFloor());
    it.approach = { x: it.pos.x + it.n.x * it.approachDist, y: it.floorY, z: it.pos.z + it.n.z * it.approachDist };
    this.interactables.push(it);
    if (it.kind === 'readable') this.readables.push(it);
    return it;
  }
  levelFloor() {
    return { ground: 0, upper: 4.2, attic: 8.2, cellar: -3.2, tower: 10.8, clock: 15.2, belfry: 21.0, annexe: 3.2 }[this.levelName] || 0;
  }
  /* A wall switch you can see: a brass plate flush on the wall with a toggle
     that flips up (on) and down (off). `ids` are the fittings it controls. */
  switchPlate(it, ids) {
    const n = it.n, p = it.pos;
    // find the wall face behind the switch position
    const w = this.phys.occluded(p.x + n.x * 0.05, p.y, p.z + n.z * 0.05, p.x - n.x * 0.8, p.y, p.z - n.z * 0.8);
    let fx = p.x, fz = p.z;
    if (w && w.x0 !== undefined) {
      if (n.x) fx = n.x > 0 ? w.x1 : w.x0;
      if (n.z) fz = n.z > 0 ? w.z1 : w.z0;
    }
    const ry = Math.atan2(n.x, n.z);
    // a brass dolly switch on a varnished wooden pattress, 1960s wiring on 1860s walls
    this.box('frame', fx + n.x * 0.009, p.y, fz + n.z * 0.009, 0.088, 0.088, 0.018, ry);   // (18 mm: proud of a tiled wall, whose tiles are 14)
    const base = this.mesh(G.cyl, 'brass', fx + n.x * 0.019, p.y, fz + n.z * 0.019, 0.064, 0.01, 0.064);
    base.rotation.set(Math.PI / 2, ry, 0, 'YXZ'); base.updateMatrix();
    this.mesh(G.cyl, 'black', fx + n.x * 0.025, p.y, fz + n.z * 0.025, 0.026, 0.004, 0.026).rotation.set(Math.PI / 2, ry, 0, 'YXZ');
    // the dolly pivots at the base: up for on, down for off
    const lever = new THREE.Group();
    lever.position.set(fx + n.x * 0.026, p.y, fz + n.z * 0.026);
    lever.rotation.order = 'YXZ'; lever.rotation.y = ry;
    const dolly = this.mesh(G.cyl, 'brass', 0, 0, 0.02, 0.016, 0.04, 0.016, 0, lever);
    dolly.rotation.x = Math.PI / 2; dolly.updateMatrix();
    this.mesh(G.sphere, 'brass', 0, 0, 0.04, 0.011, 0.011, 0.011, 0, lever);
    this.root.add(lever);
    lever.traverse(m => { m.userData.dynamic = true; });
    // an engraved strip above the switch says what it works
    const text = (typeof it.label === 'function' ? it.label() : it.label || '').replace(/ lights?$/i, '').toUpperCase();
    if (text) this.mesh(G.plane, BM.labelMat(text, { w: 256, h: 48, size: 22, bg: '#8a6a2c', fg: '#241808', border: '#5a4418' }), fx + n.x * 0.0165, p.y + 0.072, fz + n.z * 0.0165, 0.17, 0.032, 1, ry);   // (in front of the tiles of a kitchen or bathroom wall: it had been 2 mm behind them)
    it.switchVisual = { lever, ids, ry };
    it.controls = ids;
    it.leverOn = ids.some(id => { const l = this.grid.light(id); return l && l.on && !l.dead; });
    it.pos = { x: fx + n.x * 0.03, y: p.y, z: fz + n.z * 0.03 };
    it.approach = { x: it.pos.x + n.x * it.approachDist, y: it.floorY, z: it.pos.z + n.z * it.approachDist };
    return lever;
  }
  /* A light switch: interactable plus a visible plate whose toggle follows it. */
  lightSwitch(id, label, pos, n, ids) {
    const it = this.interactable({ id, label, pos, n, act: g => { it.leverOn = g.toggleFittings(ids); } });
    this.switchPlate(it, ids);
    return it;
  }

  /* A readable item: a sheet of paper (or book, plaque) and its text. */
  readable(id, title, text, pos, n, o) {
    o = o || {};
    const [x, y, z] = pos;
    if (o.visual !== false) {
      if (o.book) {
        this.box('fabricRed', x, y + 0.03, z, 0.22, 0.06, 0.3);
        this.box('paper', x + 0.01, y + 0.03, z, 0.2, 0.045, 0.28);
      } else if (o.plaque) {
        this.box('brass', x, y, z, n[0] ? 0.02 : 0.3, 0.18, n[1] ? 0.02 : 0.3);
      } else {
        const p = this.box('paper', x, y + 0.002, z, 0.21, 0.004, 0.29, o.ry || 0.2);   // (a few sheets: it had been a slab a centimetre thick)
        p.userData.paper = true; (this.notes || (this.notes = [])).push(p);
      }
    }
    return this.interactable(Object.assign({ id, kind: 'readable', title, text, pos, n, label: 'Read: ' + title }, o));
  }
}
BM.Builder = Builder;
})();
