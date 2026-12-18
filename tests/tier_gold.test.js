'use strict';
// tier_gold.test.js: richer mazes at higher tiers (docs/HORNFALL_MASTER.md (GOLD)).
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

test('tier gold: Tier I is unchanged, each tier adds 25 percent, Tier V is double, always a multiple of 5', () => {
  const g = createGame({ seed: 601 });
  assertEq(g.eval('[1,2,3,4,5].map(t=>{tier=t;return goldTierMult();}).join()'), '1,1.25,1.5,1.75,2');
  g.eval('dailyMode=true'); // the tier curve alone: a normal game also pays 70 percent piles (tests/escape_pay.test.js), and the Daily ignores the tier, so the multiplier is set by hand below
  g.eval('lootTier=function(){ return Math.min(5,Math.max(1,tier|0)); }; escapePayOn=function(){ return false; };');
  const sums = g.eval(`[1,2,3,4,5].map(t=>{ tier=t; _rand=mulberry32(7); let s=0,ok=true; for(let i=0;i<4000;i++){ const a=goldAmount(i%2===0); s+=a; if(a%5!==0||a<5) ok=false; } _rand=Math.random; return ok?s:-1; })`);
  assert(sums.every(x => x > 0), 'multiples of 5');
  for (let i = 1; i < 5; i++) {
    const ratio = sums[i] / sums[0], want = 1 + 0.25 * i;
    assert(Math.abs(ratio - want) < 0.04, 'tier ' + (i + 1) + ' pays ' + ratio.toFixed(3) + ' of Tier I, wanted ' + want);
  }
  assertEq(g.eval(`tier=1; _rand=mulberry32(9); const a=[]; for(let i=0;i<50;i++) a.push(goldAmount(false)); _rand=Math.random; a.every(x=>[5,10,15,20,25,30,35,40,50,60,75,90,120,150].includes(x))`), true, 'Tier I: the old steps');
});

test('tier gold: real maps hold more gold at a higher tier (about 140 at Tier I after the 70 percent piles, about double at Tier V)', () => {
  const g = createGame({ seed: 602 });
  const avg = g.eval(`[1,3,5].map(t=>{ tier=t; let s=0; for(let k=0;k<120;k++){ initGame(); s+=items.filter(i=>i.type==='gold').reduce((a,i)=>a+i.amount,0); } return s/120; })`);
  assert(avg[0] > 100 && avg[0] < 190, 'Tier I ' + avg[0]);
  assert(avg[1] > avg[0] * 1.3 && avg[2] > avg[0] * 1.8, 'I ' + avg[0] + ', III ' + avg[1] + ', V ' + avg[2]);
});

test('tier gold: the weapon pool leans to the better ones by tier, and Tier I is the plain list', () => {
  const g = createGame({ seed: 603 });
  assertEq(g.eval('tier=1; itemPool()===ITEM_TYPES'), true);
  const share = t => g.eval(`tier=${t}; (function(){ const p=itemPool(); return [p.filter(x=>x==='knife').length/p.length, p.filter(x=>x==='xbow').length/p.length]; })()`);
  const [k1, x1] = share(1), [k5, x5] = share(5);
  assert(k5 < k1 / 2 && x5 > x1 * 1.9, 'knife ' + k1 + ' to ' + k5 + ', xbow ' + x1 + ' to ' + x5);
  assert(g.eval(`tier=5; itemPool().every(t=>ITEM_TYPES.includes(t))`), 'no new kinds in the open maze');
  assertEq(g.eval('[1,5].map(t=>{tier=t;return vaultGoldChance();}).join()'), '0.75,0.55', 'the vault holds a prize more often');
});

test('tier gold: the Daily, Hunter, versus and the tutorial do not use the tier', () => {
  const g = createGame({ seed: 604 });
  for (const m of ['dailyMode', 'hunterMode', 'vsMode', 'tutorialMode']) {
    assertEq(g.eval(`(function(){ tier=5; ${m}=true; const r=[lootTier(),goldTierMult(),itemPool()===ITEM_TYPES].join(); ${m}=false; return r; })()`), '1,1,true', m);
  }
  assertEq(g.eval('tier=5; lootTier()'), 5);
});

test('tier gold: item prices and sell values do not move with the tier', () => {
  const g = createGame({ seed: 605 });
  const prices = t => g.eval(`tier=${t}; JSON.stringify(SHOP_ITEMS.map(i=>i.cost))`);
  assertEq(prices(5), prices(1));
});
