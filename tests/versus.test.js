'use strict';
// versus.test.js: four adventurers against four Minotaurs, bots in every other seat (MULTIPLAYER_DESIGN step 1b)
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');
const run = (g, ms) => { for (let t = 0; t < ms && g.eval('phase') === 'PLAY'; t += 16) g.tick(16); };
const TEXT = '(function w(el){ let s=String(el.textContent||"")+" "+String(el._innerHTML||el.innerHTML||""); for(const c of (el.children||[])) s+=" "+w(c); return s; })';
function match(seed, opts) { const g = createGame({ seed }); g.eval('gold=77; totalRuns=3; tier=1; score=5;'); g.eval('vsStart(' + JSON.stringify(opts || {}) + ')'); return g; }

test('versus: it opens on the merchant, with the same allowance for everyone and nothing from the profile', () => {
  const g = match(600);
  assertEq(g.eval('phase'), 'VS'); assertEq(g.eval('VS.round'), 0);
  assert(g.eval('VS.teams.every(t=>t.m.length===4)'), 'four seats a side');
  assertEq(g.eval('VS.teams[0].m[0].gold'), g.eval('VS_GOLD_START'));
  assert(g.eval('VS.teams[0].m.filter(m=>!m.bot).length===1&&VS.teams[1].m.every(m=>m.bot)'), 'one person, seven bots');
  const t = g.eval(TEXT + '(document.getElementById("ov"))');
  assert(/THE MERCHANT/.test(t) && /YOU PLAY AN ADVENTURER/.test(t), 'the stop names my side');
});

test('versus: round 1 is four adventurers (me and three bots) against four red Minotaurs; a sealed exit, the trap rooms', () => {
  const g = match(601); g.eval('vsNextRound()');
  assertEq(g.eval('phase'), 'PLAY'); assertEq(g.eval('VS.round'), 1);
  assertEq(g.eval('players.length'), 4); assertEq(g.eval('enemies.length'), 4);
  assert(g.eval('ME===players[0]&&!ME.bot&&players.slice(1).every(p=>p.bot)'), 'I am seat 0');
  assert(g.eval('enemies.every(e=>e.variant==="classic"&&!e._human)'), 'everyone starts as the Classic');
  assert(g.eval('exitLocked&&items.filter(i=>i.type==="exitkey").length===1&&trapRooms.length>=2'), 'a sealed exit, one key, two trap rooms or three');
  assert(g.eval('enemies.every(e=>md(e.r,e.c,ME.r,ME.c)>=8)'), 'no Minotaur starts on top of us');
});

test('versus: the Minotaurs wait out the head start', () => {
  const g = match(602, { auto: true }); g.eval('vsNextRound()');
  const e0 = g.eval('JSON.stringify(enemies.map(e=>[e.r,e.c]))');
  run(g, 5000);
  assertEq(g.eval('JSON.stringify(enemies.map(e=>[e.r,e.c]))'), e0, 'still standing at 5 s');
  run(g, 9000);
  assert(g.eval('JSON.stringify(enemies.map(e=>[e.r,e.c]))') !== e0, 'moving after the head start');
});

test('versus: the hint disc always holds the exit, and each shrink sits inside the last', () => {
  for (const seed of [603, 604, 605, 606]) {
    const g = match(seed, { auto: true }); g.eval('vsNextRound()');
    const ok = g.eval(`(function(){ let d=VS.disc; const inD=x=>Math.hypot(EXIT.r-x.r,EXIT.c-x.c)<=x.rad+1e-6;
      if(!inD(d)) return 'exit not in first disc';
      for(let i=0;i<2;i++){ const n=vsDiscAround(EXIT.r,EXIT.c,d.rad*VS_DISC_SHRINK,d);
        if(!inD(n)) return 'exit not in shrink '+i; if(Math.hypot(n.r-d.r,n.c-d.c)>d.rad-n.rad+1e-6) return 'shrink '+i+' pokes out'; d=n; }
      return 'ok'; })()`);
    assertEq(ok, 'ok', 'seed ' + seed);
  }
  // the exit is not parked at the middle: over many draws its offset from the centre varies widely
  const g = match(607, { auto: true }); g.eval('vsNextRound()');
  const far = g.eval('(function(){ let n=0; for(let i=0;i<200;i++){ const d=vsDiscAround(30,35,10,null); if(Math.hypot(30-d.r,35-d.c)>5) n++; } return n; })()');
  assert(far > 100, 'more than half the draws put the exit in the outer part of the disc: ' + far);
});

test('versus: a bot Minotaur thinks the exit is somewhere in the disc, not where it is; the real one is put back', () => {
  const g = match(608, { auto: true }); g.eval('vsNextRound()');
  g.eval('var _gx=[]; var _real=[EXIT.r,EXIT.c]; var _m=minotaurAI; minotaurAI=function(E,dt){ _gx.push([EXIT.r,EXIT.c]); return _m(E,dt); };');
  run(g, 14000);
  assert(g.eval('_gx.length>10'), 'the AI ran');
  assert(g.eval('_gx.every(s=>Math.hypot(s[0]-VS.disc.r,s[1]-VS.disc.c)<=VS.disc.rad+1.5)'), 'every believed exit is in the disc');
  assert(g.eval('VS.minoKnows||_gx.some(s=>s[0]!==_real[0]||s[1]!==_real[1])'), 'and it is not simply the real one');
  assertEq(g.eval('JSON.stringify([EXIT.r,EXIT.c])'), g.eval('JSON.stringify(_real)'), 'the real exit is untouched');
});

