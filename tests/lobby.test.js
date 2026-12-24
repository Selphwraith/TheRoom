'use strict';
// lobby.test.js: step R5 (docs/HORNFALL_MASTER.md (MULTIPLAYER_DESIGN)). The lobby and its seat board, the ready check,
// the host's SIDES and clearing a seat, quick pings, watching a teammate, and another match in the same room.
// The games talk through the real relay rooms behind pretend sockets (tests/relayhub.js).
const { test, assert, assertEq } = require('./t');
const { makeOnline } = require('./relayhub');

const names = g => g.eval('VS.teams.map(t=>t.m.map(m=>m.bot?"-":m.name).join()).join("|")');
const HALL = 'for(let r=10;r<=24;r++) for(let c=10;c<=40;c++) grid[r][c]=FLOOR; invalidateFloorCache();';
const SET = (who, r, c) => who + '.r=' + r + ';' + who + '.c=' + c + ';' + who + '.rx=tx(' + c + ');' + who + '.ry=ty(' + r + ');';
// a host named DANA, ANN and BOB joined (seats 1 and 2, all on the adventurers' row)
function room(seed) {
  const L = makeOnline(); const h = L.game(seed), a = L.game(seed + 1), b = L.game(seed + 2);
  assertEq(h.eval('onlineHost({seats:["me"],names:["dana"],online:true})'), true);
  assert(L.until(() => /^HORN-/.test(h.eval('Sock.code')), 50), 'a code'); const code = h.eval('Sock.code');
  assertEq(a.eval(`onlineJoin("${code}","Ann")`), true); assert(L.until(() => a.eval('Net.c&&Net.c.seat') === 1, 300), 'ann seated');
  assertEq(b.eval(`onlineJoin("${code}","Bob")`), true); assert(L.until(() => b.eval('Net.c&&Net.c.seat') === 2, 300), 'bob seated');
  L.run(10);
  return { L, h, a, b, code };
}
const play = (R) => { for (const g of [R.h, R.a, R.b]) g.eval('cmd("ready")'); assert(R.L.until(() => [R.h, R.a, R.b].every(g => g.eval('phase') === 'PLAY'), 600), 'everyone in the maze'); };

test('lobby: the title offers online play only when a relay is set, and a hosted match opens on the lobby with the room code and the host\'s name', () => {
  const L = makeOnline(); const g = L.game(9501);
  assert(/btnOnline/.test(g.eval('versusBtnHTML()')) && /BETA/.test(g.eval('versusBtnHTML()')), 'the button, marked BETA');
  g.eval('Net.relayUrl=""'); assert(!/btnOnline/.test(g.eval('versusBtnHTML()')), 'no relay address: no button'); g.eval('Net.relayUrl="ws://relay.test"');
  assertEq(g.eval('onlineHost({seats:["me"],names:["dana"],online:true})'), true);
  assert(/ASKING FOR A ROOM/.test(g.eval('vsBoardHTML()')), 'before the code comes');
  assert(L.until(() => /^HORN-/.test(g.eval('Sock.code')), 50), 'a code');
  const html = g.eval('vsStop(); document.getElementById("ov").innerHTML');
  assert(/THE LOBBY/.test(html) && html.indexOf('ROOM ' + g.eval('Sock.code')) >= 0 && /vsSeat_7/.test(html) && /START THE MATCH/.test(html), 'the lobby: code, eight seats, START');
  assertEq(names(g), 'DANA,-,-,-|-,-,-,-'); assertEq(g.eval('VS.sides'), 'stay');
  assert(/CO-OP/.test(g.eval('vsBoardHTML()')), 'one row of people is co-op');
  g.eval('vsRestore(); vsStart();'); assertEq(g.eval('vsBoardHTML()'), '', 'the versus against bots has no board'); assert(/START ROUND 1/.test(g.eval('document.getElementById("ov").innerHTML')), 'and its old button');
});

