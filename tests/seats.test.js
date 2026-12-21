'use strict';
// seats.test.js: the eight seats of versus, who holds each, SIDES, and what a seat may know
// (docs/HORNFALL_MASTER.md (MULTIPLAYER_DESIGN), step R2). No network: other people are records handed to cmdApply.
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');
const HALL = 'for(let r=10;r<=24;r++) for(let c=10;c<=40;c++) grid[r][c]=FLOOR; invalidateFloorCache();';
const SET = (who, r, c) => who + '.r=' + r + ';' + who + '.c=' + c + ';' + who + '.rx=tx(' + c + ');' + who + '.ry=ty(' + r + ');';
const start = (seed, opts) => { const g = createGame({ seed }); g.eval('gold=77; totalRuns=3; tier=1; score=5; vsStart(' + JSON.stringify(opts || {}) + ');'); return g; };
const J = (g, e) => JSON.parse(g.eval('JSON.stringify(' + e + ')'));

test('seats: with no seat list versus is as it always was', () => {
  const g = start(6001);
  assertEq(g.eval('VS.teams.map(t=>t.m.map(m=>m.name+(m.bot?"":"*")).join()).join("|")'), 'YOU*,ASH,BRIAR,CORIN|DRAVEN,ELKE,FENN,GARR');
  assertEq(g.eval('Cmd.me'), 0); assertEq(g.eval('VS.sides'), 'swap'); assertEq(g.eval('VS.teams[0].name+"/"+VS.teams[1].name'), 'YOUR TEAM/THE RIVALS');
  g.eval('vsNextRound()'); assertEq(g.eval('VS.advTeam'), 0); assert(g.eval('P===ME&&!P.bot&&P.vs===VS.teams[0].m[0]&&players.length===4&&players.slice(1).every(p=>p.bot)&&enemies.every(e=>!e._human)&&VS.myMino===null'));
  assertEq(g.eval('vsNextSide(0)'), 'mino', 'and they swap next round');
});

test('seats: SIDES is swap when both rows hold people and stay when only one does, unless asked', () => {
  const g = start(6002, { seats: ['me', 'ann'] });
  assertEq(g.eval('VS.sides'), 'stay'); assertEq(g.eval('[1,2,3,4].map(vsAdvTeamOf).join()'), '0,0,0,0', 'the people stay the adventurers');
  assertEq(g.eval('vsSidesDefault(["me",null,null,null,"bob",null,null,null])'), 'swap');
  assertEq(g.eval('vsSidesDefault([null,null,null,null,"me","bob",null,null])'), 'stay');
  const h = start(6003, { seats: ['me', 'ann'], sides: 'swap' }); assertEq(h.eval('VS.sides'), 'swap'); assertEq(h.eval('[1,2].map(vsAdvTeamOf).join()'), '0,1');
});

test('seats: this device can sit anywhere: a Minotaur seat for the whole match, or the third adventurer', () => {
  const g = start(6004, { seats: [null, null, null, null, null, 'me'], sides: 'stay' });
  assertEq(g.eval('Cmd.me'), 5); assertEq(g.eval('VS.teams[0].m[0].name'), 'HOLT', 'a bot has seat 0'); assertEq(g.eval('VS.teams[1].name'), 'YOUR TEAM');
  assertEq(g.eval('vsMe()===VS.teams[1].m[1]'), true);
  g.eval('vsNextRound()');
  assert(g.eval('VS.myMino&&VS.myMino.vs===vsMe()&&VS.myMino._human&&enemies.filter(e=>e._human).length===1'), 'I steer the Minotaur of my seat');
  assert(g.eval('ME.ghost&&players.length===4&&players.every(p=>p.bot)'), 'and four bots are the adventurers');
  assertEq(g.eval('cmdActor(5).E===VS.myMino'), true);
  g.eval('VS.total=[10,20]; var res={round:1,advTeam:0,pts:[10,20],rows:[],caps:0,rescues:0,why:"TIME"};');
  assert(/YOUR MINOTAURS <span[^>]*>20<\/span>/.test(g.eval('vsResultHTML(res)')) && /MATCH: YOU <span[^>]*>20<\/span> · THEM <span[^>]*>10</.test(g.eval('vsResultHTML(res)')), 'the score screen speaks from my side');
  g.eval('vsRestore()'); assertEq(g.eval('Cmd.me'), 0, 'leaving the match puts this device back in seat 0');
  const h = start(6005, { seats: [null, null, 'me'] }); h.eval('vsNextRound()');
  assert(h.eval('P===ME&&!P.bot&&P.vs===VS.teams[0].m[2]&&players.length===4&&players.filter(p=>p.vs===VS.teams[0].m[0]).length===1'), 'the third adventurer is mine, and seat 0 is still filled');
  assertEq(h.eval('VS.sides'), 'stay');
});

