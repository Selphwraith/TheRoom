'use strict';
// blades.test.js: the Hallway of Blades trap room (docs/HORNFALL_MASTER.md (TRAP_ROOMS_DESIGN) sections 4 and 16).
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

function demo(seed, tier) {
  for (let s = seed; s < seed + 60; s++) {
    const g = createGame({ seed: s });
    g.eval(`_trapDemo=true; _trapDemoOnly='blades'; tier=${tier || 3}; totalRuns=0; initGame(); phase='PLAY';`);
    if (g.eval('trapRooms.length') > 0) return g;
  }
  throw new Error('no blade hallway in 60 seeds');
}
const room = g => JSON.parse(g.eval('JSON.stringify(trapRooms[0])'));

test('blades: opens after 12 escapes, never on Tier I, and is a shortcut with two wide doors at the ends', () => {
  const g = createGame({ seed: 1000 });
  g.eval('tier=3; dailyMode=false;');
  assertEq(g.eval('totalRuns=11; trapKindsOpen().blades'), undefined, 'closed at 11');
  assert(g.eval('totalRuns=12; trapKindsOpen().blades') > 0, 'open at 12');
  assertEq(g.eval('tier=1; totalRuns=40; trapKindsOpen().blades'), undefined, 'not on tier 1');
  const seen = { h: 0, v: 0 };
  for (let seed = 1001; seed < 1025; seed++) {
    const d = demo(seed, 2 + (seed % 4)), t = room(d);
    assertEq(t.kind, 'blades'); assertEq(t.job, 'shortcut'); assertEq(t.doors.length, 2);
    for (const dr of t.doors) assertEq(dr.cells.length, 2, 'both doors are 2 wide (a Minotaur fits)');
    const H = t.r1 - t.r0 + 1, W = t.c1 - t.c0 + 1;
    assert(Math.min(H, W) === 2 && [7, 9].includes(Math.max(H, W)), `a 2 wide hallway of 7 or 9: ${H}x${W}`);
    const sides = t.doors.map(x => x.side).sort().join('');
    assertEq(sides, W > H ? 'ew' : 'ns', 'the doors are at the two ends, never in the long walls');
    seen[t.st.axis]++;
    assertEq(t.st.axis, W > H ? 'h' : 'v');
  }
  assert(seen.h > 0 && seen.v > 0, 'both directions turn up: ' + JSON.stringify(seen));
});

test('blades: one blade every other tile, so the tiles at the ends and between are always safe gaps', () => {
  for (let seed = 1030; seed < 1042; seed++) {
    const t = room(demo(seed)), L = Math.max(t.r1 - t.r0, t.c1 - t.c0) + 1;
    const ks = t.st.blades.map(b => b.k);
    assertEq(ks.join(','), (L === 7 ? [1, 3, 5] : [1, 3, 5, 7]).join(','));
    assert(!ks.includes(0) && !ks.includes(L - 1), 'the entry and exit tiles are gaps');
    assert(t.st.blades.every((b, i) => b.side === (i % 2 ? 1 - t.st.blades[0].side : t.st.blades[0].side)), 'sides alternate');
  }
});

test('blades: the beat runs open, tell, out, hold, back, and a blade is only out of its slot after the tell', () => {
  const g = createGame({ seed: 1050 });
  g.eval('tier=3; dailyMode=false; var st=Object.assign({},bladeTimes());');
  const ph = t => JSON.parse(g.eval(`JSON.stringify(bladePhase(st,${t}))`));
  const T0 = JSON.parse(g.eval('JSON.stringify(st)'));
  assertEq(ph(0).ph, 'open'); assertEq(ph(0).ext, 0);
  assertEq(ph(T0.open + 1).ph, 'tell'); assertEq(ph(T0.open + 1).ext, 0, 'nothing is out during the tell');
  assertEq(ph(T0.open + T0.tell + 1).ph, 'out'); assert(ph(T0.open + T0.tell + 1).ext < 0.1);
  assertEq(ph(T0.open + T0.tell + T0.out + 1).ph, 'hold'); assertEq(ph(T0.open + T0.tell + T0.out + 1).ext, 1);
  const back = ph(T0.open + T0.tell + T0.out + T0.hold + 10);
  assertEq(back.ph, 'back'); assert(back.ext < 1 && back.ext > 0.5);
  assertEq(g.eval('bladeCycle(st)'), T0.open + T0.tell + T0.out + T0.hold + T0.back);
});

test('blades: the tell is never under half a second, the safe window is generous, and both shrink on later tiers', () => {
  const g = createGame({ seed: 1060 });
  const rows = [2, 3, 4, 5, 6, 9].map(t => JSON.parse(g.eval(`tier=${t}; dailyMode=false; JSON.stringify(bladeTimes())`)));
  for (const r of rows) { assert(r.tell >= 520, 'tell ' + r.tell); assert(r.open >= 1000, 'open ' + r.open); }
  assert(rows[0].open > rows[3].open && rows[0].tell > rows[3].tell, 'shorter on tier 5');
  assertEq(JSON.stringify(rows[3]), JSON.stringify(rows[4]), 'the floor holds past tier 5');
  const daily = JSON.parse(g.eval('tier=1; dailyMode=true; JSON.stringify(bladeTimes())'));
  assertEq(JSON.stringify(daily), JSON.stringify(rows[1]), 'the Daily is a tier 3 beat for everyone');
});

