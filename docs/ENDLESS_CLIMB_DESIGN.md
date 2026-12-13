# The Endless Climb (design)

**Status: written 13 Dec 2026. Steps 1 to 3 are built: the speed ceiling (section 11), the pressure framework (12) and all thirteen pressures (12 to 16), with a whole-game check (17), and step 4, the milestones (18). Steps 5 to 8 (the Siege rework, player growth, multiplayer) are design only.**

## 1. The goal and the problem

The Labyrinth is meant to get harder and harder without end, and later to have Minotaur players and adventurer players against each other. A game like that is complete when the climb never goes flat and never becomes impossible, and when there is always a number to chase.

**Speed cannot be the lever.** The player walks at `PSPEED` 4.2 tiles a second (a speed powerup doubles it, the Fleet Foot perk adds 30 percent). Once a hunter is faster than that there is nothing left to play, only luck.

### 1.1 What the code does now (read 13 Dec 2026)

| Part | What happens | Where |
|---|---|---|
| Tiers | Five tiers, one step every 5 escapes. `TIERS` holds hunter step time, hunter count, doors. Tier V is 260 ms a tile and 4 hunters. | `TIERS`, `getTier` |
| Hunter speed | Step time is tier time times the variant. Classic is 1.1, Tactician 1.0, Blind One 1.25, Bruiser 1.35, **Scout 0.72**. At Tier V a Classic is 286 ms, 3.5 tiles a second (83 percent of the player). The Scout is 187 ms, 5.3 tiles a second: faster than the player, held back only by half damage. | `VARIANTS`, `makeEnemy` |
| Maze | Grows every 5 escapes to a cap of 87 by 67, reached at escape 20. | `updateMazeSize` |
| After 25 escapes | **Nothing grows.** One of five rites is picked by `totalRuns % 5`: fading light, veiled mines, twin wardens, swift death (15 percent faster), sealed exit. | `ASCENSION_MODS`, `activeMod` |
| Endless Siege | No exit. Starts at Tier III pace. **Every 30 s all hunters get 6 percent quicker** (twice as often if you stand still), down to 45 percent of their start time, and hunters keep arriving, up to 7. | `_esQuickens`, `ENDLESS_MAX_ENEMIES` |
| Warden | Chooses which variants arrive, from what it has seen the profile do. Variants open at 5, 10, 15 and 20 escapes. | `wardenWeights`, `VARIANT_UNLOCK` |
| Leaderboard | **Local only** (`localStorage`). Endless has its own local board. | `submitLeaderboardEntry` |

### 1.2 The two flat spots, in numbers

- **Main climb:** from escape 25 the stat curve is finished. Escape 26 and escape 126 differ only in which of five rites is on. This is the flatness the old FEATURES.md pitch predicted.
- **Endless Siege:** speed is the whole climb, and it walks into the wall. A Classic starts at 429 ms. It passes the player's speed (238 ms) after 10 quickens, about 5 minutes, and reaches its floor (193 ms, 5.2 tiles a second) after 13, about 6.5 minutes. A Scout passes the player after only 3 quickens, about 1.5 minutes. Past that the run is not a skill test any more.

## 2. Principles (decided)

1. **Speed has a ceiling below the player.** Nothing that quickens a hunter takes it past 92 percent of the player's base speed (step time never under 259 ms, `HUNTER_MIN_MS`). A hunter whose own base is already quicker than that (the Scout on Tier IV and V) keeps its base and is never quickened. Speed stays on the old gentle curve up to Tier V and stops.
2. **Every step adds a different problem, not more of the same one.** A step is something you must change how you play for.
3. **Every pressure is readable and has a counter.** A tell before it bites, and an item, perk, route or habit that answers it. Nothing kills from out of sight with no warning.
4. **Nothing makes a run unwinnable.** Every pressure passes the same never mandatory checks as the trap rooms (spawn reaches the exit, key and every item with the pressure on).
5. **The player grows too.** The climb is not only the maze getting worse. Deeper floors pay more (section 5).
6. **Same for everyone.** Pressures are drawn with `_rand`/`ri`, never `Math.random`, so a restored run and the Daily stay identical.

## 3. Depth, and the ladder of pressures

**Depth** is how many steps past escape 25 a run is: from escape 25 it is `floor((totalRuns - 25) / 5) + 1`, so the first step is at escape 25, the next at 30, then 35, and so on. Before escape 25 it is 0 and the tiers do the work. (In the Siege, depth is pressures switched on, see section 6.)

A **pressure** is a rule that changes the maze or the hunt. Each has three **strengths** (I, II, III). The ladder is fixed, so every player climbs the same road:

