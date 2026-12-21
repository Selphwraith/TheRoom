'use strict';
// relay-check.js: a real match over real web sockets, on this machine (docs/HORNFALL_MASTER.md (MULTIPLAYER_DESIGN), step R4).
// Three browser pages (a host, an adventurer, a Minotaur on a phone sized touch page) go through a relay and must stay in step.
//   node scripts/relay-check.js                 starts relay/local.js itself
//   node scripts/relay-check.js ws://host:port  uses a relay that is already up (for one: npx wrangler dev, in relay/)
// Needs Playwright and a Chromium (CHROME=/path/to/chrome). It is a check for whoever works on the netcode, not part of the test suite.
const path = require('path');
const { chromium } = require('playwright');
(async () => {
  let url = process.argv[2], own = null;
  if (!url) { own = require('../relay/local.js').startRelay(0); url = 'ws://localhost:' + own.port(); }
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const page = async (w, h, touch) => {
    const pg = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch }); pg.errs = [];
    pg.on('pageerror', e => { if (!/renderProfiles|openProfiles/.test(String(e.stack))) pg.errs.push(String(e.stack || e).slice(0, 200)); });
    await pg.goto('file://' + path.join(__dirname, '..', 'labyrinth.html')); await pg.waitForTimeout(1500);
    await pg.addStyleTag({ content: '#loadVeil,#introOv,#splashOv,#profileOv{display:none!important}' });
    await pg.evaluate((u) => { _introPlayed = true; SETTINGS.intro = 'off'; Net.relayUrl = u; }, url);
    return pg;
  };
  const H = await page(1280, 720, false), A = await page(1000, 560, false), B = await page(412, 900, true);
  const fails = []; const ok = (cond, what) => { console.log((cond ? '  ok   ' : '  FAIL ') + what); if (!cond) fails.push(what); };
  await H.evaluate(() => onlineHost());
  await H.waitForFunction(() => /^HORN-/.test(Sock.code), null, { timeout: 8000 }).catch(() => {});
  const code = await H.evaluate(() => Sock.code); ok(/^HORN-/.test(code), 'the host has a room code: ' + code);
  await A.evaluate((c) => onlineJoin(c, 'Ann'), code); await B.evaluate((c) => onlineJoin(c.toLowerCase(), 'Bob', 4), code);
  await H.waitForFunction(() => VS.teams[0].m[1].name === 'ANN' && VS.teams[1].m[0].name === 'BOB', null, { timeout: 8000 }).catch(() => {});
  ok(await H.evaluate(() => VS.teams.map(t => t.m.map(m => m.bot ? '-' : m.name).join()).join('|')) === 'YOU,ANN,-,-|BOB,-,-,-', 'both are seated on the host');
  await H.evaluate(() => cmd('ready')); await A.evaluate(() => cmd('ready')); await B.evaluate(() => cmd('ready'));
  for (const pg of [H, A, B]) await pg.waitForFunction(() => phase === 'PLAY', null, { timeout: 15000 }).catch(() => {});
  ok(await A.evaluate(() => phase) === 'PLAY' && await B.evaluate(() => phase) === 'PLAY', 'everyone is in the maze');
  ok(await A.evaluate(() => grid.map(r => r.join('')).join('|')) === await H.evaluate(() => VS.grid0.join('|')), 'the joined adventurer built the same maze');
  await H.waitForTimeout(4500); await H.evaluate(() => { VS.t = VS_HEAD_MS + 1; enemies.forEach(e => { if (!e._human) { e.stunned = true; e.stunTimer = 9e9; } }); });
  const a0 = await H.evaluate(() => { const a = players.find(p => p.vs === VS.teams[0].m[1]); return a.rx + ',' + a.ry; });
  for (const k of ['d', 's', 'a', 'w']) { await A.keyboard.down(k); await H.waitForTimeout(500); await A.keyboard.up(k); }
  await H.waitForTimeout(700);
  const ah = await H.evaluate(() => { const a = players.find(p => p.vs === VS.teams[0].m[1]); return [a.rx / T, a.ry / T, T]; }), ac = await A.evaluate(() => [P.rx / T, P.ry / T, T]);
  ok(ah.join() !== a0, 'her keys moved her on the host'); ok(Math.hypot(ah[0] - ac[0], ah[1] - ac[1]) < 0.1, 'her screen has her where the host does (' + Math.hypot(ah[0] - ac[0], ah[1] - ac[1]).toFixed(2) + ' tiles apart; the tiles are ' + ah[2] + ' and ' + ac[2] + ' px)');
  const bh = await H.evaluate(() => { const e = enemies.find(x => x.vs === VS.teams[1].m[0]); return [e.rx / T, e.ry / T]; }), bc = await B.evaluate(() => [VS.myMino.rx / T, VS.myMino.ry / T, T]);
  ok(Math.hypot(bh[0] - bc[0], bh[1] - bc[1]) < 0.1, 'the joined Minotaur is where the host has it (its tiles are ' + bc[2] + ' px)'); ok(await B.evaluate(() => EXIT.r) === -99, 'and its device holds no exit');
  // a dropped line: the socket is killed under the adventurer, and she must come back to her seat
  const before = await A.evaluate(() => Net.c.n);
  await A.evaluate(() => { const w = Sock.ws; w.onclose = null; w.close(); Sock.ws = w; sockClosed(); });
  await A.waitForFunction(() => Sock.state === 'open', null, { timeout: 8000 }).catch(() => {}); await H.waitForTimeout(600);
  ok(await A.evaluate(() => Sock.state) === 'open' && await A.evaluate(() => Net.c.n) > before, 'a dropped line came back and the pictures flow');
  ok(await H.evaluate(() => VS.teams[0].m[1].name) === 'ANN', 'and she kept her seat');
  if (process.env.SHOTS) { await A.screenshot({ path: process.env.SHOTS + '/relay_A.png' }); await B.screenshot({ path: process.env.SHOTS + '/relay_B.png' }); }
  // the host leaves: the others are sent back to the title and told
  await H.evaluate(() => vsLeave());
  await A.waitForFunction(() => !vsMode, null, { timeout: 8000 }).catch(() => {}); await B.waitForFunction(() => !vsMode, null, { timeout: 8000 }).catch(() => {});
  ok(await A.evaluate(() => Sock.last && Sock.last.why) === 'host' && await B.evaluate(() => Sock.last && Sock.last.why) === 'host', 'the host left: both were told and sent back to the title');
  for (const [n, pg] of [['host', H], ['adventurer', A], ['Minotaur', B]]) ok(pg.errs.length === 0, 'no errors on the ' + n + ' page' + (pg.errs.length ? ': ' + pg.errs[0] : ''));
  await browser.close(); if (own) own.stop();
  console.log(fails.length ? 'FAILED: ' + fails.length : 'ALL GOOD over ' + url);
  process.exit(fails.length ? 1 : 0);
})();
