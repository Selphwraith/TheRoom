'use strict';
// colourblind.test.js: SETTINGS, GAME, COLOURS. Every colour that means something is named in COLOURS, and each mode
// has its own value for it. The values are held to a number, not picked by eye: each pair in COLOUR_MUST_DIFFER goes
// through the three sight simulations (tests/cvd.js) and must come out at least MIN_APART apart in the mode made for
// that sight. NORMAL must not change a single shade. Chapter COLOURBLIND_DESIGN.
const fs = require('fs');
const path = require('path');
const { createGame, makeStorage } = require('./env');
const { test, assert, assertEq } = require('./t');
const { dist } = require('./cvd');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'labyrinth.html'), 'utf8');
const MIN_APART = 25; // CIE Lab distance. About 2 is the least an eye can see; 25 is plain at a glance.
const game = (settings) => createGame({ seed: 5, storage: makeStorage(settings ? [['labyrinth_settings', JSON.stringify(settings)]] : []) });
const table = (g) => ({ C: JSON.parse(g.eval('JSON.stringify(COLOURS)')), F: JSON.parse(g.eval('JSON.stringify(COLOUR_FIXED)')), P: JSON.parse(g.eval('JSON.stringify(COLOUR_MUST_DIFFER)')) });
const pick = (t, name, mode) => (t.C[name] ? t.C[name][mode] : t.F[name]);
const worst = (t, mode, sights) => { let w = { d: 1e9 };
  for (const [a, b] of t.P) for (const s of sights) { const d = dist(pick(t, a, mode), pick(t, b, mode), s); if (d < w.d) w = { d, a, b, s }; }
  return w; };

test('colours: every name has a value for each of the three modes, and every pair names something real', () => {
  const t = table(game());
  for (const n in t.C) for (const m of ['n', 'rg', 'by']) { const v = t.C[n][m]; assert(Array.isArray(v) && v.length === 3 && v.every(x => x >= 0 && x <= 255 && x === Math.round(x)), n + ' ' + m); }
  for (const [a, b] of t.P) assert(pick(t, a, 'n') && pick(t, b, 'n'), 'pair ' + a + ' and ' + b);
});

test('colours: RED-GREEN SAFE keeps every pair apart for both red-green kinds of sight, and for full sight', () => {
  const t = table(game()); const bad = [];
  for (const [a, b] of t.P) for (const s of ['normal', 'protan', 'deutan']) { const d = dist(pick(t, a, 'rg'), pick(t, b, 'rg'), s); if (d < MIN_APART) bad.push(a + ' and ' + b + ' under ' + s + ': ' + d.toFixed(1)); }
  assertEq(bad.join('; '), '');
});

test('colours: BLUE-YELLOW SAFE keeps every pair apart for blue-yellow sight, and for full sight', () => {
  const t = table(game()); const bad = [];
  for (const [a, b] of t.P) for (const s of ['normal', 'tritan']) { const d = dist(pick(t, a, 'by'), pick(t, b, 'by'), s); if (d < MIN_APART) bad.push(a + ' and ' + b + ' under ' + s + ': ' + d.toFixed(1)); }
  assertEq(bad.join('; '), '');
});

test('colours: the modes are needed (NORMAL loses pairs to red-green sight) and they are better than NORMAL where it counts', () => {
  const t = table(game());
  const n = worst(t, 'n', ['protan', 'deutan']), rg = worst(t, 'rg', ['protan', 'deutan']);
  assert(n.d < MIN_APART, 'NORMAL was expected to fail for red-green sight; worst ' + n.d.toFixed(1));
  assert(rg.d > n.d + 10, 'red-green safe worst ' + rg.d.toFixed(1) + ' against normal worst ' + n.d.toFixed(1));
  assert(worst(t, 'by', ['tritan']).d >= worst(t, 'n', ['tritan']).d, 'blue-yellow safe is no worse than normal for that sight');
});

