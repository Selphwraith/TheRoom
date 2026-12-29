'use strict';
// tutorial.test.js: lesson 1, THE BASICS, is an isolated mode on a hand-built map. Played here with the real movement,
// pickup, fire, hide and defuse code, from the first room to the exit, by the blades and by the long way round.
// The list of lessons, the ON/OFF switch and the SKIP box are here too. (docs/HORNFALL_MASTER.md (TUTORIAL_LESSONS_DESIGN))
const { createGame, makeStorage } = require('./env');
const { test, assert, assertEq } = require('./t');

// walk (or run) to a tile with the real movement physics; avoid: tiles the way must not use
function walkTo(g, r, c, opt = {}) {
  const budget = opt.budget || 4000, avoid = opt.avoid ? `new Set(${JSON.stringify(opt.avoid)}.map(q=>q[0]*COLS+q[1]))` : 'null';
  for (let f = 0; f < budget; f++) {
    const [pr, pc] = g.eval('[P.r,P.c]');
    if (pr === r && pc === c) { g.releaseKeys(); return true; }
    const path = g.eval(`JSON.parse(JSON.stringify(astar(P.r,P.c,${r},${c},${avoid})||[]))`);
    const next = path.find(([a, b]) => a !== pr || b !== pc);
    if (!next) break;
    for (let i = 0; i < 90; i++) {
      const [qr, qc] = g.eval('[P.r,P.c]');
      if (qr === next[0] && qc === next[1]) break;
      const [dx, dy] = g.eval(`[tx(${next[1]})-P.rx, ty(${next[0]})-P.ry]`);
      g.setKeys({ a: dx < -2, d: dx > 2, w: dy < -2, s: dy > 2, shift: !!opt.run });
      g.tick(16);
      if (g.eval('phase') !== 'PLAY') { g.releaseKeys(); return false; }
      if (opt.stopIf && g.eval(opt.stopIf)) { g.releaseKeys(); return false; }
    }
  }
  g.releaseKeys();
  return g.eval(`P.r===${r}&&P.c===${c}`);
}
// (a frame is drawn too: on 28 Dec 2026 the pickup room held a power-up of a kind that does not exist, which no test saw
// because none drew, and on a phone every frame from there on broke)
const settle = (g, n = 3) => { for (let i = 0; i < n; i++) g.tick(16); g.eval('camX=Math.max(0,P.rx-200);camY=Math.max(0,P.ry-200); drawAll(); 0'); };
const text = g => g.eval(`document.getElementById('tutText').textContent`);
const room = g => g.eval('_tut.room');
const go = g => { g.eval('tutorialContinue()'); settle(g, 2); };
function begin(seed, storage) {
  const g = createGame({ seed, storage: storage || makeStorage() });
  g.eval('score=700;gold=55;totalRuns=4;tier=2;highScore=900;');
  g.eval('startTutorial()');
  return g;
}
const MAP = g => g.eval('JSON.parse(JSON.stringify(TUT_MAP))');
// steps 1 to 4 with the real controls: he ends in the landing with the last gate open (room 5)
function toTheGate(g) {
  const M = MAP(g);
  assert(walkTo(g, M.marker[0], M.marker[1]), 'reached the first ring'); settle(g);
  assert(walkTo(g, M.run[0], M.run[1], { run: true }), 'ran to the second'); settle(g);
  assert(walkTo(g, M.bow[0], M.bow[1])); settle(g);
  g.eval('playerFire()'); for (let i = 0; i < 120 && room(g) === 2; i++) g.tick(16);
  for (const k of ['gold', 'power', 'bow2', 'club']) { assert(walkTo(g, M[k][0], M[k][1]), 'picked up ' + k); settle(g); }
  g.eval(`cmd('weapon',{i:P.hotbar.indexOf(P.weapons.find(w=>w!==P.activeWeapon))})`); settle(g);
  assert(walkTo(g, M.mine[0], M.mine[1])); settle(g);
  g.eval('playerFire()'); settle(g);
  g.eval(`cmd('interact')`); g.setKeys({ e: true });
  for (let i = 0; i < 400 && !g.eval('_tut.hid'); i++) g.tick(16);
  g.releaseKeys(); settle(g);
  assert(walkTo(g, M.enemyMine[0], M.enemyMine[1] + 1), 'beside the practice mine'); settle(g);
  g.eval('tryStartDefuse()'); g.setKeys({ e: true });
  for (let i = 0; i < 400 && g.eval(`traps.some(t=>t.owner==='enemy')`); i++) g.tick(16);
  g.releaseKeys(); settle(g);
  return M;
}
// from the gate to the moment the Minotaur is in and both stops (the door, LISTEN) are read: room 6
function toTheLoop(g, M) {
  assert(walkTo(g, M.arenaIn[0], M.arenaIn[1]), 'into the hall'); settle(g);
  walkTo(g, M.exit[0] + 1, M.exit[1], { budget: 600 }); settle(g); // (the world stops as he reaches the door)
  go(g); go(g);
}
// cross the Hallway of Blades from where he stands to the tile past its far door, a blade at a time
function crossBlades(g, M, east) {
  const B = M.blades, cols = [];
  if (east) for (let c = B[1]; c <= B[3] + 2; c += 2) cols.push(c); else for (let c = B[3]; c >= B[1] - 2; c -= 2) cols.push(c);
  for (const c of cols) {
    const k = (east ? c - 1 : c + 1) - B[1]; // the blade he is about to pass
    for (let i = 0; i < 600; i++) {
      const ok = g.eval(`(function(){ const st=trapRooms[0].st, b=st.blades.find(x=>x.k===${k}); return !b||(bladePhase(st,b.t).ph==='open'&&b.t<st.open-1500); })()`);
      if (ok) break; g.tick(16);
    }
    assert(walkTo(g, B[0], c, { budget: 200 }), 'stepped to column ' + c + ' (caught ' + g.eval('_tut.caught') + ')');
  }
}

