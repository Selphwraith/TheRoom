'use strict';
// pressures_famine_hounds.test.js: Famine and the Hound (docs/HORNFALL_MASTER.md (ENDLESS_CLIMB_DESIGN), section 14)
const { createGame, makeStorage } = require('./env');
const { test, assert, assertEq } = require('./t');

const HELP = `globalThis.inV=(r,c)=>!!(vaultRect&&r>=vaultRect.r0&&r<=vaultRect.r1&&c>=vaultRect.c0&&c<=vaultRect.c1);
  globalThis.snap=()=>JSON.stringify({
    floorGold:items.filter(i=>i.type==='gold'&&!inV(i.r,i.c)&&!trapRoomAt(i.r,i.c)).length,
    floorPu:powerupItems.filter(p=>p.type!=='aegis'&&!inV(p.r,p.c)&&!trapRoomAt(p.r,p.c)).length,
    vaultGold:items.filter(i=>i.type==='gold'&&inV(i.r,i.c)).map(i=>[i.r,i.c,i.amount]),
    other:items.filter(i=>i.type!=='gold').map(i=>[i.type,i.r,i.c]),
    roomLoot:items.filter(i=>trapRoomAt(i.r,i.c)).map(i=>[i.type,i.r,i.c,i.amount||0]),
    aegis:powerupItems.filter(p=>p.type==='aegis').length, grid:JSON.stringify(grid).length, exit:[EXIT.r,EXIT.c]});`;
function maze(seed, forced) {
  const g = createGame({ seed });
  g.eval(`tier=5; totalRuns=45; _pressureForced=${JSON.stringify(forced)}; initGame(); ${HELP}`);
  return JSON.parse(g.eval('snap()'));
}

test('famine: less gold and fewer boons on the floor, richer vault gold, and nothing else moves', () => {
  let g0 = 0, g1 = 0, p0 = 0, p1 = 0, vaults = 0;
  for (let s = 0; s < 14; s++) {
    const a = maze(300 + s, []), b = maze(300 + s, [{ id: 'famine', s: 1 }]);
    g0 += a.floorGold; g1 += b.floorGold; p0 += a.floorPu; p1 += b.floorPu;
    assert(b.floorGold <= a.floorGold && b.floorPu <= a.floorPu, 'seed ' + s + ': never more');
    assertEq(JSON.stringify(b.other), JSON.stringify(a.other), 'seed ' + s + ': weapons, tools and the key are where they were');
    assertEq(JSON.stringify(b.roomLoot), JSON.stringify(a.roomLoot), 'seed ' + s + ': a trap room keeps its prize');
    assertEq(b.aegis, a.aegis, 'the rare Aegis is not taken');
    assertEq(b.grid, a.grid); assertEq(String(b.exit), String(a.exit));
    assertEq(b.vaultGold.length, a.vaultGold.length, 'no vault pile is removed');
    a.vaultGold.forEach((v, i) => { vaults++; assertEq(b.vaultGold[i][2], Math.round(v[2] * 1.5 / 5) * 5, 'vault pile times 1.5'); });
  }
  assert(g0 >= 20 && p0 >= 20, 'enough to judge: ' + g0 + ' piles, ' + p0 + ' boons');
  assert(g1 / g0 > 0.4 && g1 / g0 < 0.8, 'about 60 percent of the gold is left: ' + g1 + ' of ' + g0);
  assert(p1 / p0 > 0.4 && p1 / p0 < 0.8, 'about 60 percent of the boons: ' + p1 + ' of ' + p0);
  assert(vaults >= 10, 'vault piles looked at: ' + vaults);
});

test('famine: stronger means less on the floor and more in the vault', () => {
  const tot = [0, 0, 0, 0], vg = [0, 0, 0, 0];
  for (let s = 0; s < 10; s++) for (let st = 0; st <= 3; st++) {
    const m = maze(400 + s, st ? [{ id: 'famine', s: st }] : []);
    tot[st] += m.floorGold + m.floorPu; vg[st] += m.vaultGold.reduce((a, v) => a + v[2], 0);
  }
  assert(tot[0] > tot[1] && tot[1] > tot[2] && tot[2] > tot[3], 'floor: ' + tot);
  assert(vg[0] < vg[1] && vg[1] < vg[2] && vg[2] < vg[3], 'vault: ' + vg);
  assert(tot[3] > 0, 'never nothing at all: ' + tot[3]);
});

