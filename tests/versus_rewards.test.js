'use strict';
// versus_rewards.test.js: why a versus match is worth winning (docs/HORNFALL_MASTER.md (VERSUS_REWARDS_DESIGN), slices R1 to R3):
// the finish, the awards, and the record each device keeps. (The fake page has no setInterval: the tests move the clock and call vsFinalTick.)
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');
const { makeOnline } = require('./relayhub');
const KEY = 'labyrinth_versus_record';
function match(seed, opts) { const g = createGame({ seed }); g.eval('gold=77; totalRuns=3; tier=1; score=5;'); g.eval('vsStart(' + JSON.stringify(opts || {}) + ')'); return g; }
const ov = g => g.eval('document.getElementById("ov").innerHTML');
const book = (g, b) => { const all = JSON.parse(g.storage.getItem(KEY) || '{"by":{}}'), k = Object.keys(all.by)[0]; return (k && all.by[k][b]) || { m: 0, w: 0, l: 0, d: 0, streak: 0 }; };
// four quick rounds: in the rounds listed in `mine` every adventurer gets out, in the others nobody comes near
function play4(g, outRounds) {
  for (let r = 1; r <= 4; r++) { g.eval('vsNextRound()');
    if (outRounds.indexOf(r) >= 0) g.eval('players.forEach(p=>{ if(!p.ghost) vsEscaped(p), p.escaped=true, p.out=true; });');
    else g.eval('players.forEach(p=>{ p.alive=false; p.out=true; p.lost=true; p.minD=p.startD; });');
    g.tick(16); assertEq(g.eval('phase'), 'VS', 'round ' + r + ' over'); }
}
const step = (g, ms) => { g.clock.advance(ms); g.eval('vsFinalTick()'); };

test('rewards: the turning round is the last time the winner took the lead', () => {
  const g = createGame({ seed: 1 }), t = h => g.eval('JSON.stringify(vsTurning(' + JSON.stringify(h.map((p, i) => ({ round: i + 1, pts: p }))) + '))');
  assertEq(t([[10, 0], [0, 5], [0, 3], [0, 1]]), '{"winner":0,"round":1}', 'ahead from the first round');
  assertEq(t([[10, 0], [0, 20], [30, 0], [0, 5]]), '{"winner":0,"round":3}', 'the lead changed twice: the last change counts');
  assertEq(t([[0, 10], [10, 0], [0, 0], [5, 0]]), '{"winner":0,"round":4}', 'level, then won in the last round');
  assertEq(t([[10, 0], [0, 10]]), '{"winner":-1,"round":0}', 'a draw has none');
});

test('rewards: what each seat did is counted over the match (first out, times taken, rounds run, the nearest miss)', () => {
  const g = match(701); g.eval('vsNextRound()');
  g.eval('var A=players[0],B=players[1],C=players[2],D=players[3]; vsEscaped(A); A.escaped=true; A.out=true; vsEscaped(B); B.escaped=true; B.out=true; vsCapture(C); vsFree(C,D); C.minD=4; D.minD=9;');
  g.eval('vsEndRound("TIME")');
  const m = i => JSON.parse(g.eval(`(function(){ const m=VS.teams[0].m[${i}]; return JSON.stringify([m.escapes,m.firsts,m.taken,m.ran,m.rescues,m.near]); })()`));
  assertEq(JSON.stringify(m(0)), '[1,1,0,1,0,null]', 'out first'); assertEq(JSON.stringify(m(1)), '[1,0,0,1,0,null]', 'out second');
  assertEq(JSON.stringify(m(2)), '[0,0,1,1,0,{"d":4,"round":1}]', 'taken once, 4 steps short'); assertEq(JSON.stringify(m(3)), '[0,0,0,1,1,{"d":9,"round":1}]', 'freed one');
  assert(g.eval('VS.teams[1].m.reduce((a,m)=>a+m.caps,0)') === 1, 'and a Minotaur has the capture');
});

