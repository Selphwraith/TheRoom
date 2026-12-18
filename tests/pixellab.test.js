'use strict';
// pixellab.test.js — the Pixellab sprite pipeline end to end:
//   1. scripts/import-pixellab.js reads an export (zip of one PNG + one JSON)
//      whatever its frame counts, cell size or number of facings;
//   2. PX in labyrinth.html picks the right cell of the sheet for any animation,
//      facing and time, and scales by the measured figure;
//   3. the player and the Minotaurs face 8 ways (P.dir8 / E.dir8) while the
//      4-way P.dir / E.dir that gameplay reads is left alone.
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const { createGame } = require('./env');
const { test, assert, assertEq, assertDeepEq } = require('./t');
const imp = require('../scripts/import-pixellab.js');

const DIRS8 = ['south', 'south-east', 'east', 'north-east', 'north', 'north-west', 'west', 'south-west'];
const DIRS4 = ['south', 'west', 'east', 'north'];

// ── tiny PNG + ZIP writers, so the test builds a real export from nothing ──
const CRC = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(buf) { let c = 0xffffffff; for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function pngChunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function makePng(w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk('IHDR', ihdr), pngChunk('IDAT', zlib.deflateSync(raw)), pngChunk('IEND', Buffer.alloc(0))]);
}
function makeZip(files) { // { name: Buffer } — deflated, like a real export
  const locals = [], central = []; let off = 0;
  for (const [name, data] of Object.entries(files)) {
    const nm = Buffer.from(name), comp = zlib.deflateRawSync(data), crc = crc32(data);
    const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(8, 8);
    lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(nm.length, 26);
    const ch = Buffer.alloc(46); ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(8, 10);
    ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(comp.length, 20); ch.writeUInt32LE(data.length, 24); ch.writeUInt16LE(nm.length, 28); ch.writeUInt32LE(off, 42);
    locals.push(lh, nm, comp); central.push(ch, nm); off += 30 + nm.length + comp.length;
  }
  const cd = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(central.length / 2, 8); end.writeUInt16LE(central.length / 2, 10);
  end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(off, 16);
  return Buffer.concat([...locals, cd, end]);
}

// Build a Pixellab-shaped export. anims: [{ name, frames, dirs, ref }] — ref:true
// starts each row with a copy of the standing pose (Pixellab's reference column).
// The figure is a box figW × figH standing on row `soles` of each cell; every
// animation frame is nudged so no two frames are identical.
function makeExport({ name = 'Thing', state = 'Base', cell = 40, canvas = 32, dirs = DIRS8, figW = 10, figH = 20, soles = 30, anims = [] }) {
  const cols = Math.max(dirs.length, ...anims.map(a => a.frames + (a.ref ? 1 : 0)));
  const rows = [{ row: 0, type: 'rotations', frame_count: dirs.length, directions: dirs }];
  let r = 1;
  for (const a of anims) for (const d of a.dirs || dirs) {
    rows.push({ row: r++, type: 'animation', frame_count: a.frames + (a.ref ? 1 : 0), animation: a.name, animation_group_id: a.name, direction: d });
  }
  const W = cols * cell, H = r * cell, rgba = Buffer.alloc(W * H * 4);
  const box = (cx, cy, shade, extra) => {
    const x0 = cx * cell + ((cell - figW) >> 1), y1 = cy * cell + soles; // soles = first empty row under the figure
    for (let y = y1 - figH; y < y1; y++) for (let x = x0; x < x0 + figW; x++) {
      const i = (y * W + x) * 4; rgba[i] = shade; rgba[i + 1] = 80; rgba[i + 2] = 80; rgba[i + 3] = 255;
    }
    if (extra != null) { const i = ((y1 - figH + 2) * W + x0 + 1 + (extra % (figW - 2))) * 4; rgba[i] = 255; rgba[i + 1] = 255; rgba[i + 2] = (extra * 37) & 255; }
  };
  dirs.forEach((d, c) => box(c, 0, 40 + c * 20));
  for (const row of rows.slice(1)) {
    const a = anims.find(x => x.name === row.animation), dc = dirs.indexOf(row.direction);
    for (let f = 0; f < row.frame_count; f++) {
      if (a.ref && f === 0) box(0, row.row, 40 + dc * 20); else box(f, row.row, 40 + dc * 20, f + 1);
    }
  }
  const meta = {
    character: { id: 'x', name: state, prompt: 'test', size: { width: canvas, height: canvas }, directions: dirs.length, view: 'low top-down' },
    spritesheet: { path: `${name}-${state}.png`, cell_size: { width: cell, height: cell }, sheet_size: { width: W, height: H }, columns: cols, pivot: 'cell-center', rows },
  };
  return makeZip({ [`${name}-${state}.png`]: makePng(W, H, rgba), [`${name}-${state}.json`]: Buffer.from(JSON.stringify(meta)) });
}

function tmp() { return fs.mkdtempSync(path.join(os.tmpdir(), 'pxtest-')); }
function runImport(zips, config) {
  const dir = tmp(), src = path.join(dir, 'pixellab'), out = path.join(dir, 'px');
  fs.mkdirSync(src);
  for (const [f, buf] of Object.entries(zips)) fs.writeFileSync(path.join(src, f), buf);
  if (config) fs.writeFileSync(path.join(src, 'config.json'), JSON.stringify(config));
  const res = imp.importAll({ srcDir: src, outDir: out, log: () => {} });
  return { ...res, src, out };
}

// ═════════════════════════ 1. the importer ═════════════════════════

test('importer: reads rows of any length (4, 8, 20 frames) in 8 facings', () => {
  const { sheets, out } = runImport({
    'Player-Base-spritesheet.zip': makeExport({ name: 'Player', anims: [
      { name: 'Walk', frames: 8 }, { name: 'Idle', frames: 4 }, { name: 'Attack', frames: 20, dirs: ['south', 'east'] }] }),
  });
  const L = sheets.player;
  assert(L, 'Player-Base-spritesheet.zip should import as "player", got ' + Object.keys(sheets));
  assertEq(L.dirs, 8, 'facings');
  assertDeepEq(L.cell, [40, 40], 'cell');
  assertEq(Object.keys(L.anims.walk).length, 8, 'walk has a row for each facing');
  assertEq(L.anims.walk.south.n, 8, 'walk frames');
  assertEq(L.anims.idle['north-west'].n, 4, 'idle frames');
  assertEq(L.anims.attack.east.n, 20, 'attack frames');
  assertDeepEq(Object.keys(L.anims.attack).sort(), ['east', 'south'], 'attack only has the facings exported');
  assertEq(L.anims.walk.south.row, 1, 'first animation row follows the rotations row');
  assertEq(L.anims.idle.south.row, 9, 'idle rows follow the 8 walk rows');
  assert(fs.existsSync(path.join(out, 'player.png')), 'sheet PNG copied to sprites/px/player.png');
  assertEq(L.png, 'sprites/px/player.png', 'layout names the PNG');
});

test('importer: measures the figure and its soles, whatever the canvas size', () => {
  const { sheets } = runImport({
    'a.zip': makeExport({ cell: 40, canvas: 32, figW: 10, figH: 20, soles: 30 }),
    'b.zip': makeExport({ cell: 96, canvas: 80, figW: 30, figH: 55, soles: 77 }),
  });
  assertDeepEq(sheets.a.fig, [10, 20], 'small figure box');
  assertEq(sheets.a.foot, 30, 'small soles row');
  assertDeepEq(sheets.b.fig, [30, 55], 'large figure box');
  assertEq(sheets.b.foot, 77, 'large soles row');
});

test('importer: a 4-facing export imports with its 4 facings', () => {
  const { sheets } = runImport({ 'scout.zip': makeExport({ dirs: DIRS4, anims: [{ name: 'walking', frames: 6 }] }) });
  assertEq(sheets.scout.dirs, 4, 'facings');
  assertDeepEq(Object.keys(sheets.scout.rot).sort(), ['east', 'north', 'south', 'west'], 'rotations');
  assertEq(sheets.scout.anims.walk.west.n, 6, '"walking" is the walk');
});

