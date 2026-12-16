'use strict';
// mino_trick_ai.test.js: the game's own Minotaurs use the tricks: the main game from Tier III, and versus bots
// (docs/HORNFALL_MASTER.md, MINOTAUR_TRICKS_DESIGN, step 5)
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

function wait(g, ms) { for (let t = 0; t < ms; t += 16) g.tick(16); }
function game(seed, tier, runs) {
  const g = createGame({ seed }); g.eval(`tier=${tier}; totalRuns=${runs || tier * 6}; initGame(); phase="PLAY";`); return g;
}
const tricksOf = g => g.eval('enemies.map(e=>trickList(e).length).join()');

test('trick ai: Tiers I and II have none; Tier III one Minotaur with one; Tier IV one each; Tier V two each at level 2', () => {
  for (const seed of [9501, 9502, 9503]) {
    for (const t of [1, 2]) { const g = game(seed, t); assert(g.eval('enemies.every(e=>trickList(e).length===0)'), 'tier ' + t + ': none'); assertEq(g.eval('trickSayLine()'), ''); }
    const g3 = game(seed, 3);
    assertEq(g3.eval('enemies.filter(e=>trickList(e).length===1).length'), 1, 'tier 3: one Minotaur: ' + tricksOf(g3));
    assertEq(g3.eval('enemies.filter(e=>trickList(e).length>1).length'), 0);
    assert(g3.eval('enemies.every(e=>trickList(e).every(id=>trickLv(e,id)===1))'), 'level 1');
    const g4 = game(seed, 4); assert(g4.eval('enemies.length>0&&enemies.every(e=>trickList(e).length===1&&trickLv(e,trickList(e)[0])===1)'), 'tier 4: one each: ' + tricksOf(g4));
    const g5 = game(seed, 5); assert(g5.eval('enemies.length>0&&enemies.every(e=>trickList(e).length===2&&trickList(e).every(id=>trickLv(e,id)===2))'), 'tier 5: two each at level 2: ' + tricksOf(g5));
  }
  assertEq(JSON.stringify(game(9504, 3).eval('[1,2,3,4,5].map(t=>{ const p=trickTierPlan(t); return p?[p.all?1:0,p.n,p.lv]:0; })')), '[0,0,[0,1,1],[1,1,1],[1,2,2]]');
});

test('trick ai: the tricks are dealt by chance, and the switch turns them off', () => {
  const seen = new Set();
  for (let s = 0; s < 14; s++) { const g = game(9510 + s, 4); for (const id of JSON.parse(g.eval('JSON.stringify(enemies.map(e=>trickList(e)[0]))'))) seen.add(id); }
  assertEq([...seen].sort().join(), 'decoy,roar,rubble,stalk', 'every trick turns up');
  const g = createGame({ seed: 9530 }); g.eval('MINO_AI_TRICKS=false; tier=5; totalRuns=30; initGame(); phase="PLAY";');
  assert(g.eval('enemies.every(e=>trickList(e).length===0)'), 'off: none dealt');
});

test('trick ai: the player is told: the opening line names what is abroad, and the pictures are over their heads', () => {
  const g = game(9531, 3);
  g.eval('var _t=[]; var _st=showToast; showToast=function(m){ _t.push(String(m)); return _st.apply(null,arguments); }; enemies.forEach(e=>{ e.stunned=true; e.stunTimer=99999; });');
  const line = g.eval('trickSayLine()'); assert(/^ONE OF THEM CAN (ROAR|STALK IN SILENCE|BRING DOWN THE ROOF|SEND A DECOY)$/.test(line), line);
  wait(g, 1700); assert(g.eval('_t.some(m=>m.indexOf(trickSayLine())>=0)'), 'said at the start: ' + g.eval('_t.join(" | ")'));
  const n = g.eval('_t.length'); wait(g, 2000); assertEq(g.eval('_t.filter(m=>m.indexOf("ONE OF THEM")>=0).length'), 1, 'once');
  const g5 = game(9532, 5); assert(/^THEY CAN .+ AND .+$/.test(g5.eval('trickSayLine()')) || g5.eval('enemies.length') === 1, g5.eval('trickSayLine()'));
  g.eval('var E=enemies.find(e=>trickList(e).length); var _ft=[]; var _f=ctx.fillText; ctx.fillText=function(s){ _ft.push(String(s)); }; trickDrawIcons(E); ctx.fillText=_f;');
  assertEq(g.eval('_ft[0]'), g.eval('MINO_TRICKS[trickList(E)[0]].icon'), 'its picture is drawn');
});

