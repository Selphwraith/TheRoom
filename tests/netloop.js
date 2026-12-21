'use strict';
// netloop.js: a pretend network for the tests (docs/HORNFALL_MASTER.md (MULTIPLAYER_DESIGN), step R3).
// It joins one hosting game and any number of joined games in this one process, and can make the line bad:
// delay, jitter and lost messages, all from a seeded dice so a failing test fails the same way twice.
const { createGame } = require('./env');

function mulberry32(a) { return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function makeLoop(opts) {
  const o = Object.assign({ delay: 0, jitter: 0, drop: 0, seed: 7 }, opts || {});
  const dice = mulberry32(o.seed);
  const L = { host: null, clients: {}, wire: [], now: 0, sent: 0, lost: 0, cut: {}, log: [], line: o };
  L.addHost = (g) => { L.host = g; return g; };
  L.addClient = (id, g) => { L.clients[id] = g; return g; };
  const post = (from, to, data) => {
    L.sent++;
    if (L.cut[from] || L.cut[to]) { L.lost++; return; }
    if (dice() < L.line.drop) { L.lost++; return; }
    L.wire.push({ at: L.now + L.line.delay + dice() * L.line.jitter, from, to, data });
  };
  const drain = (g, from) => { const out = JSON.parse(g.eval('JSON.stringify(Net.out.splice(0))')); for (const m of out) post(from, from === 'host' ? m.to : 'host', m.data); };
  // one frame of 16 ms for everyone
  L.frame = () => {
    L.now += 16;
    const all = [['host', L.host]].concat(Object.entries(L.clients));
    for (const [id, g] of all) {
      if (L.hidden && L.hidden[id]) { g.clock.advance(16); drain(g, id); continue; } // a page the browser has hidden: no frames, its timers still run
      if (L.slow && L.slow[id]) { // a phone that draws a frame in every n of ours (just turned, a bigger picture): the game clamps its frame time to 80 ms, and says the real time apart
        const n = L.slow[id]; g.clock.advance(16); L.slowN = L.slowN || {}; L.slowN[id] = (L.slowN[id] || 0) + 1;
        if (L.slowN[id] % n === 0) { if (g.eval('phase') === 'PLAY') g.eval('_rawDt=' + (16 * n) + '; update(' + Math.min(16 * n, 80) + ')'); g.eval('netTick()'); }
        drain(g, id); continue; }
      if (g.eval('phase') === 'PLAY') g.tick(16); else g.clock.advance(16);
      g.eval('netTick()'); drain(g, id);
    }
    const due = L.wire.filter(m => m.at <= L.now); L.wire = L.wire.filter(m => m.at > L.now);
    due.sort((a, b) => a.at - b.at);
    for (const m of due) {
      const g = m.to === 'host' ? L.host : L.clients[m.to]; if (!g) continue;
      L.log.push(m);
      g.eval('netIn(' + JSON.stringify(m.from) + ',' + JSON.stringify(m.data) + ')');
    }
  };
  L.run = (frames) => { for (let i = 0; i < frames; i++) L.frame(); };
  L.until = (fn, max) => { for (let i = 0; i < (max || 2000); i++) { if (fn()) return true; L.frame(); } return fn(); };
  return L;
}

// A hosting game at its first merchant stop, and one joined game per name
function makeMatch(opts) {
  const o = Object.assign({ hostSeed: 9100, seats: ['me'], sides: 'swap', join: ['Ann'], line: {} }, opts || {});
  const L = makeLoop(o.line);
  const host = L.addHost(createGame({ seed: o.hostSeed }));
  host.eval('gold=77; totalRuns=3; tier=1; score=5; vsStart(' + JSON.stringify({ seats: o.seats, sides: o.sides }) + '); netHost();');
  o.join.forEach((spec, i) => {
    const name = typeof spec === 'string' ? spec : spec.name, seat = typeof spec === 'string' ? undefined : spec.seat;
    const g = L.addClient('c' + (i + 1), createGame({ seed: o.hostSeed + 500 + i * 37 }));
    if (o.tiles && o.tiles[i]) g.eval('calcTile=function(){ return ' + o.tiles[i] + '; }; T=' + o.tiles[i] + ';'); // a screen whose tiles are another size
    g.eval('netJoin(' + JSON.stringify(name) + (seat === undefined ? '' : ',' + seat) + ')');
  });
  return L;
}

module.exports = { makeLoop, makeMatch };
