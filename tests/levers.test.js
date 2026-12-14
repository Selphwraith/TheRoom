'use strict';
// levers.test.js: the Lever Room, the second puzzle room (docs/HORNFALL_MASTER.md (TRAP_ROOMS_DESIGN) section 22.2), and the shared puzzle shell.
const { demoRoom, room, createGame } = require('./puzzle_util');
const { test, assert, assertEq } = require('./t');

test('levers: opens after 36 escapes, never on Tier I, a treasure room with one narrow door, and a fortress', () => {
  const g = createGame({ seed: 5000 });
  g.eval('tier=3; dailyMode=false;');
  assertEq(g.eval('totalRuns=35; trapKindsOpen().levers'), undefined, 'closed at 35');
  assert(g.eval('totalRuns=36; trapKindsOpen().levers') > 0, 'open at 36');
  assertEq(g.eval('tier=1; totalRuns=80; trapKindsOpen().levers'), undefined, 'not on tier 1');
  assertEq(g.eval('TRAP_KINDS.levers.fortress'), true);
  for (let seed = 5001; seed < 5012; seed++) {
    const t = room(demoRoom('levers', seed, 2 + (seed % 4)));
    assertEq(t.kind, 'levers'); assertEq(t.job, 'treasure'); assertEq(t.doors.length, 1);
    assertEq(t.doors[0].cells.length, 1, 'one tile wide: no Minotaur fits');
    const H = t.r1 - t.r0 + 1, W = t.c1 - t.c0 + 1;
    assert((H === 5 && W === 7) || (H === 7 && W === 5), `5x7 or 7x5: ${H}x${W}`);
  }
});

test('levers: three levers on Tier II, four from III (a decoy on III), the order uses all four from IV; every lever has its own sign', () => {
  for (let seed = 5020; seed < 5060; seed++) {
    const tr = 2 + (seed % 4), g = demoRoom('levers', seed, tr), st = room(g).st;
    assertEq(st.lv.length, tr <= 2 ? 3 : 4, 'levers on tier ' + tr);
    assertEq(st.order.length, tr <= 3 ? 3 : 4, 'order length on tier ' + tr);
    assertEq(new Set(st.lv.map(l => l.g)).size, st.lv.length, 'no two levers share a sign');
    assertEq(new Set(st.order).size, st.order.length, 'no lever twice in the order');
    for (const i of st.order) assert(i >= 0 && i < st.lv.length);
    assertEq(st.prog, 0);
    assertEq(st.prize.length, 4);
    for (const [r, c] of st.prize) assertEq(g.eval(`grid[${r}][${c}]===FLOOR`), true);
  }
});

test('levers: every lever is set in a side wall with free floor in front, two tiles or more from the door and short of the prize line', () => {
  for (let seed = 5070; seed < 5100; seed++) {
    const g = demoRoom('levers', seed, 2 + (seed % 4)), t = room(g), st = t.st;
    const side = t.doors[0].side, horiz = side === 'w' || side === 'e';
    const stands = new Set();
    for (const l of st.lv) {
      assertEq(g.eval(`grid[${l.wr}][${l.wc}]===WALL`), true, 'the lever is in a wall');
      assertEq(g.eval(`grid[${l.sr}][${l.sc}]===FLOOR&&trapInside(t,${l.sr},${l.sc})`), true, 'standing tile is room floor');
      assertEq(Math.abs(l.wr - l.sr) + Math.abs(l.wc - l.sc), 1, 'the wall cell touches the tile');
      assert(!(l.sr === st.entry[0] && l.sc === st.entry[1]), 'never on the plaque tile');
      // depth from the door
      const u = side === 'w' ? l.sc - t.c0 : side === 'e' ? t.c1 - l.sc : side === 'n' ? l.sr - t.r0 : t.r1 - l.sr;
      const L = horiz ? t.c1 - t.c0 + 1 : t.r1 - t.r0 + 1;
      assert(u >= 2 && u <= L - 2, `depth ${u} of ${L}`);
      assert(!stands.has(l.sr * 1000 + l.sc), 'each lever has its own tile'); stands.add(l.sr * 1000 + l.sc);
      assertEq(l.fr, l.sr - l.wr); assertEq(l.fc, l.sc - l.wc);
    }
  }
});

