'use strict';
// memory_tiles.test.js: Memory Tiles, the third puzzle room (docs/HORNFALL_MASTER.md (TRAP_ROOMS_DESIGN) section 22.3).
const { demoRoom, room, createGame } = require('./puzzle_util');
const { test, assert, assertEq } = require('./t');

// step off any pad, stand on pad i long enough to count (the dwell), then step off
const PRESS = i => `(function(){ const p=st.pads[${i}]; at(st.entry[0],st.entry[1]); tick(2); at(p.r,p.c); tick(30); at(st.entry[0],st.entry[1]); tick(2); })()`;
// let the tune finish
const LISTEN = 'for(let k=0;k<600&&st.play;k++) trapRoomsTick(16);';

test('memory: opens after 40 escapes, never on Tier I, a treasure room with one narrow door, and a fortress', () => {
  const g = createGame({ seed: 6000 });
  g.eval('tier=3; dailyMode=false;');
  assertEq(g.eval('totalRuns=39; trapKindsOpen().memory'), undefined, 'closed at 39');
  assert(g.eval('totalRuns=40; trapKindsOpen().memory') > 0, 'open at 40');
  assertEq(g.eval('tier=1; totalRuns=80; trapKindsOpen().memory'), undefined, 'not on tier 1');
  assertEq(g.eval('TRAP_KINDS.memory.fortress'), true);
  for (let seed = 6001; seed < 6012; seed++) {
    const t = room(demoRoom('memory', seed, 2 + (seed % 4)));
    assertEq(t.kind, 'memory'); assertEq(t.job, 'treasure'); assertEq(t.doors.length, 1);
    assertEq(t.doors[0].cells.length, 1, 'one tile wide');
    const H = t.r1 - t.r0 + 1, W = t.c1 - t.c0 + 1;
    assert((H === 5 && W === 7) || (H === 7 && W === 5), `5x7 or 7x5: ${H}x${W}`);
  }
});

test('memory: four pads on the odd lattice with floor all round, each its own sign; the tune is 4, 5 then 6 notes with no pad twice running', () => {
  for (let seed = 6020; seed < 6060; seed++) {
    const tr = 2 + (seed % 4), g = demoRoom('memory', seed, tr), t = room(g), st = t.st;
    assertEq(st.pads.length, 4);
    assertEq(new Set(st.pads.map(p => p.g)).size, 4, 'four different signs');
    assertEq(new Set(st.pads.map(p => p.r * 1000 + p.c)).size, 4, 'four different tiles');
    for (const p of st.pads) {
      assertEq(g.eval(`grid[${p.r}][${p.c}]===FLOOR`), true, 'a pad is floor you can walk on');
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) assertEq(g.eval(`grid[${p.r + dr}][${p.c + dc}]===FLOOR`), true, 'floor on every side');
      assert((p.r - t.r0) % 2 === 1 || (p.c - t.c0) % 2 === 1, 'on the lattice');
      assert(!(p.r === st.entry[0] && p.c === st.entry[1]), 'not on the plaque tile');
    }
    assertEq(st.seq.length, tr <= 2 ? 4 : tr === 3 ? 5 : 6, 'tune length on tier ' + tr);
    for (let i = 0; i < st.seq.length; i++) { assert(st.seq[i] >= 0 && st.seq[i] <= 3); if (i) assert(st.seq[i] !== st.seq[i - 1], 'never the same pad twice running'); }
    assertEq(st.prize.length, 5);
  }
});

test('memory: nothing plays before the door seals; then after a short wait each note lights its pad and rings at its pad\'s pitch, in order, and the meter waits', () => {
  const g = demoRoom('memory', 6070, 3);
  g.eval('hear(); at(st.entry[0],st.entry[1]); tick(100);');
  assertEq(g.eval('st.play'), null, 'the plaque tile alone starts nothing');
  assertEq(g.eval('_played.some(n=>n.startsWith("pad_note"))'), false);
  g.eval('walkIn();');
  assert(g.eval('!!st.play'), 'the tune is queued');
  assertEq(g.eval('_played.filter(n=>n.startsWith("pad_note")).length'), 0, 'after a short wait, not at once');
  g.eval(`globalThis._ticks=0; while(st.play&&_ticks<2000){ trapRoomsTick(16); _ticks++; }`);
  const notes = g.eval('_played.filter(n=>n.startsWith("pad_note"))');
  const want = g.eval('st.seq.map(i=>"pad_note@"+MEMORY_PITCH[i])');
  assertEq(notes.join(), want.join(), 'the tune, in order, at four different pitches');
  assertEq(g.eval('st.gas'), g.eval('st.gasMax'), 'the meter waited for the tune');
  assertEq(new Set(g.eval('MEMORY_PITCH')).size, 4);
  g.eval('tick(50);');
  assert(g.eval('st.gas') < g.eval('st.gasMax'), 'and now it runs');
});

