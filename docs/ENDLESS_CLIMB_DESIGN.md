# The Endless Climb (design)

**Status: written 13 Dec 2026. Step 1 (the speed ceiling) is built, see section 11. The rest is design only.**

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
| 2 | The pressure framework, `registerPressure(def)` like `registerTrapKind`: id (never renamed), tell, counter, strengths, save and restore in `saveRunState`, Daily excluded, the never mandatory check for every pressure. Move the five existing rites onto it. | **Fable** |
| 3 | Pressures 3 to 10, one or two at a time, each with its own test | Sonnet each (5 and 6 are Fable-sized) |
| 4 | Depth, milestones, titles, achievements, Depth on the leaderboard | Sonnet |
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
