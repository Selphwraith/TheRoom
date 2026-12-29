'use strict';
// Lesson 3, VERSUS, the offers of lessons 2 and 3, and the achievement for all three (slice T4, 29 Dec 2026).
const { createGame, makeStorage } = require('./env');
const { test, assert, assertEq } = require('./t');
const fs = require('fs'), path = require('path');
const HTML = fs.readFileSync(path.join(__dirname, '..', 'labyrinth.html'), 'utf8');

const REAL = [{ id: 'p1', playerName: 'ALEX', profileName: 'HERO', totalRuns: 2, tier: 2, score: 900, highScore: 900, gold: 77, stash: ['xbow'], permPerks: { swiftness: 1 }, perkV: 2 }];
function game(seed, real) {
  const storage = makeStorage();
  storage.setItem('labyrinth_profiles', JSON.stringify(real || REAL));
  storage.setItem('labyrinth_active_profile', 'p1');
  const g = createGame({ seed: seed || 31, storage });
  g.eval(`applyProfileToGame(); phase='MENU'; var _toasts=[]; var _st0=showToast; showToast=function(m,d){ _toasts.push(String(m)); return _st0(m,d); }; 0`);
  return { g, storage };
}
const st = g => g.eval(`_tut3?(_tut3.part+':'+_tut3.s):'none'`);
const bar = g => g.eval(`document.getElementById('tutText').textContent`);
const label = g => g.eval(`document.getElementById('tutStep').textContent`);
// (a frame is drawn after every wait: a lesson that plays but cannot be drawn is the bug of 28 Dec 2026)
const wait = (g, ms) => { for (let t = 0; t < ms; t += 16) g.tick(16); if (g.eval('phase') === 'PLAY') g.eval('drawAll(); 0'); };
const ARROWS = `for(const k of ["arrowleft","arrowright","arrowup","arrowdown"]) KEYS[k]=false;`;
// he walks with the real keys, a tile at a time along the floor
function walkTo(g, r, c) {
  for (let f = 0; f < 4000; f++) {
    const [pr, pc] = g.eval('[ME.r,ME.c]');
    if (pr === r && pc === c) { g.releaseKeys(); return true; }
    const nx = g.eval(`(()=>{ const D=vsDistMap(${r},${c}); let b=null,bd=D[ME.r][ME.c]; for(const v of [[0,1],[0,-1],[1,0],[-1,0]]){ const nr=ME.r+v[0],nc=ME.c+v[1]; if(D[nr]&&D[nr][nc]>=0&&D[nr][nc]<bd){bd=D[nr][nc];b=[nr,nc];} } return b; })()`);
    if (!nx) break;
    const [dx, dy] = g.eval(`[tx(${nx[1]})-ME.rx, ty(${nx[0]})-ME.ry]`);
    g.setKeys({ a: dx < -2, d: dx > 2, w: dy < -2, s: dy > 2 }); g.tick(16);
    if (g.eval('phase') !== 'PLAY') break;
  }
  g.releaseKeys(); return false;
}
// the Minotaur he steers: the arrow keys, to a point
function minoTo(g, r, c) {
  for (let f = 0; f < 4000; f++) {
    const [dx, dy] = g.eval(`[tx(${c})-_tut3.E.rx, ty(${r})-_tut3.E.ry]`);
    if (Math.abs(dx) < 6 && Math.abs(dy) < 6) { g.eval(ARROWS); return true; }
    g.eval(`KEYS.arrowleft=${dx < -3}; KEYS.arrowright=${dx > 3}; KEYS.arrowup=${dy < -3}; KEYS.arrowdown=${dy > 3};`); g.tick(16);
  }
  g.eval(ARROWS); return false;
}
const snapshot = s => JSON.stringify(['labyrinth_profiles', 'labyrinth_active_profile', 'labyrinth_achievements', 'labyrinth_versus_record', 'labyrinth_leaderboard'].map(k => s.getItem(k)));
// the adventurer's half, by the controls
function playAdv(g) {
  assert(g.eval('startVersusLesson()')); wait(g, 60); g.eval('tutorialContinue()'); wait(g, 40);
  assert(walkTo(g, 5, 17)); wait(g, 3300);
  assert(g.eval(`cmd('ping',{kind:'cell'})`)); wait(g, 40);
  assert(walkTo(g, 18, 14)); wait(g, 1700);
  assert(g.eval(`cmd('ping',{kind:'here'})`)); wait(g, 40);
  assert(walkTo(g, 23, 16)); wait(g, 1300);
}
function playMino(g) {
  g.eval('tutorialContinue()'); wait(g, 40);
  assert(minoTo(g, 7, 16)); g.eval('KEYS.arrowright=true'); wait(g, 200); g.eval(ARROWS);
  g.eval(`cmd('fire')`); wait(g, 600);
  assert(minoTo(g, 9, 17)); g.eval('KEYS.arrowdown=true'); wait(g, 120); g.eval(ARROWS);
  g.eval(`cmd('slot',{id:'charge'})`); wait(g, 2500);
  wait(g, 2000); g.eval(`cmd('ping',{kind:'cutoff'})`); wait(g, 1100);
}