test('tutorial: starts on its own small map, empty handed, with nothing hunting, and marks itself seen', () => {
  const storage = makeStorage();
  const g = createGame({ seed: 800, storage });
  assertEq(g.eval('tutorialSeen()'), false, 'a fresh device has not seen it');
  g.eval('startTutorial()');
  assertEq(g.eval('tutorialMode'), true);
  assertEq(g.eval('tutorialSeen()'), true);
  assertEq(g.eval('[P.r,P.c]').join(), g.eval('TUT_MAP.start').join());
  assertEq(g.eval('enemies.length+items.length+traps.length+P.weapons.length'), 0);
  assertEq(g.eval('tier'), 1);
  const floor = g.eval('floorTiles().length');
  assert(floor > 300 && floor < 700, 'a small map: ' + floor + ' floor tiles');
  assert(/RING/.test(text(g)), text(g));
  assertEq(g.eval(`document.getElementById('tutStep').textContent`), 'THE BASICS 1/7');
  assertEq(g.eval('trapRooms.length+":"+trapRooms[0].kind+":"+trapRooms[0].st.blades.length'), '1:blades:4', 'the hallway of blades is the real one, set by hand');
  assertEq(g.eval('exitLocked'), true); assertEq(g.eval(`items.some(i=>i.type==='exitkey')`), false, 'the key is not laid until he has met the door');
});

