'use strict';
// fire_vents.test.js: the Fire Vents trap room (docs/HORNFALL_MASTER.md (TRAP_ROOMS_DESIGN) sections 4 and 20).
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

function demo(seed, tier) {
  for (let s = seed; s < seed + 40; s++) {
    const g = createGame({ seed: s });
    g.eval(`_trapDemo=true; _trapDemoOnly='fire_vents'; tier=${tier || 3}; totalRuns=0; initGame(); phase='PLAY';`);
    if (g.eval('trapRooms.length') > 0) return g;
  }
  throw new Error('no fire vents room in 40 seeds');
}
const room = g => JSON.parse(g.eval('JSON.stringify(trapRooms[0])'));

test('fire vents: opens after 28 escapes, never on Tier I, and is a treasure room with one narrow door', () => {
  const g = createGame({ seed: 3000 });
  g.eval('tier=3; dailyMode=false;');
  assertEq(g.eval('totalRuns=27; trapKindsOpen().fire_vents'), undefined, 'closed at 27');
  assert(g.eval('totalRuns=28; trapKindsOpen().fire_vents') > 0, 'open at 28');
  assertEq(g.eval('tier=1; totalRuns=60; trapKindsOpen().fire_vents'), undefined, 'not on tier 1');
  for (let seed = 3001; seed < 3015; seed++) {
    const t = room(demo(seed, 2 + (seed % 4)));
    assertEq(t.kind, 'fire_vents'); assertEq(t.job, 'treasure'); assertEq(t.doors.length, 1);
    assertEq(t.doors[0].cells.length, 1, 'a narrow door, like the vault');
    const H = t.r1 - t.r0 + 1, W = t.c1 - t.c0 + 1;
    assert((H === 5 && W === 7) || (H === 7 && W === 5), `5x7 or 7x5: ${H}x${W}`);
    assert(t.st.vents.length >= 8, 'a floor of vents: ' + t.st.vents.length);
  }
});

test('fire vents: a staircase of tiles runs from the door to the prize, with a bare island on every second tile and vents between', () => {
  for (let seed = 3020; seed < 3050; seed++) {
    const t = room(demo(seed)), st = t.st;
    const vent = new Set(st.vents.map(v => v.r + ',' + v.c));
    const d = t.doors[0], inward = { n: [1, 0], s: [-1, 0], w: [0, 1], e: [0, -1] }[d.side];
    assertEq(st.path[0].join(), [d.cells[0][0] + inward[0], d.cells[0][1] + inward[1]].join(), 'the path starts just inside the door');
    assertEq(st.path[st.path.length - 1].join(), st.prize[1].join(), 'and ends on the middle prize tile');
    st.path.forEach((p, i) => {
      if (i) assertEq(Math.abs(p[0] - st.path[i - 1][0]) + Math.abs(p[1] - st.path[i - 1][1]), 1, 'a step is one tile');
      if (i % 2 === 0) assert(!vent.has(p.join()), `path tile ${i} is a bare island`);
      else if (!st.prize.some(q => q.join() === p.join())) assert(vent.has(p.join()), `path tile ${i} is a vent`);
    });
    for (const q of st.prize) assert(!vent.has(q.join()), 'the prize tiles are bare');
    assert(st.prize.length === 3);
    // every vent is inside the room and none sits in a doorway
    for (const v of st.vents) assert(v.r >= t.r0 && v.r <= t.r1 && v.c >= t.c0 && v.c <= t.c1);
    assertEq(st.vents.length, new Set(st.vents.map(v => v.r + ',' + v.c)).size, 'one vent a tile');
  }
});

