'use strict';
// rune_wheels.test.js: Rune Wheels, the fourth puzzle room (docs/HORNFALL_MASTER.md (TRAP_ROOMS_DESIGN) section 22.4).
const { demoRoom, room, createGame } = require('./puzzle_util');
const { test, assert, assertEq } = require('./t');

// the real button on wheel i, and let the turn finish
const TURN = i => `(function(){ const d=st.discs[${i}]; at(d.sr,d.sc); playerInteract(); tick(25); })()`;
// the fewest turns, found by search over every state (4 to the power of the wheel count), as a list of wheel numbers
function search(st) {
  const n = st.discs.length, key = a => a.join(''), apply = (a, i) => { const r = a.slice(); for (let j = i - 1; j <= i + 1; j++) if (j >= 0 && j < n) r[j] = (r[j] + 1) % 4; return r; };
  const start = st.discs.map(d => d.g), goal = key(st.target), seen = new Map([[key(start), null]]); let q = [start];
  while (q.length) {
    const nq = [];
    for (const a of q) { if (key(a) === goal) { const path = []; let k = key(a); while (seen.get(k)) { path.unshift(seen.get(k).i); k = seen.get(k).from; } return path; }
      for (let i = 0; i < n; i++) { const b = apply(a, i), k = key(b); if (!seen.has(k)) { seen.set(k, { i, from: key(a) }); nq.push(b); } } }
    q = nq;
  }
  return null;
}

test('runes: opens after 44 escapes, never on Tier I, a treasure room with one narrow door, and a fortress', () => {
  const g = createGame({ seed: 7000 });
  g.eval('tier=3; dailyMode=false;');
  assertEq(g.eval('totalRuns=43; trapKindsOpen().runes'), undefined, 'closed at 43');
  assert(g.eval('totalRuns=44; trapKindsOpen().runes') > 0, 'open at 44');
  assertEq(g.eval('tier=1; totalRuns=80; trapKindsOpen().runes'), undefined, 'not on tier 1');
  assertEq(g.eval('TRAP_KINDS.runes.fortress'), true);
  for (let seed = 7001; seed < 7012; seed++) {
    const t = room(demoRoom('runes', seed, 2 + (seed % 4)));
    assertEq(t.kind, 'runes'); assertEq(t.job, 'treasure'); assertEq(t.doors.length, 1);
    assertEq(t.doors[0].cells.length, 1, 'one tile wide');
    const H = t.r1 - t.r0 + 1, W = t.c1 - t.c0 + 1;
    assert((H === 5 && W === 7) || (H === 7 && W === 5), `5x7 or 7x5: ${H}x${W}`);
  }
});

test('runes: three wheels (four from Tier IV where the far wall is seven wide), each in the far wall two tiles from the next, with free floor in front', () => {
  let four = 0;
  for (let seed = 7020; seed < 7080; seed++) {
    const tr = 2 + (seed % 4), g = demoRoom('runes', seed, tr), t = room(g), st = t.st;
    const side = t.doors[0].side, horiz = side === 'w' || side === 'e', M = horiz ? t.r1 - t.r0 + 1 : t.c1 - t.c0 + 1;
    const want = tr >= 4 && M === 7 ? 4 : 3;
    assertEq(st.discs.length, want, `tier ${tr}, wall ${M}`);
    if (want === 4) four++;
    assertEq(st.target.length, want);
    for (let i = 0; i < st.discs.length; i++) {
      const d = st.discs[i];
      assertEq(g.eval(`grid[${d.wr}][${d.wc}]===WALL`), true, 'a wheel is in a wall');
      assertEq(g.eval(`grid[${d.sr}][${d.sc}]===FLOOR&&trapInside(t,${d.sr},${d.sc})`), true, 'floor in front');
      if (i) { const p = st.discs[i - 1]; assertEq(Math.abs(d.wr - p.wr) + Math.abs(d.wc - p.wc), 2, 'two apart: a chain cell between'); }
      assert(d.g >= 0 && d.g <= 3);
    }
    assertEq(st.prize.length, 5);
  }
  assert(four > 3, 'four wheel rooms came up: ' + four);
});

