// Tips in real runs and the VERSUS tab of How To Play (slice T2, 28 Dec 2026).
const { test } = require('./t');
const assert = require('assert');
const { createGame, makeStorage } = require('./env');
const fs = require('fs'), path = require('path');
const HTML = fs.readFileSync(path.join(__dirname, '..', 'labyrinth.html'), 'utf8');

function run(seed, storage) {
  const g = createGame({ seed: seed || 5, storage: storage || makeStorage() });
  g.eval(`initGame(); phase='PLAY'; _tipAt=-1e9; 0`);
  return g;
}
const bar = g => g.eval(`(()=>{ const b=document.getElementById('tipBar'); return {on:tipShowing(), text:document.getElementById('tipText').textContent, disp:b.style.display}; })()`);
const ticks = (g, n) => { for (let i = 0; i < n; i++) { g.eval('try{ losUpdate(); }catch(e){} 0'); g.tick(16); } }; // the page draws (and so looks) every frame
const later = g => g.eval(`_tipAt-=TIP_GAP_MS+1; 0`);

test('a tip shows once a device, with its line, and is remembered', () => {
  const st = makeStorage(); const g = run(5, st);
  assert.strictEqual(g.eval(`tipShow('breath')`), true);
  let b = bar(g); assert.ok(b.on); assert.ok(/OUT OF BREATH/.test(b.text));
  assert.strictEqual(g.eval(`tipSeen('breath')`), true);
  later(g);
  assert.strictEqual(g.eval(`tipShow('breath')`), false, 'never twice');
  assert.strictEqual(JSON.parse(st.getItem('labyrinth_tutorials')).tips.breath, 1, 'kept on the device');
  const g2 = run(6, st); assert.strictEqual(g2.eval(`tipShow('breath')`), false, 'another start of the game remembers');
  assert.strictEqual(g2.eval(`tipShow('nothing_of_the_kind')`), false);
});

test('never two tips within 20 seconds, and the one that waited is not lost', () => {
  const g = run(5);
  assert.strictEqual(g.eval(`tipShow('breath')`), true);
  assert.strictEqual(g.eval(`tipShow('sealed')`), false, 'too soon');
  assert.strictEqual(g.eval(`tipSeen('sealed')`), false, 'so it is not marked');
  later(g);
  assert.strictEqual(g.eval(`tipShow('sealed')`), true);
  assert.strictEqual(g.eval(`TIP_GAP_MS`), 20000);
});

test('no tips with tutorials off, in a lesson, the Daily, Hunter Mode, versus or online', () => {
  const g = run(5);
  for (const [on, off] of [[`tutorialsSet(false)`, `tutorialsSet(true)`], [`tutorialMode=true`, `tutorialMode=false`], [`dailyMode=true`, `dailyMode=false`],
    [`hunterMode=true`, `hunterMode=false`], [`vsMode=true`, `vsMode=false`], [`Net.role='host'`, `Net.role=null`], [`Net.role='client'`, `Net.role=null`]]) {
    g.eval(on + ';0');
    assert.strictEqual(g.eval(`tipsAllowed()`), false, on);
    assert.strictEqual(g.eval(`tipShow('breath')`), false, on);
    g.eval(off + ';0');
  }
  assert.strictEqual(g.eval(`tipsAllowed()`), true);
  assert.strictEqual(g.eval(`tipSeen('breath')`), false, 'nothing was used up meanwhile');
});

test('OFF beside a tip turns tutorials off, and START THE TUTORIALS OVER brings the tips back', () => {
  const g = run(5);
  g.eval(`tipShow('breath')`);
  assert.ok(g.eval(`!!document.getElementById('tipOff')`));
  g.eval(`tipOffTap(); 0`);
  assert.strictEqual(g.eval(`tutorialsOn()`), false);
  assert.strictEqual(g.eval(`SETTINGS.tutorials`), false);
  later(g);
  assert.strictEqual(g.eval(`tipShow('sealed')`), false);
  g.eval(`tutorialsStartOver(); 0`);
  assert.strictEqual(g.eval(`tutorialsOn()`), true);
  assert.strictEqual(g.eval(`tipSeen('breath')`), false, 'seen tips are forgotten');
  assert.strictEqual(g.eval(`tipShow('breath')`), true);
});

