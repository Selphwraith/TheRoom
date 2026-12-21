'use strict';
// Hornfall relay: the rules of one room (docs/HORNFALL_MASTER.md (MULTIPLAYER_DESIGN), step R4).
// A room joins one hosting game and up to seven joined games and passes their text between them. It runs no game,
// keeps no account and stores nothing. This file knows nothing of Cloudflare or of sockets: whatever runs it
// (relay/worker.js on Cloudflare, relay/local.js on a PC, the tests) gives each connection an id and three things:
//   send(connId, text)   close(connId)   now()
// and tells the room what happens: hostOpen, joinOpen, message, closed, tick.
//
// What travels (always JSON text):
//   relay to host     {r:'room',code,token}   {r:'in',from,d}   {r:'join',id}   {r:'left',id}
//   host to relay     {m:[[to,text],...]}   (one message may carry several devices' text)   {r:'end'}
//   relay to joined   {r:'ok',id,token}   {d:text}   {r:'no',why}   {r:'end',why}
//   joined to relay   {d:text}   {r:'bye'}
//   either way        {r:'ping'} answered {r:'pong'}
const LIMITS = {
  MAX_JOINED: 7,          // a host and seven
  MAX_TEXT: 96 * 1024,    // one text, in characters
  JOINED_PER_S: 60,       // messages a second from one joined device
  HOST_PER_S: 120,        // and from the host (each may carry several texts)
  RESUME_MS: 6000,        // a dropped joined device may come back this long and keep its place
  HOST_GRACE_MS: 10000,   // a dropped host may come back this long before the room ends
  IDLE_MS: 10 * 60 * 1000,
  LIFE_MS: 2 * 60 * 60 * 1000
};
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // none that can be mistaken for another: no I, O, 0, 1
function newCode(rand) {
  const r = rand || Math.random; let s = '';
  for (let i = 0; i < 4; i++) s += CODE_CHARS[Math.floor(r() * CODE_CHARS.length)];
  return 'HORN-' + s;
}
function cleanCode(text) { // what a person typed, made into a code or ''
  const t = String(text || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^HORN/, '');
  if (t.length !== 4) return '';
  for (const ch of t) if (CODE_CHARS.indexOf(ch) < 0) return '';
  return 'HORN-' + t;
}
function newToken(rand) { const r = rand || Math.random; let s = ''; for (let i = 0; i < 16; i++) s += CODE_CHARS[Math.floor(r() * CODE_CHARS.length)]; return s; }

