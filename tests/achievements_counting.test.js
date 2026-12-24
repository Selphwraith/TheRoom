'use strict';
// achievements_counting.test.js: slice A2 of ACHIEVEMENTS_REWORK_DESIGN. The new counting in a run
// (weapons used, mines and bells set, the Slayer, powerups, gold, contracts) and the feats of skill.
const { createGame, makeStorage } = require('./env');
const { test, assert, assertEq } = require('./t');

function run(seed, storage) {
  const g = createGame({ seed, storage });
  g.eval(`initGame(); phase='PLAY'; achCounters={}; achUnlocked={};`);
  return g;
}
const n = (g, k) => g.eval(`achCounters['${k}']||0`);
// an enemy of this kind far from him, the only one in the maze
const lone = (g, kind) => g.eval(`(function(){ enemies.forEach(e=>{e.alive=false;}); const t=floorTiles2x2(); const c=t[t.length-1]; const E=makeEnemy(c[0],c[1],'${kind}'); enemies.push(E); globalThis.E0=E; })()`);

test('a stun counts for the weapon that landed it; a bot\'s stun and a stun bow do not', () => {
  const g = run(700); lone(g, 'classic');
  g.eval(`stunEnemy(E0,1000,'T',undefined,'knife')`);
  assertEq(n(g, 'use_knife'), 1); assertEq(n(g, 'stun_classic'), 1);
  g.eval(`stunEnemy(E0,1000,'T',{bot:true},'knife'); stunEnemy(E0,1000,'T',undefined,'stunbow'); stunEnemy(E0,1000,'T')`);
  assertEq(n(g, 'use_knife'), 1); assertEq(n(g, 'use_stunbow'), 0); assertEq(n(g, 'stun_classic'), 3);
  g.eval(`achCounters.use_knife=24; stunEnemy(E0,1000,'T',undefined,'knife')`);
  assert(g.eval(`!!achUnlocked.mastery_knife`), 'BLADE DANCER at 25');
});

test('a real swing and a real shot carry their weapon', () => {
  const g = run(701);
  g.eval(`(function(){ enemies.forEach(e=>{e.alive=false;}); const E=makeEnemy(P.r,P.c,'scout'); enemies.push(E);
    const k={r:-1,c:-1,type:'club',def:WEAPONS.club}; P.weapons.push(k); hotbarAssign(k); P.activeWeapon=k; advFire(); })()`);
  assertEq(n(g, 'use_club'), 1); assertEq(n(g, 'stun_scout'), 1);
  const h = run(702);
  h.eval(`(function(){ enemies.forEach(e=>{e.alive=false;}); const E=makeEnemy(P.r,P.c,'classic'); enemies.push(E);
    projectiles.push({x:P.rx,y:P.ry,ox:P.rx,oy:P.ry,angle:0,speed:0.01,owner:'player',def:WEAPONS.xbow,rangeMult:1}); })()`);
  for (let i = 0; i < 5; i++) h.tick(16);
  assertEq(n(h, 'use_xbow'), 1);
});

test('mines and noisemakers set are counted, and make MASTER OF ARMS with the five stuns', () => {
  const g = run(703);
  g.eval(`function give(t){ const k={r:-1,c:-1,type:t,def:WEAPONS[t]}; P.weapons.push(k); hotbarAssign(k); P.activeWeapon=k; }
    give('mine'); advFire(); give('noisemaker'); advFire();`);
  assertEq(n(g, 'use_mine'), 1); assertEq(n(g, 'use_noisemaker'), 1);
  assertEq(g.eval(`achValue('armsSet')`), 2);
  lone(g, 'classic');
  for (const w of ['knife', 'club', 'torch', 'bow']) g.eval(`stunEnemy(E0,10,'T',undefined,'${w}')`);
  assertEq(g.eval(`!!achUnlocked.arms_master`), false, 'six of seven');
  g.eval(`stunEnemy(E0,10,'T',undefined,'xbow')`);
  assert(g.eval(`!!achUnlocked.arms_master`), 'MASTER OF ARMS');
  g.eval(`achCounters.use_mine=9; give('mine'); advFire();`);
  assert(g.eval(`!!achUnlocked.sapper_10`), 'SAPPER I');
});

