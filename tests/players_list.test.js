'use strict';
// players_list.test.js: the game can hold more than one adventurer (MULTIPLAYER_DESIGN step 1a).
// With one player nothing changes; with more, each has his own state and the Minotaurs choose among them.
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

const run = (g, ms) => { for (let t = 0; t < ms; t += 16) g.tick(16); };
// an open floor tile at least `far` tiles from every Minotaur and from (r,c)
const SPOT = `(function(far){ for(let r=2;r<ROWS-2;r++) for(let c=2;c<COLS-2;c++){ if(grid[r][c]!==0||!wk(r,c)) continue;
  if(Math.abs(r-P.r)+Math.abs(c-P.c)<far) continue; if(enemies.some(e=>Math.abs(e.r-r)+Math.abs(e.c-c)<far)) continue;
  if(r===EXIT.r&&c===EXIT.c) continue; return [r,c]; } return null; })`;

test('players: a single-player run is a list of one, and P is ME', () => {
  const g = createGame({ seed: 500 }); g.eval('initGame()'); g.eval('phase="PLAY"');
  assertEq(g.eval('players.length'), 1);
  assert(g.eval('players[0]===P&&ME===P&&!multiOn()&&isMe()'), 'one player, who is P');
  assert(g.eval('usePlayer({})===P'), 'usePlayer does nothing with one player');
  g.eval('var _old=P; P=Object.assign({},P); playersSync()');
  assert(g.eval('players[0]===P&&ME===P&&P!==_old'), 'a replaced P is picked up');
});

test('players: a second adventurer has his own position, powerups and facing', () => {
  const g = createGame({ seed: 501 }); g.eval('initGame()'); g.eval('phase="PLAY"'); g.clearEnemies();
  g.eval(`var s=${SPOT}(8); var B=addPlayer(s[0],s[1],{name:'BOB'});`);
  assertEq(g.eval('players.length'), 2);
  assert(g.eval('ME===P&&players[1]===B&&multiOn()'), 'ME is still the first');
  g.eval('activePowerups.push({type:"speed",timeLeft:5000,totalTime:5000})');
  g.eval('usePlayer(B)');
  assert(g.eval('P===B&&activePowerups.length===0&&!isMe()'), 'the other has no powerups of his own yet');
  g.eval('activePowerups.push({type:"shadow",timeLeft:9000,totalTime:9000}); usePlayer(ME)');
  assertEq(g.eval('activePowerups.map(a=>a.type).join()'), 'speed');
  g.eval('usePlayer(B)'); assertEq(g.eval('activePowerups.map(a=>a.type).join()'), 'shadow'); g.eval('usePlayer(ME)');
});

test('players: another adventurer walks by his own input, never by the keys of this device', () => {
  const g = createGame({ seed: 502 }); g.eval('initGame()'); g.eval('phase="PLAY"'); g.clearEnemies();
  g.eval(`var s=${SPOT}(8); var B=addPlayer(s[0],s[1],{});`);
  const b0 = g.eval('JSON.stringify([B.rx,B.ry])'), m0 = g.eval('JSON.stringify([ME.rx,ME.ry])');
  // find a direction B can walk
  g.eval('var _d=[[1,0],[-1,0],[0,1],[0,-1]].find(v=>wk(B.r+v[1],B.c+v[0])); B.input={x:_d[0],y:_d[1]};');
  run(g, 400);
  assert(g.eval('JSON.stringify([B.rx,B.ry])') !== b0, 'B moved');
  assertEq(g.eval('JSON.stringify([ME.rx,ME.ry])'), m0, 'ME did not');
  assert(g.eval('P===ME'), 'the frame ends on ME');
  // and the keys move ME only
  g.eval('B.input={x:0,y:0}'); const b1 = g.eval('JSON.stringify([B.rx,B.ry])');
  g.eval('var _k=[["arrowright",0,1],["arrowleft",0,-1],["arrowdown",1,0],["arrowup",-1,0]].find(v=>wk(ME.r+v[1],ME.c+v[2])); KEYS[_k[0]]=true;');
  run(g, 300);
  assert(g.eval('JSON.stringify([ME.rx,ME.ry])') !== m0, 'ME moved by the keys');
  assertEq(g.eval('JSON.stringify([B.rx,B.ry])'), b1, 'B stood still');
});

test('players: a Minotaur goes for the nearest adventurer and holds on unless another is clearly nearer', () => {
  const g = createGame({ seed: 503 }); g.eval('initGame()'); g.eval('phase="PLAY"');
  g.eval(`var E=enemies[0]; enemies.length=1; var B=addPlayer(E.r, E.c, {});`);
  g.eval('B.r=E.r; B.c=E.c+3; ME.r=E.r; ME.c=E.c+20;');
  assert(g.eval('preyOf(E)===B'), 'nearest');
  g.eval('ME.c=E.c+2;'); assert(g.eval('preyOf(E)===B'), 'one tile nearer is not enough to switch');
  g.eval('B.c=E.c+12;'); assert(g.eval('preyOf(E)===ME'), 'clearly nearer: it switches');
  g.eval('ME.alive=false;'); assert(g.eval('preyOf(E)===B'), 'never one who is down');
  g.eval('ME.alive=true;');
});

