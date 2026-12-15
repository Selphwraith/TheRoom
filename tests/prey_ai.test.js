'use strict';
// prey_ai.test.js: the bots' brain, step A (docs/HORNFALL_MASTER.md (PREY_AI_DESIGN)): what it sees, what it fetches, what it takes
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

function versus(seed) {
  const g = createGame({ seed }); g.eval('vsStart({auto:false})'); g.eval('vsNextRound()');
  g.eval('enemies.forEach(e=>{e.stunned=true;e.stunT=1e9;e.r=1;e.c=1;})');
  return g;
}
function hunt(seed) {
  const g = createGame({ seed });
  g.eval('highScore=15000; syncProfileFromGame();'); g.eval('startHunterRun("classic")');
  g.eval('(function(){ const E=enemies[0],f=hunterSpawnFarFrom(P.r,P.c); E.r=f[0];E.c=f[1];E.rx=tx(E.c);E.ry=ty(E.r);E.tx=E.rx;E.ty=E.ry;E.moving=false; })()');
  return g;
}
// a floor square n steps along an open line from the adventurer, with line of sight: [r,c] or null
const LINE = `(function(pl,n){ for(const v of [[0,1],[0,-1],[1,0],[-1,0]]){ let ok=true; for(let i=1;i<=n;i++){ if(!pwk(pl.r+v[0]*i,pl.c+v[1]*i)) ok=false; } if(ok) return [pl.r+v[0]*n,pl.c+v[1]*n]; } return null; })`;
// put the adventurer somewhere with a straight run of n floor squares
const PLACE = `(function(pl,n){ for(let r=2;r<ROWS-2;r++) for(let c=2;c<COLS-2-n;c++){ let ok=true; for(let i=0;i<=n;i++) if(!pwk(r,c+i)||(r===EXIT.r&&c+i===EXIT.c)) ok=false; if(ok&&Math.abs(r-EXIT.r)+Math.abs(c-EXIT.c)>25){ pl.r=r;pl.c=c;pl.rx=tx(c);pl.ry=ty(r); return true; } } return false; })`;

test('wits: a bot sees the floor in its line of sight and not what is behind a wall', () => {
  const g = versus(701);
  g.eval('var B=players[1]; B.wits=null; Wits.look(B);');
  assert(g.eval('Wits.knows(B,B.r,B.c)'), 'the square it stands on');
  const n = g.eval('Wits.of(B).map.reduce((a,b)=>a+b,0)');
  const all = g.eval('(function(){let n=0;for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++)if(grid[r][c]!==WALL)n++;return n;})()');
  assert(n > 1 && n < all * 0.5, 'some of the maze, not all of it: ' + n + ' of ' + all);
  assert(g.eval('(function(){ const w=Wits.of(B); for(let k=0;k<w.map.length;k++){ if(w.map[k]&&!hasLOS(B.r,B.c,(k/COLS)|0,k%COLS)) return false; } return true; })()'), 'nothing it has no line to');
});

test('wits: a thing lying in sight is remembered, and forgotten when it is seen to be gone', () => {
  const g = versus(702);
  assert(g.eval('var B=players[1]; ' + PLACE + '(B,5)'), 'a straight run');
  g.eval('items.length=0; powerupItems.length=0; B.wits=null; var G={r:B.r,c:B.c+4,type:"gold",def:GOLD_DEF,amount:60}; items.push(G); Wits.look(B);');
  assert(g.eval('Wits.of(B).seen.has(G)'), 'the gold is noted');
  g.eval('items.length=0; Wits.look(B);');
  assert(!g.eval('Wits.of(B).seen.has(G)'), 'and dropped once it sees the square is bare');
});

test('wits: a bot walks to gold it has seen and the gold goes into its own purse for the merchant', () => {
  const g = versus(703);
  assert(g.eval('var B=players[1]; ' + PLACE + '(B,5)'), 'a straight run');
  g.eval('items.length=0; powerupItems.length=0; B.wits=null; var G={r:B.r,c:B.c+4,type:"gold",def:GOLD_DEF,amount:60}; items.push(G);');
  const mine = g.eval('gold'), purse = g.eval('B.vs.gold');
  for (let i = 0; i < 250 && g.eval('items.indexOf(G)>=0'); i++) g.tick(16);
  assert(g.eval('items.indexOf(G)<0'), 'it fetched the gold');
  assertEq(g.eval('B.vs.gold'), purse + 60, 'into its own purse');
  assertEq(g.eval('gold'), mine, 'not into mine');
  assertEq(g.eval('Wits.of(B).gold'), 60);
});

