'use strict';
// pressures.test.js: the climb past Tier V (docs/HORNFALL_MASTER.md (ENDLESS_CLIMB_DESIGN), sections 3 and 12).
// The ladder, the framework (registerPressure, hooks, save and restore, the route check) and the first five
// pressures, which were the Ascension rites.
const { createGame, makeStorage } = require('./env');
const { test, assert, assertEq } = require('./t');

const at = (g, d) => g.eval(`pressuresAtDepth(${d}).map(p=>p.id+p.s).join(',')`);
const on = (g) => g.eval(`activePressures.map(p=>p.id+p.s).join(',')`);
const run = (g, runs, tier = 5) => { g.eval(`tier=${tier}; totalRuns=${runs}; initGame()`); return g; };

test('ladder: depth is 0 before 25 escapes, then one step every 5', () => {
  const g = createGame({ seed: 1 });
  const d = r => g.eval(`pressureDepth(${r})`);
  assertEq([0, 24, 25, 29, 30, 34, 35, 100].map(d).join(','), '0,0,1,1,2,2,3,16');
});

test('ladder: one more each step, three at most, the oldest gives way, then round again one strength up', () => {
  const g = createGame({ seed: 2 });
  assertEq(at(g, 0), '');
  assertEq(at(g, 1), 'fading1');
  assertEq(at(g, 2), 'fading1,veiled1');
  assertEq(at(g, 3), 'fading1,veiled1,fogmem1');
  assertEq(at(g, 4), 'veiled1,fogmem1,quiet1');
  assertEq(at(g, 5), 'fogmem1,quiet1,walls1');
  assertEq(at(g, 7), 'walls1,lockdown1,hounds1');
  assertEq(at(g, 11), 'movexit1,wmem1,twin1');
  assertEq(at(g, 13), 'twin1,swift1,sealed1');
  assertEq(at(g, 14), 'swift1,sealed1,fading2');
  assertEq(at(g, 16), 'fading2,veiled2,fogmem2');
  assertEq(at(g, 27), 'swift2,sealed1,fading3', 'a pressure with one strength stays at it');
  assertEq(at(g, 39), 'twin2,swift3,sealed1');
});

test('ladder: at every depth the set is three or fewer, all different, strengths in range, and always the same', () => {
  const g = createGame({ seed: 3 });
  const h = createGame({ seed: 77 });
  for (let d = 1; d <= 120; d++) {
    const set = JSON.parse(g.eval(`JSON.stringify(pressuresAtDepth(${d}))`));
    assert(set.length >= 1 && set.length <= 3, 'depth ' + d + ': ' + set.length);
    assertEq(new Set(set.map(p => p.id)).size, set.length, 'depth ' + d + ' repeats one');
    for (const p of set) assert(p.s >= 1 && p.s <= g.eval(`PRESSURES.${p.id}.max`), 'depth ' + d + ' ' + p.id + p.s);
    assertEq(at(h, d), set.map(p => p.id + p.s).join(','), 'depth ' + d + ' differs between two games');
    if (d >= 40) { assertEq(set.length, 3); for (const p of set) assertEq(p.s, g.eval(`PRESSURES.${p.id}.max`), 'full strength past the third round'); }
  }
  // past the third round the three change from step to step
  const seen = new Set(); for (let d = 40; d <= 110; d++) seen.add(at(g, d).split(',').sort().join(','));
  assert(seen.size >= 5, 'different combinations: ' + seen.size);
});

test('ladder: a run gets its set from the escape count, and nothing before 25 escapes or below Tier V', () => {
  const g = createGame({ seed: 4 });
  assertEq(on(run(g, 24)), '');
  assertEq(on(run(g, 25)), 'fading1');
  assertEq(on(run(g, 29)), 'fading1');
  assertEq(on(run(g, 30)), 'fading1,veiled1');
  assertEq(on(run(g, 47)), 'fogmem1,quiet1,walls1');
  assertEq(on(run(g, 87)), 'twin1,swift1,sealed1');
  assertEq(on(run(g, 40, 4)), '', 'Tier IV');
});