test('fire vents: the beat runs dark, tell, fire, cool; the tell is never under half a second and the dark window is generous', () => {
  const g = createGame({ seed: 3060 });
  g.eval('tier=3; dailyMode=false; var st=Object.assign({},ventTimes());');
  const ph = t => JSON.parse(g.eval(`JSON.stringify(ventPhase(st,${t}))`));
  const S = JSON.parse(g.eval('JSON.stringify(st)'));
  assertEq(ph(0).ph, 'dark'); assertEq(ph(0).k, 0, 'no light and no glow when dark');
  assertEq(ph(S.dark + 1).ph, 'tell'); assert(ph(S.dark + 1).k > 0 && ph(S.dark + 1).k < 0.6, 'a glow, not a burn');
  assertEq(ph(S.dark + S.tell + 1).ph, 'fire'); assertEq(ph(S.dark + S.tell + 1).k, 1);
  const cool = ph(S.dark + S.tell + S.fire + 10); assertEq(cool.ph, 'cool'); assert(cool.k > 0 && cool.k < 0.5);
  assertEq(g.eval('ventCycle(st)'), S.dark + S.tell + S.fire + S.cool);
  const rows = [2, 3, 4, 5, 6, 9].map(t => JSON.parse(g.eval(`tier=${t}; dailyMode=false; JSON.stringify(ventTimes())`)));
  for (const r of rows) { assert(r.tell >= 520, 'tell ' + r.tell); assert(r.dark >= 1450, 'dark ' + r.dark); }
  assert(rows[0].dark > rows[3].dark && rows[0].tell > rows[3].tell, 'shorter on tier 5');
  assertEq(JSON.stringify(rows[3]), JSON.stringify(rows[4]), 'the floor holds past tier 5');
  const daily = JSON.parse(g.eval('tier=1; dailyMode=true; JSON.stringify(ventTimes())'));
  assertEq(JSON.stringify(daily), JSON.stringify(rows[1]), 'the Daily is a tier 3 beat for everyone');
});

test('fire vents: the vents come in three diagonal groups a third of a beat apart, so a wave rolls across the room', () => {
  const t = room(demo(3070)), st = t.st, cyc = st.dark + st.tell + st.fire + st.cool;
  const by = [[], [], []];
  for (const v of st.vents) { assertEq(v.g, (v.r + v.c) % 3); by[v.g].push(v.t); }
  for (const g of by) if (g.length) assert(g.every(x => Math.abs(x - g[0]) < 1e-6), 'one clock to a group');
  const starts = by.map(g => g[0]).filter(x => x != null).sort((a, b) => a - b);
  for (let i = 1; i < starts.length; i++) assert(Math.abs((starts[i] - starts[i - 1]) - cyc / 3) < 1 || Math.abs((starts[i] - starts[i - 1]) - 2 * cyc / 3) < 1, 'a third of a beat apart: ' + starts);
});

// A careful walker: along the path to the middle prize tile and back. It leaves an island for a vent only when the vent
// will stay dark long enough to get across it to the next island, and never stops on one.
function walk(g, reverse) {
  return JSON.parse(g.eval(`(function(){
    const t=trapRooms[0], st=t.st; P.invincible=false;P.hp=1;P.alive=true;
    const speed=PSPEED*T/1000; let ms=0, waited=0, steps=0;
    const ventAt=(r,c)=>st.vents.find(v=>v.r===r&&v.c===c);
    function go(path){
      let pos={x:tx(path[0][1]),y:ty(path[0][0])};
      function place(){ P.rx=pos.x;P.ry=pos.y;P.r=Math.floor(pos.y/T);P.c=Math.floor(pos.x/T); }
      place();
      for(let i=1;i<path.length&&P.alive&&ms<240000;i++){
        const v=ventAt(path[i][0],path[i][1]), tx1=tx(path[i][1]), ty1=ty(path[i][0]);
        // wait on the island until the vent ahead stays dark for long enough
        while(v&&P.alive&&ms<240000){
          const p=ventPhase(st,v.t); let left;
          if(p.ph==='dark') left=st.dark-v.t+st.tell; else if(p.ph==='tell') left=st.tell*(1-p.tf); else left=-1;
          if(left>=(2*T)/speed+150) break;
          trapRoomsTick(16); ms+=16; waited+=16;
        }
        // walk to the next tile centre, then straight on if the tile after it is a bare island
        const dist=Math.hypot(tx1-pos.x,ty1-pos.y), n=Math.max(1,Math.ceil(dist/(speed*16)));
        const sx=(tx1-pos.x)/n, sy=(ty1-pos.y)/n;
        for(let k=0;k<n&&P.alive;k++){ pos.x+=sx; pos.y+=sy; place(); trapRoomsTick(16); ms+=16; }
        steps++;
      }
    }
    const path=${reverse ? 'st.path.slice().reverse()' : 'st.path.slice()'};
    go(path);
    return JSON.stringify({alive:P.alive,ms,waited,steps,len:path.length});
  })()`));
}

