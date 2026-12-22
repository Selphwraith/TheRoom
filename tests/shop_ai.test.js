'use strict';
// shop_ai.test.js: what the bots and the Hunter Mode prey buy (docs/HORNFALL_MASTER.md (PREY_AI_DESIGN), step D)
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

// what a bot adventurer can make use of; nothing else may be in his bag
const BOT_USES = ['extraHP', 'startSpeed', 'extraWeapon', 'stunbow', 'quickDefuse', 'pickaxe'];

function match(seed) { const g = createGame({ seed }); g.eval('vsStart({auto:false})'); return g; }
function cost(g, id) { return g.eval('(SHOP_ITEMS.find(i=>i.id==="' + id + '")||{cost:0}).cost'); }

test('shop: a bot adventurer buys only what a bot can use, spends no more than he has, and the seats differ', () => {
  const g = match(901);
  const bots = g.eval('VS.teams[0].m.slice(1).map(m=>({perks:Object.keys(m.perks),gold:m.gold,bought:m.bought}))');
  assertEq(bots.length, 3);
  for (const b of bots) {
    assert(b.perks.length >= 2, 'a purse of 400 buys something: ' + b.perks);
    for (const p of b.perks) assert(BOT_USES.indexOf(p) >= 0, p + ' is for a person\'s screen, not for a bot');
    const paid = b.perks.reduce((a, id) => a + cost(g, id), 0);
    assertEq(b.gold + paid, 400, 'every coin is either kept or spent');
    assert(b.gold >= 0, 'never in debt');
  }
  const keys = bots.map(b => b.perks.slice().sort().join(','));
  assert(new Set(keys).size >= 2, 'the three seats do not all buy the same bag: ' + keys.join(' | '));
});

test('shop: a short purse buys what the seat wants first; a bot never takes the Stun Bow it cannot pay for', () => {
  const g = match(902);
  g.eval('(function(){ const m=VS.teams[0].m[1]; m.perks={}; m.gold=100; m.bought=vsBotPlanAdv(m,0); })()');
  assertEq(g.eval('Object.keys(VS.teams[0].m[1].perks).join(",")'), 'startSpeed', '100 gold: Iron Skin (120) is too dear, Fleet Foot is not');
  assertEq(g.eval('VS.teams[0].m[1].gold'), 0);
  g.eval('(function(){ const m=VS.teams[0].m[1]; m.perks={}; m.gold=200; vsBotPlanAdv(m,2); })()');
  assertEq(g.eval('!!VS.teams[0].m[1].perks.extraWeapon&&!VS.teams[0].m[1].perks.stunbow'), true, '200 gold, weapon seat: the Armorer, not the Stun Bow');
  g.eval('(function(){ const m=VS.teams[0].m[1]; m.perks={}; m.gold=400; vsBotPlanAdv(m,2); })()');
  assertEq(g.eval('!!VS.teams[0].m[1].perks.stunbow&&!VS.teams[0].m[1].perks.extraWeapon'), true, '400 gold, weapon seat: the Stun Bow, once');
});

test('shop: a Minotaur bot buys the abilities a bot can use for its kind, and the kinds are spread over the seats', () => {
  const g = match(903);
  // team 1 hunts in round 1: only the Classic is open
  const r1 = g.eval('VS.teams[1].m.map(m=>({kind:m.kind,abil:Object.keys(m.abil).sort().join(","),gold:m.gold}))');
  for (const m of r1) { assertEq(m.kind, 'classic'); assertEq(m.abil, 'far,roar', 'a Classic buys Far Sight and its trick: ' + m.abil); assertEq(m.gold, 100); }
  // round 4: every kind is open; the Blind One does not pay for sight it cannot use
  g.eval('VS.round=3; VS.teams.forEach(t=>t.m.forEach(m=>{ m.gold=400; m.abil={}; m.perks={}; })); vsBotsShop();');
  const side = g.eval('vsNextSide(0)'), t = side === 'adv' ? 1 : 0;
  const r4 = g.eval('VS.teams[' + t + '].m.map(m=>({kind:m.kind,abil:Object.keys(m.abil).sort().join(",")}))');
  const kinds = new Set(r4.map(m => m.kind));
  assert(kinds.size >= 2, 'a team of one kind only? ' + [...kinds]);
  for (const m of r4) { if (m.kind === 'blind') assertEq(m.abil, 'rush,stalk', 'the Blind One: Bull Rush and its trick, never Far Sight'); }
  for (const m of r4) for (const a of m.abil.split(',').filter(Boolean)) assert(['far', 'rush', 'roar', 'stalk', 'decoy', 'rubble'].indexOf(a) >= 0, 'only what a bot uses: ' + a);
});

