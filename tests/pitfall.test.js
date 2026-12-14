'use strict';
// pitfall.test.js: the Pitfall trap room (docs/HORNFALL_MASTER.md (TRAP_ROOMS_DESIGN) sections 4 and 17).
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

function demo(seed, tier) {
  for (let s = seed; s < seed + 60; s++) {
    const g = createGame({ seed: s });
    g.eval(`_trapDemo=true; _trapDemoOnly='pitfall'; tier=${tier || 3}; totalRuns=0; initGame(); phase='PLAY';`);
    if (g.eval('trapRooms.length') > 0) return g;
  }
  throw new Error('no pitfall in 60 seeds');
}
const room = g => JSON.parse(g.eval('JSON.stringify(trapRooms[0])'));
// put the player on a tile, as the game does (nearest cell and pixel centre)
const stand = (g, r, c) => g.eval(`P.r=${r};P.c=${c};P.rx=tx(${c});P.ry=ty(${r});`);
const hollowOf = g => JSON.parse(g.eval('JSON.stringify(trapRooms[0].st.tiles.find(t=>t.k===2))'));

test('pitfall: opens after 16 escapes, never on Tier I, and is a treasure room with one narrow door', () => {
  const g = createGame({ seed: 3100 });
  g.eval('tier=3; dailyMode=false;');
  assertEq(g.eval('totalRuns=15; trapKindsOpen().pitfall'), undefined, 'closed at 15');
  assert(g.eval('totalRuns=16; trapKindsOpen().pitfall') > 0, 'open at 16');
  assertEq(g.eval('tier=1; totalRuns=40; trapKindsOpen().pitfall'), undefined, 'not on tier 1');
  const t = room(demo(3101));
  assertEq(t.job, 'treasure'); assertEq(t.doors.length, 1); assertEq(t.doors[0].cells.length, 1);
  assert(t.st.tiles.some(x => x.k === 2), 'there is at least one hollow tile');
});

test('pitfall: a path of solid tiles always runs from the door to every prize tile', () => {
  for (let seed = 3110; seed < 3135; seed++) {
    const g = demo(seed, 2 + (seed % 4)), t = room(g);
    const bad = new Set(t.st.tiles.filter(x => x.k >= 2).map(x => x.r * 1000 + x.c));
    const d = t.doors[0], inw = { n: [1, 0], s: [-1, 0], w: [0, 1], e: [0, -1] }[d.side];
    const start = [d.cells[0][0] + inw[0], d.cells[0][1] + inw[1]];
    assertEq(JSON.stringify(t.st.start), JSON.stringify(start), 'the climb out lands on the first tile inside');
    assert(!bad.has(start[0] * 1000 + start[1]), 'the first tile is solid');
    const seen = new Set([start[0] * 1000 + start[1]]), q = [start];
    while (q.length) {
      const [r, c] = q.pop();
      for (const [dr, dc] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        const nr = r + dr, nc = c + dc, k = nr * 1000 + nc;
        if (nr < t.r0 || nr > t.r1 || nc < t.c0 || nc > t.c1 || bad.has(k) || seen.has(k)) continue;
        seen.add(k); q.push([nr, nc]);
      }
    }
    assertEq(t.st.prize.length, 3);
    for (const p of t.st.prize) assert(seen.has(p[0] * 1000 + p[1]), `seed ${seed}: prize ${p} reachable over solid tiles`);
  }
});

test('pitfall: walking the solid path in and out never sets anything off', () => {
  const g = demo(3140);
  const r = JSON.parse(g.eval(`(function(){ const t=trapRooms[0]; const bad=new Set(t.st.tiles.filter(x=>x.k>=2).map(x=>x.r*1000+x.c));
    P.invincible=false; P.hp=1; P.alive=true; let n=0;
    const d=t.doors[0], inw={n:[1,0],s:[-1,0],w:[0,1],e:[0,-1]}[d.side];
    let todo=[[d.cells[0][0]+inw[0],d.cells[0][1]+inw[1]]], seen=new Set([todo[0][0]*1000+todo[0][1]]);
    while(todo.length){ const [r,c]=todo.pop(); P.r=r;P.c=c;P.rx=tx(c);P.ry=ty(r); trapRoomsTick(16); n++;
      for(const [dr,dc] of [[0,1],[0,-1],[1,0],[-1,0]]){ const nr=r+dr,nc=c+dc,k=nr*1000+nc; if(nr<t.r0||nr>t.r1||nc<t.c0||nc>t.c1||bad.has(k)||seen.has(k)) continue; seen.add(k); todo.push([nr,nc]); } }
    for(let i=0;i<200;i++) trapRoomsTick(16);
    return JSON.stringify({n,alive:P.alive,crumbling:t.st.tiles.filter(x=>x.k>=3).length}); })()`));
  assert(r.n > 4); assertEq(r.alive, true); assertEq(r.crumbling, 0);
});

