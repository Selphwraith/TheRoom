'use strict';
// play_list.test.js: PLAY_ACHIEVEMENTS_DESIGN slice P1. Google's rules for the import, and the files in store/ are current.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const play = require('../scripts/make-play-achievements');
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

const list = play.rows();
const store = f => fs.readFileSync(path.join(__dirname, '..', 'store', f));

test('one row for each achievement in the game, in Google\'s shape', () => {
  assertEq(list.length, createGame({ seed: 1 }).eval('ACH_DEFS.length'));
  assertEq(new Set(list.map(r => r.name)).size, list.length, 'names');
  assertEq(new Set(list.map(r => r.desc)).size, list.length, 'descriptions');
  for (const r of list) {
    assert(!/[,"\n\u2014\u2013]/.test(r.name + r.desc), r.id + ': comma, quote or dash');
    assert(r.name.length <= 100 && r.desc.length <= 500, r.id);
    if (r.incremental) assert(Number.isInteger(r.steps) && r.steps >= 2 && r.steps <= 10000, r.id + ' steps ' + r.steps);
    else assertEq(r.steps, '', r.id);
  }
  assertEq(play.metadataCsv(list).trim().split('\n').filter(l => l.split(',').length === 7).length, list.length, 'seven values a row');
});

test('points: multiples of 5, 1000 in all at most', () => {
  for (const r of list) assert(r.points % 5 === 0 && r.points >= 5 && r.points <= 200, r.id);
  assert(list.reduce((t, r) => t + r.points, 0) <= 1000, 'total');
});

test('every achievement has its own icon', () => {
  const seen = new Set(list.map(r => crypto.createHash('md5').update(play.drawIcon(r)).digest('hex')));
  assertEq(seen.size, list.length);
});

test('the files in store/ are the current list (else run node scripts/make-play-achievements.js)', () => {
  assertEq(store('play-achievements.md').toString(), play.table(list));
  const zip = store('play-achievements.zip');
  assert(zip.includes(Buffer.from(play.metadataCsv(list))), 'metadata');
  assert(zip.includes(Buffer.from(play.iconsCsv(list))), 'icon mappings');
  assertEq(zip.readUInt16LE(zip.length - 12), list.length + 2, 'files in the zip');
});
