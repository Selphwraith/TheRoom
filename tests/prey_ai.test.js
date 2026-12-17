'use strict';
// prey_ai.test.js: the bots' brain, step A (docs/HORNFALL_MASTER.md (PREY_AI_DESIGN)): what it sees, what it fetches, what it takes
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

function versus(seed) {
  const g = createGame({ seed }); g.eval('vsStart({auto:false})'); g.eval('vsNextRound()');
  g.eval('enemies.forEach(e=>{e.stunned=true;e.stunT=1e9;e.r=1;e.c=1;})');
  // the merchant now arms the bots that buy the Armorer or the Stun Bow (step D); these tests start them empty handed
  g.eval('players.forEach(p=>{ p.weapons=[]; p.hotbar=[null,null,null,null,null]; p.activeWeapon=null; })');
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
const PLACE = `(function(pl,n){ for(let r=2;r<ROWS-2;r++) for(let c=2;c<COLS-2-n;c++){ let ok=true; for(let i=0;i<=n;i++) if(!pwk(r,c+i)||(r===EXIT.r&&c+i===EXIT.c)||trapRoomNear(r,c+i,1)) ok=false; if(ok&&Math.abs(r-EXIT.r)+Math.abs(c-EXIT.c)>25){ pl.r=r;pl.c=c;pl.rx=tx(c);pl.ry=ty(r); return true; } } return false; })`;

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
  g.eval('items.length=0; powerupItems.length=0; B.wits=null; var G={r:B.r,c:B.c+4,type:"gold",def:GOLD_DEF,amount:60}; items.push(G); players.forEach(p=>{ if(p!==B&&p!==ME) p.bot=false; });'); // (the team may start beside this run: only B fetches)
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

test('wits: a weapon it cannot use yet is worth little, a ward nothing to the prey of a hunt', () => {
  const g = versus(706);
  g.eval('var B=players[1];');
  assert(g.eval('Wits.value(B,{kind:"item",type:"bow"})') < g.eval('Wits.value(B,{kind:"pu",type:"speed"})'), 'a bow under a powerup');
  assertEq(g.eval('Wits.value(B,{kind:"item",type:"noisemaker"})'), g.eval('Wits.value(B,{kind:"item",type:"bow"})'), 'a sharp bot rings a bell as it shoots a bow (step C, the rest): the same worth');
  assertEq(g.eval('Wits.value(B,{kind:"item",type:"dynamite"})'), g.eval('Wits.value(B,{kind:"item",type:"bow"})'), 'and blasts a wall');
  assertEq(g.eval('Wits.value(B,{kind:"item",type:"mine"})'), g.eval('Wits.value(B,{kind:"item",type:"bow"})'), 'a mine it can lay is worth a weapon');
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

// ── step B: fighting ──
// a bot on a straight run with a Minotaur standing k squares along it (its body on the line), awake but not moving
function duel(seed, k, weapon) {
  const g = versus(seed);
  assert(g.eval('var B=players[1]; ' + PLACE + '(B,7)'), 'a straight run');
  g.eval(`items.length=0; powerupItems.length=0; B.wits=null; VS.t=VS_HEAD_MS+1; Wits.of(B).bornAt=-1e9;
    var E=enemies[0]; E.r=B.r; E.c=B.c+${k}+1; E.rx=tx(E.c); E.ry=ty(E.r); E.tx=E.rx; E.ty=E.ry; E.moving=false; E.stunned=false; E.stunTimer=0; E._pauseMs=1e9;
    var W={type:"${weapon}",def:WEAPONS["${weapon}"]}; B.weapons=[W]; B.hotbar=[W,null,null,null,null]; B.activeWeapon=W; usePlayer(B);`);
  return g;
}

test('fight: a bot with a club strikes a Minotaur in reach after its reaction time, and the club is used up', () => {
  const g = duel(720, 2, 'club');
  assert(!g.eval('Wits.fight(B)'), 'the first look only sees the chance');
  const react = g.eval('Wits.of(B).aim.fireAt-Wits.of(B).aim.at');
  assert(react >= 250 && react <= 750, 'a reaction time by skill: ' + react);
  assert(!g.eval('Wits.fight(B)') && !g.eval('E.stunned'), 'not before that time is up');
  g.eval('Wits.of(B).aim.fireAt=0;');
  assert(g.eval('Wits.fight(B)'), 'then it strikes');
  assert(g.eval('E.stunned'), 'the Minotaur is stunned');
  assertEq(g.eval('B.weapons.length'), 0, 'the club is gone'); assertEq(g.eval('B.activeWeapon'), null);
  assertEq(g.eval('Math.round(E.stunMax)'), 2000, 'for the club\'s own time, none of my perks');
  g.eval('usePlayer(ME)');
});

test('fight: out of reach a club does nothing, and nothing happens in the first seconds of a maze', () => {
  const g = duel(721, 5, 'club');
  assert(!g.eval('Wits.fight(B)') && g.eval('Wits.of(B).aim===null'), 'five squares is too far for a club');
  const h = duel(722, 2, 'club');
  h.eval('Wits.of(B).bornAt=performance.now();');
  assert(!h.eval('Wits.fight(B)') && h.eval('Wits.of(B).aim===null'), 'the grace time');
  h.eval('usePlayer(ME)'); g.eval('usePlayer(ME)');
});

test('fight: a bot with a bow shoots a near Minotaur in the open, and the arrow that lands is his', () => {
  const g = duel(723, 5, 'bow');
  g.eval('Wits.fight(B); Wits.of(B).aim.fireAt=0; var shot=Wits.fight(B);');
  assert(g.eval('shot'), 'it shoots');
  assertEq(g.eval('projectiles.length'), 1); assert(g.eval('projectiles[0].by===B&&projectiles[0].owner==="player"'), 'his arrow');
  assertEq(g.eval('B.weapons.length'), 0, 'one bow, one shot');
  g.eval('usePlayer(ME)');
  for (let i = 0; i < 60 && !g.eval('E.stunned'); i++) g.tick(16);
  assert(g.eval('E.stunned'), 'it lands and stuns');
});

test('fight: no shot through a wall, and none by a bot too green for a bow', () => {
  const g = duel(724, 5, 'bow');
  g.eval('var _g=grid[B.r][B.c+2]; grid[B.r][B.c+2]=WALL;');
  assert(!g.eval('Wits.fight(B)') && g.eval('Wits.of(B).aim===null'), 'a wall between them');
  g.eval('grid[B.r][B.c+2]=_g; WITS.FIGHT_RANGED_SKILL=2;');
  assert(!g.eval('Wits.canUse(WEAPONS.bow)') && !g.eval('Wits.fight(B)') && g.eval('Wits.of(B).aim===null'), 'below the skill for a bow');
  assert(g.eval('Wits.canUse(WEAPONS.club)'), 'a club is still his to use');
  assert(!g.eval('Wits.canUse(WEAPONS.mine)'), 'traps wait for step C');
  g.eval('usePlayer(ME)');
});

test('fight: a stun bow is reloaded, not thrown away, until its shots are gone', () => {
  const g = duel(725, 4, 'stunbow');
  g.eval('Wits.fight(B); Wits.of(B).aim.fireAt=0; Wits.fight(B);');
  assertEq(g.eval('B.weapons.length'), 1, 'still in hand'); assertEq(g.eval('W._shotsLeft'), 2);
  assert(g.eval('W._readyAt>performance.now()'), 'reloading');
  g.eval('projectiles.length=0; Wits.of(B).lastHit=-1e9;');
  assert(!g.eval('Wits.fight(B)') && g.eval('Wits.of(B).aim===null'), 'no shot while it reloads');
  g.eval('usePlayer(ME)');
});

test('Hunter Mode: the prey warns before it strikes, and the person is held for a shorter time', () => {
  const g = hunt(726);
  assert(g.eval(PLACE + '(P,7)'), 'a straight run');
  g.eval(`items.length=0; powerupItems.length=0; P.wits=null; Wits.of(P).bornAt=-1e9; WITS.FIGHT_MELEE_SKILL=0;
    var E=enemies[0]; E.r=P.r; E.c=P.c+3; E.rx=tx(E.c); E.ry=ty(E.r); E.tx=E.rx; E.ty=E.ry; E.moving=false; E.stunned=false;
    var W={type:"club",def:WEAPONS.club}; P.weapons=[W]; P.hotbar=[W,null,null,null,null];
    var _said=[]; showToast=function(m){ _said.push(String(m)); };`);
  g.eval('Wits.fight(P)');
  assert(g.eval('_said.some(m=>/THE PREY RAISES A CLUB/.test(m))'), 'the warning: ' + g.eval('_said.join("|")'));
  assert(g.eval('Wits.of(P).aim.fireAt-Wits.of(P).aim.at>=WITS.TELL_MS'), 'never quicker than the warning time');
  g.eval('Wits.of(P).aim.fireAt=0; Wits.fight(P);');
  assert(g.eval('E.stunned'), 'struck');
  assertEq(g.eval('Math.round(E.stunMax)'), Math.round(2000 * g.eval('WITS.HUMAN_STUN')), 'a shorter stun for a person');
  assert(g.eval('_said.some(m=>/YOU ARE STUNNED/.test(m))'), 'and he is told');
});

test('fight: a Minotaur that is down for a while does not make a bot flee', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'labyrinth.html'), 'utf8');
  assert(/const threatened=\(knownDist<=_thr\|\|\(P\._fleeing&&knownDist<=_thr\+WITS\.FLEE_STICK\)\)&&!\(E&&E\.stunned&&E\.stunTimer>1200\)/.test(src), 'the flee test minds the stun');
  const g = duel(727, 3, 'club');
  g.eval('usePlayer(ME); enemies.forEach(e=>{e.stunned=true;e.stunTimer=5000;e.stunMax=5000;}); _preyThreatened=false; usePlayer(B); huntPreyInput(); var _th=_preyThreatened; usePlayer(ME);');
  assert(g.eval('_th!==true'), 'it is not fleeing: ' + g.eval('String(_th)'));
});

