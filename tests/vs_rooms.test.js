'use strict';
// vs_rooms.test.js: versus: the key lies in a trap room (MULTIPLAYER_DESIGN, "the key's room")
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');
const KINDS = { arrow_wall: [666, 681], pitfall: [660, 661], fire_vents: [667, 670] }; // seeds whose key room is of each kind
function round(seed, opts) {
  const g = createGame({ seed }); g.eval('gold=77; totalRuns=3; tier=1; score=5; vsStart(' + JSON.stringify(opts || { auto: true }) + ')'); g.eval('vsNextRound()');
  g.eval('var K=VS.keyRoom, O=K&&vsRoomDoorOut(K), EN=K&&vsRoomEntry(K), KT=K&&vsRoomKeyTile(K); enemies.forEach(e=>{ e.stunned=true; e.stunTimer=9e9; }); VS.t=VS_HEAD_MS+1;');
  return g;
}
const SET = (who, r, c) => who + '.r=' + r + ';' + who + '.c=' + c + ';' + who + '.rx=tx(' + c + ');' + who + '.ry=ty(' + r + ');';
const tick = (g, n) => { for (let i = 0; i < n; i++) g.tick(16); };

test('rooms: a versus maze holds two trap rooms (now and then a third), only the three walk-through kinds, no heavy door', () => {
  let three = 0;
  for (let seed = 660; seed < 676; seed++) {
    const g = round(seed);
    const n = g.eval('trapRooms.length'); assert(n === 2 || n === 3, 'seed ' + seed + ': ' + n + ' rooms'); if (n === 3) three++;
    assert(g.eval('trapRooms.every(t=>VS_ROOM.KINDS.indexOf(t.kind)>=0&&t.job==="treasure"&&t.doors.length===1&&t.doors[0].cells.length===1&&!t.guard)'), 'walk-through treasure rooms with one door, one tile wide');
    assert(g.eval('trapRooms.every(t=>!t.doors[0].lock&&grid[t.doors[0].cells[0][0]][t.doors[0].cells[0][1]]===FLOOR)'), 'the doors stand open');
    assert(g.eval('trapRooms.every(t=>Array.isArray(t.st.way)&&t.st.way.length>=3)'), 'each has its safe way, in order');
  }
  assert(three >= 1 && three <= 10, 'a third room now and then: ' + three + ' of 16');
});

test('rooms: the key lies on the prize square of one room, alone; the other room keeps its prize; the door is a long walk from both sides', () => {
  for (const seed of [660, 661, 669, 672, 673, 674]) {
    const g = round(seed);
    assert(g.eval('!!K&&K.vsKey===true&&exitLocked&&!doorOpen()'), 'seed ' + seed + ': a key room');
    assertEq(g.eval('items.filter(i=>i.type==="exitkey").length'), 1);
    assert(g.eval('(function(){ const k=items.find(i=>i.type==="exitkey"); return k.r===KT[0]&&k.c===KT[1]&&trapRoomAt(k.r,k.c)===K; })()'), 'on the prize square of that room');
    assert(g.eval('!items.some(i=>i.type!=="exitkey"&&trapRoomAt(i.r,i.c)===K)&&!powerupItems.some(p=>trapRoomAt(p.r,p.c)===K)'), 'nothing else lies in the key\'s room');
    assert(g.eval('trapRooms.filter(t=>t!==K).every(t=>items.some(i=>trapRoomAt(i.r,i.c)===t)||powerupItems.some(p=>trapRoomAt(p.r,p.c)===t))'), 'the other rooms hold their prize');
    const d = JSON.parse(g.eval('JSON.stringify({dS:vsDistMap(players[0].r,players[0].c)[O[0]][O[1]],dE:vsDistMap(EXIT.r,EXIT.c)[O[0]][O[1]]})'));
    assert(d.dS >= g.eval('VS_KEY_FAR') && d.dE >= g.eval('VS_KEY_FAR'), 'seed ' + seed + ': the door is ' + d.dS + ' from the start and ' + d.dE + ' from the exit');
    assert(g.eval('VS.cells.every(k=>!trapRoomNear(k.r,k.c,1))'), 'no captive is held in a trap room');
  }
});