test('fire vents: a careful walker gets to the prize and back unburnt, on every tier', () => {
  let n = 0;
  for (let seed = 3080; seed < 3110; seed++) {
    const tr = 2 + (seed % 5), g = demo(seed, tr);
    g.eval('var t=trapRooms[0]; t.entered=true;');
    const a = walk(g, false); n++;
    assert(a.alive && a.steps === a.len - 1, `in: seed ${seed} tier ${tr}: ${JSON.stringify(a)}`);
    const b = walk(g, true);
    assert(b.alive && b.steps === b.len - 1, `out: seed ${seed} tier ${tr}: ${JSON.stringify(b)}`);
    assert(a.ms < 60000 && b.ms < 60000, 'a sensible time: ' + a.ms + ' ' + b.ms);
  }
  assert(n >= 30);
});

test('fire vents: the flames burn the tile they stand on, only while they burn, and never an invincible player or a bare tile', () => {
  const g = demo(3120);
  const place = `var t=trapRooms[0], st=t.st, v=st.vents[0]; P.invincible=false; P.hp=1; P.alive=true; t.entered=true;
    for(const o of st.vents) o.t=0; function at(r,c){ P.r=r;P.c=c;P.rx=tx(c);P.ry=ty(r); }`;
  g.eval(place + 'at(v.r,v.c); v.t=st.dark+1;'); // the start of its tell
  g.eval('for(let i=0;i<Math.floor((st.tell-60)/16);i++){ for(const o of st.vents) if(o!==v) o.t=0; trapRoomsTick(16); }');
  assertEq(g.eval('P.alive'), true, 'standing on a vent in the glow is not yet a burn');
  g.eval('for(let i=0;i<40&&P.alive;i++){ for(const o of st.vents) if(o!==v) o.t=0; trapRoomsTick(16); }');
  assertEq(g.eval('P.alive'), false, 'the flames that follow are');
  assertEq(g.eval('t.hurt'), 1);
  // a bare tile never burns: the entry island, through two whole beats
  const k = demo(3121);
  k.eval(`var t=trapRooms[0], st=t.st; P.invincible=false; P.hp=1; P.alive=true; var p0=st.path[0]; P.r=p0[0];P.c=p0[1];P.rx=tx(p0[1]);P.ry=ty(p0[0]);
    for(let i=0;i<900&&P.alive;i++) trapRoomsTick(16);`);
  assertEq(k.eval('P.alive'), true, 'an island is safe for ever');
  // invincible: missed
  const m = demo(3122);
  m.eval(place + 'P.invincible=true; at(v.r,v.c); for(let i=0;i<400;i++) trapRoomsTick(16);');
  assertEq(m.eval('P.alive'), true);
});

test('fire vents: one hiss and one roar a group, not a sound a vent', () => {
  const g = demo(3130);
  g.eval(`globalThis._played=[]; playSoundAt=function(n){ _played.push(n); }; var t=trapRooms[0], st=t.st; P.invincible=true; P.r=2;P.c=2;P.rx=tx(2);P.ry=ty(2);`);
  const cyc = g.eval('ventCycle(st)');
  g.eval(`for(let i=0;i<Math.ceil(${cyc * 2}/16);i++) trapRoomsTick(16);`); // two beats
  const roars = g.eval('_played.filter(n=>n==="fire_roar").length'), hisses = g.eval('_played.filter(n=>n==="vent_hiss").length');
  const n = g.eval('trapRooms.length'); // the demo stamps two rooms; each has 3 groups
  assert(roars >= 2 * n && roars <= 7 * n, 'roars ' + roars + ' (3 groups, two beats, ' + n + ' rooms), never one a vent');
  assert(hisses >= 2 * n && hisses <= 7 * n, 'hisses ' + hisses);
  assert(roars < g.eval('trapRooms.reduce((a,t)=>a+t.st.vents.length,0)'), 'fewer roars than vents');
});

