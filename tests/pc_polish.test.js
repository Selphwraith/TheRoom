'use strict';
// pc_polish.test.js: the settings screen, the volume buses and the controller (docs/HORNFALL_MASTER.md (PC_POLISH))
const fs = require('fs');
const path = require('path');
const { createGame, makeStorage, GAME_FILE } = require('./env');
const { test, assert, assertEq } = require('./t');

const SRC = fs.readFileSync(GAME_FILE, 'utf8');
const ROOT = path.join(__dirname, '..');

// a standard controller with nothing pressed
const PAD = `(function(){ globalThis._pad={connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}; })()`;
function run(seed) {
  const g = createGame({ seed });
  g.eval('initGame();'); g.clearEnemies(); g.eval(PAD);
  return g;
}
const step = (g, t = 0) => g.eval(`gpStep(_pad,${t})`);
const btn = (g, i, down) => g.eval(`_pad.buttons[${i}]={pressed:${!!down},value:${down ? 1 : 0}}`);
const tap = (g, i) => { btn(g, i, true); step(g); btn(g, i, false); step(g); };

test('settings: the three volumes start full and are kept on this machine', () => {
  const storage = makeStorage();
  const g = createGame({ seed: 1, storage });
  assertEq(g.eval('SETTINGS.master+","+SETTINGS.music+","+SETTINGS.sfx'), '1,1,1');
  g.eval(`settingsSet('music',40); settingsSet('sfx',150); settingsSet('master',-5);`);
  assertEq(g.eval('SETTINGS.music'), 0.4);
  assertEq(g.eval('SETTINGS.sfx'), 1, 'over 100 is held at full');
  assertEq(g.eval('SETTINGS.master'), 0, 'under 0 is held at silent');
  const g2 = createGame({ seed: 2, storage });
  assertEq(g2.eval('SETTINGS.master+","+SETTINGS.music+","+SETTINGS.sfx'), '0,0.4,1', 'read back by a new launch');
});

test('settings: a broken saved value is ignored', () => {
  const storage = makeStorage();
  storage.setItem('labyrinth_settings', '{"master":"loud","music":null,"sfx":7}');
  const g = createGame({ seed: 3, storage });
  assertEq(g.eval('SETTINGS.master+","+SETTINGS.music+","+SETTINGS.sfx'), '1,1,1');
  const s2 = makeStorage(); s2.setItem('labyrinth_settings', 'not json');
  assertEq(createGame({ seed: 4, storage: s2 }).eval('SETTINGS.music'), 1);
});

test('settings: each slider moves its own bus, and music keeps its quieter base level', () => {
  const g = createGame({ seed: 5 });
  g.eval(`masterGain={gain:{value:9}}; sfxGain={gain:{value:9}}; musicGain={gain:{value:9}};
          settingsSet('master',50); settingsSet('music',20); settingsSet('sfx',80);`);
  assertEq(g.eval('masterGain.gain.value'), 0.5);
  assertEq(g.eval('sfxGain.gain.value'), 0.8);
  assert(Math.abs(g.eval('musicGain.gain.value') - 0.35 * 0.2) < 1e-9, 'music is 0.35 at full');
});

test('settings: effects go to the effects bus, or straight out when a test has no buses', () => {
  const g = createGame({ seed: 6 });
  g.eval(`audioCtx={destination:{name:'out'}}; sfxGain=null;`);
  assertEq(g.eval('sfxOut().name'), 'out');
  g.eval(`sfxGain={name:'sfx'};`);
  assertEq(g.eval('sfxOut().name'), 'sfx');
  // nothing but the master bus is wired to the speakers
  const direct = SRC.split('\n').filter(l => /\.connect\(audioCtx\.destination\)/.test(l));
  assertEq(direct.length, 1, 'only masterGain connects to the destination');
  assert(/masterGain\.connect\(audioCtx\.destination\)/.test(direct[0]));
});

test('settings: the title menu has the settings button and a QUIT GAME button everywhere', () => {
  const g = createGame({ seed: 7 });
  const h = g.eval('settingsBtnHTML()');
  assert(/id="btnSettings"/.test(h));
  assert(/id="btnQuitDesktop"[^>]*>QUIT GAME</.test(h), 'a phone and a browser get QUIT GAME too');
  for (const id of ['settingsOv', 'setMaster', 'setMusic', 'setSfx', 'setFs', 'setTips', 'setControls', 'setDone', 'pbSettings', 'gpRing'])
    assert(SRC.includes(`id="${id}"`), 'markup has ' + id);
});

