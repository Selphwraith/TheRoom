'use strict';
// relay.test.js: the relay's room rules (relay/room.js) and the game's socket to it
// (docs/HORNFALL_MASTER.md (MULTIPLAYER_DESIGN), step R4). No real network: tests/relayhub.js stands in for the sockets.
const fs = require('fs'), path = require('path');
const relay = require('../relay/room.js');
const { makeOnline } = require('./relayhub');
const { test, assert, assertEq } = require('./t');

// a room with a pretend clock, and what each connection was sent
function room(limits) {
  const R = { now: 0, got: {}, closed: [] };
  const io = { now: () => R.now, send: (c, t) => { (R.got[c] = R.got[c] || []).push(JSON.parse(t)); }, close: (c) => R.closed.push(c) };
  R.room = relay.makeRoom('HORN-TEST', io, limits); R.last = (c) => (R.got[c] || [])[(R.got[c] || []).length - 1]; R.all = (c) => R.got[c] || [];
  return R;
}

test('relay: a code is HORN and four characters that cannot be mistaken, and what a person types is tidied into one', () => {
  for (let i = 0; i < 200; i++) assert(/^HORN-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}$/.test(relay.newCode()), 'shape');
  assertEq(relay.cleanCode('horn-4k7q'), 'HORN-4K7Q'); assertEq(relay.cleanCode(' 4k7q '), 'HORN-4K7Q'); assertEq(relay.cleanCode('HORN 4K 7Q'), 'HORN-4K7Q');
  assertEq(relay.cleanCode('4K7'), ''); assertEq(relay.cleanCode('4K7O'), '', 'no letter O in a code'); assertEq(relay.cleanCode(''), '');
});

test('relay: text from a joined device reaches the host stamped with who sent it; the host\'s text reaches only whom it names', () => {
  const R = room(); const r = R.room;
  assert(r.hostOpen(1)); assertEq(R.last(1).r, 'room'); assertEq(R.last(1).code, 'HORN-TEST');
  assertEq(r.joinOpen(2), 'c1'); assertEq(r.joinOpen(3), 'c2'); assertEq(R.last(2).id, 'c1'); assertEq(R.all(1).filter(m => m.r === 'join').length, 2);
  r.message(2, JSON.stringify({ d: 'hello', from: 'c2', seat: 0 }));
  assertEq(JSON.stringify(R.last(1)), '{"r":"in","from":"c1","d":"hello"}', 'the relay says who it was, whatever he wrote');
  r.message(1, JSON.stringify({ m: [['c1', 'for one'], ['c2', 'for two'], ['c9', 'for nobody']] }));
  assertEq(JSON.stringify(R.last(2)), '{"d":"for one"}'); assertEq(JSON.stringify(R.last(3)), '{"d":"for two"}');
  const before = R.all(3).length; r.message(2, JSON.stringify({ m: [['c2', 'from a joined device']] }));
  assertEq(R.all(3).length, before, 'a joined device cannot write to another'); assertEq(R.all(1).filter(m => m.r === 'in').length, 1);
  r.message(2, '{"r":"ping"}'); assertEq(R.last(2).r, 'pong');
});

test('relay: eight to a room, no rubbish, not too big and not too fast', () => {
  const R = room({ JOINED_PER_S: 5, MAX_TEXT: 200 }); const r = R.room; r.hostOpen(1);
  for (let i = 0; i < 7; i++) assert(r.joinOpen(10 + i), 'joined ' + i);
  assertEq(r.joinOpen(99), null); assertEq(R.last(99).why, 'full'); assert(R.closed.indexOf(99) >= 0); assertEq(r.people(), 8);
  const n = () => R.all(1).filter(m => m.r === 'in').length;
  r.message(10, 'not json'); r.message(10, '"a string"'); r.message(10, JSON.stringify({ d: 5 })); r.message(77, JSON.stringify({ d: 'a stranger' })); assertEq(n(), 0);
  r.message(10, JSON.stringify({ d: 'x'.repeat(300) })); assertEq(n(), 0, 'too big');
  R.now += 1000;
  for (let i = 0; i < 12; i++) r.message(10, JSON.stringify({ d: 'm' + i })); assertEq(n(), 5, 'five a second, the rest refused');
  R.now += 1000; r.message(10, JSON.stringify({ d: 'later' })); assertEq(n(), 6, 'and again the next second');
});