- Each depth step switches on **the next pressure in the list**, at strength I.
- At most **three pressures are on at once**. A fourth takes the place of the oldest.
- When the list ends it starts again with each pressure one strength higher (I to II to III), then loops with seeded combinations at strength III. Ten pressures at three strengths is 30 steps, 150 escapes of distinct content before any repeat.
- A new step is announced with a banner and one line saying what changed and what answers it.

### 3.1 The pressures (first draft, to tune)

| # | Pressure | What it does (strength I, then how it grows) | The tell | The counter | Size |
|---|---|---|---|---|---|
| 1 | **Fading light** (exists) | Sight shrinks over the run. Grows: faster, lower floor. | The edge of the light closes in. | A lamp powerup restores it. Keep moving. | done |
| 2 | **Veiled mines** (exists) | Hunters' mines show only within 2 tiles. Grows: 1 tile. | None needed. It is the rule. | Mine detect perk. | done |
| 3 | **Fog of memory** | Tiles you have seen forget themselves after 40 s and go dark on the map. Grows: 25 s, 15 s. | The map edge greys before it clears. | A map scroll powerup. Learn the maze. | small |
| 4 | **Quiet feet** | The hunter's rumble warning range halves. Grows: a third, a fifth. | The rumble you used to hear is shorter. | Sound cues stay in range of the heartbeat. Read the walls. | small |
| 5 | **Shifting walls** | One wall segment slides to open or close a route every 45 s. Grows: two segments, 30 s. | The segment glows and grinds for 3 s. | Never mandatory: a slide can never seal the spawn from the exit. | medium |
| 6 | **Lockdown** | At a set time doors in the maze shut and open only by hold (heavy door rules). Grows: earlier, more doors. | A bell, then the doors drop after 4 s. | Heavy door hold, pickaxe. | medium |
| 7 | **Hounds** | A hunter that tracks your scent but is stunned for twice as long when hit. Grows: scent lasts longer. | A distinct howl a little before it arrives. | Stun weapons, shadow powerup. | medium |
| 8 | **Famine** | Fewer gold piles and powerups on the floor, vaults pay richer. Grows: fewer again. | The shop screen says so before the run. | Plan the kit, take the vault. | small |
| 9 | **Moving exit** | When you pick up the key, the exit relocates once, far from you. Grows: it relocates twice. | The exit chimes and a marker shows its new side. | Key first, route second. | medium |
| 10 | **The Warden's memory** | The hunters bias their patrol toward the route you took on your last run. Grows: the last three runs. | A scent trail drawn faintly on your old route. | Take a different way. | medium |

Twin wardens (an extra hunter), swift death (hunters 15 percent quicker) and sealed exit from `ASCENSION_MODS` move into this table as pressures 11 to 13, with swift death capped by the speed ceiling in section 2 (it only applies where it keeps a hunter at or above 259 ms). Fading light and veiled mines become 1 and 2 with strengths.

**Decided 13 Dec (Alex): all 13 pressures are approved as written.** Still open: the order of the list, and whether three at once is right.

## 4. Milestones

A big number is not an ending, but it can be a destination. Named banners at **escapes 25, 50, 75, 100 and then every 50**:

- 25: **THE DEEP** (the climb past Tier V begins; shows once, explains depth and pressures).
- 50, 75, 100 and on: a banner, a gold bonus, a **title** the profile carries (shown on the profile and the leaderboard), and an achievement.
- The leaderboard shows **Depth** next to score, so a long careful climb and a fast one are both visible.
- **Optional, later:** a named hunter at 50 and 100 (the Warden itself) that uses the profile's own habits. Not needed for the game to be complete. Decide after the ladder is played.

Titles are Alex's to name. Rule: nothing from another company's settings.

## 5. The player grows too

Unlimited pressure with a fixed player is attrition. So deeper floors pay more:

- Gold from piles and vaults rises 8 percent per depth step, capped at 3 times.
- Check `PERM_PERKS` caps in the shop: if they top out before escape 50, add a late tier of perks that need depth to buy.
- A pressure's counter (lamp, scroll, stun weapons, mine detect) appears more often when its pressure is on, so the answer is findable.

## 6. Endless Siege

Today the Siege climbs by speed alone (section 1.2). New rule:

1. **(Built, section 11.)** Hunter quickening stops at the speed ceiling (section 2). The 0.94 step every 30 s stays, but the floor is `HUNTER_MIN_MS` (259 ms). The Siege runs at Tier III pace, where a Scout starts at 281 ms, so it quickens to the same ceiling. A Classic reaches that after 9 quickens, about 4.5 minutes, and stops. The slow variants (Bruiser, Blind One) stop at the same ceiling, so late in a Siege they move at about one pace and are told apart by what they do.
2. After that, **every 90 s a pressure from the ladder switches on** (same order, strength I, at most three at once, camping still doubles the clock).
3. Score stays seconds survived. A second number, **pressures survived**, is shown with it.

