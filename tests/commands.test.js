'use strict';
// commands.test.js: the one door for everything a person does (docs/HORNFALL_MASTER.md (MULTIPLAYER_DESIGN), step R1).
// This device's keys and buttons make plain records; cmdApply carries one out for whoever sits in its seat, so a record
// from another device can do the same later. No network here.
const fs = require('fs'), path = require('path');
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');
const HTML = fs.readFileSync(path.join(__dirname, '..', 'labyrinth.html'), 'utf8');
const HALL = 'for(let r=10;r<=24;r++) for(let c=10;c<=40;c++) grid[r][c]=FLOOR; invalidateFloorCache();';
const SET = (who, r, c) => who + '.r=' + r + ';' + who + '.c=' + c + ';' + who + '.rx=tx(' + c + ');' + who + '.ry=ty(' + r + ');';
const tap = 'window.__c=[]; Cmd.taps.push(c=>window.__c.push(JSON.parse(JSON.stringify(c))));';
const types = g => g.eval('window.__c.map(c=>c.type).join()');

function solo(seed) { const g = createGame({ seed }); g.eval('initGame(); phase="PLAY";' + tap); return g; }
// versus round 2: this device steers a Minotaur (seat 0); seats 1 to 3 are its pack, seats 4 to 7 the adventurers
function vsMino(seed) {
  const g = createGame({ seed }); g.eval('gold=77; totalRuns=3; tier=1; score=5; vsStart({})');
  g.eval('vsNextRound()'); g.eval('players.forEach(p=>{ p.alive=false; p.out=true; p.lost=true; });'); g.tick(16); g.eval('vsNextRound()');
  g.eval('var E=VS.myMino; VS.t=VS_HEAD_MS+1; var E2=enemies.find(e=>e.vs===VS.teams[0].m[1]);' + tap);
  return g;
}

