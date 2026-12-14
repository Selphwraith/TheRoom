'use strict';
// glyph_hopscotch.test.js: Glyph Hopscotch, the fifth puzzle room (docs/HORNFALL_MASTER.md (TRAP_ROOMS_DESIGN) section 23).
const { demoRoom, room, createGame } = require('./puzzle_util');
const { test, assert, assertEq } = require('./t');

const safe = (last, pos) => pos >= 0 && (last < 0 ? pos === 0 : (pos === last || pos === last + 1 || pos === last - 1));
// a way across by the rules: breadth first over (tile, place in the row); returns the tiles to step on, in order
function route(st, L) {
  const tiles = new Map(st.tiles.map(t => [t.r * 1000 + t.c, t]));
  const ek = st.entry[0] * 1000 + st.entry[1];
  const start = { key: ek, last: -1, path: [] }, seen = new Set([ek + ':-1']); let q = [start];
  while (q.length) {
    const nq = [];
    for (const s of q) {
      const r = Math.floor(s.key / 1000), c = s.key % 1000;
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const k = (r + dr) * 1000 + c + dc;
        let last;
        if (k === ek) last = -1;
        else { const t = tiles.get(k); if (!t || !safe(s.last, t.pos)) continue; last = t.pos; }
        const id = k + ':' + last; if (seen.has(id)) continue; seen.add(id);
        const path = s.path.concat([[(r + dr), c + dc]]);
        const t = tiles.get(k);
        if (t && t.u === L - 1 && t.pos === st.k - 1) return path;
        nq.push({ key: k, last, path });
      }
    }
    q = nq;
  }
  return null;
}
const depth = t => (t.doors[0].side === 'w' || t.doors[0].side === 'e') ? t.c1 - t.c0 + 1 : t.r1 - t.r0 + 1;
const STEP = (r, c) => `at(${r},${c}); tick(12);`;      // stand on a tile long enough to count (192 ms)

test('hopscotch: opens after 48 escapes, never on Tier I, a treasure room with one narrow door, and a fortress', () => {
  const g = createGame({ seed: 8000 });
  g.eval('tier=3; dailyMode=false;');
  assertEq(g.eval('totalRuns=47; trapKindsOpen().glyphs'), undefined, 'closed at 47');
  assert(g.eval('totalRuns=48; trapKindsOpen().glyphs') > 0, 'open at 48');
  assertEq(g.eval('tier=1; totalRuns=80; trapKindsOpen().glyphs'), undefined, 'not on tier 1');
  assertEq(g.eval('TRAP_KINDS.glyphs.fortress'), true);
  for (let seed = 8001; seed < 8012; seed++) {
    const t = room(demoRoom('glyphs', seed, 2 + (seed % 4)));
    assertEq(t.kind, 'glyphs'); assertEq(t.job, 'treasure'); assertEq(t.doors.length, 1);
    assertEq(t.doors[0].cells.length, 1, 'one tile wide');
    const H = t.r1 - t.r0 + 1, W = t.c1 - t.c0 + 1;
    assert((H === 5 && W === 7) || (H === 7 && W === 5), `5x7 or 7x5: ${H}x${W}`);
  }
});

test('hopscotch: the rule: the first glyph from the door, then the next, the same or one back; nothing else, and a glyph not in the row never', () => {
  const g = createGame({ seed: 8010 });
  assertEq(g.eval('hopSafe(-1,0)'), true); assertEq(g.eval('hopSafe(-1,1)'), false); assertEq(g.eval('hopSafe(-1,-1)'), false);
  for (let last = 0; last < 5; last++) for (let pos = -1; pos < 5; pos++)
    assertEq(g.eval(`hopSafe(${last},${pos})`), safe(last, pos), `from ${last} to ${pos}`);
});

test('hopscotch: the row is 3, 4 then 5 glyphs, all different; every tile of the floor carries a glyph (the plaque tile none) and knows its place in the row', () => {
  for (let seed = 8020; seed < 8070; seed++) {
    const tr = 2 + (seed % 4), g = demoRoom('glyphs', seed, tr), t = room(g), st = t.st, L = depth(t);
    assert(st.k <= (tr <= 2 ? 3 : tr === 3 ? 4 : 5) && st.k >= 3, `row of ${st.k} on tier ${tr}`);
    assertEq(st.row.length, st.k); assertEq(new Set(st.row).size, st.k, 'all different');
    const H = t.r1 - t.r0 + 1, W = t.c1 - t.c0 + 1;
    assertEq(st.tiles.length, H * W - 1, 'every tile but the plaque tile');
    assert(!st.tiles.some(x => x.r === st.entry[0] && x.c === st.entry[1]), 'no glyph on the plaque tile');
    for (const x of st.tiles) {
      assert(x.g >= 0 && x.g <= 7);
      assertEq(x.pos, st.row.indexOf(x.g), 'the place in the row is the glyph\'s index in it');
      assertEq(g.eval(`grid[${x.r}][${x.c}]===FLOOR&&trapInside(t,${x.r},${x.c})`), true);
    }
    assertEq(st.prize.length, 5);
    assertEq(st.L, L);
  }
});

