# HORNFALL — Feature Pitches

Constraints honored: **no new art, no new audio** — game logic + DOM/canvas UI only.
Ranked by how much each changes the meta-loop relative to its balance risk.

---

## 1. Daily Gauntlet (seeded runs + shareable results)
**Meta-loop impact: ★★★★★ · Balance risk: low · Effort: ~2 days**

Replace `Math.random` with a seedable PRNG (the test harness already proves the entire game
runs deterministically under mulberry32 — see `tests/env.js`). A "⚔ DAILY" button on the
title screen runs everyone on the same date-derived seed: same maze, same variant
composition, same item/vault placement, same powerup spawns. Score posts to a separate
daily leaderboard slice (localStorage now; the existing leaderboard schema `:1146-1165`
already carries `ts`, so a `daily:'2026-06-11'` field is additive). Show a 3-line result
card (run time, score, deaths) the player can screenshot/copy.

**Design note.** The current loop is *self-referential* — you compete against your own high
score, and after tier 5 the difficulty curve flattens into repetition. A daily seed converts
the same content into *comparison and ritual*: one attempt (or best-of-3), everyone on the
same board, reset at midnight. It's the cheapest known retention mechanic in roguelites
(Spelunky/Slay-the-Spire dailies) and it requires zero new content — the maze generator IS
the content. Balance: run dailies at a **fixed tier (III) with a loaner loadout** (a bow,
one stash-free pick), ignoring the player's perm perks, so a level-40 account and a fresh
install compete on the same terms; meta progression stays untouched in the normal mode.
Implementation anchors: seed injection wraps `ri()`/`Math.random` (`:954`); date seed at
`initGame()`; disable `pendingPerks`/`permPerks` multipliers behind one `dailyMode` flag
read at the ~10 call sites that apply them.

---

## 2. Merchant Contracts (opt-in run modifiers for gold)
**Meta-loop impact: ★★★★ · Balance risk: medium, self-limiting · Effort: ~3 days**

At the shop, offer 2 of ~10 contracts alongside items. Each is a constraint or objective
checked with state the game already tracks, paying out gold (the bounded currency, `:1013`)
on the win screen:

| Contract | Checked with | Payout |
|---|---|---|
| "Pacifist" — win without stunning | `achProgress('stun_*')` hook in `stunEnemy` | ×1.6 gold |
| "Bomb disposal" — defuse 2 enemy mines | defuse completion (`:5377-5381`) | +60 |
| "Tomb raider" — enter the vault, then escape | `vaultRect` containment test on cell change | +80 |
| "Sprinter" — win under 90 s of `_runMoveTime` | existing counter (`:897`) | ×1.4 gold |
| "Darkness" — fog radius −2 this run | negative `fogBonus()` term | ×1.5 gold |
| "Loud" — carry no noisemaker, never stand still >3 s | `playerStillMs()` (`:2534`) | +50 |

**Design note.** The merchant is currently a *stat vendor* — optimal play is "buy Iron Skin
+ Fleet Foot, ignore the rest," and gold accumulates without decisions. Contracts make the
shop a **risk pricing screen**: you're selling difficulty back to the game at a rate you
choose. It deepens the meta-loop three ways: (1) gold income scales with skill rather than
grind, funding the expensive items (stunxbow at 1000) for mid-skill players; (2) it pulls
under-used systems — defuse, vault, stillness mechanics — into the optimal-play path;
(3) it adds run identity ("the pacifist run") without touching enemy stats, so tier balance
is untouched. Self-limiting risk: a failed contract pays nothing, and payouts are gold (run
items) rather than score (prestige/leaderboard), so the leaderboard meta can't be inflated.
Implementation: a `runContracts[]` array set in `openShop()`, evaluated in
`showOverlay('win')`; the listed hooks are all single-line taps into existing functions.