test('versus: caught means a cell, not the end; a teammate who stands by for 3 s frees him; the capture still costs', () => {
  const g = match(609); g.eval('vsNextRound()'); g.clearEnemies(); g.eval('enemies.forEach(e=>{e.alive=true;e.stunned=true;e.stunTimer=1e9;})');
  g.eval('var B=players[1]; B.bot=false; B.hp=1; usePlayer(B); killPlayer("CAUGHT BY THE MINOTAUR"); usePlayer(ME);');
  assert(g.eval('B.captive&&B.out&&!B.alive&&!!B.cell'), 'held in a cell');
  assertEq(g.eval('phase'), 'PLAY'); assertEq(g.eval('VS.caps'), 1);
  assert(g.eval('md(B.cell.r,B.cell.c,EXIT.r,EXIT.c)>=10||B.cell.vault'), 'the cell is away from the exit');
  g.eval('players.slice(2).forEach(p=>{p.bot=false;}); ME.r=B.cell.r; ME.c=B.cell.c; ME.rx=B.rx; ME.ry=B.ry;');
  run(g, 2000); assert(g.eval('B.captive&&B.resT>1500'), 'not yet');
  run(g, 1500);
  assert(g.eval('!B.captive&&B.alive&&!B.out&&B.hp===1'), 'free again');
  assertEq(g.eval('VS.rescues'), 1);
  const s = g.eval('JSON.stringify(vsScoreRound().pts)');
  g.eval('VS.caps=0; VS.rescues=0'); const s0 = g.eval('JSON.stringify(vsScoreRound().pts)');
  assertEq(JSON.parse(s)[0], JSON.parse(s0)[0], 'a capture (minus 15) and its rescue (plus 15) cancel for the adventurers');
  assertEq(JSON.parse(s)[1], JSON.parse(s0)[1] + 20, 'and the Minotaurs keep 20 for the capture');
});

test('versus: a captive nobody frees is lost after 90 s, and when I am taken the round goes on', () => {
  const g = match(610); g.eval('vsNextRound()'); g.clearEnemies(); g.eval('enemies.forEach(e=>{e.alive=true;e.stunned=true;e.stunTimer=1e9;})');
  g.eval('players.slice(1).forEach(p=>{p.bot=false;}); killPlayer("CAUGHT BY THE MINOTAUR");');
  assert(g.eval('ME.captive&&phase==="PLAY"'), 'I am held and it is still the round');
  g.tick(16);
  assert(g.eval('vsWatching()&&viewActor()!==ME&&playerIn(viewActor())'), 'I watch a teammate');
  g.eval('ME.capT=VS_LOST_MS-100'); run(g, 400);
  assert(g.eval('!ME.captive&&ME.lost'), 'lost for the round');
});

test('versus: points are for escaping and for how close the rest came; the Minotaurs get what was denied', () => {
  const g = match(611); g.eval('vsNextRound()');
  g.eval(`players[0].startD=100; players[0].minD=25;  // came three quarters of the way
          players[1].escaped=true; players[1].pts=120; players[1].first=true;
          players[2].escaped=true; players[2].pts=100;
          players[3].startD=80; players[3].minD=80; VS.caps=2; VS.rescues=1;`);
  const r = g.eval('vsScoreRound()');
  assertEq(r.rows[0].pts, 45); assertEq(r.rows[3].pts, 0);
  assertEq(r.pts[0], 45 + 120 + 100 + 0 + 15 - 30, 'adventurers');
  assertEq(r.pts[1], (100 - 45) + 0 + 0 + 100 + 40, 'Minotaurs: denial and captures');
});

test('versus: a round ends when everyone is accounted for, pays everyone, and gives the side behind a little more', () => {
  const g = match(612); g.eval('vsNextRound()');
  g.eval('players.forEach(p=>{ p.alive=false; p.out=true; p.lost=true; }); gold=430;');
  g.tick(16);
  assertEq(g.eval('phase'), 'VS'); assertEq(g.eval('VS.history.length'), 1);
  assert(g.eval('VS.total[0]<VS.total[1]'), 'we are behind');
  assertEq(g.eval('VS.teams[0].m[0].gold'), 430 + g.eval('VS_GOLD_STOP') + g.eval('VS_GOLD_CATCHUP'));
  assert(/YOU PLAY A MINOTAUR/.test(g.eval(TEXT + '(document.getElementById("ov"))')), 'next round I am a Minotaur');
});

test('versus: the merchant sells perks to an adventurer and abilities to a Minotaur; kinds open by round and are free', () => {
  const g = match(613);
  assert(g.eval('vsBuy("startSpeed")'), 'a perk for round 1'); assert(!g.eval('vsBuy("startSpeed")'), 'not twice');
  assert(!g.eval('vsBuy("rush")'), 'no Minotaur ability while my next side is adventurer');
  const left = g.eval('VS.teams[0].m[0].gold'); assertEq(left, 400 - 100);
  g.eval('vsNextRound()'); assert(g.eval('ME.perks.startSpeed===true'), 'I spawn with it');
  g.eval('players.forEach(p=>{ p.alive=false; p.out=true; p.lost=true; });'); g.tick(16);
  assert(g.eval('!vsPickKind("bruiser")&&!vsPickKind("scout")'), 'not open yet for round 2');
  assert(g.eval('vsPickKind("tactician")'), 'the Tactician opens in round 2');
  const g0 = g.eval('VS.teams[0].m[0].gold');
  assert(g.eval('vsBuy("far")'), 'an ability'); assertEq(g.eval('VS.teams[0].m[0].gold'), g0 - 150);
  assert(!g.eval('vsBuy("xray")'), 'no adventurer perk now');
  g.eval('vsNextRound()');
  assert(g.eval('VS.myMino&&VS.myMino._human&&VS.myMino.variant==="tactician"'), 'I steer a Tactician');
  assertEq(g.eval('VS.myMino.vDef.visionRadius'), g.eval('VARIANTS.tactician.visionRadius') + 3, 'Far Sight: 3 tiles more');
  assert(g.eval('ME.ghost&&players.length===4&&players.every(p=>p.bot)&&players.indexOf(ME)<0'), 'all four adventurers are bots; I am not one of them');
});