test('rewards: the awards. MVP by the table with its ties, the others by their own rules, two a seat at most, none where nobody earned it', () => {
  const g = match(702);
  const set = (seat, o) => g.eval(`Object.assign(cmdMember(${seat}),${JSON.stringify(o)})`);
  const aw = () => JSON.parse(g.eval('JSON.stringify(vsAwards())')), by = id => aw().find(a => a.id === id);
  g.eval('VS.history=[{round:1,pts:[10,50]}]'); // team 1 won
  assertEq(aw().length, 0, 'nobody did anything: no award is shown');
  set(0, { escapes: 2, firsts: 1, rescues: 1, taken: 1 }); // 6+1+2-1 = 8
  set(4, { caps: 4 });                                      // 8
  assertEq(g.eval('vsMvpPts(cmdMember(0))'), 8); assertEq(by('mvp').seats.join(), '4', 'level on points: the one taken fewer times');
  set(0, { taken: 0, escapes: 2, firsts: 0, rescues: 1 });  // 8, never taken either
  assertEq(by('mvp').seats.join(), '4', 'still level: the winning team\'s'); assertEq(by('mvp').detail, '8 POINTS');
  g.eval('VS.history=[{round:1,pts:[50,10]}]'); assertEq(by('mvp').seats.join(), '0', 'and the other way when the other team won');
  // first out: alone at the top, or not given
  set(0, { firsts: 2 }); set(1, { firsts: 1 }); assertEq(by('first').seats.join(), '0'); assertEq(by('first').detail, '2 ROUNDS');
  set(1, { firsts: 2 }); assertEq(by('first'), undefined, 'a tie for FIRST OUT: not given');
  // the liberator and the jailer: at least two, shared
  set(2, { rescues: 2 }); set(3, { rescues: 2 }); assertEq(by('liberator').seats.join(), '2,3', 'shared'); assertEq(by('liberator').names.length, 2);
  set(2, { rescues: 1 }); set(3, { rescues: 1 }); set(0, { rescues: 1 }); assertEq(by('liberator'), undefined, 'one each is not enough');
  assertEq(by('jailer').seats.join(), '4'); assertEq(by('jailer').detail, '4 CAPTURES');
  // so close: the nearest, the later round on a tie, and not from far away
  set(2, { near: { d: 3, round: 1 } }); set(3, { near: { d: 3, round: 2 } }); assertEq(by('close').seats.join(), '3', 'the later round'); assert(/3 STEPS FROM THE EXIT IN ROUND 2/.test(by('close').detail));
  set(2, { near: { d: 40, round: 1 } }); set(3, { near: { d: 16, round: 2 } }); assertEq(by('close'), undefined, 'sixteen steps is not close');
  // ghost: out every round he ran, never taken
  set(1, { ran: 2, escapes: 2, taken: 0 }); set(0, { ran: 2, escapes: 2, taken: 1 }); assertEq(by('ghost').seats.join(), '1');
  // two a seat at most
  set(4, { caps: 9, firsts: 0, rescues: 5, ran: 1, escapes: 1, taken: 0 }); set(0, { firsts: 0 }); set(1, { firsts: 0 });
  const mine = aw().filter(a => a.seats.indexOf(4) >= 0).map(a => a.id); assertEq(mine.join(), 'mvp,liberator', 'seat 4 earned four and holds the first two');
  assert(aw().every(a => a.names.length === a.seats.length && a.bots.length === a.seats.length), 'each carries its names and whether a bot');
});

