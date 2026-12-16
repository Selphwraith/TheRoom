'use strict';
// mino_rubble.test.js: the RUBBLE trick: the hall in front of the Minotaur falls in for good, never shuts anyone in, and is dug by hand
// (docs/HORNFALL_MASTER.md, MINOTAUR_TRICKS_DESIGN, step 2)
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

function wait(g, ms) { for (let t = 0; t < ms; t += 16) g.tick(16); }
function hunt(seed) {
  const g = createGame({ seed }); g.eval('highScore=45000; tier=5; syncProfileFromGame(); saveProfiles();');
  g.eval(`startHunterRun('classic');`);
  // put: stand the Minotaur on a corner, facing a way. spots: every place and facing where the stone may fall
  g.eval(`function put(E,r,c,dir){ E.r=r; E.c=c; E.rx=tx(c); E.ry=ty(r); E.sx=E.tx=E.rx; E.sy=E.ty=E.ry; E.dir=dir; E.moving=false; }
    function spots(E,step){ const out=[], r0=E.r,c0=E.c,d0=E.dir; for(let r=2;r<ROWS-1;r+=step||1) for(let c=2;c<COLS-1;c++){ if(!wk2x2(r,c)) continue;
      for(const d of ['right','left','up','down']){ put(E,r,c,d); out.push([r,c,d,rubbleWhyNot(E)]); } } put(E,r0,c0,d0); return out; }`);
  return g;
}

test('rubble: the numbers are in the one table, it is on the bar, and free in Hunter Mode', () => {
  const g = hunt(9201);
  assertEq(g.eval('MINO_TRICKS.rubble.lv.map(l=>l.uses+"/"+l.cd).join()'), '3/60000,4/60000,5/45000');
  assertEq(g.eval('RUBBLE.DIG_MS'), 8000, 'Alex: 8 s a tile by hand');
  assertEq(g.eval('vsSlots(enemies[0]).map(s=>s.id).join()'), 'stalk,roar,rubble,decoy,charge');
  assert(g.eval('VS_ABIL.some(a=>a.id==="rubble"&&a.cost===150&&a.bot===false)'), 'at the versus merchant');
});

test('rubble: the two tiles in front become wall for good, with 60 s before the next and 3 a map', () => {
  const g = hunt(9202);
  g.eval('var E=enemies[0]; var S=spots(E,2).filter(s=>s[3]===""); var s0=S[0]; put(E,s0[0],s0[1],s0[2]); var C=rubbleCells(E).cells; var v0=Wits._ver;');
  assert(g.eval('S.length>5'), 'there are halls to bring down: ' + g.eval('S.length'));
  assert(g.eval('C.every(k=>grid[k[0]][k[1]]===FLOOR)'), 'floor before');
  assertEq(g.eval('trickUse(E,"rubble")'), true);
  assert(g.eval('C.every(k=>grid[k[0]][k[1]]===WALL&&rubbleAt(k[0],k[1]))'), 'wall after, and known as rubble');
  assert(g.eval('Wits._ver>v0&&enemies.every(e=>e.pathStale)&&_preyPath.length===0'), 'every path is worked out again');
  assertEq(g.eval('trickLeft(E,"rubble")'), 2);
  assert(/^\d+s$/.test(g.eval('vsSlotLabel(E,{id:"rubble",name:"RUBBLE"})')), 'the slot counts the wait');
  g.eval('var S2=spots(E,2).filter(s=>s[3]===""); put(E,S2[3][0],S2[3][1],S2[3][2]);');
  assertEq(g.eval('trickUse(E,"rubble")'), false, 'not within 60 s');
  wait(g, 3000); assert(g.eval('C.every(k=>grid[k[0]][k[1]]===WALL)'), 'it stays');
  g.eval('TRK.t+=60000;'); assertEq(g.eval('vsSlotLabel(E,{id:"rubble",name:"RUBBLE"})'), 'RUBBLE 2');
  assertEq(g.eval('trickUse(E,"rubble")'), true, 'after the wait');
  g.eval('TRK.t+=60000; S2=spots(E,2).filter(s=>s[3]===""); put(E,S2[5][0],S2[5][1],S2[5][2]);'); assertEq(g.eval('trickUse(E,"rubble")'), true, 'the third');
  g.eval('TRK.t+=60000; S2=spots(E,2).filter(s=>s[3]===""); put(E,S2[7][0],S2[7][1],S2[7][2]);'); assertEq(g.eval('trickUse(E,"rubble")'), false, 'three a map');
  assertEq(g.eval('vsSlotLabel(E,{id:"rubble",name:"RUBBLE"})'), 'SPENT');
});

