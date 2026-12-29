'use strict';
// Lesson 2, BETWEEN RUNS (slice T3, 29 Dec 2026): the real Merchant and level up with a practice profile.
// The rule that matters most: nothing of it may reach the player's save.
const { createGame, makeStorage } = require('./env');
const { test, assert, assertEq } = require('./t');
const fs = require('fs'), path = require('path');
const HTML = fs.readFileSync(path.join(__dirname, '..', 'labyrinth.html'), 'utf8');

const REAL = [{ id: 'p1', playerName: 'ALEX', profileName: 'HERO', totalRuns: 5, tier: 2, score: 900, highScore: 900, gold: 77,
  stash: ['xbow', { t: 'knife', k: 1 }], permPerks: { swiftness: 1 }, perkV: 2 }];
function game(seed) {
  const storage = makeStorage();
  storage.setItem('labyrinth_profiles', JSON.stringify(REAL));
  storage.setItem('labyrinth_active_profile', 'p1');
  const g = createGame({ seed: seed || 11, storage });
  g.eval(`applyProfileToGame(); phase='MENU'; var _toasts=[]; showToast=function(m){ _toasts.push(String(m)); }; 0`);
  return { g, storage };
}
const kids = (g, id) => g.eval(`document.getElementById('${id}').children`);
const card = (g, name) => kids(g, 'shopGrid').find(c => String(c.innerHTML).includes(name));
const btn = (wrap, label) => wrap.children.find(c => String(c.textContent).startsWith(label));
const state = g => g.eval(`_tut2?_tut2.step+':'+_tut2.sub:'none'`);
const bar = g => g.eval(`document.getElementById('tut2Text').textContent`);
const has = (el, cls) => !!(el && el.classList && el.classList.contains(cls));
const EV = `{preventDefault(){},stopPropagation(){}}`;
const snapshot = s => JSON.stringify([s.getItem('labyrinth_profiles'), s.getItem('labyrinth_active_profile'), s.getItem('labyrinth_achievements'), s.getItem('labyrinth_run_p1')]);

// the whole lesson, by the buttons a player presses
function play(g, upTo) {
  assert(g.eval(`startMerchantLesson()`), 'it starts');
  if (upTo === 'start') return;
  card(g, 'IRON SKIN').dispatch('click');
  if (upTo === 'bought') return;
  kids(g, 'contractGrid')[0].dispatch('click');
  if (upTo === 'took') return;
  g.eval(`tut2Next()`);
  btn(kids(g, 'stashGrid')[0], 'SELL').dispatch('click');
  btn(kids(g, 'stashGrid')[0], 'KEEP').dispatch('click');
  kids(g, 'keptGrid')[0].children[0].dispatch('click');
  if (upTo === 'stash') return;
  g.eval(`tut2Next()`);
  if (upTo === 'levelopen') return;
  kids(g, 'levelUpCards')[0].dispatch('click');
  g.eval(`document.getElementById('levelUpGo').onclick(${EV})`);
  if (upTo === 'levelled') return;
  g.eval(`closeShop()`);
}

