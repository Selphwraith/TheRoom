'use strict';
// tutorial.test.js: the tutorial is an isolated mode on a hand-built map. Played here with
// the real movement, pickup, fire and defuse code, from the first room to the exit.
const { createGame, makeStorage } = require('./env');
const { test, assert, assertEq } = require('./t');

// walk to a tile with the real movement physics
function walkTo(g, r, c, budget = 4000) {
  for (let f = 0; f < budget; f++) {
    const [pr, pc] = g.eval('[P.r,P.c]');
    if (pr === r && pc === c) { g.releaseKeys(); return true; }
    const path = g.eval(`JSON.parse(JSON.stringify(astar(P.r,P.c,${r},${c})||[]))`);
    const next = path.find(([a, b]) => a !== pr || b !== pc);
    if (!next) break;
    for (let i = 0; i < 90; i++) {
      const [qr, qc] = g.eval('[P.r,P.c]');
      if (qr === next[0] && qc === next[1]) break;
      const [dx, dy] = g.eval(`[tx(${next[1]})-P.rx, ty(${next[0]})-P.ry]`);
      g.setKeys({ a: dx < -2, d: dx > 2, w: dy < -2, s: dy > 2 });
      g.tick(16);
      if (g.eval('phase') !== 'PLAY') { g.releaseKeys(); return false; }
    }
  }
  g.releaseKeys();
  return g.eval(`P.r===${r}&&P.c===${c}`);
}
const settle = (g, n = 3) => { for (let i = 0; i < n; i++) g.tick(16); };
const text = g => g.eval(`document.getElementById('tutText').textContent`);
const room = g => g.eval('_tut.room');
function begin(seed, storage) {
  const g = createGame({ seed, storage });
  g.eval('score=700;gold=55;totalRuns=4;tier=2;highScore=900;');
  g.eval('startTutorial()');
  return g;
}

test('tutorial: starts on its own small map, empty handed, with nothing hunting, and marks itself seen', () => {
  const storage = makeStorage();
  const g0 = createGame({ seed: 800, storage });
  assertEq(g0.eval('tutorialSeen()'), false, 'a fresh device has not seen it');
  g0.eval('startTutorial()');
  const g = g0;
  assertEq(g.eval('tutorialMode'), true);
  assertEq(g.eval('tutorialSeen()'), true);
  assertEq(g.eval('[P.r,P.c]').join(), g.eval('TUT_MAP.start').join());
  assertEq(g.eval('enemies.length+items.length+traps.length+P.weapons.length'), 0);
  assertEq(g.eval('tier'), 1);
  const floor = g.eval('floorTiles().length');
  assert(floor > 100 && floor < 500, 'a small map: ' + floor + ' floor tiles');
  assert(/RING/.test(text(g)), text(g));
  assertEq(g.eval(`document.getElementById('tutStep').textContent`), 'TUTORIAL 1/5');
});

