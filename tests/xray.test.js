'use strict';
// xray.test.js: the X-RAY perk and the SEEING STONE (docs/HORNFALL_MASTER.md (XRAY_DESIGN)), and the difficulty choice (docs/HORNFALL_MASTER.md (DIFFICULTY))
const fs = require('fs');
const path = require('path');
const { createGame, makeStorage, GAME_FILE } = require('./env');
const { test, assert, assertEq } = require('./t');
const SRC = fs.readFileSync(GAME_FILE, 'utf8');
const ROOT = path.join(__dirname, '..');

// The room of line_of_sight.test.js: rows 10..14, cols 10..16, a door east at (12,17), a corridor (12,18..22)
// turning south at col 22, and a sealed pocket at (12,6..8) behind the west wall.
function world(seed, storage) {
  const g = createGame({ seed, storage });
  g.eval(`initGame();
    for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) grid[r][c]=WALL;
    for(let r=10;r<=14;r++) for(let c=10;c<=16;c++) grid[r][c]=FLOOR;
    for(let c=17;c<=22;c++) grid[12][c]=FLOOR;
    for(let r=13;r<=18;r++) grid[r][22]=FLOOR;
    for(let c=6;c<=8;c++) grid[12][c]=FLOOR;
    invalidateFloorCache(); losReset(); trapRooms=[];
    traps=[]; items=[]; powerupItems=[]; EXIT={r:40,c:40};
    P.perks={}; P.weapons=[]; P.hotbar=[null,null,null,null,null]; P.activeWeapon=null;
    globalThis.put=function(r,c){ P.r=r;P.c=c;P.rx=tx(c);P.ry=ty(r); losUpdate(); };
    globalThis.foe=function(r,c){ const E=enemies[0]; E.r=r;E.c=c;E.rx=tx(c);E.ry=ty(r);E.alive=true; enemies.length=1; losUpdate(); };
    globalThis.kinds=function(){ return xrayList().map(o=>o.kind).sort().join(); };
    put(12,13);`);
  return g;
}
const sees = (g, r, c) => g.eval(`losSees(tx(${c}),ty(${r}))`);

test('x-ray: without the perk nothing shows through a wall', () => {
  const g = world(1);
  g.eval(`foe(12,7); items.push({r:12,c:8,type:'knife',def:WEAPONS.knife});`);
  assertEq(g.eval('xrayList().length'), 0);
});

test('x-ray: a Minotaur and an item behind a wall show as faint shapes, and what is in sight does not', () => {
  const g = world(2);
  g.eval(`P.perks.xray=true; foe(12,7); items.push({r:12,c:8,type:'knife',def:WEAPONS.knife}); items.push({r:11,c:12,type:'bow',def:WEAPONS.bow});`);
  assertEq(g.eval('kinds()'), 'item,mino', 'the hidden two, not the bow lying in the room with him');
  const a = g.eval('xrayList().map(o=>o.a)');
  for (const v of a) assert(v > 0.05 && v <= g.eval('XRAY_ALPHA') + 1e-9, 'faint: ' + v);
  // the tunnels themselves stay hidden
  assert(!sees(g, 12, 7), 'the pocket is still not in sight');
  assertEq(g.eval('_seen[12*COLS+7]'), 0, 'and is not remembered');
  // step to where he can see it: it is drawn as itself
  g.eval(`grid[12][9]=FLOOR; invalidateFloorCache(); put(12,13);`);
  assertEq(g.eval('kinds()'), '', 'now both are in plain sight');
});

test('x-ray: only inside his light, weaker toward its edge', () => {
  const g = world(3);
  g.eval(`P.perks.xray=true; foe(12,7);`);
  const near = g.eval('xrayList()[0].a');
  g.eval(`for(let c=1;c<=5;c++) grid[30][c]=FLOOR; foe(30,3);`);
  assertEq(g.eval('xrayList().length'), 0, 'far beyond his light: nothing');
  g.eval(`foe(12,7); put(12,15);`);
  const far = g.eval('xrayList()[0].a');
  assert(far < near, 'further off is fainter');
});

test('x-ray: never mines, and never what is inside a trap room', () => {
  const g = world(4);
  g.eval(`P.perks.xray=true; traps.push({r:12,c:7,owner:'enemy',def:WEAPONS.mine,hidden:true});`);
  assertEq(g.eval('xrayList().length'), 0, 'a mine is SIXTH SENSE, not this');
  g.eval(`const _t=trapRoomAt; trapRoomAt=function(r,c){ return (r===12&&c>=6&&c<=8)?{}:_t(r,c); };
          foe(12,7); items.push({r:12,c:8,type:'knife',def:WEAPONS.knife}); powerupItems.push({r:12,c:6,type:'speed',def:POWERUPS.speed});`);
  assertEq(g.eval('xrayList().length'), 0);
});

