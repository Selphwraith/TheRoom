'use strict';
// credits.test.js: the CREDITS screen (main menu and SETTINGS, INFO) and the Minotaur voice recordings
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');
const fs = require('fs'), path = require('path');
const TEXT = '(function w(el){ let s=String(el.textContent||"")+" "+String(el._innerHTML||""); for(const c of (el.children||[])) s+=" "+w(c); return s; })';

test('credits: the list holds the freesound growls with author, link, licence and what changed', () => {
  const g = createGame({ seed: 1 });
  const c = g.eval('CREDITS');
  assert(c.length >= 1);
  const m = c.find(x => /Monster Growls and Grunt/.test(x.title));
  assert(m, 'the growls are credited');
  assertEq(m.by, 'LaurenPonder');
  assertEq(m.url, 'https://freesound.org/s/638897/');
  assertEq(m.license, 'Attribution 4.0');
  assert(/creativecommons\.org\/licenses\/by\/4\.0/.test(m.licenseUrl), 'links the licence');
  assert(m.changed && m.changed.length > 10, 'says it was changed');
  for (const x of c) for (const k of x.own ? ['title', 'by', 'used'] : ['title', 'by', 'url', 'license', 'licenseUrl', 'used']) assert(x[k], 'every credit has ' + k + ': ' + x.title);
});

test('credits: the fonts are credited to their designer, and the screen groups credits under SOUND and FONT headings', () => {
  const g = createGame({ seed: 5 });
  const f = g.eval('CREDITS').find(x => /Cinzel/.test(x.title));
  assert(f, 'Cinzel is credited'); assertEq(f.by, 'Natanael Gama'); assert(/Open Font License/.test(f.license));
  g.eval('openCredits()');
  const t = g.eval(TEXT + '(document.getElementById("creditsBody"))');
  assert(t.includes('SOUND') && t.includes('FONT') && t.indexOf('SOUND') < t.indexOf('FONT'), 'headings in order');
});

test('credits: the music is credited to Selphwraith as artist and Wraithbound Sounds as producer', () => {
  const g = createGame({ seed: 6 });
  const m = g.eval('CREDITS').find(x => x.kind === 'MUSIC');
  assert(m && m.own); assertEq(m.by, 'Selphwraith'); assertEq(m.producer, 'Wraithbound Sounds');
  g.eval('openCredits()');
  const t = g.eval(TEXT + '(document.getElementById("creditsBody"))');
  assert(/Artist: Selphwraith/.test(t) && /Producer: Wraithbound Sounds/.test(t), 'shown');
  assert(t.indexOf('MUSIC') > t.indexOf('SOUND') && t.indexOf('MUSIC') < t.indexOf('FONT'), 'under its own heading');
});

test('credits: the screen shows every credit with its link, and no raw HTML gets in', () => {
  const g = createGame({ seed: 2 });
  g.eval('openCredits()');
  assertEq(g.eval('document.getElementById("creditsOv").style.display'), 'flex');
  const t = g.eval(TEXT + '(document.getElementById("creditsBody"))');
  for (const x of g.eval('CREDITS')) { assert(t.includes(x.by) && (x.own || (t.includes(x.url) && t.includes(x.license))), 'shows ' + x.title); }
  assert(/target="_blank" rel="noopener noreferrer"/.test(g.eval('creditsHTML()')), 'links open outside, safely');
  g.eval('CREDITS.push({title:"<b>X</b>",by:"A&B",url:"https://e.com/?a=1&b=2",license:"L",licenseUrl:"https://e.com/l",used:"u"})');
  const h = g.eval('creditsHTML()');
  assert(!/<b>X<\/b>/.test(h) && /&lt;b&gt;X&lt;\/b&gt;/.test(h), 'escaped');
  g.eval('CREDITS.pop(); closeCredits()');
  assertEq(g.eval('document.getElementById("creditsOv").style.display'), 'none');
});

test('credits: a CREDITS button is on the main menu and in SETTINGS, INFO', () => {
  const g = createGame({ seed: 3 });
  assert(/id="btnCredits"/.test(g.eval('settingsBtnHTML()')), 'title menu button');
  assert(/id="setCredits"/.test(fs.readFileSync(path.join(__dirname, '..', 'labyrinth.html'), 'utf8')), 'settings info button');
});

test('voices: every voice file named in the table exists in sounds/, and the credit file names the source', () => {
  const g = createGame({ seed: 4 });
  for (const kind of Object.values(g.eval('MV_FILES'))) for (const f of kind) {
    const p = path.join(__dirname, '..', g.eval('SOUND_FILES["' + f + '"]'));
    assert(fs.existsSync(p) && fs.statSync(p).size > 1500, f + ' recording is there');
  }
  const doc = fs.readFileSync(path.join(__dirname, '..', 'docs', 'HORNFALL_MASTER.md'), 'utf8');
  assert(/638897/.test(doc) && /LaurenPonder/.test(doc), 'the credits doc has the row');
});