test('tutorial: every step can be done with the real controls, by the blades and back the long way, and nothing is scored', () => {
  const g = begin(801);
  const M = MAP(g);
  // 1 walk to the ring, then run to the next: a walk does not pass
  assert(walkTo(g, M.marker[0], M.marker[1]), 'reached the ring'); settle(g);
  assert(/RUN/.test(text(g)), text(g)); assertEq(room(g), 1);
  assert(walkTo(g, M.run[0], M.run[1]), 'walked to the second ring'); settle(g);
  assertEq(room(g), 1, 'walking there is not enough'); assert(/THAT WAS A WALK/.test(text(g)), text(g));
  assert(walkTo(g, M.marker[0], M.marker[1])); assert(walkTo(g, M.run[0], M.run[1], { run: true })); settle(g);
  assertEq(room(g), 2); assertEq(g.eval(`grid[${M.gates.g1[0]}][${M.gates.g1[1]}]===FLOOR`), true);
  // 2 pick the bow up (it is equipped), face the target, shoot it
  settle(g, 30);
  assert(/WALK OVER THE BOW/.test(text(g)) && !/MISSED/.test(text(g)), 'before he has the bow the lesson does not say missed: ' + text(g));
  assert(walkTo(g, M.bow[0], M.bow[1])); settle(g);
  assertEq(g.eval('P.activeWeapon&&P.activeWeapon.type'), 'bow', 'the first weapon is equipped');
  assert(/DOTTED LINE/.test(text(g)), text(g));
  assertEq(g.eval('P.dir'), 'right', 'he walked east, so he faces the target');
  g.eval('playerFire()');
  for (let i = 0; i < 120 && room(g) === 2; i++) g.tick(16);
  assertEq(room(g), 3, 'the target was hit');
  // 3 gold, a power-up, two weapons, and a change of weapon
  for (const k of ['gold', 'power', 'bow2']) { assert(walkTo(g, M[k][0], M[k][1])); settle(g); if (k === 'power') assert(g.eval('activePowerups.some(a=>a.type==="speed")'), 'the power-up is HASTE and it works'); }
  assertEq(room(g), 3); assert(/PICK UP EVERYTHING/.test(text(g)), text(g));
  assert(walkTo(g, M.club[0], M.club[1])); settle(g);
  assertEq(g.eval('gold'), 25, 'the gold was picked up'); assertEq(g.eval('powerupItems.length'), 0);
  assert(/ONE WEAPON AT A TIME/.test(text(g)), text(g)); assertEq(room(g), 3, 'he has not changed weapon yet');
  assertEq(g.eval('P.activeWeapon.type'), 'bow');
  g.eval(`cmd('weapon',{i:P.hotbar.findIndex(w=>w&&w.type==='club')})`); settle(g);
  assertEq(room(g), 4, 'changing weapon opens the next gate');
  // 4 set a mine, hide it, then defuse the practice mine in the passage
  assert(walkTo(g, M.mine[0], M.mine[1])); settle(g);
  assertEq(g.eval('P.activeWeapon&&P.activeWeapon.type'), 'mine', 'the mine is put in his hand');
  g.eval('playerFire()'); settle(g);
  assert(g.eval(`traps.some(t=>t.owner==='player')`), 'his mine is down');
  assert(/HIDE IT/.test(text(g)), text(g)); assertEq(g.eval('_tut.hid'), false);
  g.eval(`cmd('interact')`); g.setKeys({ e: true });
  for (let i = 0; i < 400 && !g.eval('_tut.hid'); i++) g.tick(16);
  g.releaseKeys(); settle(g);
  assertEq(g.eval(`traps.find(t=>t.owner==='player').hidden`), true, 'hidden');
  assert(/DEFUSE/.test(text(g)) && /NOT YOURS/.test(text(g)), text(g));
  assert(walkTo(g, M.enemyMine[0], M.enemyMine[1] + 1), 'beside the practice mine'); settle(g);
  g.eval('tryStartDefuse()'); g.setKeys({ e: true });
  for (let i = 0; i < 400 && g.eval(`traps.some(t=>t.owner==='enemy')`); i++) g.tick(16);
  g.releaseKeys(); settle(g);
  assertEq(g.eval(`traps.some(t=>t.owner==='enemy')`), false, 'defused');
  assertEq(room(g), 5); assertEq(g.eval(`grid[${M.gates.g4[0]}][${M.gates.g4[1]}]===FLOOR`), true);
  // 5 into the hall: the gate shuts, nothing hunts yet, and the door is met first
  assert(walkTo(g, M.arenaIn[0], M.arenaIn[1])); settle(g);
  assertEq(g.eval(`grid[${M.gates.g4[0]}][${M.gates.g4[1]}]===WALL`), true, 'the gate shut behind him');
  assertEq(g.eval('enemies.length'), 0); assertEq(g.eval(`items.some(i=>i.type==='exitkey')`), false);
  walkTo(g, M.exit[0] + 1, M.exit[1], { budget: 600 }); settle(g);
  assert(/SEALED/.test(text(g)), text(g));
  assertEq(g.eval('tutorialFrozen()'), true, 'the world stops while he reads the door');
  assertEq(g.eval('enemies.length'), 0, 'and the Minotaur is not in until he has');
  go(g);
  // 6 the Minotaur walks in far off: LISTEN, then the two ways
  assert(/LISTEN/.test(text(g)) && /BELOW YOU AND TO YOUR RIGHT/.test(text(g)), text(g));
  assertEq(g.eval('tutorialFrozen()'), true);
  assertEq(g.eval('enemies.length'), 1); assertEq(g.eval('enemies[0].variant'), 'classic');
  assert(g.eval('md(enemies[0].r,enemies[0].c,P.r,P.c)') > 12, 'out of its notice range');
  assertEq(g.eval('enemies[0].scentR'), -1);
  assert(g.eval(`items.some(i=>i.type==='exitkey'&&i.r===${M.key[0]}&&i.c===${M.key[1]})`), 'the key is laid now');
  assert(g.eval(`items.some(i=>i.type==='bow')&&items.some(i=>i.type==='mine')`), 'a bow and a mine are laid out');
  const before = g.eval('[P.rx,P.ry,enemies[0].rx,enemies[0].ry]').join();
  g.setKeys({ d: true }); for (let i = 0; i < 120; i++) g.tick(16); g.releaseKeys();
  assertEq(g.eval('[P.rx,P.ry,enemies[0].rx,enemies[0].ry]').join(), before, 'nothing moved');
  go(g);
  assertEq(g.eval('tutorialFrozen()'), false);
  assert(/SHORT WAY/.test(text(g)) && /LONG WAY/.test(text(g)), text(g));
  // once more when it gets his scent, then never again
  g.eval('enemies[0].scentR=P.r;enemies[0].scentC=P.c'); settle(g, 2);
  assert(/HAS YOUR SCENT/.test(text(g)), text(g));
  assertEq(g.eval('tutorialFrozen()'), true, 'frozen for the scent lesson'); go(g); settle(g, 5);
  assertEq(g.eval('tutorialFrozen()'), false, 'each lesson stops the game once');
  // stun it (so the test can take its time), then the blades: a stop at their door, and across on the beat
  g.eval(`stunEnemy(enemies[0],600000,'TEST')`); settle(g);
  assert(/STUNNED/.test(text(g)), text(g));
  assert(walkTo(g, M.bladeDoors[0][0], M.bladeDoors[0][1], { stopIf: 'tutorialFrozen()' }) || g.eval('tutorialFrozen()'));
  assert(/HALLWAY OF BLADES/.test(text(g)), text(g)); go(g);
  crossBlades(g, M, true);
  assertEq(g.eval('_tut.caught'), 0, 'crossed without a scratch');
  assert(walkTo(g, M.key[0], M.key[1])); settle(g);
  assertEq(g.eval('P.hasExitKey'), true); assertEq(room(g), 7);
  // 7 back to the door by the long way round, and out
  const bl = []; for (let r = M.blades[0]; r <= M.blades[2]; r++) for (let c = M.blades[1]; c <= M.blades[3]; c++) bl.push([r, c]);
  assert(walkTo(g, M.exit[0], M.exit[1], { avoid: bl, budget: 8000 }) || g.eval('phase') === 'MENU', 'reached the exit');
  assertEq(g.eval('tutorialMode'), false);
  assertEq(g.eval('phase'), 'MENU');
  const card = g.eval(`document.getElementById('ov').innerHTML`);
  for (const n of ['SCOUT', 'BRUISER', 'TACTICIAN', 'BLIND ONE']) assert(card.includes(n), 'the end card names the ' + n);
  assertEq(g.eval('[score,gold,totalRuns,tier,highScore]').join(), '700,55,4,2,900', 'progression is exactly as it was');
  assertEq(g.eval('hasRunSave()'), false, 'and there is nothing to resume');
  assertEq(g.eval(`tutDone('basics')`), true, 'the lesson is ticked');
  assertEq(g.eval('trapRooms.length'), 0, 'the hallway does not outlive the lesson');
});

