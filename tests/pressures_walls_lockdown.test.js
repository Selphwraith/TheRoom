'use strict';
// pressures_walls_lockdown.test.js: Shifting Walls and Lockdown (docs/HORNFALL_MASTER.md (ENDLESS_CLIMB_DESIGN), section 16)
const { createGame, makeStorage } = require('./env');
const { test, assert, assertEq } = require('./t');

function mk(seed, forced, storage, pre) {
  const g = createGame({ seed, storage });
  g.eval(`tier=5; totalRuns=45; syncProfileFromGame(); saveProfiles(); _pressureForced=${JSON.stringify(forced)}; ${pre || ''}; initGame();
    globalThis.W=()=>pressureGet('walls'); globalThis.L=()=>pressureGet('lockdown');
    globalThis.pass=function(sec){ for(let i=0;i<sec*10;i++) pressureTick(100); };
    globalThis.G=()=>JSON.stringify(grid);`);
  return g;
}
// a seed whose maze took at least n pieces / gates
function withSegs(s, n, storage) { for (let i = 0; i < 30; i++) { const g = mk(800 + i * 13, [{ id: 'walls', s }], storage); if (g.eval('W().st.segs.length') >= n) { g.clearEnemies(); return g; } } throw new Error('no maze with ' + n + ' pieces'); }
function withGates(s, storage) { for (let i = 0; i < 30; i++) { const g = mk(900 + i * 13, [{ id: 'lockdown', s }], storage); if (g.eval('L().st.gates.length') >= 3) { g.clearEnemies(); return g; } } throw new Error('no maze with gates'); }

// ── Shifting walls ──
test('walls: pieces are 2 by 2 blocks of wall with two wide floor on both sides, clear of doors, rooms and the vault; the maze is not changed by picking them', () => {
  let total = 0, mazes = 0;
  for (let i = 0; i < 12; i++) {
    const a = mk(1000 + i, []), b = mk(1000 + i, [{ id: 'walls', s: 3 }]);
    assertEq(b.eval('G()'), a.eval('G()'), 'seed ' + i + ': the grid is as it was');
    assertEq(b.eval('JSON.stringify(items.map(x=>[x.type,x.r,x.c]))'), a.eval('JSON.stringify(items.map(x=>[x.type,x.r,x.c]))'), 'and the items');
    const n = b.eval('W().st.segs.length'); total += n; mazes++;
    assert(n <= 3);
    assert(b.eval(`W().st.segs.every(g=>!g.open&&g.cells.length===4&&g.cells.every(([r,c])=>grid[r][c]===WALL&&!_secretDoorCells.has(r*COLS+c)))`), 'shut walls, not secret doors');
    assert(b.eval(`W().st.segs.every(g=>{ const [r,c]=g.cells[0]; const F=(a,b)=>grid[a][b]===FLOOR; return (F(r,c-1)&&F(r+1,c-1)&&F(r,c+2)&&F(r+1,c+2))||(F(r-1,c)&&F(r-1,c+1)&&F(r+2,c)&&F(r+2,c+1)); })`), 'floor on both sides');
    assert(b.eval(`W().st.segs.every(g=>trapRooms.every(t=>_trapRectDist(g.cells[0][0],g.cells[0][1],t.r0,t.c0,t.r1,t.c1)>=5))`), 'clear of trap rooms');
    assert(b.eval(`W().st.segs.every((g,i,a)=>a.every((h,j)=>i===j||md(g.cells[0][0],g.cells[0][1],h.cells[0][0],h.cells[0][1])>=12))`), 'apart from each other');
  }
  assert(total >= mazes * 2, 'most mazes have room for them: ' + total + ' in ' + mazes);
  assertEq(createGame({ seed: 1 }).eval('JSON.stringify([WALLS_COUNT,WALLS_EVERY])'), '[[0,1,2,3],[0,45,30,20]]');
});

test('walls: it glows and grinds for 3 seconds, slides open, and later shuts to the maze as it was', () => {
  const g = withSegs(1, 1);
  const before = g.eval('G()');
  g.eval('globalThis.SND=[]; playSoundAt=function(n){ SND.push(n); }');
  g.eval('pass(41.5)');
  assertEq(g.eval('W().st.segs[0].warn'), false, 'no glow yet at 41.5 s');
  g.eval('pass(1)');
  assertEq(g.eval('W().st.segs[0].warn'), true, 'glowing from 42 s');
  assertEq(g.eval('SND.join()'), 'door_open', 'the grind');
  assertEq(g.eval('G()'), before, 'not moved yet');
  g.eval('enemies.forEach(e=>e.pathStale=false); pass(2.6)');
  assertEq(g.eval('W().st.segs[0].open'), true, 'open at 45 s');
  assert(g.eval('W().st.segs[0].cells.every(([r,c])=>grid[r][c]===FLOOR)'));
  assertEq(g.eval('W().st.segs[0].warn'), false);
  // a hunter's body fits through
  assert(g.eval(`(function(){ const [r,c]=W().st.segs[0].cells[0]; return wk2x2(r+1,c+1); })()`), 'a 2 by 2 body can stand in it');
  g.eval('pass(45.2)');
  assertEq(g.eval('W().st.segs[0].open'), false, 'shut again 45 s later');
  assertEq(g.eval('G()'), before, 'and the maze is exactly as it was made');
  assertEq(g.eval('pressureRouteOk()'), true);
});