test('x-ray: shows the exit and powerups, and nothing in Hunter Mode or on EASY', () => {
  const g = world(5);
  g.eval(`P.perks.xray=true; EXIT={r:12,c:7}; powerupItems.push({r:12,c:8,type:'speed',def:POWERUPS.speed}); losUpdate();`);
  assertEq(g.eval('kinds()'), 'exit,orb');
  g.eval('_losOn=false');
  assertEq(g.eval('xrayOn()'), false, 'EASY: walls hide nothing, so there is nothing to show');
  g.eval('_losOn=null; hunterMode=true');
  assertEq(g.eval('xrayOn()'), false);
});

test('x-ray: sold for 250, the dearest perk, and not sold on EASY', () => {
  const g = createGame({ seed: 6 });
  const it = g.eval(`SHOP_ITEMS.find(i=>i.id==='xray')`);
  assertEq(it.cost, 250);
  const perks = g.eval(`SHOP_ITEMS.filter(i=>!WEAPONS[i.id]&&i.id!=='pickaxe').map(i=>i.cost)`);
  assertEq(Math.max(...perks), 250, 'no perk costs more');
  assert(/item\.id==='xray'&&!losOn\(\)\) continue/.test(SRC), 'the shop leaves it out when walls hide nothing');
  assert(/<div class="cn">X-RAY<\/div>/.test(SRC), 'How To Play has its card');
});

test('seeing stone: used from the hotbar, walls stop blocking sight for 10 seconds', () => {
  const g = world(7);
  g.eval(`foe(12,7); const w={type:'seeingstone',def:WEAPONS.seeingstone}; P.weapons.push(w); hotbarAssign(w); P.activeWeapon=w; phase='PLAY';`);
  assert(!sees(g, 12, 7) && !sees(g, 16, 22));
  g.eval('playerFire(); losUpdate();');
  assertEq(g.eval('seeingOn()'), true);
  assertEq(g.eval('_seeingMs'), 10000);
  assertEq(g.eval('P.weapons.length'), 0, 'the stone is spent');
  assert(sees(g, 12, 7), 'the sealed pocket is in sight');
  assert(g.eval('losSeesBody(tx(7),ty(12),T*0.85)'), 'and the Minotaur in it is drawn as itself');
  assert(!sees(g, 12, 40), 'but only as far as his light reaches');
});

test('seeing stone: what he saw stays as memory, and sight goes back to normal', () => {
  const g = world(8);
  g.eval(`seeingStart(); losUpdate();`);
  assertEq(g.eval('_seen[12*COLS+7]'), 1, 'the pocket floor is remembered');
  assertEq(g.eval('_seen[12*COLS+9]'), 2, 'and the wall between');
  g.eval(`seeingTick(8500); losUpdate();`);
  assertEq(g.eval('seeingOn()'), true);
  g.eval(`seeingTick(2000); losUpdate();`);
  assertEq(g.eval('seeingOn()'), false, 'over after 10 seconds');
  assert(!sees(g, 12, 7), 'walls block sight again');
  assertEq(g.eval('_seen[12*COLS+7]'), 1, 'the memory stays');
});

test('seeing stone: with X-RAY owned the shapes come back when it ends', () => {
  const g = world(9);
  g.eval(`P.perks.xray=true; foe(12,7);`);
  assertEq(g.eval('kinds()'), 'mino');
  g.eval(`seeingStart(); losUpdate();`);
  assertEq(g.eval('kinds()'), '', 'while the stone works it is seen outright');
  g.eval(`seeingTick(10001); losUpdate();`);
  assertEq(g.eval('kinds()'), 'mino');
});

test('seeing stone: the last two seconds flicker', () => {
  const g = world(10);
  g.eval('_seeingMs=5000'); assertEq(g.eval('seeingThrough()'), true);
  const f = g.eval(`(function(){ let on=0,off=0; for(let m=1990;m>0;m-=25){ _seeingMs=m; if(seeingThrough()) on++; else off++; } return [on,off]; })()`);
  assert(f[0] > 5 && f[1] > 5, 'both states in the flicker: ' + f);
  g.eval('_seeingMs=0'); assertEq(g.eval('seeingThrough()'), false);
});

