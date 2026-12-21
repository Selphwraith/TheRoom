'use strict';
// relayhub.js: the relay's rooms (relay/room.js) behind pretend web sockets, all in this one process, for the tests.
// A game is given hub.WS as its socket class; what it sends goes through a real room, in order, when hub.pump() runs.
const relay = require('../relay/room.js');
const { createGame } = require('./env');

function makeHub(limits) {
  const hub = { now: 1000, rooms: new Map(), conns: new Map(), queue: [], n: 0, sockets: [], up: true };
  const io = {
    now: () => hub.now,
    send: (c, text) => { const w = hub.conns.get(c); hub.queue.push(() => { if (w && w.readyState === 1 && w.onmessage) w.onmessage({ data: text }); }); }, // (the socket is looked up now: a send and then a close arrive in that order, as on a real socket)
    close: (c) => { const w = hub.conns.get(c); hub.conns.delete(c); if (w) hub.queue.push(() => { if (w.readyState !== 3) { w.readyState = 3; if (w.onclose) w.onclose({}); } }); }
  };
  hub.WS = class FakeWS {
    constructor(url) {
      this.url = url; this.readyState = 0; this.id = ++hub.n; hub.sockets.push(this);
      hub.queue.push(() => {
        if (!hub.up) { this.readyState = 3; if (this.onclose) this.onclose({}); return; } // the relay cannot be reached
        const u = new URL(url), parts = u.pathname.split('/').filter(Boolean), token = u.searchParams.get('t') || '';
        let kind = parts[0], code = '';
        if (kind === 'new') { do { code = relay.newCode(); } while (hub.rooms.has(code) && !hub.rooms.get(code).dead); kind = 'host'; } else code = relay.cleanCode(parts[1]);
        let room = hub.rooms.get(code); const live = room && !room.dead;
        if (!code || (kind === 'host' && parts[0] !== 'new' && !live)) { this.readyState = 3; if (this.onclose) this.onclose({}); return; }
        this.readyState = 1; hub.conns.set(this.id, this);
        if (!live) { if (kind !== 'host') { io.send(this.id, JSON.stringify({ r: 'no', why: 'noroom' })); io.close(this.id); return; } room = relay.makeRoom(code, io, limits); hub.rooms.set(code, room); }
        this.room = room;
        if (kind === 'host') { if (!room.hostOpen(this.id, token)) io.close(this.id); } else room.joinOpen(this.id, token);
      });
    }
    send(text) { if (this.readyState !== 1) return; const room = this.room, id = this.id; hub.queue.push(() => { if (room) room.message(id, text); }); }
    close() { if (this.readyState === 3) return; this.readyState = 3; const room = this.room, id = this.id; hub.queue.push(() => { if (room) room.closed(id); hub.conns.delete(id); if (this.onclose) this.onclose({}); }); }
  };
  hub.pump = () => { for (let i = 0; i < 100000 && hub.queue.length; i++) hub.queue.shift()(); };
  hub.tick = (ms) => { hub.now += ms; for (const [code, room] of hub.rooms) { room.tick(); if (room.dead) hub.rooms.delete(code); } hub.pump(); };
  // a line that drops without a goodbye (a phone changing networks): the socket dies on both ends
  hub.cut = (ws) => { if (ws.readyState === 3) return; ws.readyState = 3; if (ws.room) ws.room.closed(ws.id); hub.conns.delete(ws.id); if (ws.onclose) ws.onclose({}); };
  return hub;
}

// Games joined through the hub. frame(): 16 ms for every game and for the relay.
function makeOnline(limits) {
  const hub = makeHub(limits); const L = { hub: hub, games: [] };
  L.game = (seed) => { const g = createGame({ seed }); g.context.__WS = hub.WS; g.eval('Net.WS=__WS; Net.relayUrl="ws://relay.test"; gold=77; totalRuns=3; tier=1; score=5;'); L.games.push(g); return g; };
  L.frame = () => { for (const g of L.games) { if (g.eval('phase') === 'PLAY') g.tick(16); else g.clock.advance(16); g.eval('netTick()'); } hub.pump(); hub.tick(16); };
  L.run = (n) => { for (let i = 0; i < n; i++) L.frame(); };
  L.until = (fn, max) => { for (let i = 0; i < (max || 2000); i++) { if (fn()) return true; L.frame(); } return fn(); };
  L.sock = (g) => hub.sockets.filter(w => w.readyState === 1).find(w => g.eval('Sock.ws&&Sock.ws.id') === w.id);
  return L;
}
module.exports = { makeHub, makeOnline };
