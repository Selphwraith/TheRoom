'use strict';
// guarded_vault.test.js: a trap room stamped in front of the vault's door (docs/TRAP_ROOMS_DESIGN.md section 27).
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

const HELP = `globalThis.fl=function(sr,sc,shut){ const seen=new Set([sr*COLS+sc]),q=[[sr,sc]]; while(q.length){ const [r,c]=q.pop(); for(const [dr,dc] of [[0,1],[0,-1],[1,0],[-1,0]]){ const nr=r+dr,nc=c+dc,k=nr*COLS+nc; if(inB(nr,nc)&&grid[nr][nc]===FLOOR&&!seen.has(k)&&!(shut&&shut.has(k))){ seen.add(k); q.push([nr,nc]); } } } return seen; };
  globalThis.inV=function(r,c){ return !!vaultRect&&r>=vaultRect.r0&&r<=vaultRect.r1&&c>=vaultRect.c0&&c<=vaultRect.c1; };
  globalThis.G=trapVaultGuard(); globalThis.at=function(r,c){ P.r=r;P.c=c;P.rx=tx(c);P.ry=ty(r); };`;
// A maze whose vault is guarded (the way ?trapdemo=vault shows it). only: one guard kind, or null for any.
function guarded(seed, tier, only, pre) {
  for (let s = seed; s < seed + 60; s++) {
    const g = createGame({ seed: s });
    g.eval(`_trapDemo=true; _trapDemoVault=true; HEAVY_DOOR_CHANCE=0; tier=${tier || 4}; totalRuns=5; ${only ? `for(const k of Object.keys(TRAP_KINDS)) if(k!=='${only}') TRAP_KINDS[k].guard=false;` : ''} ${pre || ''}; initGame(); phase='PLAY'; ${HELP}`);
    if (g.eval('!!G')) return g;
  }
  throw new Error('no guarded vault in 60 seeds');
}
// A real run: these kinds met on the profile, every kind unlocked.
function real(seed, tier, met, pre) {
  const g = createGame({ seed });
  g.eval(`getActiveProfile().metTraps=${JSON.stringify(met || {})}; HEAVY_DOOR_CHANCE=0; tier=${tier}; totalRuns=100; ${pre || ''}; initGame(); ${HELP}`);
  return g;
}
const MET = { arrow_wall: 1, pitfall: 1, fire_vents: 1 };

test('vault guard: never before Tier III, never by a kind the profile has not met, and then the maze is the one it was', () => {
  for (let s = 0; s < 12; s++) {
    assertEq(real(7000 + s, 2, MET).eval('!!G'), false, 'Tier II');
    const a = real(7000 + s, 5, {}), b = real(7000 + s, 5, {}, 'stampVaultGuard=function(){ return null; }');
    assertEq(a.eval('!!G'), false, 'nothing met');
    assertEq(a.eval('JSON.stringify(grid)'), b.eval('JSON.stringify(grid)'), 'no random draw was spent on it');
  }
});

test('vault guard: with the kinds met, about a third of Tier III vaults and more on Tier V; only by a met kind', () => {
  let n3 = 0, n5 = 0, N = 45;
  for (let s = 0; s < N; s++) { if (real(7100 + s, 3, MET).eval('!!G')) n3++; if (real(7100 + s, 5, MET).eval('!!G')) n5++; }
  assert(n3 >= N * 0.1 && n3 <= N * 0.45, 'Tier III: ' + n3 + ' of ' + N);
  assert(n5 >= N * 0.2 && n5 <= N * 0.6, 'Tier V: ' + n5 + ' of ' + N);
  assert(n5 >= n3, 'more on the higher tier');
  for (let s = 0; s < 30; s++) { const g = real(7200 + s, 5, { pitfall: 1 }); if (g.eval('!!G')) assertEq(g.eval('G.kind'), 'pitfall'); }
});