test('seeing stone: a second one cannot be wasted while the first works, and it does nothing on EASY', () => {
  const g = world(11);
  g.eval(`phase='PLAY'; const a={type:'seeingstone',def:WEAPONS.seeingstone},b={type:'seeingstone',def:WEAPONS.seeingstone}; P.weapons.push(a,b); P.hotbar=[a,b,null,null,null]; P.activeWeapon=a; playerFire(); P.activeWeapon=P.weapons[0]; playerFire();`);
  assertEq(g.eval('P.weapons.length'), 1, 'the second is kept');
  g.eval(`_seeingMs=0; _losOn=false; playerFire();`);
  assertEq(g.eval('P.weapons.length'), 1, 'not spent where it would do nothing');
  assertEq(g.eval('seeingOn()'), false);
});

test('seeing stone: its clock is saved with the run', () => {
  const storage = makeStorage();
  const g = createGame({ seed: 12, storage });
  g.eval(`initGame(); _seeingMs=6400; saveRunState(true);`);
  const g2 = createGame({ seed: 12, storage });
  g2.eval('restoreRun()');
  assertEq(g2.eval('_seeingMs'), 6400);
  g2.eval('initGame()');
  assertEq(g2.eval('_seeingMs'), 0, 'a new maze starts without it');
});

test('seeing stone: rare, at most one a maze, and laid without the maze dice', () => {
  let withStone = 0, max = 0;
  const N = 45;
  for (let s = 1; s <= N; s++) {
    const g = createGame({ seed: 5000 + s });
    g.eval('totalRuns=6; initGame();');
    const n = g.eval(`items.filter(i=>i.type==='seeingstone').length`);
    if (n) withStone++; max = Math.max(max, n);
    if (n) {
      const ok = g.eval(`(function(){ const i=items.find(i=>i.type==='seeingstone'); return grid[i.r][i.c]!==WALL&&items.filter(o=>o.r===i.r&&o.c===i.c).length===1&&!(i.r===P.r&&i.c===P.c); })()`);
      assert(ok, 'on its own floor tile, seed ' + s);
    }
  }
  assert(max <= 1, 'never two');
  assert(withStone >= 5 && withStone <= 28, 'about one maze in three: ' + withStone + ' of ' + N);
  // the same maze with the stone left out is otherwise the same maze
  const a = createGame({ seed: 5003 }), b = createGame({ seed: 5003 });
  a.eval('totalRuns=6; initGame();');
  b.eval('totalRuns=6; seeingStonePlace=function(){return false;}; initGame();');
  const sig = g => g.eval(`JSON.stringify([grid.map(r=>r.join('')).join('|'),items.filter(i=>i.type!=='seeingstone').map(i=>[i.r,i.c,i.type]),EXIT,enemies.map(e=>[e.r,e.c])])`);
  assertEq(sig(a), sig(b));
  // none on EASY
  const e = createGame({ seed: 5003 });
  e.eval(`totalRuns=6; _losOn=false; initGame();`);
  let anyEasy = 0;
  for (let s = 1; s <= 12; s++) { const g = createGame({ seed: 5000 + s }); g.eval('totalRuns=6; _losOn=false; initGame();'); anyEasy += g.eval(`items.filter(i=>i.type==='seeingstone').length`); }
  assertEq(anyEasy, 0);
});

test('seeing stone: picked up into the hotbar, sold for gold, has an icon and both sounds', () => {
  const g = world(13);
  g.eval(`phase='PLAY'; items.push({r:12,c:14,type:'seeingstone',def:WEAPONS.seeingstone});`);
  assertEq(g.eval('WEAPONS.seeingstone.isSeeing'), true);
  assert(g.eval('SELL_VALUES.seeingstone') > 0);
  assertEq(g.eval('ITEM_ICON_FILES.seeingstone'), 'sprites/icons/seeingstone.png');
  assert(fs.existsSync(path.join(ROOT, 'sprites', 'icons', 'seeingstone.png')));
  assert(!g.eval(`ITEM_TYPES.includes('seeingstone')`), 'not in the common pool');
  for (const n of ['xray_on', 'xray_off']) {
    assertEq(g.eval(`SOUND_FILES.${n}`), `sounds/${n}.mp3`);
    assertEq(g.eval(`typeof SOUND_STANDIN.${n}`), 'function');
    assert(fs.readFileSync(path.join(ROOT, 'docs', 'HORNFALL_MASTER.md'), 'utf8').includes('`' + n + '.mp3`'), n + ' is in SOUNDS.md');
  }
});

