'use strict';
// statues.test.js: the Statue Room, the first puzzle room (docs/HORNFALL_MASTER.md (TRAP_ROOMS_DESIGN) sections 4 and 21).
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

function demo(seed, tier) {
  for (let s = seed; s < seed + 40; s++) {
    const g = createGame({ seed: s });
    g.eval(`_trapDemo=true; _trapDemoOnly='statues'; tier=${tier || 3}; totalRuns=0; initGame(); phase='PLAY';
      globalThis.at=function(r,c){ P.r=r;P.c=c;P.rx=tx(c);P.ry=ty(r); };
      globalThis.t=trapRooms[0]; globalThis.st=t&&t.st;
      // stand beside statue i, facing it
      globalThis.beside=function(i){ const s=st.statues[i];
        for(let d=0;d<4;d++){ const r=s.r-STATUE_DIRS[d][0], c=s.c-STATUE_DIRS[d][1];
          if(trapInside(t,r,c)&&grid[r][c]===FLOOR){ at(r,c); P.dir=['up','right','down','left'][d]; return true; } }
        return false; };
      // turn statue i once with the real button, and let the turn finish
      globalThis.turn=function(i){ beside(i); playerInteract(); for(let k=0;k<25;k++) trapRoomsTick(16); };
      // seal the room the honest way: stand one step past the plaque
      globalThis.walkIn=function(){ const e=st.entry, d=t.doors[0], inw={n:[1,0],s:[-1,0],w:[0,1],e:[0,-1]}[d.side];
        at(e[0],e[1]); trapRoomsTick(16); at(e[0]+inw[0],e[1]+inw[1]); trapRoomsTick(16); };
      globalThis.solve=function(){ let n=0; for(const [i,j] of [[st.pair[0],st.pair[1]],[st.pair[1],st.pair[0]]]){
        const a=st.statues[i], want=statueFacing(a,st.statues[j]); while(a.d!==want&&n<10){ turn(i); n++; } } return n; };`);
    if (g.eval('trapRooms.length') > 0) return g;
  }
  throw new Error('no statue room in 40 seeds');
}
const room = g => JSON.parse(g.eval('JSON.stringify(trapRooms[0])'));

test('statues: opens after 32 escapes, never on Tier I, a treasure room with one narrow door, and a fortress', () => {
  const g = createGame({ seed: 4000 });
  g.eval('tier=3; dailyMode=false;');
  assertEq(g.eval('totalRuns=31; trapKindsOpen().statues'), undefined, 'closed at 31');
  assert(g.eval('totalRuns=32; trapKindsOpen().statues') > 0, 'open at 32');
  assertEq(g.eval('tier=1; totalRuns=80; trapKindsOpen().statues'), undefined, 'not on tier 1');
  assertEq(g.eval('TRAP_KINDS.statues.fortress'), true);
  for (let seed = 4001; seed < 4012; seed++) {
    const t = room(demo(seed, 2 + (seed % 4)));
    assertEq(t.kind, 'statues'); assertEq(t.job, 'treasure'); assertEq(t.doors.length, 1);
    assertEq(t.doors[0].cells.length, 1, 'one tile wide: no Minotaur fits');
    const H = t.r1 - t.r0 + 1, W = t.c1 - t.c0 + 1;
    assert((H === 5 && W === 7) || (H === 7 && W === 5), `5x7 or 7x5: ${H}x${W}`);
  }
});

test('statues: three statues on Tier II and four after; each is a solid pillar with free floor all round, signs all different', () => {
  for (let seed = 4020; seed < 4050; seed++) {
    const tr = 2 + (seed % 4), g = demo(seed, tr), t = room(g), st = t.st;
    assertEq(st.statues.length, tr <= 2 ? 3 : 4);
    assertEq(new Set(st.statues.map(s => s.g)).size, st.statues.length, 'no two statues share a sign');
    for (const s of st.statues) {
      assert((s.r - t.r0) % 2 === 1 && (s.c - t.c0) % 2 === 1, 'on the pillar lattice');
      assertEq(g.eval(`grid[${s.r}][${s.c}]===WALL`), true, 'a pedestal is solid');
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) assertEq(g.eval(`grid[${s.r + dr}][${s.c + dc}]===FLOOR`), true, 'floor on every side');
    }
    // every floor tile of the room is reached from the plaque tile
    const n = g.eval(`(function(){ const seen=new Set([st.entry[0]*COLS+st.entry[1]]), q=[st.entry]; let floor=0;
      for(let r=t.r0;r<=t.r1;r++) for(let c=t.c0;c<=t.c1;c++) if(grid[r][c]===FLOOR) floor++;
      while(q.length){ const [r,c]=q.pop(); for(const [dr,dc] of STATUE_DIRS){ const a=r+dr,b=c+dc; if(trapInside(t,a,b)&&grid[a][b]===FLOOR&&!seen.has(a*COLS+b)){ seen.add(a*COLS+b); q.push([a,b]); } } }
      return floor-seen.size; })()`);
    assertEq(n, 0, 'no tile is cut off');
    assertEq(st.prize.length, 5);
    for (const [r, c] of st.prize) assertEq(g.eval(`grid[${r}][${c}]===FLOOR`), true);
  }
});

