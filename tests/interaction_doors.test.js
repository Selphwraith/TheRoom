'use strict';
// interaction_doors.test.js: the heavy hold-to-open door on treasure rooms (docs/HORNFALL_MASTER.md (TRAP_ROOMS_DESIGN) section 26).
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

// A maze with only this kind open and its doors locked (the way ?trapdemo=doors shows them), with a door we can find.
function locked(kind, seed, tier) {
  for (let s = seed; s < seed + 60; s++) {
    const g = createGame({ seed: s });
    g.eval(`_trapDemo=true; _trapDemoDoors=true; _trapDemoOnly='${kind}'; tier=${tier || 3}; totalRuns=0; HEAVY_DOOR_CHANCE=100; initGame(); phase='PLAY';
      globalThis.at=function(r,c){ P.r=r;P.c=c;P.rx=tx(c);P.ry=ty(r); };
      globalThis.t=trapRooms[0]; globalThis.d=t&&t.doors[0];
      globalThis.frame=function(n){ for(let k=0;k<n;k++){ trapRoomsTick(16); trapDoorOpenTick(16); } };
      globalThis.inw=t?{n:[1,0],s:[-1,0],w:[0,1],e:[0,-1]}[d.side]:null;
      globalThis.beside=function(){ at(d.cells[0][0]-inw[0],d.cells[0][1]-inw[1]); };   // the outside tile
      globalThis.noise=[]; const ln=loudNoise; loudNoise=function(r,c,range){ noise.push(range); };
      globalThis._played=[]; playSoundAt=function(n){ _played.push(n); };`);
    if (g.eval('trapRooms.length') > 0 && g.eval('trapDoorShut(d)')) return g;
  }
  throw new Error('no locked ' + kind + ' room in 60 seeds');
}

test('doors: a treasure room with one door gets a heavy door about half the time, never a shortcut, the door cells are wall', () => {
  let rooms = 0, heavy = 0, shortcutLocked = 0;
  for (let s = 0; s < 40; s++) {
    const g = createGame({ seed: 4000 + s });
    g.eval('tier=3; totalRuns=100; initGame();');
    for (const r of JSON.parse(g.eval('JSON.stringify(trapRooms.map(t=>({j:t.job,n:t.doors.length,l:t.doors.map(d=>d.lock||0),s:t.doors.map(d=>!!d.shut),w:t.doors.map(d=>d.cells.every(([a,b])=>grid[a][b]===WALL))})))'))) {
      if (r.j === 'treasure' && r.n === 1) { rooms++; if (r.l[0]) { heavy++; assertEq(r.s[0], true); assertEq(r.w[0], true, 'a shut door is a wall cell'); } }
      else if (r.l.some(x => x)) shortcutLocked++;
    }
  }
  assert(rooms >= 15, 'rooms ' + rooms);
  assert(heavy >= rooms * 0.3 && heavy <= rooms * 0.7, heavy + ' of ' + rooms);
  assertEq(shortcutLocked, 0, 'a shortcut room keeps open doors');
});

test('doors: the same seed locks the same doors (the Daily is the same for everyone)', () => {
  const run = () => { const g = createGame({ seed: 4321 }); g.eval('tier=4; totalRuns=100; initGame();'); return g.eval('JSON.stringify(trapRooms.map(t=>t.doors.map(d=>d.lock||0)))'); };
  assertEq(run(), run());
});

test('doors: with the door shut the exit, the key and the spawn stay joined, the prize is already in the room, and no Minotaur path crosses the door', () => {
  const g = locked('arrow_wall', 4100);
  assert(g.eval('t.st.prize.every(p=>items.some(i=>i.r===p[0]&&i.c===p[1])||powerupItems.some(i=>i.r===p[0]&&i.c===p[1]))'), 'the prize was placed before the lock');
  const [o, e] = JSON.parse(g.eval('JSON.stringify([d.out,[d.cells[0][0]+inw[0],d.cells[0][1]+inw[1]]])'));
  assertEq(g.eval(`astar(${o[0]},${o[1]},${e[0]},${e[1]},null,false,1)`), null, 'a shut door is a wall to a Minotaur');
  assert(g.eval(`astar(P.spawnR,P.spawnC,EXIT.r,EXIT.c,null,false,1)`) !== null, 'the way to the exit is whole');
});