test('memory: the pads light while their note plays', () => {
  const g = demoRoom('memory', 6080, 3);
  g.eval('walkIn();');
  let lit = 0;
  for (let k = 0; k < 400 && g.eval('!!st.play'); k++) { g.eval('trapRoomsTick(16)'); if (g.eval('st.pads.some(p=>p.lit>0)')) lit++; }
  assert(lit > 20, 'a pad was lit for a while: ' + lit);
});

test('memory: the right pads in the right order solve it, each pad counted only after you stand on it; the door opens and the gas stops', () => {
  for (let seed = 6090; seed < 6120; seed++) {
    const g = demoRoom('memory', seed, 2 + (seed % 4));
    g.eval('hear(); walkIn();' + LISTEN);
    const n = g.eval('st.seq.length');
    for (let k = 0; k < n; k++) {
      assertEq(g.eval('st.solved'), false);
      g.eval(PRESS(g.eval(`st.seq[${k}]`)));
      assertEq(g.eval('st.prog'), k + 1, 'note ' + k);
    }
    g.eval('tick(3);');
    assertEq(g.eval('st.solved'), true);
    assertEq(g.eval('t.cleared'), true);
    assertEq(g.eval('t.sealed'), false);
    assert(g.eval('_played.includes("puzzle_solved")'));
  }
});

test('memory: walking across a pad does not count; you have to stand on it', () => {
  const g = demoRoom('memory', 6130, 3);
  g.eval('walkIn();' + LISTEN);
  const first = g.eval('st.seq[0]');
  // a pass at normal speed is 240 ms in the tile
  g.eval(`(function(){ const p=st.pads[${first}]; at(p.r,p.c); tick(15); at(st.entry[0],st.entry[1]); tick(2); })()`);
  assertEq(g.eval('st.prog'), 0, 'a pass does nothing');
  g.eval(`(function(){ const p=st.pads[${first}]; at(p.r,p.c); tick(30); })()`);
  assertEq(g.eval('st.prog'), 1, 'standing counts');
  g.eval('tick(100);');
  assertEq(g.eval('st.prog'), 1, 'and standing on does not count twice');
});

test('memory: a wrong pad costs an eighth of the meter, plays the buzz, resets your place and plays the tune again', () => {
  const g = demoRoom('memory', 6140, 3);
  g.eval('hear(); walkIn();' + LISTEN + '_played.length=0;');
  g.eval(PRESS(g.eval('st.seq[0]')));
  assertEq(g.eval('st.prog'), 1);
  const gas0 = g.eval('st.gas');
  const wrong = g.eval('[0,1,2,3].find(i=>i!==st.seq[1])');
  g.eval(PRESS(wrong));
  assertEq(g.eval('st.prog'), 0);
  assert(g.eval('_played.includes("puzzle_wrong")'));
  assert(g.eval('!!st.play'), 'the tune plays again');
  assert(g.eval('st.gas') <= gas0 - 0.12 * g.eval('st.gasMax') + 1, 'an eighth of the meter (and a little more for the time that passed)');
  assertEq(g.eval('st.solved'), false);
  // while it plays, pads do nothing
  const gas1 = g.eval('st.gas');
  g.eval(`(function(){ const p=st.pads[${g.eval('st.seq[0]')}]; at(p.r,p.c); tick(30); })()`);
  assertEq(g.eval('st.prog'), 0, 'inert while the tune plays');
  assertEq(g.eval('st.gas'), gas1, 'and the meter waits');
});

test('memory: standing on a pad when the tune ends does not count until you step off and on', () => {
  const g = demoRoom('memory', 6150, 3);
  g.eval('walkIn();');
  const first = g.eval('st.seq[0]');
  g.eval(`(function(){ const p=st.pads[${first}]; at(p.r,p.c); })()` + ';' + LISTEN + 'tick(60);');
  assertEq(g.eval('st.prog'), 0, 'he stood there all along and nothing counted');
  g.eval(PRESS(first));
  assertEq(g.eval('st.prog'), 1, 'but stepping off and on does');
});

test('memory: the press replays the tune for a tenth of the meter and restarts your place; only while sealed in; swallowed while it plays', () => {
  const g = demoRoom('memory', 6160, 3);
  g.eval('at(st.entry[0],st.entry[1]);');
  assertEq(g.eval('trapInteract()'), false, 'before the door seals it is not used');
  g.eval('walkIn();' + LISTEN);
  g.eval(PRESS(g.eval('st.seq[0]')));
  assertEq(g.eval('st.prog'), 1);
  const gas0 = g.eval('st.gas');
  g.eval('at(st.entry[0]+0,st.entry[1]+0); hear();');
  g.eval('(function(){ const p=st.pads[0]; at(p.r+1>t.r1?p.r-1:p.r+1,p.c); })()');
  assertEq(g.eval('trapInteract()'), true);
  assertEq(g.eval('st.prog'), 0);
  assert(g.eval('!!st.play'));
  assert(Math.abs(g.eval('st.gas') - (gas0 - 0.1 * g.eval('st.gasMax'))) < 1, 'a tenth');
  const gas1 = g.eval('st.gas');
  assertEq(g.eval('trapInteract()'), true, 'swallowed while it plays');
  assertEq(g.eval('st.gas'), gas1, 'and free');
});