test('lesson 2: the whole lesson by its buttons, each step in turn', () => {
  const { g } = game(11);
  assert(g.eval(`startMerchantLesson()`));
  assertEq(state(g), '1:'); assertEq(g.eval('phase'), 'SHOP'); assert(g.eval('tutorialMode'));
  assertEq(g.eval('gold'), 300); assertEq(g.eval(`document.getElementById('shopScoreVal').textContent`), 300);
  assertEq(g.eval(`getActiveProfile().stash.length`), 3, 'a practice stash of three');
  assert(/BUY IRON SKIN/.test(bar(g)) && /300 PRACTICE GOLD/.test(bar(g)), bar(g));
  assertEq(g.eval(`document.getElementById('tut2Step').textContent`), 'BETWEEN RUNS 1/5');
  card(g, 'IRON SKIN').dispatch('click');
  assertEq(state(g), '2:'); assertEq(g.eval('gold'), 180); assert(g.eval('pendingPerks.extraHP'));
  assert(/TAKE ONE/.test(bar(g)));
  assertEq(kids(g, 'contractGrid').length, 2, 'two contracts, the same two every time');
  kids(g, 'contractGrid')[0].dispatch('click');
  assertEq(state(g), '2:read'); assert(/YOU TOOK SPRINTER/.test(bar(g)) && /TIMES 1.4/.test(bar(g)) && /PAYS NOTHING/.test(bar(g)), bar(g));
  assertEq(g.eval(`document.getElementById('tut2Next').style.display`), 'block');
  g.eval(`tut2Next()`);
  assertEq(state(g), '3:sell'); assert(/SELL ONE/.test(bar(g)));
  btn(kids(g, 'stashGrid')[0], 'SELL').dispatch('click');
  assertEq(state(g), '3:keep'); assertEq(g.eval('gold'), 180 + 30, 'the bow sold for 30'); assert(/KEEP ONE/.test(bar(g)));
  btn(kids(g, 'stashGrid')[0], 'KEEP').dispatch('click');
  assertEq(state(g), '3:bring'); assertEq(kids(g, 'keptGrid').length, 1); assert(/YOU MAY BRING 2/.test(bar(g)), bar(g));
  kids(g, 'keptGrid')[0].children[0].dispatch('click');
  assertEq(state(g), '4:'); assertEq(g.eval('pendingLoadout.length'), 1); assert(/EVERY 2 ESCAPES/.test(bar(g)), bar(g));
  g.eval(`tut2Next()`);
  assertEq(state(g), '4:pick'); assertEq(g.eval(`document.getElementById('levelUpOv').style.display`), 'flex');
  assert(kids(g, 'levelUpCards').length >= 5, 'every upgrade is on offer to the practice profile');
  const perk = g.eval(`PERM_PERKS[0].id`);
  kids(g, 'levelUpCards')[0].dispatch('click');
  g.eval(`document.getElementById('levelUpGo').onclick(${EV})`);
  assertEq(state(g), '5:'); assertEq(g.eval(`getPermStack('${perk}')`), 1, 'the practice upgrade is felt');
  assertEq(g.eval(`document.getElementById('levelUpOv').style.display`), 'none');
  assert(/ENTER HORNFALL/.test(bar(g)));
  g.eval(`closeShop()`);
  assertEq(state(g), 'none'); assert(!g.eval('tutorialMode')); assertEq(g.eval('phase'), 'MENU', 'no run was started');
  assertEq(g.eval(`document.getElementById('shopOv').style.display`), 'none');
  assertEq(g.eval(`document.getElementById('tut2Bar').style.display`), 'none');
  assert(/THAT IS THE MERCHANT/.test(g.eval(`document.getElementById('ov').innerHTML`)));
  assert(g.eval(`tutDone('merchant')`), 'ticked');
});

test('lesson 2: nothing reaches the save, at any point, and everything in memory comes back', () => {
  for (const stop of ['start', 'bought', 'took', 'stash', 'levelopen', 'levelled', 'end']) {
    const { g, storage } = game(12);
    g.eval(`pendingPerks={compass:true}; pendingLoadout=[0]; pendingContracts=['loud']; _offeredContracts=['loud','pacifist']; 0`);
    const before = snapshot(storage);
    const mem = () => g.eval(`JSON.stringify([profiles.map(p=>[p.id,p.gold,p.totalRuns,p.stash,p.permPerks.swiftness,p.shopPending||null,p.atMerchant||false,p.levelUpDue||false]),activeProfileId,score,tier,totalRuns,runs,gold,highScore,getPermStack('swiftness'),PERM_PERKS.map(p=>getPermStack(p.id)).reduce((a,b)=>a+b,0),pendingPerks,pendingLoadout,pendingContracts,_offeredContracts])`);
    const memBefore = mem();
    play(g, stop);
    assertEq(snapshot(storage), before, 'storage untouched at ' + stop);
    // closing the game here: a fresh start reads the player's own profile, whole
    const again = createGame({ seed: 13, storage });
    again.eval('applyProfileToGame()');
    assertEq(again.eval(`JSON.stringify([getActiveProfile().id,gold,totalRuns,tier,getActiveProfile().stash.length,getPermStack('swiftness')])`), '["p1",77,5,2,2,1]', 'a restart at ' + stop);
    if (stop !== 'end') g.eval(`tutorialLeave()`);
    assertEq(mem(), memBefore, 'memory as it was after ' + stop);
    assertEq(snapshot(storage), before, 'and storage still, after leaving at ' + stop);
    assert(!g.eval('tutorialMode') && g.eval('_tut2===null'));
    // and the save works again afterwards
    g.eval(`gold=78; syncProfileFromGame(); saveProfiles(); 0`);
    assertEq(JSON.parse(storage.getItem('labyrinth_profiles'))[0].gold, 78, 'saving is back');
    assertEq(JSON.parse(storage.getItem('labyrinth_profiles')).length, 1, 'no practice profile was ever written');
  }
});