// ── Alex's clip, 15 Dec 2026: a bot froze on the spot and a Minotaur stood by it ──
test('freeze: a bot that starts on a prize takes it and walks on, it does not stand on it for good', () => {
  const g = versus(740);
  g.eval('var B=players[1]; usePlayer(B); B.weapons=[]; B.hotbar=[null,null,null,null,null]; B.activeWeapon=null; items.length=0; powerupItems.length=0; B.wits=null; items.push({r:B.r,c:B.c,type:"club",def:WEAPONS.club}); Wits.look(B); huntPreyInput(); usePlayer(ME);');
  assert(g.eval('B.weapons.length===1&&B.weapons[0].type==="club"'), 'what lay under its feet is its own');
  g.eval('usePlayer(B); items.length=0; powerupItems.length=0; Wits.of(B).seen.clear(); items.push({r:B.r,c:B.c,type:"gold",def:GOLD_DEF,amount:60}); Wits.look(B); var _L=Wits.loot(B,false,[]); usePlayer(ME);');
  assert(g.eval('_L===null'), 'a prize on its own square is never chosen as a goal (nothing to walk to)');
});

test('freeze: a prize it cannot walk to is forgotten, so the bot goes on exploring', () => {
  const g = versus(741);
  g.eval('var B=players[1]; usePlayer(B); items.length=0; powerupItems.length=0; B.wits=null; var G={r:B.r,c:B.c+3,type:"gold",def:GOLD_DEF,amount:60}; items.push(G); Wits.look(B); Wits.of(B).seen.set(G,{ref:G,kind:"item",type:"gold",r:G.r,c:G.c,amount:60,t:performance.now()}); Wits.of(B).loot=Wits.of(B).seen.get(G); usePlayer(ME);');
  g.eval('usePlayer(B); var _real=astar; astar=function(){ return []; }; _preyPath=[]; _preyThreatened=null; var _mv=huntPreyInput(); astar=_real; usePlayer(ME);');
  assert(g.eval('!Wits.of(B).seen.has(G)&&Wits.of(B).loot===null'), 'no way to it: it is struck from what he remembers');
});

