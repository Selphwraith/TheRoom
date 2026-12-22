'use strict';
// net.test.js: one game hosting, others joined, over a pretend network that can be made bad
// (docs/HORNFALL_MASTER.md (MULTIPLAYER_DESIGN), step R3). tests/netloop.js is the network.
const { createGame } = require('./env');
const { makeLoop, makeMatch } = require('./netloop');
const { test, assert, assertEq } = require('./t');
const HALL = 'for(let r=10;r<=24;r++) for(let c=10;c<=40;c++) grid[r][c]=FLOOR; invalidateFloorCache();';
const SET = (who, r, c) => who + '.r=' + r + ';' + who + '.c=' + c + ';' + who + '.rx=tx(' + c + ');' + who + '.ry=ty(' + r + ');';
const J = (g, e) => JSON.parse(g.eval('JSON.stringify(' + e + ')'));
// everyone ready, and into the maze
function play(L) {
  L.host.eval('cmd("ready")'); for (const g of Object.values(L.clients)) g.eval('cmd("ready")');
  const ok = L.until(() => L.host.eval('phase') === 'PLAY' && Object.values(L.clients).every(g => g.eval('phase') === 'PLAY'), 600);
  L.host.eval('VS.t=VS_HEAD_MS+1; enemies.forEach(e=>{ if(!e._human){ e.stunned=true; e.stunTimer=9e9; } }); players.forEach(p=>{ if(p.bot){ p.r=2;p.c=2;p.rx=tx(2);p.ry=ty(2); } });');
  return ok;
}

test('net: a second device joins at the merchant stop, is given a bot\'s seat, and is told to update if its game is another version', () => {
  const L = makeMatch(); const c = L.clients.c1;
  assert(L.until(() => c.eval('Net.c.seat') === 1, 200), 'welcomed into seat 1');
  assertEq(L.host.eval('VS.teams[0].m[1].name+"/"+VS.teams[0].m[1].bot+"/"+VS.teams[0].m[1].ctl'), 'ANN/false/c1');
  assert(L.until(() => c.eval('phase') === 'VS' && c.eval('vsMode&&VS.client'), 200), 'and shows the stop');
  assertEq(c.eval('Cmd.me'), 1); assertEq(c.eval('vsMe().gold'), L.host.eval('VS.teams[0].m[1].gold')); assertEq(c.eval('VS.teams[0].m[0].name'), 'YOU'.length ? L.host.eval('VS.teams[0].m[0].name') : '');
  const old = createGame({ seed: 5 }); L.addClient('c9', old); old.eval('netJoin("Old"); Net.out.length=0; netSend("host",{t:"hello",proto:NET_PROTO+1,name:"Old"}); Net.c.helloAt=performance.now()+1e9;');
  L.run(30); assertEq(old.eval('Net.c.refused'), 'version'); assertEq(old.eval('Net.c.seat'), -1);
  assertEq(L.host.eval('VS.teams.map(t=>t.m.filter(m=>!m.bot).length).join()'), '2,0', 'nobody else was seated');
});

test('net: both devices build the same maze from the host\'s seed, and the joined one runs no game of its own', () => {
  const L = makeMatch(); const c = L.clients.c1; L.run(20);
  assert(play(L), 'into the maze');
  assertEq(c.eval('grid.map(r=>r.join("")).join("|")'), L.host.eval('VS.grid0.join("|")'), 'the same walls');
  assertEq(c.eval('ROWS+"x"+COLS'), L.host.eval('ROWS+"x"+COLS'));
  assertEq(c.eval('JSON.stringify(trapRooms.map(t=>[t.kind&&t.kind.id||t.kind,t.r0,t.c0,t.r1,t.c1]))'), L.host.eval('JSON.stringify(trapRooms.map(t=>[t.kind&&t.kind.id||t.kind,t.r0,t.c0,t.r1,t.c1]))'), 'the same trap rooms');
  assert(c.eval('P===ME&&P.vs===VS.teams[0].m[1]'), 'her figure is her own');
  c.eval('window.__d=0; try{ drawAll(); window.__d=1; }catch(e){ window.__d=String(e&&e.stack).slice(0,300); }'); assertEq(c.eval('window.__d'), 1, 'and it draws');
  assertEq(c.eval('typeof netClientFrame'), 'function');
});

test('net: her keys move her figure on the host, and her own screen follows', () => {
  const L = makeMatch(); const c = L.clients.c1; L.run(20); play(L);
  L.host.eval('var A=players.find(p=>p.vs===VS.teams[0].m[1]);' + HALL + SET('A', 16, 14) + SET('P', 12, 12)); L.run(20);
  const x0 = L.host.eval('A.rx');
  c.eval('KEYS["d"]=true;'); L.run(50); c.eval('KEYS["d"]=false;'); L.run(40);
  assert(L.host.eval('A.rx') > x0 + 30, 'she walked on the host: ' + (L.host.eval('A.rx') - x0));
  assertEq(L.host.eval('P.rx'), L.host.eval('tx(12)'), 'the host\'s own figure did not');
  assert(Math.abs(c.eval('P.rx') - L.host.eval('A.rx')) < 2 && c.eval('P.r') === L.host.eval('A.r') && c.eval('P.c') === L.host.eval('A.c'), 'her screen shows her where the host has her');
  assert(c.eval('players.some(p=>p!==P&&p.vs===VS.teams[0].m[0])'), 'and the host\'s adventurer beside her');
});