test('versus: steering a Minotaur, I see an adventurer only inside the notice distance, and never the exit', () => {
  const g = match(614); g.eval('vsNextRound()'); g.eval('players.forEach(p=>{ p.alive=false; p.out=true; p.lost=true; });'); g.tick(16); g.eval('vsNextRound()');
  g.eval('var E=VS.myMino, A=players[0]; A.r=E.r; A.c=E.c+5;');
  assert(g.eval('vsMinoSees(A)'), '5 tiles: noticed, wall or no wall');
  g.eval('A.c=E.c+30'); assert(!g.eval('vsMinoSees(A)'), '30 tiles: not seen');
  g.eval('VS.stoneUntil=VS.t+5000'); assert(g.eval('vsMinoSees(A)'), 'the Tracker\\u0027s Stone shows him'); g.eval('VS.stoneUntil=0');
  g.eval('A.c=E.c+5; usePlayer(A); activePowerups.push({type:"shadow",timeLeft:9000,totalTime:9000}); usePlayer(ME);');
  assert(!g.eval('vsMinoSees(A)'), 'the Shadow powerup hides him, as from the NPC');
  assert(g.eval('!losOn()||losSees(0,0)===true'), 'no fog for a Minotaur');
  g.eval('var _fills=0; var _cg=ctx.createRadialGradient; ctx.createRadialGradient=function(){ _fills++; return _cg.apply(ctx,arguments); }; drawExit();');
  assertEq(g.eval('_fills'), 0, 'the exit is not drawn for a Minotaur who has not found it');
  // standing on it does not give it away, to the person or to the bots
  g.eval('VS.t=VS_HEAD_MS+1; for(const e of enemies){ e.r=EXIT.r; e.c=EXIT.c; e.rx=tx(e.c); e.ry=ty(e.r); e.stunned=true; e.stunTimer=9e9; }');
  for (let i = 0; i < 60; i++) g.tick(16);
  assertEq(g.eval('VS.minoKnows'), false, 'a Minotaur on the exit does not find it');
  g.eval('_fills=0; drawExit();'); assertEq(g.eval('_fills'), 0, 'and it is still not drawn');
  assert(g.eval('!!VS.disc&&VS.disc.rad>=6'), 'the hint disc is all they have');
});

test('versus: a Minotaur that stays in one place for 25 s turns weary and slow, and recovers by moving on', () => {
  const g = match(615, { auto: true }); g.eval('vsNextRound()');
  g.eval('var E=enemies[0]; VS.t=VS_HEAD_MS+1; E._wA={r:E.r,c:E.c}; E._wT=VS_WEARY_MS-50; E.stunned=true; E.stunTimer=1e9;');
  g.tick(16); assert(!g.eval('E._weary'), 'a stunned Minotaur is not counted');
  g.eval('E.stunned=false; var _r=E.r,_c=E.c;'); 
  for (let i = 0; i < 10 && !g.eval('E._weary'); i++) { g.eval('E.r=_r;E.c=_c;'); g.tick(16); }
  assert(g.eval('E._weary'), 'weary'); assertEq(g.eval('vsMinoRate(E)'), g.eval('VS_WEARY_RATE'));
  g.eval('E.r=E._wA.r+8; vsTick(16)');
  assert(!g.eval('E._weary'), 'fresh again 8 tiles on'); assertEq(g.eval('vsMinoRate(E)'), 1);
});

test('versus: the sides swap every round and the match ends after the last with a winner', () => {
  const g = match(616, { auto: true });
  const sides = [];
  for (let r = 1; r <= 4; r++) {
    g.eval('vsNextRound()'); sides.push(g.eval('VS.advTeam'));
    g.eval('players.forEach((p,i)=>{ p.alive=false; p.out=true; p.lost=true; p.minD=p.startD*(i/4); });'); g.tick(16);
    assertEq(g.eval('phase'), 'VS');
  }
  assertEq(sides.join(''), '0101');
  assertEq(g.eval('VS.history.length'), 4);
  assert(/VICTORY|DEFEAT|A DRAW/.test(g.eval(TEXT + '(document.getElementById("ov"))')), 'the last screen names the result');
  g.eval('vsNextRound()'); assertEq(g.eval('VS.round'), 4, 'no fifth round');
});

test('versus: leaving the match puts the profile back exactly', () => {
  const g = match(617); g.eval('vsNextRound()'); g.eval('addGold(55)');
  g.eval('vsLeave()');
  assertEq(g.eval('JSON.stringify([gold,totalRuns,tier,score,vsMode,VS,players.length])'), JSON.stringify([77, 3, 1, 5, false, null, 1]));
  assert(g.eval('ME===P&&players[0]===P&&!P.ghost'), 'one player again');
});

test('versus: whole rounds of bots against bots finish without an error, on both sides', () => {
  const g = match(618, { auto: true });
  g.eval('var _errs=0; var _cl=crashLog; crashLog=function(){ _errs++; return _cl.apply(null,arguments); };');
  for (let r = 0; r < 2; r++) {
    g.eval('vsNextRound()');
    for (let i = 0; i < 24000 && g.eval('phase') === 'PLAY'; i++) g.tick(16);
    assertEq(g.eval('phase'), 'VS', 'round ' + (r + 1) + ' ended');
  }
  assertEq(g.eval('_errs'), 0, 'no caught errors');
  assert(g.eval('VS.history.every(h=>h.rows.length===4&&h.pts[0]+h.pts[1]>0)'), 'both rounds scored');
});

