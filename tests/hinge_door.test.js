'use strict';
// hinge_door.test.js: the Spiked Hinge Door trap room (docs/HORNFALL_MASTER.md (TRAP_ROOMS_DESIGN) sections 4 and 20).
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

function demo(seed, tier) {
  for (let s = seed; s < seed + 60; s++) {
    const g = createGame({ seed: s });
    g.eval(`_trapDemo=true; _trapDemoOnly='hinge_door'; tier=${tier || 3}; totalRuns=0; initGame(); phase='PLAY';`);
    if (g.eval('trapRooms.length') > 0) return g;
  }
  throw new Error('no spiked door hallway in 60 seeds');
}
const room = g => JSON.parse(g.eval('JSON.stringify(trapRooms[0])'));

test('hinge door: opens after 24 escapes, never on Tier I, and is a 2 wide shortcut with a door at each end', () => {
  const g = createGame({ seed: 2000 });
  g.eval('tier=3; dailyMode=false;');
  assertEq(g.eval('totalRuns=23; trapKindsOpen().hinge_door'), undefined, 'closed at 23');
  assert(g.eval('totalRuns=24; trapKindsOpen().hinge_door') > 0, 'open at 24');
  assertEq(g.eval('tier=1; totalRuns=60; trapKindsOpen().hinge_door'), undefined, 'not on tier 1');
  const seen = { h: 0, v: 0 };
  for (let seed = 2001; seed < 2025; seed++) {
    const t = room(demo(seed, 2 + (seed % 4)));
    assertEq(t.kind, 'hinge_door'); assertEq(t.job, 'shortcut'); assertEq(t.doors.length, 2);
    for (const dr of t.doors) assertEq(dr.cells.length, 2, 'both doors are 2 wide (a Minotaur fits)');
    const H = t.r1 - t.r0 + 1, W = t.c1 - t.c0 + 1;
    assert(Math.min(H, W) === 2 && [7, 9].includes(Math.max(H, W)), `a 2 wide hallway of 7 or 9: ${H}x${W}`);
    assertEq(t.doors.map(x => x.side).sort().join(''), W > H ? 'ew' : 'ns', 'the doors are at the two ends');
    seen[t.st.axis]++;
  }
  assert(seen.h > 0 && seen.v > 0, 'both directions turn up: ' + JSON.stringify(seen));
});

test('hinge door: one door in a 7 hallway, two on opposite walls in a 9, with safe tiles before, between and after', () => {
  const lens = new Set();
  for (let seed = 2030; seed < 2050; seed++) {
    const t = room(demo(seed)), L = Math.max(t.r1 - t.r0, t.c1 - t.c0) + 1; lens.add(L);
    assertEq(t.st.doors.map(d => d.k).join(','), L === 7 ? '2' : '1,5');
    if (L === 9) assert(t.st.doors[0].side !== t.st.doors[1].side, 'hung on opposite walls');
    const ph = t.st.doors.map(d => d.t);
    if (L === 9) assert(Math.abs(ph[1] - ph[0]) > 1000, 'half a beat apart: ' + ph);
  }
  assert(lens.has(7) && lens.has(9), 'both lengths turn up');
});

test('hinge door: the beat runs open, tell, swing, hold, back, and the door only moves after the tell', () => {
  const g = createGame({ seed: 2060 });
  g.eval('tier=3; dailyMode=false; var st=Object.assign({},hdoorTimes());');
  const ph = t => JSON.parse(g.eval(`JSON.stringify(hdoorPhase(st,${t}))`));
  const S = JSON.parse(g.eval('JSON.stringify(st)'));
  assertEq(ph(0).ph, 'open'); assertEq(ph(0).ang, 0);
  assertEq(ph(S.open + 1).ph, 'tell'); assertEq(ph(S.open + 1).ang, 0, 'the door does not move in the tell');
  const sw = ph(S.open + S.tell + 1); assertEq(sw.ph, 'swing'); assert(sw.ang < 0.1);
  const hold = ph(S.open + S.tell + S.swing + 1); assertEq(hold.ph, 'hold'); assertEq(hold.ang, 1);
  const back = ph(S.open + S.tell + S.swing + S.hold + 10); assertEq(back.ph, 'back'); assert(back.ang < 1 && back.ang > 0.5);
  assertEq(g.eval('hdoorCycle(st)'), S.open + S.tell + S.swing + S.hold + S.back);
});