test('fire vents: a roar is loud only while somebody is in the room, and at most every 2.4 s', () => {
  const g = demo(3140);
  g.eval(`globalThis._noise=[]; loudNoise=function(r,c,rg){ _noise.push(rg); }; var t=trapRooms[0], st=t.st; P.invincible=true; P.r=2;P.c=2;P.rx=tx(2);P.ry=ty(2);`);
  g.eval('for(let i=0;i<500;i++) trapRoomsTick(16);');
  assertEq(g.eval('_noise.length'), 0, 'silent to the Minotaur when nobody is in it');
  g.eval(`_noise.length=0; var p0=st.path[0]; P.r=p0[0];P.c=p0[1];P.rx=tx(p0[1]);P.ry=ty(p0[0]);`);
  g.eval('for(let i=0;i<900;i++) trapRoomsTick(16);');
  const n = g.eval('_noise.length');
  assert(n >= 2 && n <= 6, 'noise while inside, rate limited: ' + n);
  assertEq(g.eval('_noise[0]'), Math.round(14 * 0.6), 'a bit under the full trap range');
});

test('fire vents: the burning vents light the room: they cut the fog, brighter as they burn, and only then', () => {
  const g = demo(3150);
  g.eval('var t=trapRooms[0], st=t.st, k=trapKind(t); for(const v of st.vents) v.t=0;');
  assertEq(g.eval('k.lights(t).length'), 0, 'no light when every vent is dark');
  g.eval('for(const v of st.vents) v.t=st.dark+st.tell+10;');
  const lit = JSON.parse(g.eval('JSON.stringify(k.lights(t))'));
  assertEq(lit.length, JSON.parse(g.eval('st.vents.length')), 'every burning vent is a light');
  assert(lit.every(l => l.r > 0 && l.a > 0.5 && l.a <= 1), 'a strong light');
  g.eval('for(const v of st.vents) v.t=st.dark+10;');
  const glow = JSON.parse(g.eval('JSON.stringify(k.lights(t))'));
  assert(glow.length && glow[0].a < lit[0].a && glow[0].r < lit[0].r, 'the glow in the tell is dimmer than the flames');
  // the fog code cuts them in without error, destination-out, once for each light
  g.eval(`globalThis._ops=[]; var _g=fogCtx.globalCompositeOperation; for(const v of st.vents) v.t=st.dark+st.tell+10;
    camX=Math.max(0,tx(t.c0)-200);camY=Math.max(0,ty(t.r0)-200);
    var _fr=fogCtx.fillRect; fogCtx.fillRect=function(){ _ops.push(fogCtx.globalCompositeOperation); return _fr.apply(this,arguments); };
    drawTrapLights(0);`);
  assert(g.eval('_ops.length') >= JSON.parse(g.eval('st.vents.length')), 'one cut a light');
  assert(g.eval('_ops.every(o=>o==="destination-out")'), 'they remove fog, they do not add it');
});