test('lesson 2: only the thing with the ring can be pressed', () => {
  const { g } = game(14);
  g.eval(`startMerchantLesson()`);
  // step 1: IRON SKIN has the ring, everything else is dimmed and dead
  assert(has(card(g, 'IRON SKIN'), 'tut2Go') && !has(card(g, 'IRON SKIN'), 'tut2Dim'));
  assert(has(card(g, 'FLEET FOOT'), 'tut2Dim') && !has(card(g, 'FLEET FOOT'), 'tut2Go'));
  card(g, 'FLEET FOOT').dispatch('click');
  assertEq(g.eval('gold'), 300); assert(!g.eval('pendingPerks.startSpeed'));
  assert(/GOLD RING/.test(g.eval(`_toasts[_toasts.length-1]`)), 'and he is told why');
  kids(g, 'contractGrid')[0].dispatch('click'); assertEq(g.eval('pendingContracts.length'), 0);
  btn(kids(g, 'stashGrid')[0], 'SELL').dispatch('click'); assertEq(g.eval('getActiveProfile().stash.length'), 3);
  btn(kids(g, 'stashGrid')[0], 'KEEP').dispatch('click'); assertEq(kids(g, 'keptGrid').length, 0);
  kids(g, 'stashGrid')[0].children[0].dispatch('click'); assertEq(g.eval('pendingLoadout.length'), 0);
  g.eval(`closeShop()`); assertEq(state(g), '1:'); assertEq(g.eval('phase'), 'SHOP', 'ENTER HORNFALL does not start a run');
  g.eval(`shopSkipNow()`); assertEq(state(g), '1:'); assertEq(g.eval('phase'), 'SHOP', 'nor does SKIP SHOP');
  g.eval(`tut2Next()`); assertEq(state(g), '1:', 'NEXT is only for the reading stops');
  card(g, 'IRON SKIN').dispatch('click'); assertEq(state(g), '2:');
  // step 2: the contracts have it; once one is taken nothing has, until NEXT
  assert(has(kids(g, 'contractGrid')[1], 'tut2Go')); assert(has(card(g, 'FLEET FOOT'), 'tut2Dim'));
  kids(g, 'contractGrid')[1].dispatch('click'); assertEq(state(g), '2:read');
  assert(/BOMB DISPOSAL/.test(bar(g)) && /PAYS 60 GOLD/.test(bar(g)), bar(g));
  kids(g, 'contractGrid')[0].dispatch('click'); assertEq(g.eval('pendingContracts.length'), 1, 'no second one while he reads');
  assert(has(kids(g, 'contractGrid')[0], 'tut2Dim'));
  g.eval(`tut2Next()`);
  // step 3: SELL, then KEEP, then the weapon itself, each only in its turn
  const w = () => kids(g, 'stashGrid')[0];
  assert(has(btn(w(), 'SELL'), 'tut2Go') && has(btn(w(), 'KEEP'), 'tut2Dim') && has(w().children[0], 'tut2Dim'));
  btn(w(), 'KEEP').dispatch('click'); assertEq(state(g), '3:sell');
  btn(w(), 'SELL').dispatch('click'); assertEq(state(g), '3:keep');
  assert(has(btn(w(), 'KEEP'), 'tut2Go') && has(btn(w(), 'SELL'), 'tut2Dim'));
  btn(w(), 'SELL').dispatch('click'); assertEq(g.eval('getActiveProfile().stash.length'), 2, 'one sale only');
  btn(w(), 'KEEP').dispatch('click'); assertEq(state(g), '3:bring');
  assert(has(w().children[0], 'tut2Go'));
  w().children[0].dispatch('click'); assertEq(state(g), '4:');
  // step 4: nothing until NEXT, then the level up
  assert(has(w().children[0], 'tut2Dim')); assert(!has(g.eval(`document.getElementById('shopEnter')`), 'tut2Go'));
  g.eval(`closeShop()`); assertEq(state(g), '4:');
  g.eval(`tut2Next()`);
  assert(has(kids(g, 'levelUpCards')[2], 'tut2Go'));
  g.eval(`quitToTitleFromMerchant(true)`); // QUIT TO TITLE on the level up, were it ever reached: the lesson ends clean
  assertEq(state(g), 'none'); assert(!g.eval('tutorialMode'));
  assertEq(g.eval(`JSON.stringify([getActiveProfile().id,gold,getActiveProfile().atMerchant||false,getActiveProfile().levelUpDue||false])`), '["p1",77,false,false]');
});