test('rewards: the finish. A banner, the score counted up round by round, the turning round, the awards one by one, then the buttons', () => {
  const g = match(703); play4(g, [1, 3]); // my team (the adventurers in 1 and 3) all get out; theirs never do
  assertEq(g.eval('VS.fin.res'), 'w'); let h = ov(g);
  assert(/VICTORY/.test(h) && /slam/.test(h), 'the banner slams in'); assert(/TAP TO SKIP/.test(h) && !/vsAgain/.test(h), 'no buttons yet');
  assert(/YOU <span[^>]*>0<\/span>/.test(h) && !/ROUND 1 \(/.test(h), 'the score starts at nothing');
  step(g, 1100 + 500); h = ov(g); assert(/ROUND 1 \(YOU ESCAPING\)/.test(h) && !/ROUND 2 \(/.test(h), 'round 1 is being counted'); assert(!/slam/.test(h), 'the banner is not thrown in again');
  const mid = +/YOU <span[^>]*>(\d+)</.exec(h)[1], r1 = g.eval('VS.history[0].pts[0]'); assert(mid > 0 && mid < r1, 'half way up round 1: ' + mid + ' of ' + r1);
  step(g, 3600); h = ov(g); assert(/ROUND 4 \(YOU HUNTING\)/.test(h), 'all four rounds'); assert(/AHEAD FROM THE FIRST ROUND/.test(h) && !/TURNING ROUND/.test(h), 'led all the way');
  assertEq(+/YOU <span[^>]*>(\d+)</.exec(h)[1], g.eval('VS.total[0]'), 'the whole score');
  const n = g.eval('VS.final.awards.length'); assert(n >= 2, 'awards were earned: ' + n);
  step(g, 400); h = ov(g); assertEq((h.match(/border-radius:3px;color:#e8dcc0;">/g) || []).length, 1, 'the first award'); assert(/🏆/.test(h), 'the MVP first');
  step(g, n * 650 + 400); h = ov(g); assert(g.eval('VS.fin.done'), 'over'); assertEq((h.match(/border-radius:3px;color:#e8dcc0;">/g) || []).length, n, 'all the awards');
  assert(/vsAgain/.test(h) && /MAIN MENU/.test(h) && !/TAP TO SKIP/.test(h), 'the buttons'); assert(/WITH BOTS: 1 WON · 0 LOST/.test(h), 'the record: ' + (/WITH [^<]*/.exec(h) || [''])[0]);
  assert(/THIS ROOM: YOU <span[^>]*>1<\/span> · THEM <span[^>]*>0</.test(h), 'the room\'s score'); assert(/ROUND 4: /.test(h), 'and the last round\'s detail');
  // drawn again (someone left, the merchant's screen asked for): still the end, and nothing is counted twice
  g.eval('vsStop(); vsFinal();'); assert(/VICTORY/.test(ov(g)) && /vsAgain/.test(ov(g)), 'vsStop at the end shows the end');
  assertEq(book(g, 'bots').m, 1, 'one match in the book'); assertEq(g.eval('VS.series.join()'), '1,0');
});

test('rewards: a tap or a key skips to the end, and a device that asks for less motion gets it at once', () => {
  let g = match(704); play4(g, [2, 4]); // the rivals get out, mine never do
  assert(/DEFEAT/.test(ov(g)) && !g.eval('VS.fin.done'), 'lost, and still counting');
  g.eval('document.dispatch("pointerdown",{})'); assert(g.eval('VS.fin.done') && /vsAgain/.test(ov(g)), 'a tap ends it'); assertEq(g.eval('vsFinalSkip()'), false, 'nothing left to skip');
  assert(/BEHIND FROM THE FIRST ROUND/.test(ov(g)) && /WITH BOTS: 0 WON · 1 LOST/.test(ov(g)), 'the loser\'s lines');
  g = createGame({ seed: 705 }); g.eval('window.matchMedia=()=>({matches:true}); vsStart({})'); play4(g, [1, 3]);
  assert(g.eval('VS.fin.done') && /vsAgain/.test(ov(g)) && !/slam/.test(ov(g)), 'less motion: the whole screen at once, no slam');
});

test('rewards: the turning round is marked, and a match won in the last round says so', () => {
  const g = match(706); g.eval('VS.auto=false');
  g.eval('VS.round=4; VS.history=[{round:1,advTeam:0,pts:[10,40],rows:[],caps:0,rescues:0},{round:2,advTeam:1,pts:[50,10],rows:[],caps:0,rescues:0},{round:3,advTeam:0,pts:[0,30],rows:[],caps:0,rescues:0},{round:4,advTeam:1,pts:[60,0],rows:[],caps:0,rescues:0}]; VS.total=[120,80]; phase="VS"; vsFinal(); vsFinalSkip();');
  const h = ov(g); assert(/ROUND 4 \(YOU HUNTING\): 60 to 0 <span[^>]*>◆ THE TURNING ROUND/.test(h), 'round 4 is marked'); assert(/WON AT THE LAST GATE/.test(h));
  assertEq((h.match(/TURNING ROUND/g) || []).length, 1, 'only that one');
});

test('rewards: PLAY AGAIN keeps the room\'s score and crowns the winners; a watched match (a bot in my seat) is not in the record', () => {
  const g = match(707); play4(g, [1, 3]); g.eval('vsFinalSkip(); vsRematch();');
  assertEq(g.eval('phase+VS.round+"|"+VS.series.join()+"|"+VS.crown'), 'VS0|1,0|0'); assert(/THIS ROOM: YOU/.test(ov(g)), 'the merchant\'s screen shows it');
  play4(g, [2, 4]); g.eval('vsFinalSkip()'); assertEq(g.eval('VS.series.join()+"|"+VS.crown'), '1,1|1');
  const b = book(g, 'bots'); assertEq([b.m, b.w, b.l, b.streak, b.best].join(), '2,1,1,0,1', 'a win then a loss'); assert(b.esc >= 2, 'my escapes are added: ' + b.esc);
  assertEq(book(g, 'people').m, 0, 'nothing in the people\'s book');
  const w = match(708, { auto: true }); play4(w, [1, 3]); assertEq(w.storage.getItem(KEY), null, 'a watched match writes nothing');
});

test('rewards: the record is its own save, in a backup, and the title shows VERSUS RECORD once a match is finished', () => {
  const g = match(709); assert(!/btnVsRecord/.test(g.eval('versusBtnHTML()')), 'no match yet: no button');
  play4(g, [1, 3]); g.eval('vsFinalSkip(); vsLeave();');
  assert(/btnVsRecord/.test(g.eval('versusBtnHTML()')), 'now it is there'); assertEq(g.eval('backupWanted("' + KEY + '")'), true, 'in a backup');
  g.eval('vsRecordScreen()'); const h = ov(g);
  assert(/VERSUS RECORD/.test(h) && /WITH PEOPLE/.test(h) && /NO MATCH FINISHED YET/.test(h) && /1 MATCH: 1 WON · 0 LOST/.test(h) && /btnDailyBack/.test(h), 'both books and a way back');
  assertEq(g.eval('JSON.stringify([gold,totalRuns,tier,score])'), '[77,3,1,5]', 'and the profile is as it was');
});

// ── online: three devices (tests/relayhub.js) ──
function room(seed) {
  const L = makeOnline(); const h = L.game(seed), a = L.game(seed + 1), b = L.game(seed + 2);
  h.eval('onlineHost({seats:["me"],names:["dana"],online:true})'); assert(L.until(() => /^HORN-/.test(h.eval('Sock.code')), 50), 'a code'); const code = h.eval('Sock.code');
  a.eval(`onlineJoin("${code}","Ann")`); assert(L.until(() => a.eval('Net.c&&Net.c.seat') === 1, 300), 'ann seated');
  b.eval(`onlineJoin("${code}","Bob")`); assert(L.until(() => b.eval('Net.c&&Net.c.seat') === 2, 300), 'bob seated'); L.run(10);
  a.eval('cmd("seat",{to:5})'); assert(L.until(() => a.eval('Cmd.me') === 5, 200), 'ann on the other row');
  return { L, h, a, b, code };
}
const all = R => [R.h, R.a, R.b];
const go = R => { for (const g of all(R)) g.eval('cmd("ready")'); assert(R.L.until(() => all(R).every(g => g.eval('phase') === 'PLAY'), 600), 'everyone in the maze'); };
// a one-round match that the top row (DANA and BOB, the adventurers) wins, or loses
const finish = (R, topWins) => { R.h.eval('VS.rounds=1; ' + (topWins ? 'players.forEach(p=>{ if(!p.ghost){ vsEscaped(p); p.escaped=true; p.out=true; } });' : 'players.forEach(p=>{ p.minD=p.startD; });') + ' vsEndRound("TIME")');
  assert(R.L.until(() => all(R).every(g => g.eval('!!(VS&&VS.fin)')), 400), 'every device is at the end'); for (const g of all(R)) g.eval('vsFinalSkip()'); };

test('rewards online: each device keeps its own result in the people\'s book, sees the same awards, and the lobby shows the run of wins and the crown', () => {
  const R = room(9700), { L, h, a, b } = R; go(R); finish(R, true);
  assert(/VICTORY/.test(ov(h)) && /VICTORY/.test(ov(b)) && /DEFEAT/.test(ov(a)), 'the top row won');
  assertEq(a.eval('JSON.stringify(VS.final.awards)'), h.eval('JSON.stringify(VS.final.awards)'), 'the joined device has the host\'s awards'); assert(h.eval('VS.final.awards.length') >= 1);
  assert(/STAY TO PLAY AGAIN/.test(ov(a)) && /vsAgain/.test(ov(h)), 'only the host starts another');
  assertEq([book(h, 'people').w, book(b, 'people').w, book(a, 'people').l].join(), '1,1,1'); assertEq(book(h, 'bots').m + book(a, 'bots').m + book(b, 'bots').m, 0, 'nothing in the bots\' book');
  assert(book(b, 'people').esc === 1, 'his own escape is in his own record');
  h.eval('vsRematch()'); assert(L.until(() => a.eval('VS.round') === 0 && a.eval('VS.crown') === 0, 300), 'back in the lobby, the crown known');
  assert(/👑 DANA/.test(h.eval('vsBoardHTML()')) && /👑 BOB/.test(a.eval('vsBoardHTML()')) && !/👑 ANN/.test(a.eval('vsBoardHTML()')), 'the winners wear it, on every device');
  assert(/THIS ROOM: YOU <span[^>]*>0<\/span> · THEM <span[^>]*>1</.test(ov(a)), 'her side of the room\'s score');
  go(R); finish(R, true);
  assertEq([book(h, 'people').streak, book(a, 'people').streak, book(a, 'people').l].join(), '2,0,2'); assert(/IN A ROW/.test(ov(h)), 'the end screen says two in a row');
  h.eval('vsRematch()'); assert(L.until(() => a.eval('VS.round') === 0, 300));
  assert(/DANA <span[^>]*>🔥2/.test(a.eval('vsBoardHTML()')) && /BOB <span[^>]*>🔥2/.test(h.eval('vsBoardHTML()')) && !/ANN <span/.test(h.eval('vsBoardHTML()')), 'two wins in a row show beside the name');
  assertEq(h.eval('VS.series.join()'), '2,0');
});

test('rewards online: a joined person who leaves a match that has begun has lost it; the host closing the room is no result for anyone', () => {
  const R = room(9720), { L, h, a, b } = R; go(R);
  b.eval('vsLeave()'); assertEq([book(b, 'people').m, book(b, 'people').l].join(), '1,1', 'BOB walked out: a loss');
  L.run(40); h.eval('vsLeave()'); L.run(60); for (let i = 0; i < 4; i++) { for (const g of all(R)) g.clock.advance(4000); L.run(20); }
  assertEq(a.eval('vsMode'), false, 'ANN was sent to the title'); assertEq(a.storage.getItem(KEY), null, 'and has no result'); assertEq(h.storage.getItem(KEY), null, 'nor has the host');
  // and leaving the lobby before anything began is nothing
  const R2 = room(9740); R2.b.eval('vsLeave()'); assertEq(R2.b.storage.getItem(KEY), null);
});

test('rewards online: a joining device tells the host its run of wins, and against bots only the match goes in the other book', () => {
  const L = makeOnline(); const h = L.game(9760), a = L.game(9761);
  a.storage.setItem(KEY, JSON.stringify({ v: 1, by: { [a.eval('vsRecId()')]: { people: { m: 3, w: 3, l: 0, d: 0, streak: 3, best: 3, esc: 0, free: 0, cap: 0, mvp: 0 } } } }));
  h.eval('onlineHost({seats:["me"],names:["dana"],online:true})'); assert(L.until(() => /^HORN-/.test(h.eval('Sock.code')), 50)); a.eval(`onlineJoin("${h.eval('Sock.code')}","Ann")`);
  assert(L.until(() => a.eval('Net.c&&Net.c.seat') === 1, 300)); L.run(10);
  assert(/ANN <span[^>]*>🔥3/.test(h.eval('vsBoardHTML()')), 'her three in a row are on the host\'s board');
  for (const g of [h, a]) g.eval('cmd("ready")'); assert(L.until(() => h.eval('phase') === 'PLAY' && a.eval('phase') === 'PLAY', 600));
  h.eval('VS.rounds=1; vsEndRound("TIME")'); assert(L.until(() => a.eval('!!(VS&&VS.fin)'), 400));
  assertEq(book(a, 'bots').m, 1, 'friends together against bots: the bots\' book'); assertEq(book(a, 'people').streak, 3, 'and her run against people is untouched');
  assertEq(h.eval('cmdMember(1).streak'), 3, 'as the host still shows it');
});