test('shop: the Armorer and the Stun Bow put a weapon in the hands of the other adventurers too', () => {
  const g = match(904);
  g.eval('VS.teams[0].m.forEach((m,i)=>{ if(i===0) return; m.perks={}; if(i===1) m.perks.extraWeapon=true; if(i===2) m.perks.stunbow=true; });');
  g.eval('vsNextRound()');
  const w = g.eval('players.map(p=>p.weapons.map(x=>x.type))');
  assertEq(w.length, 4);
  assertEq(w[1].length, 1, 'the Armorer: one weapon');
  assert(['knife', 'torch', 'bow', 'xbow'].indexOf(w[1][0]) >= 0, 'a weapon the Armorer gives: ' + w[1]);
  assertEq(w[2].join(','), 'stunbow');
  assertEq(g.eval('players[2].weapons[0]._shotsLeft'), 3, 'three shots, like the one a person buys');
  assertEq(g.eval('players[2].activeWeapon===players[2].weapons[0]&&players[2].hotbar[0]===players[2].weapons[0]'), true, 'held and on his bar');
  assertEq(w[3].length, 0, 'bought nothing, carries nothing');
});

test('shop: what was bought is for one round, and the gold a bot keeps or picks up is his to spend at the next stop', () => {
  const g = match(905);
  g.eval('vsNextRound()');
  g.eval('VS.teams[0].m[1].perks.compass=true; VS.teams[0].m[1].gold=1000;'); // a leftover from the round, and a purse
  g.eval('vsEndRound("TIME")'); // the round ends: the bags are emptied, the stop pays 150 (100 more to the side behind), the bots shop
  assertEq(g.eval('!!VS.teams[0].m[1].perks.compass'), false, 'the old bag is gone');
  const perks = g.eval('Object.keys(VS.teams[0].m[1].perks)');
  for (const p of perks) assert(BOT_USES.indexOf(p) >= 0, 'a bag of a bot is of what a bot uses: ' + p);
  assert(g.eval('VS.teams[0].m[1].gold') > 600, 'the gold he had stays his, less what he bought: ' + g.eval('VS.teams[0].m[1].gold'));
});

// ── The Hunter Mode prey ──
function hunt(seed, score) {
  const g = createGame({ seed });
  g.eval('getActiveProfile().highScore=' + (score || 60000) + '; startHunterRun("classic")');
  return g;
}

test('prey shop: the gold it gathers in a depth the hunter wins goes into its purse', () => {
  const g = hunt(910);
  assertEq(g.eval('PreyShop.purse'), 0, 'a fresh hunt starts with nothing');
  g.eval('P.wits=Wits.of(P); P.wits.gold=120;');
  g.eval('endHunter(true,"t")');
  assertEq(g.eval('PreyShop.purse'), 120);
  g.eval('startHunterRun("classic")'); // a new hunt starts from nothing
  assertEq(g.eval('PreyShop.purse'), 0);
});