test('runes: it starts scrambled by exactly the number of turns it takes (3 to 5 on Tier II, 4 to 7 on III, more with four wheels), found by search', () => {
  for (let seed = 7090; seed < 7150; seed++) {
    const tr = 2 + (seed % 4), g = demoRoom('runes', seed, tr), st = room(g).st, n = st.discs.length;
    assertEq(g.eval('runeSolved(st)'), false, 'never starts solved');
    const best = search(st);
    assertEq(best.length, st.need, 'the least number of turns is the one recorded');
    if (n === 3) { assert(st.need >= 3 && st.need <= (tr <= 2 ? 5 : 7), `need ${st.need} on tier ${tr}`); }
    else assert(st.need >= 5 && st.need <= 9);
  }
});

test('runes: a press turns the wheel and its neighbours one rune on; the end wheels have one neighbour; a press while turning does nothing; none in front, no use', () => {
  const g = demoRoom('runes', 7160, 3);
  g.eval('hear(); walkIn();');
  const n = g.eval('st.discs.length');
  const g0 = g.eval('st.discs.map(d=>d.g)');
  g.eval('(function(){ const d=st.discs[1]; at(d.sr,d.sc); playerInteract(); })()');
  const g1 = g.eval('st.discs.map(d=>d.g)');
  for (let i = 0; i < n; i++) assertEq(g1[i], i <= 2 ? (g0[i] + 1) % 4 : g0[i], 'wheel ' + i + ' after pressing the second');
  assertEq(g.eval('st.discs[1].turn'), 260);
  assert(g.eval('_played.includes("rune_turn")'));
  g.eval('playerInteract();');
  assertEq(g.eval('st.discs.map(d=>d.g).join()'), g1.join(), 'swallowed while turning');
  g.eval('tick(25);');
  g.eval('(function(){ const d=st.discs[0]; at(d.sr,d.sc); playerInteract(); })()');
  const g2 = g.eval('st.discs.map(d=>d.g)');
  assertEq(g2[0], (g1[0] + 1) % 4); assertEq(g2[1], (g1[1] + 1) % 4); assertEq(g2[2], g1[2], 'the first wheel turns only itself and the second');
  g.eval('tick(25); at(st.entry[0],st.entry[1]);');
  assertEq(g.eval('trapInteract()'), false, 'on the plaque tile there is no wheel');
  // four presses on one wheel bring everything round
  g.eval(TURN(0) + ';' + TURN(0) + ';' + TURN(0) + ';' + TURN(0));
  assertEq(g.eval('st.discs.map(d=>d.g).join()'), g2.join());
});

test('runes: the shortest turns found by search, made with the real button, open the door, stop the gas and clear the room', () => {
  for (let seed = 7170; seed < 7210; seed++) {
    const g = demoRoom('runes', seed, 2 + (seed % 4));
    g.eval('hear(); walkIn();');
    const st = room(g).st, path = search(st);
    for (const i of path) { assertEq(g.eval('st.solved'), false); g.eval(TURN(i)); }
    g.eval('tick(3);');
    assertEq(g.eval('st.solved'), true, 'seed ' + seed);
    assertEq(g.eval('st.turns'), path.length);
    assertEq(g.eval('t.cleared'), true); assertEq(g.eval('t.sealed'), false);
    assert(g.eval('_played.includes("puzzle_solved")&&_played.includes("door_open")'));
    const gas = g.eval('st.gas'); g.eval('tick(100)');
    assertEq(g.eval('st.gas'), gas, 'the meter stopped');
  }
});

