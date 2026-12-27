'use strict';
// quick_phrases.test.js: eight set phrases for each side of an online match, the panel, MUTE, and GOOD GAME at the end
// (docs/HORNFALL_MASTER.md (MULTIPLAYER_DESIGN), "quick phrases").
const { test, assert, assertEq } = require('./t');
const { makeOnline } = require('./relayhub');
const SPY = 'window.__say=[]; var _st=showToast; showToast=function(m,d){ window.__say.push(String(m)); return _st(m,d); };';
// DANA hosts, ANN sits with her, BOB is across on the Minotaurs' row; playing unless told not to
function room(seed, stay) {
  const L = makeOnline(); const h = L.game(seed), a = L.game(seed + 1), b = L.game(seed + 2);
  h.eval('onlineHost({seats:["me"],names:["dana"],online:true})'); assert(L.until(() => /^HORN-/.test(h.eval('Sock.code')), 50)); const code = h.eval('Sock.code');
  a.eval(`onlineJoin("${code}","Ann")`); assert(L.until(() => a.eval('Net.c&&Net.c.seat') === 1, 300));
  b.eval(`onlineJoin("${code}","Bob")`); assert(L.until(() => b.eval('Net.c&&Net.c.seat') === 2, 300));
  b.eval('cmd("seat",{to:4})'); assert(L.until(() => b.eval('Cmd.me') === 4, 200)); L.run(10);
  if (!stay) { for (const g of [h, a, b]) g.eval('cmd("ready")'); assert(L.until(() => [h, a, b].every(g => g.eval('phase') === 'PLAY'), 600), 'all in the maze'); }
  for (const g of [h, a, b]) g.eval(SPY);
  return { L, h, a, b };
}
const clear = (R) => { R.h.eval('VS.t+=20000'); for (const g of [R.h, R.a, R.b]) g.eval('window.__say.length=0'); };
const key = (g, k) => g.eval(`document.dispatch('keydown',{key:${JSON.stringify(k)},repeat:false})`);

test('phrases: eight for each side, ids kept, no dashes', () => {
  const { h } = room(9701, true);
  assertEq(h.eval('vsSayList("adv").map(q=>q.id).join()'), 'here,help,danger,exit,cell,rescue,wait,good');
  assertEq(h.eval('vsSayList("mino").map(q=>q.id).join()'), 'here,prey,cutoff,spread,guard,ambush,mine,good');
});

test('phrases: every one reaches its own side and never the other, and the other side\'s phrase is refused', () => {
  const R = room(9710), { L, h, a, b } = R;
  for (const id of JSON.parse(h.eval('JSON.stringify(vsSayList("adv").map(q=>q.id))'))) {
    clear(R); a.eval(`cmd("ping",{kind:"${id}"})`); L.run(50); const say = h.eval(`vsSayDef("${id}").say`);
    assert(h.eval(`window.__say.some(m=>m.indexOf("ANN: ${say}")>=0)`), id + ' heard by her side'); assert(b.eval('!window.__say.some(m=>/ANN/.test(m))'), id + ' not by the other');
  }
  for (const id of JSON.parse(h.eval('JSON.stringify(vsSayList("mino").map(q=>q.id))'))) {
    clear(R); b.eval(`cmd("ping",{kind:"${id}"})`); L.run(50); const say = h.eval(`vsSayDef("${id}").say`);
    assert(b.eval(`window.__say.some(m=>m.indexOf("BOB: ${say}")>=0)`), id + ' heard by the pack'); assert(h.eval('!window.__say.some(m=>/BOB/.test(m))') && a.eval('!window.__say.some(m=>/BOB/.test(m))'), id + ' not by the adventurers');
  }
  clear(R); a.eval('cmd("ping",{kind:"cutoff"})'); b.eval('cmd("ping",{kind:"rescue"})'); L.run(50);
  for (const g of [h, a, b]) assert(g.eval('!window.__say.some(m=>/CUT HIM|RESCUE/.test(m))'), 'refused');
});

test('phrases: the words are made on the device that shows them, whatever the host sends', () => {
  const R = room(9720), { L, h, a } = R; clear(R);
  h.eval('netEvent({k:"p",team:0,seat:0,kind:"here",m:"RUDE WORDS",r:5,c:5}); netEvent({k:"p",team:0,seat:0,kind:"RUDE WORDS",m:"RUDE WORDS",r:5,c:5})'); L.run(50);
  assert(a.eval('window.__say.some(m=>/DANA: OVER HERE/.test(m))'), 'the set phrase'); assert(a.eval('!window.__say.some(m=>/RUDE/.test(m))'), 'and nothing else');
  assert(h.eval('var r=null,_n=netEvent; netEvent=function(e){ r=e; }; VS.t+=20000; vsPing(0,"good"); netEvent=_n; r&&!("m" in r)'), 'no words are sent');
});

test('phrases: four in ten seconds at most, 1.5 s apart, by the host\'s clock', () => {
  const { h } = room(9730);
  assertEq(h.eval('VS.t=60000; [0,1000,1600,3200,4800,6400,9900,10100].map(d=>{ VS.t=60000+d; return vsPing(0,"good")?1:0; }).join("")'), '10111001');
});

