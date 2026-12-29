// Stuns and timed power-ups stack (29 Dec 2026): a new one adds to what is left, it never replaces it.
const { test, assert, assertEq } = require('./t');
const { createGame, makeStorage } = require('./env');

function run(seed) {
  const g = createGame({ seed: seed || 5, storage: makeStorage() });
  g.eval(`initGame(); phase='PLAY'; showToast=function(m){ (globalThis._t=globalThis._t||[]).push(String(m)); }; 0`);
  return g;
}
const E0 = `enemies[0]`;

test('stacking: a bow after a mine adds to the mine, it does not cut it short', () => {
  const g = run(5);
  g.eval(`stunEnemy(${E0},WEAPONS.mine.stunMs,'MINE'); 0`);
  const mine = g.eval(`${E0}.stunTimer`); assertEq(mine, 6000);
  g.eval(`${E0}.stunTimer-=2000; stunEnemy(${E0},WEAPONS.bow.stunMs,'RANGED HIT'); 0`);
  assertEq(g.eval(`${E0}.stunTimer`), 4000 + 3200, 'what was left plus the bow');
  assertEq(g.eval(`${E0}.stunMax`), 7200, 'the bar is full again');
  assert(g.eval(`${E0}.stunned`));
  assert(/STUNNED! 8s/.test(g.eval(`_t[_t.length-1]`)), 'the toast says the whole time: ' + g.eval(`_t[_t.length-1]`));
});

test('stacking: three weapons in a row add up, and a stun that has run out starts fresh', () => {
  const g = run(6);
  g.eval(`stunEnemy(${E0},WEAPONS.knife.stunMs,'W'); stunEnemy(${E0},WEAPONS.club.stunMs,'W'); stunEnemy(${E0},WEAPONS.bow.stunMs,'W'); 0`);
  assertEq(g.eval(`${E0}.stunTimer`), 1400 + 2000 + 3200);
  g.eval(`${E0}.stunned=false; ${E0}.stunTimer=0; stunEnemy(${E0},WEAPONS.knife.stunMs,'W'); 0`);
  assertEq(g.eval(`${E0}.stunTimer`), 1400, 'nothing is carried over from a stun that ended');
  g.eval(`${E0}.stunned=false; ${E0}.stunTimer=900; stunEnemy(${E0},WEAPONS.knife.stunMs,'W'); 0`);
  assertEq(g.eval(`${E0}.stunTimer`), 1400, 'a stale timer on one that is up again does not count');
});

test('stacking: a stun has a ceiling, lower for a Minotaur a person plays, and never gets shorter', () => {
  const g = run(7);
  for (let i = 0; i < 8; i++) g.eval(`stunEnemy(${E0},6000,'MINE'); 0`);
  assertEq(g.eval(`${E0}.stunTimer`), g.eval(`STACK.STUN_MAX`)); assertEq(g.eval(`STACK.STUN_MAX`), 20000);
  g.eval(`${E0}.stunned=false; ${E0}.stunTimer=0; ${E0}._human=true; 0`);
  for (let i = 0; i < 8; i++) g.eval(`stunEnemy(${E0},6000,'MINE',{bot:true}); 0`);
  assert(g.eval(`${E0}.stunTimer`) <= 10000, 'a person is not held longer than ten seconds: ' + g.eval(`${E0}.stunTimer`));
  // one already held longer than the ceiling (the Hound's doubled stun) is not cut down by a small hit
  g.eval(`${E0}._human=false; ${E0}.stunned=true; ${E0}.stunTimer=24000; stunEnemy(${E0},1400,'W'); 0`);
  assertEq(g.eval(`${E0}.stunTimer`), 24000);
});

test('stacking: perks still lengthen each stun that is added', () => {
  const g = run(8);
  g.eval(`P.perks=P.perks||{}; P.perks.longStun=true; 0`);
  const one = g.eval(`(stunEnemy(${E0},2000,'W'), ${E0}.stunTimer)`);
  const two = g.eval(`(stunEnemy(${E0},2000,'W'), ${E0}.stunTimer)`);
  assert(one >= 3000, 'one: ' + one); assertEq(two, one * 2);
});

test('stacking: two HASTE run one after the other, and so do two SHADOW', () => {
  const g = run(5);
  const left = t => g.eval(`(activePowerups.find(a=>a.type==='${t}')||{}).timeLeft||0`);
  g.eval(`activePowerups=[]; applyPowerup('speed'); 0`); assertEq(left('speed'), 5000);
  g.eval(`activePowerups.find(a=>a.type==='speed').timeLeft=3000; applyPowerup('speed'); 0`);
  assertEq(left('speed'), 8000, 'three left plus five');
  assertEq(g.eval(`activePowerups.filter(a=>a.type==='speed').length`), 1, 'still one bar');
  assertEq(g.eval(`activePowerups.find(a=>a.type==='speed').totalTime`), 8000, 'and it shows full');
  assert(/HASTE: SPEED BOOSTED 8s/.test(g.eval(`_t[_t.length-1]`)), g.eval(`_t[_t.length-1]`));
  g.eval(`applyPowerup('shadow'); applyPowerup('shadow'); 0`); assertEq(left('shadow'), 14000);
  assert(/BLINDED 14s/.test(g.eval(`_t[_t.length-1]`)));
  g.eval(`applyPowerup('aegis'); 0`); assertEq(left('speed'), 13000, "the Aegis's haste is added too");
  for (let i = 0; i < 12; i++) g.eval(`applyPowerup('speed'); 0`);
  assertEq(left('speed'), g.eval(`STACK.BUFF_MAX`)); assertEq(g.eval(`STACK.BUFF_MAX`), 30000);
});

test('stacking: the same for an adventurer who is not on this screen', () => {
  const g = run(5);
  g.eval(`activePowerups=[]; applyPowerupOther('speed',POWERUPS.speed); applyPowerupOther('speed',POWERUPS.speed); applyPowerupOther('shadow',POWERUPS.shadow); applyPowerupOther('shadow',POWERUPS.shadow); applyPowerupOther('aegis',RARE_POWERUP); 0`);
  assertEq(g.eval(`activePowerups.find(a=>a.type==='speed').timeLeft`), 15000);
  assertEq(g.eval(`activePowerups.find(a=>a.type==='shadow').timeLeft`), 14000);
});

test('stacking: a stacked HASTE counts down and ends like any other', () => {
  const g = run(5);
  g.eval(`enemies.length=0; activePowerups=[]; applyPowerup('speed'); applyPowerup('speed'); 0`);
  for (let i = 0; i < 200; i++) g.tick(16);
  const l = g.eval(`(activePowerups.find(a=>a.type==='speed')||{}).timeLeft||0`);
  assert(l > 6000 && l < 7200, 'about 6.8 s left after 3.2 s: ' + l);
  for (let i = 0; i < 480; i++) g.tick(16);
  assertEq(g.eval(`activePowerups.filter(a=>a.type==='speed').length`), 0, 'gone when it runs out');
});
