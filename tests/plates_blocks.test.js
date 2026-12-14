'use strict';
// plates_blocks.test.js: the Plates and Blocks puzzle room (docs/HORNFALL_MASTER.md (TRAP_ROOMS_DESIGN) section 25).
const { demoRoom, room } = require('./puzzle_util');
const { test, assert, assertEq } = require('./t');

// Adds a walker that uses the real keys and the real movePlayer: go(r,c) walks there round the blocks, lean(dr,dc,n) holds
// a direction for n frames, push(mv) does one push of a plan, follow(plan) does them all. frames counts 16 ms frames.
function walker(g) {
  g.eval(`globalThis.frames=0; globalThis.TOL=3;
    globalThis.frame=function(){ movePlayer(16); trapRoomsTick(16); frames++; };
    globalThis.keys=function(dr,dc){ KEYS['arrowup']=dr<0; KEYS['arrowdown']=dr>0; KEYS['arrowleft']=dc<0; KEYS['arrowright']=dc>0; };
    globalThis.route=function(r,c){ const key=(a,b)=>a*COLS+b, prev=new Map([[key(P.r,P.c),null]]), q=[[P.r,P.c]];
      for(let h=0;h<q.length;h++){ const [a,b]=q[h]; if(a===r&&b===c) break;
        for(const [da,db] of [[1,0],[-1,0],[0,1],[0,-1]]){ const x=a+da,y=b+db; if(!trapInside(t,x,y)||grid[x][y]===WALL||prev.has(key(x,y))) continue; prev.set(key(x,y),[a,b]); q.push([x,y]); } }
      if(!prev.has(key(r,c))) return null; const path=[]; for(let n=[r,c];n;n=prev.get(key(n[0],n[1]))) path.unshift(n); return path; };
    globalThis.step=function(r,c){ for(let k=0;k<90;k++){ const dx=tx(c)-P.rx, dy=ty(r)-P.ry; if(Math.abs(dx)<TOL&&Math.abs(dy)<TOL){ keys(0,0); return true; }
        if(Math.abs(dx)>=TOL&&Math.abs(dy)>=TOL){ if(Math.abs(dx)<Math.abs(dy)) keys(0,Math.sign(dx)); else keys(Math.sign(dy),0); } else keys(Math.abs(dy)>=TOL?Math.sign(dy):0,Math.abs(dx)>=TOL?Math.sign(dx):0);
        frame(); } keys(0,0); return false; };
    globalThis.go=function(r,c){ const p=route(r,c); if(!p) return false; for(const [a,b] of p) if(!step(a,b)) return false; return true; };
    globalThis.lean=function(dr,dc,n){ keys(dr,dc); for(let k=0;k<n;k++) frame(); keys(0,0); };
    globalThis.push=function(m){ if(!go(m.stand[0],m.stand[1])) return 'no way to '+m.stand; const dr=m.from[0]-m.stand[0], dc=m.from[1]-m.stand[1];
      keys(dr,dc); for(let k=0;k<60;k++){ frame(); if(plateBlockAt(st,m.to[0],m.to[1])>=0){ keys(0,0); return 'ok'; } } keys(0,0); return 'the block did not go'; };
    globalThis.follow=function(plan){ for(const m of plan){ const x=push(m); if(x!=='ok') return x; } for(let k=0;k<15;k++) frame(); return 'ok'; };
    globalThis.sync=function(){ return st.blocks.every(b=>grid[b.r][b.c]===WALL); };`);
}
const mk = (seed, tier) => { const g = demoRoom('plates', seed, tier); walker(g); return g; };

test('plates: opens at 52 escapes from Tier II, a 5 by 7 fortress with one narrow door and five prize tiles', () => {
  const g = mk(8100, 3);
  assertEq(g.eval('TRAP_KINDS.plates.unlock'), 52); assertEq(g.eval('TRAP_KINDS.plates.minTier'), 2);
  assertEq(g.eval('!!TRAP_KINDS.plates.fortress'), true); assertEq(g.eval('TRAP_KINDS.plates.job'), 'treasure');
  const r = room(g), h = r.r1 - r.r0 + 1, w = r.c1 - r.c0 + 1;
  assert((h === 5 && w === 7) || (h === 7 && w === 5), 'size ' + h + 'x' + w);
  assertEq(r.doors.length, 1); assertEq(r.doors[0].cells.length, 1);
  assertEq(r.st.prize.length, 5);
  assertEq(g.eval('st.gasMax'), Math.round(g.eval('puzzleGasMs()') * 1.5), 'a longer meter than the other puzzles');
});

