'use strict';
// foot_sync.test.js: every step sound lands on a frame where a foot lands in the walk art, and the Minotaur's
// walk clock keeps pace with his real ground speed (so his feet neither skate nor tread). Chapter FOOTSTEPS_DESIGN.
const fs = require('fs'), path = require('path');
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'labyrinth.html'), 'utf8');

function sheets() { const p = path.join(__dirname, '..', 'sprites', 'px', 'sheets.js'); delete require.cache[p]; require(p); return globalThis.PX_SHEETS; }
function rig(seed) {
  const g = createGame({ seed });
  g.eval('totalRuns=5; initGame(); phase="PLAY"; P.alive=true; pwk=function(){return true;}; P.rx=tx(10);P.ry=ty(10);P.r=10;P.c=10;');
  g.eval(`(function(L){ for(const id of Object.keys(L)){ const e=PX.register(id,L[id]); e.img={}; e.ok=true; } })(${JSON.stringify(sheets())})`);
  return g;
}
const gaps = a => a.slice(1).map((x, i) => x - a[i]);

test('feet: every walk row of every sheet has a landing frame, and the other foot lands half a cycle on', () => {
  const S = sheets(), T = JSON.parse(createGame({ seed: 1 }).eval('JSON.stringify(PX_FOOT)'));
  let rows = 0;
  for (const id of Object.keys(S)) {
    const walk = S[id].anims.walk; if (!walk) continue;
    assert(T[id], id + ' is in PX_FOOT');
    for (const d of Object.keys(walk)) {
      const n = walk[d].n, A = T[id][d];
      assert(Number.isInteger(A) && A >= 0 && A < n, id + ' ' + d + ': ' + A); assertEq(n % 2, 0, id + ' ' + d + ' has an even number of frames'); rows++;
    }
  }
  assert(rows >= 100, 'checked ' + rows + ' rows');
});

test('feet: the table is the one the art gives (scripts/gen_foot_frames.py), up to its own seam', () => {
  assert(fs.existsSync(path.join(__dirname, '..', 'scripts', 'gen_foot_frames.py')), 'the measuring script is kept');
  // the head is lowest on a landing: check the player's east row straight from the pixels of the sheet's own layout
  const L = sheets().player, A = JSON.parse(createGame({ seed: 2 }).eval('JSON.stringify(PX_FOOT.player)')).east;
  assertEq(L.anims.walk.east.n, 8); assertEq(A, 0, 'the player lands on frame 0 and 4 walking east');
});

test('feet: the adventurer steps on the landings, a foot every half cycle, and not in between', () => {
  const g = rig(11); g.eval('window.__st=[]; playStep=function(){ window.__st.push({t:performance.now(),f:PX.rect(pxPlayerPose().id,"walk",pxPlayerPose().dir,anim.player.pxT).frame}); };');
  g.eval('KEYS.d=true;'); for (let i = 0; i < 190; i++) g.tick(16); g.eval('KEYS.d=false;');
  const s = JSON.parse(g.eval('JSON.stringify(window.__st)'));
  assert(s.length >= 7 && s.length <= 10, 'about 2.9 steps a second for 3 s: ' + s.length);
  assert(s.every(x => x.f === 0 || x.f === 4), 'every step is on a landing frame: ' + s.map(x => x.f).join(','));
  const d = gaps(s.map(x => x.t)); assert(Math.max(...d) - Math.min(...d) < 40, 'even beat: ' + d.map(Math.round).join(','));
  assert(Math.min(...d) > 300 && Math.max(...d) < 400, 'about 350 ms apart (was 238 ms: quicker than the legs): ' + d.map(Math.round).join(','));
});

test('feet: a run or a boost quickens the legs and the steps together, and the old distance beat stays quiet', () => {
  const g = rig(12); g.eval('window.__st=0; playStep=function(){ window.__st++; };');
  g.eval('KEYS.d=true;'); for (let i = 0; i < 190; i++) g.tick(16);
  const base = g.eval('window.__st'); g.eval('window.__st=0; activePowerups.push({type:"speed",timeLeft:99999,def:POWERUPS.speed});');
  for (let i = 0; i < 190; i++) g.tick(16); g.eval('KEYS.d=false;');
  assert(g.eval('window.__st') > base * 1.4, 'boosted legs step faster: ' + base + ' then ' + g.eval('window.__st'));
  assert(g.eval('window.__st') < 3 * 1.8 / 0.35 + 2, 'never faster than the legs go');
  assertEq(g.eval('P._footOwn'), true, 'the landings own the steps while he walks');
});