test('out of breath in a real run gives the breath tip', () => {
  const g = run(5);
  g.eval(`P._winded=true; P.stam=0; 0`);
  ticks(g, 30);
  assert.ok(/OUT OF BREATH/.test(bar(g).text));
});

test('a sealed exit tips only when it is in sight and near, and not once he has the key', () => {
  const g = run(5);
  g.eval(`exitLocked=true; P.hasExitKey=false; enemies.length=0; traps.length=0; trapRooms.length=0; 0`);
  // far from it: nothing
  g.eval(`(()=>{ const far=(Math.abs(P.r-EXIT.r)+Math.abs(P.c-EXIT.c))>12; if(!far){ EXIT={r:ROWS-3-P.r>12?ROWS-3:2,c:EXIT.c}; } })(); 0`);
  ticks(g, 30);
  assert.strictEqual(g.eval(`tipSeen('sealed')`), false, 'not from across the maze');
  // put the exit two tiles from him on open floor
  g.eval(`(()=>{ for(const [dr,dc] of [[0,1],[0,2],[0,-1],[0,-2],[1,0],[2,0],[-1,0],[-2,0]]){ const r=P.r+dr,c=P.c+dc; if(grid[r]&&grid[r][c]===0&&grid[P.r+Math.sign(dr)][P.c+Math.sign(dc)]===0){ EXIT={r,c}; return; } } throw new Error('no floor beside him'); })(); P.hasExitKey=true; 0`);
  ticks(g, 30);
  assert.strictEqual(g.eval(`tipSeen('sealed')`), false, 'he has the key');
  g.eval(`P.hasExitKey=false; 0`);
  ticks(g, 40);
  assert.ok(/SEALED/.test(bar(g).text), 'tip: ' + bar(g).text);
});

test("a Minotaur's mine in sight tips, a hidden one and his own do not", () => {
  const g = run(7);
  g.eval(`enemies.length=0; traps.length=0; trapRooms.length=0; exitLocked=false; 0`);
  const spot = g.eval(`(()=>{ for(const [dr,dc] of [[0,2],[0,-2],[2,0],[-2,0]]){ const r=P.r+dr,c=P.c+dc; if(grid[r]&&grid[r][c]===0&&grid[P.r+dr/2][P.c+dc/2]===0) return [r,c]; } return null; })()`);
  assert.ok(spot, 'floor two tiles away');
  g.eval(`traps.push({r:${spot[0]},c:${spot[1]},owner:'player',def:WEAPONS.mine,hidden:false}); traps.push({r:${spot[0]},c:${spot[1]},owner:'enemy',def:WEAPONS.mine,hidden:true}); 0`);
  ticks(g, 40);
  assert.strictEqual(g.eval(`tipSeen('mine')`), false);
  g.eval(`traps[1].hidden=false; 0`);
  ticks(g, 40);
  const b = bar(g); assert.ok(/NOT YOURS/.test(b.text) && /DEFUSE/.test(b.text), b.text);
});

test('a trap room door and a shut heavy door each have their tip', () => {
  const g = run(9);
  g.eval(`enemies.length=0; traps.length=0; exitLocked=false; 0`);
  const spot = g.eval(`(()=>{ for(const [dr,dc] of [[0,2],[0,-2],[2,0],[-2,0]]){ const r=P.r+dr,c=P.c+dc; if(grid[r]&&grid[r][c]===0&&grid[P.r+dr/2][P.c+dc/2]===0) return [r,c]; } return null; })()`);
  assert.ok(spot);
  g.eval(`trapRooms.length=0; trapRooms.push({id:'x',kind:'none',job:'x',r0:0,c0:0,r1:0,c1:0,doors:[{side:'w',cells:[[${spot[0]},${spot[1]}]],out:[${spot[0]},${spot[1]}],open:true}],objs:[],st:{},entered:false,cleared:false}); 0`);
  g.eval(`trapRoomsTick=function(){}; 0`);
  ticks(g, 40);
  assert.ok(/TRAP ROOM/.test(bar(g).text), bar(g).text);
  assert.strictEqual(g.eval(`tipSeen('door')`), false);
  later(g);
  g.eval(`trapRooms[0].doors[0].lock='heavy'; trapRooms[0].doors[0].shut=true; 0`);
  ticks(g, 40);
  assert.ok(/HEAVY DOOR/.test(bar(g).text), bar(g).text);
});

