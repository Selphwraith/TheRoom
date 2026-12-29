'use strict';
// STASH_ORDER_DESIGN (29 Dec 2026): what reaches the stash is shown in the pack and can be put in order; the Merchant
// numbers its slots, says when it is full, and sorts.
const { createGame, makeStorage } = require('./env');
const { test, assert, assertEq } = require('./t');
const give = (g, types) => g.eval(`for(const t of ${JSON.stringify(types)}) P.weapons.push({r:-1,c:-1,type:t,def:WEAPONS[t]}); 0`);
function run(seed, stashN) {
  const g = createGame({ seed, storage: makeStorage() });
  g.eval(`getActiveProfile().stash=new Array(${stashN}).fill('knife'); initGame(); phase='PLAY'; P.weapons=[]; P.hotbar=[null,null,null,null,null]; P.activeWeapon=null; var _toasts=[]; var _st0=showToast; showToast=function(m,d){ _toasts.push(String(m)); return _st0(m,d); }; 0`);
  return g;
}
const order = g => g.eval(`stashLine().order.map(w=>w.type).join()`);
const left = g => g.eval(`stashLine().left.map(w=>w.type).join()`);
const kids = (g, id) => g.eval(`document.getElementById('${id}').children`);
const has = (el, c) => !!(el && el.classList && el.classList.contains(c));

test('order: untouched, the line is the kept and then the most valuable, and the pack shows it', () => {
  const g = run(71, 8); give(g, ['club', 'knife', 'stunbow', 'bow']);
  assertEq(order(g), 'stunbow,bow,knife,club'); assertEq(left(g), 'knife,club', 'room for two');
  g.eval(`toggleBackpack(true); 0`);
  assertEq(kids(g, 'bpStash')[0].textContent, 'STASH 8 OF 10. ROOM FOR 2 OF YOUR 4');
  assert(/RED IS LEFT BEHIND/.test(kids(g, 'bpStash')[1].textContent) && /BEST FIRST/.test(kids(g, 'bpStash')[1].textContent));
  const rows = kids(g, 'bpStash').filter(e => /bpRow/.test(e.className));
  assertEq(rows.length, 4);
  assertEq(rows.map(r => r.children[0].textContent + ':' + r.children[2].textContent).join(), '1:,2:,3:LEFT BEHIND,4:LEFT BEHIND');
  assert(!has(rows[1], 'leftB') && /leftB/.test(rows[2].className));
  // the tiles in the pack carry the same number, and red on the two that will not fit
  const tiles = kids(g, 'bpGrid');
  const tag = el => { const b = el.children.find(c => c.className === 'wrank'); return (b ? b.textContent : '?') + (has(el, 'leftB') ? 'R' : ''); };
  assertEq(tiles.map(tag).join(), '4R,3R,1,2', 'in the order he picked them up: club, knife, stun bow, bow');
  assert(!kids(g, 'bpStash').some(e => e.id === 'bpBest'), 'no BEST FIRST until he has changed something');
});

test('order: ▲ and ▼ make the line his own, a later pickup joins at the back, BEST FIRST puts the rule back', () => {
  const g = run(72, 8); give(g, ['club', 'knife', 'stunbow', 'bow']);
  g.eval(`toggleBackpack(true); 0`);
  const rows = () => kids(g, 'bpStash').filter(e => /bpRow/.test(e.className));
  const up = n => rows()[n].children.find(c => c.className === 'bpUp').dispatch('click');
  const down = n => rows()[n].children.find(c => c.className === 'bpDown').dispatch('click');
  assert(rows()[0].children.find(c => c.className === 'bpUp').disabled, 'the first cannot go up');
  assert(rows()[3].children.find(c => c.className === 'bpDown').disabled, 'nor the last down');
  up(3); assertEq(order(g), 'stunbow,bow,club,knife');
  up(2); assertEq(order(g), 'stunbow,club,bow,knife'); assertEq(left(g), 'bow,knife', 'his club now comes out, the bow does not');
  down(0); assertEq(order(g), 'club,stunbow,bow,knife');
  assert(g.eval(`stashOrderMine(P.weapons)`)); assert(/YOUR ORDER/.test(kids(g, 'bpStash')[1].textContent));
  give(g, ['stunxbow']); assertEq(order(g), 'club,stunbow,bow,knife,stunxbow', 'a new one joins at the back, however dear');
  g.eval(`renderBackpack(); 0`); const best = kids(g, 'bpStash').find(e => e.id === 'bpBest'); assert(best, 'BEST FIRST is offered');
  best.dispatch('click');
  assertEq(order(g), 'stunxbow,stunbow,bow,knife,club'); assert(!g.eval(`stashOrderMine(P.weapons)`));
});

