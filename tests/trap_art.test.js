'use strict';
// trap_art.test.js: the imported trap art (docs/HORNFALL_MASTER.md (TRAP_ROOMS_DESIGN) section 19): the files, the import script, TrapArt, and the blade that uses it.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

const ROOT = path.join(__dirname, '..');
const TRAP_STRIPS = { blade: 80, hinge_door: 128, vent: 64, boulder: 128, flag_plain: 64, flag_cracked: 64, flag_crumble: 64, flag_hollow: 64, plate_idle: 64, plate_pressed: 64, statue_sun: 64, statue_moon: 64, statue_star: 64, statue_eye: 64 };
const png = f => { const b = fs.readFileSync(path.join(ROOT, 'sprites/traps', f)); return { sig: b.slice(0, 8).toString('hex'), w: b.readUInt32BE(16), h: b.readUInt32BE(20), color: b[25] }; };

test('trap art: the three strips are in sprites/traps under the game names, 8 rotations each, with their zips kept', () => {
  const want = { blade: 80, hinge_door: 128, vent: 64 };
  const man = JSON.parse(fs.readFileSync(path.join(ROOT, 'sprites/traps/traps.json'), 'utf8'));
  for (const [name, cell] of Object.entries(want)) {
    const p = png(name + '.png');
    assertEq(p.sig, '89504e470d0a1a0a', name + ' is a PNG');
    assertEq(p.w, cell * 8, name + ' is 8 cells wide'); assertEq(p.h, cell, name + ' is one cell tall');
    assertEq(p.color, 6, name + ' has an alpha channel (RGBA)');
    assertEq(man[name].cell, cell); assertEq(man[name].frames, 8);
    assertEq(man[name].dirs.join(','), 'south,south-east,east,north-east,north,north-west,west,south-west');
    assert(fs.existsSync(path.join(ROOT, 'pixellab/traps', man[name].from)), name + ': the original zip is kept');
  }
  assertEq(Object.keys(man).sort().join(','), Object.keys(TRAP_STRIPS).sort().join(','), 'every strip is in the manifest, and nothing else');
});

// the eleven strips of the second import (section 24): name -> cell size
const NEW_STRIPS = { boulder: 128, flag_plain: 64, flag_cracked: 64, flag_crumble: 64, flag_hollow: 64, plate_idle: 64, plate_pressed: 64, statue_sun: 64, statue_moon: 64, statue_star: 64, statue_eye: 64 };

test('trap art: the second import (boulder, four flagstones, two plates, four statues) is in place, 8 rotations each, zips kept', () => {
  const man = JSON.parse(fs.readFileSync(path.join(ROOT, 'sprites/traps/traps.json'), 'utf8'));
  for (const [name, cell] of Object.entries(NEW_STRIPS)) {
    const p = png(name + '.png');
    assertEq(p.sig, '89504e470d0a1a0a', name + ' is a PNG');
    assertEq(p.w, cell * 8, name + ' is 8 cells wide'); assertEq(p.h, cell, name + ' is one cell tall');
    assertEq(p.color, 6, name + ' has an alpha channel');
    assertEq(man[name].cell, cell);
    assert(fs.existsSync(path.join(ROOT, 'pixellab/traps', man[name].from)), name + ': the original zip is kept');
  }
  const g = createGame({ seed: 9101 });
  for (const [name, cell] of Object.entries(NEW_STRIPS)) assertEq(g.eval('TrapArt.SPEC.' + name + '.cell'), cell, name + ': the game knows its cell size');
});

test('trap art: the import script finds sprites/traps in step with the zips', () => {
  let out;
  try { out = execFileSync('python3', ['-I', path.join(ROOT, 'scripts/import_trap_art.py'), '--check'], { encoding: 'utf8' }); }
  catch (e) { if (e.code === 'ENOENT') return; throw new Error('out of date: run python3 scripts/import_trap_art.py\n' + (e.stdout || '')); }
  assert(/ok/.test(out), out);
});

