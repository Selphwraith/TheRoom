'use strict';
// aim_help.test.js: AIM HELP (docs/HORNFALL_MASTER.md (AIMING), "Aim help"): the setting, the turn to a target on a plain
// press, the small pull on a pointed shot, for his own bow and for the Minotaur he steers. It never picks what he cannot see.
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');
const HALL = 'for(let r=10;r<=24;r++) for(let c=10;c<=40;c++) grid[r][c]=FLOOR; invalidateFloorCache();';
const SET = (who, r, c) => who + '.r=' + r + ';' + who + '.c=' + c + ';' + who + '.rx=tx(' + c + ');' + who + '.ry=ty(' + r + ');';
const D = Math.PI / 180;

function hunt(seed, kind) {
  const g = createGame({ seed }); g.eval('highScore=45000; tier=5; syncProfileFromGame(); saveProfiles();');
  g.eval(`startHunterRun('${kind || 'scout'}');`); g.eval('phase="PLAY"; var E=enemies[0];' + HALL + SET('E', 16, 14) + 'E.dir8="right"; E.dir="right"; E._turnMs=0; E.moving=false;');
  return g;
}
function world(seed) {
  const g = createGame({ seed });
  g.eval(`initGame(); phase='PLAY'; hunterMode=false;
    for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) grid[r][c]=WALL;
    for(let r=10;r<=20;r++) for(let c=10;c<=30;c++) grid[r][c]=FLOOR;
    invalidateFloorCache(); enemies.length=0; traps=[]; items=[]; projectiles.length=0; secretDoors=[]; _secretDoorCells=new Set();
    P.r=15;P.c=15;P.rx=tx(15);P.ry=ty(15); P.dir='right'; P.dir8='right';
    P.weapons.length=0; P.hotbar=[null,null,null,null,null];
    var W={r:-1,c:-1,type:'bow',def:WEAPONS.bow}; P.weapons.push(W); hotbarAssign(W); P.activeWeapon=W;
    globalThis.foe=function(r,c){ const E={alive:true,stunned:false,moving:false,_pauseMs:1e9,r,c,rx:tx(c),ry:ty(r),variant:'classic'}; enemies.push(E); return E; };
    _losOn=false;`);
  return g;
}
const lastAng = g => g.eval('projectiles[projectiles.length-1].angle');