test('lobby: a person moves to any seat a bot holds, his device follows, and SIDES follows the rows until the host sets it', () => {
  const R = room(9510), { L, h, a, b } = R;
  assertEq(names(h), 'DANA,ANN,BOB,-|-,-,-,-');
  h.eval('var g1=cmdMember(1).gold'); a.eval('cmd("buy",{id:VS_ADV_SHOP[0]})'); L.run(20);
  a.eval('cmd("seat",{to:5})'); assert(L.until(() => a.eval('Cmd.me') === 5, 200), 'her device knows its new seat');
  assertEq(names(h), 'DANA,-,BOB,-|-,ANN,-,-'); assertEq(h.eval('VS.sides'), 'swap', 'people on both rows: the sides swap');
  assertEq(h.eval('cmdMember(5).gold'), h.eval('VS_GOLD_START'), 'a full purse in the new seat'); assertEq(h.eval('Object.keys(cmdMember(5).perks).length+Object.keys(cmdMember(5).abil).length'), 0, 'and nothing a bot chose');
  assert(h.eval('cmdMember(1).bot&&cmdMember(1).name===VS_BOT_NAMES[1]'), 'a bot has her old seat');
  assert(/VERSUS/.test(a.eval('vsBoardHTML()')) && /YOUR ROW/.test(a.eval('vsBoardHTML()')), 'her board says versus');
  assertEq(a.eval('vsNextSide(vsMyTeam())'), 'mino', 'and she will steer a Minotaur');
  b.eval('cmd("seat",{to:5})'); L.run(40); assertEq(names(h), 'DANA,-,BOB,-|-,ANN,-,-', 'a seat a person holds is not taken');
  b.eval('cmd("seat",{to:9})'); L.run(40); assertEq(b.eval('Cmd.me'), 2, 'nor a seat that is not there');
  // the host moves himself, sets SIDES, and it stays as set
  h.eval('cmd("seat",{to:3})'); assertEq(h.eval('Cmd.me'), 3); assertEq(names(h), '-,-,BOB,DANA|-,ANN,-,-');
  assertEq(h.eval('vsSetSides("stay")'), true); a.eval('cmd("seat",{to:6})'); L.run(40); assertEq(h.eval('VS.sides'), 'stay', 'the host said stay');
  assert(L.until(() => a.eval('VS.sides') === 'stay', 100), 'and her device is told');
  assertEq(a.eval('vsSetSides("swap")'), false, 'only the host sets it');
  // once the match has begun nobody changes seats
  play(R); h.eval('vsEndRound("TIME")'); assert(L.until(() => a.eval('phase') === 'VS' && a.eval('VS.round') === 1, 300), 'the stop after round 1');
  a.eval('cmd("seat",{to:0})'); L.run(40); assertEq(a.eval('Cmd.me'), 6, 'no seat changes after the first round');
  assert(!/THE LOBBY/.test(h.eval('document.getElementById("ov").innerHTML')) && /NEXT ROUND/.test(h.eval('vsBoardHTML()')), 'the board stays on the stop screen');
});

test('lobby: the match waits in the lobby as long as it takes, starts when every person is ready, and later stops give a minute', () => {
  const R = room(9520), { L, h, a, b } = R;
  for (let i = 0; i < 8; i++) { for (const g of [h, a, b]) g.clock.advance(10000); L.run(20); } // (a quiet line is kept alive by the pictures)
  assertEq(h.eval('phase+VS.round'), 'VS0', 'eighty seconds on: still the lobby');
  assertEq(h.eval('vsNextLabel()'), 'START THE MATCH'); assertEq(a.eval('vsNextLabel()'), 'READY');
  h.eval('cmd("ready")'); assert(/^WAITING FOR 2 MORE · \d+S$/.test(h.eval('vsNextLabel()')), 'the host said START: the clock is on the button (' + h.eval('vsNextLabel()') + ')'); assertEq(h.eval('phase'), 'VS', 'the host alone does not start it');
  a.eval('cmd("ready")'); assert(L.until(() => /READY/.test(b.eval('vsBoardHTML()')) && b.eval('vsSeats().filter(s=>s.ready).length') === 2, 200), 'he sees who is ready');
  assert(/^WAITING FOR 1 MORE · \d+S$/.test(h.eval('vsNextLabel()')), h.eval('vsNextLabel()'));
  b.eval('cmd("ready")'); assert(L.until(() => [h, a, b].every(g => g.eval('phase') === 'PLAY'), 600), 'all ready: the round starts');
  h.eval('vsEndRound("TIME")'); L.run(30); assertEq(h.eval('phase'), 'VS');
  h.clock.advance(59000); assertEq(h.eval('phase'), 'VS', 'not yet'); h.clock.advance(1500); assertEq(h.eval('phase'), 'PLAY', 'a minute: the round starts without the slow ones');
});

