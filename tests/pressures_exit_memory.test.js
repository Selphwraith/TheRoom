'use strict';
// pressures_exit_memory.test.js: Moving Exit and the Warden's Memory (docs/HORNFALL_MASTER.md (ENDLESS_CLIMB_DESIGN), section 15)
const { createGame, makeStorage } = require('./env');
const { test, assert, assertEq } = require('./t');

const HELP = `globalThis.inV=(r,c)=>!!(vaultRect&&r>=vaultRect.r0&&r<=vaultRect.r1&&c>=vaultRect.c0&&c<=vaultRect.c1);
  globalThis.shutRooms=function(){ const b=new Set(); for(const t of trapRooms){ for(let r=t.r0;r<=t.r1;r++) for(let c=t.c0;c<=t.c1;c++) b.add(r*COLS+c); for(const d of t.doors) for(const [r,c] of d.cells) b.add(r*COLS+c); } return b; };
  globalThis.take=function(){ const i=items.findIndex(x=>x.type==='exitkey'); const k=items[i]; P.r=k.r;P.c=k.c;P.rx=tx(k.c);P.ry=ty(k.r); items.splice(i,1); P.hasExitKey=true; const mx=pressureGet('movexit'); if(mx&&mx.st.moves===0) exitMove(mx); };
  globalThis.near=function(){ const sp=floorTiles().filter(([r,c])=>{ const d=md(r,c,EXIT.r,EXIT.c); return d>=3&&d<=6&&!trapRoomAt(r,c); })[0]; P.r=sp[0];P.c=sp[1];P.rx=tx(sp[1]);P.ry=ty(sp[0]); };`;
function exitRun(seed, s, storage) {
  const g = createGame({ seed, storage });
  g.eval(`tier=5; totalRuns=45; syncProfileFromGame(); saveProfiles(); _pressureForced=[{id:"movexit",s:${s}}]; initGame(); ${HELP}`);
  g.clearEnemies();
  return g;
}

test('moving exit: the run is always keyed', () => {
  for (let s = 0; s < 8; s++) {
    const g = exitRun(600 + s, 1);
    assertEq(g.eval('exitLocked'), true, 'seed ' + s);
    assert(g.eval(`items.some(i=>i.type==='exitkey')`), 'a key, seed ' + s);
  }
});

test('moving exit: taking the key moves it far off, to a place he can walk to without entering a room', () => {
  for (let s = 0; s < 12; s++) {
    const g = exitRun(620 + s * 7, 1);
    const before = g.eval('[EXIT.r,EXIT.c].join()');
    g.eval('take()');
    const after = g.eval('[EXIT.r,EXIT.c].join()');
    assert(after !== before, 'seed ' + s + ': it moved');
    assertEq(g.eval('pressureGet("movexit").st.moves'), 1);
    assert(g.eval('md(EXIT.r,EXIT.c,P.r,P.c)>=Math.max(18,Math.floor(COLS*0.35))'), 'seed ' + s + ': far from him, ' + g.eval('md(EXIT.r,EXIT.c,P.r,P.c)'));
    assertEq(g.eval('grid[EXIT.r][EXIT.c]===FLOOR&&!trapRoomAt(EXIT.r,EXIT.c)&&!inV(EXIT.r,EXIT.c)'), true, 'seed ' + s + ': open floor');
    assertEq(g.eval('pressureRouteOk(shutRooms())'), true, 'seed ' + s + ': reached with every room shut');
    assertEq(g.eval('!items.some(i=>i.r===EXIT.r&&i.c===EXIT.c)'), true, 'not on an item');
    assert(g.eval('EXIT.r>0&&EXIT.r<ROWS-1&&EXIT.c>0&&EXIT.c<COLS-1'), 'not on the border');
  }
});

test('moving exit: it is told, with the side it went to, after the line for the key', () => {
  const g = exitRun(650, 1);
  g.eval('take()');
  const side = g.eval(`(function(){ const a=Math.atan2(EXIT.r-P.r,EXIT.c-P.c); return ['EAST','SOUTH EAST','SOUTH','SOUTH WEST','WEST','NORTH WEST','NORTH','NORTH EAST'][((Math.round(a/(Math.PI/4))%8)+8)%8]; })()`);
  g.clock.advance(2000);
  assertEq(g.document.getElementById('toast').textContent, '🚪 THE EXIT HAS MOVED: IT LIES TO THE ' + side);
  // the arrow shows for ten seconds of play
  assert(g.eval('pressureGet("movexit").st.ms-pressureGet("movexit").st.mark<MOVEX_MARK_MS'));
  g.eval('camX=0;camY=0; drawAll()'); // with the arrow: no error
  g.eval('for(let i=0;i<101;i++) pressureTick(100)');
  assert(g.eval('pressureGet("movexit").st.ms-pressureGet("movexit").st.mark>=MOVEX_MARK_MS'));
  g.eval('drawAll()');
});