test('hinge door: the tell is never under half a second, the open window is generous, and both shrink on later tiers', () => {
  const g = createGame({ seed: 2070 });
  const rows = [2, 3, 4, 5, 6, 9].map(t => JSON.parse(g.eval(`tier=${t}; dailyMode=false; JSON.stringify(hdoorTimes())`)));
  for (const r of rows) { assert(r.tell >= 520, 'tell ' + r.tell); assert(r.open >= 1250, 'open ' + r.open); }
  assert(rows[0].open > rows[3].open && rows[0].tell > rows[3].tell, 'shorter on tier 5');
  assertEq(JSON.stringify(rows[3]), JSON.stringify(rows[4]), 'the floor holds past tier 5');
  const daily = JSON.parse(g.eval('tier=1; dailyMode=true; JSON.stringify(hdoorTimes())'));
  assertEq(JSON.stringify(daily), JSON.stringify(rows[1]), 'the Daily is a tier 3 beat for everyone');
});

// A careful walker, either way along the hallway and along either wall: it enters a door's station only when the door
// will stay still for as long as it takes to get out the far side, and never stops inside one.
function crossing(g, dir, row) {
  return JSON.parse(g.eval(`(function(){
    const t=trapRooms[0],st=t.st,h=st.axis==='h',L=h?t.c1-t.c0+1:t.r1-t.r0+1,base=(h?t.c0:t.r0),dir=${dir},row=${row};
    P.invincible=false;P.hp=1;P.alive=true;
    const speed=PSPEED*T/1000, start=dir>0?base*T+T/2:(base+L-1)*T+T/2, end=dir>0?(base+L-1)*T+T/2:base*T+T/2; let pos=start;
    function place(){
      const across=h?(row?ty(t.r1):ty(t.r0)):(row?tx(t.c1):tx(t.c0));
      if(h){P.rx=pos;P.ry=across;P.c=Math.floor(pos/T);P.r=row?t.r1:t.r0;} else {P.ry=pos;P.rx=across;P.r=Math.floor(pos/T);P.c=row?t.c1:t.c0;}
    }
    place(); let ms=0, waited=0;
    while(P.alive&&(dir>0?pos<end:pos>end)&&ms<180000){
      let go=true;
      for(const d of st.doors){
        const hA=(base+d.k)*T+T*0.1, lo=hA-T*0.5, hi=hA+T*1.8+T*0.5;  // the station, with the player's reach
        const inside=pos>lo&&pos<hi;
        if(inside) break;                                              // already in: never stop in a station
        const dist=dir>0?(pos<lo?hi-pos:-1):(pos>hi?pos-lo:-1);
        if(dist<0) continue;
        if(dist>T*4) continue;                                         // not the next one yet
        const p=hdoorPhase(st,d.t); let left;
        if(p.ph==='open') left=st.open-d.t+st.tell; else if(p.ph==='tell') left=st.tell*(1-p.tf); else left=-1;
        if(left<dist/speed+120) go=false;
        break;
      }
      if(go) pos+=dir*speed*16; else waited+=16;
      place(); trapRoomsTick(16); ms+=16;
    }
    return JSON.stringify({alive:P.alive,reached:dir>0?pos>=end:pos<=end,ms,waited});
  })()`));
}

test('hinge door: a careful walker always gets through, on every tier, both ways, along either wall', () => {
  let n = 0;
  for (let seed = 2080; seed < 2112; seed++) {
    const tr = 2 + (seed % 5), g = demo(seed, tr);
    const r = crossing(g, seed % 2 ? 1 : -1, (seed >> 1) % 2); n++;
    assert(r.alive && r.reached, `seed ${seed} tier ${tr}: ${JSON.stringify(r)}`);
    assert(r.ms < 40000, 'a crossing takes a sensible time: ' + r.ms);
  }
  assert(n >= 30);
});