// a game whose Image we hold, and whose canvas can be read back
function boot() {
  const g = createGame({ seed: 9100 });
  g.eval(`globalThis._imgs=[]; Image=function(){ _imgs.push(this); this.onload=null; this.onerror=null; this.width=640; this.height=80; };
    globalThis._calls=[]; for(const f of ['drawImage','translate','rotate','scale','save','restore','clip','rect','beginPath']) ctx[f]=function(){ _calls.push([f].concat([].slice.call(arguments).filter(a=>typeof a==='number'))); };
    delete TrapArt._reg.blade; delete TrapArt._reg.vent;`);
  return g;
}
// loads the strip: frame 0 has pixels at x 10..19, y 5..40 of its cell, frame 3 at 30..39 x 60..70, the others none
function load(g, name, cell) {
  g.eval(`(function(){
    const W=${cell * 8}, Hh=${cell}, data=new Uint8ClampedArray(W*Hh*4);
    function put(f,x0,x1,y0,y1){ for(let y=y0;y<=y1;y++) for(let x=x0;x<=x1;x++) data[(y*W+f*${cell}+x)*4+3]=255; }
    put(0,10,19,5,40); put(3,30,39,60,70);
    document.createElement=function(){ return { width:0,height:0,getContext:function(){ return { drawImage:function(){}, getImageData:function(){ return {data:data}; } }; } }; };
    TrapArt.want(${JSON.stringify(name)});
    const im=_imgs[_imgs.length-1]; im.width=W; im.height=Hh; im.onload();
  })()`);
}

test('trap art: nothing is drawn, and nothing breaks, until a picture has loaded', () => {
  const g = boot();
  assertEq(g.eval('TrapArt.draw("blade","south",10,10,{h:50})'), false);
  assertEq(g.eval('TrapArt.ready("blade")'), false);
  assertEq(g.eval('TrapArt.draw("no_such_art","south",0,0)'), false);
  assertEq(g.eval('_imgs.length'), 1, 'one request, however often it is asked');
  g.eval('TrapArt.want("blade"); TrapArt.want("blade");');
  assertEq(g.eval('_imgs.length'), 1);
  assertEq(g.eval('_imgs[0].src'), 'sprites/traps/blade.png', 'the picture comes from sprites/traps');
});

test('trap art: a loaded strip is cut into 8 views, each trimmed to its own pixels', () => {
  const g = boot(); load(g, 'blade', 80);
  assertEq(g.eval('TrapArt.ready("blade")'), true);
  assertEq(JSON.stringify(g.eval('TrapArt.frame("blade","south")')), JSON.stringify({ sx: 10, sy: 5, w: 10, h: 36, ox: 10, oy: 5 }));
  assertEq(JSON.stringify(g.eval('TrapArt.frame("blade","north-east")')), JSON.stringify({ sx: 3 * 80 + 30, sy: 60, w: 10, h: 11, ox: 30, oy: 60 }));
  assertEq(JSON.stringify(g.eval('TrapArt.frame("blade","east")')), JSON.stringify({ sx: 160, sy: 0, w: 1, h: 1, ox: 0, oy: 0 }), 'an empty view is a 1 pixel stub, never a crash');
  assertEq(g.eval('TrapArt.frame("blade","up")'), null, 'only the 8 compass names');
});

test('trap art: draw scales the trimmed view to the height asked, turns it about the pivot and keeps the pixels crisp', () => {
  const g = boot(); load(g, 'blade', 80);
  g.eval('_calls.length=0; ctx.imageSmoothingEnabled=true;');
  assertEq(g.eval('TrapArt.draw("blade","south",100,200,{h:72,rot:Math.PI/2,pivot:[0.5,0]})'), true);
  const calls = g.eval('JSON.stringify(_calls)');
  const c = JSON.parse(calls);
  assertEq(JSON.stringify(c[0]), JSON.stringify(['save']));
  assertEq(JSON.stringify(c.find(x => x[0] === 'translate')), JSON.stringify(['translate', 100, 200]));
  assertEq(c.find(x => x[0] === 'rotate')[1], Math.PI / 2);
  const di = c.find(x => x[0] === 'drawImage');
  // source rect 10,5,10,36; scale 72/36 = 2; width 20, height 72; pivot x 0.5 -> -10, y 0 -> 0
  assertEq(JSON.stringify(di.slice(1)), JSON.stringify([10, 5, 10, 36, -10, -0, 20, 72]));
  assertEq(c[c.length - 1][0], 'restore');
  assertEq(g.eval('ctx.imageSmoothingEnabled'), false, 'smoothing off while drawing (restored by the real canvas on restore)');
  g.eval('_calls.length=0; TrapArt.draw("blade","south",0,0,{flip:true})');
  assert(g.eval('_calls.some(c=>c[0]==="scale"&&c[1]===-1&&c[2]===1)'), 'flip mirrors across the vertical axis');
});