test('plates: two blocks to Tier III, three from IV; as many plates; none on the plaque tile, the far line or each other; blocks are solid and seen past', () => {
  for (const tier of [2, 3, 4, 5]) for (let s = 0; s < 8; s++) {
    const g = mk(8200 + s * 37 + tier * 500, tier), r = room(g), st = r.st, n = tier >= 4 ? 3 : 2;
    assertEq(st.blocks.length, n); assertEq(st.plates.length, n);
    const all = st.blocks.concat(st.plates), keys = new Set(all.map(o => o.r + ',' + o.c));
    assertEq(keys.size, 2 * n, 'no two things on one tile');
    for (const o of all) {
      assert(o.r >= r.r0 && o.r <= r.r1 && o.c >= r.c0 && o.c <= r.c1, 'inside the room');
      assert(!(o.r === st.entry[0] && o.c === st.entry[1]), 'not on the plaque tile');
      assert(g.eval(`plateFree(t,${o.r},${o.c})||grid[${o.r}][${o.c}]===WALL`), 'not on the far line');
    }
    assert(g.eval('sync()'), 'every block is a solid cell');
    assert(g.eval('st.blocks.every(b=>_trapGlass.has(b.r*COLS+b.c))'), 'sight passes over a block');
    assert(g.eval('st.blocks.every(b=>trapWallLocked(b.r,b.c))'), 'a block cannot be dug or blasted');
    assert(!st.prize.some(p => keys.has(p[0] + ',' + p[1])), 'nothing on the gold');
  }
});

test('plates: every layout is solvable, the fewest pushes are what the room says and fall in the range for the tier', () => {
  const range = { 2: [3, 6], 3: [5, 9], 4: [7, 12], 5: [7, 12] };
  for (const tier of [2, 3, 4, 5]) for (let s = 0; s < 15; s++) {
    const g = mk(8300 + s * 29 + tier * 700, tier);
    const plan = JSON.parse(g.eval('JSON.stringify(platePlan(t,20))'));
    assert(plan, 'solvable');
    assertEq(plan.length, g.eval('st.need'), 'the search agrees with the room');
    assert(plan.length >= range[tier][0] && plan.length <= range[tier][1], 'tier ' + tier + ' needs ' + plan.length);
  }
});

test('plates: the plan can be walked with the real keys in 10 mazes of every tier, the door opens and the gas never bites', () => {
  let worst = 1;
  for (const tier of [2, 3, 4, 5]) for (let s = 0; s < 10; s++) {
    const g = mk(8400 + s * 31 + tier * 900, tier);
    g.eval('walkIn(); frames=0;');
    assertEq(g.eval('t.sealed'), true);
    const res = g.eval('follow(platePlan(t,20))');
    assertEq(res, 'ok', 'tier ' + tier + ' seed ' + s);
    assertEq(g.eval('st.solved'), true); assertEq(g.eval('t.sealed'), false); assertEq(g.eval('t.cleared'), true);
    assertEq(g.eval('st.pushes'), g.eval('st.need'), 'no push more than the fewest');
    assertEq(g.eval('t.hurt||0'), 0, 'never choked');
    worst = Math.min(worst, g.eval('st.gas/st.gasMax'));
  }
  assert(worst > 0.35, 'a walker who knows the answer keeps over a third of the meter, worst ' + worst.toFixed(2));
});

// a room where block 0 can be pushed from the plan's first stand tile
function ready(seed, tier) { const g = mk(seed, tier || 3); g.eval('walkIn(); globalThis.m=platePlan(t,20)[0]; go(m.stand[0],m.stand[1]); globalThis.dr=m.from[0]-m.stand[0]; globalThis.dc=m.from[1]-m.stand[1];'); return g; }