test('hinge door: the tiles before, between and after the doors are safe to wait on for ever', () => {
  for (const seed of [2120, 2121, 2122, 2123, 2124, 2125]) {
    const g = demo(seed), t = room(g), L = Math.max(t.r1 - t.r0, t.c1 - t.c0) + 1;
    const safe = L === 7 ? [0, 1, 4, 5, 6] : [0, 3, 4, 7, 8];
    for (const k of safe) for (const row of [0, 1]) {
      g.eval(`var t=trapRooms[0], st=t.st, h=st.axis==='h', base=h?t.c0:t.r0; P.invincible=false; P.hp=1; P.alive=true;
        var x=(base+${k})*T+T/2, a=h?(${row}?ty(t.r1):ty(t.r0)):(${row}?tx(t.c1):tx(t.c0));
        if(h){P.rx=x;P.ry=a;P.c=base+${k};P.r=${row}?t.r1:t.r0;} else {P.ry=x;P.rx=a;P.r=base+${k};P.c=${row}?t.c1:t.c0;}
        for(let i=0;i<260&&P.alive;i++) trapRoomsTick(16);`); // 4 s, a whole beat or so
      assertEq(g.eval('P.alive'), true, `seed ${seed} length ${L} tile ${k} row ${row} is safe`);
    }
  }
});

test('hinge door: a player left in the station is hit when the door swings, never in the tell, and an invincible one is missed', () => {
  const g = demo(2130);
  g.eval(`var t=trapRooms[0], st=t.st, h=st.axis==='h', base=h?t.c0:t.r0, d=st.doors[0]; P.invincible=false; P.hp=1; P.alive=true;
    for(const o of st.doors) o.t=0; d.t=st.open+1;     // the start of the tell
    var x=(base+d.k)*T+T*1.0, rowc=(d.side===0); // the near row of the station: the tile beside the hinge wall
    var a=h?(d.side===0?ty(t.r0):ty(t.r1)):(d.side===0?tx(t.c0):tx(t.c1));
    if(h){P.rx=x;P.ry=a;P.c=Math.floor(x/T);P.r=d.side===0?t.r0:t.r1;} else {P.ry=x;P.rx=a;P.r=Math.floor(x/T);P.c=d.side===0?t.c0:t.c1;}`);
  g.eval('for(let i=0;i<Math.floor((st.tell-60)/16);i++){ for(const o of st.doors) if(o!==d) o.t=0; trapRoomsTick(16); }');
  assertEq(g.eval('P.alive'), true, 'standing in the station during the tell is not yet a hit');
  g.eval('for(let i=0;i<60&&P.alive;i++){ for(const o of st.doors) if(o!==d) o.t=0; trapRoomsTick(16); }');
  assertEq(g.eval('P.alive'), false, 'the swing that follows is');
  assertEq(g.eval('t.hurt'), 1);
  const k = demo(2131);
  k.eval(`var t=trapRooms[0], st=t.st, h=st.axis==='h', base=h?t.c0:t.r0, d=st.doors[0]; P.invincible=true; P.alive=true; P.hp=1;
    var x=(base+d.k)*T+T*1.0, a=h?(d.side===0?ty(t.r0):ty(t.r1)):(d.side===0?tx(t.c0):tx(t.c1));
    if(h){P.rx=x;P.ry=a;P.c=Math.floor(x/T);P.r=d.side===0?t.r0:t.r1;} else {P.ry=x;P.rx=a;P.r=Math.floor(x/T);P.c=d.side===0?t.c0:t.c1;}
    for(let i=0;i<400;i++) trapRoomsTick(16);`);
  assertEq(k.eval('P.alive'), true);
});

test('hinge door: the door is deadly across the whole hallway while it is across, and the geometry turns with the hinge side', () => {
  for (const seed of [2140, 2141, 2142, 2143]) {
    const g = demo(seed);
    const r = JSON.parse(g.eval(`(function(){
      const t=trapRooms[0], st=t.st, out=[];
      for(const d of st.doors){
        const gm=hdoorGeom(t,d), tip0=hdoorTip(gm,0), tip1=hdoorTip(gm,1), h=st.axis==='h';
        // flat: the tip is along the hallway, still on the hinge's wall side. across: the tip is on the far side
        const across0=h?tip0.y:tip0.x, across1=h?tip1.y:tip1.x, hinge=h?gm.hy:gm.hx;
        out.push({flat:Math.abs(across0-hinge)<1e-6, crossed:Math.abs(across1-hinge)>=T*1.7, len0:Math.hypot(tip0.x-gm.hx,tip0.y-gm.hy)/T});
      }
      return JSON.stringify(out);
    })()`));
    for (const o of r) { assert(o.flat, 'at rest it lies along its wall'); assert(o.crossed, 'across, it reaches the far wall'); assert(Math.abs(o.len0 - 1.8) < 1e-6); }
  }
});