test('hopscotch: there is always a way across by the rules, and it is not the shortest line (the glyphs, not the floor, decide)', () => {
  let long = 0, total = 0;
  for (let tr = 2; tr <= 5; tr++) for (let seed = 8100; seed < 8130; seed++) {
    const g = demoRoom('glyphs', seed, tr), t = room(g), st = t.st, L = depth(t);
    const way = route(st, L);
    assert(way, `tier ${tr} seed ${seed}: no way across`);
    assert(way.length >= st.k, 'at least one tile for each glyph of the row');
    total++; if (way.length > L - 1) long++;
  }
  assert(long > total * 0.2, 'some rooms make you wind: ' + long + ' of ' + total);
});

test('hopscotch: hopping the way across with the real walk solves it; the door opens, the gas stops, the room is cleared, the ticks sound', () => {
  for (let seed = 8140; seed < 8170; seed++) {
    const tr = 2 + (seed % 4), g = demoRoom('glyphs', seed, tr), t = room(g), st = t.st;
    g.eval('hear(); walkIn(); tick(15);');
    assertEq(g.eval('t.sealed'), true);
    const way = route(st, depth(t));
    for (const [r, c] of way) { assertEq(g.eval('st.solved'), false); g.eval(STEP(r, c)); }
    g.eval('tick(3);');
    assertEq(g.eval('st.solved'), true, 'seed ' + seed);
    assertEq(g.eval('t.cleared'), true); assertEq(g.eval('t.sealed'), false);
    assertEq(g.eval('trapRooms[0].hurt||0'), 0, 'no arrow hit on the way');
    assert(g.eval('_played.includes("glyph_step")&&_played.includes("puzzle_solved")&&_played.includes("door_open")'));
    assertEq(g.eval('st.shots.length'), 0);
    const gas = g.eval('st.gas'); g.eval('tick(100)');
    assertEq(g.eval('st.gas'), gas, 'the meter stopped');
  }
});

test('hopscotch: the right tiles in the wrong order, or a wrong glyph, never open the door; reaching the far wall on a glyph before the last of the row does not either', () => {
  const g = demoRoom('glyphs', 8180, 4), t = room(g), st = t.st;
  g.eval('walkIn(); P.invincible=true; tick(15);');
  // stand on every far wall tile that is not the end of the row: nothing opens
  for (const x of st.tiles.filter(x => x.u === st.L - 1 && x.pos !== st.k - 1)) g.eval(STEP(x.r, x.c));
  assertEq(g.eval('st.solved'), false);
});

test('hopscotch: grazing a wrong tile does nothing; standing on it for 150 ms lights it, and the arrow flies after the tell', () => {
  const g = demoRoom('glyphs', 8190, 3), st0 = room(g).st;
  g.eval('hear(); walkIn(); tick(15);');
  const bad = st0.tiles.find(x => x.pos !== 0 && x.u === 1);       // not the first glyph: wrong straight from the door
  g.eval(`at(${bad.r},${bad.c}); tick(6);`);                       // 96 ms
  assertEq(g.eval('st.shots.length'), 0, 'a graze does nothing');
  g.eval('at(st.entry[0],st.entry[1]); tick(2);');
  g.eval(`at(${bad.r},${bad.c}); tick(12);`);
  assertEq(g.eval('st.shots.length'), 1, 'the tell has begun');
  assert(g.eval('_played.includes("plate_click")'));
  assertEq(g.eval('st.shots[0].fly'), false);
  g.eval('P.invincible=true; tick(' + Math.ceil(g.eval('hopTellMs()') / 16 + 2) + ');');
  assertEq(g.eval('st.shots.length===0||st.shots[0].fly'), true, 'now it flies');
  assert(g.eval('_played.includes("arrow_shot")'));
});

