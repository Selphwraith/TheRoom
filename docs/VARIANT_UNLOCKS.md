# Minotaur kinds arrive one at a time

`VARIANT_UNLOCK` in `labyrinth.html`, applied inside `wardenWeights()` (so `pickWardenVariants` and the
Endless Siege spawner both follow it). The count is `totalRuns`: escapes, the same number that raises the tier.

| Kind | Can appear after |
|---|---|
| Classic | the start |
| Tactician | 5 escapes |
| Bruiser | 10 escapes |
| Scout | 15 escapes |
| Blind One | 20 escapes |

- Opening is only the chance to appear. It is still a random draw, and the Classic stays the most common.
- A new kind joins at a third of its normal weight, then ramps to full over 3 more escapes (`VARIANT_RAMP`).
- The Warden's adaptation (trappers draw Tacticians and so on) only works within the open kinds.
- A pack of more than one always keeps a Classic.
- The first time a kind turns up for a profile a toast names it (`variantFirstMeet`, stored as `metVariants` on the profile).
- Daily Gauntlet and Endless Siege use all kinds. Ironman climbs from run 0, so it unlocks the same way.
  Hunter Mode lets you pick a class by score, unchanged. A veteran profile (20+ escapes) sees no change.
- To change the pace: edit the numbers in `VARIANT_UNLOCK`. Test: `tests/variant_unlocks.test.js`.