HUD: the contracts and shop perks you took for this map show as small chips over the top left
of the playfield (`#runMods`, built by `renderRunMods()` from `runContracts` and `P.perks`):
gold border for challenges, blue for buffs. Hidden when there are none; cleared on the next map.
Test: `tests/runmods_hud.test.js`.

---

## 3. Ghost Replay (race your best run)
> **As built now:** the merchant's WATCH REPLAY shows the map you just escaped: your gold
> dot with a short trail, and the head of every Minotaur where it was at that moment
> (`replayTrackFoes()` samples each one about every 150 ms into `_runFoes`, saved as
> `foes:[{v,p:[[ms,r,c]…]}]` in the replay blob, capped at 8 Minotaurs and 1500 points each;
> a full storage drops the Minotaurs and keeps the route). The pace ghost dot and the
> best-time split are gone from the replay. An older replay with no `foes` still plays,
> without Minotaurs. The design note below is the original idea.

**Meta-loop impact: ★★★ · Balance risk: zero · Effort: ~1 day**

While playing, append `[t, r, c]` to a ring buffer on every cell change (the
`cellChanged` block in `movePlayer()` `:4288` already fires exactly once per tile — a
60-tile run is <1 KB of JSON). On a win, store it on the profile keyed by maze bracket. On
later runs *in the same bracket*, render the stored best run as a faint pulsing dot with a
fading 5-tile trail (pure `ctx.arc` — no art), interpolated with the same `lr()` lerp the
camera uses. Toggle in the pause menu.

**Design note.** This is a speedrun loop with zero balance surface: the ghost is
information, not power — it cannot fight, trigger mines, or be seen by enemies. Its meta
value is *self-comparison made visible*: the moment players can see "past me," win time
becomes a stat they care about, which the score system (+25/run flat) currently doesn't
reward. It also quietly teaches routing — new players watch their ghost take the corridor
they didn't know existed. Mazes differ per run, so the ghost is a pace-setter rather than a
line to trace (it shows *progress rate*, drawn at its own recorded position on its own
maze timeline — display its elapsed-time delta in the status bar rather than its literal
tile when the layouts diverge). Pairs multiplicatively with Feature 1: ghosts on a *daily
seed* ARE the same maze, making the daily a true time-trial race against yesterday's
winner. Storage cost is trivial; cap at one ghost per bracket per profile.

---

### Recommendation
Ship **1 + 3 together** (the PRNG seam built for the Daily makes ghost-on-same-maze work,
and both are balance-neutral), then **2** as the following update once daily telemetry shows
which contracts players actually pick.

## Tutorial

A skippable guided first play: five rooms (move, bow, mines, key, one Classic Minotaur) on a small
hand-built map, offered with a headphones card the first time the start button is pressed, and always
on the title screen. Isolated from progression; being caught restarts the room. See `docs/TUTORIAL.md`.

## UI size on phones
Pause menu, UI SIZE: Normal, Large (default on touch), Extra Large. Text, menus and thumb controls grow; the map and art do not. See `docs/UI_SCALE.md`.

## Lazy loading
The title screen downloads about 1.4 MB instead of about 19 MB. Minotaur and weapon sheets, and each music track, are fetched when they first turn up. See `docs/LAZY_LOADING.md`.

## Line of sight
Walls block sight: bright for 4 tiles, black at 8, soft shadows round corners. Minotaurs, items and mines behind a wall are hidden. Seen places stay as a dark grey plan (not in Ironman). Pause menu SIGHT switches back to the old round light. See `docs/LINE_OF_SIGHT.md`. Hunter Mode (you are the Minotaur) has no fog at all.

## Level up screen
Tap an upgrade to select it, then CONFIRM. Confirming with nothing selected stays on the page and says "CHOOSE AN UPGRADE FIRST". A swipe to read never picks anything, and the whole screen scrolls at every UI size. There is no skip.

---

## Aiming: 8-way shots, drag to aim, aim line (built)
Ranged shots follow the facing in 8 directions, the fire button can be dragged to aim anywhere,
and a dotted aim line shows where the shot goes and turns red on a Minotaur in sight. See `docs/AIMING.md`.