// ── senses (Alex, 15 Dec 2026): nothing is known by magic ──
test('senses: a Minotaur in sight is known where it is; one only heard is a rough place; one far off or stunned and unseen is not known', () => {
  const g = versus(750);
  assert(g.eval('var B=players[1]; ' + PLACE + '(B,6)'), 'a straight run');
  g.eval('var E=enemies[0]; enemies.forEach(e=>{e.stunned=false;e.r=1;e.c=1;}); for(let i=1;i<enemies.length;i++){ enemies[i].alive=false; } B.wits=null; E.r=B.r; E.c=B.c+5;');
  assertEq(g.eval('JSON.stringify(Wits.minos(B).map(m=>[m.r,m.c,m.seen]))'), g.eval('JSON.stringify([[E.r,E.c,true]])'), 'seen: exactly there');
  // behind a wall, near: heard
  g.eval('B.wits=null; var _keepLOS=hasLOS; hasLOS=function(){ return false; }; E.r=B.r+3; E.c=B.c+3; var _M=Wits.minos(B);');
  assert(g.eval('_M.length===1&&_M[0].seen===false'), 'heard, not seen');
  const lim = g.eval('Math.ceil(WITS.HEAR_ERR_MIN+6*WITS.HEAR_ERR)');
  assert(g.eval('Math.abs(_M[0].r-E.r)<=' + lim + '&&Math.abs(_M[0].c-E.c)<=' + lim), 'within the hearing error');
  let off = 0; for (let i = 0; i < 30; i++) { g.eval('B.wits=null; _M=Wits.minos(B);'); if (g.eval('_M[0].r!==E.r||_M[0].c!==E.c')) off++; }
  assert(off >= 15, 'most guesses are not the true square: ' + off + ' of 30');
  g.eval('B.wits=null; E.stunned=true;'); assertEq(g.eval('Wits.minos(B).length'), 0, 'a stunned one makes no sound');
  g.eval('E.stunned=false; E.r=B.r+8; E.c=B.c+8; B.wits=null;'); assertEq(g.eval('Wits.minos(B).length'), 0, 'out of earshot: not known');
  g.eval('hasLOS=_keepLOS;');
});