This keeps the Siege tense for longer than 6 minutes without making it a speed race.

## 7. Multiplayer: the path

Hunter Mode already lets a person play the Minotaur against an AI adventurer. The ladder below goes from cheap and safe to expensive.

| Step | What | Needs a server? | Notes |
|---|---|---|---|
| A | **Share codes.** Daily seeds and any run's seed as a short code or link (`?seed=...`). A friend plays the same maze. | No | The game is already deterministic by seed, which is how Daily works. |
| B | **Trail Hunt.** Record a run's path (about 4 samples a second, a few KB). Another player plays the Minotaur hunting that recorded adventurer on the same seed. Score is time to catch. | No (the record travels as a code) | Honest limit: the recorded adventurer cannot react to you. It tests how well you predict a human's route, and it is a real puzzle, but it is not a live duel. |
| C | **Shared leaderboard and run store.** Daily, Depth, Endless on one board. | **Yes** (small hosted store) | The local-only boards cannot be compared. This is also where cheating starts: decide how much to trust a score. |
| D | **Live match, adventurer vs Minotaur.** | **Yes** (relay plus rules for who is right) | The game runs by frame time in floats, so exact lockstep is risky. Likely one client is authoritative. Treat as research first. |

**Alex decides:** which hosted store (C), and whether D is wanted at all before the single-player ladder has been played.

## 8. Build order and model

| Step | What | Model |
|---|---|---|
| 1 (**built**) | The speed ceiling (`HUNTER_MIN_MS`), the Siege floor, tests. See section 11 | Sonnet (built on Fable) |
| 2 (**built**) | The pressure framework, `registerPressure(def)`, the ladder, save and restore, the route check, and the five old rites moved onto it. See section 12 | **Fable** |
| 3 (**built**, sections 13 to 16) | Pressures 3 to 10, one or two at a time, each with its own test | Sonnet each (5 and 6 are Fable-sized) |
| 4 (**built**, section 18) | Depth, milestones, titles, achievements, Depth on the leaderboard | Sonnet (built on Fable) |
| 5 | The Siege rework (section 6) | Fable |
| 6 | Player growth (section 5) | Sonnet |
| 7 | Share codes, then Trail Hunt | Sonnet |
| 8 | Shared boards (needs the store decision), then live matches (research first) | Fable |

After step 5, run a whole-game check as after the trap rooms: many generated mazes with every pressure on, and a soak of the real loop.

## 9. Rules for whoever builds it

- Every new random draw uses `_rand`/`ri`. A pressure's state goes into `saveRunState` and back, with a test.
- A pressure never opens or closes a route in a way that fails the never mandatory check. The audit script from the trap rooms is the model.
- No pressure acts without a tell. A test per pressure checks the tell comes first.
- Ids of pressures, titles and milestones are saved on profiles: never rename.
- Update `FEATURES.md`, `docs/SOUNDS.md` (new tells need sounds, stand-ins first) and this doc in the same commit as the build.
- No em or en dashes in anything the player reads or in docs.

## 10. Open questions

1. Should the Scout stay faster than the player? (Today it is, with half damage.)
2. Is three pressures at once right, or should it be two?
3. Decided 13 Dec: all 13 pressures stay. More can be added later.
4. Titles for the milestones.
5. Which hosted store, if any, for shared boards.
6. Whether a named boss at 50 and 100 is wanted.
7. In the Siege, should the slow variants (Bruiser, Blind One) keep their slowness by flooring at a share of their own start time instead of the shared ceiling?

## 11. As built: the speed ceiling (step 1, 13 Dec 2026)

In `labyrinth.html`, just above `makeEnemy`. Tests: `tests/speed_ceiling.test.js` (6).

- `HUNTER_MIN_MS = 259`. `hunterBaseMs(variant)` is tier time times the variant. `hunterFloorMs(variant)` is the smaller of that and 259. `hunterQuickened(variant, ms)` clamps a quickened step time to the floor. **A new thing that speeds a hunter up must go through `hunterQuickened`.**
- **With no rite, nothing changed:** every hunter has exactly its old tier speed (tested for all five tiers and variants).
- **Swift Death** is clamped. On Tier V a Classic goes from 286 to 259 ms (it was 243), a Tactician from 260 to 259 (it was 221), a Bruiser to 298 and a Blind One to 276 as before, and the Scout stays at 187 (it was 159). Its line now reads "hunters move up to 15% faster".
- **Endless Siege:** the floor of a quicken was 45 percent of the start time (a Classic ended at 193 ms, 5.2 tiles a second). It is now the ceiling: a Classic rests at 259 ms after nine quickens, about 4.5 minutes, and every variant stays slower than the player for the whole siege. Late arrivals inherit the quickens down to the same ceiling. Until section 6 step 2 is built (pressures in the Siege), the Siege after 4.5 minutes climbs only by hunters arriving (up to 7).
- **Left alone:** Hunter Mode (the person is the Minotaur, its own 45 percent floor), the tier table, the player's speed, the Daily.
- **Not decided:** whether the Scout should stay faster than the player on Tier IV and V (open question 1).