test('lesson 3: the adventurer half, by the real controls: free a teammate, the phrases, the key for the whole team, out', () => {
  const { g } = game(31);
  assert(g.eval('startVersusLesson()')); wait(g, 60);
  assert(g.eval('tutorialMode&&vsMode&&phase==="PLAY"')); assertEq(g.eval('enemies.length'), 0, 'no Minotaur in this half');
  assertEq(st(g), 'adv:intro'); assertEq(label(g), 'VERSUS 1/6'); assert(/FOUR AGAINST FOUR/.test(bar(g)));
  assert(g.eval('tutorialFrozen()'), 'the world waits while it is read');
  g.eval('tutorialContinue()'); wait(g, 40);
  assertEq(st(g), 'adv:rescue'); assert(/STAND BESIDE HIM FOR 3 SECONDS/.test(bar(g)));
  assert(g.eval('_tut3.ash.captive&&!playerIn(_tut3.ash)'), 'ASH is held');
  assertEq(g.eval(`(vsPingUi(),document.getElementById('pingBtn').style.display)`), 'none', 'the phrases are not open yet');
  assert(!g.eval('vsSayOpen()'));
  assert(walkTo(g, 5, 17)); wait(g, 1500); assert(g.eval('_tut3.ash.captive'), 'not before three seconds');
  wait(g, 1800); assert(!g.eval('_tut3.ash.captive') && g.eval('playerIn(_tut3.ash)'), 'freed by the real rule');
  assertEq(g.eval('VS.rescues'), 1); assertEq(st(g), 'adv:cell'); assertEq(label(g), 'VERSUS 2/6');
  assert(/SEND CELL HERE/.test(bar(g)));
  assertEq(g.eval(`(vsPingUi(),document.getElementById('pingBtn').style.display)`), 'block', 'now the button is there');
  assert(g.eval('vsSayOpen()')); assertEq(g.eval('SayUi.side'), 'adv');
  assert(g.eval(`cmd('ping',{kind:'here'})`)); wait(g, 40); assertEq(st(g), 'adv:cell', 'the wrong phrase does not pass the step');
  wait(g, 1600); assert(g.eval(`cmd('ping',{kind:'cell'})`)); wait(g, 40);
  assertEq(st(g), 'adv:key'); assert(g.eval(`_toasts.some(m=>/ALEX: CELL HERE/.test(m))`), 'said under his own name');
  assertEq(g.eval('VS.says.length>0'), true, 'and the ring is laid where he stood');
  assert(g.eval('exitLocked&&!doorOpen()'));
  assert(walkTo(g, 18, 14)); wait(g, 40);
  assert(g.eval('ME.hasExitKey&&doorOpen()')); assertEq(st(g), 'adv:call'); assert(/SEND OVER HERE/.test(bar(g)));
  const far = g.eval('md(_tut3.ash.r,_tut3.ash.c,ME.r,ME.c)'); assert(far > 8, 'ASH is still back at the cell: ' + far);
  wait(g, 1600); assert(g.eval(`cmd('ping',{kind:'here'})`)); wait(g, 40);
  assertEq(st(g), 'adv:out'); wait(g, 4500);
  assert(g.eval('md(_tut3.ash.r,_tut3.ash.c,ME.r,ME.c)') <= 2, 'ASH walked to him');
  assert(walkTo(g, 23, 16)); wait(g, 60);
  assert(g.eval('ME.out&&ME.outWhy==="escaped"')); assertEq(g.eval('ME.pts'), 120, 'out, and first');
  wait(g, 1300); assertEq(st(g), 'adv:swap'); assertEq(label(g), 'VERSUS 4/6'); assert(/SWAP SIDES/.test(bar(g)));
});