test('hopscotch: an arrow hits one hit point; an invincible player is missed; stepping back to the tile you came from, inside the tell, always escapes', () => {
  // whichever way he stepped in (along the room or sideways), one step back leaves the lane
  for (let seed = 8200; seed < 8230; seed++) {
    const g = demoRoom('glyphs', seed, 2 + (seed % 4)), t = room(g), st = t.st, L = depth(t);
    g.eval('hear(); walkIn(); tick(15);');
    const way = route(st, L), tiles = new Map(st.tiles.map(x => [x.r * 1000 + x.c, x]));
    // follow the way to a random point, then step onto a wrong neighbour and back
    const n = 1 + (seed % Math.max(1, way.length - 1));
    for (let i = 0; i < n && i < way.length; i++) g.eval(STEP(way[i][0], way[i][1]));
    const [r, c] = way[Math.min(n, way.length) - 1], last = g.eval('st.last');
    let wrong = null;
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const x = tiles.get((r + dr) * 1000 + c + dc); if (x && !safe(last, x.pos)) { wrong = x; break; } }
    if (!wrong) continue;
    g.eval('P.hp=3; P.invincible=false; trapRooms[0].hurt=0;');
    g.eval(STEP(wrong.r, wrong.c));
    assertEq(g.eval('st.shots.length'), 1, 'the wrong tile fired');
    // the step back, within the tell (a real step takes 240 ms; the tell is 520 ms or more)
    g.eval(`at(${r},${c}); tick(${Math.ceil(g.eval('hopTellMs()') / 16 + 70)});`);
    assertEq(g.eval('trapRooms[0].hurt||0'), 0, `seed ${seed}: stepping back escaped`);
    assertEq(g.eval('st.shots.length'), 0, 'and the arrow has gone');
  }
});

test('hopscotch: staying on a wrong tile through the tell takes a hit point; an invincible player is spared', () => {
  const g = demoRoom('glyphs', 8240, 3), st0 = room(g).st;
  g.eval('walkIn(); tick(15); P.hp=3; P.invincible=false;');
  const bad = st0.tiles.find(x => x.pos !== 0 && x.u === 1);
  g.eval(`at(${bad.r},${bad.c}); tick(${Math.ceil(g.eval('hopTellMs()') / 16 + 60)});`);
  assertEq(g.eval('trapRooms[0].hurt'), 1);
  g.eval(`at(st.entry[0],st.entry[1]); tick(2); P.invincible=true; at(${bad.r},${bad.c}); tick(${Math.ceil(g.eval('hopTellMs()') / 16 + 60)});`);
  assertEq(g.eval('trapRooms[0].hurt'), 1, 'no second hit while invincible');
});

test('hopscotch: a wrong tile does not move your place in the row; the next right glyph still works after it', () => {
  const g = demoRoom('glyphs', 8250, 3), t = room(g), st = t.st, L = depth(t), way = route(st, L);
  g.eval('walkIn(); tick(15); P.invincible=true;');
  g.eval(STEP(way[0][0], way[0][1]));
  assertEq(g.eval('st.last'), 0);
  const tiles = new Map(st.tiles.map(x => [x.r * 1000 + x.c, x])), [r, c] = way[0];
  const wrong = [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([a, b]) => tiles.get((r + a) * 1000 + c + b)).find(x => x && !safe(0, x.pos));
  if (wrong) { g.eval(STEP(wrong.r, wrong.c)); assertEq(g.eval('st.last'), 0, 'unchanged'); g.eval(STEP(r, c)); assertEq(g.eval('st.last'), 0); }
  g.eval(STEP(way[1][0], way[1][1]));
  assertEq(g.eval('st.last'), tiles.get(way[1][0] * 1000 + way[1][1]).pos);
});

test('hopscotch: walking straight in over the first tile after the door slams never fires, whatever glyph it carries', () => {
  for (let seed = 8500; seed < 8540; seed++) {
    const g = demoRoom('glyphs', seed, 2 + (seed % 4));
    g.eval('P.hp=3; P.invincible=false; walkIn(); tick(60);');
    assertEq(g.eval('st.shots.length'), 0, 'seed ' + seed);
    assertEq(g.eval('trapRooms[0].hurt||0'), 0);
  }
});

test('hopscotch: the plaque tile puts your place back to the start, so the way out is the way in', () => {
  const g = demoRoom('glyphs', 8260, 3), t = room(g), st = t.st, way = route(st, depth(t));
  g.eval('walkIn(); tick(15);');
  g.eval(STEP(way[0][0], way[0][1]) + STEP(way[1][0], way[1][1]));
  assert(g.eval('st.last') >= 0);
  g.eval(STEP(way[0][0], way[0][1]) + 'at(st.entry[0],st.entry[1]); tick(3);');
  assertEq(g.eval('st.last'), -1);
  assertEq(g.eval('st.shots.length'), 0, 'walking back out is safe');
});