test('tutorial: every lesson can be done with the real controls, start to exit, and nothing is scored', () => {
  const g = begin(801);
  const M = g.eval('JSON.parse(JSON.stringify(TUT_MAP))');
  // 1 walk to the ring: the first gate opens and the bow appears
  assert(walkTo(g, M.marker[0], M.marker[1]), 'reached the ring'); settle(g);
  assertEq(room(g), 2); assertEq(g.eval(`grid[${M.gates.g1[0]}][${M.gates.g1[1]}]===FLOOR`), true);
  // 2 pick the bow up (it is equipped), face the target, shoot it
  settle(g, 30);
  assert(/WALK OVER THE BOW/.test(text(g)) && !/MISSED/.test(text(g)), 'before he has the bow the lesson does not say missed: ' + text(g));
  assert(walkTo(g, M.bow[0], M.bow[1])); settle(g);
  assertEq(g.eval('P.activeWeapon&&P.activeWeapon.type'), 'bow', 'the first weapon is equipped');
  assert(/SHOOT/.test(text(g)), text(g));
  assertEq(g.eval('P.dir'), 'right', 'he walked east, so he faces the target');
  g.eval('playerFire()');
  for (let i = 0; i < 120 && room(g) === 2; i++) g.tick(16);
  assertEq(room(g), 3, 'the target was hit');
  // 3 pick up the mine, set it, then defuse the practice mine in the passage
  assert(walkTo(g, M.mine[0], M.mine[1])); settle(g);
  assertEq(g.eval('P.activeWeapon&&P.activeWeapon.type'), 'mine');
  assert(walkTo(g, M.mine[0], M.mine[1] + 2)); g.eval('playerFire()'); settle(g);
  assert(g.eval(`traps.some(t=>t.owner==='player')`), 'his mine is down');
  assert(/DEFUSE/.test(text(g)) && /RED MINE/.test(text(g)), text(g));
  assert(walkTo(g, M.enemyMine[0], M.enemyMine[1] - 1), 'beside the practice mine'); settle(g);
  g.eval('tryStartDefuse()'); g.setKeys({ e: true });
  for (let i = 0; i < 400 && g.eval(`traps.some(t=>t.owner==='enemy')`); i++) g.tick(16);
  g.releaseKeys(); settle(g);
  assertEq(g.eval(`traps.some(t=>t.owner==='enemy')`), false, 'defused');
  assertEq(room(g), 4);
  // 4 the key opens the last door
  assert(walkTo(g, M.key[0], M.key[1])); settle(g);
  assertEq(g.eval('P.hasExitKey'), true); assertEq(room(g), 5);
  assertEq(g.eval(`grid[${M.gates.g4[0]}][${M.gates.g4[1]}]===FLOOR`), true);
  // 5 through the door: it shuts behind him, one Classic appears far off and unaware
  walkTo(g, M.r5In[0], M.r5In[1], 300); settle(g); // (the world freezes as he steps through)
  assertEq(room(g), 6);
  assertEq(g.eval('enemies.length'), 1); assertEq(g.eval('enemies[0].variant'), 'classic');
  assert(g.eval('md(enemies[0].r,enemies[0].c,P.r,P.c)') > 12, 'out of its notice range');
  assertEq(g.eval('enemies[0].scentR'), -1);
  assertEq(g.eval(`grid[${M.gates.g4[0]}][${M.gates.g4[1]}]===WALL`), true, 'the door shut behind him');
  assert(/NOT NOTICED/.test(text(g)), text(g));
  // the world stops while he reads it: neither he nor the Minotaur moves until he continues
  assertEq(g.eval('tutorialFrozen()'), true, 'frozen for the first Minotaur lesson');
  const before = g.eval('[P.rx,P.ry,enemies[0].rx,enemies[0].ry]').join();
  g.setKeys({ d: true }); for (let i = 0; i < 120; i++) g.tick(16); g.releaseKeys();
  assertEq(g.eval('[P.rx,P.ry,enemies[0].rx,enemies[0].ry]').join(), before, 'nothing moved');
  g.eval('tutorialContinue()');
  assertEq(g.eval('tutorialFrozen()'), false);
  // and once more when it gets his scent, then never again
  g.eval('enemies[0].scentR=P.r;enemies[0].scentC=P.c'); settle(g, 2);
  assert(/KNOWS WHERE YOU ARE/.test(text(g)), text(g));
  assertEq(g.eval('tutorialFrozen()'), true, 'frozen for the scent lesson');
  g.eval('tutorialContinue()'); settle(g, 5);
  assertEq(g.eval('tutorialFrozen()'), false, 'each lesson stops the game once');
  assert(g.eval(`items.some(i=>i.type==='bow')&&items.some(i=>i.type==='mine')`), 'a bow and a mine are laid out');
  // stun it, then leave
  g.eval(`stunEnemy(enemies[0],60000,'TEST')`); settle(g);
  assert(/STUNNED/.test(text(g)), text(g));
  assert(walkTo(g, M.exit[0], M.exit[1], 6000) || g.eval('phase') === 'MENU', 'reached the exit');
  assertEq(g.eval('tutorialMode'), false);
  assertEq(g.eval('phase'), 'MENU');
  const card = g.eval(`document.getElementById('ov').innerHTML`);
  for (const n of ['SCOUT', 'BRUISER', 'TACTICIAN', 'BLIND ONE']) assert(card.includes(n), 'the end card names the ' + n);
  assertEq(g.eval('[score,gold,totalRuns,tier,highScore]').join(), '700,55,4,2,900', 'progression is exactly as it was');
  assertEq(g.eval('hasRunSave()'), false, 'and there is nothing to resume');
});

