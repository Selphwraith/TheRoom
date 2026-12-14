'use strict';
// Pixellab spritesheet exports -> game files.
//
//   node scripts/import-pixellab.js
//
// Drop each Pixellab "spritesheet" export (a ZIP holding one PNG and one JSON)
// into pixellab/ and run the line above from the repo root. For every ZIP it
// writes sprites/px/<id>.png (the sheet, unchanged) and adds the sheet's layout
// to sprites/px/sheets.js, which labyrinth.html loads. Re-run whenever a ZIP is
// added, replaced or removed. docs/HORNFALL_MASTER.md (SPRITES_PIXELLAB) has the rest.
//
// Nothing here is tied to a frame count, a cell size or a number of facings:
// the export's own JSON says how many frames each row holds and which way it
// faces, and that is what the game plays. No dependencies (zip + png are read
// with Node's zlib), so the test suite can run it.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT = path.join(__dirname, '..');

// ── The ids the game draws (labyrinth.html: pxPlayerId / pxEnemyId) ──
const WEAPON_IDS = ['club', 'knife', 'torch', 'bow', 'xbow', 'mine', 'noisemaker', 'dynamite', 'stunbow', 'stunxbow'];
// The player setting a device down: one sheet each, played once at the moment he places it.
const SET_IDS = ['player_mine_set', 'player_noisemaker_set', 'player_dynamite_set'];
// Action sheets: the player crouched over something (defuse, camouflage) and swinging the pickaxe at a wall.
// Like the set sheets they hold one animation, played whatever it is called, and need no walk row.
// A Minotaur's state sheets work the same way: the Bruiser's charge and the Tactician setting his bomb.
const ACTION_IDS = ['player_interact', 'player_dig', 'bruiser_charge', 'tactician_bomb'];
const GAME_IDS = ['player', ...WEAPON_IDS.map(w => 'player_' + w), ...SET_IDS, ...ACTION_IDS, 'minotaur', 'bruiser', 'scout', 'blind', 'tactician'];

// Other spellings of those ids, so an export can keep the name Pixellab gave it.
const ID_ALIAS = {
  hero: 'player', adventurer: 'player',
  classic: 'minotaur', classic_minotaur: 'minotaur', minotaur_classic: 'minotaur',
  blind_one: 'blind', the_blind_one: 'blind', blindone: 'blind',
  player_crossbow: 'player_xbow', player_stun_bow: 'player_stunbow',
  player_stun_crossbow: 'player_stunxbow', player_stun_xbow: 'player_stunxbow', player_stuncrossbow: 'player_stunxbow',
  player_dagger: 'player_knife', player_bell: 'player_noisemaker', player_tnt: 'player_dynamite',
  bruiser_charging: 'bruiser_charge', bruiser_rush: 'bruiser_charge', tactician_mine: 'tactician_bomb', tactician_set: 'tactician_bomb',
  player_pickaxe: 'player_dig', player_digging: 'player_dig', player_mining: 'player_dig',
  player_crouch: 'player_interact', player_use: 'player_interact', player_defuse: 'player_interact',
};
// A Pixellab state with one of these names is the character itself, not a variant of it.
const BASE_STATES = new Set(['base', 'idle', 'default', 'unarmed']);

// Pixellab's names for rows -> the names the game asks for.
const ROW_ALIAS = {
  walking: 'walk', 'basic walk': 'walk',
  'idle breathing': 'idle', 'breathing idle': 'idle', 'breathing-idle': 'idle', 'basic idle': 'idle',
  running: 'run', 'basic run': 'run',
  strike: 'attack', dying: 'death', 'taking damage': 'hurt', 'take damage': 'hurt', hit: 'hurt',
};

// ─────────────────────────── ZIP (stored + deflate) ───────────────────────────
function readZip(buf) {
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 22 - 65535); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('not a zip file');
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const files = {};
  for (let i = 0; i < count; i++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error('bad zip directory');
    const method = buf.readUInt16LE(p + 10);
    const csize = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28), extraLen = buf.readUInt16LE(p + 30), commentLen = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nameLen);
    p += 46 + nameLen + extraLen + commentLen;
    if (name.endsWith('/')) continue;
    const dataStart = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const raw = buf.subarray(dataStart, dataStart + csize);
    if (method === 0) files[name] = Buffer.from(raw);
    else if (method === 8) files[name] = zlib.inflateRawSync(raw);
    else throw new Error('zip entry ' + name + ': unsupported compression ' + method);
  }
  return files;
}

