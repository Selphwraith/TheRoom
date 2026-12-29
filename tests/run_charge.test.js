'use strict';
// run_charge.test.js: running with stamina, and the lane charge (docs/HORNFALL_MASTER.md (RUN_AND_CHARGE_DESIGN))
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

function run(seed) {
  const g = createGame({ seed }); g.eval('initGame()'); g.eval('phase="PLAY"'); g.clearEnemies();
  // a long open row to walk along
  g.eval('for(let c=3;c<40;c++){ grid[10][c]=FLOOR; grid[9][c]=FLOOR; grid[11][c]=FLOOR; } invalidateFloorCache(); P.r=10; P.c=4; P.rx=tx(4); P.ry=ty(10); activePowerups.length=0; P.perks={}; P.stam=undefined;');
  return g;
}
function step(g, ms) { for (let t = 0; t < ms; t += 16) g.tick(16); }
function walk(g, ms, shift) { const x0 = g.eval('P.rx'); g.setKeys({ d: true, shift: !!shift }); step(g, ms); g.setKeys({}); return g.eval('P.rx') - x0; }

test('run: holding SHIFT he covers more ground, by the run speed, and the bar drains only while he runs', () => {
  let g = run(801); const a = walk(g, 800);
  assertEq(g.eval('P.stam'), g.eval('stamMax(P)'), 'walking costs nothing');
  g = run(801); const b = walk(g, 800, true);
  assert(Math.abs(b / a - g.eval('RUN.SPEED')) < 0.08, 'run over walk: ' + (b / a).toFixed(2));
  assert(g.eval('P.stam') < g.eval('stamMax(P)') - 400, 'the bar went down: ' + g.eval('P.stam'));
});

test('run: an empty bar makes him walk until it is back to a quarter; it refills after a rest', () => {
  const g = run(802); g.setKeys({ shift: true, d: true });
  step(g, g.eval('RUN.SECS*1000') + 80);
  assert(g.eval('P._winded===true&&P.stam<=0'), 'spent');
  const x0 = g.eval('P.rx'); step(g, 320); const d = g.eval('P.rx') - x0;
  assert(d < g.eval('PSPEED*T*0.32') * 1.1, 'winded: walking pace though SHIFT is held');
  g.setKeys({});
  step(g, g.eval('RUN.WAIT_MS+RUN.REFILL_S*1000*0.3'));
  assert(g.eval('P._winded===false&&P.stam>stamMax(P)*RUN.BACK'), 'rested past a quarter: he can run again');
  step(g, g.eval('RUN.REFILL_S*1000'));
  assertEq(g.eval('P.stam'), g.eval('stamMax(P)'), 'and full after the refill time');
});

test('run: pushing on a wall with SHIFT held costs nothing; ENDURANCE adds three quarters of a second a stack, six at most', () => {
  const g = run(803);
  g.eval('grid[10][5]=WALL; grid[9][5]=WALL; grid[11][5]=WALL; invalidateFloorCache(); P.c=4; P.rx=tx(4);');
  g.setKeys({ shift: true, d: true }); step(g, 600); step(g, 600);
  const lost = g.eval('stamMax(P)-P.stam');
  assert(lost < 500, 'against the wall the bar barely moves: ' + lost);
  assertEq(g.eval('PERM_PERKS.find(p=>p.id==="endurance").maxStacks'), 6);
  g.eval('permPerks.endurance=6'); assertEq(g.eval('stamMax(ME)'), g.eval('(RUN.SECS+6*RUN.UP_S)*1000'));
  g.eval('dailyMode=true'); assertEq(g.eval('stamMax(ME)'), g.eval('RUN.SECS*1000'), 'not in the daily'); g.eval('dailyMode=false; permPerks.endurance=0');
});

function hunt(seed, kind) {
  const g = createGame({ seed }); g.eval('getActiveProfile().highScore=60000; startHunterRun("' + (kind || 'classic') + '")');
  g.eval('var E=enemies[0]; for(let r=18;r<=23;r++) for(let c=8;c<=40;c++) grid[r][c]=FLOOR; invalidateFloorCache(); E.r=20; E.c=12; E.rx=tx(12); E.ry=ty(20); E.tx=E.rx; E.ty=E.ry; E.moving=false; E.dir8="right"; E.dir="right"; E._chargeReady=0; P.r=3; P.c=3; P.rx=tx(3); P.ry=ty(3); _preyPausedUntil=1e12;');
  return g;
}
test('charge: a Classic runs the lane it faces, six tiles and no more, faster than it walks, then a cooldown', () => {
  const g = hunt(810);
  assert(g.eval('minoCharge(E)') && g.eval('E.state==="LANE"'), 'it lowers its head');
  assert(!g.eval('minoChargeReady(E)'), 'the cooldown has begun');
  step(g, 300); assertEq(g.eval('E.c'), 12, 'the wind-up: it has not moved yet');
  step(g, 4000);
  assertEq(g.eval('E.c'), g.eval('12+RUN.CHARGE_TILES'), 'six tiles down the lane'); assertEq(g.eval('E.r'), 20);
  assert(g.eval('E.state!=="LANE"&&!E.stunned'), 'open floor to the end: no crash, no stun');
  assert(g.eval('hunterMode'), 'nobody was in the way');
});