test('trap art: the blades use the picture when it is there and their drawn bar when it is not, both without error', () => {
  const g = boot();
  g.eval(`_trapDemo=true; _trapDemoOnly='blades'; tier=3; totalRuns=0; initGame(); phase='PLAY';`);
  assert(g.eval('trapRooms.length') > 0);
  // not loaded: a bar is filled, no picture
  g.eval(`var t=trapRooms[0], st=t.st; for(const b of st.blades) b.t=st.open+st.tell+st.out+10; _calls.length=0; var fr=0; ctx.fillRect=function(){ fr++; }; bladesDraw(t);`);
  assertEq(g.eval('_calls.filter(c=>c[0]==="drawImage").length'), 0);
  assert(g.eval('fr')>0, 'drawn shape');
  // loaded: one picture per blade that is out, clipped to the hallway
  load(g, 'blade', 80);
  g.eval(`_calls.length=0; bladesDraw(t);`);
  assertEq(g.eval('_calls.filter(c=>c[0]==="drawImage").length'), g.eval('st.blades.length'), 'one picture per blade');
  assert(g.eval('_calls.some(c=>c[0]==="clip")'), 'the part inside the slot is hidden');
  // a blade still in its slot (open, not telling) draws nothing at all
  g.eval(`for(const b of st.blades) b.t=5; _calls.length=0; bladesDraw(t);`);
  assertEq(g.eval('_calls.filter(c=>c[0]==="drawImage").length'), 0);
});

// ---- the second import in use (section 24): a recorder stands in for TrapArt.draw and says what each room asked for
function rec(g) {
  g.eval(`globalThis._rec=[]; TrapArt.draw=function(n,d,x,y,o){ _rec.push({n:n,d:d,o:o}); return true; }; TrapArt.ready=function(){ return true; }; TrapArt.want=function(){};`);
}
function demo(g, kind, tierN) {
  g.eval(`_trapDemo=true; _trapDemoOnly=${JSON.stringify(kind)}; tier=${tierN || 3}; totalRuns=0; initGame(); for(let k=0;k<30&&!trapRooms.length;k++) initGame(); phase='PLAY';`); // a wide hallway does not fit every maze: try the next
  assert(g.eval('trapRooms.length') > 0, kind + ' placed');
}

test('trap art: the pitfall draws a flagstone on every tile, and the cracked and the hollow-but-cracked look the same', () => {
  const g = createGame({ seed: 9102 }); demo(g, 'pitfall'); rec(g);
  g.eval(`var t=trapRooms[0], st=t.st; st.tiles.forEach((x,i)=>{ if(i===0) x.k=2; if(i===1) x.k=1; if(i===2) x.k=3; x.t=100; if(i===3) x.k=4; }); _rec.length=0; pitfallDraw(t);`);
  const cells = g.eval('(trapRooms[0].r1-trapRooms[0].r0+1)*(trapRooms[0].c1-trapRooms[0].c0+1)');
  assertEq(g.eval('_rec.length'), cells, 'one flagstone per tile of the room');
  const names = g.eval('JSON.stringify(_rec.map(x=>x.n))');
  assert(/flag_hollow/.test(names) && /flag_crumble/.test(names) && /flag_plain/.test(names) && /flag_cracked/.test(names), 'all four kinds drawn');
  // k 1 (solid, cracked) and k 2 (hollow, cracked) must be the same picture: the dust is the tell
  g.eval(`st.tiles.forEach(x=>{ if(x.k===0) x.k=1; }); var a=st.tiles.find(x=>x.k===1); a.k=2; _rec.length=0; pitfallDraw(t); var nm2=_rec.map(x=>x.n).filter(n=>n==='flag_cracked').length; a.k=1; _rec.length=0; pitfallDraw(t); var nm1=_rec.map(x=>x.n).filter(n=>n==='flag_cracked').length;`);
  assertEq(g.eval('nm1'), g.eval('nm2'), 'solid and hollow cracked tiles are drawn alike');
});

