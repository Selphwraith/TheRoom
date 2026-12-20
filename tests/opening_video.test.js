'use strict';
// opening_video.test.js: the opening video (docs/HORNFALL_MASTER.md (OPENING_VIDEO)): when it plays, how it is skipped, and that the menu never pays for it
const fs = require('fs'), path = require('path');
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');
const ROOT = path.join(__dirname, '..');
const HTML = fs.readFileSync(path.join(ROOT, 'labyrinth.html'), 'utf8');

// fake overlay, video and boxes; the document's key listeners are caught so a key press can be sent
function rig(seed, playImpl) {
  const g = createGame({ seed });
  g.eval(`
    window.__log=[]; window.__keys=[]; window.__done=0;
    const mk=()=>({style:{},textContent:'',offsetWidth:1});
    const ov=mk(), sk=mk(), ld=mk();
    const v=Object.assign(mk(),{volume:1,muted:true,currentTime:0,
      play(){ window.__log.push('play:'+this.src); return ${playImpl || 'Promise.resolve()'}; },
      pause(){ window.__log.push('pause'); }, load(){}, removeAttribute(a){ window.__log.push('rm:'+a); if(a==='src') this.src=''; }});
    window.__v=v; window.__ov=ov;
    const _g=document.getElementById.bind(document);
    document.getElementById=function(id){ return id==='introOv'?ov:id==='introVid'?v:id==='introSkip'?sk:id==='introLoad'?ld:_g(id); };
    const _a=document.addEventListener.bind(document);
    document.addEventListener=function(t,f,o){ if(t==='keydown') window.__keys.push(f); return _a(t,f,o); };
    const _r=document.removeEventListener&&document.removeEventListener.bind(document);
    document.removeEventListener=function(t,f,o){ window.__keys=window.__keys.filter(x=>x!==f); return _r?_r(t,f,o):undefined; };
  `);
  return g;
}
const key = (g, k, extra) => g.eval(`for(const f of window.__keys.slice()){ f(Object.assign({key:${JSON.stringify(k)},ctrlKey:false,altKey:false,metaKey:false,preventDefault(){},stopPropagation(){}},${JSON.stringify(extra || {})})); }`);

test('intro: plays by default, once per load, and the three settings decide', () => {
  const g = rig(1);
  g.eval('SETTINGS.intro="always"; SETTINGS.introSeen=false;');
  assertEq(g.eval('introShouldPlay()'), true, 'always');
  g.eval('SETTINGS.introSeen=true;');
  assertEq(g.eval('introShouldPlay()'), true, 'always plays even when seen');
  g.eval('SETTINGS.intro="first";');
  assertEq(g.eval('introShouldPlay()'), false, 'first time only, already seen');
  g.eval('SETTINGS.introSeen=false;');
  assertEq(g.eval('introShouldPlay()'), true, 'first time only, not seen');
  g.eval('SETTINGS.intro="off";');
  assertEq(g.eval('introShouldPlay()'), false, 'off');
  g.eval('SETTINGS.intro="always"; _introPlayed=true;');
  assertEq(g.eval('introShouldPlay()'), false, 'not again in the same visit');
});

test('intro: the cycle button goes ALWAYS, FIRST TIME ONLY, OFF and is kept', () => {
  const g = rig(2);
  g.eval('SETTINGS.intro="always"; introCycle();'); assertEq(g.eval('SETTINGS.intro'), 'first');
  g.eval('introCycle();'); assertEq(g.eval('SETTINGS.intro'), 'off');
  g.eval('introCycle();'); assertEq(g.eval('SETTINGS.intro'), 'always');
  assert(/"intro":"always"/.test(g.eval('JSON.stringify(SETTINGS)')));
});

test('intro: the file is asked for only when it plays, at the master volume, and it ends by itself', () => {
  const g = rig(3);
  g.eval('SETTINGS.intro="always"; SETTINGS.introSeen=false; SETTINGS.master=0.4; playIntro(()=>{window.__done++;});');
  assertEq(g.eval('window.__v.src'), 'video/hornfall_intro.mp4');
  assert(g.eval('window.__log[0]').startsWith('play:video/hornfall_intro.mp4'), 'src was set before play');
  assertEq(g.eval('window.__v.volume'), 0.4);
  assertEq(g.eval('window.__v.muted'), false);
  assertEq(g.eval('_introRunning'), true);
  g.eval('window.__v.onended();');
  g.tick(600);
  assertEq(g.eval('window.__done'), 1, 'continues to the profile screen');
  assertEq(g.eval('_introRunning'), false);
  assertEq(g.eval('SETTINGS.introSeen'), true);
  assert(g.eval('window.__log').includes('rm:src'), 'the file is let go');
});