test('moving exit: strength I moves once; strength II once more as he nears it, and only once', () => {
  const g1 = exitRun(660, 1);
  g1.eval('take(); near(); pressureTick(100); pressureTick(100)');
  assertEq(g1.eval('pressureGet("movexit").st.moves'), 1, 'strength I');
  const g2 = exitRun(660, 2);
  g2.eval('near(); pressureTick(100)');
  assertEq(g2.eval('pressureGet("movexit").st.moves'), 0, 'nothing before the key is taken');
  g2.eval('take()');
  const first = g2.eval('[EXIT.r,EXIT.c].join()');
  g2.eval('pressureTick(100)');
  assertEq(g2.eval('pressureGet("movexit").st.moves'), 1, 'not while he is far from it');
  g2.eval('near(); pressureTick(100)');
  assertEq(g2.eval('pressureGet("movexit").st.moves'), 2);
  const second = g2.eval('[EXIT.r,EXIT.c].join()');
  assert(second !== first, 'it moved again');
  assertEq(g2.eval('pressureRouteOk(shutRooms())'), true);
  g2.eval('near(); pressureTick(100); pressureTick(100)');
  assertEq(g2.eval('[EXIT.r,EXIT.c].join()'), second, 'and then it stays: he can walk out');
  assertEq(g2.eval('PRESSURES.movexit.max'), 2);
});

test('moving exit: with nowhere to go it stays, and does not try again', () => {
  const g = exitRun(670, 1);
  const before = g.eval('[EXIT.r,EXIT.c].join()');
  g.eval('exitMoveSpots=function(){ return []; }; take()');
  assertEq(g.eval('[EXIT.r,EXIT.c].join()'), before);
  assertEq(g.eval('pressureGet("movexit").st.moves'), 1);
});

test('moving exit: walking onto the key in the real loop moves it', () => {
  const g = exitRun(680, 1);
  const before = g.eval('[EXIT.r,EXIT.c].join()');
  // put the key on the next floor tile and walk onto it
  const dir = g.eval(`(function(){ const k=items.find(i=>i.type==='exitkey'); for(const [dr,dc,key] of [[0,1,'d'],[0,-1,'a'],[1,0,'s'],[-1,0,'w']]){ if(wk(P.r+dr,P.c+dc)&&!items.some(i=>i.r===P.r+dr&&i.c===P.c+dc)){ k.r=P.r+dr;k.c=P.c+dc; return key; } } return ''; })()`);
  assert(dir, 'a free tile beside him');
  g.eval(`for(const k in KEYS) delete KEYS[k]; KEYS['${dir}']=true`);
  for (let i = 0; i < 60 && !g.eval('P.hasExitKey'); i++) g.tick(16);
  assertEq(g.eval('P.hasExitKey'), true, 'he took it');
  assert(g.eval('[EXIT.r,EXIT.c].join()') !== before, 'and the exit moved');
});

test('moving exit: a save keeps where it went and how often; after a restart the second move still comes', () => {
  const storage = makeStorage();
  const g1 = exitRun(690, 2, storage);
  g1.eval('take(); pressureTick(500)');
  const ex = g1.eval('[EXIT.r,EXIT.c].join()');
  g1.eval('saveRunState(true)');
  const g2 = createGame({ seed: 999, storage });
  g2.eval(`_pressureForced=[{id:"movexit",s:2}]; restoreRun(); ${HELP}`);
  assertEq(g2.eval('[EXIT.r,EXIT.c].join()'), ex);
  assertEq(g2.eval('pressureGet("movexit").st.moves'), 1);
  assertEq(g2.eval('P.hasExitKey'), true);
  g2.eval('near(); pressureTick(100)');
  assertEq(g2.eval('pressureGet("movexit").st.moves'), 2);
});

// ── The Warden's memory ──
test('warden memory: a route is kept as sectors, 8 by 6 whatever the size of the maze', () => {
  const g = createGame({ seed: 700 });
  g.eval('tier=5; totalRuns=45; initGame()');
  assertEq(g.eval('wmemSector(0,0)'), 0);
  assertEq(g.eval('wmemSector(ROWS-1,COLS-1)'), 47);
  assertEq(g.eval('wmemSector(Math.floor(ROWS*0.6),Math.floor(COLS*0.6))'), 3 * 8 + 4);
  assertEq(g.eval('wmemSector(-5,9999)'), 7, 'clamped');
});

