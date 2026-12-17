'use strict';
// mino_aim.test.js: a person's Minotaur with a crossbow (the Scout): the aim line, aim assist, and nothing fires by itself
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');
const wait = (g, ms) => { for (let t = 0; t < ms; t += 16) g.tick(16); };
// an open hall cut by hand (rows 10 to 24, columns 10 to 40), so the numbers do not hang on the maze of a seed
const HALL = 'for(let r=10;r<=24;r++) for(let c=10;c<=40;c++) grid[r][c]=FLOOR; invalidateFloorCache();';
const SET = (who, r, c) => who + '.r=' + r + ';' + who + '.c=' + c + ';' + who + '.rx=tx(' + c + ');' + who + '.ry=ty(' + r + ');';

function hunt(seed) {
  const g = createGame({ seed }); g.eval('highScore=45000; tier=5; syncProfileFromGame(); saveProfiles();');
  g.eval(`startHunterRun('scout');`); g.eval('phase="PLAY"; var E=enemies[0];' + HALL + SET('E', 16, 14) + 'E.dir8="right"; E.dir="right"; E._turnMs=0; E.moving=false;');
  return g;
}
// versus, a round in which I steer a Minotaur, made a Scout
function vsMino(seed) {
  const g = createGame({ seed }); g.eval('gold=77; totalRuns=3; tier=1; score=5; vsStart({})');
  g.eval('vsNextRound()'); g.eval('players.forEach(p=>{ p.alive=false; p.out=true; p.lost=true; });'); g.tick(16); g.eval('vsNextRound()');
  g.eval('var E=VS.myMino; E.variant="scout"; E.vDef=VARIANTS.scout; E.weapon={r:-1,c:-1,type:"xbow",def:WEAPONS.xbow}; E.shootCooldown=0; VS.t=VS_HEAD_MS+1; players.forEach(p=>{p.bot=false;});');
  g.eval(HALL + SET('E', 16, 14) + 'E.dir8="right"; E.dir="right"; E._turnMs=0; E.moving=false; enemies.forEach(e=>{ if(e!==E){ e.stunned=true; e.stunTimer=9e9; } });');
  return g;
}

test('mino aim: the Scout a person steers has a crossbow, and with nobody about the bolt goes the way he faces', () => {
  const g = hunt(9101);
  assert(g.eval('E._human&&minoRanged(E)'), 'a ranged Minotaur in my hands');
  g.eval(SET('P', 2, 2));
  const a = JSON.parse(g.eval('JSON.stringify((function(){ const a=minoAim(E); return {ang:a.ang,lock:!!a.lock,len:Math.hypot(a.x-a.sx,a.y-a.sy)/T}; })())'));
  assert(!a.lock && Math.abs(a.ang) < 1e-9, 'straight to the right');
  assert(a.len > 3, 'the line has length: ' + a.len);
});

test('mino aim: an adventurer a little off the way he faces is aimed at; one far off it, or behind a wall, is not', () => {
  const g = hunt(9102);
  g.eval(SET('P', 18, 20)); // 6 across, 2 down: about 18 degrees off
  const a = JSON.parse(g.eval('JSON.stringify((function(){ const a=minoAim(E); return {ang:a.ang,lock:a.lock===P,want:Math.atan2(P.ry-(E.ry-T*0.5),P.rx-(E.rx-T*0.5))}; })())'));
  assert(a.lock, 'he is the target'); assert(Math.abs(a.ang - a.want) < 1e-6, 'the bolt is turned onto him');
  g.eval(SET('P', 22, 17)); // 3 across, 6 down: over 60 degrees off
  assert(g.eval('minoAim(E).lock===null&&Math.abs(minoAim(E).ang)<1e-9'), 'too far to the side: no help');
  g.eval(SET('P', 18, 20) + 'for(let r=10;r<=24;r++) grid[r][17]=WALL; invalidateFloorCache();');
  assert(g.eval('minoAim(E).lock===null'), 'a wall between: no help');
  assert(g.eval('minoAim(E).wall&&minoAim(E).x<tx(17)'), 'and the line stops at the wall');
});

test('mino aim: the attack button looses the bolt along the line, once, and then the crossbow is wound again', () => {
  const g = hunt(9103);
  g.eval(SET('P', 18, 20) + 'projectiles.length=0; E.shootCooldown=0; E._swingAt=-1e9; var A0=minoAim(E).ang; playerFire(0);');
  assertEq(g.eval('projectiles.length'), 1);
  assert(g.eval('projectiles[0].owner==="enemy"&&projectiles[0].byHand&&projectiles[0].assist&&Math.abs(projectiles[0].angle-A0)<1e-9'), 'it flies where the line pointed');
  assert(g.eval('E.shootCooldown>0'), 'winding');
  g.eval('E._swingAt=-1e9; playerFire(0);'); assertEq(g.eval('projectiles.length'), 1, 'no second bolt while it winds');
});