test('lesson 3: the Minotaur half: strike to catch, the charge, CUT HIM OFF, then the end card', () => {
  const { g } = game(32);
  playAdv(g);
  g.eval('tutorialContinue()'); wait(g, 40);
  assertEq(st(g), 'mino:strike'); assert(g.eval('vsMinoSide()&&ME.ghost&&VS.myMino===_tut3.E&&_tut3.E._human'));
  assertEq(g.eval('players.length'), 2); assertEq(g.eval('vsSlots(VS.myMino).map(s=>s.id).join()'), 'charge');
  assert(/DOES NOT CATCH BY TOUCH/.test(bar(g)));
  assert(minoTo(g, 7, 16)); wait(g, 500);
  assert(!g.eval('_tut3.briar.captive'), 'touching him is not a catch');
  g.eval('KEYS.arrowright=true'); wait(g, 200); g.eval(ARROWS);
  g.eval(`cmd('fire')`); wait(g, 600);
  assert(g.eval('_tut3.briar.captive'), 'the strike is'); assertEq(st(g), 'mino:charge'); assertEq(label(g), 'VERSUS 5/6');
  assert(g.eval('_tut3.briar.cell&&TUT3_MAP.cells.some(k=>k[0]===_tut3.briar.cell.r&&k[1]===_tut3.briar.cell.c)'), 'held in one of the two cells');
  assert(/NOW CORIN/.test(bar(g)) && /TO CHARGE/.test(bar(g)), bar(g)); assert(g.eval(`_toasts.some(m=>/BRIAR IS IN A CELL/.test(m))`));
  assertEq(g.eval(`(vsPingUi(),document.getElementById('pingBtn').style.display)`), 'none', 'no phrases until their step');
  assert(minoTo(g, 9, 17)); g.eval('KEYS.arrowdown=true'); wait(g, 120); g.eval(ARROWS);
  assert(g.eval(`cmd('interact')`), 'INTERACT uses the first thing on his bar: the charge'); wait(g, 2500);
  assert(g.eval('_tut3.charged&&_tut3.corin.captive'), 'the charge ran him down');
  assertEq(st(g), 'mino:say'); assertEq(label(g), 'VERSUS 6/6'); assert(/SEND CUT HIM OFF/.test(bar(g)));
  assert(g.eval('vsSayOpen()')); assertEq(g.eval('SayUi.side'), 'mino');
  wait(g, 1700); assert(g.eval(`cmd('ping',{kind:'cutoff'})`)); wait(g, 1100);
  assertEq(st(g), 'none'); assert(!g.eval('tutorialMode||vsMode')); assertEq(g.eval('phase'), 'MENU');
  const html = g.eval(`document.getElementById('ov').innerHTML`);
  for (const s of ['THAT IS VERSUS', 'HOST A MATCH', 'JOIN WITH A CODE', 'READY', 'MUTE', 'Discord', 'btnVersus', 'btnTutDone']) assert(html.includes(s), s);
  assert(g.eval(`tutDone('versus')`));
});

test('lesson 3: caught without the charge, he is asked to try it all the same', () => {
  const { g } = game(33);
  playAdv(g); g.eval('tutorialContinue()'); wait(g, 40);
  g.eval(`usePlayer(_tut3.briar); killPlayer('x'); usePlayer(ME); usePlayer(_tut3.corin); killPlayer('x'); usePlayer(ME); 0`); wait(g, 60);
  assert(g.eval('_tut3.briar.captive&&_tut3.corin.captive')); assertEq(st(g), 'mino:charge');
  assert(/TRY THE CHARGE ALL THE SAME/.test(bar(g)), bar(g));
  g.eval(`cmd('slot',{id:'charge'})`); wait(g, 800);
  assertEq(st(g), 'mino:say');
});

