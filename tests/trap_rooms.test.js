'use strict';
// trap_rooms.test.js: the trap room framework (docs/HORNFALL_MASTER.md (TRAP_ROOMS_DESIGN)). Kinds here are test kinds.
const { createGame, makeStorage } = require('./env');
const { test, assert, assertEq } = require('./t');

// The real kinds (arrow_wall...) are removed here so these tests exercise the framework alone with test kinds.
const CLEAN = `for(const k of Object.keys(TRAP_KINDS)) if(!TRAP_KINDS[k].dev) delete TRAP_KINDS[k];`;
function fresh(opts) { const g = createGame(opts); g.eval(CLEAN); return g; }

const KIND_T = `registerTrapKind({id:'t_treasure',name:'TEST HOARD',desc:'A TEST',job:'treasure',size:[5,6],unlock:0,minTier:2,
  build:function(room){ room.objs.push({t:'plate',r:room.r0+1,c:room.c0+1}); room.st.n=0; }});`;
const KIND_S = `registerTrapKind({id:'t_short',name:'TEST PASSAGE',job:'shortcut',size:[5,7],unlock:0,minTier:2});`;

function game(seed, kinds, tier, extra) {
  const g = fresh({ seed });
  g.eval(`${kinds || ''}; HEAVY_DOOR_CHANCE=0; tier=${tier || 3}; totalRuns=30; ${extra || ''}; initGame();`);
  return g;
}
const rooms = g => JSON.parse(g.eval('JSON.stringify(trapRooms)'));

test('trap rooms: with no kind open the maze is exactly what it was', () => {
  const a = fresh({ seed: 501 }); a.eval('tier=4; totalRuns=30; initGame();');
  const b = fresh({ seed: 501 }); b.eval('tier=4; totalRuns=30; stampTrapRooms=function(){ return false; }; initGame();');
  assertEq(a.eval('trapRooms.length'), 0);
  assertEq(a.eval(`grid.map(r=>r.join('')).join('|')`), b.eval(`grid.map(r=>r.join('')).join('|')`), 'same walls');
  assertEq(a.eval('JSON.stringify(items.map(i=>[i.r,i.c,i.type]))'), b.eval('JSON.stringify(items.map(i=>[i.r,i.c,i.type]))'), 'same items');
  assertEq(a.eval('JSON.stringify(enemies.map(e=>[e.r,e.c,e.variant]))'), b.eval('JSON.stringify(enemies.map(e=>[e.r,e.c,e.variant]))'), 'same Minotaurs');
});