test('ladder: never in the Daily, the Siege or Hunter Mode, even when forced', () => {
  const g = createGame({ seed: 5 });
  g.eval('tier=5; totalRuns=47; highScore=30000; syncProfileFromGame(); saveProfiles();');
  g.eval('startDailyRun()'); assertEq(on(g), '', 'daily');
  const h = createGame({ seed: 6 });
  h.eval('tier=5; totalRuns=47; highScore=30000; syncProfileFromGame(); saveProfiles(); _pressureForced=[{id:"twin",s:2}];');
  h.eval('startDailyRun()'); assertEq(on(h), '', 'daily, forced');
  const e = createGame({ seed: 7 });
  e.eval('tier=5; totalRuns=47; highScore=30000; syncProfileFromGame(); saveProfiles(); _pressureForced=[{id:"twin",s:2}];');
  assertEq(e.eval('startEndlessRun()'), true); assertEq(on(e), '', 'siege');
  const t = createGame({ seed: 8 });
  t.eval('tier=5; totalRuns=47; hunterMode=true; initGame()'); assertEq(on(t), '', 'hunter mode');
});

test('ladder: with nothing on the maze is the one it was, and no random draw is spent', () => {
  const a = createGame({ seed: 9 }), b = createGame({ seed: 9 });
  a.eval('tier=5; totalRuns=24; initGame()');
  b.eval('pressureSetup=function(){ activePressures=[]; }; tier=5; totalRuns=24; initGame()');
  assertEq(a.eval('JSON.stringify(grid)'), b.eval('JSON.stringify(grid)'));
  // fading light and veiled mines change no placement either
  const c = createGame({ seed: 10 }), d = createGame({ seed: 10 });
  c.eval('tier=5; totalRuns=30; initGame()');
  d.eval('pressureSetup=function(){ activePressures=[]; }; tier=5; totalRuns=30; initGame()');
  assertEq(c.eval('JSON.stringify([grid,items.map(i=>[i.type,i.r,i.c]),enemies.map(e=>[e.variant,e.r,e.c])])'),
    d.eval('JSON.stringify([grid,items.map(i=>[i.type,i.r,i.c]),enemies.map(e=>[e.variant,e.r,e.c])])'));
});

test('forced: ?pressures= gives exactly those, at the strengths asked, clamped to what each has', () => {
  const g = createGame({ seed: 11 });
  g.eval('_pressureForced=[{id:"fading",s:3},{id:"sealed",s:3},{id:"nosuch",s:1}]; tier=1; totalRuns=0; initGame()');
  assertEq(on(g), 'fading3,sealed1');
});

test('fading light: sight shrinks with play time, by strength, to its cap, and a pause does not count', () => {
  for (const [s, rate, cap] of [[1, 0.02, 2.5], [2, 0.03, 3], [3, 0.04, 3.5]]) {
    const g = createGame({ seed: 20 + s });
    g.eval(`_pressureForced=[{id:"fading",s:${s}}]; tier=5; totalRuns=25; initGame()`);
    g.clearEnemies();
    const base = g.eval('fogBonus()');
    g.eval('P.hp=9; for(let i=0;i<50;i++) pressureTick(1000)'); // 50 s of play
    const mid = g.eval('fogBonus()');
    assert(Math.abs((base - mid) - 50 * rate) < 1e-6, `strength ${s}: lost ${base - mid} in 50 s`);
    g.eval('for(let i=0;i<600;i++) pressureTick(1000)');
    assert(Math.abs((base - g.eval('fogBonus()')) - cap) < 1e-6, `strength ${s}: the cap`);
  }
  const g = createGame({ seed: 24 });
  g.eval('_pressureForced=[{id:"fading",s:1}]; initGame()'); g.clearEnemies();
  for (let i = 0; i < 30; i++) g.tick(16);
  const ms = g.eval('pressureGet("fading").st.ms');
  assert(ms > 300, 'the real loop counts it: ' + ms);
  g.eval('pauseOpen=true'); for (let i = 0; i < 30; i++) g.tick(16);
  assertEq(g.eval('pressureGet("fading").st.ms'), ms, 'not while paused');
});

test('fading light: however the dark is stacked, the sight floor holds', () => {
  const g = createGame({ seed: 25 });
  g.eval('_pressureForced=[{id:"fading",s:3}]; initGame()');
  g.eval('runContracts=[contractById("darkness")]; for(let i=0;i<600;i++) pressureTick(1000)');
  assertEq(g.eval('fogBonus()'), g.eval('FOG_BONUS_MIN'));
  assert(g.eval('FOG_OUTER_TILES+FOG_BONUS_MIN') >= 3, 'he still sees three tiles');
});

test('twin wardens: one more hunter, two at strength II', () => {
  for (const s of [1, 2]) {
    const g = createGame({ seed: 30 + s });
    g.eval(`_pressureForced=[{id:"twin",s:${s}}]; tier=5; totalRuns=25; initGame()`);
    assertEq(g.eval('enemies.length'), g.eval('TIERS[5].minos') + s);
  }
});