test('the Slayer: the third mark is a kill, counted by kind; another seat\'s kill is not mine', () => {
  const g = run(704); lone(g, 'bruiser');
  g.eval(`applySlayerHit(E0); applySlayerHit(E0);`);
  assertEq(n(g, 'slayer'), 0);
  g.eval(`applySlayerHit(E0);`);
  assertEq(g.eval('E0.alive'), false); assertEq(n(g, 'slayer'), 1); assertEq(n(g, 'slayer_bruiser'), 1);
  assert(g.eval(`!!achUnlocked.slayer_1`)); assertEq(g.eval(`achValue('slayerSet')`), 1);
  lone(g, 'scout'); g.eval(`for(let i=0;i<3;i++) applySlayerHit(E0,{bot:true});`);
  assertEq(n(g, 'slayer'), 1, 'a bot killed that one');
  for (const k of ['classic', 'scout', 'blind', 'tactician']) { lone(g, k); g.eval(`for(let i=0;i<3;i++) applySlayerHit(E0);`); }
  assert(g.eval(`!!achUnlocked.extinction`), 'EXTINCTION'); assert(g.eval(`!!achUnlocked.slayer_5`));
});

test('powerups: the four blessings in one run, Blinks, an Aegis found, time under Shadow and Haste', () => {
  const g = run(705); g.clearEnemies();
  g.eval(`applyPowerup('speed'); applyPowerup('shield'); applyPowerup('shadow');`);
  assertEq(n(g, 'blessRunSet'), 3); assertEq(g.eval(`!!achUnlocked.bless_all_run`), false);
  g.eval(`applyPowerup('aegis');`);
  assertEq(n(g, 'blessRunSet'), 3, 'the Aegis is not one of the four'); assertEq(n(g, 'aegisFound'), 1); assert(g.eval(`!!achUnlocked.aegis_1`));
  g.eval(`applyPowerup('blink');`);
  assertEq(n(g, 'blinks'), 1); assert(g.eval(`!!achUnlocked.bless_all_run`), 'EVERY BLESSING');
  g.eval(`applyPowerup('shadow'); applyPowerup('speed');`);
  for (let i = 0; i < 200; i++) g.tick(16); // 3.2 s
  assertEq(n(g, 'shadowSec'), 3); assertEq(n(g, 'hasteSec'), 3);
  g.eval(`togglePause(true)`); for (let i = 0; i < 200; i++) g.tick(16);
  assertEq(n(g, 'shadowSec'), 3, 'a pause is not counted');
  g.eval(`togglePause(false); achCounters.shadowSec=59; applyPowerup('shadow');`); for (let i = 0; i < 70; i++) g.tick(16);
  assert(g.eval(`!!achUnlocked.shadow_1`), 'SHADOW I at a minute');
});

test('a Ward takes the blow first; a blow with no Ward counts for nothing but spoils UNSCATHED', () => {
  const g = run(706); g.clearEnemies();
  g.eval(`P.hp=2; applyPowerup('shield');`);
  assertEq(g.eval('P.hp'), 3); assertEq(g.eval('_runWards'), 1); assertEq(g.eval('_runHurt'), false);
  g.eval(`P.invincible=false; killPlayer('T');`);
  assertEq(n(g, 'wardBlows'), 1); assertEq(g.eval('_runWards'), 0); assertEq(g.eval('_runHurt'), true);
  g.eval(`P.invincible=false; killPlayer('T');`);
  assertEq(g.eval('P.hp'), 1); assertEq(n(g, 'wardBlows'), 1, 'that point was his own');
  const h = run(707); h.clearEnemies();
  h.eval(`P.hp=3; killPlayer('T',0.5);`);
  assertEq(h.eval('_runHurt'), true, 'a glancing hit is a hit'); assertEq(n(h, 'wardBlows'), 0);
});