test('tutorial: the key can be fetched the long way and brought back through the blades', () => {
  const g = begin(811);
  const M = toTheGate(g); assertEq(room(g), 5); toTheLoop(g, M); assertEq(room(g), 6);
  g.eval(`stunEnemy(enemies[0],600000,'TEST')`);
  const bl = []; for (let r = M.blades[0]; r <= M.blades[2]; r++) for (let c = M.blades[1]; c <= M.blades[3]; c++) bl.push([r, c]);
  assert(walkTo(g, M.key[0], M.key[1], { avoid: bl, budget: 8000 }), 'round the outside to the key'); settle(g);
  assertEq(g.eval('P.hasExitKey'), true); assertEq(g.eval('_tut.held.blades'), undefined, 'he never came to the blades');
  assert(walkTo(g, M.bladeDoors[2][0], M.bladeDoors[2][1], { stopIf: 'tutorialFrozen()' }) || g.eval('tutorialFrozen()')); go(g);
  crossBlades(g, M, false);
  assertEq(g.eval('_tut.caught'), 0);
  assert(walkTo(g, M.exit[0], M.exit[1], { budget: 3000 }) || g.eval('phase') === 'MENU');
  assertEq(g.eval('phase'), 'MENU');
});

test('tutorial: the last part is a loop: two ways to the key for him, and for the Minotaur', () => {
  const g = begin(812);
  const M = MAP(g);
  g.eval(`_tutCarve(TUT_MAP.gates.g4,WALL)`);
  const reach = (from, to, blocked, body) => g.eval(`(function(){ const bl=new Set(${JSON.stringify(blocked)}.map(q=>q[0]*COLS+q[1])), ok=(r,c)=>!bl.has(r*COLS+c)&&(${body ? '(wk2x2(r,c)&&!bl.has((r-1)*COLS+c)&&!bl.has(r*COLS+c-1)&&!bl.has((r-1)*COLS+c-1))' : 'wk(r,c)'});
    const seen=new Set([${from[0]}*COLS+${from[1]}]), q=[[${from[0]},${from[1]}]];
    while(q.length){ const [r,c]=q.shift(); if(r===${to[0]}&&c===${to[1]}) return true; for(const [dr,dc] of [[1,0],[-1,0],[0,1],[0,-1]]){ const nr=r+dr,nc=c+dc,k=nr*COLS+nc; if(!seen.has(k)&&ok(nr,nc)){ seen.add(k); q.push([nr,nc]); } } }
    return false; })()`);
  const rect = q => { const o = []; for (let r = q[0]; r <= q[2]; r++) for (let c = q[1]; c <= q[3]; c++) o.push([r, c]); return o; };
  const blades = rect(M.blades), longWay = rect(M.rooms[11]);
  assert(reach(M.arenaIn, M.key, blades, false), 'with the blades shut off, the long way reaches the key');
  assert(reach(M.arenaIn, M.key, longWay, false), 'with the long way shut off, the blades reach it');
  assert(!reach(M.arenaIn, M.key, blades.concat(longWay), false), 'and there is no third way');
  assert(reach(M.arenaIn, M.exit, [], false), 'the door is beside where he comes in');
  assert(reach(M.mino, [M.arenaIn[0] + 1, M.arenaIn[1] + 1], blades, true), 'the Minotaur fits the long way');
  assert(reach(M.mino, [M.arenaIn[0] + 1, M.arenaIn[1] + 1], rect(M.rooms[10]), true), 'and the hallway of blades');
  assert(!reach(M.mino, M.start, [], true), 'and it cannot leave the loop');
});