test('runes: turning wheels about without finishing never opens the door; the wheels showing the goal with a turn still going do not count until it rests', () => {
  const g = demoRoom('runes', 7220, 3);
  g.eval('walkIn();');
  for (let k = 0; k < 6; k++) g.eval(TURN(k % 2 ? 2 : 0));
  assertEq(g.eval('st.solved'), g.eval('runeSolved(st)'));
  const st = room(g).st, path = search(st);
  for (const i of path.slice(0, -1)) g.eval(TURN(i));
  g.eval(`(function(){ const d=st.discs[${path[path.length - 1]}]; at(d.sr,d.sc); playerInteract(); tick(3); })()`);
  assertEq(g.eval('st.solved'), false, 'the last turn has not come to rest');
  g.eval('tick(25);');
  assertEq(g.eval('st.solved'), true);
});

test('runes: the meter, the wait and the hit are the shell\'s: it runs, it takes a hit point at the end and starts again from half, and a blink out resets', () => {
  const g = demoRoom('runes', 7230, 3);
  g.eval('walkIn(); P.hp=3; P.invincible=false;');
  assert(g.eval('st.gas') <= g.eval('st.gasMax'));
  g.eval('st.gas=10; tick(3);');
  assertEq(g.eval('trapRooms[0].hurt'), 1);
  assertEq(g.eval('st.gas') > g.eval('st.gasMax') * 0.4, true);
  g.eval('at(1,1); tick(3);');
  assertEq(g.eval('t.sealed'), false);
});

test('runes: a half done puzzle survives a save', () => {
  const g = demoRoom('runes', 7240, 3);
  g.eval('walkIn();' + TURN(1));
  const before = g.eval('JSON.stringify(trapRoomsSave())');
  g.eval('trapRoomsLoad(JSON.parse(JSON.stringify(trapRoomsSave()))); globalThis.t=trapRooms[0]; globalThis.st=t.st;');
  assertEq(g.eval('JSON.stringify(trapRoomsSave())'), before);
  assertEq(g.eval('t.sealed'), true);
  const path = search(room(g).st);
  for (const i of path) g.eval(TURN(i));
  g.eval('tick(3);');
  assertEq(g.eval('st.solved'), true);
});

test('runes: draws every state without error; the runes are on the screen while he is in the room and the meter while sealed in', () => {
  const g = demoRoom('runes', 7250, 4);
  g.eval(`globalThis._hud=0; var _fr=fogCtx.strokeRect; fogCtx.strokeRect=function(){ _hud++; return _fr&&_fr.apply(this,arguments); };`);
  g.eval('at(st.entry[0],st.entry[1]); trapRoomsTick(16); drawAll();');
  assertEq(g.eval('_hud'), 1);
  g.eval('_hud=0; const o=t.doors[0].out; at(o[0],o[1]); trapRoomsTick(16); drawAll();');
  assertEq(g.eval('_hud'), 0);
  g.eval('walkIn(); _hud=0; drawAll();');
  assertEq(g.eval('_hud'), 2);
  g.eval('(function(){ const d=st.discs[0]; at(d.sr,d.sc); playerInteract(); for(let k=0;k<20;k++){ trapRoomsTick(16); drawAll(); } })()');
  const path = search(room(g).st);
  for (const i of path) g.eval(TURN(i));
  g.eval('tick(3); _hud=0; drawAll();');
  assertEq(g.eval('st.solved'), true);
  assertEq(g.eval('_hud'), 0, 'gone once solved');
});

test('runes: in 12 mazes of every tier the search finds a way and the real button follows it', () => {
  for (let tr = 2; tr <= 5; tr++) for (let seed = 7300; seed < 7312; seed++) {
    const g = demoRoom('runes', seed, tr);
    g.eval('walkIn();');
    const path = search(room(g).st);
    assert(path && path.length >= 3, 'a real puzzle: ' + (path && path.length));
    for (const i of path) g.eval(TURN(i));
    g.eval('tick(3);');
    assertEq(g.eval('st.solved'), true, `tier ${tr} seed ${seed}`);
  }
});
