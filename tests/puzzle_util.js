'use strict';
// Shared set up for the puzzle room tests (docs/HORNFALL_MASTER.md (TRAP_ROOMS_DESIGN) sections 21 and 22).
const { createGame } = require('./env');

// A maze at this tier with the demo rooms of one kind. Leaves helpers in the game: at(r,c) puts the player on a tile,
// tick(n) runs n frames of 16 ms, walkIn() seals the room the honest way (plaque tile, then one step past it), t (the
// first room) and st (its state).
function demoRoom(kind, seed, tier) {
  for (let s = seed; s < seed + 40; s++) {
    const g = createGame({ seed: s });
    g.eval(`_trapDemo=true; _trapDemoOnly='${kind}'; tier=${tier || 3}; totalRuns=0; initGame(); phase='PLAY';
      globalThis.at=function(r,c){ P.r=r;P.c=c;P.rx=tx(c);P.ry=ty(r); };
      globalThis.t=trapRooms[0]; globalThis.st=t&&t.st;
      globalThis.tick=function(n){ for(let k=0;k<n;k++) trapRoomsTick(16); };
      globalThis.walkIn=function(){ const e=st.entry, d=t.doors[0], inw={n:[1,0],s:[-1,0],w:[0,1],e:[0,-1]}[d.side];
        at(e[0],e[1]); trapRoomsTick(16); at(e[0]+inw[0],e[1]+inw[1]); trapRoomsTick(16); };
      globalThis._played=[]; globalThis.hear=function(){ playSoundAt=function(n,v,p,r,c,m,bp){ _played.push(bp==null?n:n+'@'+bp); }; };`);
    if (g.eval('trapRooms.length') > 0) return g;
  }
  throw new Error('no ' + kind + ' room in 40 seeds');
}
const room = g => JSON.parse(g.eval('JSON.stringify(trapRooms[0])'));
module.exports = { demoRoom, room, createGame };