test('memory: a wrong pad on a nearly empty meter takes a hit point and the meter starts from half', () => {
  const g = demoRoom('memory', 6170, 3);
  g.eval('walkIn();' + LISTEN + 'P.hp=3; P.invincible=false; st.gas=st.gasMax*0.05;');
  g.eval(PRESS(g.eval('[0,1,2,3].find(i=>i!==st.seq[0])')));
  assertEq(g.eval('trapRooms[0].hurt'), 1);
  assertEq(g.eval('st.gas'), g.eval('st.gasMax') * 0.5);
});

test('memory: the meter running out takes a hit point as in every puzzle room, and a blink out resets the tune and the room', () => {
  const g = demoRoom('memory', 6180, 3);
  g.eval('walkIn();' + LISTEN + 'P.hp=3; P.invincible=false; tick(1); st.gas=10; tick(3);');
  assertEq(g.eval('trapRooms[0].hurt'), 1);
  assertEq(g.eval('st.gas') > g.eval('st.gasMax') * 0.4, true, 'refilled to about half');
  g.eval(PRESS(g.eval('st.seq[0]')));
  g.eval('at(1,1); tick(3);');
  assertEq(g.eval('t.sealed'), false);
  assertEq(g.eval('st.prog'), 0);
  assertEq(g.eval('st.play'), null);
});

test('memory: a half done tune survives a save', () => {
  const g = demoRoom('memory', 6190, 3);
  g.eval('walkIn();' + LISTEN);
  g.eval(PRESS(g.eval('st.seq[0]')) + ';' + PRESS(g.eval('st.seq[1]')));
  const before = g.eval('JSON.stringify(trapRoomsSave())');
  g.eval('trapRoomsLoad(JSON.parse(JSON.stringify(trapRoomsSave()))); globalThis.t=trapRooms[0]; globalThis.st=t.st;');
  assertEq(g.eval('JSON.stringify(trapRoomsSave())'), before);
  assertEq(g.eval('st.prog'), 2);
  assertEq(g.eval('t.sealed'), true);
  for (let k = 2; k < g.eval('st.seq.length'); k++) g.eval(PRESS(g.eval(`st.seq[${k}]`)));
  g.eval('tick(3);');
  assertEq(g.eval('st.solved'), true);
});

test('memory: draws every state without error; the panel is on the screen while he is in the room, the meter while sealed in', () => {
  const g = demoRoom('memory', 6200, 4);
  g.eval(`globalThis._hud=0; var _fr=fogCtx.strokeRect; fogCtx.strokeRect=function(){ _hud++; return _fr&&_fr.apply(this,arguments); };`);
  g.eval('at(st.entry[0],st.entry[1]); trapRoomsTick(16); drawAll();');
  assertEq(g.eval('_hud'), 1);
  g.eval('_hud=0; const o=t.doors[0].out; at(o[0],o[1]); trapRoomsTick(16); drawAll();');
  assertEq(g.eval('_hud'), 0);
  g.eval('walkIn(); _hud=0; for(let k=0;k<80;k++){ trapRoomsTick(16); drawAll(); }');
  assert(g.eval('_hud') >= 2);
  g.eval(LISTEN + 'const p=st.pads[st.seq[0]]; at(p.r,p.c); for(let k=0;k<10;k++){ trapRoomsTick(16); drawAll(); }');
  g.eval(PRESS(g.eval('st.seq[0]')));
  for (let k = 1; k < g.eval('st.seq.length'); k++) g.eval(PRESS(g.eval(`st.seq[${k}]`)));
  g.eval('tick(3); _hud=0; drawAll();');
  assertEq(g.eval('st.solved'), true);
  assertEq(g.eval('_hud'), 0, 'gone once solved');
});

test('memory: in 12 mazes of every tier the whole tune can be repeated with the real walk, and no wrong tune ever opens the door', () => {
  for (let tr = 2; tr <= 5; tr++) for (let seed = 6300; seed < 6312; seed++) {
    const g = demoRoom('memory', seed, tr);
    g.eval('walkIn();' + LISTEN);
    g.eval(PRESS(g.eval('[0,1,2,3].find(i=>i!==st.seq[0])')) + ';st.gas=st.gasMax;' + LISTEN);
    assertEq(g.eval('st.solved'), false);
    for (let k = 0; k < g.eval('st.seq.length'); k++) g.eval(PRESS(g.eval(`st.seq[${k}]`)));
    g.eval('tick(3);');
    assertEq(g.eval('st.solved'), true, `tier ${tr} seed ${seed}`);
  }
});
