# Trap Rooms

Status: **steps 1 to 7 are built: six hazards, all six puzzle rooms, the heavy door, the guarded vault, the contracts and achievements** (framework, arrow wall, hallway of blades, pitfall, rolling stone, spiked hinge door, fire vents, statues, levers, memory tiles, rune wheels, glyph hopscotch, plates and blocks). They can appear from 8, 12, 16, 20, 24, 28, 32, 36, 40, 44, 48 and 52 escapes, Tier II up. To look at rooms on a phone, add `?trapdemo=1` (every kind, unlocks ignored) or `?trapdemo=<kind id>` (`arrow_wall`, `blades`, `pitfall`, `rolling_stone`, `hinge_door`, `fire_vents`, `statues`, `levers`, `memory`, `runes`, `glyphs`, `plates`; that kind only) to the address. See sections 13, 15 to 29.

The idea: later in the climb, some mazes get a special room stamped in, a dungeon trap room, the way the treasure
vault is stamped in today. Blades, a rolling stone, pits, arrows, fire, a gas room that seals itself and wants a
puzzle solved. Each is a risk you can choose to take for a reward or a shortcut, with the Minotaur always somewhere
behind you.

## 1. What a trap room is for

The game is about **time and noise**. The Minotaur is not slow, it is just far away until you make a mistake.
So a trap room must never be a separate minigame. It has to put the same pressure on you, in a new shape:

- A trap costs **time** (you stop, wait for a rhythm, solve something) and often **noise** (the existing
  `loudNoise` system, so a sprung trap can call a Minotaur to you).
- A room is always a **choice**, never a toll gate (see 3).
- Everything is readable at a glance on a phone: pictures and shapes, no paragraphs.

## 2. The two jobs a room can have

| Job | Shape | You get | The cost |
|---|---|---|---|
| **Treasure room** | One door, like the vault | Gold, an item, a rare weapon | Survive the trap and spend the time, with a dead end behind you |
| **Shortcut room** | Two doors, joins two parts of the maze | A much shorter route | The trap is on the way; the long way round is still there |

A shortcut room is the best idea in here. It gives the player a way to lose a chasing Minotaur, and it makes the
Minotaur's route choice matter (section 5).

## 3. Rules every room follows (fairness)

1. **Never mandatory.** The generator checks that the exit, the key (sealed-door runs) and the spawn stay connected
   with every trap room removed (the same guard the vault uses, `re2.size>=oldSize*0.92`). If it cannot, the room
   is not placed.
2. **Always telegraphed.** Every harmful thing has a tell before it can hurt you: a clack, a glint, dust falling,
   a hum, a crack in the floor. First time you ever meet a kind, a toast names it (like `variantFirstMeet`).
3. **Solvable by construction.** Puzzles are generated backwards from the solved state, so they can never be
   impossible. Daily mode uses the map seed, so everybody gets the same room.
4. **Not near the start.** No room within 10 tiles of the spawn or the exit.
5. **Timing is generous.** Windows are at least 0.5 s on a phone, and slower on early tiers.
6. **Fast to read.** A room shows its clue inside the room, big, as pictures.

## 4. The catalogue

Every row: the tell, how you beat it, what it costs you when it goes wrong. "Hurt" is the harm question in 10.

### Hazards (reflexes and timing)

| Trap | How it works | Tell | Beat it by |
|---|---|---|---|
| **Hallway of blades** | A 2-wide hallway (so a Minotaur fits, see section 16) with blade slots in the walls. Blades slide across in a rhythm. | Slots glint, a clack just before each swing | Walk the gaps in the rhythm. Fast tiers shorten the gap. |
| **Arrow wall** | Stepping on a hidden plate fires arrows along that row or column. Reuses the projectile code. | Little holes in the wall; the plate is faintly outlined | Step around the outlined plates, or run the lane while it reloads. |
| **Rolling stone** | A long hallway with a plate in the middle. Stepping on it starts a boulder from one end. | Rumble that you can hear from far away | Run to a side niche (marked on the floor) and let it pass. It is loud. |
| **Pitfall** | A room with some cracked floor tiles over a pit. Some are real, some are not. | Dust sifts from the real ones | Learn which, or cross on the solid tiles. A fall costs time (you climb out) plus a hurt. |
| **Spiked hinge door** | A door on a hinge swings back and forth across the hallway, spiked on the edge. | The hinge squeaks before each swing | Slip through while it is open. |
| **Fire vents** | A room whose floor is a grid. Vents flame in a repeating pattern. Fire also lights the room (a bonus against the fog). | A glow, then a roar a beat later | Cross on the tiles that are dark right now. |

### Puzzle rooms (the self-sealing ones)

A puzzle room closes its door behind you when you step two tiles in. **Gas fills the room on a visible meter.**
Solve the puzzle and the door opens and the gas clears. Fail and the gas hurts you. They are the high reward rooms.