test('swift death: quicker by strength, never past the speed ceiling, never a Scout that is already quicker', () => {
  const g = createGame({ seed: 33 });
  g.eval('tier=5; totalRuns=25; initGame()');
  const MIN = g.eval('HUNTER_MIN_MS');
  for (const [s, m] of [[1, 0.85], [2, 0.80], [3, 0.75]]) for (const v of ['classic', 'bruiser', 'scout', 'blind', 'tactician']) {
    const base = g.eval(`(function(){ activePressures=[]; return makeEnemy(P.r,P.c,'${v}').moveDur; })()`);
    const got = g.eval(`(function(){ activePressures=[{id:'swift',def:PRESSURES.swift,s:${s},st:{}}]; return makeEnemy(P.r,P.c,'${v}').moveDur; })()`);
    const want = base <= MIN ? base : Math.max(MIN, g.eval(`Math.round(TIERS[5].moveDur*VARIANTS.${v}.moveDurMult*${m})`));
    assertEq(got, want, `strength ${s} ${v}`);
  }
});

test('sealed exit: a keyed run with a key on the floor', () => {
  const g = createGame({ seed: 34 });
  run(g, 87);
  assert(on(g).includes('sealed1'));
  assertEq(g.eval('exitLocked'), true);
  assert(g.eval(`items.some(i=>i.type==='exitkey')`));
});

test('veiled mines: two tiles, one at strength II, and it has no third strength', () => {
  const g = createGame({ seed: 35 });
  assertEq(g.eval('PRESSURES.veiled.max'), 2);
  assertEq(g.eval('JSON.stringify(VEIL_RANGE)'), '[0,2,1]');
  g.eval('_pressureForced=[{id:"veiled",s:2}]; initGame()');
  // the draw skips a hunter mine further than the range
  const src = g.eval('drawTraps.toString()');
  assert(src.includes("VEIL_RANGE[pressureOn('veiled')]"), 'the draw reads the strength');
});

test('save: what a pressure remembers comes back after a restart, and the set is the same', () => {
  const storage = makeStorage();
  const g1 = createGame({ seed: 40, storage });
  g1.eval('tier=5; totalRuns=56; syncProfileFromGame(); saveProfiles(); _pressureForced=[{id:"fading",s:1},{id:"veiled",s:1},{id:"twin",s:1}]; initGame()');
  assertEq(on(g1), 'fading1,veiled1,twin1');
  g1.eval('P.hp=9; for(let i=0;i<70;i++) pressureTick(1000)');
  const fog = g1.eval('pressureFadeTiles()');
  assert(fog > 1.3, 'faded: ' + fog);
  g1.eval('saveRunState(true)');
  const g2 = createGame({ seed: 999, storage });
  assertEq(g2.eval('hasRunSave()'), true);
  g2.eval('_pressureForced=[{id:"fading",s:1},{id:"veiled",s:1},{id:"twin",s:1}]; restoreRun()');
  assertEq(on(g2), 'fading1,veiled1,twin1');
  assert(Math.abs(g2.eval('pressureFadeTiles()') - fog) < 1e-6, 'the fade did not start again');
  assertEq(g2.eval('enemies.length'), g1.eval('enemies.length'), 'the extra hunter is still there');
  // an old save with no pressure record still loads
  g2.eval('pressuresLoad(undefined)');
});

test('framework: a new pressure takes its place on the ladder and its hooks are called', () => {
  const storage = makeStorage();
  const mk = (seed) => {
    const g = createGame({ seed, storage });
    g.eval(`globalThis.LOG=[]; registerPressure({id:'probe', order:2.5, max:2, name:'PROBE', icon:'P', desc:s=>'probe '+s, counter:'nothing',
      start(p){ p.st.n=0; LOG.push('start'+p.s); }, tick(p,dt){ p.st.n+=dt; },
      save(p){ return {n:p.st.n,x:1}; }, load(p,d){ p.st.n=d.n; p.st.loaded=d.x; } });`);
    return g;
  };
  const g = mk(41);
  assertEq(at(g, 3), 'fading1,veiled1,probe1', 'third on the ladder by its order');
  assertEq(at(g, 17), 'fading2,veiled2,probe2');
  g.eval('tier=5; totalRuns=35; syncProfileFromGame(); saveProfiles(); initGame()');
  assertEq(g.eval('LOG.join()'), 'start1');
  g.clearEnemies(); for (let i = 0; i < 20; i++) g.tick(16);
  const n = g.eval('pressureGet("probe").st.n'); assert(n > 200, 'ticked: ' + n);
  g.eval('saveRunState(true)');
  const g2 = mk(42); g2.eval('restoreRun()');
  assertEq(g2.eval('pressureGet("probe").st.n'), n);
  assertEq(g2.eval('pressureGet("probe").st.loaded'), 1, 'its own load hook ran');
});