test('warden memory: the end of a run records its route, newest first, three kept; not in the Daily', () => {
  const g = createGame({ seed: 701 });
  g.eval('tier=5; totalRuns=45; initGame()');
  const rec = (pts) => g.eval(`_runPath=${JSON.stringify(pts)}; foldWardenStats(true); JSON.stringify(getActiveProfile().lastRoutes)`);
  const a = JSON.parse(rec([[0, 1, 1], [100, 1, 2], [200, 2, 2]]));
  assertEq(JSON.stringify(a), '[[0]]');
  const R = g.eval('ROWS'), C = g.eval('COLS');
  const b = JSON.parse(rec([[0, R - 2, C - 2], [50, R - 2, C - 3]]));
  assertEq(JSON.stringify(b), '[[47],[0]]', 'newest first');
  rec([[0, 1, C - 2], [1, 1, C - 3]]); const d = JSON.parse(rec([[0, R - 2, 1], [1, R - 3, 1]]));
  assertEq(d.length, 3, 'three kept');
  assertEq(JSON.stringify(d[0]), '[40]');
  // a run that never moved records nothing
  const e = JSON.parse(rec([[0, 1, 1]]));
  assertEq(JSON.stringify(e), JSON.stringify(d));
  // the Daily does not touch it
  g.eval('dailyMode=true; _runPath=[[0,1,1],[1,1,2]]; foldWardenStats(true); dailyMode=false;');
  assertEq(g.eval('JSON.stringify(getActiveProfile().lastRoutes)'), JSON.stringify(d));
});

test('warden memory: it remembers one run, two, three by strength', () => {
  for (const [s, want] of [[1, '5'], [2, '5,9'], [3, '5,9,20,21']]) {
    const g = createGame({ seed: 702 });
    g.eval(`getActiveProfile().lastRoutes=[[5],[9],[20,21]]; tier=5; totalRuns=45; _pressureForced=[{id:"wmem",s:${s}}]; initGame()`);
    assertEq(g.eval('pressureGet("wmem").st.hot.slice().sort((a,b)=>a-b).join()'), want);
  }
  const g = createGame({ seed: 703 });
  g.eval('tier=5; totalRuns=45; _pressureForced=[{id:"wmem",s:3}]; initGame()');
  assertEq(g.eval('pressureGet("wmem").st.hot.length'), 0, 'no run remembered yet: nothing is marked');
  assertEq(g.eval('wmemIsHot(5,5)'), false);
});

test('warden memory: patrols are drawn mostly from where he walked, and never from nowhere', () => {
  const g = createGame({ seed: 704 });
  // the left half of the map was his route
  g.eval(`getActiveProfile().lastRoutes=[[0,1,2,3,8,9,10,11,16,17,18,19,24,25,26,27,32,33,34,35,40,41,42,43]]; tier=5; totalRuns=45; _pressureForced=[{id:"wmem",s:1}]; initGame();
    globalThis.POOL=floorTiles2x2(); globalThis.share=function(){ let h=0; for(let i=0;i<2000;i++){ const t=wardenMemPick(POOL); if(wmemIsHot(t[0],t[1])) h++; } return h/2000; };`);
  const base = g.eval('POOL.filter(t=>wmemIsHot(t[0],t[1])).length/POOL.length');
  assert(base > 0.3 && base < 0.7, 'about half the map is marked: ' + base);
  const sh = g.eval('share()');
  assert(sh > base + 0.2, `patrols lean to it: ${sh} against ${base} by chance`);
  assert(sh < 0.97, 'but not only there: ' + sh);
  // a pool with no marked tile still gives a target
  assert(g.eval('!!wardenMemPick(POOL.filter(t=>!wmemIsHot(t[0],t[1])))'));
  // off: an even draw
  g.eval('activePressures=[]');
  const off = g.eval(`(function(){ let h=0; const hot=[0,1,2,3,8,9,10,11,16,17,18,19,24,25,26,27,32,33,34,35,40,41,42,43]; for(let i=0;i<2000;i++){ const t=wardenMemPick(POOL); if(hot.indexOf(wmemSector(t[0],t[1]))>=0) h++; } return h/2000; })()`);
  assert(Math.abs(off - base) < 0.08, 'without the pressure it is the old even draw: ' + off);
  // every place a hunter picks a patrol target asks it
  assertEq(g.eval('minotaurAI.toString().split("wardenMemPick(pool)").length-1'), 4);
});

test('warden memory: the marked floor is drawn with no error, and a save keeps what was marked', () => {
  const storage = makeStorage();
  const g1 = createGame({ seed: 705, storage });
  g1.eval('getActiveProfile().lastRoutes=[[0,1,8,9,16,17]]; tier=5; totalRuns=45; syncProfileFromGame(); saveProfiles(); _pressureForced=[{id:"wmem",s:1}]; initGame()');
  g1.clearEnemies();
  g1.eval('camX=0;camY=0; drawAll(); pressureDrawWorld()');
  g1.eval('saveRunState(true)');
  // the profile's routes change (another run ended elsewhere), the suspended run keeps its own
  const g2 = createGame({ seed: 999, storage });
  g2.eval('getActiveProfile().lastRoutes=[[47]]; _pressureForced=[{id:"wmem",s:1}]; restoreRun()');
  assertEq(g2.eval('pressureGet("wmem").st.hot.join()'), '0,1,8,9,16,17');
});