test('seats: a person in another seat is not a bot: he stands until a record moves him (adventurer and Minotaur)', () => {
  const g = start(6006, { seats: ['me', 'ann', null, null, 'bob'], sides: 'swap', names: [null, 'Ann', null, null, 'Bob'] });
  assertEq(g.eval('VS.teams[0].m[1].name+"/"+VS.teams[1].m[0].name+"/"+VS.teams[0].m[1].ctl'), 'ANN/BOB/ann');
  g.eval('vsNextRound(); VS.t=VS_HEAD_MS+1; var A=players.find(p=>p.vs===VS.teams[0].m[1]), B=enemies.find(e=>e.vs===VS.teams[1].m[0]);' + HALL + SET('A', 12, 14) + SET('B', 22, 36) + SET('P', 12, 30) + 'enemies.forEach(e=>{ if(e!==B){ e.stunned=true; e.stunTimer=9e9; } }); players.forEach(p=>{ if(p.bot){ p.r=2;p.c=2;p.rx=tx(2);p.ry=ty(2); } });');
  assert(g.eval('!A.bot&&B._human&&VS.myMino===null'), 'a person each, and I am an adventurer');
  const a0 = g.eval('A.rx'), b0 = g.eval('B.rx+","+B.ry');
  for (let i = 0; i < 60; i++) g.tick(16);
  assertEq(g.eval('A.rx'), a0, 'Ann stood still'); assertEq(g.eval('B.rx+","+B.ry'), b0, 'Bob\'s Minotaur stood still');
  g.eval('cmdApply({seat:1,type:"move",x:1,y:0}); cmdApply({seat:4,type:"move",x:-1,y:0});');
  for (let i = 0; i < 40; i++) g.tick(16);
  assert(g.eval('A.rx') > a0, 'Ann walks by her record'); assert(g.eval('B.rx') < Number(b0.split(',')[0]), 'Bob\'s Minotaur by his');
});

test('seats: the round starts when every person at the stop is ready; a bot\'s seat cannot say so', () => {
  const g = start(6007, { seats: ['me', 'ann'] });
  assertEq(g.eval('cmdApply({seat:2,type:"ready"})'), false, 'a bot');
  g.eval('cmd("ready")'); assertEq(g.eval('phase'), 'VS', 'I am ready, Ann is not');
  assert(g.eval('vsSeats()[0].ready&&!vsSeats()[1].ready'));
  g.eval('cmdApply({seat:1,type:"ready"})'); assertEq(g.eval('phase'), 'PLAY');
  assert(g.eval('VS.teams.every(t=>t.m.every(m=>!m.ready))'), 'and nobody is ready for the next one yet');
});

