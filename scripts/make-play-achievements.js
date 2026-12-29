#!/usr/bin/env node
'use strict';
// make-play-achievements.js: the game's achievements as Google Play's bulk import
// (docs/HORNFALL_MASTER.md (PLAY_ACHIEVEMENTS_DESIGN), slice P1). Run: node scripts/make-play-achievements.js
// Reads ACH_DEFS from labyrinth.html and writes store/play-achievements.zip (upload this in the Play Console),
// store/play-achievements.md (the table to read) and store/play-achievements.png (all the icons on one sheet).
// No packages: the PNG and zip writers are below.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const ROOT = path.join(__dirname, '..');
const { createGame } = require(path.join(ROOT, 'tests', 'env'));

// ── The rows ─────────────────────────────────────────────────────────────
// Google allows 2,000 points (some of its pages still say 1,000): 1,000 is used, so it fits either way and new ones have room.
const BASE_POINTS = 5;
const POINTS = {
  perk_all_max: 40,
  runs_100: 15, deep_250: 15, stuns_1000: 15, extinction: 15, unscathed_50: 15, unseen_25: 15,
  trap_all: 15, vs_win_50: 15, daily_30: 15, hunt_depth_10: 15,
};
// five more than the base
for (const id of ['runs_50', 'deep_100', 'deep_150', 'deep_200', 'stuns_250', 'trap_200', 'slayer_25', 'unscathed_10',
  'unseen_5', 'pacifist_25', 'flawless_25', 'contracts_100', 'gold_100000', 'contracts_all', 'arms_master',
  'weapon_all_run', 'armed_500', 'vs_cap_100', 'vs_free_50', 'hunt_catch_50', 'hunt_kinds', 'shadow_60', 'haste_60',
  'bestiary', 'stun_classic_30', 'stun_bruiser_20', 'stun_scout_20', 'stun_blind_20', 'stun_tactician_20',
  'perk_swiftness_max', 'perk_clarity_max', 'perk_vitality_max', 'perk_breaker_max', 'perk_precision_max',
  'perk_nimble_max', 'perk_goldMagnet_max', 'perk_endurance_max', 'perk_quartermaster_max']) POINTS[id] = 10;

// Google's file has no quoting, so a name or description may not hold a comma.
const DESC = {
  arms_master: 'Land a stun with the knife/club/torch/bow/crossbow and set a mine and a noisemaker',
  bless_all_run: 'Take Haste and Ward and Shadow and Blink in a single run',
};
const plain = s => s.replace(/(\d),(\d{3})/g, '$1$2').replace(/\u2019/g, "'").replace(/\s*[\u2014\u2013]\s*/g, ': ');

function rows() {
  const g = createGame({ seed: 1 });
  // steps and unit are the game's own (playSteps, PLAY_UNIT): what the app sends is what the console was given
  const { defs, fams, cats, steps: stepsOf, unit: UNIT } = JSON.parse(g.eval('JSON.stringify({defs:ACH_DEFS,fams:ACH_FAMS,cats:ACH_CATS,steps:ACH_DEFS.map(playSteps),unit:PLAY_UNIT})'));
  const cat = id => cats.findIndex(c => c.id === id);
  const fam = id => fams.findIndex(f => f.id === id);
  const sorted = defs.slice().sort((a, b) => cat(a.cat) - cat(b.cat) || fam(a.fam) - fam(b.fam) || defs.indexOf(a) - defs.indexOf(b));
  return sorted.map((a, i) => {
    const f = fams[fam(a.fam)];
    const steps = stepsOf[defs.indexOf(a)], incremental = steps > 0;
    return {
      id: a.id, fam: a.fam, shape: f.shape, tier: defs.filter(x => x.fam === a.fam).indexOf(a) + 1,
      name: plain(a.name), desc: DESC[a.id] || plain(a.desc),
      incremental, steps: incremental ? steps : '', unit: UNIT[a.type] || 1,
      state: 'Revealed', points: POINTS[a.id] || BASE_POINTS, order: i + 1, icon: a.id + '.png',
    };
  });
}
const metadataCsv = list => list.map(r => [r.name, r.desc, r.incremental ? 'True' : 'False', r.steps, r.state, r.points, r.order].join(',')).join('\n') + '\n';
const iconsCsv = list => list.map(r => r.name + ',' + r.icon).join('\n') + '\n';

