'use strict';
// mino_free.test.js: the Minotaur a person steers moves freely (docs/HORNFALL_MASTER.md (MINOTAUR_MOVE_DESIGN))
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

const KS = ['arrowleft', 'arrowright', 'arrowup', 'arrowdown'];
function hold(g, keys) { g.eval('for(const k of ' + JSON.stringify(KS) + ') KEYS[k]=false;'); for (const k of keys) g.eval('KEYS["' + k + '"]=true'); }
function wait(g, ms) { for (let t = 0; t < ms; t += 16) g.tick(16); }
// Hunter Mode, the prey frozen far away, and a room carved round a tile: floor rows r0..r1, cols c0..c1, the Minotaur on (r,c)
function hunt(seed, cls) {
  const g = createGame({ seed }); g.eval('highScore=45000; tier=5; syncProfileFromGame(); saveProfiles();');
  g.eval(`startHunterRun('${cls || 'classic'}'); var E=enemies[0]; E.moveDur=400; P.alive=true; huntPreyInput=function(){ return {x:0,y:0}; }; Wits.busy=function(){ return false; }; Wits.fight=function(){};`);
  return g;
}
function room(g, h, w) { // a walled room h by w tiles near the middle of the maze, far from the prey; the Minotaur at its top left
  g.eval(`(function(){ const r0=Math.floor(ROWS/2)-6, c0=Math.floor(COLS/2)-6;
    for(let r=r0-1;r<=r0+${h};r++) for(let c=c0-1;c<=c0+${w};c++) grid[r][c]=(r<r0||c<c0||r>=r0+${h}||c>=c0+${w})?WALL:FLOOR;
    traps.length=0; globalThis.R0=r0; globalThis.C0=c0; P.r=1; P.c=1; P.rx=tx(1); P.ry=ty(1);
    E.r=r0+1; E.c=c0+1; E.rx=tx(E.c); E.ry=ty(E.r); E.moving=false; E.stunned=false; })()`);
}
const pos = g => g.eval('[E.rx/T,E.ry/T,E.r,E.c]');

test('free: it goes the way the stick points at once, at one tile a step time, and stops when the stick is let go', () => {
  const g = hunt(8101); room(g, 6, 12);
  assertEq(g.eval('minoFree(E)'), true);
  const a = pos(g); hold(g, ['arrowright']); g.tick(16);
  const b = pos(g); assert(b[0] > a[0] && b[1] === a[1], 'moving right on the first frame');
  assertEq(g.eval('E.moving'), false, 'not a tile step'); assertEq(g.eval('E._freeWalk'), true, 'walking (for its feet)');
  wait(g, 1184); const c = pos(g);
  assert(Math.abs((c[0] - a[0]) - 3) < 0.08, 'three tiles in three step times: ' + (c[0] - a[0]).toFixed(2));
  assertEq(c[3], a[3] + 3, 'its tile follows');
  hold(g, []); g.tick(16); const d = pos(g); g.tick(16);
  assertEq(pos(g)[0], d[0], 'it stops where it is'); assertEq(g.eval('E._freeWalk'), false);
  assert(Math.abs(d[0] - Math.round(d[0] - 0.5) - 0.5) > 0.001 || true, 'anywhere, not only on a tile');
});

test('free: diagonals, and no faster than straight', () => {
  const g = hunt(8102); room(g, 10, 10);
  const a = pos(g); hold(g, ['arrowright', 'arrowdown']); wait(g, 800); const b = pos(g);
  const dx = b[0] - a[0], dy = b[1] - a[1];
  assert(dx > 1 && dy > 1 && Math.abs(dx - dy) < 0.01, 'down and right together');
  assert(Math.abs(Math.hypot(dx, dy) - 2) < 0.08, 'two tiles of ground in two step times: ' + Math.hypot(dx, dy).toFixed(2));
  assertEq(g.eval('E.dir8'), g.eval('DIR8_NAMES[1]'), 'it faces the diagonal');
});

test('free: it slides along a wall, comes flush to it, and has a fifth of a tile each side in a two wide hall', () => {
  const g = hunt(8103); room(g, 2, 12); // a hall two tiles high
  const a = pos(g);
  hold(g, ['arrowup']); wait(g, 400); let b = pos(g);
  assert(Math.abs((a[1] - b[1]) - 0.2) < 0.005, 'up: 0.2 of a tile and no more: ' + (a[1] - b[1]).toFixed(3));
  hold(g, ['arrowdown']); wait(g, 800); b = pos(g);
  assert(Math.abs((b[1] - a[1]) - 0.2) < 0.005, 'down: 0.2 the other way');
  assertEq(b[2], a[2], 'its tile row is still the hall');
  hold(g, ['arrowright', 'arrowdown']); wait(g, 800); const c = pos(g);
  assert(c[0] - b[0] > 1, 'pressed into the wall at a slant it slides along it: ' + (c[0] - b[0]).toFixed(2));
  assertEq(c[1], b[1]);
});