## 12. As built: the pressure framework and the first five (step 2, 13 Dec 2026)

In `labyrinth.html`, the block headed `PRESSURES`, where the Ascension rites were. `ASCENSION_MODS` and `activeMod` are gone. Tests: `tests/pressures.test.js` (19).

### 12.1 What the player gets

- **Before:** from 25 escapes, one of five rites a run, picked by `totalRuns % 5`, the same for ever.
- **Now:** from 25 escapes on Tier V, a new pressure every 5 escapes, three at most, the oldest giving way:

| Escapes | Depth | On |
|---|---|---|
| 25 to 29 | 1 | Fading Light |
| 30 to 34 | 2 | Fading Light, Veiled Mines |
| 35 to 39 | 3 | Fading Light, Veiled Mines, Fog of Memory |
| 40 to 44 | 4 | Veiled Mines, Fog of Memory, Quiet Feet |
| 45 to 49 | 5 | Fog of Memory, Quiet Feet, Shifting Walls |
| 50 to 54 | 6 | Quiet Feet, Shifting Walls, Lockdown |
| 55 to 59 | 7 | Shifting Walls, Lockdown, The Hound |
| 60 to 64 | 8 | Lockdown, The Hound, Famine |
| 65 to 69 | 9 | The Hound, Famine, Moving Exit |
| 70 to 74 | 10 | Famine, Moving Exit, The Warden's Memory |
| 75 to 79 | 11 | Moving Exit, The Warden's Memory, Twin Wardens |
| 80 to 84 | 12 | The Warden's Memory, Twin Wardens, Swift Death |
| 85 to 89 | 13 | Twin Wardens, Swift Death, Sealed Exit |
| 90 to 94 | 14 | Swift Death, Sealed Exit, **Fading Light II** |
| ... | ... | round again, one strength up |
| 220 on | 40 on | three drawn for each step, each at its full strength |

(Final, with all thirteen pressures.)

This table moves as pressures 3 to 10 are built: each takes its place by `order`.

- **Told:** on the first escape count of a step the run opens with two lines, "DEPTH 3: TWIN WARDENS. ONE ADDITIONAL HUNTER" then "ANSWER: STUN ONE AND LOSE THE OTHER AT A CORNER". Other runs get one line listing what is on. The status bar shows every mark, and the share text names them. How To Play has a THE DEEP row.
- **Toasts wrap now.** A long line used to run off both sides of a phone on the normal UI size (`#toast` was `nowrap`). This is for every toast in the game.

### 12.2 The five, with strengths

| Pressure (id, order) | I | II | III | Answer shown |
|---|---|---|---|---|
| Fading Light (`fading`, 1) | 0.02 tiles a second, 2.5 tiles at most | 0.03, 3 | 0.04, 3.5 | A torch or the lantern |
| Veiled Mines (`veiled`, 2) | seen within 2 tiles | 1 tile | none | The Sixth Sense perk |
| Twin Wardens (`twin`, 11) | 1 more hunter | 2 more | none | Stun one, lose the other |
| Swift Death (`swift`, 12) | up to 15 percent quicker | 20 | 25 | Break their line of sight |
| Sealed Exit (`sealed`, 13) | always locked | none | none | Find the key first |

- Swift Death is always clamped by the speed ceiling, so on Tier V strengths II and III only change the slow hunters (a Bruiser at III is 263 ms).
- **Fading Light counts play time** (`p.st.ms`, in the run save). It used to count from the wall clock, so it went on fading while paused and **started again from nothing when a run was resumed**. Both are fixed.
- **Sight floor:** `FOG_BONUS_MIN = -4.5`. However the dark is stacked (Fading Light III with the Darkness contract would be 5.5) he keeps 3.5 tiles of sight.
- Veiled Mines and Sealed Exit have fewer strengths because a stronger form would break principle 3 (a mine you cannot see at all) or does not exist. `max` on the definition says how many.

### 12.3 The framework

`registerPressure({id, order, max, name, icon, desc(s), counter, start(p), tick(p, dt), save(p), load(p, data)})`. `p` is `{id, def, s, st}`; `st` is plain data and is saved for you (key `prs` in the run save) unless the pressure gives its own `save` and `load`.