| Puzzle | What you do | The clue |
|---|---|---|
| **Statues that face each other** (Alex's idea) | Two or more statues on pedestals. Interact to turn a statue a quarter turn. Make the matching pair face each other. | A plaque shows a sun statue and a moon statue with arrows facing each other. A blue statue and a crescent statue are the pair. |
| **Lever order** | Four levers, each with a glyph. Pull them in the carved order. A wrong pull resets and costs gas time. | A wall carving shows the glyphs in order. |
| **Plates and blocks** | Push stone blocks onto the plates (a tiny Sokoban). Walk into a block to push it. | The plates are drawn on the floor; blocks glow when seated. |
| **Glyph hopscotch** | The floor is a grid of glyph tiles. Only the tiles matching the carved row are safe, the rest fire arrows. | A carved row of 3 to 5 glyphs near the door. |
| **Memory tiles** | Tiles light in a sequence. Step on them in the same order. | The sequence plays once, then again each time you fail. |
| **Rune wheels** | Three discs on a wall. Turn each to its rune. | A plaque shows the three runes. |

More ideas for later: a water-level room (the room slowly floods, move a block to block the drain), a mirror and
torch light-beam room, a weight room (put the right idol on the scale), a gargoyle room (statues that move when
you look away).

## 5. How the Minotaur treats a trap room

This is the key design call. Recommended for v1:

- **Traps hurt only the player.** The Minotaur is superhuman, so it times the blades and walks the plates.
- **The Minotaur is slower through a trap room**, not blocked. Armed hazards add a path cost (it must wait the
  rhythm). Because of that, the AI will often prefer the long way round, which gives you a breather.
- **Sprung traps are loud.** Blades, arrows, the boulder and a wrong puzzle pull call `loudNoise` (a new
  `NOISE_RANGE.trap`). The Minotaur hears it. (Hunter Mode skips this, as `loudNoise` already does.)
- **Puzzle rooms are enterable by the Minotaur** (2 wide doors). A Minotaur that reaches your sealed room waits
  outside the door, which is a real threat when you solve it.
- Later option (v2): **levers that spring the room on the Minotaur** (stun it for 3 seconds), so you can lure it
  into the blades. It is a powerful idea but it changes the balance, so it is its own step.

## 6. Where they come from (generation)

Same family as the vault (`labyrinth.html` around the vault block in `initGame`):

- A template is a small grid of tiles plus object records (blades, plates, statues, levers), sized from 5x5 up
  to 9x9. It is stamped into a spot picked with `ri`, which is the seeded random, so Daily is identical for all.
- The ring is walled, doors are punched, then the **connectivity guard** runs and the stamp is reverted if it
  would split the maze.
- A shortcut room's two doors are on opposite sides and both 2 wide (the Minotaur fits). A treasure room's single
  door may be 1 wide like the vault, so only the player fits.
- `invalidateFloorCache()` after the stamp, like every wall change.
- Counts per map: none on Tier I. One on Tier II and III, two on Tier IV and V and Ascension, up to three on the
  biggest mazes. Never in the Endless Siege (it has no exit to route around), and not in Hunter Mode at first.

## 7. Arriving one at a time

Same idea as the Minotaur kinds, using escapes (`totalRuns`). Suggested order, easiest first:

| Trap | Can appear after |
|---|---|
| Arrow wall | 8 escapes |
| Hallway of blades | 12 |
| Pitfall | 16 |
| Rolling stone | 20 |
| Spiked hinge door | 24 |
| Fire vents | 28 |
| Statue puzzle (the first gas room) | 32 |
| The other puzzles | 36, 40, 44, 48, 52 |

New kinds join at a third of their normal weight then ramp (as `VARIANT_RAMP`). The first meeting shows a toast and
is remembered on the profile (`metTraps`). Daily uses every kind that the Daily tier allows.

## 8. Rewards

- **The vault stays the only weapon room** (decided, see section 14). Treasure rooms hold gold (the best floor gold
  on the map, richer than the vault's, since entering costs something), a Ward or Aegis, utility items, or a clue page
  for the key. **Never** the Minotaur Slayer, a stun bow or crossbow, dynamite or a pickaxe.
- New **contracts**: "Light Foot" (clear a trap room unhurt), "Untouched" (clear a room with no trap sprung).
- New **achievements**: one per kind, plus "Grave Robber" (clear every room kind).
- Shortcut rooms reward themselves, with distance saved.

## 9. Phone controls and screen

- Walking into a block pushes it. A statue, lever or rune wheel uses the **HOLD E / HOLD wrench** interact that
  already exists for defusing, with the target highlighted so it is obvious what you will touch.
- A sealed room shows the **gas meter** at the top. A plaque is drawn large inside the room and can be tapped to
  open a bigger view of it, so a small phone can read it.
- Traps obey the fog (they are drawn when seen and remembered after, `_seen`).
- Art: **first build uses code drawn stand-ins** (like the sound stand-ins) so a room is playable before there is
  art. Pixellab art for statues, blades, boulder, plates and levers follows in its own step.
- Sounds, each with a code made stand-in and a file name for a real recording: `blade_swing`, `blade_clack`,
  `arrow_shot`, `plate_click`, `boulder_roll`, `pit_crack`, `pit_fall`, `fire_roar`, `door_slam`, `gas_hiss`,
  `statue_turn`, `lever_pull`, `rune_chime`, `puzzle_solved`. Added to `docs/SOUNDS.md` in the build.

## 10. Open questions (recommended answer first)

1. **How hard does a trap hit?** Base HP is 1, so "lose 1 HP" is death for most players. Recommended: treasure and
   shortcut rooms **hurt for 1 HP** (so they are optional risk, with clear tells and a safe long way round), and
   the pitfall costs time and a hurt, never an outright kill if you have more than 1 HP. Alternative: traps never
   kill, they cost gold, an item or about 4 seconds, which is gentler and keeps runs going.
2. **Does the Minotaur take trap damage?** Recommended: no in v1 (section 5), levers in v2.
3. **Are puzzle clues always in the room?** Recommended: yes. Later, a clue page can be a pick-up elsewhere on the map.
4. **Do rooms appear in Daily?** Recommended: yes, seeded, same for everyone.
5. **Hunter Mode?** Recommended: none at first.

Answered by Alex (10 Dec): vault stays the weapon room (yes), and the guarded vault is wanted. Doors that need a short
interaction to open were added. All three are in section 14.

## 11. Build plan (each its own branch off `origin/main`, with tests, docs, compare link)

| Step | Contents | Model |
|---|---|---|
| 1. Framework (**built**) | Room stamp, the never mandatory guard, unlock ladder, first meeting toast, room state in the run save, room shell drawing, sealing doors, Minotaur cost and slow, `NOISE_RANGE.trap`, tests. Each trap's own stand-in art and sounds come with that trap. | Fable (large and risky) |
| 2. Arrow wall (**built**) | Plates, the tell, arrows, prize loot. Arrows are the room's own, not the projectile code | Sonnet |
| 3. Hallway of blades (**built**) | Rhythm blades, tiers. A shortcut room, see section 16 | Sonnet |
| 4. Pitfall and rolling stone (**built**) | Cracks, fall and climb out; the boulder run and the niches. See sections 17 and 18 | Sonnet |
| 5. Spiked hinge door and fire vents (**built**) | Swinging door; the vent pattern and the light. See section 20 | Sonnet |
| 6. Puzzle rooms (**all six are built**) | The statue puzzle (section 21), the shell, levers, memory tiles and rune wheels (section 22), glyph hopscotch (section 23), plates and blocks (section 25) | Fable for the first and the last, Sonnet between |
| 6b. Interaction doors (**built**) | Hold-to-open heavy door on treasure rooms, see section 26 | Sonnet |
| 6c. Guarded vault (**built**) | A trap room in front of the vault door, see section 27 | Fable (it touches vault, key and contract rules) |
| 7. Contracts, achievements (**built**) | Light Foot, Untouched, 15 achievements, see section 28. The whole-game check is section 29 | Fable (with the check) |
| 4c. Trap art import (**built**) | The sword, door and vent strips imported, the sword used by the blades. See section 19 | Sonnet |
| 8. Real art and sounds | Pixellab import for the rest, recordings | Sonnet |
| 9. (maybe) Levers that spring a room on the Minotaur | A balance step | Fable |

## 12. Rules for whoever builds it

- Every new random draw uses `_rand`/`ri`, never `Math.random`, so Daily stays identical.
- A room's state (plates pressed, statues turned, gas time, lever progress) goes into `saveRunState` and back, with a test.
- A new place that makes noise calls `loudNoise` through one helper, never by hand.
- Loops that walk `traps` already assume mines (`t.def===WEAPONS.mine`, bug B6). Rooms use their own array, `trapRooms`.
- Run `node tests/runner.js`, register new tests there, update `FEATURES.md` and this doc in the same commit.

## 13. As built: the framework (step 1)

All in `labyrinth.html`, the block headed `TRAP ROOMS: the framework`, just above `initGame`. Tests: `tests/trap_rooms.test.js`.

**Adding a trap is one call**, `registerTrapKind({...})`:

| Field | Meaning |
|---|---|
| `id`, `name`, `desc` | The id is saved in runs and on the profile, so **never rename it**. Name and desc are the first meeting toast. |
| `job` | `'treasure'` (one door, 1 wide unless `doorWide`) or `'shortcut'` (two doors on opposite sides, each 2 wide). |
| `size` | `[rows, cols]` of the inside, or a function returning that (use `ri` in it). |
| `unlock`, `minTier`, `weight` | Escapes before it can appear (default 0), lowest tier (default 2), draw weight (default 1). |
| `minoCost`, `minoSlow` | Extra path cost per cell for a Minotaur while the room is armed (default 6) and its walking speed inside (default 0.6). |
| `build(room)` | Place the trap: push plain data into `room.objs`, set `room.st`, may wall cells inside. Use `ri`/`_rand` only. |
| `onEnter(room)`, `onLeave(room)`, `update(room, dt)`, `draw(room)` | Hooks. `draw` is in world space, over the floor and under items. |
| `armed(room)` | Optional. Default: armed until `room.cleared`. |
| `save(room)`, `load(room, data)` | Optional extra save data. `room.objs` and `room.st` are saved for you, so keep them plain data. |

A room is `{id, kind, job, r0, c0, r1, c1, doors:[{cells, out, side, open}], objs, st, entered, cleared, sealed, sprung, hurt}`.

Helpers a kind uses: `trapNoise(room, r, c, scale)` (the only way a room makes noise), `trapHurt(room, reason)` (one hit point),
`trapRoomSeal(room, true|false)` (refuses while someone stands in a doorway), `trapRoomClear(room)` (disarms and reopens),
`trapRoomAt(r, c)`, `trapInside(room, r, c)`.

**Placement** (`stampTrapRooms`, called in `initGame` right after the exit is chosen):
- Count: none on Tier I, one on II and III, two from IV, one more when the maze is 79 or more columns wide (cap 3).
- Keep-outs: 10 tiles from the spawn and the exit, clear of the vault, other rooms and secret doors.
- **Never mandatory**: measured with every room's doors shut, the spawn still reaches the exit, the vault and every other
  room's doorstep, and at most 12 dead-end cells are lost. So every item and the key can be reached without entering a room.
- A shortcut is only placed where the way round is at least 24 steps and 2.5 times the way through.
- The maze's own items, powerups, the key and the Minotaur spawns never land in a room. The kind places the prize.
- `repairEnemyGraph` never breaches a room's ring.
- With no kind open there is **no random draw**, so mazes are exactly as before (tested). The Daily changes on the day the first kind ships.

**Not handled yet (for later steps):** a Bruiser charge, Tactician dynamite and the player's pickaxe can break into a room
through its ring, as they can with the vault. A sealed puzzle room (step 6) will need its ring and shut doors made unbreakable.
Rooms are not marked on any map. `trapdemo` chambers never appear in the Daily.

## 14. Decided 10 Dec: roles, the guarded vault, interaction doors (design only, not built)

### 14.1 The vault and the trap rooms have different jobs

| | Vault (exists) | Treasure trap room | Shortcut trap room |
|---|---|---|---|
| Pays | 4 to 6 items: gold, dynamite, stun bow or crossbow, pickaxe, rare Slayer, rare Aegis | Gold (richer than the vault's), a Ward or Aegis, utility items, a key clue page | Nothing. The distance saved is the prize |
| Cost to enter | None, but a dead end | A trap or a puzzle | A trap or a puzzle, with a long way round as the alternative |
| Weapons | **Only source of the rare weapons** | **Never** | Never |

The framework needs one small thing for this: a kind's `build` may only place loot from a "room loot" list that has no weapon in it
(tested, so a later kind cannot add a Slayer by mistake).

### 14.2 Guarded vault

Some vaults are not reached straight from the maze. Their single door opens into a **guard chamber**, a small trap room, and
the trap room's own door is the one that opens onto the maze. To reach the Slayer you cross the trap.

- Chance: none before Tier III, then about one vault in three, rising a little each tier. It reuses the unlock ladder: a vault
  is only guarded by a kind the profile has already met.
- The guard chamber is the same room framework: stamped against the vault ring, kind picked from the open kinds, ring walled,
  the vault door becomes its far door. The vault squeeze gap (1 wide) stays, so Minotaurs still cannot get in.
- **Never mandatory still holds, and there is one catch.** Today the sealed-door **key** is inside the vault 40 percent of the
  time. A guarded vault would then make the trap mandatory. Rule: **a guarded vault never holds the key.** The key is placed
  out in the maze for that run. Tested: key reachable with every trap room shut.
- The Tomb Raider contract (enter the vault) gets harder with a guard. Recommended: the payout stays 80, and the contract is
  not offered on a run whose vault is guarded and whose profile has not met that trap kind.
- The Bruiser can smash into a vault today. With a guard it could smash around the trap. Recommended: allow it, since the Bruiser
  already skips the vault door. It is a Bruiser perk, and a loud one.

### 14.3 Interaction doors

A door that is shut until the player does a short **hold** next to it, the same hold prompt as digging a wall and defusing a
mine (HOLD E, or HOLD wrench on a phone). The door is a wall tile until opened.

| Door | Hold | Noise | Use |
|---|---|---|---|
| Heavy door | about 1 second | a small creak, 40 percent of the trap noise range | The front door of a treasure room. Costs time with your back to the maze |
| Stuck door (later) | about 2 seconds | silent | A quiet way in, when a Minotaur is near |
| Forced door (later) | about 0.5 second | loud, full trap range | The hurried way in. A choice between the two |

- **Minotaurs:** a shut interaction door is a wall to them (they do not open it). Once you open it, it stays open, so a Minotaur
  that follows can use it. A room entered through a door is therefore a gamble: you cannot hide in it as you can in the vault.
- **Tell and prompt:** the shut door is drawn as a heavy door with a handle. A prompt shows when you stand next to it
  ("HOLD E TO OPEN"), with a progress ring. Moving away cancels the hold, as digging does.
- **Where:** treasure room front doors, the guard chamber's outer door, and later any sealed puzzle room's exit (which opens
  when the puzzle is solved instead).
- **Framework change:** a door gets `lock:'hold'` and `holdMs`. Closed, its cell is `WALL`, so the never mandatory check
  (which already measures with doors shut) is unchanged. `trapRoomSeal` is reused to open it. The noise goes through
  `trapNoise`. A Bruiser charge, dynamite and the pickaxe can still breach the wall, as with the vault. That stays allowed
  for treasure rooms and must be blocked for sealed puzzle rooms (step 6).
- **Saved:** open or shut, in the run save, with the rest of the room.

### 14.4 What changes in the build plan

Step 2 (the arrow wall) goes ahead as planned and does not need any of this. Step 6b (interaction doors) goes before the puzzle
rooms, because the puzzle rooms need a door that opens when solved. Step 6c (guarded vault) comes after at least three trap
kinds exist, so the guard has something to be.

## 15. As built: the Arrow Wall (step 2)

Kind id `arrow_wall` (never rename). A treasure room, 5 by 7 or 7 by 5, one narrow door. Opens after **8 escapes**, Tier II and up.

- **The floor:** every tile that is not on the safe path is a plate with a 65 percent chance, the rest is bare floor. Each plate is drawn
  as an outlined square with a chevron for the way its arrows fly. The room is built backwards: a random staircase of plate-free
  tiles runs from the first tile inside the door to the three prize tiles, so **there is always a way in and out without a plate**.
- **Stepping on a plate:** a click, the slit in the wall at the end of its lane glows and the lane lights up. After the **tell** one arrow flies the
  whole row or column. The tell is `max(520, 780 - 60 * tier)` ms (660 on Tier II down to 520 from Tier V). Never under half a second.
- **Arrow:** about 9.5 tiles a second, one hit point (a hit goes through `trapHurt`), stopped by nothing but leaving the room.
  A step to the side is enough. An invincible player is missed.
- **Reload:** a fired plate is dead for 2.6 s (drawn dim), then live again. Standing on a reloading plate does nothing.
- **Noise:** every volley calls `trapNoise` at the trap range (14), so a Minotaur may come. The click is quiet.
- **Minotaur:** plates only react to the player. The room costs a Minotaur 4 extra path cost a tile and slows it to 0.8 inside (it picks the long way round more often).
- **Prize:** three tiles on the far side. Gold at 1.3 times a vault pile (`TRAP_LOOT_GOLD_MULT`, about 130 for the room) or a 12 percent Aegis, never two Aegis, **never a weapon**
  (`trapLootPick`, `placeTrapRoomLoot`, the one place treasure rooms get loot; a later kind only names its prize tiles in `room.st.prize`).
  Placed after the vault's loot in `initGame`. Taking all three marks the room `cleared`. The plates stay live, so the way out is no safer.
- **Saved:** plates (timers included) and arrows in flight live in `room.st`, so a suspended run brings them back.
- **Sounds:** `arrow_shot.mp3` and `plate_click.mp3`, with code made stand-ins (see `docs/SOUNDS.md`).
- **Tuning knobs:** `ARROW_REARM_MS`, `arrowTellMs`, `arrowSpeed`, the 0.35 bare floor chance in `arrowWallBuild`, `TRAP_LOOT_GOLD_MULT`.
- Tests: `tests/arrow_wall.test.js`. The framework tests (`tests/trap_rooms.test.js`) remove the real kinds so they test the framework alone.
- The Daily maze changes with this step, since the Daily uses every kind its tier allows.

## 16. As built: the Hallway of Blades (step 3)

Kind id `blades` (never rename). A **shortcut room**: a hallway 2 tiles wide and 7 or 9 long, running either way, with a 2 wide door at each end.
Opens after **12 escapes**, Tier II and up. The doc's first sketch said 1 wide, but a shortcut has to let a Minotaur through (section 5), so it is 2 wide.

- **The blades:** one every other tile, so the entry tile, the exit tile and every tile between two blades are **safe gaps** (3 blades in a 7 hallway, 4 in a 9).
  Each sits in a slot in the long wall (alternating sides) and slides across the whole width. Drawn as a steel bar with teeth; the lane it runs in is a faint groove.
- **The beat of one blade:** open (safe) -> tell -> out (110 ms) -> hold (190 ms) -> back (140 ms). The slot glows amber and **clacks** when the tell starts, and the tip trembles out of the slot.
  Nothing cuts during the tell. The numbers come from `bladeTimes()`: tell `max(520, 740 - 50 * tier)` ms (590 on Tier III, 520 from Tier V, **never under half a second**),
  open `max(1000, 1900 - 150 * tier)` ms (1450 on Tier III, 1150 from Tier V). The Daily uses the Tier III beat for everybody.
- **The rhythm:** every blade has its own phase, set when the room is built (a step of 0.2, 0.33 or 0.5 of the cycle between neighbours), and all of them run on **one clock that never stops**,
  so the pattern can be learned by watching from outside the door. A long frame is cut to 50 ms so a blade never skips past its tell.
- **The cut:** the swept part of the blade against the player's centre, with the tip 0.1 tile generous to the player (`bladesUpdate`). A hit goes through `trapHurt` ("CUT DOWN BY A BLADE TRAP"). An invincible player is missed.
- **Fair by test:** a scripted careful walker (waits in a gap until the next blade stays safe for the crossing) gets through on every tier, both directions, 30 mazes (`tests/blades.test.js`).
- **Noise:** a swing is loud (`trapNoise`, range 14 x 0.7, about 10) **only while the player is in the hallway or at a door**, at most one noise every 2.4 s. When nobody is in it the room still clacks and swings
  (heard by distance) but the Minotaur is not called.
- **Minotaur:** never hurt. It pays 3 extra path cost a tile and walks at 0.85 inside, so it often takes the long way round, but the shortcut is open to it.
- **No prize:** a shortcut room pays nothing (its reward is distance saved). `placeTrapRoomLoot` skips it.
- **Placement:** needs the way round (with the room walled off) to be at least `max(24, 2.5 x the way through)`. New in the framework: a kind can set `longAxis` so its doors go at the two short ends, never in the long walls,
  and a wide-doored kind is turned down cheaply when there is no 2x2 of floor to open onto at both ends (`_trapWideDoorsPossible`), so it can try 400 spots instead of 60. In 25 mazes per tier
  with only this kind open, 35 to 41 of 50 rooms were placed (before: 16 to 23). Where it finds no spot, `stampTrapRooms` falls back to another open kind.
- **Saved:** the beat of every blade lives in `room.st` (`blades[i].t`), so a suspended run carries on from the same moment.
- **Sounds:** `blade_clack.mp3` (the tell) and `blade_swing.mp3` (the swing), with code made stand-ins (see `docs/SOUNDS.md`).
- **Tuning knobs:** `bladeTimes()` (open, tell, out, hold, back), the step list `[0.2,0.33,0.5]` and the lengths 7 and 9 in `bladesBuild` and the kind's `size`, `minoCost` and `minoSlow`, the 2.4 s noise limit, the 0.5 tile cut width in `bladesUpdate`.
- Tests: `tests/blades.test.js`. `?trapdemo=blades` in the address shows only this room.
- The Daily maze changes with this step, since the Daily uses every kind its tier allows.

## 17. As built: the Pitfall (step 4a)

Kind id `pitfall` (never rename). A **treasure room**, 5 by 7 or 7 by 5, one narrow door. Opens after **16 escapes**, Tier II up. Built like the arrow wall: backwards from the prize.

- **The floor:** flagstone seams everywhere. Off the safe path every tile is plain (25 percent), **cracked and solid** (37 percent) or **cracked and hollow** (38 percent). Some solid path tiles carry a crack too, so cracks alone do not give the way away.
  **Dust sifts from the hollow ones** (a puff for 0.75 s every 1.9 s, each on its own beat). Dust is the tell.
- **Stepping on a hollow tile:** it cracks (sound) and crumbles after `pitTellMs()`, `max(520, 760 - 50 * tier)` ms, never under half a second. Step off in time and nothing happens, but **the tile is a hole for good** (saved).
  Stay and you fall. Walking into a hole is a fall at once. A hole is drawn black with a rim, so it cannot be missed.
- **A fall:** one hit point through `trapHurt` ("FELL INTO A PIT"). On 1 HP that is death. With a spare hit point you **climb out for 2.2 s**: `_trapLockMs` makes `movePlayer` do nothing (the one framework
  addition for this), a loud thud (`trapNoise` x 0.8), a "CLIMBING OUT" toast, then you stand on the first solid tile inside the door. An invincible player (just hurt, or the Aegis) does not fall.
- **Safe by construction:** the path of solid tiles from the first tile inside the door to the three prize tiles never includes a hollow tile (tested over 25 mazes), so a hole can never close the way in or out.
- **Prize:** the three far tiles, gold or a rare Aegis (the shared `placeTrapRoomLoot`, never a weapon). Taking all of it marks the room cleared; the floor stays hollow.
- **Minotaur:** only the player sets tiles off. Path cost 3, walks at 0.85 inside.
- **Saved:** every tile's state and timer, and a climb in progress (the lock comes back with it).
- **Sounds:** `pit_crack.mp3` (a tile starts to go), `pit_fall.mp3` (a tile gives way, or you drop), code made stand-ins.
- **Tuning knobs:** the tile odds in `pitfallBuild`, `pitTellMs`, `PIT_CLIMB_MS`, the dust cycle in `pitfallDraw`.
- Tests: `tests/pitfall.test.js`. The prize and path code is a copy of the arrow wall's (so the Daily draws of the arrow wall did not change); a later clean up could share it.

## 18. As built: the Rolling Stone (step 4b)

Kind id `rolling_stone` (never rename). A **shortcut room**: 4 tiles across and 9 or 11 long, either way, a 2 wide **lane** down the middle with a 2 wide door at each end, lined up with the lane (`doorOk`, new in the framework).
Opens after **20 escapes**, Tier II up. A Minotaur fits through (tested with a size 2 path).

- **The niches:** the two outer lines are wall, except **a niche every other tile**, alternating sides (4 in a 9 hallway, 5 in an 11). A niche is a green floor square with a chevron pointing into it. While the rumble runs the niches pulse.
- **The plate:** across both lane tiles in the middle, so **you cannot cross without pressing it**. Drawn as an outlined box with a circle.
- **Pressing it:** a click, a long rumble (`boulder_roll`, heard up to 30 tiles away), dust falls at the end the boulder will come from, and a **loud** noise (`trapNoise` x 1.2, about 17). The tell is `stoneTellMs()`,
  `max(900, 1300 - 80 * tier)` ms (1140 on Tier II down to 900 from Tier V). Then the boulder starts, **from the end you were heading for**, so it rolls at you.
- **The boulder:** two tiles across, `stoneSpeed()` 5.5 tiles a second on Tier II up to 7 from Tier V. It crushes (one hit point, "CRUSHED BY A BOULDER") anything on the lane: the hit is a circle of 1.2 tiles around its centre line. A niche is 1.5 tiles off that line, so a player in one is missed.
  An invincible player is missed. It rolls out through the far door and is gone.
- **Reload:** the plate loads again 6 s after the boulder has gone. Standing on a spent plate does nothing.
- **Fair by test:** a runner who dives for the nearest niche the moment the plate goes down lives on every tier and from both directions (30 mazes), with a lot of time to spare. The farthest nearest niche is about 3 steps away.
- **Dark corridors:** the boulder is drawn but follows the fog like everything else, so it may only be seen when close. The rumble, the dust and the pulsing niches are the warning.
- **Minotaur:** it does not press the plate and is not hurt. Path cost 5, walks at 0.85 inside, so it usually takes the long way round.
- **No prize:** a shortcut pays nothing.
- **Saved:** the plate's cooldown, the tell and the boulder in flight.
- **Sounds:** `boulder_roll.mp3` (a 2.4 s swelling rumble), plus the shared `plate_click.mp3`. Code made stand-in.
- **Placement:** in 25 mazes per tier, 28 to 35 of 50 rooms were placed with this kind alone open. Where it finds no spot another open kind is used.
- **Tuning knobs:** `stoneTellMs`, `stoneSpeed`, `STONE_REARM_MS`, the niche spacing in `stoneBuild`, the 1.2 tile hit radius in `stoneUpdate`, the lengths 9 and 11.
- Tests: `tests/rolling_stone.test.js`.
- The Daily maze changes with this step.

## 19. As built: the trap art import (step 4c)

Alex made three Pixellab pieces: a sword, a spiked hinge door and a vent. Each zip is one PNG strip of 8 static views of the same object (south, south-east, east, north-east, north, north-west, west, south-west). They are not animations, so every trap turns them in code.

- **Where they live:** the zips are kept in `pixellab/traps/` (`Sword_Trap`, `Spiked_Door`, `Vent`). `python3 scripts/import_trap_art.py` copies each strip unchanged to `sprites/traps/blade.png` (cell 80), `hinge_door.png` (cell 128) and `vent.png` (cell 64) and writes `sprites/traps/traps.json`. `--check` exits 1 when they are out of date. This is a separate path from `scripts/import-pixellab.js`, which is for characters only. A new trap piece is a zip in `pixellab/traps/` plus a row in `NAMES` in the script.
- **`TrapArt`** (in `labyrinth.html`, before the blades): `want(name)` loads a strip when first asked and trims each of the 8 views to its own pixels, `draw(name, dir, x, y, {h, rot, pivot, flip, alpha})` scales the trimmed view to the height `h`, turns it by `rot` about `pivot` (fractions of the trimmed view) and draws it with smoothing off. It returns false until the picture has loaded, so a trap draws its code made shape first and the picture takes over when it arrives.
- **Sword (used now):** the `south` view turned a quarter turn so the point runs across the hallway. The blades room clips it to the hallway so the part still in the wall slot is hidden. The old drawn steel bar stays as the fallback.
- **Door (step 5):** the thin `east` view is a side view of the slab (spikes on its right, hinge cylinders on its left). Drawn in plan it is a bar turned about its hinge end, so the swing is a rotation from lying along the hallway (0 degrees) to across it (90 degrees). Use `rot: Math.PI/2 + swing` with the pivot on the hinge, checked in a preview at 0, 30, 60 and 90 degrees. Use `west` or `flip` for spikes on the other side. `south` is the spiked face and `north` the back, for a door seen closed.
- **Vent (step 5):** the `south` view is a round floor grate. The fire is drawn in code: an orange glow under the grate as the tell, then flames and a bright core while it burns. `north` has the latch at the top if a vent ever needs turning.
- **Tests:** `tests/trap_art.test.js` (files, sizes, manifest, script check, trimming, drawing maths, blades with and without the picture).
- Both pieces are used by step 5, see section 20.

## 20. As built: the Spiked Hinge Door and the Fire Vents (step 5)

### 20.1 Spiked Hinge Door

Kind id `hinge_door` (never rename). A **shortcut room**: a hallway 2 wide and 7 or 9 long, either way, a 2 wide door at each end (the framework's `longAxis`, like the blades). Opens after **24 escapes**, Tier II up.

- **The door:** hung on a hinge a little inside the long wall, 1.8 tiles long, drawn from the imported `hinge_door` art (the thin `east` view turned about its hinge end, flipped so the spikes lead the swing; a plank with teeth is the fallback). It rests flat on the wall, so it is **open**.
- **A station:** a door owns two tiles along the hallway. The tiles before it, between two doors and after it are safe for ever (tested, both rows). A 7 hallway has one door (tiles 2 and 3), a 9 has two, hung on opposite walls half a beat apart (tiles 1, 2 and 5, 6), so tiles 3 and 4 are a gap to wait in.
- **The beat:** open -> tell -> swing (300 ms) -> hold across (450 ms) -> swing back (380 ms). The hinge squeaks and the door shudders in the tell, and nothing hurts. The hit is the door's whole length (centre line, 0.38 tile reach) from the first moment of the swing until it is flat again. The swept quarter circle is tinted on the floor (amber in the tell, red while it moves) so the danger reads in the dark.
- **Times** (`hdoorTimes()`): open `max(1250, 2300 - 190 * tier)` ms, tell `max(600, 900 - 60 * tier)` ms (never under half a second). The Daily uses the Tier III beat. The clock never stops, so the rhythm can be learned from outside.
- **Fair by test:** from anywhere in a station you can reach safe ground within the tell, and a scripted careful walker (waits for a door to stay still long enough, never stops inside one) gets through both ways, along either wall, on every tier, over 32 mazes (`tests/hinge_door.test.js`).
- **Noise:** the slam when the door reaches the far wall is loud (`trapNoise` x 0.7) **only while the player is in the hallway or at a door**, at most every 2.4 s. The squeak and slam sound for anyone nearby.
- **Minotaur:** never hurt. Path cost 4, walks at 0.85 inside, so it often takes the long way round.
- **No prize.** **Saved:** every door's beat time in `room.st.doors[i].t`.
- **Sounds:** `hinge_squeak.mp3` (the tell) and `door_slam.mp3` (the door reaches the far wall), code made stand-ins.
- **Tuning knobs:** `hdoorTimes()`, `HDOOR_LEN`, `HDOOR_HIT`, the hinge offsets in `hdoorGeom`, the station tiles `[2]` and `[1, 5]` in `hdoorBuild`.
- **Placement:** in 25 mazes per tier with only this kind open, 35 to 41 of 50 rooms were placed.

### 20.2 Fire Vents

Kind id `fire_vents` (never rename). A **treasure room**, 5 by 7 or 7 by 5, one narrow door. Opens after **28 escapes**, Tier II up. Built backwards from the prize, like the arrow wall.

- **The floor:** a staircase of tiles from the first tile inside the door to the three prize tiles (`room.st.path`). **Every second tile of it is a bare island** (the entry tile first) and the tiles between are vents, so a vent is never crossed without a safe tile on each side. Off the path about 55 percent of the tiles are vents too. Prize tiles are bare.
- **The beat of a vent:** dark (safe) -> glow and a pulsing ring and a hiss (the tell) -> flames -> cooling (safe). `ventTimes()`: dark `max(1450, 2300 - 170 * tier)`, tell `max(600, 900 - 60 * tier)` (never under half a second), fire 900 ms, cool 300 ms. The Daily uses the Tier III beat.
- **Waves:** a vent is in group `(row + col) mod 3`, and the three groups run a third of a beat apart, so fire rolls across the room in diagonal bands. The pattern can be read from the door.
- **The burn:** only the tile the flames stand on, only while they burn (`trapHurt`, "BURNED BY A FIRE VENT"). A tile you only stand beside is safe. An invincible player is missed.
- **The light:** burning vents cut the fog open (a kind may give `lights(room)`, circles in world pixels; `drawTrapLights` in the fog code cuts them with destination-out). The glow in the tell is dim, the flames bright, cooling fades. This is the "fire also lights the room" bonus against the fog, and it is also a way to see the room from the door.
- **Fair by test:** the scripted careful walker (leaves an island only when the vent ahead stays dark long enough to cross) reaches the prize and returns on every tier, over 30 mazes (`tests/fire_vents.test.js`).
- **Noise:** one hiss and one roar a group, not a sound a vent. A roar calls `trapNoise` (x 0.6) **only while the player is in the room or at its door**, at most every 2.4 s.
- **Prize:** the shared `placeTrapRoomLoot`: gold (1.3 times a vault pile) or a 12 percent Aegis, never a weapon. Taking all of it clears the room; the vents keep burning.
- **Minotaur:** never hurt. Path cost 4, walks at 0.8 inside.
- **Saved:** every vent's clock in `room.st.vents[i].t`.
- **Sounds:** `vent_hiss.mp3` (the tell) and `fire_roar.mp3` (the burst), code made stand-ins. The vent grate is the imported `vent` art; the flames, glow and ring are drawn in code.
- **Tuning knobs:** `ventTimes()`, the 0.45 bare chance in `ventsBuild`, the group count 3, the light radius in `ventsLights`.
- **Placement:** in 25 mazes per tier with only this kind open, 39 to 47 of 50 rooms were placed.

### 20.3 Framework changes

- `kind.lights(room)` (optional) and `drawTrapLights(bleed)`, called from `drawFog` after the fog is cut. Another kind that glows can use it.
- The Daily maze changes with this step.
- Tests: `tests/hinge_door.test.js`, `tests/fire_vents.test.js`. Six kinds together soaked in 24 mazes (72 rooms, 900 ticks each, with drawing): 0 errors.

## 21. As built: the Statue Room, the first puzzle room (step 6)

Kind id `statues` (never rename). A **treasure room**, 5 by 7 or 7 by 5, one door **one tile wide**. Opens after **32 escapes**, Tier II up.

### 21.1 The puzzle

- **Statues:** three on Tier II, four from Tier III. Each stands on a pedestal, carries a sign (sun gold, moon blue, star white, eye green, all different in one room) and faces north, east, south or west. A bold pointer in the sign's colour shows the facing.
- **The clue:** two signs with arrows pointing at each other. It is carved on a plaque on the first tile inside the door, and shown large at the bottom of the screen as soon as you stand in the room, with the words "THE DOOR WILL SEAL BEHIND YOU". So the clue can be read before you commit.
- **Sealing:** one step past the plaque the door slams (a full trap noise, so a Minotaur may come and wait outside), the doorway turns to stone and the **gas meter** starts under the clue.
- **Turning:** stand beside a statue and press interact (E, or the wrench on a phone). One press is a quarter turn clockwise, 0.3 s. It is a press, not a hold: with up to six turns to make, a hold was too slow on a phone. The statue a press would turn has a pulsing ring. Between two statues the one you face is chosen.
- **Solved** when the two statues on the plaque face each other. The door opens, the gas stops, the room is cleared and stays open for good. The other statues are there to mislead and turning them does nothing.
- **Built backwards, so always solvable:** the pair is placed in one row or column with nothing between, then both are turned to a wrong facing. Two to six presses solve it (tested with the real button over 30 mazes).
- **The gas:** `statueGasMs()`, `max(20000, 34000 - 3000 * tier)` ms: 28 s on Tier II, 25 on III, 22 on IV, 20 from V. The Daily uses 25 s. A green haze thickens as it runs down, a warning sounds under a third, the bar turns red. When it runs out the gas takes **one hit point** ("CHOKED ON THE GAS") and the meter starts again from half, so a player with hit points to spare can still finish. An invincible player is spared that hit.
- **Prize:** five tiles of gold along the far wall (the shared `placeTrapRoomLoot`: 1.3 times a vault pile each, a 12 percent Aegis, never a weapon). About 215 gold, the richest room so far. It can be taken before or after solving.

### 21.2 Where it departs from the first design

- **The Minotaur cannot come in.** Section 5 said puzzle rooms would have 2 wide doors. With a sealing door that could shut a Minotaur in with you, which is not a fair death. The door is one tile wide, like the vault, and the Minotaur waits outside. The slam is what calls it.
- **A press, not a hold** (above).

### 21.3 Framework additions (for the next puzzles)

- `kind.fortress`: the ring and everything inside hold against the pickaxe ("THIS STONE WILL NOT BREAK"), dynamite and a Bruiser's charge (the charge ends at the ring, and he does not charge again for 4 s or while you stand in a fortress). `trapWallLocked(r, c)` is asked by every place that turns wall into floor during play. **A new place that breaks walls must ask it.**
- `kind.interact(room)`: `playerInteract` asks the room first (`trapInteract`); true means the press was used.
- `kind.hud(room, context, width, height)`: drawn over the fog in screen pixels (`drawTrapHud`), for a clue and a meter.
- `kind.seeThrough(room)`: solid cells that sight passes over (`_trapGlass`, read by `losCast`). A pedestal is a wall to feet and not to eyes, so the room is not full of shadows.
- A sealed room with nobody inside (a blink out) opens and resets its meter.

### 21.4 The rest

- **Pedestals** stand only where the row and column inside the room are both odd, so each is a pillar with floor on all four sides and no tile can be cut off (tested).
- **Saved:** every statue's facing, the meter, solved, and the sealed door (the framework's `sealed`).
- **Sounds:** `statue_turn.mp3`, `gas_hiss.mp3`, `puzzle_solved.mp3`, plus `door_slam` and `door_open`. Code made stand-ins.
- **Art:** drawn in code for now. Pixellab statues can replace `statuesDraw`'s figure later through `TrapArt`.
- **Tuning knobs:** `statueGasMs`, `statueCount`, `STATUE_TURN_MS`, the half refill and the 0.3 warning in `statuesUpdate`, five prize tiles.
- **Placement:** in 25 mazes per tier with only this kind open, 39 to 46 of 50 rooms were placed. Seven kinds together soaked in 28 mazes (84 rooms): 0 errors.
- **Not done:** the tap-to-enlarge plaque (the screen panel does that job), the other five puzzles, a contract or achievement for it. The gas does not harm a Minotaur (none can be inside).
- Tests: `tests/statues.test.js`. The Daily maze changes with this step.


## 22. As built: three more puzzle rooms and the puzzle shell (step 6, the rest of the first batch)

Kind ids `levers`, `memory` and `runes` (never rename). All three are treasure rooms, 5 by 7 or 7 by 5, one door one tile
wide, fortresses, Tier II up. They open after **36, 40 and 44 escapes**, so the ladder is now statues 32, levers 36, memory
40, runes 44. Each pays the shared treasure prize (gold at 1.3 times a vault pile, a 12 percent Aegis, never a weapon):
levers pay four tiles (the easiest puzzle), memory and runes five. `?trapdemo=levers`, `?trapdemo=memory` and
`?trapdemo=runes` show them.

### 22.1 The puzzle shell (what every puzzle room shares)

The statue room's sealing, meter and drawing were lifted into functions every puzzle uses, so a new puzzle is only its
own rules and pictures. The statue room runs on them with no change in behaviour (its 18 tests were the guard).

- `puzzleBase(room, nPrize)`: the plaque tile (`entry`), the prize tiles along the far wall, the meter (`gas`, `gasMax`) and the flags. A kind builds `room.st` from it.
- `puzzleTick(room, dt, {solved, seal, hold, onSeal, onReset})`: one step past the plaque tile the door slams (a full trap noise), the doorway turns to stone and the meter starts; `solved` opens the door for good; a sealed room with nobody inside opens and resets; the meter runs, warns under 30 percent, and on empty takes one hit point and starts again from half. `hold` makes the meter wait (the memory tune).
- `puzzlePenalty(room, frac)`: a wrong move costs a share of the meter, and can run it out (the same hit).
- `puzzlePlaque`, `puzzleHud`, `puzzleGasDraw`: the plaque on the entry tile, the large clue and the meter on the screen, and the green haze. A kind only supplies `clueFn(context, R, maxWidth)`.
- `puzzleFrame(room)`: the room seen from its door (`u` inward, `v` across; `cell(u, v)`), `puzzleMount` and `puzzleMountAt` for things set into a wall that you stand in front of, `puzzleSeqClue` for a row of signs, `puzzleShuffle` for seeded shuffles.
- `puzzleGasMs()`: 28 s on Tier II, 25 on III, 22 on IV, 20 from V (the Daily is a Tier III meter). `statueGasMs()` is the same number.

### 22.2 Lever Room (`levers`)

- Levers stand in the two **side walls**, from two tiles in to one short of the far wall, so none is on the plaque tile's wall or the prize line. Each has a sign (sun, moon, star, eye, all different). Press interact in front of one (a press, not a hold).
- The carved order is a row of signs on the plaque and on the screen, with a tick on each one done and a ring on the next.
- Three levers on Tier II, all in the order. From Tier III there are four and the order uses three (**the fourth is a decoy**, pulling it is wrong). From Tier IV the order uses all four.
- A right pull throws the lever (a clunk). A wrong pull throws every lever back, plays a low buzz, costs **16 percent of the meter** and starts the order again. A lever already thrown swallows the press.

### 22.3 Memory Tiles (`memory`)

- Four pads on the odd lattice of the room (a free tile all round each), each with a sign and a note (a major arpeggio: pitches 1, 1.26, 1.5, 2 of one bell sound).
- The door seals, then after a short wait the pads light and ring in a tune (**the meter waits**). Then it is your turn: **stand on a pad until its ring fills (0.4 s)**, because a walk through a tile takes 0.24 s and must not count. Step on the pads in the same order. A pad you were standing on when the tune ended does not count until you step off and on.
- The tune is four notes on Tier II, five on III, six from IV, never the same pad twice running. Each note is 0.7 s on Tier II down to 0.5 s.
- A wrong pad costs **12 percent of the meter**, resets your place and plays the tune again (the meter waits during it). Press interact while sealed in to hear it again for **10 percent**; pads are inert and the press is free while it plays.
- On the screen the four signs light with the notes and one dot per note fills as you get them right, so it can be followed with the sound off.

### 22.4 Rune Wheels (`runes`)

- Wheels in the **far wall**, two tiles apart with a carved chain between neighbours. Each shows one of four runes. The carved row of runes (plaque and screen) is the goal; a green bar under a rune lights when that wheel already shows it.
- Press interact in front of a wheel to turn it to its next rune, **but it also turns its neighbours** (the chain). The two end wheels have one neighbour.
- Three wheels, or four from Tier IV in a room whose far wall is seven wide.
- **Built backwards**, so it is always solvable: the goal is picked, then the presses that scramble it (3 to 5 turns on Tier II, 4 to 7 on III, 5 to 9 with four wheels). The linking has an inverse mod 4 for three and four wheels, so the answer is unique and `st.need` is exactly the fewest turns. The test searches every state to prove it.
- No gas cost for a turn, only time: the number to find is small, but each turn is a walk to a wheel.

### 22.5 The rest

- **Fortress:** all three ask for `fortress`, so the pickaxe, dynamite and a Bruiser's charge cannot get in or out.
- **Saved:** pads, levers, wheels, the tune and your place in it are plain data in `room.st`, saved with the framework's `sealed`.
- **Sounds (stand-ins made in code):** `lever_pull.mp3`, `puzzle_wrong.mp3` (shared by levers and memory), `pad_note.mp3` (one bell, played at four pitches by the `basePitch` argument of `playSoundAt`) and `rune_turn.mp3`, plus the existing slam, hiss, solved and door sounds. Rows are in `docs/SOUNDS.md`.
- **Art:** drawn in code (plates in the wall, handles, glowing pads, runes drawn as strokes). Pixellab art can replace any of it later through `TrapArt`.
- **Tuning knobs:** `LEVER_WRONG_COST`, `leverCounts`, `MEMORY_DWELL_MS`, `MEMORY_WRONG_COST`, `MEMORY_REPLAY_COST`, `memoryLen`, `memoryStepMs`, `RUNE_TURN_MS`, the scramble range in `runesBuild`, and the unlock numbers 36, 40 and 44.
- **Placement** (25 mazes per tier, only this kind open, 2 rooms asked for): levers 44, 40, 40, 34 of 50 on Tiers II to V; memory 44, 40, 39, 38; runes 48, 41, 41, 35. All ten kinds together soaked in 28 mazes (55 rooms, 900 ticks each, then walked into and sealed): 0 errors.
- **Not done:** the other two puzzles in section 4 (plates and blocks needs the player to push a block, which touches how the player moves, so it is a larger build; glyph hopscotch fires arrows from the walls), a contract or achievement for any puzzle, and real art and recordings.
- Tests: `tests/levers.test.js` (also covers the shell), `tests/memory_tiles.test.js`, `tests/rune_wheels.test.js`, helper `tests/puzzle_util.js`. The Daily maze changes with this step.

## 23. As built: Glyph Hopscotch, the fifth puzzle room (step 6)

Kind id `glyphs` (never rename). A **treasure room**, 5 by 7 or 7 by 5, one door one tile wide, a fortress, on the puzzle shell (section 22.1). Opens after **48 escapes**, Tier II up. `?trapdemo=glyphs` shows it. It pays five tiles of gold on the far wall, like the statue room, and they are behind the hazard.

### 23.1 The puzzle

- **The floor** is flagstones, each carved with one of eight glyphs (the four signs and four runes, `puzzleGlyph`). The plaque tile just inside the door carries the clue instead of a glyph.
- **The carved row** is a few glyphs in order, on the plaque and on the screen (the shared row of signs: ticks on the ones behind you, a ring on the next). It is **3 glyphs on Tier II, 4 on III, 5 from IV**, all different.
- **The rule** (`hopSafe(last, pos)`): you start before the first glyph. From the door you may step only onto the first glyph of the row. From a tile in the row you may step onto **the next glyph, the same glyph, or the one before**. Going back one means the way out is the way in. A glyph not in the row is never safe. Walking back onto the plaque tile puts you back at the start.
- **Wrong tile:** after standing on it for 150 ms (so grazing a corner at normal speed, 240 ms for a whole tile, is judged by the same clock and a clip is not) the tile glows red, a click sounds, and after the tell an **arrow flies across a lane**. The tell is `hopTellMs()`, `max(520, 780 - 60 * tier)` ms. The arrow is the arrow wall's: 9.5 tiles a second, one hit point ("SHOT BY AN ARROW TRAP"), a full trap noise, missed by an invincible player.
- **The lane always crosses the way you came.** If you stepped in along the room the arrow runs across it, if you stepped in sideways it runs along it, if you cut a corner it runs across. So **one step back to the tile you stood on is always out of the lane** (tested over 30 mazes at every tier). Stepping back is always safe because the tile you came from is your place in the row.
- **Solved** when you stand on a far wall tile carrying the last glyph of the row, having got there by the rule. The door opens, the meter stops, the arrows go and the floor is safe, so the gold is taken in peace.
- **The tile you stand on when the door slams is not judged** (a test caught the opposite: walking straight in over the first tile could fire an arrow before the clue had been read). It counts only if it is the first glyph.
- **Built backwards, so always solvable:** a random staircase of tiles runs from beside the plaque tile to the far wall, long enough to hold the whole row, with the row spread along it in order (every glyph on at least one tile). Every other tile gets a random glyph, so some rooms have a second way across and some make you wind. Tested by a search over (tile, place in the row) in 120 mazes.
- **Gas:** the shell's meter, 28 s on Tier II down to 20 s from V. Wrong tiles do not cost gas; the arrow is the cost.
- **Minotaur:** none fits the door. **Saved:** the glyphs, your place in the row, the tell clocks and arrows in flight (plain data in `room.st`). A sealed room with nobody inside opens and resets, arrows cleared.

### 23.2 The rest

- **New in the shell's neighbourhood:** `puzzleGlyph(c, g, R)` (eight glyphs; `puzzleSeqClue` now uses it, the lever room is unchanged for glyphs 0 to 3).
- **Sound:** `glyph_step.mp3`, a soft stone tick and a faint chime for a right tile (a stand-in made in code). The wrong tile reuses `plate_click` and the arrow reuses `arrow_shot`. Rows are in `docs/SOUNDS.md`.
- **Art:** drawn in code (flagstones, carved glyphs, a red lane in the tell, an arrow). Pixellab glyph tiles can replace it later.
- **Tuning knobs:** `HOP_DWELL_MS`, `hopTellMs`, `hopRowLen`, `HOP_ARROW_SPEED`, the sideways chance (35 percent, then 60 when the path is too short) in `hopBuild`, the unlock 48.
- **Not done:** the other puzzle in section 4, plates and blocks (the player pushes a block, so it touches how the player moves: a Fable build); a contract or achievement for any puzzle.
- Tests: `tests/glyph_hopscotch.test.js` (17). The Daily maze changes with this step.

## 24. As built: the second art import (boulder, flagstones, plates, statues)

Eleven more Pixellab strips, imported with the same script as section 19 (`python3 scripts/import_trap_art.py`, zips in `pixellab/traps/`, strips in `sprites/traps/`, `--check` says whether they match). A zip that holds several states is named in `NAMES` by its whole "Name-State" (a plain "Cracked" would be four things). All are 8 view strips (south, south-east, east, north-east, north, north-west, west, south-west). Each room draws its code made shapes until the picture loads and when it never does.

| Strip (game name) | Cell | Used by |
|---|---|---|
| `flag_plain`, `flag_cracked`, `flag_crumble`, `flag_hollow` | 64 | Pitfall: safe tile, cracked tile, a tile giving way (with the shake), the hole |
| `plate_idle`, `plate_pressed` | 64 | Arrow Wall plates, and the two lane tiles of the Rolling Stone plate. Raised when ready, sunk (and dimmed) when pressed or reloading |
| `boulder` | 128 | Rolling Stone: the 8 views are stepped through as it rolls |
| `statue_sun`, `statue_moon`, `statue_star`, `statue_eye` | 64 | Statue Room: one per sign |

- **`TrapArt.draw` gained `cell`** (and every view now records its offset in the cell, `ox` and `oy`): `{cell: px, pivot: [fx, fy]}` sizes the whole cell, not the trimmed pixels, so the views of a turning statue keep one scale and their feet in one place. The other options are unchanged.
- **Pitfall:** every tile of the room is a flagstone with a little grout. **A solid cracked tile and a hollow cracked tile use the same picture**, so the dust is still the only tell. The crumbling picture shakes as the drawn one did.
- **Statues:** the view nearest the facing (`STATUE_VIEW`), so a quarter turn passes through the in-between view. The art faces the way the statue faces, but a small pointer in the sign's colour stays on the floor in front of each statue: the pair is read from the facing and it must not hide in a 22 pixel sprite.
- **Plates:** the arrow wall's chevron stays on top, since the picture has no direction.
- **Boulder:** the view changes every 0.55 radius rolled, and the drawn ball is still the fallback.
- **Used views:** flagstones `east` (the `south` view is a slight trapezoid), plates `south`, boulder all eight, statues the compass view. The Idle plate's north view has a stray white outline, so it is never drawn.
- **Not imported (still code drawn):** lever and rune wheel plates, memory pads, glyph flagstones, the arrow, the niche floor.
- Tests: `tests/trap_art.test.js` (12 now): the files and zips, the script check, which picture each room asks for, the fallbacks.

## 25. As built: Plates and Blocks, the sixth puzzle room (step 6, the last of the catalogue)

Kind id `plates` (never rename). A **treasure room**, 5 by 7 or 7 by 5, one door one tile wide, a fortress, on the puzzle shell (section 22.1). Opens after **52 escapes**, Tier II up. `?trapdemo=plates` shows it. Five tiles of gold on the far wall.

### 25.1 The puzzle

- **Blocks and plates:** stone blocks stand on the floor and as many plates are set into it. **Two of each to Tier III, three from Tier IV.** Seat a block on every plate (any block on any plate) and the door opens.
- **Pushing:** walk into a block and keep walking. After **160 ms** of leaning (`PLATE_PUSH_MS`) it slides one tile away from you. Keep the stick held and it goes on, a tile at a time, as you follow it. A brush past does nothing. You must press mostly along one axis (not at a slant) and stand squarely behind the block (within 0.3 of a tile of its line).
- **A block will not go** into the wall, another block, the plaque tile, the far line where the gold lies, or a tile with anything lying on it (a dropped item or a mine). It cannot be pulled.
- **Stuck?** Press interact anywhere in the room: **every block slides back to where it began, for 12 percent of the meter** (`PLATE_RESET_COST`). It is free when nothing has moved. If you are standing where a block began you are put on the plaque tile, so you are never inside a block. The screen panel says so while you are sealed in.
- **Nothing moves before the door seals** (so a block cannot be shoved from the plaque tile), and solved blocks are seated for good.
- **The meter is one and a half times the shell's** (`PLATE_GAS_MULT`): 42 s on Tier II, 37.5 on III, 33 on IV, 30 from V. Pushing is slow work. The whole room can be read from the plaque tile before the door shuts.
- **Laid out at random, then solved by a search** (`plateSolve`, over where the blocks are and which part of the floor you can reach). A layout is kept only when the fewest pushes are **3 to 6 on Tier II, 5 to 9 on III, 7 to 12 from IV**, the floor is in one piece at the start and when solved (so no tile, and no gold, is ever walled off), and the first step past the plaque is open. `st.need` is the fewest pushes. If 60 tries find nothing (it has not happened) a plain layout is used, each block one push from its plate.
- **Minotaur:** none fits the door. **Saved:** where every block is (the saved maze holds them as solid cells, `room.st.blocks` says which), the pushes and the meter. A sealed room with nobody inside opens and puts the blocks back for nothing.

### 25.2 How it touches movement (the reason this was the careful build)

- **A block is a solid cell of the maze**, like a statue's pedestal, that sight passes over (`seeThrough`). So walking, collision, the fog and the save all work as they did. A push swaps two cells (`plateMove`), then calls `trapIndex()` and `invalidateFloorCache()`.
- **The one thing added to `movePlayer`:** it leaves the way the player is pressing this frame in `_pIntX`, `_pIntY` (a unit vector, zero when he is not pressing). `plateLean` reads it. Nothing in how the player moves has changed.
- **Slow frames:** on a 30 frames a second phone a step is longer than the gap to the block, so the player cannot get nearer than the middle of his tile. The lean rule only asks that he is in the near half of the tile, and a test walks the puzzle at 33 ms frames.
- A fortress: the pickaxe, dynamite and a Bruiser's charge cannot break a block (`trapWallLocked`).

### 25.3 The rest

- **Sound:** `block_push.mp3`, a short heavy scrape (a stand-in made in code), played lower for the reset. A block landing on a plate reuses `plate_click`.
- **Art:** the plates use the imported `plate_idle` and `plate_pressed` (section 24) with a pulsing gold outline that turns green when seated. The block is drawn in code; a Pixellab block can replace it later.
- **`platePlan(room)`** gives the pushes that solve the room from where things stand (null when only a reset will do). The tests use it, and it is handy from the console.
- **Tuning knobs:** `PLATE_PUSH_MS`, `PLATE_SLIDE_MS`, `PLATE_RESET_COST`, `PLATE_GAS_MULT`, `plateCount`, `plateNeedRange`, the unlock 52.
- **Placement** (25 mazes per tier, only this kind open, 2 rooms asked for): 45, 40, 41, 37 of 50 on Tiers II to V. All twelve kinds together soaked in 28 mazes (70 rooms): 0 errors.
- **Not done:** a contract or achievement, block art, a recording of the scrape. Inner walls or more blocks would make harder rooms; that is a tuning step.
- Tests: `tests/plates_blocks.test.js` (16): the real keys and the real `movePlayer` walk the solution in 40 mazes with over a third of the meter left, the push rules, the reset, the save. The Daily maze changes with this step.

## 26. As built: interaction doors (step 6b)

The hold-to-open heavy door of section 14.3, as a lock on a treasure room's front door. Built in the framework (no new kind id).

- **Which doors:** a treasure room with one door gets a heavy door **half the time** (`HEAVY_DOOR_CHANCE`, 50 percent, drawn with `ri` so the Daily is the same for everyone). Shortcut rooms keep open doors. Puzzle rooms too can be behind one: it opens, and then the room seals behind you as before. None where there are no rooms (Tier I, Endless Siege, Hunter Mode).
- **When it is locked:** at the very end of item placing in `initGame` (`lockTrapDoors`, right after `placeTrapRoomLoot`). Before that the room's prize, loot and the connectivity guard all see an open door, so **nothing about where things are placed changes**.
- **The door:** a wall cell, to the player and to every Minotaur, so a Minotaur cannot enter a locked room. Drawn as dark planks, two iron bands and a ring handle. Standing beside it (one tile, not diagonal) shows "HOLD E TO OPEN" (HOLD 🔧 on a phone).
- **Opening:** hold interact beside it. **1 second** (`DOOR_TYPES.heavy.holdMs`), half with the quick perk, scaled by the Steady perk like the dig. It uses the dig's bar ("OPENING THE DOOR"). Letting go, pressing a direction or stepping away cancels it and the clock starts again. The groan (`door_creak`) plays as the hold starts, `door_open` as it gives.
- **Noise:** when it gives, a small creak: **40 percent of the trap noise range** (`DOOR_TYPES.heavy.noise`) through `trapNoise(null, ...)`, so it does not count as a sprung trap (the later "Untouched" contract can ignore it).
- **Once open it stays open,** for the player and for a Minotaur that follows: a room entered through a door is a gamble, you cannot hide in it as you can in the vault.
- **Breaking it:** the pickaxe, dynamite and a Bruiser's charge can still break a heavy door on a room that is not a fortress, like the vault. `trapDoorsSync` (every tick) sees the wall gone and marks the door open. A puzzle room's door is part of its fortress and holds.
- **Saved:** `lk` (the lock) and `sh` (shut) per door in `trapRoomsSave`; a shut door is solid in the saved maze. An old save with neither loads open.
- **Adding a door type:** one row in `DOOR_TYPES` (`holdMs`, `noise`, `label`) and `lockTrapDoors` choosing it. The stuck door (2 s, silent) and the forced door (0.5 s, loud) of section 14.3 are the two to add; they wanted a room to offer both, so they are not built.
- **`?trapdemo=doors`** shows every kind with its treasure rooms locked. A plain `?trapdemo=1` or `?trapdemo=<kind>` leaves doors open so a room can be looked at.
- **Sound:** `door_creak.mp3` (a stand-in made in code, a low rising groan). Row in `docs/SOUNDS.md`.
- **Tuning knobs:** `HEAVY_DOOR_CHANCE`, `DOOR_TYPES.heavy` (`holdMs`, `noise`).
- Tests: `tests/interaction_doors.test.js` (13). The old framework tests set `HEAVY_DOOR_CHANCE=0` so they still look at open doors. The Daily maze changes with this step.

## 27. As built: the guarded vault (step 6c)

Some vaults are not reached straight from the maze. A **guard chamber**, a trap room, is stamped against the vault, the vault's one opening becomes the chamber's far door, and the chamber's own door is the way in. To reach the Slayer you cross the trap. Built in the framework (`stampVaultGuard`, `tryStampVaultGuard`); no new kind id.

- **Which kinds can guard** (`guard: true` on the kind): the **arrow wall, the pitfall and the fire vents**. Their safe way (the plate free path, the solid tiles, the island path) is built to the tile in front of the vault door instead of to a prize. The chamber pays nothing: the vault is the prize.
- **When:** never before Tier III. Then one roll a maze: **33 percent on Tier III, 40 on IV, 50 from V** (`trapGuardChance`), and about three in four of those find a spot. **Only a kind the profile has already met** can guard (`metTraps`), so a guard is never the first time you see a trap. The Daily does not look at the profile (it is the same maze for everyone, Tier III odds, every guard kind).
- **Where:** the chamber may stand on **any side of the vault**. The vault's opening is moved to face it and the old one is walled up (the first build kept the opening where it was, and only one maze in four had room). The chamber's front door is one tile wide, in the wall facing away from the vault, so **no Minotaur fits** and the vault is as safe a place to hide as it was. Same keep-outs as any room (10 tiles from the spawn and the exit, clear of secret doors).
- **On top of the count:** the guard is stamped first and does not use up one of the maze's rooms. Later rooms keep 5 tiles from it.
- **Never mandatory still holds.** With the chamber (and so the vault) walled off the exit must be reached and at most 12 dead-end cells lost. **A guarded vault never holds the key**: not by the 40 percent vault roll, and not by the far-from-everything fallback either (a test caught the second). Tested with every room shut: exit, key and every item outside the rooms and the vault are reached.
- **Cleared** when the player stands in the vault (`_runEnteredVault`), not by walking in. The traps stay live for the way back. First time into a guard chamber a toast says "THE VAULT LIES BEYOND THIS ROOM". The vault door's threshold is drawn gold.
- **Heavy door:** a guard's front door can be a heavy door like any treasure room's (section 26). The vault door never is.
- **Arrow wall:** no slit is ever in a doorway. A chamber can have a door at both ends of a lane, so such a lane is turned the other way.
- **Tomb Raider contract:** unchanged at 80. Contracts are picked at the merchant, before the next maze exists, so the run cannot be asked whether its vault is guarded. Because a guard is always a kind the profile has met, the rule in section 14.2 holds anyway.
- **Bruiser:** can still smash into the vault around the trap, as section 14.2 allowed (the three guard kinds are not fortresses).
- **Saved:** `g` (the guard record) on the room and `v` on the vault door. An old save has neither.
- **`?trapdemo=vault`** always guards the vault (every guard kind, unlocks ignored). The other look-at modes leave the vault as it was. `vaultGap()` gives the vault's one opening; `trapVaultGuard()` the chamber or null.
- **Tuning knobs:** `trapGuardChance`, `guard: true` on a kind, the 16 tries a kind in `stampVaultGuard`.
- **Not done:** hallway kinds (blades, hinge door, rolling stone) and puzzle rooms as guards. A hallway needs its far door narrowed to the vault's one tile; a puzzle room needs its far wall (prize line, rune wheels) cleared for the door. Each is its own step.
- Tests: `tests/guarded_vault.test.js` (13). The Daily maze changes with this step.

## 28. As built: contracts and achievements (step 7)

### 28.1 When a room counts

One event, `trapRoomDone(room)`, fired once a room (`room.done`, saved) from `trapRoomsTick`:

| Room | Done when |
|---|---|
| Treasure hazard (arrow wall, pitfall, fire vents) | The whole prize is taken (`room.cleared`). An Aegis on a prize tile must be taken too (the arrow wall and the vents used to forget it) |
| Shortcut (blades, hinge door, rolling stone) | He walks out by the other door than the one he came in by (`room.crossed`). In and back out the same way, or dying inside, is not a crossing |
| Puzzle room | Solved |
| Guard chamber | He stands in the vault |

Nothing counts in the tutorial or the look-at modes (`?trapdemo=...`).

### 28.2 Contracts

**Light Foot was retired on 14 Dec 2026** (Alex): with Untouched paying for every kind of room, "done unhurt" was the same contract made easier. Its id is gone from `CONTRACTS`; an old saved run that names it simply drops it. `_runTrapLight` is still counted so saved runs keep their shape.

| Contract | Pays | Needs |
|---|---|---|
| **Untouched** 🕊️ | +90 | An arrow wall, pitfall or puzzle room done **without one mistake** (`trapRoomClean`) |

- A mistake: an arrow plate set off, a pitfall tile broken, a wrong lever, pad or glyph, a reset of the blocks, or any hit. The statue and rune rooms have no wrong move, so unhurt is clean. **The timing rooms (blades, hinge door, vents, the stone) have no mistake short of a hit, so unhurt is clean there too: every kind can pay Untouched (Alex, 14 Dec 2026; it used to exclude them, which read as walking through a trap untouched and getting nothing).** In those rooms Untouched and Light Foot now pay on the same condition.
- **Offered only when a trap room can appear** next run (`needs: 'traps'`, read from `trapKindsOpen()`): never on Tier I or before 8 escapes. Like Tomb Raider, the maze may still not hold the right room.
- The run's counts (`_runTrapClears`, `_runTrapLight`, `_runTrapClean`) are in the run save (`ctrap`).

### 28.3 Achievements (a new TRAPS tab, 15)

One for each kind (type `trap_<kind id>`): ARROW DODGER, BETWEEN THE BLADES, SURE FOOTED, STONE RUNNER, DOOR DANCER, FIREWALKER, FACE TO FACE, IN ORDER, PERFECT RECALL, RUNE READER, HOPSCOTCH, HEAVY LIFTING. Then **VAULT BREAKER** (reach a vault through its guard chamber), **DUNGEONEER** (10 rooms) and **GRAVE ROBBER** (every one of the twelve kinds, `TRAP_ACH_KINDS`). A new kind needs its row in `ACH_DEFS` and its id in `TRAP_ACH_KINDS` (a test checks both).

- The How To Play screen has a TRAP ROOMS section (Modes tab) and the two contracts in its list.
- Tests: `tests/trap_contracts.test.js` (14).

### 28.4 Why a contract failed, and the Loud clock (14 Dec 2026)

- The win screen now says why a contract paid nothing, in small text under the red cross (`contractWhy`): LOUD says a noisemaker was carried or how long he stood still; UNTOUCHED says no trap room was cleared, which room had a mistake or a hit, or that he was hurt in a room; LIGHT FOOT says where he was hurt. `_runTrapLog` (saved in the run as `ctl`) holds each room done: name, kind, clean, hurt.
- **Loud used a wall clock.** It measured time since the last tile change, so a pause, the pack open, a tutorial freeze or the phone app sent to the background counted as standing still, and any of them over 3 s failed the contract. It now counts game time with no ground covered (`_loudAcc`, reset by real movement). The Minotaur's own "how long has he been still" clock (`playerStillMs`) is unchanged.

## 29. The whole-game check (12 Dec 2026)

Done after step 7, over everything from section 13 on. The scripts were throwaway; what they proved is now in tests where a bug was found.

**What was run**
- **150 generated mazes** (Tiers II to V and 30 Daily dates, every kind unlocked, guards met), then 200 more after the fixes (487 rooms, 47 guarded vaults, 192 heavy doors): with every room shut the exit, the key and every outside item are reached; every ring is whole; every room's inside and prize can be walked to; no stray item, weapon or Minotaur in a room; rooms keep clear of the spawn, the exit, the vault, each other and secret doors; a Minotaur fits through every shortcut; every Minotaur is in the one enemy graph (counting secret doors).
- **The real game loop** (`update`, with the Minotaurs hunting) through every room of 20 mazes, 59 rooms, about 60,000 frames: heavy doors opened by the hold, hazards wandered with hits allowed (259 taken), puzzles sealed, flailed at with random presses and pushes, gassed, solved and left. **A save and restore in the middle of every room.** Every kind's `update`, `draw`, `hud` and `interact` was wrapped so an error could not be swallowed: none.
- Every place that turns wall into floor during play was read: the dig, dynamite and the Bruiser's charge ask `trapWallLocked`.
- Phone-size looks at the achievements tab and the contract offers.

**Found and fixed**
1. **About one vault in six could not be walked to at all** (not a trap room bug: it predates them). The vault's gap could open onto a crumb of floor its own ring had pinched off. The vault now only keeps a spot whose gap opens onto the maze (`re2.has(...)` in `initGame`). Mazes on those seeds changed, the Daily too.
2. **A blink could land inside a trap room** (on a plate, a hollow tile, under a blade) **or in a vault behind its guard**, skipping the trap. `blinkBarred`.
3. **The pitfall's climb out** pulled the player back from wherever he was when it ended. Now only if he is still in the room.
4. **A prize Aegis** did not hold an arrow wall or fire vents room open as "not cleared" (above).
5. Three old tests were lucky with their seeds and moved when the vault fix changed mazes: the camping test counted "the nearest spot a Minotaur fits beside the player" as a post in a narrow corridor, the siege test needed an idle player to live 100 seconds, and an art test needed a hallway to fit one maze. Each is now sound for any maze.

**Looked at and left**
- A restored run shuts every secret door (old behaviour, B9). A Minotaur saved standing in one opens it again on its next step.
- A Bruiser can smash into a treasure room or round a guard into the vault. Decided in section 14.2.
- The interact press in a sealed block room is the reset even with a pickaxe in hand (the stone would not break anyway).
- `room.sprung` counts noises, not mistakes, which is why Untouched reads each kind's own state.
- Not checked by a person: how any of it feels on a phone, and every sound (all stand-ins).