test('relay: a goodbye is told at once; a dropped line keeps its place a short while and can come back with its token', () => {
  const R = room(); const r = R.room; r.hostOpen(1); r.joinOpen(2); r.joinOpen(3); const tok = R.last(3).token;
  r.message(2, '{"r":"bye"}'); assertEq(JSON.stringify(R.last(1)), '{"r":"left","id":"c1"}');
  r.closed(3); R.now += 3000; r.tick(); assert(R.last(1).id !== 'c2' || R.last(1).r !== 'left', 'not gone yet');
  assertEq(r.joinOpen(4, tok), 'c2'); assertEq(R.last(4).back, 1, 'back in the same place');
  r.message(4, JSON.stringify({ d: 'still me' })); assertEq(R.last(1).from, 'c2');
  R.now += 60000; r.tick(); assertEq(R.all(1).filter(m => m.r === 'left').length, 1, 'no second goodbye for one who came back');
  r.closed(4); R.now += relay.LIMITS.RESUME_MS + 1; r.tick(); assertEq(JSON.stringify(R.last(1)), '{"r":"left","id":"c2"}', 'gone too long');
  assertEq(r.joinOpen(5, tok), 'c3', 'his token is no good now: he is a new arrival');
});

test('relay: the room is the host\'s. Nobody else can take it; when he leaves or stays gone it ends and everyone is told', () => {
  let R = room(); let r = R.room; r.hostOpen(1); const tok = R.last(1).token; r.joinOpen(2);
  assertEq(r.hostOpen(7), false, 'the code is taken'); assertEq(r.hostOpen(7, 'WRONG'), false);
  r.closed(1); R.now += 5000; r.tick(); assert(!r.dead, 'his line dropped: the room waits');
  assert(r.hostOpen(8, tok), 'he is back'); r.message(8, JSON.stringify({ m: [['c1', 'on we go']] })); assertEq(R.last(2).d, 'on we go');
  r.closed(8); R.now += relay.LIMITS.HOST_GRACE_MS + 1; r.tick();
  assert(r.dead); assertEq(JSON.stringify(R.last(2)), '{"r":"end","why":"host"}'); assertEq(r.joinOpen(9), null); assertEq(R.last(9).why, 'noroom');
  R = room(); r = R.room; r.hostOpen(1); r.joinOpen(2); r.message(1, '{"r":"end"}'); assert(r.dead && R.last(2).r === 'end', 'he leaves on purpose: at once');
  R = room(); r = R.room; r.hostOpen(1); R.now += relay.LIMITS.IDLE_MS + 1; r.tick(); assertEq(r.why, 'idle');
  R = room(); r = R.room; r.hostOpen(1); for (let t = 0; t < relay.LIMITS.LIFE_MS + 60000; t += 60000) { R.now += 60000; r.message(1, '{"r":"ping"}'); r.tick(); } assertEq(r.why, 'old', 'two hours at most');
});

