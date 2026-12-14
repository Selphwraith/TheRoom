'use strict';
// lazy_assets.test.js: the game downloads what it needs when it needs it
// (docs/HORNFALL_MASTER.md (LAZY_LOADING)), and the phone UI size fits the space it has
// (docs/HORNFALL_MASTER.md (UI_SCALE)).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { createGame, makeStorage } = require('./env');
const { test, assert, assertEq } = require('./t');

const ROOT = path.join(__dirname, '..');
const SHEETS = (() => { const w = {}; new Function('window', 'globalThis', fs.readFileSync(path.join(ROOT, 'sprites/px/sheets.js'), 'utf8'))(w, w); return w.PX_SHEETS; })();

// a game with the real sheet layouts registered, and an Image whose loads we decide
function boot(seed, storage) {
  const g = createGame({ seed, storage });
  g.eval(`(function(L){
    globalThis._srcs=[]; globalThis._loads=function(u){ return true; };
    Image=function(){ this.onload=null; this.onerror=null; };
    Object.defineProperty(Image.prototype,'src',{ set(u){ _srcs.push(u); if(_loads(u)){ if(this.onload) this.onload(); } else if(this.onerror) this.onerror(); }, get(){ return ''; } });
    for(const id of Object.keys(PX._reg)) delete PX._reg[id];
    PX.asked.length=0;
    for(const id of Object.keys(L)) PX.register(id,L[id]);
  })(${JSON.stringify(SHEETS)})`);
  return g;
}

test('lazy: every sheet has a lossless WebP made from the PNG that is in the repo', () => {
  const man = JSON.parse(fs.readFileSync(path.join(ROOT, 'sprites/px/webp.json'), 'utf8'));
  const pngs = fs.readdirSync(path.join(ROOT, 'sprites/px')).filter(f => f.endsWith('.png'));
  assert(pngs.length >= 20, 'the sheets are there');
  for (const f of pngs) {
    const sha = crypto.createHash('sha1').update(fs.readFileSync(path.join(ROOT, 'sprites/px', f))).digest('hex');
    assertEq(man[f], sha, f + ': its WebP is out of date, run python3 scripts/make_webp.py');
    const webp = path.join(ROOT, 'sprites/px', f.replace(/\.png$/, '.webp'));
    assert(fs.existsSync(webp), f + ' has a .webp');
    assert(fs.statSync(webp).size < fs.statSync(path.join(ROOT, 'sprites/px', f)).size * 0.6, f + ': the WebP is much smaller');
  }
});

test('lazy: the title picture is a small JPG and the page asks for it', () => {
  const html = fs.readFileSync(path.join(ROOT, 'labyrinth.html'), 'utf8');
  assert(html.includes('<img src="splash.jpg"'), 'the page shows splash.jpg');
  assert(!html.includes('splash.png'), 'nothing asks for the old 6.8 MB PNG');
  assert(fs.statSync(path.join(ROOT, 'splash.jpg')).size < 600 * 1024, 'under 600 KB');
});

test('lazy: registering the sheets downloads nothing; boot asks for the player and the basic Minotaur only', () => {
  const g = boot(11);
  assertEq(g.eval('_srcs.length'), 0, 'no picture asked for yet');
  g.eval('for(const id of Object.keys(PX._reg)) delete PX._reg[id]; window.PX_SHEETS=' + JSON.stringify(SHEETS) + '; loadSprites();');
  assertEq(g.eval('PX.asked.join(",")'), 'player,minotaur');
  assertEq(g.eval('_srcs.join(",")'), 'sprites/px/player.webp,sprites/px/minotaur.webp', 'the WebP first');
  assert(g.eval('PX.ready("player")&&PX.ready("minotaur")'), 'and they are ready once loaded');
});

test('lazy: a run asks for the Minotaur kinds that are in the maze, not the rest', () => {
  const g = boot(12);
  g.eval(`initGame(); enemies[0].variant='bruiser'; _srcs.length=0; pxWarmRun();`);
  const asked = g.eval('PX.asked.slice()');
  assert(asked.includes('bruiser') && asked.includes('bruiser_charge'), 'the Bruiser and its charge sheet');
  for (const id of ['scout', 'blind', 'tactician', 'tactician_bomb']) assert(!asked.includes(id), id + ' is not downloaded');
  // a weapon lying in the maze brings its sheet; one that is nowhere does not
  g.eval(`items=[{r:1,c:1,type:'noisemaker',def:WEAPONS.noisemaker}]; PX.asked.length=0; for(const id of ['player_noisemaker','player_noisemaker_set','player_stunxbow']){ PX._reg[id].asked=false; PX._reg[id].ok=false; } pxWarmRun();`);
  const a2 = g.eval('PX.asked.slice()');
  assert(a2.includes('player_noisemaker') && a2.includes('player_noisemaker_set'), 'the noisemaker sheets');
  assert(!a2.includes('player_stunxbow'), 'no stun crossbow in the maze, no download');
});

