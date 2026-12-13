'use strict';
// ai_smarter.test.js: better decisions for the same Minotaurs.
//   A the cutter stands on the player's way out      B the head-off meets him at the junction
//   C a locked exit: the pack guards the key route   D a short detour beats defusing a mine
//   E the Tactician no longer stalls on a thin wall  and NOBODY camps the exit or the key
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

// Replace the maze with hand-carved rooms: rects are [r0,c0,r1,c1] inclusive
function carve(g, rects, exit) {
  g.eval(`(function(){
    for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) grid[r][c]=WALL;
    for(const [a,b,c2,d] of ${JSON.stringify(rects)}) for(let r=a;r<=c2;r++) for(let c=b;c<=d;c++) grid[r][c]=FLOOR;
    items.length=0; traps.length=0; secretDoors.length=0; vaultRect=null; exitLocked=false;
    EXIT.r=${exit[0]}; EXIT.c=${exit[1]};
    invalidateFloorCache();
  })()`);
}
function world(seed) { const g = createGame({ seed }); g.eval('initGame()'); g.eval('enemies.length=0'); return g; }
const put = (g, v, r, c) => g.eval(`(function(){ const E=makeEnemy(${r},${c},'${v}'); E.scentR=P.r;E.scentC=P.c; enemies.push(E); return enemies.length-1; })()`);
const player = (g, r, c) => g.eval(`P.r=${r};P.c=${c};P.rx=tx(${c});P.ry=ty(${r});P.spawnR=${r};P.spawnC=${c};P.lastCellMove=performance.now()-5000;`);

// ── no camping ───────────────────────────────────────────────────────────────
test('no camping: a post is never within 6 tiles of the exit or of the key', () => {
  let posts = 0;
  for (const seed of [201, 202, 203, 204, 205, 206]) {
    const g = createGame({ seed }); g.eval('initGame()');
    const bad = g.eval(`(function(){
      enemies.length=0;
      const ft=floorTiles2x2(); const all=floorTiles();
      for(let i=0;i<3;i++){ const[r,c]=ft[(i*977+13)%ft.length]; const E=makeEnemy(r,c,'classic'); E.scentR=1;E.scentC=1; enemies.push(E); }
      // a key on the floor, exit locked, on half the seeds
      if(${seed}%2){ exitLocked=true; P.hasExitKey=false; const[kr,kc]=all[(all.length*0.37)|0]; items=items.filter(i=>i.type!=='exitkey'); items.push({r:kr,c:kc,type:'exitkey',def:EXIT_KEY_DEF}); }
      const key=items.find(i=>i.type==='exitkey');
      let bad=[],posts=0;
      for(let n=0;n<all.length;n+=7){
        const[pr,pc]=all[n]; P.r=pr;P.c=pc; P.lastCellMove=performance.now();
        for(const E of enemies){
          const t=packTarget(E);
          const np=nearestValid2x2(P.r,P.c,E.r,E.c); // in a narrow corridor the nearest spot a Minotaur fits can be over 4 tiles from him
          if(md(t[0],t[1],P.r,P.c)<=4||(t[0]===np[0]&&t[1]===np[1])) continue; // that is the player himself, not a post
          posts++;
          if(md(t[0],t[1],EXIT.r,EXIT.c)<6) bad.push('exit '+t);
          if(key&&md(t[0],t[1],key.r,key.c)<6) bad.push('key '+t);
        }
      }
      return {bad,posts};
    })()`);
    posts += bad.posts;
    assertEq(bad.bad.length, 0, 'seed ' + seed + ': ' + bad.bad.slice(0, 3).join(' ; '));
  }
  assert(posts > 50, 'the roles did hand out posts (' + posts + ')');
});

