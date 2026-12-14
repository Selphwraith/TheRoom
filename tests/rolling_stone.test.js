'use strict';
// rolling_stone.test.js: the Rolling Stone trap room (docs/HORNFALL_MASTER.md (TRAP_ROOMS_DESIGN) sections 4 and 18).
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

function demo(seed, tier) {
  for (let s = seed; s < seed + 80; s++) {
    const g = createGame({ seed: s });
    g.eval(`_trapDemo=true; _trapDemoOnly='rolling_stone'; tier=${tier || 3}; totalRuns=0; initGame(); phase='PLAY';`);
    if (g.eval('trapRooms.length') > 0) return g;
  }
  throw new Error('no rolling stone in 80 seeds');
}
const room = g => JSON.parse(g.eval('JSON.stringify(trapRooms[0])'));
// helpers inside the page: put the player on lane line o (1 or 2) at position k along the hallway
const PRE = `var t=trapRooms[0], st=t.st, h=st.axis==='h';
  function cell(k,o){ return h?[t.r0+o,t.c0+k]:[t.r0+k,t.c0+o]; }
  function put(k,o){ const [r,c]=cell(k,o); P.r=r;P.c=c;P.rx=tx(c);P.ry=ty(r); }
  P.invincible=false; P.hp=1; P.alive=true; globalThis._noise=[]; globalThis._played=[]; loudNoise=function(r,c,rg){ _noise.push(rg); }; playSoundAt=function(n){ _played.push(n); };`;
// walk onto the plate from the low end (so the stone comes from the high end)
const PRESS = `put(st.plateK-1,1); trapRoomsTick(16); put(st.plateK,1); trapRoomsTick(16);`;

test('rolling stone: opens after 20 escapes, never on Tier I, and is a shortcut with two 2 wide doors on the lane', () => {
  const g = createGame({ seed: 3300 });
  g.eval('tier=3; dailyMode=false;');
  assertEq(g.eval('totalRuns=19; trapKindsOpen().rolling_stone'), undefined, 'closed at 19');
  assert(g.eval('totalRuns=20; trapKindsOpen().rolling_stone') > 0, 'open at 20');
  assertEq(g.eval('tier=1; totalRuns=40; trapKindsOpen().rolling_stone'), undefined, 'not on tier 1');
  const seen = { h: 0, v: 0 };
  for (let seed = 3301; seed < 3321; seed++) {
    const t = room(demo(seed, 2 + (seed % 4)));
    assertEq(t.job, 'shortcut'); assertEq(t.doors.length, 2);
    const H = t.r1 - t.r0 + 1, W = t.c1 - t.c0 + 1;
    assert(Math.min(H, W) === 4 && [9, 11].includes(Math.max(H, W)), `4 by 9 or 11: ${H}x${W}`);
    assertEq(t.doors.map(x => x.side).sort().join(''), W > H ? 'ew' : 'ns');
    for (const d of t.doors) {
      assertEq(d.cells.length, 2);
      const lane = W > H ? d.cells.map(c => c[0] - t.r0) : d.cells.map(c => c[1] - t.c0);
      assertEq(lane.join(','), '1,2', 'the door is on the lane, the two middle lines');
    }
    seen[t.st.axis]++;
  }
  assert(seen.h > 0 && seen.v > 0, JSON.stringify(seen));
});

test('rolling stone: the lane is clear, the outer lines are wall except a niche every other tile, and a Minotaur fits through', () => {
  for (let seed = 3330; seed < 3342; seed++) {
    const g = demo(seed), t = room(g), L = Math.max(t.r1 - t.r0, t.c1 - t.c0) + 1, h = t.st.axis === 'h';
    const cellAt = (k, o) => h ? [t.r0 + o, t.c0 + k] : [t.r0 + k, t.c0 + o];
    const floor = (k, o) => { const [r, c] = cellAt(k, o); return g.eval(`grid[${r}][${c}]===FLOOR`); };
    for (let k = 0; k < L; k++) { assert(floor(k, 1) && floor(k, 2), 'lane tile ' + k); }
    const ks = t.st.alcoves.map(a => a.k);
    assertEq(ks.join(','), (L === 9 ? [1, 3, 5, 7] : [1, 3, 5, 7, 9]).join(','));
    for (let k = 0; k < L; k++) for (const o of [0, 3]) {
      const a = t.st.alcoves.find(x => x.k === k && x.side === (o ? 1 : 0));
      assertEq(floor(k, o), !!a, `outer line ${o} at ${k}: floor only for a niche`);
    }
    assert(t.st.alcoves.every((a, i) => a.side === (i % 2 ? 1 - t.st.alcoves[0].side : t.st.alcoves[0].side)), 'alternate walls');
    // a Minotaur's anchor is the bottom right cell of its 2 by 2 body
    const anchor = d => d.side === 'w' || d.side === 'e' ? [d.out[0] + 1, d.side === 'e' ? d.out[1] + 1 : d.out[1]] : [d.side === 's' ? d.out[0] + 1 : d.out[0], d.out[1] + 1];
    const a = anchor(t.doors[0]), b = anchor(t.doors[1]);
    assert(g.eval(`(function(){ const p=astar(${a[0]},${a[1]},${b[0]},${b[1]},null,false,2); return !!p&&p.length>0; })()`), 'a size 2 Minotaur can path through');
  }
});