test('lesson 3: nothing counts and nothing is saved, at any point, and everything comes back', () => {
  for (const stop of ['start', 'adv', 'mino', 'end']) {
    const { g, storage } = game(34);
    const before = snapshot(storage), ach = g.eval('JSON.stringify(achCounters)');
    const mem = () => g.eval(`JSON.stringify([getActiveProfile().id,score,tier,totalRuns,runs,gold,highScore,Cmd.me,vsMode,VS===null,tutorialMode,exitLocked,trapRooms.length])`);
    const memBefore = mem();
    if (stop === 'start') { g.eval('startVersusLesson()'); wait(g, 60); }
    else { playAdv(g); if (stop !== 'adv') { if (stop === 'mino') { g.eval('tutorialContinue()'); wait(g, 200); } else playMino(g); } }
    assertEq(snapshot(storage), before, 'storage at ' + stop);
    assertEq(g.eval('JSON.stringify(achCounters)'), ach, 'no achievement counter moved at ' + stop);
    assert(!g.eval(`!!(Sock.ws||Sock.role||Net.role)`), 'no room was opened');
    if (stop !== 'end') g.eval('tutorialLeave()');
    assertEq(mem(), memBefore, 'memory after ' + stop);
    assertEq(g.eval(`document.getElementById('tutBar').style.display`), 'none');
    assertEq(g.eval(`(vsPingUi(),document.getElementById('pingBtn').style.display)`), 'none');
    assertEq(g.eval(`tutDone('versus')`), stop === 'end', 'only finishing ticks it');
    assert(!g.eval('vsSayOn()'));
  }
});

test('lesson 3: no clock runs out, nobody is lost, and the SKIP box holds the world', () => {
  const { g } = game(35);
  g.eval('startVersusLesson()'); wait(g, 60); g.eval('tutorialContinue()'); wait(g, 40);
  g.eval(`VS.t=VS_CLOCK_MS*3; 0`); wait(g, 3000);
  assert(g.eval('phase==="PLAY"&&!VS.over&&VS.history.length===0'), 'the round does not end');
  assert(g.eval('_tut3.ash.captive&&!_tut3.ash.lost&&_tut3.ash.capT<100'), 'the time ASH has been held does not run: he is never lost');
  g.eval('tutorialSkipTap()'); assert(g.eval('tutAskOpen()&&tutorialFrozen()'));
  const t0 = g.eval('VS.t'); wait(g, 300); assertEq(g.eval('VS.t'), t0, 'time stands still behind the box');
  g.eval(`tutorialAsk('go')`); wait(g, 100); assert(g.eval('VS.t') > t0);
  g.eval(`tutorialSkipTap(); tutorialAsk('skip')`);
  assertEq(st(g), 'none'); assertEq(g.eval('phase'), 'MENU'); assertEq(g.eval('gold'), 77); assert(!g.eval(`tutDone('versus')`));
});

test('lesson 3: the map is one piece, and the Minotaur fits everywhere he must go', () => {
  const { g } = game(36);
  g.eval('startVersusLesson()'); wait(g, 60);
  const M = g.eval('JSON.parse(JSON.stringify(TUT3_MAP))');
  for (const k of ['cell', 'key', 'exit', 'briar', 'corin']) assert(g.eval(`vsDistMap(${M.start[0]},${M.start[1]})[${M[k][0]}][${M[k][1]}]`) > 0, k + ' is reachable on foot');
  for (const k of M.cells) assert(g.eval(`vsDistMap(${M.start[0]},${M.start[1]})[${k[0]}][${k[1]}]`) > 0);
  for (const k of ['minoStart', 'lane']) assert(g.eval(`wk2x2(${M[k][0]},${M[k][1]})`), k);
  assert(g.eval(`(()=>{ for(let r=${M.lane[0]};r<=${M.corin[0]};r++) if(!wk2x2(r,${M.lane[1]})) return false; return true; })()`), 'the hall to CORIN is open to a charge');
  assert(M.corin[0] - M.lane[0] <= g.eval('RUN.CHARGE_TILES'), 'and short enough for one');
});