test('walls: it never shuts on him, on a hunter or on something lying in it, and shuts once it is clear', () => {
  const g = withSegs(1, 1);
  g.eval('pass(45.2)'); assertEq(g.eval('W().st.segs[0].open'), true);
  // he stands in it
  g.eval(`(function(){ const [r,c]=W().st.segs[0].cells[0]; globalThis.OLD=[P.r,P.c,P.rx,P.ry]; P.r=r;P.c=c;P.rx=tx(c);P.ry=ty(r); })()`);
  g.eval('pass(50)');
  assertEq(g.eval('W().st.segs[0].open'), true, 'held open while he is in it');
  assertEq(g.eval('W().st.segs[0].warn'), true, 'still glowing: it wants to shut');
  // he steps just outside: still too near
  g.eval(`(function(){ const [r,c]=W().st.segs[0].cells[0]; P.rx=c*T-T*0.4; P.ry=r*T+T/2; })()`); g.eval('pass(2)');
  assertEq(g.eval('W().st.segs[0].open'), true, 'not while he is within a tile of it');
  g.eval('P.r=OLD[0];P.c=OLD[1];P.rx=OLD[2];P.ry=OLD[3];');
  // an item lies in it
  g.eval(`(function(){ const [r,c]=W().st.segs[0].cells[3]; items.push({r,c,type:'gold',def:GOLD_DEF,amount:10}); })()`); g.eval('pass(2)');
  assertEq(g.eval('W().st.segs[0].open'), true, 'not on an item');
  g.eval('items.pop(); pass(1)');
  assertEq(g.eval('W().st.segs[0].open'), false, 'clear: it shuts');
  // a hunter standing in an open piece holds it too
  const h = withSegs(1, 1);
  h.eval('pass(45.2)');
  h.eval(`(function(){ const [r,c]=W().st.segs[0].cells[0]; const E=makeEnemy(r+1,c+1,'classic'); E.stunned=true; enemies.push(E); })()`);
  h.eval('pass(50)'); assertEq(h.eval('W().st.segs[0].open'), true, 'held open by a hunter');
});

test('walls: if shutting would ever cut him off it stays open', () => {
  const g = withSegs(1, 1);
  g.eval('pass(45.2); pressureRouteOk=function(){ return false; }; pass(50)');
  assertEq(g.eval('W().st.segs[0].open'), true);
});

test('walls: strength II and III move more pieces more often, staggered', () => {
  const g = withSegs(3, 2);
  const ts = JSON.parse(g.eval('JSON.stringify(W().st.segs.map(x=>x.t))'));
  assertEq(ts[0], 20000);
  assert(ts[1] > ts[0] && ts[1] < 40000, 'the second a little later: ' + ts);
  g.eval('pass(20.2)'); assertEq(g.eval('W().st.segs.filter(x=>x.open).length'), 1);
  g.eval('pass(20)'); assert(g.eval('W().st.segs.filter(x=>x.open).length') >= 1);
});

test('walls: an open piece, its clock and its glow come back after a restart; an older save gets none', () => {
  const storage = makeStorage();
  const g1 = withSegs(1, 1, storage);
  const before = g1.eval('G()');
  g1.eval('pass(50)');
  const seg = g1.eval('JSON.stringify(W().st.segs)'), open = g1.eval('G()');
  assert(open !== before);
  g1.eval('saveRunState(true)');
  const g2 = createGame({ seed: 999, storage });
  g2.eval('_pressureForced=[{id:"walls",s:1}]; restoreRun(); globalThis.W=()=>pressureGet("walls");');
  assertEq(g2.eval('JSON.stringify(grid)'), open, 'the grid with the piece open');
  assertEq(g2.eval('JSON.stringify(W().st.segs)'), seg);
  g2.clearEnemies();
  g2.eval('for(let i=0;i<420;i++) pressureTick(100)');
  assertEq(g2.eval('JSON.stringify(grid)'), before, 'it shuts on time, to the maze as made');
  // a save with no record of it
  const g3 = createGame({ seed: 998, storage });
  g3.eval('_pressureForced=[{id:"walls",s:1}]; initGame(); pressuresLoad({});');
  assertEq(g3.eval('pressureGet("walls").st.segs.length'), 0);
});

