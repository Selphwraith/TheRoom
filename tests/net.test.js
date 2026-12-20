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
  assertEq(L.host.eval('VS.teams[0].m[1].name+"/"+VS.teams[0].m[1].bot+"/"+VS.teams[0].m[1].ctl'), 'Ann/false/c1');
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
  assertEq(L.host.eval('VS.teams[0].m.map(m=>m.bot?"-":m.name).join()'), 'YOU,Ann,Bob,-');
  L.clients.c1.eval('netLeave()'); L.run(20);
  assertEq(L.host.eval('VS.teams[0].m.map(m=>m.bot?"-":m.name).join()'), 'YOU,-,Bob,-', 'goodbye'); assertEq(L.clients.c1.eval('vsMode'), false);
  delete L.clients.c1;
  L.cut.c2 = true; L.run(Math.ceil(L.host.eval('NET_LOST_MS') / 16) + 40);
  assertEq(L.host.eval('VS.teams[0].m.map(m=>m.bot?"-":m.name).join()'), 'YOU,-,-,-', 'silence'); assertEq(L.host.eval('Object.keys(Net.conns).length'), 0);
  delete L.clients.c2; L.cut = {};
  L.host.eval('cmd("ready")'); assertEq(L.host.eval('phase'), 'PLAY');
  const late = L.addClient('c3', createGame({ seed: 77 })); late.eval('netJoin("Cy")'); L.run(60);
  assertEq(late.eval('Net.c.seat+"/"+Net.c.refused'), '-1/round', 'told to wait');
  L.host.eval('VS.t=VS_CLOCK_MS+1;'); assert(L.until(() => late.eval('Net.c.seat') >= 0, 600), 'seated at the stop');
  assertEq(L.host.eval('VS.teams[0].m[1].name'), 'Cy');
});
