'use strict';
// play_ach.test.js: PLAY_ACHIEVEMENTS_DESIGN slice P2, the game's side (PlayAch) against a pretend plugin.
// The real thing (a phone, a Play Games tester account) can only be tried by Alex.
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

// A pretend phone app: Capacitor with the PlayGames plugin, and play-ids.json beside the page.
function phone(g, opts) {
  const o = Object.assign({ signedIn: true, ids: null }, opts);
  g.eval(`window._calls=[]; window._signedIn=${o.signedIn};
    window.Capacitor={ isNativePlatform:()=>true, Plugins:{ PlayGames:{
      status:()=>Promise.resolve({signedIn:window._signedIn}),
      unlock:a=>{ window._calls.push('unlock '+a.id); return Promise.resolve(); },
      setSteps:a=>{ window._calls.push('steps '+a.id+' '+a.steps); return Promise.resolve(); },
      show:()=>{ window._calls.push('show'); return Promise.resolve(); } } } };
    var _ids=${o.ids ? JSON.stringify(o.ids) : `Object.fromEntries(ACH_DEFS.map(a=>[a.id,'P_'+a.id]))`};
    fetch=u=>{ window._fetched=u; return Promise.resolve({json:()=>Promise.resolve({projectId:'123456789',ids:_ids})}); };`);
}
const calls = g => JSON.parse(g.eval('JSON.stringify(window._calls)'));
const clear = g => g.eval('window._calls.length=0');

test('in a browser or the PC app nothing is asked and nothing is sent', async () => {
  const g = createGame({ seed: 950 });
  g.eval(`window._n=0; fetch=()=>{ window._n++; return Promise.reject(new Error('x')); };`);
  assertEq(await g.eval('PlayAch.wake()'), false);
  g.eval(`achProgress('stun_classic',30); PlayAch.flush();`); g.clock.advance(20000);
  assertEq(g.eval('window._n'), 0, 'play-ids.json is not even fetched');
  assertEq(g.eval('PlayAch.on'), false);
  g.eval('openAchievements()'); assertEq(g.eval(`document.getElementById('btnPlayAch').style.display`), 'none');
});

test('not signed in to Play Games: nothing is sent; signed in later, it catches up', async () => {
  const g = createGame({ seed: 951 }); phone(g, { signedIn: false });
  assertEq(await g.eval('PlayAch.wake()'), false);
  g.eval(`achProgress('stun_classic',6);`); g.clock.advance(20000);
  assertEq(calls(g).length, 0);
  g.eval(`window._signedIn=true; document.visibilityState='visible'; document.dispatch('visibilitychange');`);
  await g.eval('Promise.resolve().then(()=>0).then(()=>0).then(()=>0).then(()=>0).then(()=>0)');
  assertEq(g.eval('PlayAch.on'), true, 'coming back to the app asks again');
  assert(calls(g).includes('steps P_stun_classic_5 5'), 'what was earned meanwhile is sent');
});

test('catching up at the start: every unlock and every counter once, in Play\'s own terms', async () => {
  const g = createGame({ seed: 952 });
  g.eval(`achCounters.stun_classic=7; achCounters.goldFound=2590; achCounters.weapon_knife=1; achCounters.trapGuard=1; achCounters.use_mine=3;
    achUnlocked.stun_bruiser_10=1; checkAchievements();`);
  phone(g);
  assertEq(await g.eval('PlayAch.wake()'), true);
  assertEq(g.eval('window._fetched'), 'play-ids.json');
  const c = calls(g);
  assert(c.includes('steps P_stun_classic_5 5'), 'a tier already earned is full');
  assert(c.includes('steps P_stun_classic_15 7'), 'the next tier is at the count (7 of 25)');
  assert(c.includes('steps P_stuns_10 7') && c.includes('unlock P_stuns_1'), 'a sum; and a first tier of 1 is unlocked, not stepped');
  assert(c.includes('steps P_gold_1000 10') && c.includes('steps P_gold_10000 25'), 'gold in hundreds');
  assert(c.includes('unlock P_armed_1') && c.includes('unlock P_trap_guard'), 'standard ones');
  assert(c.includes('steps P_sapper_10 3'), 'a counter below its first tier');
  assert(c.includes('steps P_stun_bruiser_10 25'), 'one unlocked under an older rule is sent as complete');
  assert(!c.some(x => /P_runs_5|P_daily_1|P_vs_win_1/.test(x)), 'nothing for what is at nothing');
  assertEq(new Set(c).size, c.length, 'each once');
  clear(g); assertEq(g.eval('PlayAch.flush()'), 0, 'and not again');
  assertEq(calls(g).length, 0);
});