test('importer: a reference column (N+1 columns, the first a copy of the standing pose) is not a frame', () => {
  const { sheets } = runImport({ 'bruiser.zip': makeExport({ anims: [{ name: 'Walk', frames: 16, ref: true }, { name: 'Run', frames: 13 }, { name: 'Idle', frames: 7, ref: true }, { name: 'Attack', frames: 8, ref: true, dirs: ['south'] }] }) });
  const A = sheets.bruiser.anims;
  for (const d of DIRS8) { assertEq(A.walk[d].n, 16, d + ' walk plays 16 frames, not 17'); assertEq(A.walk[d].c0, 1, d + ' walk starts at the second column'); }
  assertEq(A.run.south.n, 13, 'an odd row that does not start on the standing pose keeps every frame'); assertEq(A.run.south.c0, undefined);
  assertEq(A.idle.south.n, 8, 'an even-length row keeps every frame even when it starts on the standing pose'); assertEq(A.idle.south.c0, undefined);
  assertEq(A.attack.south.n, 8, 'attack: 9 columns with a reference is 8 frames'); assertEq(A.attack.south.c0, 1);
  const kept = runImport({ 'bruiser.zip': makeExport({ anims: [{ name: 'Walk', frames: 16, ref: true }] }) }, { keepRef: ['bruiser'] });
  assertEq(kept.sheets.bruiser.anims.walk.south.n, 17, 'keepRef in config turns the rule off for a sheet');
});

test('importer: file names map to game ids (states, aliases, config)', () => {
  assertEq(imp.idFromFile('Player-Base-spritesheet.zip'), 'player');
  assertEq(imp.idFromFile('Player-Club-spritesheet.zip'), 'player_club');
  assertEq(imp.idFromFile('Player-Crossbow-spritesheet.zip'), 'player_xbow');
  assertEq(imp.idFromFile('Player-Stun_Bow-spritesheet.zip'), 'player_stunbow');
  assertEq(imp.idFromFile('Blind_One-Base-spritesheet.zip'), 'blind');
  assertEq(imp.idFromFile('Classic_Minotaur-Idle-spritesheet.zip'), 'minotaur');
  assertEq(imp.idFromFile('tactician.zip'), 'tactician');
  assertEq(imp.idFromFile('Weird Name-v2.zip', { files: { 'weird name-v2': 'scout' } }), 'scout', 'config.files wins');
  for (const id of ['player', 'player_club', 'player_xbow', 'player_stunbow', 'blind', 'minotaur', 'tactician']) assert(imp.GAME_IDS.includes(id), id + ' is an id the game draws');
});

test('importer: prompt-named rows are guessed or renamed; a spare take keeps the first row', () => {
  const longWalk = 'The creature walks forward slowly with heavy lumbering steps';
  const longOdd = 'Lower the horns and scrape one hoof along the ground twice';
  const zip = makeExport({ anims: [{ name: longWalk, frames: 5, dirs: ['south'] }, { name: longOdd, frames: 7, dirs: ['south'] }, { name: 'Idle', frames: 3, dirs: ['south', 'south'] }] });
  const a = runImport({ 'bruiser.zip': zip });
  assertEq(a.sheets.bruiser.anims.walk.south.n, 5, 'a prompt that says "walks" is the walk');
  assert(a.warnings.some(w => /named by its prompt/.test(w)), 'the unrecognised prompt is reported');
  const b = runImport({ 'bruiser.zip': zip }, { rename: { bruiser: { 'lower the horns': 'windup' } }, fps: { bruiser: { walk: 9 } }, scale: { bruiser: 1.2 }, foot: { bruiser: 28 } });
  assertEq(b.sheets.bruiser.anims.windup.south.n, 7, 'config rename by the start of the prompt');
  assertEq(b.sheets.bruiser.anims.idle.south.row, 3, 'first take of a repeated facing plays');
  assertEq(b.sheets.bruiser.fps.walk, 9, 'config fps'); assertEq(b.sheets.bruiser.scale, 1.2, 'config scale'); assertEq(b.sheets.bruiser.foot, 28, 'config foot wins over the measurement');
});

test('importer: sheets.js is loadable; removing a zip removes its sheet; two zips cannot share an id', () => {
  const r = runImport({ 'player.zip': makeExport({}), 'scout.zip': makeExport({}) });
  const sandbox = {}; require('vm').runInNewContext(fs.readFileSync(path.join(r.out, 'sheets.js'), 'utf8'), sandbox);
  assertDeepEq(Object.keys(sandbox.PX_SHEETS).sort(), ['player', 'scout'], 'PX_SHEETS ids');
  fs.unlinkSync(path.join(r.src, 'scout.zip'));
  imp.importAll({ srcDir: r.src, outDir: r.out, log: () => {} });
  assert(!fs.existsSync(path.join(r.out, 'scout.png')), 'stale PNG removed');
  let threw = false;
  try { runImport({ 'Player-Base-spritesheet.zip': makeExport({}), 'player.zip': makeExport({}) }); } catch (e) { threw = /both import as/.test(e.message); }
  assert(threw, 'two zips with the same id must be refused');
});

test('repo: the committed sheets.js matches what the importer makes from pixellab/', () => {
  const ROOT = path.join(__dirname, '..');
  const committed = fs.readFileSync(path.join(ROOT, 'sprites', 'px', 'sheets.js'), 'utf8');
  const out = tmp();
  imp.importAll({ srcDir: path.join(ROOT, 'pixellab'), outDir: out, log: () => {} });
  assertEq(fs.readFileSync(path.join(out, 'sheets.js'), 'utf8'), committed, 'run `node scripts/import-pixellab.js` and commit the result');
  const html = fs.readFileSync(path.join(ROOT, 'labyrinth.html'), 'utf8');
  assert(html.includes('<script src="sprites/px/sheets.js"></script>'), 'labyrinth.html loads the generated layouts');
  assert(html.indexOf('<script src="sprites/px/sheets.js">') < html.indexOf('<script>\n'), 'layouts load before the game script');
  const sandbox = {}; require('vm').runInNewContext(committed, sandbox);
  for (const [id, L] of Object.entries(sandbox.PX_SHEETS)) assert(fs.existsSync(path.join(ROOT, L.png)), id + ': ' + L.png + ' is missing');
});

// ═════════════════════════ 2. the loader (PX) ═════════════════════════

// import a synthetic export and register it in a headless game as if its PNG had loaded
function gameWith(zips, config, seed = 70) {
  const { sheets } = runImport(zips, config);
  const g = createGame({ seed });
  g.eval('initGame()'); g.clearEnemies();
  g.eval(`(function(L){ for(const id of Object.keys(L)){ const e=PX.register(id,L[id]); e.img={}; e.ok=true; } })(${JSON.stringify(sheets)})`);
  return { g, sheets };
}
const rect = (g, id, anim, dir, t, o) => g.eval(`JSON.parse(JSON.stringify(PX.rect(${JSON.stringify(id)},${JSON.stringify(anim)},${JSON.stringify(dir)},${t},${JSON.stringify(o || {})})))`);
// run a draw against a recording canvas and return the drawImage arguments (minus the image)
const drawCalls = (g, fn) => JSON.parse(g.eval(`(function(){ const calls=[]; const c={save(){},restore(){},translate(){},scale(){},drawImage(){ calls.push([].slice.call(arguments,1)); }};
  (${fn})(c); return JSON.stringify(calls); })()`));

test('PX: every frame of a row plays, in order, and loops — for 4, 8 and 20 frame rows', () => {
  const { g } = gameWith({ 'player.zip': makeExport({ anims: [{ name: 'Walk', frames: 20 }, { name: 'Idle', frames: 4 }, { name: 'Attack', frames: 8 }] }) });
  for (const [anim, n] of [['walk', 20], ['idle', 4], ['attack', 8]]) {
    const dur = g.eval(`PX.duration('player','${anim}','down')`);
    const seen = [];
    for (let i = 0; i < n; i++) seen.push(rect(g, 'player', anim, 'down', (i + 0.5) * dur / n).frame);
    assertDeepEq(seen, [...Array(n).keys()], anim + ' frames in order');
    assertEq(rect(g, 'player', anim, 'down', dur * 1.01).frame, 0, anim + ' loops back to frame 0');
    assertEq(g.eval(`PX.frames('player','${anim}','down')`), n, anim + ' frame count');
  }
});