test('doors: holding interact for a second beside the door opens it; it makes a small creak and does not count as a sprung trap', () => {
  const g = locked('arrow_wall', 4200);
  g.eval('beside(); playerInteract();');
  assertEq(g.eval('!!doorOpening'), true, 'the hold began');
  assert(g.eval('_played.includes("door_creak")'), 'it groans as it starts');
  g.eval('KEYS["e"]=true; frame(40);'); // 640 ms
  assertEq(g.eval('trapDoorShut(d)'), true, 'not yet');
  assert(g.eval('doorOpening.t')>=600);
  g.eval('frame(30);');
  assertEq(g.eval('trapDoorShut(d)'), false); assertEq(g.eval('d.open'), true);
  assert(g.eval('d.cells.every(([a,b])=>grid[a][b]===FLOOR)'), 'floor now');
  assertEq(g.eval('doorOpening'), null);
  assert(g.eval('_played.includes("door_open")'));
  assertEq(g.eval('noise.length'), 1, 'one creak');
  assertEq(g.eval('noise[0]'), Math.round(g.eval('NOISE_RANGE.trap') * 0.4), '40 percent of the trap range');
  assertEq(g.eval('t.sprung||0'), 0, 'a creak is not a sprung trap');
  assertEq(g.eval('document.getElementById("digWrap").style.display'), 'none', 'the bar is gone');
  // the Minotaur can now come through
  const [o, e] = JSON.parse(g.eval('JSON.stringify([d.out,[d.cells[0][0]+inw[0],d.cells[0][1]+inw[1]]])'));
  assert(g.eval(`astar(${o[0]},${o[1]},${e[0]},${e[1]},null,false,1)`) !== null, 'open for good, for it too');
  g.eval('KEYS["e"]=false;');
});

test('doors: letting go, walking off, or a slip to the side cancels the hold and the door stays shut', () => {
  const g = locked('pitfall', 4300);
  g.eval('beside(); playerInteract(); KEYS["e"]=true; frame(20); KEYS["e"]=false; frame(1);');
  assertEq(g.eval('doorOpening'), null, 'released'); assertEq(g.eval('trapDoorShut(d)'), true);
  g.eval('playerInteract(); KEYS["e"]=true; frame(20); KEYS["arrowleft"]=true; frame(1); KEYS["arrowleft"]=false;');
  assertEq(g.eval('doorOpening'), null, 'pressing a direction cancels'); assertEq(g.eval('trapDoorShut(d)'), true);
  g.eval('playerInteract(); KEYS["e"]=true; frame(20); P.r+=2; frame(1);');
  assertEq(g.eval('doorOpening'), null, 'moved away'); assertEq(g.eval('trapDoorShut(d)'), true);
  g.eval('KEYS["e"]=false; document.getElementById("digFill").style.width');
  assertEq(g.eval('document.getElementById("digWrap").style.display'), 'none');
  // and a fresh hold starts again from nothing
  g.eval('beside(); playerInteract(); KEYS["e"]=true; frame(10);');
  assert(g.eval('doorOpening.t') < 200, 'the clock starts again');
  g.eval('KEYS["e"]=false;');
});

test('doors: no hold from a diagonal or from two tiles away, and none for an open door', () => {
  const g = locked('fire_vents', 4400);
  g.eval('at(d.cells[0][0]-inw[0]*2,d.cells[0][1]-inw[1]*2); playerInteract();');
  assertEq(g.eval('doorOpening'), null, 'two tiles');
  g.eval('const s=[inw[1],inw[0]]; at(d.cells[0][0]-inw[0]+s[0],d.cells[0][1]-inw[1]+s[1]); if(grid[P.r][P.c]===FLOOR) playerInteract();');
  assertEq(g.eval('doorOpening'), null, 'a diagonal');
  g.eval('trapDoorOpen(t,d); beside(); playerInteract();');
  assertEq(g.eval('doorOpening'), null, 'already open');
});

test('doors: the quick perk halves the hold', () => {
  const g = locked('arrow_wall', 4500);
  g.eval('P.perks=P.perks||{}; P.perks.quickDefuse=true; beside(); playerInteract();');
  assert(Math.abs(g.eval('doorOpening.need') - 500 * g.eval('permSteadyMult()')) < 1, 'half of 1000 ms');
  g.eval('KEYS["e"]=true; frame(40);'); assertEq(g.eval('trapDoorShut(d)'), false); g.eval('KEYS["e"]=false;');
});

test('doors: a wall broken by a pickaxe, dynamite or a charge leaves the door simply open; a fortress door cannot be broken', () => {
  const g = locked('pitfall', 4600);
  g.eval('for(const [a,b] of d.cells) grid[a][b]=FLOOR; trapRoomsTick(16);');
  assertEq(g.eval('trapDoorShut(d)'), false); assertEq(g.eval('d.open'), true);
  const h = locked('statues', 4610);
  assert(h.eval('trapWallLocked(d.cells[0][0],d.cells[0][1])'), 'a puzzle room is a fortress: its door cell holds');
});