## Minotaur heads instead of emoji
Hunter Mode screens (class select, Prey caught, boon pick, Devoured), the Hunt toasts, the menu Hunter button, the how-to text and the Stun achievements show the Minotaur head pictures (`sprites/icons/head_*.png`) instead of the bull, bison, eagle, monkey and bomb emoji. `showToastHead(kind,msg)` is a toast that leads with a head; `fillHowToHeads()` fills the `data-head` spans in the how-to. Test: `tests/hunter_head_icons.test.js`.

## Gold and the end of a map
Gold piles are 5 to 150 (about 210 a map, was about 700) and the flat contract payouts are 60, 80 and 50. See `docs/GOLD.md`. Reaching the exit cuts every sound of the map at once (rumble, noisemaker ring, heartbeat, steps), then the menu music starts. See `docs/SOUNDS.md`.

**Milestones:** escapes 25, 50, 75, 100, 150, 200, 250 and every 50 after pay gold, unlock an achievement (THE DEEP tab) and give the profile a title (DELVER, DEEPWALKER, WALLREADER, MAZEBREAKER, UNCAUGHT, THREADLESS, MAZEBORN), kept through NEW GAME and shown on the profile card and the leaderboard, which now also shows Depth. See `docs/ENDLESS_CLIMB_DESIGN.md`, section 18 (`tests/milestones.test.js`).

**Pressures (the climb past Tier V):** from 25 escapes a new pressure switches on every 5 escapes, three at most, the oldest giving way, and each comes back stronger: Fading Light, Veiled Mines, Twin Wardens, Swift Death, Sealed Exit (the old Ascension rites, which used to rotate one a run for ever). Two more joined them: **Fog of Memory** (the map plan forgets a place 40 seconds after you saw it, fading first; look again to renew it) and **Quiet Feet** (a hunter is heard and felt from half as far; the DANGER warning does not move), see section 13 and `tests/pressures_fog_quiet.test.js`. Then **The Hound** (one hunter follows the trail you walk from the start of the run; it howls and stands before it comes, a stun holds it twice as long, the shadow wipes your trail) and **Famine** (less gold and fewer boons on the floor, richer vault gold), section 14 and `tests/pressures_famine_hounds.test.js`. The shop now shows the pressures of the run to come. Then **Moving Exit** (the exit is locked and moves far off when you take the key, and at strength II once more as you near it; an arrow shows where it went) and **The Warden's Memory** (hunters patrol the parts of the map you crossed on your last run, marked faintly on the floor), section 15 and `tests/pressures_exit_memory.test.js`. Last, **Shifting Walls** (a piece of wall slides open and later shut on a clock, glowing and grinding for 3 seconds first; every piece starts shut, so the maze can never be cut) and **Lockdown** (a bell, then gates fall across corridors and bar the player only; hold interact beside one to lift it), section 16 and `tests/pressures_walls_lockdown.test.js`. That is all thirteen; the whole-game check is section 17. A new one is named as the run starts with what answers it. `registerPressure` adds one; `?pressures=fading3,twin2` in the address shows them. See `docs/ENDLESS_CLIMB_DESIGN.md`, section 12 (`tests/pressures.test.js`).

