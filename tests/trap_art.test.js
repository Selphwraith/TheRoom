'use strict';
// trap_art.test.js: the imported trap art (docs/TRAP_ROOMS_DESIGN.md section 19): the files, the import script, TrapArt, and the blade that uses it.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

const ROOT = path.join(__dirname, '..');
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
  assertEq(Object.keys(man).sort().join(','), 'blade,hinge_door,vent');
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
  assertEq(JSON.stringify(g.eval('TrapArt.frame("blade","south")')), JSON.stringify({ sx: 10, sy: 5, w: 10, h: 36 }));
  assertEq(JSON.stringify(g.eval('TrapArt.frame("blade","north-east")')), JSON.stringify({ sx: 3 * 80 + 30, sy: 60, w: 10, h: 11 }));
  assertEq(JSON.stringify(g.eval('TrapArt.frame("blade","east")')), JSON.stringify({ sx: 160, sy: 0, w: 1, h: 1 }), 'an empty view is a 1 pixel stub, never a crash');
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