test('levers: pulling in the carved order with the real button solves it; the door opens, the gas stops, the room is cleared', () => {
  for (let seed = 5110; seed < 5140; seed++) {
    const g = demoRoom('levers', seed, 2 + (seed % 4));
    g.eval('hear(); walkIn();');
    assertEq(g.eval('t.sealed'), true);
    const n = g.eval('st.order.length');
    for (let k = 0; k < n; k++) {
      assertEq(g.eval('st.solved'), false, 'not solved before the last pull');
      g.eval(`(function(){ const l=st.lv[st.order[${k}]]; at(l.sr,l.sc); playerInteract(); tick(2); })()`);
      assertEq(g.eval('st.prog'), k + 1);
    }
    assertEq(g.eval('st.solved'), true);
    assertEq(g.eval('t.cleared'), true);
    assertEq(g.eval('t.sealed'), false, 'the door is open again');
    const d = g.eval('t.doors[0].cells[0]');
    assertEq(g.eval(`grid[${d[0]}][${d[1]}]===FLOOR`), true);
    assert(g.eval('_played.includes("lever_pull")&&_played.includes("puzzle_solved")&&_played.includes("door_open")'));
    const gas = g.eval('st.gas'); g.eval('tick(100)');
    assertEq(g.eval('st.gas'), gas, 'the meter stopped');
  }
});

test('levers: a wrong lever throws every lever back, costs a sixth of the meter, plays the buzz and starts the order again', () => {
  const g = demoRoom('levers', 5150, 3);
  g.eval('hear(); walkIn();');
  // pull the first right lever, then a wrong one
  g.eval('(function(){ const l=st.lv[st.order[0]]; at(l.sr,l.sc); playerInteract(); })()');
  assertEq(g.eval('st.prog'), 1);
  assertEq(g.eval('st.lv[st.order[0]].pulled'), true);
  const gas0 = g.eval('st.gas');
  g.eval('(function(){ const i=st.lv.findIndex((l,k)=>k!==st.order[1]&&k!==st.order[0]); const l=st.lv[i]; at(l.sr,l.sc); playerInteract(); })()');
  assertEq(g.eval('st.prog'), 0, 'the order starts again');
  assertEq(g.eval('st.lv.some(l=>l.pulled)'), false, 'all thrown back');
  assert(Math.abs(g.eval('st.gas') - (gas0 - 0.16 * g.eval('st.gasMax'))) < 1, 'a sixth of the meter');
  assert(g.eval('_played.includes("puzzle_wrong")'));
  assertEq(g.eval('st.solved'), false);
});

test('levers: a lever already thrown swallows the press; a press with no lever in front is not used', () => {
  const g = demoRoom('levers', 5160, 3);
  g.eval('walkIn(); (function(){ const l=st.lv[st.order[0]]; at(l.sr,l.sc); playerInteract(); })()');
  const gas = g.eval('st.gas');
  g.eval('playerInteract();');
  assertEq(g.eval('st.prog'), 1, 'nothing changes');
  assertEq(g.eval('st.gas'), gas, 'and no penalty');
  g.eval('at(st.entry[0],st.entry[1]);');
  assertEq(g.eval('trapInteract()'), false, 'on the plaque tile there is no lever');
});

test('levers: on Tier III the fourth lever is a decoy; pulling it at any point is wrong', () => {
  const g = demoRoom('levers', 5170, 3);
  g.eval('walkIn();');
  assertEq(g.eval('st.lv.length'), 4); assertEq(g.eval('st.order.length'), 3);
  const decoy = g.eval('st.lv.findIndex((l,i)=>!st.order.includes(i))');
  assert(decoy >= 0);
  g.eval(`(function(){ const l=st.lv[st.order[0]]; at(l.sr,l.sc); playerInteract(); })()`);
  g.eval(`(function(){ const l=st.lv[${decoy}]; at(l.sr,l.sc); playerInteract(); })()`);
  assertEq(g.eval('st.prog'), 0, 'the decoy sent it back to the start');
});

test('levers: a wrong lever on a nearly empty meter takes a hit point and the meter starts from half; an invincible player is spared', () => {
  const g = demoRoom('levers', 5180, 3);
  g.eval('walkIn(); P.hp=3; P.invincible=false; st.gas=st.gasMax*0.1;');
  const wrong = 'st.lv.findIndex((l,k)=>k!==st.order[0])';
  g.eval(`(function(){ const l=st.lv[${wrong}]; at(l.sr,l.sc); playerInteract(); })()`);
  assertEq(g.eval('st.gas'), g.eval('st.gasMax') * 0.5, 'refilled to half');
  assertEq(g.eval('trapRooms[0].hurt'), 1, 'one hit');
  g.eval('P.invincible=true; st.gas=st.gasMax*0.1;');
  g.eval(`(function(){ const l=st.lv[${wrong}]; at(l.sr,l.sc); playerInteract(); })()`);
  assertEq(g.eval('trapRooms[0].hurt'), 1, 'no second hit while invincible');
});