test('order: the kept stay ahead of the rest, and can be ordered among themselves', () => {
  const g = run(73, 9); give(g, ['stunxbow', 'club', 'knife']);
  g.eval(`P.weapons[1]._kept=true; P.weapons[2]._kept=true; 0`);
  assertEq(order(g), 'knife,club,stunxbow'); assertEq(left(g), 'club,stunxbow');
  assert(!g.eval(`stashMove(P.weapons[0],-1)`), 'the stun crossbow cannot pass a kept one'); assert(g.eval(`_toasts.some(m=>/KEPT WEAPONS GO IN FIRST/.test(m))`));
  assertEq(order(g), 'knife,club,stunxbow');
  assert(g.eval(`stashMove(P.weapons[1],-1)`)); assertEq(order(g), 'club,knife,stunxbow', 'the club ahead of the knife');
});

test('order: the escape banks in his order and leaves what he put last', () => {
  const g = run(74, 8); give(g, ['club', 'knife', 'stunbow', 'bow']);
  g.eval(`stashMove(P.weapons[0],-1); stashMove(P.weapons[0],-1); stashMove(P.weapons[0],-1); 0`);
  assertEq(order(g), 'club,stunbow,bow,knife');
  g.eval(`showOverlay('win','x')`);
  assertEq(g.eval(`getActiveProfile().stash.slice(8).map(stashType).join()`), 'club,stunbow');
  assert(/STASH FULL \(10\): 2 LEFT BEHIND/.test(g.document.getElementById('ov').innerHTML));
});

test('order: the bar on the map is red on what will be left, and a pickup that does not fit is said', () => {
  const g = run(75, 9); give(g, ['bow']);
  g.eval(`P.hotbar[0]=P.weapons[0]; updateHUD(); 0`);
  assert(!has(kids(g, 'weaponHUD')[0], 'leftB'), 'one weapon, one place: it fits');
  // he walks onto a knife: the cheaper of the two is the one that will be left
  g.eval(`(()=>{ for(const [dr,dc] of [[0,1],[0,-1],[1,0],[-1,0]]){ const r=P.r+dr,c=P.c+dc; if(grid[r]&&grid[r][c]===FLOOR){ items.push({r,c,type:'knife',def:WEAPONS.knife}); globalThis._kr=r; globalThis._kc=c; return; } } throw new Error('no floor'); })(); 0`);
  for (let i = 0; i < 200 && g.eval('P.weapons.length') < 2; i++) { const [dx, dy] = g.eval(`[tx(_kc)-P.rx, ty(_kr)-P.ry]`); g.setKeys({ a: dx < -2, d: dx > 2, w: dy < -2, s: dy > 2 }); g.tick(16); } g.releaseKeys();
  assertEq(g.eval('P.weapons.length'), 2, 'picked up');
  assert(g.eval(`_toasts.some(m=>/STASH FULL: THE KNIFE WILL BE LEFT BEHIND. OPEN YOUR PACK TO CHOOSE/.test(m))`), g.eval('JSON.stringify(_toasts.slice(-3))'));
  g.eval(`updateHUD(); 0`);
  const bar = kids(g, 'weaponHUD'); const idx = g.eval(`P.hotbar.findIndex(w=>w&&w.type==='knife')`);
  assert(idx >= 0 && has(bar[idx], 'leftB'), 'the knife is red on the bar'); assert(!has(bar[0], 'leftB'));
  g.eval(`stashMove(P.weapons.find(w=>w.type==='knife'),-1); updateHUD(); 0`);
  assert(has(kids(g, 'weaponHUD')[0], 'leftB') && !has(kids(g, 'weaponHUD')[idx], 'leftB'), 'moved up: now the bow is');
});

test('order: his order is in the run save, and modes with no stash show none of it', () => {
  const storage = makeStorage(); const g = createGame({ seed: 76, storage });
  g.eval(`getActiveProfile().stash=new Array(9).fill('knife'); initGame(); phase='PLAY'; P.weapons=[]; 0`); give(g, ['bow', 'club', 'mine']);
  g.eval(`stashMove(P.weapons[1],-1); saveRunState(true); 0`);
  const h = createGame({ seed: 77, storage }); h.eval('restoreRun()');
  assertEq(h.eval(`stashLine().order.map(w=>w.type).join()`), g.eval(`stashLine().order.map(w=>w.type).join()`)); assert(h.eval(`stashOrderMine(P.weapons)`));
  for (const m of ['dailyMode', 'ironmanMode', 'endlessMode', 'tutorialMode', 'hunterMode', 'vsMode']) {
    g.eval(`${m}=true; 0`); assert(!g.eval('stashOn()'), m); assert(!g.eval(`stashWillLeave(P.weapons[2])`)); g.eval(`${m}=false; 0`);
  }
  g.eval(`dailyMode=true; toggleBackpack(true); 0`); assertEq(g.eval(`document.getElementById('bpStash').style.display`), 'none');
  g.eval(`dailyMode=false; P.weapons=[]; renderBackpack(); 0`); assertEq(g.eval(`document.getElementById('bpStash').style.display`), 'none', 'and none with nothing carried');
});