test('commands: the keys and buttons of this device only make records, and a record is plain data', () => {
  const g = solo(5001);
  g.eval('playerFire(); playerFire(1.25); playerInteract(); cmd("interactUp"); cmd("cancel"); cmd("weapon",{i:0});');
  assertEq(types(g), 'fire,fire,interact,interactUp,cancel,weapon');
  assertEq(g.eval('JSON.stringify(window.__c[1])'), '{"ang":1.25,"seat":0,"type":"fire"}');
  assert(g.eval('window.__c.every(c=>c.seat===0)'), 'this device is seat 0');
  // nothing in the handlers calls the old functions past the door
  for (const bad of [/vsWire\('vsBuy_'[^\n]*\bvsBuy\(/, /vsWire\('vsKind_'[^\n]*\bvsPickKind\(/, /last=n; vsMinoAct\(/, /if\(s\) vsMinoAct\(/, /if\(w\)\{P\.activeWeapon=w;updateHUD\(\);\}/, /if\(hit\(1\)\)\{ cancelDefuse/])
    assert(!bad.test(HTML), 'a handler still goes round the door: ' + bad);
  assert(/function playerFire\(aimAng\)\{ cmd\('fire'/.test(HTML) && /function playerInteract\(\)\{ cmd\('interact'\); \}/.test(HTML), 'fire and interact are the door');
});

test('commands: an unknown type, a seat nobody holds, or rubbish is refused and changes nothing', () => {
  const g = solo(5002);
  assertEq(g.eval('cmdApply({seat:0,type:"winTheGame"})'), false);
  assertEq(g.eval('cmdApply({seat:3,type:"fire"})'), false, 'no seat 3 outside versus');
  assertEq(g.eval('cmdApply(null)'), false);
  g.eval('cmdApply({seat:0,type:"move",x:99,y:"up",run:1})');
  assertEq(g.eval('JSON.stringify(P.input)'), '{"x":1,"y":0,"run":true}', 'a stick is held inside its range');
});

test('commands: walking sends a move only when the stick changes, and he walks exactly as the keys say', () => {
  const g = solo(5003);
  g.eval('for(let r=10;r<=20;r++) for(let c=10;c<=30;c++) grid[r][c]=FLOOR; invalidateFloorCache(); enemies.length=0; traps=[];' + SET('P', 15, 15) + 'KEYS["d"]=true;');
  for (let i = 0; i < 40; i++) g.tick(16);
  assert(g.eval('P.rx>tx(15)+T'), 'he walked right');
  assertEq(g.eval('window.__c.filter(c=>c.type==="move").length'), 1, 'one record for a held key');
  g.eval('KEYS["d"]=false;'); g.tick(16); g.tick(16);
  assertEq(g.eval('window.__c.filter(c=>c.type==="move").length'), 2, 'and one when it is let go');
  assertEq(g.eval('JSON.stringify(window.__c[window.__c.length-1])'), '{"x":0,"y":0,"run":false,"seat":0,"type":"move"}');
});

test('commands, versus: a record steers a Minotaur another seat holds; this device\'s keys do not', () => {
  const g = vsMino(5004);
  g.eval(HALL + SET('E', 16, 14) + SET('E2', 22, 30) + 'E2._human=true; E2.state="HUNT"; E2.moving=false; E2.cachedPath=[]; players.forEach(p=>{ p.r=2; p.c=2; p.rx=tx(2); p.ry=ty(2); });');
  const x0 = g.eval('E2.rx'), m0 = g.eval('E.rx');
  assertEq(g.eval('cmdApply({seat:1,type:"move",x:-1,y:0})'), true);
  for (let i = 0; i < 40; i++) g.tick(16);
  assert(g.eval('E2.rx') < x0 - 10, 'seat 1 walked left: ' + (g.eval('E2.rx') - x0));
  assertEq(g.eval('E.rx'), m0, 'my own Minotaur did not move');
  g.eval('cmdApply({seat:1,type:"move",x:0,y:0}); KEYS["d"]=true;'); const x1 = g.eval('E2.rx');
  for (let i = 0; i < 30; i++) g.tick(16);
  assert(g.eval('E.rx') > m0, 'my keys move mine'); assertEq(g.eval('E2.rx'), x1, 'and not the other seat\'s');
});

test('commands, versus: fire, a slot and the stone work for another seat\'s Minotaur, with nothing said on this screen', () => {
  const g = vsMino(5005);
  g.eval(HALL + SET('E', 16, 14) + SET('E2', 22, 30) + 'E2._human=true; E2.abil.stone=true; E2._swingAt=-1e9; var _toasts=0,_st=showToast; showToast=function(m,d){ if(!Cmd.quiet) _toasts++; return _st(m,d); };');
  assertEq(g.eval('cmdApply({seat:1,type:"fire"})'), true); assert(g.eval('E2._swingAt>0'), 'it swung');
  assert(!(g.eval('E._swingAt') > 0), 'mine did not');
  g.eval('cmdApply({seat:1,type:"slot",id:"stone"})');
  assert(g.eval('E2._stoneUsed===true&&E2._stoneUntil>VS.t'), 'its stone is lit');
  assert(g.eval('!VS.stoneUsed&&!(VS.stoneUntil>VS.t)'), 'mine is not: each Minotaur has its own');
  assertEq(g.eval('_toasts'), 0, 'nothing said on this screen');
  const A = 'players.find(p=>playerIn(p))';
  g.eval('players.forEach(p=>{ p.alive=true; p.out=false; p.lost=false; }); var A=' + A + ';' + SET('A', 12, 38));
  assert(g.eval('vsSeesFor(E2,A)'), 'the stone shows him to its owner'); assert(!g.eval('vsMinoSees(A)') || g.eval('vsNotices(E,A)'), 'and not to me');
  g.eval('E.abil.stone=true; cmd("slot",{id:"stone"});'); assert(g.eval('VS.stoneUsed===true'), 'my own stone still works through the door');
  assert(g.eval('_toasts') > 0, 'and is said to me');
});

test('commands, versus: a Tactician another seat holds lays its mine where the record says', () => {
  const g = vsMino(5006);
  g.eval(HALL + SET('E2', 20, 30) + 'E2._human=true; E2.variant="tactician"; E2.vDef=VARIANTS.tactician; E2._mineReady=0;');
  const spot = JSON.parse(g.eval('JSON.stringify(vsMineSpots(E2)[0]||null)'));
  assert(spot, 'there is a square to lay on');
  const n = g.eval('traps.length');
  assertEq(g.eval(`cmdApply({seat:1,type:"mineAt",r:${spot[0]},c:${spot[1]}})`), true);
  assertEq(g.eval('traps.length'), n + 1); assert(g.eval('E2._mineReady>VS.t'), 'and it waits for the next');
  assertEq(g.eval('cmdApply({seat:1,type:"mineAt",r:2,c:2})'), false, 'too far: refused');
});

test('commands, versus: the merchant serves any seat from its own purse, only at the stop', () => {
  const g = createGame({ seed: 5007 }); g.eval('gold=77; totalRuns=3; tier=1; score=5; vsStart({});' + tap);
  assertEq(g.eval('phase'), 'VS');
  const mine = g.eval('VS.teams[0].m[0].gold'), shown = g.eval('gold');
  g.eval('VS.teams[0].m[1].perks={}; VS.teams[0].m[1].gold=400;');
  assertEq(g.eval('cmdApply({seat:1,type:"buy",id:"extraHP"})'), true);
  assert(g.eval('VS.teams[0].m[1].perks.extraHP===true&&VS.teams[0].m[1].gold<400'), 'seat 1 paid and has it');
  assertEq(g.eval('VS.teams[0].m[0].gold'), mine, 'my purse is untouched'); assertEq(g.eval('gold'), shown, 'and the gold on my screen');
  assertEq(g.eval('cmdApply({seat:1,type:"buy",id:"extraHP"})'), false, 'not twice');
  // the rivals are Minotaurs in round 1: a seat there picks a kind and buys an ability
  assertEq(g.eval('cmdApply({seat:4,type:"pickKind",kind:"classic"})'), true);
  assertEq(g.eval('cmdApply({seat:4,type:"pickKind",kind:"blind"})'), false, 'a kind not open yet is refused');
  g.eval('VS.teams[1].m[0].abil={}; VS.teams[1].m[0].gold=400;');
  assertEq(g.eval('cmdApply({seat:4,type:"buy",id:"rush"})'), true); assert(g.eval('VS.teams[1].m[0].abil.rush===true'));
  assertEq(g.eval('cmdApply({seat:4,type:"buy",id:"extraHP"})'), false, 'an adventurer\'s perk is not sold to a Minotaur');
  g.eval('cmd("ready")'); assertEq(g.eval('phase'), 'PLAY', 'ready starts the round');
  assertEq(g.eval('cmdApply({seat:1,type:"buy",id:"startSpeed"})'), false, 'no buying in the maze');
});

test('commands, versus: another seat\'s adventurer walks and chooses a weapon by record; what waits for step R1b is refused, not half done', () => {
  const g = createGame({ seed: 5008 }); g.eval('gold=77; totalRuns=3; tier=1; score=5; vsStart({}); vsNextRound(); VS.t=VS_HEAD_MS+1;' + tap);
  g.eval(HALL + 'enemies.forEach(e=>{ e.stunned=true; e.stunTimer=9e9; }); var B=players.find(p=>p.vs===VS.teams[0].m[1]); B.bot=false;' + SET('B', 16, 20) + SET('P', 12, 12));
  const x0 = g.eval('B.rx');
  g.eval('cmdApply({seat:1,type:"move",x:1,y:0,run:true})');
  for (let i = 0; i < 30; i++) g.tick(16);
  assert(g.eval('B.rx') > x0 + 10, 'he walked'); assert(g.eval('B._wantRun===true'), 'and runs when the record says');
  g.eval('var W1={r:-1,c:-1,type:"knife",def:WEAPONS.knife}, W2={r:-1,c:-1,type:"club",def:WEAPONS.club}; B.weapons=[W1,W2]; B.hotbar=[W1,W2,null,null,null]; B.activeWeapon=W1;');
  assertEq(g.eval('cmdApply({seat:1,type:"weapon",i:1})'), true); assert(g.eval('B.activeWeapon===W2'));
  assertEq(g.eval('cmdApply({seat:1,type:"weapon",i:4})'), false, 'an empty slot');
  for (const t of JSON.parse(g.eval('JSON.stringify(CMD_LOCAL_ONLY)'))) assertEq(g.eval(`cmdApply({seat:1,type:"${t}"})`), false, t + ' waits for R1b');
  assert(g.eval('B.activeWeapon===W2&&B.weapons.length===2'), 'and nothing of his was spent');
});