test('offers: lesson 3 at the first press of VERSUS or PLAY ONLINE, once, and not for one who has played a match', () => {
  const { g } = game(37);
  assert(g.eval(`tutOfferDue('versus')`));
  g.eval(`var _went=''; tutOfferShow('versus',()=>{ _went='lesson'; },()=>{ _went='versus'; }); 0`);
  assertEq(g.eval(`document.getElementById('tutOfferOv').style.display`), 'flex'); assert(g.eval('tutOfferOpen()'));
  assert(/FIRST TIME IN VERSUS/.test(g.eval(`document.getElementById('tutOfferH').textContent`)));
  g.eval(`tutOfferAnswer('no')`);
  assertEq(g.eval('_went'), 'versus', 'NOT NOW goes on to what he pressed'); assertEq(g.eval(`document.getElementById('tutOfferOv').style.display`), 'none');
  assert(!g.eval(`tutOfferDue('versus')`), 'never offered again'); assert(g.eval('tutorialsOn()'));
  g.eval(`tutorialsStartOver()`); assert(g.eval(`tutOfferDue('versus')`), 'START THE TUTORIALS OVER brings it back');
  g.eval(`tutOfferShow('versus',()=>{ _went='lesson'; },()=>{ _went='versus2'; }); tutOfferAnswer('off')`);
  assertEq(g.eval('_went'), 'versus2'); assert(!g.eval('tutorialsOn()')); assert(!g.eval(`tutOfferDue('versus')`));
  g.eval(`tutorialsStartOver()`);
  g.eval(`tutOfferShow('versus',()=>startVersusLesson(),()=>{ _went='x'; }); tutOfferAnswer('yes')`); wait(g, 60);
  assertEq(st(g), 'adv:intro', 'PLAY IT starts the lesson'); g.eval('tutorialLeave()');
  // a record of a finished match: not asked
  const b = game(38);
  b.storage.setItem('labyrinth_versus_record', JSON.stringify({ by: { p1: { bots: { m: 1, w: 1, l: 0, d: 0 } } } }));
  assert(b.g.eval('vsRecHas()')); assert(!b.g.eval(`tutOfferDue('versus')`));
  // and the buttons ask
  assert(/id==='btnVersus'\)\{ if\(tutOfferDue\('versus'\)\) tutOfferShow\('versus',\(\)=>startVersusLesson\(\),\(\)=>vsStart\(\)\); else vsStart\(\); return; \}/.test(HTML));
  assert(/id==='btnOnline'\)\{ if\(tutOfferDue\('versus'\)\) tutOfferShow\('versus',\(\)=>startVersusLesson\(\),\(\)=>onlineMenu\(\)\); else onlineMenu\(\); return; \}/.test(HTML));
});

test('offers: lesson 2 at the first visit to the real Merchant, and it ends back in front of him', () => {
  const { g, storage } = game(39);
  g.eval(`gold=500; openShop(); 0`);
  assert(g.eval('tutOfferOpen()'), 'asked on a fresh visit'); assert(/MERCHANT/.test(g.eval(`document.getElementById('tutOfferP').textContent`)));
  assertEq(g.eval(`document.getElementById('shopOv').style.display`), 'flex', 'the Merchant is there beneath it');
  const offer = g.eval('JSON.stringify(_offeredContracts)');
  g.eval(`tutOfferAnswer('yes')`);
  assert(g.eval('_tut2&&_tut2.back&&tutorialMode')); assertEq(g.eval('gold'), 300);
  const kids = id => g.eval(`document.getElementById('${id}').children`);
  kids('shopGrid').find(c => String(c.innerHTML).includes('IRON SKIN')).dispatch('click');
  kids('contractGrid')[0].dispatch('click'); g.eval('tut2Next()');
  const btn = (w, l) => w.children.find(c => String(c.textContent).startsWith(l));
  btn(kids('stashGrid')[0], 'SELL').dispatch('click'); btn(kids('stashGrid')[0], 'KEEP').dispatch('click'); kids('keptGrid')[0].children[0].dispatch('click');
  g.eval('tut2Next()'); kids('levelUpCards')[0].dispatch('click'); g.eval(`document.getElementById('levelUpGo').onclick({preventDefault(){},stopPropagation(){}})`);
  g.eval('closeShop()');
  assert(!g.eval('tutorialMode') && g.eval('_tut2===null')); assertEq(g.eval('phase'), 'SHOP', 'back at the real Merchant, not the title');
  assertEq(g.eval(`document.getElementById('shopOv').style.display`), 'flex'); assertEq(g.eval('gold'), 500);
  assertEq(g.eval(`document.getElementById('shopScoreVal').textContent`), 500);
  assertEq(g.eval('JSON.stringify(_offeredContracts)'), offer, 'with the contracts he was offered');
  assert(!g.eval('tutOfferOpen()'), 'and he is not asked again'); assert(g.eval(`tutDone('merchant')`));
  assert(g.eval(`_toasts.some(m=>/REAL MERCHANT/.test(m))`));
  kids('shopGrid').find(c => String(c.innerHTML).includes('FLEET FOOT')).dispatch('click');
  assert(g.eval('pendingPerks.startSpeed'), 'and the real one works');
  assertEq(JSON.parse(storage.getItem('labyrinth_profiles'))[0].gold, 400);
});