test('versus and Hunter Mode: FIRE swings what the Minotaur carries; INTERACT is the ability', () => {
  const g = match(620); g.eval('vsNextRound()'); g.eval('players.forEach(p=>{ p.alive=false; p.out=true; p.lost=true; });'); g.tick(16);
  g.eval('vsBuy("rush")'); g.eval('vsNextRound()');
  g.eval('var E=VS.myMino; VS.t=VS_HEAD_MS+1; var _snd=[]; var _ps=playSoundAt; playSoundAt=function(n){ _snd.push(n); return _ps.apply(null,arguments); };');
  g.eval('playerFire(0)');
  assert(g.eval('_snd.indexOf("melee_swing")>=0'), 'a swing is heard');
  assert(!g.eval('(E._rushUntil||0)>VS.t'), 'FIRE no longer spends the rush');
  const n = g.eval('_snd.length'); g.eval('playerFire(0)');
  assertEq(g.eval('_snd.length'), n, 'not twice within the swing time');
  g.eval('playerInteract()'); assert(g.eval('E._rushUntil>VS.t'), 'INTERACT is the Bull Rush');
  // a Scout looses a real bolt the way it faces
  g.eval('E.weapon={r:-1,c:-1,type:"xbow",def:WEAPONS.xbow}; E.shootCooldown=0; E._swingAt=-1e9; E.dir8="right"; E.dir="right"; projectiles.length=0; playerFire(0);');
  assert(g.eval('projectiles.length===1&&projectiles[0].owner==="enemy"&&Math.abs(projectiles[0].angle)<0.01'), 'a bolt flies east');
  assertEq(g.eval('E.shootCooldown'), 2000);
});

test('Hunter Mode: FIRE is an attack too. A bolt that reaches the prey, or a swing that lands, ends the hunt', () => {
  let g = createGame({ seed: 621 });
  g.eval('getActiveProfile().highScore=30000; startHunterRun("scout")');
  assert(g.eval('hunterMode&&enemies[0]._human'), 'hunting');
  g.eval('var E=enemies[0]; E.shootCooldown=0; E.dir8="right"; E.dir="right"; projectiles.length=0; playerFire(0);');
  assert(g.eval('projectiles.length===1&&projectiles[0].byHand===true'), 'a bolt');
  g.eval('projectiles[0].x=P.rx; projectiles[0].y=P.ry; projectiles[0].speed=0;'); g.tick(16);
  assert(!g.eval('hunterMode'), 'the hunt is over'); assert(/SHOT IT DOWN/.test(g.eval('document.getElementById("ov").innerHTML||document.getElementById("ov")._innerHTML')), 'and won');
  g = createGame({ seed: 626 });
  g.eval('getActiveProfile().highScore=30000; startHunterRun("classic")');
  g.eval('var E=enemies[0]; E.dir8="right"; E.dir="right"; P.r=E.r; P.c=E.c+2; P.rx=tx(P.c); P.ry=ty(P.r); grid[P.r][P.c]=FLOOR; grid[E.r][E.c+1]=FLOOR; var _far=false;');
  g.eval('E.dir8="left"; E.dir="left"; playerFire(0);'); assert(g.eval('hunterMode'), 'a swing the other way misses');
  g.eval('E._swingAt=-1e9; E.dir8="right"; E.dir="right"; playerFire(0);');
  assert(!g.eval('hunterMode'), 'a swing at him lands and wins the hunt');
});

test('versus: a swing strikes the adventurer in front and in reach, by the HP rules, and not through a wall', () => {
  const g = match(627); g.eval('vsNextRound()'); g.eval('players.forEach(p=>{ p.alive=false; p.out=true; p.lost=true; });'); g.tick(16); g.eval('vsNextRound()');
  g.eval('var E=VS.myMino, A=players[0], B=players[1]; VS.t=VS_HEAD_MS+1; E.dir8="right"; E.dir="right"; players.forEach(p=>{p.bot=false; p.r=1; p.c=1; p.rx=tx(1); p.ry=ty(1);});');
  g.eval('for(let k=1;k<=3;k++){ grid[E.r][E.c+k]=FLOOR; grid[E.r-1][E.c+k]=FLOOR; } invalidateFloorCache(); A.hp=2; A.r=E.r; A.c=E.c+2; A.rx=tx(A.c); A.ry=ty(A.r);');
  assert(g.eval('minoStrike(E)===A'), 'in reach, in front');
  g.eval('playerFire(0)'); assert(g.eval('A.alive&&A.hp===1&&P===ME'), 'the first swing wounds (he had 2 HP)');
  g.eval('A.invincible=false; E._swingAt=-1e9; playerFire(0)');
  assert(g.eval('A.captive&&VS.caps===1'), 'the second takes him to a cell');
  g.eval('B.r=E.r; B.c=E.c+4; B.rx=tx(B.c); B.ry=ty(B.r);'); assert(g.eval('minoStrike(E)===null'), 'four tiles off is out of reach');
  g.eval('B.c=E.c+2; B.rx=tx(B.c); E.dir8="left"; E.dir="left";'); assert(g.eval('minoStrike(E)===null'), 'behind it is not struck');
  g.eval('E.dir8="right"; E.dir="right"; grid[E.r][E.c+1]=WALL; grid[E.r-1][E.c+1]=WALL; invalidateFloorCache();'); assert(g.eval('minoStrike(E)===null'), 'not through a wall');
});