test('PX: a 4-frame walk and a 20-frame walk take the same time per stride', () => {
  const { g } = gameWith({ 'player.zip': makeExport({ anims: [{ name: 'Walk', frames: 4 }] }), 'scout.zip': makeExport({ anims: [{ name: 'Walk', frames: 20 }] }) });
  const a = g.eval(`PX.duration('player','walk','down')`), b = g.eval(`PX.duration('scout','walk','down')`);
  assert(Math.abs(a - b) < 1e-9 && a > 0.4 && a < 1.2, `stride times differ or are off: ${a} vs ${b}`);
});

test('PX: each of the 8 facings draws its own row', () => {
  const { g, sheets } = gameWith({ 'player.zip': makeExport({ anims: [{ name: 'Walk', frames: 6 }] }) });
  const names = { right: 'east', 'down-right': 'south-east', down: 'south', 'down-left': 'south-west', left: 'west', 'up-left': 'north-west', up: 'north', 'up-right': 'north-east' };
  const rows = new Set();
  for (const [game, px] of Object.entries(names)) {
    const r = rect(g, 'player', 'walk', game, 0);
    assertEq(r.dir, px, game + ' facing'); assertEq(r.sy, sheets.player.anims.walk[px].row * 40, game + ' row');
    rows.add(r.sy);
  }
  assertEq(rows.size, 8, 'eight different rows');
});

test('PX: a 4-facing sheet under an 8-way mover shows the up/down row on diagonals', () => {
  const { g } = gameWith({ 'player.zip': makeExport({ dirs: DIRS4, anims: [{ name: 'Walk', frames: 6 }] }) });
  assertEq(rect(g, 'player', 'walk', 'down-right', 0).dir, 'south');
  assertEq(rect(g, 'player', 'walk', 'down-left', 0).dir, 'south');
  assertEq(rect(g, 'player', 'walk', 'up-right', 0).dir, 'north');
  assertEq(rect(g, 'player', 'walk', 'up-left', 0).dir, 'north');
  assertEq(rect(g, 'player', 'walk', 'left', 0).dir, 'west');
});

test('PX: a missing animation falls back — idle to the standing pose, a facing to the nearest drawn', () => {
  const { g } = gameWith({ 'player.zip': makeExport({ anims: [{ name: 'Walk', frames: 6 }, { name: 'Attack', frames: 5, dirs: ['south', 'east'] }] }) });
  const idle = rect(g, 'player', 'idle', 'left', 0.1);
  assertEq(idle.anim, false, 'no idle row'); assertEq(idle.sy, 0, 'standing pose row'); assertEq(idle.sx, 6 * 40, 'west is column 6 of the rotations');
  assertEq(rect(g, 'player', 'attack', 'down-right', 0).dir, 'south', 'tie between two drawn facings prefers the front');
  assertEq(rect(g, 'player', 'attack', 'up-right', 0).dir, 'east', 'nearest drawn facing');
  assertEq(g.eval(`PX.frames('player','charge','down')`), 0, 'unknown animation has no frames');
});

test('PX: the reference column is skipped when drawing, and once-animations stop on the last frame', () => {
  const { g } = gameWith({ 'player.zip': makeExport({ anims: [{ name: 'Death', frames: 16, ref: true }] }) });
  assertEq(rect(g, 'player', 'death', 'down', 0, { once: true }).sx, 40, 'frame 0 is the second column');
  const end = rect(g, 'player', 'death', 'down', 99, { once: true });
  assertEq(end.frame, 15, 'holds the last frame'); assertEq(end.sx, 16 * 40, 'last frame is column 16');
});

test('PX.draw: soles land on the foot point and the figure is the asked height, for any canvas size', () => {
  const { g } = gameWith({
    'player.zip': makeExport({ cell: 40, canvas: 32, figW: 10, figH: 20, soles: 30, anims: [{ name: 'Walk', frames: 6 }] }),
    'scout.zip': makeExport({ cell: 96, canvas: 80, figW: 30, figH: 55, soles: 77, anims: [{ name: 'Walk', frames: 6 }] }),
  });
  for (const [id, cell, figH, soles] of [['player', 40, 20, 30], ['scout', 96, 55, 77]]) {
    const [c] = drawCalls(g, `c=>PX.draw(c,'${id}','walk','down',0,500,300,66)`);
    const [sx, sy, sw, sh, dx, dy, dw, dh] = c;
    const sc = 66 / figH;
    assertEq(sw, cell, id + ' source cell'); assert(Math.abs(dw - cell * sc) < 1e-6 && Math.abs(dh - cell * sc) < 1e-6, id + ' drawn size');
    assert(Math.abs((dy + soles * sc) - 300) <= 1, `${id}: soles at ${dy + soles * sc}, wanted 300`);
    assert(Math.abs((dx + dw / 2) - 500) <= 1, `${id}: centred at ${dx + dw / 2}, wanted 500`);
    assert(Math.abs(figH * sc - 66) < 1e-6, id + ' figure height on screen');
  }
});

// ═════════════════════════ 3. in the game ═════════════════════════

test('game: with no Pixellab sheets the old 4×4 sheets still draw (nothing registered by default)', () => {
  const g = createGame({ seed: 71 }); g.eval('initGame()');
  assertEq(g.eval('pxPlayerId()'), null, 'player'); assertEq(g.eval('enemies.length?pxEnemyId(enemies[0]):null'), null, 'enemy');
  for (let i = 0; i < 30; i++) { g.tick(16); g.eval('drawAll()'); }
  assertEq(g.eval('phase'), 'PLAY');
});

test('game: the player draws from the Pixellab sheet — unarmed, then the weapon sheet when one is imported', () => {
  const { g } = gameWith({ 'Player-Base-spritesheet.zip': makeExport({ name: 'Player', anims: [{ name: 'Walk', frames: 8 }] }),
    'Player-Bow-spritesheet.zip': makeExport({ name: 'Player', state: 'Bow', anims: [{ name: 'Walk', frames: 8 }] }) });
  g.eval(`P.weapons=[];P.activeWeapon=null`);
  assertEq(g.eval('pxPlayerId()'), 'player', 'unarmed');
  g.eval(`P.activeWeapon={type:'bow',def:WEAPONS.bow}`);
  assertEq(g.eval('pxPlayerId()'), 'player_bow', 'bow sheet imported');
  g.eval(`P.activeWeapon={type:'club',def:WEAPONS.club}`);
  assertEq(g.eval('pxPlayerId()'), 'player', 'no club sheet yet: the Pixellab player, not the old club sheet');
  for (let i = 0; i < 5; i++) { g.tick(16); g.eval('drawAll()'); } // real draw path must not throw
});

test('game: each Minotaur variant draws from its own sheet id, sized by its variant multiplier', () => {
  const zips = {}; for (const id of ['minotaur', 'bruiser', 'scout', 'blind', 'tactician']) zips[id + '.zip'] = makeExport({ cell: 96, canvas: 80, figW: 30, figH: 50, soles: 75, anims: [{ name: 'Walk', frames: 9 }] });
  const { g } = gameWith(zips);
  const heights = {};
  for (const [variant, id] of [['classic', 'minotaur'], ['bruiser', 'bruiser'], ['scout', 'scout'], ['blind', 'blind'], ['tactician', 'tactician']]) {
    const idx = g.spawnVariant(variant, { minDist: 6 }); assert(idx >= 0, 'spawn ' + variant);
    assertEq(g.eval(`pxEnemyId(enemies[${idx}])`), id, variant + ' sheet id');
    const calls = JSON.parse(g.eval(`(function(){ const calls=[]; const real=PX.draw; PX.draw=function(c,id,name,dir,t,fx,fy,h){ calls.push([id,h/T]); return true; };
      try{ enemies[${idx}].anim=enemies[${idx}].anim||{frame:0,timer:0}; drawMinotaur(enemies[${idx}]); } finally { PX.draw=real; } return JSON.stringify(calls); })()`));
    assertEq(calls.length, 1, variant + ' drew once through PX'); assertEq(calls[0][0], id, variant + ' drew its sheet');
    heights[variant] = calls[0][1];
  }
  assert(heights.bruiser > heights.classic && heights.classic > heights.scout, 'bruiser > classic > scout: ' + JSON.stringify(heights));
});