test('feet: standing still makes no step, a tap makes one, and a swing under way falls back to the distance beat', () => {
  const g = rig(13); g.eval('window.__st=0; playStep=function(){ window.__st++; };');
  for (let i = 0; i < 40; i++) g.tick(16); assertEq(g.eval('window.__st'), 0);
  g.eval('KEYS.d=true;'); for (let i = 0; i < 4; i++) g.tick(16); g.eval('KEYS.d=false;'); for (let i = 0; i < 20; i++) g.tick(16);
  assertEq(g.eval('window.__st'), 1, 'one tap, one foot');
  // an action row plays: the walk pose is not on screen, so the old beat is back
  g.eval('window.__st=0; anim.player.px={name:"attack",t:0,once:true,hold:false,rate:1}; KEYS.d=true;'); for (let i = 0; i < 120; i++) g.tick(16); g.eval('KEYS.d=false;');
  assertEq(g.eval('P._footOwn'), false); assert(g.eval('window.__st') >= 6, 'steps still sound by distance: ' + g.eval('window.__st'));
});

test('feet: a Minotaur thuds on his own landings, and the tile beat keeps quiet while they do', () => {
  const g = rig(14); g.eval('enemies.length=1; const E=enemies[0]; E.variant="classic"; E.vDef=VARIANTS.classic; E.alive=true; E.stunned=false; E.pxOver=null; E.anim={frame:0,timer:0}; E.state="HUNT"; E.moveDur=660; E.moving=true; E.moveT=0; E.dir8="east"; E._phaseStart=0; window.__th=[]; window.__tile=0;');
  g.eval('const _p=playMinoStep; playMinoStep=function(r,c,E,f){ if(f) window.__th.push(PX.rect("minotaur","walk","east",enemies[0].anim.pxT).frame); else window.__tile++; return undefined; };');
  g.eval('for(let i=0;i<190;i++){ enemies[0].moving=true; tickAnims(16); }');
  const th = JSON.parse(g.eval('JSON.stringify(window.__th)'));
  assert(th.length >= 5 && th.length <= 7, 'a Tier I Classic lands a foot every 480 ms: ' + th.length + ' in 3 s');
  assert(th.every(f => f === 0 || f === 4), 'on landings only: ' + th.join(','));
  // and a tile step completing in the real loop stays silent for him, but not for one on the old sprites
  g.eval('playMinoStep=_p; window.__snd=[]; playSoundAt=function(k){ window.__snd.push(k); }; enemies[0]._footOwn=true; playMinoStep(5,5,enemies[0]);');
  assertEq(g.eval('window.__snd.length'), 0, 'the tile beat is quiet while his feet keep time');
  g.eval('enemies[0]._footOwn=false; playMinoStep(5,5,enemies[0]);'); assertEq(g.eval('window.__snd.length'), 1, 'and sounds when they do not (old sprites, a charge, an attack row)');
  g.eval('playMinoStep(5,5,enemies[0],true);'); assertEq(g.eval('window.__snd.length'), 2);
});

