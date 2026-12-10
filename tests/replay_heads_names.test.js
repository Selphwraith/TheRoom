'use strict';
// replay_heads_names.test.js: Minotaur head icons, the replay showing the Minotaurs, hotbar names.
const fs = require('fs');
const path = require('path');
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

const KINDS = ['classic', 'bruiser', 'scout', 'blind', 'tactician'];

test('heads: every kind has a head file, and headHTML points at it (unknown kinds fall back to the classic)', () => {
  const g = createGame({ seed: 1 });
  for (const k of KINDS) {
    const f = g.eval(`HEAD_FILES[${JSON.stringify(k)}]`);
    assert(fs.existsSync(path.join(__dirname, '..', f)), `${f} exists`);
    assert(g.eval(`headHTML(${JSON.stringify(k)},14)`).includes(f), `${k} uses ${f}`);
  }
  assert(g.eval(`headHTML('nonsense',14)`).includes('head_minotaur.png'));
  assert(g.eval(`headHTML('scout',14)`).includes('image-rendering:pixelated'), 'drawn crisp');
});

test('heads: the top bar roster shows one head per live Minotaur, not emoji', () => {
  const g = createGame({ seed: 2 });
  g.eval(`initGame(); enemies.length=0;
    enemies.push({alive:true,variant:'scout'},{alive:true,variant:'bruiser'},{alive:false,variant:'blind'}); updateRosterDisplay();`);
  const html = g.eval(`document.getElementById('sRun').innerHTML`);
  assertEq((html.match(/<img/g) || []).length, 2, 'two live, one dead');
  assert(html.includes('head_scout.png') && html.includes('head_bruiser.png') && !html.includes('head_blind.png'));
  assert(!/[\u{1F300}-\u{1FAFF}]/u.test(html.replace(/alt="[^"]*"/g, '')), 'no emoji left in the roster');
});

test('hotbar names: a short name stays full size, a long one shrinks but never below the floor, NOISEMAKER is shortened', () => {
  const g = createGame({ seed: 3 });
  const w = t => `({type:'${t}',def:WEAPONS['${t}']})`;
  assertEq(g.eval(`hotbarName(${w('knife')})`), 'KNIFE');
  assertEq(g.eval(`hotbarName(${w('noisemaker')})`), 'NOISE');
  assertEq(g.eval(`hotbarName(${w('stunxbow')})`), 'STUN XBOW');
  assertEq(g.eval(`hotbarNameScale(${w('knife')})`), '1.00');
  const sc = parseFloat(g.eval(`hotbarNameScale(${w('stunxbow')})`));
  assert(sc < 1 && sc >= 0.55, `long names shrink a little (${sc})`);
});

test('hotbar names: the hotbar slot carries a sized name, the backpack slot keeps the full name', () => {
  const g = createGame({ seed: 4 });
  const bar = g.eval(`makeSlotEl({type:'noisemaker',def:WEAPONS.noisemaker},1,false,true).innerHTML`);
  assert(bar.includes('--lf:') && bar.includes('>NOISE<'), 'hotbar: shortened and sized');
  const bag = g.eval(`makeSlotEl({type:'noisemaker',def:WEAPONS.noisemaker},'',false).innerHTML`);
  assert(bag.includes('>NOISEMAKER<'), 'backpack: full name');
  assert(parseFloat(bag.match(/--lf:([0-9.]+)/)[1]) < 1, 'a little smaller so it fits the slot');
  const html = fs.readFileSync(path.join(__dirname, '..', 'labyrinth.html'), 'utf8');
  assert(!/#weaponHUD \.wslot \.wlabel\{display:none/.test(html), 'the names are no longer hidden on touch');
});

test('replay: Minotaur positions are sampled about every 150ms, only when they move', () => {
  const g = createGame({ seed: 5 });
  g.eval(`initGame(); phase='PLAY'; hunterMode=false; enemies.length=0;
    globalThis.E1={alive:true,variant:'bruiser',rx:tx(5),ry:ty(7)}; enemies.push(E1); _runStartTs=performance.now(); replayResetFoes();`);
  g.eval(`_foeSampleAt=-1e9; replayTrackFoes();`);
  assertEq(g.eval('_runFoes.length'), 1);
  assertEq(g.eval('_runFoes[0].v'), 'bruiser');
  assertEq(JSON.stringify(g.eval('_runFoes[0].p.map(q=>[q[1],q[2]])')), '[[7,5]]', 'centre of the body in tile units');
  g.eval(`_foeSampleAt=-1e9; replayTrackFoes();`);
  assertEq(g.eval('_runFoes[0].p.length'), 1, 'standing still adds nothing');
  g.eval(`E1.rx=tx(6.5); _foeSampleAt=-1e9; replayTrackFoes();`);
  assertEq(g.eval('_runFoes[0].p.length'), 2, 'moving adds a point');
  g.eval(`E1.rx=tx(8); replayTrackFoes();`); // inside the 150ms gap (the clock has not moved)
  assertEq(g.eval('_runFoes[0].p.length'), 2, 'too soon');
  g.eval(`E1.alive=false; E1.rx=tx(9); _foeSampleAt=-1e9; replayTrackFoes();`);
  assertEq(g.eval('_runFoes[0].p.length'), 2, 'a dead one is not recorded');
});

test('replay: caps keep storage small (points per Minotaur, number of Minotaurs)', () => {
  const g = createGame({ seed: 6 });
  g.eval(`initGame(); phase='PLAY'; hunterMode=false; enemies.length=0; replayResetFoes();
    for(let i=0;i<12;i++) enemies.push({alive:true,variant:'classic',rx:tx(i),ry:ty(3)});
    _foeSampleAt=-1e9; replayTrackFoes();`);
  assertEq(g.eval('_runFoes.length'), g.eval('REPLAY_FOES_MAX'));
  g.eval(`const f=_runFoes[0]; for(let i=0;i<REPLAY_FOE_CAP+50;i++){ enemies[0].rx=tx(i%40+1+i*0.01); _foeSampleAt=-1e9; replayTrackFoes(); }`);
  assert(g.eval('_runFoes[0].p.length') <= g.eval('REPLAY_FOE_CAP'));
});

test('replay: no recording in hunter mode, and a new run starts with no Minotaur routes', () => {
  const g = createGame({ seed: 7 });
  g.eval(`initGame(); phase='PLAY'; enemies.length=0; enemies.push({alive:true,variant:'classic',rx:tx(2),ry:ty(2)}); replayResetFoes();
    hunterMode=true; _foeSampleAt=-1e9; replayTrackFoes();`);
  assertEq(g.eval('_runFoes.length'), 0);
  g.eval(`hunterMode=false; _foeSampleAt=-1e9; replayTrackFoes();`);
  assertEq(g.eval('_runFoes.length'), 1);
  g.eval(`initGame();`);
  assertEq(g.eval('_runFoes.length'), 0, 'initGame clears the old routes');
});

test('replay: draws a saved replay with Minotaurs, an old one without, and no pace ghost text', () => {
  const g = createGame({ seed: 8 });
  const grid = Array.from({ length: 5 }, () => '00000').join('|');
  const base = { grid, cols: 5, rows: 5, exit: [4, 4], path: [[0, 0, 0], [1000, 0, 1], [2000, 0, 2]], durMs: 2000, timeSec: 2, bestSec: 1 };
  g.eval(`document.getElementById('replayCv'); _replayBlob=${JSON.stringify({ ...base, foes: [{ v: 'scout', p: [[0, 4, 0], [1500, 4, 3]] }] })};
    _replayT0=performance.now()-800; drawReplayFrame();`);
  assertEq(g.eval(`document.getElementById('replaySplit').textContent`), '⏱ 0s / 2s');
  g.eval(`_replayBlob=${JSON.stringify(base)}; drawReplayFrame();`);
  const t = g.eval(`document.getElementById('replaySplit').textContent`);
  assert(t.includes('no Minotaur route saved'), 'an old replay still plays');
  assert(!t.includes('best') && !t.includes('👻'), 'no ghost split');
});