test('rubble: refused, and nothing spent, where there is no hall, beside an adventurer, or on something', () => {
  const g = hunt(9203);
  g.eval('var E=enemies[0]; var S=spots(E,2); var ok=S.filter(s=>s[3]===""), wall=S.find(s=>s[3]==="NO HALL TO BRING DOWN HERE");');
  assert(g.eval('!!wall'), 'facing a wall is no hall');
  g.eval('put(E,wall[0],wall[1],wall[2]); var _t=[]; var _st=showToast; showToast=function(m){ _t.push(String(m)); return _st.apply(null,arguments); };');
  g.eval('vsMinoAct("rubble")'); assertEq(g.eval('trickLeft(E,"rubble")'), 3, 'nothing spent'); assertEq(g.eval('trickWait(E,"rubble")'), 0, 'and no wait');
  assert(g.eval('_t.some(m=>/NO HALL/.test(m))'), 'and it says why');
  // an adventurer within 2 tiles of where it would fall
  g.eval('var s1=ok[0]; put(E,s1[0],s1[1],s1[2]); var C=rubbleCells(E).cells; var pr=P.r,pc=P.c; P.r=C[0][0]; P.c=C[0][1];');
  assertEq(g.eval('rubbleWhyNot(E)'), 'TOO CLOSE TO AN ADVENTURER');
  g.eval('P.r=pr; P.c=pc;'); assertEq(g.eval('rubbleWhyNot(E)'), '');
  // something lying there is not buried
  g.eval('items.push({r:C[0][0],c:C[0][1],type:"gold"});'); assertEq(g.eval('rubbleWhyNot(E)'), 'THE STONE HOLDS'); g.eval('items.pop();');
  g.eval('traps.push({r:C[1][0],c:C[1][1],owner:"player",def:WEAPONS.mine});'); assertEq(g.eval('rubbleWhyNot(E)'), 'THE STONE HOLDS'); g.eval('traps.pop();');
  // a room (the flank is open) is no hall
  g.eval('var F=rubbleCells(E).flank[0]; var old=grid[F[0]][F[1]]; grid[F[0]][F[1]]=FLOOR;'); assertEq(g.eval('rubbleWhyNot(E)'), 'NO HALL TO BRING DOWN HERE'); g.eval('grid[F[0]][F[1]]=old;');
});