test('game: the player faces all 8 ways from the keys, and P.dir stays 4-way', () => {
  const g = createGame({ seed: 72 }); g.eval('initGame()'); g.clearEnemies();
  const cases = [[{ d: 1 }, 'right'], [{ d: 1, s: 1 }, 'down-right'], [{ s: 1 }, 'down'], [{ s: 1, a: 1 }, 'down-left'],
    [{ a: 1 }, 'left'], [{ a: 1, w: 1 }, 'up-left'], [{ w: 1 }, 'up'], [{ w: 1, d: 1 }, 'up-right']];
  for (const [keys, want] of cases) {
    g.setKeys(keys);
    for (let i = 0; i < 12; i++) g.tick(16); // > 70 ms, so a diagonal → cardinal change has settled
    assertEq(g.eval('getDir8Player()'), want, 'keys ' + Object.keys(keys).join('+'));
    assert(['up', 'down', 'left', 'right'].includes(g.eval('P.dir')), 'P.dir stays 4-way, got ' + g.eval('P.dir'));
  }
  g.releaseKeys();
});

test('game: letting go of a diagonal one key at a time keeps the diagonal facing', () => {
  const g = createGame({ seed: 73 }); g.eval('initGame()'); g.clearEnemies();
  g.setKeys({ d: 1, s: 1 }); for (let i = 0; i < 10; i++) g.tick(16);
  assertEq(g.eval('P.dir8'), 'down-right');
  g.setKeys({ d: 1 }); g.tick(16); g.tick(16);        // one key lifts a frame or two before the other
  g.releaseKeys(); for (let i = 0; i < 10; i++) g.tick(16);
  assertEq(g.eval('getDir8Player()'), 'down-right', 'still facing the way it was walking');
  g.setKeys({ d: 1 }); for (let i = 0; i < 8; i++) g.tick(16); // really turning does turn
  assertEq(g.eval('getDir8Player()'), 'right', 'a held cardinal takes over');
  g.releaseKeys();
});

test('game: an analog stick wobbling between two facings does not flicker', () => {
  const g = createGame({ seed: 74 }); g.eval('initGame()'); g.clearEnemies();
  const push = deg => g.eval(`updatePlayerDir8(Math.cos(${deg}*Math.PI/180),Math.sin(${deg}*Math.PI/180),16)`);
  g.eval(`P.dir8='right'`);
  const seen = new Set();
  for (const deg of [20, 25, 21, 26, 23, 27, 19, 24]) { push(deg); seen.add(g.eval('P.dir8')); } // around the 22.5° line
  assertEq([...seen].join(','), 'right', 'held its facing');
  for (let i = 0; i < 8; i++) push(44);
  assertEq(g.eval('P.dir8'), 'down-right', 'a clear diagonal does turn it');
});

test('game: a restored run faces the way the save says (dir8 follows the saved 4-way facing)', () => {
  const g = createGame({ seed: 75 }); g.eval('initGame()'); g.clearEnemies();
  g.setKeys({ a: 1, w: 1 }); for (let i = 0; i < 12; i++) g.tick(16); g.releaseKeys();
  assertEq(g.eval('P.dir8'), 'up-left', 'walked up-left');
  const dir = g.eval('P.dir');
  g.eval('saveRunState(true)');
  const g2 = createGame({ seed: 999, storage: g.storage });
  g2.eval('loadProgress()'); g2.eval('restoreRun()');
  assertEq(g2.eval('phase'), 'PLAY', 'restored into play');
  assertEq(g2.eval('P.dir'), dir, 'saved 4-way facing restored');
  assertEq(g2.eval('getDir8Player()'), dir, 'drawn facing starts from it');
});

test('game: Minotaurs face 8 ways — diagonal steps, and square corners turn through the diagonal', () => {
  const g = createGame({ seed: 76 }); g.eval('initGame()'); g.clearEnemies();
  const idx = g.spawnVariant('classic', { minDist: 6 });
  const face = (dr, dc) => g.eval(`(function(){ const E=enemies[${idx}]; faceEnemy(E,E.r+(${dr}),E.c+(${dc})); return [E.dir,E.dir8,getDir8Enemy(E)]; })()`);
  g.eval(`enemies[${idx}].dir8='right';enemies[${idx}].dir='right';enemies[${idx}]._turnMs=0`);
  assertDeepEq(face(0, 1), ['right', 'right', 'right'], 'east');
  assertDeepEq(face(1, 1).slice(0, 2), ['right', 'down-right'], 'a diagonal step faces the diagonal; E.dir stays 4-way');
  assertDeepEq(face(-1, -1).slice(0, 2), ['left', 'up-left'], 'north-west');
  g.eval(`enemies[${idx}].dir8='right';enemies[${idx}]._turnMs=0`);
  const turn = face(1, 0);
  assertEq(turn[1], 'down', 'now heading south'); assertEq(turn[2], 'down-right', 'drawn through the diagonal first');
  g.eval(`tickAnims(100)`);
  assertEq(g.eval(`getDir8Enemy(enemies[${idx}])`), 'down', 'then settles on the new heading');
  g.eval(`enemies[${idx}].dir8='right';enemies[${idx}]._turnMs=0`);
  assertEq(face(0, -1)[2], 'left', 'an about-face has no in-between');
});

test('game: a real chase keeps E.dir 4-way and E.dir8 a valid facing', () => {
  const g = createGame({ seed: 77 }); g.eval('initGame()');
  const names = ['right', 'down-right', 'down', 'down-left', 'left', 'up-left', 'up', 'up-right'];
  let moved = 0;
  for (let i = 0; i < 400 && g.eval('phase') === 'PLAY'; i++) {
    g.tick(16);
    for (const [d, d8, mv] of g.eval('JSON.parse(JSON.stringify(enemies.filter(e=>e.alive).map(e=>[e.dir||"down",getDir8Enemy(e),!!e.moving])))')) {
      assert(['up', 'down', 'left', 'right'].includes(d), 'E.dir ' + d); assert(names.includes(d8), 'E.dir8 ' + d8); if (mv) moved++;
    }
  }
  assert(moved > 0, 'no enemy ever moved');
});

test('game: walk plays while moving, idle while standing; a one-shot action overrides then hands back', () => {
  const { g } = gameWith({ 'player.zip': makeExport({ anims: [{ name: 'Walk', frames: 8 }, { name: 'Idle', frames: 4 }, { name: 'Attack', frames: 6 }] }) });
  g.eval('P.activeWeapon=null');
  const pose = () => g.eval(`JSON.parse(JSON.stringify(pxPose('player',anim.player,getDir8Player())))`);
  g.releaseKeys(); for (let i = 0; i < 5; i++) g.tick(16);
  assertEq(pose().name, 'idle', 'standing');
  g.setKeys({ d: 1 }); for (let i = 0; i < 5; i++) g.tick(16);
  const w = pose(); assertEq(w.name, 'walk', 'moving'); assert(w.t > 0 && w.t < 0.2, 'walk clock starts when the walk starts: ' + w.t);
  g.eval(`pxPlay(anim.player,'attack')`);
  assertEq(pose().name, 'attack', 'one-shot overrides the walk'); assertEq(pose().once, true);
  const dur = g.eval(`PX.duration('player','attack','right')`);
  for (let t = 0; t < dur * 1000 + 40; t += 16) g.tick(16);
  assertEq(pose().name, 'walk', 'and hands back when it ends');
  g.eval(`pxPlay(anim.player,'charge')`);
  assertEq(pose().name, 'walk', 'an action the sheet has no row for is ignored');
  g.eval(`pxPlay(anim.player,'attack',{hold:true})`);
  for (let t = 0; t < dur * 1000 + 200; t += 16) g.tick(16);
  assertEq(pose().name, 'attack', 'a held action stays on its last frame until stopped');
  g.eval('pxStop(anim.player)'); assertEq(pose().name, 'walk');
  g.releaseKeys();
});

// ── "setting a device down" sheets: player_mine_set, player_noisemaker_set, player_dynamite_set ──
test('importer: set sheets are named from Pixellab file names, and need no walk row', () => {
  for (const [file, id] of [
    ['Player-Mine-Set-spritesheet.zip', 'player_mine_set'], ['Player-Mine_Set-spritesheet.zip', 'player_mine_set'],
    ['Player-Dynamite-Light-spritesheet.zip', 'player_dynamite_set'], ['Player-TNT-Lighting-spritesheet.zip', 'player_dynamite_set'],
    ['Player-Noisemaker-Place-spritesheet.zip', 'player_noisemaker_set'], ['Player-Bell-Set-spritesheet.zip', 'player_noisemaker_set'],
    ['Player-Mine-spritesheet.zip', 'player_mine'],
  ]) assertEq(imp.idFromFile(file), id, file);
  const warnings = [];
  const r = runImport({ 'Player-Mine-Set-spritesheet.zip': makeExport({ anims: [{ name: 'Place', frames: 10 }] }) });
  assert(r.sheets.player_mine_set && r.sheets.player_mine_set.anims.place, 'imported with its animation');
  assert(!(r.warnings || warnings).some(w => /no walk row|does not draw/.test(w)), 'no walk or unknown id warning: ' + JSON.stringify(r.warnings));
});