test('statues: the pair share a row or column with nothing between them, and both start facing wrong', () => {
  for (let seed = 4060; seed < 4100; seed++) {
    const g = demo(seed, 2 + (seed % 4)), st = room(g).st;
    const a = st.statues[st.pair[0]], b = st.statues[st.pair[1]];
    assert(a.r === b.r || a.c === b.c, 'in line');
    for (const s of st.statues) if (s !== a && s !== b) {
      const mid = (a.r === b.r && s.r === a.r && (s.c - a.c) * (s.c - b.c) < 0) || (a.c === b.c && s.c === a.c && (s.r - a.r) * (s.r - b.r) < 0);
      assert(!mid, 'nothing stands between the pair');
    }
    assert(g.eval('st.statues[st.pair[0]].d!==statueFacing(st.statues[st.pair[0]],st.statues[st.pair[1]])'), 'the first faces wrong');
    assert(g.eval('st.statues[st.pair[1]].d!==statueFacing(st.statues[st.pair[1]],st.statues[st.pair[0]])'), 'the second faces wrong');
    assertEq(g.eval('statuesSolved(st)'), false);
  }
});

test('statues: the plaque tile is free to stand on; one step past it the door slams, loudly, and the gas starts', () => {
  const g = demo(4110);
  g.eval(`globalThis._played=[]; playSoundAt=function(n){ _played.push(n); }; globalThis._noise=[]; loudNoise=function(r,c,rg){ _noise.push(rg); };
    at(st.entry[0],st.entry[1]); for(let i=0;i<200;i++) trapRoomsTick(16);`);
  assertEq(g.eval('!!t.sealed'), false, 'reading the plaque seals nothing');
  assertEq(g.eval('st.gas'), g.eval('st.gasMax'), 'and the gas has not started');
  g.eval('walkIn()');
  assertEq(g.eval('t.sealed'), true);
  assertEq(g.eval('const d=t.doors[0].cells[0]; grid[d[0]][d[1]]===WALL'), true, 'the doorway is stone');
  assert(g.eval('_played.includes("door_slam")&&_played.includes("gas_hiss")'), 'slam and hiss');
  assertEq(g.eval('_noise.join()'), '14', 'the slam is a full trap noise: a Minotaur may come and wait');
  g.eval('for(let i=0;i<100;i++) trapRoomsTick(16);');
  assert(Math.abs(g.eval('st.gasMax-st.gas') - 1600) < 1, 'the meter runs down in real time');
});

test('statues: a press beside a statue turns it a quarter turn clockwise; a press while it turns does nothing; no statue near, no use', () => {
  const g = demo(4121);
  g.eval('walkIn(); globalThis._played=[]; playSoundAt=function(n){ _played.push(n); };');
  // a decoy, so nothing gets solved
  const i = g.eval('st.statues.findIndex((s,k)=>k!==st.pair[0]&&k!==st.pair[1])');
  const d0 = g.eval(`st.statues[${i}].d`);
  g.eval(`beside(${i}); playerInteract();`);
  assertEq(g.eval(`st.statues[${i}].d`), (d0 + 1) % 4);
  assertEq(g.eval(`st.statues[${i}].turn`), 300);
  assert(g.eval('_played.includes("statue_turn")'));
  g.eval('playerInteract();');
  assertEq(g.eval(`st.statues[${i}].d`), (d0 + 1) % 4, 'still turning: the second press is swallowed');
  g.eval('for(let k=0;k<25;k++) trapRoomsTick(16); playerInteract();');
  assertEq(g.eval(`st.statues[${i}].d`), (d0 + 2) % 4, 'and again once it has stopped');
  g.eval('for(let k=0;k<25;k++) trapRoomsTick(16);');
  // four presses bring it round
  g.eval(`turn(${i}); turn(${i});`);
  assertEq(g.eval(`st.statues[${i}].d`), d0);
  // on the plaque tile there is no statue beside him (the lattice starts one tile in)
  g.eval('at(st.entry[0],st.entry[1]);');
  assertEq(g.eval('statueTarget(t)'), -1);
  assertEq(g.eval('trapInteract()'), false, 'the press falls through to the usual uses');
});

