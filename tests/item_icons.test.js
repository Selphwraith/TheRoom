'use strict';
// item_icons.test.js: every weapon and device has a pixel-art icon, wired to the hotbar,
// backpack, merchant and floor items; a missing file falls back to the emoji.
const fs = require('fs'), path = require('path');
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');
const ROOT = path.join(__dirname, '..');
const TYPES = ['knife', 'club', 'torch', 'bow', 'xbow', 'stunbow', 'stunxbow', 'slayer', 'mine', 'noisemaker', 'dynamite'];

test('icons: all 11 weapon and device icons exist, are 40x40 PNGs, and the table points at them', () => {
  const g = createGame({ seed: 95 });
  for (const t of TYPES) {
    const f = g.eval(`ITEM_ICON_FILES['${t}']`);
    assertEq(f, 'sprites/icons/' + t + '.png', t);
    const buf = fs.readFileSync(path.join(ROOT, f));
    assertEq(buf.slice(1, 4).toString(), 'PNG', t + ' is a PNG');
    assertEq(buf.readUInt32BE(16) + 'x' + buf.readUInt32BE(20), '40x40', t + ' size');
  }
});

test('icons: every weapon the game can hand out has one', () => {
  const g = createGame({ seed: 96 });
  const missing = g.eval(`Object.keys(WEAPONS).filter(t=>!ITEM_ICON_FILES[t])`);
  assertEq(missing.length, 0, 'no icon for ' + missing.join(','));
});

test('icons: iconHTML gives a crisp image when loaded and the emoji when not; the shop card uses it', () => {
  const g = createGame({ seed: 97 });
  assertEq(g.eval(`iconHTML('xbow',WEAPONS.xbow)`), WEAPONS_ICON(g, 'xbow'), 'not loaded: the emoji');
  g.eval(`ITEM_ICONS.xbow={img:{},loaded:true}`);
  const h = g.eval(`iconHTML('xbow',WEAPONS.xbow)`);
  assert(/<img src="sprites\/icons\/xbow\.png"/.test(h) && /image-rendering:pixelated/.test(h), h);
  const src = fs.readFileSync(path.join(ROOT, 'labyrinth.html'), 'utf8');
  assert(/class="sIcon">\$\{\(ITEM_ICONS\[item\.id\]/.test(src), 'the merchant card asks for the icon');
  assert(/imageSmoothingEnabled=false/.test(src.slice(src.indexOf('function drawItems'), src.indexOf('function drawItems') + 1500)), 'floor items draw with smoothing off');
});
function WEAPONS_ICON(g, t) { return g.eval(`WEAPONS.${t}.icon`); }