test('relay: the Cloudflare file and the PC file both run these same rooms, and nothing in them stores anything', () => {
  const dir = path.join(__dirname, '..', 'relay');
  const w = fs.readFileSync(path.join(dir, 'worker.js'), 'utf8'), l = fs.readFileSync(path.join(dir, 'local.js'), 'utf8'), t = fs.readFileSync(path.join(dir, 'wrangler.toml'), 'utf8'), rm = fs.readFileSync(path.join(dir, 'room.js'), 'utf8');
  assert(/import relay from '\.\/room\.js'/.test(w) && /relay\.makeRoom\(/.test(w) && /export class Room/.test(w), 'worker');
  assert(/require\('\.\/room\.js'\)/.test(l) && /relay\.makeRoom\(/.test(l), 'local');
  assert(/class_name = "Room"/.test(t) && /new_sqlite_classes = \["Room"\]/.test(t), 'the free plan\'s kind of Durable Object');
  for (const src of [w, l, rm]) assert(!/storage\.(put|get|sql)|localStorage|writeFile|appendFile/.test(src), 'nothing is stored');
});

// ── the game's socket ──
const names = g => g.eval('VS.teams.map(t=>t.m.map(m=>m.bot?"-":m.name).join()).join("|")');

test('online: a host is given a code, two devices join by typing it, and a round is played through the relay', () => {
  const L = makeOnline(); const h = L.game(9301), a = L.game(9302), b = L.game(9303);
  assertEq(h.eval('onlineReady()'), true); assertEq(h.eval('onlineHost()'), true);
  assert(L.until(() => /^HORN-/.test(h.eval('Sock.code')), 50), 'a code'); const code = h.eval('Sock.code');
  assertEq(a.eval(`onlineJoin(${JSON.stringify(code.toLowerCase().replace('-', ' '))},"ann")`), true); assertEq(b.eval(`onlineJoin("${code}","Bob",4)`), true);
  assert(L.until(() => a.eval('Net.c&&Net.c.seat') === 1 && b.eval('Net.c&&Net.c.seat') === 4, 300), 'seated');
  assertEq(names(h), 'YOU,ANN,-,-|BOB,-,-,-');
  h.eval('cmd("ready")'); a.eval('cmd("ready")'); b.eval('cmd("ready")');
  assert(L.until(() => [h, a, b].every(g => g.eval('phase') === 'PLAY'), 600), 'everyone in the maze');
  assertEq(a.eval('grid.map(r=>r.join("")).join("|")'), h.eval('VS.grid0.join("|")'), 'the same maze');
  h.eval('VS.t=VS_HEAD_MS+1; var A=players.find(p=>p.vs===VS.teams[0].m[1]); for(let r=10;r<=24;r++) for(let c=10;c<=40;c++) grid[r][c]=FLOOR; invalidateFloorCache(); A.r=16;A.c=14;A.rx=tx(14);A.ry=ty(16); enemies.forEach(e=>{ if(!e._human){ e.stunned=true; e.stunTimer=9e9; } });'); L.run(30);
  a.eval('KEYS["d"]=true;'); L.run(50); a.eval('KEYS["d"]=false;'); L.run(60);
  assert(h.eval('A.rx>tx(14)+30'), 'her keys move her on the host'); assert(Math.abs(a.eval('P.rx') - h.eval('A.rx')) < 2, 'and her screen agrees');
  assert(b.eval('VS.myMino&&EXIT.r===-99'), 'the Minotaur\'s device still holds no exit');
  const sent = L.hub.rooms.get(code).stats; assert(sent.relayed > 50 && sent.refused === 0, 'through the room, nothing refused: ' + JSON.stringify(sent));
});

test('online: a rude name is not shown, a wrong code is told plainly, and an unreachable relay is told too', () => {
  const L = makeOnline(); const h = L.game(9311), a = L.game(9312), c = L.game(9313), d = L.game(9314);
  h.eval('onlineHost()'); L.until(() => /^HORN-/.test(h.eval('Sock.code')), 50); const code = h.eval('Sock.code');
  a.eval(`onlineJoin("${code}", netRot("shpxre"))`); L.until(() => a.eval('Net.c&&Net.c.seat') === 1, 300);
  assertEq(names(h), 'YOU,PLAYER 2,-,-|-,-,-,-');
  assertEq(h.eval('[netNameClean("ann b"),netNameClean("  x_x  "),netNameClean("ASSASSIN"),netNameClean("ass"),netNameClean(""),netNameClean("YOU"),netNameClean("a".repeat(30)),netNameClean("5h1t head","P")].join("|")'), 'ANN B|XX|ASSASSIN|PLAYER|PLAYER|PLAYER|AAAAAAAAAAAA|P');
  const free = 'ABCDEFGHJKLMNPQRSTUVWXYZ'.split('').map(x => 'HORN-' + x + x + x + x).find(x => x !== code);
  assertEq(c.eval(`onlineJoin("${free}","Cy")`), true); L.run(30);
  assertEq(c.eval('Sock.last&&Sock.last.why'), 'noroom'); assertEq(c.eval('Sock.last.msg'), 'NO ROOM HAS THAT CODE'); assertEq(c.eval('Sock.state+"/"+vsMode+"/"+Net.role'), 'off/false/null');
  assertEq(c.eval('onlineJoin("12","Cy")'), false, 'not a code at all'); assertEq(c.eval('Sock.why'), 'badcode');
  L.hub.up = false; assertEq(d.eval(`onlineJoin("${code}","Dee")`), true); L.run(30);
  assertEq(d.eval('Sock.last&&Sock.last.why'), 'noconnect'); assertEq(d.eval('Sock.state'), 'off');
  d.eval('Net.relayUrl=""; '); assertEq(d.eval('onlineReady()'), false, 'with no relay address there is no online play'); assertEq(d.eval('onlineHost()'), false);
});

test('online: a joined device whose line drops for a moment comes back to its own seat, and the host never knew', () => {
  const L = makeOnline(); const h = L.game(9321), a = L.game(9322);
  h.eval('onlineHost()'); L.until(() => /^HORN-/.test(h.eval('Sock.code')), 50); a.eval(`onlineJoin("${h.eval('Sock.code')}","Ann")`);
  L.until(() => a.eval('Net.c&&Net.c.seat') === 1, 300); h.eval('cmd("ready")'); a.eval('cmd("ready")'); L.until(() => a.eval('phase') === 'PLAY' && h.eval('phase') === 'PLAY', 600);
  const id = a.eval('Sock.id');
  L.hub.cut(L.sock(a)); assertEq(a.eval('Sock.state'), 'retry'); L.run(90);
  assertEq(a.eval('Sock.state+"/"+Sock.id'), 'open/' + id, 'back, as the same device'); assertEq(names(h), 'YOU,ANN,-,-|-,-,-,-', 'her seat was never a bot\'s');
  assertEq(a.eval('phase+"/"+Net.c.seat'), 'PLAY/1'); const n = a.eval('Net.c.n'); L.run(30); assert(a.eval('Net.c.n') > n, 'and pictures flow again');
});

test('online: one who stays gone is a bot; when the host leaves, everyone is sent back to the title and told why', () => {
  const L = makeOnline(); const h = L.game(9331), a = L.game(9332), b = L.game(9333);
  h.eval('onlineHost()'); L.until(() => /^HORN-/.test(h.eval('Sock.code')), 50); const code = h.eval('Sock.code');
  a.eval(`onlineJoin("${code}","Ann")`); b.eval(`onlineJoin("${code}","Bob")`); L.until(() => b.eval('Net.c&&Net.c.seat') === 2 && a.eval('Net.c&&Net.c.seat') === 1, 300);
  // Ann's device dies for good: no goodbye, no coming back
  const w = L.sock(a); L.games.splice(L.games.indexOf(a), 1); L.hub.cut(w);
  L.run(Math.ceil(7000 / 16)); assertEq(names(h), 'YOU,-,BOB,-|-,-,-,-', 'the relay told the host, and a bot has her seat');
  // Bob leaves on purpose from the stop's MAIN MENU
  b.eval('vsLeave()'); L.run(5); assertEq(names(h), 'YOU,-,-,-|-,-,-,-', 'a goodbye is at once'); assertEq(b.eval('Sock.state+"/"+vsMode+"/"+phase'), 'off/false/MENU');
  const c = L.game(9334); c.eval(`onlineJoin("${code}","Cy")`); L.until(() => c.eval('Net.c&&Net.c.seat') === 1, 300);
  h.eval('vsLeave()'); L.run(10);
  assertEq(c.eval('Sock.last&&Sock.last.msg'), 'THE HOST HAS LEFT. THE MATCH IS OVER'); assertEq(c.eval('vsMode+"/"+phase+"/"+Sock.state+"/"+Net.role'), 'false/MENU/off/null');
  assertEq(L.hub.rooms.size, 0, 'and the room is gone'); assertEq(h.eval('Sock.state+"/"+vsMode'), 'off/false');
  assertEq(h.eval('onlineHost()'), true, 'he can host again'); L.until(() => /^HORN-/.test(h.eval('Sock.code')), 50); assert(h.eval('Sock.code') !== '', 'with a new room');
});

test('online: a host whose line drops for a moment keeps his room; the match goes on', () => {
  const L = makeOnline(); const h = L.game(9341), a = L.game(9342);
  h.eval('onlineHost()'); L.until(() => /^HORN-/.test(h.eval('Sock.code')), 50); const code = h.eval('Sock.code'); a.eval(`onlineJoin("${code}","Ann")`);
  L.until(() => a.eval('Net.c&&Net.c.seat') === 1, 300);
  L.hub.cut(L.sock(h)); assertEq(h.eval('Sock.state'), 'retry'); L.run(120);
  assertEq(h.eval('Sock.state+"/"+Sock.code'), 'open/' + code); assertEq(names(h), 'YOU,ANN,-,-|-,-,-,-'); assertEq(a.eval('vsMode&&phase'), 'VS', 'Ann is still in the match');
  h.eval('cmd("ready")'); a.eval('cmd("ready")'); assert(L.until(() => a.eval('phase') === 'PLAY', 600), 'and it plays');
});