test('net: screens with tiles of different sizes agree on where everyone stands (a phone hosting, a PC joined: found 21 Dec 2026)', () => {
  const L = makeMatch({ join: ['Ann', { name: 'Bob', seat: 4 }], tiles: [18, 44] }); const c = L.clients.c1, m = L.clients.c2; L.run(20); play(L);
  const hT = L.host.eval('T'); assertEq(c.eval('T'), 18); assertEq(m.eval('T'), 44); assert(hT !== 18 && hT !== 44, 'three tile sizes: ' + hT);
  L.host.eval('var A=players.find(p=>p.vs===VS.teams[0].m[1]), E=enemies.find(e=>e.vs===VS.teams[1].m[0]);' + HALL + SET('A', 16, 14) + SET('P', 15, 16) + 'E.r=20; E.c=20; E.rx=tx(20); E.ry=ty(20);'); L.run(30);
  const same = (g, e, h, he, what) => { const d = Math.hypot(g.eval(e + '.rx/T') - h.eval(he + '.rx/T'), g.eval(e + '.ry/T') - h.eval(he + '.ry/T')); assert(d < 0.05, what + ': ' + d.toFixed(3) + ' tiles apart'); };
  same(c, 'P', L.host, 'A', 'her own figure, in tiles');
  same(c, 'players.find(p=>p!==P)', L.host, 'P', 'the host beside her');
  same(m, 'VS.myMino', L.host, 'E', 'his Minotaur');
  // she walks: her own screen keeps the ground she covers (it was pulled back to where the host's pixels said)
  const x0 = c.eval('P.rx/T'); c.eval('KEYS["d"]=true;'); L.run(60);
  assert(c.eval('P.rx/T') > x0 + 2, 'two tiles on in a second, on her own screen: ' + (c.eval('P.rx/T') - x0).toFixed(2));
  assert(Math.abs(c.eval('P.rx/T') - L.host.eval('A.rx/T')) < 0.9, 'and never far from where the host has her');
  c.eval('KEYS["d"]=false;'); L.run(40);
  assert(Math.abs(c.eval('P.rx/T') - L.host.eval('A.rx/T')) < 0.06 && c.eval('P.c') === L.host.eval('A.c'), 'standing, the two agree');
  // his Minotaur too, on the biggest tiles
  const mx = m.eval('VS.myMino.rx/T'); m.eval('KEYS["d"]=true;'); L.run(60); m.eval('KEYS["d"]=false;'); L.run(40);
  assert(m.eval('VS.myMino.rx/T') > mx + 1, 'he walked'); assert(Math.abs(m.eval('VS.myMino.rx/T') - L.host.eval('E.rx/T')) < 0.06, 'and the two agree');
  // an arrow in flight is drawn where it is
  L.host.eval('projectiles.push({x:A.rx+T,y:A.ry,ox:A.rx,oy:A.ry,angle:0,speed:0,owner:"player",def:WEAPONS.bow,rangeMult:1});'); L.run(6);
  assert(c.eval('projectiles.length') >= 1, 'she sees the arrow');
  assert(Math.abs(c.eval('projectiles[0].y/T') - L.host.eval('A.ry/T')) < 0.05, 'at the right height');
  assert(/x:netU\(/.test(require('fs').readFileSync(require('path').join(__dirname, '..', 'labyrinth.html'), 'utf8')) , 'places are sent in tiles');
});

test('net: a device turned in the middle of a round keeps everyone where the host has them (the host\'s places are kept in tiles: 21 Dec 2026)', () => {
  const L = makeMatch({ join: ['Ann'], tiles: [18] }); const c = L.clients.c1; L.run(20); play(L);
  L.host.eval('var A=players.find(p=>p.vs===VS.teams[0].m[1]);' + HALL + SET('A', 16, 14) + SET('P', 15, 16)); L.run(30);
  const tiles = e => [c.eval(e + '.rx/T'), c.eval(e + '.ry/T')];
  const tgt = e => [c.eval(e + '._nx/T'), c.eval(e + '._ny/T')];
  const near = (a, b, what) => assert(Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.05, what + ': ' + a.map(v => v.toFixed(2)) + ' vs ' + b.map(v => v.toFixed(2)));
  const own0 = tiles('P'), host0 = tiles('players.find(p=>p!==P)');
  // the phone is turned: a new tile size, the world rescaled as resizeCanvas does it
  c.eval('{ const o=T; T=Math.round(T*1.7); rescaleWorld(T/o); }');
  assertEq(c.eval('T'), 31);
  near(tgt('P'), own0, 'the host\'s word on her, in tiles, after the turn');
  near(tiles('P'), own0, 'her own figure, in tiles, straight after the turn');
  near(tgt('players.find(p=>p!==P)'), host0, 'the host\'s word on the other figure');
  // one picture later nothing has jumped, and she still agrees with the host
  c.eval('netClientFrame(16)'); near(tiles('P'), own0, 'one frame on: not thrown to a wrong tile');
  L.run(40); assert(Math.abs(c.eval('P.rx/T') - L.host.eval('A.rx/T')) < 0.06 && Math.abs(c.eval('P.ry/T') - L.host.eval('A.ry/T')) < 0.06, 'and the two agree');
});

test('net: the host\'s menu or pack does not stop a match others are in, and a joined device walks at the host\'s game pace', () => {
  const L = makeMatch(); const c = L.clients.c1; L.run(20); play(L);
  L.host.eval('var A=players.find(p=>p.vs===VS.teams[0].m[1]);' + HALL + SET('A', 16, 12) + SET('P', 12, 12)); L.run(20);
  L.host.eval('pauseOpen=true;'); const t0 = L.host.eval('VS.t'), x0 = L.host.eval('A.rx/T');
  c.eval('KEYS["d"]=true;'); L.run(60);
  assert(L.host.eval('VS.t') > t0 + 800, 'the round\'s clock runs on'); assert(L.host.eval('A.rx/T') > x0 + 2, 'and she walks while the host reads his menu');
  L.host.eval('pauseOpen=false; backpackOpen=true;'); const x1 = L.host.eval('A.rx/T'); L.run(30); assert(L.host.eval('A.rx/T') > x1 + 1, 'his pack open: the same');
  L.host.eval('backpackOpen=false;'); c.eval('KEYS["d"]=false;'); L.run(30);
  // alone in his match (nobody joined) the host's menu still stops the world
  const S = makeMatch({ join: [] }); S.host.eval('cmd("ready")'); S.until(() => S.host.eval('phase') === 'PLAY', 300); S.host.eval('VS.t=VS_HEAD_MS+1'); S.run(5);
  S.host.eval('pauseOpen=true;'); const s0 = S.host.eval('VS.t'); S.run(30); assertEq(S.host.eval('VS.t'), s0, 'nobody joined: paused as ever');
  // the host plays at half pace, her device is set to full: her own figure steps at the host's pace (it ran ahead and was pulled back)
  L.host.eval(SET('A', 16, 12)); L.run(40);
  const stride = (pace, ms) => { c.eval('Net.c.view.pace=' + pace + '; KEYS["d"]=true;'); const a = c.eval('P.rx'); for (let i = 0; i < 6; i++) c.eval('update(' + (ms || 16) + ')'); c.eval('KEYS["d"]=false;'); return c.eval('P.rx') - a; };
  c.eval('SETTINGS.pace=1;'); const full = stride(1); L.run(40); const half = stride(0.5); L.run(40); assert(full > 0 && Math.abs(half / full - 0.5) < 0.02, 'half the host\'s pace, half the stride: ' + (half / full).toFixed(3));
  c.eval('SETTINGS.pace=0.5;'); const mine = stride(1, 8); assert(Math.abs(mine / full - 1) < 0.02, 'her own setting does not count: the loop\'s share is taken out (' + (mine / full).toFixed(3) + ')');
  L.host.eval('SETTINGS.pace=0.5;'); L.run(10); assertEq(c.eval('Net.c.view.pace'), 0.5, 'the host says what pace his world runs at');
});

test('net: over a bad line (delay, jitter, three in ten lost) every record is carried out once, and the picture catches up', () => {
  const L = makeMatch({ line: { delay: 120, jitter: 90, drop: 0.3, seed: 41 } }); const c = L.clients.c1;
  assert(L.until(() => c.eval('Net.c.seat') === 1, 600), 'joined all the same'); L.run(60);
  assert(play(L), 'ready got through');
  L.host.eval('var A=players.find(p=>p.vs===VS.teams[0].m[1]);' + HALL + SET('A', 16, 14) + SET('P', 12, 12) + 'A.weapons=[]; A.hotbar=[null,null,null,null,null]; for(let i=0;i<3;i++){ const w={r:-1,c:-1,type:"bow",def:WEAPONS.bow}; A.weapons.push(w); A.hotbar[i]=w; } A.activeWeapon=A.weapons[0]; var _fired=0,_af=advFire; advFire=function(a){ _fired++; return _af(a); };');
  L.run(80);
  c.eval('cmd("fire",{ang:0.25}); cmd("fire",{ang:0.5}); cmd("weapon",{i:2});');
  L.run(260);
  assertEq(L.host.eval('_fired'), 2, 'two shots, not one and not three'); assertEq(L.host.eval('A.weapons.length'), 1);
  c.eval('KEYS["s"]=true;'); L.run(70); c.eval('KEYS["s"]=false;'); L.run(160);
  assert(L.host.eval('A.ry') > L.host.eval('ty(16)') + 20, 'she walked');
  assert(Math.abs(c.eval('P.ry') - L.host.eval('A.ry')) < 2 && Math.abs(c.eval('P.rx') - L.host.eval('A.rx')) < 2, 'and when she stops, her screen has her where the host does');
  assert(L.lost > 20 && L.lost / L.sent > 0.2, 'the line really was bad: ' + L.lost + ' of ' + L.sent);
  assertEq(c.eval('Net.c.un.length'), 0, 'nothing left unsent');
});

test('net: a record acts only for the sender\'s own seat, whatever seat it names', () => {
  const L = makeMatch(); const c = L.clients.c1; L.run(20);
  const mine = L.host.eval('VS.teams[0].m[0].gold');
  c.eval('Net.c.un.push({seq:++Net.c.seq,c:{type:"buy",id:"extraHP",seat:0}});'); L.run(40);
  assertEq(L.host.eval('VS.teams[0].m[0].gold'), mine, 'the host\'s purse is untouched'); assert(L.host.eval('!VS.teams[0].m[0].perks.extraHP&&VS.teams[0].m[1].perks.extraHP===true'), 'it was bought for her own seat');
  assert(L.until(() => c.eval('vsMe().perks.extraHP') === true, 100), 'and her own stop shows it');
});

test('net: a Minotaur\'s device is never sent the exit, and an adventurer\'s is not sent a Minotaur it cannot see', () => {
  const L = makeMatch({ seats: ['me'], sides: 'swap', join: [{ name: 'Bob', seat: 4 }, 'Ann'] }); const b = L.clients.c1, a = L.clients.c2; L.run(30);
  assertEq(b.eval('Net.c.seat'), 4); assertEq(a.eval('Net.c.seat'), 1);
  play(L);
  const ex = J(L.host, '[EXIT.r,EXIT.c]');
  L.host.eval('VS.exitFound=true;'); L.run(30);
  assertEq(b.eval('Net.c.view.exit'), null); assertEq(b.eval('EXIT.r+","+EXIT.c'), '-99,-99', 'Bob\'s game holds no exit');
  const said = L.log.filter(m => m.to === 'c1').map(m => m.data).join('\n');
  assert(!/"exit":\{/.test(said), 'no message to Bob ever carried it'); assert(/"disc":\{/.test(said), 'only the disc');
  assertEq(a.eval('EXIT.r+","+EXIT.c'), ex.join(), 'Ann\'s team found it, so she has it');
  assert(b.eval('VS.myMino&&VS.myMino._human&&ME.ghost'), 'Bob steers a Minotaur');
  L.host.eval('var A=players.find(p=>p.vs===VS.teams[0].m[1]);' + HALL + SET('A', 12, 12) + 'enemies.forEach((e,i)=>{ e.r=60;e.c=70+i*3;e.rx=tx(e.c);e.ry=ty(60); });'); L.run(30);
  assertEq(a.eval('enemies.length'), 0, 'far off Minotaurs are not on Ann\'s device at all');
  assertEq(b.eval('players.length'), 0, 'and Bob\'s holds no adventurer he does not notice');
  b.eval('window.__d=0; try{ drawAll(); window.__d=1; }catch(e){ window.__d=String(e&&e.stack).slice(0,300); }'); assertEq(b.eval('window.__d'), 1, 'a Minotaur\'s device draws');
});

test('net: a wall dug on the host falls on the joined device too', () => {
  const L = makeMatch(); const c = L.clients.c1; L.run(20); play(L);
  const cell = J(L.host, '(function(){ for(let r=5;r<ROWS-5;r++) for(let c=5;c<COLS-5;c++) if(grid[r][c]===WALL&&grid[r][c+1]===FLOOR) return [r,c]; })()');
  assertEq(c.eval(`grid[${cell[0]}][${cell[1]}]`), 1);
  L.host.eval(`grid[${cell[0]}][${cell[1]}]=FLOOR; invalidateFloorCache();`); L.run(30);
  assertEq(c.eval(`grid[${cell[0]}][${cell[1]}]`), 0, 'open on her screen');
  assertEq(c.eval('grid.map(r=>r.join("")).join("|")'), L.host.eval('grid.map(r=>r.join("")).join("|")'));
});

test('net: the round ends for everyone, the joined device shops through the host, and the next maze is a new one', () => {
  const L = makeMatch(); const c = L.clients.c1; L.run(20); play(L);
  const seed1 = c.eval('Net.c.deal.seed');
  L.host.eval('VS.t=VS_CLOCK_MS+1;'); assert(L.until(() => L.host.eval('phase') === 'VS' && c.eval('phase') === 'VS', 400), 'the stop, on both');
  assertEq(c.eval('VS.round'), 1); assertEq(c.eval('JSON.stringify(VS.total)'), L.host.eval('JSON.stringify(VS.total)')); assertEq(c.eval('VS.history.length'), 1);
  assertEq(c.eval('vsNextSide(vsMyTeam())'), 'mino', 'she is a Minotaur next');
  c.eval('cmd("pickKind",{kind:"classic"}); cmd("buy",{id:"rush"});'); L.run(40);
  assert(L.host.eval('VS.teams[0].m[1].abil.rush===true'), 'bought on the host'); assert(c.eval('vsMe().abil.rush===true&&gold===vsMe().gold'), 'and shown to her');
  assert(play(L), 'round 2');
  assert(c.eval('Net.c.deal.seed') !== seed1 && c.eval('Net.c.deal.round') === 2, 'a new deal');
  assertEq(c.eval('grid.map(r=>r.join("")).join("|")'), L.host.eval('VS.grid0.join("|")'));
  assert(c.eval('VS.myMino&&VS.myMino.abil.rush===true'), 'she steers a Minotaur with what she bought');
});

test('net: one who says goodbye, or goes silent, is a bot again; one who asks in the middle of a round waits for the stop', () => {
  const L = makeMatch({ join: ['Ann', 'Bob'] }); L.run(30);
  assertEq(L.host.eval('VS.teams[0].m.map(m=>m.bot?"-":m.name).join()'), 'YOU,ANN,BOB,-');
  L.clients.c1.eval('netLeave()'); L.run(20);
  assertEq(L.host.eval('VS.teams[0].m.map(m=>m.bot?"-":m.name).join()'), 'YOU,-,BOB,-', 'goodbye'); assertEq(L.clients.c1.eval('vsMode'), false);
  delete L.clients.c1;
  L.cut.c2 = true; L.run(Math.ceil(L.host.eval('NET_LOST_MS') / 16) + 40);
  assertEq(L.host.eval('VS.teams[0].m.map(m=>m.bot?"-":m.name).join()'), 'YOU,-,-,-', 'silence'); assertEq(L.host.eval('Object.keys(Net.conns).length'), 0);
  delete L.clients.c2; L.cut = {};
  L.host.eval('cmd("ready")'); assertEq(L.host.eval('phase'), 'PLAY');
  const late = L.addClient('c3', createGame({ seed: 77 })); late.eval('netJoin("Cy")'); L.run(60);
  assertEq(late.eval('Net.c.seat+"/"+Net.c.refused'), '-1/round', 'told to wait');
  L.host.eval('VS.t=VS_CLOCK_MS+1;'); assert(L.until(() => late.eval('Net.c.seat') >= 0, 600), 'seated at the stop');
  assertEq(L.host.eval('VS.teams[0].m[1].name'), 'CY');
});

test('net: a hidden page keeps its seat for a minute, stands still meanwhile, and is dropped after that only if it stays quiet (Alex, 21 Dec 2026)', () => {
  const L = makeMatch({ join: ['Ann'] }); const c = L.clients.c1; L.run(20); play(L);
  L.host.eval('var A=players.find(p=>p.vs===VS.teams[0].m[1]);' + HALL + SET('A', 16, 14) + SET('P', 12, 12)); L.run(40);
  c.eval('KEYS["d"]=true;'); L.run(20); assert(L.host.eval('A.input.x') === 1, 'she is walking east');
  c.eval('document.hidden=true; document.dispatch("visibilitychange",{});'); L.hidden = { c1: true }; L.run(30);
  assertEq(c.eval('KEYS["d"]'), false, 'her keys are let go'); assertEq(L.host.eval('A.input.x'), 0, 'and the host has her standing still');
  const x0 = L.host.eval('A.rx'); L.run(Math.ceil(20000 / 16));
  assertEq(L.host.eval('Object.keys(Net.conns).length'), 1, 'twenty seconds hidden: still in her seat (the timer keeps the heartbeat going)');
  assertEq(L.host.eval('playerIn(A)'), true); assert(Math.abs(L.host.eval('A.rx') - x0) < 2, 'and has not moved');
  // she is back: the stick is believed again at once
  c.eval('document.hidden=false; document.dispatch("visibilitychange",{});'); L.hidden = {}; L.run(10); c.eval('KEYS["d"]=true;'); L.run(30);
  assert(L.host.eval('A.rx') > x0 + 5, 'walking again');
  // the line goes dead while hidden: she is let go after a minute, not at 8 seconds
  c.eval('KEYS["d"]=false;'); L.run(10); c.eval('document.hidden=true; document.dispatch("visibilitychange",{});'); L.hidden = { c1: true }; L.run(30); L.cut.c1 = true;
  L.run(Math.ceil(30000 / 16)); assertEq(L.host.eval('Object.keys(Net.conns).length'), 1, 'thirty seconds of nothing from a hidden page: still held');
  L.run(Math.ceil(35000 / 16)); assertEq(L.host.eval('Object.keys(Net.conns).length'), 0, 'a minute: gone');
  assertEq(L.host.eval('A.left'), true);
});

// ── step R3b: what a joined screen shows and hears ──
const spy = 'window.__snd=[]; window.__say=[]; var _ps=playSoundAt; playSoundAt=function(n,v,p,r,c,d,b){ window.__snd.push(n+"@"+r+","+c); return _ps(n,v,p,r,c,d,b); }; var _st2=showToast; showToast=function(m,d){ window.__say.push(String(m)); return _st2(m,d); };';

test('net R3b: a trap room\'s doors, plates and pits are as the host has them, near rooms at once and far ones soon', () => {
  const L = makeMatch(); const c = L.clients.c1; L.run(20); play(L);
  const n = L.host.eval('trapRooms.length'); assert(n >= 2, 'rooms to compare');
  L.host.eval('var A=players.find(p=>p.vs===VS.teams[0].m[1]); var R0=trapRooms[0]; A.r=R0.r0-2; A.c=R0.c0; A.rx=tx(A.c); A.ry=ty(A.r); R0.doors[0].open=!R0.doors[0].open; R0.entered=true; R0.sprung=3; R0.st.netMark=41; R0.st.fall={t:900,who:A};');
  L.run(12);
  assertEq(c.eval('trapRooms[0].doors[0].open+"/"+trapRooms[0].entered+"/"+trapRooms[0].sprung+"/"+trapRooms[0].st.netMark'), L.host.eval('R0.doors[0].open+"/true/3/41"'), 'the room beside her');
  assert(c.eval('trapRooms[0].st.fall.who===P'), 'the one in the pit is her own figure on her device');
  assertEq(c.eval('typeof trapRooms[0].kind'), L.host.eval('typeof trapRooms[0].kind'), 'and the room is still the same kind of room');
  L.host.eval('var R1=trapRooms[trapRooms.length-1]; R1.st.netMark=77; R1.cleared=true;');
  assert(L.until(() => c.eval('trapRooms[trapRooms.length-1].st.netMark') === 77, 400), 'a room far from her, within a few seconds');
  assertEq(c.eval('exitLocked'), L.host.eval('exitLocked'), 'and the exit is sealed for her as for the host');
  c.eval('window.__d=0; try{ drawAll(); window.__d=1; }catch(e){ window.__d=String(e&&e.stack).slice(0,300); }'); assertEq(c.eval('window.__d'), 1);
});

test('net R3b: she hears what sounds near her, once, and not what is far off; she is told what her own actions say', () => {
  const L = makeMatch({ line: { delay: 60, jitter: 60, drop: 0.25, seed: 5 } }); const c = L.clients.c1; L.until(() => c.eval('Net.c.seat') === 1, 600); L.run(40); play(L);
  L.host.eval('var A=players.find(p=>p.vs===VS.teams[0].m[1]);' + HALL + SET('A', 16, 14) + SET('P', 12, 12) + 'var _hs=0,_hst=showToast; showToast=function(m,d){ if(!Cmd.quiet) _hs++; return _hst(m,d); };'); c.eval(spy); L.run(60);
  c.eval('window.__snd.length=0; window.__say.length=0;'); L.host.eval('_hs=0;');
  L.host.eval('playSoundAt("stone_break",0.8,0.05,16,16); playSoundAt("mine_explode",1,0,60,80);');
  L.host.eval('A.weapons=[{r:-1,c:-1,type:"knife",def:WEAPONS.knife}]; A.hotbar=[A.weapons[0],null,null,null,null]; A.activeWeapon=A.weapons[0];');
  L.host.eval('enemies.forEach((e,i)=>{ e.r=24; e.c=34+i*2; e.rx=tx(e.c); e.ry=ty(e.r); e.path=[]; });'); // out of a knife's reach, whatever the maze
  c.eval('cmd("fire")'); L.run(200);
  assertEq(c.eval('window.__snd.filter(x=>x==="stone_break@16,16").length'), 1, 'the near one, once, over a line that loses messages');
  assertEq(c.eval('window.__snd.filter(x=>/mine_explode/.test(x)).length'), 0, 'not the far one');
  assert(c.eval('window.__say.some(m=>/OUT OF RANGE/.test(m))'), 'her blade found nothing: she is told');
  assertEq(c.eval('window.__say.filter(m=>/OUT OF RANGE/.test(m)).length'), 1, 'once'); assertEq(L.host.eval('_hs'), 0, 'and the host\'s screen says nothing of it');
});

test('net R3b: she is told when she is caught and when she is freed, and when the Minotaurs are let loose', () => {
  const L = makeMatch(); const c = L.clients.c1; L.run(20);
  L.host.eval('cmd("ready")'); c.eval('cmd("ready")'); L.until(() => c.eval('phase') === 'PLAY', 400); c.eval(spy);
  L.host.eval('enemies.forEach(e=>{ e.stunned=true; e.stunTimer=9e9; }); VS.t=VS_HEAD_MS-200;'); L.run(40);
  assert(c.eval('window.__say.some(m=>/MINOTAURS ARE LOOSE/.test(m))'), 'the head start ends');
  L.host.eval('var A=players.find(p=>p.vs===VS.teams[0].m[1]); A.captive=true;'); L.run(20);
  assert(c.eval('window.__say.some(m=>/YOU ARE CAUGHT/.test(m))'), 'caught');
  L.host.eval('A.captive=false;'); L.run(20);
  assert(c.eval('window.__say.some(m=>/YOU ARE FREE/.test(m))'), 'freed');
});

test('net R3b: another figure\'s swing and walk are seen: the action it is in, what it holds, and its steps', () => {
  const L = makeMatch({ join: ['Ann', 'Bob'] }); const a = L.clients.c1, b = L.clients.c2; L.run(30); play(L);
  L.host.eval('var A=players.find(p=>p.vs===VS.teams[0].m[1]), B=players.find(p=>p.vs===VS.teams[0].m[2]);' + HALL + SET('A', 16, 14) + SET('B', 16, 17) + SET('P', 12, 12) +
    'A.weapons=[{r:-1,c:-1,type:"bow",def:WEAPONS.bow}]; A.activeWeapon=A.weapons[0]; A.pxOver="player_bow"; A.pxOverDir="right"; A._ctx=A._ctx||PLAYER_CTX.map(x=>x[2]()); A._ctx[1].px={name:"attack",t:0.1,once:true,hold:false,rate:2};');
  L.run(10);
  const seen = 'players.find(p=>p.vs===VS.teams[0].m[1])';
  assertEq(b.eval(seen + '.pxOver+"/"+' + seen + '.pxOverDir+"/"+' + seen + '._an.px.name+"/"+' + seen + '._an.px.rate+"/"+' + seen + '.activeWeapon.type'), 'player_bow/right/attack/2/bow', 'Bob sees Ann mid shot, bow in hand');
  L.host.eval('A.pxOver=null; A._ctx[1].px=null;'); L.run(10);
  a.eval('KEYS["s"]=true;'); L.run(12);
  assert(b.eval(seen + '._an.moving===true'), 'and her legs move while she walks');
  a.eval('KEYS["s"]=false;'); L.run(40); assert(b.eval(seen + '._an.moving===false'), 'and stop when she stops');
  b.eval('window.__d=0; try{ drawAll(); window.__d=1; }catch(e){ window.__d=String(e&&e.stack).slice(0,300); }'); assertEq(b.eval('window.__d'), 1);
});

test('net R3b: on a slow line her own figure moves the moment she presses, stops at a wall, and ends where the host has her', () => {
  const L = makeMatch({ line: { delay: 220, jitter: 30, drop: 0, seed: 3 } }); const c = L.clients.c1; L.until(() => c.eval('Net.c.seat') === 1, 600); L.run(60); play(L);
  L.host.eval('var A=players.find(p=>p.vs===VS.teams[0].m[1]);' + HALL + SET('A', 16, 14) + SET('P', 12, 12)); L.run(80);
  const x0 = c.eval('P.rx');
  c.eval('KEYS["d"]=true;'); L.run(4);
  assert(c.eval('P.rx') > x0 + 5, 'four frames on, she has moved on her own screen: ' + (c.eval('P.rx') - x0));
  assertEq(L.host.eval('A.rx'), L.host.eval('tx(14)'), 'though the host has not heard of it yet');
  L.run(60); c.eval('KEYS["d"]=false;'); L.run(120);
  assert(Math.abs(c.eval('P.rx') - L.host.eval('A.rx')) < 2 && Math.abs(c.eval('P.ry') - L.host.eval('A.ry')) < 2, 'stopped: the two agree');
  // a wall on her own device stops her at once: column 41 is wall beyond the hall
  L.host.eval('for(let r=10;r<=24;r++) grid[r][41]=WALL; invalidateFloorCache();' + SET('A', 16, 39)); L.run(80);
  c.eval('KEYS["d"]=true;'); L.run(90);
  assert(c.eval('P.rx') < c.eval('tx(41)') - c.eval('T*0.3'), 'she does not walk into the wall on her own screen'); c.eval('KEYS["d"]=false;'); L.run(100);
  assert(Math.abs(c.eval('P.rx') - L.host.eval('A.rx')) < 2, 'and agrees with the host there too');
});

test('net: running on a slow line is never drawn back, not while he runs and not when he lets go (found 21 Dec 2026: pulled back half a tile)', () => {
  const L = makeMatch({ line: { delay: 130, jitter: 15, drop: 0, seed: 5 } }); const c = L.clients.c1; L.until(() => c.eval('Net.c.seat') === 1, 600); L.run(60); play(L);
  L.host.eval('var A=players.find(p=>p.vs===VS.teams[0].m[1]);' + HALL + SET('A', 16, 12) + SET('P', 12, 12)); L.run(100);
  const T = c.eval('T'); let back = 0, last = c.eval('P.rx'), run0 = last;
  const steps = []; const watch = n => { for (let i = 0; i < n; i++) { L.run(1); const x = c.eval('P.rx'); if (x < last) back = Math.max(back, last - x); steps.push(x - last); last = x; } };
  c.eval('KEYS["d"]=true; KEYS["shift"]=true;'); watch(110);
  const ran = (c.eval('P.rx') - run0) / T; assert(ran > 8, 'she ran a good way: ' + ran.toFixed(1) + ' tiles');
  const full = Math.max(...steps), slow = steps.slice(5).filter(d => Math.abs(d) > T * 0.01 && d < full * 0.9).length; // (a frame the harness did not step is not a slow one)
  assert(slow === 0, 'every frame of the run is at her full pace, not dragged back to the host\'s old place: ' + slow + ' slow frames of ' + (steps.length - 5));
  assert(back < T * 0.02, 'never drawn back while she runs: ' + (back / T).toFixed(3) + ' tiles');
  c.eval('KEYS["d"]=false; KEYS["shift"]=false;'); const stop = c.eval('P.rx'); watch(90);
  assert(back < T * 0.02, 'nor when she lets go: ' + (back / T).toFixed(3) + ' tiles');
  assert(c.eval('Net.c.rtt') > 150 && c.eval('Net.c.rtt') < 450, 'the line\'s delay is measured: ' + Math.round(c.eval('Net.c.rtt')) + ' ms');
  assert(Math.abs(c.eval('P.rx') - stop) < T * 0.15, 'she stays where she stopped: ' + ((c.eval('P.rx') - stop) / T).toFixed(2) + ' tiles, the host has her ' + ((L.host.eval('A.rx') - stop) / T).toFixed(2) + ' from there');
  assert(Math.abs(c.eval('P.rx') - L.host.eval('A.rx')) < T * 0.1, 'and the host has her there');
});

test('net: a phone drawing 8 frames a second walks as far as the host\'s figure does, not 30% short and drawn back again and again (Alex, 21 Dec 2026: turned the phone, "walked all over the place")', () => {
  const L = makeMatch({ line: { delay: 70, jitter: 10, drop: 0, seed: 7 } }); const c = L.clients.c1; L.until(() => c.eval('Net.c.seat') === 1, 600); L.run(60); play(L);
  L.host.eval('var A=players.find(p=>p.vs===VS.teams[0].m[1]);' + HALL + SET('A', 16, 12) + SET('P', 12, 12)); L.run(100);
  L.slow = { c1: 7 }; L.run(260); // (about 9 frames a second; a few seconds for the host's speed to be read from his pictures)
  const T = c.eval('T'); const x0 = c.eval('P.rx'), h0 = L.host.eval('A.rx');
  c.eval('KEYS["d"]=true;'); L.run(70); // (a second or so: before the correction towards the host has anything to do)
  const c1 = c.eval('P.rx'), h1 = L.host.eval('A.rx'); L.run(56); // (the next 8 of his frames, a second: the same stretch on both)
  const mine = (c.eval('P.rx') - c1) / T, his = (L.host.eval('A.rx') - h1) / T;
  assert(his > 3, 'the host has him a way along: ' + his.toFixed(1) + ' tiles');
  assert(Math.abs(mine - his) < 0.35, 'the phone shows him as far in that second, not 30% short: ' + mine.toFixed(2) + ' against ' + his.toFixed(2));
});

test('net: a thumb that never holds still does not flood the line, and the host walks him where the thumb points now (Alex, 22 Dec 2026)', () => {
  const L = makeMatch({ line: { delay: 90, jitter: 10, drop: 0, seed: 11 } }); const c = L.clients.c1; L.until(() => c.eval('Net.c.seat') === 1, 600); L.run(60); play(L);
  L.host.eval('var A=players.find(p=>p.vs===VS.teams[0].m[1]);' + HALL + SET('A', 17, 25) + SET('P', 12, 12)); L.run(100);
  const T = c.eval('T'), H = L.host.eval('T'), n0 = L.log.filter(m => m.to === 'host').length; let far = 0, wait = 0;
  c.eval('JOY.active=true;');
  const off = () => Math.hypot(c.eval('P.rx') / T - L.host.eval('A.rx') / H, c.eval('P.ry') / T - L.host.eval('A.ry') / H);
  for (let i = 0; i < 250; i++) { const a = i * 16 / 500; c.eval('JOY.dx=' + Math.cos(a) * 0.9 + '; JOY.dy=' + Math.sin(a) * 0.9 + ';'); L.run(1); far = Math.max(far, off()); wait = Math.max(wait, c.eval('Net.c.un.length')); }
  const perS = (L.log.filter(m => m.to === 'host').length - n0) / 4; // (250 frames of 16 ms)
  assert(perS < 40, 'well under the 60 a second the relay passes: ' + Math.round(perS));
  assert(wait <= 10, 'the unanswered sticks do not pile up: ' + wait);
  assert(far < 1.6, 'the host has him near where the phone shows him: ' + far.toFixed(2) + ' tiles');
  c.eval('JOY.active=false; JOY.dx=0; JOY.dy=0;'); L.run(40); const x = L.host.eval('A.rx'), y = L.host.eval('A.ry'); L.run(60);
  assert(L.host.eval('A.rx') === x && L.host.eval('A.ry') === y, 'the thumb lifted, the host stops him too'); assert(off() < 0.1, 'in the same place: ' + off().toFixed(2));
});

test('net R3b: a joined Minotaur moves at once too, after the head start and not before', () => {
  const L = makeMatch({ join: [{ name: 'Bob', seat: 4 }], line: { delay: 200, jitter: 20, drop: 0, seed: 9 } }); const b = L.clients.c1; L.until(() => b.eval('Net.c.seat') === 4, 600); L.run(60);
  L.host.eval('cmd("ready")'); b.eval('cmd("ready")'); L.until(() => b.eval('phase') === 'PLAY' && L.host.eval('phase') === 'PLAY', 600);
  L.host.eval('var E=enemies.find(e=>e.vs===VS.teams[1].m[0]);' + HALL + SET('E', 18, 24) + 'players.forEach(p=>{ p.r=2;p.c=2;p.rx=tx(2);p.ry=ty(2); }); VS.t=1000;'); L.run(60);
  const x0 = b.eval('VS.myMino.rx');
  b.eval('KEYS["a"]=true;'); L.run(20); assertEq(b.eval('VS.myMino.rx'), x0, 'held for the head start');
  L.host.eval('VS.t=VS_HEAD_MS+1;'); L.run(40);
  assert(b.eval('VS.myMino.rx') < x0 - 10, 'then he moves');
  L.run(40); b.eval('KEYS["a"]=false;'); L.run(120);
  assert(Math.abs(b.eval('VS.myMino.rx') - L.host.eval('E.rx')) < 2 && Math.abs(b.eval('VS.myMino.ry') - L.host.eval('E.ry')) < 2, 'and ends where the host has him: ' + b.eval('VS.myMino.rx') + ' / ' + L.host.eval('E.rx'));
});
