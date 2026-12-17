'use strict';
// quit_title.test.js: QUIT TO TITLE in the in-between windows (the merchant, the level up, the Hunter boon pick),
// and what makes "progress saved" true there (docs/HORNFALL_MASTER.md (FEATURES, Quit to title between rounds)).
const fs = require('fs');
const path = require('path');
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

const src = fs.readFileSync(path.join(__dirname, '..', 'labyrinth.html'), 'utf8');
const click = (g, id) => g.document.getElementById(id).dispatch('click');
const title = g => g.document.getElementById('ov').innerHTML;

test('quit: the merchant and the level up each have a QUIT TO TITLE button and a small saved note', () => {
  const shop = src.slice(src.indexOf('<div id="shopOv">'), src.indexOf('<div id="powerupBar">'));
  assert(shop.includes('id="shopQuit"') && shop.includes('QUIT TO TITLE'), 'merchant button');
  assert(/id="shopSaved"[^>]*>PROGRESS SAVED/.test(shop), 'merchant note');
  const lu = src.slice(src.indexOf('<div id="levelUpOv">'), src.indexOf('<div id="ov">'));
  assert(lu.includes('id="levelUpQuit"') && /PROGRESS SAVED/.test(lu), 'level up button and note');
});

test('quit: from the merchant it saves, shows the title and CONTINUE comes back with what was bought', () => {
  const g = createGame({ seed: 301 });
  g.eval('gold=900; syncProfileFromGame(); saveProfiles(); openShop();');
  g.eval(`buyPerk(SHOP_ITEMS.find(i=>i.id==='extraHP'))`);
  const goldAfter = g.eval('gold');
  assert(g.eval(`pendingPerks.extraHP`), 'bought');
  click(g, 'shopQuit');
  assertEq(g.eval('phase'), 'MENU');
  assertEq(g.document.getElementById('shopOv').style.display, 'none', 'the merchant is shut');
  assert(/btnStart/.test(title(g)), 'the title is up');
  assertEq(g.eval('getActiveProfile().atMerchant'), true, 'parked at the merchant');
  assertEq(g.eval('getActiveProfile().gold'), goldAfter, 'the spent gold is saved');
  assertEq(g.eval('JSON.stringify(pendingPerks)'), '{}', 'nothing left in memory to leak into another profile');
  g.eval('enterFromTitle()');
  assertEq(g.eval('phase'), 'SHOP', 'back at the merchant');
  assert(g.eval(`pendingPerks.extraHP===true`), 'the perk bought is still bought');
  assertEq(g.eval('gold'), goldAfter, 'and the gold has not changed');
  g.eval('closeShop()');
  assertEq(g.eval('getActiveProfile().atMerchant'), false, 'a run starts: no longer at the merchant');
  assertEq(g.eval('getActiveProfile().shopPending===undefined'), true, 'and the pending buys are cleared');
});

test('quit: the stash picks come back too, and a pick that no longer exists is dropped', () => {
  const g = createGame({ seed: 302 });
  g.eval(`getActiveProfile().stash=['bow','bow','bow']; gold=100; syncProfileFromGame(); saveProfiles(); openShop(); pendingLoadout=[0,2]; openShop(true);`);
  click(g, 'shopQuit');
  g.eval('enterFromTitle()');
  assertEq(g.eval('JSON.stringify(pendingLoadout)'), '[0,2]');
  click(g, 'shopQuit');
  g.eval(`getActiveProfile().stash=['bow']; enterFromTitle();`);
  assertEq(g.eval('JSON.stringify(pendingLoadout)'), '[0]', 'only the pick that still exists');
});

test('quit: from the level up it is kept, CONTINUE shows the level up before the merchant, and taking it clears the flag', () => {
  const g = createGame({ seed: 303 });
  g.eval('openLevelUp(()=>openShop())');
  assertEq(g.document.getElementById('levelUpOv').style.display, 'flex');
  click(g, 'levelUpQuit');
  assertEq(g.document.getElementById('levelUpOv').style.display, 'none');
  assertEq(g.eval('getActiveProfile().levelUpDue'), true);
  assertEq(g.eval('getActiveProfile().atMerchant'), true);
  g.eval('enterFromTitle()');
  assertEq(g.document.getElementById('levelUpOv').style.display, 'flex', 'the level up is back');
  g.eval(`levelUpSelected=PERM_PERKS.find(p=>getPermStack(p.id)<p.maxStacks).id`);
  g.document.getElementById('levelUpGo').onclick({ preventDefault() {}, stopPropagation() {} });
  assertEq(g.eval('getActiveProfile().levelUpDue===undefined'), true, 'taken: the flag is gone');
  assertEq(g.eval('phase'), 'SHOP', 'and the merchant follows');
});

test('quit: a new game wipes the pending buys and the level up flag', () => {
  const g = createGame({ seed: 304 });
  g.eval(`gold=500; syncProfileFromGame(); openShop(); buyPerk(SHOP_ITEMS.find(i=>i.id==='extraHP')); getActiveProfile().levelUpDue=true; clearProgress();`);
  assertEq(g.eval('getActiveProfile().shopPending===undefined && getActiveProfile().levelUpDue===undefined && getActiveProfile().atMerchant===false'), true);
});

test('quit: the Hunter boon pick has the button, it ends the hunt and shows the title', () => {
  const g = createGame({ seed: 305 });
  g.eval(`hunterClass='classic'; hunterDepth=1; hunterBoons=[]; openHunterBoon(()=>{ globalThis._picked=true; })`);
  const html = title(g);
  assert(html.includes('btnBoonQuit') && /SCORE SAVED TO THE CLASS BOARD/.test(html), 'button and note');
  click(g, 'btnBoonQuit');
  assertEq(g.eval('phase'), 'MENU');
  assert(/btnStart|btnHunter/.test(title(g)), 'the title is up');
  assert(!g.eval('globalThis._picked'), 'no boon was taken');
  assertEq(g.eval('hunterMode'), false);
});

test('quit: the Hunter caught screen also says the score is saved', () => {
  const caught = src.slice(src.indexOf('<h2>PREY CAUGHT</h2>'), src.indexOf('<h2>PREY ESCAPED</h2>'));
  assert(/savedNote">SCORE SAVED TO THE CLASS BOARD/.test(caught));
});

test('quit: nothing new that is written has an em or en dash', () => {
  const block = src.slice(src.indexOf('function shopPendingStore'), src.indexOf('function buildTitleScreen'));
  assert(!/[\u2013\u2014]/.test(block), 'helpers');
});