test('framework: a pressure whose start throws does not stop the run, and it is logged', () => {
  const g = createGame({ seed: 43 });
  g.eval(`registerPressure({id:'bad', order:0, name:'BAD', icon:'B', desc:s=>'x', counter:'y', start(){ throw new Error('boom'); }});`);
  g.eval('_pressureForced=[{id:"bad",s:1},{id:"twin",s:1}]; tier=5; totalRuns=25; initGame()');
  assertEq(g.eval('phase'), 'PLAY');
  assertEq(g.eval('enemies.length'), g.eval('TIERS[5].minos') + 1);
  assert(g.eval('JSON.parse(localStorage.getItem(CRASH_KEY)).some(e=>e.k==="pressure")'), 'in the Crash Log');
});

test('route check: true in a fresh maze, false when the exit or the key is walled off', () => {
  const g = createGame({ seed: 44 });
  g.eval('_pressureForced=[{id:"sealed",s:1}]; tier=5; totalRuns=25; initGame()');
  assertEq(g.eval('pressureRouteOk()'), true);
  assertEq(g.eval('pressureRouteOk(new Set())'), true);
  // shut every tile next to the exit
  assertEq(g.eval(`pressureRouteOk(new Set([[0,1],[0,-1],[1,0],[-1,0]].map(d=>(EXIT.r+d[0])*COLS+EXIT.c+d[1])))`), false, 'the exit');
  // shut every tile next to the key
  assertEq(g.eval(`(function(){ const k=items.find(i=>i.type==='exitkey'); const b=new Set([[0,1],[0,-1],[1,0],[-1,0]].map(d=>(k.r+d[0])*COLS+k.c+d[1])); b.add(k.r*COLS+k.c); return pressureRouteOk(b); })()`), false, 'the key');
  // once he holds the key, the key's spot no longer matters
  assertEq(g.eval(`(function(){ const k=items.find(i=>i.type==='exitkey'); const b=new Set([k.r*COLS+k.c]); P.hasExitKey=true; return pressureRouteOk(b); })()`), true);
});

test('told: a new step names the new pressure and its answer; other runs list what is on', () => {
  const g = createGame({ seed: 45 });
  run(g, 35);
  let lines = JSON.parse(g.eval('JSON.stringify(pressureAnnounceLines())'));
  assertEq(lines.length, 2);
  assert(lines[0].startsWith('☠ DEPTH 3: FOG OF MEMORY. THE MAP FORGETS A PLACE 40 SECONDS'), lines[0]);
  assert(lines[1].startsWith('ANSWER: '), lines[1]);
  run(g, 37);
  lines = JSON.parse(g.eval('JSON.stringify(pressureAnnounceLines())'));
  assertEq(lines.length, 1);
  assert(lines[0].includes('FADING LIGHT') && lines[0].includes('VEILED MINES') && lines[0].includes('FOG OF MEMORY'), lines[0]);
  run(g, 91);
  assert(g.eval('pressureAnnounceLines()[0]').includes('FADING LIGHT II'), 'the strength is shown');
  run(g, 24);
  assertEq(g.eval('pressureAnnounceLines().length'), 0);
  // the status bar carries the marks
  run(g, 37);
  g.eval('updateRosterDisplay()');
  const bar = g.eval(`document.getElementById('sRun').innerHTML`);
  for (const ic of ['🕯️', '🫥', '🌫️']) assert(bar.includes(ic), 'status bar: ' + bar.slice(0, 60));
});

test('told: every pressure has a name, a mark, a rule for each strength and an answer, with no dash in them', () => {
  const g = createGame({ seed: 46 });
  const rows = JSON.parse(g.eval(`JSON.stringify(pressureList().map(d=>({id:d.id,name:d.name,icon:d.icon,counter:d.counter,max:d.max,descs:[1,2,3].slice(0,d.max).map(s=>d.desc(s))})))`));
  assertEq(rows.map(r => r.id).join(','), 'fading,veiled,fogmem,quiet,walls,lockdown,hounds,famine,movexit,wmem,twin,swift,sealed');
  for (const r of rows) {
    assert(r.name && r.icon && r.counter, r.id);
    for (const t of [r.name, r.counter, ...r.descs]) { assert(t && t.length > 3, r.id + ': ' + t); assert(!/[\u2014\u2013]/.test(t), r.id + ' has a dash: ' + t); }
  }
});