// ─────────────────────────── PNG (alpha only) ───────────────────────────
// Returns { w, h, alpha(x, y) } or null when the PNG is a kind this reader
// does not handle (interlaced, 16 bit): the import still works, it just
// cannot measure the figure and falls back to the canvas size.
function decodePng(buf) {
  if (buf.length < 8 || buf.readUInt32BE(0) !== 0x89504e47) return null;
  let p = 8, w = 0, h = 0, depth = 0, ctype = 0, interlace = 0, trns = null;
  const idat = [];
  while (p + 8 <= buf.length) {
    const len = buf.readUInt32BE(p), type = buf.toString('latin1', p + 4, p + 8), data = buf.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); depth = data[8]; ctype = data[9]; interlace = data[12]; }
    else if (type === 'IDAT') idat.push(data);
    else if (type === 'tRNS') trns = Buffer.from(data);
    else if (type === 'IEND') break;
    p += 12 + len;
  }
  if (!w || !h || depth !== 8 || interlace) return null;
  const bpp = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[ctype];
  if (!bpp) return null;
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = w * bpp, px = Buffer.alloc(stride * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], src = y * (stride + 1) + 1, dst = y * stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? px[dst + x - bpp] : 0, b = y ? px[dst - stride + x] : 0, c = (x >= bpp && y) ? px[dst - stride + x - bpp] : 0;
      let v = raw[src + x];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c); v += (pa <= pb && pa <= pc) ? a : (pb <= pc ? b : c); }
      px[dst + x] = v & 255;
    }
  }
  let alpha;
  if (ctype === 6) alpha = (x, y) => px[y * stride + x * 4 + 3];
  else if (ctype === 4) alpha = (x, y) => px[y * stride + x * 2 + 1];
  else if (ctype === 3) alpha = (x, y) => { const i = px[y * stride + x]; return trns && i < trns.length ? trns[i] : 255; };
  else alpha = () => 255;
  return { w, h, bpp, alpha, px, stride };
}