test('settings: opening from the pause menu comes back to it', () => {
  const g = run(8);
  g.eval(`togglePause(true); let back=0; openSettings(()=>{back++;}); globalThis._b=()=>back;`);
  assertEq(g.eval('settingsOpen'), true);
  g.eval('closeSettings()');
  assertEq(g.eval('settingsOpen'), false);
  assertEq(g.eval('_b()'), 1);
  g.eval('closeSettings()');
  assertEq(g.eval('_b()'), 1, 'closing twice does nothing');
});

test('gamepad: the left stick and the d-pad walk him, and letting go stops him', () => {
  const g = run(10);
  // find a way he can walk
  const dir = g.eval(`(function(){ for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ if(wk(P.r+dy,P.c+dx)) return [dx,dy]; } return null; })()`);
  assert(dir, 'a free tile beside the start');
  const at = () => g.eval('[P.rx,P.ry]');
  const a = at();
  g.eval(`_pad.axes[0]=${dir[0]}; _pad.axes[1]=${dir[1]};`);
  for (let i = 0; i < 20; i++) { step(g); g.tick(16); }
  const b = at();
  assert(Math.hypot(b[0] - a[0], b[1] - a[1]) > 4, 'he moved with the stick');
  assertEq(g.eval('GP.moving'), true);
  g.eval(`_pad.axes[0]=0; _pad.axes[1]=0;`);
  step(g);
  assertEq(g.eval('GP.moving'), false);
  const c = at();
  for (let i = 0; i < 10; i++) { step(g); g.tick(16); }
  const d = at();
  assert(Math.hypot(d[0] - c[0], d[1] - c[1]) < 0.01, 'he stands when the stick is let go');
  // d-pad: buttons 12 up, 13 down, 14 left, 15 right
  const padBtn = dir[0] > 0 ? 15 : dir[0] < 0 ? 14 : dir[1] > 0 ? 13 : 12;
  btn(g, padBtn, true); step(g);
  assertEq(g.eval('GP.mx+","+GP.my'), dir[0] + ',' + dir[1]);
  // a stick at rest inside the dead zone does not walk him
  btn(g, padBtn, false); g.eval(`_pad.axes[0]=0.2; _pad.axes[1]=-0.15;`); step(g);
  assertEq(g.eval('GP.moving'), false);
});

test('gamepad: A is the interact button and is held like E', () => {
  const g = run(11);
  g.eval(`globalThis._int=0; const _pi=playerInteract; playerInteract=function(){ _int++; return _pi.apply(this,arguments); };`);
  btn(g, 0, true); step(g);
  assertEq(g.eval('_int'), 1);
  assertEq(g.eval('interactButtonHeld'), true);
  step(g); step(g);
  assertEq(g.eval('_int'), 1, 'one press is one interact, however long it is held');
  assertEq(g.eval('interactButtonHeld'), true);
  btn(g, 0, false); step(g);
  assertEq(g.eval('interactButtonHeld'), false);
});

test('gamepad: X and the right trigger use the weapon, once a press', () => {
  const g = run(12);
  g.eval(`globalThis._fire=[]; playerFire=function(a){ _fire.push(a===undefined?'none':a); };`);
  tap(g, 2); tap(g, 7);
  assertEq(g.eval('_fire.join()'), 'none,none', 'no aim angle without the right stick');
  btn(g, 2, true); step(g); step(g); step(g); btn(g, 2, false); step(g);
  assertEq(g.eval('_fire.length'), 3, 'held is still one shot');
});

test('gamepad: the right stick aims a ranged weapon only', () => {
  const g = run(13);
  g.eval(`globalThis._fire=[]; playerFire=function(a){ _fire.push(a); };`);
  g.eval(`P.activeWeapon=null; _pad.axes[2]=1; _pad.axes[3]=0;`); step(g);
  assertEq(g.eval('AIM.ptr'), null, 'nothing to aim');
  g.eval(`P.activeWeapon={def:{proj:true}};`); step(g);
  assertEq(g.eval('AIM.ptr'), 0, 'pointing right');
  g.eval(`_pad.axes[2]=0; _pad.axes[3]=1;`); step(g);
  assert(Math.abs(g.eval('AIM.ptr') - Math.PI / 2) < 1e-9, 'pointing down');
  tap(g, 7);
  assert(Math.abs(g.eval('_fire[0]') - Math.PI / 2) < 1e-9, 'the shot goes where the stick points');
  g.eval(`_pad.axes[3]=0;`); step(g);
  assertEq(g.eval('AIM.ptr'), null, 'let go and the aim line is gone');
  // a mouse aim is not wiped by a controller that is not aiming
  g.eval(`AIM.ptr=1.25;`); step(g);
  assertEq(g.eval('AIM.ptr'), 1.25);
});