test('statues: between two statues, the one he faces is the one that turns', () => {
  let done = 0;
  for (let seed = 4130; seed < 4170 && done < 3; seed++) {
    const g = demo(seed, 4);
    // a floor tile with a statue on each of two opposite sides
    const spot = JSON.parse(g.eval(`(function(){ for(let r=t.r0;r<=t.r1;r++) for(let c=t.c0;c<=t.c1;c++){ if(grid[r][c]!==FLOOR) continue;
      const w=st.statues.findIndex(s=>s.r===r&&s.c===c-1), e=st.statues.findIndex(s=>s.r===r&&s.c===c+1);
      if(w>=0&&e>=0) return JSON.stringify({r,c,a:w,b:e,da:'left',db:'right'});
      const n=st.statues.findIndex(s=>s.r===r-1&&s.c===c), so=st.statues.findIndex(s=>s.r===r+1&&s.c===c);
      if(n>=0&&so>=0) return JSON.stringify({r,c,a:n,b:so,da:'up',db:'down'}); }
      return 'null'; })()`));
    if (!spot) continue;
    g.eval(`at(${spot.r},${spot.c}); P.dir='${spot.da}';`);
    assertEq(g.eval('statueTarget(t)'), spot.a);
    g.eval(`P.dir='${spot.db}';`);
    assertEq(g.eval('statueTarget(t)'), spot.b);
    done++;
  }
  assert(done >= 1, 'found a tile between two statues');
});

test('statues: always solvable in six turns or fewer with the real button; solving opens the door, stops the gas and clears the room', () => {
  let n = 0;
  for (let seed = 4180; seed < 4210; seed++) {
    const g = demo(seed, 2 + (seed % 4)); n++;
    g.eval('globalThis._played=[]; playSoundAt=function(x){ _played.push(x); }; P.hp=1; P.invincible=false; walkIn();');
    assertEq(g.eval('t.sealed'), true, 'seed ' + seed);
    const turns = g.eval('solve()');
    assert(turns >= 2 && turns <= 6, `seed ${seed}: ${turns} turns`);
    g.eval('for(let k=0;k<5;k++) trapRoomsTick(16);');
    assertEq(g.eval('st.solved'), true, 'seed ' + seed);
    assertEq(g.eval('t.sealed'), false); assertEq(g.eval('t.cleared'), true);
    assertEq(g.eval('const d=t.doors[0].cells[0]; grid[d[0]][d[1]]===FLOOR'), true, 'the doorway is open');
    assert(g.eval('_played.includes("puzzle_solved")&&_played.includes("door_open")'));
    const gas = g.eval('st.gas');
    g.eval('for(let k=0;k<2500;k++) trapRoomsTick(16);'); // 40 s later
    assertEq(g.eval('st.gas'), gas, 'the gas has stopped');
    assertEq(g.eval('P.alive'), true);
    // and it stays solved: more turning changes nothing, the door does not shut again
    g.eval('turn(st.pair[0]); walkIn(); for(let k=0;k<30;k++) trapRoomsTick(16);');
    assertEq(g.eval('t.sealed'), false); assertEq(g.eval('st.solved'), true);
  }
  assert(n >= 30);
});

test('statues: turning the wrong statues never opens the door', () => {
  const g = demo(4220, 4);
  g.eval('walkIn();');
  g.eval('for(let k=0;k<st.statues.length;k++){ if(k===st.pair[0]||k===st.pair[1]) continue; for(let n=0;n<4;n++) turn(k); }');
  assertEq(g.eval('st.solved'), false); assertEq(g.eval('t.sealed'), true);
  // one of the pair right is not enough
  g.eval('var a=st.statues[st.pair[0]], want=statueFacing(a,st.statues[st.pair[1]]); while(a.d!==want) turn(st.pair[0]); for(let k=0;k<30;k++) trapRoomsTick(16);');
  assertEq(g.eval('st.solved'), false, 'both must face each other');
});