test('trap art: the pitfall falls back to its drawn seams when the picture is not there', () => {
  const g = createGame({ seed: 9103 }); demo(g, 'pitfall');
  g.eval(`var t=trapRooms[0]; _calls=[]; var n=0; ctx.strokeRect=function(){ n++; }; pitfallDraw(t);`);
  assert(g.eval('n') > 0, 'seams are drawn');
});

test('trap art: each statue shows the view nearest its facing, through a turn too, in its own sign', () => {
  const g = createGame({ seed: 9104 }); demo(g, 'statues'); rec(g);
  g.eval(`var t=trapRooms[0], st=t.st; st.statues.forEach((s,i)=>{ s.d=i%4; s.turn=0; }); _rec.length=0; statuesDraw(t);`);
  const got = JSON.parse(g.eval('JSON.stringify(_rec.map(x=>[x.n,x.d]))'));
  const sts = JSON.parse(g.eval('JSON.stringify(trapRooms[0].st.statues.map(s=>[s.g,s.d]))'));
  const ART = ['statue_sun', 'statue_moon', 'statue_star', 'statue_eye'], VIEW = ['north', 'east', 'south', 'west'];
  assertEq(got.length, sts.length);
  sts.forEach((s, i) => { assertEq(got[i][0], ART[s[0]], 'the sign picks the statue'); assertEq(got[i][1], VIEW[s[1]], 'the facing picks the view'); });
  // halfway through a quarter turn it shows an in-between view (a diagonal)
  g.eval(`st.statues[0].d=1; st.statues[0].turn=STATUE_TURN_MS*0.5; _rec.length=0; statuesDraw(t);`);
  assert(/-/.test(g.eval('_rec[0].d')), 'a diagonal view mid turn, got ' + g.eval('_rec[0].d'));
});

test('trap art: the arrow wall and the rolling stone use the plate pictures, raised when ready and sunk when pressed', () => {
  let g = createGame({ seed: 9105 }); demo(g, 'arrow_wall'); rec(g);
  g.eval(`var t=trapRooms[0], st=t.st; st.plates.forEach(p=>{ p.t=-1; p.cd=0; }); _rec.length=0; arrowWallDraw(t);`);
  assertEq(g.eval('_rec.length'), g.eval('st.plates.length'), 'one picture per plate');
  assert(g.eval('_rec.every(x=>x.n==="plate_idle")'), 'ready plates are raised');
  g.eval(`st.plates.forEach(p=>{ p.cd=1000; }); _rec.length=0; arrowWallDraw(t);`);
  assert(g.eval('_rec.every(x=>x.n==="plate_pressed")'), 'a reloading plate is sunk');
  g = createGame({ seed: 9106 }); demo(g, 'rolling_stone'); rec(g);
  g.eval(`var t=trapRooms[0], st=t.st; st.cd=0; st.stone=null; _rec.length=0; stoneDraw(t);`);
  assertEq(g.eval('_rec.filter(x=>x.n==="plate_idle").length'), 2, 'two lane tiles, two plates');
  g.eval(`st.cd=5000; _rec.length=0; stoneDraw(t);`);
  assertEq(g.eval('_rec.filter(x=>x.n==="plate_pressed").length'), 2);
});

test('trap art: the boulder runs through its 8 views as it rolls, and is a drawn ball without the picture', () => {
  const g = createGame({ seed: 9107 }); demo(g, 'rolling_stone'); rec(g);
  g.eval(`var t=trapRooms[0], st=t.st, lo=(st.axis==='h'?t.c0:t.r0)*T; st.stone={ph:'roll',pos:lo+T*3,dir:1,from:0,end:1e9,t:0}; var seen={}; for(let i=0;i<60;i++){ st.stone.pos+=T*0.1; _rec.length=0; stoneDraw(t); const b=_rec.find(x=>x.n==='boulder'); if(b) seen[b.d]=1; }`);
  assertEq(g.eval('Object.keys(seen).length'), 8, 'all 8 views get used');
  const g2 = createGame({ seed: 9108 }); demo(g2, 'rolling_stone');
  g2.eval(`var t=trapRooms[0], st=t.st, lo=(st.axis==='h'?t.c0:t.r0)*T; st.stone={ph:'roll',pos:lo+T*3,dir:1,from:0,end:1e9,t:0}; var n=0; ctx.arc=function(){ n++; }; stoneDraw(t);`);
  assert(g2.eval('n') > 0, 'the drawn ball is the fallback');
});