test('game: placing a mine plays its set sheet once, then the next weapon, whatever the row is called', () => {
  const { g } = gameWith({
    'player.zip': makeExport({ anims: [{ name: 'Walk', frames: 8 }, { name: 'Idle', frames: 4 }] }),
    'Player-Mine-Set-spritesheet.zip': makeExport({ anims: [{ name: 'Crouch and bury the mine', frames: 12 }] }),
  });
  g.eval(`(function(){ for(const t of ['mine','knife']){ const w={r:-1,c:-1,type:t,def:WEAPONS[t]}; P.weapons.push(w); hotbarAssign(w); } P.activeWeapon=P.hotbar[0]; })()`);
  assertEq(g.eval('pxPlayerId()'), 'player', 'before: the Pixellab player');
  g.eval('playerFire()');
  assertEq(g.eval('P.weapons.map(w=>w.type).join()'), 'knife', 'the mine is spent');
  assertEq(g.eval('pxPlayerId()'), 'player_mine_set', 'the set sheet is drawn');
  const pose = g.eval(`JSON.parse(JSON.stringify(pxPose(pxPlayerId(),anim.player,getDir8Player())))`);
  assert(pose.once && /bury/.test(pose.name), 'one-shot on the sheet\'s only animation: ' + JSON.stringify(pose));
  const dur = g.eval(`PX.duration('player_mine_set','${pose.name}',getDir8Player())`);
  g.releaseKeys(); for (let t = 0; t < dur * 1000 / 2; t += 16) g.tick(16);
  assertEq(g.eval('pxPlayerId()'), 'player_mine_set', 'still playing at half way');
  for (let t = 0; t < dur * 1000; t += 16) g.tick(16);
  assertEq(g.eval('pxPlayerId()'), 'player', 'and handed back when it ends');
  assertEq(g.eval('P.pxOver'), null);
});

test('game: walking off cuts a set animation short; no set sheet, nothing changes', () => {
  const { g } = gameWith({
    'player.zip': makeExport({ anims: [{ name: 'Walk', frames: 8 }, { name: 'Idle', frames: 4 }] }),
    'Player-Dynamite-Light-spritesheet.zip': makeExport({ anims: [{ name: 'Light', frames: 16 }] }),
  });
  g.eval(`(function(){ const w={r:-1,c:-1,type:'dynamite',def:WEAPONS.dynamite}; P.weapons.push(w); hotbarAssign(w); P.activeWeapon=w; })()`);
  g.eval('playerFire()');
  assertEq(g.eval('pxPlayerId()'), 'player_dynamite_set');
  g.setKeys({ d: 1, a: 0, s: 1, w: 0 }); for (let i = 0; i < 10; i++) g.tick(16); g.releaseKeys();
  assertEq(g.eval('pxPlayerId()'), 'player', 'moving cancels it');
  // noisemaker with no set sheet registered: plays nothing, still placed
  g.eval(`(function(){ const w={r:-1,c:-1,type:'noisemaker',def:WEAPONS.noisemaker}; P.weapons.push(w); hotbarAssign(w); P.activeWeapon=w; })()`);
  g.eval('playerFire()');
  assertEq(g.eval('pxPlayerId()'), 'player', 'no sheet, no change');
  assertEq(g.eval(`traps.filter(t=>t.owner==='player'&&t.def.isNoisemaker).length`), 1, 'the noisemaker is still placed');
});

// ── the real player sheets (Dec 2026): names, shared size, attack / pickup / dig / interact ──
test('importer: "Player-player_x" file names, the base sheet, the pickaxe and the lighting sheet', () => {
  for (const [file, id] of [
    ['Player-player_base-spritesheet.zip', 'player'], ['Player-player_club-spritesheet.zip', 'player_club'],
    ['Player-player_dynamite_light-spritesheet.zip', 'player_dynamite_set'], ['Player-player_mine_set-spritesheet.zip', 'player_mine_set'],
    ['Player-player_pickaxe-spritesheet.zip', 'player_dig'], ['Player-player_interact-spritesheet.zip', 'player_interact'],
    ['Player-player_stunxbow-spritesheet.zip', 'player_stunxbow'], ['Bruiser-bruiser_charge-spritesheet.zip', 'bruiser_charge'],
  ]) assertEq(imp.idFromFile(file), id, file);
  for (const id of ['player_dig', 'player_interact']) assert(imp.GAME_IDS.includes(id), id);
});

test('importer: every sheet of one character takes its size and foot line from the base sheet', () => {
  const r = runImport({
    'player.zip': makeExport({ cell: 40, figH: 20, soles: 30, anims: [{ name: 'Walk', frames: 4 }] }),
    // a torch: taller standing figure, bigger cell, same canvas. Soles 6 px under the centre in both.
    'Player-player_torch-spritesheet.zip': makeExport({ cell: 60, figH: 28, soles: 40, anims: [{ name: 'Walk', frames: 4 }] }),
    // dynamite lying under the feet: the measured "soles" are lower than the real ones
    'Player-player_dynamite_light-spritesheet.zip': makeExport({ cell: 48, figH: 24, soles: 38, anims: [{ name: 'Light', frames: 8 }] }),
  });
  const S = r.sheets;
  assertEq(S.player.foot, 30); assertEq(S.player.fig[1], 20);
  assertEq(S.player_torch.fig[1], 20, 'figure height comes from the base'); assertEq(S.player_torch.foot, 40, '30 + 10 px of extra cell');
  assertEq(S.player_dynamite_set.fig[1], 20); assertEq(S.player_dynamite_set.foot, 34, 'not the 38 measured through the dynamite');
  assertEq(S.player_torch.base, 'player');
  assert(!r.warnings.some(w => /walk row|does not draw|by its prompt/.test(w)), JSON.stringify(r.warnings));
});

function playerSet(extra) {
  const wi = [{ name: 'Walk', frames: 8 }, { name: 'Idle', frames: 8 }];
  return gameWith(Object.assign({
    'Player-player_base-spritesheet.zip': makeExport({ anims: [...wi, { name: 'Pickup', frames: 9 }] }),
    'Player-player_bow-spritesheet.zip': makeExport({ anims: [...wi, { name: 'Attack', frames: 8 }] }),
    'Player-player_knife-spritesheet.zip': makeExport({ anims: [...wi, { name: 'Attack', frames: 9 }] }),
    'Player-player_mine-spritesheet.zip': makeExport({ anims: wi }),
    'Player-player_pickaxe-spritesheet.zip': makeExport({ anims: [{ name: 'Dig', frames: 9 }] }),
    'Player-player_interact-spritesheet.zip': makeExport({ anims: [{ name: 'Lower the upper body slightly further toward the ground', frames: 9 }] }),
  }, extra || {}));
}
const arm = (g, ...types) => g.eval(`(function(){ P.weapons.length=0; P.hotbar=[null,null,null,null,null]; for(const t of ${JSON.stringify(types)}){ const w={r:-1,c:-1,type:t,def:WEAPONS[t]}; P.weapons.push(w); hotbarAssign(w); } P.activeWeapon=P.hotbar[0]; })()`);
const poseOf = g => g.eval('JSON.parse(JSON.stringify(pxPlayerPose()))');

test('game: a bow shot plays the bow sheet\'s attack, fast, facing the shot, then the next weapon', () => {
  const { g } = playerSet();
  arm(g, 'bow', 'knife');
  g.eval(`P.dir='left'; P.dir8='up-left'; playerFire()`);
  const p = poseOf(g);
  assertEq(p.id, 'player_bow', 'the spent bow is still drawn while he looses'); assertEq(p.name, 'attack'); assertEq(p.once, true);
  assertEq(p.dir, 'up-left', 'faces where the arrow goes: the diagonal he is drawn facing (8-way shots, docs/HORNFALL_MASTER.md (AIMING))');
  assertEq(Math.round(g.eval('projectiles[projectiles.length-1].angle')*4/Math.PI), 5, 'and the arrow flies up-left (225 degrees)');
  const dur = g.eval(`PX.duration('player_bow','attack','left')`), rate = g.eval('PX_ATTACK_RATE');
  g.setKeys({ a: 1 }); for (let t = 0; t < dur * 1000 / rate * 0.6; t += 16) g.tick(16);
  assertEq(poseOf(g).id, 'player_bow', 'walking does not cut a shot short');
  for (let t = 0; t < dur * 1000 / rate * 0.6; t += 16) g.tick(16);
  g.releaseKeys();
  assertEq(poseOf(g).id, 'player_knife', 'then the next weapon in hand');
});