for (const kind of Object.keys(KINDS)) {
  test('rooms: a bot fetches the key from the ' + kind + ' by the safe way, unhurt, and comes back out', () => {
    for (const seed of KINDS[kind]) {
      const g = round(seed); assertEq(g.eval('K.kind'), kind);
      g.eval('VS_ROOM.SLIP=0; var B=players[1]; B.wits=null;' + SET('B', 'O[0]', 'O[1]') + 'players.forEach(p=>{ if(p!==B){ p.bot=false; } }); K.vsSeen=true; var HP0=B.hp;');
      let open = false; for (let i = 0; i < 3800 && !open; i++) { g.tick(16); open = g.eval('doorOpen()'); } // a minute at most
      assert(open, 'seed ' + seed + ': the key is taken (stage ' + g.eval('B._err&&B._err.stage') + ', at ' + g.eval('B.r+","+B.c') + ')');
      assert(g.eval('B.hasExitKey&&B.hp===HP0&&playerIn(B)&&!(K.hurt>0)'), 'by this bot, unhurt');
      let outside = false; for (let i = 0; i < 2500 && !outside; i++) { g.tick(16); outside = g.eval('!trapRoomAt(B.r,B.c)&&!B._err'); }
      assert(outside, 'seed ' + seed + ': and he walks out again');
      assert(g.eval('B.hp===HP0&&playerIn(B)'), 'still unhurt');
    }
  });
}

test('rooms: a bot only steps into a room on the key errand, one bot at a time, and leaves a room without the key alone', () => {
  const g = round(663);
  g.eval('VS_ROOM.SLIP=0; var bad=0, two=0, gold0=trapRooms.filter(t=>t!==K).map(t=>items.filter(i=>trapRoomAt(i.r,i.c)===t).length+powerupItems.filter(p=>trapRoomAt(p.r,p.c)===t).length);');
  for (let i = 0; i < 400; i++) { tick(g, 10); g.eval('for(const p of players){ if(p.bot&&playerIn(p)&&!p.captive&&trapRoomAt(p.r,p.c)&&!p._err) bad++; } if(players.filter(p=>p._err).length>1) two++;'); }
  assertEq(g.eval('bad'), 0, 'no bot wandered into a room'); assertEq(g.eval('two'), 0, 'never two on the errand');
  assertEq(g.eval('JSON.stringify(trapRooms.filter(t=>t!==K).map(t=>items.filter(i=>trapRoomAt(i.r,i.c)===t).length+powerupItems.filter(p=>trapRoomAt(p.r,p.c)===t).length))'), g.eval('JSON.stringify(gold0)'), 'the gold of the other room is left where it lies');
});

test('rooms: a bot looks into a room without the key, marks it looked into, and goes; it does not walk in', () => {
  const g = round(665);
  g.eval('VS_ROOM.SLIP=0; var R=trapRooms.find(t=>t!==K), RO=vsRoomDoorOut(R), B=players[1]; B.wits=null;' + SET('B', 'RO[0]', 'RO[1]') + 'players.forEach(p=>{ if(p!==B) p.bot=false; }); R.vsSeen=true; trapRooms.forEach(t=>{ if(t!==R) t.vsBad=true; }); var deep=0;');
  let done = false; for (let i = 0; i < 1500 && !done; i++) { g.tick(16); g.eval('if(trapInside(R,B.r,B.c)){ const en=vsRoomEntry(R); if(B.r!==en[0]||B.c!==en[1]) deep++; }'); done = g.eval('R.vsChecked&&!B._err&&!trapRoomAt(B.r,B.c)'); }
  assert(done, 'looked in and came out'); assertEq(g.eval('deep'), 0, 'no further than the first tile');
  assert(g.eval('playerIn(B)&&!doorOpen()'), 'unhurt, and the door is still sealed');
});

test('rooms: a bot\'s mistake is the room\'s own: it is hurt as a person is, and the room makes its noise', () => {
  const g = round(660);
  g.eval('VS_ROOM.SLIP=1; var B=players[1]; B.wits=null; B.hp=2;' + SET('B', 'O[0]', 'O[1]') + 'players.forEach(p=>{ if(p!==B) p.bot=false; }); K.vsSeen=true;');
  let hurt = false; for (let i = 0; i < 2500 && !hurt; i++) { g.tick(16); hurt = g.eval('K.hurt>0'); }
  assert(hurt, 'the mistake was made'); assert(g.eval('B.hp===1&&K.sprung>0'), 'one hit point gone, and the room was heard');
});