test('trap rooms: a treasure room is walled, has one narrow door and is never on the only way out', () => {
  let made = 0;
  for (let seed = 510; seed < 530; seed++) {
    const g = game(seed, KIND_T, 3);
    for (const t of rooms(g)) {
      made++;
      assertEq(t.doors.length, 1, 'one door'); assertEq(t.doors[0].cells.length, 1, 'one cell wide');
      const ok = JSON.parse(g.eval(`(function(){ const t=trapRooms[${t.id}]; const door=new Set(t.doors.flatMap(d=>d.cells.map(x=>x[0]*COLS+x[1])));
        let ring=true, inside=true;
        for(let r=t.r0-1;r<=t.r1+1;r++) for(let c=t.c0-1;c<=t.c1+1;c++){
          const edge=(r<t.r0||r>t.r1||c<t.c0||c>t.c1);
          if(edge){ if(door.has(r*COLS+c)){ if(grid[r][c]!==FLOOR) ring=false; } else if(grid[r][c]!==WALL) ring=false; }
          else if(grid[r][c]!==FLOOR) inside=false;
        }
        // wall every room's doors, then the exit, the key and every item must still be reachable from the player
        const vOpen=!vaultRect||flood(P.r,P.c).has(vaultRect.r0*COLS+vaultRect.c0);
        const all=trapRooms.flatMap(q=>q.doors.flatMap(d=>d.cells));
        all.forEach(x=>grid[x[0]][x[1]]=WALL);
        const f=flood(P.r,P.c); const free=f.has(EXIT.r*COLS+EXIT.c);
        const keyOk=items.concat(powerupItems).filter(i=>!vaultRect||!(i.r>=vaultRect.r0&&i.r<=vaultRect.r1&&i.c>=vaultRect.c0&&i.c<=vaultRect.c1)).every(i=>f.has(i.r*COLS+i.c));
        const vaultOk=!vOpen||!vaultRect||f.has(vaultRect.r0*COLS+vaultRect.c0);
        all.forEach(x=>grid[x[0]][x[1]]=FLOOR);
        const dS=_trapRectDist(P.spawnR,P.spawnC,t.r0,t.c0,t.r1,t.c1), dE=_trapRectDist(EXIT.r,EXIT.c,t.r0,t.c0,t.r1,t.c1);
        const stuff=items.concat(powerupItems).filter(i=>trapRoomAt(i.r,i.c)).length;
        const foes=enemies.filter(e=>trapRoomNear(e.r,e.c,0)).length;
        const reach=flood(P.r,P.c).has(t.r0*COLS+t.c0);
        return JSON.stringify({ring,inside,free,keyOk,vaultOk,dS,dE,stuff,foes,reach}); })()`));
      assert(ok.ring, `seed ${seed}: the ring is wall except the door`);
      assert(ok.inside, 'the inside is floor');
      assert(ok.free, `seed ${seed}: the exit is reachable with the room walled off`);
      assert(ok.keyOk, `seed ${seed}: so is every item and the key`);
      assert(ok.vaultOk, `seed ${seed}: and the vault`);
      assert(ok.dS >= 10 && ok.dE >= 10, `not near the start (${ok.dS}) or the exit (${ok.dE})`);
      assertEq(ok.stuff, 0, 'no maze item lands in a room'); assertEq(ok.foes, 0, 'no Minotaur is born in one');
      assert(ok.reach, 'the player can walk in');
      assertEq(t.objs.length, 1, 'build ran');
    }
  }
  assert(made >= 14, `most mazes get their room (${made} of 20)`);
});

test('trap rooms: a shortcut room has two wide doors on opposite sides, a Minotaur fits, and the way round is long', () => {
  let made = 0;
  for (let seed = 540; seed < 560; seed++) {
    const g = game(seed, KIND_S, 3);
    for (const t of rooms(g)) {
      made++;
      assertEq(t.doors.length, 2); assert(t.doors.every(d => d.cells.length === 2), 'two cells wide');
      const pair = t.doors.map(d => d.side).sort().join('');
      assert(pair === 'ns' || pair === 'ew', 'opposite sides: ' + pair);
      const r = JSON.parse(g.eval(`(function(){ const t=trapRooms[${t.id}], a=t.doors[0].out, b=t.doors[1].out;
        const cells=t.doors.flatMap(d=>d.cells);
        const through=astar(a[0],a[1],b[0],b[1],null,false,1).length;
        const A=nearestValid2x2(a[0]+1,a[1]+1,a[0],a[1]), B=nearestValid2x2(b[0]+1,b[1]+1,b[0],b[1]);
        const same=comp2x2(A[0],A[1])===comp2x2(B[0],B[1]);
        let bodyIn=false; for(let r=t.r0+1;r<=t.r1;r++) for(let c=t.c0+1;c<=t.c1;c++) if(comp2x2(r,c)===comp2x2(A[0],A[1])) bodyIn=true;
        const cellsAll=trapRooms.flatMap(q=>q.doors.flatMap(d=>d.cells)); cellsAll.forEach(x=>grid[x[0]][x[1]]=WALL); invalidateFloorCache();
        const round=astar(a[0],a[1],b[0],b[1],null,false,1);
        cellsAll.forEach(x=>grid[x[0]][x[1]]=FLOOR); invalidateFloorCache();
        return JSON.stringify({through,round:round?round.length:-1,same,bodyIn}); })()`));
      assert(r.round >= 24, `seed ${seed}: the way round is long (${r.round})`);
      assert(r.through < r.round, 'the room is the shorter way');
      assert(r.bodyIn, `seed ${seed}: a 2x2 body can get inside from the maze`);
    }
  }
  assert(made >= 8, `shortcut rooms are placed often enough (${made} of 20)`);
});