test('game: a melee hit swings at the enemy it hits; a miss plays nothing', () => {
  const { g } = playerSet();
  arm(g, 'knife');
  g.eval('playerFire()');
  assertEq(poseOf(g).name, 'idle', 'out of range: no swing, weapon kept'); assertEq(g.eval('P.weapons.length'), 1);
  g.eval(`(function(){ initGame(); })()`); arm(g, 'knife');
  g.eval(`(function(){ const e=enemies[0]; e.r=P.r-1; e.c=P.c; e.stunned=false; e.alive=true; enemies.length=1; P.dir='down'; P.dir8='down'; playerFire(); })()`);
  const p = poseOf(g);
  assertEq(p.id, 'player_knife'); assertEq(p.name, 'attack'); assertEq(p.dir, 'up', 'turned to the enemy above him');
});

test('game: picking an item up plays the unarmed pickup row once', () => {
  const { g } = playerSet();
  const next = g.eval(`(function(){ const p=astar(P.r,P.c,EXIT.r,EXIT.c); items.length=0; items.push({r:p[1][0],c:p[1][1],type:'knife',def:WEAPONS.knife}); return {dr:p[1][0]-P.r, dc:p[1][1]-P.c}; })()`);
  const key = next.dc === 1 ? 'd' : next.dc === -1 ? 'a' : next.dr === 1 ? 's' : 'w';
  g.setKeys({ [key]: 1 });
  for (let i = 0; i < 120 && g.eval('P.weapons.length') === 0; i++) g.tick(16);
  const p = poseOf(g); g.releaseKeys();
  assertEq(p.id, 'player'); assertEq(p.name, 'pickup');
  for (let i = 0; i < 60; i++) g.tick(16);
  assertEq(poseOf(g).id, 'player_knife', 'then he holds what he picked up');
});

test('game: digging loops the pickaxe sheet facing the wall; defusing and camouflaging loop the crouch', () => {
  const { g } = playerSet();
  arm(g, 'mine');
  g.eval(`digging=true; P.dir='right'; P.dir8='down-right'`);
  let p = poseOf(g);
  assertEq(p.id, 'player_dig'); assertEq(p.name, 'dig'); assertEq(p.once, false); assertEq(p.dir, 'right', 'the wall he is digging, 4-way');
  g.eval('tickAnims(16)'); g.eval('tickAnims(500)');
  assert(Math.abs(poseOf(g).t - 0.5) < 1e-6, 'its own clock, from zero: ' + poseOf(g).t);
  g.eval('digging=false; hidingMine=true; tickAnims(16)');
  p = poseOf(g);
  assertEq(p.id, 'player_interact'); assert(/lower/.test(p.name), 'the sheet\'s one row, whatever it is called'); assertEq(p.t, 0, 'clock restarts for the new action');
  g.eval('hidingMine=false; defusing=true'); assertEq(poseOf(g).id, 'player_interact');
  g.eval('defusing=false'); assertEq(poseOf(g).id, 'player_mine', 'back to the weapon in hand');
});

test('the imported player sheets: all 16 are present, the same size, with the rows the game plays', () => {
  const S = g0sheets();
  const want = ['player', 'player_bow', 'player_club', 'player_dig', 'player_dynamite', 'player_dynamite_set', 'player_interact', 'player_knife', 'player_mine',
    'player_mine_set', 'player_noisemaker', 'player_noisemaker_set', 'player_stunbow', 'player_stunxbow', 'player_torch', 'player_xbow'];
  for (const id of want) {
    const L = S[id]; assert(L, id + ' is imported');
    assert(require('fs').existsSync(require('path').join(__dirname, '..', L.png)), L.png + ' exists');
    assertEq(L.dirs, 8, id + ' facings'); assertEq(L.fig[1], S.player.fig[1], id + ' figure height');
    assertEq(L.foot - L.cell[1] / 2, S.player.foot - S.player.cell[1] / 2, id + ' foot line');
    for (const a of Object.keys(L.anims)) assertEq(Object.keys(L.anims[a]).length, 8, id + ' ' + a + ' facings');
  }
  for (const id of ['player', 'player_bow', 'player_club', 'player_knife', 'player_torch', 'player_xbow', 'player_stunbow', 'player_stunxbow', 'player_mine', 'player_noisemaker', 'player_dynamite'])
    assert(S[id].anims.walk && S[id].anims.idle, id + ' walk + idle');
  for (const id of ['player_bow', 'player_club', 'player_knife', 'player_torch', 'player_xbow', 'player_stunbow', 'player_stunxbow']) assert(S[id].anims.attack, id + ' attack');
  assert(S.player.anims.pickup, 'pickup'); assert(S.player.anims.death, 'death');
});
function g0sheets() { const p = require('path').join(__dirname, '..', 'sprites', 'px', 'sheets.js'); delete require.cache[p]; require(p); return globalThis.PX_SHEETS; }

test('game: death plays the death row once, he stays down, the overlay waits for it, and a new run starts clean', () => {
  const { g } = playerSet({ 'Player-player_base-spritesheet.zip': makeExport({ anims: [{ name: 'Walk', frames: 8 }, { name: 'Idle', frames: 8 }, { name: 'Pickup', frames: 9 }, { name: 'Death', frames: 13 }] }) });
  arm(g, 'knife');
  const ms = g.eval(`(function(){ const d=PX.duration('player','death','down')/PX_DEATH_RATE*1000; digging=true; killPlayer('TEST'); return d; })()`);
  assertEq(g.eval('phase'), 'DEAD');
  let p = poseOf(g);
  assertEq(p.id, 'player', 'the unarmed sheet, not the knife or the pickaxe'); assertEq(p.name, 'death'); assertEq(p.once, true);
  assert(ms > 800, 'slow enough to read: ' + ms);
  // the main loop keeps his animation going while the world is frozen
  const r0 = g.eval(`PX.rect('player','death','down',pxPlayerPose().t,{once:true}).frame`);
  g.eval('var _er=enemies.map(e=>e.r+","+e.c).join(); var _ts=performance.now(); for(let i=0;i<40;i++){ _ts+=50; loop(_ts); }');
  p = poseOf(g);
  assertEq(p.name, 'death', 'still down after the row ended');
  assertEq(g.eval(`PX.rect('player','death','down',pxPlayerPose().t,{once:true}).frame`), 12, 'on the last frame');
  assert(r0 < 12, 'and it started from the first frames');
  assertEq(g.eval('enemies.map(e=>e.r+","+e.c).join()===_er'), true, 'nothing else moved');
  g.eval('initGame()');
  p = poseOf(g);
  assertEq(p.name, 'idle', 'the next run starts standing');
});

test('game: no death row, death is as before', () => {
  const { g } = playerSet();
  assertEq(g.eval('pxDeath()'), 0);
  g.eval(`killPlayer('TEST')`);
  assertEq(g.eval('phase'), 'DEAD'); assertEq(g.eval('P.pxOver||null'), null);
});

// ── the Minotaur sheets (Dec 2026): attack, death, the Blind One's teleport, charge, bomb ──
test('importer: Minotaur file names and state sheets; one warning per problem, not one per facing', () => {
  for (const [file, id] of [
    ['Blind_One-Base-spritesheet.zip', 'blind'], ['Scout-Idle-spritesheet.zip', 'scout'], ['Minotaur-Base-spritesheet.zip', 'minotaur'],
    ['Bruiser-Charging-spritesheet.zip', 'bruiser_charge'], ['Bruiser-Charge-spritesheet.zip', 'bruiser_charge'], ['Tactician-Bomb-spritesheet.zip', 'tactician_bomb'],
  ]) assertEq(imp.idFromFile(file), id, file);
  const r = runImport({ 'scout.zip': makeExport({ anims: [{ name: 'Walk', frames: 4 }, { name: 'The creature takes one shaky step forward and sways', frames: 6 }] }),
    'Bruiser-Charging-spritesheet.zip': makeExport({ anims: [{ name: 'Charge', frames: 8 }] }) });
  assertEq(r.warnings.filter(w => /by its prompt/.test(w)).length, 1, 'one line for the prompt-named row: ' + JSON.stringify(r.warnings));
  assert(!r.warnings.some(w => /bruiser_charge/.test(w)), 'the charge sheet is a known id and needs no walk row');
});