test('tutorial: a blade costs nothing and the key is kept; caught, the Minotaur forgets him', () => {
  const g = begin(813);
  const M = MAP(g);
  g.eval(`_tut.room=7;_tut.inArena=true;_tut.held.blades=true;_tut.held.noticed=true;_tut.held.listen=true;P.hasExitKey=true;_tutSpawnMino();_tutPutPlayer(TUT_MAP.blades[0],TUT_MAP.blades[1]+1);`);
  g.eval('window.__say=[]; var _st=showToast; showToast=function(m,d){ window.__say.push(String(m)); return _st(m,d); };');
  for (let i = 0; i < 400 && g.eval('_tut.caught') === 0; i++) g.tick(16);
  assertEq(g.eval('_tut.caught'), 1, 'the blade over that tile swung');
  assertEq(g.eval('phase'), 'PLAY'); assertEq(g.eval('P.alive'), true);
  assertEq(g.eval('[P.r,P.c]').join(), M.arenaIn.join(), 'back in the hall');
  assertEq(g.eval('P.hasExitKey'), true, 'the key is kept');
  assert(g.eval('window.__say.some(m=>/A BLADE/.test(m))'), 'and he is told what it was');
  // standing still, he is found and caught: back in the hall, the Minotaur at its place with no scent, the key still his
  for (let i = 0; i < 100; i++) g.tick(16);
  let caught = false;
  for (let i = 0; i < 9000 && !caught; i++) { g.tick(16); g.eval('tutorialContinue()'); caught = g.eval('_tut.caught') > 1; }
  assert(caught, 'standing still, he is found and caught');
  assertEq(g.eval('phase'), 'PLAY'); assertEq(g.eval('P.alive'), true);
  assertEq(g.eval('[P.r,P.c]').join(), M.arenaIn.join());
  assertEq(g.eval('[enemies[0].r,enemies[0].c,enemies[0].scentR]').join(), M.mino.join() + ',-1', 'the Minotaur is back at its place, unaware');
  assertEq(g.eval('P.hasExitKey'), true);
});