test('no camping: with the player still far away, nobody ends up standing on the exit or the key', () => {
  for (const seed of [211, 212]) {
    const g = createGame({ seed }); g.eval('initGame()');
    g.eval(`(function(){
      enemies.length=0; const ft=floorTiles2x2();
      for(let i=0;i<3;i++){ const[r,c]=ft[(i*311+5)%ft.length]; const E=makeEnemy(r,c,'classic'); enemies.push(E); }
      exitLocked=true; P.hasExitKey=false; P.invincible=true;
      const all=floorTiles().filter(([r,c])=>md(r,c,P.r,P.c)>=14&&md(r,c,EXIT.r,EXIT.c)>=10);
      const[kr,kc]=all[(all.length/2)|0]; items=items.filter(i=>i.type!=='exitkey'); items.push({r:kr,c:kc,type:'exitkey',def:EXIT_KEY_DEF});
    })()`);
    let camped = 0;
    for (let i = 0; i < 2500; i++) {
      g.tick(16);
      if (g.eval('phase') !== 'PLAY') break;
      if (i % 25 === 0) camped += g.eval(`(function(){ const k=items.find(i=>i.type==='exitkey'); return enemies.filter(E=>!E.moving&&md(E.r,E.c,P.r,P.c)>6&&(md(E.r,E.c,EXIT.r,EXIT.c)<=2||(k&&md(E.r,E.c,k.r,k.c)<=2))).length; })()`);
    }
    assertEq(camped, 0, 'seed ' + seed + ': a Minotaur stood on the exit or the key');
  }
});

// ── C key awareness ──────────────────────────────────────────────────────────
test('C: with the exit locked the goal route leads to the key, and to the exit once he holds it', () => {
  const g = createGame({ seed: 220 }); g.eval('initGame()');
  g.eval(`exitLocked=true; P.hasExitKey=false; items=items.filter(i=>i.type!=='exitkey');
    (function(){ const all=floorTiles().filter(([r,c])=>md(r,c,P.r,P.c)>=10&&md(r,c,EXIT.r,EXIT.c)>=10); const[kr,kc]=all[0]; items.push({r:kr,c:kc,type:'exitkey',def:EXIT_KEY_DEF}); })()`);
  const end = () => g.eval('(function(){ const p=playerGoalPath(); return p[p.length-1]; })()');
  const key = g.eval(`(function(){ const k=items.find(i=>i.type==='exitkey'); return [k.r,k.c]; })()`);
  assertEq(end().join(), key.join(), 'the route ends at the key');
  g.eval('P.hasExitKey=true');
  assertEq(end().join(), g.eval('[EXIT.r,EXIT.c]').join(), 'with the key in hand it ends at the exit');
});

// ── A the cutter ─────────────────────────────────────────────────────────────
test('A: the cutter goes where the chaser is farther away than the player is', () => {
  let checked = 0;
  for (const seed of [231, 232, 233, 234]) {
    const g = createGame({ seed }); g.eval('initGame()');
    checked += g.eval(`(function(){
      enemies.length=0; const ft=floorTiles2x2(), all=floorTiles(); let n=0;
      const A=makeEnemy(ft[0][0],ft[0][1],'classic'), B=makeEnemy(ft[1][0],ft[1][1],'classic');
      A.scentR=B.scentR=1; A.scentC=B.scentC=1; enemies.push(A,B);
      for(let i=3;i<all.length;i+=11){
        const[pr,pc]=all[i]; P.r=pr;P.c=pc; P.lastCellMove=performance.now();
        const near=ft.filter(([r,c])=>{const d=md(r,c,pr,pc);return d>=5&&d<=7;}), far=ft.filter(([r,c])=>{const d=md(r,c,pr,pc);return d>=9&&d<=13;});
        if(!near.length||!far.length) continue;
        A.r=near[0][0];A.c=near[0][1]; B.r=far[0][0];B.c=far[0][1];
        const t=packTarget(B);
        const fb=nearestValid2x2(P.r,P.c,B.r,B.c); if(t[0]===fb[0]&&t[1]===fb[1]) continue; // fell back to the player
        const dP=bfsDist(P.r,P.c,60), dH=bfsDist(A.r,A.c,60), k=t[0]*COLS+t[1];
        if(!dP.has(k)) continue;
        if(!((dH.has(k)?dH.get(k):99)+3>dP.get(k))) throw new Error('cutter post '+t+' is the chaser\\'s side: chaser '+dH.get(k)+' player '+dP.get(k));
        n++;
      }
      return n; })()`);
  }
  assert(checked >= 10, 'cutter posts checked: ' + checked);
});