test('plates: a brush does nothing; leaning for 160 ms slides the block exactly one tile, and the next tile needs a new lean', () => {
  const g = ready(8500); g.eval('hear();');
  g.eval('lean(dr,dc,5)'); // 80 ms and some of it is the walk up to the block
  assertEq(g.eval('plateBlockAt(st,m.from[0],m.from[1])>=0'), true, 'still there');
  assertEq(g.eval('st.pushes'), 0);
  g.eval('lean(dr,dc,22)');
  assertEq(g.eval('plateBlockAt(st,m.to[0],m.to[1])>=0'), true, 'it went');
  assertEq(g.eval('plateBlockAt(st,m.from[0],m.from[1])'), -1);
  assertEq(g.eval('st.pushes'), 1, 'one tile, though he leaned for 350 ms');
  assertEq(g.eval('grid[m.from[0]][m.from[1]]'), g.eval('FLOOR')); assertEq(g.eval('grid[m.to[0]][m.to[1]]'), g.eval('WALL'));
  assert(g.eval('_trapGlass.has(m.to[0]*COLS+m.to[1])&&!_trapGlass.has(m.from[0]*COLS+m.from[1])'), 'sight follows the block');
  assert(g.eval('_played.includes("block_push")'), 'it scrapes');
});

test('plates: pressing at a slant, or from beside the block\'s line, pushes nothing', () => {
  const g = ready(8510);
  // a slant: both keys held
  g.eval('for(let k=0;k<40;k++){ KEYS["arrowup"]=true; KEYS["arrowleft"]=true; KEYS["arrowdown"]=false; KEYS["arrowright"]=false; if(dr>0) {KEYS["arrowup"]=false;KEYS["arrowdown"]=true;} if(dc>0){KEYS["arrowleft"]=false;KEYS["arrowright"]=true;} frame(); } keys(0,0);');
  assertEq(g.eval('st.pushes'), 0, 'a slant is not a push');
  // off the line: stand 0.36 of a tile to one side of square
  g.eval('at(m.stand[0],m.stand[1]); if(dr){ P.rx+=T*0.36; P.ry+=dr*T*0.1; } else { P.ry+=T*0.36; P.rx+=dc*T*0.1; } globalThis._pIntX=dc; globalThis._pIntY=dr; for(let k=0;k<30;k++) trapRoomsTick(16);');
  assertEq(g.eval('st.pushes'), 0, 'not squarely behind it');
  g.eval('at(m.stand[0],m.stand[1]); if(dr) P.ry+=dr*T*0.1; else P.rx+=dc*T*0.1; _pIntX=dc; _pIntY=dr; for(let k=0;k<12;k++) trapRoomsTick(16);');
  assertEq(g.eval('st.pushes'), 1, 'squarely behind it, it goes');
});

test('plates: a block will not go into the ring wall, another block, the plaque tile, the far line or a tile with something on it', () => {
  const g = mk(8520, 4); g.eval('walkIn();');
  // blocks are placed by hand, in the room's own frame (u inward from the door, v across), and leaned on from behind
  g.eval(`globalThis.F=puzzleFrame(t); globalThis.C=function(u,v){ return F.cell(u,v); };
    globalThis.DU=[C(1,0)[0]-C(0,0)[0],C(1,0)[1]-C(0,0)[1]]; globalThis.DV=[C(0,1)[0]-C(0,0)[0],C(0,1)[1]-C(0,0)[1]];
    globalThis.put=function(i,rc){ const b=st.blocks[i]; grid[b.r][b.c]=FLOOR; b.r=rc[0]; b.c=rc[1]; b.slide=0; grid[b.r][b.c]=WALL; trapIndex(); };
    globalThis.tryPush=function(i,d,k){ const b=st.blocks[i], n=st.pushes, dr=d[0]*(k||1), dc=d[1]*(k||1); at(b.r-dr,b.c-dc); P.ry+=dr*T*0.1; P.rx+=dc*T*0.1; _pIntX=dc; _pIntY=dr; for(let q=0;q<25;q++) trapRoomsTick(16); _pIntX=0;_pIntY=0; return st.pushes-n; };
    for(let i=0;i<3;i++){ const b=st.blocks[i]; grid[b.r][b.c]=FLOOR; } put(0,C(2,1)); put(1,C(2,2)); put(2,C(2,3));`); // three in a row across the room
  assertEq(g.eval('tryPush(0,DV)'), 0, 'another block is in the way');
  assertEq(g.eval('tryPush(2,DU)'), 1, 'open floor: it goes');
  g.eval('put(0,C(1,0));');
  assertEq(g.eval('tryPush(0,DV,-1)'), 0, 'the ring wall');
  g.eval('globalThis.v0=(F.vd+1<F.M&&F.vd+1!==2)?F.vd+1:F.vd-1; put(0,C(0,v0));');
  assertEq(g.eval('tryPush(0,DV,v0>F.vd?-1:1)'), 0, 'the plaque tile stays clear');
  g.eval('put(1,C(F.L-2,2));');
  assertEq(g.eval('tryPush(1,DU)'), 0, 'the far line stays clear');
  g.eval(`put(2,C(1,2)); const q=C(2,2); items.push({r:q[0],c:q[1],type:'gold',def:{},amount:5});`);
  assertEq(g.eval('tryPush(2,DU)'), 0, 'a tile with something on it');
  g.eval('items.pop();');
  assertEq(g.eval('tryPush(2,DU)'), 1, 'and it goes when the tile is clear');
  assert(g.eval('sync()'));
});