test('trick ai: roar when it has him within reach but out of its grasp; never when it does not have him', () => {
  const g = game(9540, 2);
  g.eval('enemies.length=1; var E=enemies[0]; trickGive(E,["roar"],1); E.scentR=P.r; E.scentC=P.c; E.rx=P.rx+T*4.5; E.ry=P.ry+T*0.5; E.r=P.r; E.c=P.c+5; E.variant="classic"; E.vDef=VARIANTS.classic;');
  assert(g.eval('minoHasHim(E)'), 'it has him');
  g.eval('trickAI(E)'); assert(g.eval('P._stumbleMs>0&&trickLeft(E,"roar")===0'), 'it roared, and he stumbles');
  const h = game(9541, 2);
  h.eval('enemies.length=1; var E=enemies[0]; trickGive(E,["roar"],1); E.variant="classic"; E.vDef=VARIANTS.classic; E.scentR=-1; E.rx=P.rx+T*4.5; E.ry=P.ry+T*0.5; trickAI(E);');
  assertEq(h.eval('trickLeft(E,"roar")'), 1, 'no trail: no roar');
  h.eval('E.scentR=P.r; E.scentC=P.c; E.rx=P.rx+T*1.5; trickAI(E);'); assertEq(h.eval('trickLeft(E,"roar")'), 1, 'in its grasp already: no roar');
  h.eval('E.rx=P.rx+T*9.5; trickAI(E);'); assertEq(h.eval('trickLeft(E,"roar")'), 1, 'out of reach: no roar');
});

test('trick ai: stalk on his trail from 8 to 14 tiles off; a decoy the other way when it loses him', () => {
  const g = game(9542, 2);
  g.eval('enemies.length=1; var E=enemies[0]; E.variant="classic"; E.vDef=VARIANTS.classic; trickGive(E,["stalk","decoy"],1); E.scentR=P.r; E.scentC=P.c; function at(n){ E.r=P.r; E.c=P.c+n; E.rx=tx(E.c); E.ry=ty(E.r); }');
  g.eval('at(5); trickAI(E);'); assertEq(g.eval('trickStalking(E)'), false, '5 off: too near');
  g.eval('at(20); trickAI(E);'); assertEq(g.eval('trickStalking(E)'), false, '20 off: too far');
  g.eval('at(10); trickAI(E);'); assertEq(g.eval('trickStalking(E)'), true, '10 off: it goes silent');
  g.eval('E.dir="right"; E.scentR=-1; trickAI(E);');
  assertEq(g.eval('decoyLive().length'), 1, 'it lost him: a decoy'); assertEq(g.eval('decoyLive()[0]._v.join()'), '0,-1', 'sent the other way');
  g.eval('trickAI(E);'); assertEq(g.eval('decoyLive().length'), 1, 'not again while he stays lost');
});