test('a Minotaur a person steers does not catch by touch: standing on an adventurer or walking at him does nothing', () => {
  const g = match(629); g.eval('vsNextRound()'); g.eval('players.forEach(p=>{ p.alive=false; p.out=true; p.lost=true; });'); g.tick(16); g.eval('vsNextRound()');
  g.eval('var E=VS.myMino, A=players[0]; VS.t=VS_HEAD_MS+1; players.forEach(p=>{p.bot=false;}); A.invincible=false; A.hp=3; A.r=E.r; A.c=E.c; A.rx=E.rx; A.ry=E.ry;');
  g.tick(500);
  assert(g.eval('A.alive&&A.hp===3&&VS.caps===0'), 'on top of him, he is not hurt or taken');
  g.eval('for(const dd of [[0,1],[1,0],[0,-1],[-1,0]]){ if(wk2x2(E.r+dd[0],E.c+dd[1])){ startEnemyMove(E,E.r+dd[0],E.c+dd[1]); break; } }'); g.tick(500);
  assert(g.eval('A.alive&&A.hp===3&&VS.caps===0'), 'walking at him is not enough either');
});

test('a Minotaur that stands too long on one tile lets that adventurer be for a while, and turns to another', () => {
  const g = match(630); g.eval('vsNextRound()');
  g.eval('var E=enemies[1], A=players[0], B=players[1]; VS.t=VS_HEAD_MS+1000; E._prey=A; A.alive=true;B.alive=true;A.out=false;B.out=false; E.scentR=A.r; E.scentC=A.c;');
  for (let i = 0; i < 80; i++) g.eval('VS.t+=100; vsCampCheck(E)');
  assert(g.eval('vsGaveUp(E,A)&&E._prey===null&&E.scentR===-1'), 'after VS_CAMP_MS it lets him be');
  g.eval('E.r=A.r+1; E.c=A.c; B.r=A.r+9; B.c=A.c+9;');
  assert(g.eval('(function(){ const q=preyOf(E); return q!==A&&playerIn(q); })()'), 'and goes for another adventurer, though he is farther');
  g.eval('players.forEach(q=>{ if(q!==A){ q.alive=false; q.out=true; } });'); assert(g.eval('preyOf(E)===A'), 'with no other in the maze it has him again');
  g.eval('VS.t+=VS_GIVEUP_MS+1'); assert(!g.eval('vsGaveUp(E,A)'), 'and it may come back later');
  g.eval('E._campK=null; E.r=5; E.c=5; E._prey=A; vsCampCheck(E); VS.t+=VS_CAMP_MS*2; vsCampCheck(E);');
  assert(g.eval('!E._giveUp||!vsGaveUp(E,A)||E._giveUp.until<=VS.t'), 'a long gap between asks (stunned, paused) is not counted as standing');
});

test('while I am out and watching, the world runs at the speed I played at, not faster', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'labyrinth.html'), 'utf8');
  assert(!/VS_WATCH_EXTRA/.test(src), 'no fast-forward number is left');
  assert(/if\(phase==='PLAY'\)\{ if\(!veilFrozen\(ts\)\) update\(sdt\); if\(phase==='PLAY'\) drawAll\(\);/.test(src), 'the loop steps the world once a frame, for everyone (not at all under a loading picture)');
});

test('a Minotaur a person steers turns to face a wall it cannot walk into', () => {
  const g = createGame({ seed: 632 }); g.eval('getActiveProfile().highScore=30000; startHunterRun("classic")');
  g.eval('var E=enemies[0]; E.moving=false; var _d=null; for(const v of [["arrowleft",0,-1,"left"],["arrowright",0,1,"right"],["arrowup",-1,0,"up"],["arrowdown",1,0,"down"]]){ if(!wk2x2(E.r+v[1],E.c+v[2])){ _d=v; break; } }');
  if (!g.eval('!!_d')) { g.eval('grid[E.r][E.c+1]=WALL; grid[E.r-1][E.c+1]=WALL; invalidateFloorCache(); _d=["arrowright",0,1,"right"];'); }
  g.eval('E.dir8=_d[3]==="left"?"right":"left"; E.dir=E.dir8; var _r=E.r,_c=E.c; KEYS[_d[0]]=true; humanMinotaurStep(E); KEYS[_d[0]]=false;');
  assert(g.eval('E.r===_r&&E.c===_c&&!E.moving'), 'it does not move');
  assertEq(g.eval('getDir8Enemy(E)'), g.eval('_d[3]'), 'but it faces the wall');
});

test('the head start is shown: whoever steers a Minotaur is told why it stands, with the seconds left', () => {
  const g = match(633); g.eval('vsNextRound()'); g.eval('players.forEach(p=>{ p.alive=false; p.out=true; p.lost=true; });'); g.tick(16); g.eval('vsNextRound()');
  assert(g.eval('!!VS.myMino'), 'I steer a Minotaur');
  g.eval('var _t=[]; var _st=showToast; showToast=function(m){ _t.push(String(m)); };'); g.tick(1200);
  assert(/HEAD START\. YOU MOVE IN \d+/.test(g.eval('_t.join("|")')), 'a toast with the seconds: ' + g.eval('_t.join("|")'));
  assert(/YOU MOVE IN \d+s/.test(g.eval('vsStatus()')), 'and the status bar counts down');
  g.eval('VS.t=VS_HEAD_MS-20; _t.length=0;'); g.tick(100);
  assert(/GO\. HUNT THEM/.test(g.eval('_t.join("|")')) && !/YOU MOVE IN/.test(g.eval('vsStatus()')), 'then it is told to go');
  g.eval('showToast=_st;');
});