test('vault guard: the chamber has a narrow front door and the vault\'s only opening as its far door; the vault is reached through it and no other way', () => {
  let seen = 0; const sides = {};
  for (let s = 0; s < 14; s++) {
    const g = guarded(7300 + s * 61, 3 + (s % 3)); seen++;
    assertEq(g.eval('G.doors.length'), 2); assertEq(g.eval('G.doors[0].cells.length'), 1, 'one tile wide: no Minotaur fits');
    assertEq(g.eval('!!G.doors[1].vault'), true); assertEq(g.eval('!!G.doors[0].vault'), false);
    assertEq(g.eval('JSON.stringify(vaultGap().cell)'), g.eval('JSON.stringify(G.doors[1].cells[0])'), 'the vault has one opening and it is the far door');
    assertEq(g.eval('inV(G.doors[1].out[0],G.doors[1].out[1])'), true, 'which opens into the vault');
    assertEq(g.eval('JSON.stringify(G.guard.cell)'), g.eval('(function(){ const d=G.doors[1], c=d.cells[0], o=d.out; return JSON.stringify([c[0]*2-o[0],c[1]*2-o[1]]); })()'), 'the guard tile is the one before that door');
    assert(g.eval('trapInside(G,G.guard.cell[0],G.guard.cell[1])'));
    // the ring is wall but for the two doors
    assert(g.eval(`(function(){ for(let r=G.r0-1;r<=G.r1+1;r++) for(let c=G.c0-1;c<=G.c1+1;c++){ if(r>=G.r0&&r<=G.r1&&c>=G.c0&&c<=G.c1) continue; const door=G.doors.some(d=>d.cells[0][0]===r&&d.cells[0][1]===c); if((grid[r][c]===FLOOR)!==door) return false; } return true; })()`), 'ring');
    // reach
    assert(g.eval('fl(P.spawnR,P.spawnC).has(vaultRect.r0*COLS+vaultRect.c0)'), 'the vault can be reached');
    assertEq(g.eval('fl(P.spawnR,P.spawnC,new Set([G.doors[0].cells[0][0]*COLS+G.doors[0].cells[0][1]])).has(vaultRect.r0*COLS+vaultRect.c0)'), false, 'only through the chamber');
    assert(g.eval('_trapRectDist(P.spawnR,P.spawnC,G.r0,G.c0,G.r1,G.c1)>=10&&_trapRectDist(EXIT.r,EXIT.c,G.r0,G.c0,G.r1,G.c1)>=10'), 'not near the start or the exit');
    sides[g.eval('G.doors[0].side')] = 1;
  }
  assert(Object.keys(sides).length >= 3, 'the chamber stands on different sides of the vault: ' + Object.keys(sides));
});

test('vault guard: never mandatory: with every room shut the exit, the key and every item outside the rooms and the vault are still reached', () => {
  let others = 0;
  for (let s = 0; s < 14; s++) {
    const g = guarded(7400 + s * 53, 4, null, 'activeMod={id:"sealed"}');
    g.eval('globalThis.shut=new Set(); for(const t of trapRooms) for(const d of t.doors) for(const [r,c] of d.cells) shut.add(r*COLS+c); globalThis.F=fl(P.spawnR,P.spawnC,shut);');
    assert(g.eval('F.has(EXIT.r*COLS+EXIT.c)'), 'the exit');
    assert(g.eval('items.concat(powerupItems).filter(i=>!inV(i.r,i.c)&&!trapRoomAt(i.r,i.c)).every(i=>F.has(i.r*COLS+i.c))'), 'every item outside');
    assert(g.eval('trapRooms.every(t=>t.doors.every(d=>d.vault||F.has(d.out[0]*COLS+d.out[1])))'), 'every doorstep');
    others += g.eval('trapRooms.filter(t=>!t.guard).length');
  }
  assert(others >= 10, 'the maze still gets its other rooms beside the guard: ' + others);
});

test('vault guard: a guarded vault never holds the key (an unguarded one sometimes does)', () => {
  // the Sealed ascension locks every exit, so every run here has a key
  const SEALED = 'totalRuns=25; while(ASCENSION_MODS[totalRuns%ASCENSION_MODS.length].id!=="sealed") totalRuns++;';
  let keys = 0, plain = 0, plainIn = 0;
  for (let s = 0; s < 24; s++) {
    const g = guarded(7500 + s * 47, 5, null, SEALED);
    const k = g.eval('JSON.stringify(items.filter(i=>i.type==="exitkey").map(i=>inV(i.r,i.c)))');
    if (k !== '[]') { keys++; assertEq(k, '[false]', 'seed ' + s); }
    const h = createGame({ seed: 7500 + s * 47 });
    h.eval(`tier=5; ${SEALED}; initGame(); ${HELP}`);
    if (h.eval('!!vaultRect&&items.some(i=>i.type==="exitkey")')) { plain++; if (h.eval('items.some(i=>i.type==="exitkey"&&inV(i.r,i.c))')) plainIn++; }
  }
  assert(keys >= 20, 'keyed runs looked at: ' + keys);
  assert(plainIn > 0, 'the control: without a guard the key is in the vault now and then (' + plainIn + ' of ' + plain + ')');
});