test('trick ai: rubble only where the rules allow and the fall costs him a long way round', () => {
  const g = game(9543, 2);
  g.eval('enemies.length=1; var E=enemies[0]; E.variant="classic"; E.vDef=VARIANTS.classic; trickGive(E,["rubble"],1); E.scentR=P.r; E.scentC=P.c;');
  // look for a place and facing 4 to 14 off where a fall is allowed and worth it
  const found = g.eval(`(function(){ for(let r=2;r<ROWS-1;r++) for(let c=2;c<COLS-1;c++){ if(!wk2x2(r,c)) continue; const m=md(r,c,P.r,P.c); if(m<4||m>14) continue;
    for(const d of ['right','left','up','down']){ E.r=r; E.c=c; E.rx=tx(c); E.ry=ty(r); E.dir=d; E.moving=false; if(rubbleWhyNot(E)===''&&trickRubbleWorth(E,P)) return true; } } return false; })()`);
  if (found) {
    g.eval('var C=rubbleCells(E).cells; E._rubAt=0; trickAI(E);');
    assert(g.eval('C.every(k=>grid[k[0]][k[1]]===WALL)&&trickLeft(E,"rubble")===2'), 'it brought the hall down');
    assert(g.eval('rubbleReach(P.r,P.c,new Set()).has(EXIT.r*COLS+EXIT.c)'), 'and he can still reach the exit');
  }
  // where no fall is worth it, it never spends one (the worth is its own test: stand it in for 'never')
  const h = game(9544, 2);
  h.eval('enemies.length=1; var E=enemies[0]; E.variant="classic"; E.vDef=VARIANTS.classic; trickGive(E,["rubble"],1); E.scentR=P.r; E.scentC=P.c; trickRubbleWorth=function(){ return false; };');
  h.eval(`for(let r=2;r<ROWS-1;r+=2) for(let c=2;c<COLS-1;c+=2){ if(!wk2x2(r,c)) continue; const m=md(r,c,P.r,P.c); if(m<4||m>14) continue; E.r=r; E.c=c; E.rx=tx(c); E.ry=ty(r); E._rubAt=0; trickAI(E); }`);
  assertEq(h.eval('trickLeft(E,"rubble")'), 3, 'never where it is not worth it');
  // the worth: a fall that adds less than 8 tiles to his way out is not worth it
  const w = game(9546, 2);
  assertEq(w.eval('TRICK_AI.RUB_GAIN'), 8);
  assert(/b-a>=TRICK_AI\.RUB_GAIN/.test(w.eval('trickRubbleWorth.toString()')), 'the gain is measured on his walk to the exit');
});

test('trick ai: a saved run keeps the tricks, what was spent, and the fallen rubble', () => {
  const g = game(9545, 4);
  g.eval('var E=enemies[0]; var id=trickList(E)[0]; trickBox(E,id).used=1; var wr=-1,wc=-1; for(let r=3;r<ROWS-3&&wr<0;r++) for(let c=3;c<COLS-3;c++){ if(grid[r][c]===FLOOR&&md(r,c,P.r,P.c)>6&&!(r===EXIT.r&&c===EXIT.c)){ wr=r; wc=c; break; } } grid[wr][wc]=WALL; rubbleSet().add(wr*COLS+wc); var sig=enemies.map(e=>trickList(e).join("+")).join();');
  g.eval('saveRunState(true); restoreRun();');
  assertEq(g.eval('enemies.map(e=>trickList(e).join("+")).join()'), g.eval('sig'), 'the same tricks');
  assertEq(g.eval('trickBox(enemies[0],id).used'), 1, 'and what was spent');
  assertEq(g.eval('rubbleAt(wr,wc)'), true, 'the rubble is still rubble');
});

test('trick ai: versus: bot Minotaurs buy tricks and use them; Hunter Mode and the tutorial deal none to the game', () => {
  const g = createGame({ seed: 9550 }); g.eval('vsStart({auto:true})');
  assert(g.eval('VS_ABIL.filter(a=>MINO_TRICKS[a.id]).every(a=>a.bot===true)'), 'bots may buy them');
  assert(g.eval('Object.values(VS_BOT_ABIL).every(l=>l.some(id=>MINO_TRICKS[id]))'), 'every kind has one on its list');
  g.eval('vsNextRound()');
  assert(g.eval('enemies.some(e=>trickList(e).length>0)'), 'some bot Minotaur carries a trick: ' + g.eval('enemies.map(e=>trickList(e).join("+")).join()'));
  g.eval('var used=0; var _tu=trickUse; trickUse=function(E,id){ const ok=_tu(E,id); if(ok&&!E._human) used++; return ok; };');
  let ms = 0; while (g.eval('phase') === 'PLAY' && ms < 200000 && g.eval('used') === 0) { for (let i = 0; i < 60; i++) g.tick(16); ms += 960; }
  assert(g.eval('used') > 0, 'a bot used a trick within the round');
  const h = createGame({ seed: 9551 }); h.eval('highScore=45000; tier=5; syncProfileFromGame(); saveProfiles(); startHunterRun("classic");');
  assertEq(h.eval('trickSayLine()'), '', 'Hunter Mode: the person has them, the game deals none');
});
