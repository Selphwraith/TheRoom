'use strict';
// weapon_sounds.test.js: a bow and a crossbow sound different, the knife has its own swing, and every recording that is not
// Alex's own or made in code has a row on the CREDITS screen. Chapters SOUNDS and CREDITS_ATTRIBUTIONS.
const fs = require('fs'), path = require('path');
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

test('weapon sounds: bows, crossbows and the knife each have their own', () => {
  const g = createGame({ seed: 5 });
  assertEq(g.eval('weaponFireSound(WEAPONS.bow)'), 'bow_fire'); assertEq(g.eval('weaponFireSound(WEAPONS.stunbow)'), 'bow_fire');
  assertEq(g.eval('weaponFireSound(WEAPONS.xbow)'), 'crossbow_fire'); assertEq(g.eval('weaponFireSound(WEAPONS.stunxbow)'), 'crossbow_fire');
  assertEq(g.eval('weaponSwingSound(WEAPONS.knife)'), 'knife_swing'); assertEq(g.eval('weaponSwingSound(WEAPONS.club)'), 'melee_swing');
  assertEq(g.eval('weaponSwingSound(WEAPONS.torch)'), 'melee_swing'); assertEq(g.eval('weaponFireSound(null)'), 'bow_fire');
  for (const n of ['bow_fire', 'crossbow_fire', 'knife_swing', 'melee_swing']) {
    assert(g.eval('!!SOUND_FILES.' + n), n + ' is in the table');
    assert(fs.existsSync(path.join(__dirname, '..', 'sounds', n + '.mp3')), n + '.mp3 is there');
  }
});

test('weapon sounds: the credits name every replaced recording, and the noisemaker is his own', () => {
  const g = createGame({ seed: 6 }); const c = g.eval('JSON.parse(JSON.stringify(CREDITS))');
  for (const t of ['Crossbow Firing', 'Bow Sound', 'Sword Slash and Swing', 'Swing Whoosh 5', 'Male Hurt Sound', 'Monster Attack', 'Stunned_02', 'DBD Bear Trap Being Set', 'Explosion FX', 'Rubble Shifting', 'Rubble Crash', 'Item Pickup', 'Ominous Drone']) {
    const x = c.find(y => y.title === t); assert(x, t); assert(/^https:\/\/pixabay\.com\//.test(x.url), t + ' link'); assertEq(x.license, 'Pixabay Content License');
  }
  assert(/rubble-shifting-45856/.test(c.find(y => y.title === 'Rubble Shifting').url), 'the rubble sound links its own page');
  assert(/ominous-drone-69765/.test(c.find(y => y.title === 'Ominous Drone').url), 'the drone links its own page');
  const n = c.find(y => y.title === 'Noisemaker'); assert(n && n.own && n.by === 'Wraithbound Sounds');
  g.eval('openCredits()'); const h = g.eval('creditsHTML()');
  assert(h.includes('Made by: Wraithbound Sounds'), 'a sound of his own says who made it'); assert(h.includes('Artist: Selphwraith'), 'the music still says artist');
});