test('vault guard: the chamber pays nothing, the vault keeps its loot, and nothing of the maze\'s lies in the chamber', () => {
  for (let s = 0; s < 10; s++) {
    const g = guarded(7600 + s * 43, 4);
    assertEq(g.eval('items.concat(powerupItems).filter(i=>trapInside(G,i.r,i.c)).length'), 0, 'nothing in the chamber');
    assert(g.eval('items.filter(i=>inV(i.r,i.c)).length') >= 4, 'the vault has its hoard');
    assertEq(g.eval('enemies.filter(e=>trapRoomNear(e.r,e.c,0)).length'), 0, 'no Minotaur starts in it');
  }
});

test('vault guard: arrow wall: a plate free way leads from the front door to the vault door, and no slit is in a doorway', () => {
  for (let s = 0; s < 12; s++) {
    const g = guarded(7700 + s * 41, 4, 'arrow_wall');
    assertEq(g.eval('G.kind'), 'arrow_wall');
    assert(g.eval(`(function(){ const st=G.st, pl=new Set(st.plates.map(p=>p.r*COLS+p.c)), d=G.doors[0], inw={n:[1,0],s:[-1,0],w:[0,1],e:[0,-1]}[d.side];
      const start=[d.cells[0][0]+inw[0],d.cells[0][1]+inw[1]]; if(pl.has(start[0]*COLS+start[1])) return false;
      const seen=new Set([start[0]*COLS+start[1]]), q=[start];
      while(q.length){ const [r,c]=q.pop(); for(const [a,b] of [[0,1],[0,-1],[1,0],[-1,0]]){ const nr=r+a,nc=c+b,k=nr*COLS+nc; if(trapInside(G,nr,nc)&&!pl.has(k)&&!seen.has(k)){ seen.add(k); q.push([nr,nc]); } } }
      return seen.has(G.guard.cell[0]*COLS+G.guard.cell[1]); })()`), 'a safe way through, seed ' + s);
    assert(g.eval('G.st.plates.every(p=>!G.doors.some(d=>d.cells[0][0]===p.sr&&d.cells[0][1]===p.sc))'), 'no arrow slit in a doorway');
    assert(g.eval('G.st.plates.every(p=>(p.sr===G.r0-1||p.sr===G.r1+1||p.sc===G.c0-1||p.sc===G.c1+1)&&(p.sr===p.r||p.sc===p.c))'), 'every slit is in the ring, in line with its plate');
    assertEq(g.eval('JSON.stringify(G.st.prize)'), g.eval('JSON.stringify([G.guard.cell])'));
  }
});

test('vault guard: pitfall and fire vents: the solid way and the island path end at the vault door', () => {
  for (let s = 0; s < 10; s++) {
    const g = guarded(7800 + s * 37, 4, 'pitfall');
    assert(g.eval(`(function(){ const st=G.st, bad=new Set(st.tiles.filter(t=>t.k===2).map(t=>t.r*COLS+t.c)), d=G.doors[0], inw={n:[1,0],s:[-1,0],w:[0,1],e:[0,-1]}[d.side];
      const start=[d.cells[0][0]+inw[0],d.cells[0][1]+inw[1]]; if(bad.has(start[0]*COLS+start[1])) return false;
      const seen=new Set([start[0]*COLS+start[1]]), q=[start];
      while(q.length){ const [r,c]=q.pop(); for(const [a,b] of [[0,1],[0,-1],[1,0],[-1,0]]){ const nr=r+a,nc=c+b,k=nr*COLS+nc; if(trapInside(G,nr,nc)&&!bad.has(k)&&!seen.has(k)){ seen.add(k); q.push([nr,nc]); } } }
      return seen.has(G.guard.cell[0]*COLS+G.guard.cell[1]); })()`), 'a solid way, seed ' + s);
    const v = guarded(7850 + s * 37, 4, 'fire_vents');
    assertEq(v.eval('JSON.stringify(G.st.path[G.st.path.length-1])'), v.eval('JSON.stringify(G.guard.cell)'), 'the path ends at the vault door');
    assert(v.eval('!G.st.vents.some(x=>x.r===G.guard.cell[0]&&x.c===G.guard.cell[1])'), 'and that tile is bare');
    assert(v.eval('G.st.path.every((p,i)=>i%2===1||!G.st.vents.some(x=>x.r===p[0]&&x.c===p[1]))'), 'every second tile is an island');
  }
});