// The opaque box of one cell: { x0, y0, x1, y1 } (inclusive, cell coordinates) or null if empty.
function cellBox(img, cx, cy, cw, ch) {
  let x0 = cw, y0 = ch, x1 = -1, y1 = -1;
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    if (img.alpha(cx + x, cy + y) > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  return x1 < 0 ? null : { x0, y0, x1, y1 };
}
function cellsEqual(img, ax, ay, bx, by, cw, ch) {
  for (let y = 0; y < ch; y++) {
    const a = (ay + y) * img.stride + ax * img.bpp, b = (by + y) * img.stride + bx * img.bpp;
    if (img.px.compare(img.px, b, b + cw * img.bpp, a, a + cw * img.bpp) !== 0) return false;
  }
  return true;
}

// ─────────────────────────── names ───────────────────────────
const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');

// "Player-Club-spritesheet.zip" -> player_club ; "Bruiser-Base-spritesheet.zip" -> bruiser ; "scout.zip" -> scout
function idFromFile(file, cfg) {
  const stem = path.basename(file).replace(/\.zip$/i, '');
  const files = (cfg && cfg.files) || {};
  for (const k of Object.keys(files)) if (k.toLowerCase() === stem.toLowerCase()) return files[k];
  const parts = stem.toLowerCase().replace(/[-_ ]*spritesheet$/, '').split('-').map(slug).filter(Boolean);
  // "Player-player_club": the state already carries the character's name, so the character part is dropped
  for (let i = parts.length - 1; i > 0; i--) if (parts[i] === parts[i - 1] || parts[i].startsWith(parts[i - 1] + '_')) parts.splice(i - 1, 1);
  if (parts.length > 1 && BASE_STATES.has(parts[parts.length - 1])) parts.pop();
  let id = parts.join('_');
  const bm = /^(.+)_([a-z0-9]+)$/.exec(id);                       // "player_base" written as one word
  if (bm && BASE_STATES.has(bm[2])) id = bm[1];
  // Player-Mine-Set, Player-Dynamite-Light, Player-Noisemaker-Place ...: the 'setting it down' sheet of a device
  const m = /^(player_(?:mine|noisemaker|bell|dynamite|tnt))_(?:set|setting|place|placing|plant|planting|lay|laying|light|lighting|ignite|arm|deploy)$/.exec(id);
  if (m) id = (ID_ALIAS[m[1]] || m[1]) + '_set';
  return ID_ALIAS[id] || id;
}

// A row's name in the export -> the name the game asks for. Returns { name, guessed }.
function rowName(id, raw, cfg) {
  const lower = String(raw).toLowerCase().trim();
  const mine = (cfg && cfg.rename && cfg.rename[id]) || {};
  for (const k of Object.keys(mine)) if (lower.startsWith(k.toLowerCase())) return { name: mine[k] };
  if (ROW_ALIAS[lower]) return { name: ROW_ALIAS[lower] };
  if (lower.length <= 24) return { name: lower };
  // Pixellab names a text-prompt animation by its whole prompt. Guess the common ones; anything else keeps a short slug.
  if (/\bwalk/.test(lower)) return { name: 'walk', guessed: true };
  if (/\bidle|\bbreath/.test(lower)) return { name: 'idle', guessed: true };
  if (/\brun/.test(lower)) return { name: 'run', guessed: true };
  return { name: slug(lower).slice(0, 24).replace(/_+$/, ''), guessed: true, unknown: true };
}

// ─────────────────────────── one export -> layout ───────────────────────────
function buildLayout(id, meta, pngBuf, cfg, warn) {
  cfg = cfg || {}; warn = warn || (() => {});
  const sheet = meta.spritesheet, cw = sheet.cell_size.width, ch = sheet.cell_size.height;
  const img = decodePng(pngBuf);
  if (!img) warn(id + ': could not read the PNG pixels, so the figure was not measured (size and feet use the canvas)');
  const rot = {}, anims = {}, keepRef = (cfg.keepRef || []).includes(id);
  for (const row of sheet.rows) if (row.type === 'rotations') row.directions.forEach((d, col) => { rot[d] = col; });
  // Pixellab's animation tool hands back N+1 columns for an N frame animation (9, 13, 17, 21...):
  // the first is the standing pose it animated from, a reference, not a frame. Left in, a loop
  // hitches on it once per pass. It is told apart by the pixels: an odd-length animation whose rows
  // (most of them: a facing's standing pose may have been redrawn since) begin with an exact copy
  // of that facing's standing pose. Even-length rows (the 4, 6, 8 frame templates) play whole.
  const refGroups = new Set();
  if (!keepRef && img) {
    const tally = {};
    for (const row of sheet.rows) {
      if (row.type !== 'animation' || row.frame_count < 5 || row.frame_count % 2 === 0 || rot[row.direction] == null) continue;
      const k = row.animation + '|' + row.frame_count, t = tally[k] || (tally[k] = [0, 0]);
      t[1]++; if (cellsEqual(img, 0, row.row * ch, rot[row.direction] * cw, 0, cw, ch)) t[0]++;
    }
    for (const k of Object.keys(tally)) if (tally[k][0] * 2 > tally[k][1]) refGroups.add(k);
  }
  for (const row of sheet.rows) {
    if (row.type !== 'animation') continue;
    const rn = rowName(id, row.animation, cfg);
    if (rn.unknown && !SET_IDS.includes(id) && !ACTION_IDS.includes(id)) warn(id + ': animation named by its prompt, kept as "' + rn.name + '". Give it a real name under rename.' + id + ' in pixellab/config.json: ' + String(row.animation).slice(0, 60));
    const ent = { row: row.row, n: row.frame_count };
    if (refGroups.has(row.animation + '|' + row.frame_count)) { ent.n -= 1; ent.c0 = 1; }
    const a = anims[rn.name] || (anims[rn.name] = {});
    if (!a[row.direction]) a[row.direction] = ent;      // a direction listed twice is a spare take: the first one plays
  }
  if (!Object.keys(rot).length) throw new Error(id + ': the export has no rotations row');
  const charW = meta.character.size.width, charH = meta.character.size.height;
  const L = { png: 'sprites/px/' + id + '.png', cell: [cw, ch], char: [charW, charH], dirs: Object.keys(rot).length, rot, anims };
  // Measure the figure in its south standing pose: how tall it is, and the row its soles stand on.
  // The game scales by the figure (not the canvas), so any Pixellab canvas size lands at the right size.
  const southCol = rot.south != null ? rot.south : rot[Object.keys(rot)[0]];
  const box = img && cellBox(img, southCol * cw, 0, cw, ch);
  if (box) { L.fig = [box.x1 - box.x0 + 1, box.y1 - box.y0 + 1]; L.foot = box.y1 + 1; }
  else { L.fig = [charW, charH]; L.foot = Math.round((ch - charH) / 2 + charH); }
  if (cfg.foot && cfg.foot[id] != null) L.foot = cfg.foot[id];
  if (cfg.scale && cfg.scale[id] != null) L.scale = cfg.scale[id];
  if (cfg.fps && cfg.fps[id]) L.fps = cfg.fps[id];
  return L;
}

// ─────────────────────────── all exports ───────────────────────────
function importAll(opts) {
  opts = opts || {};
  const srcDir = opts.srcDir || path.join(ROOT, 'pixellab');
  const outDir = opts.outDir || path.join(ROOT, 'sprites', 'px');
  const log = opts.log || console.log;
  const warnings = [], warn = m => { if (!warnings.includes(m)) warnings.push(m); }; // one line per problem, not one per facing
  let cfg = {};
  const cfgPath = path.join(srcDir, 'config.json');
  if (fs.existsSync(cfgPath)) cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
  fs.mkdirSync(outDir, { recursive: true });
  const zips = fs.existsSync(srcDir) ? fs.readdirSync(srcDir).filter(f => /\.zip$/i.test(f)).sort() : [];
  const sheets = {}, from = {};
  for (const f of zips) {
    const id = idFromFile(f, cfg);
    if (!id) throw new Error(f + ': could not make an id from this file name');
    if (sheets[id]) throw new Error(f + ' and ' + from[id] + ' both import as "' + id + '". Rename one, or map it under files in pixellab/config.json');
    const files = readZip(fs.readFileSync(path.join(srcDir, f)));
    const names = Object.keys(files).filter(n => !/(^|\/)(\.|__MACOSX)/.test(n));
    const js = names.filter(n => /\.json$/i.test(n)), png = names.filter(n => /\.png$/i.test(n));
    if (js.length !== 1 || png.length !== 1) throw new Error(f + ': expected one .png and one .json (export the SPRITESHEET from Pixellab), found ' + names.join(', '));
    const meta = JSON.parse(files[js[0]].toString('utf8'));
    if (!meta.spritesheet || !meta.character) throw new Error(f + ': the JSON is not a Pixellab spritesheet export');
    sheets[id] = buildLayout(id, meta, files[png[0]], cfg, warn); from[id] = f;
    fs.writeFileSync(path.join(outDir, id + '.png'), files[png[0]]);
    const L = sheets[id];
    log('  ' + id.padEnd(18) + ' ' + L.dirs + ' facings, cell ' + L.cell.join('x') + ', figure ' + L.fig.join('x') + ' px  ' +
        (Object.keys(L.anims).map(a => a + ' ' + Math.max(...Object.values(L.anims[a]).map(r => r.n)) + 'f/' + Object.keys(L.anims[a]).length + 'dir').join(', ') || 'no animations (standing poses only)'));
    if (!GAME_IDS.includes(id)) warn(id + ': imported, but the game does not draw anything under this id yet. Ids in use: ' + GAME_IDS.join(', '));
    else if (!SET_IDS.includes(id) && !ACTION_IDS.includes(id) && !L.anims.walk && !L.anims.walking && !L.anims.run) warn(id + ': no walk row, so it will slide in its standing pose when it moves');
  }
  // One character, many sheets (player, player_club, player_mine_set ...): they must all draw at the
  // same size with the feet on the same line, but a sheet's own standing pose may be taller (a torch
  // flame over the head) or lower (dynamite lying under the feet). So a sheet whose id extends another
  // sheet's id, on the same Pixellab canvas, takes its figure height and foot line from that base sheet (the shortest such id: the character itself).
  // Pixellab centres the canvas in the cell, so the foot line is carried as a distance from the centre.
  for (const id of Object.keys(sheets)) {
    const base = Object.keys(sheets).filter(b => id.startsWith(b + '_')).sort((x, y) => x.length - y.length)[0];
    if (!base) continue;
    const L = sheets[id], B = sheets[base];
    if (L.char[0] !== B.char[0] || L.char[1] !== B.char[1]) { warn(id + ': drawn on a ' + L.char.join('x') + ' canvas but ' + base + ' is ' + B.char.join('x') + ', so it is sized by its own figure and may not match'); continue; }
    L.base = base; L.fig = B.fig.slice();
    if (!(cfg.foot && cfg.foot[id] != null)) L.foot = L.cell[1] / 2 + (B.foot - B.cell[1] / 2);
  }
  // drop sheets whose zip is gone
  for (const f of fs.readdirSync(outDir)) if (/\.png$/i.test(f) && !sheets[f.replace(/\.png$/i, '')]) fs.unlinkSync(path.join(outDir, f));
  const lines = ['// GENERATED by scripts/import-pixellab.js from pixellab/*.zip. Do not edit by hand.',
    '// The layout of every Pixellab sheet, by sheet id. labyrinth.html (PX) reads it.',
    "(typeof window !== 'undefined' ? window : globalThis).PX_SHEETS = {"];
  for (const id of Object.keys(sheets).sort()) lines.push('  ' + JSON.stringify(id) + ': ' + JSON.stringify(sheets[id]) + ',');
  lines.push('};');
  fs.writeFileSync(path.join(outDir, 'sheets.js'), lines.join('\n') + '\n');
  for (const w of warnings) log('  ! ' + w);
  log(zips.length ? 'imported ' + zips.length + ' sheet' + (zips.length === 1 ? '' : 's') + ' into ' + path.relative(ROOT, outDir) : 'no zips in ' + path.relative(ROOT, srcDir) + ' (wrote an empty sheets.js)');
  return { sheets, warnings };
}

module.exports = { readZip, decodePng, cellBox, idFromFile, rowName, buildLayout, importAll, GAME_IDS };

if (require.main === module) {
  try { importAll(); } catch (e) { console.error('import failed: ' + e.message); process.exit(1); }
}