test('fire vents: the prize is gold or a rare Aegis, never a weapon, and taking all of it clears the room while the vents stay live', () => {
  const weapons = ['dynamite', 'stunbow', 'stunxbow', 'pickaxe', 'slayer', 'bow', 'crossbow', 'mine', 'noisemaker'];
  let gold = 0, rooms = 0;
  for (let seed = 3160; seed < 3180; seed++) {
    const g = createGame({ seed });
    g.eval(`_trapDemo=true; _trapDemoOnly='fire_vents'; tier=3; initGame();`);
    for (const t of JSON.parse(g.eval('JSON.stringify(trapRooms)'))) {
      rooms++;
      for (const [r, c] of t.st.prize) {
        const its = JSON.parse(g.eval(`JSON.stringify(items.filter(i=>i.r===${r}&&i.c===${c}).map(i=>({type:i.type,amount:i.amount})))`));
        const pus = JSON.parse(g.eval(`JSON.stringify(powerupItems.filter(i=>i.r===${r}&&i.c===${c}).map(i=>i.type))`));
        assertEq(its.length + pus.length, 1, 'one prize per tile');
        for (const i of its) { assertEq(i.type, 'gold'); gold++; assert(!weapons.includes(i.type)); }
        for (const p of pus) assertEq(p, 'aegis');
      }
    }
  }
  assert(rooms >= 10 && gold >= 15, `rooms ${rooms} gold ${gold}`);
  const g = demo(3181);
  g.eval(`var t=trapRooms[0]; P.r=t.r0+1;P.c=t.c0+1; t.entered=true; trapRoomsTick(16);`);
  assertEq(g.eval('t.cleared'), false);
  g.eval(`items=items.filter(i=>!t.st.prize.some(p=>p[0]===i.r&&p[1]===i.c)); powerupItems=powerupItems.filter(i=>!t.st.prize.some(p=>p[0]===i.r&&p[1]===i.c)); trapRoomsTick(16);`);
  assertEq(g.eval('t.cleared'), true);
  assertEq(g.eval('trapArmed(t)'), true, 'still armed');
});

test('fire vents: a Minotaur is not hurt, pays a path cost and slows inside', () => {
  const g = demo(3190);
  g.eval('var t=trapRooms[0]; var E=enemies[0]; E.r=t.r0+1;E.c=t.c0+1; E.alive=true;');
  assertEq(g.eval('trapMinoCost(t.r0+1,t.c0+1)'), 4); assertEq(g.eval('trapMinoSpeed(E)'), 0.8);
  g.eval('for(let i=0;i<700;i++) trapRoomsTick(16);');
  assertEq(g.eval('E.alive'), true);
});

test('fire vents: every vent and its clock survive a save, and a long frame cannot skip one past its glow', () => {
  const g = demo(3200);
  g.eval('for(let i=0;i<137;i++) trapRoomsTick(16);');
  const want = g.eval('JSON.stringify(trapRoomsSave())');
  g.eval('trapRoomsLoad(JSON.parse(JSON.stringify(trapRoomsSave())))');
  assertEq(g.eval('JSON.stringify(trapRoomsSave())'), want);
  assert(g.eval('trapKind(trapRooms[0]).lights(trapRooms[0]) !== null'), 'the hooks come back with the room');
  g.eval(`var st=trapRooms[0].st; for(const v of st.vents) v.t=st.dark-5; trapRoomsTick(5000);`);
  assert(g.eval('trapRooms[0].st.vents.every(v=>Math.abs(v.t-(st.dark-5+50))<1e-6)'), 'one tick moved each vent by 50 ms at most');
});

test('fire vents: draws every state without error, with the picture and without, and the whole frame with the fog', () => {
  for (const seed of [3210, 3211, 3212]) {
    const g = demo(seed);
    g.eval(`var t=trapRooms[0], st=t.st; camX=Math.max(0,tx(t.c0)-200);camY=Math.max(0,ty(t.r0)-200); invalidateFloorCache();
      for(let i=0;i<500;i++){ trapRoomsTick(16); if(i%40===0) drawAll(); }`);
  }
  const g = demo(3213);
  g.eval(`TrapArt._reg.vent={ok:true,img:{},cell:64,frames:[0,1,2,3,4,5,6,7].map(i=>({sx:i*64,sy:0,w:44,h:46}))};
    ctx.drawImage=function(){ globalThis._pics=(globalThis._pics||0)+1; };
    for(let i=0;i<500;i++){ trapRoomsTick(16); if(i%40===0) drawAll(); }`);
  assert(g.eval('_pics') > 0, 'the picture is used when it is there');
});
