'use strict';
// arrow_wall.test.js: the Arrow Wall trap room (docs/HORNFALL_MASTER.md (TRAP_ROOMS_DESIGN) section 4).
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

function demo(seed, tier) {
  for (let s = seed; s < seed + 30; s++) {
    const g = createGame({ seed: s });
    g.eval(`_trapDemo=true; _trapDemoOnly='arrow_wall'; tier=${tier || 3}; totalRuns=0; initGame(); phase='PLAY';`);
    if (g.eval('trapRooms.length') > 0) return g;
  }
  throw new Error('no arrow wall in 30 seeds');
}
const room = g => JSON.parse(g.eval('JSON.stringify(trapRooms[0])'));

test('arrow wall: opens after 8 escapes, never on Tier I, and is a treasure room with one narrow door', () => {
  const g = createGame({ seed: 800 });
  g.eval('tier=3; dailyMode=false;');
  assertEq(g.eval('totalRuns=7; trapKindsOpen().arrow_wall'), undefined, 'closed at 7');
  assert(g.eval('totalRuns=8; trapKindsOpen().arrow_wall') > 0, 'open at 8');
  assertEq(g.eval('tier=1; totalRuns=40; trapKindsOpen().arrow_wall'), undefined, 'not on tier 1');
  const d = demo(801), t = room(d);
  assertEq(t.job, 'treasure'); assertEq(t.doors.length, 1); assertEq(t.doors[0].cells.length, 1);
  assert(t.st.plates.length >= 3, 'the floor has plates');
});

test('arrow wall: a plate-free path always runs from the door to every prize tile', () => {
  for (let seed = 810; seed < 830; seed++) {
    const g = demo(seed, 2 + (seed % 4));
    for (const t of JSON.parse(g.eval('JSON.stringify(trapRooms)'))) {
      const plate = new Set(t.st.plates.map(p => p.r * 1000 + p.c));
      const d = t.doors[0], inw = { n: [1, 0], s: [-1, 0], w: [0, 1], e: [0, -1] }[d.side];
      const start = [d.cells[0][0] + inw[0], d.cells[0][1] + inw[1]];
      assert(!plate.has(start[0] * 1000 + start[1]), `seed ${seed}: the first tile inside is not a plate`);
      const seen = new Set([start[0] * 1000 + start[1]]), q = [start];
      while (q.length) {
        const [r, c] = q.pop();
        for (const [dr, dc] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
          const nr = r + dr, nc = c + dc, k = nr * 1000 + nc;
          if (nr < t.r0 || nr > t.r1 || nc < t.c0 || nc > t.c1 || plate.has(k) || seen.has(k)) continue;
          seen.add(k); q.push([nr, nc]);
        }
      }
      assertEq(t.st.prize.length, 3, 'three prize tiles');
      for (const p of t.st.prize) {
        assert(seen.has(p[0] * 1000 + p[1]), `seed ${seed}: prize ${p} reachable without a plate`);
        assert(t.r0 <= p[0] && p[0] <= t.r1 && t.c0 <= p[1] && p[1] <= t.c1, 'prize inside the room');
      }
      for (const p of t.st.plates) {
        const ringCell = p.sr < t.r0 || p.sr > t.r1 || p.sc < t.c0 || p.sc > t.c1;
        assert(ringCell, 'the slit is in the ring');
        assert(!d.cells.some(x => x[0] === p.sr && x[1] === p.sc), 'never in the doorway');
        assert(Math.abs(p.dr) + Math.abs(p.dc) === 1, 'one direction');
        // the lane crosses the room: it starts in line with the plate
        assert(p.dc ? p.sr === p.r : p.sc === p.c, 'slit in line with its plate');
      }
    }
  }
});

test('arrow wall: walking the safe path sets off nothing', () => {
  const g = demo(840);
  g.eval(`var t=trapRooms[0]; var plates=new Set(t.st.plates.map(p=>p.r*1000+p.c)); P.invincible=false;
    var q=[[t.r0,t.c0]],seen={}; `);
  // walk every non-plate tile of the room in turn (a flood from the door tile)
  const ok = g.eval(`(function(){ const d=t.doors[0], inw={n:[1,0],s:[-1,0],w:[0,1],e:[0,-1]}[d.side];
    let cur=[d.cells[0][0]+inw[0],d.cells[0][1]+inw[1]], todo=[cur], seen=new Set([cur[0]*1000+cur[1]]), steps=0;
    while(todo.length){ const [r,c]=todo.pop(); P.r=r;P.c=c;P.rx=tx(c);P.ry=ty(r); trapRoomsTick(16); steps++;
      for(const [dr,dc] of [[0,1],[0,-1],[1,0],[-1,0]]){ const nr=r+dr,nc=c+dc,k=nr*1000+nc;
        if(nr<t.r0||nr>t.r1||nc<t.c0||nc>t.c1||plates.has(k)||seen.has(k)) continue; seen.add(k); todo.push([nr,nc]); } }
    for(let i=0;i<200;i++) trapRoomsTick(16);
    return JSON.stringify({steps,arrows:t.st.arrows.length,tell:t.st.plates.filter(p=>p.t>=0||p.cd>0).length,alive:P.alive}); })()`);
  const r = JSON.parse(ok);
  assert(r.steps > 3, 'walked');
  assertEq(r.arrows, 0); assertEq(r.tell, 0, 'no plate was pressed'); assertEq(r.alive, true);
});