test('walls: drawing the glow is safe', () => {
  const g = withSegs(1, 1);
  g.eval('pass(43); camX=0;camY=0; drawAll(); wallsDraw();');
});

// ── Lockdown ──
test('lockdown: gates sit across straight two wide corridors, apart, clear of rooms, and the grid is never changed', () => {
  let total = 0;
  for (let i = 0; i < 10; i++) {
    const a = mk(1100 + i, []), b = mk(1100 + i, [{ id: 'lockdown', s: 3 }]);
    assertEq(b.eval('G()'), a.eval('G()'));
    const n = b.eval('L().st.gates.length'); total += n; assert(n <= 8);
    assert(b.eval(`L().st.gates.every(g=>g.cells.length===2&&g.cells.every(([r,c])=>grid[r][c]===FLOOR&&!trapRoomAt(r,c)))`), 'two floor tiles');
    assert(b.eval(`L().st.gates.every(g=>{ const [[r,c],[r2,c2]]=g.cells; return r2===r+1? (grid[r-1][c]===WALL&&grid[r+2][c]===WALL) : (grid[r][c-1]===WALL&&grid[r][c+2]===WALL); })`), 'wall at both ends: it spans the corridor');
    assert(b.eval(`L().st.gates.every((g,i,a)=>a.every((h,j)=>i===j||md(g.cells[0][0],g.cells[0][1],h.cells[0][0],h.cells[0][1])>=12))`), 'apart');
    assert(b.eval(`L().st.gates.every(g=>md(g.cells[0][0],g.cells[0][1],P.r,P.c)>=8&&!items.some(x=>g.cells.some(([r,c])=>x.r===r&&x.c===c)))`), 'not by the start, not on an item');
    b.eval('pass(31)');
    assertEq(b.eval('G()'), a.eval('G()'), 'seed ' + i + ': still the same grid with the gates down');
    assertEq(b.eval('pressureRouteOk()'), true);
  }
  assert(total >= 50, 'mazes have room for them: ' + total + ' in 10');
  assertEq(createGame({ seed: 1 }).eval('JSON.stringify([LOCK_AT,LOCK_GATES])'), '[[0,60,45,30],[0,4,6,8]]');
});

test('lockdown: a bell 4 seconds before, then the gates fall and bar him, not the hunters', () => {
  const g = withGates(1);
  g.eval('pass(55.5)');
  assertEq(g.eval('L().st.phase'), 0);
  assertEq(g.eval('_gateCells.size'), 0);
  g.eval('pass(1)');
  assertEq(g.eval('L().st.phase'), 1, 'the bell at 56 s');
  assertEq(g.document.getElementById('toast').textContent, '🔔 THE GATES ARE FALLING');
  assertEq(g.eval('_gateCells.size'), 0, 'not down yet');
  g.eval('pass(3.6)');
  assertEq(g.eval('L().st.phase'), 2, 'down at 60 s');
  assertEq(g.eval('_gateCells.size'), g.eval('L().st.gates.length*2'));
  assert(g.eval(`L().st.gates.every(x=>x.cells.every(([r,c])=>!pwk(r,c)&&wk(r,c)))`), 'barred to him, floor to everything else');
  assert(g.eval(`(function(){ const [r,c]=L().st.gates[0].cells[0]; return blinkBarred(r,c); })()`), 'a blink does not land on one');
  // a hunter paths straight through
  assert(g.eval(`L().st.gates.every(x=>{ const [r,c]=x.cells[0]; const a=x.side==='w'?[r+1,c]:[r,c+1], b=x.side==='w'?[r+1,c+1]:[r+1,c+1]; if(!wk2x2(a[0],a[1])||!wk2x2(b[0],b[1])) return false; const p=astar(a[0],a[1],b[0],b[1],null,false,2); return !!p&&p.length===2; })`), 'a hunter stands in every gate and walks through');
});

test('lockdown: a gate he stands under waits until he is clear', () => {
  const g = withGates(3);
  g.eval(`(function(){ const [r,c]=L().st.gates[0].cells[0]; P.r=r;P.c=c;P.rx=tx(c);P.ry=ty(r); })()`);
  g.eval('pass(30.2)');
  assertEq(g.eval('L().st.phase'), 2);
  assertEq(g.eval('L().st.gates[0].pend'), true, 'held up over him');
  assert(g.eval(`L().st.gates[0].cells.every(([r,c])=>pwk(r,c))`));
  assert(g.eval('L().st.gates.slice(1).every(x=>!x.pend)'), 'the others are down');
  g.eval(`(function(){ const x=L().st.gates[0], [r,c]=x.cells[0]; const t=x.side==='w'?[r,c+2]:[r+2,c]; P.r=t[0];P.c=t[1];P.rx=tx(t[1]);P.ry=ty(t[0]); pressureTick(100); })()`);
  assertEq(g.eval('L().st.gates[0].pend'), false, 'it falls behind him');
  assert(g.eval(`L().st.gates[0].cells.every(([r,c])=>!pwk(r,c))`));
});