test('statues: the meter is 28 s on Tier II down to 20 s, never less, and the Daily is a Tier III meter', () => {
  const g = createGame({ seed: 4230 });
  const v = [2, 3, 4, 5, 6, 9].map(t => g.eval(`tier=${t}; dailyMode=false; statueGasMs()`));
  assertEq(v.join(), '28000,25000,22000,20000,20000,20000');
  assertEq(g.eval('tier=1; dailyMode=true; statueGasMs()'), 25000);
});

test('statues: when the meter runs out the gas takes a hit point and the meter starts again from half; on the last hit point it kills', () => {
  const g = demo(4240);
  g.eval('P.hp=2; P.invincible=false; walkIn(); st.gas=40; trapRoomsTick(16); trapRoomsTick(16); trapRoomsTick(16);');
  assertEq(g.eval('P.hp'), 1); assertEq(g.eval('P.alive'), true);
  assertEq(g.eval('t.hurt'), 1);
  assert(Math.abs(g.eval('st.gas') - g.eval('st.gasMax') * 0.5) < 60, 'back to half');
  assertEq(g.eval('t.sealed'), true, 'still sealed: the puzzle is still the way out');
  g.eval('P.invincible=false; st.gas=10; trapRoomsTick(16);');
  assertEq(g.eval('P.alive'), false, 'the last hit point');
  assertEq(g.eval('t.hurt'), 2);
  // an invincible player (the Aegis) is spared
  const k = demo(4241);
  k.eval('P.hp=1; walkIn(); P.invincible=true; st.gas=10; trapRoomsTick(16);');
  assertEq(k.eval('P.alive'), true);
});

test('statues: a warning comes when the gas is under a third', () => {
  const g = demo(4250);
  g.eval(`globalThis._toasts=[]; showToast=function(m){ _toasts.push(m); }; P.invincible=true; walkIn(); st.gas=st.gasMax*0.3+20; trapRoomsTick(16); trapRoomsTick(16);`);
  assertEq(g.eval('st.warned'), true);
  assert(g.eval('_toasts.some(m=>/GAS IS RISING/.test(m))'));
});

test('statues: a fortress: the ring and the pedestals hold against the pickaxe, dynamite and a charge', () => {
  const g = demo(4261);
  assertEq(g.eval('trapWallLocked(t.r0-1,t.c0-1)'), true, 'ring corner');
  assertEq(g.eval('trapWallLocked(st.statues[0].r,st.statues[0].c)'), true, 'a pedestal');
  assertEq(g.eval('trapWallLocked(t.r0-3,t.c0)'), false, 'two tiles out is ordinary stone');
  // the pickaxe from inside, at the ring
  g.eval(`globalThis._toasts=[]; showToast=function(m){ _toasts.push(m); }; P.perks=P.perks||{}; P.perks.pickaxe=true; P.invincible=true; walkIn();
    var cr=t.r0, cc=t.c0; at(cr,cc); P.dir='up'; playerInteract();`);
  assertEq(g.eval('digging'), false, 'no dig starts');
  assert(g.eval('_toasts.some(m=>/WILL NOT BREAK/.test(m))'));
  // dynamite laid outside, blasting in
  const before = g.eval('(function(){ let n=0; for(let r=t.r0-1;r<=t.r1+1;r++) for(let c=t.c0-1;c<=t.c1+1;c++) if(grid[r][c]===WALL) n++; return n; })()');
  g.eval(`for(const dir of ['right','left','up','down']){ const m={right:[t.r0+2,t.c0-3],left:[t.r0+2,t.c1+3],down:[t.r0-3,t.c0+2],up:[t.r1+3,t.c0+2]}[dir];
    if(inB(m[0],m[1])) detonateDynamite({r:m[0],c:m[1],blastDir:dir}); }`);
  assertEq(g.eval('(function(){ let n=0; for(let r=t.r0-1;r<=t.r1+1;r++) for(let c=t.c0-1;c<=t.c1+1;c++) if(grid[r][c]===WALL) n++; return n; })()'), before, 'not a stone of it moved');
  // a Bruiser charging straight at the room stops at the ring
  g.eval(`enemies.length=0; var er=t.r0+2, ec=t.c0-6; if(ec<3){ ec=t.c1+7; }
    for(let r=er-1;r<=er;r++) for(let c=Math.min(ec,t.c0-2)-1;c<=Math.max(ec,t.c0-2);c++) if(c<t.c0-1||c>t.c1+1) grid[r][c]=FLOOR;
    var E=makeEnemy(er,ec,'bruiser'); enemies.push(E); P.invincible=true; at(t.r0+2,t.c0+2);
    globalThis._stops=0; globalThis._charges=0; var _bc=beginCharge; beginCharge=function(e){ _charges++; return _bc(e); };`);
  for (let i = 0; i < 700; i++) g.tick(16);
  assertEq(g.eval('(function(){ let n=0; for(let r=t.r0-1;r<=t.r1+1;r++) for(let c=t.c0-1;c<=t.c1+1;c++) if(grid[r][c]===WALL) n++; return n; })()'), before, 'the charge did not carve in');
  assertEq(g.eval('trapInside(t,E.r,E.c)||trapInside(t,E.r-1,E.c-1)'), false, 'and he is not inside');
  // sent at the ring by hand, the charge ends there and he does not try again at once
  g.eval(`E.stunned=false; E.state='CHARGING'; E._pauseMs=0; E.moving=false; E.chargeDuration=8; E.chargePath=bresenhamLine(E.r,E.c,t.r0+2,t.c0+2).slice(1);`);
  for (let i = 0; i < 400; i++) g.tick(16);
  assertEq(g.eval('E.state'), 'HUNT', 'the charge was stopped');
  assert(g.eval('E._noChargeUntil>0'), 'at the ring');
  assertEq(g.eval('(function(){ let n=0; for(let r=t.r0-1;r<=t.r1+1;r++) for(let c=t.c0-1;c<=t.c1+1;c++) if(grid[r][c]===WALL) n++; return n; })()'), before, 'and still nothing carved');
});