test('rooms: with the key, a bot waits inside while a Minotaur it knows of stands at the door', () => {
  const g = round(661);
  g.eval('VS_ROOM.SLIP=0; var B=players[1]; B.wits=null;' + SET('B', 'O[0]', 'O[1]') + 'players.forEach(p=>{ if(p!==B) p.bot=false; }); K.vsSeen=true;');
  let open = false; for (let i = 0; i < 3800 && !open; i++) { g.tick(16); open = g.eval('doorOpen()'); }
  assert(open, 'he has the key');
  g.eval('var _wm=Wits.minos; Wits.minos=function(pl){ return [{e:enemies[0],r:O[0],c:O[1]}]; };');
  tick(g, 600);
  assert(g.eval('!!trapRoomAt(B.r,B.c)&&playerIn(B)'), 'ten seconds on he is still inside');
  g.eval('Wits.minos=_wm;'); let outside = false; for (let i = 0; i < 2500 && !outside; i++) { g.tick(16); outside = g.eval('!trapRoomAt(B.r,B.c)'); }
  assert(outside, 'the Minotaur gone, he comes out');
});

test('rooms: the Arrow Wall acts on whoever stands on the plate, and its arrow hurts whoever stands in the lane', () => {
  const g = round(666, {}); assertEq(g.eval('K.kind'), 'arrow_wall');
  g.eval('players.forEach(p=>{ p.bot=false; p.hp=3; }); var A=players[1], C=players[2], PL=K.st.plates.find(p=>p.dc!==0)||K.st.plates[0];' + SET('A', 'PL.r', 'PL.c'));
  tick(g, 3); assert(g.eval('PL.t>=0'), 'another adventurer on a plate starts its tell');
  g.eval(SET('A', 'EN[0]', 'EN[1]') + 'var L=PL.dc?[PL.r,PL.dc>0?K.c1:K.c0]:[PL.dr>0?K.r1:K.r0,PL.c];' + SET('C', 'L[0]', 'L[1]'));
  let hit = false; for (let i = 0; i < 200 && !hit; i++) { g.tick(16); g.eval(SET('C', 'L[0]', 'L[1]')); hit = g.eval('C.hp<3'); }
  assert(hit, 'the arrow found the one in its lane'); assertEq(g.eval('A.hp'), 3, 'and not the other'); assertEq(g.eval('ME.hp'), 3);
});

test('rooms: the Pitfall drops the one who stood on the hole, and holds only him while he climbs', () => {
  const g = round(660, {}); assertEq(g.eval('K.kind'), 'pitfall');
  g.eval('players.forEach(p=>{ p.bot=false; p.hp=3; }); var A=players[1], H=K.st.tiles.find(t=>t.k===2); H.k=4;' + SET('A', 'H.r', 'H.c'));
  tick(g, 3);
  assertEq(g.eval('A.hp'), 2, 'he fell'); assert(g.eval('K.st.fall&&K.st.fall.who===A'), 'and it is he who climbs');
  assertEq(g.eval('ME.hp'), 3, 'I did not');
  g.eval('var x0=ME.rx,y0=ME.ry; usePlayer(ME); for(const v of [[0,1],[0,-1],[1,0],[-1,0]]){ if(pwk(ME.r+v[0],ME.c+v[1])){ JOY.active=true; JOY.dx=v[1]; JOY.dy=v[0]; for(let i=0;i<30;i++) movePlayer(16); JOY.active=false; break; } }');
  assert(g.eval('ME.rx!==x0||ME.ry!==y0'), 'I can still walk');
  g.eval('var ax=A.rx,ay=A.ry; usePlayer(A); JOY.active=true; JOY.dx=1; JOY.dy=0; for(let i=0;i<10;i++) movePlayer(16); JOY.dx=0; JOY.dy=1; for(let i=0;i<10;i++) movePlayer(16); JOY.active=false; usePlayer(ME);');
  assert(g.eval('A.rx===ax&&A.ry===ay'), 'he cannot');
  tick(g, 160); assert(g.eval('!K.st.fall&&A.r===K.st.start[0]&&A.c===K.st.start[1]'), 'he is set down at the first tile inside');
});