| Function | Use |
|---|---|
| `pressureOn(id)` | Its strength this run, 0 when off. The one question game code asks |
| `pressureGet(id)` | The live record, for its `st` |
| `pressureDepth(runs)`, `pressuresAtDepth(d)`, `pressureStepAt(k)` | The ladder. Worked out from the escape count alone, so a restored run has the same set |
| `pressureSetup()` | Called by `initGame` before anything is placed |
| `pressureTick(dt)` | Called by `update` (so not while paused) |
| `pressureRouteOk(blocked)` | **Never mandatory.** With those cells shut (a Set of `r*COLS+c`): can he still walk to the exit, and to the key while it lies on the floor? A pressure that closes a route asks this first |
| `pressureAnnounceLines()` | The opening lines |

- **Never** in the Daily, the Siege, Hunter Mode or the tutorial (`pressuresAllowed`), forced or not. Ironman keeps them.
- **Past the third round** (depth 16 with five pressures) three are drawn for each step from a generator seeded by the step number, not `_rand`, so mazes do not shift and everyone has the same.
- **A pressure whose `start` throws** is written to the Crash Log (kind `pressure`) and the run goes on.
- **To look at one without 25 escapes:** `?pressures=fading3,twin2,sealed` in the address gives exactly those. Sealed Exit needs 2 escapes, as the key always did.
- With nothing on, **no random draw is spent** and the maze is the one it was (tested). Fading Light and Veiled Mines change no placement either.

### 12.4 Checked

- Full suite. Old rite tests in `tests/roadmap.test.js` were replaced by `tests/pressures.test.js`.
- A soak of the real loop: 36 runs at 18 escape counts from 25 to 300, about 58,000 frames, a wandering player, **a save and restore in the middle of each**: the pressure record came back identical every time, the route check held, nothing in the Crash Log.
- Phone-size looks at the opening lines and the status bar with three marks and five hunters.
- **Not checked by a person:** how the first 25 escapes past Tier V feel. `PRESSURE_STEP` (5), `PRESSURE_MAX_ON` (3) and each strength table are single numbers.

### 12.5 Rules for the next pressures

- A new one is `registerPressure` plus `pressureOn('id')` where it acts. Give it an `order` from section 3.1.
- The id is in run saves: never rename it.
- It needs a warning before it bites, a `counter` line, a test, and (if it changes routes) a call to `pressureRouteOk`.
- Random draws at build time use `_rand`/`ri`.

## 13. As built: Fog of Memory and Quiet Feet (step 3, first two, 13 Dec 2026)

Tests: `tests/pressures_fog_quiet.test.js` (10). The ladder table in section 12.1 shows where they fall.

### 13.1 Fog of Memory (`fogmem`, order 3)

- The grey plan of what he has seen (the line of sight memory, `_seen`) **forgets a tile 40 seconds after he last saw it** (25 at strength II, 15 at III).
- **The warning:** a tile fades through the last 30 percent of its life (`FOGMEM_FADE`), so the far end of the plan dims before it goes black. The remembered exit square fades with its tile.
- **The answer:** look again. Anything in sight is stamped fresh every frame, so where he stands never fades.
- The clock is play time (`p.st.ms`), so a pause forgets nothing.
- **Saved:** every remembered tile's age goes in the run save as one base 36 digit of its life (one character a tile, beside the plan itself). After a restart the fading goes on where it was. A save with no ages counts everything as just seen.
- `_seenAt` (when each tile was last seen) is stamped in `losCast` whether or not the pressure is on; `fogMemSweep` runs twice a second; `fogMemAlpha(k)` is what the fog draw asks.
- **Limits:** it only acts with walls blocking sight (the default). The old round light keeps no plan, and Ironman has no memory at all, so there is nothing to forget. **The map scroll powerup from section 3.1 is not built**: the answer today is to look again.

### 13.2 Quiet Feet (`quiet`, order 4)

- A hunter's sound (`minoSoundTarget`, 16 tiles) and the screen shake (`RUMBLE_TILES` 12 of walking, 9 for a Scout) both start from **a half** of that distance (a third at II, a fifth at III).
- Floors: the sound range is never under 3 tiles and the shake never under 1.5, so a hunter on top of you is always heard and felt.
- **The answer:** the DANGER NEARBY warning (8 tiles of walking) and IT IS CLOSE (3) are untouched. At strength I the shake now starts at 6 tiles, inside the warning.
- **Honest limit:** the danger music from `docs/SOUNDS.md` still comes in when a hunter with your scent is within 12 tiles of walking. Quiet Feet does not change that, so music can give away a hunter that is on your trail. If that feels wrong, `DANGER_MUSIC_ON` can be scaled by `quietMult()` in one line.
- No state, nothing saved.

### 13.3 Checked

- Full suite. The soak from section 12.4 again with drawing on: 38 runs at 19 escape counts, about 62,000 frames, a save and restore in each, no errors. It found that a saved age did not round-trip exactly (fixed: rounded, not floored).
- A phone-size look at the plan fading toward its edges.
- **Not checked by a person:** whether 40 seconds feels fair, and how Quiet Feet sounds, since the hunter's sound is judged by ear.