test('a Bruiser steered by a person aims and charges: eight tiles straight through the walls, then a rest', () => {
  const g = match(628); g.eval('vsNextRound()'); g.eval('players.forEach(p=>{ p.alive=false; p.out=true; p.lost=true; });'); g.tick(16);
  g.eval('VS.round=2; vsPickKind("bruiser"); VS.round=1; vsNextRound()');
  g.eval('var E=VS.myMino; E.variant="bruiser"; E.vDef=VARIANTS.bruiser; VS.t=VS_HEAD_MS+1; players.forEach(p=>{p.bot=false;});');
  assert(g.eval('vsSlots(E).some(s=>s.id==="charge")'), 'the bar has a CHARGE slot');
  // stand it in open ground with a wall three tiles thick to its east
  g.eval('E.r=20; E.c=20; E.rx=tx(20); E.ry=ty(20); E.tx=E.rx; E.ty=E.ry; E.moving=false; for(let r=18;r<=21;r++) for(let c=18;c<=40;c++) grid[r][c]=(c>=22&&c<=24)?WALL:FLOOR; invalidateFloorCache(); E.dir8="right"; E.dir="right";');
  g.eval('playerInteract()');
  assertEq(g.eval('E.state'), 'CHARGING'); assertEq(g.eval('E.chargePath.length'), 8);
  for (let i = 0; i < 1200 && g.eval('E.state') === 'CHARGING'; i++) g.tick(16);
  assert(g.eval('E.c>=27&&E.r===20'), 'it ran east: ' + g.eval('E.c'));
  assert(g.eval('[22,23,24].every(c=>grid[20][c]===FLOOR&&grid[19][c]===FLOOR)'), 'and the wall is broken through, two tiles high');
  assert(!g.eval('minoCharge(E)'), 'no second charge at once'); assert(g.eval('!minoChargeReady(E)'), 'it must rest');
  assert(/s$/.test(g.eval('vsSlotLabel(E,{id:"charge"})')), 'the slot counts down');
});

test('versus: the roster pill reads VERSUS in the red of Hunter Mode, on both sides', () => {
  const g = match(622); g.eval('vsNextRound()');
  const el = 'document.getElementById("sRun")';
  assert(/VERSUS/.test(g.eval(el + '.innerHTML')) && /R1\/4/.test(g.eval(el + '.innerHTML')), 'adventurer side');
  assert(/--c-hunt/.test(g.eval(el + '.style.color')), 'red (the danger colour of the colour mode)');
  g.eval('players.forEach(p=>{ p.alive=false; p.out=true; p.lost=true; });'); g.tick(16); g.eval('vsNextRound()');
  assert(/VERSUS/.test(g.eval(el + '.innerHTML')) && /MINOTAUR/.test(g.eval(el + '.innerHTML')) && /R2\/4/.test(g.eval(el + '.innerHTML')), 'Minotaur side names my kind');
});

test('versus: the merchant list can be scrolled by touch, and a slide is not a tap', () => {
  const g = match(623);
  const html = g.eval('document.getElementById("ov")._innerHTML||document.getElementById("ov").innerHTML');
  assert(/id="vsList"[^>]*touch-action:pan-y/.test(html), 'the list takes vertical touch scrolling');
  const src = require('fs').readFileSync(require('./env').GAME_FILE, 'utf8');
  const w = src.slice(src.indexOf('function vsWire('), src.indexOf('function vsWire(') + 900);
  assert(/clientY-y0\)>10/.test(w) && /return; \} \/\/ a scroll/.test(w), 'a finger that moved more than 10 px does not buy');
});

test('versus: a Minotaur\'s bar holds one slot for each thing it can use, each with its own picture, and each press speaks of itself', () => {
  const g = match(624); g.eval('vsNextRound()'); g.eval('players.forEach(p=>{ p.alive=false; p.out=true; p.lost=true; });'); g.tick(16);
  g.eval('VS.teams[0].m[0].gold=2000; vsPickKind("tactician"); vsBuy("rush"); vsBuy("stone"); vsBuy("far"); vsNextRound()');
  g.eval('var E=VS.myMino; VS.t=VS_HEAD_MS+1; var _t=[]; var _st=showToast; showToast=function(m){ _t.push(String(m)); return _st.apply(null,arguments); };');
  assertEq(g.eval('vsSlots(E).map(s=>s.id).join()'), 'mine,rush,stone,charge', 'its own trick first, then what was bought; Far Sight takes no slot');
  assertEq(g.eval('new Set(vsSlots(E).map(s=>s.icon)).size'), 4, 'four different pictures');
  assertEq(g.eval('new Set(VS_ABIL.map(a=>a.icon)).size'), g.eval('VS_ABIL.length'), 'every ability has its own picture');
  assert(g.eval('!!document.getElementById("vsSlot_mine")&&!!document.getElementById("vsSlot_rush")&&!!document.getElementById("vsSlot_stone")'), 'the bar shows them');
  g.eval('var _n0=traps.length; vsMinoAct("mine")'); assert(g.eval('VS.mineAim===true&&traps.length===_n0'), 'the first press asks where');
  assertEq(g.eval('vsSlotLabel(E,{id:"mine"})'), 'WHERE?');
  assert(g.eval('vsMineSpots(E).length>=4&&vsMineSpots(E).every(k=>k[0]>=E.r-2&&k[0]<=E.r+1&&k[1]>=E.c-2&&k[1]<=E.c+1&&wk(k[0],k[1]))'), 'its own squares and the ring of floor around them');
  assert(!g.eval('vsLayMine(E,E.r+4,E.c)') && g.eval('VS.mineAim&&traps.length===_n0'), 'a square out of reach is refused');
  g.eval('var _k=vsMineSpots(E).find(k=>!(k[0]===E.r&&k[1]===E.c)); vsLayMine(E,_k[0],_k[1]);');
  assert(g.eval('traps.some(t=>t.owner==="enemy"&&t.r===_k[0]&&t.c===_k[1])&&!VS.mineAim&&!vsSlotReady(E,"mine")'), 'the chosen square gets the mine, not always the same corner');
  g.eval('E._mineReady=0; E.dir8="left"; E.dir="left"; vsMinoAct("mine"); var _f=vsMineFront(E); vsMinoAct("mine");');
  assert(g.eval('traps.some(t=>t.owner==="enemy"&&t.r===_f[0]&&t.c===_f[1])&&_f[1]<E.c'), 'MINE twice lays it in front, the way it faces');
  g.eval('_t.length=0; vsMinoAct("mine")'); assert(/NEXT MINE IN/.test(g.eval('_t.join("|")')) && !/STONE|RUSH/.test(g.eval('_t.join("|")')), 'the mine slot speaks only of the mine');
  assertEq(g.eval('document.getElementById("vsSlot_mine").textContent'), '10s', 'and counts down on the bar');
  g.eval('_t.length=0; playerInteract()'); assert(/BULL RUSH/.test(g.eval('_t.join("|")')), 'INTERACT takes the first one that is ready: the rush');
  g.eval('_t.length=0; playerInteract()'); assert(/STONE SHOWS/.test(g.eval('_t.join("|")')), 'then the stone');
  assert(g.eval('VS.stoneUntil>VS.t'), 'lit'); assertEq(g.eval('document.getElementById("vsSlot_stone").textContent'), 'LIT');
  // a kind with nothing bought still has its charge
  g.eval('E.vDef=VARIANTS.classic; E.abil={}; E._chargeReady=0; E.state="HUNT"; _t.length=0; playerInteract()');
  assert(g.eval('E.state==="LANE"') && /CHARGE/.test(g.eval('_t.join("|")')) && !/STONE|MERCHANT/.test(g.eval('_t.join("|")')), 'INTERACT is its charge, and no talk of things it does not have');
});