test('lockdown: walking into a gate stops him; holding interact beside it lifts it for good', () => {
  const g = withGates(3);
  g.eval('pass(30.2)');
  // stand two tiles short of a gate and walk at it
  const key = g.eval(`(function(){ const x=L().st.gates[0], [r,c]=x.cells[0]; globalThis.GT=x; if(x.side==='w'){ P.r=r;P.c=c-2; } else { P.r=r-2;P.c=c; } P.rx=tx(P.c);P.ry=ty(P.r); return x.side==='w'?'d':'s'; })()`);
  g.eval(`for(const k in KEYS) delete KEYS[k]; KEYS['${key}']=true`);
  for (let i = 0; i < 90; i++) g.tick(16);
  assert(g.eval(`GT.side==='w'?P.c===GT.cells[0][1]-1:P.r===GT.cells[0][0]-1`), 'he is stopped on the tile before it: ' + g.eval('[P.r,P.c]') + ' gate ' + g.eval('JSON.stringify(GT.cells)'));
  // hold interact
  g.eval(`for(const k in KEYS) delete KEYS[k];`);
  assert(g.eval('!!trapDoorNear()&&trapDoorNear().d===GT'), 'the gate is the door beside him');
  assertEq(g.eval('trapDoorStartOpen()'), true);
  g.eval(`KEYS['e']=true`);
  for (let i = 0; i < 70 && g.eval('GT.shut'); i++) g.tick(16);
  assertEq(g.eval('GT.shut'), false, 'lifted after the hold');
  assertEq(g.document.getElementById('toast').textContent, 'THE GATE LIFTS');
  assert(g.eval('GT.cells.every(([r,c])=>pwk(r,c))'));
  g.eval(`for(const k in KEYS) delete KEYS[k]; KEYS['${key}']=true`);
  for (let i = 0; i < 90; i++) g.tick(16);
  assert(g.eval(`GT.side==='w'?P.c>GT.cells[0][1]:P.r>GT.cells[0][0]`), 'and he walks through');
  g.eval('pass(20)');
  assertEq(g.eval('GT.shut'), false, 'it stays up');
});

test('lockdown: the phase and every gate come back after a restart, and the bars are back at once', () => {
  const storage = makeStorage();
  const g1 = withGates(2, storage);
  g1.eval('pass(46)'); g1.eval('L().st.gates[1].shut=false; L().st.gates[1].open=true; lockGatesSync();');
  const st = g1.eval('JSON.stringify(L().st)'), n = g1.eval('_gateCells.size');
  g1.eval('saveRunState(true)');
  const g2 = createGame({ seed: 999, storage });
  g2.eval('_pressureForced=[{id:"lockdown",s:2}]; restoreRun();');
  assertEq(g2.eval('JSON.stringify(pressureGet("lockdown").st)'), st);
  assertEq(g2.eval('_gateCells.size'), n, 'barred again before the first frame');
  // a new run with no lockdown has no bars left over
  g2.eval('_pressureForced=[]; initGame()');
  assertEq(g2.eval('_gateCells.size'), 0);
  // an older save: no gates rather than gates from another maze
  const g3 = createGame({ seed: 998, storage });
  g3.eval('_pressureForced=[{id:"lockdown",s:2}]; initGame(); pressuresLoad({});');
  assertEq(g3.eval('pressureGet("lockdown").st.gates.length'), 0);
});

test('lockdown: every phase draws with no error', () => {
  const g = withGates(3);
  g.eval('camX=0;camY=0; drawAll(); lockDraw(); pass(27); drawAll(); lockDraw(); pass(4); drawAll(); lockDraw();');
});

test('both: the hold beside a trap room\\u2019s heavy door still works when gates exist', () => {
  const g = mk(1200, [{ id: 'lockdown', s: 3 }, { id: 'walls', s: 3 }]);
  assertEq(g.eval('typeof trapDoorNear()'), 'object'); // null or a door: no error
  assertEq(g.eval('DOOR_TYPES.heavy.label'), 'OPENING THE DOOR');
  assertEq(g.eval('DOOR_TYPES.gate.done'), 'THE GATE LIFTS');
});