test('tutorial: a missed shot gives the bow back; stepping on the practice mine costs nothing', () => {
  const g = begin(802);
  const M = MAP(g);
  walkTo(g, M.marker[0], M.marker[1]); settle(g);
  walkTo(g, M.run[0], M.run[1], { run: true }); settle(g);
  walkTo(g, M.bow[0], M.bow[1]); settle(g);
  g.eval(`P.dir='left'; playerFire()`);
  for (let i = 0; i < 200; i++) g.tick(16);
  assertEq(room(g), 2, 'a miss does not pass the lesson');
  assert(g.eval(`items.some(i=>i.type==='bow')`), 'the bow is back on the floor');
  assert(/MISSED/.test(text(g)), text(g));
  // jump ahead to the mine lesson and walk onto the practice mine
  const g2 = begin(803);
  g2.eval(`_tut.room=4;_tut.placed=true;_tut.hid=true;for(const k of ['g1','g2','g3']) _tutOpen(k);traps.push({r:TUT_MAP.enemyMine[0],c:TUT_MAP.enemyMine[1],owner:'enemy',def:WEAPONS.mine,hidden:false});`);
  g2.eval(`_tutPutPlayer(${M.enemyMine[0]},${M.enemyMine[1] + 1})`);
  g2.setKeys({ a: true });
  for (let i = 0; i < 200 && g2.eval('_tut.caught') === 0; i++) g2.tick(16);
  g2.releaseKeys(); settle(g2, 10);
  assertEq(g2.eval('phase'), 'PLAY', 'he is not dead');
  assertEq(g2.eval('P.alive'), true);
  assertEq(g2.eval('_tut.caught'), 1);
  assert(g2.eval(`traps.some(t=>t.owner==='enemy')`), 'the practice mine is back');
});

test('tutorial: weapons used up before he changed weapon come back; a mine that is gone is set again', () => {
  const g = begin(814);
  g.eval(`_tut.room=3;for(const k of ['g1','g2']) _tutOpen(k);_tutItem('bow',TUT_MAP.bow2);_tutItem('club',TUT_MAP.club);_tutPutPlayer(TUT_MAP.gold[0],TUT_MAP.gold[1]+1);`);
  const M = MAP(g);
  assert(walkTo(g, M.bow2[0], M.bow2[1])); assert(walkTo(g, M.club[0], M.club[1])); settle(g);
  assert(/ONE WEAPON AT A TIME/.test(text(g)), text(g));
  g.eval(`P.dir='left'; playerFire()`); for (let i = 0; i < 200; i++) g.tick(16);
  assertEq(room(g), 3, 'shooting the bow away is not changing weapon');
  assert(g.eval(`items.some(i=>i.type==='bow')`), 'the bow is laid out again');
});