test('trap rooms: none on Tier I, in the Endless Siege, Hunter Mode or the tutorial; count grows with the tier', () => {
  assertEq(game(570, KIND_T, 1).eval('trapRooms.length'), 0, 'tier 1');
  const g = fresh({ seed: 571 });
  g.eval(`${KIND_T}; tier=4; totalRuns=30;`);
  assertEq(g.eval('tier=1; trapRoomCount()'), 0);
  assertEq(g.eval('tier=2; trapRoomCount()'), 1);
  assertEq(g.eval('tier=3; trapRoomCount()'), 1);
  assertEq(g.eval('tier=4; trapRoomCount()'), 2);
  assertEq(g.eval('tier=5; COLS=87; trapRoomCount()'), 3);
  assertEq(g.eval('endlessMode=true; Object.keys(trapKindsOpen()).length'), 0, 'endless');
  assertEq(g.eval('endlessMode=false; hunterMode=true; Object.keys(trapKindsOpen()).length'), 0, 'hunter');
  assertEq(g.eval('hunterMode=false; tutorialMode=true; Object.keys(trapKindsOpen()).length'), 0, 'tutorial');
  assertEq(g.eval('tutorialMode=false; Object.keys(trapKindsOpen()).length'), 1);
});

test('trap rooms: a kind opens after its escapes and ramps in; the Daily uses every kind; test chambers need the address flag', () => {
  const g = fresh({ seed: 572 });
  g.eval(`registerTrapKind({id:'t_late',name:'LATE',job:'treasure',size:[5,5],unlock:8,minTier:2}); tier=3;`);
  assertEq(g.eval('totalRuns=7; trapKindsOpen().t_late'), undefined, 'closed at 7');
  const a = g.eval('totalRuns=8; trapKindsOpen().t_late'), b = g.eval('totalRuns=9; trapKindsOpen().t_late'), c = g.eval('totalRuns=11; trapKindsOpen().t_late');
  assert(a > 0 && a < b && b < c, `ramps ${a} ${b} ${c}`); assertEq(c, 1);
  assertEq(g.eval('totalRuns=0; dailyMode=true; trapKindsOpen().t_late'), 1, 'daily');
  assertEq(g.eval('dailyMode=false; trapKindsOpen().demo_treasure'), undefined, 'no test chamber without the flag');
  assertEq(g.eval('_trapDemo=true; tier=1; trapKindsOpen().demo_treasure'), 1);
  assertEq(g.eval('trapRoomCount()'), 2);
  assertEq(g.eval('dailyMode=true; trapKindsOpen().demo_treasure'), undefined, 'never in the Daily');
});

test('trap rooms: the same seed gives the same rooms', () => {
  const a = game(580, KIND_T + KIND_S, 4), b = game(580, KIND_T + KIND_S, 4);
  assert(a.eval('trapRooms.length') > 0);
  assertEq(a.eval('JSON.stringify(trapRoomsSave())'), b.eval('JSON.stringify(trapRoomsSave())'));
});

test('trap rooms: rooms keep clear of each other and of the vault', () => {
  for (let seed = 590; seed < 600; seed++) {
    const g = game(seed, KIND_T + KIND_S, 5);
    const r = JSON.parse(g.eval(`JSON.stringify({rooms:trapRooms.map(t=>[t.r0,t.c0,t.r1,t.c1]),v:vaultRect})`));
    const apart = (a, b, m) => a[2] + m < b[0] || a[0] - m > b[2] || a[3] + m < b[1] || a[1] - m > b[3];
    for (let i = 0; i < r.rooms.length; i++) {
      for (let j = i + 1; j < r.rooms.length; j++) assert(apart(r.rooms[i], r.rooms[j], 4), 'rooms apart');
      if (r.v) assert(apart(r.rooms[i], [r.v.r0, r.v.c0, r.v.r1, r.v.c1], 3), 'clear of the vault');
    }
  }
});

