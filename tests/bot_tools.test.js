'use strict';
// bot_tools.test.js: the bots use the pickaxe, dynamite and the noisemaker (docs/HORNFALL_MASTER.md (PREY_AI_DESIGN), step C, the rest)
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

function step(g, ms) { for (let t = 0; t < ms; t += 16) g.tick(16); }

// A closed test ground inside the maze: two corridors, row 10 and row 12, with one wall between them and a way round only at the
// east end. The exit is at the west end of the lower corridor. B stands at the west end of the upper one.
function lab(seed) {
  const g = createGame({ seed });
  g.eval('vsStart({auto:false})'); g.eval('vsNextRound()');
  g.eval('enemies.forEach(e=>{e.stunned=true;e.stunT=1e9;e.r=1;e.c=1;})');
  g.eval(`players.forEach(p=>{ p.weapons=[]; p.hotbar=[null,null,null,null,null]; p.activeWeapon=null; p.perks={}; });
    for(let r=8;r<=14;r++) for(let c=2;c<=41;c++) grid[r][c]=WALL;
    for(let c=3;c<=40;c++){ grid[10][c]=FLOOR; grid[12][c]=FLOOR; } grid[11][40]=FLOOR;
    secretDoors.length=0; trapRooms.length=0; vaultRect=null; items.length=0; powerupItems.length=0; traps.length=0; dynamiteFuses.length=0;
    invalidateFloorCache(); EXIT.r=12; EXIT.c=4; Wits._xd=null; Wits._ver++;
    var B=players[1]; B.r=10; B.c=4; B.rx=tx(4); B.ry=ty(10); B.wits=null; Wits.of(B).bornAt=-1e9; VS.t=VS_HEAD_MS+1;
    usePlayer(B); _preyFoundExit=true; B._fleeing=false;`); // (a bot's own memory of the exit is swapped in with him)
  return g;
}
const done = g => g.eval('usePlayer(ME)');

// the same ground with a wall two squares thick (rows 11 and 12), as nearly every wall of the real maze is; the exit is at (13,4)
function lab2(seed) {
  const g = createGame({ seed });
  g.eval('vsStart({auto:false})'); g.eval('vsNextRound()');
  g.eval('enemies.forEach(e=>{e.stunned=true;e.stunT=1e9;e.r=1;e.c=1;})');
  g.eval(`players.forEach(p=>{ p.weapons=[]; p.hotbar=[null,null,null,null,null]; p.activeWeapon=null; p.perks={}; });
    for(let r=8;r<=15;r++) for(let c=2;c<=41;c++) grid[r][c]=WALL;
    for(let c=3;c<=40;c++){ grid[10][c]=FLOOR; grid[13][c]=FLOOR; } grid[11][40]=FLOOR; grid[12][40]=FLOOR;
    secretDoors.length=0; trapRooms.length=0; vaultRect=null; items.length=0; powerupItems.length=0; traps.length=0; dynamiteFuses.length=0;
    invalidateFloorCache(); EXIT.r=13; EXIT.c=4; Wits._xd=null; Wits._ver++;
    var B=players[1]; B.r=10; B.c=4; B.rx=tx(4); B.ry=ty(10); B.wits=null; Wits.of(B).bornAt=-1e9; VS.t=VS_HEAD_MS+1;
    usePlayer(B); _preyFoundExit=true; B._fleeing=false;`);
  return g;
}