test('intro: a tap in the first 600 ms is ignored, then a tap or a key skips; modifiers and F11 do not', () => {
  const g = rig(4);
  g.eval('playIntro(()=>{window.__done++;});');
  g.eval('window.__ov.onclick();'); g.tick(700);
  assertEq(g.eval('window.__done'), 0, 'the tap that began it does not skip it');
  g.tick(100);
  key(g, 'Shift'); key(g, 'F11'); key(g, 'Enter', { altKey: true }); g.tick(700);
  assertEq(g.eval('window.__done'), 0, 'modifiers, F keys and Alt+Enter are left to the window');
  key(g, ' '); g.tick(700);
  assertEq(g.eval('window.__done'), 1, 'space skips');
  const g2 = rig(5);
  g2.eval('playIntro(()=>{window.__done++;});'); g2.tick(700);
  g2.eval('window.__ov.onclick();'); g2.tick(700);
  assertEq(g2.eval('window.__done'), 1, 'a tap skips');
  const g3 = rig(6);
  g3.eval('playIntro(()=>{window.__done++;});'); g3.tick(700);
  key(g3, 'Escape'); g3.tick(700);
  assertEq(g3.eval('window.__done'), 1, 'Esc skips');
  g3.eval('window.__v.onended();'); g3.tick(700);
  assertEq(g3.eval('window.__done'), 1, 'finishing twice calls done once');
});

test('intro: a video that cannot play, errors, or never starts lets him through', () => {
  const g = rig(7, 'Promise.reject(new Error("blocked"))');
  g.eval('playIntro(()=>{window.__done++;});');
  g.tick(100);
  return Promise.resolve().then(() => { g.tick(700); assertEq(g.eval('window.__done'), 1, 'play refused'); })
    .then(() => {
      const g2 = rig(8);
      g2.eval('playIntro(()=>{window.__done++;}); window.__v.onerror();'); g2.tick(700);
      assertEq(g2.eval('window.__done'), 1, 'error event');
      const g3 = rig(9);
      g3.eval('playIntro(()=>{window.__done++;});'); g3.tick(15100); g3.tick(700);
      assertEq(g3.eval('window.__done'), 1, 'never started within 15 s');
      const g4 = rig(10);
      g4.eval('playIntro(()=>{window.__done++;}); window.__v.currentTime=3;'); g4.tick(16000);
      assertEq(g4.eval('window.__done'), 0, 'a video that is playing is not cut off by the watchdog');
    });
});

test('intro: the video file is there, small enough to ship, and not fetched by the page', () => {
  const f = path.join(ROOT, 'video', 'hornfall_intro.mp4');
  assert(fs.existsSync(f), 'video/hornfall_intro.mp4');
  assert(fs.statSync(f).size < 25 * 1024 * 1024, 'under 25 MB (the web copy)');
  const tag = HTML.match(/<video id="introVid"[^>]*>/)[0];
  assert(!/\ssrc=/.test(tag) && /preload="none"/.test(tag), 'no src and no preload: the menu does not pay for it');
  assert(/INTRO_SRC='video\/hornfall_intro\.mp4'/.test(HTML));
  assert(/copyDir\(path\.join\(ROOT, 'video'\)/.test(fs.readFileSync(path.join(ROOT, 'scripts', 'build-www.js'), 'utf8')), 'both app bundles carry it');
});

test('intro: the first tap does not start the menu music under the video, and a second tap cannot start it twice', () => {
  assert(/if\(!currentTrack&&!introShouldPlay\(\)\) startMusicTrack\('menu'\)/.test(HTML));
  assert(/if\(_introRunning\) return;[^\n]*\n\s*if\(introShouldPlay\(\)\)\{ playIntro\(\(\)=>splashToProfile\(mode\)\); return; \}/.test(HTML));
});

test('intro: no play button flash. The video is hidden and has a clear poster until it is playing', () => {
  const tag = HTML.match(/<video id="introVid"[^>]*>/)[0];
  assert(/poster="data:image\/gif;base64,[A-Za-z0-9+\/=]+"/.test(tag), 'a clear one pixel poster replaces the WebView default play button');
  assert(/#introOv video\{[^}]*visibility:hidden/.test(HTML), 'hidden by default');
  const g = rig(11);
  g.eval('playIntro(()=>{window.__done++;});');
  assertEq(g.eval('window.__v.style.visibility'), 'hidden', 'still hidden while loading');
  g.eval('window.__v.onplaying();');
  assertEq(g.eval('window.__v.style.visibility'), 'visible', 'shown once playing');
});