test('seats: a person takes a bot\'s seat at the stop only, one seat each; one who leaves is a bot at once, in the maze too', () => {
  const g = start(6008, { seats: ['me'], sides: 'swap' });
  assert(g.eval('VS.teams[0].m[1].gold<VS_GOLD_START&&Object.keys(VS.teams[0].m[1].perks).length>0'), 'the bot in seat 1 has shopped');
  assertEq(g.eval('seatTake(1,"ann","Ann")'), true); assertEq(g.eval('VS.teams[0].m[1].bot+"/"+VS.teams[0].m[1].name'), 'false/ANN');
  assertEq(g.eval('VS.teams[0].m[1].gold+"/"+Object.keys(VS.teams[0].m[1].perks).length'), g.eval('VS_GOLD_START')+'/0', 'she gets the full purse back, with nothing chosen for her');
  assertEq(g.eval('seatTake(2,"ann","Ann")'), false, 'she has a seat'); assertEq(g.eval('seatTake(1,"bob","Bob")'), false, 'taken');
  assertEq(g.eval('seatTake(0,"bob","Bob")'), false, 'mine'); assertEq(g.eval('seatTake(4,"bob","Bob")'), true);
  g.eval('cmd("ready"); cmdApply({seat:1,type:"ready"}); cmdApply({seat:4,type:"ready"});'); assertEq(g.eval('phase'), 'PLAY');
  assertEq(g.eval('seatTake(2,"cy","Cy")'), false, 'not in the middle of a round');
  g.eval('VS.t=VS_HEAD_MS+1; var A=players.find(p=>p.vs===VS.teams[0].m[1]), B=enemies.find(e=>e.vs===VS.teams[1].m[0]);' + HALL + SET('A', 12, 14) + SET('B', 22, 36) + SET('P', 16, 30));
  assert(g.eval('!A.bot&&B._human'));
  assertEq(g.eval('seatLeave(1)&&seatLeave(4)'), true); assertEq(g.eval('seatLeave(0)'), false, 'this device does not leave its own seat this way');
  assert(g.eval('A.bot&&!B._human&&VS.teams[0].m[1].name==="ASH"&&VS.teams[1].m[0].name==="DRAVEN"'), 'bots, with their bot names');
  const a0 = g.eval('A.rx+","+A.ry'), b0 = g.eval('B.rx+","+B.ry');
  for (let i = 0; i < 240; i++) g.tick(16);
  assert(g.eval('A.rx+","+A.ry') !== a0 || !g.eval('playerIn(A)'), 'the bot adventurer acts for itself'); assert(g.eval('B.rx+","+B.ry') !== b0, 'and the bot Minotaur hunts');
  assertEq(g.eval('cmdApply({seat:1,type:"move",x:1,y:0})'), false); assertEq(g.eval('cmdApply({seat:1,type:"fire"})'), false, 'records no longer act for a seat a bot holds');
});

test('seats: one who leaves at the stop does not hold the round up', () => {
  const g = start(6009, { seats: ['me', 'ann'] });
  g.eval('cmd("ready")'); assertEq(g.eval('phase'), 'VS');
  g.eval('seatLeave(1)'); assertEq(g.eval('phase'), 'PLAY', 'the only one not ready left');
});

// a round with a person on each side, in an open hall, everything else out of the way
function both(seed) {
  const g = start(seed, { seats: ['me', 'ann', null, null, 'bob', 'cy'], sides: 'swap' });
  g.eval('vsNextRound(); VS.t=VS_HEAD_MS+1; var A=players.find(p=>p.vs===VS.teams[0].m[1]), B=enemies.find(e=>e.vs===VS.teams[1].m[0]), C=enemies.find(e=>e.vs===VS.teams[1].m[1]);' + HALL +
    'players.forEach(p=>{ if(p!==A&&p!==P){ p.r=2;p.c=2;p.rx=tx(2);p.ry=ty(2); } }); enemies.forEach(e=>{ if(e!==B&&e!==C){ e.r=60;e.c=80;e.rx=tx(80);e.ry=ty(60); } e.stunned=false; });' + SET('A', 12, 14) + SET('P', 12, 12) + SET('B', 22, 38) + SET('C', 13, 20) +
    'B.vDef=Object.assign({},B.vDef,{visionRadius:12}); C.vDef=Object.assign({},C.vDef,{visionRadius:12}); EXIT.r=40; EXIT.c=60; VS.exitFound=false; VS.notes=[];');
  return g;
}