test('rooms: the Fire Vents burn whoever stands on a burning grate', () => {
  const g = round(667, {}); assertEq(g.eval('K.kind'), 'fire_vents');
  g.eval('players.forEach(p=>{ p.bot=false; p.hp=3; }); var A=players[1], V=K.st.vents[0];' + SET('A', 'V.r', 'V.c'));
  let hit = false; for (let i = 0; i < 400 && !hit; i++) { g.tick(16); g.eval(SET('A', 'V.r', 'V.c')); hit = g.eval('A.hp<3'); }
  assert(hit, 'burned'); assertEq(g.eval('ME.hp'), 3, 'only him');
});

test('rooms: a person in versus takes the key from its room like any prize, and the exit opens for the team', () => {
  const g = round(662, {});
  g.eval('usePlayer(ME); var W=K.st.way[K.st.way.length-2];' + SET('ME', 'W[0]', 'W[1]') + 'JOY.active=true; JOY.dx=KT[1]-W[1]; JOY.dy=KT[0]-W[0]; for(let i=0;i<80&&!doorOpen();i++) movePlayer(16); JOY.active=false;');
  assert(g.eval('doorOpen()&&ME.hasExitKey'), 'I have it');
});

test('rooms: a person\'s Minotaur is not shown what lies in a trap room, so nothing tells him which one holds the key', () => {
  const g = createGame({ seed: 667 }); g.eval('gold=77; totalRuns=3; tier=1; score=5; vsStart({})');
  g.eval('vsNextRound()'); g.eval('players.forEach(p=>{ p.alive=false; p.out=true; p.lost=true; });'); g.tick(16); g.eval('vsNextRound()');
  assert(g.eval('vsMinoSide()&&trapRooms.length>=2'), 'I steer a Minotaur, and there are rooms');
  g.eval('var _n=0,_cg=ctx.createRadialGradient; ctx.createRadialGradient=function(){ _n++; return _cg.apply(ctx,arguments); }; var _os=onScreen; onScreen=function(){ return true; }; drawItems(); var shown=_n;');
  const inRooms = g.eval('items.filter(i=>trapRoomAt(i.r,i.c)).length+powerupItems.filter(p=>trapRoomAt(p.r,p.c)).length'), all = g.eval('items.length+powerupItems.length');
  assert(inRooms >= 2, 'the rooms hold things: ' + inRooms);
  assertEq(g.eval('shown'), all - inRooms, 'everything is drawn but what lies in the rooms');
});

test('rooms: in versus no charge and no pick breaks a room open, so no Minotaur walks in', () => {
  const g = round(666);
  assert(g.eval('trapRooms.every(t=>trapWallLocked(t.r0-1,t.c0)&&trapWallLocked(t.r1+1,t.c1+1))'), 'the ring holds');
  assert(g.eval('trapRooms.every(t=>!floorTiles2x2().some(q=>comp2x2(q[0],q[1])===dominantComp2x2()&&trapInside(t,q[0],q[1])&&trapInside(t,q[0]-1,q[1]-1)))'), 'and no Minotaur of the maze can stand inside one');
  g.eval('vsRestore(); totalRuns=30; tier=4; initGame();');
  assert(g.eval('!vsMode&&trapRooms.filter(t=>!(trapKind(t)||{}).fortress).every(t=>!trapWallLocked(t.r0-1,t.c0))'), 'the main game keeps its own rule');
});

test('rooms: the main game is untouched: no versus rule runs there', () => {
  const g = createGame({ seed: 668 }); g.eval('totalRuns=30; tier=4; initGame(); phase="PLAY";');
  assert(g.eval('!vsMode&&vsRoomShut().size===0'), 'no shut squares outside versus');
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'labyrinth.html'), 'utf8');
  assert(/if\(vsMode&&VS\)\{ trapRoomsTickMulti\(dt\); return; \}/.test(src), 'the several-adventurer tick is versus only');
});
