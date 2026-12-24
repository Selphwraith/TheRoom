'use strict';
// looks.test.js: horn colours and cloaks made in code (docs/HORNFALL_MASTER.md (VERSUS_REWARDS_DESIGN), slice R4).
// The fake page has no canvas, so the pixel work is tested on arrays; the pictures themselves were looked at in Chromium.
const fs = require('fs'), path = require('path');
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');
const { makeOnline } = require('./relayhub');
const KEY = 'labyrinth_versus_record', ROOT = path.join(__dirname, '..');
const rec = (g, people, bots, look) => g.storage.setItem(KEY, JSON.stringify({ v: 1, by: { [g.eval('vsRecId()')]: { people: Object.assign({ m: 0, w: 0, l: 0, d: 0, streak: 0, best: 0, esc: 0, free: 0, cap: 0, mvp: 0 }, people), bots: Object.assign({ m: 0, w: 0, l: 0, d: 0, streak: 0, best: 0, esc: 0, free: 0, cap: 0, mvp: 0 }, bots), look: look || null } } }));
// a 72 by 72 cell with a standing figure: a head (skin), a green body, brown legs down to the foot line
const FIG = `(function(){ const w=72,h=72,d=new Uint8ClampedArray(w*h*4), put=(x,y,c)=>{ const i=(y*w+x)*4; d[i]=c[0]; d[i+1]=c[1]; d[i+2]=c[2]; d[i+3]=255; };
  for(let y=11;y<27;y++) for(let x=30;x<42;x++) put(x,y,[200,150,110]);
  for(let y=27;y<46;y++) for(let x=28;x<44;x++) put(x,y,[40,90,50]);
  for(let y=46;y<60;y++) for(let x=30;x<42;x++) put(x,y,[90,60,30]);
  return {w,h,d}; })()`;

test('looks: what opens each one, from the record', () => {
  const g = createGame({ seed: 1 }); const open = () => g.eval('LOOK_LIST.filter(d=>lookOpen(d.slot,d.id)).map(d=>d.slot+":"+d.id).join()');
  assertEq(open(), '', 'nothing before a match');
  rec(g, {}, { m: 1, l: 1 }); assertEq(open(), 'c:forest', 'a match finished, won or not');
  rec(g, {}, { m: 5, w: 5, cap: 10 }); assertEq(open(), 'c:forest,c:crimson,c:royal,h:obsidian', 'wins and captures against bots count for these');
  rec(g, { m: 10, w: 10, best: 5, free: 15, cap: 25 }, {}); assertEq(open(), 'c:forest,c:crimson,c:royal,c:violet,c:gold,h:obsidian,h:jade,h:ember,h:frost,h:gold', 'everything');
  rec(g, {}, { m: 20, w: 20, best: 9 }); assert(!/gold|ember|frost/.test(open()), 'a run of wins against bots opens no gold');
  assert(g.eval('LOOK_LIST.every(d=>(d.slot==="c"?Looks.CLOAK:Looks.HORN)[d.id])'), 'every look on the list has its colours');
  assert(g.eval('Object.keys(Looks.CLOAK).every(k=>Looks.CLOAK[k][1][0]+Looks.CLOAK[k][1][1]+Looks.CLOAK[k][1][2]>90)'), 'no cloak is near black');
});

test('looks: choosing one is saved with the record, only an open one can be worn, and a finished match does not lose it', () => {
  const g = createGame({ seed: 2 }); rec(g, {}, { m: 2, w: 1 });
  assertEq(g.eval('JSON.stringify(lookSet("c","crimson"))'), '{"c":"crimson"}'); assertEq(g.eval('JSON.stringify(lookSet("h","gold"))'), '{"c":"crimson"}', 'gold horns are not open');
  assertEq(g.eval('JSON.stringify(lookSet("c","royal"))'), 'null', 'asking for a locked cloak takes the cloak off');
  g.eval('lookSet("c","forest")'); assertEq(g.eval('JSON.stringify(lookMine())'), '{"c":"forest"}');
  g.eval('vsRecAdd("w",[1,0,0],false,"bots")'); assertEq(g.eval('JSON.stringify(lookMine())'), '{"c":"forest"}', 'still worn after a match is written');
  assertEq(g.eval('JSON.stringify(lookClean({c:"crimson",h:"<b>",a:"white",x:1}))'), '{"c":"crimson"}', 'only ids there are come through');
  assertEq(g.eval('JSON.stringify(lookClean("x"))+JSON.stringify(lookClean({c:7}))'), 'nullnull');
  rec(g, {}, { m: 1 }, { c: 'gold' }); assertEq(g.eval('JSON.stringify(lookMine())'), 'null', 'a save that claims a locked look wears nothing');
});