test('rubble: on many mazes it never cuts the prey off from the exit, nor the Minotaur from the prey, and is refused where it would', () => {
  let fell = 0, held = 0;
  for (const seed of [9210, 9211, 9212, 9213]) {
    const g = hunt(seed);
    // an independent check: plain floods written here, not the game's own
    const res = g.eval(`(function(){ const E=enemies[0]; let fell=0, held=0, bad=[];
      const walk=(r,c)=>inB(r,c)&&(grid[r][c]===FLOOR||(r===EXIT.r&&c===EXIT.c));
      function f1(r,c){ const s=new Set([r*COLS+c]),q=[[r,c]]; while(q.length){ const [a,b]=q.pop(); for(const [x,y] of [[a+1,b],[a-1,b],[a,b+1],[a,b-1]]) if(walk(x,y)&&!s.has(x*COLS+y)){ s.add(x*COLS+y); q.push([x,y]); } } return s; }
      const fit=(r,c)=>walk(r,c)&&walk(r-1,c)&&walk(r,c-1)&&walk(r-1,c-1);
      function f2(r,c){ const s=new Set([r*COLS+c]),q=[[r,c]]; while(q.length){ const [a,b]=q.pop(); for(const [x,y] of [[a+1,b],[a-1,b],[a,b+1],[a,b-1]]) if(fit(x,y)&&!s.has(x*COLS+y)){ s.add(x*COLS+y); q.push([x,y]); } } return s; }
      const touch=(s,r,c)=>s.has(r*COLS+c)||s.has((r+1)*COLS+c)||s.has(r*COLS+c+1)||s.has((r+1)*COLS+c+1);
      const ex=EXIT.r*COLS+EXIT.c, base1=f1(P.r,P.c).has(ex);
      for(const s of spots(E,3)){ put(E,s[0],s[1],s[2]); const g0=rubbleCells(E), cells=g0.cells;
        if(!cells.every(k=>inB(k[0],k[1])&&grid[k[0]][k[1]]===FLOOR)) continue;
        const base2=touch(f2(E.r,E.c),P.r,P.c);
        for(const k of cells) grid[k[0]][k[1]]=WALL;
        const cut=(base1&&!f1(P.r,P.c).has(ex))||(base2&&!touch(f2(E.r,E.c),P.r,P.c));
        for(const k of cells) grid[k[0]][k[1]]=FLOOR;
        if(s[3]===''){ fell++; if(cut) bad.push(s.join(':')); } else if(cut) held++;
      }
      return {fell:fell,held:held,bad:bad,base1:base1}; })()`);
    assert(res.base1, 'the prey can reach the exit to begin with');
    assertEq(res.bad.length, 0, 'seed ' + seed + ': allowed where it cuts someone off: ' + res.bad.slice(0, 4).join(' '));
    fell += res.fell; held += res.held;
  }
  assert(fell > 40, 'many places where it may fall: ' + fell);
  assert(held > 0, 'and places where it would cut someone off, all refused: ' + held);
});

test('rubble: an adventurer digs it out by hand in 8 s, and only rubble', () => {
  const g = createGame({ seed: 9220 }); g.eval('initGame()'); g.eval('phase="PLAY"');
  g.eval(`var v=null; for(const d of [['right',0,1],['left',0,-1],['down',1,0],['up',-1,0]]){ if(wk(P.r+d[1],P.c+d[2])){ v=d; break; } }
    P.dir=v[0]; var wr=P.r+v[1], wc=P.c+v[2]; grid[wr][wc]=WALL; rubbleSet().add(wr*COLS+wc); P.perks=P.perks||{}; P.perks.pickaxe=false; enemies.forEach(e=>{ e.stunned=true; e.stunTimer=99999; });`);
  assertEq(g.eval('rubbleAt(wr,wc)'), true);
  g.eval('interactButtonHeld=true; playerInteract();'); assertEq(g.eval('digging&&_digHand'), true, 'he starts with his hands');
  wait(g, 7000); assertEq(g.eval('grid[wr][wc]'), g.eval('WALL'), 'not yet at 7 s');
  wait(g, 1300); assertEq(g.eval('grid[wr][wc]'), g.eval('FLOOR'), 'through at 8 s');
  assertEq(g.eval('rubbleAt(wr,wc)||digging'), false);
  // the maze's own wall: bare hands do nothing
  g.eval(`var w2=null; for(const d of [['right',0,1],['left',0,-1],['down',1,0],['up',-1,0]]){ const r=P.r+d[1],c=P.c+d[2]; if(grid[r][c]===WALL&&!rubbleAt(r,c)){ w2=d; break; } }`);
  if (g.eval('!!w2')) { g.eval('P.dir=w2[0]; playerInteract();'); assertEq(g.eval('digging'), false, 'not a wall of the maze'); }
  g.eval('interactButtonHeld=false;');
});