test('levers: the shell: the plaque tile seals nothing, one step past it the door slams, the gas runs, and a blink out resets the room', () => {
  const g = demoRoom('levers', 5190, 3);
  g.eval('hear(); at(st.entry[0],st.entry[1]); tick(100);');
  assertEq(g.eval('!!t.sealed'), false);
  g.eval('walkIn();');
  assertEq(g.eval('t.sealed'), true);
  assert(g.eval('_played.includes("door_slam")&&_played.includes("gas_hiss")'));
  g.eval('tick(100);');
  assert(Math.abs(g.eval('st.gasMax-st.gas') - 1600) < 1, 'real time');
  g.eval('(function(){ const l=st.lv[st.order[0]]; at(l.sr,l.sc); playerInteract(); })(); at(1,1); tick(3);');
  assertEq(g.eval('t.sealed'), false, 'opened again');
  assertEq(g.eval('st.gas'), g.eval('st.gasMax'), 'meter full again');
});

test('levers: the ring holds against the pickaxe and the room cannot be entered by a Minotaur', () => {
  const g = demoRoom('levers', 5200, 3);
  const t = room(g);
  assertEq(g.eval(`trapWallLocked(${t.r0 - 1},${t.c0})`), true);
  assertEq(g.eval(`trapWallLocked(${t.r1 + 1},${t.c0})`), true);
  assertEq(g.eval('trapMinoCost(t.r0,t.c0)'), 0);
});

test('levers: a half done order survives a save', () => {
  const g = demoRoom('levers', 5210, 3);
  g.eval('walkIn(); (function(){ const l=st.lv[st.order[0]]; at(l.sr,l.sc); playerInteract(); })(); st.gas-=4000;');
  const before = g.eval('JSON.stringify(trapRoomsSave())');
  g.eval('trapRoomsLoad(JSON.parse(JSON.stringify(trapRoomsSave()))); globalThis.t=trapRooms[0]; globalThis.st=t.st;');
  assertEq(g.eval('JSON.stringify(trapRoomsSave())'), before, 'identical after a load');
  assertEq(g.eval('st.prog'), 1);
  assertEq(g.eval('t.sealed'), true);
  // and it can be finished
  g.eval('for(let k=1;k<st.order.length;k++){ const l=st.lv[st.order[k]]; at(l.sr,l.sc); playerInteract(); } tick(3);');
  assertEq(g.eval('st.solved'), true);
});

test('levers: draws every state without error; the order is on the screen while he is in the room and the meter while sealed in', () => {
  const g = demoRoom('levers', 5220, 4);
  g.eval(`globalThis._hud=0; var _fr=fogCtx.strokeRect; fogCtx.strokeRect=function(){ _hud++; return _fr&&_fr.apply(this,arguments); };`);
  g.eval('at(st.entry[0],st.entry[1]); trapRoomsTick(16); drawAll();');
  assertEq(g.eval('_hud'), 1, 'on the plaque tile: the clue panel, no meter yet');
  g.eval('_hud=0; const o=t.doors[0].out; at(o[0],o[1]); trapRoomsTick(16); drawAll();');
  assertEq(g.eval('_hud'), 0, 'nothing on the screen outside the room');
  g.eval('walkIn(); _hud=0; drawAll();');
  assertEq(g.eval('_hud'), 2, 'sealed in: the panel and the meter');
  g.eval('(function(){ const l=st.lv[st.order[0]]; at(l.sr,l.sc); playerInteract(); drawAll(); const w=st.lv.findIndex((x,k)=>k!==st.order[1]&&!x.pulled); const m=st.lv[w]; at(m.sr,m.sc); playerInteract(); drawAll(); })()');
  g.eval('for(const i of st.order){ const l=st.lv[i]; at(l.sr,l.sc); playerInteract(); } tick(3); _hud=0; drawAll();');
  assertEq(g.eval('st.solved'), true);
  assertEq(g.eval('_hud'), 0, 'gone once solved');
});

test('levers: in 12 mazes of every tier the whole order can be pulled with the real button, and no wrong order ever opens the door', () => {
  for (let tr = 2; tr <= 5; tr++) for (let seed = 5300; seed < 5312; seed++) {
    const g = demoRoom('levers', seed, tr);
    g.eval('walkIn();');
    // every wrong first lever leaves the door shut
    g.eval('for(let i=0;i<st.lv.length;i++){ if(i===st.order[0]) continue; const l=st.lv[i]; at(l.sr,l.sc); playerInteract(); st.gas=st.gasMax; }');
    assertEq(g.eval('st.solved'), false);
    g.eval('for(const i of st.order){ const l=st.lv[i]; at(l.sr,l.sc); playerInteract(); } tick(3);');
    assertEq(g.eval('st.solved'), true, `tier ${tr} seed ${seed}`);
  }
});