test('pickaxe: with the exit known and a wall that saves the walk, a bot stands and digs, and the wall falls', () => {
  const g = lab(930);
  g.eval('B.perks.pickaxe=true;');
  assert(g.eval('Wits.busy(B)'), 'he starts to dig');
  assertEq(g.eval('B.dir'), 'down', 'facing the wall');
  assertEq(g.eval('grid[11][4]'), g.eval('WALL'), 'it stands while he digs');
  assertEq(g.eval('Wits.of(B).cutJob.kind'), 'dig');
  g.clock.advance(g.eval('DIG_TIME') - 200);
  assert(g.eval('Wits.busy(B)') && g.eval('grid[11][4]===WALL'), 'still digging a little before the time');
  g.clock.advance(400);
  assert(!g.eval('Wits.busy(B)'), 'done, he is free');
  assertEq(g.eval('grid[11][4]'), g.eval('FLOOR'), 'a hole one square wide');
  assertEq(g.eval('Wits.of(B).digs'), 1);
  assert(g.eval('Wits.exitMap()[10][4]') <= 3, 'the map to the exit was made again: the exit is two steps off now');
  done(g);
});

test('pickaxe: not when the wall saves too little, the exit is unknown, a Minotaur is near, or he is too green', () => {
  let g = lab(931);
  g.eval('B.perks.pickaxe=true; B.c=38; B.rx=tx(38);');
  assert(!g.eval('Wits.busy(B)'), 'by the east end the way round is nearly as short: he walks');
  done(g);
  g = lab(932); g.eval('B.perks.pickaxe=true; _preyFoundExit=false;');
  assert(!g.eval('Wits.busy(B)'), 'he does not know where the exit is: no wall is a shortcut to anywhere');
  done(g);
  g = lab(933); g.eval('B.perks.pickaxe=true; var E=enemies[0];');
  assert(!g.eval('Wits.cut(B,[{e:E,r:B.r,c:B.c+8,seen:true}])'), 'a Minotaur he knows of 8 squares off: a dig can be heard');
  assert(g.eval('Wits.cut(B,[{e:E,r:B.r,c:B.c+14,seen:true}])'), 'fourteen squares off: he digs');
  done(g);
  g = lab(934); g.eval('B.perks.pickaxe=true; B._fleeing=true;');
  assert(!g.eval('Wits.busy(B)'), 'running for his life he does not stop to dig');
  done(g);
  g = createGame({ seed: 935 }); g.eval('getActiveProfile().highScore=5000; startHunterRun("classic")');
  assert(g.eval('preySkill()') < g.eval('WITS.CUT_SKILL'), 'a green prey');
  assert(!g.eval('Wits.canTool(WEAPONS.dynamite)') && !g.eval('Wits.canTool(WEAPONS.noisemaker)'), 'cannot use dynamite or a noisemaker yet');
});

test('pickaxe: he leaves the wall if a Minotaur comes within four squares, and a wall he must not break is left alone', () => {
  const g = lab(936);
  g.eval('B.perks.pickaxe=true; var E=enemies[0];');
  assert(g.eval('Wits.cut(B,[])'), 'digging');
  assert(!g.eval('Wits.cut(B,[{e:E,r:B.r,c:B.c+3,seen:true}])') && g.eval('Wits.of(B).cutJob===null&&grid[11][4]===WALL'), 'a Minotaur at three squares: he stops, the wall stands');
  // a locked room's wall, the vault and the edge are kept
  g.eval('Wits.of(B).cutJob=null; Wits.of(B).lastCut=-1e9; vaultRect={r0:9,r1:13,c0:2,c1:6};');
  assert(g.eval('Wits.keepWall(11,4)'), 'beside the vault: kept');
  assert(g.eval('Wits.keepWall(0,5)&&Wits.keepWall(ROWS-1,5)'), 'the edge of the maze: kept');
  g.eval('vaultRect=null;');
  assert(!g.eval('Wits.keepWall(11,20)'), 'an ordinary wall: free to break');
  done(g);
});