test('rolling stone: pressing the plate starts a loud rumble and a tell of at least 0.9 s, then a boulder comes from the end you were heading for', () => {
  const g = demo(3350);
  g.eval(PRE + PRESS);
  assert(g.eval('st.stone&&st.stone.ph==="tell"'), 'the tell is running');
  assert(g.eval('_played.includes("plate_click")&&_played.includes("boulder_roll")'), 'click and rumble');
  assertEq(g.eval('_noise.length'), 1); assertEq(g.eval('_noise[0]'), Math.round(14 * 1.2), 'a big noise');
  assertEq(g.eval('st.stone.from'), 1, 'heading toward the high end, so it starts there');
  assert(g.eval('st.stone.t')>=880, 'tell ' + g.eval('st.stone.t'));
  g.eval('put(2,1); for(let i=0;i<40;i++) trapRoomsTick(16);'); // 640 ms: still rumbling
  assertEq(g.eval('st.stone.ph'), 'tell');
  g.eval('for(let i=0;i<30;i++) trapRoomsTick(16);');
  assertEq(g.eval('st.stone.ph'), 'roll');
  // and from the other direction
  const h = demo(3351);
  h.eval(PRE + `put(st.plateK+1,2); trapRoomsTick(16); put(st.plateK,2); trapRoomsTick(16);`);
  assertEq(h.eval('st.stone.from'), 0, 'heading toward the low end, so it starts there');
});

test('rolling stone: the tell and the speed follow the tier, and the tell is never under 0.9 s', () => {
  const g = createGame({ seed: 3360 });
  const tells = [2, 3, 4, 5, 6].map(t => g.eval(`tier=${t}; stoneTellMs()`));
  assert(tells.every(x => x >= 900), '' + tells); assert(tells[0] > tells[3]); assertEq(tells[3], tells[4]);
  const sp = [2, 5].map(t => g.eval(`tier=${t}; stoneSpeed()/T*1000`));
  assert(Math.abs(sp[0] - 5.5) < 1e-9 && Math.abs(sp[1] - 7) < 1e-9, '' + sp);
});

test('rolling stone: it crushes a player left in the lane, and misses one in any niche, or an invincible one', () => {
  const g = demo(3370);
  g.eval(PRE + PRESS + 'put(st.plateK,2);');
  g.eval('for(let i=0;i<400&&P.alive;i++) trapRoomsTick(16);');
  assertEq(g.eval('P.alive'), false, 'left in the lane');
  assertEq(g.eval('t.hurt'), 1);
  // every niche is safe
  const t0 = room(demo(3371)); const nA = t0.st.alcoves.length;
  for (let i = 0; i < nA; i++) {
    const k = demo(3371);
    k.eval(PRE + PRESS + `var A=st.alcoves[${i}]; var [nr,nc]=cell(A.k,A.side?3:0); P.r=nr;P.c=nc;P.rx=tx(nc);P.ry=ty(nr);`);
    k.eval('for(let i=0;i<500;i++) trapRoomsTick(16);');
    assertEq(k.eval('P.alive'), true, 'niche ' + i);
    assertEq(k.eval('st.stone'), null, 'the boulder has gone past');
  }
  const v = demo(3372);
  v.eval(PRE + PRESS + 'P.invincible=true; put(st.plateK,1);');
  v.eval('for(let i=0;i<400;i++) trapRoomsTick(16);');
  assertEq(v.eval('P.alive'), true);
});

test('rolling stone: a runner who dives into the nearest niche as soon as the plate goes down always lives, on every tier', () => {
  let runs = 0;
  for (let seed = 3380; seed < 3410; seed++) {
    const tier = 2 + (seed % 5), g = demo(seed, tier);
    const dirHigh = seed % 2 === 0; // heading toward the high end, or the low end
    const r = JSON.parse(g.eval(PRE + `(function(){
      const speed=PSPEED*T/1000;
      ${dirHigh ? 'put(st.plateK-1,1); trapRoomsTick(16); put(st.plateK,1);' : 'put(st.plateK+1,2); trapRoomsTick(16); put(st.plateK,2);'}
      trapRoomsTick(16);
      if(!st.stone) return JSON.stringify({err:'no stone'});
      // nearest niche by walking distance
      let best=null; for(const A of st.alcoves){ const [nr,nc]=cell(A.k,A.side?3:0); const d=Math.abs(nr-P.r)+Math.abs(nc-P.c); if(!best||d<best.d) best={d,nr,nc}; }
      let ms=0; const tx_=tx(best.nc), ty_=ty(best.nr);
      while(P.alive&&ms<6000&&(st.stone||ms<100)){
        // along the hallway first, then across, as a thumb would
        let dx=tx_-P.rx, dy=ty_-P.ry; const step=speed*16;
        if(Math.abs(dx)>1){ P.rx+=Math.sign(dx)*Math.min(step,Math.abs(dx)); } else if(Math.abs(dy)>1){ P.ry+=Math.sign(dy)*Math.min(step,Math.abs(dy)); }
        P.c=Math.floor(P.rx/T); P.r=Math.floor(P.ry/T);
        trapRoomsTick(16); ms+=16;
      }
      return JSON.stringify({alive:P.alive,gone:!st.stone,ms,dist:best.d});
    })()`));
    assert(!r.err && r.alive && r.gone, `seed ${seed} tier ${tier}: ${JSON.stringify(r)}`);
    runs++;
  }
  assert(runs >= 30);
});