test('looks: the screen lists them with what opens each, and a tap wears one or hides other players\' looks', () => {
  const g = createGame({ seed: 3 }); rec(g, {}, { m: 3, w: 1 }); g.eval('vsRecordScreen()'); let h = g.eval('document.getElementById("ov").innerHTML');
  assert(/LOOKS/.test(h) && /id="lk_c_crimson"/.test(h) && /id="lk_c_forest"/.test(h) && !/id="lk_c_royal"/.test(h), 'open ones are buttons'); assert(/🔒 ROYAL<br><span[^>]*>WIN 5 MATCHES/.test(h), 'a locked one says what opens it');
  assert(/🔒 GOLD<br><span[^>]*>5 WINS IN A ROW WITH PEOPLE/.test(h) && !/ARMOR/.test(h), 'horns too; no armour row');
  g.eval('lookTap("lk_c_crimson")'); assertEq(g.eval('JSON.stringify(lookMine())'), '{"c":"crimson"}'); g.eval('lookTap("lk_c_")'); assertEq(g.eval('lookMine()'), null, 'PLAIN takes it off');
  assertEq(g.eval('lookOthers()'), true); g.eval('lookTap("lk_others")'); assertEq(g.eval('lookOthers()'), false); assert(/OTHER PLAYERS' LOOKS: HIDDEN/.test(g.eval('document.getElementById("ov").innerHTML')));
  assert(/VERSUS RECORD AND LOOKS/.test(g.eval('versusBtnHTML()')));
});

test('looks: a cloak is drawn behind a figure that faces us, over one that faces away, and not on a falling one; a look never touches the head', () => {
  const g = createGame({ seed: 4 });
  const run = (dir, name, look) => JSON.parse(g.eval(`(function(){ const F=${FIG}, o=F.d.slice(); Looks.player(F.d,F.w,F.h,"${dir}","${name}",${JSON.stringify(look)},0,8,60);
    const px=(x,y)=>Array.from(F.d.slice((y*F.w+x)*4,(y*F.w+x)*4+4)); let head=0, changed=0; for(let i=0;i<F.d.length;i++) if(F.d[i]!==o[i]){ changed++; if(Math.floor(i/4/F.w)<26) head++; }
    return JSON.stringify({body:px(36,36),beside:px(24,44),far:px(8,44),leg:px(36,52),head,changed}); })()`));
  const red = p => p[0] > 90 && p[1] < 40, green = p => p[1] === 90;
  let r = run('south', 'walk', { c: 'crimson' }); assert(green(r.body), 'facing us: the body is in front'); assert(red(r.beside), 'the cloak shows beside it'); assertEq(r.far[3], 0, 'and not across the cell'); assertEq(r.head, 0, 'the head is untouched');
  r = run('north', 'walk', { c: 'crimson' }); assert(red(r.body) && red(r.leg), 'facing away: the cloak is over the back and the legs'); assertEq(r.head, 0);
  r = run('east', 'idle', { c: 'crimson' }); assert(red([r.beside[0], r.beside[1]]) , 'from the side it trails behind (to the west)');
  assertEq(run('south', 'death', { c: 'crimson' }).changed, 0, 'falling: none');
  assertEq(run('south', 'walk', { c: 'nosuch' }).changed, 0, 'an unknown id: plain'); assertEq(run('south', 'walk', {}).changed, 0);
  r = run('south', 'walk', { a: 'white' }); assert(r.body[0] > 120 && r.body[2] > 120 && r.leg[0] === 90 && r.head === 0, 'the armour recolour (kept for later) changes the cloth only');
});

test('looks: the horn masks of each sheet decode to one list of runs a cell, inside the cell, and only those pixels are recoloured', () => {
  const g = createGame({ seed: 5 }); g.context.atob = x => Buffer.from(x, 'base64').toString('binary'); const SH = {}; new Function('window', fs.readFileSync(path.join(ROOT, 'sprites/px/sheets.js'), 'utf8'))({ get PX_SHEETS() { return SH.v; }, set PX_SHEETS(v) { SH.v = v; } });
  assertEq(g.eval('Object.keys(Looks.HORN_SHEETS).join()'), 'minotaur,tactician,tactician_bomb,scout');
  for (const id of ['minotaur', 'tactician', 'tactician_bomb', 'scout']) {
    const win = {}; new Function('window', fs.readFileSync(path.join(ROOT, 'sprites/px/horns', id + '.js'), 'utf8'))(win); const o = win.PX_HORNS[id];
    const st = JSON.parse(g.eval(`(function(){ const hd=Looks.decode(${JSON.stringify(o)}); let px=0,bad=0,full=0; for(const c of hd.cells){ if(c.length) full++; for(let j=0;j<c.length;j+=3){ px+=c[j+2]; if(c[j]>=${SH.v[id].cell[1]}||c[j+1]+c[j+2]>${SH.v[id].cell[0]}||!c[j+2]) bad++; } } return JSON.stringify({n:hd.cells.length,cols:hd.cols,rows:hd.rows,px,bad,full}); })()`));
    assertEq(st.n, st.cols * st.rows, id + ': a list for every cell'); assertEq(st.bad, 0, id + ': every run inside its cell'); assert(st.px > 5000 && st.full > st.n * 0.3, id + ': horns were found (' + st.px + ' pixels in ' + st.full + ' cells)');
  }
  const out = JSON.parse(g.eval(`(function(){ const w=10,h=4,d=new Uint8ClampedArray(w*h*4).fill(100); for(let i=3;i<d.length;i+=4) d[i]=255; d[(1*w+5)*4+3]=0;
    Looks.mino(d,w,h,new Uint8Array([1,2,5]),{h:"gold"}); const px=(x,y)=>Array.from(d.slice((y*w+x)*4,(y*w+x)*4+4)); return JSON.stringify([px(1,1),px(2,1),px(6,1),px(7,1),px(2,2),px(5,1)]); })()`));
  assertEq(out[0].join(), '100,100,100,255', 'left of the run'); assert(out[1][0] > 150 && out[1][2] < 80, 'in the run: gold'); assert(out[2][0] > 150, 'to its end'); assertEq(out[3].join(), '100,100,100,255', 'and no further');
  assertEq(out[4].join(), '100,100,100,255', 'another row is left'); assertEq(out[5][3], 0, 'an empty pixel stays empty');
  assert(fs.existsSync(path.join(ROOT, 'scripts/make_horn_masks.py')), 'the script that makes them is in scripts/');
});

test('looks: who is drawn in one. Mine in a run of my own and on my Hunter Mode Minotaur; a bot never; plain where there is nothing to make one from', () => {
  const g = createGame({ seed: 6 }); rec(g, { m: 10, w: 10, best: 5 }, {}, { c: 'gold', h: 'ember' });
  assertEq(g.eval('JSON.stringify(lookOf(P))'), '{"c":"gold","h":"ember"}', 'my adventurer'); assertEq(g.eval('lookOf(enemies[0],true)'), null, 'the game\'s Minotaur is plain');
  assertEq(g.eval('lookOf({})'), null, 'nobody else');
  g.eval('highScore=45000; tier=5; syncProfileFromGame(); saveProfiles(); startHunterRun("classic")'); assertEq(g.eval('JSON.stringify(lookOf(enemies[0],true))'), '{"c":"gold","h":"ember"}', 'the Minotaur I steer'); assertEq(g.eval('lookOf(P)'), null, 'the prey is plain');
  assertEq(g.eval('Looks.frame(null,{},"idle",{c:"gold"})'), null, 'no sheet: plain'); assertEq(g.eval('Looks.frame({id:"player",img:{},L:{cell:[72,72],char:[30,49]}},{sx:0,sy:0,sw:72,sh:72,dir:"south",frame:0,n:1},"idle",{c:"nosuch"})'), null, 'an unknown look: plain');
  assertEq(g.eval('Looks.frame({id:"bruiser",img:{},L:{cell:[156,156],char:[76,101]}},{sx:0,sy:0,sw:156,sh:156,dir:"south",frame:0,n:1},"idle",{h:"gold"})'), null, 'a Minotaur with no horn masks (the Bruiser): plain');
  const v = createGame({ seed: 7 }); rec(v, {}, { m: 1 }, { c: 'forest' }); v.eval('vsStart({})'); v.eval('vsNextRound()');
  assertEq(v.eval('JSON.stringify(lookOf(players[0]))'), '{"c":"forest"}', 'my seat in versus'); assertEq(v.eval('lookOf(players[1])'), null, 'a bot teammate'); assertEq(v.eval('enemies.map(e=>lookOf(e,true)).join()'), ',,,', 'bot Minotaurs');
});

test('looks online: a joining device says what it wears, everyone is shown it, a rematch keeps it, and OTHER PLAYERS\' LOOKS hides it on my screen only', () => {
  const L = makeOnline(); const h = L.game(9800), a = L.game(9801), b = L.game(9802);
  rec(a, { m: 10, w: 10, best: 5 }, {}, { c: 'gold', h: 'frost' }); rec(h, {}, { m: 1, w: 1 }, { c: 'crimson' }); rec(b, {}, {}, { c: 'gold' }); // (BOB's save claims what he has not opened)
  h.eval('onlineHost({seats:["me"],names:["dana"],online:true})'); assert(L.until(() => /^HORN-/.test(h.eval('Sock.code')), 50)); const code = h.eval('Sock.code');
  a.eval(`onlineJoin("${code}","Ann")`); assert(L.until(() => a.eval('Net.c&&Net.c.seat') === 1, 300)); b.eval(`onlineJoin("${code}","Bob")`); assert(L.until(() => b.eval('Net.c&&Net.c.seat') === 2, 300)); L.run(20);
  const looks = g => g.eval('JSON.stringify([0,1,2,3].map(i=>cmdMember(i).look||null))');
  assertEq(looks(h), '[{"c":"crimson"},{"c":"gold","h":"frost"},null,null]', 'the host has each person\'s'); assertEq(looks(b), looks(h), 'and so has every joined device');
  a.eval('cmd("seat",{to:5})'); assert(L.until(() => a.eval('Cmd.me') === 5, 200)); L.run(10); assertEq(h.eval('JSON.stringify([cmdMember(1).look||null,cmdMember(5).look])'), '[null,{"c":"gold","h":"frost"}]', 'it moves with her seat');
  for (const g of [h, a, b]) g.eval('cmd("ready")'); assert(L.until(() => [h, a, b].every(g => g.eval('phase') === 'PLAY'), 600)); L.run(30);
  assertEq(h.eval('JSON.stringify(lookOf(players.find(p=>p.vs===cmdMember(0))))'), '{"c":"crimson"}', 'the host\'s adventurer');
  assertEq(h.eval('JSON.stringify(lookOf(enemies.find(e=>e.vs===cmdMember(5)),true))'), '{"c":"gold","h":"frost"}', 'her Minotaur, on the host');
  assertEq(b.eval('JSON.stringify(lookOf({lookSeat:5},true))'), '{"c":"gold","h":"frost"}', 'and on BOB\'s device, by her seat');
  assertEq(b.eval('JSON.stringify(lookOf(players.find(p=>p.lookSeat===0)))'), '{"c":"crimson"}', 'the host\'s adventurer on BOB\'s device');
  b.eval('lookOthersSet(false)'); assertEq(b.eval('lookOf(players.find(p=>p.lookSeat===0))'), null, 'hidden on his screen'); assertEq(h.eval('lookOthers()'), true, 'only his');
  h.eval('VS.rounds=1; vsEndRound("TIME")'); assert(L.until(() => a.eval('!!(VS&&VS.fin)'), 400)); h.eval('vsFinalSkip(); vsRematch()'); assert(L.until(() => a.eval('VS.round') === 0, 300)); L.run(10);
  assertEq(h.eval('JSON.stringify([cmdMember(0).look,cmdMember(5).look])'), '[{"c":"crimson"},{"c":"gold","h":"frost"}]', 'kept through PLAY AGAIN');
});