test('vault guard: the chamber stays armed until he stands in the vault; the traps run as in any room', () => {
  const g = guarded(7900, 4, 'arrow_wall');
  g.eval('const d=G.doors[0], inw={n:[1,0],s:[-1,0],w:[0,1],e:[0,-1]}[d.side]; at(d.cells[0][0]+inw[0],d.cells[0][1]+inw[1]); for(let k=0;k<5;k++) trapRoomsTick(16);');
  assertEq(g.eval('G.entered'), true); assertEq(g.eval('G.cleared'), false, 'walking in does not clear it'); assertEq(g.eval('trapArmed(G)'), true);
  g.eval('const p=G.st.plates[0]; at(p.r,p.c); P.invincible=true; for(let k=0;k<4;k++) trapRoomsTick(16);');
  assert(g.eval('G.st.plates[0].t>=0||G.st.plates[0].cd>0'), 'a plate still clicks');
  g.eval('_runEnteredVault=true; trapRoomsTick(16);');
  assertEq(g.eval('G.cleared'), true, 'reaching the vault clears it');
});

test('vault guard: the Daily does not look at the profile, and the same seed gives the same guard', () => {
  let n = 0;
  for (let s = 0; s < 30; s++) { // thirty days
    const run = met => { const g = createGame({ seed: 8000 + s }); g.eval(`getActiveProfile().metTraps=${JSON.stringify(met)}; dailyMode=true; _dailyDate='2027-01-${String(s + 1).padStart(2, '0')}'; tier=1; totalRuns=0; initGame();`); return g.eval('JSON.stringify(trapRooms.map(t=>[t.kind,t.r0,t.c0,t.doors.map(d=>d.cells),!!t.guard]))'); };
    const a = run({}), b = run(MET);
    assertEq(a, b, 'seed ' + s);
    if (/true/.test(a)) n++;
  }
  assert(n >= 2 && n <= 16, 'some Daily vaults are guarded: ' + n + ' of 30');
});

test('vault guard: a suspended run keeps the guard and its vault door; an old save has neither', () => {
  const g = guarded(8100, 4);
  g.eval('globalThis.b4=JSON.stringify([G.guard,G.doors.map(d=>[d.cells,!!d.vault,d.open])]); globalThis.sv=JSON.parse(JSON.stringify(trapRoomsSave())); trapRoomsLoad(sv); G=trapVaultGuard();');
  assertEq(g.eval('!!G'), true);
  assertEq(g.eval('JSON.stringify([G.guard,G.doors.map(d=>[d.cells,!!d.vault,d.open])])'), g.eval('b4'));
  g.eval('for(const r of sv){ delete r.g; for(const d of r.d) delete d.v; } trapRoomsLoad(sv);');
  assertEq(g.eval('!!trapVaultGuard()'), false);
});

test('vault guard: its front door can be a heavy door, the vault door never is; it opens with the hold', () => {
  let g = null;
  for (let s = 8200; s < 8260 && !g; s++) {
    const x = createGame({ seed: s });
    x.eval(`_trapDemo=true; _trapDemoVault=true; _trapDemoDoors=true; HEAVY_DOOR_CHANCE=100; tier=4; totalRuns=5; initGame(); phase='PLAY'; ${HELP}`);
    if (x.eval('!!G')) g = x;
  }
  assertEq(g.eval('G.doors[0].lock'), 'heavy'); assertEq(g.eval('trapDoorShut(G.doors[0])'), true);
  assertEq(g.eval('!!G.doors[1].lock'), false); assertEq(g.eval('grid[G.doors[1].cells[0][0]][G.doors[1].cells[0][1]]'), g.eval('FLOOR'), 'the vault door stands open');
  assertEq(g.eval('fl(P.spawnR,P.spawnC).has(vaultRect.r0*COLS+vaultRect.c0)'), false, 'shut: the vault is closed off');
  g.eval('const d=G.doors[0]; at(d.out[0],d.out[1]); playerInteract(); KEYS["e"]=true; for(let k=0;k<70;k++) trapDoorOpenTick(16); KEYS["e"]=false;');
  assertEq(g.eval('trapDoorShut(G.doors[0])'), false);
  assert(g.eval('fl(P.spawnR,P.spawnC).has(vaultRect.r0*COLS+vaultRect.c0)'), 'open: the way to the vault');
});

test('vault guard: draws without error and plain look-at modes leave the vault as it was', () => {
  const g = guarded(8300, 4);
  g.eval('onScreen=function(){ return true; }; globalThis.errs=[]; try{ drawTrapRooms(); }catch(e){ errs.push(String(e)); }');
  assertEq(g.eval('errs.join("|")'), '');
  for (let s = 0; s < 10; s++) { const h = createGame({ seed: 8310 + s }); h.eval('_trapDemo=true; tier=5; totalRuns=0; initGame();'); assertEq(h.eval('!!trapVaultGuard()'), false); }
});