test('rubble: a pickaxe digs it in its own time, and letting go stops a dig by hand', () => {
  const g = createGame({ seed: 9221 }); g.eval('initGame()'); g.eval('phase="PLAY"');
  g.eval(`var v=null; for(const d of [['right',0,1],['left',0,-1],['down',1,0],['up',-1,0]]){ if(wk(P.r+d[1],P.c+d[2])&&P.r+d[1]>1&&P.c+d[2]>1){ v=d; break; } }
    P.dir=v[0]; var wr=P.r+v[1], wc=P.c+v[2]; grid[wr][wc]=WALL; rubbleSet().add(wr*COLS+wc); P.perks=P.perks||{}; enemies.forEach(e=>{ e.stunned=true; e.stunTimer=99999; });`);
  g.eval('interactButtonHeld=true; playerInteract();'); wait(g, 2000); g.eval('interactButtonHeld=false;'); wait(g, 100);
  assertEq(g.eval('digging'), false, 'letting go stops it'); assertEq(g.eval('grid[wr][wc]'), g.eval('WALL'));
  g.eval('P.perks.pickaxe=true; interactButtonHeld=true; playerInteract();'); assertEq(g.eval('digging&&!_digHand'), true);
  wait(g, 3200); assertEq(g.eval('grid[wr][wc]'), g.eval('FLOOR'), 'the pickaxe takes its own 2.5 s');
  assertEq(g.eval('grid._rubble.has(wr*COLS+wc)'), false, 'and it is rubble no more');
});

test('rubble: the prey walks round it, a new maze has none, and a Minotaur the game steers has none', () => {
  const g = hunt(9230);
  g.eval('var E=enemies[0]; var S=spots(E,2).filter(s=>s[3]===""); put(E,S[0][0],S[0][1],S[0][2]); trickUse(E,"rubble"); var C=rubbleCells(E).cells; var G0=grid;');
  assert(g.eval('grid._rubble.size===2'), 'two tiles fell');
  g.eval('var seen=false;'); for (let i = 0; i < 400; i++) { g.tick(16); if (g.eval('grid._rubble.has(P.r*COLS+P.c)')) { g.eval('seen=true'); break; } }
  assertEq(g.eval('seen'), false, 'the prey never stands in the stone');
  g.eval('endHunter(false,"x"); hunterRetry(0,[],"classic")');
  assert(g.eval('grid!==G0&&(!grid._rubble||grid._rubble.size===0)'), 'a new maze has none');
  assertEq(g.eval('trickLeft(enemies[0],"rubble")'), 3, 'and the count is back');
  const h = createGame({ seed: 9231 }); h.eval('initGame()'); h.eval('var E=enemies[0]||makeEnemy(3,3,"classic");');
  assertEq(h.eval('trickUse(E,"rubble")'), false);
});

test('rubble: versus: bought, used on the bar, and refused during the head start', () => {
  const g = createGame({ seed: 9240 }); g.eval('gold=77; totalRuns=3; tier=1; score=5; vsStart({})');
  g.eval('vsNextRound()'); g.eval('players.forEach(p=>{ p.alive=false; p.out=true; p.lost=true; });'); g.tick(16);
  g.eval('VS.teams[0].m[0].gold=2000;'); assert(g.eval('vsBuy("rubble")'), 'bought'); g.eval('vsNextRound()');
  assertEq(g.eval('vsSlots(VS.myMino).map(s=>s.id).join()'), 'rubble,charge');
  g.eval('var E=VS.myMino; VS.t=100;'); assertEq(g.eval('trickUse(E,"rubble")'), false, 'not before the hunt begins');
  g.eval('VS.t=VS_HEAD_MS+1; var why=rubbleWhyNot(E);'); const ok = g.eval('trickUse(E,"rubble")');
  assertEq(ok, g.eval('why===""'), 'it falls exactly when the rules allow');
});