// A careful walker: it crosses a blade only when the blade will stay safe for as long as the crossing takes.
function crossing(g) {
  return JSON.parse(g.eval(`(function(){
    const t=trapRooms[0],st=t.st,h=st.axis==='h',L=h?t.c1-t.c0+1:t.r1-t.r0+1,base=(h?t.c0:t.r0);
    P.invincible=false;P.hp=1;P.alive=true;
    const speed=PSPEED*T/1000; let pos=base*T+T/2; const end=(base+L-1)*T+T/2;
    function place(){ if(h){P.rx=pos;P.ry=ty(t.r0);P.c=Math.floor(pos/T);P.r=t.r0;} else {P.ry=pos;P.rx=tx(t.c0);P.r=Math.floor(pos/T);P.c=t.c0;} }
    place(); let ms=0, waited=0;
    while(P.alive&&pos<end&&ms<120000){
      let go=true;
      const inLane=st.blades.some(b=>Math.abs((base+b.k)*T+T/2-pos)<=T*0.55); // already crossing one: keep going, never stop in a lane
      for(const b of inLane?[]:st.blades){
        const bc=(base+b.k)*T+T/2, dist=bc-pos;
        if(dist>T*0.5&&dist<T*1.6){
          const p=bladePhase(st,b.t); let left;
          if(p.ph==='open') left=st.open-b.t+st.tell; else if(p.ph==='tell') left=st.tell*(1-p.tf); else left=-1;
          if(left<(dist+T*0.8)/speed+80) go=false;
          break;
        }
      }
      if(go) pos=Math.min(end,pos+speed*16); else waited+=16;
      place(); trapRoomsTick(16); ms+=16;
    }
    return JSON.stringify({alive:P.alive,reached:pos>=end,ms,waited});
  })()`));
}

test('blades: a careful walker always gets across, on every tier and both directions', () => {
  let n = 0;
  for (let seed = 1070; seed < 1100; seed++) {
    const g = demo(seed, 2 + (seed % 5)); n++;
    const r = crossing(g);
    assert(r.alive && r.reached, `seed ${seed} tier ${2 + (seed % 5)}: ${JSON.stringify(r)}`);
    assert(r.ms < 30000, 'a crossing takes a sensible time: ' + r.ms);
  }
  assert(n >= 30);
});

test('blades: the gaps are safe to wait in, but a player left in a blade lane is cut down', () => {
  const g = demo(1110);
  g.eval(`var t=trapRooms[0], h=t.st.axis==='h', base=h?t.c0:t.r0; P.invincible=false; P.hp=1; P.alive=true;
    function at(k){ const x=(base+k)*T+T/2; if(h){P.rx=x;P.ry=ty(t.r0);P.c=base+k;P.r=t.r0;} else {P.ry=x;P.rx=tx(t.c0);P.r=base+k;P.c=t.c0;} }
    at(2);`);
  g.eval('for(let i=0;i<500;i++) trapRoomsTick(16);'); // 8 s, about three beats
  assertEq(g.eval('P.alive'), true, 'a gap tile is always safe');
  g.eval('at(3); for(let i=0;i<500&&P.alive;i++) trapRoomsTick(16);');
  assertEq(g.eval('P.alive'), false, 'a blade lane is not');
  assertEq(g.eval('t.hurt'), 1);
  // invincible: missed
  const k = demo(1111);
  k.eval(`var t=trapRooms[0], h=t.st.axis==='h', base=h?t.c0:t.r0; P.invincible=true; P.alive=true; P.hp=1;
    var x=(base+t.st.blades[0].k)*T+T/2; if(h){P.rx=x;P.ry=ty(t.r0);P.c=base+t.st.blades[0].k;P.r=t.r0;} else {P.ry=x;P.rx=tx(t.c0);P.r=base+t.st.blades[0].k;P.c=t.c0;}
    for(let i=0;i<400;i++) trapRoomsTick(16);`);
  assertEq(k.eval('P.alive'), true);
});