test('lobby: once the host has said START the others have 45 seconds, shown on every button, and then the round starts without the slow one (Alex, 21 Dec 2026)', () => {
  const R = room(9620), { L, h, a, b } = R;
  for (let i = 0; i < 6; i++) { for (const g of [h, a, b]) g.clock.advance(10000); L.run(20); }
  assertEq(h.eval('phase+VS.round'), 'VS0', 'the host has not said START: it waits for him as long as he likes');
  assertEq(b.eval('vsNextLabel()'), 'READY', 'no clock yet');
  h.eval('cmd("ready")'); a.eval('cmd("ready")'); L.run(40);
  assert(/^READY · \d+S$/.test(b.eval('vsNextLabel()')), 'the one who has not said it sees the clock: ' + b.eval('vsNextLabel()'));
  const s0 = parseInt(b.eval('vsNextLabel()').replace(/\D+/g, ''), 10); assert(s0 > 40 && s0 <= 45, 'about 45 seconds: ' + s0);
  const adv = ms => { for (const g of [h, a, b]) g.clock.advance(ms); L.run(20); }; // (all three, in steps shorter than the line's patience)
  for (let i = 0; i < 6; i++) adv(5000); assertEq(h.eval('phase'), 'VS', '30 seconds: still waiting');
  for (let i = 0; i < 2; i++) adv(5000); assertEq(h.eval('phase'), 'VS', '40 seconds: not yet');
  adv(3000); adv(3000); assert(L.until(() => [h, a, b].every(g => g.eval('phase') === 'PLAY'), 600), 'then the round starts for everyone, ready or not');
});

test('lobby: one who leaves in the middle of a round is taken off the map, the camera moves on, and everyone is told (Alex, 21 Dec 2026)', () => {
  const R = room(9720), { L, h, a, b } = R; play(R);
  const spy = 'window.__say=[]; var _st=showToast; showToast=function(m,d){ window.__say.push(String(m)); return _st(m,d); };';
  for (const g of [h, a, b]) g.eval(spy);
  h.eval('var A=players.find(p=>p.vs===VS.teams[0].m[1]), B=players.find(p=>p.vs===VS.teams[0].m[2]);' + HALL + SET('A', 16, 14) + SET('B', 16, 18) + SET('P', 20, 14) + 'enemies.forEach(e=>{ e.stunned=false; e.stunTimer=0; }); VS.t=VS_HEAD_MS+1;');
  // the host is caught and watches Ann; Ann goes (her page is closed)
  h.eval('P.out=true; P.alive=false; VS.watch=A;'); L.run(5); assertEq(h.eval('viewActor()===A'), true, 'he is watching Ann');
  a.eval('netLeave()'); L.run(40);
  assertEq(h.eval('playerIn(A)'), false, 'Ann is off the map'); assertEq(h.eval('A.left'), true);
  assert(h.eval('window.__say.some(m=>/ANN DISCONNECTED/.test(m))'), 'the host is told');
  assert(b.eval('window.__say.some(m=>/ANN DISCONNECTED/.test(m))'), 'the other player is told');
  assertEq(h.eval('viewActor()===B'), true, 'the camera is with a survivor, not on the one who left');
  assertEq(h.eval('enemies.every(e=>preyOf(e)!==A)'), true, 'no Minotaur has her as a target');
  assertEq(h.eval('vsSeats()[1].bot'), true, 'her seat is a bot\'s again for the next round');
  // she is not drawn on Bob\'s screen either, and the round does not wait for her
  L.run(10); assert(b.eval('players.every(p=>p.name!=="ANN"||!playerIn(p))'), 'gone from his map');
});