test('mino aim: in Hunter Mode the aimed bolt brings the prey down', () => {
  const g = hunt(9104);
  g.eval(SET('P', 18, 20) + 'P.bot=false; huntPreyInput=function(){ return {x:0,y:0}; }; projectiles.length=0; E.shootCooldown=0; E._swingAt=-1e9; playerFire(0);');
  for (let i = 0; i < 200 && g.eval('hunterMode&&phase==="PLAY"'); i++) g.tick(16);
  assert(!g.eval('hunterMode&&phase==="PLAY"'), 'the hunt ended');
});

test('mino aim: in versus a Scout I steer never shoots by itself, however long an adventurer stands in front of it', () => {
  const g = vsMino(9105);
  g.eval('var A=players.find(p=>playerIn(p));' + SET('A', 16, 20) + 'projectiles.length=0; var _shots=0,_pp=projectiles.push; projectiles.push=function(){ _shots++; return _pp.apply(this,arguments); };');
  assert(g.eval('hasLOS(E.r,E.c,A.r,A.c)&&md(E.r,E.c,A.r,A.c)<=E.weapon.def.range'), 'he is in reach and in sight');
  for (let i = 0; i < 250; i++) { g.eval(SET('A', 16, 20) + SET('E', 16, 14) + 'E.dir8="right"; E.dir="right";'); g.tick(16); }
  assertEq(g.eval('_shots'), 0, 'four seconds, not one bolt');
  assert(g.eval('A.alive&&!A.captive'), 'and he is unhurt');
  g.eval(SET('A', 17, 20) + 'E._swingAt=-1e9; E.shootCooldown=0; playerFire(0);');
  assertEq(g.eval('_shots'), 1, 'the button shoots');
  assert(g.eval('projectiles[projectiles.length-1].assist'), 'with aim assist onto the adventurer I can see');
});

test('mino aim: aim assist in versus only helps toward an adventurer the Minotaur notices', () => {
  const g = vsMino(9106);
  g.eval('var A=players.find(p=>playerIn(p)); players.forEach(p=>{ if(p!==A){ p.r=2; p.c=2; p.rx=tx(2); p.ry=ty(2); } });' + SET('A', 17, 20));
  assert(g.eval('minoAim(E).lock===A'), 'seen: helped');
  g.eval('A._ctx=A._ctx||[]; var _vs=vsMinoSees; vsMinoSees=function(){ return false; };');
  assert(g.eval('minoAim(E).lock===null'), 'not seen (in shadow, say): no help');
});

test('mino aim: a Scout the game steers still shoots by itself', () => {
  const g = createGame({ seed: 9107 }); g.eval('gold=77; totalRuns=3; tier=1; score=5; vsStart({})'); g.eval('vsNextRound()');
  g.eval('var E=enemies[0]; E.variant="scout"; E.vDef=VARIANTS.scout; E.weapon={r:-1,c:-1,type:"xbow",def:WEAPONS.xbow}; E.shootCooldown=0; VS.t=VS_HEAD_MS+1;' + HALL + SET('E', 16, 14) + SET('ME', 16, 19) + 'usePlayer(ME); enemies.forEach(e=>{ e.stunned=(e!==E); e.stunTimer=9e9; }); projectiles.length=0;');
  let shot = false; for (let i = 0; i < 120 && !shot; i++) { g.tick(16); shot = g.eval('projectiles.some(p=>p.owner==="enemy")||!ME.alive||ME.hp<ME.maxHp'); }
  assert(shot, 'a bolt from the bot');
});

test('mino aim: the line draws without error for a person\'s Scout and draws nothing for other kinds or when the setting is off', () => {
  const g = hunt(9108);
  g.eval(SET('P', 18, 20) + 'var _d=0,_st=ctx.stroke; ctx.stroke=function(){ _d++; return _st&&_st.apply(this,arguments); }; drawMinoAimLine();');
  assert(g.eval('_d') >= 2, 'the line and the ring');
  g.eval('_d=0; var W=E.weapon; E.weapon=null; drawMinoAimLine();'); assertEq(g.eval('_d'), 0, 'no crossbow: no line');
  g.eval('E.weapon=W; _aimLineOn=false; drawMinoAimLine();'); assertEq(g.eval('_d'), 0, 'the aim line setting is honoured');
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'labyrinth.html'), 'utf8');
  assert(/drawAimLine\(\);\n\s*drawMinoAimLine\(\);/.test(src), 'it is drawn with the adventurer\'s line');
  assert(!/\(!E\._human\|\|vsMode\)/.test(src), 'no automatic shot for a person in versus');
});