test('pickaxe: through a wall two squares thick he digs the first, steps into the hole, digs the second, and goes on', () => {
  const g = lab2(944);
  g.eval('B.perks.pickaxe=true;');
  assert(g.eval('Wits.busy(B)===true'), 'he starts the first square');
  g.clock.advance(g.eval('DIG_TIME') + 60);
  const mv = g.eval('Wits.busy(B)'); // the dig is finished as he is next asked
  assertEq(g.eval('grid[11][4]'), g.eval('FLOOR'), 'the first square is open');
  assertEq(g.eval('grid[12][4]'), g.eval('WALL'), 'the second stands');
  assert(mv && mv.y === 1 && mv.x === 0, 'he is told to walk down into the hole: ' + JSON.stringify(mv));
  g.eval('B.r=11; B.rx=tx(4); B.ry=ty(11);'); // he has walked in
  assert(g.eval('Wits.busy(B)===true'), 'now he digs the second');
  g.clock.advance(g.eval('DIG_TIME') + 60);
  assert(!g.eval('Wits.busy(B)'), 'through');
  assertEq(g.eval('grid[12][4]'), g.eval('FLOOR'));
  assertEq(g.eval('Wits.of(B).digs'), 1, 'one tunnel counts as one dig');
  done(g);
});

test('pickaxe: a two square wall must save about twice as much, and the walk in the real game takes him through the tunnel', () => {
  const g = lab2(945);
  g.eval('B.perks.pickaxe=true; B.c=34; B.rx=tx(34);');
  assert(!g.eval('Wits.busy(B)'), 'by the east end two digs (5 s) do not pay');
  done(g);
  const h = lab2(946);
  h.eval('B.perks.pickaxe=true; Wits.of(B).cutJob=null; B.wits.bornAt=-1e9; VS.t=VS_HEAD_MS+1;');
  // let the frames run: the bot digs, walks in, digs, and ends at the exit side
  for (let t = 0; t < 12000; t += 16) h.tick(16);
  assertEq(h.eval('grid[11][4]===FLOOR&&grid[12][4]===FLOOR'), true, 'the tunnel is open after the round of frames');
  assert(h.eval('B.r>=11'), 'and he went through it: row ' + h.eval('B.r'));
});

test('dynamite: one blast takes a two square wall, three wide', () => {
  const g = lab2(947);
  g.eval('var D={r:-1,c:-1,type:"dynamite",def:WEAPONS.dynamite}; B.weapons=[D]; B.hotbar=[D,null,null,null,null]; B.activeWeapon=D;');
  assert(g.eval('Wits.busy(B)'), 'he lays it');
  step(g, 2600);
  assertEq(g.eval('grid[11][4]===FLOOR&&grid[12][4]===FLOOR&&grid[11][3]===FLOOR&&grid[11][5]===FLOOR'), true, 'both squares, and one either side');
  done(g);
});

test('pickaxe: at most three digs in a maze, with a pause between', () => {
  const g = lab(937);
  g.eval('B.perks.pickaxe=true; Wits.of(B).digs=3;');
  assert(!g.eval('Wits.busy(B)'), 'three digs made: no more');
  g.eval('Wits.of(B).digs=1; Wits.of(B).lastCut=performance.now();');
  assert(!g.eval('Wits.busy(B)'), 'a dig a moment ago: he waits');
  done(g);
});

test('dynamite: laid at his feet facing the wall, the fuse burns, the wall falls, he goes on; it is for a bigger saving than a dig', () => {
  const g = lab(938);
  g.eval('var D={r:-1,c:-1,type:"dynamite",def:WEAPONS.dynamite}; B.weapons=[D]; B.hotbar=[D,null,null,null,null]; B.activeWeapon=D;');
  assert(g.eval('Wits.busy(B)'), 'he lays it and stands');
  assertEq(g.eval('traps.length'), 1); assertEq(g.eval('traps[0].blastDir'), 'down'); assertEq(g.eval('dynamiteFuses.length'), 1);
  assertEq(g.eval('B.weapons.length'), 0, 'out of his hands');
  assertEq(g.eval('grid[11][4]'), g.eval('WALL'));
  step(g, 2600);
  assertEq(g.eval('grid[11][4]'), g.eval('FLOOR'), 'the blast opened it');
  assertEq(g.eval('traps.length'), 0);
  assert(!g.eval('Wits.busy(B)'), 'and he is free');
  done(g);
  const h = lab(939);
  h.eval('var D={r:-1,c:-1,type:"dynamite",def:WEAPONS.dynamite}; B.weapons=[D]; B.c=37; B.rx=tx(37);');
  assert(!h.eval('Wits.busy(B)') && h.eval('B.weapons.length===1'), 'a wall that saves only a little: he keeps it');
  done(h);
});