test('senses: a held teammate is found by his cry (a rough place, better when near) or by seeing the cell, never by magic', () => {
  const g = versus(751);
  g.eval('enemies.forEach(e=>{e.alive=false;}); var B=players[1], Q=players[2]; usePlayer(B); B.wits=null; var _keepLOS=hasLOS; hasLOS=function(){ return false; };');
  g.eval('(function(){ let best=null,bd=0; for(let r=2;r<ROWS-2;r++) for(let c=2;c<COLS-2;c++){ if(!pwk(r,c)) continue; const d=Math.abs(r-B.r)+Math.abs(c-B.c); if(d>bd&&d<=30){bd=d;best=[r,c];} } Q.captive=true; Q.cell={r:best[0],c:best[1]}; Q.capT=0; Q.r=best[0]; Q.c=best[1]; })()');
  assertEq(g.eval('vsRescueGoal()'), null, 'no cry heard, cell not seen: he does not know where');
  // a rough place is drawn anew at each cry; one that falls in a pocket he cannot walk to is dropped (the stuck rule), so he tries on the next cry
  let _go = false;
  for (let i = 0; i < 25 && !_go; i++) {
    g.eval('Wits.of(B).cells.clear(); Wits.cry(Q); var _k=Wits.of(B).cells.get(Q);');
    assert(g.eval('!!_k&&_k.exact===false&&pwk(_k.r,_k.c)'), 'the cry gives a rough place on the floor');
    assert(g.eval('Math.abs(_k.r-Q.cell.r)<=WITS.CRY_ERR_MAX&&Math.abs(_k.c-Q.cell.c)<=WITS.CRY_ERR_MAX'), 'within the error');
    _go = g.eval('(function(){ const G=vsRescueGoal(); return !!G&&G[0]===_k.r&&G[1]===_k.c&&G[2]===false; })()');
  }
  assert(_go, 'and he goes there');
  g.eval('B.r=Q.cell.r; B.c=Q.cell.c+1; B.rx=tx(B.c); B.ry=ty(B.r);');
  assert(g.eval('Wits.cell(B,Q).exact===true'), 'beside the cell he is sure');
  g.eval('Q.captive=false;'); assertEq(g.eval('Wits.cell(B,Q)'), null, 'freed: forgotten');
  g.eval('hasLOS=_keepLOS; usePlayer(ME);');
});