function makeRoom(code, io, limits) {
  const L = Object.assign({}, LIMITS, limits || {});
  const born = io.now();
  const room = { code: code, dead: false, why: '', host: null, joined: new Map(), byConn: new Map(), n: 0, lastAt: born, stats: { relayed: 0, refused: 0 } };
  const say = (conn, obj) => { if (conn != null) io.send(conn, JSON.stringify(obj)); };
  const shut = (conn) => { if (conn != null) { room.byConn.delete(conn); io.close(conn); } };
  // not too many messages a second from one connection
  const within = (who, perS) => { const now = io.now(); if (now - who.winAt >= 1000) { who.winAt = now; who.count = 0; } who.count++; return who.count <= perS; };

  room.end = (why) => {
    if (room.dead) return; room.dead = true; room.why = why;
    for (const m of room.joined.values()) { say(m.conn, { r: 'end', why: why }); shut(m.conn); }
    if (room.host) shut(room.host.conn);
    room.joined.clear();
  };
  // the host opens the room, or comes back to it with his token
  room.hostOpen = (conn, token) => {
    if (room.dead) return false;
    if (room.host) {
      if (!token || token !== room.host.token) return false; // the code is taken
      if (room.host.conn != null && room.host.conn !== conn) shut(room.host.conn);
      room.host.conn = conn; room.host.goneAt = 0;
    } else room.host = { conn: conn, token: newToken(io.rand), goneAt: 0, winAt: 0, count: 0 };
    room.byConn.set(conn, 'host'); room.lastAt = io.now();
    say(conn, { r: 'room', code: room.code, token: room.host.token });
    return true;
  };
  // a device joins, or comes back with its token and keeps its place
  room.joinOpen = (conn, token) => {
    if (room.dead || !room.host) { say(conn, { r: 'no', why: 'noroom' }); io.close(conn); return null; }
    if (token) for (const m of room.joined.values()) if (m.token === token) {
      if (m.conn != null && m.conn !== conn) shut(m.conn);
      m.conn = conn; m.goneAt = 0; room.byConn.set(conn, m.id);
      say(conn, { r: 'ok', id: m.id, token: m.token, back: 1 }); return m.id;
    }
    if (room.joined.size >= L.MAX_JOINED) { say(conn, { r: 'no', why: 'full' }); io.close(conn); return null; }
    const m = { id: 'c' + (++room.n), conn: conn, token: newToken(io.rand), goneAt: 0, winAt: 0, count: 0 };
    room.joined.set(m.id, m); room.byConn.set(conn, m.id); room.lastAt = io.now();
    say(conn, { r: 'ok', id: m.id, token: m.token });
    say(room.host.conn, { r: 'join', id: m.id });
    return m.id;
  };
  const drop = (m) => { room.joined.delete(m.id); if (m.conn != null) shut(m.conn); if (room.host) say(room.host.conn, { r: 'left', id: m.id }); };
  room.message = (conn, text) => {
    if (room.dead) return;
    const who = room.byConn.get(conn); if (!who) return;
    if (typeof text !== 'string' || text.length > L.MAX_TEXT) { room.stats.refused++; return; }
    let msg = null; try { msg = JSON.parse(text); } catch (e) { room.stats.refused++; return; }
    if (!msg || typeof msg !== 'object') { room.stats.refused++; return; }
    room.lastAt = io.now();
    if (msg.r === 'ping') { say(conn, { r: 'pong' }); return; }
    if (who === 'host') {
      if (msg.r === 'end') { room.end('host'); return; } // the host leaves on purpose: everyone is told at once
      if (!within(room.host, L.HOST_PER_S)) { room.stats.refused++; return; }
      if (!Array.isArray(msg.m)) return;
      for (const pair of msg.m.slice(0, 64)) {
        if (!Array.isArray(pair) || typeof pair[1] !== 'string' || pair[1].length > L.MAX_TEXT) continue;
        const m = room.joined.get(String(pair[0])); if (!m || m.conn == null) continue;
        say(m.conn, { d: pair[1] }); room.stats.relayed++;
      }
      return;
    }
    const m = room.joined.get(who); if (!m) return;
    if (msg.r === 'bye') { drop(m); return; } // he says goodbye: the host is told at once
    if (!within(m, L.JOINED_PER_S)) { room.stats.refused++; return; }
    if (typeof msg.d !== 'string') return;
    say(room.host.conn, { r: 'in', from: m.id, d: msg.d }); room.stats.relayed++; // stamped with who sent it: nobody can speak as another
  };
  // a connection closed without a goodbye: its place is kept a short while
  room.closed = (conn) => {
    const who = room.byConn.get(conn); if (!who) return; room.byConn.delete(conn);
    if (room.dead) return;
    if (who === 'host') { if (room.host && room.host.conn === conn) { room.host.conn = null; room.host.goneAt = io.now(); } return; }
    const m = room.joined.get(who); if (m && m.conn === conn) { m.conn = null; m.goneAt = io.now(); }
  };
  room.tick = () => {
    if (room.dead) return;
    const now = io.now();
    for (const m of Array.from(room.joined.values())) if (m.conn == null && now - m.goneAt > L.RESUME_MS) drop(m);
    if (room.host && room.host.conn == null && now - room.host.goneAt > L.HOST_GRACE_MS) return room.end('host');
    if (now - room.lastAt > L.IDLE_MS) return room.end('idle');
    if (now - born > L.LIFE_MS) return room.end('old');
  };
  room.people = () => 1 + room.joined.size;
  return room;
}

const api = { LIMITS: LIMITS, CODE_CHARS: CODE_CHARS, newCode: newCode, cleanCode: cleanCode, makeRoom: makeRoom };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof globalThis !== 'undefined') globalThis.HornfallRelay = api;