test('a new kind of Minotaur: the tip takes the place of the toast, not both', () => {
  const g = run(5);
  g.eval(`(()=>{ const p=getActiveProfile(); p.metVariants={}; })(); 0`);
  g.eval(`var _toasts=[]; var _st=showToast; showToast=function(m,d){ _toasts.push(String(m)); return _st(m,d); }; variantFirstMeet(['classic','scout']); 0`);
  ticks(g, 70);
  const b = bar(g); assert.ok(/THE SCOUT/.test(b.text) && /LINE OF SIGHT/.test(b.text), b.text);
  assert.strictEqual(g.eval(`_toasts.filter(m=>/SCOUT/.test(m)).length`), 0, 'no toast as well');
  // with tips off the old toast still names it
  g.eval(`tutorialsSet(false); variantFirstMeet(['bruiser']); 0`);
  ticks(g, 70);
  assert.strictEqual(g.eval(`_toasts.filter(m=>/BRUISER/.test(m)).length`), 1);
  assert.strictEqual(g.eval(`['scout','bruiser','tactician','blind'].every(k=>typeof TIPS['kind_'+k]==='function'&&VARIANTS[k])`) && true, true);
});

test('every tip is one short line with no dash', () => {
  const g = run(5);
  const all = g.eval(`Object.keys(TIPS).map(k=>TIPS[k]())`);
  assert.strictEqual(all.length, 9);
  for (const t of all) { assert.ok(t.length <= 95, t.length + ': ' + t); assert.ok(!/[\u2013\u2014]/.test(t), t); assert.strictEqual(t, t.toUpperCase()); }
});

test('How To Play has a VERSUS tab, with the phrases of both sides read from the game', () => {
  const g = run(5);
  assert.ok(/<div class="htTab" data-tab="versus">VERSUS<\/div>/.test(HTML));
  assert.ok(/id="htPane-versus"/.test(HTML));
  g.eval(`openHowTo(); 0`);
  const adv = g.eval(`document.getElementById('htSayAdv').textContent`), mino = g.eval(`document.getElementById('htSayMino').textContent`);
  for (const s of ['OVER HERE', 'HELP ME', 'CELL HERE', 'I WILL RESCUE', 'GOOD']) assert.ok(adv.includes(s), s);
  for (const s of ['OVER HERE', 'CUT HIM OFF', 'GUARD THE CELLS', 'GOOD']) assert.ok(mino.includes(s), s);
  assert.ok(!adv.includes('CUT HIM OFF') && !mino.includes('HELP ME'));
  const pane = HTML.slice(HTML.indexOf('id="htPane-versus"'), HTML.indexOf('<!-- SURVIVAL -->'));
  for (const s of ['swap sides every round', '100 points', '3 seconds', 'MUTE', 'GOOD GAME', 'HOST A MATCH', 'JOIN WITH A CODE', 'START THE MATCH', 'READY', 'Discord']) assert.ok(pane.includes(s), s);
  assert.ok(!/[\u2013\u2014]/.test(pane), 'no dashes');
  // the numbers on the page are the game's
  assert.strictEqual(g.eval(`JSON.stringify([VS_PTS.escape,VS_PTS.first,VS_PTS.close,VS_PTS.capture,VS_PTS.rescue,VS_PTS.minoCapture,VS_RESCUE_MS,VS_HEAD_MS,VS_ROUNDS,VS_READY_MS,VS_SAY_MAX,VS_SAY_WINDOW_MS])`), '[100,20,60,15,15,20,3000,10000,4,45000,4,10000]');
});