test('senses: the exit is found by sight, not through a wall', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'labyrinth.html'), 'utf8');
  assert(/_xd<=2\|\|\(_xd<=_sr&&hasLOS\(P\.r,P\.c,EXIT\.r,EXIT\.c\)\)/.test(src), 'in range and a clear line, or right beside it');
  assert(/const near=Wits\.minos\(P\);/.test(src) && !/enemies\.filter\(e=>e\.alive&&md\(e\.r,e\.c,P\.r,P\.c\)<=14\)/.test(src), 'a bot route minds only the Minotaurs it knows of');
});

// ── mines and priorities (Alex, 15 Dec 2026) ──
function mineBot(seed, dist) {
  const g = versus(seed);
  g.eval('var B=players[1]; ' + PLACE + '(B,14)');
  g.eval(`var E=enemies[0]; for(let i=1;i<enemies.length;i++) enemies[i].alive=false; E.stunned=false; E.moving=false; E.moveDur=400; E.r=B.r; E.c=B.c+${dist}; E.rx=tx(E.c); E.ry=ty(E.r);
    B.wits=null; Wits.of(B).bornAt=-1e9; VS.t=VS_HEAD_MS+1; traps.length=0; computeMinoAccess(); _minoAccess[B.r][B.c]=true;
    var W={type:"mine",def:WEAPONS.mine}; B.weapons=[W]; B.hotbar=[W,null,null,null,null]; B.activeWeapon=W; usePlayer(B);`);
  return g;
}
test('mine: with time in hand the bot lays it, stands to hide it for the hide time, then it is hidden and he moves on', () => {
  const g = mineBot(760, 10);
  assert(g.eval('Wits.busy(B)'), 'laid, and he stands over it');
  assert(g.eval('traps.length===1&&traps[0].owner==="player"&&traps[0].hidden===false&&traps[0].by===B&&B.weapons.length===0'), 'in plain sight at first, out of his hands');
  g.eval('E.r=ROWS-2; E.c=COLS-2; var _los2=hasLOS; hasLOS=function(){return false;}; Wits.of(B).minos.clear();'); // it goes off elsewhere
  g.clock.advance(g.eval('HIDE_TIME') + 50);
  assert(!g.eval('Wits.busy(B)') && g.eval('traps[0].hidden===true'), 'after the hide time it is hidden and he is free');
  g.eval('hasLOS=_los2; usePlayer(ME);');
});
test('mine: with no time to hide it he leaves it in plain sight and keeps running; too near or too far he does not lay it', () => {
  let g = mineBot(761, 4);
  assert(!g.eval('Wits.busy(B)') && g.eval('traps.length===1&&traps[0].hidden===false'), 'laid to stall it, and he does not stand');
  g = mineBot(762, 2); assert(!g.eval('Wits.busy(B)') && g.eval('traps.length===0&&B.weapons.length===1'), 'at two squares he keeps it and runs');
  g = mineBot(763, 14); g.eval('var _l3=hasLOS; hasLOS=function(){return false;};');
  assert(!g.eval('Wits.busy(B)') && g.eval('traps.length===0'), 'no Minotaur he knows of: he keeps it');
});
test('mine: his own life first. A Minotaur within three squares while he hides: he leaves the mine and is free to run', () => {
  const g = mineBot(764, 10);
  assert(g.eval('Wits.busy(B)'), 'hiding');
  g.eval('E.c=B.c+2; E.rx=tx(E.c);');
  assert(!g.eval('Wits.busy(B)') && g.eval('traps.length===1&&traps[0].hidden===false&&Wits.of(B).mineJob===null'), 'he gives up the hiding; the mine stays, in plain sight');
});
test('priorities: once fleeing he keeps fleeing a little past the distance that started it, and a rescue waits while a Minotaur is by the cell', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'labyrinth.html'), 'utf8');
  const g = versus(765);
  g.eval('var B=players[1]; ' + PLACE + '(B,14)');
  g.eval('var E=enemies[0]; for(let i=1;i<enemies.length;i++) enemies[i].alive=false; E.stunned=false; E.r=B.r; E.c=B.c+6; usePlayer(B); B.wits=null; huntPreyInput();');
  assert(g.eval('B._fleeing===true'), 'six squares off, in sight: he flees');
  g.eval('E.c=B.c+11; Wits.of(B).minos.clear(); _preyPlanAt=0; huntPreyInput();');
  assert(g.eval('B._fleeing===true'), 'eleven off is past the start distance but inside the stick: still fleeing');
  g.eval('E.c=B.c+13; Wits.of(B).minos.clear(); var _l4=hasLOS; hasLOS=function(){return false;}; _preyLostSightAt=-1e9; huntPreyInput(); hasLOS=_l4;');
  assert(g.eval('B._fleeing===false'), 'well clear: he stops fleeing');
  assert(/if\(_resc&&_kn&&_kn\.some\(m=>Math\.abs\(m\.r-_resc\[0\]\)\+Math\.abs\(m\.c-_resc\[1\]\)<=WITS\.GOAL_DANGER\)\) _resc=null;/.test(src), 'no rescue with a Minotaur by the cell');
  g.eval('usePlayer(ME);');
});