test('a Minotaur is drawn about the middle of its four squares', () => {
  const g = createGame({ seed: 625 }); g.eval('initGame()'); g.eval('phase="PLAY"');
  assertEq(g.eval('MINO_DRAW_DX'), -0.5, 'half a tile left of its anchor square: the line between its two columns');
  g.eval('var _tr=[]; var _ot=ctx.translate; ctx.translate=function(x,y){ _tr.push([x,y]); return _ot.apply(ctx,arguments); }; var E=enemies[0]; drawMinotaur(E);');
  assert(g.eval('Math.abs(_tr[0][0]+T*0.5)<1e-6&&Math.abs(_tr[0][1]-T*MINO_DRAW_DY)<1e-6'), 'the whole figure, its glow and its name are shifted together');
  // its body (PX_MINO_H tall, soles PX_MINO_FOOT below the anchor) is centred on the cross, as the adventurer's feet are on his square's middle
  const sole = g.eval('PX_MINO_FOOT+MINO_DRAW_DY'); assert(Math.abs(sole - (-0.5)) < 0.01, 'soles on the cross: ' + sole);
  const pm = g.eval('PX_PLAYER_FOOT'); assert(pm >= 0 && pm <= 0.25, 'the adventurer\'s feet rest near the middle of his square: ' + pm);
});

test('an adventurer found inside stone is set on the nearest floor', () => {
  const g = createGame({ seed: 640, auto: true }); g.eval('vsStart({auto:true})'); g.eval('vsNextRound()');
  g.eval('enemies.forEach(e=>{e.stunned=true;e.stunT=1e9})');
  // put the first adventurer into a wall square next to floor and tick once
  const ok = g.eval(`(function(){ for(let r=2;r<ROWS-2;r++) for(let c=2;c<COLS-2;c++){ if(grid[r][c]===WALL&&(pwk(r,c+1)||pwk(r,c-1)||pwk(r+1,c)||pwk(r-1,c))){ P.r=r;P.c=c;P.rx=tx(c);P.ry=ty(r); globalThis._wr=r; globalThis._wc=c; return true; } } return false; })()`);
  assert(ok, 'found a wall beside floor');
  g.tick(16);
  assert(g.eval('pwk(P.r,P.c)'), 'he stands on floor again');
  assert(g.eval('Math.abs(P.r-_wr)+Math.abs(P.c-_wc)<=2'), 'and close to where he was');
  assert(g.eval('Math.abs(P.rx-tx(P.c))<T&&Math.abs(P.ry-ty(P.r))<T'), 'drawn on that square, not still in the wall');
});

test('versus: a fair start. The adventurers start 110 to 175 steps from the exit, and every Minotaur as far from it as they do', () => {
  for (const seed of [640, 641, 642, 643, 644, 645]) {
    const g = match(seed, { auto: true });
    for (let round = 1; round <= 2; round++) { // both sides of the swap
      g.eval('vsNextRound()');
      assert(g.eval('VS.fairStart'), 'seed ' + seed + ' round ' + round + ': a fair maze was found');
      const dA = g.eval('vsDistMap(EXIT.r,EXIT.c)[players[0].r][players[0].c]');
      assert(dA >= g.eval('VS_EXIT_MIN') && dA <= g.eval('VS_EXIT_MAX'), 'seed ' + seed + ': the adventurers walk ' + dA);
      const tol = Math.max(g.eval('VS_EXIT_TOL_MIN'), dA * g.eval('VS_EXIT_TOL'));
      const dM = JSON.parse(g.eval('JSON.stringify(enemies.map(e=>vsDistMap2(EXIT.r,EXIT.c)[e.r][e.c]))'));
      assertEq(dM.length, 4);
      for (const d of dM) assert(d > 0 && Math.abs(d - dA) <= tol + 0.001, 'seed ' + seed + ': a Minotaur walks ' + d + ' against ' + dA);
      assert(g.eval('enemies.every(e=>md(e.r,e.c,players[0].r,players[0].c)>=VS_MINO_GAP)'), 'none starts beside the adventurers');
      assert(g.eval('enemies.every(a=>enemies.every(b=>a===b||md(a.r,a.c,b.r,b.c)>=8))'), 'and they start apart');
      g.eval('VS.over=true; phase="VS"');
    }
  }
});