test('charge: into a thick wall it crashes: stunned three seconds, the wall stands, its speed is its own again', () => {
  const g = hunt(811);
  g.eval('var _d=E.moveDur; for(let r=17;r<=24;r++) for(let c=16;c<=19;c++) grid[r][c]=WALL; invalidateFloorCache(); minoCharge(E);');
  step(g, 3000);
  assertEq(g.eval('E.c'), 15, 'stopped at the wall');
  assert(g.eval('E.stunned&&E.stunMax===RUN.CHARGE_STUN'), 'stunned as it recovers');
  assert(g.eval('grid[20][16]===WALL&&grid[19][16]===WALL'), 'a thick wall holds');
  assertEq(g.eval('E.moveDur'), g.eval('_d'));
});

test('charge: a wall one tile thick is broken through, and it is still stunned', () => {
  const g = hunt(812);
  g.eval('for(let r=17;r<=24;r++) grid[r][16]=WALL; invalidateFloorCache(); minoCharge(E);');
  step(g, 3000);
  assert(g.eval('grid[20][16]===FLOOR&&grid[19][16]===FLOOR&&grid[17][16]===WALL'), 'its two squares of the wall are gone, the rest stands');
  assert(g.eval('E.stunned'), 'the price is still paid');
});

test('charge: an adventurer in the lane is run down (Hunter Mode: the hunt is won); the Bruiser keeps his own charge', () => {
  let g = hunt(813);
  g.eval('P.r=20; P.c=16; P.rx=tx(16); P.ry=ty(20); minoCharge(E);'); step(g, 3000);
  assert(!g.eval('hunterMode'), 'the hunt is over'); assert(/RAN IT DOWN/.test(g.eval('document.getElementById("ov").innerHTML||document.getElementById("ov")._innerHTML')), 'won by the charge');
  g = hunt(814, 'bruiser');
  g.eval('minoCharge(E)'); assertEq(g.eval('E.state'), 'CHARGING', 'the wall breaker, as before');
});

test('charge: every kind has a CHARGE slot; a blow stops a charge', () => {
  const g = hunt(815);
  assert(g.eval('["classic","scout","tactician","blind","bruiser"].every(k=>vsSlots({vDef:VARIANTS[k],abil:{}}).some(s=>s.id==="charge"))'), 'all five');
  g.eval('minoCharge(E)'); step(g, 900); g.eval('stunEnemy(E,1000,"TEST",{bot:true})');
  assert(g.eval('E.state!=="LANE"&&E._lane===null'), 'ended by the stun');
});

test('run: on a phone the RUN button is a toggle (not the edge of the stick), and running out of breath turns it off', () => {
  const g = run(804);
  g.eval('JOY.active=true; JOY.dx=1; JOY.dy=0;'); step(g, 400);
  assertEq(g.eval('P.stam'), g.eval('stamMax(P)'), 'the stick pushed all the way is still a walk');
  g.eval('runBtnSet(true)'); step(g, 400);
  assert(g.eval('RUNBTN.on&&P.stam<stamMax(P)-200'), 'the button on: he runs');
  step(g, g.eval('RUN.SECS*1000'));
  assert(g.eval('P._winded&&!RUNBTN.on'), 'out of breath: the button is off again');
  g.eval('JOY.active=false; JOY.dx=0; runBtnSet(false);');
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'labyrinth.html'), 'utf8');
  assert(/<button id="runBtn"/.test(src) && /#runBtn\{display:flex\}/.test(src), 'the button is in the page, shown on touch screens');
});

test('run: ENDURANCE also brings the breath back faster, 6 percent a stack (29 Dec 2026)', () => {
  const g = run(815);
  const near = (a, b, m) => assert(Math.abs(a - b) < 1, m + ': expected ' + b + ', got ' + a);
  near(g.eval('stamRefillMs(P)'), 5000, 'no stacks: five seconds, as before');
  g.eval('permPerks.endurance=1'); near(g.eval('stamRefillMs(P)'), 5000 / 1.06, 'one stack');
  g.eval('permPerks.endurance=6'); near(g.eval('stamRefillMs(P)'), 5000 / 1.36, 'six stacks: about 3.7 s');
  // an empty bar at six stacks: back in the shorter time, and the wait before it starts is unchanged
  g.eval('P.stam=0; P._winded=true; P._restMs=0;'); g.setKeys({});
  step(g, g.eval('RUN.WAIT_MS') - 40); assertEq(g.eval('P.stam'), 0, 'nothing comes back during the wait');
  step(g, 40 + 3500); const part = g.eval('P.stam/stamMax(P)'); assert(part > 0.9 && part < 1, 'nearly full at 3.5 s: ' + part.toFixed(2));
  step(g, 300); assertEq(g.eval('P.stam'), g.eval('stamMax(P)'), 'full by 3.8 s (it took 5)');
  // the same bar with no stacks is only about 70 percent there after 3.5 s
  g.eval('permPerks.endurance=0; P.stam=0; P._winded=true; P._restMs=0;');
  step(g, g.eval('RUN.WAIT_MS') + 3500); const slow = g.eval('P.stam/stamMax(P)'); assert(slow > 0.66 && slow < 0.74, 'without it: ' + slow.toFixed(2));
  // not in the modes where the upgrades do not count
  g.eval('permPerks.endurance=6; dailyMode=true'); near(g.eval('stamRefillMs(P)'), 5000, 'the Daily'); g.eval('dailyMode=false');
  assert(/breath back 6% faster/.test(g.eval(`PERM_PERKS.find(p=>p.id==='endurance').effect`)), 'the level up card says so');
});