test('offers: lesson 2 skipped goes back to the Merchant too; NOT NOW just closes; 5 escapes or more are not asked', () => {
  const { g } = game(40);
  g.eval(`gold=500; openShop(); tutOfferAnswer('yes'); tutorialSkipTap(); tutorialAsk('skip'); 0`);
  assertEq(g.eval('phase'), 'SHOP'); assert(!g.eval('tutorialMode')); assertEq(g.eval('gold'), 500); assert(!g.eval(`tutDone('merchant')`));
  assertEq(g.eval(`document.getElementById('shopOv').style.display`), 'flex');
  g.eval(`openShop(); 0`); assert(!g.eval('tutOfferOpen()'), 'asked once only');
  const b = game(41); b.g.eval(`openShop(); tutOfferAnswer('no'); 0`);
  assertEq(b.g.eval('phase'), 'SHOP'); assert(!b.g.eval('tutorialMode')); assert(!b.g.eval('tutOfferOpen()'));
  const c = game(42, [Object.assign({}, REAL[0], { totalRuns: 5 })]); c.g.eval(`openShop(); 0`); assert(!c.g.eval('tutOfferOpen()'), 'a seasoned profile is left alone');
  const d = game(43); d.g.eval(`tutorialsSet(false); openShop(); 0`); assert(!d.g.eval('tutOfferOpen()'), 'tutorials off: no offer');
  const e = game(44); e.g.eval(`dailyMode=true; openShop(); 0`); assert(!e.g.eval('tutOfferOpen()'), 'not in the Daily');
  const f = game(45); f.g.eval(`openShop(true); 0`); assert(!f.g.eval('tutOfferOpen()'), 'not on a redraw');
});

test('the achievement: all three finished, never for a skip, and it is the 133rd', () => {
  const { g } = game(46);
  assertEq(g.eval('ACH_DEFS.length'), 133);
  assertEq(g.eval(`JSON.stringify(ACH_DEFS.filter(a=>a.type==='tutorialsAll').map(a=>[a.id,a.name,a.req,a.fam,achFam(a.fam).shape,playSteps(a)]))`), '[["tutorials_all","WELL TAUGHT",1,"schooled","feat",0]]');
  const has = () => g.eval(`(achCounters.tutorialsAll||0)`);
  g.eval(`tutMarkDone('basics'); tutMarkDone('merchant'); 0`); assertEq(has(), 0, 'two are not three');
  playAdv(g); g.eval('tutorialLeave()'); assertEq(has(), 0, 'a lesson left is not finished');
  playAdv(g); playMino(g); assertEq(has(), 1, 'the third one finished');
});

test('lessons: the list has all three ready, and the page has the offer box above everything', () => {
  const { g } = game(47);
  assertEq(g.eval(`JSON.stringify(TUT_LESSONS.map(l=>[l.id,l.ready]))`), '[["basics",true],["merchant",true],["versus",true]]');
  assert(g.eval(`tutorialMenuTap('btnTutL_versus')`)); wait(g, 60); assertEq(st(g), 'adv:intro');
  assert(!g.eval('startVersusLesson()') && !g.eval('startMerchantLesson()') && !g.eval('startTutorial()'), 'one lesson at a time');
  g.eval('tutorialLeave()');
  assert(/#tutOfferOv\{[^}]*z-index:1005/.test(HTML)); assert(/id="tutOfferYes"/.test(HTML) && /id="tutOfferNo"/.test(HTML) && /id="tutOfferOff"/.test(HTML));
  assert(/function vsSayOn\(\)\{ return vsBoardOn\(\)\|\|/.test(HTML));
  assert(/if\(VS\.lesson\) return; \/\/ lesson 3: no clock/.test(HTML));
});