test('statues: no Minotaur can path in, and the whole game runs with the player sealed inside', () => {
  const g = demo(4270);
  g.eval('P.invincible=true; walkIn();');
  assertEq(g.eval('t.sealed'), true);
  assertEq(g.eval('(function(){ const E=enemies[0]; return astar(E.r,E.c,t.r0+2,t.c0+2,null,false,2); })()') || null, null, 'no way in for a 2x2 body');
  for (let i = 0; i < 600; i++) g.tick(16);
  assertEq(g.eval('P.alive'), true);
  assertEq(g.eval('trapInside(t,P.r,P.c)'), true);
  assert(g.eval('enemies.every(E=>!trapInside(t,E.r,E.c))'));
});

test('statues: a player who leaves a sealed room some other way (a blink) finds it open and reset', () => {
  const g = demo(4280);
  g.eval('P.invincible=true; walkIn(); for(let i=0;i<300;i++) trapRoomsTick(16);');
  assert(g.eval('st.gas<st.gasMax'));
  g.eval('var o=t.doors[0].out; at(o[0],o[1]); trapRoomsTick(16); trapRoomsTick(16);');
  assertEq(g.eval('t.sealed'), false);
  assertEq(g.eval('st.gas'), g.eval('st.gasMax'), 'a fresh meter for the next visit');
  g.eval('walkIn();');
  assertEq(g.eval('t.sealed'), true, 'and it seals again');
});

test('statues: the prize is five tiles of gold or a rare Aegis, never a weapon', () => {
  const weapons = ['dynamite', 'stunbow', 'stunxbow', 'pickaxe', 'slayer', 'bow', 'crossbow', 'mine', 'noisemaker'];
  let gold = 0;
  for (let seed = 4290; seed < 4305; seed++) {
    const g = createGame({ seed });
    g.eval(`_trapDemo=true; _trapDemoOnly='statues'; tier=3; initGame();`);
    for (const t of JSON.parse(g.eval('JSON.stringify(trapRooms)'))) {
      for (const [r, c] of t.st.prize) {
        const its = JSON.parse(g.eval(`JSON.stringify(items.filter(i=>i.r===${r}&&i.c===${c}).map(i=>i.type))`));
        const pus = JSON.parse(g.eval(`JSON.stringify(powerupItems.filter(i=>i.r===${r}&&i.c===${c}).map(i=>i.type))`));
        assertEq(its.length + pus.length, 1, 'one prize a tile');
        for (const i of its) { assertEq(i, 'gold'); gold++; assert(!weapons.includes(i)); }
        for (const p of pus) assertEq(p, 'aegis');
      }
      const inside = JSON.parse(g.eval(`JSON.stringify(items.filter(i=>i.r>=${t.r0}&&i.r<=${t.r1}&&i.c>=${t.c0}&&i.c<=${t.c1}).map(i=>i.type))`));
      assert(inside.every(x => x === 'gold'), 'nothing else lies in the room');
    }
  }
  assert(gold >= 40, 'gold ' + gold);
});