test('pitfall: a hollow tile crumbles after a tell of at least half a second; stepping off in time is safe and leaves a hole', () => {
  const g = demo(3150);
  const h = hollowOf(g);
  g.eval(`globalThis._played=[]; playSoundAt=function(n){ _played.push(n); }; P.invincible=false; P.hp=1; P.alive=true;`);
  stand(g, h.r, h.c); g.eval('trapRoomsTick(16);');
  assertEq(g.eval(`pitTile(trapRooms[0],${h.r},${h.c}).k`), 3, 'crumbling');
  assert(g.eval('_played.includes("pit_crack")'), 'it cracks');
  const tell = g.eval(`pitTile(trapRooms[0],${h.r},${h.c}).t`);
  assert(tell >= 520, 'tell ' + tell);
  g.eval('for(let i=0;i<25;i++) trapRoomsTick(16);'); // 400 ms and still standing on it
  assertEq(g.eval('P.alive'), true, 'nothing yet at 400 ms');
  const st0 = JSON.parse(g.eval('JSON.stringify(trapRooms[0].st.start)'));
  stand(g, st0[0], st0[1]);
  g.eval('for(let i=0;i<60;i++) trapRoomsTick(16);');
  assertEq(g.eval(`pitTile(trapRooms[0],${h.r},${h.c}).k`), 4, 'a hole now');
  assertEq(g.eval('P.alive'), true, 'and the player is fine');
  // walking into the hole is a fall
  stand(g, h.r, h.c); g.eval('trapRoomsTick(16);');
  assertEq(g.eval('P.alive'), false, 'a hole is a fall (1 HP)');
  assertEq(g.eval('trapRooms[0].hurt'), 1);
});

test('pitfall: staying on a hollow tile drops you; with a spare hit point you climb out, held still, loudly', () => {
  const g = demo(3160);
  const h = hollowOf(g);
  g.eval(`globalThis._noise=[]; loudNoise=function(r,c,rg){ _noise.push(rg); }; P.invincible=false; P.hp=2; P.alive=true;`);
  stand(g, h.r, h.c);
  g.eval('for(let i=0;i<60&&!trapRooms[0].st.fall;i++) trapRoomsTick(16);');
  assertEq(g.eval('P.alive'), true, 'one hit point left');
  assertEq(g.eval('P.hp'), 1);
  assert(g.eval('trapRooms[0].st.fall&&trapRooms[0].st.fall.t>2000'), 'the climb has begun');
  assertEq(g.eval('_trapLockMs>2000'), true, 'movePlayer is held');
  assertEq(g.eval('_noise.length'), 1); assertEq(g.eval('_noise[0]'), Math.round(14 * 0.8));
  // held still: movePlayer moves nothing
  g.eval(`phase='PLAY'; JOY.active=true; JOY.dx=1; JOY.dy=0; var rx0=P.rx; movePlayer(16);`);
  assertEq(g.eval('P.rx'), g.eval('rx0'), 'cannot walk while climbing');
  g.eval('for(let i=0;i<150;i++) trapRoomsTick(16);'); // 2.4 s
  assertEq(g.eval('_trapLockMs'), 0, 'free again');
  const st0 = JSON.parse(g.eval('JSON.stringify(trapRooms[0].st.start)'));
  assertEq(g.eval('P.r'), st0[0]); assertEq(g.eval('P.c'), st0[1]);
  g.eval('JOY.active=false;');
});

test('pitfall: an invincible player does not fall', () => {
  const g = demo(3170);
  const h = hollowOf(g);
  g.eval('P.invincible=true; P.alive=true;');
  stand(g, h.r, h.c);
  g.eval('for(let i=0;i<100;i++) trapRoomsTick(16);');
  assertEq(g.eval('P.alive'), true); assertEq(g.eval('trapRooms[0].st.fall'), null);
});