test('gold picked up in the maze is counted, with the magnet', () => {
  const g = run(708); g.clearEnemies();
  const d = g.eval(`(function(){ for(const[dr,dc] of [[0,1],[0,-1],[1,0],[-1,0]]){ const r=P.r+dr,c=P.c+dc;
    if(wk(r,c)&&!items.some(i=>i.r===r&&i.c===c)&&!powerupItems.some(i=>i.r===r&&i.c===c)){ items.push({r,c,type:'gold',def:GOLD_DEF,amount:120}); return [dr,dc]; } } return null; })()`);
  assert(d, 'nowhere to put the gold');
  const key = d[0] === 0 ? (d[1] === 1 ? 'd' : 'a') : (d[0] === 1 ? 's' : 'w');
  g.setKeys({ [key]: true }); for (let i = 0; i < 120 && !n(g, 'goldFound'); i++) g.tick(16); g.releaseKeys();
  assertEq(n(g, 'goldFound'), 120);
  g.eval(`achProgress('goldFound',900)`); assert(g.eval(`!!achUnlocked.gold_1000`));
});

test('feats of skill on the escape: a clean run earns all three, each flag spoils its own', () => {
  const g = run(709);
  g.eval(`showOverlay('win')`);
  assertEq(n(g, 'unscathed'), 1); assertEq(n(g, 'unseen'), 1); assertEq(n(g, 'pacifistRuns'), 1);
  assert(g.eval(`!!achUnlocked.unscathed_1&&!!achUnlocked.unseen_1&&!!achUnlocked.pacifist_1`));
  const h = run(710);
  h.eval(`_runHurt=true; _runHunted=true; _runWarden.stuns=1; showOverlay('win')`);
  assertEq(n(h, 'unscathed') + n(h, 'unseen') + n(h, 'pacifistRuns'), 0); assertEq(n(h, 'runs'), 1);
  const d = createGame({ seed: 711 });
  d.eval(`dailyMode=true; initGame(); phase='PLAY'; achCounters={}; achUnlocked={}; showOverlay('win')`);
  assertEq(n(d, 'unscathed') + n(d, 'unseen') + n(d, 'pacifistRuns'), 0, 'not in the Daily');
  const k = run(712); k.eval(`initGame(); phase='PLAY'`);
  assertEq(k.eval('_runHurt||_runHunted'), false, 'a new run starts clean');
});

test('UNSEEN: each kind taking him as its quarry sets the flag; one that walks by does not', () => {
  for (const [kind, js] of [['classic', 'E0.scentR=P.r;E0.scentC=P.c;'], ['bruiser', 'E0.scentR=P.r;E0.scentC=P.c;'], ['scout', 'E0.scentR=P.r;E0.scentC=P.c;'],
    ['blind', 'E0.soundR=P.r;E0.soundC=P.c;'], ['tactician', 'E0._tacChaseUntil=performance.now()+3000;']]) {
    const g = run(720); lone(g, kind); g.eval('P.invincible=true;');
    for (let i = 0; i < 30; i++) g.tick(16);
    assertEq(g.eval('_runHunted'), false, kind + ' far away has not noticed');
    g.eval(js); assertEq(g.eval('minoHasHim(E0)'), true, kind);
    g.tick(16);
    assertEq(g.eval('_runHunted'), true, kind);
  }
});

test('UNSEEN: a Minotaur that answers his bell spoils it', () => {
  const g = run(721); lone(g, 'classic');
  g.eval(`(function(){ const t=floorTiles2x2().filter(c=>md(c[0],c[1],P.r,P.c)>=6&&md(c[0],c[1],P.r,P.c)<=10)[0]; E0.r=t[0];E0.c=t[1];E0.rx=tx(t[1]);E0.ry=ty(t[0]); E0.scentR=-1; P.invincible=true;
    const k={r:-1,c:-1,type:'noisemaker',def:WEAPONS.noisemaker}; P.weapons.push(k); hotbarAssign(k); P.activeWeapon=k; _runHunted=false; advFire(); })()`);
  for (let i = 0; i < 10 && !g.eval('_runHunted'); i++) g.tick(16);
  assertEq(g.eval('_runHunted'), true);
});

