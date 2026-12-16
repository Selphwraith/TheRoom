'use strict';
// mino_upgrades.test.js: the tricks' three levels: a boon in Hunter Mode, the same item bought again in versus
// (docs/HORNFALL_MASTER.md, MINOTAUR_TRICKS_DESIGN, step 4)
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

function hunt(seed) {
  const g = createGame({ seed }); g.eval('highScore=45000; tier=5; syncProfileFromGame(); saveProfiles();');
  g.eval(`startHunterRun('classic');`); return g;
}
const html = g => g.eval('document.getElementById("ov").innerHTML');
function shop(seed) {
  const g = createGame({ seed }); g.eval('gold=77; totalRuns=3; tier=1; score=5; vsStart({})');
  g.eval('vsNextRound()'); g.eval('players.forEach(p=>{ p.alive=false; p.out=true; p.lost=true; });'); g.tick(16);
  g.eval('var me=VS.teams[0].m[0]; me.gold=2000;'); return g;
}

test('upgrades: each level changes exactly its numbers', () => {
  const g = hunt(9401);
  g.eval('var E=enemies[0]; function at(id,lv){ E.trickLv[id]=lv; return trickDef(E,id); }');
  assertEq(g.eval('[1,2,3].map(l=>at("stalk",l).ms+"x"+at("stalk",l).uses).join()'), '5000x1,8000x1,8000x2');
  assertEq(g.eval('[1,2,3].map(l=>at("roar",l).tiles+"/"+at("roar",l).ms+"x"+at("roar",l).uses).join()'), '6/1000x1,8/1500x1,8/1500x2');
  assertEq(g.eval('[1,2,3].map(l=>at("rubble",l).uses+"/"+at("rubble",l).cd).join()'), '3/60000,4/60000,5/45000');
  assertEq(g.eval('[1,2,3].map(l=>at("decoy",l).ms+"/"+at("decoy",l).cd+"x"+at("decoy",l).n).join()'), '6000/25000x1,9000/25000x1,9000/18000x2');
  assertEq(g.eval('Object.keys(TRICK_UP).sort().join()'), g.eval('Object.keys(MINO_TRICKS).sort().join()'), 'a line of words for every trick');
  assert(g.eval('Object.values(TRICK_UP).every(a=>a.length===3)'), 'and every level');
});

test('upgrades: the levels do what they say (stalk twice, roar farther and longer, two decoys)', () => {
  const g = hunt(9402);
  g.eval('var E=enemies[0]; E.trickLv={stalk:3,roar:2,rubble:1,decoy:3}; huntPreyInput=function(){ return {x:0,y:0}; };');
  assertEq(g.eval('trickUse(E,"stalk")'), true); assertEq(g.eval('trickBox(E,"stalk").until-trkNow()'), 8000);
  g.eval('TRK.t+=8001;'); assertEq(g.eval('trickUse(E,"stalk")'), true, 'twice a map at level 3'); g.eval('TRK.t+=8001;'); assertEq(g.eval('trickUse(E,"stalk")'), false);
  assertEq(g.eval('vsSlotLabel(E,{id:"roar",name:"ROAR"})'), 'ROAR');
  g.eval('E.rx=P.rx+T*7.5; E.ry=P.ry+T*0.5; trickUse(E,"roar");'); assertEq(g.eval('P._stumbleMs'), 1500, '7 tiles off: caught at level 2, for 1.5 s');
  g.eval('P.r=1; P.c=1; P.rx=tx(1); P.ry=ty(1); trickUse(E,"decoy");'); assertEq(g.eval('decoyLive().length'), 2, 'two step out');
  assertEq(g.eval('decoyLive()[0]._v[0]===-decoyLive()[1]._v[0]&&decoyLive()[0]._v[1]===-decoyLive()[1]._v[1]'), true, 'the second walks the other way');
  assertEq(g.eval('trickWait(E,"decoy")'), 18000);
});

test('upgrades: Hunter Mode: the boon screen offers one trick upgrade beside the three boons, and it holds for the hunt', () => {
  const g = hunt(9403);
  assertEq(g.eval('TRICK_ORDER.map(hunterTrickLv).join()'), '1,1,1,1');
  g.eval('var picked=0; openHunterBoon(function(){ picked++; });');
  const m = /data-id="(up_[a-z]+)"/.exec(html(g)); assert(m, 'an upgrade is offered'); assertEq((html(g).match(/class="hboon"/g) || []).length, 4, 'three boons and one upgrade');
  const id = m[1].slice(3);
  g.eval(`hunterBoons.push("${m[1]}");`); assertEq(g.eval(`hunterTrickLv("${id}")`), 2);
  g.eval('hunterNextRound()'); assertEq(g.eval(`enemies[0].trickLv["${id}"]`), 2, 'the next maze has it at level 2');
  assertEq(g.eval(`trickLv(enemies[0],"${id}")`), 2);
  g.eval(`var b=[...hunterBoons]; endHunter(false,"x"); hunterRetry(1,b,"classic")`); assertEq(g.eval(`enemies[0].trickLv["${id}"]`), 2, 'a retry keeps it');
  g.eval(`hunterBoons.push("${m[1]}","${m[1]}","${m[1]}");`); assertEq(g.eval(`hunterTrickLv("${id}")`), 3, 'three levels at most');
  g.eval('hunterBoons=[]; for(const t of TRICK_ORDER){ hunterBoons.push("up_"+t,"up_"+t); }'); assertEq(g.eval('hunterTrickOffer()'), null, 'all at the top: nothing more to offer');
  g.eval('hunterBoons=["swift","slow","reach"];'); assertEq(g.eval('TRICK_ORDER.map(hunterTrickLv).join()'), '1,1,1,1', 'the old boons are not upgrades');
});

test('upgrades: versus: a trick bought again is its next level, 150 gold each, three at most; other abilities are bought once', () => {
  const g = shop(9404);
  assert(g.eval('vsBuy("roar")'), 'level 1'); assertEq(g.eval('me.abil.roar'), 1); assertEq(g.eval('me.gold'), 1850);
  assert(g.eval('vsBuy("roar")'), 'level 2'); assert(g.eval('vsBuy("roar")'), 'level 3'); assertEq(g.eval('me.abil.roar'), 3); assertEq(g.eval('me.gold'), 1550);
  assertEq(g.eval('vsBuy("roar")'), false, 'no fourth'); assertEq(g.eval('me.gold'), 1550);
  assert(g.eval('vsBuy("rush")'), 'an ability'); assertEq(g.eval('vsBuy("rush")'), false, 'once only');
  g.eval('vsStop()'); assert(/LEVEL 3/.test(html(g)), 'the merchant shows the level');
  g.eval('vsBuy("stalk"); vsStop()'); assert(/LEVEL 1 · NEXT 150/.test(html(g)) && /silent for 8 seconds/.test(html(g)), 'and what the next level gives');
  g.eval('vsNextRound()'); assertEq(g.eval('trickLv(VS.myMino,"roar")'), 3); assertEq(g.eval('trickLv(VS.myMino,"stalk")'), 1);
  assertEq(g.eval('trickDef(VS.myMino,"roar").uses'), 2);
  g.eval('me.gold=100;'); assertEq(g.eval('me.gold<TRICK_COST'), true);
});

test('upgrades: versus: not enough gold buys nothing', () => {
  const g = shop(9405); g.eval('me.gold=200;');
  assert(g.eval('vsBuy("decoy")')); assertEq(g.eval('vsBuy("decoy")'), false, '50 left'); assertEq(g.eval('me.abil.decoy'), 1); assertEq(g.eval('me.gold'), 50);
});