test('versus: the Minotaur walk count is his own (a 2 by 2 body), and grows with the way', () => {
  const g = match(646, { auto: true }); g.eval('vsNextRound()');
  assert(g.eval('(function(){ const D=vsDistMap2(EXIT.r,EXIT.c); let ok=true,n=0; for(let r=1;r<ROWS-1;r++) for(let c=1;c<COLS-1;c++){ if(D[r][c]<0) continue; n++; if(!_wk2x2E(r,c)) ok=false; if(D[r][c]>3){ let low=false; for(const v of [[0,1],[0,-1],[1,0],[-1,0]]) if(D[r+v[0]][c+v[1]]===D[r][c]-1) low=true; if(!low) ok=false; } } return ok&&n>200; })()'), 'every counted corner is one he can stand on, one step past a nearer one');
});

test('versus: the exit is always sealed, and the one key lies a long walk from the start and from the exit', () => {
  for (const seed of [670, 671, 672, 673]) {
    const g = match(seed, { auto: true });
    for (let round = 1; round <= 2; round++) {
      g.eval('vsNextRound()');
      assert(g.eval('exitLocked&&!doorOpen()'), 'sealed at the start');
      const k = JSON.parse(g.eval('JSON.stringify((function(){ const k=items.find(i=>i.type==="exitkey"); return {dS:vsDistMap(players[0].r,players[0].c)[k.r][k.c],dE:vsDistMap(EXIT.r,EXIT.c)[k.r][k.c],m:Math.min.apply(null,enemies.map(e=>md(e.r,e.c,k.r,k.c))),n:items.filter(i=>i.type==="exitkey").length}; })())'));
      assertEq(k.n, 1);
      assert(k.dS >= g.eval('VS_KEY_FAR') && k.dE >= g.eval('VS_KEY_FAR'), 'seed ' + seed + ': the key is ' + k.dS + ' from the start and ' + k.dE + ' from the exit');
      assert(k.m >= g.eval('VS_KEY_MINO') - 1, 'and not at a Minotaur\'s feet');
      g.eval('VS.over=true; phase="VS"');
    }
  }
});

test('versus: without the key nobody leaves; one adventurer taking it opens the exit for the team, caught or not', () => {
  const g = match(660); g.eval('vsNextRound()');
  g.eval('for(const e of enemies){ e.stunned=true; e.stunTimer=9e9; }');
  g.eval('usePlayer(ME); var N=[[0,1],[0,-1],[1,0],[-1,0]].find(v=>pwk(EXIT.r+v[0],EXIT.c+v[1])); ME.r=EXIT.r+N[0]; ME.c=EXIT.c+N[1]; ME.rx=tx(ME.c); ME.ry=ty(ME.r); JOY.active=true; JOY.dx=-N[1]; JOY.dy=-N[0]; for(let i=0;i<80;i++) movePlayer(16); JOY.active=false;');
  assert(g.eval('ME.r===EXIT.r&&ME.c===EXIT.c'), 'I stand on the exit');
  assert(!g.eval('ME.escaped')&&g.eval('playerIn(ME)'), 'the sealed exit holds me');
  assert(/SEALED/.test(g.eval('vsStatus()')), 'the status line says so');
  // a bot takes the key
  g.eval('(function(){ const k=items.find(i=>i.type==="exitkey"), b=players[1]; b.r=k.r; b.c=k.c; b.rx=k.c; b.ry=k.r; })()');
  for (let i = 0; i < 120 && !g.eval('doorOpen()'); i++) g.tick(16);
  assert(g.eval('doorOpen()&&players[1].hasExitKey&&!items.some(i=>i.type==="exitkey")'), 'the bot took it and the door is open');
  assertEq(g.eval('VS.keyBy'), g.eval('players[1].name'));
  assert(/OPEN/.test(g.eval('vsStatus()')), 'the status line says open');
  g.eval('players[1].captive=true'); assert(g.eval('doorOpen()'), 'it stays open when he is caught');
  g.eval('usePlayer(ME); ME.r=EXIT.r+N[0]; ME.c=EXIT.c+N[1]; ME.rx=tx(ME.c); ME.ry=ty(ME.r); JOY.active=true; JOY.dx=-N[1]; JOY.dy=-N[0]; for(let i=0;i<80&&playerIn(ME);i++) movePlayer(16); JOY.active=false;');
  assert(g.eval('ME.escaped'), 'and now I walk out');
});

test('versus: a bot that knows the exit does not walk to a sealed door, and fetches a key a teammate has seen', () => {
  const g = match(655, { auto: true }); g.eval('vsNextRound()');
  g.eval('for(const e of enemies){ e.stunned=true; e.stunTimer=9e9; } VS.exitFound=true;');
  for (let i = 0; i < 1500; i++) g.tick(16); // 24 s
  assert(g.eval('doorOpen()||players.every(p=>!p.escaped&&md(p.r,p.c,EXIT.r,EXIT.c)>2)'), 'nobody stands waiting at the sealed exit');
  // one of them is shown the key: the team goes for it
  g.eval('(function(){ const k=items.find(i=>i.type==="exitkey"); if(k) Wits.of(players[2]).seen.set(k,{ref:k,kind:"item",type:"exitkey",r:k.r,c:k.c,amount:0,t:performance.now()}); })()');
  let open = false; for (let i = 0; i < 9000 && !open; i++) { g.tick(16); open = g.eval('doorOpen()'); }
  assert(open, 'the key is fetched');
});