test('plates: blocks do not move before the door seals or after the room is solved', () => {
  const g = mk(8530, 2);
  // from the plaque tile, unsealed: a block set beside it cannot be pushed
  g.eval(`const e=st.entry, inw={n:[1,0],s:[-1,0],w:[0,1],e:[0,-1]}[t.doors[0].side]; const b=st.blocks[0]; grid[b.r][b.c]=FLOOR; b.r=e[0]+inw[0]; b.c=e[1]+inw[1]; grid[b.r][b.c]=WALL; trapIndex();
    at(e[0],e[1]); P.ry+=inw[0]*T*0.1; P.rx+=inw[1]*T*0.1; _pIntX=inw[1]; _pIntY=inw[0]; for(let k=0;k<30;k++) trapRoomsTick(16);`);
  assertEq(g.eval('!!t.sealed'), false); assertEq(g.eval('st.pushes'), 0, 'not before the seal');
  const g2 = mk(8531, 2); g2.eval('walkIn();');
  assertEq(g2.eval('follow(platePlan(t,20))'), 'ok');
  g2.eval(`const b=st.blocks[0]; globalThis.n0=st.pushes; for(const [dr,dc] of [[1,0],[-1,0],[0,1],[0,-1]]){ if(!trapInside(t,b.r-dr,b.c-dc)||grid[b.r-dr][b.c-dc]===WALL) continue; at(b.r-dr,b.c-dc); P.ry+=dr*T*0.1; P.rx+=dc*T*0.1; _pIntX=dc; _pIntY=dr; for(let k=0;k<30;k++) trapRoomsTick(16); }`);
  assertEq(g2.eval('st.pushes-n0'), 0, 'seated for good');
  assertEq(g2.eval('trapInteract()'), false, 'and the press is not the room\'s any more');
});

test('plates: the press slides every block back for 12 percent of the meter; free when nothing has moved; not before the seal', () => {
  const g = ready(8540); g.eval('hear();');
  assertEq(g.eval('trapInteract()'), true, 'the room takes the press');
  assertEq(g.eval('st.resets'), 0, 'nothing had moved: nothing paid');
  g.eval('push(m); globalThis.g0=st.gas;');
  assertEq(g.eval('st.blocks.some(b=>b.r!==b.r0||b.c!==b.c0)'), true);
  assertEq(g.eval('trapInteract()'), true);
  assertEq(g.eval('st.blocks.every(b=>b.r===b.r0&&b.c===b.c0)'), true, 'back where they began');
  assert(g.eval('sync()'), 'solid where they stand'); assertEq(g.eval('grid[m.to[0]][m.to[1]]'), g.eval('FLOOR'), 'and floor where they were');
  assert(Math.abs(g.eval('g0-st.gas') - g.eval('st.gasMax') * 0.12) < 1, '12 percent');
  assertEq(g.eval('st.resets'), 1); assert(g.eval('_played.some(n=>/^block_push/.test(n))'));
  assert(g.eval('platePlan(t,20)').length === g.eval('st.need'), 'the same puzzle again');
  const g2 = mk(8541, 3); g2.eval('at(st.entry[0],st.entry[1]); tick(1);');
  assertEq(g2.eval('trapInteract()'), false, 'not sealed: the press is not used');
});