test('hinge door: the squeak plays at the tell and the slam at the far wall; the slam is loud only while somebody is in the hallway, at most every 2.4 s', () => {
  const g = demo(2150);
  g.eval(`globalThis._played=[]; playSoundAt=function(n){ _played.push(n); }; globalThis._noise=[]; loudNoise=function(r,c,rg){ _noise.push(rg); };
    var t=trapRooms[0]; P.invincible=true; P.r=2;P.c=2;P.rx=tx(2);P.ry=ty(2);`);
  g.eval('for(let i=0;i<700;i++) trapRoomsTick(16);');
  assertEq(g.eval('_noise.length'), 0, 'silent to the Minotaur when nobody is in it');
  assert(g.eval('_played.includes("hinge_squeak")&&_played.includes("door_slam")'), 'but the room still squeaks and slams');
  g.eval(`_noise.length=0; P.r=t.r0;P.c=t.c0;P.rx=tx(t.c0);P.ry=ty(t.r0);`);
  g.eval('for(let i=0;i<900;i++) trapRoomsTick(16);');
  const n = g.eval('_noise.length');
  assert(n >= 2 && n <= 6, 'noise while inside, rate limited: ' + n);
  assertEq(g.eval('_noise[0]'), Math.round(14 * 0.7), 'a little under the full trap range');
});

test('hinge door: a Minotaur is not hurt, pays a small path cost and slows a little', () => {
  const g = demo(2160);
  g.eval('var t=trapRooms[0]; var E=enemies[0]; E.r=t.r0;E.c=t.c0+1; E.alive=true;');
  assertEq(g.eval('trapMinoCost(t.r0,t.c0+1)'), 4); assertEq(g.eval('trapMinoSpeed(E)'), 0.85);
  g.eval('for(let i=0;i<700;i++) trapRoomsTick(16);');
  assertEq(g.eval('E.alive'), true);
});

test('hinge door: no loot in a shortcut room', () => {
  const g = demo(2170), t = room(g);
  assert(!JSON.parse(g.eval('JSON.stringify(items.concat(powerupItems))')).some(it => it.r >= t.r0 && it.r <= t.r1 && it.c >= t.c0 && it.c <= t.c1), 'nothing inside');
  assertEq(g.eval('trapRooms[0].st.prize'), undefined);
});

test('hinge door: the beat survives a save, and a long frame never skips a door past its tell', () => {
  const g = demo(2180);
  g.eval('for(let i=0;i<137;i++) trapRoomsTick(16);');
  const want = g.eval('JSON.stringify(trapRoomsSave())');
  g.eval('trapRoomsLoad(JSON.parse(JSON.stringify(trapRoomsSave())))');
  assertEq(g.eval('JSON.stringify(trapRoomsSave())'), want);
  g.eval(`var st=trapRooms[0].st; for(const d of st.doors) d.t=st.open-5; trapRoomsTick(5000);`);
  assert(g.eval('trapRooms[0].st.doors.every(d=>Math.abs(d.t-(st.open-5+50))<1e-6)'), 'one tick moved each door by 50 ms at most');
});

test('hinge door: draws every state without error, in both directions, with the picture and without', () => {
  for (const seed of [2190, 2191, 2192, 2193]) {
    const g = demo(seed);
    g.eval(`var st=trapRooms[0].st; camX=Math.max(0,tx(trapRooms[0].c0)-200);camY=Math.max(0,ty(trapRooms[0].r0)-200); invalidateFloorCache();
      for(let i=0;i<420;i++){ trapRoomsTick(16); if(i%35===0) drawAll(); }`);
  }
  // with the picture: a fake loaded strip
  const g = demo(2194);
  g.eval(`TrapArt._reg.hinge_door={ok:true,img:{},cell:128,frames:[0,1,2,3,4,5,6,7].map(i=>({sx:i*128,sy:0,w:32,h:110}))};
    ctx.drawImage=function(){ globalThis._pics=(globalThis._pics||0)+1; };
    var st=trapRooms[0].st; for(let i=0;i<420;i++){ trapRoomsTick(16); if(i%35===0) drawAll(); }`);
  assert(g.eval('_pics') > 0, 'the picture is used when it is there');
});