test('lobby: ENTER in the code box joins, and ENTER in the name box goes on to the code (Alex, 21 Dec 2026)', () => {
  const L = makeOnline(); const h = L.game(9820), c = L.game(9821);
  assertEq(h.eval('onlineHost({seats:["me"],names:["dana"],online:true})'), true);
  assert(L.until(() => /^HORN-/.test(h.eval('Sock.code')), 50), 'a code'); const code = h.eval('Sock.code');
  assertEq(c.eval('onlineMenu()'), true);
  const enter = id => c.eval('document.getElementById("' + id + '").dispatch("keydown",{key:"Enter"})');
  c.eval('window.__f=0; document.getElementById("onName").value="Cy"; document.getElementById("onCode").value=""; document.getElementById("onCode").focus=function(){ window.__f++; };');
  enter('onName'); assertEq(c.eval('window.__f'), 1, 'ENTER on the name, no code yet: on to the code');
  assertEq(c.eval('Sock.role||""'), '', 'and nothing joined yet');
  c.eval('document.getElementById("onCode").value=' + JSON.stringify(code.toLowerCase()) + ';');
  enter('onCode'); assert(L.until(() => c.eval('Net.c&&Net.c.seat') === 1, 300), 'ENTER in the code box joins the room');
  assertEq(h.eval('VS.teams[0].m[1].name'), 'CY');
});

test('lobby: the host clears a seat. That person is told and sent to the title, a bot sits down, and he is not let back by the same line', () => {
  const R = room(9530), { L, h, a, b } = R;
  assertEq(a.eval('typeof netKick==="function"&&netKick(2)'), false, 'a joined device cannot'); assertEq(h.eval('netKick(0)'), false, 'the host does not clear himself'); assertEq(h.eval('netKick(5)'), false, 'nor a bot');
  assertEq(h.eval('netKick(2)'), true);
  assert(L.until(() => b.eval('!vsMode&&phase') === 'MENU', 200), 'he is back at the title'); assertEq(b.eval('Sock.last&&Sock.last.why'), 'kicked'); assert(/REMOVED/.test(b.eval('Sock.last.msg')));
  assertEq(names(h), 'DANA,ANN,-,-|-,-,-,-'); assertEq(h.eval('Object.keys(Net.conns).length'), 1);
  assertEq(a.eval('vsMode&&Net.c.seat'), 1, 'the other one is untouched');
  // one the host no longer holds a seat for (his line was silent too long) is told, and asks again by himself
  h.eval('netDrop(Object.keys(Net.conns)[0])'); assertEq(names(h), 'DANA,-,-,-|-,-,-,-');
  assert(L.until(() => names(h) === 'DANA,ANN,-,-|-,-,-,-' && a.eval('Net.c.seat') === 1, 400), 'she is seated again in her seat');
});

test('lobby: one the host removed, back on a new line under his name, waits for the host to say yes; no, or no answer in 45 seconds, keeps him out (Alex, 21 Dec 2026)', () => {
  const R = room(9540), { L, h, a, b, code } = R;
  h.eval('netKick(2)'); assert(L.until(() => b.eval('!vsMode&&phase') === 'MENU', 200), 'Bob is out');
  const back = () => { assertEq(b.eval(`onlineJoin("${code}","Bob")`), true); };
  back(); assert(L.until(() => b.eval('Net.c&&Net.c.refused') === 'ask', 300), 'he is told to wait for the host');
  assertEq(names(h), 'DANA,ANN,-,-|-,-,-,-', 'not seated'); assertEq(b.eval('Net.c.refused'), 'ask'); b.eval('OnUi.mode="wait"; onlineWaitTick()'); assertEq(b.eval('(function(){var e=document.getElementById("onStatus");return e?e.textContent:null;})()') === null || /WAITING FOR THE HOST/.test(b.eval('document.getElementById("onStatus").textContent')), true, 'and the screen says so');
  assertEq(h.eval('netAsks().length'), 1); assert(/BOB ASKS TO COME BACK/.test(h.eval('vsBoardHTML()')) && /vsYes_0/.test(h.eval('vsBoardHTML()')), 'the host sees the question on his board');
  assertEq(a.eval('vsBoardHTML().indexOf("ASKS TO COME BACK")'), -1, 'the others do not');
  h.eval('netAskAnswer(netAsks()[0][0],true)'); assert(L.until(() => b.eval('Net.c&&Net.c.seat') >= 0, 300), 'yes: he is seated'); assertEq(names(h).split('|')[0].split(',').includes('BOB'), true);
  // refused
  h.eval('netKick(Object.keys(Net.conns).length&&VS.teams[0].m.findIndex(m=>m.name==="BOB"))'); assert(L.until(() => b.eval('!vsMode&&phase') === 'MENU', 300), 'out again');
  back(); assert(L.until(() => h.eval('netAsks().length') === 1, 300), 'asks again'); h.eval('netAskAnswer(netAsks()[0][0],false)');
  assert(L.until(() => b.eval('Sock.last&&Sock.last.why') === 'kicked', 300), 'no: he is sent to the title'); assertEq(names(h).includes('BOB'), false);
  // no answer
  h.eval('Net.kickedNames={}; Net.kickedNames["bob"]=1;'); back(); assert(L.until(() => h.eval('netAsks().length') === 1, 300), 'asks a third time');
  for (let i = 0; i < 10; i++) { for (const g of [h, a, b]) g.clock.advance(5000); L.run(20); }
  assertEq(h.eval('netAsks().length'), 0, 'forty-five seconds and no answer: refused'); assertEq(names(h).includes('BOB'), false);
  // a person never removed is not asked
  const c = R.L.game(9560); assertEq(c.eval(`onlineJoin("${code}","Cy")`), true); assert(L.until(() => c.eval('Net.c&&Net.c.seat') >= 0, 300), 'a new name is seated at once');
});