// ── Difficulty ──
test('difficulty: a new profile has not chosen, NORMAL blocks sight and EASY does not', () => {
  const g = createGame({ seed: 20 });
  assertEq(g.eval('difficultyChosen()'), false);
  assertEq(g.eval('gameDifficulty()'), 'normal');
  assertEq(g.eval('losOn()'), true);
  g.eval(`setDifficulty('easy')`);
  assertEq(g.eval('difficultyChosen()'), true);
  assertEq(g.eval('losOn()'), false);
  g.eval(`setDifficulty('nonsense')`);
  assertEq(g.eval('gameDifficulty()'), 'easy', 'an unknown name changes nothing');
  g.eval(`setDifficulty('normal')`);
  assertEq(g.eval('losOn()'), true);
});

test('difficulty: kept on the profile, and Ironman and the Daily are never easy', () => {
  const storage = makeStorage();
  const g = createGame({ seed: 21, storage });
  g.eval(`setDifficulty('easy')`);
  const g2 = createGame({ seed: 22, storage });
  assertEq(g2.eval('getActiveProfile().difficulty'), 'easy');
  assertEq(g2.eval('losOn()'), false);
  g2.eval('ironmanMode=true'); assertEq(g2.eval('losOn()'), true);
  g2.eval('ironmanMode=false; dailyMode=true'); assertEq(g2.eval('losOn()'), true);
  g2.eval('dailyMode=false'); assertEq(g2.eval('losOn()'), false);
});

test('difficulty: a game begun before the choice existed keeps the sight it had', () => {
  const s1 = makeStorage(); s1.setItem('labyrinth_sight', 'classic');
  const g = createGame({ seed: 23, storage: s1 });
  g.eval(`getActiveProfile().totalRuns=7; totalRuns=7;`);
  assertEq(g.eval('difficultyChosen()'), true, 'not asked');
  assertEq(g.eval('getActiveProfile().difficulty'), 'easy', 'he played with the old round light');
  const g2 = createGame({ seed: 24 });
  g2.eval(`getActiveProfile().totalRuns=7; totalRuns=7;`);
  g2.eval('difficultyChosen()');
  assertEq(g2.eval('getActiveProfile().difficulty'), 'normal');
});

test('difficulty: the choice screen has both, NORMAL first, and picking one goes on', () => {
  const g = createGame({ seed: 25 });
  g.eval(`showDifficultyChoice('new')`);
  const h = g.eval(`document.getElementById('ov').innerHTML`);
  assert(h.indexOf('btnDiffNormal') > 0 && h.indexOf('btnDiffNormal') < h.indexOf('btnDiffEasy'), 'NORMAL is offered first');
  assert(/RECOMMENDED/.test(h));
  g.eval(`globalThis._inits=0; const _i=initGame; initGame=function(){ _inits++; return _i.apply(this,arguments); }; difficultyPicked('easy');`);
  assertEq(g.eval('getActiveProfile().difficulty'), 'easy');
  assertEq(g.eval('_inits'), 1, 'a new game starts once chosen');
  assert(/if\(!difficultyChosen\(\)\)\{ showDifficultyChoice\(\); return; \}/.test(SRC), 'the title start button asks first');
  assert(/delete p\.difficulty;[\s\S]{0,80}showDifficultyChoice\('new'\)/.test(SRC), 'NEW GAME asks again');
});

test('difficulty: the sight switch is gone from the menus, and the board marks an EASY score', () => {
  assert(!SRC.includes('id="pbSight"') && !/function toggleSight/.test(SRC));
  assert(SRC.includes('id="setDifficulty"'));
  const g = createGame({ seed: 26 });
  g.eval(`setDifficulty('easy'); submitLeaderboardEntry(500);`);
  assertEq(g.eval(`getLeaderboard()[0].diff`), 'easy');
  g.eval(`setDifficulty('normal'); submitLeaderboardEntry(900);`);
  assertEq(g.eval(`getLeaderboard()[0].diff`), 'normal');
});

test('x-ray and difficulty: no long dashes in the new docs', () => {
  const bad = new RegExp('[' + String.fromCharCode(0x2014, 0x2013) + ']');
  for (const f of ['docs/HORNFALL_MASTER.md', 'tests/xray.test.js']) {
    const p = path.join(ROOT, f); assert(fs.existsSync(p), f); assert(!bad.test(fs.readFileSync(p, 'utf8')), f);
  }
});