test('plates: a reset never leaves him inside a block: standing where one began, he is put on the plaque tile', () => {
  for (let s = 0; s < 10; s++) {
    const g = ready(8550 + s * 13, 4);
    g.eval('push(m); const b=st.blocks.find(x=>x.r!==x.r0||x.c!==x.c0); go(b.r0,b.c0); globalThis.on=(P.r===b.r0&&P.c===b.c0);');
    if (!g.eval('on')) continue;
    g.eval('trapInteract();');
    assertEq(g.eval('P.r+","+P.c'), g.eval('st.entry[0]+","+st.entry[1]'));
    assertEq(g.eval('grid[P.r][P.c]'), g.eval('FLOOR'));
    // and from the edge of a neighbouring tile, overlapping the start cell, he is centred on his own tile
    g.eval('push(platePlan(t,20)[0]); const b2=st.blocks.find(x=>x.r!==x.r0||x.c!==x.c0); go(b2.r0,b2.c0); const nb=[[1,0],[-1,0],[0,1],[0,-1]].map(d=>[b2.r0+d[0],b2.c0+d[1]]).find(q=>trapInside(t,q[0],q[1])&&grid[q[0]][q[1]]===FLOOR); P.r=nb[0];P.c=nb[1]; P.rx=tx(nb[1])+(b2.c0-nb[1])*T*0.3; P.ry=ty(nb[0])+(b2.r0-nb[0])*T*0.3; trapInteract();');
    const hw = 0.38;
    assert(g.eval(`[[P.ry-T*${hw},P.rx-T*${hw}],[P.ry-T*${hw},P.rx+T*${hw}],[P.ry+T*${hw},P.rx-T*${hw}],[P.ry+T*${hw},P.rx+T*${hw}]].every(q=>grid[Math.floor(q[0]/T)][Math.floor(q[1]/T)]!==WALL)`), 'clear of every block');
  }
});

test('plates: after any muddle of pushes a reset gives the puzzle back, solvable from wherever he stands', () => {
  for (let s = 0; s < 12; s++) {
    const g = mk(8600 + s * 17, 2 + (s % 4)); g.eval('walkIn();');
    // a muddle: random legal pushes, by the rules (teleporting behind the block)
    g.eval(`let seed=${s + 1}; const rnd=()=>{ seed=(seed*1103515245+12345)&0x7fffffff; return seed/0x7fffffff; };
      for(let k=0;k<25&&!st.solved;k++){ const b=st.blocks[Math.floor(rnd()*st.blocks.length)], d=[[1,0],[-1,0],[0,1],[0,-1]][Math.floor(rnd()*4)];
        const sr=b.r-d[0], sc=b.c-d[1]; if(!trapInside(t,sr,sc)||grid[sr][sc]===WALL||!route(sr,sc)) continue;
        at(sr,sc); P.ry+=d[0]*T*0.1; P.rx+=d[1]*T*0.1; _pIntX=d[1]; _pIntY=d[0]; for(let q=0;q<25;q++) trapRoomsTick(16); _pIntX=0;_pIntY=0; }`);
    if (g.eval('st.solved')) continue;
    assert(g.eval('sync()'), 'grid and blocks agree after the muddle');
    g.eval('trapInteract(); tick(30);');
    const plan = g.eval('JSON.stringify(platePlan(t,20))');
    assert(plan !== 'null', 'solvable after the reset, seed ' + s);
    assertEq(JSON.parse(plan).length, g.eval('st.need'));
    assertEq(g.eval('follow(platePlan(t,20))'), 'ok', 'and walkable');
  }
});