function withRoom(seed, kinds, tier) {
  for (let s = seed; s < seed + 20; s++) { const g = game(s, kinds, tier || 3); if (g.eval('trapRooms.length') > 0) return g; }
  throw new Error('no room in 20 seeds');
}

test('trap rooms: walking in and out calls the kind, a doorway is not inside, and the first meeting is named once', () => {
  const g = withRoom(600, `registerTrapKind({id:'t_hook',name:'HOOK ROOM',desc:'WATCH THE FLOOR',job:'treasure',size:[5,6],unlock:0,
    onEnter:function(t){ t.st.in=(t.st.in||0)+1; }, onLeave:function(t){ t.st.out=(t.st.out||0)+1; }, update:function(t,dt){ t.st.ms=(t.st.ms||0)+dt; }});`);
  g.eval(`globalThis._toasts=[]; showToast=function(m){ _toasts.push(m); }; var t=trapRooms[0]; var d=t.doors[0].cells[0];`);
  g.eval(`P.r=d[0];P.c=d[1]; trapRoomsTick(16);`);
  assertEq(g.eval('t.st.in||0'), 0, 'the doorway is not inside');
  g.eval(`P.r=t.r0+2;P.c=t.c0+2; trapRoomsTick(16);`);
  assertEq(g.eval('t.st.in'), 1); assertEq(g.eval('t.entered'), true);
  assert(g.eval('_toasts.join("|")').includes('NEW: HOOK ROOM. WATCH THE FLOOR'), 'named on the first meeting');
  g.eval(`P.r=t.doors[0].out[0];P.c=t.doors[0].out[1]; trapRoomsTick(16);`);
  assertEq(g.eval('t.st.out'), 1);
  g.eval(`P.r=t.r0+2;P.c=t.c0+2; trapRoomsTick(16);`);
  assertEq(g.eval('t.st.in'), 2);
  assertEq(g.eval('_toasts.filter(m=>m.indexOf("NEW:")===0).length'), 1, 'named only once');
  assert(g.eval('t.st.ms') >= 64, 'update runs every tick');
  assertEq(g.eval('getActiveProfile().metTraps.t_hook'), 1, 'remembered on the profile');
});

test('trap rooms: sealing turns the doors to wall, refuses while someone stands in one, and clearing reopens', () => {
  const g = withRoom(620, KIND_T);
  g.eval(`var t=trapRooms[0]; var d=t.doors[0].cells[0]; P.r=d[0];P.c=d[1];`);
  assertEq(g.eval('trapRoomSeal(t,true)'), false, 'the player is in the doorway');
  assertEq(g.eval('grid[d[0]][d[1]]===FLOOR'), true);
  g.eval(`P.r=t.r0+2;P.c=t.c0+2;`);
  assertEq(g.eval('trapRoomSeal(t,true)'), true);
  assertEq(g.eval('grid[d[0]][d[1]]===WALL'), true); assertEq(g.eval('t.sealed'), true);
  assertEq(g.eval('flood(P.r,P.c).has(EXIT.r*COLS+EXIT.c)'), false, 'sealed in');
  g.eval('trapRoomClear(t)');
  assertEq(g.eval('grid[d[0]][d[1]]===FLOOR'), true); assertEq(g.eval('t.cleared&&!t.sealed'), true);
  assertEq(g.eval('trapArmed(t)'), false, 'a cleared room is no longer armed');
});