test('famine: a sealed exit still has its key, and the shop tells of the run to come', () => {
  const g = createGame({ seed: 420 });
  g.eval('tier=5; totalRuns=45; _pressureForced=[{id:"famine",s:3},{id:"sealed",s:1}]; initGame()');
  assert(g.eval(`exitLocked&&items.some(i=>i.type==='exitkey')`), 'the key is there');
  assertEq(g.eval('pressureRouteOk()'), true);
  // the shop: escape 60 is the first of depth 8, where Famine is new
  g.eval('_pressureForced=null; tier=5; totalRuns=60;');
  const lines = JSON.parse(g.eval('JSON.stringify(pressureShopLines())'));
  assertEq(lines.length, 2);
  assert(lines[0].startsWith('☠ NEXT RUN, DEPTH 8: ') && lines[0].includes('FAMINE'), lines[0]);
  assert(lines[1].startsWith('NEW: THE FLOOR HOLDS 40% LESS GOLD') && lines[1].includes('ANSWER: TAKE THE VAULT'), lines[1]);
  g.eval('totalRuns=62'); assertEq(g.eval('pressureShopLines().length'), 1, 'not new: one line');
  g.eval('totalRuns=20'); assertEq(g.eval('pressureShopLines().length'), 0, 'nothing before 25 escapes');
  g.eval('totalRuns=52; tier=4'); assertEq(g.eval('pressureShopLines().length'), 0, 'nothing below Tier V');
});

// ── The Hound ──
// A run with the Hound; every hunter is put far from the player (out of the 12 tiles they see by), still and with no scent
function hunt(seed, s, storage) {
  const g = createGame({ seed, storage });
  g.eval(`tier=5; totalRuns=45; syncProfileFromGame(); saveProfiles(); _pressureForced=[{id:"hounds",s:${s}}]; initGame();
    globalThis.HOWLS=0; const _ps=playSoundAt; playSoundAt=function(n){ if(n==='hound_howl') HOWLS++; };
    globalThis.far=function(){ const sp=floorTiles2x2().filter(([r,c])=>md(r,c,P.r,P.c)>=22); enemies.forEach((E,i)=>{ const t=sp[(i*37)%sp.length]; E.r=t[0];E.c=t[1];E.rx=tx(t[1]);E.ry=ty(t[0]);E.tx=E.rx;E.ty=E.ry;E.moving=false;E.scentR=-1;E.scentC=-1;E.cachedPath=[];E.stunned=false;E._howlUntil=0; }); };
    globalThis.H=function(){ return houndEnemy(); };
    globalThis.ai=function(E){ _enemyPathing=true; try{ minotaurAI(E,16); } finally { _enemyPathing=false; } };
    far();`);
  return g;
}

test('hound: one hunter is the Hound, the first Classic; a roster with none that hunts by scent is given one', () => {
  const g = hunt(500, 1);
  assert(g.eval('!!H()'), 'there is a Hound');
  assertEq(g.eval('enemies.filter(e=>houndIs(e)).length'), 1);
  assert(g.eval('houndFit(H().variant)'));
  if (g.eval('enemies.some(e=>e.variant==="classic")')) assertEq(g.eval('H().variant'), 'classic');
  const h = createGame({ seed: 501 });
  h.eval(`pickWardenVariants=function(n){ return Array(n).fill('blind').map((v,i)=>i%2?'tactician':v); }; tier=5; totalRuns=45; _pressureForced=[{id:"hounds",s:1}]; initGame()`);
  assertEq(h.eval('enemies[0].variant'), 'classic');
  assertEq(h.eval('houndEnemy()===enemies[0]'), true);
  // without the pressure nobody is
  const n = createGame({ seed: 502 }); n.eval('tier=5; totalRuns=24; initGame()');
  assertEq(n.eval('enemies.some(e=>houndIs(e))'), false);
});

test('hound: he leaves a trail as he walks, it ages out, and the shadow wipes it', () => {
  const g = hunt(510, 1);
  g.clearEnemies();
  g.eval(`(function(){ const st=pressureGet('hounds').st; P.r=5;P.c=5; houndTrailMark(); pressureTick(5000); P.c=6; houndTrailMark(); })()`);
  assertEq(g.eval('Object.keys(pressureGet("hounds").st.trail).length'), 2);
  g.eval('for(let i=0;i<17;i++) pressureTick(1000)'); // 22 s after the first tile, 17 after the second
  assertEq(g.eval('JSON.stringify(Object.keys(pressureGet("hounds").st.trail).map(Number))'), g.eval('JSON.stringify([5*COLS+6])'), 'the first tile is older than 20 s and is gone');
  g.eval(`activePowerups.push({type:'shadow',timeLeft:5000,totalTime:5000,def:POWERUPS.shadow}); pressureTick(100)`);
  assertEq(g.eval('Object.keys(pressureGet("hounds").st.trail).length'), 0, 'the shadow wipes it');
  g.eval('P.c=7; houndTrailMark()');
  assertEq(g.eval('Object.keys(pressureGet("hounds").st.trail).length'), 0, 'and he leaves none while it lasts');
});