function minoSet() {
  const base = extra => makeExport({ anims: [{ name: 'Walk', frames: 8 }, { name: 'Idle', frames: 8 }, { name: 'Attack', frames: 9 }, { name: 'Death', frames: 17 }].concat(extra || []) });
  const made = gameWith({
    'Minotaur-Base-spritesheet.zip': base(), 'Bruiser-Base-spritesheet.zip': base(), 'Tactician-Base-spritesheet.zip': base(),
    'Blind_One-Base-spritesheet.zip': base([{ name: 'Teleport', frames: 13 }]),
    'Bruiser-Charging-spritesheet.zip': makeExport({ anims: [{ name: 'Charge', frames: 8 }] }),
    'Tactician-Bomb-spritesheet.zip': makeExport({ anims: [{ name: 'Set', frames: 9 }] }),
  });
  made.as = v => made.g.eval(`(function(){ const E=enemies[0]; enemies.length=1; E.variant='${v}'; E.vDef=VARIANTS['${v}']; E.alive=true; E.stunned=false; E.pxOver=null; E.anim={frame:0,timer:0}; E._phaseStart=0; E.state='HUNT'; })()`);
  made.pose = () => made.g.eval('JSON.parse(JSON.stringify(pxEnemyPose(enemies[0])))');
  return made;
}

test('game: a Minotaur that hits the player plays its attack once, facing him, and finishes it over his body', () => {
  const m = minoSet(), g = m.g; m.as('classic');
  g.eval(`(function(){ const E=enemies[0]; E.rx=P.rx+T*2; E.ry=P.ry; E.dir='down'; E.dir8='down'; pxEnemyAttack(E); killPlayer('TEST'); })()`);
  let p = m.pose();
  assertEq(p.id, 'minotaur'); assertEq(p.name, 'attack'); assertEq(p.once, true); assertEq(p.dir, 'left', 'turned to the player on his left');
  const t0 = p.t;
  g.eval('var _ts=performance.now(); for(let i=0;i<4;i++){ _ts+=50; loop(_ts); }');
  assert(m.pose().name === 'attack' && m.pose().t > t0, 'the swing keeps playing while the world is frozen');
  g.eval('for(let i=0;i<30;i++){ _ts+=50; loop(_ts); }');
  assertEq(m.pose().name, 'idle', 'then he stands');
});

test('game: three Slayer hits play the death row once and the body stays; a resumed body just lies there', () => {
  const m = minoSet(), g = m.g; m.as('bruiser');
  g.eval('applySlayerHit(enemies[0]); applySlayerHit(enemies[0]);');
  assertEq(m.pose().name, 'idle', 'two marks: still up');
  g.eval('applySlayerHit(enemies[0])');
  assertEq(g.eval('enemies[0].alive'), false);
  let p = m.pose(); assertEq(p.id, 'bruiser'); assertEq(p.name, 'death'); assertEq(p.t, 0);
  for (let i = 0; i < 20; i++) g.eval('tickAnims(50)');
  p = m.pose(); assert(Math.abs(p.t - g.eval('PX_E_DEATH_RATE')) < 1e-6, 'plays at the death rate: ' + p.t);
  for (let i = 0; i < 80; i++) g.eval('tickAnims(50)');
  assertEq(g.eval(`(function(){ const p=pxEnemyPose(enemies[0]); return PX.rect(p.id,p.name,p.dir,p.t,{once:true}).frame; })()`), 16, 'held on the last frame');
  g.eval('delete enemies[0]._deathT');
  assertEq(g.eval(`(function(){ const p=pxEnemyPose(enemies[0]); return PX.rect(p.id,p.name,p.dir,p.t,{once:true}).frame; })()`), 16, 'no clock (resumed run): the body, not a replay');
  g.eval('drawAll()'); // a dead Minotaur is drawn without error
});