test('colours: NORMAL hands every shade back untouched, so nothing looks different until the setting is changed', () => {
  const g = game();
  assertEq(g.eval('colMode()'), 'n');
  assertEq(g.eval("cbc('danger',255,80,80,0.5)"), 'rgba(255,80,80,0.5)');
  assertEq(g.eval("cbc('safe',128,232,96)"), 'rgb(128,232,96)');
  assertEq(g.eval("cbCol('health')"), 'rgb(204,40,40)');
  assertEq(g.eval("kindGlow(VARIANTS.scout)"), 'rgba(20,80,160,0.22)');
  assertEq(g.eval("JSON.stringify(CSS_COLS.map(v=>colShade(v[1],v[2],v[3],v[4],'n').join()))"), g.eval("JSON.stringify(CSS_COLS.map(v=>[v[2],v[3],v[4]].join()))"));
  for (const m of SRC.matchAll(/--c-[a-z-]+:(\d+),(\d+),(\d+)/g)) void m; // the style sheet's starting values are checked next
  for (const v of JSON.parse(g.eval('JSON.stringify(CSS_COLS)'))) assert(SRC.includes(v[0] + ':' + v[2] + ',' + v[3] + ',' + v[4] + ';'), 'style sheet starts ' + v[0] + ' at its NORMAL value');
});

test('colours: a shade keeps its place between dark and light when the mode changes its hue', () => {
  const g = game();
  assertEq(g.eval("colShade('danger',220,60,60,'rg').join()"), g.eval("COLOURS.danger.rg.join()")); // the name's own colour lands on the mode's colour
  assertEq(g.eval("colShade('danger',0,0,0,'rg').join()"), '0,0,0');
  assertEq(g.eval("colShade('danger',255,255,255,'rg').join()"), '255,255,255');
  const lum = (s) => { const [r, gg, b] = s.split(',').map(Number); return 0.2126 * r + 0.7152 * gg + 0.0722 * b; };
  const dark = lum(g.eval("colShade('danger',180,20,20,'rg').join()")), mid = lum(g.eval("colShade('danger',220,60,60,'rg').join()")), light = lum(g.eval("colShade('danger',255,154,154,'rg').join()"));
  assert(dark < mid && mid < light, 'dark ' + dark + ', mid ' + mid + ', light ' + light);
  assertEq(g.eval("colShade('stamRun',240,208,96,'rg').join()"), '240,208,96'); // a name the mode leaves alone is left alone
});

test('colours: the setting cycles NORMAL, RED-GREEN SAFE, BLUE-YELLOW SAFE, is kept on the device, and changes what is drawn', () => {
  const st = makeStorage([]); const g = createGame({ seed: 5, storage: st });
  g.eval('coloursCycle()'); assertEq(g.eval('colMode()'), 'rg');
  assertEq(JSON.parse(st.getItem('labyrinth_settings')).colours, 'rg');
  assert(g.eval("cbc('safe',100,255,80,1)") !== 'rgba(100,255,80,1)', 'the exit glow changes');
  assertEq(g.eval("cbCol('health')"), 'rgb(245,245,245)');
  assert(/COLOURS: RED-GREEN SAFE/.test(g.eval("document.getElementById('setColours').textContent")), 'button says the mode');
  g.eval('coloursCycle()'); assertEq(g.eval('colMode()'), 'by');
  g.eval('coloursCycle()'); assertEq(g.eval('colMode()'), 'n');
  assertEq(g.eval("cbc('safe',100,255,80,1)"), 'rgba(100,255,80,1)');
  const g2 = game({ colours: 'rg' }); assertEq(g2.eval('colMode()'), 'rg');
  const g3 = game({ colours: 'purple' }); assertEq(g3.eval('colMode()'), 'n'); // a value it does not know is NORMAL
});

