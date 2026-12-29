'use strict';
// The Slayer is carried as the crossbow with a red glow at the hands; the stun bows glow blue (29 Dec 2026).
// Before, the Slayer had no sheet and a crossed swords emoji was drawn beside the adventurer.
const { createGame, makeStorage } = require('./env');
const { test, assert, assertEq } = require('./t');
function run(seed) { const g = createGame({ seed, storage: makeStorage() }); g.eval(`initGame(); phase='PLAY'; enemies.length=0; 0`); return g; }
const hold = (g, t) => g.eval(`(()=>{ const w={r:-1,c:-1,type:'${t}',def:WEAPONS['${t}']}; P.weapons=[w]; P.hotbar=[w,null,null,null,null]; P.activeWeapon=w; })(); 0`);
const REC = `(()=>{ const log=[]; const g={addColorStop(o,c){ log.push(c); }}; return {log,save(){},restore(){},beginPath(){},arc(x,y,r){ log.push('arc:'+Math.round(x)+','+Math.round(y)+','+Math.round(r)); },fill(){ log.push('fill:'+this.globalCompositeOperation); },createRadialGradient(){ return g; }}; })()`;

test('glow: the Slayer wears the crossbow sheets, every other weapon its own', () => {
  const g = run(91);
  assertEq(g.eval(`wpnSheet('slayer')`), 'xbow');
  assertEq(g.eval(`['knife','club','torch','bow','xbow','stunbow','stunxbow','mine'].map(wpnSheet).join()`), 'knife,club,torch,bow,xbow,stunbow,stunxbow,mine');
  hold(g, 'slayer');
  g.eval(`PLAYER_WEAPON_SPRITES.xbow.loaded=true; PLAYER_WEAPON_SPRITES.xbow.img={}; SPRITE.player.loaded=true; SPRITE.player.img={}; 0`);
  assertEq(g.eval(`getPlayerSprite()===PLAYER_WEAPON_SPRITES.xbow`), true, 'the old sheets too');
  assert(!g.eval(`'slayer' in PLAYER_WEAPON_SPRITES`), 'there is still no sheet of its own to load');
});

test('glow: red for the Slayer, blue for both stun bows, nothing for the rest', () => {
  const g = run(92);
  assertEq(g.eval(`Object.keys(HELD_GLOW).sort().join()`), 'slayer,stunbow,stunxbow');
  const [r, b1, b2] = g.eval(`[HELD_GLOW.slayer,HELD_GLOW.stunbow,HELD_GLOW.stunxbow].map(c=>c.join('.'))`);
  assert(/^2\d\d\.\d\d\.\d\d$/.test(r), 'red: ' + r); assertEq(b1, b2); const bl = b1.split('.').map(Number); assert(bl[2] > 200 && bl[0] < 130, 'blue: ' + b1);
  for (const [t, want] of [['slayer', 'slayer'], ['stunbow', 'stunbow'], ['stunxbow', 'stunxbow'], ['xbow', null], ['bow', null], ['knife', null]]) { hold(g, t); assertEq(g.eval('heldGlowType()'), want, t); }
  g.eval(`P.activeWeapon=null; 0`); assertEq(g.eval('heldGlowType()'), null, 'empty hands');
});

test('glow: it is drawn at his hands, on the side he faces, as light added to the picture', () => {
  const g = run(93);
  const draw = (dir, type) => g.eval(`(()=>{ const c=${REC}; drawHeldGlow(c,1000,1000,T*1.2,'${dir}','${type}'); return c.log; })()`);
  const a = draw('right', 'slayer');
  assert(a.some(x => /^rgba\(232,60,56,0\.\d+\)$/.test(x)), 'red in the middle: ' + a.join(' ')); assert(a.includes('rgba(232,60,56,0)'), 'fading to nothing');
  assert(a.includes('fill:lighter'));
  const at = l => l.find(x => x.startsWith('arc:')).slice(4).split(',').map(Number);
  assert(at(a)[0] > 1000, 'to his right when he faces right'); assert(at(draw('left', 'slayer'))[0] < 1000, 'to his left when he faces left');
  const rad = at(a)[2], T = g.eval('T'); assert(rad > T * 0.3 && rad < T * 0.45, 'about a third of a tile: ' + rad);
  assert(draw('down', 'stunbow').some(x => /^rgba\(90,170,255,/.test(x)), 'blue for the stun bow');
  assertEq(draw('right', 'bow').length, 0, 'nothing for a plain bow');
  assertEq(g.eval(`(drawHeldGlow(null,0,0,10,'right','slayer'),1)`), 1, 'no canvas: no error');
});

test('glow: a frame with each of the three in hand draws without a fault', () => {
  const g = run(94);
  for (const t of ['slayer', 'stunbow', 'stunxbow']) { hold(g, t); for (const d of ['right', 'left', 'up', 'down']) { g.eval(`P.dir='${d}'; drawAll(); 0`); } }
  assert(true);
});