function press(g, i) {
  g.eval(`globalThis._played=[]; var _ps=playSoundAt; playSoundAt=function(n){ _played.push(n); }; globalThis._noise=[]; loudNoise=function(r,c,rg){ _noise.push(rg); };
    var t=trapRooms[0]; var pl=t.st.plates[${i || 0}]; P.invincible=false; P.hp=1; P.r=pl.r;P.c=pl.c;P.rx=tx(pl.c);P.ry=ty(pl.r); trapRoomsTick(16);`);
}

test('arrow wall: a plate clicks, then fires after the tell, loudly, and reloads', () => {
  const g = demo(850);
  press(g, 0);
  assert(g.eval('pl.t>0'), 'the tell is running');
  assert(g.eval('_played.includes("plate_click")'), 'click');
  assertEq(g.eval('t.st.arrows.length'), 0, 'no arrow yet');
  g.eval('P.r=t.doors[0].out[0];P.c=t.doors[0].out[1];P.rx=tx(P.c);P.ry=ty(P.r);'); // step off and out of the way
  g.eval('for(let i=0;i<30;i++) trapRoomsTick(16);'); // 480 ms, under the tell of tier 3
  assertEq(g.eval('t.st.arrows.length'), 0, 'still telling at 480 ms');
  g.eval('for(let i=0;i<12;i++) trapRoomsTick(16);');
  assertEq(g.eval('t.st.arrows.length'), 1, 'fired');
  assert(g.eval('_played.includes("arrow_shot")'));
  assertEq(g.eval('_noise.length'), 1); assertEq(g.eval('_noise[0]'), 14, 'trap noise range');
  assert(g.eval('pl.cd>0'), 'reloading');
  // standing on it while it reloads does nothing
  g.eval(`P.r=pl.r;P.c=pl.c;P.rx=tx(pl.c);P.ry=ty(pl.r); var n0=t.st.arrows.length; trapRoomsTick(16);`);
  assertEq(g.eval('pl.t'), -1, 'no second tell while reloading');
  // it reloads
  g.eval('P.r=t.doors[0].out[0];P.c=t.doors[0].out[1];P.rx=tx(P.c);P.ry=ty(P.r); for(let i=0;i<200;i++) trapRoomsTick(16);');
  assertEq(g.eval('pl.cd'), 0); assertEq(g.eval('t.st.arrows.length'), 0, 'the arrow left the room');
});

test('arrow wall: an arrow kills a player left in its lane, and misses one who stepped aside', () => {
  const g = demo(860);
  press(g, 0);
  // stay put: the arrow comes down the lane
  g.eval('for(let i=0;i<200&&P.alive;i++) trapRoomsTick(16);');
  assertEq(g.eval('P.alive'), false, 'hit at 1 HP');
  assertEq(g.eval('t.hurt'), 1);
  const h = demo(861);
  press(h, 0);
  h.eval(`var sr=pl.dc?pl.r:pl.r, off=pl.dc?[pl.r+(pl.r<t.r1?1:-1),pl.c]:[pl.r,pl.c+(pl.c<t.c1?1:-1)]; P.r=off[0];P.c=off[1];P.rx=tx(off[1]);P.ry=ty(off[0]);
    for(let i=0;i<200;i++) trapRoomsTick(16);`);
  assertEq(h.eval('P.alive'), true, 'a step to the side is enough');
  assertEq(h.eval('t.st.arrows.length'), 0);
  // an invincible player is not hurt
  const k = demo(862);
  press(k, 0);
  k.eval('P.invincible=true; for(let i=0;i<200;i++) trapRoomsTick(16);');
  assertEq(k.eval('P.alive'), true);
});

test('arrow wall: the tell is never under half a second and gets shorter on later tiers', () => {
  const g = createGame({ seed: 870 });
  const tells = [2, 3, 4, 5, 6].map(t => g.eval(`tier=${t}; arrowTellMs()`));
  assert(tells.every(x => x >= 520), 'at least 520 ms: ' + tells);
  assert(tells[0] > tells[3], 'shorter on tier 5');
  assertEq(tells[3], tells[4], 'floor holds past tier 5');
});