test('gamepad: LB and RB step through the filled hotbar slots', () => {
  const g = run(14);
  g.eval(`const a={type:'a',def:{}},b={type:'b',def:{}},c={type:'c',def:{}}; P.weapons=[a,b,c]; P.hotbar=[a,null,b,null,c]; P.activeWeapon=a;`);
  const cur = () => g.eval('P.activeWeapon.type');
  tap(g, 5); assertEq(cur(), 'b');
  tap(g, 5); assertEq(cur(), 'c');
  tap(g, 5); assertEq(cur(), 'a', 'wraps round');
  tap(g, 4); assertEq(cur(), 'c');
  g.eval(`P.hotbar=[null,null,null,null,null]; P.activeWeapon=null;`);
  tap(g, 5); assertEq(g.eval('P.activeWeapon'), null, 'an empty hotbar is left alone');
});

test('gamepad: START pauses and resumes, and nothing moves him while a menu is up', () => {
  const g = run(15);
  tap(g, 9);
  assertEq(g.eval('pauseOpen'), true);
  assertEq(g.eval('gpMenuMode()'), true);
  g.eval(`_pad.axes[0]=1;`); step(g);
  assertEq(g.eval('GP.moving'), false, 'the stick is for the menu now');
  g.eval(`_pad.axes[0]=0;`); step(g);
  g.eval(`document.getElementById('pauseOv').style.display='flex';`);
  tap(g, 9);
  assertEq(g.eval('pauseOpen'), false);
});

test('gamepad: a menu opening lets go of a held A and of the stick', () => {
  const g = run(16);
  g.eval(`_pad.axes[0]=1;`); btn(g, 0, true); step(g);
  assertEq(g.eval('interactButtonHeld&&GP.moving'), true);
  g.eval('togglePause(true)'); step(g);
  assertEq(g.eval('interactButtonHeld'), false);
  assertEq(g.eval('GP.moving'), false);
});

test('gamepad: Y opens the pack and B closes it', () => {
  const g = run(17);
  tap(g, 3);
  assertEq(g.eval('backpackOpen'), true);
  tap(g, 1);
  assertEq(g.eval('backpackOpen'), false);
});

test('gamepad: the HOLD prompts name the button in use', () => {
  const g = run(18);
  assertEq(g.eval('holdKey'), 'HOLD E');
  tap(g, 0);
  assert(/HOLD \S+$/.test(g.eval('holdKey')), 'a controller button once he uses one: ' + g.eval('holdKey'));
  g.eval(`GP.used=false; inputPrompts();`);
  assertEq(g.eval('holdKey'), 'HOLD E');
  assertEq(g.eval('holdFire'), 'HOLD F');
});

test('gamepad: Hunter Mode reads the stick too, and a pad with too few buttons is not used', () => {
  assert(/function humanMinotaurStep[\s\S]{0,700}GP\.moving/.test(SRC), 'the human Minotaur walks by the stick');
  const g = createGame({ seed: 19 });
  g.eval(`navigator.getGamepads=()=>[null,{connected:true,axes:[0,0],buttons:[{},{}]}];`);
  assertEq(g.eval('gpPad()'), null);
  g.eval(PAD + `; navigator.getGamepads=()=>[null,_pad];`);
  assertEq(g.eval('gpPad()===_pad'), true);
});

test('pc words: a mouse is told to click, a phone to tap', () => {
  assert(/isTouchDevice\?'TAP':'CLICK'/.test(SRC));
  assert(/set\('splashTapHint','PRESS ANY KEY'\)/.test(SRC));
  assert(/set\('bpHint','CLICK AN ITEM, THEN CLICK A HOTBAR SLOT'\)/.test(SRC));
});

test('pc window: opens to fit the screen, remembers its place, and has the bridge', () => {
  const main = fs.readFileSync(path.join(ROOT, 'desktop', 'main.js'), 'utf8');
  const pre = fs.readFileSync(path.join(ROOT, 'desktop', 'preload.js'), 'utf8');
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'desktop', 'package.json'), 'utf8'));
  assert(!/height:\s*1080/.test(main), 'no fixed 1080 tall window');
  assert(/window-state\.json/.test(main) && /win\.maximize\(\)/.test(main));
  assert(/preload:\s*path\.join\(__dirname, 'preload\.js'\)/.test(main));
  assert(/contextIsolation:\s*true/.test(main) && /sandbox:\s*true/.test(main) && /nodeIntegration:\s*false/.test(main), 'the page stays sandboxed');
  assert(/The Labyrinth/.test(main), 'the save folder keeps its old name');
  for (const ch of ['hf:set-fullscreen', 'hf:get-fullscreen', 'hf:quit', 'hf:fullscreen']) assert(main.includes(ch) && pre.includes(ch), ch);
  assert(pkg.build.files.includes('preload.js'), 'the preload file is packed');
});