test('rolling stone: the plate loads again after the boulder has gone, not before', () => {
  const g = demo(3420);
  g.eval(PRE + PRESS + 'put(2,0>1?1:1); P.invincible=true;');
  g.eval('for(let i=0;i<300&&st.stone;i++) trapRoomsTick(16);');
  assertEq(g.eval('st.stone'), null); assert(g.eval('st.cd>5000'), 'cooling down');
  g.eval(`put(st.plateK,1); trapRoomsTick(16); trapRoomsTick(16);`);
  assertEq(g.eval('st.stone'), null, 'standing on a spent plate does nothing');
  g.eval('for(let i=0;i<400;i++) trapRoomsTick(16);');
  assertEq(g.eval('st.cd'), 0);
  g.eval(`put(st.plateK-1,1); trapRoomsTick(16); put(st.plateK,1); trapRoomsTick(16);`);
  assert(g.eval('!!st.stone'), 'live again');
});

test('rolling stone: a Minotaur is not hurt, does not press the plate, pays 5 extra a tile and slows a little', () => {
  const g = demo(3430);
  g.eval('var t=trapRooms[0], st=t.st; var E=enemies[0]; E.alive=true; var h=st.axis===\'h\'; E.r=h?t.r0+1:t.r0+st.plateK; E.c=h?t.c0+st.plateK:t.c0+1; P.r=2;P.c=2;');
  assertEq(g.eval('trapMinoCost(E.r,E.c)'), 5); assertEq(g.eval('trapMinoSpeed(E)'), 0.85);
  g.eval('for(let i=0;i<100;i++) trapRoomsTick(16);');
  assertEq(g.eval('st.stone'), null); assertEq(g.eval('E.alive'), true);
});

test('rolling stone: no loot in a shortcut room', () => {
  const g = demo(3440);
  const t = room(g);
  assert(!JSON.parse(g.eval('JSON.stringify(items.concat(powerupItems))')).some(it => it.r >= t.r0 && it.r <= t.r1 && it.c >= t.c0 && it.c <= t.c1));
});

test('rolling stone: a rumble and a boulder in flight survive a save', () => {
  const g = demo(3450);
  g.eval(PRE + PRESS + 'P.invincible=true; put(2,1);');
  let want = g.eval('JSON.stringify(trapRoomsSave())');
  g.eval('trapRoomsLoad(JSON.parse(JSON.stringify(trapRoomsSave())))');
  assertEq(g.eval('JSON.stringify(trapRoomsSave())'), want, 'mid tell');
  g.eval('for(let i=0;i<70;i++) trapRoomsTick(16);');
  assertEq(g.eval('trapRooms[0].st.stone.ph'), 'roll');
  want = g.eval('JSON.stringify(trapRoomsSave())');
  g.eval('trapRoomsLoad(JSON.parse(JSON.stringify(trapRoomsSave())))');
  assertEq(g.eval('JSON.stringify(trapRoomsSave())'), want, 'mid roll');
});

test('rolling stone: a long frame never lets the boulder skip over a player', () => {
  const g = demo(3460);
  g.eval(PRE + PRESS);
  g.eval('for(let i=0;i<60;i++) trapRoomsTick(16);'); // into the roll
  const before = g.eval('st.stone.pos');
  g.eval('trapRoomsTick(5000);');
  assert(Math.abs(g.eval('st.stone?st.stone.pos:st.cd') - before) <= g.eval('stoneSpeed()*50')+1e-6 || g.eval('st.stone===null'), 'one frame moves it 50 ms at most');
});

test('rolling stone: draws every state without error, in both directions', () => {
  for (const seed of [3470, 3471, 3472, 3473]) {
    const g = demo(seed);
    g.eval(PRE + `P.invincible=true; camX=Math.max(0,tx(t.c0)-200);camY=Math.max(0,ty(t.r0)-200); invalidateFloorCache(); drawAll();` + PRESS + `
      for(let i=0;i<260;i++){ trapRoomsTick(16); if(i%25===0) drawAll(); }`);
  }
});