test('stuck: a bot that pushes at a square for over a second without moving marks it shut and takes another way', () => {
  const g = versus(772);
  g.eval('var B=players[1]; ' + PLACE + '(B,6)');
  g.eval('usePlayer(B); B.wits=null; _preyThreatened=false; _preyExploreGoal=[B.r,B.c+5]; _preyExploreAt=performance.now()+1e6; _preyPath=[[B.r,B.c],[B.r,B.c+1],[B.r,B.c+2]]; _preyPathIdx=0; var _v=huntPreyInput();');
  assert(g.eval('_v.x>0.9'), 'he heads for the next square');
  for (let i = 0; i < 90; i++) { g.clock.advance(16); g.eval('_preyExploreAt=performance.now()+1e6; if(!_preyPath.length){ } else _v=huntPreyInput();'); } // he never moves: something bars the way
  assert(g.eval('!!Wits.of(B).blocked&&Wits.of(B).blocked.has(B.r*COLS+B.c+1)'), 'the square is marked shut');
  assert(g.eval('_preyPath.length===0&&_preyExploreGoal===null'), 'and the route is dropped');
  g.eval('usePlayer(ME);');
});

test('priorities: a rescue once begun is kept for a while, so he never shakes between the cell and his exploring', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'labyrinth.html'), 'utf8');
  assert(/if\(_resc\) P\._rescHold=\{q:_resc\[3\],until:now\+4000\};/.test(src), 'the hold is set');
  const g = versus(771);
  g.eval('var B=players[1], Q=players[2]; usePlayer(B); B.wits=null; Q.captive=true; Q.capT=0; Q.cell={r:B.r,c:B.c}; (function(){ for(let r=2;r<ROWS-2;r++) for(let c=2;c<COLS-2;c++){ if(pwk(r,c)&&Math.abs(r-B.r)+Math.abs(c-B.c)===12){ const p=astar(B.r,B.c,r,c,null,false,1); if(p&&p.length>3){ Q.cell={r:r,c:c}; return; } } } })(); Q.r=Q.cell.r; Q.c=Q.cell.c;');
  g.eval('Wits.of(B).cells=new Map([[Q,{r:Q.cell.r,c:Q.cell.c,exact:true}]]); huntPreyInput(); var _a=_preyThreatened;');
  assertEq(g.eval('_a'), 'r', 'he sets off for the cell');
  g.eval('var _vr=vsRescueGoal; vsRescueGoal=function(){ return null; }; huntPreyInput(); var _b=_preyThreatened; vsRescueGoal=_vr; usePlayer(ME);');
  assertEq(g.eval('_b'), 'r', 'a frame where a teammate seems nearer does not turn him round');
});