test('game: the Blind One folds into the orb as his attunement ends and unfolds, backward, where he lands', () => {
  const m = minoSet(), g = m.g; m.as('blind');
  const ms = g.eval(`PX.duration('blind','teleport','down')*1000/PX_E_TELEPORT_RATE`);
  g.eval(`enemies[0]._phaseStart=performance.now()-(5000-${ms}-500)`);
  assertEq(m.pose().name, 'idle', 'early in the 5 s he just stands in the ring');
  g.eval(`enemies[0]._phaseStart=performance.now()-(5000-${ms}/2)`);
  let p = m.pose(); assertEq(p.name, 'teleport');
  const fr = () => g.eval(`(function(){ const p=pxEnemyPose(enemies[0]); return PX.rect(p.id,p.name,p.dir,p.t,{once:true}).frame; })()`);
  const mid = fr(); assert(mid >= 5 && mid <= 7, 'half way through the row, forward: frame ' + mid);
  g.eval(`enemies[0]._phaseStart=performance.now()-4999`); assertEq(fr(), 12, 'the orb as he goes');
  // landing: blindPhaseTick's own call
  g.eval(`enemies[0]._phaseStart=0; pxEnemyAct(enemies[0],'blind','teleport',{rev:true,rate:PX_E_TELEPORT_RATE})`);
  assertEq(fr(), 12, 'he arrives as the orb');
  g.eval(`tickAnims(${ms / 2})`); const back = fr(); assert(back >= 5 && back <= 7, 'unfolding, backward: frame ' + back);
  g.eval(`tickAnims(${ms / 2 - 20})`); assert(fr() <= 1, 'nearly out');
  g.eval('tickAnims(60)'); assertEq(m.pose().name, 'idle', 'then he hunts on');
  assert(/pxEnemyPause\(E,_tid,'teleport',\{rev:true/.test(g.eval('blindPhaseTick.toString()')), 'the phase landing triggers it');
});

test('game: the Bruiser loops his charge sheet while charging; the Tactician plays his bomb sheet once', () => {
  const m = minoSet(), g = m.g; m.as('bruiser');
  g.eval(`enemies[0].state='CHARGING'`);
  let p = m.pose(); assertEq(p.id, 'bruiser_charge'); assertEq(p.name, 'charge'); assertEq(p.once, false);
  g.eval(`enemies[0].state='HUNT'`); assertEq(m.pose().id, 'bruiser');
  m.as('tactician');
  assertEq(g.eval(`pxEnemyAct(enemies[0],pxEnemyId(enemies[0])+'_bomb',null,{})`), true);
  p = m.pose(); assertEq(p.id, 'tactician_bomb'); assertEq(p.name, 'set'); assertEq(p.once, true);
  g.eval('tickAnims(900)'); assertEq(m.pose().id, 'tactician');
  m.as('classic'); assertEq(g.eval(`pxEnemyAct(enemies[0],pxEnemyId(enemies[0])+'_bomb',null,{})`), false, 'no such sheet: nothing happens');
});

test('the imported Minotaur sheets: all five and both state sheets, with the rows the game plays, at one scale', () => {
  const S = g0sheets();
  for (const id of ['minotaur', 'bruiser', 'scout', 'blind', 'tactician']) {
    const L = S[id]; assert(L, id + ' is imported'); assertEq(L.dirs, 8);
    for (const a of ['walk', 'idle', 'attack', 'death']) assert(L.anims[a] && Object.keys(L.anims[a]).length === 8, id + ' ' + a);
    assertEq(L.char[1], S.minotaur.char[1], id + ' is on the same canvas, so one pixel scale');
  }
  assert(S.blind.anims.teleport, 'teleport'); assert(S.bruiser_charge.anims.charge, 'charge'); assert(S.tactician_bomb.anims.set, 'bomb');
  assertEq(S.bruiser_charge.base, 'bruiser'); assertEq(S.tactician_bomb.base, 'tactician');
});

// ── pace: feet keep up with the floor, brief pauses, the punch hook ──
test('pace: a Minotaur\'s walk clock runs with his ground speed, capped at both ends', () => {
  const m = minoSet(), g = m.g; m.as('classic');
  const rate = md => g.eval(`(function(){ const E=enemies[0]; E._savedMoveDur=null; E.moveDur=${md}; return pxWalkRate(E); })()`);
  assert(rate(660) > 0.65 && rate(660) < 0.8, 'Tier I Classic: feet at his ground speed, slower than the sheet\'s own pace (foot_sync.test.js has the sums): ' + rate(660));
  assert(rate(480 * 1.1) > rate(660) && rate(390 * 1.1) > rate(480 * 1.1) && rate(320 * 1.1) > rate(390 * 1.1), 'faster every tier');
  assert(rate(891) < 1, 'the Bruiser lumbers');
  assertEq(rate(187), g.eval('PX_WALK_RATE_MAX'), 'a Tier V Scout is capped'); assertEq(rate(5000), g.eval('PX_WALK_RATE_MIN'));
  // the clock really advances at that rate while he walks, and at 1 while he stands
  g.eval(`(function(){ const E=enemies[0]; E.moveDur=330; E.moving=true; E.moveT=0; tickAnims(16); E.anim.pxT=0; tickAnims(100); })()`);
  assert(Math.abs(g.eval('enemies[0].anim.pxT') - 0.1 * g.eval('pxWalkRate(enemies[0])')) < 1e-6, 'the clock runs at the walk rate: ' + g.eval('enemies[0].anim.pxT'));
  g.eval(`(function(){ const E=enemies[0]; E.moving=false; tickAnims(16); E.anim.pxT=0; tickAnims(100); })()`);
  assert(Math.abs(g.eval('enemies[0].anim.pxT') - 0.1) < 1e-6, 'idle is not sped up');
  // a mine defuse borrows moveDur for its timer: the pace comes from his real speed
  g.eval(`(function(){ const E=enemies[0]; E._savedMoveDur=660; E.moveDur=2400; })()`); assertEq(g.eval('pxWalkRate(enemies[0])'), rate(660));
});

test('pace: the player\'s feet speed up with a speed boost', () => {
  const { g } = playerSet();
  g.setKeys({ d: 1, s: 1 }); for (let i = 0; i < 5; i++) g.tick(16);
  assertEq(g.eval('P._walkRate'), 1);
  g.eval(`activePowerups.push({type:'speed',timeLeft:5000,def:POWERUPS.speed})`);
  for (let i = 0; i < 5; i++) g.tick(16); g.releaseKeys();
  assert(g.eval('P._walkRate') >= 1.8, 'boosted: ' + g.eval('P._walkRate'));
});

test('pace: pauses are half a second at Tier I and a quarter at Tier V, and hold the Minotaur still', () => {
  const m = minoSet(), g = m.g;
  const at = t => g.eval(`(function(){ tier=${t}; return pxPauseMs(); })()`);
  assertEq(at(1), 500); assertEq(at(3), 375); assertEq(at(5), 250); assertEq(at(9), 250);
  // Tactician: the bomb row is fitted to the pause, and he takes no step until it ends
  g.eval('tier=1'); m.as('tactician');
  g.eval(`(function(){ const E=enemies[0]; E.moving=false; pxEnemyPause(E,'tactician_bomb',null); })()`);
  assertEq(g.eval('enemies[0]._pauseMs'), 500);
  let p = m.pose(); assertEq(p.id, 'tactician_bomb');
  const pos = g.eval('enemies[0].r+","+enemies[0].c');
  g.eval('P.r=2;P.c=2;P.rx=tx(2);P.ry=ty(2);'); // somewhere to hunt
  for (let i = 0; i < 28; i++) g.tick(16);
  assertEq(g.eval('enemies[0].r+","+enemies[0].c'), pos, 'no step during the pause'); assertEq(g.eval('enemies[0].moving'), false);
  assertEq(m.pose().id, 'tactician_bomb', 'still setting it at 450 ms');
  for (let i = 0; i < 6; i++) g.tick(16);
  assertEq(m.pose().id, 'tactician', 'the row ends with the pause');
  assert(!(g.eval('enemies[0]._pauseMs') > 0), 'and he is free to move');
  // a stun cancels the pause; no sheet still pauses
  g.eval(`(function(){ const E=enemies[0]; pxEnemyPause(E,null,null); })()`); assertEq(g.eval('enemies[0]._pauseMs'), 500);
  g.eval(`stunEnemy(enemies[0],1000,'TEST')`); assertEq(g.eval('enemies[0]._pauseMs'), 0);
});

test('pace: the Bruiser paws the ground before a charge; the Blind One unfolds standing', () => {
  const m = minoSet(), g = m.g; g.eval('tier=5'); m.as('bruiser');
  g.eval('beginCharge(enemies[0])');
  assertEq(g.eval('enemies[0]._pauseMs'), 250); assertEq(m.pose().id, 'bruiser_charge');
  g.eval('enemies[0].moving=false; tickAnims(16); tickAnims(100)');
  assert(g.eval('enemies[0].anim.pxT') > 0.05, 'the charge row runs in place during the wind-up');
  m.as('blind');
  g.eval(`pxEnemyPause(enemies[0],'blind','teleport',{rev:true})`);
  const fr = () => g.eval(`(function(){ const p=pxEnemyPose(enemies[0]); return p.name==='teleport'?PX.rect(p.id,p.name,p.dir,p.t,{once:true}).frame:-1; })()`);
  assertEq(fr(), 12, 'the orb'); g.eval('tickAnims(125)'); const mid = fr(); assert(mid >= 5 && mid <= 7, 'half way at half the pause: ' + mid);
  g.eval('tickAnims(130)'); assertEq(fr(), -1, 'out by the end of the quarter second');
});

test('pace: a touch plays a punch row when the sheet has one; the shot keeps the attack row', () => {
  const wi = [{ name: 'Walk', frames: 8 }, { name: 'Idle', frames: 8 }, { name: 'Attack', frames: 12 }];
  const a = gameWith({ 'Scout-Idle-spritesheet.zip': makeExport({ anims: wi }) });
  const b = gameWith({ 'Scout-Idle-spritesheet.zip': makeExport({ anims: wi.concat([{ name: 'Punch', frames: 8 }]) }) });
  for (const [x, touchRow] of [[a, 'attack'], [b, 'punch']]) {
    x.g.eval(`(function(){ const E=enemies[0]; enemies.length=1; E.variant='scout'; E.vDef=VARIANTS.scout; E.alive=true; E.anim={frame:0,timer:0}; pxEnemyAttack(E,true); })()`);
    assertEq(x.g.eval('pxEnemyPose(enemies[0]).name'), touchRow);
    x.g.eval('pxEnemyAttack(enemies[0])'); assertEq(x.g.eval('pxEnemyPose(enemies[0]).name'), 'attack');
  }
});

// ── 15 Dec 2026 (Alex, on a PC): a faint second outline of the adventurer, and the club's west facing ──
test('pixellab: the club facing west is drawn as its east facing turned about', () => {
  const { createGame } = require('./env');
  const g = createGame({ seed: 77 });
  assertEq(g.eval('PX.MIRROR.player_club.left'), 'right');
  assert(g.eval('!PX.MIRROR.player&&!PX.MIRROR.player_bow'), 'only the club');
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'labyrinth.html'), 'utf8');
  assert(/const r=rect\(id,name,mf\|\|dir,t,o\)/.test(src) && /if\(mf\)\{ c\.translate\(2\*dx\+L\.cell\[0\]\*sc,0\); c\.scale\(-1,1\); \}/.test(src), 'the mirrored row is read and drawn flipped about the middle of its cell');
});

test('the adventurer over the fog is drawn in the same space as under it, so the two never sit a pixel apart', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'labyrinth.html'), 'utf8');
  assert(/fogCtx\.translate\(-camX\+bleed,-camY\+bleed\);\s*try\{ drawPlayerOnFogAt\(P\.rx,P\.ry\);/.test(src), 'world space, as drawPlayer');
  assert(/fogCv\.style\.left=\(bw-4\)\+'px'; fogCv\.style\.top=\(bh-4\)\+'px';/.test(src), 'and the fog picture sits over the map picture: its bleed less the map border');
  assert(!/const x=P\.rx-camX\+bleed, y=P\.ry-camY\+bleed;/.test(src), 'not screen space any more');
});