**Speed ceiling:** nothing that quickens a hunter (the Swift Death rite, the Siege's quickens) takes it past 259 ms a tile, 92 percent of the player's base speed; a Scout that is already quicker is never quickened. In the Endless Siege every hunter now stays slower than the player however long it lasts. See `docs/ENDLESS_CLIMB_DESIGN.md`, sections 2 and 11 (`tests/speed_ceiling.test.js`).

Music has pools: the title and shop alternate between `music_menu` and the new Labyrinth track, a run between `music_game` and Labyrinth II, and the next track of the pool plays each time. When a Minotaur that is hunting you is within 12 tiles of walking, a trap goes off, or you are sealed in a puzzle room, an Escalation track fades in over the run music (from its start) and fades out about 6 s after the danger is over. At most two tracks stay decoded at once. See `docs/SOUNDS.md`, Music.

## Trap rooms
The machinery for dungeon trap rooms is in (`registerTrapKind`, `stampTrapRooms`, `trapRooms`). First kind: the **Arrow Wall** (from 8 escapes, Tier II up): a treasure room of pressure plates that fire arrows along their row or column after a short tell, with a plate-free path always open. Prize is gold at 1.3 times a vault pile or a rare Aegis, never a weapon (the vault stays the only weapon room). `?trapdemo=1` or `?trapdemo=arrow_wall` in the address shows rooms at once. Second kind: the **Hallway of Blades** (from 12 escapes, Tier II up): a two door shortcut hallway, 2 wide, where blades slide across in a rhythm with a clack and a glowing slot first; the gaps between blades are always safe and the tell is never under half a second; it pays nothing, its prize is the distance saved. `?trapdemo=blades` shows it. Third: the **Pitfall** (from 16 escapes): a treasure room of cracked flagstones where dust marks the hollow ones; a hollow tile crumbles after a tell and becomes a hole, a fall costs a hit point and a 2 second climb out. Fourth: the **Rolling Stone** (from 20 escapes): a 2 wide shortcut hallway with a plate you cannot avoid; a loud rumble, then a boulder rolls at you and you step into a niche in the wall to let it pass. `?trapdemo=pitfall` and `?trapdemo=rolling_stone` show them. See `docs/TRAP_ROOMS_DESIGN.md` sections 13 and 15 to 18. Art: the Pixellab sword now draws in the blades hallway (`TrapArt`, `sprites/traps/`); the door and vent art is used by the spiked door and fire vents (section 19). Fifth: the **Spiked Hinge Door** (from 24 escapes): a 2 wide shortcut hallway with one or two heavy spiked doors on hinges that squeak, swing across, slam and swing back; slip through while one rests flat. Sixth: the **Fire Vents** (from 28 escapes): a treasure room whose floor is a grid of vents that glow, hiss and burst into flame in rolling waves; a staircase of bare islands leads to the prize, and burning vents light the dark. `?trapdemo=hinge_door` and `?trapdemo=fire_vents` show them (sections 19 and 20). Seventh, the first **puzzle room**: the **Statue Room** (from 32 escapes). Step past the plaque and the door seals and gas fills the room on a meter; press interact beside a statue to turn it, and make the two statues shown on the plaque face each other to open the door. Five piles of gold inside. Its walls cannot be dug, blasted or charged through and no Minotaur fits its door. `?trapdemo=statues` shows it (section 21, `tests/statues.test.js`). Three more puzzle rooms share the same sealing, meter and clue (the puzzle shell, section 22): the **Lever Room** (from 36 escapes): pull the levers in the carved order, a wrong pull resets them and costs gas time, and from Tier III one lever is a decoy. **Memory Tiles** (from 40 escapes): watch four pads light and ring in a tune, then stand on them in the same order; the press replays the tune for some gas. **Rune Wheels** (from 44 escapes): turn the wheels to the carved runes, but each wheel also turns its neighbours, and it is always solvable. `?trapdemo=levers`, `?trapdemo=memory` and `?trapdemo=runes` show them (`tests/levers.test.js`, `tests/memory_tiles.test.js`, `tests/rune_wheels.test.js`). **Glyph Hopscotch** (from 48 escapes): the floor is carved with glyphs and a row of glyphs is shown at the door; hop across on the row in order (next, same, or back one), and a wrong tile fires an arrow after a tell, always across the way you came so one step back escapes (`?trapdemo=glyphs`, section 23, `tests/glyph_hopscotch.test.js`). **Plates and Blocks** (from 52 escapes): walk into a stone block to push it a tile, seat a block on every plate and the door opens; a block cannot be pulled, so the interact press slides them all back for some of the meter. Every layout is checked by a search to be solvable in a few pushes (`?trapdemo=plates`, section 25, `tests/plates_blocks.test.js`). **Heavy doors:** half the treasure rooms have a shut front door (a wall to you and to every Minotaur) that opens when you hold interact beside it for a second; it makes a small creak, and once open it stays open for a Minotaur too (`?trapdemo=doors`, section 26, `tests/interaction_doors.test.js`). **Guarded vault:** from Tier III some vaults (a third, up to half on Tier V) sit behind a guard chamber, an arrow wall, pitfall or fire vents room whose far door is the vault's only way in; only a kind you have already met guards, the chamber pays nothing, and a guarded vault never holds the exit key (`?trapdemo=vault`, section 27, `tests/guarded_vault.test.js`). **Trap contracts and achievements:** Light Foot (+60, a room done unhurt) and Untouched (+90, an arrow, pitfall or puzzle room without one mistake) are offered once rooms can appear; a TRAPS tab holds 15 achievements, one a kind plus VAULT BREAKER, DUNGEONEER and GRAVE ROBBER (section 28, `tests/trap_contracts.test.js`). A whole-game check (section 29) fixed a vault that could not be walked to in about one maze in six, blinks landing in trap rooms, and the pitfall's climb out. The pitfall flagstones, the arrow wall and rolling stone plates, the boulder and the four statues now draw with imported Pixellab art (section 24). Tests: `tests/trap_rooms.test.js`, `tests/arrow_wall.test.js`, `tests/blades.test.js`, `tests/pitfall.test.js`, `tests/rolling_stone.test.js`, `tests/trap_art.test.js`, `tests/hinge_door.test.js`, `tests/fire_vents.test.js`.

## Messages at the bottom
- PICKED UP and every other message box now shows low on the board, just above the hotbar, so it no longer covers the way ahead.
## PC polish: settings, controller, window (built, docs/PC_POLISH.md)
- SETTINGS on the title menu and in the pause menu: MASTER, MUSIC and EFFECTS volume, FULLSCREEN, the controls list, and a way to see the first run tips again. Kept per machine.
- A controller plays the whole game: stick or d-pad to walk, A to interact, X or right trigger for the weapon, right stick to aim, LB and RB for the hotbar, Y for the pack, START to pause. In menus a gold ring moves over the buttons, A presses, B goes back.
- The PC window opens to fit the screen and remembers where it was. F11 or Alt with Enter for fullscreen. QUIT GAME on the title menu: closes the PC app; in a browser it shows a goodbye screen (a page cannot close itself); not shown in the phone apps.
- On a wide screen the dimmed splash art fills the sides of the square board. A PC is told to click where a phone is told to tap.

## X-ray and the Seeing Stone (built, docs/XRAY_DESIGN.md)
- X-RAY, 250 gold for one run: faint grey shapes of Minotaurs, items, powerups and the exit show through walls inside your light. Not mines, not trap rooms, not the tunnels.
- SEEING STONE, found in about one maze in three: use it from the hotbar and for 10 seconds walls do not block your sight. What you saw stays as grey memory. An unused one is kept for later runs.

## Difficulty (built, docs/DIFFICULTY.md)
- Chosen when a game begins: NORMAL (walls block sight) or EASY (the old round light). The SIGHT switch is gone from the menus. Ironman and the Daily are always NORMAL.

## Room at the edge of the map
- The view runs up to 5 tiles past each edge of the maze, black there, so at an edge you are no longer pressed against the top or side of the screen under the tags.

## Opening video (built, docs/OPENING_VIDEO.md)
- A 90 second cinematic plays after the first tap on the splash. Skip by tap, click, any key, a controller button or the SKIP box. SETTINGS, GAME tab: OPENING VIDEO is ALWAYS, FIRST TIME ONLY or OFF. The file is only fetched when it plays.

## Pickaxe sound
- Digging with the pickaxe rings a tink about every 0.4 s (every second one higher). A stand-in plays until a recording named `sounds/pickaxe_tink.mp3` is dropped in (row in docs/SOUNDS.md).

## Contract results explained
- The win screen says why a contract paid nothing (a noisemaker carried, how long he stood still, which trap room had a mistake, . The LOUD contract no longer counts a pause, the pack or the app in the background as standing still.
- UNTOUCHED now pays for any trap room cleared without a mistake, including the blades, hinge door, rolling stone and fire vents (unhurt is clean there).
- LIGHT FOOT is retired: UNTOUCHED covers every trap room, so unhurt alone no longer has its own contract.

## Stealth (design only, docs/STEALTH_DESIGN.md)
- Planned: STEALTHY (level-up, notice range 1 tile shorter per stack), SOFT SHOES (bought each run, sneak for 8 s, halves the notice range, shows a ring), UNSEEN (contract: escape without any Minotaur noticing). Nothing built yet.

## Stealth and the Blind One, Magic Mirror (design only)
- Decided: the Blind One hears within 14 tiles (7 while sneaking) instead of across the whole map. docs/STEALTH_DESIGN.md.
- Planned: MAGIC MIRROR (60 gold, one run) shows the next run's Minotaur lineup at the merchant. docs/MAGIC_MIRROR_DESIGN.md. Nothing built yet.
- Revised: the Blind One keeps whole map hearing but only as a blurred spot (20 tiles); it pinpoints within 14 (7 with the shoes). Planned: LISTENING HORN (200 gold, one run) lets you hear Minotaur steps as a faint muffled tail out to about 30 tiles (16 today), with optional edge dots. docs/STEALTH_DESIGN.md. Nothing built yet.

## Listening Horn and Magic Mirror (built 14 Dec 2026)
- **LISTENING HORN** (200 gold, one run): Minotaur steps carry on past the usual 16 tiles as a faint, muffled tail out to 30, panned to their side; inside about 14 tiles nothing changes. Each far step lights a small dot on the screen edge for half a second (GAME setting SOUND DOTS).
- **MAGIC MIRROR** (60 gold, sold from 5 escapes): shows the next run's Minotaurs at the merchant, each kind with a count and its line. The lineup is rolled once when bought, stored on the profile and used by the next run.
- Tests: `tests/horn_mirror.test.js`. Docs: `docs/STEALTH_DESIGN.md` (LISTENING HORN), `docs/MAGIC_MIRROR_DESIGN.md`.

## Minotaur voices (built 14 Dec 2026)
- Snorts and low growls while a Minotaur walks, a louder growl when it notices you, a roar 0.8 s later when it gives chase (also when a Bruiser starts a wall charge). Three snorts, three growls, two notice growls, two roars; stand-in sounds until you add recordings (rows in docs/SOUNDS.md).
- Snorts, growls and the notice growl carry no further than a step (16 tiles); the Listening Horn adds the faint far tail. The roar carries across the whole map and is never panned, so every player could hear it in a future multiplayer game.
- Tests: `tests/minotaur_voices.test.js`. Doc: `docs/MINOTAUR_VOICES_DESIGN.md`.

## Credits screen and the voice recordings (14 Dec 2026)
- **CREDITS** button on the main menu (beside SETTINGS) and in SETTINGS, INFO: a screen listing every third party asset with author, source link, licence link, what it is used for and what was changed. The list is `CREDITS` in `labyrinth.html`; `docs/CREDITS_ATTRIBUTIONS.md` is the master list.
- The ten Minotaur voice files are now real recordings, cut from "Monster Growls and Grunt" by LaurenPonder (CC BY 4.0). Tests: `tests/credits.test.js`.
- The CREDITS screen now also credits the fonts (Cinzel and Cinzel Decorative, Natanael Gama, SIL OFL), under SOUND and FONT headings.