test('contracts that paid are counted, by kind; one that failed is not', () => {
  const g = run(730);
  g.eval(`runContracts=[contractById('tombraider'),contractById('bombsquad')]; _runEnteredVault=true; showOverlay('win')`);
  assertEq(n(g, 'contracts'), 1); assertEq(n(g, 'contract_tombraider'), 1); assertEq(n(g, 'contract_bombsquad'), 0);
  g.eval(`for(const c of CONTRACTS) achCounters['contract_'+c.id]=1; achCounters.contracts=4; achProgress('contracts')`);
  assert(g.eval(`!!achUnlocked.contracts_all`), 'EVERY CONTRACT'); assert(g.eval(`!!achUnlocked.contracts_5`));
  assertEq(g.eval(`achMembers('contract_set').length`), 7);
});

test('a flawless trap room is counted when it is cleared; not in the Daily or versus', () => {
  const g = run(740);
  g.eval(`trapRoomDone({kind:'levers',st:{},hurt:false}); trapRoomDone({kind:'levers',st:{},hurt:true});`);
  assertEq(n(g, 'trapClears'), 2); assertEq(n(g, 'trapFlawless'), 1); assert(g.eval(`!!achUnlocked.flawless_1`));
  g.eval(`dailyMode=true; trapRoomDone({kind:'levers',st:{},hurt:false});`);
  assertEq(n(g, 'trapFlawless'), 1);
});

test('nothing of it counts in Hunter Mode, versus or practice', () => {
  for (const mode of ['hunterMode', 'vsMode', 'tutorialMode']) {
    const g = run(750); lone(g, 'classic');
    g.eval(`${mode}=true; _runWards=1; achBlow(true); for(let i=0;i<3;i++) applySlayerHit(E0);`);
    assertEq(n(g, 'wardBlows') + n(g, 'slayer'), 0, mode); assertEq(g.eval('_runHurt'), false, mode);
  }
});

test('a suspended run keeps its flags, its stuns and its time', () => {
  const storage = makeStorage();
  const g = run(760, storage);
  g.eval(`_runHurt=true; _runHunted=true; _runWards=2; _runBlessings=new Set(['speed','blink']); _runWeaponsHeld=new Set(['knife','bow']);
    _runWarden={mines:1,stuns:4,defuses:2}; _runMoveTime=77.5; saveRunState(true);`);
  const h = createGame({ seed: 761, storage });
  h.eval('restoreRun()');
  assertEq(h.eval(`JSON.stringify([_runHurt,_runHunted,_runWards,[..._runBlessings],[..._runWeaponsHeld],_runWarden.stuns,_runWarden.defuses,_runMoveTime])`),
    JSON.stringify([true, true, 2, ['speed', 'blink'], ['knife', 'bow'], 4, 2, 77.5]));
  // a save from before this build has none of it: the run goes on as if nothing had happened
  const s2 = makeStorage(); const a = run(762, s2); a.eval(`saveRunState(true)`);
  const key = a.eval('runSaveKey()');
  const raw = JSON.parse(s2.getItem(key)); delete raw.af; s2.setItem(key, JSON.stringify(raw));
  const b = createGame({ seed: 763, storage: s2 });
  b.eval('restoreRun()'); assertEq(b.eval(`phase`), a.eval(`phase`)); assertEq(b.eval('_runHurt||_runHunted'), false);
});

test('the list: 132 now, the new rows on their tabs, time reads as minutes', () => {
  const g = createGame({ seed: 770 });
  assertEq(g.eval('ACH_DEFS.length'), 132);
  for (const c of ['powers', 'gold', 'skill']) assert(g.eval(`ACH_CATS.some(c=>c.id==='${c}')&&ACH_FAMS.some(f=>f.cat==='${c}')`), c);
  g.eval(`achProgress('hasteSec',95)`);
  assertEq(g.eval(`achRow(achFam('haste')).prog`), '1:35 / 10:00');
  g.eval(`openAchievements(); renderAchievements('skill')`);
  assertEq((g.eval(`document.getElementById('achGrid').innerHTML`).match(/data-fam=/g) || []).length, 4);
  assert(!/[\u2014\u2013]/.test(g.eval(`JSON.stringify(ACH_DEFS.slice(62))+JSON.stringify(ACH_FAMS)`)), 'no dashes');
});