test('tutorial: SKIP opens a box and the world waits: keep going, skip the lesson, or turn tutorials off', () => {
  const storage = makeStorage();
  const g = begin(805, storage);
  g.eval('tutorialSkipTap()');
  assertEq(g.eval('tutorialMode'), true, 'a tap only asks');
  assertEq(g.eval(`document.getElementById('tutAskOv').style.display`), 'flex');
  assertEq(g.eval('tutorialFrozen()'), true);
  const at = g.eval('[P.rx,P.ry]').join(); g.setKeys({ d: true }); for (let i = 0; i < 60; i++) g.tick(16); g.releaseKeys();
  assertEq(g.eval('[P.rx,P.ry]').join(), at, 'nothing moves while he chooses');
  g.eval('tutorialContinue()'); assertEq(g.eval('tutorialFrozen()'), true, 'the continue key does not close the box');
  g.eval(`tutorialAsk('go')`);
  assertEq(g.eval('tutorialFrozen()'), false); assertEq(g.eval(`document.getElementById('tutAskOv').style.display`), 'none'); assertEq(g.eval('tutorialMode'), true);
  g.eval(`achProgress('stun_classic',5); saveRunState(true)`);
  assertEq(g.eval(`achCounters.stun_classic||0`), 0, 'practice does not count toward achievements');
  assertEq(g.eval('hasRunSave()'), false, 'the tutorial cannot be suspended');
  g.eval(`tutorialSkipTap(); tutorialAsk('skip')`);
  assertEq(g.eval('tutorialMode'), false);
  assertEq(g.eval('phase'), 'MENU');
  assertEq(g.eval('[score,gold,totalRuns,tier,highScore]').join(), '700,55,4,2,900');
  assertEq(g.eval(`document.getElementById('tutBar').style.display`), 'none');
  assertEq(g.eval('tutorialsOn()'), true, 'skipping a lesson does not turn them off');
  assertEq(g.eval(`tutDone('basics')`), false, 'and a skipped lesson is not a finished one');
  // the third answer
  g.eval(`startTutorial(); tutorialSkipTap(); tutorialAsk('off')`);
  assertEq(g.eval('tutorialMode'), false); assertEq(g.eval('tutorialsOn()'), false);
  const g2 = createGame({ seed: 815, storage });
  assertEq(g2.eval('tutorialsOn()'), false, 'kept on this device');
});

test('tutorial: the offer has three answers, and OFF means no offer; the switch is in Settings and in the pause box', () => {
  const storage = makeStorage();
  const g = createGame({ seed: 806, storage });
  g.eval('showTutorialOffer()');
  const html = g.eval(`document.getElementById('ov').innerHTML`);
  assert(/HEADPHONES/.test(html) && /btnTutYes/.test(html) && /btnTutNo/.test(html) && /btnTutOff/.test(html), 'card has headphones and three buttons');
  assert(/tutorialBtnHTML\(\)\+dailyBtnHTML/.test(g.eval('buildTitleScreen.toString()')), 'the title screen always carries a tutorials button');
  const src = g.eval('wireOvButtons.toString()');
  assert(/if\(tutorialsOn\(\)&&!tutorialSeen\(\)\)\{ showTutorialOffer\(\); return; \}/.test(src), 'the start button asks first, unless tutorials are off');
  assert(/id==='btnTutOff'\)\{tutorialsSet\(false\);/.test(src), 'the third answer turns them off');
  g.eval('tutorialMarkSeen()');
  const g2 = createGame({ seed: 807, storage });
  assertEq(g2.eval('tutorialSeen()'), true, 'remembered on this device');
  // the switch
  assertEq(g2.eval('tutorialsOn()'), true);
  g2.eval('openSettings(function(){})');
  assertEq(g2.eval(`document.getElementById('setTutorials').textContent`), 'TUTORIALS: ON');
  g2.eval('tutorialsSet(false)');
  assertEq(g2.eval(`document.getElementById('setTutorials').textContent`), 'TUTORIALS: OFF');
  assertEq(JSON.parse(storage.getItem('labyrinth_settings')).tutorials, false);
  // START THE TUTORIALS OVER: on again, offered again, and what was finished stays finished
  g2.eval(`tutMarkDone('basics'); tutorialsStartOver()`);
  assertEq(g2.eval('tutorialsOn()+":"+tutorialSeen()+":"+tutDone("basics")'), 'true:false:true');
  // in a lesson the pause box has the switch, and says what quitting keeps
  g2.eval('startTutorial(); togglePause(true)');
  assertEq(g2.eval(`document.getElementById('pbTutorials').style.display`), '');
  assert(/NOTHING IS KEPT/.test(g2.eval(`document.getElementById('pauseNote').textContent`)));
  g2.eval('togglePause(false); tutorialLeave(); initGame(); togglePause(true)');
  assertEq(g2.eval(`document.getElementById('pbTutorials').style.display`), 'none', 'not in a real run');
});