test('prey shop: 100 gold buys Fleet Foot for the rest of the hunt, and three speed stacks are the most', () => {
  const g = hunt(911);
  g.eval('PreyShop.purse=100; _preyGear=[]; _preySpeedMult=1;');
  assertEq(g.eval('PreyShop.spend().join(",")'), 'FLEET FOOT');
  assertEq(g.eval('PreyShop.purse'), 0);
  assert(Math.abs(g.eval('_preySpeedMult') - 1.08) < 1e-9, 'one stack: 8 percent');
  assertEq(g.eval('_preyGear.join(",")'), 'speed');
  // next depth: the gear is rebuilt, the stack it paid for comes back
  g.eval('_preyGear=[]; _preySpeedMult=1; PreyShop.spend();');
  assert(Math.abs(g.eval('_preySpeedMult') - 1.08) < 1e-9, 'it is still paying for the one stack');
  // the free stacks that come with depth count against the three
  g.eval('PreyShop.speed=0; PreyShop.purse=900; _preyGear=["speed","speed"]; _preySpeedMult=1.16; PreyShop.spend();');
  assertEq(g.eval('PreyShop.speed'), 1, 'one more stack fits under three');
  g.eval('PreyShop.purse=900; _preyGear=["speed","speed"]; _preySpeedMult=1.16; PreyShop.spend();');
  assertEq(g.eval('PreyShop.speed'), 1, 'and no more');
});

test('prey shop: it buys a weapon and mines it can use, never more than the purse, and nothing when it is too green', () => {
  let g = hunt(912, 60000);
  g.eval('hunterDepth=6;'); // (sharp enough for a Stun Bow only some depths in, since 22 Dec 2026)
  g.eval('PreyShop.purse=1000; PreyShop.speed=3; P.weapons=[]; P.hotbar=[null,null,null,null,null]; P.activeWeapon=null; _preyGear=[];');
  const got = g.eval('PreyShop.spend()');
  assert(got.some(x => /STUN BOW/.test(x)), 'a sharp prey with the gold takes the Stun Bow: ' + got);
  assert(got.some(x => /2 MINES/.test(x)), 'and two mines: ' + got);
  assertEq(g.eval('P.weapons.filter(w=>w.type==="mine").length'), 2);
  assertEq(g.eval('P.weapons.filter(w=>w.type==="stunbow").length'), 1);
  assertEq(g.eval('PreyShop.purse'), 1000 - 250 - 140);
  assertEq(g.eval('P.activeWeapon&&P.activeWeapon.type'), 'stunbow', 'the bow is in hand, not a mine');
  // too poor
  g = hunt(913, 60000);
  g.eval('PreyShop.purse=60; PreyShop.speed=3; P.weapons=[]; _preyGear=[];');
  assertEq(g.eval('PreyShop.spend().length'), 0);
  assertEq(g.eval('PreyShop.purse'), 60, 'a prey that cannot afford anything keeps it');
  // too green: the lowest skill neither fights nor lays mines
  g = hunt(914, 5000);
  g.eval('PreyShop.purse=1000; PreyShop.speed=3; P.weapons=[]; _preyGear=[];');
  assert(g.eval('preySkill()') < 0.2, 'skill ' + g.eval('preySkill()'));
  assertEq(g.eval('PreyShop.spend().length'), 0, 'a green prey buys no weapon and no mine');
  assertEq(g.eval('PreyShop.purse'), 1000);
});

test('prey shop: it spends as the next depth begins, tells the hunter, and the weapon is for that maze only', () => {
  const g = hunt(915);
  g.eval('P.wits=Wits.of(P); P.wits.gold=300;');
  g.eval('endHunter(true,"t")'); assertEq(g.eval('PreyShop.purse'), 300);
  g.eval('hunterNextRound()');
  assertEq(g.eval('hunterDepth'), 1);
  assert(g.eval('PreyShop.last.length')>=1, 'it bought something: ' + g.eval('PreyShop.last.join(",")'));
  assert(g.eval('PreyShop.purse') < 300, 'and paid for it');
  assert(g.eval('_preyGear.length')>=1, 'it shows on the hunter\'s bar');
  const bought = g.eval('P.weapons.length');
  g.eval('endHunter(true,"t")');
  g.eval('hunterNextRound()');
  // the new maze made a new prey: what it held last time is gone unless it buys again
  assert(g.eval('P.weapons.length')<=bought+2, 'a fresh bag each maze');
});