// ── B the junction head-off ──────────────────────────────────────────────────
test('B: a hunter who can get there first meets the runner at the junction; one who cannot tails him', () => {
  const g = world(240);
  // a long east-west hall (rows 10-11), a side hall going north at cols 30-31 (the junction)
  carve(g, [[10, 4, 11, 44], [3, 30, 9, 31]], [10, 44]);
  player(g, 11, 23);
  g.eval('P.vr=0;P.vc=1;P.momentum=4;P.lastCellMove=performance.now();');
  const i = put(g, 'classic', 9, 31); // in the mouth of the side hall: 2 steps from the junction, the runner is 8 away
  const t = g.eval(`getScentTarget(enemies[${i}])`);
  assert(Math.abs(t[1] - 30) <= 2 && t[0] >= 10, 'he heads for the junction at col 30, not the player at col 23: ' + t);
  // the same hunter far behind the runner cannot head him off: he chases the player himself
  g.eval(`enemies[${i}].r=11; enemies[${i}].c=6;`);
  const t2 = g.eval(`getScentTarget(enemies[${i}])`);
  assert(g.eval(`md(${t2[0]},${t2[1]},P.r,P.c)`) <= 2, 'tail chase: ' + t2);
});

// ── D mine sense ─────────────────────────────────────────────────────────────
test('D: a short detour beats defusing a visible mine; a hidden mine and a long detour do not', () => {
  const g = world(250);
  // a ring: two halls (rows 6-7 and 10-11) joined at both ends (cols 6-7 and 26-27)
  carve(g, [[6, 6, 7, 27], [10, 6, 11, 27], [6, 6, 11, 7], [6, 26, 11, 27]], [30, 30]);
  player(g, 30, 30);
  const i = put(g, 'classic', 7, 10);
  const onMine = p => p.some(([r, c]) => (r === 7 || r === 8) && (c === 16 || c === 17) && r - 1 <= 7);
  const through = () => g.eval(`huntPath(enemies[${i}],7,22)`);
  const base = through();
  assertEq(base.length - 1, 12, 'straight along the top hall');
  g.eval(`traps.push({r:7,c:16,owner:'player',def:WEAPONS.mine,hidden:false})`);
  const p1 = through();
  assert(p1.every(([r]) => r === 7), 'a 20 step way round is worse than a 5 step defuse: he goes through');
  // now make the way round short: a bypass right beside the mine
  g.eval(`for(let r=8;r<=9;r++) for(let c=13;c<=20;c++) grid[r][c]=FLOOR; invalidateFloorCache();`);
  const p2 = through();
  assert(p2.some(([r]) => r > 7), 'he steps round it: ' + JSON.stringify(p2));
  assert(p2.length - base.length <= 5, 'and the detour is short (' + (p2.length - base.length) + ' extra)');
  g.eval(`traps[0].hidden=true`);
  assert(through().every(([r]) => r === 7), 'a hidden mine is still an ambush');
  void onMine;
});

// ── E Tactician stall ────────────────────────────────────────────────────────
test('E: a hunting Tactician with a thin wall between him and the player finds the way round', () => {
  const g = world(260);
  // two halls side by side with a one-tile wall (row 8) between them, joined far to the east
  carve(g, [[6, 4, 7, 30], [9, 4, 10, 30], [6, 29, 10, 30]], [6, 4]);
  player(g, 9, 8); g.eval('P.invincible=true');
  const i = put(g, 'tactician', 7, 8);
  g.eval(`(function(){ const E=enemies[${i}]; E._tacState='hunt'; E._tacMineCount=15; E._tacLastMine=performance.now()+1e9; E.cachedPath=[]; })()`);
  const d0 = g.eval(`(astar(enemies[${i}].r,enemies[${i}].c,10,8,null,false,2)||[]).length`);
  for (let k = 0; k < 400; k++) g.tick(16);
  const d1 = g.eval(`(astar(enemies[${i}].r,enemies[${i}].c,10,8,null,false,2)||[]).length`);
  assert(d1 < d0 - 3, 'he is walking round (' + d0 + ' to ' + d1 + ' steps left), not frozen at the wall');
});