test('views: a Minotaur\'s seat is never given the exit, only the disc, and sees an adventurer only by its own notice', () => {
  const g = both(6010);
  let v = J(g, 'vsViewFor(4)');
  assertEq(v.side, 'mino'); assertEq(v.exit, null); assert(v.disc && v.disc.rad > 0, 'the hint disc');
  assertEq(v.foes.length, 0, 'Bob is far from everyone: he sees no adventurer'); assertEq(v.mates.length, 3, 'his pack, in full'); assert(v.self && v.self.seat === 4);
  v = J(g, 'vsViewFor(5)'); assert(v.foes.some(f => f.seat === 1 && f.r === 12 && f.c === 14), 'Cy is near Ann: he is shown her');
  g.eval('VS.exitFound=true; VS.minoKnows=false;'); v = J(g, 'vsViewFor(5)');
  assertEq(v.exit, null, 'found by the adventurers: still not told'); assert(!/"exit":\{/.test(JSON.stringify(v)));
  g.eval('VS.notes.push({r:12,c:14,until:VS.t+3000,by:C});');
  assertEq(J(g, 'vsViewFor(4)').pings.length, 1, 'a packmate\'s notice is a ping for Bob'); assertEq(J(g, 'vsViewFor(5)').pings.length, 0, 'not for the one who noticed');
  g.eval(SET('B', 14, 30) + 'B._stoneUntil=VS.t+5000;'); v = J(g, 'vsViewFor(4)');
  assert(v.foes.some(f => f.seat === 1) && v.self.stone, 'his own Tracker\'s Stone shows him the adventurers');
});

test('views: an adventurer\'s seat is not given the disc or a captive\'s cell, and sees a Minotaur only in the light with a line to it', () => {
  const g = both(6011);
  let v = J(g, 'vsViewFor(1)');
  assertEq(v.side, 'adv'); assertEq(v.disc, null); assertEq(v.exit, null, 'not found yet');
  assert(v.foes.some(f => f.seat === 5), 'Cy is six tiles off in the open: seen'); assert(!v.foes.some(f => f.seat === 4), 'Bob is far off: not seen');
  assert(v.self && v.self.seat === 1 && v.self.r === 12 && v.mates.length === 3 && v.mates.some(m => m.seat === 0 && m.r === 12 && m.c === 12), 'herself and her team');
  g.eval('for(let r=10;r<=24;r++) grid[r][17]=WALL; invalidateFloorCache();'); v = J(g, 'vsViewFor(1)');
  assert(!v.foes.some(f => f.seat === 5), 'a wall between: not seen');
  g.eval('A._seeMs=5000;'); v = J(g, 'vsViewFor(1)'); assert(v.foes.some(f => f.seat === 5) && v.self.glass, 'through glass with her Seeing Stone');
  g.eval('VS.exitFound=true;'); v = J(g, 'vsViewFor(1)'); assert(v.exit && v.exit.r === 40 && v.exit.c === 60, 'the team\'s find is hers');
  g.eval('P.captive=true; P.r=20; P.c=20;'); v = J(g, 'vsViewFor(1)');
  const me = v.mates.find(m => m.seat === 0); assert(me.captive && me.r === undefined && me.c === undefined, 'a captive is named, his cell is not');
  g.eval('A._hold={kind:"dig",t:500,need:2000,wr:1,wc:1};'); assertEq(JSON.stringify(J(g, 'vsViewFor(1)').self.hold), '{"kind":"dig","t":500,"need":2000}', 'her own held action, for her bar');
});

test('views: at the merchant stop a seat is told its own gold and the seat board, nothing of the maze', () => {
  const g = start(6012, { seats: ['me', 'ann'] });
  const v = J(g, 'vsViewFor(1)');
  assertEq(v.phase, 'VS'); assertEq(v.gold, g.eval('VS.teams[0].m[1].gold')); assertEq(v.seats.length, 8);
  assertEq(v.seats[1].name + '/' + v.seats[1].ctl + '/' + v.seats[1].bot + '/' + v.seats[1].side, 'PLAYER 2/ann/false/adv');
  assert(v.self === null && v.foes.length === 0 && v.exit === null && v.disc === null);
  assertEq(v.side, 'adv', 'the side he plays next'); assertEq(J(g, 'vsViewFor(4)').side, 'mino');
  assertEq(g.eval('vsViewFor(9)'), null, 'no such seat');
});