test('lazy: asking twice downloads once, and drawing a kind for the first time asks for it', () => {
  const g = boot(13);
  g.eval(`_loads=function(){ return false; }; _srcs.length=0;`);
  g.eval(`_loads=function(u){ return true; }; PX.want('scout'); PX.want('scout'); PX.ready('scout');`);
  assertEq(g.eval('_srcs.filter(u=>u.indexOf("scout")>=0).length'), 1, 'one request');
  g.eval(`initGame(); enemies[0].variant='blind'; _srcs.length=0;`);
  assert(g.eval('pxEnemyId(enemies[0])') === 'blind', 'asked for and ready the moment something draws it');
  assertEq(g.eval('_srcs[0]'), 'sprites/px/blind.webp');
});

test('lazy: a missing WebP falls back to the PNG; a missing sheet falls back to the old sheet', () => {
  const g = boot(14);
  g.eval(`_loads=function(u){ return /\\.png$/.test(u); }; _srcs.length=0; PX.want('scout');`);
  assertEq(g.eval('_srcs.join(",")'), 'sprites/px/scout.webp,sprites/px/scout.png', 'WebP, then PNG');
  assert(g.eval('PX.ready("scout")&&!PX.failed("scout")'), 'ready from the PNG');
  // the old 4x4 sheet is not fetched while the Pixellab sheet is fine
  g.eval(`_srcs.length=0; askOldSheet(SPRITE_VARIANTS.scout,'scout');`);
  assertEq(g.eval('_srcs.length'), 0, 'no old sheet for a kind that has a Pixellab sheet');
  g.eval(`_loads=function(u){ return u.indexOf('px/')<0; }; _srcs.length=0; PX.want('tactician');`);
  assert(g.eval('PX.failed("tactician")&&!PX.ready("tactician")'), 'both tries failed');
  g.eval(`_srcs.length=0; askOldSheet(SPRITE_VARIANTS.tactician,'tactician'); askOldSheet(SPRITE_VARIANTS.tactician,'tactician');`);
  assertEq(g.eval('_srcs.join(",")'), 'sprites/tactician.png', 'the old sheet, once');
  assert(g.eval('SPRITE_VARIANTS.tactician.loaded'), 'and it is used');
});

test('lazy: the music is not in the first batch of sounds', () => {
  const g = boot(15);
  assertEq(g.eval('Object.keys(SOUND_MUSIC).sort().join(",")'), 'music_escalation1,music_escalation2,music_game,music_labyrinth,music_labyrinth2,music_menu');
  assert(g.eval('Object.keys(SOUND_FILES).filter(n=>!SOUND_MUSIC[n]).length') >= 14, 'the effects load first');
  for (const k of ['music_game', 'music_menu', 'music_labyrinth', 'music_labyrinth2', 'music_escalation1', 'music_escalation2']) assert(g.eval(`!!SOUND_FILES.${k}`), k + ' is still a sound');
  // with no audio (this test world) asking for a sound is a quiet no-op
  assert(g.eval(`typeof loadSound('music_game').then`) === 'function');
});

test('ui size: Large is the default on a phone, Normal changes nothing, the choice is kept', () => {
  const st = makeStorage();
  const g = boot(16, st);
  assertEq(g.eval('uiSizePref()'), 'large');
  g.eval('applyUiScale()'); // this test world is a PC: no touch
  assertEq(g.eval('_uiFit'), null, 'a PC is left alone');
  assertEq(g.eval('JMAX'), 38);
  g.eval('cycleUiSize()'); assertEq(g.eval('uiSizePref()'), 'xl');
  g.eval('cycleUiSize()'); assertEq(g.eval('uiSizePref()'), 'normal');
  g.eval('cycleUiSize()'); assertEq(g.eval('uiSizePref()'), 'large');
  assertEq(st.getItem('labyrinth_ui_size'), 'large');
});

test('ui size: the controls take the size that fits under the map, never smaller than before', () => {
  const g = boot(17);
  const fit = (want, W, free) => g.eval(`JSON.parse(JSON.stringify(uiFit(${want},${W},${free})))`);
  // a tall phone: the full Large size, hotbar across the full width above the controls
  const a = fit(1.25, 390, 292);
  assertEq(a.ui, 1.25); assert(a.stack, 'hotbar above the controls'); assertEq(a.slot, 52);
  assert(a.need <= 292, 'and it fits');
  // more room: Extra Large gets bigger than Large
  const b = fit(1.4, 412, 400);
  assert(b.ui > 1.25 && b.slot >= 52, 'XL is bigger when the phone is tall');
  // six slots never run off the side
  for (const W of [320, 360, 390, 430]) for (const want of [1.25, 1.4]) {
    const f = fit(want, W, 500);
    assert(8 + f.hbR + 6 * f.slot + 20 <= W, `six slots fit at ${W}px wide`);
  }
  // a short phone: text still grows, the controls stay as they were and the map moves up as far as it can
  const c = fit(1.25, 360, 150);
  assertEq(c.ui, 1); assertEq(c.slot, 38); assertEq(c.hbB, 140); assertEq(c.hbR, 96);
  assert(c.need <= 150, 'never pushes the map off the top');
  // in between: a smaller step is taken instead of giving up
  const d = fit(1.4, 390, 260);
  assert(d.ui > 1 && d.ui < 1.4 && d.need <= 260, 'a size in between');
});