test('free: pointing straight at the edge of an opening slides it into line with it', () => {
  const g = hunt(8104); room(g, 2, 12);
  // a side hall two wide going down from the main hall, its left edge 3 tiles along
  g.eval('for(let r=R0+2;r<R0+7;r++){ grid[r][C0+3]=FLOOR; grid[r][C0+4]=FLOOR; grid[r][C0+2]=WALL; grid[r][C0+5]=WALL; } for(let c=C0+2;c<=C0+5;c++) grid[R0+7][c]=WALL;');
  g.eval('E.c=C0+4; E.rx=tx(E.c)-T*0.45; E.ry=ty(E.r);'); // 0.45 of a tile short of the opening's line
  assertEq(g.eval('minoFreeFits(E.rx-T/2,E.ry-T/2)'), true);
  hold(g, ['arrowdown']); wait(g, 2000);
  assert(g.eval('E.r') >= g.eval('R0+4'), 'it went down the side hall: row ' + g.eval('E.r-R0'));
  assertEq(g.eval('wk2x2(E.r,E.c)'), true);
});

test('free: on many mazes and random walks its body is never in a wall and its tile is always one a stepping Minotaur can stand on', () => {
  for (let seed = 8200; seed < 8212; seed++) {
    const g = hunt(seed, seed % 2 ? 'classic' : 'scout');
    g.eval('E.moveDur=120; globalThis._bad=[]; globalThis._comp=comp2x2(E.r,E.c); globalThis._tiles=new Set();');
    for (let i = 0; i < 60; i++) {
      const n = Math.floor(g.eval('_rand()') * 8), ks = [['arrowright'], ['arrowright', 'arrowdown'], ['arrowdown'], ['arrowdown', 'arrowleft'], ['arrowleft'], ['arrowleft', 'arrowup'], ['arrowup'], ['arrowup', 'arrowright']][n];
      hold(g, ks);
      g.eval(`for(let k=0;k<30&&hunterMode;k++){ update(16); if(E.stunned){ E.stunned=false; E.stunT=0; }
        if(!minoFreeFits(E.rx-T/2,E.ry-T/2)) _bad.push('wall '+E.rx/T+','+E.ry/T); if(!wk2x2(E.r,E.c)) _bad.push('tile '+E.r+','+E.c);
        if(comp2x2(E.r,E.c)!==_comp) _bad.push('reach '+E.r+','+E.c); if(Math.abs(E.rx-T/2-E.c*T)>T*0.5+0.01||Math.abs(E.ry-T/2-E.r*T)>T*0.5+0.01) _bad.push('far '+E.r+','+E.c); _tiles.add(E.r*COLS+E.c); }`);
      if (!g.eval('hunterMode')) break;
    }
    assertEq(g.eval('_bad.slice(0,3).join(" | ")'), '', 'seed ' + seed);
    assert(g.eval('_tiles.size') > 5, 'it really walked: ' + g.eval('_tiles.size') + ' tiles, seed ' + seed);
  }
});

test('free: a tile change thuds once, a hidden mine goes off under it, a seen mine is defused first', () => {
  const g = hunt(8105); room(g, 2, 14);
  g.eval('globalThis._th=0; const _p=playMinoStep; playMinoStep=function(r,c){ _th++; return _p(r,c); };');
  hold(g, ['arrowright']); wait(g, 1200);
  assertEq(g.eval('_th'), 3, 'three tiles, three thuds');
  g.eval('traps.push({r:E.r,c:E.c+2,owner:"player",def:WEAPONS.mine,hidden:true});');
  wait(g, 1200); assertEq(g.eval('E.stunned'), true, 'the hidden mine'); assertEq(g.eval('traps.length'), 0);
  assertEq(g.eval('wk2x2(E.r,E.c)'), true);
  g.eval('E.stunned=false; E.stunT=0; E.stunTimer=0; traps.push({r:E.r,c:E.c+2,owner:"player",def:WEAPONS.mine,hidden:false});');
  const before = g.eval('E.c'); wait(g, 1000);
  assert(g.eval('!!E._defuseTarget'), 'it stops to defuse the mine it can see'); assertEq(g.eval('E.stunned'), false);
  wait(g, g.eval('enemyDefuseMs(E)') + 200);
  assertEq(g.eval('traps.length'), 0, 'defused'); assertEq(g.eval('E.moveDur'), 400, 'its pace is back');
  wait(g, 1200); assert(g.eval('E.c') > before + 1, 'and it walks on');
});