## 14. As built: the Hound and Famine (step 3, second pair, 13 Dec 2026)

Tests: `tests/pressures_famine_hounds.test.js` (12).

### 14.1 The Hound (`hounds`, order 7): changed from the design

**What I found in the code:** every Classic and Scout already "has your scent". A hunter wanders until you come within 12 tiles of it (walls do not matter), and from then on it knows where you are for the rest of the run, until a shadow. So "a hunter that tracks your scent" as section 3.1 put it would have added nothing. A first build (follow a trail only when it happens to cross it) fired in none of ten simulated runs.

**What it is now:** one hunter does not wait to see you.

- You leave a **trail**: every tile you step on, for 20 seconds (35, then 50 at higher strengths).
- The Hound is **drawn to the freshest trail tile within 24 tiles** (`HOUND_SEEK`), so it comes after you from the start of the run, and again after every shadow, while the others still wander.
- When it reaches the trail (2 tiles, `HOUND_NOSE`) or sees you, it has your scent: **it howls and stands for 1.6 seconds first** (the warning: a sound heard from far off, a toast, and its ring brightens). Then it hunts as any hunter does.
- **A stun holds it twice as long** (`HOUND_STUN_MULT`).
- **Answers:** stun it; the shadow wipes the whole trail and you leave none while it lasts; **standing still lets the trail go cold**; beyond 24 tiles of your trail it does not know.
- **Which hunter:** the first Classic, or else a Scout (`houndFit`; a Bruiser, Blind One or Tactician hunts in its own way and is never the Hound). If the Warden sends none that fits, the first hunter is made a Classic.
- **Seen:** a pale dashed ring at its feet. (A mark over its head was hidden by the dark above it, so it was dropped. There is no Hound sprite.)
- **Saved:** the trail, the clock and which hunter it is (`p.st`, its place in `enemies`).
- **Sound:** `hound_howl.mp3`, a stand-in made in code, row in `docs/SOUNDS.md`.
- In a simulation of ten 90 second runs with a player walking with purpose, it howled in seven. In the wandering soak it howled 3 times in 38 runs.
- **Tuning knobs:** `HOUND_TRAIL`, `HOUND_SEEK`, `HOUND_NOSE`, `HOUND_HOWL_MS`, `HOUND_STUN_MULT`.

### 14.2 Famine (`famine`, order 8)

- When the maze has been stocked, each **gold pile and boon on the open floor** is kept with a chance of 60 percent (40, then 25). **Vault gold is worth 1.5 times as much** (2, then 2.5).
- Not touched: weapons and tools, the exit key, the rare Aegis, every trap room's prize (it is paid for in risk), the number of vault piles.
- It is applied last (`famineApply`, after the powerups), with `_rand`, so nothing else in the maze moves (tested against the same seed without it).
- **The warning is the shop.** New for every pressure: **the shop now shows the run to come**, "NEXT RUN, DEPTH 6: Quiet Feet, The Hound, Famine", and on the first escape count of a step a second line with the new pressure's rule and its answer (`pressureShopLines`, the `shopPressure` box above the contracts).
- No state, nothing saved (the items are in the run save as they are).

### 14.3 Checked

- Full suite; the soak of sections 12.4 and 13.3 again (38 runs, about 62,000 frames, save and restore in each, no errors).
- Phone-size looks at the shop box and the Hound's ring.
- **Not checked by a person:** whether the Hound is fair or frightening, how the howl sounds, and whether Famine at 40 percent less is felt at all.

## 15. As built: Moving Exit and the Warden's Memory (step 3, third pair, 13 Dec 2026)

Tests: `tests/pressures_exit_memory.test.js` (12).

### 15.1 Moving Exit (`movexit`, order 9, two strengths)