test('wits: a bot takes a weapon into its own hands, and a powerup works on it alone', () => {
  const g = versus(704);
  g.eval('var B=players[1]; items.length=0; powerupItems.length=0; items.push({r:B.r,c:B.c,type:"bow",def:WEAPONS.bow}); powerupItems.push({r:B.r,c:B.c,type:"shield",def:POWERUPS.shield});');
  const hp = g.eval('ME.hp'), bhp = g.eval('B.hp'), mineW = g.eval('ME.weapons.length');
  g.eval('usePlayer(B); Wits.pickup(B); usePlayer(ME);');
  assertEq(g.eval('B.weapons.length'), 1); assertEq(g.eval('B.hotbar[0].type'), 'bow'); assertEq(g.eval('B.activeWeapon.type'), 'bow');
  assertEq(g.eval('ME.weapons.length'), mineW, 'my own hands are untouched');
  assertEq(g.eval('B.hp'), bhp + 1, 'the ward is his'); assertEq(g.eval('ME.hp'), hp, 'not mine');
  assertEq(g.eval('items.length+powerupItems.length'), 0, 'both are gone from the floor');
});

test('wits: no prize near a Minotaur it knows of, and none too far to be worth it', () => {
  const g = versus(705);
  assert(g.eval('var B=players[1]; ' + PLACE + '(B,5)'), 'a straight run');
  g.eval('items.length=0; powerupItems.length=0; B.wits=null; var G={r:B.r,c:B.c+4,type:"gold",def:GOLD_DEF,amount:60}; items.push(G); Wits.look(B);');
  assert(g.eval('Wits.loot(B,false,[])===Wits.of(B).seen.get(G)'), 'worth fetching when the way is clear');
  g.eval('Wits.of(B).loot=null;');
  assert(g.eval('Wits.loot(B,false,[[G.r,G.c+2]])===null'), 'not with a Minotaur two squares from it');
  g.eval('var e=Wits.of(B).seen.get(G); e.r=Math.min(ROWS-2,B.r+30); Wits.of(B).loot=null;');
  assert(g.eval('Wits.loot(B,false,[])===null'), 'not thirty squares away');
});

test('wits: a weapon is worth little until the bots can fight, a ward nothing to the prey of a hunt', () => {
  const g = versus(706);
  g.eval('var B=players[1];');
  assert(g.eval('Wits.value(B,{kind:"item",type:"bow"})') < g.eval('Wits.value(B,{kind:"pu",type:"speed"})'), 'a bow under a powerup');
  assert(g.eval('Wits.value(B,{kind:"pu",type:"shield"})') > 0, 'a ward is worth having in versus');
  const h = hunt(707);
  assertEq(h.eval('Wits.value(P,{kind:"pu",type:"shield"})'), 0);
  assertEq(h.eval('Wits.value(P,{kind:"item",type:"exitkey"})'), 0);
});

test('wits: it explores toward floor it has not seen, and has nowhere to go once it has seen it all', () => {
  const g = versus(708);
  g.eval('var B=players[1]; B.wits=null; Wits.look(B); var F=Wits.frontier(B,[]);');
  assert(g.eval('!!F&&pwk(F[0],F[1])&&!Wits.knows(B,F[0],F[1])'), 'an unseen floor square');
  g.eval('Wits.of(B).map.fill(1);');
  assert(g.eval('Wits.frontier(B,[])===null'), 'none left');
});

test('Hunter Mode: the prey fetches a powerup it can see, the hunter is told, and its gold shows in the bar', () => {
  const g = hunt(709);
  assert(g.eval(PLACE + '(P,5)'), 'a straight run');
  g.eval('items.length=0; powerupItems.length=0; P.wits=null; _preyFoundExit=false; _preyPath=[]; var H={r:P.r,c:P.c+3,type:"speed",def:POWERUPS.speed}; powerupItems.push(H);');
  g.eval('var _said=[]; var _st=showToast; showToast=function(m){ _said.push(String(m)); };');
  for (let i = 0; i < 250 && g.eval('hunterMode&&powerupItems.indexOf(H)>=0'); i++) g.tick(16);
  assert(g.eval('powerupItems.indexOf(H)<0'), 'the prey took it');
  assert(g.eval('_said.some(m=>/THE PREY TOOK HASTE/.test(m))'), 'the hunter is told: ' + g.eval('_said.join("|")'));
  assert(g.eval('Wits.of(P).taken.indexOf("speed")>=0'), 'noted');
  g.eval('items.push({r:P.r,c:P.c,type:"gold",def:GOLD_DEF,amount:40}); Wits.pickup(P); updateRosterDisplay();');
  assertEq(g.eval('Wits.of(P).gold'), 40);
});

test('wits: the person on this screen still picks up as before', () => {
  const g = createGame({ seed: 710 }); g.eval('initGame()'); g.eval('phase="PLAY"'); g.clearEnemies();
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'labyrinth.html'), 'utf8');
  assert(/if\(!hunterMode&&isMe\(\)\)\{\s*\n\s*const idx=items\.findIndex/.test(src), 'my pickup code is the same branch as before');
  assert(/\} else if\(hunterMode\|\|P\.bot\|\|!isMe\(\)\) Wits\.pickup\(P\);/.test(src), 'and the others go through Wits.pickup');
});