test('tutorial: a missed shot gives the bow back; stepping on the practice mine costs nothing', () => {
  const g = begin(802);
  const M = g.eval('JSON.parse(JSON.stringify(TUT_MAP))');
  walkTo(g, M.marker[0], M.marker[1]); settle(g);
  walkTo(g, M.bow[0], M.bow[1]); settle(g);
  g.eval(`P.dir='left'; playerFire()`);
  for (let i = 0; i < 200; i++) g.tick(16);
  assertEq(room(g), 2, 'a miss does not pass the lesson');
  assert(g.eval(`items.some(i=>i.type==='bow')`), 'the bow is back on the floor');
  assert(/MISSED/.test(text(g)), text(g));
  // jump ahead to the mine lesson and walk onto the practice mine
  const g2 = begin(803);
  g2.eval(`_tut.room=3;_tut.placed=true;_tutOpen('g1');_tutOpen('g2');traps.push({r:TUT_MAP.enemyMine[0],c:TUT_MAP.enemyMine[1],owner:'enemy',def:WEAPONS.mine,hidden:false});`);
  g2.eval(`_tutPutPlayer(${M.enemyMine[0]},${M.enemyMine[1] - 1})`);
  g2.setKeys({ d: true });
  for (let i = 0; i < 200 && g2.eval('_tut.caught') === 0; i++) g2.tick(16);
  g2.releaseKeys(); settle(g2, 10);
  assertEq(g2.eval('phase'), 'PLAY', 'he is not dead');
  assertEq(g2.eval('P.alive'), true);
  assertEq(g2.eval('_tut.caught'), 1);
  assert(g2.eval(`traps.some(t=>t.owner==='enemy')`), 'the practice mine is back');
});

test('tutorial: caught by the Minotaur, he restarts the last room and the Minotaur forgets him', () => {
  const g = begin(804);
  g.eval(`_tut.room=5;_tutOpen('g1');_tutOpen('g2');_tutOpen('g4');P.hasExitKey=true;_tutPutPlayer(TUT_MAP.r5In[0],TUT_MAP.r5In[1]);`);
  settle(g);
  assertEq(room(g), 6);
  let caught = false;
  for (let i = 0; i < 6000 && !caught; i++) { g.tick(16); g.eval('tutorialContinue()'); caught = g.eval('_tut.caught') > 0; }
  assert(caught, 'standing still, he is found and caught');
  assertEq(g.eval('phase'), 'PLAY'); assertEq(g.eval('P.alive'), true);
  assertEq(g.eval('[P.r,P.c]').join(), g.eval('TUT_MAP.r5In').join(), 'back at the door');
  assertEq(g.eval('[enemies[0].r,enemies[0].c,enemies[0].scentR]').join(), g.eval('TUT_MAP.mino').join() + ',-1', 'the Minotaur is back at its corner, unaware');
});

test('tutorial: skipping takes two taps and restores everything; achievements and saves stay untouched', () => {
  const g = begin(805);
  g.eval('tutorialSkipTap()');
  assertEq(g.eval('tutorialMode'), true, 'one tap only arms it');
  g.eval(`achProgress('stun_classic',5); saveRunState(true)`);
  assertEq(g.eval(`achCounters.stun_classic||0`), 0, 'practice does not count toward achievements');
  assertEq(g.eval('hasRunSave()'), false, 'the tutorial cannot be suspended');
  g.eval('tutorialSkipTap()');
  assertEq(g.eval('tutorialMode'), false);
  assertEq(g.eval('phase'), 'MENU');
  assertEq(g.eval('[score,gold,totalRuns,tier,highScore]').join(), '700,55,4,2,900');
  assertEq(g.eval(`document.getElementById('tutBar').style.display`), 'none');
});

test('tutorial: the first start on a device shows the headphones card and the offer, once', () => {
  const storage = makeStorage();
  const g = createGame({ seed: 806, storage });
  g.eval('showTutorialOffer()');
  const html = g.eval(`document.getElementById('ov').innerHTML`);
  assert(/HEADPHONES/.test(html) && /btnTutYes/.test(html) && /btnTutNo/.test(html), 'card has headphones and both buttons');
  assert(/tutorialBtnHTML\(\)\+dailyBtnHTML/.test(g.eval('buildTitleScreen.toString()')), 'the title screen always carries a tutorial button');
  const src = g.eval('wireOvButtons.toString()');
  assert(/if\(!tutorialSeen\(\)\)\{ showTutorialOffer\(\); return; \}/.test(src), 'the start button asks first');
  g.eval('tutorialMarkSeen()');
  const g2 = createGame({ seed: 807, storage });
  assertEq(g2.eval('tutorialSeen()'), true, 'remembered on this device');
});