- **The exit is locked** (the run is always keyed, as with Sealed Exit). **When he takes the key the exit moves far off.** At strength II it moves **once more, the first time he comes within 8 tiles of it** (`MOVEX_NEAR`), and then stays.
- **Where to:** floor he can walk to from where he stands **with every trap room shut**, outside the vault, not on an item or a mine, at least 18 tiles (or 35 percent of the maze's width) from him and 12 from where it was. One of the farthest third. If the maze has nothing that far it settles for less, and with nowhere at all it stays (`exitMoveSpots`, `exitMove`).
- **Told:** "THE EXIT HAS MOVED: IT LIES TO THE NORTH EAST" (after the key's own line), the grinding door sound, and **an amber arrowhead beside him pointing to it for 10 seconds** of play (`MOVEX_MARK_MS`).
- **Saved:** how often it has moved and the clock (`p.st`); the exit's place was already in the run save. After a restart on strength II the second move still comes.
- The exit is only a floor tile and everything that uses it reads `EXIT` live (the Tactician's sealing, guard posts, the pace line), so nothing else had to change. The player to exit path cache is dropped on a move.
- **Audit:** 150 generated mazes with trap rooms, heavy doors and guarded vaults, both moves in each: 300 moves, every one landed on open floor reachable with all rooms shut, the nearest 49 tiles from him.
- **Not done:** a third strength. The pace ghost still measures against the first exit.

### 15.2 The Warden's Memory (`wmem`, order 10): changed from the design

**What the design missed:** the maze is new every run, so "the route you took last run" has no tiles to be drawn on. A route is therefore kept as **sectors**: the map cut 8 by 6 whatever its size (`wmemSector`).

- At the end of every normal run (escape or death) the sectors he passed through go on the profile, newest first, three kept (`lastRoutes`, written in `foldWardenStats`). Recording is always on, so a profile has routes by the time the pressure arrives.
- With the pressure on, **a hunter with nothing to hunt picks 65 percent of its patrol targets from the sectors of his last run** (two runs at II, three at III), `wardenMemPick`, asked by all four places a patrol target is chosen.
- **The warning:** the floor of those sectors carries faint amber marks (`pressureDrawWorld`, a new world space hook drawn over the floor and under everything else).
- **The answer:** cross the map another way.
- **Saved:** the marked sectors are fixed when the run starts and kept in the run save, so a suspended run does not change when another run ends.
- **Honest size of it:** a hunter only patrols until he first comes within 12 tiles of you; after that it hunts. So this changes where you are likely to be found first, and no more. On a profile with no run recorded yet it does nothing.

### 15.3 Checked

- Full suite; the soak of section 12.4 again (38 runs, about 62,000 frames, a save and restore in each, no errors); the Moving Exit audit above.
- A phone-size look at the marked floor, the arrowhead and the toast. A first arrow drawn as a text character read badly, so it is a drawn shape.
- **Not checked by a person:** whether the second move feels cruel or fair, and whether the floor marks are noticed at all.

## 16. As built: Shifting Walls and Lockdown (step 3, last pair, 13 Dec 2026)

Tests: `tests/pressures_walls_lockdown.test.js` (14). Both are safe by how they are made, not only by a check.

### 16.1 Shifting Walls (`walls`, order 5)

- **A piece of wall between two corridors slides open, and later shut again, on a clock.** One piece every 45 seconds (two pieces every 30, three every 20), staggered.
- A piece is a 2 by 2 block of wall chosen by the same test as a secret door: two wide floor on both sides (so a hunter fits), both sides already part of the maze, and a walk round of at least 16 tiles. It keeps clear of secret doors, trap rooms, the vault, the start and the exit (`wallsPick`).
- **Why it cannot cut him off: every piece starts shut.** Shut is the maze exactly as it was made, which was already checked. Opening can only add a way. Shutting only returns to the made maze. It asks `pressureRouteOk` before shutting all the same, and stays open if that ever said no.
- **It never shuts on anyone or anything:** not while he or a hunter is within about a tile of it, nor on an item, a boon, a mine or the exit (`wallsCellsFree`). It waits, still glowing, and tries again.
- **The warning:** for 3 seconds before it moves, a low grind from where it is and an amber glow on the piece (`wallsDraw`). The answer on the screen: "a way that opens for you opens for them".
- **Saved:** every piece, open or shut, its clock and its glow (`p.st.segs`). The grid with an open piece is in the run save as it is.
- **Older saves:** a pressure may now give `noSave(p)`, called when a run save has no record of it. Walls and Lockdown use it to drop the pieces picked for the maze that restore throws away. Without it, pieces from one maze would have moved walls in another.
- A Bruiser or dynamite can break part of a shut piece. That is as before; when the piece next shuts it is whole again.

### 16.2 Lockdown (`lockdown`, order 6): changed from the design

**The design said doors shut and open only by a hold, as heavy doors do.** A heavy door is a wall to the hunters. Gates like that across the corridors would have fenced the hunters into pens until he let them out, which makes the run easier. So:

- **A gate bars him only.** The grid is never changed. The hunters walk through (the gates are the Warden's), and sight and shots pass the bars. Since nothing is ever walled, nothing can be cut off: a gate costs time, with his back to the maze.
- 60 seconds into the run (45, then 30) **a bell rings twice and "THE GATES ARE FALLING" shows; 4 seconds later** 4 gates (6, then 8) fall across straight pieces of two wide corridor (`lockPick`: wall at both ends, the same on both sides, 12 apart, clear of rooms, the vault, items, the start and the exit).
- Before they fall, each gate's place is marked on the floor (a dashed square, flashing once the bell has rung), so they can be learned.
- **He lifts a gate by holding interact beside it for a second**, the heavy door hold with its creak and its small noise (`DOOR_TYPES.gate`, `lockGateNear` feeds `trapDoorNear`). Then it stays up for the run.
- A gate he is standing under waits until he is clear. A blink does not land on a fallen gate.
- The player's own walkability is now `pwk(r, c)`: `wk` and not a fallen gate. Only `movePlayer` asks it.
- **Saved:** the phase and every gate (`p.st`); the bars are back before the first frame after a restart.

### 16.3 Also changed

- `pressureStock()` is the one place the pressures put things in a finished maze (gates, wall pieces, then Famine), last, so nothing else shifts.
- A moved exit never depends on an open wall piece (`exitMoveSpots` counts every piece as shut).

## 17. The whole-game check of the pressures (13 Dec 2026)

Done after the last pair, over sections 11 to 16. The scripts were throwaway.

**What was run**
- **200 generated mazes** on Tier V with trap rooms met, Shifting Walls III, Lockdown III, Moving Exit II and Famine III together: 600 wall pieces, 1,600 gates, 200 exit moves. No gate or piece on a secret door, a room door or in a room; with every room shut the exit and the key were reached at the start, with pieces moving, and after the exit moved; no moved exit needed an open piece; in 198 mazes the grid came back exactly to the maze as made (in the other two the script's player stood beside a piece, which holds it open, as it should).
- **The real game loop**, drawing included, with a player who walks with purpose, takes the key and lifts gates: 22 runs at escape counts from 25 to 300, about 66,000 frames, **a save and restore in the middle of every run**. Every 20 frames: he is not in a wall, no walking hunter is in a wall, the exit and key are reachable, an open piece is wholly open, the sight floor holds. No errors, nothing in the Crash Log. 6 gates lifted, 3 exit moves, wall pieces in 7 runs.
- The same loop found that **my first soak walker was stuck in a corner for most of each run**, so the soaks reported in sections 12 to 15 covered less than I said. With the walker fixed, the Hound simulation of section 14.1 howled 12 times in ten runs (it was 7).
- The full test suite.

**Found and fixed**
1. A saved Fog of Memory age did not come back exactly (section 13).
2. The Hound as designed did nothing (section 14.1), and the Warden's Memory as designed had no tiles to be drawn on (15.2).
3. An older run save would have kept wall pieces and gates picked for another maze (`noSave`, 16.1).
4. A moved exit could have come to depend on an open wall piece (16.3).
5. The exit arrow read wrongly as a text character (15.3).

**False alarms worth knowing**
- A secret door that is open when a run is saved is shut by the restore. That is older behaviour, not a pressure.
- The route check says no while he is sealed in a puzzle room. So a wall piece will not shut while he is sealed in one. Harmless.
- A Blind One can stand in a wall while it phases.

**Not checked by a person:** how any of this feels on a phone. Every number named in sections 11 to 16 is a single constant.

## 18. As built: milestones (step 4, 13 Dec 2026)

In `labyrinth.html`, the block headed `MILESTONES`, above the pressures. Tests: `tests/milestones.test.js` (9).

| Escapes | Title | Gold |
|---|---|---|
| 25 | DELVER | 100 |
| 50 | DEEPWALKER | 200 |
| 75 | WALLREADER | 250 |
| 100 | MAZEBREAKER | 400 |
| 150 | UNCAUGHT | 300 |
| 200 | THREADLESS | 300 |
| 250 | MAZEBORN | 300 |
| 300, 350, ... | MAZEBORN II, III, ... | 300 |

**The titles are my placeholders and Alex's to rename.** Only the text: change `title` in `MILESTONES` and `name` in the matching `ACH_DEFS` row (a test holds them equal). The ids (`deep_25` and so on) are achievement ids and never change.

- **On the escape that reaches one:** the gold is paid, the Escaped screen shows "ESCAPE 50: DEEPWALKER, TITLE EARNED, +200", the share text carries it, and its achievement unlocks (a new THE DEEP tab, seven of them). At 25 the screen also says the Deep begins.
- **The title is the profile's**, from the furthest it has ever climbed (`deepest`, kept through NEW GAME). It shows on the profile card and on the leaderboard. A profile from before this build gets the title its escape count has already earned.
- **The leaderboard** shows "50 RUNS · DEPTH 6" and the title. Its run count was one short (it read the profile before the escape was written to it): fixed.
- **Not in** the Daily, Ironman, the Siege or Hunter Mode (they never reach this code).
- The 25 banner is shown each time a climb reaches 25, so again after NEW GAME. A named hunter at 50 and 100 (section 4, optional) is not built.
- Section 4 said milestones at "25, 50, 75, 100 and then every 50": that is what is built. The gold figures are mine.