test('an unlock goes at once; a counter that moves is held to five seconds', async () => {
  const g = createGame({ seed: 953 }); phone(g); await g.eval('PlayAch.wake()'); clear(g);
  g.eval(`achProgress('use_mine'); achProgress('use_mine'); achProgress('use_mine');`);
  assertEq(calls(g).length, 0, 'not yet');
  g.clock.advance(4000); assertEq(calls(g).length, 0, 'still held');
  g.eval(`achProgress('use_mine');`); g.clock.advance(1100);
  assertEq(calls(g).filter(x => /sapper_10/.test(x)).join(), 'steps P_sapper_10 4', 'one call, with the count as it stands');
  clear(g);
  g.eval(`achProgress('aegisFound');`);
  assert(calls(g).includes('unlock P_aegis_1'), 'earned: sent in the same moment');
  g.clock.advance(6000);
  assertEq(calls(g).filter(x => /P_aegis_1$/.test(x)).length, 1, 'and only once');
  assert(calls(g).includes('steps P_aegis_10 1'), 'its ladder follows with the counters');
});

test('practice never counts; leaving the app sends what is waiting; the end of a run does too', async () => {
  const g = createGame({ seed: 954 }); phone(g); await g.eval('PlayAch.wake()'); clear(g);
  g.eval(`tutorialMode=true; achProgress('blinks',3); tutorialMode=false;`); g.clock.advance(6000);
  assertEq(calls(g).length, 0, 'practice');
  g.eval(`achProgress('blinks',3); document.visibilityState='hidden'; document.dispatch('visibilitychange');`);
  assert(calls(g).includes('steps P_blink_5 3'), 'on hide, without waiting');
  clear(g);
  g.eval(`initGame(); phase='PLAY'; achProgress('blinks'); showOverlay('lose','x');`); g.clock.advance(1);
  assert(calls(g).includes('steps P_blink_5 4'), 'run over');
});

test('an achievement with no row in the table is skipped; the button opens Google\'s screen', async () => {
  const g = createGame({ seed: 955 }); phone(g, { ids: { blink_5: 'CgkI_blink' } }); await g.eval('PlayAch.wake()'); clear(g);
  g.eval(`achProgress('blinks',2); achProgress('aegisFound'); PlayAch.flush();`);
  assertEq(calls(g).join(), 'steps CgkI_blink 2');
  g.eval('openAchievements()'); assertEq(g.eval(`document.getElementById('btnPlayAch').style.display`), '');
  clear(g); g.eval(`document.getElementById('btnPlayAch').dispatch('click')`);
  assertEq(calls(g).join(), 'show');
});

test('a plugin that fails breaks nothing', async () => {
  const g = createGame({ seed: 956 }); phone(g);
  g.eval(`window.Capacitor.Plugins.PlayGames.setSteps=()=>Promise.reject(new Error('no')); window.Capacitor.Plugins.PlayGames.unlock=()=>{ throw new Error('no'); };`);
  assertEq(await g.eval('PlayAch.wake()'), true);
  g.eval(`achProgress('aegisFound'); achProgress('blinks',2); PlayAch.flush();`);
  assert(g.eval(`!!achUnlocked.aegis_1`), 'ours is still ours');
  const h = createGame({ seed: 957 }); phone(h);
  h.eval(`fetch=()=>Promise.reject(new Error('no file'));`);
  assertEq(await h.eval('PlayAch.wake()'), false, 'no table: off');
});