test('pings: four set phrases reach my own team with the place I stand, and nobody else; no free text, no drum roll', () => {
  const R = room(9540), { L, h, a, b } = R;
  b.eval('cmd("seat",{to:4})'); assert(L.until(() => b.eval('Cmd.me') === 4, 200), 'bob on the other row'); play(R);
  const spy = 'window.__say=[]; var _st=showToast; showToast=function(m,d){ window.__say.push(String(m)); return _st(m,d); };';
  for (const g of [h, a, b]) g.eval(spy);
  h.eval('VS.t=VS_HEAD_MS+1; var A=players.find(p=>p.vs===VS.teams[0].m[1]);' + HALL + SET('A', 16, 14)); L.run(20);
  assertEq(a.eval('cmd("ping",{kind:"here"})'), true); L.run(60);
  assert(h.eval('window.__say.some(m=>/ANN: OVER HERE/.test(m))'), 'the host, her teammate, is told');
  assertEq(h.eval('JSON.stringify(VS.says.map(s=>[s.r,s.c,s.kind]))'), '[[16,14,"here"]]', 'with where she stands');
  assert(a.eval('window.__say.some(m=>/ANN: OVER HERE/.test(m))&&VS.says.length===1'), 'she sees her own ping go out');
  assert(b.eval('!window.__say.some(m=>/OVER HERE/.test(m))&&!(VS.says&&VS.says.length)'), 'the other team hears nothing');
  h.eval('drawFog()'); a.eval('drawFog()'); // the mark is drawn without an error
  // not twice in a breath, and nothing that is not one of the four
  h.eval('window.__say.length=0'); a.eval('cmd("ping",{kind:"help"})'); L.run(30); assert(h.eval('!window.__say.some(m=>/HELP/.test(m))'), 'too soon after the last');
  h.eval('VS.t+=2000'); a.eval('cmd("ping",{kind:"you are all fools"})'); a.eval('cmd("ping",{kind:"help",m:"my own words"})'); L.run(40);
  assert(h.eval('window.__say.some(m=>/ANN: HELP ME/.test(m))&&!window.__say.some(m=>/fools|own words/i.test(m))'), 'only the set phrase is ever shown');
  // a Minotaur's ping goes to the pack
  h.eval('VS.t+=2000; window.__say.length=0'); b.eval('cmd("ping",{kind:"good"})'); L.run(60);
  assert(b.eval('window.__say.some(m=>/BOB: GOOD/.test(m))') && h.eval('!window.__say.some(m=>/BOB/.test(m))'), 'his own side only');
  // a captive's cell is not told by his ping
  h.eval('VS.t+=2000; A.hp=1; usePlayer(A); killPlayer("CAUGHT BY THE MINOTAUR"); usePlayer(ME); VS.says=[]; window.__say.length=0;'); L.run(20); a.eval('cmd("ping",{kind:"help"})'); L.run(60);
  assert(h.eval('window.__say.some(m=>/ANN: HELP ME/.test(m))&&VS.says.length===0'), 'the words, and no place');
  // the button is on the map in a round and gone at the title
  assertEq(a.eval('vsPingUi._on'), true); a.eval('vsLeave()'); assertEq(a.eval('vsPingUi._on'), false);
});