test('lesson 2: ENTER HORNFALL has the ring only at the end', () => {
  const { g } = game(15);
  play(g, 'levelled');
  const e = g.eval(`document.getElementById('shopEnter')`);
  assert(has(e, 'tut2Go')); assert(has(card(g, 'FLEET FOOT'), 'tut2Dim'));
  card(g, 'FLEET FOOT').dispatch('click'); assert(!g.eval('pendingPerks.startSpeed'));
  g.eval(`closeShop()`);
  assert(!has(e, 'tut2Go') && !has(e, 'tut2Dim'), 'and the button is left clean for the real Merchant');
});

test('lesson 2: the SKIP box, its three answers', () => {
  const { g } = game(16);
  play(g, 'bought');
  g.eval(`tutorialSkipTap()`);
  assert(g.eval('tutAskOpen()')); assertEq(g.eval(`document.getElementById('tutAskOv').style.display`), 'flex');
  kids(g, 'contractGrid')[0].dispatch('click'); assertEq(g.eval('pendingContracts.length'), 0, 'nothing behind the box can be pressed');
  g.eval(`tutorialAsk('go')`); assert(!g.eval('tutAskOpen()')); assertEq(state(g), '2:');
  kids(g, 'contractGrid')[0].dispatch('click'); assertEq(state(g), '2:read');
  g.eval(`tutorialSkipTap(); tutorialAsk('skip')`);
  assertEq(state(g), 'none'); assertEq(g.eval('phase'), 'MENU'); assertEq(g.eval('gold'), 77);
  assert(!g.eval(`tutDone('merchant')`), 'skipped is not done'); assert(g.eval('tutorialsOn()'));
  play(g, 'start'); g.eval(`tutorialSkipTap(); tutorialAsk('off')`);
  assertEq(state(g), 'none'); assert(!g.eval('tutorialsOn()')); assertEq(g.eval('gold'), 77);
});

test('lesson 2: it is in the list, starts from it, and does not count for achievements', () => {
  const { g } = game(17);
  assertEq(g.eval(`JSON.stringify(TUT_LESSONS.map(l=>[l.id,l.ready]))`), '[["basics",true],["merchant",true],["versus",false]]');
  g.eval(`showTutorialMenu()`);
  assert(/BETWEEN RUNS/.test(g.eval(`document.getElementById('ov').innerHTML`)) && /ABOUT 2 MINUTES/.test(g.eval(`document.getElementById('ov').innerHTML`)));
  const ach = g.eval(`JSON.stringify(achCounters)`);
  assert(g.eval(`tutorialMenuTap('btnTutL_merchant')`)); assertEq(state(g), '1:');
  assert(!g.eval(`startMerchantLesson()`), 'not twice'); assert(!g.eval(`startTutorial()`), 'and lesson 1 cannot start inside it');
  g.eval(`tutorialLeave()`);
  play(g, 'end');
  assertEq(g.eval(`JSON.stringify(achCounters)`), ach, 'no counter moved');
  g.eval(`showTutorialMenu()`);
  assert(/DONE, PLAY IT AGAIN/.test(g.eval(`document.getElementById('ov').innerHTML`)));
  play(g, 'end'); assertEq(state(g), 'none', 'and it can be played again');
});

test('lesson 2: the real Merchant is not changed by it', () => {
  const { g, storage } = game(18);
  play(g, 'end');
  g.eval(`pendingPerks={}; pendingLoadout=[]; pendingContracts=[]; _offeredContracts=[]; gold=500; openShop(); 0`);
  assert(!has(card(g, 'IRON SKIN'), 'tut2Go') && !has(card(g, 'FLEET FOOT'), 'tut2Dim'), 'no ring, nothing dimmed');
  card(g, 'FLEET FOOT').dispatch('click'); assert(g.eval('pendingPerks.startSpeed'), 'anything can be bought');
  assertEq(JSON.parse(storage.getItem('labyrinth_profiles'))[0].gold, 400, 'and it is saved');
  assertEq(kids(g, 'stashGrid').length + kids(g, 'keptGrid').length, 2, 'his own stash');
});

test('lesson 2: the page hides the ways out that would save, and the bar sits above both screens', () => {
  assert(/html\.tut2 #shopSkip,html\.tut2 #shopQuit,html\.tut2 #shopSaved,html\.tut2 #replaySection/.test(HTML));
  assert(/html\.tut2 #levelUpQuit/.test(HTML));
  assert(/#tut2Bar\{[^}]*z-index:1002/.test(HTML) && /#levelUpOv\{[^}]*z-index:1000/.test(HTML) && /#shopOv\{[^}]*z-index:998/.test(HTML));
  assert(/html\.tut2 #tutAskOv\{z-index:1004;\}/.test(HTML), 'the SKIP box is above the bar');
  assert(/id="tut2Skip"/.test(HTML) && /id="tut2Next"/.test(HTML));
});