test('trap rooms: an armed room costs a Minotaur path extra and slows its walk; a cleared one does not', () => {
  const g = withRoom(640, `registerTrapKind({id:'t_cost',name:'COST',job:'shortcut',size:[5,7],unlock:0,minoCost:9,minoSlow:0.5});`);
  g.eval(`var t=trapRooms[0]; var E=enemies[0]; E.r=t.r0+2;E.c=t.c0+2;`);
  assertEq(g.eval('trapMinoCost(t.r0+2,t.c0+2)'), 9); assertEq(g.eval('trapMinoSpeed(E)'), 0.5);
  assertEq(g.eval('trapMinoCost(t.doors[0].out[0],t.doors[0].out[1])'), 0, 'no cost outside');
  g.eval('trapRoomClear(t)');
  assertEq(g.eval('trapMinoCost(t.r0+2,t.c0+2)'), 0); assertEq(g.eval('trapMinoSpeed(E)'), 1);
});

test('trap rooms: a sprung trap is loud at the trap range, and a hit costs one hit point', () => {
  const g = withRoom(660, KIND_T);
  g.eval(`globalThis._n=[]; loudNoise=function(r,c,range){ _n.push([r,c,range]); }; var t=trapRooms[0]; trapNoise(t,t.r0,t.c0); trapNoise(t,t.r0,t.c0,0.5);`);
  assertEq(g.eval('JSON.stringify(_n.map(x=>x[2]))'), '[14,7]'); assertEq(g.eval('t.sprung'), 2);
  g.eval(`P.hp=2; P.invincible=false; trapHurt(t,'CAUGHT BY A TEST');`);
  assertEq(g.eval('P.hp'), 1); assertEq(g.eval('t.hurt'), 1); assertEq(g.eval('P.alive'), true);
});

test('trap rooms: a suspended run brings its rooms back, state and all', () => {
  const storage = makeStorage();
  let g1 = null, seed = 680;
  for (; seed < 700; seed++) { g1 = fresh({ seed, storage }); g1.eval(`${KIND_T}; tier=3; totalRuns=30; initGame();`); if (g1.eval('trapRooms.length')) break; }
  g1.eval(`phase='PLAY'; var t=trapRooms[0]; t.st.n=7; t.objs[0].pressed=1; t.entered=true; t.sprung=3; P.r=t.r0+2;P.c=t.c0+2; trapRoomSeal(t,true); saveRunState(true);`);
  const want = g1.eval('JSON.stringify(trapRoomsSave())');
  const g2 = fresh({ seed: 999, storage });
  g2.eval(`${KIND_T}; restoreRun();`);
  assertEq(g2.eval('JSON.stringify(trapRoomsSave())'), want);
  assertEq(g2.eval('trapRooms[0].st.n'), 7); assertEq(g2.eval('trapRooms[0].sealed'), true);
  assertEq(g2.eval('trapRoomAt(trapRooms[0].r0,trapRooms[0].c0)===trapRooms[0]'), true, 'the cell index is rebuilt');
  assertEq(g2.eval('var d=trapRooms[0].doors[0].cells[0]; grid[d[0]][d[1]]===WALL'), true, 'the door is still shut');
  // a build that does not know the kind drops the trap and keeps playing
  const g3 = fresh({ seed: 998, storage });
  g3.eval('restoreRun();');
  assertEq(g3.eval('trapRooms.length'), 0);
});

test('trap rooms: the shell draws without error, test chambers included', () => {
  const g = fresh({ seed: 700 });
  g.eval(`_trapDemo=true; tier=3; totalRuns=30; initGame(); phase='PLAY';`);
  assert(g.eval('trapRooms.length') > 0, 'test chambers are placed');
  g.eval(`var t=trapRooms[0]; P.r=t.r0+1;P.c=t.c0+1;P.rx=P.c*T+T/2;P.ry=P.r*T+T/2; camX=Math.max(0,P.rx-200);camY=Math.max(0,P.ry-200); invalidateFloorCache(); drawAll();`);
  g.tick(16);
});