// ── PNG in and out (8 bit RGB and RGBA, no interlace) ────────────────────
const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
function crc32(buf) { let c = 0xffffffff; for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function readPng(file) {
  const b = fs.readFileSync(file), idat = [];
  let w = 0, h = 0, ch = 0;
  for (let p = 8; p < b.length;) {
    const len = b.readUInt32BE(p), type = b.toString('ascii', p + 4, p + 8), d = b.slice(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ch = d[9] === 6 ? 4 : d[9] === 2 ? 3 : 0; if (!ch || d[8] !== 8 || d[12]) throw new Error('unsupported PNG: ' + file); }
    if (type === 'IDAT') idat.push(d);
    p += 12 + len;
  }
  const raw = zlib.inflateSync(Buffer.concat(idat)), stride = w * ch, out = Buffer.alloc(stride * h);
  for (let y = 0; y < h; y++) {
    const filter = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x++) {
      const v = raw[y * (stride + 1) + 1 + x];
      const a = x >= ch ? out[y * stride + x - ch] : 0, up = y ? out[(y - 1) * stride + x] : 0, ul = y && x >= ch ? out[(y - 1) * stride + x - ch] : 0;
      let pred = 0;
      if (filter === 1) pred = a;
      else if (filter === 2) pred = up;
      else if (filter === 3) pred = (a + up) >> 1;
      else if (filter === 4) { const q = a + up - ul, pa = Math.abs(q - a), pb = Math.abs(q - up), pc = Math.abs(q - ul); pred = pa <= pb && pa <= pc ? a : pb <= pc ? up : ul; }
      out[y * stride + x] = (v + pred) & 255;
    }
  }
  return { w, h, ch, data: out };
}
function writePng(w, h, rgb) {
  const chunk = (type, data) => { const t = Buffer.concat([Buffer.from(type, 'ascii'), data]); const n = Buffer.alloc(4), c = Buffer.alloc(4); n.writeUInt32BE(data.length); c.writeUInt32BE(crc32(t)); return Buffer.concat([n, t, c]); };
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2;
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) rgb.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3);
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
// A zip with nothing packed (the PNGs are already small) and a fixed date, so the same list gives the same file.
function writeZip(files) {
  const parts = [], dir = [];
  let at = 0;
  for (const [name, data] of files) {
    const n = Buffer.from(name, 'utf8'), crc = crc32(data);
    const local = Buffer.alloc(30); local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x21, 12);
    local.writeUInt32LE(crc, 14); local.writeUInt32LE(data.length, 18); local.writeUInt32LE(data.length, 22); local.writeUInt16LE(n.length, 26);
    const cen = Buffer.alloc(46); cen.writeUInt32LE(0x02014b50, 0); cen.writeUInt16LE(20, 4); cen.writeUInt16LE(20, 6); cen.writeUInt16LE(0x21, 14);
    cen.writeUInt32LE(crc, 16); cen.writeUInt32LE(data.length, 20); cen.writeUInt32LE(data.length, 24); cen.writeUInt16LE(n.length, 28); cen.writeUInt32LE(at, 42);
    parts.push(local, n, data); dir.push(cen, n);
    at += 30 + n.length + data.length;
  }
  const d = Buffer.concat(dir), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(d.length, 12); end.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, d, end]);
}