const shop = (g, stash) => g.eval(`(function(){ const p=getActiveProfile(); p.stash=${JSON.stringify(stash)}; pendingLoadout=[]; openShop(); })()`);
test('merchant: slot numbers, the count, and the warning when it is full', () => {
  const g = createGame({ seed: 78, storage: makeStorage() });
  shop(g, ['knife', 'bow', 'club']);
  assertEq(g.eval(`document.getElementById('stashHead').textContent`), '🎒 YOUR STASH 3 OF 10');
  assertEq(g.eval(`document.getElementById('stashFull').style.display`), 'none');
  assertEq(kids(g, 'stashGrid').map(w => (String(w.children[0].innerHTML).match(/class="wrank">(\d+)</) || [])[1]).join(), '1,2,3');
  shop(g, new Array(10).fill('knife'));
  assertEq(g.eval(`document.getElementById('stashHead').textContent`), '🎒 YOUR STASH 10 OF 10');
  assert(/FULL\. WHAT YOU CARRY OUT NEXT IS LEFT BEHIND/.test(g.eval(`document.getElementById('stashFull').textContent`))); assertEq(g.eval(`document.getElementById('stashFull').style.display`), 'block');
  shop(g, ['knife']); assertEq(g.eval(`document.getElementById('stashSortRow').style.display`), 'none', 'nothing to sort with one');
});

test('merchant: SORT puts the stash in order for good, and what he picked to bring stays picked', () => {
  const storage = makeStorage(); const g = createGame({ seed: 79, storage });
  shop(g, ['knife', { t: 'stunbow', sl: 2 }, 'club', 'bow', { t: 'knife', k: 1 }, 'mine']);
  g.eval(`pendingLoadout=[3,0]; openShop(true); 0`); // the bow, then the first knife
  assert(g.eval(`stashSort('value')`));
  assertEq(g.eval(`getActiveProfile().stash.map(stashType).join()`), 'stunbow,mine,bow,knife,knife,club');
  assertEq(g.eval(`JSON.stringify(getActiveProfile().stash[0])`), '{"t":"stunbow","sl":2}', 'its shots come with it');
  assertEq(g.eval(`pendingLoadout.map(i=>stashType(getActiveProfile().stash[i])).join()`), 'bow,knife', 'the same two, in the order he picked them');
  assertEq(g.eval(`stashKept(getActiveProfile().stash[3])+','+stashKept(getActiveProfile().stash[4])`), 'false,true', 'equal ones keep their order, and KEPT stays on its knife');
  assertEq(JSON.parse(storage.getItem('labyrinth_profiles'))[0].stash.length, 6, 'saved');
  assertEq(JSON.parse(storage.getItem('labyrinth_profiles'))[0].stash.map(e => typeof e === 'string' ? e : e.t).join(), 'stunbow,mine,bow,knife,knife,club');
  assert(g.eval(`stashSort('kind')`));
  assertEq(g.eval(`getActiveProfile().stash.map(stashType).join()`), 'knife,knife,club,bow,stunbow,mine', 'like with like, as the game lists them');
  assertEq(g.eval(`pendingLoadout.map(i=>stashType(getActiveProfile().stash[i])).join()`), 'bow,knife');
  g.eval(`document.getElementById('stashSortValue').dispatch('click'); 0`);
  assertEq(g.eval(`stashType(getActiveProfile().stash[0])`), 'stunbow', 'the button does the same');
});

test('merchant: lesson 2 hides SORT and it does nothing there', () => {
  const g = createGame({ seed: 80, storage: makeStorage() });
  g.eval(`phase='MENU'; startMerchantLesson(); 0`);
  const before = g.eval(`JSON.stringify(getActiveProfile().stash)`);
  assert(!g.eval(`stashSort('value')`)); assertEq(g.eval(`JSON.stringify(getActiveProfile().stash)`), before);
  g.eval(`tutorialLeave(); 0`);
  const HTML = require('fs').readFileSync(require('path').join(__dirname, '..', 'labyrinth.html'), 'utf8');
  assert(/html\.tut2 #stashSortRow,html\.tut2 #stashFull,/.test(HTML));
});
