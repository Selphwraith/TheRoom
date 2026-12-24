#!/usr/bin/env node
'use strict';
// play-ids.js: fills mobile/play-ids.json from what the Play Console gives after the achievements are imported
// (docs/HORNFALL_MASTER.md (PLAY_ACHIEVEMENTS_DESIGN), slice P3 step 5).
//   node scripts/play-ids.js <file>
// <file> is the text of "Get resources" on the Play Games achievements page (Android XML: a line for each
// achievement, and app_id, the Play Games project number). Any text works in which each achievement's name, or our
// own id, stands on a line with its Play id (CgkI...). Rows already in the table are kept: our ids never change.
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const key = s => String(s).toLowerCase().replace(/^achievement_/, '').replace(/[^a-z0-9]/g, '');

// text: the export. list: [{id, name}] (rows() of make-play-achievements.js). Returns {ids, projectId, unknown, missing}.
function read(text, list) {
  const byKey = {};
  for (const r of list) { byKey[key(r.name)] = r.id; byKey[key(r.id)] = r.id; }
  const ids = {}, unknown = [];
  let projectId = '';
  for (const line of text.split(/\r?\n/)) {
    const app = /name="app_id"[^>]*>\s*(\d{6,})\s*</.exec(line); if (app) { projectId = app[1]; continue; }
    const pid = /\bCgk[A-Za-z0-9_-]{8,}/.exec(line); if (!pid) continue;
    const named = /name="([^"]+)"/.exec(line);
    const label = named ? named[1] : line.replace(pid[0], '').replace(/[<>"=:,;\t]+/g, ' ').trim();
    const ours = byKey[key(label)];
    if (ours) ids[ours] = pid[0]; else unknown.push(label);
  }
  return { ids, projectId, unknown, missing: list.filter(r => !ids[r.id]).map(r => r.id) };
}
module.exports = { read, key };
if (require.main === module) {
  const file = process.argv[2];
  if (!file) { console.error('usage: node scripts/play-ids.js <the text of "Get resources">'); process.exit(1); }
  const list = require('./make-play-achievements').rows();
  const got = read(fs.readFileSync(file, 'utf8'), list);
  const out = path.join(ROOT, 'mobile', 'play-ids.json');
  let table = { projectId: '', ids: {} };
  try { table = Object.assign(table, JSON.parse(fs.readFileSync(out, 'utf8'))); } catch (e) {}
  table.ids = Object.assign({}, table.ids, got.ids);
  if (got.projectId) table.projectId = got.projectId;
  fs.writeFileSync(out, JSON.stringify(table, null, 2) + '\n');
  const still = list.filter(r => !table.ids[r.id]).map(r => r.id);
  console.log(Object.keys(got.ids).length + ' ids read; the table now has ' + Object.keys(table.ids).length + ' of ' + list.length + '.');
  console.log(table.projectId ? 'Play Games project: ' + table.projectId : 'No project number found: put it in mobile/play-ids.json as "projectId".');
  if (got.unknown.length) console.log('Not matched to an achievement of ours: ' + got.unknown.join(', '));
  if (still.length) console.log('Still without a Play id: ' + still.join(', '));
}