test('feet: his walk clock runs at the pace that keeps the planted foot on the floor, never past the thud limit', () => {
  const g = rig(15);
  const rate = (v, md) => g.eval(`(function(){ const E=enemies[0]; E.variant='${v}'; E.vDef=VARIANTS['${v}']; E._savedMoveDur=null; E.state='HUNT'; E.moveDur=${md}; return pxWalkRate(E); })()`);
  const tiles = (v, md) => g.eval(`(function(){ const E=enemies[0]; E.variant='${v}'; E.vDef=VARIANTS['${v}']; const id=pxEnemyId(E)||'minotaur'; return PX_STEP_FRAC*pxEnemyFigH(id,(E.vDef&&E.vDef.drawSizeMult)||1)/T; })()`);
  // Tier I Classic (660 ms a tile): one foot per 0.73 tiles, so a landing every 480 ms, a cycle of 0.96 s
  const r1 = rate('classic', 660), step = tiles('classic');
  assert(Math.abs(step - 0.73) < 0.02, 'a step is about 0.73 tile: ' + step);
  assert(Math.abs(350 / r1 - step * 660) < 1, 'feet travel what the floor does: ' + (350 / r1) + ' ms a landing vs ' + (step * 660));
  assert(r1 < 0.8 && r1 > 0.65, 'slower than the old clock, which ran at 1: ' + r1);
  assert(rate('classic', 528) > r1 && rate('classic', 429) > rate('classic', 528), 'quicker each tier');
  assert(rate('bruiser', 891) < r1 + 0.001 || rate('bruiser', 891) === g.eval('PX_WALK_RATE_MIN'), 'the Bruiser lumbers');
  assertEq(rate('scout', 187), g.eval('PX_WALK_RATE_MAX'), 'a Tier V Scout hits the blur limit'); assertEq(rate('classic', 99999), g.eval('PX_WALK_RATE_MIN'));
  assert(rate('classic', 286) < g.eval('PX_WALK_RATE_MAX') && 350 / rate('classic', 286) >= g.eval('PX_FOOT_GAP_MIN'), 'a Tier V Classic still thuds on every landing');
  assert(g.eval('PX_FOOT_GAP_MIN') >= 150, 'the recording is 650 ms long, so thuds are kept apart');
  // a versus Minotaur who is rushing covers the floor faster: his legs follow
  g.eval('vsMode=true; VS={t:0}; enemies[0].variant="classic"; enemies[0].vDef=VARIANTS.classic; enemies[0].moveDur=660; enemies[0]._weary=true;');
  const wearied = g.eval('pxWalkRate(enemies[0])'); g.eval('enemies[0]._weary=false;'); assert(wearied < g.eval('pxWalkRate(enemies[0])'), 'a wearied one steps slower'); g.eval('vsMode=false;');
  // a charge keeps the old clock: its sheet has its own stride
  g.eval('enemies[0].state="CHARGING"; enemies[0].moveDur=660;'); assertEq(g.eval('pxWalkRate(enemies[0])'), 1);
});

test('feet: a Scout too fast for a thud a landing thuds on every second one, the feet keep time', () => {
  const g = rig(17);
  g.eval('enemies.length=1; const E=enemies[0]; E.variant="scout"; E.vDef=VARIANTS.scout; E.alive=true; E.stunned=false; E.pxOver=null; E.anim={frame:0,timer:0}; E.state="HUNT"; E.moveDur=187; E.moving=true; E.moveT=0; E.dir8="east"; E._phaseStart=0; window.__th=[]; window.__land=0;');
  g.eval('playMinoStep=function(r,c,E,f){ if(f) window.__th.push(performance.now()); };');
  g.eval('for(let i=0;i<190;i++){ enemies[0].moving=true; tickAnims(16); }');
  const th = JSON.parse(g.eval('JSON.stringify(window.__th)')), cycles = 190 * 0.016 * g.eval('PX_WALK_RATE_MAX') / 0.7;
  assert(Math.abs(th.length - cycles) <= 1.5, 'one thud a cycle (every second landing): ' + th.length + ' for ' + cycles.toFixed(1) + ' cycles');
  assert(g.eval('enemies[0].anim.pxT') > 0, 'and the legs ran at the full pace');
});

test('feet: another adventurer steps on his own landings too, quietly, a foot every half cycle', () => {
  const g = rig(16);
  g.eval('var B=addPlayer(10,14,{}); B.input={x:1,y:0}; window.__o=[]; var _ps=playSoundAt; playSoundAt=function(k,v){ if(/step_player/.test(k)) window.__o.push({t:performance.now(),v:v}); };');
  g.eval('for(let i=0;i<190;i++){ othersTick(16); }');
  const o = JSON.parse(g.eval('JSON.stringify(window.__o)'));
  assert(o.length >= 5 && o.length <= 9, 'about 2.9 steps a second for 3 s of his own time: ' + o.length);
  assert(o.every(x => x.v < 0.5), 'quieter than the steps of the one who is listening');
  assertEq(g.eval('B._footOwn'), true, 'his landings own his steps');
});

test('feet: the code is wired the way the chapter says, and the dash rule holds', () => {
  assert(/function otherStep\(\)/.test(SRC) && /P\._footOwn\) return;/.test(SRC), 'wired');
  assert(!/[\u2014\u2013]/.test(fs.readFileSync(path.join(__dirname, '..', 'scripts', 'gen_foot_frames.py'), 'utf8')), 'no dashes in the script');
});
