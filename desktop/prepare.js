// Copies the built game (../blackthorn-manor.html) into the app as game/index.html.
const fs = require('fs'), path = require('path');
const src = path.join(__dirname, '..', 'blackthorn-manor.html');
const dir = path.join(__dirname, 'game');
fs.mkdirSync(dir, { recursive: true });
fs.copyFileSync(src, path.join(dir, 'index.html'));
console.log('game copied: ' + (fs.statSync(src).size / 1e6).toFixed(1) + ' MB');