test('colours: the Tactician still passes for a Classic in every mode (same glow), and the other kinds differ', () => {
  for (const m of ['n', 'rg', 'by']) { const g = game(m === 'n' ? null : { colours: m });
    assertEq(g.eval('kindGlow(VARIANTS.tactician)'), g.eval('kindGlow(VARIANTS.classic)'));
    const set = new Set(['classic', 'bruiser', 'scout', 'blind'].map(k => g.eval('kindGlow(VARIANTS.' + k + ')'))); assertEq(set.size, 4); }
});

test('colours: the meaning colours are no longer written by hand where they are drawn', () => {
  for (const old of ["'rgba(100,255,80,", "rgba(80,255,60,", "'#9fe0a0'", "'#aaff60'", "'#ff6020'", "background:var(--red)", "'#70c8a0'):", "rgba(235,45,60,", "'#80e860'", "'#e06050'"])
    assert(!SRC.includes(old), 'still written by hand: ' + old);
  assert(/id="setColours"/.test(SRC) && /on\('setColours',coloursCycle\)/.test(SRC), 'the button is on the GAME tab and wired');
});

// ── Part 2: shape as well as colour ──
test('shapes: a kind badge shows only in a colourblind mode, each kind has its own, and the Tactician has none', () => {
  const g = game();
  for (const k of ['classic', 'bruiser', 'scout', 'blind', 'tactician']) assertEq(g.eval('kindBadgeFor(VARIANTS.' + k + ')'), null); // NORMAL: the Minotaurs stay unlabelled
  for (const m of ['rg', 'by']) { const h = game({ colours: m });
    const got = ['classic', 'bruiser', 'scout', 'blind'].map(k => h.eval('kindBadgeFor(VARIANTS.' + k + ')'));
    assertEq(got.join(), 'horns,fist,arrow,ear'); assertEq(new Set(got).size, 4);
    assertEq(h.eval('kindBadgeFor(VARIANTS.tactician)'), null); // it is meant to pass for a Classic
    assertEq(h.eval('kindBadgeFor(null)'), null); }
  for (const s of ['horns', 'fist', 'arrow', 'ear']) assert(SRC.includes("shape==='" + s + "'"), 'kindBadge draws ' + s);
  assert(/kindBadge\(bs,/.test(SRC), 'drawn where the Minotaur is drawn');
});

test('shapes: the exit has a doorway, a mine has a cross or a ring, and health is hearts, for everyone', () => {
  const g = game();
  assertEq(g.eval('typeof doorMark+typeof mineMark+typeof kindBadge'), 'functionfunctionfunction');
  g.eval("doorMark(10,10,'#fff'); mineMark(10,10,true,'#fff'); mineMark(10,10,false,'#fff'); for(const s of ['horns','fist','arrow','ear']) kindBadge(s,10,10,6,'#fff');"); // none of them throws
  const exit = SRC.slice(SRC.indexOf('function drawExit(){'), SRC.indexOf('function drawItems(){'));
  assert(/if\(revealed\)\{\s*doorMark\(/.test(exit), 'the doorway is drawn whenever the exit is in sight, sealed or not, in every colour mode');
  assert(!/colMode\(\)/.test(exit), 'not only in a colourblind mode');
  const traps = SRC.slice(SRC.indexOf('function drawTraps(){'), SRC.indexOf('// ── Explosions'));
  assert(/mineMark\(x,y,owned,/.test(traps), 'a cross on a Minotaur\'s mine, a ring on a player\'s');
  assert(/\.hpip\{[^}]*mask:url\(/.test(SRC) && /\.hpip\.empty\{[^}]*mask-image:url\(/.test(SRC) && /\.hpip\.half\{[^}]*mask-image:url\(/.test(SRC), 'full, hollow and half hearts');
  assert(/\.hpip\{[^}]*background:rgb\(var\(--c-hp\)\)/.test(SRC), 'the heart still takes the colour mode\'s health colour');
  assert(/d\.className='hpip';/.test(SRC) && /d\.className='hpip half';/.test(SRC) && /d\.className='hpip empty';/.test(SRC), 'the three states are still the three classes');
});