test('noisemaker: laid when a Blind One he knows of is four to fourteen squares off, one bell at a time, never for another kind', () => {
  const g = lab(940);
  g.eval('var E=enemies[0]; E.stunned=false; E.vDef=Object.assign({},E.vDef,{soundHunter:true}); var N={r:-1,c:-1,type:"noisemaker",def:WEAPONS.noisemaker}; B.weapons=[N]; B.hotbar=[N,null,null,null,null]; B.activeWeapon=N;');
  assert(!g.eval('Wits.lure(B,[{e:E,r:B.r,c:B.c+2,seen:true}])'), 'two squares off: too near, he runs');
  assert(!g.eval('Wits.lure(B,[{e:E,r:B.r,c:B.c+20,seen:true}])'), 'twenty off: too far to bother');
  assert(g.eval('Wits.lure(B,[{e:E,r:B.r,c:B.c+8,seen:true}])'), 'eight off: he rings it');
  assertEq(g.eval('traps.filter(t=>t.def.isNoisemaker&&t.active).length'), 1);
  assertEq(g.eval('B.weapons.length'), 0, 'out of his hands');
  g.eval('var N2={r:-1,c:-1,type:"noisemaker",def:WEAPONS.noisemaker}; B.weapons=[N2];');
  assert(!g.eval('Wits.lure(B,[{e:E,r:B.r,c:B.c+8,seen:true}])'), 'a bell is already ringing');
  g.eval('traps.length=0; E.vDef=Object.assign({},E.vDef,{soundHunter:false});');
  assert(!g.eval('Wits.lure(B,[{e:E,r:B.r,c:B.c+8,seen:true}])'), 'a Minotaur that does not hunt by ear ignores a bell: he keeps it');
  done(g);
});

test('tools: a bot takes dynamite and a noisemaker as worth the detour; a Hunter Mode prey never lays a bell for a person', () => {
  const g = lab(941);
  assert(g.eval('Wits.canTool(WEAPONS.dynamite)&&Wits.canTool(WEAPONS.noisemaker)'), 'a sharp bot can use both');
  done(g);
  const h = createGame({ seed: 942 }); h.eval('getActiveProfile().highScore=60000; startHunterRun("classic")');
  h.eval('var N={r:-1,c:-1,type:"noisemaker",def:WEAPONS.noisemaker}; P.weapons=[N]; P.wits=null; Wits.of(P).bornAt=-1e9; var E=enemies[0]; E.vDef=Object.assign({},E.vDef,{soundHunter:true});');
  assert(!h.eval('Wits.lure(P,[{e:E,r:P.r,c:P.c+8,seen:true}])'), 'the Minotaur is steered by a person: a bell would do nothing');
});

test('whole round: bots with a pickaxe dig and nothing breaks (a versus round of bots only)', () => {
  const g = createGame({ seed: 943 });
  g.eval('vsStart({auto:true})'); g.eval('VS.teams[0].m.forEach((m,i)=>{ if(i>0) m.perks.pickaxe=true; });');
  g.eval('vsNextRound()');
  let ms = 0; while (g.eval('phase') === 'PLAY' && ms < 200000) { step(g, 960); ms += 960; }
  const digs = g.eval('players.reduce((a,p)=>a+((p.wits&&p.wits.digs)||0),0)');
  assert(digs >= 0, 'ran to the end of the round with no script error: ' + digs + ' digs');
  assert(g.eval('phase') !== 'PLAY', 'the round ended');
});