test('pitfall: the tell is never under half a second and gets shorter on later tiers', () => {
  const g = createGame({ seed: 3180 });
  const tells = [2, 3, 4, 5, 6].map(t => g.eval(`tier=${t}; pitTellMs()`));
  assert(tells.every(x => x >= 520), '' + tells); assert(tells[0] > tells[3]); assertEq(tells[3], tells[4]);
});

test('pitfall: the prize is gold or an Aegis on the three far tiles, never a weapon, and taking it clears the room', () => {
  const g = demo(3190);
  const t = room(g);
  const loot = JSON.parse(g.eval(`JSON.stringify(items.concat(powerupItems).filter(i=>trapRooms[0].st.prize.some(p=>p[0]===i.r&&p[1]===i.c)))`));
  assertEq(loot.length, 3);
  assert(loot.every(i => i.type === 'gold' || i.type === 'aegis'), JSON.stringify(loot.map(i => i.type)));
  g.eval(`var t=trapRooms[0]; t.entered=true; trapRoomsTick(16);`);
  assertEq(g.eval('t.cleared'), false);
  g.eval(`items=items.filter(i=>!t.st.prize.some(p=>p[0]===i.r&&p[1]===i.c)); powerupItems=powerupItems.filter(i=>!t.st.prize.some(p=>p[0]===i.r&&p[1]===i.c)); trapRoomsTick(16);`);
  assertEq(g.eval('t.cleared'), true); assertEq(g.eval('trapArmed(t)'), true, 'the floor is still hollow');
});

test('pitfall: crumbling tiles, holes and a climb in progress survive a save', () => {
  const g = demo(3200);
  const h = hollowOf(g);
  g.eval('P.invincible=false; P.hp=2; P.alive=true;');
  stand(g, h.r, h.c); g.eval('trapRoomsTick(16); for(let i=0;i<10;i++) trapRoomsTick(16);');
  let want = g.eval('JSON.stringify(trapRoomsSave())');
  assert(g.eval('trapRooms[0].st.tiles.some(t=>t.k===3)'), 'mid crumble');
  g.eval('trapRoomsLoad(JSON.parse(JSON.stringify(trapRoomsSave())))');
  assertEq(g.eval('JSON.stringify(trapRoomsSave())'), want);
  g.eval('for(let i=0;i<60&&!trapRooms[0].st.fall;i++) trapRoomsTick(16);');
  assert(g.eval('trapRooms[0].st.fall'), 'fell');
  want = g.eval('JSON.stringify(trapRoomsSave())');
  g.eval('_trapLockMs=0; trapRoomsLoad(JSON.parse(JSON.stringify(trapRoomsSave())))');
  assertEq(g.eval('JSON.stringify(trapRoomsSave())'), want);
  assert(g.eval('_trapLockMs>1500'), 'the climb carries on after a reload');
});

test('pitfall: a Minotaur is not hurt, pays a small path cost, and does not set tiles off', () => {
  const g = demo(3210);
  g.eval('var t=trapRooms[0]; var E=enemies[0]; E.alive=true; E.r=t.r0+1;E.c=t.c0+1;');
  assertEq(g.eval('trapMinoCost(t.r0+1,t.c0+1)'), 3); assertEq(g.eval('trapMinoSpeed(E)'), 0.85);
  const h = hollowOf(g); g.eval(`E.r=${h.r};E.c=${h.c}; P.r=2;P.c=2; for(let i=0;i<100;i++) trapRoomsTick(16);`);
  assertEq(g.eval(`pitTile(t,${h.r},${h.c}).k`), 2, 'only the player sets a tile off');
});

test('pitfall: draws every state without error', () => {
  const g = demo(3220);
  const h = hollowOf(g);
  g.eval(`P.invincible=true; camX=Math.max(0,tx(trapRooms[0].c0)-200);camY=Math.max(0,ty(trapRooms[0].r0)-200); invalidateFloorCache(); drawAll();`);
  stand(g, h.r, h.c);
  g.eval(`P.invincible=false;P.hp=3; for(let i=0;i<120;i++){ trapRoomsTick(16); if(i%30===0) drawAll(); }`);
});