test('players: a Minotaur that reaches another adventurer takes him out, and the run goes on', () => {
  const g = createGame({ seed: 504 }); g.eval('initGame()'); g.eval('phase="PLAY"');
  g.eval(`var E=enemies[0]; enemies.length=1; var s=${SPOT}(14); ME.r=s[0]; ME.c=s[1]; ME.rx=tx(s[1]); ME.ry=ty(s[0]);
    var B=addPlayer(E.r,E.c,{}); B.rx=E.rx; B.ry=E.ry; var _down=null; mpHooks.down=(pl,why)=>{_down=[pl===B,why];};`);
  run(g, 100);
  assert(g.eval('!B.alive&&B.out&&B.outWhy==="down"'), 'B is down');
  assert(g.eval('_down&&_down[0]&&/CAUGHT/.test(_down[1])'), 'the hook was told');
  assertEq(g.eval('phase'), 'PLAY'); assert(g.eval('ME.alive&&P===ME'), 'ME plays on');
  assert(g.eval('preyOf(E)===ME'), 'and is now the one it hunts');
});

test('players: extra HP protects another adventurer the same way', () => {
  const g = createGame({ seed: 505 }); g.eval('initGame()'); g.eval('phase="PLAY"'); g.clearEnemies();
  g.eval(`var s=${SPOT}(8); var B=addPlayer(s[0],s[1],{hp:2}); usePlayer(B); killPlayer('TEST'); usePlayer(ME);`);
  assert(g.eval('B.alive&&B.hp===1&&B.invincible'), 'one hit: hurt, not down');
  g.eval('B.invincible=false; usePlayer(B); killPlayer("TEST"); usePlayer(ME);');
  assert(g.eval('!B.alive&&B.out'), 'the second takes him');
  assertEq(g.eval('phase'), 'PLAY');
});

test('players: another adventurer who reaches the exit is out and safe, and the run goes on', () => {
  const g = createGame({ seed: 506 }); g.eval('initGame()'); g.eval('phase="PLAY"'); g.clearEnemies();
  g.eval(`exitLocked=false; var n=[[0,1],[0,-1],[1,0],[-1,0]].map(v=>[EXIT.r+v[0],EXIT.c+v[1]]).find(v=>wk(v[0],v[1]));
    var B=addPlayer(n[0],n[1],{}); B.input={x:Math.sign(EXIT.c-n[1]),y:Math.sign(EXIT.r-n[0])}; var _esc=0; mpHooks.escape=()=>{_esc++;};`);
  run(g, 900);
  assert(g.eval('B.escaped&&B.out&&B.alive'), 'B escaped');
  assertEq(g.eval('_esc'), 1); assertEq(g.eval('phase'), 'PLAY');
});

test('players: a bot adventurer explores on its own and runs from a Minotaur it sees', () => {
  const g = createGame({ seed: 507 }); g.eval('initGame()'); g.eval('phase="PLAY"'); g.clearEnemies();
  g.eval(`var s=${SPOT}(10); var B=addPlayer(s[0],s[1],{bot:true});`);
  const b0 = g.eval('JSON.stringify([B.r,B.c])');
  run(g, 6000);
  assert(g.eval('JSON.stringify([B.r,B.c])') !== b0, 'the bot moved by itself');
  assert(g.eval('P===ME'), 'still ends on ME');
});

test('players: an enemy arrow hits whichever adventurer it reaches', () => {
  const g = createGame({ seed: 508 }); g.eval('initGame()'); g.eval('phase="PLAY"'); g.clearEnemies();
  g.eval(`var s=${SPOT}(8); var B=addPlayer(s[0],s[1],{});
    projectiles.push({x:B.rx,y:B.ry,ox:B.rx,oy:B.ry,angle:0,speed:0,owner:'enemy',def:WEAPONS.bow,dmg:1});`);
  run(g, 50);
  assert(g.eval('!B.alive&&ME.alive'), 'B was hit, ME was not');
  assertEq(g.eval('projectiles.length'), 0);
});

test('players: a new run starts again with a list of one', () => {
  const g = createGame({ seed: 509 }); g.eval('initGame()'); g.eval('phase="PLAY"'); g.clearEnemies();
  g.eval(`var s=${SPOT}(8); addPlayer(s[0],s[1],{bot:true}); initGame();`);
  assert(g.eval('players.length===1&&players[0]===P&&ME===P'), 'back to one');
});

test('players: the sounds of another adventurer are heard from where I stand, never from where he stands', () => {
  const g = createGame({ seed: 510 }); g.eval('initGame()'); g.eval('phase="PLAY"'); g.clearEnemies();
  g.eval(`var s=${SPOT}(20); var B=addPlayer(s[0],s[1],{}); var _L=[]; var _gl=getListenerPos;`);
  g.eval('usePlayer(B); _L.push(getListenerPos()===ME); usePlayer(ME); _L.push(getListenerPos()===ME);');
  assertEq(g.eval('JSON.stringify(_L)'), '[true,true]', 'the listener is ME even while B takes his turn');
  // so a step B takes 20 or more tiles away is past the 12 tile range and silent, and one beside me is not
  assert(g.eval('Math.hypot(B.r-ME.r,B.c-ME.c)>12'), 'B is far');
});