test('arrow wall: the prize is gold (richer than a vault pile) and an occasional Aegis, never a weapon', () => {
  let gold = 0, aegis = 0, rooms = 0; const amounts = [];
  const weapons = ['dynamite', 'stunbow', 'stunxbow', 'pickaxe', 'slayer', 'bow', 'crossbow', 'mine', 'noisemaker'];
  for (let seed = 880; seed < 910; seed++) {
    const g = createGame({ seed });
    g.eval(`_trapDemo=true; _trapDemoOnly='arrow_wall'; tier=3; initGame();`);
    for (const t of JSON.parse(g.eval('JSON.stringify(trapRooms)'))) {
      rooms++;
      for (const [r, c] of t.st.prize) {
        const its = JSON.parse(g.eval(`JSON.stringify(items.filter(i=>i.r===${r}&&i.c===${c}).map(i=>({type:i.type,amount:i.amount})))`));
        const pus = JSON.parse(g.eval(`JSON.stringify(powerupItems.filter(i=>i.r===${r}&&i.c===${c}).map(i=>i.type))`));
        assertEq(its.length + pus.length, 1, 'one prize per tile');
        for (const i of its) { assertEq(i.type, 'gold'); gold++; amounts.push(i.amount); assert(i.amount >= 5 && i.amount % 5 === 0, 'amount ' + i.amount); }
        for (const p of pus) { assertEq(p, 'aegis'); aegis++; }
        assert(!its.some(i => weapons.includes(i.type)), 'no weapon');
      }
    }
  }
  assert(rooms >= 15, 'rooms ' + rooms); assert(gold > aegis * 3, `gold ${gold} aegis ${aegis}`);
  assert(aegis >= 1, 'an Aegis turns up now and then');
  const avg = amounts.reduce((a, b) => a + b, 0) / amounts.length;
  assert(avg > 40, 'richer than a vault pile (about 37): ' + avg.toFixed(0));
});

test('arrow wall: taking the whole prize clears the room, but the plates stay live', () => {
  const g = demo(920);
  g.eval(`var t=trapRooms[0]; P.r=t.r0+1;P.c=t.c0+1; t.entered=true; trapRoomsTick(16);`);
  assertEq(g.eval('t.cleared'), false);
  g.eval(`items=items.filter(i=>!t.st.prize.some(p=>p[0]===i.r&&p[1]===i.c)); powerupItems=powerupItems.filter(i=>!t.st.prize.some(p=>p[0]===i.r&&p[1]===i.c)); trapRoomsTick(16);`);
  assertEq(g.eval('t.cleared'), true);
  assertEq(g.eval('trapArmed(t)'), true, 'still armed');
});

test('arrow wall: plates and arrows in flight survive a save', () => {
  const g = demo(930);
  press(g, 1);
  g.eval('P.invincible=true; for(let i=0;i<42;i++) trapRoomsTick(16);');
  const want = g.eval('JSON.stringify(trapRoomsSave())');
  assert(g.eval('trapRooms[0].st.arrows.length>0||trapRooms[0].st.plates.some(p=>p.t>=0)'), 'something is mid-flight');
  g.eval('trapRoomsLoad(JSON.parse(JSON.stringify(trapRoomsSave())))');
  assertEq(g.eval('JSON.stringify(trapRoomsSave())'), want);
});

test('arrow wall: a Minotaur is not hurt by it, and pays a small path cost and slows inside', () => {
  const g = demo(940);
  g.eval('var t=trapRooms[0]; var E=enemies[0]; E.r=t.r0+2;E.c=t.c0+2; E.alive=true;');
  assertEq(g.eval('trapMinoCost(t.r0+2,t.c0+2)'), 4); assertEq(g.eval('trapMinoSpeed(E)'), 0.8);
  g.eval(`var pl=t.st.plates[0]; E.r=pl.r;E.c=pl.c; for(let i=0;i<100;i++) trapRoomsTick(16);`);
  assertEq(g.eval('pl.t'), -1, 'only the player presses plates');
});

test('arrow wall: draws every state without error', () => {
  const g = demo(950);
  press(g, 0);
  g.eval(`t.st.arrows.push({x:tx(t.c0+2),y:ty(t.r0+2),dx:1,dy:0}); camX=Math.max(0,P.rx-200);camY=Math.max(0,P.ry-200); invalidateFloorCache(); drawAll();`);
  g.eval('for(let i=0;i<60;i++) trapRoomsTick(16); drawAll();');
});