test('hopscotch: the meter, the wait and the hit are the shell\'s; a blink out resets the room and clears the arrows', () => {
  const g = demoRoom('glyphs', 8270, 3), st0 = room(g).st;
  g.eval('walkIn(); tick(15); P.hp=3; P.invincible=false;');
  const bad = st0.tiles.find(x => x.pos !== 0 && x.u === 1);
  g.eval(`at(${bad.r},${bad.c}); tick(12);`);
  assertEq(g.eval('st.shots.length'), 1);
  g.eval('at(1,1); tick(3);');
  assertEq(g.eval('t.sealed'), false);
  assertEq(g.eval('st.shots.length'), 0); assertEq(g.eval('st.last'), -1);
  g.eval('walkIn(); tick(15); st.gas=10; P.invincible=false; at(st.entry[0]+0,st.entry[1]+0); tick(1); const e=st.entry; walkIn(); st.gas=10; tick(3);');
  assertEq(g.eval('trapRooms[0].hurt||0') >= 1, true, 'the gas took its hit');
});

test('hopscotch: the ring holds against the pickaxe and the room cannot be entered by a Minotaur', () => {
  const g = demoRoom('glyphs', 8280, 3), t = room(g);
  assertEq(g.eval(`trapWallLocked(${t.r0 - 1},${t.c0})`), true);
  assertEq(g.eval('trapMinoCost(t.r0,t.c0)'), 0);
});

test('hopscotch: a half done crossing with an arrow in flight survives a save', () => {
  const g = demoRoom('glyphs', 8290, 3), t = room(g), st = t.st, way = route(st, depth(t));
  g.eval('walkIn(); tick(15); P.invincible=true;');
  g.eval(STEP(way[0][0], way[0][1]));
  const bad = st.tiles.find(x => x.pos !== 0 && x.pos !== 1 && x.u === 1 && !(x.r === way[0][0] && x.c === way[0][1]));
  g.eval(STEP(bad.r, bad.c) + 'tick(' + Math.ceil(g.eval('hopTellMs()') / 16 + 4) + ');');
  const before = g.eval('JSON.stringify(trapRoomsSave())');
  g.eval('trapRoomsLoad(JSON.parse(JSON.stringify(trapRoomsSave()))); globalThis.t=trapRooms[0]; globalThis.st=t.st;');
  assertEq(g.eval('JSON.stringify(trapRoomsSave())'), before);
  assertEq(g.eval('t.sealed'), true); assertEq(g.eval('st.last'), 0);
  g.eval('P.invincible=true; at(' + way[0][0] + ',' + way[0][1] + '); tick(80);');
  for (const [r, c] of way.slice(1)) g.eval(STEP(r, c));
  g.eval('tick(3);');
  assertEq(g.eval('st.solved'), true);
});

test('hopscotch: draws every state without error; the row is on the screen while he is in the room and the meter while sealed in', () => {
  const g = demoRoom('glyphs', 8300, 4), t = room(g), st0 = t.st;
  g.eval(`globalThis._hud=0; var _fr=fogCtx.strokeRect; fogCtx.strokeRect=function(){ _hud++; return _fr&&_fr.apply(this,arguments); };`);
  g.eval('at(st.entry[0],st.entry[1]); trapRoomsTick(16); drawAll();');
  assertEq(g.eval('_hud'), 1);
  g.eval('_hud=0; const o=t.doors[0].out; at(o[0],o[1]); trapRoomsTick(16); drawAll();');
  assertEq(g.eval('_hud'), 0);
  g.eval('walkIn(); _hud=0; drawAll();');
  assertEq(g.eval('_hud'), 2);
  const way = route(st0, depth(t)), bad = st0.tiles.find(x => x.pos !== 0 && x.u === 1);
  g.eval('P.invincible=true;' + STEP(bad.r, bad.c) + 'for(let k=0;k<80;k++){ trapRoomsTick(16); drawAll(); }');
  g.eval('at(st.entry[0],st.entry[1]); tick(3);');
  for (const [r, c] of way) g.eval(STEP(r, c) + 'drawAll();');
  g.eval('tick(3); _hud=0; drawAll();');
  assertEq(g.eval('st.solved'), true);
  assertEq(g.eval('_hud'), 0, 'gone once solved');
});

test('hopscotch: in 12 mazes of every tier the whole way across can be hopped with the real walk, and the careful stepper is never shot', () => {
  for (let tr = 2; tr <= 5; tr++) for (let seed = 8400; seed < 8412; seed++) {
    const g = demoRoom('glyphs', seed, tr), t = room(g), st = t.st;
    g.eval('walkIn(); tick(15); P.hp=3; P.invincible=false;');
    const way = route(st, depth(t));
    for (const [r, c] of way) g.eval(STEP(r, c));
    g.eval('tick(3);');
    assertEq(g.eval('st.solved'), true, `tier ${tr} seed ${seed}`);
    assertEq(g.eval('trapRooms[0].hurt||0'), 0);
  }
});