test('plates: solved, the blocks stay seated and every tile of the room can still be walked to, the gold too', () => {
  for (let s = 0; s < 10; s++) {
    const g = mk(8700 + s * 19, 2 + (s % 4)); g.eval('walkIn();');
    assertEq(g.eval('follow(platePlan(t,20))'), 'ok');
    assert(g.eval('st.plates.every(p=>grid[p.r][p.c]===WALL)'), 'a block on every plate');
    assert(g.eval(`(function(){ for(let r=t.r0;r<=t.r1;r++) for(let c=t.c0;c<=t.c1;c++) if(grid[r][c]!==WALL&&!route(r,c)) return false; return true; })()`), 'no tile walled off');
    assert(g.eval('!!route(t.doors[0].cells[0][0],t.doors[0].cells[0][1])||!!route(st.entry[0],st.entry[1])'), 'the way out');
  }
});

test('plates: the shell runs it: the meter, the hit at empty, and a blink out puts the blocks back for nothing', () => {
  const g = ready(8800);
  g.eval('push(m); st.gas=40; P.invincible=false; P.hp=3; tick(5);');
  assertEq(g.eval('t.hurt'), 1, 'one hit point at empty'); assert(Math.abs(g.eval('st.gas/st.gasMax') - 0.5) < 0.02, 'and half a meter back');
  g.eval('at(1,1); tick(2);');
  assertEq(g.eval('t.sealed'), false, 'nobody inside: it opens');
  assertEq(g.eval('st.blocks.every(b=>b.r===b.r0&&b.c===b.c0)'), true, 'blocks back');
  assert(g.eval('sync()')); assertEq(g.eval('st.gas'), g.eval('st.gasMax'));
});

test('plates: a suspended run brings the blocks back where they were, mid puzzle', () => {
  const g = ready(8810);
  g.eval('push(m); globalThis.before=JSON.stringify(st.blocks.map(b=>[b.r,b.c])); globalThis.sv=JSON.parse(JSON.stringify(trapRoomsSave())); trapRoomsLoad(sv); t=trapRooms[0]; st=t.st;');
  assertEq(g.eval('JSON.stringify(st.blocks.map(b=>[b.r,b.c]))'), g.eval('before'));
  assertEq(g.eval('t.sealed'), true); assert(g.eval('sync()'), 'the saved maze has them solid');
  assert(g.eval('st.blocks.every(b=>_trapGlass.has(b.r*COLS+b.c))'), 'seen past again');
  assertEq(g.eval('follow(platePlan(t,20))'), 'ok', 'and it can be finished');
});

test('plates: draws every state without error; the clue is on the screen in the room, the meter once sealed, nothing when solved', () => {
  const g = ready(8820);
  g.eval(`globalThis.errs=[]; globalThis.hudN=function(){ let n=0; const o=fogCtx.strokeRect; fogCtx.strokeRect=function(){ n++; }; try{ drawTrapHud(); }catch(e){ errs.push(String(e)); } fogCtx.strokeRect=o; return n; };
    globalThis.drawIt=function(){ try{ platesDraw(t); }catch(e){ errs.push(String(e)); } };`);
  g.eval('drawIt(); lean(dr,dc,6); drawIt(); push(m); drawIt();');
  assert(g.eval('hudN()') >= 3, 'frame, plates, meter');
  g.eval('follow(platePlan(t,20)); drawIt();');
  assertEq(g.eval('hudN()'), 0, 'solved: no panel');
  g.eval('at(1,1); tick(1);'); assertEq(g.eval('hudN()'), 0, 'outside: no panel');
  assertEq(g.eval('errs.join("|")'), '');
});

test('plates: on a slow phone (30 frames a second) the plan can still be walked and pushed', () => {
  for (let s = 0; s < 6; s++) {
    const g = mk(8900 + s * 23, 2 + (s % 4));
    // a step is 0.14 of a tile at this rate, so the walker stops within 0.08 (the prize line's speed pick up would double the step: taken out)
    g.eval('powerupItems=powerupItems.filter(i=>!trapInside(t,i.r,i.c)); walkIn(); TOL=T*0.08; frame=function(){ movePlayer(33); trapRoomsTick(33); frames++; };');
    assertEq(g.eval('follow(platePlan(t,20))'), 'ok', 'seed ' + s);
    assertEq(g.eval('st.solved'), true); assertEq(g.eval('t.hurt||0'), 0);
  }
});