test('doors: a suspended run keeps a door shut or open, and a shut door is solid in the saved maze', () => {
  const g = locked('arrow_wall', 4700);
  g.eval('globalThis.sv=JSON.parse(JSON.stringify(trapRoomsSave())); trapRoomsLoad(sv); t=trapRooms[0]; d=t.doors[0];');
  assertEq(g.eval('trapDoorShut(d)'), true); assertEq(g.eval('d.lock'), 'heavy'); assert(g.eval('d.cells.every(([a,b])=>grid[a][b]===WALL)'));
  g.eval('trapDoorOpen(t,d); sv=JSON.parse(JSON.stringify(trapRoomsSave())); trapRoomsLoad(sv); t=trapRooms[0]; d=t.doors[0];');
  assertEq(g.eval('trapDoorShut(d)'), false); assertEq(g.eval('d.open'), true);
  // an old save with no lock field loads as it did
  g.eval('sv=JSON.parse(JSON.stringify(trapRoomsSave())); for(const r of sv) for(const x of r.d){ delete x.lk; delete x.sh; } trapRoomsLoad(sv); t=trapRooms[0]; d=t.doors[0];');
  assertEq(g.eval('trapDoorShut(d)'), false);
});

test('doors: a puzzle room behind a heavy door seals and solves as before once the door is open', () => {
  const g = locked('statues', 4800);
  g.eval('trapDoorOpen(t,d); const st=t.st, e=st.entry; at(e[0],e[1]); frame(1); at(e[0]+inw[0],e[1]+inw[1]); frame(2);');
  assertEq(g.eval('t.sealed'), true, 'the room still seals behind him');
  assertEq(g.eval('t.doors[0].cells.every(([a,b])=>grid[a][b]===WALL)'), true);
  assertEq(g.eval('trapDoorShut(t.doors[0])'), false, 'and that is not a heavy door shutting');
  g.eval('trapRoomClear(t);');
  assertEq(g.eval('t.doors[0].cells.every(([a,b])=>grid[a][b]===FLOOR)'), true, 'solved: open for good');
});

test('doors: draws a shut door, shows the prompt only beside it, and an open door as before', () => {
  const g = locked('arrow_wall', 4900);
  g.eval(`globalThis.txt=[]; ctx.fillText=function(s){ txt.push(String(s)); }; onScreen=function(){ return true; }; globalThis.errs=[]; globalThis.dr=function(){ txt.length=0; try{ drawTrapRooms(); }catch(e){ errs.push(String(e)); } };`);
  g.eval('at(1,1); dr();'); assertEq(g.eval('txt.filter(s=>/TO OPEN/.test(s)).length'), 0, 'no prompt far away');
  g.eval('beside(); dr();'); assertEq(g.eval('txt.filter(s=>/TO OPEN/.test(s)).length'), 1, 'the prompt beside it');
  g.eval('playerInteract(); KEYS["e"]=true; frame(10); dr();'); assertEq(g.eval('txt.filter(s=>/TO OPEN/.test(s)).length'), 0, 'no prompt while opening');
  g.eval('trapDoorOpen(t,d); KEYS["e"]=false; dr();'); assertEq(g.eval('txt.length'), 0);
  assertEq(g.eval('errs.join("|")'), '');
});

test('doors: no heavy doors in the Endless Siege, Hunter Mode or Tier I (no rooms there at all)', () => {
  for (const mode of ['endlessMode', 'hunterMode']) {
    const g = createGame({ seed: 5100 });
    g.eval(`${mode}=true; tier=3; totalRuns=100; initGame();`);
    assertEq(g.eval('trapRooms.length'), 0, mode);
  }
  const g = createGame({ seed: 5101 }); g.eval('tier=1; totalRuns=100; initGame();'); assertEq(g.eval('trapRooms.length'), 0);
});

test('doors: a plain ?trapdemo=1 leaves every room open, ?trapdemo=doors locks them', () => {
  const g = createGame({ seed: 5200 });
  g.eval('_trapDemo=true; _trapDemoDoors=false; tier=3; totalRuns=0; HEAVY_DOOR_CHANCE=100; initGame();');
  assertEq(g.eval('trapRooms.some(t=>t.doors.some(d=>d.lock))'), false);
  const h = createGame({ seed: 5200 });
  h.eval('_trapDemo=true; _trapDemoDoors=true; tier=3; totalRuns=0; HEAVY_DOOR_CHANCE=100; initGame();');
  assertEq(h.eval('trapRooms.some(t=>t.job==="treasure"&&t.doors.length===1&&t.doors[0].lock==="heavy")'), true);
});