test('statues: a half done puzzle survives a save: facings, the meter, the sealed door', () => {
  const g = demo(4310);
  g.eval('P.invincible=true; walkIn(); turn(0); turn(1); for(let i=0;i<120;i++) trapRoomsTick(16);');
  const want = g.eval('JSON.stringify(trapRoomsSave())');
  g.eval('trapRoomsLoad(JSON.parse(JSON.stringify(trapRoomsSave()))); t=trapRooms[0]; st=t.st;');
  assertEq(g.eval('JSON.stringify(trapRoomsSave())'), want);
  assertEq(g.eval('t.sealed'), true);
  const gas = g.eval('st.gas');
  g.eval('trapRoomsTick(16);');
  assert(Math.abs(gas - g.eval('st.gas') - 16) < 1e-6, 'the meter carries on');
  assertEq(g.eval('solve()>0&&(function(){ for(let k=0;k<5;k++) trapRoomsTick(16); return st.solved; })()'), true, 'and it can still be solved');
});

test('statues: draws every state without error; the clue is on the screen while he is in the room and the meter while sealed in', () => {
  const g = demo(4320);
  g.eval(`camX=Math.max(0,tx(t.c0)-200);camY=Math.max(0,ty(t.r0)-200); invalidateFloorCache(); P.invincible=true;
    globalThis._hud=0; var _fr=fogCtx.strokeRect; fogCtx.strokeRect=function(){ _hud++; return _fr&&_fr.apply(this,arguments); };
    at(st.entry[0],st.entry[1]); trapRoomsTick(16); drawAll();`);
  assertEq(g.eval('_hud'), 1, 'on the plaque tile: the clue panel, no meter yet');
  g.eval('_hud=0; var o=t.doors[0].out; at(o[0],o[1]); trapRoomsTick(16); drawAll();');
  assertEq(g.eval('_hud'), 0, 'nothing on the screen outside the room');
  g.eval('walkIn(); _hud=0; drawAll();');
  assertEq(g.eval('_hud'), 2, 'sealed in: the panel and the meter');
  g.eval('for(let i=0;i<200;i++){ trapRoomsTick(16); if(i%20===0) drawAll(); } beside(0); drawAll(); st.gas=st.gasMax*0.1; drawAll(); turn(0); drawAll();');
  g.eval('solve(); for(let k=0;k<5;k++) trapRoomsTick(16); _hud=0; drawAll();');
  assertEq(g.eval('st.solved'), true);
  assertEq(g.eval('_hud'), 0, 'gone once solved');
});

test('statues: a statue is solid but sight passes over it, so the room is not full of shadows', () => {
  const g = demo(4330);
  assertEq(g.eval('st.statues.every(s=>_trapGlass.has(s.r*COLS+s.c))'), true);
  assertEq(g.eval('_trapGlass.size'), g.eval('trapRooms.reduce((a,r)=>a+r.st.statues.length,0)'), 'only the statues');
  // a ray along a pillar row from one side of the room reaches the far side
  const r = JSON.parse(g.eval(`(function(){ const s=st.statues[0], horiz=(t.c1-t.c0)>(t.r1-t.r0);
    const src=_losSrc(4); _los.stamp=new Int32Array(ROWS*COLS); _los.tick++;
    const d=horiz?losCast(src,tx(t.c0),ty(s.r),1,0,T*30,false):losCast(src,tx(s.c),ty(t.r0),0,1,T*30,false);
    return JSON.stringify({d:d/T, len:horiz?t.c1-t.c0+1:t.r1-t.r0+1}); })()`));
  assert(Math.abs(r.d - (r.len - 0.5)) < 0.01, 'the ray stops at the far ring, not at the statue: ' + JSON.stringify(r));
  // a saved room brings the see-through cells back
  g.eval('trapRoomsLoad(JSON.parse(JSON.stringify(trapRoomsSave())));');
  assertEq(g.eval('trapRooms[0].st.statues.every(s=>_trapGlass.has(s.r*COLS+s.c))'), true);
});