test('watching: one who is out looks over a teammate\'s shoulder, is shown what that teammate sees, and FIRE moves to the next', () => {
  const R = room(9550), { L, h, a, b } = R; play(R);
  h.eval('VS.t=VS_HEAD_MS+1; var A=players.find(p=>p.vs===VS.teams[0].m[1]), B=players.find(p=>p.vs===VS.teams[0].m[2]);' + HALL + SET('P', 12, 12) + SET('A', 24, 10) + SET('B', 12, 36) +
    'enemies.forEach((e,i)=>{ e.stunned=true; e.stunTimer=9e9; e.r=40+i*3; e.c=60; e.rx=tx(e.c); e.ry=ty(e.r); }); var E0=enemies[0]; E0.r=14; E0.c=39; E0.rx=tx(39); E0.ry=ty(14);'); L.run(30);
  assertEq(a.eval('enemies.length'), 0, 'far from the others she sees no Minotaur');
  h.eval('A.hp=1; usePlayer(A); killPlayer("CAUGHT BY THE MINOTAUR"); usePlayer(ME);'); L.run(40);
  const w1 = a.eval('VS.watch&&VS.watch.name'); assert(w1 === 'DANA' || w1 === 'BOB', 'her screen follows a teammate: ' + w1);
  assert(a.eval('viewActor()===VS.watch&&vsWatching()'), 'the camera is his');
  a.eval('playerFire()'); assert(L.until(() => a.eval('VS.watch&&VS.watch.name') !== w1 && a.eval('!!VS.watch'), 200), 'FIRE moves to the next teammate');
  // looking over BOB's shoulder she is shown the Minotaur he can see
  if (a.eval('VS.watch.name') !== 'BOB') { a.eval('playerFire()'); assert(L.until(() => a.eval('VS.watch&&VS.watch.name') === 'BOB', 200), 'round to BOB'); }
  assert(L.until(() => a.eval('enemies.length') === 1, 100), 'the Minotaur beside him is on her screen');
  assertEq(h.eval('cmdApply({seat:1,type:"watch"})'), true); assertEq(b.eval('cmd("watch")&&0'), 0); L.run(20);
  assertEq(h.eval('cmdApply({seat:2,type:"watch"})'), false, 'one still in the maze watches nobody');
});

test('lobby: when the match is over the host starts another in the same room, with everyone in his seat', () => {
  const R = room(9560), { L, h, a, b, code } = R;
  a.eval('cmd("seat",{to:5})'); assert(L.until(() => a.eval('Cmd.me') === 5, 200)); play(R);
  h.eval('VS.rounds=1; vsEndRound("TIME")');
  assert(L.until(() => a.eval('!!(VS&&VS.fin)'), 300), 'her end screen is up'); a.eval('vsFinalSkip()'); h.eval('vsFinalSkip()'); // (the count up is skipped)
  assert(L.until(() => /STAY TO PLAY AGAIN/.test(a.eval('document.getElementById("ov").innerHTML')), 300), 'her end screen waits for the host');
  assert(/vsAgain/.test(h.eval('document.getElementById("ov").innerHTML')), 'his has PLAY AGAIN');
  h.eval('vsRematch()');
  assertEq(h.eval('phase+VS.round+"|"+VS.total.join()+"|"+VS.sides'), 'VS0|0,0|swap'); assertEq(names(h), 'DANA,-,BOB,-|-,ANN,-,-'); assertEq(h.eval('Sock.code'), code, 'the same room');
  assert(L.until(() => a.eval('VS.round') === 0 && /THE LOBBY/.test(a.eval('document.getElementById("ov").innerHTML')), 300), 'she is back in the lobby');
  assertEq(a.eval('Cmd.me'), 5); play(R); assertEq(h.eval('VS.round'), 1, 'and the new match plays');
  h.eval('vsLeave()'); assertEq(h.eval('gold+"|"+totalRuns+"|"+tier+"|"+score'), '77|3|1|5', 'the host\'s profile is put back exactly, after two matches');
});