// ── The icons: the popup's gold ring on dark stone, a symbol in pixel art, a pip for each tier ──
const COL = { '#': [201, 168, 76], o: [244, 220, 130], d: [120, 96, 40], r: [190, 60, 46], b: [96, 150, 220], w: [236, 230, 214], g: [110, 170, 90] };
// 16 by 16. '.' is empty.
const ART = {
  boot: ['', '....####', '....#oo#', '....#oo#', '....#oo#', '....#oo#', '....#oo###', '....#oooo####', '...##ooooooo##', '..#oooooooooo##', '..##############', '..dd..dd..dd..dd'],
  candle: ['.......o', '......oo', '......oro', '.....orro', '......rr', '.......d', '.....#wwww#', '.....wwwwww', '.....wwwwww', '.....wwwwww', '.....wwwwww', '.....wwwwww', '...############', '....d########d'],
  hourglass: ['..############', '...#........#', '...#oooooooo#', '....#oooooo#', '.....#oooo#', '......#oo#', '.......##', '......#..#', '.....#.oo.#', '....#..oo..#', '...#.oooooo.#', '...#oooooooo#', '..############'],
  bag: ['......####', '.....#....#', '.....#....#', '...##########', '..#oooooooooo#', '..#oooooooooo#', '..############', '..#ooo#oo#ooo#', '..#ooo####ooo#', '..#oooooooooo#', '..#oooooooooo#', '...##########'],
  swords: ['wo..........ow', 'oww........wwo', '.oww......wwo', '..oww....wwo', '...oww..wwo', '....owwwwo', '.....owwo', '....owwwwo', '..#owwo.owwo#', '...##o...o##', '..####...####', '.dd##.....##dd', 'dd..........dd'],
  rack: ['.#....#....#', 'ooo..ooo..ooo', '.w....w....w', '.w....w....w', '##############', '.w....w....w', '.w....w....w', '.w....w....w', '##############', '.d....d....d', '.d....d....d'],
  stars: ['.......o', '......ooo', '...ooooooooo', '.....ooooo', '....ooo.ooo', '...oo.....oo', '.', '..#.........#', '.###.......###', '..#....#....#', '......###', '.......#'],
  book: ['', '..####...####', '.#wwww#.#wwww#', '.#wdww#.#wwdw#', '.#wwww#.#wwww#', '.#wddw#.#wddw#', '.#wwww#.#wwww#', '.#wdww#.#wwdw#', '.#wwww###wwww#', '.##############', '..dddd...dddd'],
  skull: ['', '....wwwwww', '..wwwwwwwwww', '..wwwwwwwwww', '..w..wwww..w', '..w..wwww..w', '..wwww..wwww', '..wwwwwwwwww', '...wwwwwwww', '....w.ww.w', '....wwwwww'],
  arrowup: ['.......#', '......#o#', '.....#ooo#', '....#ooooo#', '...#ooooooo#', '..####ooo####', '.....#ooo#', '.....#ooo#', '.....#ooo#', '.....#ooo#', '.....#####', '', '...ddddddddd'],
  toolbox: ['', '.....######', '.....#....#', '.....#....#', '..############', '..#oooooooooo#', '..#oooooooooo#', '..############', '..#ooooooooo o#', '..#oooo##oooo#', '..#oooooooooo#', '..############'],
  wing: ['', '............ww', '.........wwww', '......wwwwwww', '...wwwwwwwwww', '.wwwwwwwwwww', '...wwwwwwwww', '.....wwwwwww', '...wwwwwwww', '......wwww##', '........####', '..........##'],
  eye: ['', '', '', '.....######', '...##wwwwww##', '..#wwwbbbbwww#', '.#wwwbb..bbwww#', '..#wwwbbbbwww#', '...##wwwwww##', '.....######'],
  heart: ['', '...rrr...rrr', '..rrrrr.rrrrr', '.rrwwrrrrrrrrr', '.rrwrrrrrrrrrr', '.rrrrrrrrrrrrr', '..rrrrrrrrrrr', '...rrrrrrrrr', '....rrrrrrr', '.....rrrrr', '......rrr', '.......r'],
  chain: ['', '..#####', '.#.....#', '.#.....#', '.#...#####', '.#..#..#..#', '..#####...#', '....#.....#', '....#..#####', '....#..#..#..#', '.....#####...#', '.......#.....#', '.......#.....#', '........#####'],
  target: ['.....rrrrrr', '...rr......rr', '..r..wwwwww..r', '.r..w......w..r', 'r..w..rrrr..w..r', 'r..w.rrrrrr.w..r', 'r..w.rroorr.w..r', 'r..w.rroorr.w..r', 'r..w.rrrrrr.w..r', 'r..w..rrrr..w..r', '.r..w......w..r', '..r..wwwwww..r', '...rr......rr', '.....rrrrrr'],
  hand: ['', '......ww', '...ww.ww.ww', '...ww.ww.ww', '...ww.ww.ww.ww', '...ww.ww.ww.ww', '...wwwwwwwwwww', 'ww.wwwwwwwwwww', 'wwwwwwwwwwwwww', '.wwwwwwwwwwwww', '..wwwwwwwwwwww', '...wwwwwwwwww', '....########'],
  magnet: ['', '....rrrrrrrr', '..rrrrrrrrrrrr', '..rrrr....rrrr', '..rrr......rrr', '..rrr......rrr', '..rrr......rrr', '..rrr......rrr', '..www......www', '..www......www', '', '.o....oo....o', '......oo'],
  lungs: ['.......ww', '.......ww', '.......ww', '....rr.ww.rr', '...rrrrwwrrrr', '..rrrrrwwrrrrr', '..rrrrr..rrrrr', '.rrrrrr..rrrrrr', '.rrrrr....rrrrr', '.rrrr......rrrr', '..rr........rr'],
  pack: ['.....#####', '....#.....#', '...#########', '..#ooooooooo#', '..#oo#####oo#', '..#oo#ooo#oo#', '..#oo#####oo#', '..#ooooooooo#', '.##ooooooooo##', '.d#ooooooooo#d', '...#########'],
  crown: ['', '.......o', '.o....ooo....o', 'ooo...o#o...ooo', '.#...##o##...#', '.##..#ooo#..##', '.###.#ooo#.###', '.##o##ooo##o##', '.#oooooooooooo', '.#orooobooorooo', '.##############', '.dddddddddddddd'],
  compass: ['.....######', '...##......##', '..#....ww....#', '.#.....rr.....#', '#.....rrrr.....#', '#.....rrrr.....#', '#.ww..rooo..ww.#', '#.....wwww.....#', '#.....wwww.....#', '.#....wwww....#', '..#....ww....#', '...##......##', '.....######'],
  grave: ['', '.....dddddd', '....d######d', '...d########d', '...###....###', '...##########', '...##......##', '...##########', '...##......##', '...##########', '...##########', '.gggggggggggggg', 'gggggggggggggggg'],
  vault: ['', '..############', '..#dddddddddd#', '..#d...##...d#', '..#d..#..#..d#', '..#d.#.oo.#.d#', '..#d.#.oo.#.d#', '..#d..#..#..d#', '..#d...##...d#', '..#dddddddddd#', '..############', '...##......##'],
  hood: ['', '......dddd', '....dddddddd', '...ddddddddddd', '..dddd....dddd', '..ddd......ddd', '..ddd.b..b.ddd', '..ddd......ddd', '..dddd....dddd', '.ddddddddddddd', '.dddddddddddddd', 'dddddddddddddddd'],
  bolt: ['.........oo', '........oo#', '.......oo#', '......oo#', '.....oo#', '....ooooooo', '...oooooooo#', '.......oo#', '......oo#', '.....oo#', '....oo#', '...oo#', '..o#'],
  shield: ['', '..bbbbbbbbbbbb', '..bwwwwbbbbbbb', '..bwwwwbbbbbbb', '..bwwwwbbbbbbb', '..bbbbbwwwwbbb', '..bbbbbwwwwbbb', '...bbbbwwwwbb', '...bbbbwwwwbb', '....bbbbbbbb', '.....bbbbbb', '.......bb'],
  sparkle: ['.......w', '.......w', '......www', '......www', '....wwwwwww', 'wwwwwwwwwwwwwww', '....wwwwwww', '......www', '......www', '.......w', '.......w..b', '..b........bbb', '.bbb.......b', '..b'],
  gem: ['', '', '....bbbbbbbb', '...bwwbbbbbbb', '..bwwbbbbbbbbb', '.bbbbbbbbbbbbbb', '..bbbbbbbbbbbb', '...bbbbbbbbbb', '....bbbbbbbb', '.....bbbbbb', '......bbbb', '.......bb'],
  sun: ['.......o', '..o....o....o', '...o...o...o', '....o.....o', '.......##', '.....##oo##', '.....#oooo#', 'oooo.#oooo#.oooo', '.....##oo##', '.......##', '....o.....o', '...o...o...o', '..o....o....o', '.......o'],
  coins: ['', '', '.........####', '........#oooo#', '........######', '...####.#oooo#', '..#oooo#######', '..######.#oooo#', '..#oooo#.######', '..######.#oooo#', '..#oooo#.######', '..######.#oooo#', '...####...####'],
  scroll: ['', '..############', '.#wwwwwwwwwwww#', '..#wwwwwwwwww#', '...#wddddddw#', '...#wwwwwwww#', '...#wddddddw#', '...#wwwwwwww#', '...#wddddwww#', '...#wwwwwwww#', '..#wwwwwwwwww#', '.#wwwwwwwwwwww#', '..############'],
  seal: ['.....rrrrr', '...rrrrrrrrr', '..rrr.....rrr', '..rr..ooo..rr', '.rrr.ooooo.rrr', '.rr..ooooo..rr', '.rrr.ooooo.rrr', '..rr..ooo..rr', '..rrr.....rrr', '...rrrrrrrrr', '....rrrrrrr', '....rr...rr', '...rr.....rr'],
  feather: ['............ww', '..........wwww', '........wwwwww', '......wwww#ww', '.....www#wwww', '....ww#wwwww', '...ww#wwwww', '...w#wwwww', '...#wwww', '..#ww', '.#', '#'],
  fog: ['', '', '....wwww', '..wwwwwwwwww', '', 'dddddddddddd', '', '....wwwwwwwwwwww', '', '..dddddddddddd', '', '.....wwwwwwww', '.......wwww'],
  peace: ['.....wwwwww', '...ww..ww..ww', '..w....ww....w', '.w.....ww.....w', '.w.....ww.....w', 'w......ww......w', 'w.....wwww.....w', 'w....w.ww.w....w', '.w..w..ww..w..w', '.w.w...ww...w.w', '..w....ww....w', '...ww..ww..ww', '.....wwwwww'],
  diamond: ['.......w', '......wow', '.....wooow', '....wooooow', '...wooooooow', '..wooooooooow', '.wooooooooooow', '..ooooooooooo', '...ooooooooo', '....ooooooo', '.....ooooo', '......ooo', '.......o'],
  paw: ['', '.....##...##', '....####.####', '....####.####', '.##..##...##..##', '####........####', '####..####..####', '.##..######..##', '....########', '...##########', '...##########', '....###..###'],
  stairs: ['', '.###', '.#o#', '.###o#', '.#ddd###', '.#dddd#o#', '.#ddddd###o#', '.#ddddddd###', '.#dddddddd#o#', '.#ddddddddd####', '.#ddddddddddd#', '.##############'],
  mask: ['', '.##........##', '.###......###', '..##########', '..#oooooooo#', '..#o..oo..o#', '..#o..oo..o#', '..#oooooooo#', '...#oo##oo#', '...#o####o#', '....#oooo#', '.....####'],
  flag: ['..w', '..#rrrrrrrr', '..#rrrrrrrrrrr', '..#rrrorrrrrrr', '..#rrooorrrrrr', '..#rrrorrrrrrr', '..#rrrrrrrrrrr', '..#......rrrrr', '..#', '..#', '..#', '..#', '.###', '#####'],
  trophy: ['', '...##########', '###oooooooooo###', '#.#oooooooooo#.#', '#.#oooooooooo#.#', '.###oooooooo###', '....#oooooo#', '.....#oooo#', '......#oo#', '......#oo#', '.....######', '....#oooooo#', '....########'],
  unlock: ['', '.........####', '........#....#', '........#....#', '........#....#', '.............#', '..##########', '..#oooooooo#', '..#ooo##ooo#', '..#oooo#ooo#', '..#oooo#ooo#', '..#oooooooo#', '..##########'],
  cage: ['.......##', '....########', '..############', '..#.#..##..#.#', '..#.#..##..#.#', '..#.#..##..#.#', '..#.#..##..#.#', '..#.#..##..#.#', '..#.#..##..#.#', '..#.#..##..#.#', '..############', '.dddddddddddddd'],
  cap: ['', '', '.......##', '.....##oo##', '...##oooooo##', '.##oooooooooo##', '...##oooooo##.#', '....###oo###..#', '....#######...#', '....#######...o', '.....#####...ooo', '.............o'],
  calendar: ['', '....w......w', '..##w######w##', '..#rwrrrrrrwr#', '..############', '..#wwwwwwwwww#', '..#w##w##w##w#', '..#wwwwwwwwww#', '..#w##w##wrrw#', '..#wwwwwwwrrw#', '..#w##wwwwwww#', '..############'],
};
const SPRITE = f => path.join('sprites', 'icons', f + '.png');
// What each family wears. A string names a drawing above; 'sprite:x' is the game's own art.
const FAMILY_ART = {
  runs: 'boot', deep: 'candle', survival: 'hourglass', armed: 'sprite:knife', collector: 'bag', arsenal: 'rack',
  stuns: 'stars', stun_classic: 'sprite:head_minotaur', stun_bruiser: 'sprite:head_bruiser', stun_scout: 'sprite:head_scout',
  stun_blind: 'sprite:head_blind', stun_tactician: 'sprite:head_tactician', bestiary: 'book',
  upgrade_first: 'arrowup', upgrade_set: 'toolbox', ascended: 'crown', trapRooms: 'compass', graveRobber: 'grave', vaults: 'vault',
  arms_master: 'swords', sapper: 'sprite:mine', piper: 'sprite:noisemaker', slayer: 'sprite:slayer', extinction: 'skull',
  shadow: 'hood', haste: 'bolt', ward: 'shield', blink: 'sparkle', aegis: 'gem', bless: 'sun', gold: 'coins', contracts: 'scroll',
  contract_set: 'seal', unscathed: 'feather', unseen: 'fog', pacifist: 'peace', flawless: 'diamond', hunt_catch: 'paw',
  hunt_depth: 'stairs', hunt_kinds: 'mask', vs_wins: 'flag', vs_mvp: 'trophy', vs_free: 'unlock', vs_cap: 'cage', daily: 'calendar',
  schooled: 'cap', // the three tutorials
};
// The families shown together: a drawing for each of their achievements.
const OWN_ART = {
  perk_swiftness_max: 'wing', perk_clarity_max: 'eye', perk_vitality_max: 'heart', perk_breaker_max: 'chain',
  perk_precision_max: 'target', perk_nimble_max: 'hand', perk_goldMagnet_max: 'magnet', perk_endurance_max: 'lungs',
  perk_quartermaster_max: 'pack',
  mastery_knife: 'sprite:knife', mastery_club: 'sprite:club', mastery_torch: 'sprite:torch', mastery_bow: 'sprite:bow', mastery_xbow: 'sprite:xbow',
};
const artOf = r => OWN_ART[r.id] || FAMILY_ART[r.fam];
const SIZE = 512;
function drawIcon(r) {
  const px = Buffer.alloc(SIZE * SIZE * 3);
  const put = (x, y, c) => { const i = (y * SIZE + x) * 3; px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; };
  const block = (x0, y0, w, h, c) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (x >= 0 && y >= 0 && x < SIZE && y < SIZE) put(x, y, c); };
  // dark stone blocks, the same on every icon
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const row = Math.floor(y / 64), sx = x + (row & 1) * 48, col = Math.floor(sx / 96);
    const v = ((row * 7 + col * 13) % 5) - 2, seam = y % 64 < 4 || sx % 96 < 4;
    const d = Math.hypot(x - 256, y - 256), glow = Math.max(0, 1 - d / 230) * 18;
    put(x, y, seam ? [10, 8, 5] : [22 + v * 2 + glow, 17 + v * 2 + glow * 0.8, 11 + v + glow * 0.4].map(Math.round));
    if (d >= 222 && d < 240) put(x, y, d < 226 || d >= 236 ? [110, 88, 36] : [201, 168, 76]);
  }
  const art = artOf(r);
  if (!art) throw new Error('no drawing for ' + r.id);
  if (art.startsWith('sprite:')) {
    const s = readPng(path.join(ROOT, SPRITE(art.slice(7)))), k = Math.floor(280 / s.w), o = Math.floor((SIZE - s.w * k) / 2);
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
      const i = (y * s.w + x) * s.ch;
      if (s.ch === 4 && s.data[i + 3] < 128) continue;
      block(o + x * k, o + y * k - 8, k, k, [s.data[i], s.data[i + 1], s.data[i + 2]]);
    }
  } else {
    const a = ART[art], wide = Math.max(...a.map(l => l.length)), k = 18;
    const ox = Math.floor((SIZE - wide * k) / 2), oy = Math.floor((SIZE - a.length * k) / 2) - 8;
    a.forEach((line, y) => [...line].forEach((ch, x) => { if (COL[ch]) block(ox + x * k, oy + y * k, k, k, COL[ch]); }));
  }
  // a mastery wears a star above its weapon, so it is not taken for the weapon's other icons
  if (r.fam === 'mastery') ART.stars.slice(0, 6).forEach((line, y) => [...line].forEach((ch, x) => { if (COL[ch]) block(214 + x * 6, 52 + y * 6, 6, 6, COL[ch]); }));
  if (r.shape === 'ladder') for (let i = 0; i < r.tier; i++) {
    const x = 256 - (r.tier * 30 - 8) / 2 + i * 30;
    block(Math.round(x) - 3, 415, 28, 28, [10, 8, 5]); block(Math.round(x), 418, 22, 22, [244, 220, 130]);
  }
  return px;
}
// All the icons on one sheet, to look over before the upload.
function sheet(list, icons) {
  const COLS = 12, CELL = 96, rowsN = Math.ceil(list.length / COLS), out = Buffer.alloc(COLS * CELL * rowsN * CELL * 3);
  icons.forEach((px, n) => {
    for (let y = 0; y < CELL - 4; y++) for (let x = 0; x < CELL - 4; x++) {
      const sx = Math.floor((x + 0.5) * SIZE / (CELL - 4)), sy = Math.floor((y + 0.5) * SIZE / (CELL - 4));
      const at = ((Math.floor(n / COLS) * CELL + y + 2) * COLS * CELL + (n % COLS) * CELL + x + 2) * 3;
      px.copy(out, at, (sy * SIZE + sx) * 3, (sy * SIZE + sx) * 3 + 3);
    }
  });
  return writePng(COLS * CELL, rowsN * CELL, out);
}
const table = list => '# Google Play achievements\n\nMade by `scripts/make-play-achievements.js`. Do not edit by hand. ' + list.length + ' achievements, ' +
  list.reduce((t, r) => t + r.points, 0) + ' points.\n\n| # | Name | Description | Steps | Points | Our id |\n| --- | --- | --- | --- | --- | --- |\n' +
  list.map(r => `| ${r.order} | ${r.name} | ${r.desc} | ${r.steps || 'standard'}${r.unit > 1 ? ' (of ' + r.unit + ')' : ''} | ${r.points} | \`${r.id}\` |`).join('\n') + '\n';

function build(out) {
  const list = rows(), icons = list.map(drawIcon);
  const files = [['AchievementsMetadata.csv', Buffer.from(metadataCsv(list))], ['AchievementsIconsMappings.csv', Buffer.from(iconsCsv(list))]]
    .concat(list.map((r, i) => [r.icon, writePng(SIZE, SIZE, icons[i])]));
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'play-achievements.zip'), writeZip(files));
  fs.writeFileSync(path.join(out, 'play-achievements.md'), table(list));
  fs.writeFileSync(path.join(out, 'play-achievements.png'), sheet(list, icons));
  return { list, files };
}
module.exports = { rows, metadataCsv, iconsCsv, table, drawIcon, artOf, build };
if (require.main === module) {
  const { list } = build(path.join(ROOT, 'store'));
  console.log(list.length + ' achievements, ' + list.reduce((t, r) => t + r.points, 0) + ' points, written to store/');
}