test('phrases: MUTE hides a teammate on this device only, and can be undone', () => {
  const R = room(9740), { L, h, a } = R;
  assert(/MUTE DANA/.test(a.eval('vsMuteHTML("x_")')) && !/ANN|BOB/.test(a.eval('vsMuteHTML("x_")')), 'my own team, not me and not the other row');
  a.eval('VsMute.who[vsSeats()[0].ctl]=true; VS.says=[]'); clear(R); h.eval('cmd("ping",{kind:"here"})'); L.run(50);
  assert(a.eval('!window.__say.some(m=>/DANA/.test(m))&&!VS.says.length'), 'neither words nor ring'); assert(h.eval('window.__say.some(m=>/DANA: OVER HERE/.test(m))'), 'the others hear her');
  assert(/DANA MUTED/.test(a.eval('vsMuteHTML("x_")')));
  a.eval('VsMute.who[vsSeats()[0].ctl]=false'); clear(R); h.eval('cmd("ping",{kind:"here"})'); L.run(50); assert(a.eval('window.__say.some(m=>/DANA: OVER HERE/.test(m))'));
  a.eval('VsMute.who.z=true; Sock.code="HORN-OTHER"'); assertEq(a.eval('vsMuted("z")'), false, 'another room starts clean');
});

test('phrases: Q opens, a number picks and leaves the weapon alone, Q twice is OVER HERE, ESC closes without a pause, five seconds close it', () => {
  const { h } = room(9750);
  h.eval('introShouldPlay=()=>false'); key(h, 'x'); // (the first key of all belongs to the splash)
  h.eval('var K=[]; Cmd.taps.push(c=>{ if(c.type!=="move") K.push(c.type+":"+(c.kind||c.i||"")); });');
  key(h, 'q'); assertEq(h.eval('SayUi.open'), true); key(h, '4'); assertEq(h.eval('K.join()'), 'ping:exit'); assertEq(h.eval('SayUi.open'), false);
  h.eval('K.length=0'); key(h, 'q'); key(h, 'q'); assertEq(h.eval('K.join()'), 'ping:here');
  h.eval('K.length=0'); key(h, 'q'); key(h, 'Escape'); assertEq(h.eval('K.join()+SayUi.open+pauseOpen'), 'falsefalse');
  key(h, '2'); assertEq(h.eval('K.join()'), 'weapon:1', 'closed: numbers are weapons again');
  key(h, 'q'); h.eval('SayUi.until=0; vsPingUi()'); assertEq(h.eval('SayUi.open'), false);
  key(h, 'q'); h.eval('togglePause(true)'); assertEq(h.eval('SayUi.open'), false, 'a pause puts it away'); h.eval('togglePause(false)');
});

test('phrases: a controller opens it with View, the d-pad and A are the panel\'s and the stick still walks', () => {
  const { h } = room(9760);
  h.eval('var K=[]; Cmd.taps.push(c=>{ if(c.type!=="move") K.push(c.type+":"+(c.kind||"")); }); var pd=(b,x)=>({axes:[x||0,0,0,0],buttons:Array.from({length:17},(_,i)=>({pressed:b.indexOf(i)>=0,value:0}))}); GP.prev=[]; GP.covered=false; gpStep(pd([]),1); gpStep(pd([8]),2); gpStep(pd([]),3);');
  assertEq(h.eval('SayUi.open'), true);
  h.eval('gpStep(pd([13],1),4)'); assertEq(h.eval('SayUi.at'), 2); assert(h.eval('GP.moving&&GP.mx===1&&GP.my===0'), 'he walks on by the stick, not by the d-pad');
  h.eval('gpStep(pd([]),5); gpStep(pd([15]),6); gpStep(pd([]),7); gpStep(pd([0]),8);'); assertEq(h.eval('K.join()'), 'ping:exit', 'A sends, and does not also interact'); assertEq(h.eval('SayUi.open'), false);
});

test('good game: said once at the end, by people, seen by both rows, gone at the next match', () => {
  const R = room(9770), { L, h, a, b } = R;
  assertEq(h.eval('cmd("gg")'), false, 'not in a round');
  h.eval('VS.round=VS.rounds; while(VS.history.length<VS.rounds) VS.history.push({round:VS.history.length+1,advTeam:0,pts:[10,5],rows:[],caps:0,rescues:0}); VS.total=[40,20]; phase="VS"; vsFinal(); vsFinalSkip();');
  assert(L.until(() => a.eval('vsEnded()') && b.eval('vsEnded()'), 300), 'everyone is at the end'); for (const g of [a, b]) g.eval('vsFinalSkip()');
  assert(/vsGGBtn/.test(b.eval('vsGGHTML()')));
  b.eval('cmd("gg"); cmd("gg")'); L.run(80);
  for (const g of [h, a, b]) assert(/GOOD GAME: BOB</.test(g.eval('vsGGHTML()')), 'both rows see it');
  assert(!/vsGGBtn/.test(b.eval('vsGGHTML()')) && /vsGGBtn/.test(a.eval('vsGGHTML()')), 'his button is gone, hers is not');
  h.eval('vsRematch()'); L.run(80); assert(!/GOOD GAME: /.test(h.eval('vsGGHTML()')) && !/GOOD GAME: /.test(a.eval('vsGGHTML()')));
  const solo = L.game(9779); solo.eval('vsStart()'); assertEq(solo.eval('vsGGHTML()+vsMuteHTML("x_")'), '', 'nothing of it against bots alone');
});