test('blades: a blade never cuts at the tell, and the whole hallway width is covered at full swing', () => {
  const g = demo(1120);
  g.eval(`var t=trapRooms[0], st=t.st, h=st.axis==='h', base=h?t.c0:t.r0, b=st.blades[0]; P.invincible=false; P.hp=1; P.alive=true;
    for(const x of st.blades) x.t=99999%bladeCycle(st); // park every blade somewhere, then put the one under test at the start of its tell
    b.t=st.open+1;
    var x=(base+b.k)*T+T/2; if(h){P.rx=x;P.ry=ty(t.r0);P.c=base+b.k;P.r=t.r0;} else {P.ry=x;P.rx=tx(t.c0);P.r=base+b.k;P.c=t.c0;}`);
  g.eval('for(let i=0;i<Math.floor((st.tell-60)/16);i++){ for(const o of st.blades) if(o!==b) o.t=0; trapRoomsTick(16); }');
  assertEq(g.eval('P.alive'), true, 'standing in the lane during the tell is not yet a cut');
  g.eval('for(let i=0;i<40&&P.alive;i++){ for(const o of st.blades) if(o!==b) o.t=0; trapRoomsTick(16); }');
  assertEq(g.eval('P.alive'), false, 'the swing that follows is');
});

test('blades: a swing is loud only while somebody is in the hallway, and no more than every 2.4 s; the clack and swing sounds play', () => {
  const g = demo(1130);
  g.eval(`globalThis._played=[]; playSoundAt=function(n){ _played.push(n); }; globalThis._noise=[]; loudNoise=function(r,c,rg){ _noise.push(rg); };
    var t=trapRooms[0]; P.invincible=true; P.r=2;P.c=2;P.rx=tx(2);P.ry=ty(2);`);
  g.eval('for(let i=0;i<600;i++) trapRoomsTick(16);'); // far away, about 9.6 s
  assertEq(g.eval('_noise.length'), 0, 'silent to the Minotaur when nobody is in it');
  assert(g.eval('_played.includes("blade_clack")&&_played.includes("blade_swing")'), 'but the room still clacks and swings');
  g.eval(`_noise.length=0; var h=t.st.axis==='h'; var d=t.doors[0].out; P.r=t.r0;P.c=t.c0;P.rx=tx(t.c0);P.ry=ty(t.r0);`);
  g.eval('for(let i=0;i<600;i++) trapRoomsTick(16);');
  const n = g.eval('_noise.length');
  assert(n >= 2 && n <= 4, 'noise while inside, rate limited: ' + n);
  assertEq(g.eval('_noise[0]'), Math.round(14 * 0.7), 'a little under the full trap range');
});

test('blades: a Minotaur is not hurt, pays a small path cost, and slows a little', () => {
  const g = demo(1140);
  g.eval('var t=trapRooms[0]; var E=enemies[0]; E.r=t.r0;E.c=t.c0+1; E.alive=true;');
  assertEq(g.eval('trapMinoCost(t.r0,t.c0+1)'), 3); assertEq(g.eval('trapMinoSpeed(E)'), 0.85);
  g.eval('for(let i=0;i<600;i++) trapRoomsTick(16);');
  assertEq(g.eval('E.alive'), true);
});

test('blades: no loot in a shortcut room, and the room is never a maze requirement', () => {
  const g = demo(1150);
  const t = room(g);
  assert(!JSON.parse(g.eval('JSON.stringify(items.concat(powerupItems))')).some(it => it.r >= t.r0 && it.r <= t.r1 && it.c >= t.c0 && it.c <= t.c1), 'nothing inside');
  assertEq(g.eval('trapRooms[0].st.prize'), undefined);
});

test('blades: the beat survives a save', () => {
  const g = demo(1160);
  g.eval('for(let i=0;i<137;i++) trapRoomsTick(16);');
  const want = g.eval('JSON.stringify(trapRoomsSave())');
  g.eval('trapRoomsLoad(JSON.parse(JSON.stringify(trapRoomsSave())))');
  assertEq(g.eval('JSON.stringify(trapRoomsSave())'), want);
  const t0 = JSON.parse(g.eval('JSON.stringify(trapRooms[0].st.blades.map(b=>b.t))'));
  g.eval('trapRoomsTick(16)');
  const t1 = JSON.parse(g.eval('JSON.stringify(trapRooms[0].st.blades.map(b=>b.t))'));
  assert(t1.every((x, i) => Math.abs(((x - t0[i] + 100000) % 100000) - 16) < 1e-6 || x < t0[i]), 'the clock carries on from the saved time');
});

test('blades: a long frame never skips a blade past its tell', () => {
  const g = demo(1170);
  g.eval(`var st=trapRooms[0].st; for(const b of st.blades) b.t=st.open-5; trapRoomsTick(5000);`);
  assert(g.eval('trapRooms[0].st.blades.every(b=>Math.abs(b.t-(st.open-5+50))<1e-6)'), 'one tick moved each blade by 50 ms at most');
});

test('blades: draws every state without error, in both directions', () => {
  for (const seed of [1180, 1181, 1182, 1183]) {
    const g = demo(seed);
    g.eval(`var st=trapRooms[0].st; camX=Math.max(0,tx(trapRooms[0].c0)-200);camY=Math.max(0,ty(trapRooms[0].r0)-200); invalidateFloorCache();
      for(let i=0;i<360;i++){ trapRoomsTick(16); if(i%40===0) drawAll(); }`);
  }
});