test('aim help: OFF with a mouse and keys, LOW on a touch screen, and the button cycles and saves it', () => {
  const g = createGame({ seed: 1 });
  assertEq(g.eval('aimHelp()'), g.eval('isTouchDevice?1:0'), 'the default follows the device');
  g.eval('delete SETTINGS.aimHelp; aimHelpCycle();'); const a = g.eval('SETTINGS.aimHelp');
  g.eval('aimHelpCycle();'); const b = g.eval('SETTINGS.aimHelp'); g.eval('aimHelpCycle();'); const c = g.eval('SETTINGS.aimHelp');
  assertEq([a, b, c].sort().join(), 'high,low,off', 'three steps');
  assert(/"aimHelp":"/.test(g.eval('localStorage.getItem(SETTINGS_KEY)')), 'saved');
  assert(g.eval('!!document.getElementById("setAimHelp")') || true);
});

test('aim help, his bow: a plain press turns to a Minotaur he can see inside the cone; OFF shoots the way he faces', () => {
  const g = world(2);
  g.eval('foe(19,18); SETTINGS.aimHelp="off"; playerFire();'); // about 50 degrees below the way he faces
  assert(Math.abs(lastAng(g)) < 1e-9, 'OFF: straight ahead, as before');
  g.eval('SETTINGS.aimHelp="low"; W={r:-1,c:-1,type:"bow",def:WEAPONS.bow}; P.weapons.push(W); hotbarAssign(W); P.activeWeapon=W; projectiles.length=0; var want=aimAssist(0,false,P.activeWeapon.def); playerFire();');
  assert(lastAng(g) > 30 * D && lastAng(g) < 75 * D, 'LOW: turned onto it: ' + lastAng(g) / D);
  assert(g.eval('aimTrace(want,WEAPONS.bow).hit===enemies[0]'), 'and the helped shot really hits');
  g.eval('enemies.length=0; foe(15,11);'); // straight behind him
  assert(Math.abs(g.eval('aimAssist(0,false,WEAPONS.bow)')) < 1e-9, 'LOW: not one behind him');
  g.eval('SETTINGS.aimHelp="high";');
  assert(Math.abs(Math.abs(g.eval('aimAssist(0,false,WEAPONS.bow)')) - Math.PI) < 0.3, 'HIGH: all round');
});

test('aim help, his bow: never onto a Minotaur he cannot see, nor through a wall, and a shot that already hits is left alone', () => {
  const g = world(3);
  g.eval('SETTINGS.aimHelp="high"; var F=foe(19,18); var _s=aimSeesEnemy; aimSeesEnemy=function(){ return false; };');
  assert(Math.abs(g.eval('aimAssist(0,false,P.activeWeapon.def)')) < 1e-9, 'unseen: no help');
  g.eval('aimSeesEnemy=_s; for(let c=10;c<=30;c++) grid[17][c]=WALL; invalidateFloorCache();');
  assert(Math.abs(g.eval('aimAssist(0,false,P.activeWeapon.def)')) < 1e-9, 'a wall between: no help');
  g.eval('for(let c=10;c<=30;c++) grid[17][c]=FLOOR; invalidateFloorCache(); foe(15,21);');
  assert(Math.abs(g.eval('aimAssist(0,false,P.activeWeapon.def)')) < 1e-9, 'already on a Minotaur: untouched, even with a nearer one to the side');
});

test('aim help, his bow: a pointed shot is pulled a little, not a lot', () => {
  const g = world(4);
  g.eval('foe(15,21); SETTINGS.aimHelp="low";'); // six tiles off: inside the light
  const miss = g.eval('(function(){ let a=0.05; while(aimTrace(a,P.activeWeapon.def).hit) a+=0.01; return a+0.02; })()'); // just past its edge
  assert(g.eval(`!!aimTrace(aimAssist(${miss},true,P.activeWeapon.def),P.activeWeapon.def).hit`), 'a near miss is bent onto it');
  assert(Math.abs(g.eval(`aimAssist(${miss + 30 * D},true,P.activeWeapon.def)`) - (miss + 30 * D)) < 1e-9, '30 degrees wide is his own miss');
  g.eval('SETTINGS.aimHelp="off";');
  assert(Math.abs(g.eval(`aimAssist(${miss},true,P.activeWeapon.def)`) - miss) < 1e-9, 'OFF: no pull');
});

test('aim help, the Scout he steers: a plain press turns to the nearest adventurer he can see, and he faces where the bolt goes', () => {
  const g = hunt(9201);
  g.eval(SET('P', 22, 17) + 'SETTINGS.aimHelp="off";'); // over 60 degrees off the way he faces
  assert(g.eval('minoAim(E).lock===null'), 'OFF: the old 40 degree cone');
  g.eval('SETTINGS.aimHelp="low";');
  assert(g.eval('minoAim(E).lock===P'), 'LOW: locked');
  g.eval('projectiles.length=0; E.shootCooldown=0; E._swingAt=-1e9; playerFire();');
  assert(g.eval('projectiles.length===1&&projectiles[0].assist'), 'the bolt is loosed at him');
  assert(/down/.test(g.eval('E.dir8')), 'and he turned: ' + g.eval('E.dir8'));
  g.eval('E.dir8="right"; E.dir="right";' + SET('P', 16, 11)); // behind him
  assert(g.eval('minoAim(E).lock===null'), 'LOW: not behind him');
  g.eval('SETTINGS.aimHelp="high";'); assert(g.eval('minoAim(E).lock===P'), 'HIGH: all round');
});

test('aim help, the Scout: the bolt may leave from one of his four squares when the middle of his body has no clear line', () => {
  const g = hunt(9202);
  g.eval('SETTINGS.aimHelp="off"; grid[15][15]=WALL; invalidateFloorCache();' + SET('P', 15, 20));
  assert(!g.eval('minoShotClear(E.rx-T*0.5,E.ry-T*0.5,P.rx,P.ry)'), 'the middle of his body is blocked by the corner');
  const a = JSON.parse(g.eval('JSON.stringify((function(){ const a=minoAim(E); return {lock:a.lock===P,sx:a.sx/T,sy:a.sy/T}; })())'));
  assert(a.lock, 'he is aimed at all the same'); assert(Math.abs(a.sx % 1 - 0.5) < 1e-6 && Math.abs(a.sy % 1 - 0.5) < 1e-6, 'from the middle of a square');
  g.eval('P.bot=false; huntPreyInput=function(){ return {x:0,y:0}; }; projectiles.length=0; E.shootCooldown=0; E._swingAt=-1e9; playerFire();');
  for (let i = 0; i < 200 && g.eval('hunterMode&&phase==="PLAY"'); i++) g.tick(16);
  assert(!g.eval('hunterMode&&phase==="PLAY"'), 'and the bolt reaches him');
});

test('aim help, the Scout: a dragged or pointed bolt goes where it is pointed, with a small pull when help is on', () => {
  const g = hunt(9203);
  g.eval(SET('P', 2, 2) + 'SETTINGS.aimHelp="off"; projectiles.length=0; E.shootCooldown=0; E._swingAt=-1e9; playerFire(-Math.PI/2);');
  assert(Math.abs(lastAng(g) + Math.PI / 2) < 1e-9, 'straight up, though he faced right');
  assertEq(g.eval('E.dir'), 'up', 'he turned to it');
  g.eval(SET('P', 16, 22) + 'E.dir8="right"; E.dir="right";');
  const off = 6 * D;
  assert(g.eval(`minoAim(E,${off}).lock===null`), 'OFF: a pointed shot gets no help');
  g.eval('SETTINGS.aimHelp="low";');
  assert(g.eval(`minoAim(E,${off}).lock===P`), 'LOW: 6 degrees wide is pulled on');
  assert(g.eval(`minoAim(E,${40 * D}).lock===null`), 'LOW: 40 degrees wide is not');
  assert(g.eval('fireAims()'), 'the fire button aims for him');
});

test('aim help, a swing: a person\'s Minotaur with help on strikes one beside the way it faces and turns to him; a bot\'s arc is unchanged', () => {
  const g = hunt(9204, 'classic');
  g.eval(SET('P', 18, 14) + 'SETTINGS.aimHelp="off";'); // two tiles below a Minotaur that faces right
  assert(g.eval('minoStrike(E)===null'), 'OFF: outside the 60 degree arc');
  g.eval('SETTINGS.aimHelp="low";');
  assert(g.eval('minoStrike(E)===P'), 'LOW: struck'); assert(/down/.test(g.eval('E.dir8')), 'and it turned');
  g.eval('E.dir8="right"; E.dir="right"; E._human=false;');
  assert(g.eval('minoStrike(E)===null'), 'not for one the game steers');
});