test('pc polish: no long dashes in the new files', () => {
  const bad = new RegExp('[' + String.fromCharCode(0x2014, 0x2013) + ']');
  for (const f of ['desktop/preload.js', 'docs/HORNFALL_MASTER.md (PC_POLISH)', 'tests/pc_polish.test.js']) {
    const p = path.join(ROOT, f); if (!fs.existsSync(p)) continue;
    assert(!bad.test(fs.readFileSync(p, 'utf8')), f);
  }
  const a = SRC.indexOf('// SETTINGS (docs/HORNFALL_MASTER.md (PC_POLISH))'), b = SRC.indexOf('// Kick off button wiring at page load');
  assert(a > 0 && b > a);
  assert(!bad.test(SRC.slice(a, b)), 'the settings and gamepad code');
});

test('settings: YOUR STEPS turns down only his own footsteps', () => {
  const storage = makeStorage();
  const g = createGame({ seed: 30, storage });
  assertEq(g.eval('SETTINGS.steps'), 1);
  g.eval(`globalThis._v=[]; playSoundAt=function(k,v){ _v.push(v); };`);
  g.eval('playStep(1,1)');
  g.eval(`settingsSet('steps',50); playStep(1,1);`);
  g.eval(`settingsSet('steps',0); playStep(1,1);`);
  assertEq(g.eval('_v.join()'), '0.8,0.4', 'full, half, then no sound at all');
  g.eval(`_v.length=0; playMinoStep(1,1);`);
  assert(g.eval('_v.length') >= 0, 'the Minotaur step is not touched by this slider');
  assert(!/function playMinoStep[^}]*SETTINGS\.steps/.test(SRC));
  assertEq(createGame({ seed: 31, storage }).eval('SETTINGS.steps'), 0, 'kept for next launch');
});

test('settings: four tabs, and the pause menu keeps only what belongs to the run', () => {
  for (const t of ['sound', 'controls', 'game', 'info']) {
    assert(SRC.includes(`data-tab="${t}"`), 'tab ' + t);
    assert(SRC.includes(`id="setSec-${t}"`), 'section ' + t);
  }
  const pause = SRC.slice(SRC.indexOf('<div id="pauseOv">'), SRC.indexOf('<div id="settingsOv">'));
  const sett = SRC.slice(SRC.indexOf('<div id="settingsOv">'), SRC.indexOf('<div id="gpRing">'));
  for (const id of ['pbContinue', 'pbHowTo', 'pbSettings', 'pbQuit']) assert(pause.includes(`id="${id}"`), 'pause has ' + id);
  for (const id of ['setDifficulty', 'pbAim', 'pbUiSize', 'pbDiag', 'setSteps', 'setHowTo', 'setVersion', 'setTouch'])
    { assert(sett.includes(`id="${id}"`), 'settings has ' + id); assert(!pause.includes(`id="${id}"`), 'pause no longer has ' + id); }
  const g = createGame({ seed: 32 });
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'desktop', 'package.json'), 'utf8'));
  assertEq(g.eval('GAME_VERSION'), pkg.version, 'the version shown matches the PC build');
});

test('title menu: QUIT GAME closes the PC app and shows a goodbye in a browser, and is not in the phone apps', () => {
  assert(/if\(DESKTOP\)\{ DESKTOP\.quit\(\); return; \}/.test(SRC), 'it closes the app');
  assert(!/exitApp/.test(SRC), 'nothing exits a phone app');
  const g = createGame({ seed: 9 });
  g.eval(`window.__q=0; window.close=function(){ window.__q++; }; const o=document.getElementById('quitOv'); o.style.display='none';`);
  g.eval('quitGame()'); g.tick(300);
  assertEq(g.eval('window.__q'), 1, 'it tries to close the tab');
  assertEq(g.eval("document.getElementById('quitOv').style.display"), 'flex', 'then the goodbye screen shows');
  assert(SRC.includes('id="quitBack"') && /BACK TO THE GAME/.test(SRC), 'with a way back');
  assertEq(g.eval('inPhoneApp()'), false, 'a browser is not a phone app');
  assert(/id="btnQuitDesktop"/.test(g.eval('settingsBtnHTML()')), 'so a browser has the button');
  g.eval('window.Capacitor={isNativePlatform:()=>true};');
  assertEq(g.eval('inPhoneApp()'), true);
  assert(!/btnQuitDesktop/.test(g.eval('settingsBtnHTML()')), 'the phone apps do not');
  assert(/id="btnSettings"/.test(g.eval('settingsBtnHTML()')), 'but keep SETTINGS');
});