test('hound: it crosses his trail, howls and stands, then comes; another hunter on the same trail does not', () => {
  const g = hunt(520, 1);
  assert(g.eval('md(H().r,H().c,P.r,P.c)>12'), 'the Hound is out of sight');
  // nothing near it: it does not know
  g.eval('ai(H())');
  assertEq(g.eval('H().scentR'), -1);
  assertEq(g.eval('HOWLS'), 0);
  // he walked two tiles from where the Hound now stands, ten seconds ago
  g.eval(`(function(){ const st=pressureGet('hounds').st, E=H(); st.trail[(E.r+3)*COLS+E.c]=st.ms; pressureTick(10000); })()`);
  // a different hunter standing right there smells nothing
  const other = g.eval('enemies.findIndex(e=>!houndIs(e)&&houndFit(e.variant))');
  if (other >= 0) {
    g.eval(`(function(){ const E=enemies[${other}], Hd=H(); E.r=Hd.r;E.c=Hd.c+3; ai(E); })()`);
    assertEq(g.eval(`enemies[${other}].scentR`), -1, 'only the Hound follows a trail');
  }
  g.eval('H().moving=false; ai(H())');
  assertEq(g.eval('HOWLS'), 1, 'it howls');
  assertEq(g.eval('[H().scentR,H().scentC].join()'), g.eval('[P.r,P.c].join()'), 'and has his scent');
  assert(g.eval('H()._howlUntil>performance.now()'), 'it stands first');
  g.eval('H().moving=false; H().cachedPath=[]; ai(H()); ai(H())');
  assertEq(g.eval('H().moving'), false, 'still standing during the howl');
  assertEq(g.eval('HOWLS'), 1, 'one howl');
  g.clock.advance(1700);
  g.eval('ai(H())');
  assert(g.eval('H().moving||H().cachedPath.length>0'), 'then it comes');
});

test('hound: a trail older than its life, or a trail under the shadow, is not followed; a longer life at higher strength', () => {
  assertEq(createGame({ seed: 1 }).eval('JSON.stringify(HOUND_TRAIL)'), '[0,20,35,50]');
  const g = hunt(530, 1);
  g.eval(`(function(){ const st=pressureGet('hounds').st, E=H(); st.trail[(E.r+2)*COLS+E.c]=st.ms; st.pr=1e12; st.ms+=21000; })()`); // 21 s old, not yet swept
  g.eval('ai(H())'); assertEq(g.eval('HOWLS'), 0, 'too old on strength I');
  const g2 = hunt(530, 2);
  g2.eval(`(function(){ const st=pressureGet('hounds').st, E=H(); st.trail[(E.r+2)*COLS+E.c]=st.ms; st.pr=1e12; st.ms+=21000; })()`);
  g2.eval('ai(H())'); assertEq(g2.eval('HOWLS'), 1, 'still fresh on strength II');
  const g3 = hunt(531, 3);
  g3.eval(`(function(){ const st=pressureGet('hounds').st, E=H(); st.trail[(E.r+2)*COLS+E.c]=st.ms; activePowerups.push({type:'shadow',timeLeft:5000,totalTime:5000,def:POWERUPS.shadow}); })()`);
  g3.eval('ai(H())'); assertEq(g3.eval('HOWLS'), 0, 'the shadow hides him');
  // three tiles off the trail is out of its nose
  const g4 = hunt(532, 1);
  g4.eval(`(function(){ const st=pressureGet('hounds').st, E=H(); st.trail[(E.r+1+3)*COLS+E.c]=st.ms; })()`);
  g4.eval('ai(H())'); assertEq(g4.eval('HOWLS'), 0, 'not from three tiles');
});

