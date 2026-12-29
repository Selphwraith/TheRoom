'use strict';
// phone_layout.test.js: on a phone nothing sits on the map (the chips, the messages and the controls
// have their own places). The real layout was checked in a browser; these keep the pieces in place.
const fs = require('fs');
const { createGame, GAME_FILE } = require('./env');
const { test, assert, assertEq } = require('./t');
const SRC = fs.readFileSync(GAME_FILE, 'utf8');

test('phone layout: the chips have their own row above the map, not a place on it', () => {
  const i = SRC.indexOf('<div id="rmRow">'), w = SRC.indexOf('<div id="wrap">');
  assert(i > 0 && w > i && SRC.indexOf('<div id="runMods">') > i && SRC.indexOf('<div id="runMods">') < w, 'runMods sits in #rmRow, before #wrap');
  const rule = SRC.match(/\n#runMods\{([^}]*)\}/);
  assert(rule && !/position:absolute/.test(rule[1]), 'no longer positioned over the map');
});

test('phone layout: the page is anchored to the top and the messages live in a strip under the map', () => {
  assert(/html\.ph body\{[^}]*justify-content:flex-start/.test(SRC), 'anchored to the top');
  assert(/html\.ph #msgStrip\{[^}]*top:calc\(var\(--mapB/.test(SRC), 'strip starts at the bottom of the map');
  assert(/function phoneHome\(/.test(SRC) && /'tutBar','tipBar','stunWrap','defuseWrap','hideWrap','digWrap','toast'/.test(SRC), 'the boxes are moved into it (the tip since 28 Dec 2026)');
  assert(/classList\.toggle\('ph',ph\)/.test(SRC), 'every touch device gets html.ph');
});

test('phone layout: the map leaves room for the controls and the strip on a touch device', () => {
  const g = createGame({ seed: 400 });
  assertEq(g.eval('PH_CTL'), 184); assert(g.eval('PH_STRIP') >= 48, 'strip room');
  const body = SRC.slice(SRC.indexOf('function phoneRoomFor('), SRC.indexOf('function resizeCanvas()'));
  assert(/isTouchDevice/.test(body) && /PH_CTL/.test(body) && /PH_STRIP/.test(body) && /phoneChrome\(\)/.test(body), 'calcTile reserves them');
});

test('phone layout: a toast takes room only while it shows', () => {
  const g = createGame({ seed: 401 });
  g.eval('showToast("PICKED UP", 1000)');
  assertEq(g.eval('document.getElementById("toast").style.display'), 'block');
  g.tick(1100);
  assertEq(g.eval('document.getElementById("toast").style.opacity'), '0');
  g.tick(400);
  assertEq(g.eval('document.getElementById("toast").style.display'), 'none');
});

test('phone layout: chips that do not fit the row fold into one "+N" chip', () => {
  const g = createGame({ seed: 402 });
  const out = g.eval(`(function(){
    const kids=[0,1,2,3,4,5].map(i=>({style:{},textContent:'CHIP'+i}));
    const el={children:kids,appendChild(c){kids.push(c);},
      getBoundingClientRect(){ const vis=kids.filter(k=>k.style.display!=='none').length; return {height:20*Math.ceil(vis/2)}; }};
    el.parentNode={getBoundingClientRect:()=>({height:40})};
    const _c=document.createElement; document.createElement=()=>({style:{},className:'',textContent:'',title:''});
    fitRunMods(el); document.createElement=_c;
    return JSON.stringify({hidden:kids.filter(k=>k.style.display==='none').length,more:kids[kids.length-1].textContent});
  })()`);
  const r = JSON.parse(out);
  assert(r.hidden >= 1, 'something was folded'); assertEq(r.more, '+' + r.hidden);
});