test('tutorial: the list shows the three lessons, ticks what is done, and starts each (all three are built since 29 Dec 2026)', () => {
  const g = createGame({ seed: 808, storage: makeStorage() });
  g.eval('showTutorialMenu()');
  let html = g.eval(`document.getElementById('ov').innerHTML`);
  for (const n of ['THE BASICS', 'BETWEEN RUNS', 'VERSUS', 'ABOUT 5 MINUTES', 'ABOUT 2 MINUTES', 'ABOUT 4 MINUTES', 'OFFERS AND TIPS: ON']) assert(html.includes(n), n);
  assert(!html.includes('✅') && !html.includes('COMING SOON'));
  assertEq(g.eval(`tutorialMenuTap('btnTutL_versus')`), true); assertEq(g.eval('tutorialMode&&vsMode&&!!_tut3'), true, 'lesson 3 starts'); g.eval('tutorialLeave()'); assertEq(g.eval('tutorialMode||vsMode'), false);
  g.eval(`tutorialMenuTap('btnTutSwitch')`); assertEq(g.eval('tutorialsOn()'), false);
  assert(g.eval(`document.getElementById('ov').innerHTML`).includes('OFFERS AND TIPS: OFF'));
  g.eval(`tutMarkDone('basics'); showTutorialMenu()`);
  html = g.eval(`document.getElementById('ov').innerHTML`); assert(html.includes('✅ THE BASICS') && html.includes('PLAY IT AGAIN'));
  g.eval(`tutorialMenuTap('btnTutL_basics')`); assertEq(g.eval('tutorialMode'), true, 'with tutorials off the list still starts a lesson');
  assert(/id==='btnTutorial'\)\{showTutorialMenu\(\);return;\}/.test(g.eval('wireOvButtons.toString()')), 'the title button opens the list');
});

test('the exit key shines like the sealed door, in every mode', () => {
  const g = createGame({ seed: 809, storage: makeStorage() });
  g.eval('initGame()');
  g.eval(`items=[{r:P.r,c:P.c+1,type:'exitkey',def:EXIT_KEY_DEF},{r:P.r,c:P.c+2,type:'bow',def:WEAPONS.bow}]; var __n=0, _kg=drawKeyGlow; drawKeyGlow=function(x,y){ __n++; return _kg(x,y); }; drawItems();`);
  assertEq(g.eval('__n'), 1, 'the key, and only the key');
  assert(/rgba\(240,190,60/.test(g.eval('_kg.toString()')) && /rgba\(240,190,60/.test(g.eval('drawExit.toString()')), 'the same gold as the sealed door');
  assert(/Date\.now\(\)\/380/.test(g.eval('_kg.toString()')) && /Date\.now\(\)\/380/.test(g.eval('drawExit.toString()')), 'beating in time with it');
});