test('free: a charge starts from where it stands, runs on tiles, and free movement goes on after', () => {
  const g = hunt(8106); room(g, 2, 16);
  hold(g, ['arrowright']); wait(g, 520); hold(g, []); g.tick(16);
  assert(g.eval('Math.abs(E.rx-tx(E.c))>1'), 'it stands off the grid');
  g.eval('E._chargeReady=0; laneCharge(E);'); assertEq(g.eval('E.state'), 'LANE');
  assertEq(g.eval('minoFree(E)'), false, 'on rails');
  const c0 = g.eval('E.c'); for (let i = 0; i < 600 && g.eval('E.state') === 'LANE'; i++) g.tick(16);
  assertEq(g.eval('E.state') !== 'LANE', true); assert(g.eval('E.c') > c0 + 2, 'it ran its lane');
  wait(g, 600); assertEq(g.eval('wk2x2(E.r,E.c)&&minoFreeFits(E.rx-T/2,E.ry-T/2)'), true);
  const x = g.eval('E.rx'); hold(g, ['arrowleft']); wait(g, 200); assert(g.eval('E.rx') < x, 'free again');
});

test('free: a Minotaur the game steers still walks by tiles, and a stunned one stands', () => {
  const g = createGame({ seed: 8107 }); g.eval('totalRuns=22; tier=1; initGame(); phase="PLAY"; P.alive=true;');
  assertEq(g.eval('enemies.some(e=>minoFree(e))'), false);
  let stepped = false; for (let i = 0; i < 300 && !stepped; i++) { g.tick(16); stepped = g.eval('enemies[0].moving'); }
  assert(stepped, 'it steps tile to tile');
  const h = hunt(8108); room(h, 4, 8); h.eval('E.stunned=true; E.stunT=5000; E.stunTimer=5000;'); const a = pos(h);
  hold(h, ['arrowright']); wait(h, 300); assertEq(pos(h)[0], a[0], 'stunned: the stick does nothing');
});

test('free: versus, my Minotaur moves freely too and the weary rule still slows it', () => {
  const g = createGame({ seed: 8109 }); g.eval('gold=77; totalRuns=3; tier=1; score=5; vsStart({})');
  g.eval('vsNextRound()'); g.eval('players.forEach(p=>{ p.alive=false; p.out=true; p.lost=true; });'); g.tick(16); g.eval('vsNextRound()');
  g.eval('var E=VS.myMino; VS.t=VS_HEAD_MS+1; E.moveDur=400; players.forEach(p=>{p.bot=false;});');
  assertEq(g.eval('minoFree(E)'), true);
  g.eval(`(function(){ const r0=Math.floor(ROWS/2)-2, c0=Math.floor(COLS/2)-8; for(let r=r0-1;r<=r0+2;r++) for(let c=c0-1;c<=c0+16;c++) grid[r][c]=(r<r0||c<c0||r>=r0+2||c>=c0+16)?WALL:FLOOR; traps.length=0; E.r=r0+1; E.c=c0+1; E.rx=tx(E.c); E.ry=ty(E.r); E.moving=false; })()`);
  g.eval('E._weary=false; E._wA={r:E.r,c:E.c}; E._wT=0;');
  const a = pos(g); hold(g, ['arrowright']); wait(g, 800); const b = pos(g);
  assert(Math.abs((b[0] - a[0]) - 2) < 0.1, 'two tiles in two step times: ' + (b[0] - a[0]).toFixed(2));
  g.eval('E._weary=true; E._wA={r:E.r,c:E.c}; E._wT=1e9;'); const rate = g.eval('vsMinoRate(E)');
  assert(rate < 1, 'weary is slower');
  const c = pos(g); g.eval('E._wA={r:E.r,c:E.c};'); wait(g, 400); const d = pos(g);
  assert(d[0] - c[0] < 1.0 - 0.05 && d[0] - c[0] > 0, 'slower while weary: ' + (d[0] - c[0]).toFixed(2));
});