test('hound: a trail up to 24 tiles off draws it there, and it follows the freshest end', () => {
  const g = hunt(535, 1);
  // two trail tiles in reach, the further one fresher; one beyond eight tiles, fresher still
  g.eval(`(function(){ const st=pressureGet('hounds').st, E=H(); st.ms=10000;
    globalThis.A=[E.r+4,E.c]; globalThis.B=[E.r+14,E.c+3]; globalThis.C=[E.r+26,E.c+3];
    st.trail[A[0]*COLS+A[1]]=4000; st.trail[B[0]*COLS+B[1]]=6000; st.trail[C[0]*COLS+C[1]]=9000; E.lastKnownR=-1; E.lastKnownC=-1; })()`);
  g.eval('houndSeek(H())');
  assertEq(g.eval('[H().lastKnownR,H().lastKnownC].join()'), g.eval('B.join()'), 'the freshest tile within 24');
  assertEq(g.eval('HOWLS'), 0, 'going to look is not yet having his scent');
  // nothing in reach: it wanders as before
  const h = hunt(536, 1);
  h.eval(`(function(){ const st=pressureGet('hounds').st, E=H(); st.trail[(E.r+30)*COLS+E.c]=st.ms; E.lastKnownR=-1; houndSeek(E); })()`);
  assertEq(h.eval('H().lastKnownR'), -1);
  // a Bruiser is never the Hound (it does not go to look)
  assertEq(h.eval('houndFit("bruiser")||houndFit("blind")||houndFit("tactician")'), false);
  assertEq(h.eval('houndFit("classic")&&houndFit("scout")'), true);
});

test('hound: when it sees him it howls and stands first too; another hunter just comes', () => {
  const g = hunt(538, 1);
  const other = g.eval('enemies.findIndex(e=>!houndIs(e)&&houndFit(e.variant))');
  g.eval(`(function(){ const sp=floorTiles2x2().filter(([r,c])=>{ const d=md(r,c,P.r,P.c); return d>=6&&d<=10; }); globalThis.NEAR=sp; const E=H(); E.r=sp[0][0];E.c=sp[0][1];E.rx=tx(E.c);E.ry=ty(E.r);E.moving=false; })()`);
  g.eval('ai(H())');
  assertEq(g.eval('HOWLS'), 1);
  assert(g.eval('H()._howlUntil>performance.now()'), 'it stands');
  assertEq(g.eval('H().scentR'), g.eval('P.r'));
  if (other >= 0) {
    g.eval(`(function(){ const E=enemies[${other}], t=NEAR[NEAR.length-1]; E.r=t[0];E.c=t[1];E.rx=tx(E.c);E.ry=ty(E.r);E.moving=false; ai(E); })()`);
    assertEq(g.eval(`enemies[${other}].scentR`), g.eval('P.r'), 'the other has his scent by sight, as ever');
    assertEq(g.eval(`!!enemies[${other}]._howlUntil`), false, 'with no howl and no wait');
    assertEq(g.eval('HOWLS'), 1);
  }
  g.clock.advance(1700); g.eval('ai(H()); ai(H())');
  assertEq(g.eval('HOWLS'), 1, 'once it has his scent it does not howl again');
});

test('hound: a stun holds it twice as long as another hunter', () => {
  const g = hunt(540, 1);
  const other = g.eval('enemies.findIndex(e=>!houndIs(e))');
  assert(other >= 0, 'there is another hunter');
  g.eval(`stunEnemy(H(),1000,'test'); stunEnemy(enemies[${other}],1000,'test')`);
  assertEq(g.eval('H().stunTimer'), 2 * g.eval(`enemies[${other}].stunTimer`));
});

test('hound: the trail, the clock and which hunter it is come back after a restart', () => {
  const storage = makeStorage();
  const g1 = hunt(550, 2, storage);
  g1.eval(`(function(){ const st=pressureGet('hounds').st; pressureTick(4000); P.r=P.spawnR||P.r; houndTrailMark(); st.trail[7*COLS+9]=st.ms-1000; })()`);
  const hi = g1.eval('H(); pressureGet("hounds").st.hi'), ms = g1.eval('pressureGet("hounds").st.ms'), tr = g1.eval('JSON.stringify(pressureGet("hounds").st.trail)');
  assert(hi >= 0);
  g1.eval('saveRunState(true)');
  const g2 = createGame({ seed: 999, storage });
  g2.eval('_pressureForced=[{id:"hounds",s:2}]; restoreRun()');
  assertEq(g2.eval('pressureGet("hounds").st.ms'), ms);
  assertEq(g2.eval('JSON.stringify(pressureGet("hounds").st.trail)'), tr);
  assertEq(g2.eval('enemies.indexOf(houndEnemy())'), hi, 'the same hunter is the Hound');
  assertEq(g2.eval('houndEnemy().variant'), g1.eval('H().variant'));
});

test('hound: its howl is a sound with a stand-in and a row in the sound list', () => {
  const g = createGame({ seed: 560 });
  assertEq(g.eval('SOUND_FILES.hound_howl'), 'sounds/hound_howl.mp3');
  assertEq(g.eval('typeof SOUND_STANDIN.hound_howl'), 'function');
  const doc = require('fs').readFileSync(require('path').join(__dirname, '..', 'docs', 'HORNFALL_MASTER.md'), 'utf8');
  assert(doc.includes('`hound_howl.mp3`'));
});
