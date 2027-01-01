# HORNFALL: master document

The whole design, in one file. Every system has one chapter. To work on a system, search this file for its `### NAME` heading and read only that chapter. When a feature changes, change its chapter in the same commit.

## Contents

- [PART 1: START HERE](#part-1-start-here)
  - [WHAT_IT_IS](#what_it_is)
  - [REPO_MAP](#repo_map)
  - [HOW_TO_WORK](#how_to_work)
- [PART 2: WHERE THINGS GO](#part-2-where-things-go)
- [PART 3: HOW THE GAME WORKS](#part-3-how-the-game-works)
  - [ARCHITECTURE](#architecture)
  - [SYSTEMS_CHECKLIST](#systems_checklist)
  - [DIFFICULTY](#difficulty)
  - [GOLD](#gold)
  - [LEVEL_UP_DESIGN](#level_up_design)
  - [STASH_ORDER_DESIGN](#stash_order_design)
  - [AIMING](#aiming)
  - [LINE_OF_SIGHT](#line_of_sight)
  - [UI_SCALE](#ui_scale)
  - [GAME_PACE](#game_pace)
  - [TUTORIAL](#tutorial)
  - [TUTORIAL_LESSONS_DESIGN](#tutorial_lessons_design)
  - [VARIANT_UNLOCKS](#variant_unlocks)
  - [TRAP_ROOMS_DESIGN](#trap_rooms_design)
  - [ENDLESS_CLIMB_DESIGN](#endless_climb_design)
  - [XRAY_DESIGN](#xray_design)
  - [STEALTH_DESIGN](#stealth_design)
  - [MINOTAUR_TRICKS_DESIGN](#minotaur_tricks_design)
  - [BLIND_SIGHT_DESIGN](#blind_sight_design)
  - [MAGIC_MIRROR_DESIGN](#magic_mirror_design)
  - [RETRY_DESIGN](#retry_design)
  - [FOOTSTEPS_DESIGN](#footsteps_design)
  - [EXPLOSIONS_DESIGN](#explosions_design)
  - [PICKAXE_DESIGN](#pickaxe_design)
  - [COLOURBLIND_DESIGN](#colourblind_design)
  - [MINOTAUR_MOVE_DESIGN](#minotaur_move_design)
  - [MINOTAUR_VOICES_DESIGN](#minotaur_voices_design)
  - [MULTIPLAYER_DESIGN](#multiplayer_design)
  - [PREY_AI_DESIGN](#prey_ai_design)
  - [RUN_AND_CHARGE_DESIGN](#run_and_charge_design)
  - [LAZY_LOADING](#lazy_loading)
  - [SAVE_BACKUP](#save_backup)
  - [VERSUS_REWARDS_DESIGN](#versus_rewards_design)
- [PART 4: SOUND, ART, VIDEO AND CREDITS](#part-4-sound-art-video-and-credits)
  - [SOUNDS](#sounds)
  - [SPRITES_PIXELLAB](#sprites_pixellab)
  - [OPENING_VIDEO](#opening_video)
  - [CREDITS_ATTRIBUTIONS](#credits_attributions)
- [PART 5: SHIPPING](#part-5-shipping)
  - [SHIPPING](#shipping)
  - [PC_POLISH](#pc_polish)
  - [ACHIEVEMENTS_REWORK_DESIGN](#achievements_rework_design)
  - [PLAY_ACHIEVEMENTS_DESIGN](#play_achievements_design)
  - [STEAM_DESIGN](#steam_design)
  - [RELEASE_READINESS](#release_readiness)
  - [STORE_LISTING](#store_listing)
- [PART 6: IDEAS AND HISTORY](#part-6-ideas-and-history)
  - [FEATURES](#features)
  - [GAME_MODES](#game_modes)
  - [NEXT_STEPS](#next_steps)
  - [AUDIT](#audit)

---

## PART 1: START HERE

### WHAT_IT_IS

Hornfall is a maze roguelite. You are hunted by a Minotaur that thinks, and you must reach the exit. It is one self-contained HTML5 canvas file, `labyrinth.html`, with its sounds, art and video beside it. Open the file in a browser to play. There is no build step for the web game.

It ships as a web page (selphwraith.github.io/TheRoom/labyrinth.html), a PC app (Electron, `desktop/`) and an Android app (Capacitor, `mobile/`), and is planned for Steam and the phone stores.

**Names.** The player facing name is **Hornfall** (store title: `Hornfall: Lost in the Eternum`). These internal names still say "labyrinth" on purpose, because changing them would break saves, daily mazes or the build: the `labyrinth_*` localStorage keys, the `music_labyrinth*` sound ids, the file name `labyrinth.html`, the daily maze seed string, and the app id `com.theroom.labyrinth` (permanent once uploaded to Google Play). The desktop wrapper pins its save folder to `The Labyrinth` for the same reason (`desktop/main.js`). In game prose, "the labyrinth" as a place is intentional.

### REPO_MAP

| Path | What it is |
|---|---|
| `labyrinth.html` | The whole game: CSS, markup and JavaScript. Must stay at the root, it is the web address. |
| `splash.jpg` | The title picture. Must stay at the root, the page loads it by that name. |
| `sounds/` | **Drop sound effects and music here** (mp3). See PART 2. |
| `fonts/` | The two display fonts (Cinzel, Cinzel Decorative) as woff2 files, and `OFL.txt`. Loaded by the `@font-face` rules at the top of `labyrinth.html`. |
| `sprites/` | **Drop art here** (png and webp). Pixellab imports write to `sprites/px/`. |
| `pixellab/` | **Drop Pixellab spritesheet zips here**, then run the importer. |
| `video/` | **Drop the opening video here** (`hornfall_intro.mp4`). The studio's sting is here too (`wraithbound_sting.mp4`). |
| `store/` | **Drop store pictures here** (icon, feature graphic). |
| `docs/` | This file, and the privacy policy page. |
| `tests/` | The headless test suite (`node tests/runner.js`). |
| `scripts/` | Build and import tools (`build-www.js`, `import-pixellab.js`, `cut_minotaur_voices.py`, `make_horn_masks.py` which writes `sprites/px/horns/`, and the art makers), and `serve.js` with `play-on-pc.bat` (the game on a PC with its sound). |
| `desktop/` | The PC app. `npm run dist` there makes the portable exe and installer. |
| `mobile/` | The Android app (Capacitor). |
| `relay/` | The online relay: `room.js` (the rules of a room), `worker.js` and `wrangler.toml` (Cloudflare), `local.js` (the same relay on a PC). Not part of the game's page. |
| `README.md`, `CLAUDE.md` | A short front page, and the working rules for Claude. |

### HOW_TO_WORK

**Tests.** `node tests/runner.js` runs everything (about five minutes). `node tests/runner.js sound` runs only the files whose name contains "sound". Node 18 or newer, no installs. A new test file must also be added to the list in `tests/runner.js`.

**Rules Alex works by:**
- A design turn writes or changes a chapter of this file and changes **no code** until he says "go". Small fixes he reports are built straight away.
- Each build is its own branch from `origin/main` (never stacked on another unmerged branch), with tests, pushed, with a compare link `https://github.com/Selphwraith/TheRoom/compare/main...<branch>`. He merges it himself.
- Replies are short and phone friendly: what it does, what is missing, the compare link, one next step. Say whether a job suits Sonnet (design chat, small fixes) or Fable (large or risky builds).
- When a feature changes, change its chapter here in the same commit. Add a line to FEATURES and a line to SYSTEMS_CHECKLIST for a built feature.
- **No em or en dashes** in any new written line, label, comment, test or doc.
- Never rename an id the saves use (items, perks, variants, `labyrinth_*` keys).
- A sound goes in the SOUNDS chapter the same day. A third party asset goes in CREDITS_ATTRIBUTIONS and in the `CREDITS` list in `labyrinth.html` the same day.
- After a change to this file, copy it to the claude.ai Project as `claude/HORNFALL_MASTER.md`.


---

## PART 2: WHERE THINGS GO

Each kind of thing you add has one folder. The game finds it by file name and falls back to drawn shapes or silence if a file is missing, so nothing breaks while you add them one at a time.

| You have | Put it in | Name it | What happens |
|---|---|---|---|
| A sound effect | `sounds/` | The name in the SOUNDS chapter table, for example `door_open.mp3`. | A recording at that path replaces the sound made in code. Nothing else to do. |
| A music track | `sounds/` | `music_menu`, `music_labyrinth` (title and shop), `music_game`, `music_labyrinth2` (a quiet run), `music_escalation1`, `music_escalation2` (danger), all `.mp3`. | To add a seventh track, name it in `SOUND_FILES` and `MUSIC_POOLS` (SOUNDS chapter, Music). |
| A Minotaur voice | `sounds/` | `mino_snort1..3`, `mino_growl1..3`, `mino_notice1..2`, `mino_roar1..2`. | Replaces the cut from the freesound recording. |
| A Pixellab character | `pixellab/` | Pixellab's own zip name, like `Bruiser-Charging-spritesheet.zip`. | Run `node scripts/import-pixellab.js`, commit the result (SPRITES_PIXELLAB chapter). |
| Plain art (an item, a weapon, an icon) | `sprites/` | The name in `sprites/images.txt`. | Loaded on demand. |
| The opening video | `video/` | `hornfall_intro.mp4`, 1280 by 720, H.264. | Plays on launch, skippable (OPENING_VIDEO chapter). |
| The title picture | root | `splash.jpg` | Shown behind the title. |
| A loading picture | `sprites/loading/` | `chase.jpg` | Add a line to `LOAD_ART` in `labyrinth.html`. One is shown each load. |
| A store picture | `store/` | `icon-512.png`, `feature-graphic-1024x500.jpg` | Used by the store listings (STORE_LISTING chapter). |
| Something that needs credit | CREDITS_ATTRIBUTIONS chapter and the `CREDITS` list in `labyrinth.html` | One row. | Shows on the CREDITS screen. |

**Not changed by hand:** `sprites/px/` (written by the importer), `desktop/www/` and `mobile/www/` (written by `scripts/build-www.js`).

**Why `labyrinth.html`, `sounds/`, `sprites/`, `video/`, `fonts/` and `splash.jpg` stay at the root:** the web address ends in `labyrinth.html`, and the page loads the others by relative path. Moving them would change the address and break every saved link, the PC app and the phone apps.


---

## PART 3: HOW THE GAME WORKS

### ARCHITECTURE

*HORNFALL, Architecture Guide*

One file, no build system: `labyrinth.html` (6,211 lines pre-P0-fixes; the 2026-06-11 P0
batch added a net +4 lines, so citations after `:1226` may be offset by up to 4). Lines
`1-490` CSS, `491-785` DOM, the rest a single inline `<script>`. Everything below cites
line numbers in that file.

```
┌─ splash (z2000) ─ profiles (z999) ─ title #ov (z999) ─┐   DOM overlay stack
│  howto (z1001) · levelUp (z1000) · shop (z998)        │
│  pause (720) · backpack (700) · achievements/lb (999) │
├────────────────────────────────────────────────────────┤
│  #fogCv : fog + glitch + compass + player-on-fog (z10) │   canvas pair
│  #cv    : maze, traps, items, projectiles, actors      │
└────────────────────────────────────────────────────────┘
```

#### 1. Boot sequence

1. Top-level constants/definitions evaluate in order: `WEAPONS :808`, `POWERUPS :877`,
   profiles/achievements modules `:1030-1290`, `SHOP_ITEMS :1448`, `PERM_PERKS :1465`.
2. `loadProfiles(); loadAchievements()` run **mid-file** (`:1480`): deliberately after
   `PERM_PERKS` exists. `_splashHasExisting` (`:1041`) snapshots storage *before*
   `loadProfiles()` auto-creates a default profile, so the splash knows whether the
   "PLAYER/HERO" profile is real.
3. Bottom boot block (`:6593-6603`): canvas sizing, palette, sprite/icon loading (async,
   silent fallback), `loadProgress()`, `buildTitleScreen()`, then `#ov` is hidden, the
   splash IIFE (`:6373`) owns what the user sees first.

#### 2. Phase state machine

Global `phase` (`:986`): `MENU → PLAY → WIN | DEAD → SHOP → PLAY …`

- `initGame()` (`:2893`) is the **only** entry into PLAY. It regenerates everything;
  `runs++`; starts the rAF loop.
- `loop()` (`:5201`) runs forever once started; it gates on `phase==='PLAY'` for
  `update(dt)+drawAll()`. dt clamped to 80 ms.
- `update(dt)` (`:5207`) early-returns when `backpackOpen||pauseOpen`, backpack/pause are
  *sim freezes*, not phase changes.
- Win: `movePlayer` cell-change check (`:4312`) → `showOverlay('win')` (`:4954`) →
  score/tier/stash/save → buttons drive `openLevelUp → openShop → closeShop → initGame`.
- Death: `killPlayer` (`:4744`) → HP gate → `phase='DEAD'`, overlay after 500 ms.

#### 3. World model

| Thing | Shape | Notes |
|---|---|---|
| `grid` | `ROWS×COLS` of `0/1` | `WALL=1, FLOOR=0`; COLS/ROWS from `updateMazeSize()` `:797`, **must stay odd** |
| `P` | player object `:3034` | float pixel pos `rx,ry` + derived grid cell `r,c`; `vr/vc/momentum` feed AI prediction |
| `enemies[]` | `makeEnemy()` `:2640` | enemies are **2×2 footprint**; `(E.r,E.c)` is the *bottom-right anchor*; occupied cells: `(r-1,c-1),(r-1,c),(r,c-1),(r,c)` |
| `items[]` | weapons/gold/pickaxe on floor | gold has `amount`; defs from `WEAPONS`/`GOLD_DEF` |
| `traps[]` | mines, noisemakers, dynamite | `owner:'player'|'enemy'`, `hidden` flag for camouflage |
| `powerupItems[]` / `activePowerups[]` | floor pickups / running buffs | shadow/speed are timed; shield/blink/aegis instant |
| `secretDoors[]` | 2×2 wall patches | minotaur-only doors; see Gotcha G2 |
| `vaultRect` | sealed loot room or null | 1-wide entrance, 2×2-disconnected interior |

##### Maze generation (`genMaze :2362`, vault+doors in `initGame :2921-2991`)
Recursive backtracker carving **2-wide corridors with STEP=4** → guaranteed-connected 2×2
corridor graph for enemies. Then: 1-wide loop passages (~7% density, **player-only**, see Gotcha G6), 10-12 player-only squeeze gaps at dead ends, the treasure vault (sealed
ring, one 1-wide gap, connectivity-guarded), and tier-count secret doors placed only where
the detour they bypass is ≥16 tiles.

#### 4. Enemy AI (`minotaurAI :3529`)

Priority-ordered, each block `return`s:

1. **Tactician** (`mineLayer`, `:3538-3737`): own state machine
   `seal_exit → (waiting_boom) → hunt`. Lays a mine every 10 s (`_tacLastMine`) choosing
   tiles by **seal-line scoring** (complete wall-to-wall mine lines across corridors ≤4
   wide); blasts through obstructions with directional dynamite wedges; switches to hunt
   after 15 mines.
2. **Bruiser** (`wallBreaker`, `:3746-3833`): scent + vision; if a wall blocks the
   direct line or the corridor detour is >1.3× longer, `beginCharge()` (`:2848`) builds a
   Bresenham breach line and CHARGING carves 2×2 per step (max 16).
3. **Unified scent AI** (classic + scout, `:3835-3973`): sight (manhattan ≤
   `visionRadius`) locks scent → moving player: intercept prediction along the player's
   *actual A\* trajectory* (`getScentTarget :2756`); still player: **pack roles**
   (`packTarget :2542`), closest hunter CLOSER, second CUTTER flanks the far side, rest
   WARDEN squat on the player→exit path; stillness >2.5 s collapses all roles inward.
   Stall-proofing: `bestReachablePathToPlayer` (`:2721`) ring-searches genuinely pathable
   anchors; ambush posts hold 700 ms.
4. **Blind One** (`soundHunter`, `:4074-4152` inside legacy block): infinite hearing of
   *tile crossings*; total deafness to stillness; noisemaker overrides everything; if a
   heard sound is corridor-unreachable, a 5 s "attunement" then **phases through the wall**
   (`blindPhaseTick :2687`, 10 s cooldown, must land on the far side).
5. **Legacy armed-AI block** (`:3975-4068`): unreachable except Blind One's HUNT path: see AUDIT A3.

Shooting is separate from movement: in `update()` (`:5257`), any enemy with a projectile
weapon, LOS (`hasLOS :4203`), range, and cooldown fires, in practice only the Scout.

##### Smarter decisions (Dec 2026, `tests/ai_smarter.test.js`)

- **Cutter** (`packTarget`, role 1): of the tiles 4 to 7 steps from the player, he takes the one the chaser is farthest from by corridor (`bfsDist`). That is the player's way out.
- **Head-off** (`getScentTarget`): walks the player's heading along the 2x2 anchor grid, round bends, to the first junction, and scores each spot by real path length and real speed (ms he arrives before the player). No spot reached in time means a tail chase.
- **Key awareness** (`playerGoalPath`): while the exit is locked and the key is on the floor, the Warden posts on the route to the key, not the exit.
- **Mine sense** (`huntPath`): a visible player mine costs its defuse time in his own steps, so a short detour wins and a long one does not. Hidden mines are still an ambush.
- **Tactician**: in his hunt, standing on the nearest anchor with the player out of reach now uses `bestReachablePathToPlayer` before dynamite.
- **No camping** (`postAllowed`, `POST_CLEAR` 6): any post (a place to wait, not the player himself) is refused within 6 tiles of the exit or of the key. A new post added anywhere must ask `postAllowed`.

#### 5. Pathfinding contracts

`astar(sr,sc,er,ec, avoidSet, trapPenalty, size)` (`:2480`):
- Returns `null` (not `[]`) when unreachable; **the returned path includes the start node
  as `path[0]`** (Gotcha G1).
- `size=2` validates neighbors with `wk2x2`; `size=1` with `wk`.
- `trapPenalty=true` adds cost 50 to steps whose 2×2 footprint covers a **visible player
  mine**, hidden mines cost nothing, which is the entire camouflage mechanic.
- While `_enemyPathing` is true (set around every AI call, `:5232/5277`), `wk()` treats
  closed secret-door cells as walkable, this is how doors are "minotaur-only".

#### 6. Persistence: five independent localStorage layers

| Key | What | Written |
|---|---|---|
| `labyrinth_profiles` | per-profile: score, gold, totalRuns, tier, highScore, permPerks, stash, atMerchant, shopPending (perks, stash picks and the contract offer and picks of the merchant visit, not yet used), levelUpDue, retry (the leftovers of the map he died on, until the retry starts) | `saveProfiles()` on most transactions |
| `labyrinth_active_profile` | active id | profile switch |
| `labyrinth_achievements` | **global** counters + unlocks (shared across profiles) | every unlock/`saveAchievements` |
| `labyrinth_save` | legacy meta mirror (score/runs/tier/perks) | `saveProgress()` on win; read for title CONTINUE + one-time migration |
| `labyrinth_runsave_<profileId>` | **mid-run snapshot**: grid string, player, weapons+shot pools, enemies (variant/pos/stun/tac-state), mines, powerups, doors, vault | `saveRunState()`, pause/quit/pagehide only (AUDIT A6) |
| `labyrinth_leaderboard` | top-20, one entry per profile | on win |

`restoreRun()` (`:1364`): calls `initGame()` first (fully-wired fresh run), then overwrites
the world from the snapshot, `runs--` so the resume isn't counted twice, re-seals secret
doors (Gotcha G2), re-persists immediately.

#### 7. Rendering

`drawAll()` (`:5564`): translate by `-cam + shake`, then maze → traps → items →
projectiles → exit → enemies → player on `#cv`. Then `drawFog()` on `#fogCv` (destination-out
radial hole, `FOG_INNER/OUTER_TILES + fogBonus()`), player re-drawn *on the fog canvas* so
they're never occluded, compass arrow + mine-detect markers also live on the fog canvas
(viewport space + 4px bleed offset), `drawGlitch()` on top past 0.02 intensity.
Camera: a square viewport `VIEW_TILES` (16) tiles across, sized to the short side of the window, so the screen edge is the edge of the fog (`FOG_OUTER_TILES` 8). A wider light (`fogBonus() > 0`) zooms the view out at draw time (`viewZ`, `viewW()`, `viewH()`) so the circle still ends at the edge. Lerped, clamped to maze bounds.
Feedback stack: burst shake `shk`, proximity `rumble` (cubic, distance-driven), and
`glitchIntensity` (chromatic shift + scanline tears + grain), all in `update()` `:5498-5521`.

Sprites are all optional: `drawSprite()` returns false when a sheet isn't loaded and every
actor has a hand-drawn canvas fallback (`:5805-6032`). Sheets are 4 cols × 4 rows
(idle + 3 walk frames; rows S/N/E/W; diagonals map to cardinals via `DIR_ROW :2246`).

#### 8. Input

- Keyboard: `KEYS{}` map (`:5040`); movement is *continuous*, `movePlayer(dt)` (`:4227`)
  builds a normalized input vector, applies per-axis collision (slide on walls), updates
  the grid cell once per crossing (pickups/exit/mine checks live there).
- Touch: joystick writes `JOY{dx,dy,active}` (`:5095`), which `movePlayer` reads directly.
  `tickJoystick`/`startPlayerMove` are dead legacy (AUDIT A2).
- `F`/Space/🔥 = `playerFire()` (weapons only); `E`/🔧 = `playerInteract()`
  (defuse → dig → camouflage priority, `:4540`); holds are checked per-frame in `update()`.
- PC extra: click canvas = aim-at-point instant fire (`:5071`).

#### 9. Audio

WebAudio, all optional (`initAudio :1623` wraps everything in try/catch; missing files are
silently skipped). Channels: one-shot `playSound` with pitch variance; minotaur proximity
loop gain-driven by distance (`:2123`); menu/game music crossfade pair (`:2133`);
noisemaker loop hard-capped at 5 s; Bruiser wall smashes are map-wide with cubic distance
falloff (`:2104`).

---

#### Gotchas (the list that will save you a day each)

- **G1: A\* paths include the start node.** `path[0]` is where you already stand. Every
  follow site must consume leading self-nodes (`while(path[0]==me) path.shift()` appears at
  `:3566, 3796, 3912, 3946…`) or the enemy freezes in place re-shifting its own tile, the historical "through-wall freeze". Also: `astar` returns `null`, not `[]`, every
  caller writes `astar(...)||[]`.
- **G2: Secret doors are state in TWO places.** `grid` cells flip WALL↔FLOOR *and*
  `_secretDoorCells` (Set of closed cells) must stay in sync; `wk()` consults the Set only
  under `_enemyPathing`. If you open/close doors manually, update both **and** call
  `invalidateFloorCache()` **and** set `pathStale` on enemies. `restoreRun` re-seals all
  doors, which can entomb a player saved mid-doorway (AUDIT B9).
- **G3: Enemy footprint anchor convention.** `wk2x2(r,c)` checks `(r-1..r, c-1..c)`: the
  anchor is the *bottom-right* of the 2×2 body. Mine triggers, catch checks, and door
  collision all build that exact footprint list; reuse it, don't re-derive.
- **G4: COLS/ROWS must stay odd** (`updateMazeSize :797`) or the backtracker carves
  against the border. Any new size math must preserve that.
- **G5: `invalidateFloorCache()` after ANY grid mutation** (dig, dynamite, bruiser charge,
  tactician blast, doors). `floorTiles2x2()` is cached; a stale cache sends every wander
  target into walls.
- **G6: The enemy nav graph is loop-poor.** Loop passages and squeeze gaps are 1-wide:
  they widen only the player's graph. Manhattan-close ≠ path-close for enemies (measured
  234-node optimal route at 9-tile separation, AUDIT P1). Never assert/assume enemies
  approach monotonically in manhattan distance, and remember the vault interior and squeeze
  pockets are wk2x2-true but **disconnected** components (AUDIT P2).
- **G7: `pendingPerks`/`pendingLoadout` are consumed by `initGame`.** Shop purchases live
  in `pendingPerks` until the next `initGame()` copies them into `P.perks` and clears them.
  Calling `initGame()` for any reason (debug!) eats the player's purchases.
- **G8: `restoreRun` decrements `runs`** because `initGame` increments it; if you change
  either, change both. `totalRuns` (wins) is the real progression counter; `runs` is
  display-compat only.
- **G9: Achievements are GLOBAL, profiles are not.** `achCounters/achUnlocked` are shared
  across all profiles by design (`:1168`); don't "fix" that. Leaderboard is also global
  with one entry per profile id.
- **G10: Timing sources are mixed.** Sim logic uses `performance.now()` (virtualizable: the test harness depends on this); draw pulses use `Date.now()`. Keep new *logic* on
  `performance.now()` or the headless tests can't control it.
- **G11: `wireOvButtons` clones `#ov`** to strip stale listeners, and all title/overlay
  buttons work via **delegation** on the `#ov` node, so `innerHTML` rewrites keep working.
  Direct `addEventListener` on children of `#ov` (like `btnSkipShop :5003`) must be
  re-attached after every innerHTML write.
- **G12: Touch handlers come in pairs.** Every interactive element wires `click` +
  `touchend`-with-`preventDefault`; adding only `click` means double-fire or no-fire on
  mobile. Shop cards additionally guard against scroll-drags (`:4861-4867`).
- **G13: The fog canvas is 8px oversized** (4px bleed each side, `:929-931`); everything
  drawn on it adds `bleed=4` to viewport coordinates.

#### Roadmap gotchas (added with the 2026-06-11 feature batch)

- **G14: `_rand` is the generation RNG seam.** `ri()` and all maze/item/variant
  generation draw from `_rand`, which is `Math.random` except during Daily Gauntlet
  generation (seeded from the date in `initGame`, restored to `Math.random` before
  `phase='PLAY'`). New GENERATION randomness must use `_rand()`; new GAMEPLAY
  randomness should too (it's identical post-restore), but never assume `_rand`
  is seeded outside `initGame`.
- **G15: `dailyMode` gates are scattered by design.** `getTier()`, `updateMazeSize()`,
  all seven `perm*()` functions, gold pickup, stash loadout, `saveRunState`, and
  `showOverlay` each early-branch on `dailyMode`. If you add a progression-affecting
  system, add its daily gate, the contract is "a daily changes NOTHING outside
  `labyrinth_daily_<profileId>`".
- **G16: `comp2x2` uses ENEMY semantics and must follow structure.** The component
  map counts closed secret-door cells as walkable (matches `_enemyPathing` A\*), and
  `repairEnemyGraph()` must run AFTER the vault and doors are final, the vault seal
  is the main graph-splitter. Any new wall-placing structure goes before the repair
  call. `invalidateFloorCache()` clears both the floor cache and the component map.
- **G17: warden fingerprint counters are run-local then folded.** Instrument new
  player actions on `_runWarden` / `_runStillTime`; `foldWardenStats()` (EMA, 0.85)
  owns the profile write. Never write `profile.warden` directly mid-run.
- **G18a: the Blind One's sound anchor is deliberately component-UNAWARE.**
  His hearing calls `nearestValid2x2(P.r,P.c)` with NO seeker argument: an
  unreachable in-pocket anchor is exactly what triggers his wall-phase
  attunement. Passing `E.r,E.c` there (component-aware) silently disables the
  phase mechanic, he'll mill around outside the vault forever. Related: a new
  unreachable sound must NOT reset `_phaseStart`, or vault-looting players
  reset his 5s charge with every step.
- **G18b: the viewport is dynamic.** `VIEW_TILES_W=21` fixed; `VIEW_TILES_H`
  recomputes per resize from spare height (`VIEW_BASE_H=15` minimum, capped at
  square 21). Never assume a 15-row canvas; use `cv.width/height`.
- **G18c: every run start must `setGameControlsActive(true)`.** Quit-to-title
  disables the touch controls; `initGame` re-enables. A new entry point that
  bypasses `initGame` will ship a dead joystick.
- **G18: keyed exit state is two flags.** `exitLocked` (world) + `P.hasExitKey`
  (player) and both ride the run save (`data.lock`). `restoreRun` overrides whatever
  the inner `initGame` rolled, same pattern any new run-scoped flag must follow.

#### Headless testing seam

`tests/env.js` extracts the inline script and runs it in a Node `vm` context (stub DOM,
black-hole canvas, in-memory storage, virtual clock, seeded `Math.random`). Top-level
`let/const` of the game script live in the context's global lexical scope, so tests
read/drive state with `g.eval('P.hp')` etc. `node tests/runner.js`, ~3 s, no deps.

#### Sound vs danger

Sound is distance: `minoSoundTarget()` gives the nearest Minotaur's volume from `SOUND_RANGE` (16) tiles, straight through walls. It is muffled (quieter, low-pass `minoFilter`) when he has no line of sight and cannot arrive within `DANGER_TILES`.

Danger is distance along his way: `reachTiles(E)` is the tiles E must walk to stand on the player (corridor path; straight line for the Bruiser, a Scout with a clear shot, and a Blind One attuning). `threatNow()` caches the soonest, refreshed every 200 ms. The status label (`DANGER NEARBY` at 8 tiles, `IT IS CLOSE` at 3), the red glitch (8) and the screen rumble (12, Scout 9) all read it. The count is the same at every tier, so a faster Minotaur gives less warning in seconds (Tier I about 5.3 s at 8 tiles, Tier V about 2.3 s). Tests: `tests/danger.test.js`.

#### Line of sight
`losUpdate()` (top of `drawAll`) casts rays over the tile grid; `drawFogLOS` paints black, the remembered plan (`_seen`), then cuts the lit shape out. `losSees(x,y)` and `losSeesBody(x,y,rad)` answer "is this in sight". Anything new that is drawn over the fog canvas for a hidden thing must ask them. Full notes: chapter `LINE_OF_SIGHT`.

### SYSTEMS_CHECKLIST

*HORNFALL, Systems Checklist*

Status legend: ✅ solid (tested) · ⚠ works, has known issues (AUDIT id) · 🔧 dead/abandoned code present
Line numbers refer to `labyrinth.html`.

#### Weapons (defs `:808-825`)

| Weapon | Kind | Stun | Status |
|---|---|---|---|
| Knife | melee 1.5t | 1.4 s | ✅ |
| Club | melee 1.5t (found in the maze) | 2.0 s | ✅ |
| Torch | AoE 2.5t, +2 fog while held | 2.4 s | ✅ |
| Bow | projectile 13t | 3.2 s | ✅ |
| Crossbow | projectile 16t | 5.0 s | ✅ |
| Stun Bow | 3 shots, 3 s reload | 6.0 s | ✅ shots persist via stash |
| Stun Xbow | 10 shots, 2.5 s reload | 6.0 s | ✅ (B12 fixed, shop copy now says 10 shots) |
| Slayer | vault relic, 3 charges; 3 marks on one enemy = permanent kill + gold hoard | 1.2 s/hit | ✅ logic `:4643` (no achievement, T7) |
| Mine | placed, camouflageable | 6.0 s | ✅ heavily tested |
| Noisemaker | 5 s lure for every Minotaur (chapter `BLIND_SIGHT_DESIGN`) | n/a | ✅ (B6+B7 fixed, survives saves with ring time intact) |
| Dynamite | 2 s fuse, 3×2 directional wall blast | 3 s near blast | ✅ (B7 fixed, fuse progress and direction round-trip) |
| Pickaxe | tool (shop 200 / vault), hold-E dig 2.5 s, one run | n/a | ✅ |
| Gold piles | 5 to 150, weighted steps (was 10 to 500) | n/a | ✅ `goldAmount :867` |

Note 2026-07-02: the dead-code sweep removed WEAPONS[].score + key fields, the armed-minotaur AI, aim mode, and the legacy joystick tick (AUDIT A1-A3, D1-D13).

Supporting: hotbar 5 slots + derived backpack ✅ (`:3373-3485`), auto-refill on consume ✅,
stash banking on win (cap 10) ✅, stash sell with pro-rata for partial shot
pools ✅ (`:4901-4924`), loadout picks max 2 ✅.

#### Enemies (`VARIANTS :2575`)

| Variant | Gimmick | Status |
|---|---|---|
| Classic | scent + intercept prediction + pack roles (CLOSER/CUTTER/WARDEN) | ✅ tested; ⚠ can freeze vs 2×2-disconnected pockets (P2) |
| Bruiser | slow, charges through walls (Bresenham carve, max 16 steps) | ✅ tested |
| Scout | fast, innate xbow, 2 s reload, half damage (melee AND arrows) | ✅ (B5 fixed, fractional HP accounting, projectiles carry dmg) |
| Blind One | map-wide hearing of tile crossings; deaf to stillness; wall-phase after 5 s attunement (10 s cd) | ✅ tested incl. noisemaker override |
| Tactician | ignores player; 10 s mine cadence, seal-line scoring near exit; dynamite wedge when stuck; hunts after 15 mines | ✅ tested; commute can be minutes on big mazes (P1) |

Shared: 2×2 footprint movement ✅ · stun system with per-enemy timers ✅ · secret doors
(open on contact, auto-close 2.2 s, blocked-close retry), untested headlessly ·
catch = 4-corner pixel check `catchR=0.8T` ✅ (implicitly) · shooting on LOS ✅ (scout).
✅ 2026-07-02: the dead EQUIP/MINE_PLACE/FLANK legacy AI, `canPickupWeapons` flags, and `WEAPONS[].score` were deleted (A3).

#### Player mechanics

| System | Where | Status |
|---|---|---|
| Continuous movement, per-axis wall slide | `movePlayer :4227` | ✅ tested |
| Joystick (analog, dead zone 0.22) | `:5095` | ✅ live path (A2 legacy tick deleted 2026-07-02) |
| Fire (weapons only) | `playerFire :4455` | ✅ |
| Interact: defuse → dig → camouflage | `playerInteract :4540` | ✅ (B1+B2 fixed, toast says HOLD E, ring shares `defuseNeededMs()`) |
| Mine camouflage (2 s hold, resets on release) | `:5316-5360` | ✅ A* treats hidden mines as floor |
| Defuse (2 s hold, cancel on move) | `:5362-5383` | ✅ |
| Pickaxe dig (2.5 s hold) | `:5384-5411` | ✅ |
| HP / half-pip display | `updateHealthHUD :3345` | ✅ ; ⚠ B5 hpFrac |
| Invincibility frames (1-1.2 s post-hit) | `:4759-4773` | ✅ |

#### Power-ups (`:877-892`)

Haste 5 s ×2 speed ✅ · Ward +1 HP (1/run spawn) ✅ · Shadow 7 s scent-wipe ✅ (blocks
catch, shoot, retarget; Blind One immune by design) · Blink safe-teleport ✅ (≥6 tiles from
enemies) · Aegis rare (30%/run): +1 HP + haste ✅.

#### Meta-loop

| System | Status |
|---|---|
| Score (prestige): +150 +25/win, −50 death, floor 0 | ✅ tested exact curve |
| Gold (currency, split from score) | ✅ migration tested; T1 UI labels still say "PTS" |
| Tier I-V every 5 wins (speed/reaction/count/doors) | ✅ tested |
| Maze growth every 5 wins → 87×67 cap | ✅ tested |
| Shop: 11 items, one-run perks | ✅ purchase lifecycle tested |
| Perm perks: 9 defs, level-up every 2 wins, stack caps | ✅ math tested |
| Profiles: 3 free slots, per-profile everything except achievements | ✅ ; A5 "unlock more" stub; T4 orphaned keys on delete |
| Achievements: 40 defs in 6 categories, global | ✅ thresholds/composites/popup tested, B4 ARSENAL + B8 pre-guard count fixed; T6 survival only on win |
| Leaderboard: top-20 stored / top-10 shown, best per profile | ✅ names escaped at render (B13) |
| Mid-run save/restore (per profile) | ✅ round-trip tested, autosaves on cell change (A6), all trap kinds + hpFrac saved (B7), entombed player relocated (B9) |
| Treasure vault (sealed room, rich loot, slayer 5%) | ✅ generation; loot distribution untested |
| Secret doors (tier-count, long-detour placement) | generation ✅; runtime cycle untested |

#### Roadmap systems (shipped 2026-06-11, all tested in `tests/roadmap.test.js`)

| System | Behaviour | Status |
|---|---|---|
| Relentless AI | wide 2×2 loop breaches in genMaze; `repairEnemyGraph()` heals vault-caused graph splits (1-thick pair + 2×2 block punches, vault ring protected); `comp2x2` component map (enemy semantics, cached); component-aware `nearestValid2x2`; camp-the-entrance fallback; dominant-component enemy spawns | ✅ median detour ratio ≤6× (was 26×) |
| The Warden Remembers | per-profile EMA fingerprint (mines/stuns/defuses/still/move/fast, decay 0.85); `wardenWeights()` counters the player's habits; run-start "THE LABYRINTH REMEMBERS…" toast; neutral in dailies and under 2 runs of history | ✅ |
| Keyed exits | ~30% of runs after 2 wins; key far from spawn+exit or inside the vault (40% when one exists); "THIS DOOR IS SEALED AND REQUIRES A KEY"; SEALED 🔒 render; FIND THE KEY status; lock+key survive suspend/restore | ✅ |
| Run stats + share | win/death overlays show ⏱ time, ⭐ stuns, 🗺 tiles-from-exit (death); `_shareText` + 📋 COPY RUN via clipboard with graceful fallback | ✅ |
| Daily Gauntlet | date-seeded generation (identical maze for everyone), tier locked III, perm/shop perks neutralized, loaner bow, gold stays in the gauntlet, one attempt burned at start, no suspends, zero progression impact, result + share on finish | ✅ |
| Pace ghost | per-bracket best clear time on profile (`ghosts`), shown beside the run clock in the status bar (`⏱ 0:47 👻 1:12`, since 29 Dec 2026; before that a ±s split), NEW BEST PACE toast, no ghost in dailies | ✅ |
| Run clock and SPRINTER's count (29 Dec 2026) | `clockMS`, `paceDisplay`, `SPRINT_SECS`, `runModsList`, `contractWhy` | ✅ tests/run_clock.test.js |
| Blind One sonar screen (part B) | `blindSightOn`, `blindPlan`, `drawBlindSight`, `blindHear`, `blindWallSegs`, `BLIND`, `E._deafLeft`; sound `blind_heartbeat` | ✅ tests/blind_sight.test.js; seen in a browser, not yet played by a person |
| Noisemaker calls every Minotaur (part A) | `bellRing`, `bellCall`, `bellWalk`, `bellTick`, `bellBusy`, `drawBellMark`, `E._bell`, `pl._bellHold`, `NOISE_MAX_ACTIVE`, `NOISE_COOLDOWN_MS`, `NOISE_HEAR`, `NOISE_STAND_MS` | ✅ tests/bell_lure.test.js; not yet played by a person |
| Bots play as a team (step E) | `VS_TEAM`, `TEAM`, `teamOn`, `teamSweepStart`, `teamWanderPick`, `teamCutOff`, `teamTick`, `E._sweep`, `E._flank`, the cover rule in `Wits.lure` | ✅ tests/bot_team.test.js; bot sim before and after; not yet played by a person |
| Bots dig, blast and ring (step C, the rest) | `Wits.cut` / `cutPlan` / `keepWall` / `exitMap` (a one or two square wall, a tunnel walked into), `Wits.lure` (a bell for a Blind One), `Wits.canTool`; `Wits.busy` may return a walk direction | ✅ tests/bot_tools.test.js; sim: bots dig on the long walk after the exit is found; not yet watched by a person |
| Shopping brains (step D) | `vsBotPlanAdv` / `vsBotPlanMino` (`VS_BOT_ADV`, `VS_BOT_ABIL`), `vsKit` (the Armorer and Stun Bow reach the other adventurers), `PreyShop` / `PREY_SHOP` (purse, Fleet Foot, weapon, mines between depths) | ✅ tests/shop_ai.test.js; sim before and after in this chapter; not yet watched by a person |
| Run and charge | `RUN`, `stamTick`, `runWanted`, perk `endurance`; `laneCharge` / `laneStep` / `laneCrash`; `vsLaneTo`; fog layer set over the map by the border width | ✅ tests/run_charge.test.js + browser run on a PC size; not yet played by a person |
| Bots' mines and priorities | `Wits.trap` / `Wits.busy` / `Wits.canTrap` (hide if there is time, else leave it to stall), fleeing sticks, goals go around Minotaurs | ✅ tests/prey_ai.test.js; sim: 18 mines laid in 14 rounds; not yet watched by a person |
| Sprite outline, club west, quit after a run | `drawPlayerOnFogAt` in world space; `PX.MIRROR`; `btnEndTitle`, `quitToTitleAfterRun` | ✅ tests/pixellab.test.js, tests/roadmap.test.js + a browser look at the club both ways |
| PC size, mine by hand, turn at a wall | `pcZoom`, `html.pc`; `vsMineSpots` / `vsMineTap` / `vsLayMine` / `vsMineFront`; `humanMinotaurStep` faces a wall | ✅ tests/versus.test.js + browser check at 720 and 1080, and a tap on a phone-size screen |
| Bots' senses | `Wits.minos` (seen, or heard as a rough place), `Wits.cry` / `Wits.cell` (a held teammate by his cry), the exit by sight only | ✅ tests/prey_ai.test.js; sim about even before and after |
| Versus freezes fixed | `Wits.pickup` each frame for a bot, loot with no path forgotten, `vsCampCheck` / `vsGaveUp`, spectator fast-forward removed | ✅ tests/prey_ai.test.js, tests/versus.test.js; sim: 14 rounds with a person and seven bots: 0 frozen bots and 0 Minotaurs standing 8 s near an adventurer (before: 4 rounds with a frozen bot, 1 with a Minotaur standing) |
| Attack only (a person's Minotaur) | `E._human` skips the touch catch in `startEnemyMove` and `update`; `minoStrike` reach takes the LONG REACH boon | ✅ tests/hunter_test.js, tests/versus.test.js |
| Bots' brain, step B | `Wits.fight/canUse/clearShot/drop/drawAims`, `stunEnemy(..,by)`: bots and the prey strike and shoot, with a reaction time, a warning to a person's Minotaur and skill gates | ✅ tests/prey_ai.test.js; not yet played by a person |
| Free movement for a person's Minotaur | `minoFree`, `minoFreeMove`, `minoFreeFits`, `minoFreeAnchor`, `minoFreeStep`, `MINO_FREE_BODY`, `E._freeWalk`, chapter `MINOTAUR_MOVE_DESIGN` | ✅ tests/mino_free.test.js; seen in a browser, not yet played by a person |
| The game's Minotaurs: diagonals and soft turns | `minoDiag`, `minoStepDur`, `MINO_DIAG`, `MINO_DIAG_K`, `MINO_DIAG_CLEAR`, `minoSoftTick`, `MINO_SOFT_MS`, `E._diag`, `E.vx`, `E.vy` | ✅ tests/mino_ai_move.test.js; bot sim before and after; not yet seen by a person |
| Loading veil | `VEIL`, `LOAD_ART`, `veilPickArt`, `veilFrozen(now)`, `veilSkip()`, `veilAlpha(now)`, `veilTick(now)`, `#loadVeil`, `sprites/loading/` | ✅ tests/load_veil.test.js; seen in a browser, not yet on a phone |
| Pickaxe limit | `DIG_USES`, `DIG_REST_MS`, `P.pk`, `pickState`, `pickPips`, `pickWhyNot`, `pickTick` | ✅ tests/pickaxe_limit.test.js; not yet played by a person |
| Player feet at mid square | `PX_PLAYER_FOOT`, `PX_PLAYER_BODY_DY` | ✅ tests/player_feet.test.js; not yet seen on a real phone |
| Credits scroll by touch | `#creditsOv` (pan-y, touchmove guard), sticky `#creditsClose` | ✅ tests/credits_scroll.test.js |
| Save backup and restore | `backupMake`, `backupText`, `backupRead`, `backupApply`, `backupFreeze`, `#backupOv` | ✅ tests/save_backup.test.js + a browser run; not tried on a phone |
| Hunter exit never found | `HUNT_EXIT.FINDS` | ✅ tests/hunter_balance.test.js |
| Weapon sounds by kind | `weaponFireSound`, `weaponSwingSound`, `crossbow_fire`, `knife_swing` | ✅ tests/weapon_sounds.test.js; not heard by me |
| Bundled fonts | `fonts/`, the `@font-face` rules in `labyrinth.html`, `scripts/build-www.js` | ✅ tests/fonts.test.js; checked in a browser with no outside request |
| Snapshots and the net (online groundwork, R3) | `Net`, `netHost`, `netJoin`, `netLeave`, `netIn`, `netTick`, `netSnapshot`, `netClientApply`, `netClientFrame`, `netClientCmd`, `netDrop`, `NET_PROTO`, `VS.deal`, `VS.grid0`, `mem.shopGold` | ✅ tests/net.test.js over tests/netloop.js (R3 and R3b: `netEvent`, `netRoomPack`, `netAct`, `netSay`, `Cmd.seat`, `NET_SNAP_TILES`, `NET_LEAD_TILES`); three linked browser pages looked at |
| The relay and room codes (online groundwork, R4) | `relay/room.js`, `relay/worker.js`, `relay/local.js`, `ONLINE`, `NET_RELAY`, `Sock`, `onlineHost`, `onlineJoin`, `onlineCode`, `sockTick`, `sockShut`, `onlineOver`, `netNameClean`, `shuf` | ✅ tests/relay.test.js over tests/relayhub.js; `node scripts/relay-check.js` passed over the PC relay and the Worker under `wrangler dev`. Not yet on the real internet |
| The lobby, ready check, pings, watching (online, R5) | `onlineMenu`, `onlineGoHost`, `onlineGoJoin`, `vsBoardOn`, `vsBoardHTML`, `vsBoardRefresh`, `seatMove`, `vsSetSides`, `vsSidesAuto`, `netKick`, `vsRematch`, `vsNextLabel`, `vsPing`, `VS_PINGS`, `vsDrawSays`, `vsPingUi`, `vsEyeOf`, records `seat`, `ping`, `watch` | ✅ tests/lobby.test.js; a PC page and a phone sized page walked through host, join, seats, ready, pings, play again and being removed. Not yet on the real internet |
| Tutorial lesson 2 on the real Merchant with a practice profile (29 Dec 2026) | `startMerchantLesson`, `_tut2Restore`, `tut2Allows`, `tut2Dress`, `tut2Check`, `tut2Next`, `tut2Enter` | ✅ tests/tutorial_merchant.test.js; played with real taps in a browser at four sizes; not on a phone, not with a controller |
| Endurance also refills the bar faster (29 Dec 2026) | `RUN.UP_REFILL`, `stamRefillMs`, `stamEndurance`, `stamTick` | ✅ tests/run_charge.test.js |
| The pickaxe's digs each rest by themselves (29 Dec 2026) | `pickBox`, `pickSync`, `pickState`, `pickTick`, `pickSaved`, `pickLoaded`, `DIG_REST_MS` | ✅ tests/pickaxe_limit.test.js |
| Tutorial lesson 3 (a real versus round), the offers of lessons 2 and 3, the achievement for all three (29 Dec 2026) | `startVersusLesson`, `_tut3Round`, `tut3Tick`, `_tut3Restore`, `vsSayOn`, `tutOfferDue`, `tutOfferShow`, `tutOfferAnswer`, `_tut2Back`, `tutAchCheck` | ✅ tests/tutorial_versus.test.js; not on a phone, not with a controller |
| Thumb stick on a joined device (online, 22 Dec 2026) | `netClientFrame`, `netClientTick`, `NET_STICK_MS`, `NET_BURST` | `tests/net.test.js` | under 40 messages a second with a thumb that never holds still; the relay's limit is 60 |
| Joined phone at a low frame rate (online, 21 Dec 2026) | `_rawDt`, `netClientFrame` (`odt`), `C.hr`, `C.hrN` | `tests/net.test.js`, `tests/netloop.js` `L.slow` | own figure walks in real time at the host's world speed; the host's own frame clamp is unchanged |
| Versus rewards: finish, awards, record (22 Dec 2026) | `vsFinal`, `vsFinalHTML`, `vsTurning`, `vsAwards`, `vsFinalMake`, `vsRecAdd`, `vsBook`, `vsLeftEarly`, `vsRecordScreen`, `VS.series`, `VS.crown` | `tests/versus_rewards.test.js` + a look in Chromium | not yet played on a phone or between two real devices |
| Looks: cloaks and horn colours (23 Dec 2026) | `Looks` (`frame`, `player`, `mino`, `decode`), `LOOK_LIST`, `lookOpen`, `lookMine`, `lookSet`, `lookOf`, `lookClean`, `looksHTML`, `scripts/make_horn_masks.py`, `sprites/px/horns/` | `tests/looks.test.js` + contact sheets in Chromium | not yet seen on a phone; no armour colours, no Bruiser or Blind One |
| The build stamp in SETTINGS, INFO (1 Jan 2027) | `BUILD_STAMP`, `buildLabel`, `scripts/build-www.js` | ✅ tests/build_stamp.test.js; not yet seen on a phone |
| The studio's sting before the opening video, each skippable (29 Dec 2026) | `STING_SRC`, `INTRO_CLIPS`, `playIntro` | ✅ tests/opening_video.test.js; played in a real browser at three sizes, not on a phone |
| The Slayer carried as the crossbow; red and blue glow at the hands (29 Dec 2026) | `wpnSheet`, `HELD_GLOW`, `drawHeldGlow`, `heldGlowType` | ✅ tests/held_glow.test.js; seen in a browser in four directions |
| The stash line in the pack and SORT at the Merchant (29 Dec 2026) | `stashLine`, `stashMove`, `stashOrderReset`, `stashPickupNote`, `stashOn`, `renderStashLine`, `stashSort` | ✅ tests/stash_order.test.js; seen in a browser at four sizes |
| A full stash keeps the most valuable and says what was left (29 Dec 2026) | `STASH_MAX`, `stashBankOrder`, `stashFullHTML`, `retryOnDeath` | ✅ tests/stash_full.test.js |
| Hunter Mode balance (22 Dec 2026) | `preySkill`, `PREY_START_SKILL`, `PREY_DEPTH_SKILL`, `HUNTER_START_MULT`, `HUNTER_DEPTH_MULT`, `HUNTER_FLOOR_MULT`, `HUNTER_FLOOR_MS` | `tests/hunter_balance.test.js` | the first hunt is the easiest; versus bots keep `VS_BOT_SKILL` |
| Leaver, ready clock, ENTER to join, PC sound (online, 21 Dec 2026) | `seatLeave`, `vsGoArm`, `vsGoSecs`, `vsNextLabel`, `VS_READY_MS`, event kind `a`, `soundFileNotice`, `scripts/serve.js`, `scripts/play-on-pc.bat` | ✅ tests/lobby.test.js, tests/pc_play.test.js. Checked in Chromium that sounds load from `http://localhost` and not from `file://` |
| Removed player asking back (online, 21 Dec 2026) | `netKick`, `netAsks`, `netAskAnswer`, `NET_ASK_MS`, `Net.kickedNames`, `Net.asks` | `tests/lobby.test.js` | host must say yes; 45 s no answer is no; a new name is seated at once |
| Check of 20 Dec 2026: arrow hit area, blade reach | `projEnemyAt`, `bodyDist`, `nearestEnemy` | ✅ tests/audit_dec20.test.js |
| Check of 25 Dec 2026: damaged saves, sideways level up, seat board width | `profilesRescue`, `lbRead`, `perkCleanProfile` | ✅ tests/audit_dec25.test.js |
| Stuns and timed power-ups stack, with ceilings (29 Dec 2026) | `STACK`, `stunEnemy`, `buffAdd`, `applyPowerup`, `applyPowerupOther` | ✅ tests/stacking.test.js |
| Tips in real runs with an OFF button; the VERSUS tab of How To Play (28 Dec 2026) | `TIPS`, `tipShow`, `tipsTick`, `tipsAllowed`, `tipOffTap`, `howToVersusFill` | ✅ tests/tutorial_tips.test.js; seen in a browser at four sizes, not yet on a phone |
| Quick phrases, MUTE, GOOD GAME (online, 27 Dec 2026) | `VS_PINGS`, `vsPing`, `vsSayShow`, `SayUi`, `vsPingUi`, `VsMute`, `vsGGHTML`, records `ping`, `gg` | ✅ tests/quick_phrases.test.js; not yet on two real devices |
| Tutorial lesson 1 on its loop map, the list, the switch, the SKIP box; the key's glow (28 Dec 2026) | `TUT_MAP`, `tutorialTick`, `_tutBlades`, `showTutorialMenu`, `tutorialsOn`, `tutorialAsk`, `tutDone`, `drawKeyGlow` | ✅ tests/tutorial.test.js; not yet played on a phone, nor the boxes with a controller |
| Tutorial: the pickup room's power-up is a real kind; an unknown kind is skipped when drawn (28 Dec 2026) | `tutorialTick`, `drawItems` | ✅ tests/tutorial.test.js |
| Seats, SIDES and views (online groundwork, R2) | `vsStart({seats,names,sides})`, `vsMe`, `vsMyTeam`, `vsSeats`, `seatTake`, `seatLeave`, `vsAdvTeamOf`, `vsSidesDefault`, `vsViewFor`, `vsAdvSees`, `VS.notes`, `mem.ready` | ✅ tests/seats.test.js; the title menu's versus run in a real browser |
| DEVOURED screen: its buttons, the fade, the music | `btnDeathAch`, `btnDeathLb`, `silenceRunSounds(cut, fadeSec)`, `DEATH_FADE_S`, `deathMusic` | ✅ tests/devoured.test.js; buttons tapped and clicked in a real browser; the sound not heard by a person yet |
| The command door (online groundwork, R1) | `cmd`, `cmdSend`, `cmdApply`, `cmdActor`, `Cmd`, `CMD_TYPES`, `CMD_LOCAL_ONLY`, `localMove`, `advFire`, `advInteract`, `vsOwnState`, `vsSeesFor` | ✅ tests/commands.test.js (R1 and R1b: `asOther`, `otherInteract`, `otherHoldTick`, `defuseFinish`, `hideFinish`, `digFinish`, `bar`); real browser run of keys, merchant and backpack |
| Aim help | `aimHelp`, `AIM_HELP`, `aimAssist`, `minoAim(E, given)`, `minoAimFrom`, `fireAims`, `faceAngle`, `#setAimHelp` | ✅ tests/aim_help.test.js; not yet tried on a phone |
| Phone app full screen | `mobile/MainActivity.java.template`, `hideSystemBars` | ✅ tests/android_shell.test.js (file checks only); not yet built or run on a phone |
| Android app build (Capacitor 8, API 36, signed) | `mobile/app-build.gradle.signed`, `mobile/capacitor.config.json`, `scripts/build-www.js` | ✅ built and run on a real phone 20 Dec 2026; no automated test; chapter SHIPPING |
| Sideways layout | `isLandscape`, `phoneRoomFor`, `PH_SIDE`, `PH_HOT`, `html.ls` | ✅ tests/landscape_layout.test.js; not yet on a real phone or tablet |
| Escape pay | `ESCAPE_FEE`, `PILE_SHARE`, `escapePayOn`, `escapeFee`, `goldAmount`, `_escFee` in `showOverlay` | ✅ tests/escape_pay.test.js; not yet played by a person |
| Footsteps on the feet | `PX_FOOT`, `pxFootTick`, `pxPlayerFoot`, `pxEnemyFoot`, `pxWalkRate`, `PX_STEP_FRAC`, `PX_FOOT_GAP_MIN`, `otherStep`, `scripts/gen_foot_frames.py` | `tests/foot_sync.test.js` (10); not heard or watched by a person |
| Explosions | `boomAt`, `drawBooms`, `booms`, `BOOM_SPRITE`, `BOOM_MS`, `BOOM_MAX`, `fsShown`, `fsApi`, `fsActive` | ✅ tests/explosions_fullscreen.test.js; not yet seen on a phone |
| Minotaur footsteps | `MINO_STEP_KEYS`, `MINO_STEP_RATE`, `step_mino1` to `step_mino4`, `playMinoStep`, `playMinoStepFar` | ✅ tests/player_steps.test.js; not yet heard by a person |
| Phone view size | `phoneView(mw,mh)`, `phoneRoom`, `PH_VIEW_ROWS`, `VIEW_TILES_H`, `calcTile`, `resizeCanvas` | ✅ tests/phone_view.test.js; seen in a browser at 360 wide, not yet on Alex's phone |
| Colourblind modes (colour table) | `COLOURS`, `cbc`, `cbCol`, `colShade`, `colMode`, `coloursApply`, `coloursCycle`, `kindGlow`, `CSS_COLS`, `SETTINGS.colours`; shapes: `doorMark`, `mineMark`, heart masks on `.hpip` | ✅ tests/colourblind.test.js; not yet seen by a colourblind person or on a phone |
| Never left in a wall | `rescaleWorld(k)` in `resizeCanvas`, `soloUnstick()`, `vsUnstick(pl)` | ✅ tests/resume_unstick.test.js; not yet seen on Alex's phone |
| Bots' brain, step A | `Wits`, `WITS`, `pl.wits`, `Wits.look/loot/frontier/pickup`, `applyPowerupOther`: the Hunter Mode prey and the versus bots see, remember, fetch and take things, and explore unseen floor | ✅ tests/prey_ai.test.js; not yet played by a person |
| Game pace | `SETTINGS.pace` fixed at 0.75, `loop` passes `sdt`, projectile step, swing and charge waits; one number for the whole world in every mode | ✅ tests/game_pace.test.js; chosen by feel on a phone |
| Timed bars clear themselves | `syncHudBars`, `_puShown`, `updatePowerupBar`, `#powerupBar` in `#msgStrip` | `tests/buff_bars.test.js` (5); checked at 360x740, 360x640, 412x915 and 1280x720; not seen by a person |
| Phone layout (`html.ph`) | `#rmRow` chips row above the map, `#msgStrip` under it (`phoneHome`), `calcTile` leaves `PH_CTL` + `PH_STRIP` for the controls and messages, `phoneChrome`, `fitRunMods`; nothing over the map box on a touch device | ✅ tests/phone_layout.test.js + real browser check |
| List of players | `players`, `ME`, `usePlayer`, `eachPlayer`, `addPlayer`, `preyOf`, `mpHooks`; single player is a list of one | ✅ tests/players_list.test.js |
| Versus against bots | `vsStart`, `vsStartRound`, `vsTick`, `vsCapture`, `vsFree`, `vsScoreRound`, `vsStop`, `vsAI`, hint disc, weary rule; isolated from the profile | ✅ tests/versus.test.js + a browser playthrough; balance not tuned |
| Pressures (past Tier V) | from 25 escapes on Tier V a new pressure every 5 escapes, three at most, strengths I to III (`pressuresAtDepth`): FADING LIGHT, VEILED MINES, FOG OF MEMORY, QUIET FEET, SHIFTING WALLS, LOCKDOWN, THE HOUND, FAMINE, MOVING EXIT, THE WARDEN'S MEMORY, TWIN WARDENS, SWIFT DEATH, SEALED EXIT. Replaced the rotating Ascension rite. See chapter `ENDLESS_CLIMB_DESIGN` section 12 | ✅ |
| PC polish | settings screen (three volume buses through `masterGain`), controller (`gpStep`, `gpTargets`), PC window state and bridge (`desktop/preload.js`), framed sides, click wording | ✅ tested (pc_polish.test.js); browser and Electron checks by script, no real controller, not on Windows |
| X-ray, Seeing Stone | perk `xray` (`xrayList`, `drawXray`), item `seeingstone` (`_seeingMs`, `seeingThrough`, `seeingStonePlace`), run save `sg` | ✅ tested (xray.test.js); pictures at phone size, not played |
| Difficulty | `difficulty` on the profile, `losOn()`, choice screen at first start and at NEW GAME, Ironman and Daily forced NORMAL | ✅ tested (xray.test.js) |

#### Game modes (all isolated per G15: own leaderboard slice, zero profile impact)

| Mode | Unlock (highScore) | Status |
|---|---|---|
| Daily Gauntlet | always | ✅ tested (roadmap.test.js); quit now resets dailyMode |
| Hunter Mode | 5k, 25k class ladder | ✅ tested (hunter_test.js); shadow gear + Ascension gate fixed 2026-07-02 |
| Hunter Mode pace and hidden exit | `HUNTER_START_MULT` 0.65, `HUNT_EXIT`, `hunterExitHidden`, `hunterExitSetup`, `hunterExitTick`, `hunterDrawDisc` | ✅ tests/hunter_balance.test.js; not yet played by a person |
| Minotaur tricks: stalk and roar (step 1 of 5) | `MINO_TRICKS`, `TRICK_ORDER`, `trickUse(E,id)`, `trickRoar`, `trickStalking`, `minoSideE`, `trkNow`, `E._trk`, `pl._stumbleMs`, `vsSlots`, chapter `MINOTAUR_TRICKS_DESIGN` | ✅ tests/mino_tricks.test.js; seen in a browser, not yet played by a person |
| Minotaur tricks: the game's own Minotaurs (step 5 of 5) | `MINO_AI_TRICKS`, `TRICK_AI`, `trickTierPlan`, `trickDeal`, `trickGive`, `trickList`, `trickSayLine`, `trickPrey`, `trickAI`, `trickAITick`, `trickRubbleWorth`, `trickDrawIcons`, `VS_BOT_ABIL`, save fields `en[].tk` and `rub` | ✅ tests/mino_trick_ai.test.js; measured with a bot (see the chapter); not yet played by a person |
| Versus: a fair start and a sealed exit | `VS_EXIT_MIN`, `VS_EXIT_MAX`, `VS_EXIT_TOL`, `VS_MINO_GAP`, `VS_KEY_FAR`, `VS_KEY_MINO`, `vsDistMap2`, `vsMinoSeats`, `vsPlaceKey`, `doorOpen`, `vsKeyTaken`, the key rule in `Wits.loot` | `tests/versus.test.js` (5 new); measured with bots (see MULTIPLAYER_DESIGN); not played by a person. The key is not in a trap room yet (versus has none) |
| A person's Scout: aim line, aim assist, no automatic shot | `MINO_AIM`, `minoRanged`, `minoAimTargets`, `minoShotClear`, `minoAim`, `drawMinoAimLine`, the ranged part of `minoSwing`, the shot rule in the enemy loop (`!E._human`) | `tests/mino_aim.test.js` (8); a phone size screenshot; not played by a person |
| Versus: the Minotaurs never find the exit | `VS_MINO_FINDS` (false), the find rule in the versus tick | `tests/versus.test.js` (the Minotaur sight test); not played by a person |
| Versus: the key's room | `VS_ROOM`, `vsKeyRoomPick`, `vsKeyIntoRoom`, `vsRoomShut`, `vsRoomErrand`, `vsRoomEntry`, `vsRoomKeyTile`, `vsRoomHasKey`, `trapRoomsTickMulti`, `st.way` in the three builders, `st.fall.who`, the versus rules in `trapKindsOpen`, `trapRoomCount`, `trapWallLocked`, `lockTrapDoors`, `drawItems`, `Wits.of`, `Wits.value`, `Wits.look` | `tests/vs_rooms.test.js` (16); measured with bots (see MULTIPLAYER_DESIGN); a phone size screenshot; not played by a person |
| Quit to title in the in-between windows | `quitToTitleFromMerchant`, `shopPendingStore`, `shopPendingRestore`, `enterFromTitle`, `p.shopPending` (perks, loadout, offers, contracts), `_resumeOffers`, `p.levelUpDue`, the `shopQuit`, `levelUpQuit` and `btnBoonQuit` buttons, `.savedNote` | `tests/quit_title.test.js` (11); phone size screenshots; not played by a person |
| Retry: a fee, what was bought is kept, the next maze holds the leftovers | `RETRY_FEE`, `retryMode`, `retryFee`, `retryDue`, `retryKitSnap`, `retryOnDeath`, `retryDeal`, `retryWhere`, `_runKit`, `_resuming`, `p.retry`, `_kit` on carried weapons, `shopSkipNow`, `kit` in the run save | `tests/retry.test.js` (16); phone size screenshots; not played by a person |
| Richer mazes at higher tiers | `GOLD_TIER_STEP`, `VAULT_PRIZE_STEP`, `ITEM_BETTER`, `lootTier`, `goldTierMult`, `itemPool`, `vaultGoldChance`, `goldAmount` | `tests/tier_gold.test.js` (5); measured over 150 mazes a tier; not played by a person |
| Minotaur tricks: upgrades (step 4 of 5) | `trickLv`, `TRICK_MAX_LV`, `TRICK_COST`, `TRICK_UP`, `hunterTrickLv`, `hunterTrickOffer`, boon ids `up_stalk`, `up_roar`, `up_rubble`, `up_decoy`, `vsBuy` | ✅ tests/mino_upgrades.test.js; not yet played by a person |
| Minotaur tricks: decoy (step 3 of 5) | `MINO_TRICKS.decoy`, `DECOY`, `decoyLive`, `decoySend`, `decoyNext`, `decoyTick`, `decoyDraw`, `decoyAlpha`, `decoyFools`, `E._drawA` | ✅ tests/mino_decoy.test.js; seen in a browser, not yet played by a person |
| Minotaur tricks: rubble (step 2 of 5) | `MINO_TRICKS.rubble`, `RUBBLE`, `rubbleCells`, `rubbleWhyNot`, `rubbleFall`, `rubbleChanged`, `rubbleClear`, `rubbleAt`, `rubbleDraw`, `grid._rubble`, `_digHand` | ✅ tests/mino_rubble.test.js; seen in a browser, not yet played by a person |
| Hunter Mode retry after an escape | `hunterRetry`, `btnHuntRetry` | ✅ tests/hunter_retry.test.js; not yet played by a person |
| Ironman | 10,000 | ✅ tested (ironman_test.js); quit no longer leaves a resumable save |
| Endless Siege | 15,000 | ✅ SHIPPED 2026-07-02, tested (endless_test.js), no exit, waves, quickens, drops, camping penalty |

#### Presentation (untestable headlessly: verify in browser)

Fog of war + bonuses · proximity rumble + glitch (chromatic/scanline/grain) · hit flash ·
camera lerp + clamp · tier wall palettes · sprite system with drawn fallbacks (4×4 sheets)
· weapon-specific player sheets · Hunter's Eye compass · Sixth Sense mine glow ·
achievement popup queue (logic ✅) · WebAudio: music crossfade, proximity loop, step
round-robin, map-wide smash falloff, ✅ B11 fixed (file renamed; every referenced asset now ships).

✅ 2026-07-02: dead presentation removed, aim mode/cursor/aim line deleted (A1, click-to-fire kept), sprite comments corrected (A4), duplicate profile-card CSS deleted (D9).

✅ 2026-12-13: opening video (chapter OPENING_VIDEO): plays after the first splash tap, skippable, setting ALWAYS / FIRST TIME ONLY / OFF, not fetched until it plays; checked in the real PC app, not on a phone.

✅ 2026-12-14: Listening Horn and Magic Mirror (chapter STEALTH_DESIGN, chapter MAGIC_MIRROR_DESIGN): far Minotaur steps with the Horn, edge dots and their setting; the Mirror's lineup matches what the run places (tiers I to V, Twin, Hound), is rolled once, stored on the profile and used once. Not checked by ear or on a phone.

✅ 2026-12-14: Minotaur voices (chapter MINOTAUR_VOICES_DESIGN): snort, growl, notice growl and roar through one door (`minoVoiceFire`); range rule (16 tiles, Horn tail, global roar) and the notice and roar timings are tested. Recordings and levels not checked by ear.

✅ 2026-12-14: CREDITS screen (main menu and SETTINGS, INFO) and real Minotaur voice recordings (chapter CREDITS_ATTRIBUTIONS): every credit shows author, link, licence and changes; every voice file exists. Not listened to; the older sounds, music, art and fonts are not credited yet (listed in the credits doc to check before the stores).

✅ 2026-12-24: achievements in ladders and sets (chapter ACHIEVEMENTS_REWORK_DESIGN, slice A1): every old id kept or retired, old saves caught up in one banner, counts saved as made. Not checked on a phone.

✅ 2026-12-24: achievements, the new counting and the feats of skill (slice A2): each counter moves on its deed and not on a bot's, not in versus, Hunter Mode or practice; the flags survive a suspended run. Not played on a phone; UNSEEN on Tier I not judged.

✅ 2026-12-24: level ups every 2 escapes, the doubled upgrades and Quartermaster, old saves converted once, the KEPT box, swipe-proof stash buttons (chapter LEVEL_UP_DESIGN). Not played on a phone.

✅ 2026-12-24: achievements slice A3 (Hunter Mode, versus, Daily) and the banner on top of the overlay. Not played on a phone.

✅ 2026-12-24: versus achievements count people only; the Play import file (132 achievements, 985 points). Not tried in the console.
✅ 2026-12-29: a 133rd, WELL TAUGHT, for the three tutorials; the Play import file made again (133 achievements, 990 points).

✅ 2026-12-24: Play achievements slice P2 (`PlayAch`, the plugin, `scripts/android-play.js`, `scripts/play-ids.js`). Not built with Gradle, not run on a phone, not tried against Play.

### DIFFICULTY

*HORNFALL: difficulty*

Status: EASY and NORMAL built 13 Dec 2026 on branch `xray`. HARD is an idea only.

#### What it is and why
The pause menu used to have a SIGHT switch between the new sight (walls block it) and the old round light. Alex asked for that switch to go and become a choice made when a game begins.

#### As built
- **NORMAL** (recommended, shown first): walls block sight. The game as designed.
- **EASY**: the old round light. Walls hide nothing inside it.
- Asked once, the first time the title's start button is pressed on a profile that has not chosen, before the headphones card and the tutorial offer. NEW GAME clears it and asks again.
- Kept on the profile as `difficulty` (`easy` or `normal`). `losOn()` reads it.
- **Ironman and the Daily are always NORMAL**, whatever the profile says, so their boards are fair.
- A game that began before this existed is not asked: it gets EASY if that machine had the old round light switched on, else NORMAL.
- SETTINGS, GAME tab shows a line: DIFFICULTY: NORMAL, CHOSEN AT NEW GAME. It is not a button.
- The leaderboard marks a score made on EASY with the word EASY.
- On EASY the shop does not sell X-RAY and no SEEING STONE is laid (walls hide nothing, so both would do nothing).

#### Rules to remember
- Ask `losOn()` whether walls block sight. Never read the old `labyrinth_sight` key: it is read once, in `difficultyChosen`, to place an old game.
- A test that wants the round light sets `_losOn=false`; `_losOn=null` goes back to the profile's choice.
- A new mode with its own leaderboard should force NORMAL in `losOn()` the way Ironman and the Daily do.

#### Decisions
- The switch is removed from the menus (Alex, 13 Dec 2026).
- Default NORMAL, EASY is the old sight (Alex).
- EASY keeps full gold, score and achievements. Only the leaderboard is marked.

#### Not built or open: HARD
Three candidates, in the order I would pick them.
1. **Tunnel sight.** He sees only the way he faces: a cone ahead of about 120 degrees, plus one tile all round. What is behind him is dark until he turns. It makes sound matter more, which is the direction asked for, and nothing else in the game does this. Cheap to build on the ray caster.
2. **No memory.** Seen tunnels do not stay as a grey plan. This is Ironman's rule, so it would make HARD feel like Ironman with saves.
3. **A shorter light.** Bright for 3 tiles and black at 6 instead of 4 and 8. Simple, but it is FADING LIGHT again.

Also open: whether HARD should pay more gold or score, and whether EASY should pay less.

### GOLD

*Gold*

Gold is the shop currency. It is kept small on purpose so every purchase is a choice.

- **Piles on the floor and in the vault:** `goldAmount(vault)` picks one of 20 fixed amounts, 5 to 150 (it was 10 to 500). Most piles are small; vault piles skew richer. A map holds about 6 or 7 piles, so about 210 gold a map on average (it was about 700).
- **Winning a map pays points (score), not gold.** The only gold tied to winning is the Merchant Contract payouts: flat contracts pay Bomb Disposal 60, Tomb Raider 80, Loud 50 (were 120, 150, 100). Multiplier contracts scale the gold earned that run, so they shrank with the piles.
- **Richer at higher tiers (18 Dec 2026).** Piles pay 25 percent more a tier (`GOLD_TIER_STEP`, `goldTierMult()`: x1, 1.25, 1.5, 1.75, 2), rounded to 5, in the open maze, the vault and trap rooms. Measured over 150 mazes a tier: about 208, 273, 331, 391 and 490 gold a map (a higher tier also places a little more). The open maze's weapons lean to the better ones (`itemPool()`: the plain list plus one more bow, crossbow and dynamite for each tier above I, so a knife falls from 1 in 8 to 1 in 20 at Tier V) and the vault holds a rare prize more often (`vaultGoldChance()`: gold 75 percent of the time at Tier I, 55 at Tier V). Tier I is exactly as before. Not in the Daily, Hunter, versus or the tutorial (`lootTier()` is 1 there). It was asked for with the retry fee (chapter RETRY_DESIGN), which is 50 a tier: the fee stays about a quarter to a half of a map. Test: `tests/tier_gold.test.js`.
- **Escape pay (built 18 Dec 2026, branch escape-pay, `tests/escape_pay.test.js`; not yet played by a person).** Found when Alex ran past everything to the exit and got 0 gold: winning paid points only, and the Sprinter contract multiplies "gold earned this run" (`_runGoldEarned`), so a runner who picked up nothing was paid 1.4 times nothing. Now a win pays an escape fee, and the piles on the map shrink to make room, so the total for a full clear stays about where it was and speed and skipping loot are real choices. Alex agreed the split on 18 Dec 2026.
  - **Fee:** `ESCAPE_FEE` 70 gold at Tier I, scaled by `goldTierMult()` and rounded to 5 (`escapeFee()`): 70, 90, 105, 125, 140. It is asked for before the win steps the tier up, so it is for the tier just played. Paid in the win handler (`showOverlay`), before the contracts, and set into `_runGoldEarned`, so the Sprinter, Pacifist and Darkness multipliers scale it: a Tier I run past everything with Sprinter pays 70 + 28.
  - **Piles:** `PILE_SHARE` 0.7 in `goldAmount` (rounded to 5, never under 5), so the biggest pile is 105. Measured average a map: 140, 184, 202, 261, 339 at Tier I to V (was 208, 273, 331, 391, 490), plus the fee: 210, 274, 307, 386, 479. A run that skips everything is paid the fee: 70 to 140. Trap room prizes use the same piles.
  - **Where:** `escapePayOn()` is false in the Daily, Hunter, versus, the tutorial, Endless and Ironman: no fee, and full piles there.
  - **Win screen:** an ESCAPE line (`🚪 ESCAPE +70💰`) above the contracts. The how-to card for GOLD says gold is paid as an escape fee.
  - The retry fee (50 a tier) is unchanged: it stays under a third of the fee plus a map.
- **Not changed:** shop prices, sell values, the Gold Magnet perk, points for escaping (`SCORE_WIN`; the Hunter unlock ladder and leaderboard run on points).
- Tests: `tests/escape_pay.test.js` (fee, piles, modes, Sprinter), `tests/core_unit.test.js` (the amount steps, in the Daily), `tests/contracts_test.js` (payouts now include the fee), `tests/tier_gold.test.js`.

### LEVEL_UP_DESIGN

*Level up more often, in smaller steps; bring more from the stash; a KEPT box (design and build, 24 Dec 2026)*

#### What it is and why
Alex, 24 Dec 2026: "Level up more often. Like sooner than it is now. We have a lot of level up abilities... Maybe make some of them less effective but you have more you can take." And: "Ability to equip more weapons from stash (perhaps a level up ability)", and "a saved stash box where items we specifically save can be put aside so we dont accidentally sell them."

Before this, a level up came every 3 escapes, there were 24 stacks over 8 upgrades (all taken at 72 escapes), and 2 weapons came from the stash into a run.

This is done before the achievements go to Google Play, because eight of them are "max out this upgrade" and a published achievement's number cannot be changed.

#### The pace
A level up every **2** escapes (Alex). The first is after the second escape.

#### The upgrades
Most have twice the stacks, each worth three quarters of today's, so one pick is a smaller step and a maxed one is half as strong again. Alex: a stronger maxed player is fine, "considering minotaurs get ridiculous eventually".

| Upgrade | Today | New | Maxed today | Maxed new |
| --- | --- | --- | --- | --- |
| Swiftness | 3 of +8% speed | 6 of +5% | +24% | +30% (held back: speed decides whether a Minotaur can catch him) |
| Clarity | 3 of half a tile | 6 of 3/8 of a tile | 1.5 tiles | 2.25 tiles |
| Vitality | 4 of half a hit point | the same | +2 | +2 (doubling it would be +4 hit points) |
| Breaker | 3 of +10% stun time | 6 of +7.5% | +30% | +45% |
| Precision | 2 of +15% range | 4 of +11% | +30% | +44% |
| Nimble Fingers | 3 of 15% quicker | 6 of 11% | 45% quicker | 66% quicker (the floor of 70% stays) |
| Gold Magnet | 3 of +10% gold | 6 of +7.5% | +30% | +45% |
| Endurance | 3 of 1 second | 6 of 0.75 s | 3 s | 4.5 s |
| **Quartermaster** (new) | | 2 of 1 more weapon from the stash | 2 weapons | 4 weapons |

46 stacks in all: everything is taken at 92 escapes (today 72).

- **Quartermaster** (id `quartermaster`; the name is a placeholder and Alex's to rename). The stash screen says BRING UP TO 2, 3 or 4. The hotbar holds 5, so four brought and one found still fit. Not in the Daily, like every upgrade.
- The level up screen shows each upgrade's step in its new size ("+5% move speed").

#### A save from before
The game is not out, so only test saves are touched. On the first start after the build, the stacks of the seven doubled upgrades are doubled once (a profile is marked so it is never done twice). A tester who had Swiftness maxed still has it maxed. Vitality is left as it is.

#### The achievements
- The eight "max out" achievements keep their ids; the number each needs is read from the upgrade itself, so the two can never disagree.
- One new one for Quartermaster (113 in all). WELL ROUNDED becomes one of each of the 9; ASCENDED is all 9 maxed.
- One already unlocked stays unlocked.

#### The KEPT box
- Each stash item gets a small **KEEP** button beside SELL. A kept item moves to a KEPT row above the others and has no SELL button, so it cannot be sold by a slip of the thumb. **UNKEEP** puts it back.
- A kept item is still tapped to bring it into a run, and still counts toward the 10 the stash holds (`STASH_MAX`). When more is carried out than fits, the kept go in first, then the most valuable, and the screen says how many were left behind.
- Saved on the item (`k:1`), so it stays kept after a restart and in a backup.

#### Slices
- **L1 (Sonnet):** the pace, the new numbers, Quartermaster, the old save doubled, the achievements.
- **L2 (Sonnet):** the KEPT box.

#### Tests
A level up is offered after escapes 2, 4, 6 and not 1, 3; each upgrade's maxed effect is the number in the table; an old profile is doubled once and not twice; Quartermaster lets 3 and 4 be picked and no more, and a retry brings them back; the achievements read the new numbers; a kept item has no SELL, survives a restart, and can be brought.

#### Rules to remember
- An upgrade's id is never renamed: saves and achievements use it.
- A new upgrade gets its "max out" achievement in the same build.

#### Decisions
Alex, 24 Dec 2026: 1. every 2 escapes. 2. a stronger maxed player is fine, Swiftness held to 30%. 3. the stash upgrade at 1 more weapon a stack, 2 stacks, is fine.

#### As built (24 Dec 2026, slices L1 and L2 on one branch, as both change the stash screen)
- `PERM_PERKS` holds the new numbers and Quartermaster; `LEVEL_EVERY=2` and `levelUpAt`; `stashBring()` is 2 plus Quartermaster (2 in the Daily).
- An old profile has no `perkV`: `perkUpgradeProfile` doubles the seven once at load (and for the old single save when it is imported). A restored backup is converted the same way.
- The "max out" achievements take their number from the upgrade. Quartermaster's is PACK MULE (a placeholder name, Alex's to rename). WELL ROUNDED is 9 of 9.
- HOW TO PLAY has the new numbers and now lists all nine upgrades (Gold Magnet and Endurance were missing).
- KEPT: `k:1` on the stash entry, `_kept` on the weapon while it is carried (in the suspended run as `kp`), so it goes back kept after an escape or a death. On an escape with a full stash, kept items are banked first.
- The stash buttons ignore a swipe: before, a scroll that started on SELL could sell the item.
- A kept weapon that is used up in the maze (a knife swung, a bow's last shot) is gone, like any other. KEEP guards against selling, not against using.
- Tests: `tests/level_up.test.js`. Checked in a real browser at phone size; not played on a phone.

#### Not built or open
- A bigger hotbar (Alex: "would be nice too eventually"): the five slots are tied to the keys 1 to 5, the pad's shoulder buttons and the phone layout, so it is its own design.
- Whether the Minotaurs need to be looked at again once players are maxed at the new strength is for play to tell.


### STASH_ORDER_DESIGN

*Which weapons come out with you, and in what order (design and build, 29 Dec 2026: branch `stash-order`, `tests/stash_order.test.js`. Alex said go without answering the three questions, so the recommended answers were taken: buttons, red on the bar too, 10 stays).*

#### What it is and why

Alex, 29 Dec 2026: "I would also like a way for players in game to sort their stash in a map and in merchant if they want. A way for them to know which item is in the first 10 slots and which ones will be left behind perhaps. Maybe red border for ones left behind?"

The stash holds 10 (`STASH_MAX`). Since 29 Dec the kept weapons go in first, then the most valuable, and the win screen says how many were left. But the player still cannot see, while he is in the maze, which of the weapons he carries will fit, and cannot say "this one, not that one". A knife he loves is left for a bow he does not want.

#### In the maze: the backpack

The backpack screen already shows everything he carries (the bar and the pack). It gains:

- **One line at the top:** STASH 7 OF 10. ROOM FOR 3 OF YOUR 5.
- **A number on every weapon he carries:** its place in the line for the stash (1 is first in). It is on the bar's tiles as well as the pack's.
- **A red border and the words LEFT BEHIND** on each one that will not fit, if he walked out now. The ones that fit keep their gold border.
- **Two buttons when a weapon is chosen:** FIRST IN (to the front of the line) and LAST IN (to the back). So the order is his, a tap at a time, with no dragging on a phone.
- **A third button, BEST FIRST,** puts the line back to the rule: kept, then by what the Merchant pays.

Until he touches it the line is BEST FIRST, as today. Once he has moved one, a weapon picked up later joins at the back of the line and a toast says so if it will be left behind (STASH FULL: THE BOW WILL BE LEFT BEHIND. OPEN YOUR PACK TO CHOOSE).

A weapon bought for this run or brought from the stash and marked KEPT still goes in ahead of the rest; among the kept he can order as well.

#### At the Merchant

The stash there never holds more than 10, so nothing is left behind. It gains:

- **A slot number on each tile,** 1 to 10, and the count in the heading: YOUR STASH 7 OF 10.
- **A SORT button** that steps through three orders: BY VALUE, BY KIND, OLDEST FIRST. The order is kept on the profile. The picks to bring stay on the weapons they were on.
- **A red count when it is full:** YOUR STASH 10 OF 10. FULL: WHAT YOU CARRY OUT NEXT WILL BE LEFT BEHIND UNLESS YOU SELL. It is the only warning he gets before the run.

#### Rules

- The order a player sets lives on the weapon for the run (`w._rank`), and is in the run save. It does not change what the weapon does.
- The win screen and the retry screen keep their line (STASH FULL (10): N LEFT BEHIND).
- The Daily, Ironman and versus have no stash: nothing is shown there.
- An id that saves use is not renamed; `stash` entries keep their shape.

#### As built (29 Dec 2026)

Code: `stashBankOrder`, `stashOrderMine`, `stashLine`, `stashMove`, `stashOrderReset`, `stashPickupNote`, `stashOn`, `renderStashLine`, `stashSort` in `labyrinth.html`.

**In the pack.** Under the bar's row there is a list, WHAT REACHES THE STASH: a heading (STASH 8 OF 10. ROOM FOR 2 OF YOUR 7), then every weapon he carries in the order it goes in, each with its number, LEFT BEHIND in red on those that will not fit, and ▲ ▼ to move it one place. The tiles above (pack and bar) carry the same number and the same red. BEST FIRST appears once he has moved one, and puts the rule back.

Where it differs from the design:

- **▲ and ▼ on every row of a list, not FIRST IN and LAST IN on a chosen tile.** A tap on a tile already means "put this on the bar", and a weapon on the bar cannot be chosen at all, so the order has its own list where every weapon has its own two buttons.
- **The Merchant sorts two ways, not three:** SORT BY VALUE and SORT BY KIND. OLDEST FIRST was dropped: once the stash has been sorted the first order is gone, and keeping it would mean a new field on every stash entry.
- **SORT changes the stash itself** (it stays sorted, and is saved); it is not a view. The picks to bring are moved with their weapons.

**Rules to remember**

- `w._rank` is the place a weapon holds once the player has made the line his own (any weapon with a rank means "his order"). It is in the run save (`rk`). A weapon with no rank goes after those that have one, in the order picked up.
- The kept go in ahead of the rest in both orders; `stashMove` refuses a swap across that line and says why.
- `stashOn()` says whether this kind of run has a stash to walk out to (not the Daily, Ironman, the Siege, Hunter, versus or a lesson). Where it is false nothing of this is drawn.
- The bar on the map is red (`.wslot.leftB`) on a weapon that will be left behind, and a pickup that pushes one out of the line says which (`stashPickupNote`).
- In lesson 2 SORT is hidden and `stashSort` asks `tut2Allows`, as every button on the Merchant must.
- A slot number at the Merchant is the entry's place in `profile.stash`, so the KEPT row shows the numbers of the entries it holds.

**Not built:** a bigger stash (question 3: 10 was kept). Not tried on a phone or with a controller.

#### Questions for Alex (not answered: the recommended answers were built)

1. FIRST IN and LAST IN on a chosen weapon, or drag to reorder? Built: ▲ and ▼ per row (see above).
2. Should a weapon that will be left behind show it on the map too? Built: yes, red on its bar slot.
3. Is 10 still the right size? Left at 10 (`STASH_MAX`).

### AIMING

*Aiming*

How a ranged weapon (bow, crossbow, stun bow, stun crossbow, Slayer) is aimed, and the aim line.
Test: `tests/aiming.test.js`.

#### Where a shot goes
- **Tap 🔥, or F / Space:** the way he is drawn facing, in 8 directions (`aimAngle8`). The drawing
  facing `P.dir8` is used only while it agrees with the 4-way `P.dir`; if it is stale, `P.dir` wins.
- **Hold 🔥 and drag, then let go:** any angle, from where the thumb started to where it is
  (`fireTouchStart`, `fireTouchMove`, `fireTouchEnd`, state in `AIM`). Inside the dead zone
  (`aimDeadPx`, 14 px times the UI size) it is a plain tap. Dragging out and back to the start
  and letting go holds the shot ("SHOT HELD"). A cancelled touch never fires.
- **Tap or click the playfield:** a shot at that point. Holding first shows the line toward the finger.
  This goes through `playerFire(angle)` now, so reloads and shot counts apply (before, it skipped them
  and threw the weapon away after one shot).
- With a ranged weapon the fire button acts on **release**. Melee and placed weapons still act on touch.
- Melee, mines and dynamite are unchanged (dynamite still blasts along the 4-way `P.dir`).

#### The aim line
`drawAimLine()` (called before the player is drawn, under the fog) draws a dotted line along
`aimAngle()`. `aimTrace(angle, def)` flies the shot without firing it, with the same step
(`T*0.32`) and the same tests as a real projectile (`projBlocked`, `projEnemyAt`), so what the
line says is what the arrow does.
- It ends in a dot at the first wall, or an open ring at the weapon's range.
- It turns **red**, with a ring on the Minotaur, when the shot would hit one he can **see**
  (`aimSeesEnemy`). One he cannot see is passed over, so the line never tells what the dark holds.
- It is dimmer while the weapon reloads. Not drawn in Hunter Mode.
- Pause menu: `AIM LINE: ON / OFF` (`#pbAim`, stored in `labyrinth_aim_line`).

#### Aim help (built 20 Dec 2026)
Alex, on his phone: "bows are hard, especially playing as scout. Hitting a player is almost impossible." Tests: `tests/aim_help.test.js` (8).
- **Setting AIM HELP: OFF / LOW / HIGH** (SETTINGS, GAME tab, `#setAimHelp`, `SETTINGS.aimHelp`, `aimHelp()`). With nothing saved it is LOW on a touch screen and OFF with a mouse and keys.
- **A plain press of FIRE turns to a target** (`AIM_HELP.CONE`): the nearest one he can see, in range, that the shot really reaches, within 100 degrees either side of the way he faces on LOW, all round on HIGH. With none, it shoots the way he faces, as before.
- **A dragged or pointed shot gets a small pull** (`AIM_HELP.PULL`): 8 degrees on LOW, 16 on HIGH, measured from the edge of the target. A wide miss is still his own miss.
- **His own bow:** `aimAssist(base, pointed, def)`, used by `playerFire` and by `drawAimLine`, so the line still shows exactly what the button will do. A shot that already hits is left alone. Only a Minotaur that `aimSeesEnemy` allows, and only if `aimTrace` at the new angle hits it.
- **The Minotaur he steers (the Scout):** `minoAim(E, given)`. With help OFF a plain press keeps the old 40 degree cone. **New for everyone: he can drag from the fire button, or tap or click the playfield, to send the bolt at any angle** (`fireAims()`, `minoAimGiven()`, `playerFire(angle)` hands the angle to `minoSwing`), and he turns to face where the bolt goes (`faceAngle`).
- **A real fault fixed, at every setting:** the bolt left from the middle of his body, which is a corner point of the grid, so the corner of a wall often blocked the line to an adventurer in plain view. It may now leave from the middle of any of his four squares that has a clear line (`minoAimFrom`).
- **A swing:** with help on, a person's Minotaur strikes inside the wider cone and turns to the one it strikes (`minoStrike`). One the game steers keeps the 60 degree arc.
- **Never tells what he cannot see:** targets come only from `aimSeesEnemy` (his bow) and `minoAimTargets` (in versus, an adventurer the Minotaur notices).
- **Not built:** the charge is not helped; the setting is not shown in a roster and has no lobby switch (those wait for online play). Not yet tried on a phone.

#### Rules that changed, and those that did not
- A player's shot can now fly at any angle, so it may not slip diagonally between two walls that
  touch at a corner (`projBlocked`). One open side lets it pass.
- Range, stun time, reloads, shot counts and damage are as they were. The Minotaur's own shots
  are untouched (no corner rule for them). The Daily Gauntlet uses the same aiming for everyone.

#### Rules to remember
- Anything that fires a player's ranged weapon calls `playerFire(angle)`, never `fireProjectileAngle` directly.
- A change to how a projectile flies or hits goes in `projBlocked` / `projEnemyAt`, so the line stays true.

### LINE_OF_SIGHT

*Line of sight*

Status: **built** on 10 Dec 2026 (branch `line-of-sight`), from the decisions below. "Hardcore" is Ironman.

#### What it is

Walls block sight. You see well close by, the light fades steadily to black, and a wall hides everything behind it. Looking around a corner, the light spills round it with a soft edge. It should feel scary: you hear the Minotaur long before you see it.

Today the light is a flat circle (clear to 5 tiles, black at 8, `drawFog`, `FOG_INNER_TILES` and `FOG_OUTER_TILES`) and you see through walls inside it.

#### Decisions

| Question | Decision |
|---|---|
| Clear and fade | Bright out to **4 tiles**, then steadily and noticeably darker, black at **8 tiles**. (Was 5 and 8.) |
| Torch, Lantern, Clarity | Still add to both numbers, as they do now (`fogBonus`). |
| Zoom | Unchanged: the view stays tied to the 8 tile radius (`VIEW_TILES` 16). |
| Walls | A wall blocks sight entirely, but smoothly: the visible area spills round corners with a soft edge, no hard polygon edges. |
| Minotaurs | **Always hidden behind walls.** Sound and the danger warnings are how you know where they are. Same for every kind. |
| Items, traps, mines | Hidden when not in sight (same rule as Minotaurs). |
| Memory | Places you have seen stay as a **faint dark grey** pattern: you see the layout (walls and floor), never what is inside (no items, mines, Minotaurs). Fully black where you have not been. |
| Hardcore (Ironman) | No memory at all: what you cannot see now is black. |
| Tutorial | Update its fog text and re-check the lessons that rely on seeing the Minotaur (room 6). |

#### As built

All in `labyrinth.html`, block "LINE OF SIGHT" above `drawFog`.

- **Rays.** `losUpdate()` runs at the top of `drawAll()`. It casts 720 rays from where he stands (`losCast`, a walk over the tile grid) and 360 from each of four points 0.2 tiles around him. Five lit shapes at one fifth strength each give a shadow a soft edge that widens with distance. A point that would be inside a wall falls back to his centre.
- **Lit shape.** Each cast is the sight polygon plus every wall tile a ray stopped on (so the wall in front of him is lit, whole). It is drawn at 6 pixels per tile on a small canvas, multiplied by the distance fade (full to 4 tiles, then 0.74, 0.48, 0.22, 0 at 8), and scaled up onto the fog canvas, which is what makes the edges smooth. Light bonuses (`fogBonus`) add to both radii as before, and the zoom is unchanged.
- **Hidden things.** The fog canvas is opaque wherever he cannot see, so items, mines and projectiles need no code of their own. A Minotaur's sprite is taller than its tile, so `drawAll` asks `losSeesBody(E.rx,E.ry,0.85 tiles)` and skips one with no floor in sight (its horns would show over a lit wall otherwise).
- **Memory.** `_seen` (one byte a tile: 0 never, 1 floor, 2 wall, as it was when he saw it) is filled by the centre rays, painted on the fog as a dark grey plan (`LOS_MEM_FLOOR`, `LOS_MEM_WALL`, a dim amber square for a seen exit), reset by `initGame` and saved with the run (`seen` in the run save). A wall broken out of sight stays a wall in the plan until he sees it again. `losMemoryOn()` is false in Ironman.
- **Old light.** It is now the EASY difficulty, chosen when a game begins (chapter `DIFFICULTY`). The SIGHT switch and `toggleSight` are gone. The old round light is untouched code (clear to 5, black at 8, nothing hidden).
- **Unchanged on purpose.** Sixth Sense still shows enemy mines through the dark, Hunter's Eye still points, the danger warnings and sound are by walking distance. In Hunter Mode the sight is cast from the Minotaur he controls.
- **Cost** on a phone sized Chromium: about 0.13 ms for the rays and 0.3 ms for the fog per frame.
- **Tests.** `tests/line_of_sight.test.js` (7).

#### Tuning knobs

`LOS_INNER_TILES` (4), `FOG_OUTER_TILES` (8, also the zoom), the fade stops in `_losRenderMask`, `LOS_SOFT_OFFSET` (shadow softness), `LOS_MASK_PX` (edge blur: lower is softer), the two memory greys.

#### Not built

- Daily and Endless use the new sight like everything else. **Hunter Mode has no fog at all**: the Minotaur is the hunter, so `drawFog` paints nothing and `losSees`/`losSeesBody` answer true while `hunterMode` is on (test `tests/hunter_no_fog.test.js`).
- A Minotaur half round a corner is drawn whole; the fog hides the part over dark floor.
- The fade and the greys have only been judged in a desktop browser at phone size.

### UI_SCALE

*UI size on phones*

Pause menu, **UI SIZE**: Normal, Large (the default on a touch device), Extra Large. Kept per device (`labyrinth_ui_size` in localStorage). A PC is never changed.

#### What scales

- **Text, chips, menus** by the chosen size (`--uiz`: 1, 1.25, 1.4): toasts, the tutorial bar, pause, merchant, achievements, profiles, leaderboard, level up, end screens. The status bar and the chips over the map stop at 1.25 so they do not eat the map.
- **Thumb controls** (`--ui`): joystick, fire, interact, hotbar slots. `uiFit(want, W, free)` picks the biggest size that fits in the height left once the title, status bar and map are on screen. It tries two arrangements (hotbar across the full width above the controls, or beside the fire column as before) and steps down by 0.05 until one fits.
- **The map, the fog and the art never scale.** The title, status bar and map sit at the top of the screen and the controls take the space under the map (see the phone layout below).

#### Phone layout: nothing on the map (14 Dec 2026)

Every touch device gets `html.ph` (Normal size too). The rule: the map box holds the map and nothing else.

- **Top of the screen:** the title row (the menu button sits in it), the status bar, then a fixed row for the chips (`#rmRow`, two lines on a phone, one on a PC). The page is anchored to the top, no longer centred. A chip that does not fit becomes one "+N" chip (`fitRunMods`). The status bar and chips grow at most 1.1 times on a phone (1 under 380 px wide), so the block above the map stays short.
- **Under the map:** `#msgStrip` (fixed, top is `--mapB`, the bottom of the map). The tutorial bar, the stun bar, the dig, hide and defuse boxes and the toast are moved into it by `phoneHome`. A toast only takes room while it shows (`_toastOn`).
- **Bottom:** hotbar, joystick, fire and interact, as before. `calcTile` leaves room for them (`PH_CTL` 184 px, the smallest they ever need) and for the strip (`PH_STRIP` 56 px), measuring the real height above the map (`phoneChrome`). On a short phone the map gets smaller (down to 10 px tiles) before anything is allowed to cover it. `uiFit` then gives the controls whatever is left.
- **Buff chips (18 Dec 2026).** The haste and shadow chips (`#powerupBar`) used to sit in the gap between the joystick and the fire column, which is where the run button is, so they covered it. On a phone `phoneHome` now moves them into `#msgStrip` too, as small icon-over-timer chips. The strip became a wrapping row (`flex-direction:row;flex-wrap:wrap`) so the chips sit beside a hold box instead of under it, and the bar is `display:none` while empty. A PC keeps its bar above the hotbar.
- **Bars leave when the job ends (18 Dec 2026).** The last buff to run out used to stay up: the bar was only redrawn while another buff was still active. Now `update` redraws once more when the last one goes (`_puShown`), and `syncHudBars()` (every frame, from `update` and `loop`) is the net under every timed bar: the buff bar shows only the buffs there are and only in play; the defuse, camouflage and dig boxes show only while `defusing`, `hidingMine`, `digging` or `doorOpening` is true; the stun bar is gone when the run is over. Whatever ended the job (death, win, quit, a new run), the next frame clears it. Test: `tests/buff_bars.test.js`.
- **Sideways (built 18 Dec 2026, branch landscape-fix, `tests/landscape_layout.test.js`; seen in a browser at 915x412, 800x360, 640x360 and 1280x800, not yet on a real phone or tablet).** Found when Alex turned a phone sideways and the map shrank to 10 px tiles with the bars and hotbar on top of it: the upright layout reserves the title, the chips, the strip and the thumb controls in a height that sideways is only 360 to 412 px. `isLandscape()` (a touch screen wider than 1.15 times its height) sets `html.ls`.
  - **Map:** `phoneRoomFor(W,H,chrome,land)` (pure). Sideways the box is `W - 2*PH_SIDE` (200) wide and `H - chrome - 4 - PH_HOT` (60) tall, and `phoneView` fills it as upright does (always 16 wide, at least 12 down). A 915x412 phone gets 25 px tiles (400x300 map, was 160x120), an 800x360 gets 20, a 640x360 gets 15, a 1280x800 tablet gets 55 (880x660).
  - **Bars:** the title is hidden; the status bar is one slim row (11 px text, room kept for the menu button); the chip row is one line.
  - **Thumbs:** unchanged, in the side columns beside the map (joystick left; run, fire and interact right). The hotbar sits under the map between the two thumbs (`left:150px; right:210px`).
  - **Messages:** the strip (tutorial, hold boxes, toasts, buff chips) is a column in the left side, above the joystick, as wide as the side (`--sideW`).
  - **UI SIZE** is for upright: sideways the controls keep their normal size.
  - **Panels:** on any screen under 520 px tall the end of run panel scrolls instead of running off the top and bottom.
- A `ResizeObserver` on the status bar and the font loading re-run `resizeCanvas`, so a status bar that wraps to a third line moves the map, not the controls onto it.
- The tutorial bar, when it shows, can be taller than the strip and may cover the hotbar for its few seconds. Never the map.
- Not changed: a PC (`pointer:fine`) still has its hotbar and toasts over the bottom of the map. Words drawn inside the map by the game itself (EXIT, MINE, a Minotaur's name) are part of the map.
- Tests: `tests/phone_layout.test.js`. A real browser check at 320x568 up to 430x932 found no element over the map box.

#### What Normal is

The text and thumb sizes as the old layout (the `html.uiS` class is off); the phone layout above still applies.

#### Limits

- On a short screen (about 640 px tall) the controls cannot grow: text still does, and the map gets smaller so the controls never cover it.
- The backpack panel keeps its slot size (48 px already); only its small text grows.

#### Code

CSS block "UI SIZE on phones" at the end of the style sheet; `uiSizePref`, `uiFit`, `applyUiScale` (called from `resizeCanvas`), `cycleUiSize`; `JMAX` (joystick travel) follows `--ui`. Tests: `tests/lazy_assets.test.js`.

#### Item names under the hotbar
The name of each item hangs under its hotbar slot (`#weaponHUD .wslot .wlabel`, absolute,
sized from the slot's own font size so it follows every UI size). A long name is drawn a little
smaller (`hotbarNameScale`, floor 55%) and `NOISEMAKER` is shortened to `NOISE` on the bar only
(`HOTBAR_SHORT`); the full name stays in the backpack, the merchant stash and the status bar.
Backpack and merchant slot names shrink a little for the longest names (`--lf`) so they stay inside the slot.
Test: `tests/replay_heads_names.test.js`.

### GAME_PACE

*One speed for the whole world, fixed at 75 percent (14 Dec 2026)*

Alex found the little boxes darting about too fast to read and asked for the speed to come down for everybody at once: the adventurer, every Minotaur, in every mode, so that nobody gains over anybody else.

#### What it does

- **Fixed at 75 percent.** A slider (50 to 100) was tried on a phone first and Alex chose 75, so `SETTINGS.pace` is 0.75 and the slider, `paceSet` and the saved value are gone: a `pace` left in `labyrinth_settings` is ignored. To change the pace, change that one number in `SETTINGS`.
- **The simulation runs on a slowed clock.** `loop` hands `update` the frame time times `SETTINGS.pace` (`sdt`). Everything in `update` that counts frame time therefore slows by the same share together: the adventurer's walk, every Minotaur step, stuns, powerups, the Minotaur's pauses, the quickening, Hunter Mode, Endless, the versus clock and the Minotaurs' head start, trap timers, the walking animation. This is why timers do not get stronger against movement: nothing was left at the old speed.
- **Shots.** A projectile moves a fixed step per frame, so its step is multiplied by the pace. The aim line is a drawing of the path and is unchanged.
- **Waits kept on the real clock.** The Minotaur's swing gap (`MINO_SWING_MS`) and charge recovery (`MINO_CHARGE_CD`) are real time, so both are divided by the pace to stretch with the world.
- **Not scaled.** The run timer shown on screen and kept for the pace ghost and the leaderboard is real time, so a run at a slower pace takes longer on the clock. Scores and ghost times set at different paces are not comparable. Sound, music and screen effects keep real time.

#### Rules to remember

- A new speed or per-frame step in the game must be multiplied by `SETTINGS.pace`, unless it is built from the `dt` that `update` already receives. A new wait kept with `performance.now()` that should stretch with the world divides its length by `SETTINGS.pace`.
- Tests call `update(ms)` directly, so a test that needs a known pace sets `SETTINGS.pace` itself before it measures a per-frame step (`tests/game_pace.test.js` goes through `loop(ts)`).

#### Decisions

- A slider first, so the right number could be felt on a phone. 75 was chosen and the slider removed.
- Ratios between the adventurer and the Minotaurs are not touched: `HUNTER_MIN_MS` (a Hunter is never faster than 92 percent of the adventurer) and the tier table keep their meaning.

#### Not built

- No per-mode pace and no pace for one side only.
- Other short waits kept on the real clock (a Minotaur's lurk at a post, the Hound's howl, how long a noise is remembered) are not stretched; they are well under a second or two.
- Versus balance numbers (the 10 s head start, the 6 minute clock) were set at full pace and stretch with the world, so their ratios hold; the real time they take is a third longer.

### TUTORIAL

*Tutorial*

Lesson 1, THE BASICS: a guided first play on a small hand-built map. Seven steps, ending in a loop with a sealed door,
the Hallway of Blades, a key and one Classic Minotaur at Tier I. It is the first of three lessons (chapter
`TUTORIAL_LESSONS_DESIGN`; lessons 2 and 3 are not built). Code: the `TUTORIAL` block above the trap rooms in
`labyrinth.html`. Tests: `tests/tutorial.test.js` (played with the real movement, pickup, fire, hide and defuse code).

#### How a player gets in

- The first time the start button is pressed on a device, `showTutorialOffer()` shows a card: wear headphones, then
  PLAY THE TUTORIAL, NOT NOW or TURN TUTORIALS OFF. The first two set `labyrinth_tutorial_seen` in localStorage, so the
  card shows once. With tutorials off it is not shown at all.
- The title screen always has a TUTORIALS button (`tutorialBtnHTML()`). It opens the list (`showTutorialMenu()`): the three
  lessons with their length, a tick on each one finished, COMING SOON on one not built, and the OFFERS AND TIPS switch.
- The banner has a SKIP button. It opens a box (`tutorialSkipTap`, `tutorialAsk`) and the world waits: KEEP GOING, SKIP
  THIS LESSON, TURN TUTORIALS OFF. Quit in the pause menu also leaves.

#### The switch

`SETTINGS.tutorials` (`tutorialsOn`, `tutorialsSet`), kept with the settings on the device. OFF means no offer and no tips
(the tips: chapter `TUTORIAL_LESSONS_DESIGN`, "As built: slice T2"). The list on the title still starts a lesson, because then he asked. It is in four places: the OFF button beside a tip, the
SKIP box, the pause box while a lesson runs (`pbTutorials`), and Settings, GAME (`setTutorials`). START THE TUTORIALS OVER
there (`setTips`, `tutorialsStartOver`) turns them on and makes every offer come again; what he has finished stays
finished. What is finished is kept in `labyrinth_tutorials` (`tutDone`, `tutMarkDone`), on the device, and goes into a backup.

#### The steps (`TUT_MAP`, `tutorialTick()`)

| Step | Where | The player must | Then |
|---|---|---|---|
| 1 | Start | walk to the ring, then run to the second (a walk there does not pass: he must have spent breath) | gate 1 opens, a bow appears |
| 2 | Bow | pick up the bow, face the target, shoot it | a miss gives the bow back; a hit opens gate 2 |
| 3 | Pickups | pick up gold, a power-up (Haste), a bow and a club, then change weapon | a weapon used up before he changed comes back; gate 3 opens |
| 4 | Mines | set a mine (it is put in his hand once), hide it, then defuse the practice mine in the one-wide passage | gate 4 opens |
| 5 | The door | go down into the hall (the gate shuts behind) and walk up to the exit: SEALED | the world stops for the door; only then is the key laid and the Minotaur let in |
| 6 | The key | fetch the key, by the blades or the long way round | step 7 |
| 7 | Out | come back to the door | the end card |

**The last part is a loop.** He comes in beside the sealed door. The key is at the far end. The HALLWAY OF BLADES
(`_tutBlades`: the real `blades` room, 2 by 9, four blades, set by hand, slow and the same every time) is the short way to
it. The long way is a wide passage round the outside with two pillars, where the Minotaur starts. Both meet at the key's
room, so whichever way it comes the other is open, and it fits both. A test holds all of that (`the last part is a loop`).

The world stops (`_tutHold`, `tutorialFrozen()`) once each for: the sealed door; LISTEN (its steps are played from its
side, `_tutStepSounds`, and the banner says where it is in words); the blades, the first time he stands at either of their
doors; and the moment it has his scent. He taps CONTINUE, presses Enter, or A on a controller. A dotted line shows its
path (yellow while it wanders, red once it has the scent). A bow and a mine lie by the door, and come back if he has
nothing left.

A banner that does not stop the world is kept to three lines on a phone, so it clears the bar and the buttons. Longer
things are said in a stop or in a toast.

The end card names the four other kinds in one line each (Scout, Bruiser, Tactician, Blind One), ticks the lesson, and
has MORE TUTORIALS.

#### Rules

- **Isolated mode** (`tutorialMode`), like the Endless Siege: `startTutorial()` snapshots score,
  tier, runs and gold, and `_tutRestore()` puts them back. Nothing is written to the profile,
  the run cannot be suspended, achievements do not count, and there is no reward.
- **Nobody dies.** `killPlayer()` hands over to `tutorialCaught(reason)`. In the loop, cut by a blade or caught: back to
  the hall beside the door, the Minotaur back at its place with no scent, **and a key he has is kept**. Before the
  loop the only danger is the practice mine: back to the mine room, the mine back in place.
- The map is carved over a normal `initGame()` world, so the grid keeps its usual size. A new
  mode gate that lists `endlessMode` should list `tutorialMode` too.
- Banner text uses the words for what is in his hands: touch, keys, or a controller (`tutW`).
- The hallway is a real trap room in `trapRooms`, made by hand and taken away when the lesson ends. `trapRoomDone` and
  `trapFirstMeet` already leave the tutorial alone.

#### Not built

- Lessons 2 and 3, the offers and the achievement are built: chapter `TUTORIAL_LESSONS_DESIGN`, "As built: slice T3" and "As built: slice T4".
- The SKIP box and the list have not been tried with a controller.
- Sound captions for players who cannot hear the game.

#### Sight
The tutorial uses the line of sight like a normal run. The room 2 toast now reads "WALLS HIDE WHAT IS BEHIND THEM. LISTEN FOR WHAT YOU CANNOT SEE." (the old line shows with the old round light).

### TUTORIAL_LESSONS_DESIGN

*Three lessons, and tips in real runs*

Design of 28 Dec 2026, agreed with Alex. **All four slices are built**: the list, the switch and lesson 1 (28 Dec 2026, branch `tutorial-t1`, described in chapter `TUTORIAL`), the tips and the VERSUS tab of How To Play (28 Dec, `tutorial-t2`), lesson 2 on the real Merchant (29 Dec, `tutorial-t3`), and lesson 3, the offers and the achievement (29 Dec, `tutorial-t4`). The "As built" sections below say where they differ from this design.

#### What it is and why

The tutorial teaches walking, the bow, mines, the key and one Minotaur. It says nothing of running, gold, the Merchant, level ups, versus or the quick phrases, and How To Play has no word on versus. One long lesson would lose people, so there are three short ones, each offered when it is needed, and one-line tips in real runs.

**Decided by Alex (28 Dec 2026):** three lessons; an achievement for all three and no gold; all of it in the build the testers get; tutorials can be turned off and on both while one is running and in Settings; a simple trap in the first lesson; the sealed door is met before the key, and there are two ways to the key.

#### The menu

The TUTORIAL button on the title opens a list of the three, each with its length and a tick when done. Any can be played again.

| Lesson | Offered by itself | Length |
|---|---|---|
| 1 The basics | the first press of start on a device (the headphones card, as today) | about 5 minutes |
| 2 Between runs | the first visit to the Merchant | about 2 minutes |
| 3 Versus | the first press of VERSUS or PLAY ONLINE | about 4 minutes |

An offer has three answers: PLAY IT, NOT NOW, TURN TUTORIALS OFF. NOT NOW means it is not offered again, the menu still has it. A profile with 5 escapes or more is not offered lesson 2, and one that has finished a versus match is not offered lesson 3.

#### On and off

One switch, TUTORIALS: ON or OFF. Off means no offers and no tips. The TUTORIAL button still works, because then he asked for it.

- **While a lesson runs:** the banner's SKIP opens a small box: KEEP GOING, SKIP THIS LESSON, TURN TUTORIALS OFF. The world stands still while it is open. The pause menu has the same switch.
- **On a tip:** a small OFF button beside the line.
- **Settings, GAME:** TUTORIALS: ON or OFF, and START THE TUTORIALS OVER (all offers and tips again). It takes the place of SHOW THE FIRST RUN TIPS AGAIN, which today only brings back the headphones card.
- Kept with the settings on the device, not in a profile.

#### Lesson 1: the basics

| Step | He learns | He must |
|---|---|---|
| 1 | Walk, then run. The bar under his feet is breath | reach the ring, then run to the second ring |
| 2 | The bow. The aim line. Hold and drag to aim (phone), the mouse or facing (PC) | hit the target. A miss gives the bow back |
| 3 | Gold, a power-up, a second weapon, changing weapon, the backpack | pick all three up and change weapon once |
| 4 | Mines | set one, hide it, defuse the practice mine |
| 5 | **The sealed door** | walk up to it. SEALED with its lock, as in a real run |
| 6 | **The key, two ways** | fetch the key, by the blades or the long way round |
| 7 | The way out | come back to the door and leave |

**The last part is a loop.** He comes in beside the sealed door and the banner says: THIS DOOR IS SEALED. THE KEY IS BEYOND THE MINOTAUR. THE BLADES ARE THE SHORT WAY. THE LONG WAY IS SAFER UNDERFOOT, BUT HE WALKS IT. Both ways meet at the key, so whichever way the Minotaur comes, the other is open. Nobody is ever shut in with him.

- **The short way** is the HALLWAY OF BLADES of the real game (`blades`): 2 wide, a blade on every second tile, the tiles between always safe. A Minotaur may follow, and is slower in it. Slow blades here, set by hand and the same every time.
- **The long way** is a wide passage round the outside with pillars to break his sight. The Minotaur starts halfway along it.
- **Sound:** the world stops once for LISTEN. HE IS TO YOUR RIGHT, with his steps playing from that side, before he can be seen.
- A bow and a mine lie at the door, and come back if he has nothing left.
- **Hurt by a blade or caught:** nothing is lost. Back to the sealed door, the Minotaur back at his place with no scent. **The key is kept** if he had it, or the lesson could go round for ever.
- The dotted line that shows the Minotaur's way stays, and so do the two stops (not noticed, has your scent).
- The end card names the other four kinds as today, and offers lesson 2.

#### Lesson 2: between runs

The real Merchant screen with 300 practice gold and a practice stash of three. The ring moves from thing to thing and only that thing can be pressed.

1. Gold buys help for one run: buy IRON SKIN.
2. A contract pays if you keep its terms: take one, look at what it asks.
3. The stash: SELL one, KEEP one, tick one to bring.
4. LEVEL UP: every 2 wins, for good. Choose one, confirm.
5. ENTER HORNFALL ends the lesson.

**Nothing may reach the profile.** A practice profile stands in for the real one in memory and saving is refused while it does. Closing the game in the middle leaves the real profile as it was.

#### Lesson 3: versus

Played on a small hand-made map with bots who do as the lesson says. No clock runs out and nothing counts: not the record, the rewards, the streak or any achievement.

**As an adventurer**
1. Four a side. Escape for points, free your own, take theirs.
2. A teammate is held in a cell: stand beside him for 3 seconds to free him.
3. **Quick phrases:** open them (the round button; Q; View), send CELL HERE, then OVER HERE. The freed teammate comes to him. (In a real match bots do not answer yet. The banner does not say they do.)
4. The key opens the door for the whole team. Walk out.

**As a Minotaur**

5. He walks as the Classic: catch a runner by reaching him, and use CHARGE once.
6. Send CUT HIM OFF.

**The end card:** how to HOST, JOIN WITH A CODE and READY, where MUTE is, and that voice is best done over Discord. Two buttons: PLAY VERSUS, PLAY ONLINE.

The phrases only open in a hosted or joined match today (`vsBoardOn`), so the lesson needs its own yes there, and nothing it does may be sent to the relay.

#### Tips in real runs

One line, once a device, never in a lesson, the Daily or an online match, and never two within 20 seconds.

| When | Tip |
|---|---|
| A new Minotaur kind is met | its name and its answer (the four lines of today's end card) |
| The first sealed exit | THIS EXIT IS SEALED. FIND THE KEY |
| The first enemy mine in sight | STAND BESIDE IT AND HOLD TO DEFUSE |
| The first trap room door | TRAP ROOMS ARE NEVER THE ONLY WAY. THERE IS GOLD IF YOU DARE |
| The first shut heavy door | HOLD INTERACT TO OPEN IT. IT STAYS OPEN FOR HIM TOO |
| Out of breath the first time | WALK UNTIL THE BAR IS A QUARTER FULL |
| The first pressure (The Deep) | what it is and what answers it |

A new kind already gets a toast with its name (`variantFirstMeet`): the tip takes its place, not both.

#### How To Play

A new VERSUS tab: the two sides, points, cells, the key, the fourteen phrases, MUTE, hosting and joining.

#### The achievement

One, for finishing all three. No gold, no tiers. Skipping a lesson does not count it as done. It is the 133rd, so `scripts/make-play-achievements.js` is run again and Alex uploads the new zip: **do slice T4 before the achievements are published on Play.**

#### Slices

| Slice | What | Model |
|---|---|---|
| T1 | The menu, the switch (lesson, pause, Settings), lesson 1 on its new map. **Built 28 Dec 2026** | Fable, at Alex's wish |
| T2 | The tips, the VERSUS tab of How To Play. **Built 28 Dec 2026** | Fable, at Alex's wish |
| T3 | Lesson 2 on the real Merchant with a practice profile. **Built 29 Dec 2026** | Fable |
| T4 | Lesson 3, the achievement, the offers for it. **Built 29 Dec 2026** | Fable |

#### As built: slice T1 (branch `tutorial-t1`, 28 Dec 2026)

Chapter `TUTORIAL` has the whole of it. Where it differs from the design above:

- **The title button reads TUTORIALS**, and the switch in the list reads OFFERS AND TIPS: ON or OFF (in Settings and the pause box it reads TUTORIALS: ON or OFF).
- **Lessons 2 and 3 are listed as COMING SOON** until T3 and T4. The end card of lesson 1 has MORE TUTORIALS; it does not offer lesson 2 yet.
- **The key is not on the map until he has read the sealed door**, or he could fetch it first and walk out without meeting the Minotaur. The Minotaur comes in at the same moment.
- **The blades are explained at whichever of their doors he reaches first**, also before the door is read.
- **The pause box's switch only turns offers on and off.** It does not leave the lesson; SKIP does that.
- **The running step** passes on breath spent, not on a button held, so it is the same for stick, keys and controller.
- **The map is turned** from the sketch: he comes in at the top left of the loop, the door above him, the blades to the east, the long way to the south.
- The OFF button on a tip came with slice T2.

**Also in this branch, asked for by Alex on the day:** the exit key shines. `drawKeyGlow`: the gold of the sealed door, beating in time with it, with a ring. In every mode, wherever a key is drawn.

#### As built: slice T2 (branch `tutorial-t2`, 28 Dec 2026)

**Tips.** Code: `TIPS`, `tipShow`, `tipsTick`, `tipsAllowed`, `tipOffTap`, beside the tutorial switch in `labyrinth.html`. Test: `tests/tutorial_tips.test.js`.

- A tip is its own gold-edged line (`#tipBar`) with an OFF button, not a toast, so a toast that comes at the same moment does not wipe it. It shows for 6.5 seconds. On a phone it sits in the strip under the map, above the toast, and **OFF is on the left**, away from the fire and interact buttons.
- **OFF** is the one switch (`tutorialsSet(false)`), and a toast says where to turn it back on. START THE TUTORIALS OVER in Settings forgets which tips were shown.
- Shown tips are kept in `labyrinth_tutorials` under `tips` (once a device). **A tip id is never renamed.**
- **Not shown** with tutorials off, in a lesson, the Daily, Hunter Mode or versus (so never online). They do show in Ironman and the Endless Siege.
- **Never two within 20 seconds** (`TIP_GAP_MS`). One that had to wait is not marked, so it comes the next time its moment does.

| Id | When | Line |
|---|---|---|
| `kind_scout`, `kind_bruiser`, `kind_tactician`, `kind_blind` | the profile's first maze with that kind (`variantFirstMeet`) | NEW: its name and its answer, the lines of lesson 1's end card |
| `sealed` | a sealed exit is in sight within 6 tiles and he has no key | THIS EXIT IS SEALED. FIND THE KEY: IT GLOWS GOLD. |
| `mine` | a Minotaur's mine that is not hidden is in sight within 6 tiles | THAT MINE IS NOT YOURS. STAND BESIDE IT AND HOLD (the button) TO DEFUSE IT. |
| `trap` | the door of a trap room he has not entered is in sight | A TRAP ROOM. NEVER THE ONLY WAY: GOLD OR A SHORT CUT IF YOU DARE. |
| `door` | a shut heavy door is in sight | A HEAVY DOOR. HOLD (the button) BESIDE IT TO OPEN IT. IT STAYS OPEN FOR A MINOTAUR TOO. |
| `breath` | he runs out of breath | OUT OF BREATH. WALK UNTIL THE BAR IS A QUARTER FULL. |

Where it differs from the design:

- **No tip for the first pressure.** A new pressure already says what it is and what answers it as the run starts (`pressureAnnounce`), in two toasts. A tip would say it a third time.
- **A new kind:** the tip takes the toast's place. Where tips are off, or the device has had that tip under another profile, or another tip showed in the last 20 seconds, the old toast still names the kind.
- The trap room line names the short cut as well as the gold, because half the rooms are hallways with no gold in them.

**The VERSUS tab** of How To Play (`htPane-versus`): the match, the adventurer's side, the Minotaur's side, quick phrases, playing with people. The two phrase lists are written from `VS_PINGS` when the page opens (`howToVersusFill`), so they cannot drift from the game; the numbers on the page are held to the game's by the test. It says fourteen phrases' worth, not the sixteen the design guessed: eight a side, with OVER HERE and GOOD shared.

#### As built: slice T3, lesson 2 BETWEEN RUNS (branch `tutorial-t3`, 29 Dec 2026)

Code: the `LESSON 2` block above the trap rooms in `labyrinth.html` (`startMerchantLesson`, `_tut2Restore`, `tut2Allows`, `tut2Dress`, `tut2Check`, `tut2Next`, `tut2Enter`). Test: `tests/tutorial_merchant.test.js`.

It is the real Merchant (`openShop`) and the real level up (`openLevelUp`), not copies, so a change to either shows in the lesson by itself. A bar across the top (`#tut2Bar`, above both screens) carries the step, the line, SKIP and, at a reading stop, NEXT.

| Step | The bar says | He presses | Then |
|---|---|---|---|
| 1 | Gold buys help for one run. 300 practice gold. Buy IRON SKIN. | the IRON SKIN card | 2 |
| 2 | A contract is a dare for the next run, free to take. Take one. | either of two contracts (always SPRINTER and BOMB DISPOSAL: one that multiplies, one that pays a sum) | a reading stop: what he took, what it asks, what it pays, that failing pays nothing. NEXT |
| 3 | The stash: SELL one, then KEEP one, then tap one to bring. | a SELL button, then a KEEP button, then a weapon | each in its turn; the practice stash is a bow, a club and a mine |
| 4 | Every 2 escapes you level up. NEXT opens the real level up: choose one, confirm. | a card, then CONFIRM | 5 |
| 5 | ENTER HORNFALL starts the run with what you bought and brought. | ENTER HORNFALL | the end card. No run is started |

**Rules to remember**

- **Nothing may reach the profile.** `startMerchantLesson` keeps the real `profiles` list and everything the Merchant touches (purse, tier, runs, upgrades, the picks waiting for a retry, the contract offer) in `_tut2.snap`, and puts one practice profile (`practice_lesson`) in its place **in memory only**. `tutorialMode` is on, so `saveProfiles()` and `syncProfileFromGame()` refuse as they always have in a lesson, and achievements do not count. The active profile's key in storage is never written (`setActiveProfile` is not called). Closing the game in the middle leaves the save as it was: the test starts a second game on the same storage at seven points of the lesson and reads the player's own profile whole.
- **Every way out goes through `_tut2Restore()`**: ENTER HORNFALL at the end, the SKIP box, and QUIT TO TITLE should it ever be reached (`quitToTitleFromMerchant`). `_tutRestore()` hands over to it, so anything that abandons a tutorial abandons this one. It does not clear the run save: the lesson has no maze, and a suspended run of his own must still be there after.
- **One thing may be pressed at a time, and the handlers themselves ask** (`tut2Allows(kind,key)` in `buyPerk`, the contract card, SELL, KEEP, the stash tile, the level up card and CONFIRM, `closeShop`, `shopSkipNow`). So it holds for touch, mouse and controller alike, and a new button on the Merchant is live in the lesson unless it asks too: **a new way to spend, sell or leave on the Merchant must call `tut2Allows`.** A wrong press gets the denied sound and one toast.
- The ring (`.tut2Go`) and the dimming (`.tut2Dim`) are put on as each card is made (`tut2Dress`). The thing to press is scrolled under the bar once a step (`tut2After`).
- In the lesson SKIP SHOP, QUIT TO TITLE, the saved note, the replay, the pressure lines and the mirror are hidden (`html.tut2`).
- The lesson ids `basics`, `merchant`, `versus` are kept for good (they are in `labyrinth_tutorials`).

Where it differs from the design: the stash step is three presses in a fixed order, the contract step has a reading stop, and the level up is opened by NEXT, not by a button of the Merchant's (the real one comes by itself after a run). The offer of this lesson at the first Merchant visit came with slice T4. Not tried with a controller.

#### Rules

- Isolated as today (`tutorialMode`): a gate that lists `endlessMode` lists it too. Lesson 3 is versus and tutorial at once, so every place that asks `vsMode` first must be read for it.
- `labyrinth_tutorial_seen` keeps its name and meaning: lesson 1 was offered.
- Banner lines use touch, key or controller words, whichever is in hand.

#### Tests

Lesson 1 from start to exit with the real controls **by both ways**; the door says SEALED before the key and opens after it; from every tile of the loop there is a way to the key and one to the door that does not pass the Minotaur's tile; a blade costs nothing and the key is kept; lesson 2 leaves the stored profile byte for byte the same, also when closed half way; lesson 3 sends nothing and changes no record; the switch in all three places; off means no offer and no tip; the achievement only after all three; every screen at the phone sizes of the 25 Dec check.

#### As built: slice T4, lesson 3 VERSUS, the offers and the achievement (branch `tutorial-t4`, 29 Dec 2026)

Code: the `LESSON 3` block above the trap rooms in `labyrinth.html` (`startVersusLesson`, `_tut3Round`, `tut3Tick`, `tut3Said`, `_tut3Walk`, `tut3Finish`, `_tut3Restore`), the offers beside the tips (`TUT_OFFERS`, `tutOfferDue`, `tutOfferShow`, `tutOfferAnswer`), `tutAchCheck`. Test: `tests/tutorial_versus.test.js`.

**Lesson 3 is a real versus round**, not a copy of one: `vsMode` is on and the real rules do the work (a cell and the 3 seconds beside it, the key for the whole team, the sealed exit, the strike, the lane charge, the quick phrases and their limit). The map is small and made by hand (`TUT3_MAP`): a start room, a cell room to the east, a hall south, a key room, the exit below it.

| Step | Side | The banner asks | Done when |
|---|---|---|---|
| 1 | adventurer | four against four (a stop), then: ASH is held in a cell, stand beside him for 3 seconds | the real rescue frees him |
| 2 | adventurer | open the phrases (the 📍 button, Q, View) and send CELL HERE | his own CELL HERE went out |
| 3 | adventurer | fetch the key; send OVER HERE (ASH walks to him); walk out | he is out. 100 points and 20 for first are named in a stop |
| 4 | Minotaur | a Minotaur does not catch by touch: walk up to BRIAR and strike | BRIAR is in a cell |
| 5 | Minotaur | stand in the ring facing south and charge at CORIN (the interact button uses the first thing on his bar, which is CHARGE; the banner names it because on a phone the banner lies over the bar) | CORIN is caught and a charge was used |
| 6 | Minotaur | send CUT HIM OFF | it went out. The end card |

**Rules to remember**

- **Nothing counts.** `tutorialMode` is on as well as `vsMode`: no achievement counter moves, nothing is saved. The round never ends by itself (`if(VS.lesson) return;` in `vsTick`, before the clock and ALL OUT), so the result screens, the record, the rewards and the streak are never reached. The time a captive has been held is set back every frame: nobody is lost.
- **Nothing is sent.** The lesson opens no room (`Sock` and `Net.role` stay empty). The phrases open through `vsSayOn()`, which is `vsBoardOn()` or the lesson once it has reached its phrase step (`VS.lesson.say`). The seat board, MUTE and GOOD GAME still ask `vsBoardOn()` and stay shut.
- **The other figures are not bots.** ASH, BRIAR and CORIN are adventurers steered by `pl.input`, the hook a joined player uses, and the lesson writes that input (`_tut3Walk`). They never think for themselves, so the lesson is the same every time.
- **Lesson 1's own branches ask for `_tut`**, not only `tutorialMode`: `killPlayer` (`tutorialMode&&!_tut3`), the holds and the SKIP box (`_tutCur()`). A new lesson branch must say which lesson it means.
- **Every way out goes through `_tut3Restore()`** (which calls `vsRestore`): the end, the SKIP box, QUIT in the pause menu. `_tutRestore()` hands over to it.
- As a Minotaur he is never weary and the two he hunts are always shown (as with the Tracker's Stone), and the head start is skipped.

Where it differs from the design:

- **A Minotaur a person steers catches by striking, not by reaching** (that is the game's rule, `minoSwing`). The lesson says so, and the VERSUS tab of How To Play, which said "reach", was corrected.
- **The key comes before OVER HERE**, so that ASH has somewhere to walk to. CELL HERE is sent at the cell.
- **No Minotaur walks in the adventurer half.** The banner names the other team; meeting one is lesson 1.
- If CORIN is caught without the charge he is asked to try the charge all the same.
- The end card has PLAY VERSUS, PLAY ONLINE (where there is a relay), TO HORNFALL and MORE TUTORIALS.

**The offers** (`tutState().offered`, once a device each, forgotten by START THE TUTORIALS OVER). A small box above everything (`#tutOfferOv`): PLAY IT, NOT NOW, TURN TUTORIALS OFF.

| Lesson | When | Not asked |
|---|---|---|
| 2 | the Merchant opens fresh in a run of his own (`openShop`). The box lies over the Merchant | tutorials off, lesson done, already asked, 5 escapes or more on the profile, the Daily, Ironman, Hunter, versus, the Siege |
| 3 | the first press of VERSUS or PLAY ONLINE on the title | tutorials off, lesson done, already asked, a profile with a finished versus match (`vsRecHas`) |

- NOT NOW and OFF go on with what he pressed (the Merchant stays, the versus match or the online menu opens).
- **Lesson 2 taken at the real Merchant ends in front of him** (`_tut2.back`, `_tut2Back`): finished or skipped, the real Merchant opens again with his own gold and the contracts he had been offered, and a toast says that was practice.

**The achievement:** WELL TAUGHT (`tutorials_all`, family `schooled`, on the RUNS tab), for all three finished. A lesson skipped or left is not finished. No gold, no tiers. It is the 133rd: `scripts/make-play-achievements.js` was run (133 achievements, 990 points, a new cap icon) and **the new `store/play-achievements.zip` is the one to upload**.

**Not built:** bots answering a phrase in a real match (Q2). Not tried on a phone or with a controller.

### VARIANT_UNLOCKS

*Minotaur kinds arrive one at a time*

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
- The first time a kind turns up for a profile it is named (`variantFirstMeet`, stored as `metVariants` on the profile): by a tip with its answer (`tipShow('kind_<id>')`, once a device), or by the old toast where tips are off or the device has had that tip.
- Daily Gauntlet and Endless Siege use all kinds. Ironman climbs from run 0, so it unlocks the same way.
  Hunter Mode lets you pick a class by score, unchanged. A veteran profile (20+ escapes) sees no change.
- To change the pace: edit the numbers in `VARIANT_UNLOCK`. Test: `tests/variant_unlocks.test.js`.

### TRAP_ROOMS_DESIGN

*Trap Rooms*

Status: **steps 1 to 7 are built: six hazards, all six puzzle rooms, the heavy door, the guarded vault, the contracts and achievements** (framework, arrow wall, hallway of blades, pitfall, rolling stone, spiked hinge door, fire vents, statues, levers, memory tiles, rune wheels, glyph hopscotch, plates and blocks). They can appear from 8, 12, 16, 20, 24, 28, 32, 36, 40, 44, 48 and 52 escapes, Tier II up. To look at rooms on a phone, add `?trapdemo=1` (every kind, unlocks ignored) or `?trapdemo=<kind id>` (`arrow_wall`, `blades`, `pitfall`, `rolling_stone`, `hinge_door`, `fire_vents`, `statues`, `levers`, `memory`, `runes`, `glyphs`, `plates`; that kind only) to the address. See sections 13, 15 to 29.

**In versus (16 Dec 2026):** three of the rooms (Arrow Wall, Pitfall, Fire Vents) appear in versus mazes, one of them holding the key, and there they act on every adventurer (`trapRoomsTickMulti`). The rules are in chapter MULTIPLAYER_DESIGN, "As built: the key's room". A room's code that reads `P` must stay safe to call once more for another adventurer with no time passing (dt 0).

The idea: later in the climb, some mazes get a special room stamped in, a dungeon trap room, the way the treasure
vault is stamped in today. Blades, a rolling stone, pits, arrows, fire, a gas room that seals itself and wants a
puzzle solved. Each is a risk you can choose to take for a reward or a shortcut, with the Minotaur always somewhere
behind you.

#### 1. What a trap room is for

The game is about **time and noise**. The Minotaur is not slow, it is just far away until you make a mistake.
So a trap room must never be a separate minigame. It has to put the same pressure on you, in a new shape:

- A trap costs **time** (you stop, wait for a rhythm, solve something) and often **noise** (the existing
  `loudNoise` system, so a sprung trap can call a Minotaur to you).
- A room is always a **choice**, never a toll gate (see 3).
- Everything is readable at a glance on a phone: pictures and shapes, no paragraphs.

#### 2. The two jobs a room can have

| Job | Shape | You get | The cost |
|---|---|---|---|
| **Treasure room** | One door, like the vault | Gold, an item, a rare weapon | Survive the trap and spend the time, with a dead end behind you |
| **Shortcut room** | Two doors, joins two parts of the maze | A much shorter route | The trap is on the way; the long way round is still there |

A shortcut room is the best idea in here. It gives the player a way to lose a chasing Minotaur, and it makes the
Minotaur's route choice matter (section 5).

#### 3. Rules every room follows (fairness)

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

#### 4. The catalogue

Every row: the tell, how you beat it, what it costs you when it goes wrong. "Hurt" is the harm question in 10.

##### Hazards (reflexes and timing)

| Trap | How it works | Tell | Beat it by |
|---|---|---|---|
| **Hallway of blades** | A 2-wide hallway (so a Minotaur fits, see section 16) with blade slots in the walls. Blades slide across in a rhythm. | Slots glint, a clack just before each swing | Walk the gaps in the rhythm. Fast tiers shorten the gap. |
| **Arrow wall** | Stepping on a hidden plate fires arrows along that row or column. Reuses the projectile code. | Little holes in the wall; the plate is faintly outlined | Step around the outlined plates, or run the lane while it reloads. |
| **Rolling stone** | A long hallway with a plate in the middle. Stepping on it starts a boulder from one end. | Rumble that you can hear from far away | Run to a side niche (marked on the floor) and let it pass. It is loud. |
| **Pitfall** | A room with some cracked floor tiles over a pit. Some are real, some are not. | Dust sifts from the real ones | Learn which, or cross on the solid tiles. A fall costs time (you climb out) plus a hurt. |
| **Spiked hinge door** | A door on a hinge swings back and forth across the hallway, spiked on the edge. | The hinge squeaks before each swing | Slip through while it is open. |
| **Fire vents** | A room whose floor is a grid. Vents flame in a repeating pattern. Fire also lights the room (a bonus against the fog). | A glow, then a roar a beat later | Cross on the tiles that are dark right now. |

##### Puzzle rooms (the self-sealing ones)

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

#### 5. How the Minotaur treats a trap room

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

#### 6. Where they come from (generation)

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

#### 7. Arriving one at a time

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

#### 8. Rewards

- **The vault stays the only weapon room** (decided, see section 14). Treasure rooms hold gold (the best floor gold
  on the map, richer than the vault's, since entering costs something), a Ward or Aegis, utility items, or a clue page
  for the key. **Never** the Minotaur Slayer, a stun bow or crossbow, dynamite or a pickaxe.
- New **contracts**: "Light Foot" (clear a trap room unhurt), "Untouched" (clear a room with no trap sprung).
- New **achievements**: one per kind, plus "Grave Robber" (clear every room kind).
- Shortcut rooms reward themselves, with distance saved.

#### 9. Phone controls and screen

- Walking into a block pushes it. A statue, lever or rune wheel uses the **HOLD E / HOLD wrench** interact that
  already exists for defusing, with the target highlighted so it is obvious what you will touch.
- A sealed room shows the **gas meter** at the top. A plaque is drawn large inside the room and can be tapped to
  open a bigger view of it, so a small phone can read it.
- Traps obey the fog (they are drawn when seen and remembered after, `_seen`).
- Art: **first build uses code drawn stand-ins** (like the sound stand-ins) so a room is playable before there is
  art. Pixellab art for statues, blades, boulder, plates and levers follows in its own step.
- Sounds, each with a code made stand-in and a file name for a real recording: `blade_swing`, `blade_clack`,
  `arrow_shot`, `plate_click`, `boulder_roll`, `pit_crack`, `pit_fall`, `fire_roar`, `door_slam`, `gas_hiss`,
  `statue_turn`, `lever_pull`, `rune_chime`, `puzzle_solved`. Added to chapter `SOUNDS` in the build.

#### 10. Open questions (recommended answer first)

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

#### 11. Build plan (each its own branch off `origin/main`, with tests, docs, compare link)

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

#### 12. Rules for whoever builds it

- Every new random draw uses `_rand`/`ri`, never `Math.random`, so Daily stays identical.
- A room's state (plates pressed, statues turned, gas time, lever progress) goes into `saveRunState` and back, with a test.
- A new place that makes noise calls `loudNoise` through one helper, never by hand.
- Loops that walk `traps` already assume mines (`t.def===WEAPONS.mine`, bug B6). Rooms use their own array, `trapRooms`.
- Run `node tests/runner.js`, register new tests there, update chapter `FEATURES` and this doc in the same commit.

#### 13. As built: the framework (step 1)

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

#### 14. Decided 10 Dec: roles, the guarded vault, interaction doors (design only, not built)

##### 14.1 The vault and the trap rooms have different jobs

| | Vault (exists) | Treasure trap room | Shortcut trap room |
|---|---|---|---|
| Pays | 4 to 6 items: gold, dynamite, stun bow or crossbow, pickaxe, rare Slayer, rare Aegis | Gold (richer than the vault's), a Ward or Aegis, utility items, a key clue page | Nothing. The distance saved is the prize |
| Cost to enter | None, but a dead end | A trap or a puzzle | A trap or a puzzle, with a long way round as the alternative |
| Weapons | **Only source of the rare weapons** | **Never** | Never |

The framework needs one small thing for this: a kind's `build` may only place loot from a "room loot" list that has no weapon in it
(tested, so a later kind cannot add a Slayer by mistake).

##### 14.2 Guarded vault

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

##### 14.3 Interaction doors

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

##### 14.4 What changes in the build plan

Step 2 (the arrow wall) goes ahead as planned and does not need any of this. Step 6b (interaction doors) goes before the puzzle
rooms, because the puzzle rooms need a door that opens when solved. Step 6c (guarded vault) comes after at least three trap
kinds exist, so the guard has something to be.

#### 15. As built: the Arrow Wall (step 2)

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
- **Sounds:** `arrow_shot.mp3` and `plate_click.mp3`, with code made stand-ins (see chapter `SOUNDS`).
- **Tuning knobs:** `ARROW_REARM_MS`, `arrowTellMs`, `arrowSpeed`, the 0.35 bare floor chance in `arrowWallBuild`, `TRAP_LOOT_GOLD_MULT`.
- Tests: `tests/arrow_wall.test.js`. The framework tests (`tests/trap_rooms.test.js`) remove the real kinds so they test the framework alone.
- The Daily maze changes with this step, since the Daily uses every kind its tier allows.

#### 16. As built: the Hallway of Blades (step 3)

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
- **Sounds:** `blade_clack.mp3` (the tell) and `blade_swing.mp3` (the swing), with code made stand-ins (see chapter `SOUNDS`).
- **Tuning knobs:** `bladeTimes()` (open, tell, out, hold, back), the step list `[0.2,0.33,0.5]` and the lengths 7 and 9 in `bladesBuild` and the kind's `size`, `minoCost` and `minoSlow`, the 2.4 s noise limit, the 0.5 tile cut width in `bladesUpdate`.
- Tests: `tests/blades.test.js`. `?trapdemo=blades` in the address shows only this room.
- The Daily maze changes with this step, since the Daily uses every kind its tier allows.

#### 17. As built: the Pitfall (step 4a)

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

#### 18. As built: the Rolling Stone (step 4b)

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

#### 19. As built: the trap art import (step 4c)

Alex made three Pixellab pieces: a sword, a spiked hinge door and a vent. Each zip is one PNG strip of 8 static views of the same object (south, south-east, east, north-east, north, north-west, west, south-west). They are not animations, so every trap turns them in code.

- **Where they live:** the zips are kept in `pixellab/traps/` (`Sword_Trap`, `Spiked_Door`, `Vent`). `python3 scripts/import_trap_art.py` copies each strip unchanged to `sprites/traps/blade.png` (cell 80), `hinge_door.png` (cell 128) and `vent.png` (cell 64) and writes `sprites/traps/traps.json`. `--check` exits 1 when they are out of date. This is a separate path from `scripts/import-pixellab.js`, which is for characters only. A new trap piece is a zip in `pixellab/traps/` plus a row in `NAMES` in the script.
- **`TrapArt`** (in `labyrinth.html`, before the blades): `want(name)` loads a strip when first asked and trims each of the 8 views to its own pixels, `draw(name, dir, x, y, {h, rot, pivot, flip, alpha})` scales the trimmed view to the height `h`, turns it by `rot` about `pivot` (fractions of the trimmed view) and draws it with smoothing off. It returns false until the picture has loaded, so a trap draws its code made shape first and the picture takes over when it arrives.
- **Sword (used now):** the `south` view turned a quarter turn so the point runs across the hallway. The blades room clips it to the hallway so the part still in the wall slot is hidden. The old drawn steel bar stays as the fallback.
- **Door (step 5):** the thin `east` view is a side view of the slab (spikes on its right, hinge cylinders on its left). Drawn in plan it is a bar turned about its hinge end, so the swing is a rotation from lying along the hallway (0 degrees) to across it (90 degrees). Use `rot: Math.PI/2 + swing` with the pivot on the hinge, checked in a preview at 0, 30, 60 and 90 degrees. Use `west` or `flip` for spikes on the other side. `south` is the spiked face and `north` the back, for a door seen closed.
- **Vent (step 5):** the `south` view is a round floor grate. The fire is drawn in code: an orange glow under the grate as the tell, then flames and a bright core while it burns. `north` has the latch at the top if a vent ever needs turning.
- **Tests:** `tests/trap_art.test.js` (files, sizes, manifest, script check, trimming, drawing maths, blades with and without the picture).
- Both pieces are used by step 5, see section 20.

#### 20. As built: the Spiked Hinge Door and the Fire Vents (step 5)

##### 20.1 Spiked Hinge Door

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

##### 20.2 Fire Vents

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

##### 20.3 Framework changes

- `kind.lights(room)` (optional) and `drawTrapLights(bleed)`, called from `drawFog` after the fog is cut. Another kind that glows can use it.
- The Daily maze changes with this step.
- Tests: `tests/hinge_door.test.js`, `tests/fire_vents.test.js`. Six kinds together soaked in 24 mazes (72 rooms, 900 ticks each, with drawing): 0 errors.

#### 21. As built: the Statue Room, the first puzzle room (step 6)

Kind id `statues` (never rename). A **treasure room**, 5 by 7 or 7 by 5, one door **one tile wide**. Opens after **32 escapes**, Tier II up.

##### 21.1 The puzzle

- **Statues:** three on Tier II, four from Tier III. Each stands on a pedestal, carries a sign (sun gold, moon blue, star white, eye green, all different in one room) and faces north, east, south or west. A bold pointer in the sign's colour shows the facing.
- **The clue:** two signs with arrows pointing at each other. It is carved on a plaque on the first tile inside the door, and shown large at the bottom of the screen as soon as you stand in the room, with the words "THE DOOR WILL SEAL BEHIND YOU". So the clue can be read before you commit.
- **Sealing:** one step past the plaque the door slams (a full trap noise, so a Minotaur may come and wait outside), the doorway turns to stone and the **gas meter** starts under the clue.
- **Turning:** stand beside a statue and press interact (E, or the wrench on a phone). One press is a quarter turn clockwise, 0.3 s. It is a press, not a hold: with up to six turns to make, a hold was too slow on a phone. The statue a press would turn has a pulsing ring. Between two statues the one you face is chosen.
- **Solved** when the two statues on the plaque face each other. The door opens, the gas stops, the room is cleared and stays open for good. The other statues are there to mislead and turning them does nothing.
- **Built backwards, so always solvable:** the pair is placed in one row or column with nothing between, then both are turned to a wrong facing. Two to six presses solve it (tested with the real button over 30 mazes).
- **The gas:** `statueGasMs()`, `max(20000, 34000 - 3000 * tier)` ms: 28 s on Tier II, 25 on III, 22 on IV, 20 from V. The Daily uses 25 s. A green haze thickens as it runs down, a warning sounds under a third, the bar turns red. When it runs out the gas takes **one hit point** ("CHOKED ON THE GAS") and the meter starts again from half, so a player with hit points to spare can still finish. An invincible player is spared that hit.
- **Prize:** five tiles of gold along the far wall (the shared `placeTrapRoomLoot`: 1.3 times a vault pile each, a 12 percent Aegis, never a weapon). About 215 gold, the richest room so far. It can be taken before or after solving.

##### 21.2 Where it departs from the first design

- **The Minotaur cannot come in.** Section 5 said puzzle rooms would have 2 wide doors. With a sealing door that could shut a Minotaur in with you, which is not a fair death. The door is one tile wide, like the vault, and the Minotaur waits outside. The slam is what calls it.
- **A press, not a hold** (above).

##### 21.3 Framework additions (for the next puzzles)

- `kind.fortress`: the ring and everything inside hold against the pickaxe ("THIS STONE WILL NOT BREAK"), dynamite and a Bruiser's charge (the charge ends at the ring, and he does not charge again for 4 s or while you stand in a fortress). `trapWallLocked(r, c)` is asked by every place that turns wall into floor during play. **A new place that breaks walls must ask it.**
- `kind.interact(room)`: `playerInteract` asks the room first (`trapInteract`); true means the press was used.
- `kind.hud(room, context, width, height)`: drawn over the fog in screen pixels (`drawTrapHud`), for a clue and a meter.
- `kind.seeThrough(room)`: solid cells that sight passes over (`_trapGlass`, read by `losCast`). A pedestal is a wall to feet and not to eyes, so the room is not full of shadows.
- A sealed room with nobody inside (a blink out) opens and resets its meter.

##### 21.4 The rest

- **Pedestals** stand only where the row and column inside the room are both odd, so each is a pillar with floor on all four sides and no tile can be cut off (tested).
- **Saved:** every statue's facing, the meter, solved, and the sealed door (the framework's `sealed`).
- **Sounds:** `statue_turn.mp3`, `gas_hiss.mp3`, `puzzle_solved.mp3`, plus `door_slam` and `door_open`. Code made stand-ins.
- **Art:** drawn in code for now. Pixellab statues can replace `statuesDraw`'s figure later through `TrapArt`.
- **Tuning knobs:** `statueGasMs`, `statueCount`, `STATUE_TURN_MS`, the half refill and the 0.3 warning in `statuesUpdate`, five prize tiles.
- **Placement:** in 25 mazes per tier with only this kind open, 39 to 46 of 50 rooms were placed. Seven kinds together soaked in 28 mazes (84 rooms): 0 errors.
- **Not done:** the tap-to-enlarge plaque (the screen panel does that job), the other five puzzles, a contract or achievement for it. The gas does not harm a Minotaur (none can be inside).
- Tests: `tests/statues.test.js`. The Daily maze changes with this step.


#### 22. As built: three more puzzle rooms and the puzzle shell (step 6, the rest of the first batch)

Kind ids `levers`, `memory` and `runes` (never rename). All three are treasure rooms, 5 by 7 or 7 by 5, one door one tile
wide, fortresses, Tier II up. They open after **36, 40 and 44 escapes**, so the ladder is now statues 32, levers 36, memory
40, runes 44. Each pays the shared treasure prize (gold at 1.3 times a vault pile, a 12 percent Aegis, never a weapon):
levers pay four tiles (the easiest puzzle), memory and runes five. `?trapdemo=levers`, `?trapdemo=memory` and
`?trapdemo=runes` show them.

##### 22.1 The puzzle shell (what every puzzle room shares)

The statue room's sealing, meter and drawing were lifted into functions every puzzle uses, so a new puzzle is only its
own rules and pictures. The statue room runs on them with no change in behaviour (its 18 tests were the guard).

- `puzzleBase(room, nPrize)`: the plaque tile (`entry`), the prize tiles along the far wall, the meter (`gas`, `gasMax`) and the flags. A kind builds `room.st` from it.
- `puzzleTick(room, dt, {solved, seal, hold, onSeal, onReset})`: one step past the plaque tile the door slams (a full trap noise), the doorway turns to stone and the meter starts; `solved` opens the door for good; a sealed room with nobody inside opens and resets; the meter runs, warns under 30 percent, and on empty takes one hit point and starts again from half. `hold` makes the meter wait (the memory tune).
- `puzzlePenalty(room, frac)`: a wrong move costs a share of the meter, and can run it out (the same hit).
- `puzzlePlaque`, `puzzleHud`, `puzzleGasDraw`: the plaque on the entry tile, the large clue and the meter on the screen, and the green haze. A kind only supplies `clueFn(context, R, maxWidth)`.
- `puzzleFrame(room)`: the room seen from its door (`u` inward, `v` across; `cell(u, v)`), `puzzleMount` and `puzzleMountAt` for things set into a wall that you stand in front of, `puzzleSeqClue` for a row of signs, `puzzleShuffle` for seeded shuffles.
- `puzzleGasMs()`: 28 s on Tier II, 25 on III, 22 on IV, 20 from V (the Daily is a Tier III meter). `statueGasMs()` is the same number.

##### 22.2 Lever Room (`levers`)

- Levers stand in the two **side walls**, from two tiles in to one short of the far wall, so none is on the plaque tile's wall or the prize line. Each has a sign (sun, moon, star, eye, all different). Press interact in front of one (a press, not a hold).
- The carved order is a row of signs on the plaque and on the screen, with a tick on each one done and a ring on the next.
- Three levers on Tier II, all in the order. From Tier III there are four and the order uses three (**the fourth is a decoy**, pulling it is wrong). From Tier IV the order uses all four.
- A right pull throws the lever (a clunk). A wrong pull throws every lever back, plays a low buzz, costs **16 percent of the meter** and starts the order again. A lever already thrown swallows the press.

##### 22.3 Memory Tiles (`memory`)

- Four pads on the odd lattice of the room (a free tile all round each), each with a sign and a note (a major arpeggio: pitches 1, 1.26, 1.5, 2 of one bell sound).
- The door seals, then after a short wait the pads light and ring in a tune (**the meter waits**). Then it is your turn: **stand on a pad until its ring fills (0.4 s)**, because a walk through a tile takes 0.24 s and must not count. Step on the pads in the same order. A pad you were standing on when the tune ended does not count until you step off and on.
- The tune is four notes on Tier II, five on III, six from IV, never the same pad twice running. Each note is 0.7 s on Tier II down to 0.5 s.
- A wrong pad costs **12 percent of the meter**, resets your place and plays the tune again (the meter waits during it). Press interact while sealed in to hear it again for **10 percent**; pads are inert and the press is free while it plays.
- On the screen the four signs light with the notes and one dot per note fills as you get them right, so it can be followed with the sound off.

##### 22.4 Rune Wheels (`runes`)

- Wheels in the **far wall**, two tiles apart with a carved chain between neighbours. Each shows one of four runes. The carved row of runes (plaque and screen) is the goal; a green bar under a rune lights when that wheel already shows it.
- Press interact in front of a wheel to turn it to its next rune, **but it also turns its neighbours** (the chain). The two end wheels have one neighbour.
- Three wheels, or four from Tier IV in a room whose far wall is seven wide.
- **Built backwards**, so it is always solvable: the goal is picked, then the presses that scramble it (3 to 5 turns on Tier II, 4 to 7 on III, 5 to 9 with four wheels). The linking has an inverse mod 4 for three and four wheels, so the answer is unique and `st.need` is exactly the fewest turns. The test searches every state to prove it.
- No gas cost for a turn, only time: the number to find is small, but each turn is a walk to a wheel.

##### 22.5 The rest

- **Fortress:** all three ask for `fortress`, so the pickaxe, dynamite and a Bruiser's charge cannot get in or out.
- **Saved:** pads, levers, wheels, the tune and your place in it are plain data in `room.st`, saved with the framework's `sealed`.
- **Sounds (stand-ins made in code):** `lever_pull.mp3`, `puzzle_wrong.mp3` (shared by levers and memory), `pad_note.mp3` (one bell, played at four pitches by the `basePitch` argument of `playSoundAt`) and `rune_turn.mp3`, plus the existing slam, hiss, solved and door sounds. Rows are in chapter `SOUNDS`.
- **Art:** drawn in code (plates in the wall, handles, glowing pads, runes drawn as strokes). Pixellab art can replace any of it later through `TrapArt`.
- **Tuning knobs:** `LEVER_WRONG_COST`, `leverCounts`, `MEMORY_DWELL_MS`, `MEMORY_WRONG_COST`, `MEMORY_REPLAY_COST`, `memoryLen`, `memoryStepMs`, `RUNE_TURN_MS`, the scramble range in `runesBuild`, and the unlock numbers 36, 40 and 44.
- **Placement** (25 mazes per tier, only this kind open, 2 rooms asked for): levers 44, 40, 40, 34 of 50 on Tiers II to V; memory 44, 40, 39, 38; runes 48, 41, 41, 35. All ten kinds together soaked in 28 mazes (55 rooms, 900 ticks each, then walked into and sealed): 0 errors.
- **Not done:** the other two puzzles in section 4 (plates and blocks needs the player to push a block, which touches how the player moves, so it is a larger build; glyph hopscotch fires arrows from the walls), a contract or achievement for any puzzle, and real art and recordings.
- Tests: `tests/levers.test.js` (also covers the shell), `tests/memory_tiles.test.js`, `tests/rune_wheels.test.js`, helper `tests/puzzle_util.js`. The Daily maze changes with this step.

#### 23. As built: Glyph Hopscotch, the fifth puzzle room (step 6)

Kind id `glyphs` (never rename). A **treasure room**, 5 by 7 or 7 by 5, one door one tile wide, a fortress, on the puzzle shell (section 22.1). Opens after **48 escapes**, Tier II up. `?trapdemo=glyphs` shows it. It pays five tiles of gold on the far wall, like the statue room, and they are behind the hazard.

##### 23.1 The puzzle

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

##### 23.2 The rest

- **New in the shell's neighbourhood:** `puzzleGlyph(c, g, R)` (eight glyphs; `puzzleSeqClue` now uses it, the lever room is unchanged for glyphs 0 to 3).
- **Sound:** `glyph_step.mp3`, a soft stone tick and a faint chime for a right tile (a stand-in made in code). The wrong tile reuses `plate_click` and the arrow reuses `arrow_shot`. Rows are in chapter `SOUNDS`.
- **Art:** drawn in code (flagstones, carved glyphs, a red lane in the tell, an arrow). Pixellab glyph tiles can replace it later.
- **Tuning knobs:** `HOP_DWELL_MS`, `hopTellMs`, `hopRowLen`, `HOP_ARROW_SPEED`, the sideways chance (35 percent, then 60 when the path is too short) in `hopBuild`, the unlock 48.
- **Not done:** the other puzzle in section 4, plates and blocks (the player pushes a block, so it touches how the player moves: a Fable build); a contract or achievement for any puzzle.
- Tests: `tests/glyph_hopscotch.test.js` (17). The Daily maze changes with this step.

#### 24. As built: the second art import (boulder, flagstones, plates, statues)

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

#### 25. As built: Plates and Blocks, the sixth puzzle room (step 6, the last of the catalogue)

Kind id `plates` (never rename). A **treasure room**, 5 by 7 or 7 by 5, one door one tile wide, a fortress, on the puzzle shell (section 22.1). Opens after **52 escapes**, Tier II up. `?trapdemo=plates` shows it. Five tiles of gold on the far wall.

##### 25.1 The puzzle

- **Blocks and plates:** stone blocks stand on the floor and as many plates are set into it. **Two of each to Tier III, three from Tier IV.** Seat a block on every plate (any block on any plate) and the door opens.
- **Pushing:** walk into a block and keep walking. After **160 ms** of leaning (`PLATE_PUSH_MS`) it slides one tile away from you. Keep the stick held and it goes on, a tile at a time, as you follow it. A brush past does nothing. You must press mostly along one axis (not at a slant) and stand squarely behind the block (within 0.3 of a tile of its line).
- **A block will not go** into the wall, another block, the plaque tile, the far line where the gold lies, or a tile with anything lying on it (a dropped item or a mine). It cannot be pulled.
- **Stuck?** Press interact anywhere in the room: **every block slides back to where it began, for 12 percent of the meter** (`PLATE_RESET_COST`). It is free when nothing has moved. If you are standing where a block began you are put on the plaque tile, so you are never inside a block. The screen panel says so while you are sealed in.
- **Nothing moves before the door seals** (so a block cannot be shoved from the plaque tile), and solved blocks are seated for good.
- **The meter is one and a half times the shell's** (`PLATE_GAS_MULT`): 42 s on Tier II, 37.5 on III, 33 on IV, 30 from V. Pushing is slow work. The whole room can be read from the plaque tile before the door shuts.
- **Laid out at random, then solved by a search** (`plateSolve`, over where the blocks are and which part of the floor you can reach). A layout is kept only when the fewest pushes are **3 to 6 on Tier II, 5 to 9 on III, 7 to 12 from IV**, the floor is in one piece at the start and when solved (so no tile, and no gold, is ever walled off), and the first step past the plaque is open. `st.need` is the fewest pushes. If 60 tries find nothing (it has not happened) a plain layout is used, each block one push from its plate.
- **Minotaur:** none fits the door. **Saved:** where every block is (the saved maze holds them as solid cells, `room.st.blocks` says which), the pushes and the meter. A sealed room with nobody inside opens and puts the blocks back for nothing.

##### 25.2 How it touches movement (the reason this was the careful build)

- **A block is a solid cell of the maze**, like a statue's pedestal, that sight passes over (`seeThrough`). So walking, collision, the fog and the save all work as they did. A push swaps two cells (`plateMove`), then calls `trapIndex()` and `invalidateFloorCache()`.
- **The one thing added to `movePlayer`:** it leaves the way the player is pressing this frame in `_pIntX`, `_pIntY` (a unit vector, zero when he is not pressing). `plateLean` reads it. Nothing in how the player moves has changed.
- **Slow frames:** on a 30 frames a second phone a step is longer than the gap to the block, so the player cannot get nearer than the middle of his tile. The lean rule only asks that he is in the near half of the tile, and a test walks the puzzle at 33 ms frames.
- A fortress: the pickaxe, dynamite and a Bruiser's charge cannot break a block (`trapWallLocked`).

##### 25.3 The rest

- **Sound:** `block_push.mp3`, a short heavy scrape (a stand-in made in code), played lower for the reset. A block landing on a plate reuses `plate_click`.
- **Art:** the plates use the imported `plate_idle` and `plate_pressed` (section 24) with a pulsing gold outline that turns green when seated. The block is drawn in code; a Pixellab block can replace it later.
- **`platePlan(room)`** gives the pushes that solve the room from where things stand (null when only a reset will do). The tests use it, and it is handy from the console.
- **Tuning knobs:** `PLATE_PUSH_MS`, `PLATE_SLIDE_MS`, `PLATE_RESET_COST`, `PLATE_GAS_MULT`, `plateCount`, `plateNeedRange`, the unlock 52.
- **Placement** (25 mazes per tier, only this kind open, 2 rooms asked for): 45, 40, 41, 37 of 50 on Tiers II to V. All twelve kinds together soaked in 28 mazes (70 rooms): 0 errors.
- **Not done:** a contract or achievement, block art, a recording of the scrape. Inner walls or more blocks would make harder rooms; that is a tuning step.
- Tests: `tests/plates_blocks.test.js` (16): the real keys and the real `movePlayer` walk the solution in 40 mazes with over a third of the meter left, the push rules, the reset, the save. The Daily maze changes with this step.

#### 26. As built: interaction doors (step 6b)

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
- **Sound:** `door_creak.mp3` (a stand-in made in code, a low rising groan). Row in chapter `SOUNDS`.
- **Tuning knobs:** `HEAVY_DOOR_CHANCE`, `DOOR_TYPES.heavy` (`holdMs`, `noise`).
- Tests: `tests/interaction_doors.test.js` (13). The old framework tests set `HEAVY_DOOR_CHANCE=0` so they still look at open doors. The Daily maze changes with this step.

#### 27. As built: the guarded vault (step 6c)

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

#### 28. As built: contracts and achievements (step 7)

##### 28.1 When a room counts

One event, `trapRoomDone(room)`, fired once a room (`room.done`, saved) from `trapRoomsTick`:

| Room | Done when |
|---|---|
| Treasure hazard (arrow wall, pitfall, fire vents) | The whole prize is taken (`room.cleared`). An Aegis on a prize tile must be taken too (the arrow wall and the vents used to forget it) |
| Shortcut (blades, hinge door, rolling stone) | He walks out by the other door than the one he came in by (`room.crossed`). In and back out the same way, or dying inside, is not a crossing |
| Puzzle room | Solved |
| Guard chamber | He stands in the vault |

Nothing counts in the tutorial or the look-at modes (`?trapdemo=...`).

##### 28.2 Contracts

**Light Foot was retired on 14 Dec 2026** (Alex): with Untouched paying for every kind of room, "done unhurt" was the same contract made easier. Its id is gone from `CONTRACTS`; an old saved run that names it simply drops it. `_runTrapLight` is still counted so saved runs keep their shape.

| Contract | Pays | Needs |
|---|---|---|
| **Untouched** 🕊️ | +90 | An arrow wall, pitfall or puzzle room done **without one mistake** (`trapRoomClean`) |

- A mistake: an arrow plate set off, a pitfall tile broken, a wrong lever, pad or glyph, a reset of the blocks, or any hit. The statue and rune rooms have no wrong move, so unhurt is clean. **The timing rooms (blades, hinge door, vents, the stone) have no mistake short of a hit, so unhurt is clean there too: every kind can pay Untouched (Alex, 14 Dec 2026; it used to exclude them, which read as walking through a trap untouched and getting nothing).** In those rooms Untouched and Light Foot now pay on the same condition.
- **Offered only when a trap room can appear** next run (`needs: 'traps'`, read from `trapKindsOpen()`): never on Tier I or before 8 escapes. Like Tomb Raider, the maze may still not hold the right room.
- The run's counts (`_runTrapClears`, `_runTrapLight`, `_runTrapClean`) are in the run save (`ctrap`).

##### 28.3 Achievements (a new TRAPS tab, 15)

One for each kind (type `trap_<kind id>`): ARROW DODGER, BETWEEN THE BLADES, SURE FOOTED, STONE RUNNER, DOOR DANCER, FIREWALKER, FACE TO FACE, IN ORDER, PERFECT RECALL, RUNE READER, HOPSCOTCH, HEAVY LIFTING. Then **VAULT BREAKER** (reach a vault through its guard chamber), **DUNGEONEER** (10 rooms) and **GRAVE ROBBER** (every one of the twelve kinds, `TRAP_ACH_KINDS`). A new kind needs its row in `ACH_DEFS` and its id in `TRAP_ACH_KINDS` (a test checks both).

- The How To Play screen has a TRAP ROOMS section (Modes tab) and the two contracts in its list.
- Tests: `tests/trap_contracts.test.js` (14).

##### 28.4 Why a contract failed, and the Loud clock (14 Dec 2026)

- The win screen now says why a contract paid nothing, in small text under the red cross (`contractWhy`): LOUD says a noisemaker was carried or how long he stood still; UNTOUCHED says no trap room was cleared, which room had a mistake or a hit, or that he was hurt in a room; LIGHT FOOT says where he was hurt. `_runTrapLog` (saved in the run as `ctl`) holds each room done: name, kind, clean, hurt.
- **Loud used a wall clock.** It measured time since the last tile change, so a pause, the pack open, a tutorial freeze or the phone app sent to the background counted as standing still, and any of them over 3 s failed the contract. It now counts game time with no ground covered (`_loudAcc`, reset by real movement). The Minotaur's own "how long has he been still" clock (`playerStillMs`) is unchanged.

#### 29. The whole-game check (12 Dec 2026)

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

### ENDLESS_CLIMB_DESIGN

*The Endless Climb (design)*

**Status: written 13 Dec 2026. Steps 1 to 3 are built: the speed ceiling (section 11), the pressure framework (12) and all thirteen pressures (12 to 16), with a whole-game check (17), and step 4, the milestones (18). Steps 5 to 8 (the Siege rework, player growth, multiplayer) are design only.**

#### 1. The goal and the problem

Hornfall is meant to get harder and harder without end, and later to have Minotaur players and adventurer players against each other. A game like that is complete when the climb never goes flat and never becomes impossible, and when there is always a number to chase.

**Speed cannot be the lever.** The player walks at `PSPEED` 4.2 tiles a second (a speed powerup doubles it, the Fleet Foot perk adds 30 percent). Once a hunter is faster than that there is nothing left to play, only luck.

##### 1.1 What the code does now (read 13 Dec 2026)

| Part | What happens | Where |
|---|---|---|
| Tiers | Five tiers, one step every 5 escapes. `TIERS` holds hunter step time, hunter count, doors. Tier V is 260 ms a tile and 4 hunters. | `TIERS`, `getTier` |
| Hunter speed | Step time is tier time times the variant. Classic is 1.1, Tactician 1.0, Blind One 1.25, Bruiser 1.35, **Scout 0.72**. At Tier V a Classic is 286 ms, 3.5 tiles a second (83 percent of the player). The Scout is 187 ms, 5.3 tiles a second: faster than the player, held back only by half damage. | `VARIANTS`, `makeEnemy` |
| Maze | Grows every 5 escapes to a cap of 87 by 67, reached at escape 20. | `updateMazeSize` |
| After 25 escapes | **Nothing grows.** One of five rites is picked by `totalRuns % 5`: fading light, veiled mines, twin wardens, swift death (15 percent faster), sealed exit. | `ASCENSION_MODS`, `activeMod` |
| Endless Siege | No exit. Starts at Tier III pace. **Every 30 s all hunters get 6 percent quicker** (twice as often if you stand still), down to 45 percent of their start time, and hunters keep arriving, up to 7. | `_esQuickens`, `ENDLESS_MAX_ENEMIES` |
| Warden | Chooses which variants arrive, from what it has seen the profile do. Variants open at 5, 10, 15 and 20 escapes. | `wardenWeights`, `VARIANT_UNLOCK` |
| Leaderboard | **Local only** (`localStorage`). Endless has its own local board. | `submitLeaderboardEntry` |

##### 1.2 The two flat spots, in numbers

- **Main climb:** from escape 25 the stat curve is finished. Escape 26 and escape 126 differ only in which of five rites is on. This is the flatness the old chapter FEATURES pitch predicted.
- **Endless Siege:** speed is the whole climb, and it walks into the wall. A Classic starts at 429 ms. It passes the player's speed (238 ms) after 10 quickens, about 5 minutes, and reaches its floor (193 ms, 5.2 tiles a second) after 13, about 6.5 minutes. A Scout passes the player after only 3 quickens, about 1.5 minutes. Past that the run is not a skill test any more.

#### 2. Principles (decided)

1. **Speed has a ceiling below the player.** Nothing that quickens a hunter takes it past 92 percent of the player's base speed (step time never under 259 ms, `HUNTER_MIN_MS`). A hunter whose own base is already quicker than that (the Scout on Tier IV and V) keeps its base and is never quickened. Speed stays on the old gentle curve up to Tier V and stops.
2. **Every step adds a different problem, not more of the same one.** A step is something you must change how you play for.
3. **Every pressure is readable and has a counter.** A tell before it bites, and an item, perk, route or habit that answers it. Nothing kills from out of sight with no warning.
4. **Nothing makes a run unwinnable.** Every pressure passes the same never mandatory checks as the trap rooms (spawn reaches the exit, key and every item with the pressure on).
5. **The player grows too.** The climb is not only the maze getting worse. Deeper floors pay more (section 5).
6. **Same for everyone.** Pressures are drawn with `_rand`/`ri`, never `Math.random`, so a restored run and the Daily stay identical.

#### 3. Depth, and the ladder of pressures

**Depth** is how many steps past escape 25 a run is: from escape 25 it is `floor((totalRuns - 25) / 5) + 1`, so the first step is at escape 25, the next at 30, then 35, and so on. Before escape 25 it is 0 and the tiers do the work. (In the Siege, depth is pressures switched on, see section 6.)

A **pressure** is a rule that changes the maze or the hunt. Each has three **strengths** (I, II, III). The ladder is fixed, so every player climbs the same road:

- Each depth step switches on **the next pressure in the list**, at strength I.
- At most **three pressures are on at once**. A fourth takes the place of the oldest.
- When the list ends it starts again with each pressure one strength higher (I to II to III), then loops with seeded combinations at strength III. Ten pressures at three strengths is 30 steps, 150 escapes of distinct content before any repeat.
- A new step is announced with a banner and one line saying what changed and what answers it.

##### 3.1 The pressures (first draft, to tune)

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

#### 4. Milestones

A big number is not an ending, but it can be a destination. Named banners at **escapes 25, 50, 75, 100 and then every 50**:

- 25: **THE DEEP** (the climb past Tier V begins; shows once, explains depth and pressures).
- 50, 75, 100 and on: a banner, a gold bonus, a **title** the profile carries (shown on the profile and the leaderboard), and an achievement.
- The leaderboard shows **Depth** next to score, so a long careful climb and a fast one are both visible.
- **Optional, later:** a named hunter at 50 and 100 (the Warden itself) that uses the profile's own habits. Not needed for the game to be complete. Decide after the ladder is played.

Titles are Alex's to name. Rule: nothing from another company's settings.

#### 5. The player grows too

Unlimited pressure with a fixed player is attrition. So deeper floors pay more:

- Gold from piles and vaults rises 8 percent per depth step, capped at 3 times.
- Check `PERM_PERKS` caps in the shop: if they top out before escape 50, add a late tier of perks that need depth to buy.
- A pressure's counter (lamp, scroll, stun weapons, mine detect) appears more often when its pressure is on, so the answer is findable.

#### 6. Endless Siege

Today the Siege climbs by speed alone (section 1.2). New rule:

1. **(Built, section 11.)** Hunter quickening stops at the speed ceiling (section 2). The 0.94 step every 30 s stays, but the floor is `HUNTER_MIN_MS` (259 ms). The Siege runs at Tier III pace, where a Scout starts at 281 ms, so it quickens to the same ceiling. A Classic reaches that after 9 quickens, about 4.5 minutes, and stops. The slow variants (Bruiser, Blind One) stop at the same ceiling, so late in a Siege they move at about one pace and are told apart by what they do.
2. After that, **every 90 s a pressure from the ladder switches on** (same order, strength I, at most three at once, camping still doubles the clock).
3. Score stays seconds survived. A second number, **pressures survived**, is shown with it.

This keeps the Siege tense for longer than 6 minutes without making it a speed race.

#### 7. Multiplayer: the path

Hunter Mode already lets a person play the Minotaur against an AI adventurer. The ladder below goes from cheap and safe to expensive.

| Step | What | Needs a server? | Notes |
|---|---|---|---|
| A | **Share codes.** Daily seeds and any run's seed as a short code or link (`?seed=...`). A friend plays the same maze. | No | The game is already deterministic by seed, which is how Daily works. |
| B | **Trail Hunt.** Record a run's path (about 4 samples a second, a few KB). Another player plays the Minotaur hunting that recorded adventurer on the same seed. Score is time to catch. | No (the record travels as a code) | Honest limit: the recorded adventurer cannot react to you. It tests how well you predict a human's route, and it is a real puzzle, but it is not a live duel. |
| C | **Shared leaderboard and run store.** Daily, Depth, Endless on one board. | **Yes** (small hosted store) | The local-only boards cannot be compared. This is also where cheating starts: decide how much to trust a score. |
| D | **Live match, adventurer vs Minotaur.** | **Yes** (relay plus rules for who is right) | The game runs by frame time in floats, so exact lockstep is risky. Likely one client is authoritative. Treat as research first. **Designed on 14 Dec 2026, now a four against four team mode with a merchant between rounds: chapter `MULTIPLAYER_DESIGN`.** |

**Alex decides:** which hosted store (C), and whether D is wanted at all before the single-player ladder has been played.

#### 8. Build order and model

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

#### 9. Rules for whoever builds it

- Every new random draw uses `_rand`/`ri`. A pressure's state goes into `saveRunState` and back, with a test.
- A pressure never opens or closes a route in a way that fails the never mandatory check. The audit script from the trap rooms is the model.
- No pressure acts without a tell. A test per pressure checks the tell comes first.
- Ids of pressures, titles and milestones are saved on profiles: never rename.
- Update chapter `FEATURES`, chapter `SOUNDS` (new tells need sounds, stand-ins first) and this doc in the same commit as the build.
- No em or en dashes in anything the player reads or in docs.

#### 10. Open questions

1. Should the Scout stay faster than the player? (Today it is, with half damage.)
2. Is three pressures at once right, or should it be two?
3. Decided 13 Dec: all 13 pressures stay. More can be added later.
4. Titles for the milestones.
5. Which hosted store, if any, for shared boards.
6. Whether a named boss at 50 and 100 is wanted.
7. In the Siege, should the slow variants (Bruiser, Blind One) keep their slowness by flooring at a share of their own start time instead of the shared ceiling?

#### 11. As built: the speed ceiling (step 1, 13 Dec 2026)

In `labyrinth.html`, just above `makeEnemy`. Tests: `tests/speed_ceiling.test.js` (6).

- `HUNTER_MIN_MS = 259`. `hunterBaseMs(variant)` is tier time times the variant. `hunterFloorMs(variant)` is the smaller of that and 259. `hunterQuickened(variant, ms)` clamps a quickened step time to the floor. **A new thing that speeds a hunter up must go through `hunterQuickened`.**
- **With no rite, nothing changed:** every hunter has exactly its old tier speed (tested for all five tiers and variants).
- **Swift Death** is clamped. On Tier V a Classic goes from 286 to 259 ms (it was 243), a Tactician from 260 to 259 (it was 221), a Bruiser to 298 and a Blind One to 276 as before, and the Scout stays at 187 (it was 159). Its line now reads "hunters move up to 15% faster".
- **Endless Siege:** the floor of a quicken was 45 percent of the start time (a Classic ended at 193 ms, 5.2 tiles a second). It is now the ceiling: a Classic rests at 259 ms after nine quickens, about 4.5 minutes, and every variant stays slower than the player for the whole siege. Late arrivals inherit the quickens down to the same ceiling. Until section 6 step 2 is built (pressures in the Siege), the Siege after 4.5 minutes climbs only by hunters arriving (up to 7).
- **Left alone:** Hunter Mode (the person is the Minotaur, its own 45 percent floor), the tier table, the player's speed, the Daily.
- **Not decided:** whether the Scout should stay faster than the player on Tier IV and V (open question 1).

#### 12. As built: the pressure framework and the first five (step 2, 13 Dec 2026)

In `labyrinth.html`, the block headed `PRESSURES`, where the Ascension rites were. `ASCENSION_MODS` and `activeMod` are gone. Tests: `tests/pressures.test.js` (19).

##### 12.1 What the player gets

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

##### 12.2 The five, with strengths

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

##### 12.3 The framework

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

##### 12.4 Checked

- Full suite. Old rite tests in `tests/roadmap.test.js` were replaced by `tests/pressures.test.js`.
- A soak of the real loop: 36 runs at 18 escape counts from 25 to 300, about 58,000 frames, a wandering player, **a save and restore in the middle of each**: the pressure record came back identical every time, the route check held, nothing in the Crash Log.
- Phone-size looks at the opening lines and the status bar with three marks and five hunters.
- **Not checked by a person:** how the first 25 escapes past Tier V feel. `PRESSURE_STEP` (5), `PRESSURE_MAX_ON` (3) and each strength table are single numbers.

##### 12.5 Rules for the next pressures

- A new one is `registerPressure` plus `pressureOn('id')` where it acts. Give it an `order` from section 3.1.
- The id is in run saves: never rename it.
- It needs a warning before it bites, a `counter` line, a test, and (if it changes routes) a call to `pressureRouteOk`.
- Random draws at build time use `_rand`/`ri`.

#### 13. As built: Fog of Memory and Quiet Feet (step 3, first two, 13 Dec 2026)

Tests: `tests/pressures_fog_quiet.test.js` (10). The ladder table in section 12.1 shows where they fall.

##### 13.1 Fog of Memory (`fogmem`, order 3)

- The grey plan of what he has seen (the line of sight memory, `_seen`) **forgets a tile 40 seconds after he last saw it** (25 at strength II, 15 at III).
- **The warning:** a tile fades through the last 30 percent of its life (`FOGMEM_FADE`), so the far end of the plan dims before it goes black. The remembered exit square fades with its tile.
- **The answer:** look again. Anything in sight is stamped fresh every frame, so where he stands never fades.
- The clock is play time (`p.st.ms`), so a pause forgets nothing.
- **Saved:** every remembered tile's age goes in the run save as one base 36 digit of its life (one character a tile, beside the plan itself). After a restart the fading goes on where it was. A save with no ages counts everything as just seen.
- `_seenAt` (when each tile was last seen) is stamped in `losCast` whether or not the pressure is on; `fogMemSweep` runs twice a second; `fogMemAlpha(k)` is what the fog draw asks.
- **Limits:** it only acts with walls blocking sight (the default). The old round light keeps no plan, and Ironman has no memory at all, so there is nothing to forget. **The map scroll powerup from section 3.1 is not built**: the answer today is to look again.

##### 13.2 Quiet Feet (`quiet`, order 4)

- A hunter's sound (`minoSoundTarget`, 16 tiles) and the screen shake (`RUMBLE_TILES` 12 of walking, 9 for a Scout) both start from **a half** of that distance (a third at II, a fifth at III).
- Floors: the sound range is never under 3 tiles and the shake never under 1.5, so a hunter on top of you is always heard and felt.
- **The answer:** the DANGER NEARBY warning (8 tiles of walking) and IT IS CLOSE (3) are untouched. At strength I the shake now starts at 6 tiles, inside the warning.
- **Honest limit:** the danger music from chapter `SOUNDS` still comes in when a hunter with your scent is within 12 tiles of walking. Quiet Feet does not change that, so music can give away a hunter that is on your trail. If that feels wrong, `DANGER_MUSIC_ON` can be scaled by `quietMult()` in one line.
- No state, nothing saved.

##### 13.3 Checked

- Full suite. The soak from section 12.4 again with drawing on: 38 runs at 19 escape counts, about 62,000 frames, a save and restore in each, no errors. It found that a saved age did not round-trip exactly (fixed: rounded, not floored).
- A phone-size look at the plan fading toward its edges.
- **Not checked by a person:** whether 40 seconds feels fair, and how Quiet Feet sounds, since the hunter's sound is judged by ear.

#### 14. As built: the Hound and Famine (step 3, second pair, 13 Dec 2026)

Tests: `tests/pressures_famine_hounds.test.js` (12).

##### 14.1 The Hound (`hounds`, order 7): changed from the design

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
- **Sound:** `hound_howl.mp3`, a stand-in made in code, row in chapter `SOUNDS`.
- In a simulation of ten 90 second runs with a player walking with purpose, it howled in seven. In the wandering soak it howled 3 times in 38 runs.
- **Tuning knobs:** `HOUND_TRAIL`, `HOUND_SEEK`, `HOUND_NOSE`, `HOUND_HOWL_MS`, `HOUND_STUN_MULT`.

##### 14.2 Famine (`famine`, order 8)

- When the maze has been stocked, each **gold pile and boon on the open floor** is kept with a chance of 60 percent (40, then 25). **Vault gold is worth 1.5 times as much** (2, then 2.5).
- Not touched: weapons and tools, the exit key, the rare Aegis, every trap room's prize (it is paid for in risk), the number of vault piles.
- It is applied last (`famineApply`, after the powerups), with `_rand`, so nothing else in the maze moves (tested against the same seed without it).
- **The warning is the shop.** New for every pressure: **the shop now shows the run to come**, "NEXT RUN, DEPTH 6: Quiet Feet, The Hound, Famine", and on the first escape count of a step a second line with the new pressure's rule and its answer (`pressureShopLines`, the `shopPressure` box above the contracts).
- No state, nothing saved (the items are in the run save as they are).

##### 14.3 Checked

- Full suite; the soak of sections 12.4 and 13.3 again (38 runs, about 62,000 frames, save and restore in each, no errors).
- Phone-size looks at the shop box and the Hound's ring.
- **Not checked by a person:** whether the Hound is fair or frightening, how the howl sounds, and whether Famine at 40 percent less is felt at all.

#### 15. As built: Moving Exit and the Warden's Memory (step 3, third pair, 13 Dec 2026)

Tests: `tests/pressures_exit_memory.test.js` (12).

##### 15.1 Moving Exit (`movexit`, order 9, two strengths)

- **The exit is locked** (the run is always keyed, as with Sealed Exit). **When he takes the key the exit moves far off.** At strength II it moves **once more, the first time he comes within 8 tiles of it** (`MOVEX_NEAR`), and then stays.
- **Where to:** floor he can walk to from where he stands **with every trap room shut**, outside the vault, not on an item or a mine, at least 18 tiles (or 35 percent of the maze's width) from him and 12 from where it was. One of the farthest third. If the maze has nothing that far it settles for less, and with nowhere at all it stays (`exitMoveSpots`, `exitMove`).
- **Told:** "THE EXIT HAS MOVED: IT LIES TO THE NORTH EAST" (after the key's own line), the grinding door sound, and **an amber arrowhead beside him pointing to it for 10 seconds** of play (`MOVEX_MARK_MS`).
- **Saved:** how often it has moved and the clock (`p.st`); the exit's place was already in the run save. After a restart on strength II the second move still comes.
- The exit is only a floor tile and everything that uses it reads `EXIT` live (the Tactician's sealing, guard posts, the pace line), so nothing else had to change. The player to exit path cache is dropped on a move.
- **Audit:** 150 generated mazes with trap rooms, heavy doors and guarded vaults, both moves in each: 300 moves, every one landed on open floor reachable with all rooms shut, the nearest 49 tiles from him.
- **Not done:** a third strength. The pace ghost still measures against the first exit.

##### 15.2 The Warden's Memory (`wmem`, order 10): changed from the design

**What the design missed:** the maze is new every run, so "the route you took last run" has no tiles to be drawn on. A route is therefore kept as **sectors**: the map cut 8 by 6 whatever its size (`wmemSector`).

- At the end of every normal run (escape or death) the sectors he passed through go on the profile, newest first, three kept (`lastRoutes`, written in `foldWardenStats`). Recording is always on, so a profile has routes by the time the pressure arrives.
- With the pressure on, **a hunter with nothing to hunt picks 65 percent of its patrol targets from the sectors of his last run** (two runs at II, three at III), `wardenMemPick`, asked by all four places a patrol target is chosen.
- **The warning:** the floor of those sectors carries faint amber marks (`pressureDrawWorld`, a new world space hook drawn over the floor and under everything else).
- **The answer:** cross the map another way.
- **Saved:** the marked sectors are fixed when the run starts and kept in the run save, so a suspended run does not change when another run ends.
- **Honest size of it:** a hunter only patrols until he first comes within 12 tiles of you; after that it hunts. So this changes where you are likely to be found first, and no more. On a profile with no run recorded yet it does nothing.

##### 15.3 Checked

- Full suite; the soak of section 12.4 again (38 runs, about 62,000 frames, a save and restore in each, no errors); the Moving Exit audit above.
- A phone-size look at the marked floor, the arrowhead and the toast. A first arrow drawn as a text character read badly, so it is a drawn shape.
- **Not checked by a person:** whether the second move feels cruel or fair, and whether the floor marks are noticed at all.

#### 16. As built: Shifting Walls and Lockdown (step 3, last pair, 13 Dec 2026)

Tests: `tests/pressures_walls_lockdown.test.js` (14). Both are safe by how they are made, not only by a check.

##### 16.1 Shifting Walls (`walls`, order 5)

- **A piece of wall between two corridors slides open, and later shut again, on a clock.** One piece every 45 seconds (two pieces every 30, three every 20), staggered.
- A piece is a 2 by 2 block of wall chosen by the same test as a secret door: two wide floor on both sides (so a hunter fits), both sides already part of the maze, and a walk round of at least 16 tiles. It keeps clear of secret doors, trap rooms, the vault, the start and the exit (`wallsPick`).
- **Why it cannot cut him off: every piece starts shut.** Shut is the maze exactly as it was made, which was already checked. Opening can only add a way. Shutting only returns to the made maze. It asks `pressureRouteOk` before shutting all the same, and stays open if that ever said no.
- **It never shuts on anyone or anything:** not while he or a hunter is within about a tile of it, nor on an item, a boon, a mine or the exit (`wallsCellsFree`). It waits, still glowing, and tries again.
- **The warning:** for 3 seconds before it moves, a low grind from where it is and an amber glow on the piece (`wallsDraw`). The answer on the screen: "a way that opens for you opens for them".
- **Saved:** every piece, open or shut, its clock and its glow (`p.st.segs`). The grid with an open piece is in the run save as it is.
- **Older saves:** a pressure may now give `noSave(p)`, called when a run save has no record of it. Walls and Lockdown use it to drop the pieces picked for the maze that restore throws away. Without it, pieces from one maze would have moved walls in another.
- A Bruiser or dynamite can break part of a shut piece. That is as before; when the piece next shuts it is whole again.

##### 16.2 Lockdown (`lockdown`, order 6): changed from the design

**The design said doors shut and open only by a hold, as heavy doors do.** A heavy door is a wall to the hunters. Gates like that across the corridors would have fenced the hunters into pens until he let them out, which makes the run easier. So:

- **A gate bars him only.** The grid is never changed. The hunters walk through (the gates are the Warden's), and sight and shots pass the bars. Since nothing is ever walled, nothing can be cut off: a gate costs time, with his back to the maze.
- 60 seconds into the run (45, then 30) **a bell rings twice and "THE GATES ARE FALLING" shows; 4 seconds later** 4 gates (6, then 8) fall across straight pieces of two wide corridor (`lockPick`: wall at both ends, the same on both sides, 12 apart, clear of rooms, the vault, items, the start and the exit).
- Before they fall, each gate's place is marked on the floor (a dashed square, flashing once the bell has rung), so they can be learned.
- **He lifts a gate by holding interact beside it for a second**, the heavy door hold with its creak and its small noise (`DOOR_TYPES.gate`, `lockGateNear` feeds `trapDoorNear`). Then it stays up for the run.
- A gate he is standing under waits until he is clear. A blink does not land on a fallen gate.
- The player's own walkability is now `pwk(r, c)`: `wk` and not a fallen gate. Only `movePlayer` asks it.
- **Saved:** the phase and every gate (`p.st`); the bars are back before the first frame after a restart.

##### 16.3 Also changed

- `pressureStock()` is the one place the pressures put things in a finished maze (gates, wall pieces, then Famine), last, so nothing else shifts.
- A moved exit never depends on an open wall piece (`exitMoveSpots` counts every piece as shut).

#### 17. The whole-game check of the pressures (13 Dec 2026)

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

#### 18. As built: milestones (step 4, 13 Dec 2026)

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

### XRAY_DESIGN

*HORNFALL: X-ray sight*

Status: built 13 Dec 2026 on branch `xray`. Alex's answers: X-RAY shows Minotaurs; the stone is a carried item; no unlock (a perk lasts one run and 250 gold is the gate); the names stand.

#### What it is and why
Two ways to see past walls, which until now always blocked sight completely.
- A **bought upgrade** that shows faint shapes of what is behind walls.
- A **found item** that, for 10 seconds, removes the walls from his sight altogether.

Walls blocking sight is what makes the maze frightening, so both are kept dear: the upgrade is the most expensive perk in the shop, and the item is rare and brief.

#### The bought upgrade: X-RAY (250 gold)
- A permanent perk like LANTERN, bought once. The dearest perk (ARMORER is 160 now).
- Inside his normal light radius, things behind walls show as faint grey shapes: **Minotaurs and items** (weapons, gold, key, the exit).
- The maze itself is not shown. Tunnels behind a wall stay as they are now: dark if never seen, dim memory if seen. He sees a grey horned shape moving, not the path it is on.
- Shapes are about 35 percent strength, grey, no colour, no detail. A Minotaur's kind cannot be told apart. Anything in true line of sight draws as normal.
- Reach is his light radius, so LANTERN and a torch extend it, and FADING LIGHT shrinks it.
- It does **not** show mines (that stays SIXTH SENSE, 150), hidden traps, or what is inside a sealed trap room.

#### The found item: SEEING STONE (placeholder name)
- A one-use item that goes in the hotbar like a noisemaker. He chooses when to use it.
- For 10 seconds, sight ignores walls: everything inside his light radius draws fully lit, tunnels, items and Minotaurs, as if no walls stood between.
- This is the old round light the game already has, switched on for a moment, so it is cheap to build.
- Everything seen in those 10 seconds is added to his memory. When it ends, those tunnels turn to the usual dim grey memory, and sight goes back to normal, or to X-RAY shapes if he owns the perk.
- A thin bar counts the 10 seconds down. The last 2 seconds flicker so the end is not a surprise.
- Rare: at most one in a maze, in about 1 maze in 3. It counts as an item for FAMINE. In the Daily its place comes from the day's seed.
- Carried out of the maze unused, it is kept like any other device.

#### How it meets the other systems
- **Ironman:** has no memory, so after the 10 seconds the tunnels go black again. The perk works the same there.
- **FOG OF MEMORY:** tunnels learned by the stone fade on the same clock as any other memory.
- **VEILED MINES, SIXTH SENSE:** unchanged. Neither X-ray shows mines.
- **Hunter Mode:** not offered. The Minotaur has no fog there.
- **The Blind One, sound:** nothing changes. X-ray is sight only and makes no noise for a Minotaur to hear.
- **Old round light setting (pause, SIGHT):** with that setting walls never block sight, so both do nothing. The shop says so and the stone does not spawn.
- **Save:** the 10 second clock is saved with the run.

#### Sounds (stand-ins made in code until recorded)
- `xray_on`: a rising glassy tone when the stone is used.
- `xray_off`: the same falling, at the end.

#### Decisions
- X-RAY shows Minotaurs as faint grey horned shapes (Alex, 13 Dec 2026).
- The stone is picked up, sits in the hotbar, is used when he chooses, and an unused one is banked in the stash like any item and can be brought into a later run (Alex).
- No unlock. Every shop perk lasts one run, so 250 gold each run is the cost (Alex).
- Names X-RAY and SEEING STONE kept (Alex).
- With the round light (EASY, see chapter `DIFFICULTY`) neither exists: X-RAY is not in the shop and no stone is laid.

#### As built
- `xrayList()` works out what shows; `drawXray()` paints it on the fog layer, with the stone's countdown bar under the player. Strength `XRAY_ALPHA` 0.38, falling to about a third of that at the edge of the light.
- The stone: `WEAPONS.seeingstone` (`isSeeing`), used through `playerFire`. `_seeingMs` counts down in `seeingTick`; `seeingThrough()` tells `losCast` to let rays pass walls and remember them. It sells for 90 gold.
- It is laid by `seeingStonePlace`, which uses a hash of the finished maze and never the maze's own dice, so no existing maze or Daily changed. About one maze in three, never two, never in the tutorial.
- Run save key `sg`. Icon `sprites/icons/seeingstone.png` (drawn in code, replace at will). Sounds `xray_on`, `xray_off` are stand-ins.

#### Rules to remember
- Anything new that should stay hidden from X-RAY must be left out of `xrayList()`. Mines and trap rooms are.
- A new way for sight to pass walls goes through `_losThrough` in `losUpdate`, not a second ray caster.
- Do not put `seeingstone` in `ITEM_TYPES`: that pool is rolled with the maze's dice.

#### Build notes (from the design)
- One Fable job: it touches the sight drawing, the shop, item spawning and the run save.
- Tests: shapes only behind walls and only in radius; nothing for mines or sealed rooms; the stone's 10 seconds, the memory it leaves, Ironman, save and restore mid-use, FAMINE count, Daily seed.
- Rows to add to chapter `SOUNDS`, chapter `FEATURES` and chapter `SYSTEMS_CHECKLIST` when built.

#### Not built or open
- Not played by a person. Checked by tests and by pictures at phone size.
- FAMINE does not thin stones (it only thins gold and powerups, like every other item).
- The grey Minotaur shape is one drawn head with horns. A better silhouette could come from the sprite sheets.
- No real recordings for the two sounds.

### STEALTH_DESIGN

*HORNFALL: Stealth (Stealthy, Soft Shoes, Unseen)*

Status: design only, 14 Dec 2026, **except the LISTENING HORN, which is built**. No other code changes until Alex says "go". Alex's answers (14 Dec): the notice ring shows only while the shoes are on; Soft Shoes cost gold each run; Stealthy is the level-up unlock; a stealthy Hard mode is welcome later. Light Foot was retired the same day (Unseen takes its place as the "do not be spotted" contract).

#### What it is and why
A way to play the maze by not being found, not only by outrunning or stunning what finds you. Today a Minotaur notices him from 12 tiles away (14 for the Bruiser and Scout) through walls, and once it has noticed him it keeps his scent for the rest of the run, until the Shadow powerup clears it. So the only moment stealth can act is **before the first notice**. This design is three small pieces that work together:

- **STEALTHY**: a level-up. Minotaurs notice him from 1 tile closer per stack.
- **SOFT SHOES**: a bought upgrade with a button. For a few seconds he sneaks and the notice range halves.
- **UNSEEN**: a merchant contract for escaping without any Minotaur noticing.

#### As the game works now (so the numbers make sense)
- A hunting Minotaur notices him when the tile distance is at most `vDef.visionRadius` (`dToPlayer<=vr`, in the standard AI step). Classic 12, Bruiser 14, Scout 14, Tactician 12 (plus its own `TAC_REACT` of 5 tiles). Walls do not block it.
- Noticing sets `E.scentR/scentC`. That latch is never cleared by distance or time. Shadow (the powerup) stops new sightings and ignores the scent while it lasts.
- Pressure THE HOUND finds his trail without seeing him (`houndSmells`). Stealth does not stop that.
- The **Blind One** does not see at all. Today it hears every change of tile anywhere on the map, exactly, and standing still is silent. **This design changes that** (below).
- Walking itself makes no noise a Minotaur reacts to. The noises that do are `loudNoise` events (mine 16, dynamite 20, dig 10, trap 14), which pull a Minotaur to a place, not to him.

#### STEALTHY (level-up, permanent)
- Card: STEALTHY, "Minotaurs notice you 1 tile later", up to 4 stacks (12 down to 8). It joins `PERM_PERKS` like SWIFTNESS. In the Daily it is ignored, like every permanent perk.
- It lowers the notice range only. It does nothing about scent, the Hound or the Blind One's hearing.

#### SOFT SHOES (bought each run, gold)
- A one-run perk in the shop like X-RAY. Proposed price 140 gold (X-RAY is the dearest at 250). A shoe button joins the action buttons while owned; a key and a controller button are added to CONTROLS (keys to be chosen at build time, listed in the tutorial text).
- Press: **sneak** for 8 seconds. While on:
  - he moves at 60 percent speed;
  - the notice range is halved, after STEALTHY is taken off: `range = max(3, (base - stealthyStacks) / 2)`. Classic with 4 stacks: 8 down to 4. Never below 3 tiles, so a Minotaur next to him still notices;
  - the Blind One's pinpoint range is cut by the same rule as everyone's, and its general hearing stays on (see THE BLIND ONE below);
  - a faint ring on the floor around him shows the current notice range (Alex: only while the shoes are on). The ring is the point: without it nobody can read stealth.
- After the 8 seconds it recharges for 25 seconds (a thin bar on the button). Both numbers are first guesses to tune.
- The shoes do not mask noise events (a mine or a trap still pulls Minotaurs) and do not clear scent. If a Minotaur has already noticed him, pressing the shoes only slows him down; the button says so (a small "SEEN" mark on it once any Minotaur has his scent).
- A Minotaur that notices him anyway shows a clear cue (a brief red flash on its edge of the screen and a sound), so the player learns what the ring means.

#### THE BLIND ONE (decided 14 Dec 2026, revised the same morning)
Problem (Alex): it hears every step anywhere on the map, so it is always on his trail and a stealth run or the Unseen contract is lost at once. His answer: let it keep a **general sense of where he is** across the whole map, but only **pinpoint** him when he comes close.

Two layers of hearing. Both hear tile changes only; standing still is silent in both. It still has no sight and no scent latch.
- **Pinpoint zone: 14 tiles** (the same as the Bruiser and Scout), put through `noticeRadius(E)`. STEALTHY takes 1 off per stack; the shoes halve it, floor 3. With the shoes and no STEALTHY: 14 down to 7 (Alex first said 8; 7 keeps one halving rule for every kind, and 8 is a one number change). Inside the zone it hears his exact tile and heads for it. **This is the only place it counts as noticing him** (`_runNoticed`).
- **General zone: the whole map.** Outside the pinpoint zone, when he changes tile it hears only the area. Its target is his real tile moved by a random shift of up to **20 tiles** (kept on floor and inside the map). It walks toward that blurred spot. The shift is re-rolled every few seconds, not every step, so it walks with purpose instead of twitching.
- The shoes shrink the pinpoint zone only. The general layer stays on with the shoes (Alex: it still hears the general area), so a Blind One is always loosely drifting his way and never locks on until he walks into the pinpoint zone.
- Without the shoes the rule is the same, with the full 14 tile pinpoint zone.
- This **changes the Blind One for every run**. Today's exact whole-map hearing becomes a blurred one, so it is easier to shake all round. The build measures, over generated mazes, how often it reaches him with and without the shoes, and may offset it (a little more speed) before shipping.
- Other ways weighed and not chosen: a 14 tile hearing range with nothing beyond it (it then wanders blind and is nearly harmless); 14 tiles with the shoes irrelevant to it (the shoes would do nothing against one kind and Unseen becomes a coin toss).
- Its card text changes from "Hears movement across the entire map" to "Hears you moving across the map, but only pinpoints you within 14 tiles. Stand still and it loses you." (How To Play and the variant description.)

#### LISTENING HORN (gold purchase, one run)
Alex's idea (14 Dec): a purchase that improves **your** hearing, beside the shoes and the X-ray, so he can hear Minotaurs beyond the usual range and know when to sneak. Price he set: **200 gold**. Revised: it is **about sound, not arrows**.

What the code does today (`playMinoStep`, `playSoundAt`): every Minotaur step is heard only within **16 tiles**, fading in a straight line and panned left or right. Past 16 tiles it is silent. The Hunter's Eye (110 gold) already gives a red arrow to the nearest Minotaur, so the Horn does not add another arrow.
- Name: LISTENING HORN (the name is one string). Info button: "LISTENING HORN: Hear Minotaurs walking far beyond your normal range, so you know when to sneak."
- **What it does:** Minotaur steps stay exactly as loud as today inside 16 tiles (nothing gets louder up close), and past 16 tiles they carry on as a **faint tail out to about 30 tiles** (tune to the map), still panned to the side they come from. The tail starts at about a fifth of the volume at 16 tiles and fades to nothing at 30, and is **muffled** (a low pass filter, a little more at each tile) so far steps sound distant instead of just quiet.
- It only hears what a Minotaur makes: a Minotaur that stands still is silent, and so is the Blind One when it hears nothing. Wall smashes already carry across the whole map and are unchanged.
- **The cue for sneaking:** the pinpoint range of the Minotaurs is 12 to 14 tiles, so steps that are faint but audible mean it is out past that range. When the steps get as loud as today's, it is close. The sound is the whole signal.
- **Edge dots (optional, small):** each far step it hears also lights one small dot on the screen edge toward it, which fades in half a second. Dots only come from steps beyond 16 tiles, so they never show anything he could not hear, and they are not arrows and do not point at the nearest one. A setting, SOUND DOTS, turns them off (and a player with the sound off keeps them). Alex said "maybe": built in the same job, cut if it looks busy.
- The dots and the faint steps never count as noticing and change nothing about the Minotaurs.
- **Against X-ray (250 gold):** X-ray shows shapes only on the screen; the Horn hears about twice as far as the screen reaches. They do different jobs, so both can be bought. (The first draft greyed the Horn out when X-ray was owned; dropped at the build, because that claim was wrong.)
- Pairs with the Magic Mirror: the Mirror says what is coming, the Horn lets him hear it coming, the Shoes are the answer.
- **How it is built:** `playMinoStep` passes a range of 16 today; with the Horn it passes a second, longer range and the tail shape above. Nothing else in `playSoundAt` changes, so every other sound is unaffected. Needs no new recording: it is the same step files, quieter and filtered.
- **Built 14 Dec 2026** (branch horn-mirror, `tests/horn_mirror.test.js`), ahead of the rest of this doc. As built:
  - Shop item `horn`, 200 gold, one run. `hornOn()`, `minoStepVol(dist,horn)`, `playMinoStepFar`, `hornDotPos`, `_hornDots`.
  - The step volume is the louder of today's curve (silent at 16 tiles) and the tail (0.22 of full at the Minotaur, fading in a line to nothing at `HORN_RANGE` 30). The two cross at about 14 tiles, so **inside 14 tiles nothing changes at all**, and from 14 out the tail carries it. It never gets louder with distance.
  - The tail is low passed: about 1500 Hz at 14 tiles down to 450 Hz at 30.
  - Each far step lights a dot on the screen edge for half a second. Setting GAME, SOUND DOTS: ON or OFF (`SETTINGS.hornDots`). The dots show with the sound muted.
  - Not in Hunter Mode. No new recording. Not yet tuned by ear.

#### UNSEEN (merchant contract)
- "Escape without any Minotaur noticing you." Pays a flat +120 gold, the highest contract.
- Judged by one flag, `_runNoticed`, set the first time any Minotaur gets his scent from sight (and when the Blind One first hears him inside its range and heads to him, and when the Hound howls). It goes in the run save beside the other contract trackers.
- Without stealth tools it is close to impossible, because the range is 12 through walls. So it is **offered only once he owns at least 1 stack of STEALTHY**, which also gives the level-up a purpose. (Open: also offer it when Soft Shoes are in the shop basket.)
- Name check: GHOST REPLAY already exists, so this one is UNSEEN, not Ghost.
- The win screen's "why a contract failed" line (`contractWhy`) says which Minotaur noticed him and roughly where.

#### Rules to remember (for the build)
- One function, `noticeRadius(E)`, replaces the bare `vDef.visionRadius` in the notice test, so STEALTHY, the shoes and the Tactician's close notice all go through it.
- Every place that first sets `E.scentR` from the player calls one helper (`minoNotices(E)`), which also sets `_runNoticed`. A new Minotaur kind must call it.
- A sneak does not change the Minotaurs' own speed or the Minotaur AI's tile steps; only the player's speed and the radius.
- Tests that read `P.speed` or time movement must not meet the shoes: the perk is off unless bought.
- The tutorial gets one line at the first Minotaur if the shoes are owned.

#### Works with the Magic Mirror
chapter `MAGIC_MIRROR_DESIGN` shows the next run's lineup at the merchant. Seeing a Blind One or a Tactician coming is the moment to buy Soft Shoes; the two designs are meant to be sold together.

#### Not built or open
- Whether the ring should also show faintly for a moment after a Minotaur notices him (helps learning). Left out for now.
- Tuning needs real numbers: how often is a run never noticed, with and without the tools? The build should first measure it over a few hundred generated mazes (Minotaur count and spawn by tier) before fixing 140 gold, 8 s, 25 s and +120.
- Hard mode (tunnel sight, chapter DIFFICULTY) pairs well: a narrow view and a visible notice ring. Not decided.
- A model note: this is a **Fable** job (it changes the Minotaur AI's core notice test and adds a button, a ring and a contract); the design chat is Sonnet.

#### Tests planned
- `noticeRadius` for each variant, with 0 to 4 STEALTHY stacks, shoes on and off, floor of 3.
- The shoes: 8 s of effect, 60 percent speed, 25 s recharge, no effect on scent, the SEEN mark.
- The Blind One: pinpoint range 14 (7 with the shoes, floor 3); beyond it only a blurred target within 20 tiles; nothing heard while he stands still; `_runNoticed` set only on a pinpoint.
- LISTENING HORN: Minotaur steps at 16 tiles or closer are exactly as before; between 16 and 30 a faint muffled tail, panned; none past 30; none for a still Minotaur; edge dots only for far steps and off with SOUND DOTS.
- `_runNoticed` set by sight, by the Hound, by the Blind One; kept in the save; UNSEEN pays only when it is false at the win, and is offered only with STEALTHY.
- Controls list, How To Play rows, and the stand-in sounds (noticed cue, shoe press) in chapter `SOUNDS`.

### MINOTAUR_TRICKS_DESIGN

*HORNFALL: four tricks for the Minotaur a person steers (decoy, rubble, stalk, roar)*

Status: **all five steps built, 16 Dec 2026** (roar, stalk and the slots; rubble; decoy; upgrades; the game's own Minotaurs). Not yet played by a person; they follow the build order at the end. Alex said "go" on 16 Dec after answering the open questions below.

#### What it is and why
Alex, play testing Hunter Mode: "I cannot catch the prey on the first round. We need some way to trick human or bot players as the Minotaur." The prey walks 4.2 tiles a second and a Classic 2.3, so a straight chase cannot work; the Minotaur has to cut the prey off, and it has no tool for that. This chapter gives the Minotaur a person steers four tricks, in Hunter Mode and versus, for every kind.

#### Decisions (Alex, 16 Dec 2026)
- **Decoy:** yes.
- **Rubble:** yes, and it **stays**: it does not disappear. 60 seconds before it can be used again, and 3 uses a map.
- **Stalk** and **Roar:** yes, each **once a map**.
- **Every trick can be upgraded**, for more uses and for more power (stronger, or lasting longer).
- **Answers, 16 Dec 2026:** in versus the tricks are **bought** at the merchant. The decoy has 25 s between uses and no limit a map. Rubble is refused where it would cut the exit off, "or make it diggable by hand without a pickaxe, it just takes time": both are taken (see the rules below).
- **Answers, 16 Dec 2026 (second round):** digging fallen rubble by hand takes **8 s a tile** (not the 6 s proposed), and the main game's tier ladder is right as proposed (none in Tiers I and II; Tier III one Minotaur with one trick; Tier IV each has one; Tier V each has two at level 2).
- **The main game's Minotaurs get the tricks too** (Alex, the same day): not at the beginning, only as the game gets progressively worse, and any of them may have any trick, at random. See "The main game" below.

#### The four tricks (level 1)
| Trick | What it does | Uses and wait |
|---|---|---|
| **Decoy** | A false Minotaur of his own kind steps out of him and walks the way he faces for 6 s, following the hall, with footsteps. It cannot catch. Bots take it for a real Minotaur and run from it (it is in what they know, `Wits`), so he can herd the prey onto himself. A person sees and hears a Minotaur. It fades when its time is up or when an adventurer touches it. | Any number, 25 s between (proposed) |
| **Rubble** | The roof comes down in the hall in front of him: the two floor tiles before him become wall, for good. A pickaxe or dynamite can open it again, as any wall. | 3 a map, 60 s between |
| **Stalk** | For 5 s he makes no sound: no footsteps, no dot on a Listening Horn, no bot hears him, and his growls are silent. He is still seen by eye. | Once a map |
| **Roar** | Every adventurer within 6 tiles stumbles: he cannot move for 1 s and stops running. A loud roar is heard by all. | Once a map |

#### Rules that keep it fair
- **Rubble never shuts anyone in.** It is refused ("THE STONE HOLDS") if it would cut any adventurer off from the exit or from the key, cut the Minotaur off from them, fall within 2 tiles of an adventurer, or fall on the exit, a door, the treasure room or a trap room. The check is the same reachability test the maze maker uses.
- **Rubble is real wall:** bots' paths and the Minotaurs' own paths are worked out again when it falls.
- **Rubble can be dug by hand.** An adventurer with no pickaxe can clear a fallen tile by holding INTERACT against it: **8 s a tile** (Alex; a pickaxe takes 2.5 s on any wall). Only rubble, not the maze's own walls. It makes the digging noise, so a Minotaur may hear it.
- **The decoy never catches, blocks or sets off anything:** no mine, no trap, no door. It is a picture, a sound and an entry in what bots know.
- **A roar is not a catch.** One second is enough to close two tiles, not to cross a room.
- **Only a person's Minotaur** had the tricks at first. The game's own Minotaurs got them in step 5 (see "As built, step 5").

#### Where he gets them, and the upgrades
- **Hunter Mode:** all four at level 1 from the first maze, free. After each catch the boon choice also offers one upgrade for a trick (three levels each).
- **Versus:** each trick is bought at the Minotaur's merchant, like Bull Rush and the Tracker's Stone, and the same item bought again is its upgrade (proposed: 150 gold a level). Adventurers can buy their way too, so a free set of four would tilt the round.
- **Buttons:** the tricks sit in the Minotaur's slots (keys 1 to 4 on a PC), each with its count and its wait shown on the slot, as Bull Rush does.

| Trick | Level 2 | Level 3 |
|---|---|---|
| Decoy | lasts 9 s | two at once, 18 s between |
| Rubble | 4 a map | 5 a map, 45 s between |
| Stalk | 8 s | twice a map |
| Roar | 8 tiles, 1.5 s | twice a map |

#### The main game: the game's own Minotaurs learn the tricks
- **Not at the beginning.** Tiers I and II: none. From Tier III each Minotaur in a maze may be given tricks when the maze is made, at random from the four, more of them and at a higher level as the tier and the run number rise (proposed: Tier III one Minotaur in the maze has one trick; Tier IV each has one; Tier V each has two, at level 2).
- **The player is told.** A Minotaur that has a trick shows its small icon by its head, and the maze's opening line names what is abroad ("ONE OF THEM CAN ROAR"), so it is a danger he can plan for and not a surprise death.
- **How they use them** (simple rules, each a number): Roar when it has him and he is within its reach but out of its grasp. Stalk when it has his trail from 8 to 14 tiles off. Decoy when it loses him, sent down the other way. Rubble on a hall between him and the exit it knows, only where the "never shut in" check allows, and never the last way out.
- **Counts and waits are the same** as a person's, so a Tier III maze sees a roar once.
- **It is a rise in difficulty**, so the build measures each tier before and after and the tier numbers above are tuned from that.

#### Rules to remember (for the build)
- One table (`MINO_TRICKS`) holds every number by level; one function (`trickUse(E,id)`) is the only way a trick fires, so the counts and waits hold in every mode.
- The counts and waits are per map and are reset where the grid becomes a new one.
- Rubble goes through one helper that changes the grid, bumps the bots' path version (`Wits._ver`), marks every Minotaur's path stale and recomputes where a Minotaur can go (`computeMinoAccess`).
- The decoy is not in `enemies`: nothing that loops over real Minotaurs may ever see it.
- Never rename `hunterBoons` ids or `VS_ABIL` ids: saves and bots use them.

#### As built, step 1: stalk, roar and the slot bar (16 Dec 2026)
- **One table, one function.** `MINO_TRICKS` holds the numbers by level for `stalk` and `roar` (all three levels are in it already, so the upgrade step only wires them); `TRICK_ORDER` is the order on the bar; `trickUse(E,id)` is the only way one fires. The count and the timer sit on the Minotaur (`E._trk`), which is new with each maze, so a map starts with every trick ready. The clock is `VS.t` in versus and `TRK.t` in Hunter Mode (`trkNow()`).
- **Who has them.** Hunter Mode: both at level 1, free, from the first maze (`E.abil` is set in `setupHunterRun`). Versus: bought at the merchant for 150 gold each (`VS_ABIL` ids `stalk` and `roar`, `bot:false`: bot Minotaurs get none yet), for that round like the other abilities. Nothing for a Minotaur the game steers. `minoSideE()` is the Minotaur this device steers, in either mode.
- **The bar in Hunter Mode.** Until now Hunter Mode showed the prey's empty hotbar. It now shows the Minotaur's slots the way versus does: its tricks, then CHARGE (the INTERACT button still charges). A Minotaur with more than five things to use gets a longer bar; keys 1 to 9 press the slots. In Hunter Mode the Tactician's mine slot is left out (it lays no mines by hand there).
- **Stalk** (5 s, once a map): no step sound (`playMinoStep(r,c,E)` returns at once), no growl, snort or roar (`minoVoice`), no dot on an adventurer's Listening Horn (the dots come from the step sound), and no bot hears it (`Wits.minos` skips a stalking Minotaur; it is still seen by eye). In **Hunter Mode the prey has no ears** (it notices by sight at 8 to 12 tiles), so stalking there cuts that range to 60 percent (`TRK.SIGHT`); this is the one place the build differs from the table above. The person steering sees his Minotaur drawn faint. A roar ends a stalk.
- **Roar** (6 tiles, 1 s, once a map): every adventurer in the maze within 6 tiles of the middle of the Minotaur, through walls, gets `_stumbleMs`: `movePlayer` does nothing for him (no walking, no running) until it runs out, and he is drawn with a dizzy mark. A ring spreads from the Minotaur. It is **heard by all**: in versus every bot learns where it stands (`Wits.minos`), in Hunter Mode the prey learns it too (`_preyKnownER`). It is not a catch.
- **Not before the hunt begins.** In versus the tricks refuse during the head start ("NOT BEFORE THE HUNT BEGINS"); a spent one says so; a slot shows its seconds while on and SPENT after.
- Tests: `tests/mino_tricks.test.js` (13). Not yet played by a person.

#### As built, step 2: rubble (16 Dec 2026)
- **What falls.** The two floor tiles just in front of its body, the way it faces (four ways, `rubbleCells`), become wall. They are kept on the grid itself (`grid._rubble`, a Set of `r*COLS+c`), so a new maze has none, and are drawn as a heap of stones over the wall (`rubbleDraw`).
- **Numbers** (`MINO_TRICKS.rubble`): 3 a map and 60 s between at level 1 (4 a map at level 2; 5 and 45 s at level 3). A refusal spends nothing and starts no wait. Free in Hunter Mode; 150 gold at the versus merchant (`VS_ABIL` id `rubble`).
- **Where it is refused** (`rubbleWhyNot`, the toast says which):
  - "NO HALL TO BRING DOWN HERE": the two tiles are not both floor, the hall is wider than two (a tile beside the pair is not wall, so it would not close it), or the hall ends right behind the pair.
  - "TOO CLOSE TO AN ADVENTURER": an adventurer within 2 tiles of either tile.
  - "THE STONE HOLDS": the exit, a trap room, the vault and the ring around it, a fallen gate, another Minotaur, or anything lying there (an item, a powerup, a trap or mine: nothing is buried); and wherever it would shut someone in.
- **Never shut in.** With the two tiles taken as wall, a flood from each adventurer must still reach everything it reaches now of: the exit, the key (a locked exit), every other adventurer and a captive's cell. A flood of the corners a Minotaur can stand on, from each living Minotaur, must still touch each of those too. If any is lost, it is refused. The test tries every corner and facing of four mazes against floods written in the test itself: none allowed where it cuts someone off.
- **One helper changes the grid** (`rubbleChanged`): the floor caches, the bots' path version (`Wits._ver`), the prey's path, every Minotaur's path and `computeMinoAccess`.
- **Dug by hand.** An adventurer with no pickaxe who presses INTERACT facing a fallen tile clears it in 8 s (`RUBBLE.DIG_MS`), held like a pickaxe dig, with the dig's noise when it gives. Only rubble: bare hands do nothing to the maze's own walls. A pickaxe digs it in its own 2.5 s; dynamite and a Bruiser's charge open it as any wall.
- **Not built:** bots do not dig rubble by hand (they walk round it, which the rules guarantee they can). In a saved main game run rubble would come back as plain wall (it matters only once the game's own Minotaurs use it, step 5).
- Tests: `tests/mino_rubble.test.js` (8).

#### As built, step 3: decoy (16 Dec 2026)
- **What it is.** A copy of the Minotaur (its kind, its weapon, its pace) made by `makeEnemy` but kept in its own list (`DECOY.list`, asked for through `decoyLive()`, emptied when the grid is a new one). It is **never in `enemies`**, so it catches no one, blocks nothing and sets off no mine, trap or door, and no code that loops over real Minotaurs sees it.
- **How it walks** (`decoyTick`, `decoyNext`): it starts on his corner and steps the way he faces. Straight on while it can; at a wall it takes a side hall (either, by chance); in a blind hall it turns back. Each step plays a Minotaur footstep, so it is heard, and it lights a Listening Horn's dots as a real one does.
- **Numbers** (`MINO_TRICKS.decoy`): it lasts 6 s, 25 s between, any number a map (level 2: 9 s; level 3: 18 s between and two step out, the second walking the other way). Free in Hunter Mode; 150 gold at the versus merchant (`VS_ABIL` id `decoy`).
- **It ends** when its time is up, when an adventurer comes within 1.1 tiles of it, or if its sender is slain. It fades over 350 ms.
- **Who is fooled.** Versus bots: `Wits.minos` lists a walking decoy with the real Minotaurs, seen or heard, so every rule that minds a Minotaur minds it (they flee it and walk round it). The Hunter Mode prey: `decoyFools` hands `huntPreyInput` a decoy in its sight in place of the hunter, unless the real one is nearer and also in sight. A person sees and hears a Minotaur.
- **The sender sees it faint** (55 percent), so he knows his own trick; adventurers see it whole. (This also fixed step 1: a stalking Minotaur is now truly drawn faint for the one who steers it. The sprite set its own alpha, so the first try did nothing.)
- **A tell that remains:** the screen's rumble and the heartbeat of an adventurer follow real Minotaurs only, so a decoy does not shake the screen. A sharp person can learn that.
- Tests: `tests/mino_decoy.test.js` (8).

#### As built, step 4: upgrades (16 Dec 2026)
- **The level** of a trick is read in one place (`trickLv(E,id)`, 1 to `TRICK_MAX_LV` 3): `E.trickLv[id]` if set, else the number in `E.abil[id]`. The numbers of each level were in `MINO_TRICKS` from step 1; `TRICK_UP` holds a line of words for each level.
- **Hunter Mode.** After a catch the boon screen shows the three boons and **one trick upgrade** (`hunterTrickOffer`: a trick, by chance, not yet at level 3; none when all are). Picking it pushes `up_<id>` onto `hunterBoons` (new ids; `swift`, `reach` and `slow` are unchanged). The level is 1 plus those (`hunterTrickLv`), set on the Minotaur in `setupHunterRun`, so it holds for the rest of the hunt and through a retry.
- **Versus.** A trick bought again is its next level: 150 gold each (`TRICK_COST`), three at most. `me.abil[id]` is the level (a number) for tricks and `true` for the older abilities, which are still bought once. The merchant's button shows the level and what the next one gives. Like every ability it is for that round only.
- Tests: `tests/mino_upgrades.test.js` (5).

#### As built, step 5: the game's own Minotaurs (16 Dec 2026)
- **Main game, by tier** (`trickTierPlan`, dealt by `trickDeal` at the end of `initGame`, with its own dice so the maze of a seed is unchanged): Tiers I and II none; **Tier III** one Minotaur of the maze has one trick; **Tier IV** each has one; **Tier V** each has two at level 2. Which tricks: by chance from the four. Never in the tutorial; Hunter Mode and versus deal none this way.
- **The player is told.** 1.5 s into the maze a line names what is abroad ("ONE OF THEM CAN ROAR", or "THEY CAN ROAR, STALK IN SILENCE AND SEND A DECOY"; `trickSayLine`), and a Minotaur that has tricks shows their pictures over its head whenever it is in sight (`trickDrawIcons`). A roar that catches him says "THE ROAR STAGGERS YOU".
- **When it uses them** (`trickAI`, looked at every 300 ms; every number is in `TRICK_AI`). Counts and waits are a person's (`trickUse`).
  - **Roar:** it has him, and he is from 2.5 tiles off to half a tile inside the roar's reach.
  - **Stalk:** it has his trail from 8 to 14 tiles off.
  - **Decoy:** the moment it loses him (5 tiles or more off), sent the other way; and, on the hunt, from 6 to 16 tiles off, one that walks ahead of it. (The second rule was added after the first measure: by the first alone no decoy was sent in 42 runs, because a Minotaur of the main game seldom loses a trail.)
  - **Rubble:** it has him from 4 to 14 tiles off and knows the exit (in versus, only once the Minotaurs know it). It looks every way from its corner, every 1.5 s, for a fall that `rubbleWhyNot` allows and that adds 8 tiles or more to his walk to the exit (`trickRubbleWorth`). It is the rarest of the four.
- **Versus bots** buy tricks at the merchant like a person (`VS_ABIL` rows are `bot:true`; `VS_BOT_ABIL` lists one for each kind, second in its list: Classic and Bruiser roar, Tactician decoy, Scout and Blind One stalk) and use them by the same rules. A bot now buys its trick before its second ability, so most carry a trick in place of Bull Rush or Far Sight. Measured over 5 bot matches (20 rounds, 80 adventurers) against the old lists: captures 44 to 62, escapes 44 to 31, rescues 8 to 13; the bots roared 24 times. So the pack is stronger again, on top of the team play of PREY_AI_DESIGN step E. The sides swap every round, so a match stays even, but a person's rounds as an adventurer are harder. To undo it, take the tricks out of `VS_BOT_ABIL`.
- **Saves.** A saved main game run keeps each Minotaur's tricks and how many it has spent (`en[].tk`) and the fallen rubble (`rub`). An older save has neither and loads with none.
- **The switch:** `MINO_AI_TRICKS=false` deals none and uses none (for measuring and tests).
- **The measure** (a bot adventurer playing the main game, 28 mazes a tier, tricks off against on):

| Tier | Bot escapes, off | Bot escapes, on | Mean run, off | Mean run, on |
|---|---|---|---|---|
| III | 6 of 28 | 8 of 28 | 67 s | 56 s |
| IV | 3 of 28 | 4 of 28 | 63 s | 54 s |
| V | 0 of 28 | 1 of 28 | 33 s | 37 s |

  The bot is a poor yardstick (it dies in most runs either way), so this shows only that nothing broke and that the tiers did not shift by much: no fewer escapes, and runs in Tiers III and IV end about 15 percent sooner. In the 84 runs with tricks on: 49 decoys, 37 stalks, 27 roars, 5 falls of rubble. The ladder is kept as Alex set it; it wants a person's play to tune.
- Tests: `tests/mino_trick_ai.test.js` (8).

#### Not built or open
1. Alex to play it: are the tricks enough to catch the first Hunter Mode prey, and is Tier III to V right with them?
2. Should the first Hunter Mode maze also get a slower prey, or do the tricks do the job? Recommended: tricks only, then tune on what Alex finds.
3. Bots do not dig rubble by hand. A decoy does not shake an adventurer's screen. The game's Minotaurs rarely find a fall of rubble worth making.

#### Tests planned
- Each trick: what it does, its count, its wait, reset in a new maze, nothing for a Minotaur the game steers.
- Rubble on many mazes: never cuts an adventurer or the Minotaur off; refused where it would; bots walk round it.
- Decoy: bots flee it, it catches no one, sets off no mine, is gone after its time.
- Stalk: no step sound, no Horn dot, no bot hears him. Roar: adventurers in range stop for the time, others do not.
- Upgrades: each level changes exactly its numbers, in Hunter Mode boons and at the versus merchant.

#### Build order and size
1. **Roar and Stalk, and the slots (Sonnet): built, 16 Dec 2026.** The simple two, with the table and the one way to fire.
2. **Rubble (Fable): built, 16 Dec 2026.** The grid change and the "never shut in" check.
3. **Decoy (Fable): built, 16 Dec 2026.** The false Minotaur, drawn and heard, and in what bots know.
4. **Upgrades (Sonnet): built, 16 Dec 2026.** Hunter Mode boons and the versus merchant.
5. **The game's Minotaurs use them (Fable): built, 16 Dec 2026.** Versus bots, and the main game from Tier III with its own measure of the tiers.

### BLIND_SIGHT_DESIGN

*HORNFALL: the Blind One sees by sound, and the noisemaker calls every Minotaur*

Status: **built 15 Dec 2026, both parts** (B the screen, then A the bell for every Minotaur). Alex's answers (15 Dec): every mode; the 20 s hold and the sight exception as written; the countdown line and his faint body, yes. A Sonnet chat wrote this and built B; A was built in a Fable chat.

#### What it is and why
Two linked ideas from Alex.

- **The noisemaker becomes a lure for every Minotaur,** not only the Blind One. It makes noise, so it should draw Minotaurs, and while it rings it covers the adventurer's own sound.
- **A person who steers a Blind One plays it blind.** In Hunter Mode and in versus the screen is all black. The Blind One "sees" the way Daredevil does: pulses of sound that outline the walls near him, and heart shaped dots that beat where an adventurer is moving. A noisemaker blinds it even more: black, with one pointer to the noise, and then 10 more seconds of black once the noise stops.

Why: the Blind One's whole identity is that it only hears. Today a person steering one sees a normal screen with the adventurer drawn only while he moves (`vsNotices`), so he does not feel blind. The noisemaker today pulls only the Blind One (`soundHunter`), which makes it nearly useless against the other four kinds and in the main game.

#### As the game works now (checked in the code)
- The noisemaker is a 5 s lure (`noiseDuration:5000`, `isNoisemaker`). While one is active a Blind One walks to it (`activeNoise`, `E.soundR/C`); the "has him" test for a Blind One counts a lure as not having him (`soundR` set while a bell is active). Every other kind ignores it.
- A person steering a Minotaur (`Wits.mine(E)`, `vsMinoSide()`) sees an adventurer only inside the notice distance, or while the Tracker's Stone is lit. The Blind One's notice is "moved within the last 1.2 s and within 14 tiles" (`vsNotices`). Hunter Mode shows the prey everywhere to every kind.
- Hunter Mode paints no fog (`drawFog` paints nothing while `hunterMode` is on). There is no minimap. The Listening Horn already puts a small red dot on the screen edge for each far step (`_hornDots`).
- The blurred whole map hearing in chapter `STEALTH_DESIGN` (pinpoint 14, a blurred target up to 20 tiles off beyond that) is **not built yet**.

#### Part A: the noisemaker calls every Minotaur
- **Who answers.** While a bell rings (5 s) every NPC or bot Minotaur drops what it is doing and walks to it by its own path (the Blind One's existing `soundR/soundC` walk, now for every kind). The Blind One hears it from anywhere; the others within 30 tiles (the Horn's far edge). Once the 5 s are over it stands at the spot for 2 s, then goes back to its work.
- **A Minotaur that has an adventurer in sight ignores it** (a scent, a notice within its notice distance, the Tactician's chase window). The bell pulls Minotaurs that are searching, not ones that are chasing. This is also why a bot lays one only when it is being chased from out of sight (see below).
- **A person's Minotaur cannot be made to walk.** He gets the bell pointed out instead, the same way the Blind One's person does in Part B but lighter: a pulsing ring on the bell and an arrow at the screen edge for 5 s, and the bell's sound from its direction at full volume. His Listening Horn shows no dots while the bell rings.
- **Limits.** One bell on the map at a time. 20 s before the same adventurer can ring again. Both are single numbers (`NOISE_MAX_ACTIVE`, `NOISE_COOLDOWN_MS`) so they can be tuned.
- **It covers the adventurer's own noise.** While a bell rings a Blind One hears nothing else (no heart dots, nothing to follow).
- **After the bell: the Blind One is deafened for 10 s** (`NOISE_DEAF_MS`). An NPC or bot Blind One stands still or wanders, hears no footstep, notices no one by ear (it can still catch what it bumps into). A person's Blind One gets the black screen of Part B.
- **Every mode.** The change applies in the main game, Hunter Mode and versus. In the main game it makes the noisemaker worth its price against all five kinds, so the build checks its price and how often the shop offers it.
- **Bots.** `Wits.lure` today lays a bell when a known Blind One is 4 to 14 squares off. It becomes: lay a bell when a known Minotaur of any kind is within 14 squares and has not got him in sight, and stand away from the bell. A bot never lays one while another is ringing or in its 20 s.
- **Not changed:** what a Minotaur does when it reaches the bell (chapter `AUDIT`, B6), the 5 s length, the price, the sound.

#### Part B: the Blind One's screen (a person steering one, Hunter Mode and versus)
One layer, drawn on top of the normal picture, only while the person's own Minotaur is a Blind One (`blindSightOn()`: `Wits.mine(E)` or `vsMinoSide()`, and `E.variant==='blind'`). An NPC or bot Blind One is not affected by any of it. Nothing else changes: the controls, the slots, the toasts, the HUD text and the danger shake stay.

- **All black.** The floor, the walls, the exit, the fog, the mines and every picture under the world are hidden. What is lit is below.
- **Sonar pulses (the Daredevil look).** A ring spreads from him up to 7 tiles in 0.9 s. Walls it passes show as thin pale blue white outlines (the wall edges only, not filled), brightest as the ring crosses them and gone 1.5 s later. A new pulse leaves every 1.0 s while he walks and every 2.5 s while he stands, so he is never in the dark for long, but a wall 8 tiles away is not seen. Doors and the treasure room show as walls. Mines, the exit and the Tracker's Stone do not show.
- **Beating hearts for movement.** An adventurer who moved in the last 1.2 s is a **heart shaped red dot** that swells on each beat (a beat is 0.8 s, faster while he runs, `HEART_BEAT_MS`) and sends out one small ring. Within 14 tiles it is exact. Farther away, anywhere on the map, it is the **blurred** one: a dimmer, larger heart at a spot shifted by up to 20 tiles, re-rolled every 3 s (the same rule as the NPC Blind One's general zone in chapter `STEALTH_DESIGN`, written once as `blindHear(E,pl)` so the two stay in step). A heart that is off the screen is a small heart on the screen edge pointing to it, the way the Horn's dots are. An adventurer who stands still fades out after 1.2 s; the Shadow powerup hides him as it does now; a teammate's notice ping is a heart too.
- **Hunter Mode.** The prey is a heart only while it moves. A prey that stands still is not seen by a person's Blind One (every other kind still sees it everywhere).
- **His own body** is drawn faintly (about 15 percent) so he knows where he stands.
- **A noisemaker rings (5 s):** the pulses stop and every heart goes out. The screen is black except **one amber pointer to the bell**: a pulsing ring on it if it is on the screen, otherwise an arrow on the screen edge toward it. The bell's sound is loud and from its side.
- **The 10 s after:** nothing at all but black (no pulses, no hearts, no pointer). He can still walk, feel walls by bumping and catch what he touches. A thin grey countdown line along the bottom edge shows how long is left, so a person knows it is the game and not a fault (Alex can say no to it).
- **Colours and shapes.** Red hearts, pale blue white wall lines, amber for the bell. The three are also different shapes (heart, line, ring and arrow), so nobody depends on colour.
- **Cost.** The walls are drawn from the grid, not by masking the normal picture: only the wall edges within 7 tiles of a live pulse (at most three pulses, a few hundred short lines a frame). This keeps a phone fast. The heart dots are a handful of small shapes.
- **Sounds.** Each exact heart gets a soft low thump on its beat, from its direction and quiet with distance (one new sound, `blind_heartbeat`, with a stand-in made in code; it goes in chapter `SOUNDS`). Nothing else is new.

#### Rules to remember (for the build)
- One function, `blindHear(E,pl)`, decides what a Blind One hears: exact within 14 (7 with the shoes, once STEALTH is built), blurred beyond, nothing for a still adventurer, nothing while a bell rings or for `NOISE_DEAF_MS` after. The NPC Blind One's AI, the bot's, the person's screen and `vsNotices` all ask it.
- The drawing layer reads state only; it never changes a Minotaur or an adventurer.
- A new place that makes a lure must go through the same one `activeNoise` helper, so the one bell at a time and the 20 s hold in every mode.
- The bell's 10 s deafness is a timer on the Minotaur (`E._deafLeft`), kept in the run save with the other timers.
- No em or en dashes in the toasts: the bell's toasts are "THE BELL RINGS" and "YOU CANNOT HEAR".

#### Decisions (Alex, 15 Dec 2026)
- The noisemaker draws Minotaurs to it, as well as the Blind One.
- A Blind One's person plays on a black screen with pulses for sight and heart shaped dots for movement across the map.
- A bell makes the screen all black with only a pointer to the bell, then 10 s of black after it ends.

#### Not built or open (Alex to answer)
1. Every mode, or only Hunter Mode and versus? Recommended: every mode.
2. Cooldown 20 s per adventurer, one bell at a time, and a Minotaur that has him in sight ignores it. Recommended as written.
3. The thin countdown line in the 10 s of black. Recommended: yes.
4. Whether his own body is faintly drawn. Recommended: yes.
5. A "dim" setting for people who cannot play a black screen (the black at 85 percent instead of 100). Not decided.
6. How strong this makes a bell in versus (all four Minotaurs pulled to one spot) is only known by playing it: the build keeps the numbers in constants and the hand test is Alex's.

#### Tests planned
- `blindHear`: exact within 14, blurred beyond, none for a still adventurer, none while a bell rings, none for 10 s after, the shift stays on floor and in the map.
- The bell: every kind of NPC Minotaur walks to it, one that has the adventurer in sight does not, one bell at a time, 20 s hold, a person's Minotaur gets the pointer and is not moved.
- The drawing: black with nothing lit when a bell rings and for the 10 s, a heart appears for a mover and not for a still adventurer, the pulse draws only walls within 7 tiles, none of it for an NPC Blind One or for any other kind.
- A bot lays a bell for a hunting Minotaur of any kind and not while one rings.
- Hunter Mode: a standing prey is not drawn for a person's Blind One and is for a person's Classic.

#### Part B, as built (15 Dec 2026)
- **Where.** In `labyrinth.html`, just before `drawFog`: `BLIND` (the numbers), `blindSightOn()` (a person steers a Blind One: `Wits.mine(E)` and `soundHunter`), `blindHear(E,pl,movedAgo)`, `blindWallSegs(pulse,now)`, `blindBlur`, `blindPlan(now)` (what is lit, with no drawing: the tests read it) and `drawBlindSight(w,h)` (paints it on the fog canvas). `drawFog` calls it first, so Hunter Mode and versus both get it and nothing else changed.
- **Numbers** (all in `BLIND`): pulse range 7 tiles, 0.9 s to cross it, 1.5 s to fade; a pulse every 1.0 s while he walks, 2.5 s while he stands, three alive at most; a heart for 1.2 s after the last tile change; exact within 14 tiles, blurred beyond (shifted up to 20 tiles, re-drawn every 3 s); a beat every 0.8 s, 0.55 s while the adventurer runs; 10 s of deafness (`DEAF_MS`).
- **The deaf timer** is `E._deafLeft` on every Blind One (the update counts it down, and sets it when a bell stops ringing; a new maze resets the watcher, so a round never starts deaf). Since part A the AI Blind One obeys it too.
- **Not done in B:** `_deafLeft` is not in the run save (a bell and a Hunter Mode or versus run are never resumed, so nothing is lost); the Blind One's far hearts use the blurred rule of this chapter on the screen only (the NPC's own blurred hearing, chapter `STEALTH_DESIGN`, is still unbuilt).
- **Sound:** `blind_heartbeat` (chapter `SOUNDS`), a soft double thump from each exact heart's side, at most three at once.
- **Seen in a browser** on a phone sized page (Hunter Mode, a Blind One): black, pale blue wall lines after a pulse, a red heart, the faint body, and the amber rings of a bell. Not yet played by a person.
- Tests: `tests/blind_sight.test.js` (10).

#### Part A, as built (15 Dec 2026)
- **One door for every bell:** `bellRing(pl,def)` lays it where he stands and returns it, or says why not: `'ringing'` (`NOISE_MAX_ACTIVE` 1, a bell is on the map) or `'hold'` (`NOISE_COOLDOWN_MS` 20 s, counted on the adventurer as `pl._bellHold`, cleared in a new maze). The person's use and the bot's `Wits.lure` both go through it. A person who cannot ring keeps the noisemaker and reads "A BELL IS ALREADY RINGING" or "THE BELL IS NOT READY: 12 s".
- **The call:** `bellTick(dt)` (in the update) sees a new bell and asks `bellCall(E,bell)` of every Minotaur once, at that moment. It answers when the game steers it, it is within `NOISE_HEAR` 30 tiles (straight line), it has no adventurer (`minoHasHim`: a scent, the Tactician's chase window) and it is not mid charge or waiting on its own fuse (`bellBusy`). A called Minotaur carries `E._bell`; `minotaurAI` hands it to `bellWalk` before any other rule, so it walks its own path to the nearest place it can stand by the bell, stands when the bell stops, and is free `NOISE_STAND_MS` 2 s later. It still catches what it touches on the way. The choice is made once: a Minotaur that loses its adventurer while the bell rings does not turn to it, and a called one does not turn back for a scent until it is free.
- **The Blind One** keeps its own older rule (any bell, from anywhere, sight or not). When the bell stops every Blind One gets `E._deafLeft` 10 s: the AI one hears no step in that time (it walks on to where the bell was, then wanders; `minoHasHim` is false), the versus notice (`vsNotices`) is off, and a person's one has the black screen of part B.
- **A person's Minotaur** is never called. It reads "THE BELL RINGS", gets the amber mark (`drawBellMark`: rings on the bell when it is on the screen, an arrow on the screen's edge when it is not; `drawBellPointer` for every kind, the same mark inside the Blind One's black), and the dots of steps it hears are wiped while the bell rings (`vsDrawDots`). A person's Blind One reads "YOU CANNOT HEAR" when the black begins.
- **Bots** (`Wits.lure`): lay one when a Minotaur they know of, 4 to 14 squares off, would come: any Blind One, or another kind that the game steers and that has no adventurer and is not busy. Never in Hunter Mode (the Minotaur is a person).
- **The price and the shop were looked at and left alone:** the noisemaker is found on the floor and in the random weapon pool as before.
- **Not done:** `E._bell`, `E._deafLeft` and `pl._bellHold` are not in the run save (a resumed run starts with no call, no deafness and no wait; a saved ringing bell calls again when the run is resumed). The "stand away from the bell" of the design is only that a bot lays it and walks on. The bell's sound was not made louder for a person's Minotaur. No versus matches were simulated or played with it: how strong a bell is against a pack is for Alex's hand test, and the four numbers are constants.
- Tests: `tests/bell_lure.test.js` (11); `tests/bot_tools.test.js` (the bot's bell).

#### Build order and size
1. **B, the screen (Sonnet), BUILT 15 Dec 2026:** `drawBlindSight`, the pulses, the hearts, the edge hearts, the bell and deaf states as drawn from a flag, the heartbeat sound. Own branch.
2. **A, the lure for every kind (Fable), BUILT 15 Dec 2026:** it changes the Minotaur AI's target choice in every mode, the bots, and versus balance. Own branch after B, since the deaf state of B is set here.

### MAGIC_MIRROR_DESIGN

*HORNFALL: Magic Mirror*

Status: **built 14 Dec 2026** (branch horn-mirror, `tests/horn_mirror.test.js`). See As built below; where it differs from the design the As built section wins. Alex's idea: a gold purchase that shows which Minotaurs will be in the next map, so he can plan. Name: MAGIC MIRROR. Its info button says that buying it lets him see his next lineup of enemies.

#### What it is and why
Today the Minotaurs of the next maze are a surprise until he is in it, so the merchant's choices (a pickaxe, Soft Shoes, mines, a noisemaker) are guesses. The Mirror turns the merchant visit into planning: it shows the kinds and the number that will hunt him next run.

#### What it shows
- A row at the merchant, after buying: one small portrait per Minotaur, in the order they will be placed, with the kind's name and its one line from the variant card (for example BLIND ONE: hears you across the map, pinpoints you within 14 tiles). A repeated kind shows once with a count (CLASSIC x2).
- Only the **lineup**. Not where they start, not the maze, not the items.
- Also shown, because it is known at the same moment: any **extra Minotaur** from a pressure (the Twin) as "+1", and the run's pressure names, if the pressure for that depth is already fixed. (Open: show the pressures too, or keep the Mirror to Minotaurs only. My pick: Minotaurs only at first, so the item stays what it says.)

#### Why it can be built honestly (checked in the code)
- The lineup comes from one call at the start of a run: `pickWardenVariants(minoCount)` in `initGame`. The count is `getTier().minos` plus the Twin extra. The kinds are a weighted pick from `wardenWeights()`, which reads his own recent play (mines laid, defuses, speed, stillness, stuns) and the variants open at his tier. None of that changes between the win screen and the next run.
- Today the pick uses the ordinary random numbers when the run starts, so it cannot be shown early. The fix: **roll the lineup when the run is won and store it** (a profile field, `nextLineup`), and have `initGame` use it when present and still valid. The Mirror just reads it. Skipping the merchant, closing the app and coming back, and buying other things all leave it the same.
- The roll is stored as a seed plus the result, never re-rolled by opening the merchant twice.
- If something changes the count in between (a Twin pressure that was not known at the win), the extra is rolled when the run starts and the Mirror says "+1 TWIN" in advance only if the pressure is known.
- The Daily has no merchant and its lineup is already fixed by the date; it never shows the Mirror. Hunter Mode, Endless and the tutorial are unaffected.

#### Price and rules
- A one-run purchase like the other shop items, gold, proposed **60 gold**. It is information, not power, so it sits well below X-RAY (250). Tune after a few runs of use.
- It lasts for the next run only (the lineup it shows). Bought again next time.
- The info button (the (i) the other perks have) reads: "MAGIC MIRROR: See which Minotaurs will hunt you next run, so you can plan what to buy."
- Not offered on the first run or in the tutorial.

#### Rules to remember (for the build)
- Do not read the lineup from the random numbers later; always from `nextLineup`. A test: the Mirror's list equals the Minotaurs `initGame` places, for tiers I to V, with and without the Twin.
- A new Minotaur kind needs its portrait and card line for the Mirror (the same ones its first-meet card uses).
- The stored lineup goes in the profile, so it survives a reload at the merchant.

#### As built (14 Dec 2026)
- Shop item `mirror`, MAGIC MIRROR, 60 gold. Card text: "See which Minotaurs will hunt you next run, so you can plan what to buy". There is no separate info button on shop cards; the card's own line is the info.
- **Rolled when bought, not at the win.** `mirrorRoll()` picks the lineup once, stores `nextLineup={runs,tier,ids}` on the profile and saves. `initGame` asks `lineupTake(count)` first and falls back to the usual pick. The player sees the same thing either way, and a run with no Mirror is untouched.
- The lineup is used once. After the run starts it is gone, so a retry after a death rolls afresh. One stored for another escape count or tier is ignored.
- The Twin's extra and the Hound rule are worked out ahead from the escape count (`nextRunPressure`), so the count and kinds match. If the count still differs, extra kinds are rolled at the start.
- It is not a carried perk (nothing in `P.perks`), so LEAVE WITHOUT BUYING keeps the lineup he paid to see.
- The row (`#shopMirror`, under the pressure lines): "NEXT RUN: 3 MINOTAURS", then each kind once with a count, a dot in the kind's colour and its card line. **No portraits yet**, a coloured dot stands in.
- Sold from **5 escapes** (`MIRROR_FROM`): before the Tactician can turn up every lineup is Classic and there is nothing to learn. Not in the Daily, Hunter Mode, Endless or the tutorial.
- Pressures are not shown by the Mirror; the merchant already lists them above it.

#### Not built or open
- Portraits in the Mirror row.
- Whether the Mirror should also show on the pause screen during the run (a reminder). Left out.
- A bigger Mirror (a second, dearer rank) that also shows start positions. Not now.
- Fable or Sonnet: Sonnet. It reads and stores a value and draws a row; the AI is not touched.

#### Tests planned
- Lineup equals what `initGame` places, tiers I to V, Twin on and off, 200 seeds.
- Stored across a save and reload at the merchant; unchanged by SKIP and by other purchases.
- Not shown without buying; gone after the run; not in the Daily, Hunter or the tutorial.
- Gold price taken once; the info button text; a portrait for every kind.

### RETRY_DESIGN

*HORNFALL: Dying costs a fee, not everything*

Status: **built 18 Dec 2026** (branch retry-shuffle, `tests/retry.test.js`). Not yet played by a person. The first design (the retry replays the same maze) was dropped the same day for Alex's second idea: a new maze that holds the old one's leftovers.

#### What it is and why
Before this, a death in the normal game threw away everything bought for that run: the perks were used up when the run started, the stash picks taken along had left the stash, and weapons found were banked only on a win. Gold was the one thing kept. TRY AGAIN then built a new maze full of fresh loot, and the death screen said "SAME RUN, NO PROGRESS LOST", which was false of the money.

Alex's rule: a death costs a set fee and nothing else that was paid for. What was bought stays until the run is won. Dying still has a real price, because the map's loot is used up: what was taken is gone, and each retry has less to find.

#### As built
- **Normal game only** (`retryMode()`): not the Daily, Ironman, Endless, Hunter, versus or the tutorial.
- **The fee** (`RETRY_FEE` 50, `retryFee()`): 50 gold times the tier (50 to 250), never more than the purse, so a retry is never blocked. Every death, from the first. Taken when the next run starts (TRY AGAIN, or by way of the merchant), with a toast. The death screen's button shows it: "TRY AGAIN (-100)" or "(FREE)".
- **Kept until the run is won** (`_runKit`, taken by `retryKitSnap()` at the start of `initGame` before anything is used up; given back by `retryOnDeath()`): the perks bought, the contracts accepted and the pair on offer, and the stash picks. The picks go back into the stash as they were when taken (a stun bow has the shots it left with) and stay picked. All of it is written to `p.shopPending`, so the merchant draws it green and quit and continue keeps it.
- **Weapons found are banked** into the stash on a death, as on a win (ten at most). Weapons a perk gave (Armorer, Stun Bow, Stun Xbow) and the stash picks are marked `_kit` and are not banked: they come back by the perk or the pick.
- **The next maze is new, with the old loot.** At the death, everything still lying on the map is listed (`p.retry.left`: gold piles with their amounts, weapons, the pickaxe, power-ups; never the key), each marked as vault, trap room or open maze. The retry builds its maze as always, then `retryDeal()` takes away the loot it rolled and lays the leftovers in those places, vault loot in the vault and room prizes in rooms where there is room, shuffled. More leftovers than places go on free open tiles; nothing is lost and nothing is added. An emptied vault stays empty. The key, the exit and the Minotaurs belong to the new maze, and the Minotaurs are no harder.
- **It ends** on a win (`p.retry` and the kit are cleared) and on NEW GAME.
- **SKIP SHOP** on a retry keeps what is carried (`shopSkipNow`); after a win it still throws the visit away.
- **A suspended run** keeps its kit in the run save (`kit`, and `k` on a carried weapon), and `restoreRun` charges nothing (`_resuming`).
- **Another mode in between** (a Daily after a death) neither pays the fee nor uses the retry up; CONTINUE comes back to the merchant with it.
- **The death screen** says "YOU KEEP YOUR PERKS, STASH AND CHALLENGES", how many finds were stashed, and "A NEW MAZE HOLDS ONLY WHAT YOU LEFT BEHIND".

#### Rules to remember
- `initGame` is shared by every mode: anything here is behind `retryMode()`.
- `initGame` deletes `p.shopPending` at the start of a normal run; the death writes it again. Do not move the kit snapshot below the lines that use up `pendingPerks`, `pendingLoadout` or `pendingContracts`.
- A weapon given at the start of a run must carry `_kit:true`, or a death banks it and the next run gives it again (a free copy every death).
- `retryDeal` runs after `pressureStock()`, so Famine does not thin the leftovers a second time.
- New profile fields only (`p.retry`); nothing renamed.

#### Decisions (Alex, 18 Dec 2026)
- Fee 50 a tier, always, never below zero. To be tuned after play.
- A new maze with the leftovers shuffled in, not the same maze: no learning the route by dying.
- Stash picks stay. Weapons and gold found are kept and are gone from the map.
- The exit is wherever the new maze puts it. The Minotaurs are not made harder on a retry.
- Gold piles grow with the tier (25 percent a tier) and item prices stay: see GOLD. Built separately.

#### Not built or open
- Known and accepted: a stash pick that was used up in the run (a mine laid) comes back on a death. The fee is the price.
- Selling found weapons at the merchant after a death is allowed; that gold was his design ("items found can be sold").
- Trap rooms cleared on the old map are not remembered: the new maze's rooms are live again, but pay only from the leftovers.
- The first fee number has not been played.

### FOOTSTEPS_DESIGN

*HORNFALL: the step sounds land on the feet*

Status: **built 18 Dec 2026** (branch foot-sync, `tests/foot_sync.test.js`). Not yet heard by a person. Asked for by Alex on 18 Dec 2026: check the foot movement of the human and Minotaur sprites, make the sound match it, slow the animation if the sound is too quick, do not change speed, and do not let the feet look like they slide.

#### What it is and why
- Every step sound is now played on a frame where a foot lands in the walk art, instead of once a tile. Before, the adventurer's steps came every tile (238 ms apart) while his legs landed every 350 ms, and a Minotaur thudded once a tile (660 ms at Tier I) while his legs landed every 350 ms, so the thuds came at about half the rate of the feet.
- Movement speed is untouched. Only when a sound plays, and how fast the Minotaur's walk clock runs, changed.

#### As built
- **The art.** Every walk row of every Pixellab sheet is 8 frames at 0.7 s a cycle at rate 1, and the feet land twice in it. A foot lands when the walker is lowest, so the head dip finds it (the lowest pixel is fooled by clubs and bows). `scripts/gen_foot_frames.py` prints `PX_FOOT`, the first landing frame of each row; the other foot lands half a cycle on. Paste its output into `labyrinth.html` after an import of new sheets.
- **`pxFootTick(a,id,dir,onFoot)`** runs after `pxTick`, reads the frame being drawn, and calls `onFoot` once when a landing frame has been passed since the last call. Setting off plays the frame he starts on, so a tap is one foot.
- **The adventurer** (`pxPlayerFoot`, from `tickAnims` and `othersTick`): steps on the landings of the weapon sheet he is drawn in. 350 ms apart at the base pace, 241 ms running (the legs run at 1.45), about 194 ms boosted (the legs top out at 1.8). While an action row is on screen, or on the old sheets, the old distance beat (`walkBeat`) keeps time (`P._footOwn` says who owns the steps). Another adventurer's steps work the same (`otherStep`), quieter and heard 12 tiles.
- **The Minotaur** (`pxEnemyFoot`): a thud on each landing. The old once-a-tile thud stays silent while his feet keep time (`E._footOwn`), and sounds again when they do not (old sprites, a charge, an attack row). `playMinoStep(r,c,E,true)` is the landing's call. Decoys do the same.
- **His walk clock** (`pxWalkRate`): the art takes a step of about a quarter of the figure (`PX_STEP_FRAC` 0.27: 28 px of the Classic's 103), so the rate that puts the planted foot's slide-back equal to the floor he covers is `350 / (step tiles x ms per tile)`. At Tier I the Classic runs at 0.73 (a landing every 481 ms), at Tier V 1.68 (208 ms). The old clock ran about 1.4 times too fast at Tier I: it is now slower at every tier. A versus Minotaur that is wearied or rushing follows his real pace (`vsMinoRate`). A charge keeps the old clock, its sheet has its own stride.
- **Limits.** The legs never run faster than 2.3 (`PX_WALK_RATE_MAX`, as before) or slower than 0.5. The thud recording is 650 ms long, so where landings come closer than `PX_FOOT_GAP_MIN` (190 ms) a thud sounds on every second landing only (a Scout from Tier III, a Blind One at Tier V); the feet still keep time.

| Walker | Landing to landing at Tier I to V (ms) | Feet against the floor |
|---|---|---|
| Classic | 481, 385, 313, 257, 208 | even at every tier (was 1.4 times too fast) |
| Bruiser | about 650, 533, 433, 355, 289 | even |
| Tactician | 563, 450, 366, 300, 244 | even |
| Blind One | 374, 299, 243, 199, 162 | even |
| Scout | 262, 210, 171, 152, 152 | even to Tier III, then the legs top out (floor up to 1.35 times faster than the feet at Tier V) |
| Adventurer | 350 | feet cover about a fifth of the floor at any speed: the art's step is 0.31 tile and he moves 4.2 tiles a second. Not made worse: his legs were not changed |

#### Rules to remember
- A new walk sheet needs its row in `PX_FOOT` (run the script). A new place that makes a Minotaur or an adventurer step must go through `pxFootTick`, or its sound will double with the landings.
- Do not call `pxPlayerPose` from the tick: it tidies finished actions away, and that belongs to the draw.
- No dashes in anything written. Test: `tests/foot_sync.test.js`.

#### Decisions (Alex, 18 Dec 2026)
- Sound follows the feet; slow the animation if the sound is too quick; speed unchanged; no sliding.
- Made on that brief: the adventurer's legs were left as they were (slowing them would make the glide worse, and the sound is now as slow as the legs), the Minotaur's were slowed to his ground speed.

#### Not built or open
- The adventurer's feet slide against the floor at any speed. Fixing it would need a faster walk cycle or a new art pass, which is not on the table.
- The stride (`PX_STEP_FRAC`) was measured from the Classic's east view and applied to the other kinds. If one looks off, give it its own number.
- Not heard or watched by a person yet.

### EXPLOSIONS_DESIGN

*HORNFALL: every blast is seen, and the phone browser can go fullscreen*

Status: **built 18 Dec 2026** (branch explosions-fullscreen, `tests/explosions_fullscreen.test.js`). Not yet seen on a phone by a person. Asked for by Alex on 18 Dec 2026: an explosion animation drawn in code for dynamite, mines and the like, with a file name for real art later; and a fullscreen choice on a phone browser, for screen recordings, until the phone app (which will be full screen by itself) exists.

#### What it is and why
- Before, a blast was only a sound, a toast and a shake. Now each one also plays a short fireball where it went off.
- The fullscreen button used to be hidden on a phone. It now shows in a phone browser, so Alex can record the game without the browser bars.

#### As built
- **`boomAt(r,c,tiles,delayMs)`** starts one effect (`booms`, capped at `BOOM_MAX` 14, cleared with a new run). **`drawBooms()`** draws them in `drawAll` after the characters and before the fog, so a blast shows only where the light reaches. Drawn in code over `BOOM_MS` 760 ms: a white flash, a fireball, a shock ring, 16 sparks and 7 smoke puffs.
- **Where it is called** (each beside its `mine_explode` sound): a Minotaur stepping on a mine (two places), a player stepping on an enemy mine, the Tactician's dynamite, and `detonateDynamite` (a small flash at the stick, then two bursts down the 3 wide, 2 deep cut, 70 ms and 150 ms later). The defuse pop makes no blast.
- **A sprite sheet later.** `BOOM_SPRITE={file:'sprites/fx/explosion.png',cols:6,rows:1,fps:10}`, and the Vecteezy sheet is in place (six 360 px cells, 0.6 s, made by `scripts/make_explosion_sheet.py`; the code art plays only if the file is missing). To swap it, drop a PNG with a clear background there, equal cells, read left to right then top to bottom, and set `cols`, `rows`, `fps` to match. When it loads it plays in place of the code art (length = frames / fps); with no file the code art plays and nothing 404s. A single strip is `rows:1`. A third party sheet needs its row in CREDITS_ATTRIBUTIONS and the `CREDITS` list first.
- **Fullscreen.** The GAME tab button `setFs` shows on the PC app and in any browser that has the fullscreen call (`fsShown`), phones included; it is hidden in the phone app (which will start full screen) and on an iPhone browser (no call to use). It works with `requestFullscreen` or the `webkit` form, follows `fullscreenchange` and `webkitfullscreenchange`, and re-fits the canvas on each change.

#### Rules to remember
- A new blast goes through `boomAt` beside its sound. `tests/explosions_fullscreen.test.js` fails if a `mine_explode` line (other than the 0.4 volume defuse pop) has no `boomAt` after it.
- The phone app has no window mode choice: it is always full screen (chapter `SHIPPING`, Full screen on the phone).
- No dashes in anything written.

#### Decisions (Alex, 18 Dec 2026)
- Code drawn now, with a file name for real art later. Fullscreen on phone browsers for now; the app will be full screen by itself with window choices.

#### Not built or open
- The sheet is a cartoon style and a little bigger and brighter than the painted art. A first sheet Alex found was a Pro (paid) image and was not used; this one is the free licence, which needs the credit line.
- Not seen on a phone by a person. A blast under the fog is hidden by it (the sound still plays).

### PICKAXE_DESIGN

*HORNFALL: the pickaxe costs stamina and rests. Designed 18 Dec 2026; **built 18 Dec 2026** (branch pickaxe-limit, `tests/pickaxe_limit.test.js`; Alex chose B, not yet played by a person).*

#### What it is and why
- Today the pickaxe (200 gold at the merchant, or found in a trap room) digs any wall in 2.5 s (1.25 s with Quick Defuse), as many times as he likes, until the run ends. A line of digs makes a straight path to the exit, so one purchase can skip the maze.
- Alex asked (18 Dec 2026): a dig should cost a full stamina bar, and the pickaxe should be limited, either by a fixed number of uses or by "twice, then 60 seconds to rest". He was not sure which.

#### The stamina part (decided, Alex)
- A dig needs a **full stamina bar** to start. The bar drains evenly across the dig and is empty when the wall breaks (2.5 s of a 3 s bar; the Endurance upgrades make the bar longer, and the drain is stretched to match, so it is always "one full bar").
- Not full: no dig starts, and a toast says `TOO WINDED TO DIG`. The bar refills as it does now (1 s after he stops, then 5 s), so back-to-back digs are about 6 s apart at best.
- Running while digging is not possible (he is standing still), so nothing changes there. The "winded" lock (no running under a quarter bar) applies after a dig as it does after a run.
- Rubble cleared by hand (8 s, no pickaxe) is not changed.

#### The limit: the two ways, and the recommendation
- **A. Fixed uses.** The pickaxe has 3 digs a run, then it is spent. Shown as the number on the hotbar slot. Simple to read and to test; every dig is a choice; a long run gets no more digs than a short one. It also fits the shop text, which already says it "breaks after this run".
- **B. Twice, then rest (Alex's idea).** Two digs, then the pickaxe is cold for 60 s, then both come back. Shown as two pips on the slot that fill back in over the 60 s. It keeps the tool useful in a long run and punishes a fast second pair of digs, but a run is often under 90 s, so in practice it is about two digs a run; the 60 s is dead time he can do nothing about.
- **Chosen (Alex, 18 Dec 2026): B.** Recommended because it is Alex's own idea and the pacing reads as a tool that needs a rest, not a shop item with a counter. A is the safer number if B feels like a wait in play. Either way, `DIG_USES` and `DIG_REST_MS` are constants; switching is a one number job.
- **Bots and the prey** (`Wits`, the versus adventurers) already stop after `CUT_MAX` (3) digs a wall; they keep that and do not use the bar, so the AI is not changed by this.
- **Daily, Hunter, versus:** the pickaxe is bought or found the same way there, so the same limit applies.

#### As built
- **Numbers:** `DIG_USES` 2 and `DIG_REST_MS` 60000, beside `DIG_TIME`. State is `P.pk={uses,cool,cds}` (made in `newPlayer`, saved in `saveRunState` as `p.pk`, restored in `restoreRun`, fresh every maze). It is not kept in `P.perks`, so a retry after a death does not carry a half rested pickaxe.
- **Start:** `pickWhyNot()` is asked in `playerInteract` before a wall dig starts: `PICKAXE RESTING 42S` while cooling, `TOO WINDED TO DIG` when the bar is not full. Rubble cleared by hand (no pickaxe) is untouched.
- **Cost:** in the dig tick `P.stam` is set to `stamMax(P) * (1 - progress)` every frame (and `_restMs` held at 0, so it does not refill while he swings); when the wall breaks the bar is 0 and `_winded` is on. A dig let go early keeps the stamina it spent and spends no charge. Quick Defuse's shorter dig drains the same bar faster.
- **Charges (changed 29 Dec 2026, asked for by Alex):** each dig has its own rest. A wall (or rubble) broken with the pickaxe spends one dig, and that dig is back `DIG_REST_MS` (60 s) after it was spent, by itself. One dig now and one 30 s later are back at 60 s and at 90 s. Before, nothing came back until both were spent, so a player who dug once sat on a half-used pickaxe for the rest of the run. `P.pk.cds` holds the ms left for each spent dig (`pickBox`, `pickSync`); `uses` and `cool` are kept in step with it (`cool` is the wait for the next dig, and only when none is left). `pickTick(dt)` runs in `update`. Toasts: NO DIGS LEFT. THE NEXT IS BACK IN nS; A DIG IS BACK; PICKAXE READY (when he had none). A run saved before the change loads: a rest under way goes on for both, a dig spent with no rest starts its own (`pickLoaded`).
- **Chip:** the pickaxe's chip in the run row shows the digs in hand and the seconds until the next one is back: `⛏️ PICKAXE ●●`, `●○ 43S`, `○○ 43S` (`pickPips()`). The pickaxe is not a hotbar slot, so the chip is the readout.
- **Text:** the shop line and the pickup toast tell the rule.
- **Unchanged:** the bots' and prey's digging (`Wits`, `CUT_MAX`).

### COLOURBLIND_DESIGN

*Hornfall: colourblind mode*

Status: **built 20 Dec 2026**, both parts (`tests/colourblind.test.js`). Part 1, branch `colourblind-table`: the colour table, the setting and the test. Part 2, branch `colourblind-shapes`: the shapes. The Minotaur badge was built and taken out the same day (Alex: not needed). Not yet seen by a colourblind person, and not yet on a phone. Designed 19 Dec 2026. (Alex: "a colorblind mode that changes colors across the board for the two types that are most common".)

#### What it is and why

About one man in twelve sees red and green poorly. The game leans on red for danger and green for safety, so those players lose information the game means to give.

#### 1. What a colourblind player sees today

Checked 19 Dec 2026 by putting a play screenshot through the standard sight simulations for the three kinds.

- **Red-green, both common kinds** (weak green cones, the most common, and weak red cones):
  - The health dots turn from red to dull olive, the same as the gold lettering round them.
  - The exit tile's green turns to a dull yellow brown and sinks into the floor.
  - The red heart of a mine turns yellow, like a gold pile.
  - The green bow and the brown weapons look alike.
  - The red Minotaur and the green tinted Blind One lose what tells them apart.
- **Blue-yellow** (rare): the gold lettering turns pink and blue items go teal. Everything stays apart. Nothing important is lost.

So the two most common kinds are both red-green, and **one red-green palette serves both**. A second palette for blue-yellow is cheap once the first exists.

#### 2. The setting

SETTINGS, GAME: **COLOURS: NORMAL**, tap to cycle to **RED-GREEN SAFE**, then **BLUE-YELLOW SAFE**. Kept on the device with the other settings, for every profile. A strip of sample swatches under the button (danger, safe, gold, health, each Minotaur kind) shows the change at once.

#### 3. How it works (two layers)

**Layer 1: colours that mean something come from one table.** Today the colours are written on about 700 lines. The build first finds every colour that carries meaning and gives it a name, then each mode has its own value for that name:

| Name | Means | Normal | Red-green safe | Blue-yellow safe |
|---|---|---|---|---|
| danger | mines, damage, the warning ring, a hostile Minotaur's mark | red | vivid orange | red |
| safe | the exit, the hint disc, a defused trap | green | bright blue | green |
| health | the health dots | red | white with a dark rim | red |
| gold | gold, lettering | gold | gold | pale yellow |
| stamina | the run bar | as now | sky blue | as now |
| stun and ice | stun effects | blue | pale cyan | violet |
| each Minotaur kind | the kind's glow and badge | red, brown, blue, green, purple | orange, grey, blue, white, magenta | to be picked by test |
| versus sides | adventurers and Minotaurs | as now | blue and orange | red and teal |

The values are picked by a test, not by eye (section 5). Decorative colours (stone, fog, panels) are left alone.

**Layer 2: shape as well as colour.** Colour should never be the only signal:

- The exit gets a door mark on its tile.
- A mine gets a cross mark; a defused one a tick.
- Health dots are drawn as hearts, full and hollow.
- A Minotaur shows a small kind badge over its head when it is in sight (a horn for Classic, a fist for Bruiser, an arrow for Scout, an ear for Blind One, a cog for Tactician).
- The hint disc keeps its dashed edge, and versus sides get different outline shapes.

**The sprites are not recoloured.** They are pictures; shifting their colours would muddy them. The badge and the kind's glow carry the kind instead.

**No whole-screen filter.** A filter that shifts every pixel is one line to add, but it cannot add information that is not there, it dulls the art for everyone who turns it on, and it costs frames on a phone.

#### 4. What is touched

`labyrinth.html`: a small `COLOURS` table and `col(name)`; the drawing of the exit, traps, health dots, stamina bar, warning ring, hint discs, Minotaur glow and badge, versus markers, damage flashes, and the HUD and toast colours that mean danger or safety. `SETTINGS.colours`. Tests. No save changes, no id changes.

#### 5. How it is tested

- A test puts every pair of meaning colours through the three sight simulations and fails if two that must be told apart (danger and safe, danger and gold, each Minotaur kind from each other, the two versus sides) come out closer than a set distance. A colour added later is caught by the same test.
- Browser screenshots in each mode, passed through the simulations, for Alex to look at.
- The real proof is a colourblind person playing it. Not something I can do.

#### 6. Decisions for Alex

1. **The modes:** NORMAL, RED-GREEN SAFE (covers both common kinds), BLUE-YELLOW SAFE. Or red-green only for 1.0?
2. **Shapes for everyone or only in the modes?** My advice: the exit mark, the mine marks and the heart shaped health are on for everyone (they help in a dim room too), and the Minotaur badge only in the colourblind modes, since you want the Minotaurs frightening and unlabelled.
3. **Wording:** COLOURS, with RED-GREEN SAFE and BLUE-YELLOW SAFE, or the medical names (deuteranopia and so on)? My advice: the plain names.

#### 7. Size

A Fable job, in two builds: (1) the table, the setting and the test, with every meaning colour moved onto the table; (2) the shapes and the badge. The first is the risky one: many small edits across the drawing code.

#### As built: part 1 (20 Dec 2026)

Alex said yes to the design on 19 Dec and "go" on 20 Dec. The three decisions went the way of the advice: three modes, plain names, and (for part 2) shapes for everyone with the badge only in the safe modes.

- **The setting.** SETTINGS, GAME: `COLOURS: NORMAL`, then `RED-GREEN SAFE`, then `BLUE-YELLOW SAFE` (`setColours`, `coloursCycle`). Kept in `labyrinth_settings` as `colours` (`n`, `rg`, `by`), for every profile on the device. A row of sample dots under the button shows the change at once (`setColourSwatches`).
- **The table.** `COLOURS` names 16 meaning colours, each with a value per mode: `danger`, `safe`, `health`, `done`, `stamOk`, `stamRun`, `stamOut`, `mineOwn`, `mineFoe`, `shotMine`, `shotFoe`, and the kinds `kClassic`, `kBruiser`, `kScout`, `kBlind`, `kTact`.
- **How a draw call uses it.** `cbc(name,r,g,b,a)` takes the shade that was written there before. In NORMAL it hands the same shade back, so NORMAL looks exactly as it did (a test holds this). In a safe mode `colShade` gives the shade the mode's hue and keeps its place between dark and light, so a glow still fades and a dark core stays dark. `cbCol(name,a)` is the name's own colour. (The design called these `col`; that name was taken by loop counters.)
- **The page's styles** use ten CSS variables (`CSS_COLS`, such as `--c-hp`, `--c-good`, `--c-bad`, `--c-hit`), set again by `coloursApply` when the mode changes and once at start.
- **What moved onto the table:** the health dots; the exit glow, its EXIT word and arrow, and the exit on the replay map; the hint disc; the hit flash; the status bar's danger look and the Hunter and versus pill; good and bad numbers on the end screens and the shop marks; a foe's aim line; sound dots, the Minotaur arrow and distance, the noticed halo, footprints and pings; the Blind One's hearts; mines (a Minotaur's, a player's, a hidden one, the hiding and defusing rings, the mine detect perk); arrows in flight; the stamina bar; armed and unarmed doors; the sealed room bar; the solved marks of every puzzle; each Minotaur kind's glow and the name over its head (`kindGlow`).

**The values, and where they differ from the design table.** They were picked by the test, as the design said:

| Name | Normal | Red-green safe | Blue-yellow safe |
|---|---|---|---|
| danger | red | vivid rose (255, 60, 120) | red |
| safe | green | bright blue (70, 160, 255) | green |
| health | red | white | red |
| solved | pale green | pale blue | stronger green |
| stamina (rest, run, winded) | teal, yellow, red | sky blue, yellow, rose | as normal |
| a Minotaur's mine, a player's mine | red, purple | rose, violet | as normal |
| my arrow, a foe's arrow | green, orange | blue, rose | as normal |
| Classic, Bruiser, Scout, Blind One, Tactician (name) | red, orange, blue, green, orange | rose, orange, blue, white, grey | red, orange, blue, white, violet |

- **Danger is rose, not orange.** The design said vivid orange. To red-green sight an orange sits 14 to 19 from the gold lettering and the gold piles (CIE Lab distance; the bar is 25), so a warning would read as gold. Rose stays 30 or more from gold, the lettering, the floor and the blue of safe.
- **The Tactician keeps the Classic's glow in every mode**, as it does in NORMAL: it is meant to pass for a Classic. Only its name differs. (In the end no kind got a badge: see part 2.)
- **Blue-yellow safe changes little**, as section 1 foretold: only the Blind One's name (green sat 26 from the Scout's blue), the Tactician's name and the solved green.
- **Not moved, on purpose:** gold and the lettering (they pass the test as they are in every mode); stun (it is yellow here, not blue, and has its stars); trap tells (already orange and moving); the hiding panel and the interact button (words say what they are); menu buttons such as DELETE (the word says it). Versus has no side colours to change: the sides are the sprites.

**The test** (`tests/colourblind.test.js`, 9 tests, sight simulations in `tests/cvd.js`): every pair in `COLOUR_MUST_DIFFER` (22 pairs: danger and safe, each against gold, the lettering and the floor, the stamina states, the two mines, the two arrows, the kinds) must be 25 or more apart in the mode made for that sight and in full sight. It also proves the modes are needed (NORMAL's worst pair for red-green sight is 7: the exit green against gold), that NORMAL changes nothing, that the setting is kept, and that the old hand-written colours are gone from the drawing code. Worst pair now: 30 in red-green safe, 44 in blue-yellow safe.

#### As built: part 2, shapes (20 Dec 2026)

Colour is no longer the only signal for the exit, mines and health. All three are on for everyone, in every colour mode.

- **The exit** has an arched doorway drawn round its tile whenever it is in sight (`doorMark`), in the exit's colour, or amber while it is sealed. The EXIT word, the arrow, SEALED and the lock are as before.
- **Mines.** A Minotaur's mine has a cross over its core; a player's own mine has a ring (`mineMark`). Each mark is a bright line over a dark one, so it holds on any floor. A hidden mine of a player's keeps its faint dot and gets no mark. There is no tick for a defused mine: a defused mine is taken off the floor, so there is nothing to mark.
- **Health** is hearts: full, half (the left half filled) and hollow. The shape is a mask on the same three classes (`hpip`, `hpip half`, `hpip empty`), so the colour still comes from the colour mode, and the glow moved to the row (`#healthWrap`). The hearts are 15 pixels; the dots were 12.
- **No Minotaur badge** (Alex, 20 Dec 2026). The badge of section 3 was built (horns, a block, an arrow, sound rings, in a colourblind mode only) and removed before it was merged: the kinds already differ in shape and size, and every kind but the Classic has its name over its head. In a colourblind mode the kinds still take the mode's colours for the glow and the name.
- The hint disc keeps its dashed edge. Versus has no side colours, so there was no outline to add.

Tests: two more in `tests/colourblind.test.js` (11 in all): that no badge code is left and the names are still drawn, and that the doorway, the mine marks and the hearts are in the drawing code for every mode.

#### Not built or open

- Not seen by a colourblind person. The simulations are a model of sight, not the thing itself.
- Not yet seen on a phone: the heart size in the status bar.
- Any colour drawn in later that means danger or safety should go through `cbc` with one of the names; the test only knows the names in the table.

### MINOTAUR_MOVE_DESIGN

*HORNFALL: the Minotaur a person steers moves freely, like the adventurer*

Status: **built 15 Dec 2026 for the Minotaur a person steers** (Hunter Mode and versus), in a Fable chat. Alex's answers (15 Dec): body 1.6 tiles, yes; diagonals, yes, and the game's Minotaurs may have diagonals too; he is curious how the game's Minotaurs would look with the change. The game's Minotaurs are not changed yet (see Not built).

#### What it is and why
The adventurer glides: his place is a point in pixels, he can go any way the stick points, and a wall only stops the part of the move that hits it. The Minotaur a person steers does none of that, so it feels like a different, worse game to hold. This chapter gives the person's Minotaur the adventurer's kind of movement in Hunter Mode and versus. The Minotaurs the game steers stay as they are.

#### As the game works now (checked in the code)
- A person's Minotaur is moved by `humanMinotaurStep(E)`: it reads the stick only when a step has ended, picks one of four ways, and `startEnemyMove` slides it one whole tile in a straight line (`E.moveDur` a tile: 660 ms for a Classic, 429 ms once the Hunter Mode pace change is merged).
- So a turn waits for the tile to finish (up to a whole step), it cannot go diagonally, it cannot stop or turn back mid tile, and it always stands exactly on the grid.
- Its body is two tiles by two (`wk2x2`), standing on a tile corner. Most halls are two tiles wide, so it fills a hall wall to wall with no room to shift: that is the "enclosed" feeling.
- The adventurer (`movePlayer`) moves a point by `PSPEED` tiles a second, each axis tested on its own against the walls (so he slides along a wall), with a body of about half a tile.
- Much code reads the Minotaur's tile (`E.r`, `E.c`): the swing (`minoSwing`), the charge and its lane, the Bruiser's wall break, the Tactician's mine aim, mines and trap rooms it steps on, secret doors it opens, what the bots know of it (`Wits`), the versus notice and trail rules, its step sounds, the camera, the Blind One's screen.

#### The design
- **Only the Minotaur a person steers** (`Wits.mine(E)`: Hunter Mode, and my Minotaur in versus). A Minotaur the game or a bot steers keeps its tile steps: its paths are made of tiles and its glide between them is already even.
- **A point, not a tile.** The person's Minotaur keeps `E.rx, E.ry` as its true place and moves by `speed x dt` each frame the way the stick points, in any direction (keys give eight, the stick and a controller give all). Each axis is tested on its own, so it slides along a wall and round a corner as the adventurer does. It stops the moment the stick is let go and turns at once.
- **A body a little narrower than the hall.** For walls its body is a square **1.6 tiles** wide (`MINO_FREE_BODY`), not 2. In a two wide hall that leaves 0.2 of a tile each side to shift, cut a corner and line up a swing. It still cannot enter a one wide gap, so it can go exactly where a Minotaur can go today and nowhere new (a 1.6 square always lies over a free two by two block; the build has a test for this on many mazes).
- **Its tile is worked out from the point.** `E.r, E.c` become the nearest tile corner whose two by two block is free under it. Everything in the list above goes on reading `E.r, E.c` and needs no change. When that tile changes, the same things happen that happen today when a step begins: a secret door opens, a mine or trap room is stepped on, the step sound plays, the bots' paths go stale.
- **Speed.** The same tiles a second as now (`1000 / E.moveDur`), so no balance change comes from this by itself. Diagonal movement is no faster. The weary rule, the rush and the depth and boon quickening go on changing `E.moveDur` as today.
- **Things that run on rails stay on rails.** A charge (`laneCharge`, `chargeStep`), the Bruiser's wall break and the Blind One's wall phase first slide the Minotaur the small way (at most 0.2 of a tile) onto its tile corner, then run as today, and free movement starts again after. A stun stops it where it is.
- **The swing** keeps its reach and arc from the body's centre, which is now the true point, so lining up by a small shift is real.
- **Facing and the walk animation** follow the stick (the sheets have four or eight directions; the build checks which and uses the nearest), and the feet beat by ground covered, as the adventurer's do (`walkBeat`), not once a tile.
- **The camera** already follows `E.rx, E.ry`, so it becomes smooth with no change.
- **What the others see.** Bots and the prey see the worked out tile, as now. Online versus is not built yet (network steps 3 and 4); when it is, the Minotaur's point is sent the way an adventurer's is.

#### Rules to remember (for the build)
- One switch, `minoFree(E)`, says whether a Minotaur moves freely (a person steers it, it is not stunned, not charging, not on a lane, not mid wall break or phase). Everything else asks it.
- One function moves it (`minoFreeMove(E,dt)`), called from the place `humanMinotaurStep` is called today. It never writes `E.r, E.c` except through the one "tile changed" helper, which also fires the step hooks.
- A new thing that needs the Minotaur on a tile corner (a new ability) calls the one "snap to corner" helper first.
- The tile helper must never return a tile whose two by two block has a wall: tests hold this on many mazes and many random walks.
- Never rename `E.r`, `E.c`, `E.rx`, `E.ry`, `E.moveDur`.

#### Decisions (Alex, 15 Dec 2026)
- The Minotaur should move smoothly, with more mobility and a little freedom within the halls.
- Hunter Mode and versus.

#### Not built or open (Alex to answer)
1. Only the Minotaur a person steers, and the game's Minotaurs keep their steps? Recommended: yes. (They can get a rounded turn at corners later, for looks only: a small Sonnet job.)
2. Body 1.6 tiles wide (0.2 of a tile free each side in a hall)? Recommended. 1.5 gives more room but starts to look as if it clips the wall art.
3. Any direction, diagonals too? Recommended: yes.
4. Same speed in tiles a second as today? Recommended: yes, and tune after playing.
5. Whether the adventurer's catch feel changes for bots (a Minotaur that can cut corners is a little quicker round a bend): only known by playing; the versus sims are rerun in the build.

#### Tests planned
- It moves any way the stick points, stops when the stick is let go, slides along a wall, and is no faster diagonally.
- On many mazes and random walks its 1.6 body never overlaps a wall, its tile always has a free two by two block, and it never reaches a tile a stepping Minotaur cannot reach.
- A tile change opens a secret door, sets off a mine and a trap room, and plays the step, once each.
- The swing, the charge, the wall break and the wall phase still work from a free position (they snap first), in Hunter Mode and versus.
- A Minotaur the game or a bot steers still moves by tiles, unchanged.
- The weary rule, the rush and the Hunter Mode depth pace still change its speed.

#### As built (15 Dec 2026)
- **Where.** In `labyrinth.html` just before `humanMinotaurStep`: `MINO_FREE_BODY` 1.6, `minoFree(E)`, `minoFreeSpan`, `minoFreeFits(bx,by)`, `minoFreeAnchor(bx,by)`, `minoFreeDoor`, `minoFreeAxis`, `minoFreeStep` and `minoFreeMove(E,dt)`. `humanMinotaurStep(E,dt)` still runs a charge and a lane as before and otherwise calls `minoFreeMove`.
- **The point.** `(E.rx-T/2, E.ry-T/2)` is the middle of its body. Each frame it moves `T x dt / E.moveDur` the way the stick points (so one tile a step time, as before; the trap room slow and the versus weary and rush rates apply), the x axis first and then the y, each stopped by walls on its own. A blocked axis comes flush to the wall.
- **Help at corners** (`MINO_FREE_ASSIST` 0.6): when the stick points nearly straight at a wall (`MINO_FREE_AXIS`) and the way would be open up to 0.6 of a tile to one side, it slides that way, so a turn into a side hall does not need a pixel exact line.
- **Its tile** is `minoFreeAnchor`: the nearest tile corner whose two by two block lies under the body. When it changes, `minoFreeStep` does what a step does: a mine it can see on the new ground makes it stop short and defuse (the same timed defuse), a hidden one goes off under it, the step thud plays. Pushing into a closed secret door opens it (`minoFreeDoor`).
- **On rails:** a charge and a lane (`laneCharge`, `chargeStep`) and the defuse are tile moves that start from where it stands; `minoFree` is false until they end. A stun stops it in place.
- **Feet and voice:** `E._freeWalk` is true in a frame it covered ground; the walk animation, the eight way facing (`faceEnemy`, only when the direction changes) and the snorts read `E.moving||E._freeWalk`.
- **Not done:** the step thud is still once a tile, not by ground covered. The Bruiser's wall break and the Blind One's wall phase were not tried from a free position by a test (they read its tile, which is always valid). No versus sim was rerun: the game's Minotaurs and bots did not change. Not saved in a run save (a Hunter Mode or versus run is never resumed).
- **Seen in a browser** on a phone sized page with the keys (Hunter Mode, a Classic): it glides, turns at once, comes flush to walls, faces the diagonals. Not yet played by a person, and not tried with the touch stick by hand (the stick feeds the same numbers the keys do).
- Tests: `tests/mino_free.test.js` (9), among them 12 mazes of random walks where its body is never in a wall and its tile is always one a stepping Minotaur can reach.

#### Part 2, as built: the game's Minotaurs (16 Dec 2026)
- **Diagonal steps** (`minoDiag`, at the top of `startEnemyMove`). A Minotaur the game steers plans on tiles as before. When the step it is about to take and the next one on its path make a diagonal, and the whole three by three block under both is bare floor (no wall, door, gate or trap in it), it takes the two as one diagonal step and faces the diagonal. The step takes 1.41 step times (`MINO_DIAG_K`, `minoStepDur`), so it is no faster over ground; the path is shorter. Never within 4 tiles of an adventurer (`MINO_DIAG_CLEAR`): near him it steps as it always did, so catching is unchanged. Never for a person's own, in a charge or a lane.
- **Soft turns** (`minoSoftTick`, `drawMinotaur`). Its picture follows its place with a lag of 45 ms (`MINO_SOFT_MS`), which rounds the hard turn at a corner and the start and stop of a walk. Drawing only: where it is for catching, mines and sight is unchanged. At a fast kind's pace the picture is at most about a fifth of a tile behind.
- **Measured** (bots only, 6 versus matches of 4 rounds, the same seeds, diagonals off and on): 50 diagonal steps in 15,643 steps. The halls are two tiles wide, so there is almost never open ground to cut across; only rooms give it. Escapes 37 and 44, captures 63 and 57: no difference beyond the noise of the bots. So the main game's tiers were not shifted and no tier needed retuning. What a player will see is mostly the soft turns.
- `MINO_DIAG` is a `let` so a sim can switch the diagonals off.
- Not done: the game's Minotaurs do not move freely as a person's does; their paths are still made of tiles. Not yet seen by a person.
- Tests: `tests/mino_ai_move.test.js` (5).

#### Build order and size
1. **The free movement itself, Hunter Mode and versus (Fable), BUILT 15 Dec 2026:** `minoFree`, `minoFreeMove`, the tile helper and its hooks, the snap before a charge, a wall break and a phase, facing and feet, tests, a versus sim. One branch.
2. **The game's Minotaurs (Fable), BUILT 16 Dec 2026:** diagonal steps where the corner is open, and a soft turn at corners. Measured: the tiers did not shift.

### MINOTAUR_VOICES_DESIGN

*HORNFALL: Minotaur voices*

Status: **built 14 Dec 2026** (branch minotaur-voices-design, `tests/minotaur_voices.test.js`). The As built section at the end wins where it differs from the design above. Alex's ask: a snort and a low growl now and then while it moves; a louder growl when it notices him; a roar when it gives chase; a couple of different low growls and snorts so it does not repeat.

#### What exists today (checked in the code)
A Minotaur has no voice of its own. It has a heavy step (`playMinoStep`), one looping rumble that follows the nearest one (`minotaur_rumble`), a grunt when hit (`hit_minotaur`), the Bruiser's wall smash, the Scout's bow and the Hound's howl. Nothing marks the moment it notices him or starts the chase.

#### The four voices
| Voice | When | Loudness | Files (new) |
|---|---|---|---|
| SNORT | Ambient, while it walks (wandering or hunting) | quiet, short | `mino_snort1.mp3`, `mino_snort2.mp3`, `mino_snort3.mp3` |
| LOW GROWL | Ambient, while it walks | quiet to middle, long and low | `mino_growl1.mp3`, `mino_growl2.mp3`, `mino_growl3.mp3` |
| NOTICE GROWL | The moment it first notices him | louder, one deep rising growl | `mino_notice1.mp3`, `mino_notice2.mp3` |
| ROAR | When it gives chase | loudest, a full roar | `mino_roar1.mp3`, `mino_roar2.mp3` |

Alex said "a couple" of choices, so three of each ambient sound and two of each of the loud ones. Alex records or finds them; until then each has a stand-in made in code (a `standin/` folder, as for the other sounds), and a recording dropped in at the path wins by itself. Each gets its row in chapter `SOUNDS` and chapter `CREDITS_ATTRIBUTIONS` when a file goes in.

#### When each one plays
- **Ambient.** Only while it is walking, not stunned and not standing still. A snort or a growl (never both together) at a random gap of **6 to 14 seconds** per Minotaur, so several Minotaurs do not sound in step. The choice is random but never the same file twice in a row for one Minotaur. Slightly more often while it hunts (4 to 10 s) than while it wanders.
- **Notice growl.** The moment a Minotaur first has his scent (`scentR` goes from none to set: the AI already sets this in one place for each kind). Once. It will not growl again until it has lost him and 10 seconds have passed, so a flicker of sight does not stutter.
- **Roar.** About **0.8 seconds after** the notice growl, if it is still hunting him: the growl is the head turning, the roar is the charge. It roars once per notice. The Bruiser roars as it starts a wall charge as well.
- A Minotaur that stands still, is stunned or is dead makes no voice. A stun cuts a voice in progress and cancels a roar that was coming.
- The Blind One has no sight, so its notice growl plays when it first hears him and heads for him (the same moment UNSEEN counts as noticed).

#### How it sounds to him
- All of it goes through `playSoundAt` like the steps: quieter with distance, panned to its side, so he hears which side it is on.
- **Range rule (Alex, 14 Dec): the snorts, the growls and the notice growl carry no further than a step does without the Horn, 16 tiles.** If he could hear them from further off without the Horn, the Horn would have nothing left to sell. They are louder up close, not further away.
- **Listening Horn:** those voices get the Horn's faint, muffled far tail, the same shape as the steps, out to 30 tiles, using the same `minoStepVol` curve so the two cannot drift apart.
- **The ROAR is the exception (Alex, 14 Dec): it carries across the whole map and from no direction (no panning).** The reason is multiplayer: if players ever share a maze, every one of them must hear the roar when another is spotted. So it is global: quieter and duller the further away it is (full at the Minotaur, half volume at 60 tiles and beyond, never silent), and the Horn changes nothing for it.
- No new edge dots: only far steps light a dot, and the voices do not.
- Pitch: each variant sits a little differently on the same files, as the steps do: Bruiser lower (0.85), Scout higher (1.1), Tactician slightly lower than Classic (0.95), Blind One a touch up (1.05) and given to snorts more than growls (it smells and listens).
- A pressure's Hound keeps its howl; the Hound's roar is its howl.

#### Fairness and noise
- The voices are heard only. They change nothing about what a Minotaur knows or does, and do not count as noise events for the AI.
- The notice growl and roar are a **tell**: they warn him that it has him. That is meant. They cannot be turned off (they are the game talking), but SFX volume governs them.
- UNSEEN (stealth design): the notice growl is the sound of failing it, so it is also a clear signal that the contract is lost.
- Hunter Mode: the human plays a Minotaur, so the human has no voice and the prey (AI) none either. No change.

#### Rules to remember (for the build)
- One function, `minoVoice(E, kind)`, picks the file, pitch and range; every caller goes through it. A new Minotaur kind needs a pitch row.
- The hook for noticing is one helper, called wherever the AI sets `scentR` from none to a tile (three or four places), never a copy of the test.
- A per Minotaur timer for ambient voice, reset on respawn; none stored in the save.
- `minotaur_rumble` stays as it is (the proximity drone); the voices sit on top of it.
- Sound rows and credits in the same commit as the file.

#### Tests planned
- Notice growl fires once per notice, not twice on the same sighting, and again only after losing him and 10 s.
- The roar follows the growl by about 0.8 s and only if it is still hunting.
- Ambient: only while moving, never while stunned or standing, gaps between 4 and 14 s, never the same file twice in a row.
- Range: **snort, growl and notice growl are silent past 16 tiles without the Horn** (a test walks each out to 16.5 and 40 tiles); with the Horn each is faint out to 30 and silent past it; inside 14 tiles the Horn changes nothing. The roar is heard at every distance, never panned. No voice in Hunter Mode.
- A stand-in exists for every file; a real recording wins.

#### Not built or open
- Whether the Bruiser and Tactician should each have their own recording of a notice growl (pitch only for now).
- Whether a death or victory should have a Minotaur voice (a satisfied snort when it catches him). Left out.
- **Sonnet** job: one function, a timer, four hooks, stand-ins.

#### As built (14 Dec 2026)
- Ten sound files named in `SOUND_FILES`: `mino_snort1..3`, `mino_growl1..3`, `mino_notice1..2`, `mino_roar1..2`. **Now real recordings** (update at the end): cut from one freesound recording. The code stand-ins (a buzzing throat with breath noise) remain only as the fallback if a file is missing.
- `minoVoiceTick(E,dt)` runs once per Minotaur per frame (game time, so a pause does not run its clocks). `minoVoice(E,kind)` picks the file; `minoVoiceFire` is the one door every voice passes (tests watch it); `minoVoiceVol(kind,dist,horn)` is the range rule; `minoHasHim(E)` says whether it has him.
- "Has him" is the facts the AI already keeps: a scent for the Classic, Scout and Bruiser; a heard sound (not a noisemaker lure) for the Blind One; the Tactician's "has seen you" chase window.
- Ambient gaps: 6 to 14 s wandering, 4 to 10 s once it has him; the first one 2 to 8 s after it starts. Snort or growl by chance (the Blind One snorts 65 percent of the time, the rest 45), never the same file twice in a row for one Minotaur. After a notice growl or a roar the ambient voice is quiet for 1.5 and 1.8 s.
- Notice growl: once when it gets him; again only after it has lost him and 10 s have passed. The roar follows 0.8 s later if it still has him and is not stunned. A Bruiser also roars at the start of a wall charge, but never twice inside 3 s. The Hound's howl counts as its notice, so it does not growl on top.
- Volumes (of the file's level): snort 0.4, growl 0.55, notice growl 0.95, roar 1.0. Pitch: Classic 1.0, Tactician 0.95, Bruiser 0.85, Scout 1.1, Blind One 1.05, with 5 percent of random wobble.
- **Not done:** the real recordings; tuning the volumes and the gaps by ear; the Bruiser and Tactician having their own notice growl files.
- **Recordings in (14 Dec 2026):** the ten files are cut from "Monster Growls and Grunt" by LaurenPonder (CC BY 4.0) with `scripts/cut_minotaur_voices.py`; the cut times are in chapter `SOUNDS`. Credited on the new CREDITS screen (main menu and SETTINGS, INFO) and in chapter `CREDITS_ATTRIBUTIONS`. Chosen by waveform, not by ear: the snorts are the least certain, because the source has only a few short grunt pulses.

---

### MULTIPLAYER_DESIGN

*HORNFALL: Versus, four adventurers against four Minotaurs*

Status: **steps 1a and 1b are built (14 Dec 2026): versus against bots on one device.** See "As built" at the end of this chapter for what is in and what is not. The network steps are not started. First written 14 Dec 2026 and revised twice the same day with Alex's answers (listed below). Alex's brief: a versus mode, four people on each team (adventurers and Minotaurs), and a way to stop the Minotaurs simply guarding the exit. His idea: the Minotaurs are not told exactly where the exit is, only a region that contains it, and the exit may sit anywhere in that region.

#### Alex's answers (14 Dec 2026)

1. **Nobody knows where the exit is until they find it**, adventurers included, exactly as in single player.
2. **Several rounds, with a merchant stop between them** where both sides choose what they spawn with next round.
3. **A caught adventurer can be rescued**, in the way of Left 4 Dead: a teammate finds him in a treasure room or a trap room. **The capture still costs points.** The game is **always four against four; bots fill every seat no human takes.** Points for each adventurer that escapes, and for **how close** the others got to the exit, **not survival time.**
4. **The merchant carries over** between rounds, and the **Minotaurs get a similar allowance** to buy special abilities.
5. The relay on a free cloud tier is accepted. 6. **Bots-only version first.**
He asked whether the Minotaurs score points as well. The answer is in "Points" below.

**Second round of answers (14 Dec 2026):** the rescue feel is kept; the points are kept (minus 15 a capture, Minotaur denial and captures); a catch-up payment for the losing team is yes. **Everyone starts as the red Minotaur (the Classic) and other kinds open as the rounds go**, and **the basic NPC abilities work for a person** (the notice distance and the rest). He asked whether the sides should swap every round, or stay for a number of rounds and then be chosen by the players or at random; the answer is in "A match" below.

#### What it is and why

One maze, two teams of four. A match is several rounds with the sides swapping every round, so each team plays both. Between rounds the merchant opens, and what you buy is what your avatar spawns with.

Why it is worth building: the game's whole idea is a Minotaur that out-thinks a person. A person playing the Minotaur, and a team of them, is the same idea turned around. Almost everything the game needs already exists: five Minotaur kinds with real differences, hearing and scent, the Listening Horn dots, the global roar (made for this, see MINOTAUR_VOICES_DESIGN), a moving exit, traps, treasure and trap rooms, a shop.

#### The rules (proposed)

| Thing | Rule |
|---|---|
| Teams | **Always 4 adventurers against 4 Minotaurs.** A seat with no human is a bot (the AI Minotaur, or Hunter Mode's AI adventurer). A human can take over a bot at any merchant stop. |
| A round | Adventurers start together; Minotaurs start spread near the middle. It ends when every adventurer has escaped or been lost, or the clock runs out. |
| A match | An even number of rounds (the host picks 2, 4 or 6; 4 by default). **The sides swap every round** (see below). The team with more points at the end wins. |
| Round clock | About 6 minutes (to tune). Without a clock a team that hides can stall forever. |
| Finding the exit | The exit is a floor tile like today. An adventurer who sees it has found it, and **the team shares what any member has found** (one map memory, the exit included). |

##### Swapping the sides

Three ways were weighed:

| Way | For | Against |
|---|---|---|
| **Swap every round** (recommended) | Both teams play both roles equally at every point, so the score is fair after any pair of rounds and even after round 2; nobody is stuck as the Minotaurs; a bad draw lasts one round; a bored team is only a round from a change. | A team's build is not kept within a role (but gold carries over, and the Minotaur kinds open by round number for everyone, so nothing is lost). |
| **Blocks of a few rounds, then swap** | Players learn a role and a merchant build pays off over several rounds. | A block is long if the role is not liked, and the score is only fair at the end of a pair of blocks. Offered as a host setting: 1 round a side (default) or 2. |
| **Chosen by the players, or at random, after a block** | Feels free. | **Choice**: both teams want the same role, and it cannot be settled fairly. **Random**: one team may draw the Minotaurs three times and the other once, so the match is decided by the draw. The only fair random is a shuffled order in which each team has the same number of rounds on each side, which is a swap with a surprise and no better than a swap. |

So the rule is: swap every round, and the host may set blocks of 2. A player's gold goes with the person, not the role.

##### Caught and rescued

- **Caught.** When a Minotaur's blow leaves an adventurer with no HP (the existing HP rules, so HP perks and the Scout's half damage count as they do in single player), the Minotaur takes him: he is put in a **cell** (a treasure room or a trap room of the maze, the ones that already exist, see TRAP_ROOMS_DESIGN) and cannot move or fight. **The capture costs the team points at once**, rescued or not.
- **Rescue.** His teammates are told he was taken, and hear his calls (a faint cry that carries its direction, now and then) but **do not know which room.** A teammate who reaches the cell and holds the spot for 3 seconds frees him. A trap room is a risky place to do that, and a treasure room is a Minotaur's natural post: that is the point of using them.
- **Lost.** A captive not freed within 90 seconds (to tune) is lost for the round. If every adventurer is a captive or lost, the round ends early.
- **A Minotaur may wait at the cell** for a rescuer. That is allowed: the cell is a bait and a gate-keeping post that does not give the exit away.
- **Not done in version 1:** the captive being moved, more than one captive per cell, and a Minotaur freeing or harming a captive.

##### Points

Two numbers per round, both counted **by what happened, not by time survived.**

| | Points |
|---|---|
| An adventurer escapes | 100, and 20 more for the first one out |
| One who does not escape | **Closeness:** up to 60, by how near he got to the exit (the smallest walking distance to it he reached, against his starting distance), so a near miss is worth much more than a lost wanderer |
| A capture | **minus 15** for the team (each time, even if he is rescued) |
| A rescue | plus 15 to the one who freed him |
| A Minotaur captures an adventurer | plus 20 to that Minotaur |
| An adventurer is held short of the exit | **Denial:** each adventurer's shortfall (100 minus the points he scored) is shared among the Minotaurs |

So **yes, the Minotaurs score too.** Denial is the same sum seen from the other side, which means a round is close to zero-sum and the side that is behind can see it. It also removes any reason to stand still: a Minotaur earns captures and denial by working the maze, and a gate guard has no gate to guard. Each person also has a personal tally (escapes, rescues, captures) for the end screen. All the numbers are guesses until measured.

##### The merchant between rounds

- Every player (bots included, who buy by a simple rule) has **gold**. A player starts the match with the same allowance (for example 400), is paid a flat amount at each stop, and keeps **what he found** in the maze and **what he did not spend** (it **carries over inside the match**). Nothing comes from the single-player profile: no perks, no gold, no levels. A cheated profile cannot matter, and a new player is on equal terms with a veteran.
- **Adventurers buy** the existing shop: weapons, mines, perks (Soft Shoes, X-ray, the Hunter's Eye arrow that points to the exit, and so on) and powerups. What an adventurer buys is for the next round.
- **Minotaurs: everyone starts as the red Minotaur (the Classic), and the other kinds open as the rounds go**, in the single-player order (`VARIANT_UNLOCKS`): round 1 Classic; round 2 adds the **Tactician**; round 3 adds the **Bruiser**; round 4 adds the **Scout** and the **Blind One**. Once a kind is open a player may pick it at any later stop. The pick is **free** (each kind's own good and bad points are the price: the Bruiser is slow, the Scout is fragile); a team may hold any mix, duplicates included.
- **Minotaurs buy abilities with gold** (a first list, each tied to something already built): **Listening Horn** (hear far), **Scent Sight** (see fading scent marks for longer), **Far Sight** (the notice distance 3 tiles wider), **Bull Rush** (a short burst of speed, with a cooldown), **Tracker's Stone** (see through the walls for 10 s, once, the Seeing Stone's twin). The Bruiser's wall charge and the Tactician's mines come with their kinds, so they are not sold.
- **A catch-up payment** goes to the team that is behind, so a lead does not snowball. The size is to be tuned.
- The stop is a short timer (30 s); a player who has not chosen gets the last round's choice.

##### What each side sees

- **Adventurers:** as in single player. Line of sight, the fog, what they remember. The team shares its map.
- **Minotaurs:** they know the maze's layout (it is their labyrinth) but **not where the adventurers are**, until the same senses the NPC Minotaur has pick them up (next section). The Blind One keeps its identity: hearing only. Hunter Mode has no fog for the Minotaur, so a limited view is new work.
- **The roar** is the team call: it carries across the whole map with no direction (as built). Adventurers hear that someone was spotted but not where. The Minotaur's teammates also get a map ping at the spotted place for 3 s, so a pack can close in. That ping is the Minotaur team's only voice in version 1; no voice or text chat.

##### The NPC's abilities work for a person (Alex, 14 Dec 2026)

A person steering a Minotaur has the senses and numbers the NPC has, so the single-player learning carries over and the AI bots (the same rules) are fair company:

- **Notice distance.** The NPC notices the player when he is within `visionRadius` tiles by **walking-grid distance with no line of sight needed** (Classic 12, Bruiser 14, Scout 14, Tactician as its own, Blind One by hearing). For a person: an adventurer inside that distance is **shown on his screen** (a marker through the walls) until he leaves it, and the notice triggers the same things as for the NPC: the notice growl, the roar 0.8 s later if the Minotaur is still after him, and the team's map ping. An adventurer with the **Shadow** powerup is not noticed (as with the NPC).
- **Scent.** What the NPC follows by scent is shown to the person as short fading marks along the noticed adventurer's route, and the place where he was last noticed.
- **Hearing and the Horn.** The Blind One's hearing (pinpoint 14 tiles, 7 against Soft Shoes, a blurred spot to 20, see STEALTH_DESIGN) and the Listening Horn's edge dots work as built.
- **Voices and the rumble.** The snorts and growls (heard to 16 tiles, farther with the Horn), the notice growl and the global roar are the NPC's; an adventurer's danger warning and rumble work by walking distance as now.
- **Numbers per kind.** `moveDurMult` (Classic 1.1, Bruiser 1.35, Scout 0.72, Blind One 1.25 times the base step), damage (Scout 0.5), the Scout's own crossbow, the Bruiser's wall charge, the Tactician's mines, mine defusing time per kind. The base step is one fixed value for the match (to tune); there is no quickening clock for a person.

#### The exit: nobody guards what nobody knows

The problem: if the Minotaurs know exactly where the exit is, the best play for all of them is to stand on it. Nothing else would be worth doing, and the adventurers could never win.

**What changed with Alex's answer 1:** the adventurers do not know the exit either. So the Minotaurs' hint is a real head start over four people who have to explore, and that has to be paid for elsewhere (a larger disc, the Hunter's Eye for sale to adventurers, a round clock long enough to explore). Both teams are searching; the Minotaurs search a smaller area.

##### Recommended: the hint region (Alex's idea), with three helpers

1. **A hint region, not a point.** The Minotaurs' map shows a faint disc. The true exit is placed **uniformly by area** inside it, not at its centre (so the centre is the least likely place to wait, and the edge the most). The disc lies wholly inside the maze and is centred on floor the Minotaurs can reach. A first radius of about **25 percent of the shorter side**: about 11 tiles on the smallest maze (55 by 43) and 17 on the largest (87 by 67). The exit is placed first, by the existing exit rules; the disc is then placed around it. The adventurers never see it.
2. **The disc shrinks.** At about a third and two thirds of the clock it contracts to a smaller disc **inside the old one** that still holds the exit (the new centre is chosen at random, as before). It puts the adventurers on a clock, and rewards the Minotaurs that searched instead of waiting.
3. **The weary rule.** A Minotaur that stays within 6 tiles of one spot for 25 seconds turns WEARY: 30 percent slower, and it growls (so the adventurers hear it, with the usual range). It clears the moment it walks off. Camping a cell or a likely corner is made costly instead of being forbidden, and it needs no secret information, so it cannot leak the exit.
4. **The humans give the exit away once someone finds it.** The team shares the find, so they all head one way, and the Minotaurs can read that (footsteps, scent, the Horn dots). **A good pack finds the exit by watching the adventurers.** Adventurers answer with decoy routes, quiet movement and noisemakers.

##### Options, not recommended at first

- **The shifting gate.** The first time a Minotaur comes within 6 tiles of the true exit, the exit moves once (the built Moving Exit does exactly this for a key: far from where it was, and the disc moves with it). It solves a Minotaur that finds the exit early, but wastes the adventurers' find, so it is a later choice.
- **A ward.** Minotaurs cannot enter the 3 tiles around the exit. Bumping into it tells them where the exit is, so it only helps if it is felt as a push and not shown.
- **Several gates, one real.** More work for the maze, and it dilutes the hint region.
- **The last mouth is 1 wide and player-only.** The maze already has 1-wide passages a Minotaur (2 by 2) cannot enter. An exit whose last tiles are such a passage cannot be stood on, only watched from its mouth. It stacks well with the weary rule.

#### How it is built

The game is one browser page that runs by frame time in floats, so exact lockstep between phones is risky.

| Question | Recommendation | Why |
|---|---|---|
| Who decides what is true | **One host player's game is the authority.** Others send inputs; the host sends back snapshots about 15 times a second (positions, states, items: a few KB). Each player predicts their own movement and is corrected. | No server has to run the game; the netcode is small; a Minotaur's tile steps are slow enough for 100 to 150 ms of delay. |
| How people connect | **A tiny relay on the web** (a free cloud tier, accepted by Alex): a room by a short code (for example `HORN-4K7Q`) that only passes messages between the host and the others. | Peer to peer without a relay fails for some phones (a share of networks block it). An account with the host is needed when this is built. |
| Cheating | Friends and codes only at first: no ranked play and no leaderboard until a server decides what is true. | A host can cheat. A later step is to run the same game on a server with no screen (the test harness already runs the game headless in Node), which would make the server the authority. |
| Steam | Use Steam's lobbies and networking on the PC build later. The match rules do not change. | See STEAM_DESIGN. |
| Drop out | A player who drops is replaced by a bot at once; a human can take a bot's seat at the next merchant stop. | A round is never wrecked by a bad connection. |

##### What has to change in the game

The big cost: **the game assumes exactly one player** (`P`). The AI hunts `P`, the fog and the camera follow `P`, the win and death screens, the profile, the perks, the shop and the run save are all for one person. This must become a list of players, with one marked as "me" on each device. It is the riskiest single step, so single player has to stay identical (a list of one) and every existing test must still pass.

The pieces that can be reused:

- A bot for each side: the AI Minotaur as it is, and Hunter Mode's AI adventurer. Always four a side, so the bots are not an extra, they are how a match with few humans works at all.
- A person-driven Minotaur: Hunter Mode already lets a person steer one.
- Sound, stealth, the Horn dots, the roar, the moving exit, the shop, traps, treasure and trap rooms (the cells), the five Minotaur kinds.

New: a lobby and room code, a ready check, rounds and scoring, the merchant stop and gold carry-over, captives and cells, the Minotaurs' limited view, the hint region, snapshots and prediction, the bot hand-over.

#### Build order (each is its own branch)

| Step | What | Model | Notes |
|---|---|---|---|
| 1a | **The list of players.** `P` becomes a list; single player stays identical. | **Fable** | Behind the existing tests. Risky, so alone. |
| 1b | **Versus against bots on one device.** One person plays either side; the other seven are bots. Rules, points, rounds with the swap, the merchant stop and carry-over, captives and cells, the Minotaurs' limited view, the hint region, the shrink, the weary rule. | **Fable** | Proves the rules and the balance **with no network at all**, which is where the real risk is. It is also the practice mode. |
| 2 | Measure and tune (see below) | Sonnet | A simulation of many mazes with bots on both sides. |
| 3 | **Over the net, with one human a side.** Relay, host authority, prediction, the drop-in bot. | **Fable** | |
| 4 | Four humans a side: lobby, room code, ready, spectating a teammate, quick pings. | **Fable** | |
| 5 | Voice or chat, ranked play, a server authority. | later | Only if the first four are liked. |

#### To measure (before anyone trusts the numbers)

All of these are guesses until a simulation of many generated mazes, with bots on both sides, says otherwise:

- The disc radius, with adventurers who must explore: the share of rounds in which the adventurers escape for 25 percent against 15 and 35, and the round clock that lets them find the exit at all.
- The Minotaur speed per kind against the adventurer's speed, and whether a person needs a short burst after a notice (as the AI quickens).
- Whether the weary rule can be gamed by two Minotaurs swapping a post, and whether camping the cells is too strong.
- The points: the escape and first-out bonus, closeness, the capture penalty, the rescue reward, and whether denial and captures together make the Minotaur side too rich.
- The gold: the allowance, the stop payment, the catch-up payment, the price of each Minotaur kind and ability.
- How quickly a pack finds the exit by following adventurers after one has found it, with and without noisemakers.

#### Alex's last answers (14 Dec 2026)

The kind schedule, the five abilities, swapping every round and four rounds by default: all yes. "Go."

#### As built: step 1a, the list of players (branch `players-list`)

Tests: `tests/players_list.test.js` (10).

- `P` is still what almost every function reads, but it now means "the adventurer being worked on". `players` is everyone in the maze and `ME` is the one this device shows. With one player the list is `[P]` and `usePlayer()` does nothing, so single player is unchanged (every older test passes).
- `usePlayer(pl)` points `P` at an adventurer and swaps the few globals that belong to one adventurer (`PLAYER_CTX`: his powerups, his walk cycle, the bot's route and memory). `eachPlayer(fn)` does it for all and always ends on `ME`.
- `addPlayer(r,c,{bot,hp,perks,name})` adds one. A bot uses Hunter Mode's AI adventurer (`huntPreyInput`); anyone else moves by `pl.input = {x,y}`, never by this device's keys. **`pl.input` is the hook a remote player will use.**
- A Minotaur hunts the nearest adventurer still in the maze (`preyOf`), and holds on unless another is 4 tiles nearer. **It does not stand still for good (Alex's clip, 15 Dec 2026):** a Minotaur that has stood on one tile for 6 s (`VS_CAMP_MS`, `vsCampCheck`; a long gap between asks, such as a stun, is not counted) lets that adventurer be for 12 s (`VS_GIVEUP_MS`, `_giveUp`): it does not see him, `preyOf` skips him while another is in the maze, and with nobody else it wanders. It may come back. This is what a Minotaur did that chased someone sitting in a gap too narrow for its four squares. It catches whoever it touches. **The head start is shown (Alex, 15 Dec 2026: it looked like the Minotaurs could not move):** for the first 10 s (`VS_HEAD_MS`) the Minotaurs stand, by design. Whoever steers one gets a toast each second (THE ADVENTURERS HAVE A HEAD START. YOU MOVE IN 7) and then GO. HUNT THEM; the status bar reads YOU MOVE IN 7s, or HEAD START 7s for an adventurer, who is told THE MINOTAURS ARE LOOSE when it ends. **The Tactician's mine is placed by hand where the person chooses (Alex, 15 Dec 2026):** MINE lights the squares in reach (`vsMineSpots`: its own four and the ring of floor around them) and the slot reads WHERE?; a tap or click on a lit square lays it there (`vsMineTap`, `vsLayMine`); MINE a second time lays it in the square in front, the way it faces (`vsMineFront`), for keys and a controller. It used to go under its bottom right square every time. **A Minotaur a person steers turns to face a wall it cannot walk into** (`humanMinotaurStep` calls `faceEnemy`), so it can look, or swing into a gap. **A Minotaur a person steers never catches by touch (Alex, 15 Dec 2026): walking into or over an adventurer does nothing, only the attack button does (`minoSwing`, `minoStrike`), in Hunter Mode and in versus. The three touch checks in `startEnemyMove` and `update` skip any Minotaur with `_human`. The LONG REACH boon in Hunter Mode now lengthens the swing by 25 percent a boon (it used to widen the touch).** An enemy arrow hits whoever it reaches.
- Another adventurer who loses his last HP is out (`playerDown`), one who reaches the exit is out and safe (`playerEscaped`); the run goes on. `mpHooks.down` and `mpHooks.escape` let a mode decide what that means.
- Not for the others yet: picking up items and gold, weapons, defusing, digging, the sheet actions (they walk and nothing else).

#### As built: step 1b, versus against bots (branch `versus-bots`)

Tests: `tests/versus.test.js` (15). Title screen: **VERSUS (4 v 4, BOTS)**. Everything is in `labyrinth.html` between the `VERSUS` banner and `hunterBtnHTML`.

- **The match.** `vsStart()`: team 0 is this device's player and three bots, team 1 is four bots. Four rounds, the sides swap every round (I am an adventurer in rounds 1 and 3). It opens on the merchant. The profile's numbers are put back when the match ends or is left (`_vsSnap`, `vsRestore`); a match is never saved or resumed.
- **A round** (`vsStartRound`): a 71 by 55 maze at Tier III pace, a sealed exit with one key that lies in a trap room (see "As built: a fair start and a sealed exit" and "As built: the key's room" below), two trap rooms or three, no pressures. Four adventurers start together; four Minotaurs start as long a walk from the exit as they do, at least 16 tiles away, and **wait 10 seconds** (`VS_HEAD_MS`, new: without it the bots were caught at the start). Six minute clock.
- **Caught** (`vsCapture`): by the ordinary HP rules. He is put in a cell: the treasure room if an adventurer can walk into it, otherwise one of up to ten closed-in nooks, spread apart and away from the exit. A teammate within about a tile and a half for 3 s frees him with 1 HP (`vsFree`); 90 s unfreed and he is lost. He cries every 6 s (a sound with direction). If I am taken I watch a teammate, and the game runs at the same speed as when I played (it ran three times as fast until 15 Dec 2026; Alex found the bots too fast to follow, so the spectator fast-forward was removed).
- **Points** (`vsScoreRound`): as designed. Escape 100, first out 20 more, closeness up to 60 (by the least walking distance to the exit he reached), capture minus 15, rescue plus 15; Minotaurs 20 a capture plus the denial.
- **The exit.** Adventurers must find it (a bot by coming within its sight; the find is shared, and I am told the direction). **A Minotaur is not shown it**: instead the hint disc (radius a quarter of the shorter side, the exit anywhere in it by area), which shrinks to 65 percent inside itself at 2 and 4 minutes. **A bot Minotaur runs the NPC's own AI with the exit swapped for a guess inside the disc** (`vsAI`, `vsGuess`), so it patrols the disc and cannot guard what it does not know. **The Minotaurs never find the exit** (`VS_MINO_FINDS` is false; Alex, 16 Dec 2026: a known exit is too easy to hold with choke points). Until then one that came within 3 tiles of it found it for the pack; now not even standing on it shows it, to a person or to a bot, and the disc is all they have. What follows from it: the bots' rubble rule in versus needs a known exit, so the Minotaur bots do not use rubble there.
- **The weary rule**: 25 s within 6 tiles of one spot and a Minotaur moves at 70 percent until it walks off (bots and people alike).
- **Steering a Minotaur.** No fog. An adventurer is drawn only inside the notice distance (by distance, no line of sight, as the NPC; the Blind One only what moved within 14 tiles in the last second), or while the Tracker's Stone is lit; the Shadow powerup hides him. Noticed trails fade over 4 s (12 with Scent Sight), a teammate's notice pings for 3 s. **FIRE swings what it carries** (below). **The bar holds a slot for each thing it can use** (`vsSlots`, `vsRenderSlots`): a Tactician's mine first (one every 10 s), then Bull Rush, then the Tracker's Stone, each with its own picture, a countdown under it, and dimmed while it is not ready. Tap a slot or press its number; INTERACT uses the first one that is ready. A press speaks only of the thing it used (a Tactician is never told about a stone it does not have). Listening Horn, Scent Sight and Far Sight work by themselves and take no slot. A Scout also shoots by itself as the NPC does.
- **The merchant** (`vsStop`, 30 s, then the round starts by itself): gold 400 to start, 150 at each stop, 100 more for the side behind, and what I pick up in the maze. As an adventurer I buy from twelve of the shop's perks; as a Minotaur I pick a kind (free; Classic, then Tactician in round 2, Bruiser in 3, Scout and Blind One in 4) and buy abilities. **What is bought lasts one round.** Bots buy by a plan (chapter `PREY_AI_DESIGN`, step D): only what a bot can use, seat by seat, and a Minotaur bot buys the abilities of its kind.

- **The same look as Hunter Mode (Alex, 14 Dec 2026: the two are alike, so they should look alike).** The roster pill is Hunter Mode's red one ("VERSUS", the kind I steer or the pack I face, the round). A noticed adventurer's trail is Hunter Mode's red footprints and he wears its pulsing red halo, which fades over 4 s after he slips out of the notice distance. The Horn's dots are red. The rules were not changed: Hunter Mode still shows the prey everywhere, versus still shows an adventurer only inside the notice distance.
- **The swing is an attack (both modes; Alex, 14 Dec 2026).** FIRE while steering a Minotaur swings (`minoSwing`, at most one every 700 ms): the attack animation the way it faces and the swing sound, a punch for a kind with no weapon. **It strikes the adventurer in front of it and in reach** (`minoStrike`: beside it or with one empty tile between, within 60 degrees of its facing, never through a wall), by the same HP rules as a touch, so a wounded one is taken to a cell. A Scout looses a bolt the way it faces (2 s to wind again). **In Hunter Mode a swing that lands or a bolt that reaches the prey wins the hunt** ("YOU STRUCK IT DOWN", "YOU SHOT IT DOWN"). Bots do not swing.
- **The Scout's aim, and nothing fires by itself (Alex, 16 Dec 2026; branch `mino-attack-buttons`).** In versus a Scout a person steered shot by itself whenever an adventurer was in reach and in sight (the bot's rule, left on for him). That is gone: in every mode a person's Minotaur shoots, swings, charges, rushes, lays a mine and uses a trick only when its button is pressed. A Scout the game steers shoots as before. **The aim line** (`drawMinoAimLine`, shown when the aim line setting is on): a dotted line from the middle of his body the way the bolt will go, pale when it would hit nothing, red with a ring on the adventurer it would hit, faint while the crossbow winds. **Aim assist** (`minoAim`): the bolt goes the way he faces, one of eight; if an adventurer stands within 40 degrees of that way (`MINO_AIM.CONE`), in reach, with no wall between (`minoShotClear`), the bolt is turned onto him, the nearest to the way he faces if there are several. In versus it only helps toward an adventurer the Minotaur notices (`vsMinoSees`), so not one in shadow. The line shows exactly what FIRE will do. Not seen on his phone yet.
- **A person's Bruiser aims and charges (both modes).** `minoCharge`: eight tiles in a straight line the way it faces, carving its full 2 by 2 through any wall with the NPC's own step (`chargeStep`, now shared), stopping dead at a fortress room; the stick does nothing until it ends; 12 s to recover. In versus it is the CHARGE slot (and INTERACT when it is first on the bar); in Hunter Mode it is INTERACT.
- **Fixed the same day:** the merchant's list could not be scrolled on a phone (the page takes no touch scrolling unless a list asks for it; a finger that slides more than 10 px is now a scroll, not a purchase, and the list keeps its place after a purchase). Other adventurers' footsteps were all heard at full volume, because the listener was whoever was taking his turn; the listener is now always this screen's own actor, and a teammate's steps are quieter and carry 12 tiles.

- **Every ability has its own picture** (horn, nose, spyglass, gust, crystal ball; a bomb for the mine), in the merchant and on the bar. The merchant's kind list shows each kind's head.
- **An adventurer is never left in stone (Alex, 14 Dec 2026: "versus spawned in stuck in a wall").** `vsUnstick(pl)` sets any adventurer whose square is not floor (or is a fallen gate) on the nearest floor square, for everyone at the end of `vsStartRound` and every frame of `vsTick`; the person gets the toast MOVED OUT OF THE WALL. It is a guard: about 3,000 rounds of bots and walks (spawn cell, reach, exit distance, real-time walking with a pickaxe and Fleet Foot) never put anyone in a wall, so the cause was not found. If it happens again, note what was bought at the merchant and whether the page was reloaded.
- **A Minotaur stands on the middle of its four squares (all modes; Alex, 14 Dec 2026: like a large figure beside a medium one).** Its place in the code is still the middle of the bottom right of its four squares; it was drawn there, so it sat half a tile to the right of what it really fills. `drawMinotaur` now shifts the whole figure (glow, name, rings) half a tile left and one tile up (`MINO_DRAW_DX`, `MINO_DRAW_DY`), so its **feet are on the point where the four squares meet** and the body rises from there. (First built with the body centred on that point and the feet 0.35 of a tile below it; Alex, 14 Dec 2026, wanted the feet on the cross, not at the bottom of the four squares.) Drawing only: what it fills, catches and blocks did not change.

**What a simulation of bots against bots says** (8 mazes, one round each): 1.5 of 4 adventurers escape, 4.3 captures and 1.8 rescues a round, and a round lasts about 2 minutes of the 6. So the Minotaurs are ahead and the clock and the shrinking disc hardly matter yet. Step 2 (measure and tune) is still to do with many more mazes.

**Not built, or different from the design:**

- **The bots are simple.** A bot adventurer explores, runs from Minotaurs it sees or hears within 9 tiles, shares the exit and goes to free a teammate (it is told which cell, which a person is not). (Out of date since the bots' brain was built: they pick things up, fight, lay mines and shop by a plan; chapter `PREY_AI_DESIGN`.)
- **Trap rooms as cells** are not in. Versus has trap rooms since 16 Dec 2026 (the key's room), but no captive is held in one. Cells are the treasure room and nooks.
- The other adventurers now pick up gold, weapons, powerups and the pickaxe (chapter `PREY_AI_DESIGN`, step A); and use blades, clubs and bows (step B); traps wait for step C.
- No pre-game choice of side or number of rounds, no blocks of 2 rounds, no spectating a chosen teammate.
- The Minotaur's hearing without the Horn is only the ordinary positional step sounds.
- Not checked by a person at all: how it plays, the balance, the sounds, the screens on a real phone. A browser at phone size was played through all four rounds with no script error.

#### As built: a fair start and a sealed exit (branch `vs-fair-start`, 16 Dec 2026)

Alex played a round where the adventurer bots were out about 20 seconds in (10 of them his own head start wait). He asked for three things: the exit always key locked, the key always in a trap room, and the exit the same distance from both sides. A count over 24 old starts showed why: the adventurers began 62 to 240 steps from the exit, and the Minotaurs 18 to 182, with no link between the two.

**Built:**

- **The same walk for both sides.** The adventurers start `VS_EXIT_MIN` (110) to `VS_EXIT_MAX` (175) steps from the exit, counted as a walk, not a straight line. Every Minotaur starts as long a walk from the exit as they do, give or take `VS_EXIT_TOL` (8 percent, never less than 6 steps), counted for his own 2 by 2 body (`vsDistMap2`). He also starts `VS_MINO_GAP` (16) tiles from the adventurers and apart from the other three (`vsMinoSeats`). The Minotaurs no longer start about the middle.
- **A maze that cannot do this is drawn again**, up to `VS_EXIT_TRIES` (14) times (`deal` in `vsStartRound`, which gives the perks again each time because `initGame` uses them up). Measured over 60 rounds: 2 mazes drawn on average, 10 at most. The upper limit of 175 is there because past it the only floor as far from the exit as the adventurers are is the floor beside them.
- **The exit is always sealed.** One key lies in the maze (`vsPlaceKey`): at least `VS_KEY_FAR` (60) steps of walking from the adventurers' start and from the exit, not in the treasure room, and at least `VS_KEY_MINO` (10) tiles from a Minotaur's start.
- **One key opens the exit for the team** (`doorOpen`, `vsKeyTaken`). Whoever takes it, everyone is told, and the exit stays open if he is caught afterwards. The status line reads SEALED or OPEN. A person on the sealed exit is told the team needs the key.
- **Bots.** A bot adventurer no longer walks to a sealed exit: it goes on exploring. Once one of them has seen the key the whole team knows where it is, none of them forgets it, and the nearest free bot fetches it however far (in `Wits.loot`). It still will not go while a Minotaur it knows of is beside the key.

**Measured, bots in every seat, 5 matches of 4 rounds (80 adventurers):**

| | Old start, open exit | Fair start, open exit | Fair start, sealed exit |
|---|---|---|---|
| Escapes | 31 | 63 | 28 |
| Captures | 62 | 23 | 73 |
| Rescues | 13 | 6 | 21 |

The fair start by itself hands the round to the adventurers, because the Minotaurs no longer stand between them and the exit. The sealed exit brings it back to about where it was. The key was taken in 12 of 20 rounds; a round lasted 56 seconds to the full six minutes, about 2 minutes 15 in the middle.

**The key inside a trap room** was built the same day: see "As built: the key's room" below.

**Not checked by a person:** how the new start and the sealed exit play. The Minotaurs do not look for the key or guard it.

#### Design: the key's room (16 Dec 2026; built the same day, see "As built: the key's room" below)

Alex's rule: in versus the key always lies inside a trap room. His answers (16 Dec 2026): (1) only the three rooms an adventurer walks through, the Arrow Wall, the Pitfall and the Fire Vents, never a puzzle room that seals; (2) a Minotaur cannot walk in; (3) the room is not marked, the adventurers have to find it.

**What the player meets.** Somewhere in the maze is a walled room with one door, one tile wide. Inside, past the plates, the hollow tiles or the vents, lies the key where the room's prize would lie. An adventurer crosses the room by the same rules as in the main game and takes the same harm for a mistake, so a careless one comes out wounded with four Minotaurs about. The door is one tile wide, so no Minotaur fits: inside, an adventurer is out of reach, and the hall outside is where a Minotaur waits for him.

**What has to be built.**

- **The room in a versus maze.** `stampTrapRooms` returns at once in versus today. It will stamp the key's room, one of the three kinds by the maze's own dice, as a treasure room (one door, 1 wide). The maze loop of the fair start (`vsStartRound`) gains one more test: the room fits, its door is at least `VS_KEY_FAR` steps of walking from the adventurers' start and from the exit, and at least `VS_KEY_MINO` tiles from a Minotaur's start. A maze that fails is drawn again, as now. `vsPlaceKey` then lays the key on the room's prize square.
- **The three rooms for any adventurer.** Each room's code reads the one adventurer of the main game (`P`): who stands on a plate, who falls, who burns, who is told. The build makes each of the three act on whichever adventurers are inside, person or bot, and hurt only the one who made the mistake. The heavy door of a treasure room (hold to open) stays: it costs a few seconds in the hall, and an open door tells a Minotaur someone has been in.
- **Bots in the room.** A bot goes in only for the key (never for gold), only when no Minotaur it knows of is near the door, and one at a time. It knows the safe way the way a careful person does: the plate free path of the Arrow Wall, the tiles without dust in the Pitfall, the dark moment of the Fire Vents. It makes a mistake now and then (rarer at `VS_BOT_SKILL` 0.8) and pays for it in HP like a person.
- **Finding it.** The room's walls are plain to see, so "find it" means walking the maze until the room comes into sight. A bot that sees the room tells the team, as with the exit; a person who sees it is not announced (he can lead the team there or go himself).
- **The Minotaur side.** A person steering a Minotaur sees the whole maze, so he sees the room, and a one tile door is a choke point of exactly the kind Alex has just ruled out for the exit. See question 1.

**Alex's answers (16 Dec 2026, second round).**

1. **Two rooms, the key in one.** The other holds gold, and nothing tells a Minotaur which is which.
2. **The key's room holds no gold.** The key is the prize.
3. He added: "Other traps can be randomly distributed as well." Settled (third round): the same three kinds, and usually just the two rooms with an occasional third.

**Build order.**

| Step | What | Model |
|---|---|---|
| 1 | The room in a versus maze, the key on its prize square, the three rooms working for a person in versus | Fable |
| 2 | The three rooms working for every adventurer at once, and the bots walking them | Fable |
| 3 | Measure with bots (escapes, captures, how often the key is taken; today 12 of 20 rounds) and tune | Sonnet |

**To measure before it is trusted:** how often a bot dies or is caught on the way out of the room; whether rounds still end before the six minute clock; whether two rooms still fit the 71 by 55 maze with the fair start rules (if drawing takes too many mazes, the distance rules give way first, not the room).

#### As built: the key's room (branch `key-room-1`, 16 Dec 2026)

Steps 1 and 2 of the design are built together, on one branch: a build with rooms the bots could not walk would have left the key out of their reach.

**The maze.**

- A versus maze holds **two trap rooms, and a third about one time in four** (`VS_ROOM.THIRD`, 0.25): only the Arrow Wall, the Pitfall and the Fire Vents (`VS_ROOM.KINDS`, read by `trapKindsOpen` and `trapRoomCount`). Each is a treasure room: one door, one tile wide. No guard chamber and **no heavy door** in versus (a bot cannot hold one open; this differs from the design, which kept it).
- **The key lies on the middle prize square of one of them** (`vsKeyRoomPick`, `vsKeyIntoRoom`), and that room's own prize is taken away. The other rooms keep their prize (gold, now and then an Aegis). The key's room is one whose door is at least `VS_KEY_FAR` (60) steps of walking from the adventurers' start and from the exit, and `VS_KEY_MINO` (10) tiles from a Minotaur's start.
- A maze with fewer than two rooms, or with no room that may hold the key, is drawn again with the other fair start rules (`VS_EXIT_TRIES` is now 30). Measured over 60 rounds: 3.4 mazes drawn on average, 11 at most, half a second at worst in the test bench. If every try fails the key lies in the open as before (`vsPlaceKey`); that did not happen in 60 rounds.
- **No Minotaur walks in.** The door is one tile wide, and in versus no charge and no pick breaks a trap room's wall (`trapWallLocked` holds for every room there, not only the sealing kinds). No captive is held in or beside a room (`vsCells`).
- **A person's Minotaur is not shown what lies in a trap room** (`drawItems`): he sees the rooms, not which one holds the key.

**The rooms act on every adventurer** (`trapRoomsTickMulti`, versus only; the main game runs the old tick unchanged). Each adventurer's coming and going is his own (`pl._trapRoom`). A room's clock runs once a frame; the room then looks at each further adventurer near it with no time passing, so a plate, a hollow tile or a flame acts on whoever stands there and hurts only him. The Pitfall remembers who fell (`st.fall.who`): only he is held while he climbs, and he is the one set down at the first tile. A room that another adventurer springs does not turn this screen's danger music or show its toasts.

**Bots** (`vsRoomErrand`, called from `huntPreyInput`).

- A bot never walks into a room on its own: every room square, doorway included, is in its shut set from the start (`vsRoomShut`, seeded in `Wits.of`), and what lies in a room is worth nothing to it (`Wits.value`).
- A room whose door a bot has seen is known to the team (`t.vsSeen`, set in `Wits.look`; a person walking in sets it too).
- **One bot at a time** (`VS.keyBot`), the nearest free one, goes to the nearest room the team has seen and not looked into. It steps to the first tile inside and looks: no key, the room is marked (`t.vsChecked`) and it walks out, leaving the gold. The key: it walks the room's safe way, in order (`st.way`, now recorded by the three builders), takes the key and walks the same way back.
- In the Fire Vents it steps onto a grate only while that grate is dark with `VS_ROOM.VENT_NEED` (750 ms) of dark left.
- **Its mistake is rolled, not acted.** On `VS_ROOM.SLIP` (15 percent) of fetches, at one tile of the way, the room gets it: the room's own harm and noise, as for a person. A bot has one hit point unless it bought more, so a mistake usually means a capture.
- It does not start while a Minotaur it knows of is at the door, and drops the errand in the hall if it has to flee or a teammate needs freeing. Inside the room it finishes whatever happens outside. With the key, at the first tile inside, it waits while a Minotaur it knows of is within `VS_ROOM.DOOR_DANGER` (6) tiles of the door, `VS_ROOM.WAIT_MS` (20 s) at most.

**Measured, bots in every seat, 5 matches of 4 rounds (80 adventurers):**

| | Key in the open | Key in a room |
|---|---|---|
| Escapes | 28 | 18 |
| Captures | 73 | 87 |
| Rescues | 21 | 29 |
| Rounds in which the key was taken | 12 of 20 | 10 of 20 |

The team saw 27 of about 45 rooms and looked into 24. A bot was hurt by a room twice. Rounds ran 51 seconds to the full six minutes, about two and a half minutes in the middle. So the room costs the adventurers about a third of their escapes: most of the loss is rounds in which the bots are all caught before they find the right room. Tuning that is step 3 (a Sonnet job).

**Not built, or different from the design:** no heavy doors in versus; a bot's mistake is a roll, it does not step on a wrong tile; the Minotaur bots do not look for the key's room or wait at its door on purpose (they come to a room's noise as they come to any trap noise); a person who finds a room is not announced to the bots unless he walks in. **Not played by a person at all.**

#### Design: getting ready for human players (20 Dec 2026, design only, nothing built)

Alex asked how to set the game up for a human 4 v 4 later. The answer: **build the seams now and the network later.** Each seam below is useful on one device first (cleaner bots, easier tests, a spectator view), so none of it is wasted if online play is delayed. Single player and bot versus must look and play exactly as they do.

**What blocks a human today.** Versus is written for one person at this device. His actions are direct calls on his own pieces (`minoSwing(VS.myMino)`, `vsBuy(id)`, `vsPickKind(kind)`, the slot bar), the merchant answers only to "me", and the player list has one `ME`. Movement already has its door (`pl.input = {x, y}`, chapter step 1a), but nothing else does.

##### The seven seams

1. **One door for every action (commands).** Every thing a seat can do becomes a small plain record: `{seat, type, ...}` with types `move` (the stick), `fire`, `interact`, `slot` (n), `buy` (id), `pickKind`, `ready`, `ping`. A key or a touch on this device makes a command, a bot makes a command, and later a command arriving from the net is applied the same way. Anything a person can do that is not a command cannot be done by a remote person. This is the main piece of work and the riskiest, so it is its own branch behind the existing tests.
2. **Seats instead of "me and the bots".** Eight seats (`team`, `kind`: person or bot, a `controller` id). A seat can change controller at any time: a bot takes over a dropped person at once, and a person takes a bot's seat at the next merchant stop (already in the rules). Today team 0 is "me plus three bots"; it becomes "four seats, one of which happens to be the local person".
3. **Team views (what each side is allowed to know).** One function builds what a team may see: the Minotaur team's view has the hint disc but **never the true exit** and only adventurers inside the notice distance; the adventurer team's view has its own shared map. The local game uses it too, so a test can prove the Minotaurs' view leaks nothing. The same function later decides what the host sends each team, so a hacked client cannot read the exit.
4. **Snapshots.** `vsSnapshot(view)` returns plain data (seat positions and facing, hp, who is a captive and where, items, the clock, the disc, scores) and `vsApplySnapshot` makes another game show it. About 15 a second, a few KB. The maze is **not** sent: it is built from a seed (the daily mode already builds a maze from a seed with `mulberry32`), so the host sends the seed, the settings and the round number. A client predicts only its own movement and is corrected by the next snapshot; everyone else is shown a little behind, smoothed.
5. **A pretend network first.** A `Net` object with `send` and `onMessage`, and a **loopback** version that joins two or more headless games in one test run, with a delay, jitter and dropped packets set by the test. The whole of the netcode (join, host, commands, snapshots, drop-out, bot takeover) is then built and tested with no real network at all. The test harness already runs the game without a screen, so the same thing is a server later if a trusted authority is wanted.
6. **One real transport first: a web socket relay with room codes** (as chosen: a free cloud tier, a code like `HORN-4K7Q`, the relay only passes messages). It works the same in a browser, the Android app and the PC app, so phone and PC players can share a match. The Steam PC build can use Steam lobbies later; the match rules and the seams do not change.
7. **A version check.** The room handshake carries the game version and a protocol number; a phone on an older build is told to update instead of joining and desyncing.

**What is not needed.** Lockstep, a fixed simulation step, or syncing the random numbers. The host alone runs the game and everyone else only shows snapshots, so exact agreement between devices is not required. A fixed step is only wanted if a headless server is built.

##### Seat choice: co-op, versus, and any mix (Alex, 20 Dec 2026)

Alex wants co-op as well as versus, and any combination between: for example four people as two adventurers and two Minotaurs, or all four as adventurers, or all four as Minotaurs. This is exactly what the seats in seam 2 already allow, so it needs no new machinery, only a lobby.

- **The lobby is a seat board.** Eight seats in two rows: four adventurer seats and four Minotaur seats. Each person taps any open seat; every seat nobody takes is a bot. The host can also move or clear a seat. Up to eight people can join; four is the usual number.
- **Co-op and versus are not two modes, only two shapes of the same board.** All the people on the adventurer seats is co-op (against bot Minotaurs). All the people on the Minotaur seats is the reverse (a pack of people against bot adventurers). People on both rows is versus. Any split is allowed (three adventurers and one Minotaur, two and two, and so on). The lobby shows a plain label from what was chosen: CO-OP, PACK, or VERSUS.
- **Always four a side**, whatever the number of people, so the rules, the maze and the points do not change. Bots are never an extra.
- **Swapping the sides needs a rule.** With people on both rows, swapping every round (the default in chapter "Swapping the sides") puts each person on the other row the next round. With people on one row only, swapping would turn a co-op team into the Minotaurs, which is not wanted. So the host has a setting **SIDES: SWAP EACH ROUND or STAY**: the default is SWAP when both rows hold people and STAY when only one does. With STAY the match is plain rounds of the same side, and the points are kept per person as well as per team.
- **Mixed teams.** A team may be half people and half bots. Points count the same: a person's tally is his own, and the team's sum is the team's.
- **Choosing a seat is free of cost.** A person who picks a Minotaur seat picks a kind from those open at that round, as in the rules; a person on an adventurer seat buys from the merchant as in the rules.
- **Joining late.** A person who joins mid match takes an open seat (a bot's) at the next merchant stop, and a person who leaves hands the seat to a bot at once (seam 2).
- **To measure when it exists:** with one row all people and the other all bots, the bots' skill sets how hard co-op is, so a bot difficulty setting for the opposing row (the tier of the Minotaur AI, the skill of the bot adventurers) should be on the lobby board.

##### A friendlier first online release

Finding eight people at once is hard for a small game. Because bots fill every seat, **the first online release can be the seat board with a few people on it**: co-op, one to four people on the adventurer seats against bot Minotaurs, or a person steering a Minotaur among bots. Full 4 v 4 is the same code with more seats taken, so nothing is thrown away.

##### Order

| Step | What | Model |
|---|---|---|
| R1 | Commands: every action a person takes goes through one door. **Built 20 Dec 2026** (see "As built: step R1") | Fable |
| R1b | An adventurer in another seat: fire, interact, the held actions (dig, defuse, hide, open), the backpack. **Built 20 Dec 2026** (see "As built: step R1b") | Fable |
| R2 | Seats and controllers; team views; the merchant for any seat; the SIDES setting. **Built 20 Dec 2026** (see "As built: step R2") | Fable |
| R3 | Snapshots, plus the loopback `Net` and a test of two games agreeing through a bad connection. **Built 20 Dec 2026** (see "As built: step R3") | Fable |
| R3b | What a joined device did not show: trap rooms' moving parts, sounds, other figures' walk and attack motions, toasts, moving its own figure at once. **Built 20 Dec 2026** (see "As built: step R3b") | Fable |
| R4 | The relay and room codes; one human a side; drop-out to a bot | Fable |
| R5 | The seat board lobby (co-op, pack, versus, any mix up to eight people), ready check, spectating a teammate, quick pings | Fable |

R1 to R3 change no player-facing behaviour and can be done and played for weeks before any server exists. They fit between the current steps 2 (tuning) and 3.

##### Store and privacy (do not forget)

- **Ship 1.0 without online play.** The Play Data safety answers, the privacy page and the Steam survey are all "no data leaves the device" today. Online play changes them (a name and an address seen by the relay, user interaction in the age rating), so it comes as an update with `STORE_LISTING`, the privacy page and the credits changed in the same commit.
- **No chat in the first version**, only preset pings: free text brings reporting and moderation duties from the stores.
- A host who cheats is accepted for friends and codes only (see "How it is built"): no ranked play and no leaderboard until a server decides what is true.

##### Alex's answers (20 Dec 2026)

1. **Ship 1.0 offline, online comes as an update:** yes.
2. **Crossplay between phone and PC:** yes, with one relay for all. Alex's worry: aiming and facing the right way are hard on a phone, so versus against a mouse needs **aim assist** (see below).
3. **The lobby is the seat board** with CO-OP, PACK and VERSUS only as labels: agreed.
4. **SIDES default** (SWAP when both rows hold people, STAY when only one does): "Not sure, your suggestion works", so it is the default.
5. **R1 starts before the bug and balance check.** R1 to R3 change no behaviour, and the bug and balance check is then done on the new command and seat code, so it also catches anything R1 broke. The check is a Fable job and so are R1 to R3, so they can follow one another in the same sitting.

##### Design: aim and facing help on a phone (Alex, 20 Dec 2026; design only)

Crossplay puts a thumb against a mouse. The problem has two halves, and the answer must not tell a player what he cannot see (the same rule as the aim line, chapter `AIMING`).

- **Facing.** A phone has one stick, so a figure faces the way it last walked and cannot turn without stepping. Idea: **tap FIRE (or SWING) turns to the nearest target that can be seen and is in reach, then acts.** With no such target it acts the way it faces, as today. A target is chosen only from what the player is allowed to see (a Minotaur he can see, or an adventurer inside the notice distance), so it never reveals anything.
- **Aim.** The drag-to-aim already gives any angle (chapter `AIMING`). Add **a soft pull**: a shot that would miss by less than a few degrees a target that can be seen is bent onto it. The pull is small and the same for everyone who turns it on.
- **A Minotaur's swing.** A swing hits only inside 60 degrees of the way it faces (`minoStrike`), which a thumb on a stick can easily miss. Touch players get the turn-to-nearest on SWING and charge; a mouse player already aims.
- **Setting:** AIM HELP: OFF / LOW / HIGH, one switch for the facing turn and the pull. The default is LOW on a touch screen and OFF with a mouse and keyboard, and it is shown in the roster so nobody is surprised. In versus it is the same strength for both sides' touch players, and a lobby setting can switch it off for a match (for people who want a strict fight).
- **Built 20 Dec 2026** for the bow, the Scout's crossbow and the swing (chapter `AIMING`, "Aim help"). Alex's answer: the bow was the hard one, the Scout most of all. The charge, the roster mark and the lobby switch are not built.

#### As built: step R1, the command door (branch `commands-r1`, 20 Dec 2026)

Tests: `tests/commands.test.js` (8). Nothing a player sees or feels has changed; the full suite passes as before.

- **The door.** `cmd(type, data)` makes a plain record `{seat, type, ...}` for this device, `cmdSend` shows it to any listener (`Cmd.taps`, where a network will hook on) and `cmdApply` carries it out for whoever sits in that seat (`cmdActor(seat)`: his merchant record, and the Minotaur or adventurer he steers). A record from another device will be handed to the same `cmdApply`.
- **Seats.** In versus a seat is team times 4 plus place, and this device is seat 0 (`Cmd.me`). Outside versus there is one seat, 0. Seats that change hands are step R2.
- **The types** (`CMD_TYPES`): `move {x, y, run}`, `fire {ang}`, `interact`, `interactUp {quiet}`, `cancel`, `weapon {i}`, `slot {id}`, `mineAt {r, c}`, `buy {id}`, `pickKind {kind}`, `ready`.
- **Every handler uses it.** The keys, the fire and interact buttons, the hotbar, the Minotaur's slot bar, the mine tap, the controller and the merchant's buttons call `cmd` (or `playerFire` and `playerInteract`, which are now one line each: the door). What they used to do is `advFire`, `advInteract` and `advInteractUp`. A test fails if a handler goes round the door.
- **Walking.** `movePlayer` and `minoFreeMove` still read this device's keys and stick for its own figure, but pass them through `localMove`, which sends a `move` only when the stick changes and then moves by what the figure holds (`pl.input`, `E.input`). A held key is one record, not sixty a second.
- **Works for a seat that is not this device's, proven with no network:** steering a Minotaur (`move`), its attack (`fire`, with an angle for a Scout), INTERACT and every slot (mine, charge, rush, stone, the tricks), a mine laid on a chosen square, an adventurer's walking and running, his choice of weapon, and the merchant (each seat pays from its own purse, only at the stop).
- **What had to become each Minotaur's own.** The mine choice and the Tracker's Stone were kept once for the whole match (`VS.mineAim`, `VS.stoneUsed`, `VS.stoneUntil`); they are now on the Minotaur (`E._mineAim`, `E._stoneUsed`, `E._stoneUntil`) and the old names still read and write this device's own (`vsOwnState`). `vsSeesFor(E, pl)` is what a person steering that Minotaur may be shown; `vsMinoSees` is the same for this device. `vsBuy(id, mem)` and `vsPickKind(kind, mem)` take the seat's record.
- **Nothing is said on the wrong screen.** While a record for another seat is carried out, `Cmd.quiet` is set and `showToast` says nothing.
- **Different from the design: bots do not send commands.** The host's game runs its bots directly, as now. A command is for a seat a person holds, so making bots talk through the door would add work every frame for no gain.
- **Left for step R1b, and built there (below):** an adventurer in another seat could not fire, interact, hold or cancel, and the backpack was a plain local call.

#### As built: step R1b, an adventurer in another seat (branch `commands-r1b`, 20 Dec 2026)

Tests: `tests/commands.test.js` (15 in all, 7 of them for this step). Nothing a player sees or feels has changed.

- **Fire.** `cmdApply` points `P` at him (`asOther(pl, fn)`, which hands `P` back) and runs the same `advFire` this device's adventurer uses. Inside it, what belongs to this screen is skipped for anyone else (`isMe()`): the HUD, the run tallies, aim help (another seat's angle arrives already helped by its own device) and this profile's range perk. His arrow carries `by` (him), and his blade's stun is his (`stunEnemy(..., P)`). Bows, crossbows with their reloads, blades, clubs, mines, dynamite and the bell all work.
- **Interact and the held actions.** This device's own adventurer keeps his in the old globals with their bars on the screen. Another seat's are kept on him: `pl._holdE` (his button is down) and `pl._hold = {kind, t, need, ...}` for `defuse`, `hide`, `dig` (pickaxe or bare hands on rubble) and `door`. `otherInteract` starts one by the same rules and in the same order as `advInteract` (a puzzle room's press first); `otherHoldTick` runs each frame in `othersTick` and ends it when he lets go (`interactUp`), walks (`move`), cancels (`cancel`) or the thing is gone. It also rests his pickaxe and reloads his bow.
- **One set of results.** What a finished hold does to the maze is now shared code used by both: `defuseFinish`, `hideFinish`, `digFinish` (and `trapDoorOpen`, which was shared already). This device's own ticks call them too, so the two cannot drift apart.
- **The backpack** is a record: `bar {i, w}` puts weapon number `w` of what he carries on slot `i` of his bar, and `w` below 0 clears the slot. This device's backpack screen uses it.
- **`CMD_LOCAL_ONLY` is empty**, and a test holds it so.
- **Refused:** a seat a bot holds, and an adventurer who is caught, lost or out.
- **Left for step R2, and built there:** the **Seeing Stone** for another seat. Another seat's hold has no bar on any screen yet (his own device will draw it from the snapshot, step R3). The pause and opening the backpack are local screens, not records. Held INTERACT for this device's own adventurer is still read from its key each frame.

#### As built: step R2, seats, SIDES and what a seat may know (branch `seats-r2`, 20 Dec 2026)

Tests: `tests/seats.test.js` (10). The versus on the title menu (one person, seven bots, sides swapping) is unchanged: with no seat list everything is as it was.

- **Seats.** `vsStart({seats, names, sides})`: `seats` is a list of eight (team times 4 plus place). `'me'` is this device, any other word is another person (his controller's id, kept as `mem.ctl`), nothing or `'bot'` is a bot. This device can sit in any seat (`Cmd.me`; `vsMe()` is its record, `vsMyTeam()` its team); a bot in seat 0 is HOLT (`VS_BOT_NAMES`). `vsSeats()` gives the board as plain data. Leaving the match puts this device back in seat 0.
- **A round with people in it.** `vsStartRound` gives every adventurer seat a person holds a figure steered by records (`bot:false`), and marks every Minotaur a person holds `_human`. The figure `initGame` makes is this device's own adventurer when it is one (whatever its place), and seat 0's otherwise. A person's figure stands still until a record moves it.
- **SIDES** (`VS.sides`): `'swap'` (the teams change sides every round, as now) or `'stay'` (team 0 are always the adventurers, so team 0 is the adventurer row of the seat board and team 1 the Minotaur row). Asked for in `vsStart`, or by `vsSidesDefault(seats)`: swap when both rows hold people, stay when only one does. `vsAdvTeamOf(round)` and `vsNextSide(team)` read it. The score screens speak from this device's own team.
- **Ready.** The round starts when every person at the stop has sent `ready` (`mem.ready`), or when the stop's clock runs out as before. With one person it starts at once, as now. A bot's seat cannot say it.
- **Taking and leaving a seat.** `seatTake(seat, ctl, name)`: a person sits in a bot's seat, **only at a merchant stop**, one seat a person, never this device's. `seatLeave(seat)`: a bot has the seat at once and takes its bot name back; in the middle of a round the Minotaur goes back to the AI and the adventurer to the bots' brain, and records for that seat stop acting. One who leaves at the stop does not hold the round up.
- **What a seat may know** (`vsViewFor(seat)`, plain data, the stuff of the snapshots in step R3):
  - Everyone: the round, the clock, the scores, his own gold, the seat board.
  - A **Minotaur's seat**: the hint disc and **never the exit** (not even after the adventurers find it); his pack in full; an adventurer only if he himself notices him or his own Tracker's Stone is lit (`vsSeesFor`); a ping where a packmate first noticed one (`VS.notes`, kept beside the old `VS.pings`, which are this device's only); how many are held.
  - An **adventurer's seat**: the exit only once his team has found it; never the disc; his team, but **not a captive's cell**; a Minotaur only within the light with a line to any of its four squares, or through glass while his Seeing Stone lasts (`vsAdvSees`); his own stamina and held action, for his bars.
  - At the stop: gold and the seat board, nothing of the maze.
- **The Seeing Stone for another seat** is his own (`pl._seeMs`, run down in `otherHoldTick`): it is spent from his pack and changes his view, not this screen.
- **Honest limits.** This screen is still drawn the old way, not from `vsViewFor`; the two use the same rules (`vsSeesFor`, the exit find) but an adventurer's view is a rule of thumb (the light's radius and a line of sight), not the fog picture itself, and it does not yet carry items, traps, the map he has explored or sounds. Those come with the snapshots (R3). There is no lobby screen: the seat board is data and functions only (R5). Gold another person's adventurer picks up in the maze goes where a bot's does.

#### As built: step R3, snapshots and the pretend network (branch `snapshots-r3`, 20 Dec 2026)

Tests: `tests/net.test.js` (9), run over `tests/netloop.js`, a pretend network that joins a hosting game and joined games in one process and can add delay, jitter and lost messages from a seeded dice. Also run for real: three browser pages (a host, an adventurer on a PC sized page, a Minotaur on a phone sized touch page) passed messages by hand and stayed in step, and both joined pages drew their own side. Nothing on the title menu has changed and nothing here can be reached from a button yet.

- **Who does what.** `netHost()` makes this device the host: it runs the whole game as before. `netJoin(name, seat)` makes it a joined device: its own game does not run at all (`update` hands over to `netClientFrame`), every record it makes goes to the host (`cmdSend` hands it to `netClientCmd`), and it shows what the host says.
- **The messages** are plain JSON text: `hello` (with `NET_PROTO` and the game version), `welcome` (the seat), `no` (why: `version`, `round`, `full`, `nomatch`), `cmd` (a numbered record), `hb` (still here), `snap` (a numbered picture, and the number of the last record the host has), `bye`. How the text travels is not this code's business: whatever carries it takes `Net.out` and hands arrivals to `netIn(from, data)`. Step R4 puts a web socket there.
- **Joining.** A `hello` at a merchant stop is given the seat asked for, or the first bot's seat (`seatTake`); in the middle of a round it is told `round` and asks again until the stop; another version is told `version` and stops asking. **A bot's shopping is undone when a person takes its seat** (`mem.shopGold`): he gets the full purse and chooses for himself.
- **The same maze from a seed.** `vsStartRound` now seeds each deal (`_rand = mulberry32(seed)`, as the Daily does) and keeps `VS.deal = {seed, perks, round}`; the joined device builds the identical maze, trap rooms and all, with its own `initGame`. Walls dug or fallen since are sent as `cuts` against the maze as dealt (`VS.grid0`). The maze itself is never sent.
- **A snapshot** (`netSnapshot(seat)`, about 15 a second, `NET_SNAP_MS`) is `vsViewFor(seat)` plus what is needed to draw: the deal, the cuts, his own purse and purchases, and near him the items, mines and arrows in flight; for an adventurer his weapons and bar. Nothing beyond what the seat may know: **no message to a Minotaur's device ever carries the exit** (a test reads every one), and its game holds the exit as off the map.
- **Showing it** (`netClientApply`): the seat board, scores and the stop (the ordinary merchant screen, whose buttons already make records); in a round the figures the picture names, glided toward where the last picture put them (`netClientFrame`, which also keeps the camera, the fog and this device's own walk cycle going).
- **A bad line.** Pictures are whole, so a lost one is replaced by the next and an old one is dropped. Records are numbered: the joined device sends again what the host has not said it has (`NET_RESEND_MS`), and the host carries each out once, in order. Tested with 120 ms delay, 90 ms jitter and three messages in ten lost: two shots were two shots, and her screen ended where the host had her.
- **Whose seat.** The host stamps every record with the sender's own seat, whatever seat it names (the gap noted in the check below is closed).
- **Leaving.** `bye`, or eight seconds of silence (`NET_LOST_MS`): a bot has the seat (`netDrop`, `seatLeave`). Leaving a match as a joined device restores this device's own game (`netLeave`).
- **Tests that named mazes by seed** (`vs_rooms`, one each in `versus` and `bot_tools`) were moved to seeds that fit the new dealing; the rules they check did not change.
- **Left for step R3b, and built there (below):** trap rooms' moving parts, sounds, other figures' motions, toasts, and moving his own figure at once.
- **Still true:** a whole maze's layout can be worked out from the seed by someone who alters his copy of the game (the host is trusted among friends; a server is the cure). The seat board screen and HOST and JOIN buttons are step R5, the relay step R4.

#### As built: step R3b, what a joined screen shows and hears (branch `joined-screen-r3b`, 20 Dec 2026)

Tests: six more in `tests/net.test.js` (15 in all). Three linked browser pages were run again: the joined adventurer's page showed the key in its room, the host's adventurer beside her and the round's words.

- **Trap rooms.** A room's moving parts (`doors`, `objs`, `st`, `entered`, `cleared`, `sprung`, `hurt`, `vsKey`) are plain data, so they are sent as text (`netRoomPack`): the rooms within 12 squares of him in every other picture, and one of the others in turn every eighth, so a lost picture is made good within a few seconds. A figure inside a room's state (the one who fell in a pit) is named by seat and becomes that figure on the joined device. The exit's seal (`exitLocked`) and a pit's hold (`_trapLockMs`) are sent too. The room's kind and shape come from the seed, as before.
- **Sounds.** On the host, every `playSoundAt` in a versus round is also kept as an event (`netEvent`, the last 80). Each picture carries the events he has not said he has, and only those within the sound's own reach of his figure (so a far off bang tells him nothing). His device plays them through its own `playSoundAt`, so loudness and side are worked out from where he stands. Each is heard once, over a line that loses messages (his messages say the last one he has, `ev`).
- **Words.** What his own actions say (OUT OF RANGE, WALL BROKEN, the pickaxe's rest and so on) was dropped while the host carried out his record (`Cmd.quiet`); it is now sent to his seat as an event (`Cmd.seat`) and shown by his own `showToast`. The round's words are made on his device from the pictures (`netClientApply`): the round and his side, the end of the head start, the key taken, the exit found, caught and freed. A lost hit point flashes and shakes his screen.
- **Other figures.** A figure in the view now carries the action it is in the middle of (`act`: sheet, row, time, rate, facing; a Minotaur's charge as `ch`) and what an adventurer holds (`wpn`). The joined device starts that action when a picture first names it (`netAct`), walks each figure's legs while it glides (its own `_an` for an adventurer, `tickAnims` for a Minotaur), and draws the other adventurers each with his own motion (`drawOthers`, the joined branch). His own crouch over a mine and his pickaxe swing come from his held action.
- **His own figure moves at once.** `netClientFrame` steps his adventurer with the same speed and the same walls as `movePlayer` (and his Minotaur as `minoFreeMove` does, not before the head start ends), using the speed the host last gave (`self.rate`). Where the host has him is the truth: more than 2.5 squares off he is put there, more than 0.9 off he is eased there while he walks, and when he stands he settles on it. Tested with a fifth of a second of delay: he moves within four frames of the key, stops at a wall on his own screen, and ends within two pixels of the host.
- **Not built, said plainly.** No bars for a held action on a joined screen (the crouch and swing show, the filling bar does not). Sounds that are not placed in the maze (`playSound`: a few of the host's own interface sounds and the round's music changes) are not sent; the danger music does not follow the host's. A Minotaur's sound dots and the adventurers' explored map memory are made on the joined device from what it sees, not sent. Steps of walking figures are heard only where the host makes them as placed sounds. None of this has been played by two people on two real devices over the internet: that needs step R4.

#### Design: step R4, the relay and room codes (20 Dec 2026, design only, nothing built)

Steps R1 to R3b made a host and joined devices that stay in step when something carries their text messages. Step R4 is that something: a small **relay** on the internet. It only passes messages between the people in one room. It runs no game, keeps no account and stores nothing.

##### Where the relay could live (looked up 20 Dec 2026)

| Service | Free allowance that matters | Good | Bad |
|---|---|---|---|
| **Cloudflare Workers with a Durable Object** (recommended) | 100,000 requests a day and 13,000 GB-s of running time a day. An incoming message counts as a twentieth of a request; outgoing ones are free. Over the limit, it fails with an error until midnight UTC: no bill. No card asked for at sign up. | No waking delay. One object for each room, which is exactly a relay room. Runs near the players. | The code is written for Cloudflare's own kind of server. A little more setup. |
| Render, a free web service | 750 hours a month. | An ordinary Node program, the simplest to write and the same code can run on a PC. | It goes to sleep after 15 minutes without traffic and takes about a minute to wake, so the first host of the evening waits. It may be restarted at any time, which ends every match in progress. |
| Supabase Realtime (broadcast) | 200 connections at once, 100 messages a second, 2 million messages a month. | Nothing to write on the server. | Far too small: one four person match sends about 30 messages a second and about 20,000 in all, so two matches at once reach the per second limit and about a hundred matches use the month. |

**How far the Cloudflare allowance goes.** A four person match of twelve minutes (the host sending one bundled message for all three joined devices fifteen times a second, each joined device about five a second) is about 21,600 incoming messages: about 1,100 requests and 92 GB-s. So roughly **90 such matches a day** before the request limit, and the limit resets every day. That is plenty for a launch among friends and a first few hundred players, and the paid plan is 5 dollars a month if it is ever outgrown.

**Not chosen: device to device (WebRTC).** No relay cost, but some home and phone networks block it without a paid helper server, it needs a meeting server anyway, and it shows each player's network address to the others. A relay hides that.

##### What the relay does

- **A room is a code.** The host asks for a room and is given a code like `HORN-4K7Q` (four characters from letters and digits that cannot be mistaken for each other: no O, 0, I, 1). The others type it. A code lives only while its room is open.
- **It passes text and nothing else.** A message from the host names who it is for; a message from a joined device goes to the host with that device's id stamped on it by the relay (so nobody can pretend to be another seat: the host already stamps each record with the sender's seat). The host may bundle several devices' pictures in one message, to spend fewer requests.
- **It tells the host who came and went.** A closed connection is a `bye` at once, which is quicker than the eight seconds of silence the game otherwise waits.
- **Limits, so it cannot be abused:** eight connections a room (a host and seven), a size cap on a message, a cap on messages a second from one device, rooms closed after two hours or ten minutes of silence, a cap on wrong codes from one address.
- **Coming back.** A joined device whose connection drops (a phone changing from wifi to mobile data) is given a short token when it joins and may come back with it within the eight seconds and keep its seat.
- **If the host leaves, the match ends** and everyone is told. Moving a running game to another device is not planned for the first version.
- **What it knows.** The room code, the names people typed, and the network addresses of the connections, as any web server does. It stores none of it. This is what the privacy page and the store forms must say when online play ships.

##### What goes in the repo

- `relay/` : the relay itself (one small file for Cloudflare, its settings file, and a note on how to put it up). The room's rules are written as plain code that the tests can run without Cloudflare.
- In the game: a web socket that fills `Net.out` and `netIn` (the only two places the rest of the code touches), the relay's address as one constant, and an `ONLINE` switch that is **off** until the store pages are ready, so the 1.0 builds carry no way in.
- Tests: the room's rules by themselves; and a real web socket test on this machine with a stand in relay (the same room code, run as a small local server) joining real browser pages, which is as near to the real thing as can be checked without Alex's account.

##### What Alex does (about fifteen minutes, once)

1. Make a free Cloudflare account with his email. The password is typed by him, never sent here.
2. In PowerShell at `E:\TheRoom\relay`: `npx.cmd wrangler login` (a browser opens: he approves), then `npx.cmd wrangler deploy`.
3. It prints an address ending in `workers.dev`. He sends that address here; it goes in the game as the relay's address.
4. Later changes to the relay are the same one command.

##### What cannot be checked here

The relay cannot be put up or run from this work environment: only Alex's account can. Everything up to the socket is tested here; the first real match over the internet is his to try, with two devices.

##### Alex's answers (20 Dec 2026)

1. **Cloudflare for the relay:** yes. He will make the account and put the relay up from his PC later.
2. **If the host leaves, the match ends for everyone:** yes, for the first version.
3. **Room codes like `HORN-4K7Q`:** yes.
4. **Online play on or off in the builds:** "We can turn it on. Is there any harm in it?" The answer given: no harm in the game itself, but three things must then be true before a build with it goes to a store, so they are part of this step and step R5, not left for later:
   - **The store forms and the privacy page must match.** Today they say nothing leaves the device. With online play on they must say that a room code, the name a player types and his network address pass through the relay and are not stored, and the age rating forms must say that players can meet other players online (with no chat). A form that does not match the app can get it refused or taken down.
   - **Names.** A typed name is shown to strangers who have the code. So online play uses a short name with a plain word filter, or one of a list of ready names, and there is no chat: only the preset pings of step R5.
   - **It has not been played by real people yet.** The buttons say BETA until it has.
   So: **on, marked BETA, with the privacy page and `STORE_LISTING` changed in the same commits.** An `ONLINE` switch stays in the code so it can be turned off in one line if the relay is ever down for long.

#### As built: step R4, the relay and room codes (branch `relay-r4`, 20 Dec 2026)

Built as designed above, with Alex's answers. Tests: `tests/relay.test.js` (11) over `tests/relayhub.js`. Real check: `node scripts/relay-check.js` (three browser pages over real web sockets, not part of the suite).

- **The relay is `relay/`.** `relay/room.js` holds the rules of a room and knows nothing of Cloudflare, so the tests run the very same rooms. `relay/worker.js` is the Cloudflare Worker (one Durable Object per room), `relay/wrangler.toml` its settings, `relay/local.js` the same relay for a PC (`node relay/local.js 8787`, no installs).
- **What a room does.** A host asks for a room and is given a code like `HORN-4K7Q` (letters and digits that cannot be mistaken for one another: no I, O, 0 or 1) and a secret token. Up to seven others join by code. A joined device's text goes to the host stamped with who sent it; the host's text goes only to whom he names. The relay never reads the game inside the text.
- **Limits.** 8 to a room. A message over about 98,000 characters, rubbish that is not the agreed shape, or more than 60 a second from a joined device (120 from the host) closes that line. A room ends after 10 minutes of silence or 2 hours whatever happens. Wrong codes from one address are slowed.
- **Dropped lines.** A joined device that loses its line keeps its place for 6 seconds and comes back with its token: the host never knew. Gone longer, the host is told and the seat becomes a bot (step R3's rule). The host has 10 seconds to come back with his token; after that the room ends and everyone is told THE HOST HAS LEFT.
- **Nothing is stored.** The room is held in memory while it lives and is gone when it ends. No names, codes, addresses or game text are written anywhere. A test reads the relay files and fails if a storage call appears.
- **In the game:** `ONLINE` (the one switch), `NET_RELAY` (the relay's address, empty until Alex's relay is up), `Sock`, `onlineReady`, `onlineHost`, `onlineJoin`, `onlineCode`, `sockOpen`, `sockIn`, `sockTick`, `sockShut`, `onlineOver`, `ONLINE_WHY`. The socket only carries what `Net.out` and `netIn` already spoke in step R3: none of the game rules changed. A lost line is retried 8 times with the token before the player is sent to the title and told why.
- **Names.** `netNameClean` keeps letters, digits and spaces, 12 at most, upper case, and swaps a name holding a rude word for PLAYER and the seat number. The word list is kept scrambled in the page so the source does not read as a list of insults. It is a plain filter and will miss clever spellings: with no chat, a name is all a stranger can type.
- **Found on the way: mazes were not the same on every device.** Two browser pages given the same seed built different mazes. The cause: the maze shuffled with `arr.sort(()=>_rand()-.5)`, and a browser's sort does not ask a random comparator the same questions every time (the first run on a page differs from later ones, and from Node). So the Daily Gauntlet's "same maze for everyone" was not always true either. Both shuffles in `genMaze` now use `shuf(arr)`, a plain Fisher-Yates shuffle with the maze's own dice. **Every seeded maze changed once because of this** (today's Daily included), and from here on a seed gives one maze everywhere. About twenty tests that leaned on one seed's layout were moved to seeds that fit.
- **Two more bugs the real pages showed.** A joined device crashed drawing gold or a key (the snapshot left out how to draw them: gold now gets `GOLD_DEF`, other things carry their name, icon and colour). A new run of another size could draw the old map at the new size for one frame and crash (`resizeCanvas` now waits for the new maze). The first could only happen on a joined device. The second could happen in the single player game, rarely.
- **Checked for real.** Three Chromium pages (a host, an adventurer, a Minotaur on a phone sized touch page) played through `relay/local.js` and through the real Worker code under `wrangler dev`: code given, both seated, same maze, her keys moved her on the host, her screen within half a pixel of the host's, the Minotaur's device holds no exit, a cut line came back to its seat, the host leaving sent both to the title. All passed on both.
- **Not built, said plainly.** No button reaches any of this yet (step R5: HOST and JOIN marked BETA, the seat board, ready check, pings, typing a name). `NET_RELAY` is empty, so `onlineReady()` is false in every build until the address is filled in. It has not crossed the real internet or a phone network. The wrong code brake lives in one Worker's memory, so it slows a guesser and does not stop a determined one (a code is one of about a million and a room lives minutes).
- **To put the relay up (Alex, once).** Make a free Cloudflare account in the browser (he types the password, never here). Then on the PC: `cd E:\TheRoom\relay`, `npx.cmd wrangler login` (a browser page asks him to allow it), `npx.cmd wrangler deploy`. It prints an address ending `workers.dev`. That address goes into `NET_RELAY` as `wss://...`.

#### Relay address in (21 Dec 2026, branch `relay-address`)

Alex put the relay up on his Cloudflare account (the Worker `hornfall-relay`, beside his Fentheris Worker). `NET_RELAY` is now `wss://hornfall-relay.selphwraith.workers.dev`, so `onlineReady()` is true and **PLAY ONLINE (BETA) shows in every build from here**. The relay was not reachable from the build machine (its network allows only a short list of hosts), so the first real test over the internet is Alex's, on two devices. Before this build is uploaded to any store: the Data safety form, the content rating answers and the privacy page must say what the chapter STORE_LISTING says for online play. The relay is on the free plan: it fails with an error over the daily limit and never bills.

#### As built: step R5, the lobby, ready check, pings and watching (branch `online-r5`, 20 Dec 2026)

There was no separate design turn: Alex said "go" on the list in the table above (seat board lobby, ready check, spectating a teammate, quick pings, typing a name, buttons marked BETA). Tests: `tests/lobby.test.js` (7) over `tests/relayhub.js`. Also driven by hand in two real browser pages (a PC host and a phone sized touch page) over `relay/local.js`.

- **The button.** PLAY ONLINE (BETA) is on the title under VERSUS, **only when a relay address is set** (`onlineReady()`). `NET_RELAY` is still empty, so no build shows it until Alex's relay is up and its address is put in.
- **The ONLINE screen** (`#onlineOv`, `onlineMenu`): a name box, HOST A MATCH, a code box, JOIN WITH A CODE. The name is kept on the device for next time (`hornfall_online_name`), starts as the profile's player name, and must pass `netNameClean`: nothing is made up for him. A code may be typed in any case, with or without HORN and the dash. While joining it says what is happening (joining, a round is being played and he will be seated when it ends, the line dropped) and CANCEL stops it. Every way a join can fail comes back to this screen with the reason (`ONLINE_WHY`: no such room, full, another version, removed by the host, host left, relay not reached).
- **The lobby** is the first merchant stop of a hosted match (`vsBoardOn`, `vsBoardHTML`, `vsBoardWire`, `vsBoardRefresh`). The screen is headed THE LOBBY and carries the **seat board**: the room code with COPY, two rows of four seats (ADVENTURERS, MINOTAURS), each with its name, BOT, YOU, CHOOSING or READY, and a line saying CO-OP, PACK or VERSUS with SIDES. The board stays on every later stop screen of the match.
- **Taking a seat** (`seatMove`, record `seat`): in the lobby a tap on a bot's seat moves you there. The seat you leave is a bot again and the one you take gets a full purse (a bot's shopping there is undone, as in step R3). After the first round nobody changes seats: a team is not changed under a match.
- **SIDES** follows the rows until the host sets it (`vsSidesAuto`, `vsSetSides`): swap when people sit on both rows, stay when on one. The host's button on the board switches it, in the lobby only.
- **The host clears a seat** (`netKick`): two taps on a person's seat. That person is told THE HOST REMOVED YOU FROM THE ROOM and is back at the ONLINE screen; a bot sits down; the same connection is not let back in (a new join by the code is: this is for friends, not a ban).
- **Ready check.** The button reads START THE MATCH for the host in the lobby and READY for everyone else, then WAITING FOR n MORE. The round starts when every person has pressed it. **The lobby never starts by itself.** Later stops start by themselves after a minute (`VS_STOP_ONLINE_MS`), so one slow shopper does not hold the rest; the versus against bots keeps its 30 seconds.
- **Play again.** At the end the host has PLAY AGAIN (`vsRematch`): a new match in the same room, everyone in his seat, back in the lobby. A joined device's end screen says the host can start another.
- **Quick pings** (`vsPing`, record `ping`, `VS_PINGS`): OVER HERE, HELP ME, DANGER HERE, GOOD. The round button on the map opens the four; Q on a keyboard is OVER HERE. A ping goes to **my own team only**, as a line of text (the name and the set phrase) and a ring where I stand, or at the edge of the screen toward it, for 4 seconds (`vsDrawSays`). One every 1.5 seconds. A captive's ping carries no place: his team must still find the cell. **There is no free text anywhere:** a record names one of the four and nothing else in it is shown.
- **Watching a teammate** (record `watch`, `vsEyeOf`): one who is caught or has escaped looks over a teammate's shoulder, and FIRE moves to the next. On a joined device this is new: the host now sends him **what the watched teammate sees** (the Minotaurs in that light, the things near), where before his screen stayed where he fell.
- **Names.** The host's typed name is his seat's name on every device (it was YOU, which other devices would have shown as their own). A joined device shows real names, with YOU under its own seat.
- **A seat the host let go.** A device the host stopped hearing from (8 seconds) is now told so when it speaks again (`gone`) and asks for its seat back at the next stop by itself; before, it sat with a frozen picture.
- **Bugs found on the way.** `vsStart()` with no options would have crashed after a first edit here (caught by the tests before any commit). One who left at a stop made every bot shop a second time, which lowered what a later joiner was handed back: now only the seat he left shops (`vsBotShopOne`).
- **Not built, said plainly.** No relay is up, so nothing has crossed the real internet or a phone network: the first real test is Alex's, on two devices. A match cannot be joined in the middle of a round (only at a stop; the screen says so and waits). No bot difficulty setting for co-op. No way to pick the number of rounds. A gamepad cannot work the ONLINE screen or the seat board (touch, mouse and keyboard can). On a phone the name and code are typed with the phone's own keyboard, which covers part of the screen while it is up. The ping button sits on the map's top right corner on every layout and has not been judged on a real phone.

#### The first real test and what it found (21 Dec 2026, branch `fix-join-move`)

Alex hosted on his phone and joined from the PC, co-op, over the real relay. Hosting, the code, joining, the lobby and the round all worked: the first time this crossed the internet. One bug: **on the PC his own figure was pulled back to where it started**, while the phone showed him walking normally and everything else moved on both screens.

- **Cause.** The host sent every place in its own screen pixels. A tile is a different number of pixels on every screen (the phone's are smaller than the PC's), so the PC read the phone's pixels as a place many tiles away from where its own figure stood and put it back there every frame. Other figures were drawn in the wrong squares too; only his own was fought over. The tests had missed it because every test device had the same size of tile.
- **Fix.** Places cross the wire in tiles (`netU`, to a thousandth of a tile): adventurers, Minotaurs and arrows in flight. The joined device turns them into its own pixels. `NET_PROTO` is now 2, so a build from before this is told to update and is not let into a room with a newer one.
- **Two more found by looking for the same kind of thing** (what differs between two devices):
  - **The host's menu or backpack froze the match for everyone.** A match that someone else has joined no longer stops for them (`netHosting`). Alone, or against bots, they pause as before.
  - **Game pace.** The world runs at the host's GAME PACE setting. A joined device stepped its own figure at its own setting, so with different settings it ran ahead or behind and was dragged. The host now says its pace (`v.pace`) and the joined device steps by it.
- **Tests.** `tests/net.test.js`: three devices with tiles of 18, 44 and the default size agree on every place and keep the ground they walk; the host's menu and pack; the pace. `scripts/relay-check.js` now uses three different screen sizes in real browser pages (tiles of 35, 25 and 24 pixels). Both fail on the old code and pass on the new.
- **Running on a joined device pulled him back (21 Dec 2026, branch `fix-run-lag`).** Alex ran with SHIFT on the PC while the phone hosted: the phone saw him move normally, the PC drew him back about half a tile. Found by running the same walk over a line with a 130 ms delay each way (old code: 29 of 105 frames dragged, then a pull back on letting go). Three causes:
  - **The allowance for the line's delay was a fixed 0.9 tile (`NET_LEAD_TILES`).** The host's picture is as old as the line is slow, so his own figure is always ahead of it by speed times delay. Walking (4.2 tiles a second) that is small; running (6.1) over the internet it passes 0.9, and he was eased back the whole time he ran. The joined device now measures the delay (`Net.c.rtt`: from sending a record to the picture that has heard it; sent twice it counts as at least `NET_RESEND_MS`) and allows `speed * rtt` (at most 3 tiles) on top of the fixed amounts, for the ease and for the snap.
  - **Letting go.** He stopped at once on his own screen, then was eased towards the last picture, which still showed the host a step behind (the host had not heard that he stopped). A picture is trusted for a standing figure only when it has heard his last stick (`C.mvSeq`, `C.ackSeq`, or 1.5 s have passed). Held, stunned or captured, he is eased as before.
  - **Running was believed a round trip late.** His step used the host's last pace, so a run began at walking pace and the host then ended a little further on. The host now also sends whether running is in the pace (`v.self.rr`) and whether he is out of breath (`v.self.wd`); the joined device takes running out and puts it back as SHIFT is held (and while the host's stamina is above 0).
  - **Test.** `tests/net.test.js`: a run and a stop over a slow line, no frame dragged, nothing drawn back, ends where the host has him. It fails on the old code.
  - **Not covered.** A Minotaur steered from a joined device keeps the old rule apart from the delay allowance (it charges rather than runs). Running out of breath is seen by the host first: for one round trip the joined device may run on, and the allowance takes it.
- **Still true, said plainly.** If the host's phone screen turns off or the app goes to the background, the match stops for everyone until he comes back (the host's device runs the game). A joined device does not yet say when the host has gone quiet. Both PC and phone must be on this build or newer.

- **A device turned in the middle of a round (21 Dec 2026, branch `fix-turn-mid-round`).** Alex asked whether any mix of screen sizes works, a tablet host with phones, a PC and a phone on its side. It does, because the wire carries tiles and each device uses its own tile size. One gap: the joined device keeps the host's last word on each figure (`_nx`, `_ny`) in its own pixels, and `rescaleWorld` (run when the tile size changes: the phone turned, the window resized) did not rescale those two. For one picture after a turn the figures were eased towards stale pixels, and her own figure could be put at a wrong tile until the next picture put it right. `rescaleWorld` now rescales `_nx` and `_ny` with the rest. Test: `tests/net.test.js`, a device turned to a bigger tile size mid round keeps the host's word on every figure in the same tiles, is not thrown a tile away on the next frame, and agrees with the host after. It fails without the fix (the host's word on her read 8.42, 9.58 tiles for 14.50, 16.50).

- **The second night of real play (21 Dec 2026, branch `fix-leaver`).** Alex left the PC game midway while the phone hosted, and asked for four things.
  - **Leaving.** A seat that says goodbye or goes silent (8 s) has always become a bot, but an adventurer's figure stayed on the map, standing, a target for the Minotaurs, and the host's camera (after he was caught) could stay on him. `seatLeave` now takes an adventurer who has not escaped off the map as one who was lifted out: `out`, `left`, the Minotaurs' target cleared, so every existing rule for a figure that is out (not drawn, not hunted, not a camera, not counted for the round) applies. The next round his seat is a bot as before. Everyone is told NAME DISCONNECTED (the host by `showToast`, the joined devices by a new event kind `a`, sent to all). The round summary says LEFT. A Minotaur's seat keeps its bot Minotaur. Not covered: the exit key is not dropped (once found it is the team's: `vsKeyTaken`).
  - **Ready.** In the lobby the match used to wait for every person for ever. Now the host's own START begins a 45 second clock (`VS_READY_MS`, `vsGoArm`, `VS.goAt`); at the end `vsNextRound` starts the round, ready or not. The later stops keep their minute (`VS_STOP_ONLINE_MS`) and now show it too. The clock is on the button (`vsNextLabel`, `vsGoSecs`); a joined device gets the time left in the picture (`v.go`, `VS.goLocal`). The host who never presses START keeps the lobby open: that is his to decide.
  - **No sound or music on the PC.** Not an online fault. The page was opened straight from `E:\TheRoom` (`file://`), and a browser will not let a page read its sound files that way: the real recordings and the music do not load, so only the stand-ins made in code (the trap room's fire) play. Checked in Chromium: from `file://` 48 sounds (all stand-ins), from `http://localhost` 70 (the real ones, and `pickup`). `scripts/serve.js` (Node only, port 8080, the folder and nothing outside it) and `scripts/play-on-pc.bat` (double click: starts it and opens the browser) fix it; `soundFileNotice` says it once, 6 s after the first key or click, when the page is a file and `pickup` has not loaded. The Android app and any web address are served, so they are not affected. **A page served from `localhost` is another place to the browser than the folder: its saved game is separate** (move it with the backup button under Settings, Info).
  - **ENTER.** The room code box joins; the name box goes on to the code box, or joins if there is a code already.
  - **Tests.** `tests/lobby.test.js` (the leaver: off the map, camera, target, told, seat a bot; the 45 second clock, shown, then the round; ENTER), `tests/pc_play.test.js` (the file notice; the server serves the page and a sound, refuses a path outside the folder). All of them fail on the old code.

- **A slow phone (21 Dec 2026, branch `fix-flip`).** Alex turned his phone while joined to a PC host and the figure "walked all over the place, following the stick but in the wrong place"; it did not happen when the phone hosted. Cause: `loop()` clamps a frame to 80 ms, so a phone drawing about 9 frames a second (a turn makes the picture bigger and slower) walked its own predicted figure 30% slower than the host's, and the correction pulled it forward and back. Now `loop()` keeps the real time (`_rawDt`), `netClientFrame` walks the own figure by it (up to 1 s, in steps of 40 ms so no wall is stepped over) times the host's world speed `C.hr`, read from the game clock in his pictures over seconds (`C.hrN` counts the readings; before three, the host's `pace` is used). A phone host needs none of this: the whole world slows with it. Test: `tests/net.test.js` (`L.slow` in `tests/netloop.js` makes a client draw one frame in n).
- **The thumb stick flood (22 Dec 2026, branch `fix-stick-flood`).** The real cause of the rubber banding Alex saw on a joined phone, with a PC or a tablet hosting; turning the phone was not needed. A thumb changes the stick on every frame, each change was a new record, and each new record sent every unanswered one again. Measured in Chromium with 70 ms each way: over 20,000 messages a second, 444 records waiting. The relay passes 60 a second from one device and refuses the rest, and the host takes records strictly in order, so it walked him along sticks seconds old, up to 8.7 tiles from where the phone showed him. Keys seldom change, so a PC that joined a phone was fine. Now the stick is one of 64 directions, a turn of it is said at most every `NET_STICK_MS` (50 ms; setting off, stopping and running at once), `netClientTick` sends new records once, and resends in order only when the oldest has waited longer than an answer takes (`NET_RESEND_MS` or 1.6 times the measured round trip), `NET_BURST` at a time. After: about 20 messages a second, 4 waiting, within about a tile while running in circles. `NET_PROTO` is unchanged. Rule: anything that can change on every frame must be limited before it becomes a record.
- **A hidden page (21 Dec 2026, branch `fix-hidden-tab`).** Alex asked what happens to a person who stands still, afraid of a Minotaur, or a Minotaur player lying in ambush. Standing still is safe: the host drops a seat only when it hears nothing (`NET_LOST_MS`, 8 s), and a joined device sends a heartbeat every quarter second whatever its figure does. The real catch: the heartbeat is sent from `netTick`, which runs inside the frame loop, and a browser stops the frame loop of a page it hides (another tab, a minimised window; the phone app in the background). So a person who looked away for 8 seconds lost his seat. Now: a hidden page says so in every message (`hid`, `netHidden`); the host gives it `NET_HIDDEN_MS` (60 s) before it is let go; a timer (`netKeepAlive`, once a second, only while hidden) keeps the heartbeat and the socket going; and when the page is hidden its keys and stick are let go and a stop is sent at once (so a key let go while hidden cannot leave him walking), and the host has him standing still, a target as any figure is. When he looks again his stick is believed at once. A browser may slow timers of a page hidden for a long time (about once a minute after five minutes), which can be longer than the minute: such a person is let go as before, with his seat a bot's. The test harness (`tests/netloop.js`) can now hide a joined page (`L.hidden`: no frames, timers still run). Not covered: the host's own page hidden (the match stops for everyone: see "Still true, said plainly").

- **A removed person asking back (21 Dec 2026, branch `fix-rejoin`).** Alex found a kicked player could simply join again with a fresh line. `netKick` already keeps the old line out (`Net.banned`); it now also remembers the name (`Net.kickedNames`, lowercase letters and digits only). `netHostHello` answers a hello under such a name with `no`/`ask` and records it in `Net.asks[line]`; the host's board shows the question (`netAsks()`, buttons `vsYes_N`/`vsNo_N`, answered by `netAskAnswer(line,yes)`). Yes forgets the name and the asker's next hello seats him; no bans that line. `NET_ASK_MS` (45 s) without an answer is a no; an asker silent for 6 s is forgotten. The asker's screen says THE HOST REMOVED YOU BEFORE. WAITING FOR THE HOST TO LET YOU BACK, and he keeps asking every 1.5 s. A rename gets round it (the name is all there is to go by); the host's own kick button is the answer to that.

#### Check of 20 Dec 2026 (bugs and balance, branch `audit-dec20`)

Asked for by Alex after steps R1, R1b and R2, "especially what we just made with regards to multiplayer". Tests: `tests/audit_dec20.test.js` (2), one more in `tests/commands.test.js`, one line more in `tests/seats.test.js`.

**How it was checked.**
- **Whole matches with people in the seats, fed rubbish.** Four seat layouts (people on both rows, this device in a Minotaur seat, four people co-op, one against four), four rounds each, with a random record for a random seat (bad seats, bad types, wild numbers) every third frame: about 8,000 records. No crash, no exception, nothing logged by `crashLog`, the game always pointed back at this device, every seat's view always built. The seats changed sides correctly through every swap.
- **Reading the new code against the old rules**, and every big screen scanned in a phone-sized touch browser for buttons a finger cannot press (title, DEVOURED, the win screen, the merchant stop, the match end, the Hunter end): none left.
- **200 bot rounds** (50 matches) for the balance, below.

**Found and fixed.**
1. **An arrow's target was half a square off (all modes, old fault).** `projEnemyAt` tested four points around `(E.rx, E.ry)`, but that is the middle of the Minotaur's bottom right square, not of its body. So arrows hit thin air to its right and below it, and missed its top left edge. It now tests the middles of its four real squares, with the same generous edge on every side.
2. **A blade's reach was lopsided (all modes, old fault).** Reach was counted to the bottom right square, so a knife touching the Minotaur's top left corner was OUT OF RANGE, while from the right or below it reached a square further. It is now counted to the nearest of the four squares (`bodyDist`), the same from every side: touching, or one square off.
3. **A bot's seat took records.** Anyone could have steered or shopped for a bot. `cmdApply` now refuses every record for a seat a bot holds (this device's own seat apart).
4. **A seat's view named the wrong side at the merchant stop** (always Minotaur before the first round). It now says the side he plays next.

**Looked at and found sound.** Another seat's adventurer picks things up (gold to his own purse, weapons, the key) by the same code as a bot; finds the exit for his team by sight; is caught, held, freed and lost by the same rules; walks out of the exit. His records are refused while he is held. The Scout's bolt, aim help and the pull use the true body. The DEVOURED fade does not run in versus.

**Known, not changed.**
- A person's adventurer in another seat carries at most what a bot may (`WITS.MAX_WEAPONS`), and his score tallies for achievements are not kept (there is no profile for him on this device).
- Who may send records for which seat was not checked then: it is since step R3, where the host stamps each record with the sender's own seat.

**Balance: 200 rounds of bots against bots (seeds 201 to 250, after the fixes above were not yet in; they do not touch bots' own attacks).**

| | Adventurers | Minotaurs |
|---|---|---|
| Points a round | 205 | 239 |
| Share | 46% | 54% |

- Escapes a round: 1.23 of 4. Captures 3.8, rescues 1.05, lost in the cell 0.5.
- **Half the rounds (54%) nobody escapes; in 12% all four do.** It is all or nothing: 107 rounds with none out, 16 with one, 26 with two, 27 with three, 24 with four.
- **The key decides it.** The key is taken in 57% of rounds, and almost every round with an escape is one of those. When no bot gets the key out of its trap room, the round is a wipe.
- A round lasts about 2.5 of its 6 minutes; 1% run out the clock.
- In 7 rounds of 200 the adventurers' score for the round was below zero (captures cost 15 each).
- The points are close, so the match is fair between two bot teams. But the shape is swingy, and for co-op (people against bot Minotaurs) a wipe every other round would feel harsh.

**Suggested, not built (Alex decides after playing):** (a) never let a round's adventurer score go below zero; (b) for co-op, a bot difficulty for the Minotaur row (already in the seat board design); (c) if people also find the key the wall, make the key room's trap easier in versus or let a second key appear at the two minute shrink. None should be tuned on bot numbers alone.

**Not covered.** The single player balance (tiers, the Warden, contracts) was not measured again. Nothing here was played by a person.

#### Check of 25 Dec 2026 (the release check, branch `release-audit`)

Asked for by Alex as pass 2 of the release passes: saves, the new upgrades and achievements, online play, phone layouts. Tests: `tests/audit_dec25.test.js` (6).

**How it was checked.**
- **The whole suite**: 1,265 tests before, 1,271 after, none failing.
- **A real browser** (Chromium) at seven sizes, from a 320 wide phone to a PC, touch and mouse: every menu screen opened and scanned for a button off the screen, under another, or too small for a finger; the main game, versus on both sides, Endless, Hunter Mode and Ironman each played for 25 seconds of random keys, with every upgrade at its most and four stash weapons brought. No error from the page and nothing in the crash log.
- **Damaged saves.** The game started on thirteen saves that were cut short, the wrong shape, or held rubbish (profiles, upgrades, stash, achievements, the versus record, settings, the boards, a suspended run), then every screen opened and a run started.
- **Every achievement** read against the code: 132, no id twice, every ladder rising, every count fed by something in the game, and the Play list's steps taken from the same numbers the app sends.
- **The hosted lobby** drawn at three phone sizes with people seated, one removed and asking to come back.

**Found and fixed.**
1. **One damaged profile entry took every profile.** A `null` in the saved list threw while the list was read; the game then started a fresh PLAYER profile and saved it over the rest. Damaged entries are now left out and the others kept, and whenever the saved list cannot be read whole the text as it was is put aside once in `labyrinth_profiles_rescue` before anything is written (`profilesRescue`).
2. **Achievement counts that were not numbers.** A save whose counters were text made every later count throw (`achProgress`), in the middle of play. Counts that are not numbers are dropped on load.
3. **A board that was not a list** threw when the leaderboard was opened, and no score was ever kept again. All nine places read a board through `lbRead`, which gives an empty board for anything else.
4. **Saved upgrade counts** are held to a whole number from 0 to that upgrade's most (`perkCleanProfile`).
5. **Level up on a phone held sideways** left the nine cards a slit 70 px high between the heading and the buttons. It has its own layout there: no sparkle, smaller cards, the two buttons side by side.
6. **The seat board ran off the right edge of a 360 wide phone** (the fourth seat of each row cut, LET IN half off the screen). Its width was held to the screen's width, but the text size setting enlarges the screen it sits in by a quarter. It, the two match end lists and the versus and Hunter buttons are now held to the width of what they sit in.
7. **A long message on a phone held sideways ran off the left edge** (ROUND 1 OF 4: YOU ARE THE ADVENTURERS... lost its first third). Messages wrap inside the side column there.

**Looked at and found sound.** The stash screen's SELL, KEEP and bring taps (one tap, one action; a swipe is not a tap); the loadout with Quartermaster (four weapons arrive, the stash loses those four); the upgrade doubling for old saves, and the "max out" achievements following the new limits; a damaged suspended run, versus record or settings; the saves never written in the modes that keep their own.

**Known, not changed.**
- An achievement banner sits over the stick and the fire button for a few seconds on a phone. Taps pass through it.
- The achievement tabs and the sound sliders are 23 px high on a phone held sideways (small for a thumb, still pressable).
- On a 320 wide phone the merchant stop of a versus match can still be scrolled sideways by a few pixels.

**Not covered.** Nothing here went through the real relay or two real devices (the sandbox cannot reach it): online play rests on Alex's own tests of 21 and 22 Dec. The Play Games code has still not been built with Gradle or run on a phone. Balance was not measured again. A real slow phone was not used.

#### How it will work when several people have the app (explained 20 Dec 2026; R3 to R5 not built)

1. **One person hosts.** He taps VERSUS, then HOST, and is given a room code (like `HORN-4K7Q`). His device runs the whole game: the maze, the Minotaurs, the bots, the clock, the scores. It works the same from the phone app, the PC app or a browser.
2. **The others join.** They tap JOIN and type the code. Their devices connect through a small relay on the internet that only passes messages. If their game is an older version they are told to update.
3. **The seat board.** Everyone sees eight seats, four adventurers and four Minotaurs, and taps the one he wants. Empty seats are bots. All on one row is co-op (or a pack of Minotaurs); people on both rows is versus. The host picks SIDES (swap or stay) and starts.
4. **In the maze.** Each device sends only what its player does (the records of step R1: move, fire, interact and so on). The host carries them out and, about fifteen times a second, sends each device only what its seat may know (step R2's view): a Minotaur's device is never sent the exit, an adventurer's never the hint disc. Each device draws its own picture from that, moving its own figure at once so it feels quick.
5. **If someone drops,** a bot takes his seat at once. He can come back, or a new person can join, at the next merchant stop.
6. **What is done and what is not.** Done and tested without any network: the records (R1, R1b), the seats, SIDES and the views (R2). Not built: sending the views and drawing from them (R3), the relay and the room codes (R4), the seat board screen (R5). The relay needs a small free cloud service in Alex's name, and the store pages and the privacy page must be updated before online play ships.

#### Design: quick phrases (27 Dec 2026; Q1 built the same day, see "As built" below)

Asked for by Alex: a way for a team to talk. Decided the same day: **set phrases only. No typed chat and no voice**; people who want to talk use Discord.

**What it is and why.** The four pings of step R5 (OVER HERE, HELP ME, DANGER HERE, GOOD) are the same on both sides and say little. Each side gets its own eight, picked in two presses. It stays set phrases, so no player can send another his own words and there is nothing to moderate.

**The phrases.** An id is what is sent and is never renamed. The four old ids stay.

| Place | Adventurers | id | Minotaurs | id |
|---|---|---|---|---|
| 1 | OVER HERE | `here` | OVER HERE | `here` |
| 2 | HELP ME | `help` | HE IS HERE | `prey` |
| 3 | MINOTAUR HERE | `danger` | CUT HIM OFF | `cutoff` |
| 4 | TO THE EXIT | `exit` | SPREAD OUT | `spread` |
| 5 | CELL HERE | `cell` | GUARD THE CELLS | `guard` |
| 6 | I WILL RESCUE | `rescue` | WAIT IN AMBUSH | `ambush` |
| 7 | WAIT | `wait` | I HAVE THIS ONE | `mine` |
| 8 | GOOD | `good` | GOOD | `good` |

**A phrase tells only where the speaker stands.** The ring is drawn at his own place, as now. The game never adds what he has not said: CELL HERE does not mark the cell and TO THE EXIT does not mark the exit. A captive's phrase carries no place, as now.

**How it is used.**
- **Phone:** the round button at the top right opens a panel of two columns by four. Tap one: it is sent and the panel closes. It closes by itself after 5 s. The stick and the fire button work while it is open, so the panel must not lie over them, upright or sideways.
- **Keyboard:** Q opens the panel, 1 to 8 pick, and Q again sends OVER HERE (so Q twice is the old Q). ESC closes it and does not pause. While it is open the number keys pick phrases, not weapons.
- **Controller:** the View button (8, free today) opens it, the D-pad moves, A sends, B closes. The left stick still walks. The panel must not count as a menu (`gpMenuMode`), or the walk stops.
- **When:** in a round, online matches only, as now.

**Not a drum roll.** One every 1.5 s as now, and no more than 4 in 10 s. The host decides, not the sender's device.

**Mute.** On the seat board and the pause screen each person on my team has a MUTE button. It hides his phrases on this device until the match ends. He is not told.

**What changes in the code.**
- `VS_PINGS` becomes one table of phrases with the side each belongs to. `vsPing` refuses a phrase of the other side.
- **The words are put together on the device that shows them.** Today the host sends the finished line (`e.m`) and a joined game shows it as it comes, so a changed copy of the game used as host could show any words at all. The record will carry only the id and the seat; the name comes from the seat list and passes `netNameClean` again. `NET_PROTO` goes up by one, so every device needs the new build.
- Team only is already so: `netSnapshot` gives a phrase to seats of the same team only. A test holds it for all the new ids.

**Slices.**

| Slice | What | Model |
|---|---|---|
| Q1 | The phrases, the panel on phone, keyboard and controller, the limit, MUTE, the words made on the device | Sonnet |
| Q2 | Bots on my team answer some: HELP ME and CELL HERE call the nearest free adventurer, CUT HIM OFF and SPREAD OUT steer the pack. It must use only the place the speaker stood, never what the game knows | Fable |

**When.** Q1 before the build the 12 testers get, if it is wanted in 1.0: a new build in the middle of the test is another review. Q2 can wait for an update.

**Tests for Q1.** Every phrase reaches its own team and never the other; a phrase of the other side is refused; words added to a record are not shown; a host's own words are not shown; the limit; MUTE; a captive's phrase has no place; Q then a number picks a phrase and does not change the weapon; the panel clear of the stick and the fire button at the phone sizes of the 25 Dec check.

**Stores.** The content rating answers do not change (preset phrases, no chat, no voice). That Google's rules for content made by players do not reach set phrases is our reading, not something its page says.

**Alex's answers (27 Dec 2026):** the wording stands, Q1 goes in before the testers' build, and yes to a GOOD GAME the whole room sees.

#### As built: quick phrases, slice Q1 (branch `quick-phrases`, 27 Dec 2026)

- **The table** `VS_PINGS` holds each phrase with its side (`adv`, `mino` or `both`). `vsPing` refuses the other side's. One every 1.5 s and 4 in 10 s (`VS_SAY_GAP_MS`, `VS_SAY_MAX`, `VS_SAY_WINDOW_MS`), by the host's clock.
- **The words are made on the device that shows them** (`vsSayShow`): the record carries the seat, the id and the place, and anything else in it is ignored. `NET_PROTO` is 3, so an older build is told to update.
- **The panel** (`SayUi`, `vsSayOpen`, `vsSayPick`, `vsPingUi`): button, Q or a controller's View. A message on screen is put away when it opens (on a small phone it lay over the last rows). It is see through, because on a small phone it lies over his own figure. A pause or the backpack closes it. `gpCovered` does not count it as a menu.
- **MUTE** (`VsMute`): under the seat board and in the pause box, for people on my own team. It lasts until this device leaves the room, so also over PLAY AGAIN (the design said until the match ends).
- **GOOD GAME** (record `gg`, `vsGGHTML`): a button on the end screen of an online match, once a match. The names of those who said it are shown to both rows. It is a mark on the seat, not a message, so it cannot be repeated.
- **Checked** in a real browser at six sizes from 320 wide to a PC, both sides: the panel is on screen, no phrase is cut off, and it is clear of the stick, fire, use, run and menu buttons. Tests: `tests/quick_phrases.test.js` (8) and `tests/lobby.test.js`.
- **Not closed:** other notices of a match (CAUGHT, DISCONNECTED and the like) are still finished text from the host, so a changed copy of the game used as host could still put words there. Closing it means giving every notice an id.
- **Not built:** Q2, bots that answer. Not yet tried on two real devices.

#### Next

| Step | What | Model |
|---|---|---|
| 2 | Measure and tune with many mazes: bot skill, Minotaur pace, head start, disc size, clock, points, gold | Sonnet |
| 2b | Bots that fight and pick up; items for the other adventurers | Fable (designed in chapter `PREY_AI_DESIGN`) |
| 3 | Over the net, one human a side (relay, host authority, `pl.input`) | Fable |
| 4 | Four humans a side | Fable |

---

### PREY_AI_DESIGN

*A smarter human for Hunter Mode and for the versus bots (design only, 14 Dec 2026, no code changed)*

Alex: the human in Hunter Mode is "extremely dumb". He does not want a prey that only runs from the Minotaur. He wants the Hunter Mode human and the versus bot adventurers to **use items, set traps, gather coin, and buy things** (in versus, at the merchant between rounds). This chapter says what they do today, what the new brain is, how each item is used, and the order to build it. **Nothing here is built until Alex says "go".**

#### What they do today

- **One brain for both.** `huntPreyInput` drives the Hunter Mode prey and every versus bot. It has three moods: *threatened* (a Minotaur seen, or heard within 9 tiles in versus, in the last 3 s: run for the exit along a path that costs tiles near the Minotaur), *knows the exit* (walk there, now and then pause), and *lost* (explore a far tile it has not been near). Versus adds "go and free a captive" and a flee goal that is held for 3.5 s (`vsBotPath`).
- **Skill is one number.** `preySkill()`: from the profile's high score in Hunter Mode (0.15 to 1, plus 0.06 per depth), a fixed 0.8 in versus. It sets how far the prey sees (8 to 12 tiles), how near a Minotaur makes it afraid, and how often it hesitates. Nothing else.
- **No items at all.** The pickup code runs only for the person (`isMe()`); in Hunter Mode "items pass through" the prey. A bot never picks up a coin, weapon, powerup, pickaxe or key, never fires, never lays a mine, never reads a stone. The Hunter Mode prey gets free `speed` and `shadow` gear by depth (`_preyGear`) and nothing it chooses.
- **Versus bots shopped at random (until step D).** At the merchant a bot adventurer rolls 60 percent for Extra HP and for Fleet Foot only; a Minotaur bot rolls 50 percent for each ability it can afford and takes a random kind. Gold earned in a round is never gathered by bots, so nobody has any reason to spend carefully.
- **Why it feels dumb:** it only ever has one idea (go to the exit, away from the horns), it has no memory of anything it passed, and it has no way to hurt, slow or trick the Minotaur, so a human Minotaur simply walks it down.

#### The new brain: pick a goal, keep it, do it

Replace the three moods with a small set of **goals** that a scorer picks between every half second or so (a goal is kept at least 2 s, so there is no dithering). All of it lives in one place, `Wits` (name to be settled), used by both the Hunter Mode prey and the bots. No second copy.

| Goal | What it does | Picked when |
|---|---|---|
| ESCAPE | Go to the exit (shared find in versus) | The exit is known and the way is not blocked |
| EXPLORE | Go to the nearest unseen part, away from known danger | The exit is not known |
| LOOT | Fetch a coin pile, weapon, powerup, pickaxe or key it has **seen** | The prize is worth more than the detour, and no Minotaur is near it |
| ARM | Use or swap an item (see the table below) | A tool is held and the moment is right |
| TRAP | Lay a mine, noisemaker or dynamite where the Minotaur will pass | A Minotaur is chasing, a corridor is behind it, and it has the tool |
| FIGHT | Stun the Minotaur and run | A stun weapon is ready and the Minotaur is in line and in range |
| FLEE | Today's flee, now with the new tricks (pickaxe through a wall, lure with a noisemaker) | A Minotaur is close |
| RESCUE | Free a captive teammate (versus) | Nearest free teammate, as today |

**Honest knowledge.** The brain knows only what it has been near: items within the fog radius it would have as a person, the Minotaur it sees or hears, the exit when it comes into sight (or a teammate shares it). It remembers what it saw (a list of seen items and spots) for a while, longer at high skill. No wall hacks, no reading the Minotaur's path. A person who hunts it should be able to read what it is doing and beat it by cleverness, not by luck.

**Skill gates the tricks, not just the eyes.** At the bottom of the ladder the prey picks things up and runs. Higher up it fights when cornered, then sets traps, then baits and pickaxes through walls. So a new Hunter Mode player meets a prey that is merely greedy, and a 25,000 point player meets one that mines the corridor behind it. The same number gives versus bots their level (0.8 today, a knob for the balance pass).

#### How each item is used

| Item | The bot's rule |
|---|---|
| Gold pile | Fetch when seen, the detour is short and no Minotaur is within the danger radius of it. In versus the gold is the bot's own for the next merchant. In Hunter Mode it feeds the prey's spending (below) |
| Knife, club, torch (melee, stun 1.4 to 2.4 s) | Strike a Minotaur that is adjacent and facing it, only if the way out is clear, then run. Never swing first |
| Bow, crossbow, stun bow (ranged, stun 3.2 to 6 s) | Shoot when the Minotaur is in one of the 8 firing lines, in range, with line of sight, and approaching. A Minotaur is two squares wide, so aim at its middle. Keep the stun bow for when it is close. Skill sets reaction time and a small aim error |
| Mine (stun 6 s) | Lay it in a corridor 2 to 4 squares behind itself while fleeing, on the square the Minotaur's own path will use. Camouflage it (the 2 s hold) only when no Minotaur is near |
| Noisemaker | Lay it far from the Minotaur and away from its own route to pull the Minotaur toward the noise; also to buy time for a teammate who is being freed |
| Dynamite | Open a short cut through a wall when chased and the cut leads toward the exit; or lay it behind in a corridor. To be checked in the code before it is promised: what the blast does to a Minotaur |
| Pickaxe | When the straight way through one wall saves more than about 6 squares over the walk, the Minotaur is not within 6 squares, and the wall is not locked. The hole is one square wide, so a two by two Minotaur cannot follow: a real escape |
| Haste, shadow and other powerups | Take them when seen. Use haste when a Minotaur is within 6 squares, shadow when one is hunting it |
| Seeing stone, x-ray | Use at the start of exploring |
| Exit key | Pick up and carry to the door when the exit is sealed |

Every action is a real action of the game (the same functions a person's button calls), so a trap, a shot or a pickaxe works for a bot exactly as for me: no special bot rules.

#### Hunter Mode: what changes for the person

- The prey gets **its own pickups on the map** (coin, tools), seen the same way and fetched by its brain, instead of free gear by depth. The free gear stays as a floor so deep hunts stay hard.
- The prey **spends**. Between the rounds of a multi-round hunt it keeps the gold it gathered and spends it on a short list (a weapon, a mine, speed), the way a versus bot does at the merchant. That is the Hunter Mode form of "purchase things in between".
- **The Minotaur the person steers needs counterplay and warnings.** A mine lands with an audible click and a glint if it is not camouflaged, a bolt shows its line, a noisemaker is heard from its place. The person's Minotaur can be stunned, so a human can lose a few seconds and learn to respect a mine. **To settle with Alex:** are the prey's mines visible to the human Minotaur (readable, fairer) or hidden when the prey hides them (as a person's own mines are)?
- **Never unwinnable.** Caps per hunt so it cannot turn into a wall of traps: at most 2 mines laid at a time, one noisemaker, a rate limit on shots, and none of it before the first 8 seconds. All as knobs in one table.

#### Versus: the merchant and the round

- **Spend with a plan.** An adventurer bot buys by a list, in order: a weapon it can use (bow, or a stun bow if it can afford it), a mine or two, then Extra HP, Fleet Foot, Compass or Pickaxe as the gold allows. A Minotaur bot picks its kind by round (as the schedule allows) and buys the ability that goes with the kind (Scout: Far Sight; Bruiser: Bull Rush; Tactician: Tracker's Stone and Listening Horn), not at random.
- **Gold means something.** Bots loot during the round, so a bot that gathered 150 gold spends it, and a bot that hid in a corner has nothing. Gold carries inside the match only (as the design already says).
- **Team play, small.** Split up to explore different parts, so the team finds the exit sooner; one bot lays a noisemaker as a decoy while another slips by; a bot with a pickaxe or a bow stays near a teammate who is being freed. All small rules on top of the goals, each a knob.
- **The Minotaur bots get smarter too, in a second pass:** they already guess the exit from the hint disc; the next step is to remember where a bot adventurer was last seen and sweep that region, and to go round a mine they have seen.

#### What has to change in the code

- **Per-player items.** The pickup, the stash, the hotbar and the fire functions assume one adventurer (`isMe()`, a single hotbar). Each adventurer needs his own weapons and slots, as `PLAYER_CTX` already holds his powerups. This is the biggest part of step A and the reason it is a Fable job.
- **Bots press the same buttons.** `playerFire`, the mine placing, `playerInteract` (dig, camouflage) get a bot caller that passes the bot's own aim and facing.
- **A seen list per player** for the memory above, kept in the player context.
- **One test harness.** A bots against bots simulation that reports, per maze size and per skill: escapes per round, captures, items used, traps that stunned something. The balance numbers come from it, not from feel.

#### As built: step A, eyes, memory and pickups (branch `prey-ai-a`, 15 Dec 2026)

Alex said "go" without answering the three questions, so the recommendations stand: mines readable by sound and glint, the tricks follow the skill ladder, step A first.

- **`Wits`** (in `labyrinth.html`, above `planPreyPath`) is the one brain's new part, with every number in the table **`WITS`**. Each adventurer has `pl.wits`: the floor he has seen (`map`), the things he has seen lying there (`seen`, forgotten after 30 to 120 s by skill, or at once when he sees the square is bare), the prize he is after (`loot`), where he is exploring (`explore`), the gold he has gathered (`gold`) and what he took (`taken`).
- **Eyes:** `Wits.look(pl)` runs on every step: 6 to 10 tiles by skill, line of sight only.
- **LOOT goal:** `Wits.loot` picks the best prize he has seen: worth (`Wits.value`) against the walk. Not within 6 squares of a Minotaur he knows of, not one a teammate is already after, half as far once the exit is known, and kept until taken or gone (no dithering). It sits in `huntPreyInput` below "flee" and "free a teammate" and above "go to the exit" and "explore".
- **EXPLORE goal:** `Wits.frontier` replaces the random far tile: the nearest floor he has not seen, weighted away from where he started (the exit is never near the start), away from a Minotaur he knows of, and in versus away from where a teammate is going, so the four spread out.
- **Pickups:** `Wits.pickup(pl)` runs where the person's pickup code runs, for the prey and every other adventurer. Gold goes to the bot's own purse for the next merchant (`pl.vs.gold`) in versus; weapons go into his own `weapons` and `hotbar`; a powerup works on him alone (`applyPowerupOther`: no toast, no bars of this screen); the pickaxe sets his own perk; the key is taken outside Hunter Mode. The person's own pickup branch is unchanged.
- **Hunter Mode:** the prey now takes what it walks over. The hunter is told by a toast (THE PREY TOOK HASTE, and so on), the prey's gold shows in the top bar, and a shadow it picks up shortens its footprints as the shadow gear does. A ward is worth nothing to it (a catch ends the hunt) so it leaves wards.
- **Not yet used (at step A):** the weapons and the pickaxe a bot holds did nothing until step B (weapons, below) and step C (traps, pickaxe). A weapon he cannot use yet is worth little to him (`WITS.VAL_WEAPON_IDLE`), so he takes one only when it is nearly on his way. The prey's gold is kept and spent from step D (below).

**Measured (bots only, no person):**

| | Before | After |
|---|---|---|
| Hunter Mode, Minotaur held still, 10 mazes, 4 minute limit | prey out in 3 of 10, 185 s on average | out in 8 of 10, 92 s on average, about 7 things taken a hunt |
| Versus, one round, 14 mazes | 9 escapes, 61 captures | 11 escapes, 57 captures, 54 gold and 6 things taken a round |

So the prey finds the exit about twice as fast: **Hunter Mode is harder than it was.** Versus is about as it was (the Minotaur side is still well ahead; that is the tuning step).

**Not checked by a person:** how it feels to hunt it, on a phone. A phone size browser ran a hunt and a versus round with no script error.

#### As built: step B, fighting (branch `prey-ai-b`, 15 Dec 2026)

- **`Wits.fight(pl)`** runs every frame for a bot and for the prey of a hunt (from `movePlayer`, before it thinks where to walk). It looks at the nearest Minotaur that is up:
  - **A blade, club or torch** when a square of the Minotaur's body is within the weapon's reach with a line to it (knife and club 2 squares, torch 3). The biggest stun he holds is used.
  - **A bow** when the Minotaur is within 9 tiles (a stun bow: 6), inside nine tenths of the bow's range, and the shot is clear (`Wits.clearShot` uses the walls and corners that stop a person's arrow). He aims at the middle of its four squares, with an error by skill.
  - One weapon, one use, as for a person; a stun bow reloads and keeps its count. The arrow is tagged `by` so the stun is his, not mine.
- **Reaction time and the warning.** Seeing the chance starts a wait of 750 ms at no skill down to 250 ms at full, and **never under 450 ms against a Minotaur a person steers**. During the wait that person sees a toast (THE PREY RAISES A CLUB, THE PREY DRAWS A BOW; in versus the bot's name) and, for a bow, a red dashed line from the archer to his Minotaur that brightens (`Wits.drawAims`). Step out of the line, or swing first.
- **Skill gates.** A blade or club from skill 0.3, a bow from 0.5 (`Wits.canUse`). Below the gate he still picks the weapon up now and then but cannot use it. Traps and the seeing stone wait for step C. Versus bots are at 0.8, so they use both.
- **Kept fair.** Nothing in the first 8 s of a maze or during the versus head start; at least 2.5 s between his shots and 1.2 s between his blows; a person's Minotaur is held for 60 percent of the stun (`WITS.HUMAN_STUN`) and told YOU ARE STUNNED.
- **After the blow he walks, he does not flee:** a Minotaur that is down for more than 1.2 s is no threat, so he goes on to the exit, the prize or the unseen ground.
- `stunEnemy(E,ms,reason,by)`: a stun by a bot or the prey takes none of my perks, feats or run counts.
- **Powerups** are used the moment they are picked up (that is how they work for a person too), so there was nothing to add for them.

**Measured (versus, bots only, one round, 14 mazes):**

| | Fighting off | Fighting on |
|---|---|---|
| Escapes | 11 | 15 |
| Captures | 57 | 55 |
| Rounds in which the exit was found | 5 | 9 |
| Blows and shots a round | 0 | 3.4 |
| Length of a round | 84 s | 115 s |

**Not measured:** Hunter Mode with fighting, since the Minotaur there is a person. A phone size browser ran a hunt against an armed prey: the warning showed, the arrow landed, the Minotaur was held 2 s, no script error. **Not played by a person.**

#### Fix after step A, 15 Dec 2026 (branch `bot-freeze`)
- **A bot froze for good when it stood on a prize it had not picked up** (a bot can start on one, and `Wits.pickup` only ran when it stepped onto a square). `Wits.loot` chose the prize under its own feet, the path to it was one square long, and the bot stood there for the rest of the round. Now `huntPreyInput` calls `Wits.pickup(P)` each frame (what lies under his feet is his), `Wits.loot` never chooses a prize it has no path of two squares to, and a prize with no way to it is struck from what he remembers so he explores on. Simulation, a person and seven bots, 14 rounds: a bot stood still more than 6 s alone in 4 rounds before, in none after.

#### Senses: nothing is known by magic (branch `bot-senses`, 15 Dec 2026, Alex)
The bots had three kinds of knowledge no person has. All three now go through sight or sound.
- **The exit** is found when he sees it: within his exit range (4 plus 8 by skill) with a clear line, or within 2 squares. It used to be found by distance alone, through walls. This holds for the Hunter Mode prey too. The team still shares a find.
- **Minotaurs** (`Wits.minos(pl)`, versus): one in sight (8 plus 4 by skill, a clear line) is known where it is. One only heard (`VS_BOT_HEAR` 9 tiles, not while it is stunned) is **a rough place in its direction**: the true square moved by up to 2 tiles plus 0.35 a tile of distance each way (`HEAR_ERR_MIN`, `HEAR_ERR`), guessed anew every 1.2 s. Each is remembered 3 s. Fleeing, route costs, the prize safety check and the explore bias all read this list; a Minotaur he neither sees nor hears does not exist for him. (It used to be every Minotaur within 14 tiles, exactly, through walls.)
- **A held teammate** (`Wits.cry`, `Wits.cell`): each cry (every 6 s) gives every bot within 40 tiles a rough place for the cell, off by up to 0.3 a tile of distance (8 at most), so the guess sharpens as he closes in. Seeing the cell, or standing beside it, makes him sure. He walks to the guess; a wrong guess reached is dropped and he waits for the next cry. Before a cry he does not know where anyone is held. (It used to be every cell, exactly, at once.)
- Things on the floor and the map itself were already by sight and memory (step A): he explores the nearest floor he has not seen, so a dead end seen to its end is never a goal again.
- Measured, bots only, 14 rounds, before and after: escapes 20 and 19, captures 47 and 50, rescues 11 and 13, rounds where the exit was found 9 and 7. About even: fair senses cost the bots little.
- Not done: a bot cannot tell a passage is a dead end before he sees its end; a Minotaur standing still is still heard (it snorts).

#### Mines and priorities (branch `bot-mines-priorities`, 15 Dec 2026, Alex; the mine half of step C)
Alex watched a bot carry a mine until it died, and another flip between a rescue, a flight and a blow until it walked into a Minotaur.
- **A mine is used** (`Wits.trap`, `Wits.busy`, `Wits.canTrap`, skill 0.3 and up). He lays it where he stands when a Minotaur he knows of is 3 to 12 squares off, the square is one a Minotaur can tread (`_minoAccess`), and no mine of his side lies within 4. Then **he works out the time he has**: the squares between them times the time it takes that Minotaur to cross one.
  - **Enough time** (the hide time, 2 s, plus 0.6 s): he stands on it and hides it, as a person does. A hidden mine is an ambush: 6 s of stun.
  - **Not enough**: he leaves it in plain sight and runs on. A Minotaur stops 2.4 s to break a mine it can see, or goes around.
  - **His own life first**: if a Minotaur comes within 3 squares while he hides, he leaves the mine as it is and runs.
  - A stun from a bot's mine is the bot's (`trap.by`), not counted for the person on this screen.
- **Priorities, in order**: 1 his own life (flee), 2 a held teammate, 3 a prize, 4 the exit, 5 explore. Two things stop the flipping:
  - **Fleeing sticks** (`FLEE_STICK` 4): once he flees, he keeps fleeing until the Minotaur is 4 squares past the distance that started it.
  - **Goals go around Minotaurs**: the walk to a cell or a prize avoids the Minotaurs he knows of, and a rescue is left alone while one is within 6 of the cell (`GOAL_DANGER`).
- Measured, bots only, 14 rounds, before and after: escapes 19 and 19, captures 50 and 48, rescues 13 and 11; 18 mines laid. No frozen bots in 10 rounds with a person.
- The rest of step C (noisemaker, dynamite, pickaxe) is built: see "Step C, the rest, as built" below.

#### Step D, as built: shopping brains (16 Dec 2026)

Alex: "Go" on step D. Nothing here changes what a person can buy.

**Versus, adventurer bots** (`vsBotsShop`, `vsBotPlanAdv`, table `VS_BOT_ADV`)
- A bot buys **only what a bot can use**: Iron Skin, Fleet Foot, the Armorer, the Stun Bow, Steady Hands. It never pays for Lantern, Hunter's Eye, X-ray, Listening Horn or Sixth Sense (they change a person's screen), Iron Grip (it changes a person's blow, a bot's blow ignores it), or, until step C (the rest) taught it to dig, the Pickaxe (now bought: seat 4 second, seats 2 and 3 last).
- Four lists, one for each seat, so a team is not four copies: the order is what a short purse buys first (seat 1 Iron Skin first, seat 2 Fleet Foot first, seat 3 the weapon first, seat 4 Iron Skin then the weapon). With 400 gold in round 1 all of them afford most of the list; at 150 to 250 a stop the order decides.
- "The weapon" is the **Stun Bow when the purse holds 250, otherwise the Armorer**. A bot never holds both. A bot that cannot pay for an item skips it and tries the next.
- **Gold means something**: what a bot picked up in the maze (`pl.vs.gold`) is in his purse at the next stop; he keeps what he does not spend.
- **Fixed on the way: the Armorer and the Stun Bow gave the other three adventurers nothing.** Only `initGame` handed out the weapon, and it does that for the adventurer this screen follows; `addPlayer` only copied the perks. `vsKit(pl)` now puts the weapon in each bot's hands and on his bar (the Stun Bow with its 3 shots), the way `initGame` does.

**Versus, Minotaur bots** (`vsBotPlanMino`, table `VS_BOT_ABIL`)
- The kind is spread over the seats among the kinds that are open (`open[(seat + round) % open.length]`), not rolled. Round 1 is all Classic, as the schedule says.
- It buys the abilities a bot can use, in the order its kind wants them: Classic, Tactician and Scout Far Sight then Bull Rush; Bruiser Bull Rush then Far Sight; the Blind One Bull Rush only (it hunts by ear, sight is no use to it). Listening Horn, Scent Sight and Tracker's Stone are for a person's screen and are never bought by a bot.

**Hunter Mode, the prey** (`PreyShop`, table `PREY_SHOP`)
- The gold the prey gathers in a depth the hunter wins (`endHunter`) goes into its **purse**. The purse is kept for the rest of the hunt and cleared when a new hunt starts.
- As the next depth begins (`hunterNextRound`, after the maze and the free gear are made) the prey **spends** it, in this order: **Fleet Foot** (100, +8 percent speed for the rest of the hunt; three speed stacks at most, counting the free ones that come with depth), then **a weapon** (the Stun Bow at 250 when its skill is 0.6 or more, else a random knife, torch, bow or crossbow at 160; skill 0.2 or more), then **mines** (70 each, up to 2; skill `WITS.TRAP_SKILL`). The weapon and the mines are for that maze only; the speed stays.
- The hunter is told: a toast "THE PREY BOUGHT ..." a moment after the depth toast, and the bar shows the gear (speed, a bow, a mine). It still never has more than 2 mines laid at a time (step C's cap).
- A prey too green to use a thing does not buy it, and one that cannot afford anything keeps the purse.
- **Measured** (bots only, 6 whole matches of 4 rounds, before and after): escapes 39 and 37 of 96 adventurers, captures 75 and 86, rescues 18 and 27. Match points, my side to the other: 4585 to 5980 before, 5126 to 5629 after, so the Minotaur side is still a little ahead and a little less so. Step F will measure with many more matches.
- About 100 gold is gathered in a maze (0 to 235 in five sample mazes, prey left alone), so the first depths buy Fleet Foot or a mine and the weapon comes around depth 3 or 4.

**Not built:** a mine or noisemaker item for sale in the versus merchant (Alex, 15 Dec 2026: the floor is fine, mines stay found on the floor) and team splitting (step E).

#### Step C, the rest, as built: noisemaker, dynamite, pickaxe (16 Dec 2026)

Alex: "Go" after step D. Everything is in `Wits` (`lure`, `cut`, `cutPlan`, `keepWall`, `exitMap`, `canTool`), run from `Wits.busy` every frame for a bot and for the prey, with its numbers in `WITS` (`CUT_*`, `DYN_*`, `DIG_TILES`, `LURE_*`).

**What the maze taught first.** Nearly every wall in the maze is **two squares thick** (about 550 places a maze), because the corridors are wide enough for a 2 by 2 Minotaur; a wall of one square is rare (6 to 15 a maze). The design said "one wall", so a bot that only looked for a one square wall would almost never dig. So `cutPlan` looks one and two squares through.

**The pickaxe** (a bot holds one by buying it, seat 4 first, or by finding the item)
- When the exit is known, he is not fleeing, no Minotaur he knows of is within 10 (a dig can be heard: `loudNoise`, range 10), and the way through a wall right beside him is worth it, he stands, faces the wall and digs. **Worth it** means the walk to the exit it spares him, less 8 squares of walking for each square dug (a dig is 2.5 s), is at least 6. So a two square wall pays only when it spares about 22 squares.
- Through a two square wall he digs the first, **walks into the hole** (`Wits.busy` then returns a direction to walk, `{x,y}`, in place of `true`; both callers accept it), and digs the second. One tunnel counts as one dig; at most 3 a maze, 1.5 s between.
- If a Minotaur he knows of comes within 4 squares he stops and runs; what he dug stays. The hole is one square wide, so a Minotaur two squares wide cannot use it.
- He never digs the wall of a locked trap room, within 2 of the vault or a trap room or a secret door, or the edge of the maze (`Wits.keepWall`). The walk to the exit is made from the exit (`vsDistMap`) and rebuilt every 3 s and after each wall that falls.
- The tink of the pickaxe plays every 0.6 s, the stone break at the end, as for a person.

**Dynamite** (picked up from the floor)
- Laid at his feet facing the wall, like a person's: the blast opens **three wide and two deep** after a 2 s fuse (1 s with Steady Hands), so one blast takes a whole two square wall. Worth it when the walk it spares, less 6 squares for the fuse, is at least 8; no Minotaur he knows of within 12 (the blast is loud, range 20). He waits out the fuse, then goes on. Checked in the code: the blast stuns a Minotaur within one square of the blast for 3 s; it does not hurt an adventurer.
- Not built: laying it behind him as an ambush (the blast goes the way he faces, which is away from the Minotaur he is running from).

**The noisemaker** (picked up from the floor)
- Only a Blind One hunts by the noise (the NPC rule), so a bot lays one **only when it knows of a Blind One 4 to 14 squares off**, where he stands, and goes on: the Blind One goes to the bell for 5 s, not to him. One bell at a time, never in the first 8 s. The prey of a hunt never lays one (a person steers its Minotaur).
- Not built: ringing it to buy time for a teammate who is being freed.

**Skill.** A bot or prey needs skill 0.5 for the pickaxe and dynamite, `WITS.TRAP_SKILL` (0.3) for a noisemaker; below that it picks them up only when they are on its way (`Wits.canTool`). The versus bots are 0.8.

**Measured** (bots only, 8 rounds, exit known from the start): 3 digs when the bots only found a pickaxe on the floor, 5 with a pickaxe in every bot's pack; escapes 22 and 20, captures 10 and 13: no change that is not noise. With the exit unknown at the start a round has about none, because a bot finds the exit late and is near it by then: the pickaxe matters on the long walk after the find.

**Not built:** dynamite as an ambush, a bell to cover a rescue, the prey buying a pickaxe (it would make a hunt much harder to win), Minotaur bots going round a dug hole, and tuning the numbers on many rounds (step F).

#### Step E, as built: team play (16 Dec 2026)
All of it is versus only and for bots only (`teamOn`, `VS_TEAM`); the main game's Minotaurs and a person's Minotaur are as they were.

- **Minotaur bots search where he was lost** (`teamSweepStart`, `E._sweep`). A bot that reaches the place it last knew of an adventurer and finds nothing no longer wanders off at once: its next 3 walks (`TEAM.SWEEP_N`) go to places 3 to 10 tiles from that spot, for at most 25 s.
- **Minotaur bots keep apart** (`teamWanderPick`). A wandering bot takes, of 10 places, the one farthest from where the other Minotaurs stand and are going, so the pack covers the maze and does not bunch.
- **One drives, one cuts off** (`teamTick` once a second, `teamCutOff`, `E._flank`). While one bot has an adventurer (`minoHasHim`), the nearest other bot that has nothing (within 34 tiles; never a Blind One, never one in a charge, on a fuse or called by a bell) goes to a place 10 steps ahead of him on his walk to the exit: the exit the Minotaurs know, or the one that bot guesses from the hint disc. One at a time for each adventurer, for 9 s, then it is asked again.
- **Adventurer bots: a bell to cover a rescue** (`Wits.lure`). A bot with a noisemaker rings it when a Minotaur that would come stands within 10 tiles of a held teammate's cell he knows of and he himself is 8 or more from the cell, so the Minotaur leaves the cell.
- **Already there before this step:** the four spread out to explore (`Wits.frontier`), share a found exit, and the nearest free one goes to a held teammate.
- **Measured** (bots only, 8 matches of 4 rounds, the same seeds, team play off and on): 88 searches and 132 cut offs. Captures 87 and 125, escapes 52 and 39 of 128, rescues 11 and 36. Match points, the two sides: 7198 to 6622 before, 7070 to 7275 after. So the Minotaur bots are clearly stronger as a pack: against a person on the adventurers' side the rounds will be harder. Every number is in `TEAM`; step F tunes them on many more matches.
- **Not built:** Minotaur bots going round a mine they have seen (they still stop and defuse it); a bot with a bow or a pickaxe standing guard at a rescue; two bots going to one cell. Not yet played by a person.
- Tests: `tests/bot_team.test.js` (6).

#### Build order (each its own branch off `origin/main`)

| Step | What | Model |
|---|---|---|
| A (built) | Per-player items; the brain's goals ESCAPE, EXPLORE, LOOT, FLEE rewritten into `Wits` with a seen list; bots pick up coin, weapons, powerups, pickaxe, key; Hunter Mode prey picks up too. No fighting yet | Fable |
| B (built) | FIGHT: melee and ranged; powerups used; skill gates and reaction time; warnings for the person's Minotaur | Fable |
| C (built) | TRAP and the pickaxe shortcut: mine (15 Dec), then noisemaker, dynamite and the pickaxe (16 Dec); the caps and knobs table | Fable |
| D (built) | Shopping brains: versus merchant plans for both sides; the Hunter Mode prey's gold and between round buying | Sonnet |
| E | Team play and the Minotaur bots' sweep (BUILT 16 Dec 2026; mine avoidance not built) | Fable |
| F | Measure with the simulation and tune (this is step 2 of `MULTIPLAYER_DESIGN` for the bots) | Sonnet |

Step A on its own already makes the prey look alive (it collects things and is no longer a ghost that ignores the map). Steps B and C are where it stops being easy to catch.

#### Rules to remember (for whoever builds it)

- One brain, one place. A trick is a goal with a score and a gate, not an `if` buried in the movement code.
- The bot never knows more than its fog, ears and shared finds.
- Every item action calls the function a person's button calls.
- Every number (detour size, danger radius, trap caps, reaction time, aim error) is a named constant in one table, so the balance pass changes numbers, not code.
- New dialogue, toasts and labels follow the usual rules: no em or en dashes.

#### Not decided (needs Alex)

1. Are the prey's laid mines visible to the human Minotaur, or hidden when the prey camouflages them?
2. Is it right that the level of tricks follows the profile's skill ladder in Hunter Mode (greedy runner at the bottom, trap layer at the top)?
3. Start with step A (items and coin), or with something the person will notice sooner, such as fighting (B)? A is the base the others need, so A first is the recommendation.

---

### RUN_AND_CHARGE_DESIGN

*HORNFALL: running with stamina, and a charge for every Minotaur. Designed and built 15 Dec 2026 (branch `run-charge`). The section "As built" says what differs from the design.*

#### What it is and why
Alex: at pace 75 the game feels slow to him. A burst of speed that costs something fixes the feel without undoing the pace. The adventurer gets a **run** with a **stamina bar**. A Minotaur a person steers gets a **charge** down a lane. Both are a choice with a price, so the world stays readable.

#### The adventurer: run and stamina
- **Run:** hold SHIFT on a PC, or the left trigger on a controller. On a phone, push the stick past 85 percent of its travel (the ring turns gold while running); inside that he walks.
- **Speed:** 1.45 times a walk. It stacks with Fleet Foot and a speed powerup as those stack now.
- **Stamina:** a bar of 3 seconds of running. It drains only while he is moving and running. It refills in 5 seconds, starting 1 second after he last ran. Empty: he walks, and cannot run again until the bar is back to a quarter (no stutter running on an empty bar).
- **The bar** sits under the HP dots in the status row; it is hidden while full.
- **Noise:** running is louder. A Blind One and the Listening Horn hear a running step from half again as far.
- **Three improvements** (a new merchant line, ENDURANCE, 3 at most, like the others): each adds 1 second of running, so 6 seconds at the top. In versus it is a merchant buy with the same three steps.
- **Bots and the prey** run by the same bar: when fleeing, and for the last squares to the exit.

#### The Minotaur: charge
- **Who:** Classic, Scout, Tactician and Blind One. **Not the Bruiser:** his own charge goes through eight tiles of wall and stays as it is.
- **How:** a CHARGE slot on the bar (and INTERACT). It runs the way it faces, down the lane, up to 6 tiles at about 2.5 times its walk, and cannot turn.
- **It is an attack:** an adventurer it reaches is struck by the HP rules, as a swing. In Hunter Mode that wins the hunt.
- **At a wall:** it stops with a crash. The screen shakes for it and for adventurers within 8 tiles, with a loud noise. It is **stunned 3 seconds** while it recovers. If it stops short of a wall (6 tiles of open floor) there is no crash and no stun.
- **Cooldown:** 10 seconds from the end of the charge.
- **A warning:** a half second wind-up (the snort and a lowered head) before it moves, so a person hunted can step out of the lane.
- **AI Minotaurs:** in versus the bots use it when an adventurer is in the lane ahead within 6 tiles. In a normal run they do not charge in the first build (it changes the difficulty of the whole game; see the questions).

#### As built (branch `run-charge`, 15 Dec 2026)
Alex's answers: a wall one tile thick breaks; AI Minotaurs do not charge in the normal game yet (later, as the tiers climb); the phone runs at the edge of the stick.
- **Run** (`RUN`, `runWanted`, `stamTick`, `stamMax`): SHIFT, the left trigger, or the stick past 85 percent (the nub gets a gold ring). 1.45 times a walk; 3 s of stamina, paid only on frames he really moved; refills in 5 s after 1 s of not running; an empty bar means walking until it is back to a quarter.
- **On a phone running is a RUN button (🏃), not the edge of the stick** (branch `run-button`, 15 Dec 2026). Alex: the edge was too small a movement, and it made not running hard. `#runBtn` sits to the left of the fire button, clear of the hotbar; a tap turns running on (it lights gold), another turns it off, and running out of breath turns it off by itself (`RUNBTN`, `runBtnSet`). The stick only walks. SHIFT and the left trigger are unchanged.
- **The bar** is drawn **under his feet**, only while it is not full (green, gold while running, red while out of breath). The design said under the HP dots; under the feet needs no room in the status row and is where the eyes are.
- **ENDURANCE** is a permanent perk (`endurance`, 3 stacks, 1 s each). It does not count in the daily, versus or Hunter Mode.
- **Bots and the prey** run when fleeing and for the last 8 squares to the exit, on the same bar.
- **Charge** (`laneCharge`, `laneStep`, `laneCrash`, `laneStrike`): Classic, Scout, Tactician and Blind One. A half second wind-up, then up to 6 tiles at 2.5 times its walk, no turning. An adventurer its body reaches is struck by the HP rules (RUN DOWN BY THE ...; in Hunter Mode the hunt is won). Six tiles of open floor: it just stops. A wall: stunned 3 s, a shake for it and for a person within 8 tiles, a loud noise. **A wall one tile thick is broken through** (its own squares of it; never a fortress wall or the edge of the maze), and it is still stunned. 10 s cooldown. A blow that stuns it ends the charge.
- **Where the button is:** a CHARGE slot, last on the bar, and INTERACT when nothing else is ready. In Hunter Mode INTERACT charges. The Bruiser's own charge is untouched.
- **Versus bots** charge when the adventurer they hunt is straight ahead down an open lane, 2 to 6 tiles off (`vsLaneTo`). AI Minotaurs in a normal run never charge.
- **Two bot faults found by the simulation on the way** and fixed here: a bot shook in place for good when "who is nearest to the held teammate" flipped every frame on the line between two squares (a rescue once begun is now kept 4 s, `_rescHold`); and a guess at a cell he had no way to is dropped. A bot that pushes at a square for over a second without moving marks it shut and finds another way (`blocked`).
- **Not built:** the versus merchant buy for stamina; a running step is louder only to the Listening Horn (not yet to the Blind One); no sound of its own for the crash (the wall smash plays); AI charges in the normal game.
- Measured, bots only, 14 versus rounds: escapes 18, captures 50, rescues 12 (before: 19, 48, 11). No frozen bots in 12 rounds with a person.

#### Rules to remember
- One number each, all in one table (`RUN`): speed, seconds, refill, charge tiles, charge speed, stun, cooldown.
- Pace: stamina and cooldowns run on the game clock (`sdt`), like everything in the world.
- The run key must not fire when a text field has focus. SHIFT is free today.
- A charge uses `chargeStep` with a flag for "stops at a wall"; the Bruiser's path is untouched.
- Saves: stamina is not saved. ENDURANCE is a new id; no old id changes.

#### Build order
| Step | What | Job |
|---|---|---|
| 1 | Run, stamina bar, ENDURANCE, bots run | Fable (movement, phone stick, every mode) |
| 2 | Charge for the four kinds, crash and stun, bots in versus | Fable |
| 3 | Tune by simulation and by hand | Sonnet |

#### Not decided (needs Alex)
1. **Does the wall break?** You said it might destroy one layer. My advice: **no** for the first build. A 3 second stun is the price of missing; a hole in the wall as well makes a miss pay. If yes: only a wall one tile thick, with the stun kept.
2. **Do AI Minotaurs charge in the normal game?** My advice: not yet. Add it later as a pressure or from Tier III, once it is tuned in versus.
3. **Phone run:** the far edge of the stick (my advice), or a separate RUN button under the thumb?
4. **Does running drain while standing against a wall?** My advice: no, only while he really moves.

### LAZY_LOADING

*Lazy loading*

The game downloads what it needs when it needs it, so the title screen is light on a weak signal.

#### What loads when (measured in a phone sized Chromium, fresh cache)

| Moment | Before | Now |
|---|---|---|
| Title screen, before any tap | about 18.8 MB (6.8 MB splash, every sprite sheet) | about 1.4 MB |
| First tap (sound starts) | 8.3 MB (all 18 sounds at once) | 1.4 MB of effects, then the menu music (2.7 or 3.4 MB, whichever is next in its pool) |
| A run starts | nothing new | the game music (3.4 or 4.4 MB), then the danger music (3.5 or 3.6 MB) once that is in, the sheets of the weapons in that maze (about 0.4 MB) |
| A new Minotaur kind turns up | nothing new | its sheet, 0.4 to 0.6 MB, once |

#### How

- **Title picture.** `splash.jpg`, 1920 wide, 0.41 MB (art updated 13 Dec 2026). The 6.8 MB `splash.png` is in git history.
- **Sprite sheets (`PX` in `labyrinth.html`).** `PX.register` only records a layout. `PX.want(id)` downloads the picture, once. `PX.ready(id)` asks for it too, so anything that is about to be drawn is fetched even if nothing warmed it.
  - Boot (`loadSprites`) asks for `player` and `minotaur` only.
  - `pxWarmRun()` runs about once a second during play (`pxWarmTick` in `update`) and asks for the sheets of what is in the maze: each Minotaur kind there (plus `bruiser_charge`, `tactician_bomb`), the weapons he carries and the weapons lying on the floor (plus their `_set` sheets and `player_dig`).
  - Until a sheet lands the drawn shape shows, as it always did for a missing file.
- **WebP.** `scripts/make_webp.py` writes a lossless `.webp` beside every `sprites/px/*.png` (a third of the bytes, every pixel the same). The game tries the `.webp`, then the `.png`. `sprites/px/webp.json` records which PNG each WebP came from and `tests/lazy_assets.test.js` fails if one is out of date. **After every `import-pixellab.js` run: `python3 scripts/make_webp.py`.**
- **Old 4x4 sheets (`sprites/*.png`).** Only a stand-in. `askOldSheet` fetches one only if its id has no Pixellab sheet or that download failed.
- **Sounds.** `loadSound(name)` fetches and decodes one file, once. `initAudio` loads the small effects first, then the music track that is wanted now. The other tracks are fetched the first time they are played (`startMusicTrack`), and the track that was playing fades out straight away. The music has pools and a cap of two decoded tracks at once: see chapter `SOUNDS`, Music.
- **Item icons** (`sprites/icons`, about 60 KB in all) still load at boot.

#### Rules

- A new sheet needs nothing extra: register it through the importer and it is lazy. If something must show the instant it appears, call `PX.want(id)` a moment earlier.
- A new sound goes in `SOUND_FILES`. If it is music or over about 1 MB, add its key to `SOUND_MUSIC` so it waits its turn.
- To remake the title picture: put the full size art at `splash_source.png`, run `python3 scripts/make_webp.py`, delete the source.

#### Known limits

- On a very weak signal the first sight of a new Minotaur kind can be the drawn shape for a moment.
- The game music starts a few seconds into the first run on a slow connection (silence until then, not the menu track).
- The first mp3s are not re-encoded; the four newer ones are about 135 kbps.
- Back at the title after a run, the title track is decoded again (the cap of two), so it can start a moment late.

#### The opening video
`video/hornfall_intro.mp4` (15.7 MB) is not fetched by the page: the `<video>` has no `src` and `preload="none"`, and the file is asked for only when the intro plays after the first tap. `tests/opening_video.test.js` holds this.

### SAVE_BACKUP

*Hornfall: backing up and restoring saves*

Built 19 Dec 2026 (Alex: "Yes. Very needed."). Not yet tried by a person on a phone or in the PC app.

#### What it is and why

Every save lives in the browser's or the app's own storage on one device. Clearing that data, uninstalling, or a phone browser tidying up loses everything. SETTINGS, INFO, **BACKUP SAVES** makes one backup of every profile, gold, unlocks, achievements, boards and settings, and puts one back.

#### As built

- **What is in a backup.** Every storage key that starts with `labyrinth_` (`backupWanted`), except the crash log, the heartbeat, replays (`labyrinth_replay_*`: big, and not progress), and the backup's own two keys. A new save key is in the backup by itself as long as its name starts with `labyrinth_`.
- **The form.** One JSON object: `app:'hornfall'`, `format:1`, the game version, the time, `keys`, and `check` (a number made from every key and value, `backupHash`). As a file it is plain JSON, named `hornfall-backup-YYYY-MM-DD.json`. As text to paste it is `HORNFALL-BACKUP:` and the same JSON in base64, so a notes or mail app cannot change a quote mark in it. `backupRead` takes either.
- **Three ways out.** SAVE A BACKUP FILE (a download; hidden in the phone app, which cannot write one), SHARE A BACKUP FILE (only where the device can share a file), COPY THE BACKUP AS TEXT (works everywhere; if copying fails the text is put in the box to copy by hand). The screen says the day of the last backup.
- **Two ways in.** RESTORE FROM A FILE, or paste the text and RESTORE FROM THE TEXT. The backup is checked first (`backupRead`): not a Hornfall backup, damaged or cut short (the check number), from a newer format, or holding no profiles are each refused with a line saying so. Then the screen says whose backup it is and from what day, and asks: REPLACE MY SAVES AND RELOAD, or CANCEL.
- **Restoring** (`backupApply`) keeps one copy of what was on the device (`labyrinth_backup_prev`), removes the device's saves and replays, writes the backup's keys, and reloads the page. UNDO THE LAST RESTORE puts that one copy back (it shows only when there is one).
- **Nothing is written between the restore and the reload** (`backupFreeze`): the page still holds the old saves in memory, and leaving a page writes the run save and the heartbeat. The storage's write calls are switched off and `saveProfiles` and `saveRunState` return early.
- Only keys that pass `backupWanted` are ever written by a restore, so a backup file cannot set anything else.

#### Rules to remember

- A new save key must start with `labyrinth_` or it is not backed up.
- A change to the backup's shape raises `format`, and `backupRead` must still read format 1.
- A new screen that scrolls needs `touch-action:pan-y` and a line in the document `touchmove` guard (this one has both).

#### Decisions

- A backup is the whole device, not one profile: simpler to explain and nothing is left behind.
- Replays are left out to keep the text small enough to paste.

#### Not built or open

- No cloud. Steam Cloud is Step B of chapter `STEAM_DESIGN` and will mirror the same keys.
- No reminder to back up. The screen only shows the day of the last one.
- The backup screen is not in the controller's menu order (mouse or touch only).
- Not tried in the phone app: whether SHARE shows there, and whether RESTORE FROM A FILE opens the file picker.


---

### VERSUS_REWARDS_DESIGN

*Why a versus match is worth winning (design, 22 Dec 2026: no code until Alex says go)*

#### What it is and why
Alex, 22 Dec 2026: "what makes winning in versus worth it?" Today: a line of text, the round scores, and the menu. Nothing is kept. Four slices, each its own branch. R1 to R3 first, then R4.

**Rule for all of it:** a reward is seen, never felt. Nothing won here makes anyone stronger, quicker, harder to see or richer, in versus or in the solo game.

#### Slice R1: the finish
- The last round ends, the maze dims, and VICTORY, DEFEAT or DRAW slams in with a shake: gold with a horn call for the winners, dull red with a low roar for the losers.
- The score then counts up round by round, both sides together, about a second each. The round that settled it (the last time the lead changed hands) is marked THE TURNING ROUND. If that was the last round: WON AT THE LAST GATE.
- About six seconds in all. A tap or any key skips to the end of it. The buttons are there once it is over or skipped.
- Reduced effects setting: no shake and no flash, the numbers appear at once.
- It is played by each device from the history it already has, so nothing new crosses the line for it. Sounds: horn, roar, count tick (new rows in SOUNDS; stand-ins made in code until Alex records or finds them).

#### Slice R2: awards
Shown one by one after the score, for both teams, so the losers have something too.

| Award | Goes to | Tie |
| --- | --- | --- |
| MVP | most points, by the table below | fewer times captured, then the winning team |
| FIRST OUT | first through the exit the most rounds | not given |
| THE LIBERATOR | most teammates freed (at least 2) | shared |
| THE JAILER | most captures as a Minotaur (at least 2) | shared |
| SO CLOSE | nearest to the exit in a round without getting out | the later round |
| GHOST | escaped every round he ran, never captured | shared |

- MVP points: escape 3, first out 1, teammate freed 2, capture 2, captured minus 1. To be tuned by play.
- One person holds at most two awards. An award nobody earned is not shown. Bots can win them (marked as bots): a room of bots that never wins looks fixed.
- The host counts and sends the finished list with the final result. Needs per person counts over the match (escapes, first outs, frees, captures, times captured, nearest). Frees and captures are already kept per person on the host; the rest are new.

#### Slice R3: the record
- Kept per profile, in its own key, and part of the save backup: matches, wins, losses, draws, streak, best streak, escapes, frees, captures, MVPs.
- **Two books.** WITH PEOPLE counts a match with at least one other person on the other team at the end. Everything else (bots only, or friends together against bots) goes in WITH BOTS. Only the first book has a streak that others see and unlocks the rarest looks.
- Leaving before the end is a loss for the leaver. The host losing the line or closing the room is no result for anyone.
- Shown on a RECORD page from the versus menu, and beside the name in the lobby as a small flame and the number, from 2 wins in a row.
- PLAY AGAIN in the same room keeps a series score (3 to 2) over the lobby. The team that won last wears a small crown over the name for the next match.
- A record lives on the device, so it can be edited by someone who wants to. It is for bragging among friends, not a ladder. A real ladder needs accounts and a server and is not planned.

#### Slice R4: looks
Tried on 22 Dec 2026 on the real Pixellab sheets, in a scratch script outside the game.

| Look | How | What the trial showed |
| --- | --- | --- |
| Horn color | code: the horn pixels are recolored, keeping their shading | clean on the Classic, walking and attacking. A raised axe beside the head was caught too, and the last frame of the fall is half missed |
| Armor color | code: the green cloth and leather are recolored | clean on the plain figure from the front |
| Cloak | code: drawn in the art's own pixels, behind him when he faces us and over him when he does not, swaying with the step | good from the front, the back and the diagonals. Thin from the side: it needs a fuller shape there |
| Horn shape (broken, ram, crowned) | Pixellab | cannot be done by recoloring |

- **Why code for color and cloaks.** The sheets hold about 4,300 frames. One Pixellab cloak means every adventurer sheet again (plain, ten weapons, the actions), and again for each color, and each is a download on a phone. In code it is one drawing for all of them.
- **Masks.** The horn pixels are found once by a script, for every frame, and checked by eye on a contact sheet, not guessed while the game runs. Each Minotaur needs its own rule: the Bruiser's horns are the color of his face, the Scout's are dark, the Tactician's worked at once. The Blind One has no horns: his look is an eye glow or a body mark instead.
- The recolored sheet is made once when a match loads, for the looks in that match only, and dropped after. To be measured on Alex's phone before more than one look a kind is allowed.
- The neck line for the cloak is read from each sheet (a torch over the head must not lift it), and the held weapon must be drawn over the cloak where it is in front. Digging, crouching and falling frames: the cloak is short or left off.
- **Fair play.** The fog and the Minotaurs' sight do not know about looks. No cloak is near black or the floor's color, so nobody hides with one. Team marks stay on top and never take their color from a look. A player can turn OTHER PLAYERS' LOOKS off.
- A look crosses the line as a short id with the seat. An unknown id is drawn plain. The protocol number goes up only if a test shows an older app cannot ignore it.

**First set and what opens it** (looks work in solo runs as well):

| Look | Opened by |
| --- | --- |
| Cloak: forest | the first versus match finished, won or not |
| Cloak: crimson, royal | 1 win, 5 wins (either book) |
| Horns: obsidian, jade | 10 captures, 25 captures as a Minotaur (either book) |
| Cloak: violet | free 15 teammates |
| Horns: ember, frost | 5 wins, 10 wins with people |
| Armor: white | MVP 5 times |
| Cloak and horns: gold | a streak of 5 with people |

#### If Alex wants Pixellab art as well
Good uses: a horn SHAPE for one Minotaur, or one special cloak as a rare prize. Try one before planning a set: make a state of the Classic with the new horns, same canvas, 8 directions, all four animations (walk, idle, attack, death), and see whether the body stays the same from frame to frame. The importer needs a small change to read a variant sheet.

#### Tests
Turning round and MVP sums with ties; the record in both books, a leaver, a lost host, a backup and restore; the final screen on a joined device; skip; a look on every sheet and facing (contact sheet); an unknown look id; looks change nothing the simulation reads.

#### As built: slices R1 to R3 (22 Dec 2026, branch `versus-rewards`)
Alex: "looks amazing. go". Built on the fake page's tests and looked at once in Chromium at a phone's size. Not yet played by a person on a phone, and not yet between two real devices.

- **The finish** (`vsFinal`, `vsFinalHTML(e)`, `vsFinalTick`, `vsFinalSkip`, `VS_FIN`). The whole screen is one drawing made from the time since it began, so a device that draws it again (someone left, a new picture from the host) carries on where it was. The banner (VICTORY, DEFEAT, A DRAW; class `vsFinBanner`) lands for 1.1 s with a shake of `#ov`, then each round counts for 1 s, then the awards come one every 0.65 s, then the record, the room's score, the last round's detail and the buttons. A tap, a click or a key ends it at once; the tap that skipped cannot press the button that appears under it (0.4 s). A device set to reduce motion (`vsCalm`, the system setting: the game has no setting of its own for this) gets the finished screen at once with no slam and no shake.
- **The turning round** (`vsTurning`): the round in which the winner took the lead for the last time. Round 1: AHEAD (or BEHIND) FROM THE FIRST ROUND. The last round: WON (or LOST) AT THE LAST GATE, and the row is marked. Any other: the row is marked THE TURNING ROUND. Each device works it out from the history it already has.
- **The awards** (`vsAwards`, by the host; `VS_MVP`, `VS_AWARDS`). Counted on each seat's record over the match: `escapes`, `rescues`, `caps` (as before) and now `firsts`, `taken`, `ran`, `near` ({d, round}: the fewest steps from the exit in a round he did not get out of; set in `vsEndRound`). As the table above, with these settled: SO CLOSE needs 15 steps or fewer (`VS_CLOSE_MAX`); MVP needs more than 0 points; a seat that already holds two is passed over. The host sends them with the final result (`VS.final` = {awards, stats}, in the snapshot as `fin`), with each seat's escapes, frees and captures so a joined device can add its own to its record.
- **The record** (`vsRecOf`, `vsRecAdd`, `vsBook`, key `labyrinth_versus_record`, so it is in a backup). Per profile id, two books (`people`, `bots`), each {m, w, l, d, streak, best, esc, free, cap, mvp}. Each device writes its own result once, when its end screen first opens (`VS.fin`). A draw leaves the run of wins as it was. A watched match (a bot in my seat) writes nothing. `vsLeftEarly`: a person on a joined device who leaves after round 1 began, before the end, takes a loss; the host leaving, a lost line and being removed write nothing. The title shows VERSUS RECORD once a match is in a book (`vsRecordScreen`).
- **In the lobby.** A joining device says its run of wins against people in its hello (`streak`); the host keeps it on the seat, moves it with the seat, and at the end of a match with people on both rows adds one for the winners and clears the losers'. Two or more shows as a flame and the number beside the name. `VS.series` (wins by row) and `VS.crown` (the row that won last) are carried through PLAY AGAIN (`vsRematch`), sent in every picture, and shown as THIS ROOM: YOU n, THEM n and a crown before each person's name on the winning row.
- **Fixed on the way:** a person leaving while the end screen was up made the host draw the merchant's screen for a fifth round. `vsStop` now shows the end when the match is over.
- **`NET_PROTO` is unchanged.** An older host ignores the new word in the hello; an older joined device ignores `fin`, `series` and `crown` and shows the end without awards.
- **Not in this build:** the crown is on the board only, not over the figure in the maze. A joined person who closes the app (not LEAVE) takes no loss. The gamepad cannot skip the count. The three sounds are stand-ins made in code. R4 (looks) is not started.

#### As built: slice R4, looks (23 Dec 2026, branch `versus-looks`, on top of `versus-rewards`)
Alex: "Go. Ill test it all after". Looked at in Chromium on contact sheets and on the looks screen; not yet seen on a phone, and its speed there is not measured.

- **What there is.** Five cloaks (forest, crimson, royal, violet, gold) for the adventurer, and five horn colours (obsidian, jade, ember, frost, gold) for the Classic, the Scout and the Tactician. `LOOK_LIST` holds each with what opens it, read from the record (`lookSums`, `lookOpen`): as the table above, with wins and captures counted in both books and the gold ones and ember and frost from the people's book only.
- **Not in this build.** Armour colours: the recolour takes on the plain sheet but not on every weapon's sheet (the stun bow's armour is not green enough for the rule), so WHITE ARMOR is not offered; `Looks.ARMOR` and its code stay for when each sheet has been looked at. The Bruiser's horns: they are the colour of the shadows on his body and the finder takes his back. The Blind One has no horns and has no look yet. Horn shapes are Pixellab work.
- **How a frame is made** (`Looks.frame`, called by `PX.draw` when its `o.look` is set). The cell is copied to a small canvas, changed pixel by pixel and kept (the last 420 frames, about 12 MB at most); nothing is made for a figure with no look. A page opened as a file cannot read its pictures (the browser forbids it): `Looks` turns itself off and everyone is plain.
- **The cloak** (`Looks.player`). The shoulder line is 16 pixels under the top of a 49 pixel figure, measured from the sheet's foot line, or under the top of whatever is over his middle when he is bent low: not read from the cloth, which made the cloak come and go from frame to frame. He leans with his head (the middle of the pixels just above the shoulders). Facing us it is drawn only where the figure is not, with a collar and a gold clasp; facing away it is drawn over him below the shoulders; from the side it lies over his back and trails behind. It sways with a walk. A falling figure wears none. A weapon held in front of a figure seen from behind is under the cloak.
- **The horns** (`Looks.mino`, `Looks.decode`). `scripts/make_horn_masks.py` finds the horn pixels of every frame once: in the first frame of each row, horn coloured pieces that reach the top of the figure; in each later frame, horn colour within 6 pixels of the frame before (so the axe handle is not taken up and the swing keeps its horns). Where the horns are lost in the fall the body keeps plain ones, whole. It writes `sprites/px/horns/<sheet>.js` (about 175 KB for the four sheets), loaded by a script tag the first time a horn look of that kind is drawn. `CHECK=<folder>` writes a contact sheet to look at. **Run it again when a Minotaur sheet is imported again.**
- **Who is drawn in one** (`lookOf`). In versus: the seat's `look` ({c, h}), which a joining device says in its hello, the host keeps on the seat, moves with it, carries through PLAY AGAIN and sends with the seats (`lookClean` lets only known ids through; the host does not check that it was earned). A bot has none. In a run of one's own: the adventurer wears the cloak, and the Minotaur a person steers in Hunter Mode the horns. OTHER PLAYERS' LOOKS: HIDDEN draws everyone but oneself plain, on that device only.
- **Chosen** on the VERSUS RECORD AND LOOKS screen (`looksHTML`, `lookTap`, `lookSet`), with a small picture of each figure. Kept with the record (`look` beside the two books). A look is chosen before hosting or joining: changing it in a room is not built.
- **Seen, never felt:** nothing in `Looks` is read by the simulation. The fog, a Minotaur's sight and the team marks are as they were.

#### Rules to remember
- Seen, never felt: no reward changes play.
- Look ids and record keys are saved: never rename one.

#### Not built or open
R1 to R4 are built (see As built). Open in R4: armour colours on every weapon's sheet, the Bruiser's horns, a look for the Blind One, changing a look inside a room, the cloak's speed on a phone.

## PART 4: SOUND, ART, VIDEO AND CREDITS

### SOUNDS

*Sounds*

Every sound the game plays, its file name, and whether a recording exists. All files are MP3
in `sounds/`, listed in `SOUND_FILES` in `labyrinth.html`.

#### Stand-ins (made in code)

The twelve effects below have **no recording yet**. When a file is missing the loader plays a
stand-in made in code (`SOUND_STANDIN`, `synthBuf`). To replace one, drop an MP3 at the exact
file name: it loads on its own and wins, and nothing in the code changes. Keep each one short
and not louder than the existing effects (the game sets the volume).

| File name | When it plays | What it should sound like | Length |
|---|---|---|---|
| `cha_ching.mp3` | Buying a perk, selling a stash item | A cash register: drawer thunk, then a bright bell "ching" | about 0.8 s |
| `buy_denied.mp3` | Tapping a shop card you cannot afford | A low, soft double buzz ("nope") | about 0.3 s |
| `coin_pickup.mp3` | Gold picked up off the floor | A quick coin clink, two bright notes | about 0.3 s |
| `powerup_pickup.mp3` | Speed, shadow, shield, blink, aegis picked up | A rising magical shimmer | about 0.5 s |
| `equip_click.mp3` | Choosing or placing a hotbar slot, in the backpack too | A dry, small click | under 0.1 s |
| `level_up.mp3` | Confirming an upgrade at the level up screen | A short rising chime, four notes | about 1 s |
| `escape_win.mp3` | Reaching the exit (the Escaped screen) | A short triumphant fanfare | 1 to 2 s |
| `player_death.mp3` | Being caught (the death screen) | A heavy thud and a falling tone, sad | about 1.3 s |
| `achievement.mp3` | The achievement banner | Three soft rising bell notes | about 1 s |
| `vs_victory.mp3` | A versus match won (the end screen) | A horn call, three notes rising, the last held | 1 to 2 s |
| `vs_defeat.mp3` | A versus match lost (the end screen) | A low roar falling away | 1 to 2 s |
| `vs_tick.mp3` | The end of a versus match: each round counted, each award shown | A small bright tick | under 0.2 s |
| `blind_heartbeat.mp3` | A person's Blind One hears an adventurer's heart as he moves, one thump a beat from his side, quiet with distance (chapter `BLIND_SIGHT_DESIGN`) | A soft low double thump, quieter and shorter than the player's own `heartbeat_low` | about 0.3 s |
| `heartbeat_low.mp3` | Repeats about once a second while you are on your last HP after being hurt (not for a player who only ever has 1 HP) | One "lub-dub" heartbeat, low and dull | about 0.5 s |
| `blink_whoosh.mp3` | The blink powerup teleports you | A fast airy whoosh rising, ending in a sparkle | about 0.6 s |
| `door_open.mp3` | A secret door opens (heard by distance and side), and the exit grinds open when you take the exit key | Heavy stone dragging, ending in a thud | about 1.2 s |
| `arrow_shot.mp3` | An arrow trap fires (heard by distance and side) | A bowstring snap, then a short hiss of the shaft | about 0.45 s |
| `plate_click.mp3` | You step on a trap plate | A low thunk and a small metal click | about 0.3 s |
| `blade_clack.mp3` | A blade trap's tell: its slot clacks just before it swings (heard by distance and side) | Two quick metal ticks, a small dry double click | about 0.2 s |
| `blade_swing.mp3` | A blade slides across the hallway (heard by distance and side) | A fast whoosh of steel with a short ring at its peak | about 0.4 s |
| `pit_crack.mp3` | A hollow floor tile starts to crumble under you (heard by distance and side) | Dry cracks and a trickle of grit | about 0.4 s |
| `pit_fall.mp3` | A crumbled tile gives way, or you drop into a pit (heard by distance and side) | Rubble sliding down, then a dull thud far below | about 0.8 s |
| `boulder_roll.mp3` | You press a rolling stone plate; the whole rumble from the press until the boulder is gone (heard from far away) | A very low, grinding rumble that swells for a second, then fades as it passes | about 2.4 s |
| `hinge_squeak.mp3` | A spiked door's tell: its hinge squeals just before it swings (heard by distance and side) | A rusty squeal that rises and falls, with a wobble | about 0.5 s |
| `door_slam.mp3` | A spiked door reaches the far wall (heard by distance and side) | A heavy wooden thud and a short rattle of iron | about 0.6 s |
| `door_creak.mp3` | You start to force a shut heavy door (the start of the hold) | A low wooden groan that rises a little, with a faint squeal of iron | about 0.9 s |
| `vent_hiss.mp3` | A fire vent's tell: gas hisses under the grate (heard by distance and side) | A hiss that builds and stops short | about 0.7 s |
| `fire_roar.mp3` | A fire vent bursts into flame (heard by distance and side) | A sudden low roar with a few crackles, tailing off | about 1 s |
| `statue_turn.mp3` | You turn a statue a quarter turn in a puzzle room | Stone grinding on stone, ending in a knock as it seats | about 0.4 s |
| `gas_hiss.mp3` | A puzzle room seals and gas pours in; again as a warning when the meter is low | A valve opening and a long hiss that tails away | about 1.3 s |
| `puzzle_solved.mp3` | A puzzle room is solved and its door opens | Four bright bell notes rising | about 1.2 s |
| `lever_pull.mp3` | You throw a lever in the lever room | A scrape of the handle, then a heavy clunk | about 0.5 s |
| `puzzle_wrong.mp3` | A wrong lever or a wrong memory pad | A low flat buzz | about 0.4 s |
| `pad_note.mp3` | A memory pad rings, in the tune and when you step on it (played at four pitches) | One clear bell | about 0.9 s |
| `rune_turn.mp3` | You turn a rune wheel to its next rune | A short stone click with a small ring | about 0.3 s |
| `glyph_step.mp3` | You hop onto a right glyph tile in the hopscotch room | A soft stone tick and a faint chime | about 0.25 s |
| `hound_howl.mp3` | The Hound (a pressure past Tier V) has found the trail you walked: it howls, stands a moment, then comes | A long wolf howl that climbs, holds and sinks, heard from far off | about 1.5 s |
| `xray_on.mp3` | A Seeing Stone is used: walls stop blocking sight for 10 seconds | A rising glassy tone, like a wet finger on a glass rim sliding up | about 0.7 s |
| `xray_off.mp3` | The Seeing Stone runs out and the walls close in again | The same glassy tone sliding down and fading | about 0.6 s |
| `pickaxe_tink.mp3` | Each swing while he digs a wall with the pickaxe: one tink about every 0.4 s, played twice at slightly different pitch (the game raises every second one) | Steel striking stone: one short bright metallic ping with a tiny click at the start, gone at once, no ring | about 0.2 s |
| `block_push.mp3` | A stone block slides one tile in the plates and blocks room (played lower when the blocks slide back) | A short heavy scrape of stone on stone, ending in a dull stop | about 0.3 s |

A file of the same name must be an MP3 that the browser can decode. `tests/shop_sounds.test.js`
holds the table above to the code, and `tests/assets.test.js` allows a missing file only when
there is a stand-in for it.

#### Loudness

Quiet recordings are brought to a set average level when they load (`SOUND_LEVEL`, `levelSound`),
with a soft limiter, because a sound's `volume` cannot go above 1 and the footsteps were recorded
about 10 dB under everything else with no headroom. Today the four `step_player` and the four `step_mino` files are listed (target -21 dB average, about 7 dB louder than the files as they sit on disk). To make
another sound louder or quieter, add it to `SOUND_LEVEL`; it applies to whatever file is at that
name, so a replacement recording is levelled the same way. Player steps play at volume 0.8
(`playStep`), Minotaur steps at 0.95 (`playMinoStep`), both fading out over 16 tiles.

#### Recordings in the game

`step_player1` to `step_player4` (the adventurer's steps), `step_mino1` to `step_mino4` (the Minotaur's steps since 15 Dec 2026: a giant's footsteps, played as recorded, levelled to -19 dB), `minotaur_rumble`, `pickup`, `stun_hit`,
`mine_place`, `mine_explode`, `noisemaker_ring`, `stone_break`, `wall_smash`, `bow_fire` (bows), `crossbow_fire` (crossbows and the Scout: `weaponFireSound`),
`melee_swing` (club, torch, a Minotaur's swing), `knife_swing` (the knife: `weaponSwingSound`), `hit_player`, `hit_minotaur`, and the six music tracks (see Music below).

#### Not made yet (suggested next)

- `ui_tap.mp3`: menu buttons. (Not wired: many menu buttons act on touchend and stop the click.)

Left out on purpose: a Minotaur alert. The game should not tell you it has been noticed;
the Minotaur's own sounds are enough.

#### Ending a map cuts its sounds
When the player reaches the exit (`phase='WIN'`), `silenceRunSounds(true)` runs before the menu music starts: the Minotaur rumble loop fades to 0, a ringing noisemaker is stopped, the heartbeat timer is cleared, and every one-shot still playing (steps, thuds, a far wall smash) fades out in about 0.1 s. One-shots are remembered in `_liveSrc` by `trackSrc(src,gain)`; **a new place that plays a one-shot by hand should call `trackSrc`**. Music is not tracked, so it is not cut here.
Death, quitting to the menu and any other end of PLAY cut the loops (not the one-shots, so a death sound or an explosion still plays): the main loop calls `silenceRunSounds(false)` on the first frame that is not PLAY (`_runSilenced`). The win jingle plays after the cut. Test: `tests/sound_cutoff.test.js`.

**A death fades them (20 Dec 2026; Alex: the rumble went on under the DEVOURED screen).** The cause: after a death his body's last frame is kept (`P.pxOver`), so the main loop stayed in its "death animation" branch for good and never reached the `silenceRunSounds(false)` above; the rumble held whatever volume it had when he fell. `killPlayer` now calls `silenceRunSounds(true, DEATH_FADE_S)` itself: the rumble, a bell, the heartbeat and every sound still playing fade out over about 0.9 s (the second argument is a fade time; without it the cut is as quick as before). The blow that killed him is played after the call, so it is heard. Not in versus, where a caught adventurer goes to a cell and the round goes on.

**The music at a death (Alex, 20 Dec 2026).** `deathMusic()`: the danger music is switched off and the run's own dungeon track plays on under the DEVOURED screen (it was the menu music before). TRY AGAIN keeps that track; QUIT TO TITLE goes to the menu music as before. Test: `tests/devoured.test.js`.


#### Music

Six tracks, three slots (`MUSIC_POOLS` in `labyrinth.html`). Each scene moves its slot on to the next track of its pool every time it is entered (the first time: any), so the music changes from run to run.

| Slot | Plays | Pool |
|---|---|---|
| `menu` | title screen, shop, between runs | `music_menu`, `music_labyrinth` |
| `game` | a run, while it is quiet | `music_game`, `music_labyrinth2` |
| `danger` | a run, while something hunts you | `music_escalation1`, `music_escalation2` |

**To change where a track plays, edit `MUSIC_POOLS`.** To replace an old track outright, take it out of its pool.

##### Danger music
Escalation builds from quiet to loud over its length, so it always **starts from its beginning** when danger begins and the run music is ducked (1 s) while it plays. When danger ends it fades out over 2.5 s and the run music comes back where it would have been. One danger track is used for the whole run (the next run uses the other).

Danger is on while any of these holds, checked five times a second (`dangerWantedNow`):
- a Minotaur that is hunting you is within 12 tiles of walking (`DANGER_MUSIC_ON`). Hunting means it has your scent, or for the Blind One a sound it is following. It stays on until he is beyond 16 tiles (`DANGER_MUSIC_OFF`), or he loses you, is stunned or dies;
- a trap has just gone off (`trapNoise` calls `musicDangerTrap`), for 12 s;
- you are sealed in a trap room with the gas running (`DANGER_MUSIC_SEALED`).

It goes off only after none of that has held for 6 s (`DANGER_MUSIC_CALM_MS`). Never in the title or shop, the tutorial or Hunter Mode.

##### Files
Made from Labyrinth.wav, Labyrinth_II.wav, Escalation_I.wav and Escalation_II.wav (Alex's own tracks). Each was crossfaded end into start over 5 s so it loops without a seam (the originals fade out and fade in), levelled (the Labyrinth and run tracks to -13.2 LUFS like the first two, the Escalation tracks to -12.5 so the switch is a step up), limited to -1 dBFS and encoded as stereo mp3, 44.1 kHz, VBR about 135 kbps (3.4 to 3.7 MB each, 193 to 213 s). The full recordings are not in the repo.

##### Memory
A decoded track is about 75 MB, so the game keeps **at most two decoded** (`MUSIC_MAX_DECODED`): a run needs its own and the danger one. Going back to the title drops the one used longest ago, and the title track is fetched again from the browser's cache (a moment of silence at most). The danger track is fetched as soon as the run's own track is in, so the first danger does not wait for a download.

##### When a track does not load
A music download that fails (a weak signal) is written to the Crash Log (kind `music`, "load failed ...") and asked for again after 3 s, up to 6 times (`soundLoadFailed`). Before this a failed download was never retried, so one bad fetch meant no music until the page was reloaded. `musicWatch` runs every 2 s: it wakes a suspended audio context (also woken on any touch), asks again for a track the scene wants that is not playing, and fetches the danger track if the run music is in and it is not. Room is made before a track is decoded (`musicEvict(MUSIC_MAX_DECODED-1)`), so a phone never holds three at once.

Tests: `tests/music_pools.test.js` (fake audio context).

Listening Horn (14 Dec 2026): no file of its own. A Minotaur step heard past about 14 tiles with the Horn is the same Minotaur step recordings (`step_mino1` to `step_mino4` since 15 Dec 2026), played quietly through a low pass filter (`playMinoStepFar`).

#### Minotaur voices (14 Dec 2026, chapter MINOTAUR_VOICES_DESIGN)
The ten files are cut from one recording: "Monster Growls and Grunt" by LaurenPonder, https://freesound.org/s/638897/ , Attribution 4.0 (credited on the CREDITS screen and in chapter `CREDITS_ATTRIBUTIONS`). `scripts/cut_minotaur_voices.py <source.wav>` re-cuts them; every cut is a time range at the top of that script. All ten are levelled to the same loudness; the game sets the volume per kind. Pitched per Minotaur kind in code, so one file serves all five. If a file is deleted the game plays a stand-in made in code, and a different recording dropped in at the same path wins.

The cuts were chosen from the waveform and spectrogram (the cutter could not listen). They are worth a listen: change a range in the script, or swap a file, if one sounds wrong.

| File | Cut from the source | When it plays | What it sounds like |
|---|---|---|---|
| `mino_snort1.mp3` | 15.47 to 15.80 s | Ambient while it walks (6 to 14 s apart, 4 to 10 s once it has him), heard to 16 tiles | the second short grunt pulse |
| `mino_snort2.mp3` | 15.29 to 15.49 s | same | the first, shorter grunt pulse |
| `mino_snort3.mp3` | 0.10 to 0.45 s | same | the short rough burst at the very start of the recording |
| `mino_growl1.mp3` | 12.45 to 14.15 s | same ambient timer | the lowest, longest growl |
| `mino_growl2.mp3` | 3.34 to 4.84 s | same | a mid growl with a rough edge |
| `mino_growl3.mp3` | 8.26 to 9.36 s | same | a quiet, higher growl |
| `mino_notice1.mp3` | 17.57 to 18.84 s | The moment a Minotaur notices him, heard to 16 tiles, louder up close | a growl that builds to a sharp peak |
| `mino_notice2.mp3` | 6.35 to 7.55 s | same | a growl with a hard bark at the start |
| `mino_roar1.mp3` | 19.75 to 21.90 s | 0.8 s after the notice growl while it still has him, and as a Bruiser starts a wall charge. Across the whole map, from no direction | the big roar with the long tail |
| `mino_roar2.mp3` | 26.19 to 27.95 s | same | the loudest roar |

Not used (spare cuts in the source): 0.10 to 2.36 s (a low growl), 10.34 to 11.86 s (a rough, raspy growl), 23.03 to 24.47 s (a third roar).

### SPRITES_PIXELLAB

*Sprites from Pixellab*

The game reads Pixellab's **spritesheet export** directly. Any frame count, any
canvas size, 4 or 8 facings. A character with no Pixellab sheet keeps drawing its
old 4×4 sheet (`sprites/player.png`, `sprites/minotaur.png`, ...), so sheets can
move over one at a time.

#### Adding or replacing a character

1. In Pixellab, make the character (8 directions, low top-down) and its
   animations. Name the rows plainly: `Walk`, `Idle`, later `Attack`, `Death`...
2. Export the **spritesheet** (a ZIP with one PNG and one JSON).
3. Put the ZIP in `pixellab/`. Pixellab's own file name is fine.
4. Run `node scripts/import-pixellab.js` and commit what it changed.

The importer writes `sprites/px/<id>.png` and `sprites/px/sheets.js` (generated,
never edit by hand). Delete a ZIP and re-run to go back to the old sheet.

#### File name → game id

`<Character>-<State>-spritesheet.zip` becomes `<character>_<state>`; a state
called Base, Idle, Default or Unarmed is the character itself.

| The game draws | From a ZIP named like |
| --- | --- |
| `player` (nothing equipped, and any weapon with no sheet yet) | `Player-Base-spritesheet.zip`, `Player-player_base-spritesheet.zip` (a state named `player_x` under a character named Player is read as `player_x`) |
| `player_dig` (the pickaxe swing) and `player_interact` (the crouch) | `Player-player_pickaxe-...`, `Player-Dig-...`, `Player-player_interact-...` |
| `player_club` `player_knife` `player_torch` `player_bow` `player_xbow` `player_stunbow` `player_stunxbow` `player_mine` `player_noisemaker` `player_dynamite` | `Player-Club-spritesheet.zip`, `Player-Crossbow-...`, `Player-Stun_Bow-...` |
| `player_mine_set` `player_noisemaker_set` `player_dynamite_set` | `Player-Mine-Set-...`, `Player-Noisemaker-Place-...`, `Player-Dynamite-Light-...` (set, place, plant, lay, light, ignite, arm and deploy all mean the same). The player setting that device down: played once, whatever its one animation is called, at the moment he places it. Walking off cuts it short. No walk row needed. |
| `minotaur` (the Classic) | `Minotaur-Base-...`, `Classic-Base-...` |
| `bruiser` `scout` `blind` `tactician` | `Bruiser-Base-...`, `Blind_One-Base-...` |

Once `player` is imported, every weapon uses the Pixellab look: the weapon's own
sheet if it exists, otherwise the unarmed sheet with the weapon icon beside it.

#### What the game plays

- **`walk`** while moving, **`idle`** while standing. No idle row: the standing
  pose with a slow one-pixel breath. No walk row: it slides in the standing pose
  (the importer warns).
- **Facing**: the nearest facing the sheet has. An 8-facing sheet shows all 8; a
  4-facing sheet shows the up/down row on diagonals. An animation exported in
  only some facings uses the nearest one it has.
- **Speed**: one full loop takes 0.7 s (walk), 1.6 s (idle) or 0.8 s (anything
  else), however many frames the row has. Override per sheet in the config.
- **Size**: the importer measures the standing figure. The player is drawn 1.1
  tiles tall and a Minotaur 2.7 tiles (× its variant size: Bruiser 1.15, Scout
  0.85), whatever canvas size was used in Pixellab. Soles sit where the old
  sheets' did.
- **One size per character**: a sheet whose id extends another sheet's id
  (`player_torch`, `player_mine_set` extend `player`) takes its figure height
  and foot line from that base sheet, so a torch flame over the head or
  dynamite under the feet does not shrink or lift the figure. Both must be on
  the same Pixellab canvas size.
- **Player actions** (all cosmetic: nothing is locked, a missing sheet or row
  changes nothing):
  - `attack` on the held weapon's sheet: once, at double speed, when he shoots
    or lands a melee hit, facing the shot or the enemy. A melee miss plays
    nothing. Walking does not cut it short.
  - `pickup` on the `player` sheet: once when he picks up a weapon, gold, the
    pickaxe or the key.
  - `death` on the `player` sheet: once, at half speed (about 1.6 s), when he
    dies. He stays down on the last frame. The world is frozen while it plays
    and the death screen waits for it to end.
  - `player_<mine|noisemaker|dynamite>_set`: once when he places the device.
    A step cuts it short.
  - `player_dig`: loops while he digs, facing the wall.
  - `player_interact`: loops while he defuses or camouflages a mine.
  - Code: `pxAct`, `pxAttack`, `pxPickup`, `pxSet`, `pxPlayerHold`,
    `pxPlayerPose` in `labyrinth.html`.
- **Minotaur actions** (cosmetic, same rules as the player's):
  - `attack` on the variant's sheet: once when he catches, strikes or shoots
    the player, facing him. If that kills the player the swing still finishes.
  - `death`: once when the Slayer kills him; the body stays on the last frame.
  - `teleport` on `blind`: the Blind One's phase through a wall. The row plays
    forward as his 5 s attunement ends and backward where he lands.
  - `bruiser_charge` (`Bruiser-Charging-...`): its one row loops while the
    Bruiser is charging through walls.
  - `tactician_bomb` (`Tactician-Bomb-...`): once when the Tactician sets a mine.
  - All Minotaurs on the same canvas size share one pixel scale (the Classic's
    figure is `PX_MINO_H` tiles), then the variant's size multiplier applies.
  - Code: `pxEnemyAct`, `pxEnemyAttack`, `pxEnemyPose`, `pxEnemyFigH`.
- **Pace**: the walk clock runs with ground speed (`pxWalkRate`: 660 ms per
  tile is the sheet's own pace, limits 0.6 and 2.3), so feet speed up tier by
  tier. The player's speeds up with a speed boost.
- **Pauses** (`pxEnemyPause`, `pxPauseMs`): a Minotaur stands still for the
  Tactician's bomb, the Blind One unfolding from the orb and the Bruiser's
  wind-up before a charge. 500 ms at Tier I down to 250 ms at Tier V; the row
  is fitted to the pause. He takes no new step but can still catch on touch.
- **Punch**: a `punch` row on a Minotaur's sheet plays when he catches the
  player by touch; `attack` stays for his weapon. No `punch` row: `attack`.
- **Reference column**: Pixellab's animation tool exports N+1 columns (9, 13,
  17...) with the standing pose first. The importer drops that column when the
  pixels confirm it. Even-length rows play whole.

#### `pixellab/config.json` (all optional)

```json
{
  "files":  { "Some Odd Name-v2": "scout" },
  "rename": { "bruiser": { "lower the horns": "windup" } },
  "fps":    { "scout": { "walk": 14 } },
  "scale":  { "bruiser": 1.1 },
  "foot":   { "blind": 70 },
  "keepRef": ["tactician"]
}
```

- `files`: a ZIP's name (without .zip) → game id, when the name does not say it.
- `rename`: Pixellab names a text-prompt animation by its whole prompt. Map the
  start of the prompt to a short name. Prompts containing "walk", "idle",
  "breath" or "run" are recognised without this.
- `fps`, `scale`, `foot` (the cell row the soles stand on): tuning per sheet.
- `keepRef`: sheets whose reference column should be played as a frame.

#### The code

- `scripts/import-pixellab.js`: the importer (no dependencies).
- `labyrinth.html`, section **PIXELLAB SHEETS (PX)**: `PX.rect` picks the cell,
  `PX.draw` draws it soles-down. `pxPlayerId()` / `pxEnemyId(E)` choose the
  sheet. `drawPlayer`, `drawPlayerOnFog` and `drawMinotaur` try PX first.
- **8-way facing**: `P.dir8` (from the input vector, `updatePlayerDir8`) and
  `E.dir8` (from each step, `faceEnemy`; a square corner passes through the
  diagonal for 90 ms). `P.dir` / `E.dir` stay 4-way: gameplay and saves read them.
- **Other animations** (not triggered by anything yet): `pxPlay(a, 'attack')`
  plays a row once over walk/idle, `{hold:true}` stays on its last frame,
  `{loop:true}` loops until `pxStop(a)`. `a` is `anim.player` or `E.anim`. A
  sheet with no row of that name ignores it.
- Tests: `tests/pixellab.test.js` builds real exports in memory and runs the
  importer, the loader and the facing code.

#### Not done yet

- No hurt row for the player and no stunned row for the Minotaurs (a stunned
  Minotaur idles under the yellow flash). The Tactician's dynamite and a
  Minotaur defusing a mine have no animation.
- Minotaurs path along tile edges, so diagonal facings show on corners, on the
  Bruiser's charge and in Hunter Mode, not on straight runs.

#### Trap art
Trap pieces (the sword, the spiked hinge door, the vent, the boulder, flagstones, plates and statues) are not characters. Their zips go in `pixellab/traps/`, and `python3 scripts/import_trap_art.py` copies each 8 view strip to `sprites/traps/` (no WebP step). See chapter `TRAP_ROOMS_DESIGN` sections 19 and 24.

#### Item icons (hotbar, backpack, stash, merchant, floor items)

`sprites/icons/<type>.png`, 40x40, one per weapon or device: knife, club, torch, bow,
xbow, stunbow, stunxbow, slayer, mine, noisemaker, dynamite. `ITEM_ICON_FILES` points at
them; `iconHTML()` gives an `<img>` (pixelated) and falls back to the emoji if a file is
missing; `drawItems()` draws floor items with smoothing off.

They are made by `python3 scripts/make_item_icons.py` (Pillow, numpy, scipy), not by hand:

- Club, torch, bow, stun bow, xbow, stun xbow: each weapon sheet is on the same canvas as
  the unarmed `player` sheet, so the weapon is what differs from the unarmed frame (hand
  pixels filtered out). The facing used for each is in `PICK`.
- Dynamite: cropped from the `player_dynamite_set` sheet, where it lies on the ground.
- Noisemaker: the clapping cymbal monkey, cut from the `player_noisemaker` sheet facing front.
- Knife, mine and the bowstring are drawn in the script (too small or hidden in the sheets). The Slayer has no player sheet: it is the stun xbow turned crimson.
- To replace one with proper art, drop a 40x40 PNG at the same path and remove that entry
  from the script's `ORDER` so it does not overwrite it.

#### Minotaur heads

`sprites/icons/head_minotaur.png` (the classic), `head_bruiser`, `head_scout`, `head_blind`,
`head_tactician`: 32x32, the head of each kind, cut from its own front-facing idle frame by
`python3 scripts/make_head_icons.py` (run it again after an import, then `scripts/make_webp.py`
is not needed for these). `headHTML(kind,px)` gives the `<img>` (pixelated, emoji in `alt`);
`HEADS[kind]` holds the loaded image for canvas drawing. They stand in for the old emoji in
the top bar roster, the Hunter class cards and the replay.

#### Player feet (18 Dec 2026)

The adventurer's picture is `PX_PLAYER_H` (1.1) tiles tall, drawn with its soles `PX_PLAYER_FOOT` tiles below the
middle of his square. It was 0.55 (the bottom edge of the square, figure centred on the square), but his hitbox is
centred on the square (half width 0.38 tile), so at a north wall his feet stood almost a full tile from the wall: it
looked like a gap. It is now **0.10**: his feet rest near the middle of his square, his head lifts over the tile behind
(drawn after the walls). `PX_PLAYER_BODY_DY` (feet minus half the height) is where his body's middle is, and the speed
glow, the weapon emoji overlay and the stamina bar (under his feet) follow it. The hitbox did not change. The Minotaur
is not moved (its soles are on the cross of its four squares). One number to nudge: `PX_PLAYER_FOOT`. Test
`tests/player_feet.test.js`; the versus test now asserts the feet near the middle.

#### After an import: WebP
Run `python3 scripts/make_webp.py` after `import-pixellab.js`. It writes a lossless `.webp` beside each sheet (a third of the size); the game loads that first and the sheets are fetched lazily (chapter `LAZY_LOADING`). A test fails if a WebP is older than its PNG.

### OPENING_VIDEO

*Opening video*

Built. The 90 second Hornfall cinematic plays before the profile screen and can be skipped at any time.

#### When it plays
- After the first tap, click or key on the splash, before the profile screen and the title menu.
- Setting **OPENING VIDEO** (SETTINGS, GAME tab, kept on this machine): ALWAYS (the default), FIRST TIME ONLY, or OFF. The cycle button is `setIntro`; the value is `SETTINGS.intro`, and `SETTINGS.introSeen` remembers it has played once.
- Once per visit: after it plays (or is skipped) it does not play again until the page or app is reopened.
- Ironman, the Daily and every other mode are untouched: the video is part of starting the game, not of a run.

#### How it is skipped
- A tap anywhere (phone), a click, any key except a modifier, an F key or Alt with Enter (so F11 and fullscreen still work), any controller button, or the SKIP box at the bottom right. The words say TAP TO SKIP on a touch device, SKIP, CLICK OR ANY KEY elsewhere.
- Nothing skips it for the first 0.6 s, so the tap that began it cannot also end it.
- If the file is missing, cannot play, errors, or has not started within 15 s (no network), the game carries on to the profile screen by itself. A video that is playing is never cut off.
- It pauses when the page is hidden and resumes when it is shown again.
- **No play button flash (20 Dec 2026).** The video element is hidden (`visibility:hidden`) until the `playing` event, and carries a clear one pixel `poster`. Without both, the Android app's WebView drew its own big white and black round play button for a fraction of a second before the first frame. The black overlay and the LOADING word show meanwhile. Test in `tests/opening_video.test.js`; not yet seen on a phone.

#### Sound
- The video carries its own sound at the MASTER volume. The menu music does not start until the video ends or is skipped, then starts as it always did.

#### The file
- `video/hornfall_intro.mp4`: 1280 by 720, H.264 and AAC, 24 fps, 15.7 MB, header first (`faststart`) so it starts before it has all arrived. The original export was 64 MB and is not in the repo. Re-encode with: `ffmpeg -i ORIGINAL.mp4 -c:v libx264 -preset medium -crf 27 -maxrate 2200k -bufsize 4400k -profile:v high -pix_fmt yuv420p -c:a aac -b:a 96k -ac 2 -movflags +faststart video/hornfall_intro.mp4`.
- **The studio's sting (29 Dec 2026):** `video/wraithbound_sting.mp4`, WRAITHBOUND STUDIOS, 7 seconds: a Minotaur breaks a wall and strikes the screen, which cracks around the name. 720 by 720 (square, so it has black above and below on a phone held upright and at the sides on a wide screen), H.264 Main and AAC, 0.9 MB, header first. Alex's export was 960 by 960 and 8.6 MB and is not in the repo.
- **It plays first, then the opening video**, one after the other in the same box (`INTRO_CLIPS`, `playIntro`). The first tap on the splash still comes before both, because a page may not play sound until it has been touched. One tap, key or controller press skips the clip that is playing and the next begins; a press within 600 ms of a clip starting is ignored, so one press cannot take both. **The one setting covers both** (OPENING VIDEO: ALWAYS, FIRST TIME ONLY, OFF). Each file is asked for only when its turn comes. A clip that errors, is refused or does not start (6 s for the sting, 15 s for the film) is passed over: no sting means the film, no film means the profile screen.
- The page names no source for it and does not preload it (`preload="none"`, `src` set only when it plays), so the splash and menu load exactly as before. `scripts/build-www.js` copies `video/` into both app bundles (PC and phone); the phone package grows by the file's size.
- Each new version of the file stays in git history, so replace it sparingly.

#### Checked
- Real PC app on a virtual screen: it plays at 1280 wide, the menu music stays quiet, Space skips, the profile form follows. Not checked by a person: a phone, a controller, Windows, the sound mix.

#### Not done
- Subtitles and a chapter or "watch again" entry in INFO. Say if wanted.

### CREDITS_ATTRIBUTIONS

*HORNFALL: Credits and attributions*

The one list of every third party asset (sound, music, image, font, code) that needs credit. When one goes into the game, add its row here the same day, add it to `CREDITS` in `labyrinth.html` (it shows on the CREDITS screen: main menu, and SETTINGS, INFO), and name the same source in the SOUNDS chapter for a sound. A NonCommercial licence needs Alex's word first: Hornfall is meant for a store.

#### On the CREDITS screen

| Title | Author | Source | Licence | What it became | Changed? |
|---|---|---|---|---|---|
| Monster Growls and Grunt | LaurenPonder | https://freesound.org/s/638897/ | Attribution 4.0 (CC BY 4.0, https://creativecommons.org/licenses/by/4.0/) | The ten Minotaur voice files: `mino_snort1..3`, `mino_growl1..3`, `mino_notice1..2`, `mino_roar1..2` | Yes: cut into ten short sounds, faded in and out, levelled to one loudness, saved as mono mp3. `scripts/cut_minotaur_voices.py` lists each cut by time. |
| Cinzel and Cinzel Decorative | Natanael Gama | https://fonts.google.com/specimen/Cinzel | SIL Open Font License 1.1 (https://openfontlicense.org/) | All the lettering in the game, bundled in `fonts/` (Latin subsets, as packaged by Fontsource), unchanged | No |
| Footstep concrete walking running scuff clean concrete dry hard 001 | freesound_community (Pixabay) | https://pixabay.com/users/freesound_community-46691455/ | Pixabay Content License (https://pixabay.com/service/license-summary/) | The adventurer's footsteps: `step_player1` to `step_player4` | Yes: four single steps cut out of a 2.5 minute recording of walking, running and scuffing on concrete, faded, made the same loudness. `scripts/cut_player_steps.py` lists each cut by time. |
| Giant Walking | u_83ynl5kta9 (Pixabay) | https://pixabay.com/sound-effects/film-special-effects-giant-walking-149155/ | Pixabay Content License (https://pixabay.com/service/license-summary/) | The Minotaur's footsteps: `step_mino1` to `step_mino4` | Yes: four single steps cut out of the 16 s recording (0.62 s each), mono, faded, 7 dB quieter |
| Cartoon bomb explosion storyboard, clouds boom set (Explosion Vectors) | Vecteezy | https://www.vecteezy.com/free-vector/explosion | Vecteezy Free License, credit "Vecteezy.com" with a link (https://www.vecteezy.com/licensing-agreement) | The explosion: `sprites/fx/explosion.png` | Yes: cut into six frames, centred, background made clear (`scripts/make_explosion_sheet.py`) |
| Crossbow Firing | freesound_community (Pixabay), artist GameWithBepis (Freesound) | https://pixabay.com/sound-effects/film-special-effects-crossbow-firing-95020/ | Pixabay Content License (https://pixabay.com/service/license-summary/) | `crossbow_fire`: A crossbow shot, the Scout's included. | No |
| Bow Sound | u_2c8g87fmmx (Pixabay) | https://pixabay.com/sound-effects/film-special-effects-bow-sound-596323/ | Pixabay Content License (https://pixabay.com/service/license-summary/) | `bow_fire`: A bow shot. | The first of its two shots, cut out and faded. |
| Sword Slash and Swing | daviddumaisaudio (Pixabay) | https://pixabay.com/sound-effects/film-special-effects-sword-slash-and-swing-185432/ | Pixabay Content License (https://pixabay.com/service/license-summary/) | `knife_swing`: The knife. | The silence at its end cut off. |
| Swing Whoosh 5 | floraphonic (Pixabay) | https://pixabay.com/sound-effects/film-special-effects-swing-whoosh-5-198498/ | Pixabay Content License (https://pixabay.com/service/license-summary/) | `melee_swing`: The club, the torch and a Minotaur's swing. | No |
| Male Hurt Sound | freesound_community (Pixabay) | https://pixabay.com/sound-effects/people-male-hurt-sound-95206/ | Pixabay Content License (https://pixabay.com/service/license-summary/) | `hit_player`: The adventurer is hit. | The silence at each end cut off, and made louder. |
| Monster Attack | freesound_community (Pixabay) | https://pixabay.com/sound-effects/horror-monster-attack-100270/ | Pixabay Content License (https://pixabay.com/service/license-summary/) | `hit_minotaur`: A Minotaur is hit. | Made louder. |
| Stunned_02 | freesound_community (Pixabay), artist MATRIXXX_ (Freesound) | https://pixabay.com/sound-effects/film-special-effects-stunned-02-99826/ | Pixabay Content License (https://pixabay.com/service/license-summary/) | `stun_hit`: A stun lands. | No |
| DBD Bear Trap Being Set | rison8 (Pixabay) | https://pixabay.com/sound-effects/film-special-effects-dbd-bear-trap-being-set-135906/ | Pixabay Content License (https://pixabay.com/service/license-summary/) | `mine_place`: Setting a mine, a noisemaker or dynamite down. | No |
| Explosion FX | soundreality (Pixabay) | https://pixabay.com/sound-effects/film-special-effects-explosion-fx-343683/ | Pixabay Content License (https://pixabay.com/service/license-summary/) | `mine_explode`: A mine or dynamite going off. | The silence at each end cut off. |
| Rubble Shifting | freesound_community (Pixabay), artist Briarheart02 (Freesound) | https://pixabay.com/sound-effects/film-special-effects-rubble-shifting-45856/ | Pixabay Content License (https://pixabay.com/service/license-summary/) | `stone_break`: Stone breaking under the pickaxe, and rubble. | The silence at each end cut off. |
| Rubble Crash | freeeverythingxx (Pixabay) | https://pixabay.com/sound-effects/film-special-effects-rubble-crash-275691/ | Pixabay Content License (https://pixabay.com/service/license-summary/) | `wall_smash`: A Bruiser through a wall. | No |
| Item Pickup | freesound_community (Pixabay) | https://pixabay.com/sound-effects/film-special-effects-item-pickup-37089/ | Pixabay Content License (https://pixabay.com/service/license-summary/) | `pickup`: Picking an item up. | No |
| Ominous Drone | freesound_community (Pixabay) | https://pixabay.com/sound-effects/film-special-effects-ominous-drone-69765/ | Pixabay Content License (https://pixabay.com/service/license-summary/) | `minotaur_rumble`: the low drone that grows as a Minotaur nears | Seconds 10 to 21 cut out, the ends blended over 2 seconds into a 9 second loop, made louder |
| Noisemaker | Wraithbound Sounds | Alex's own | none (his own sound) | `noisemaker_ring`: the noisemaker ringing | Silence at each end cut off, made louder |
| Hornfall soundtrack | Artist: Selphwraith, Producer: Wraithbound Sounds | Alex's own | none (his own music) | All six music tracks | n/a |

The sound licence asks for the author's name, a link to the source, a link to the licence and a note of any changes. The CREDITS screen shows all four. It must stay in every build (web, PC app, phone apps).

The fonts: the OFL does not require a credit in the game, but they are another person's work, so they are listed anyway. Bundled in `fonts/` since 20 Dec 2026 (chapter `SHIPPING`, Fonts): an OFL font may be bundled and sold with software if each copy carries the licence and the copyright line, which `fonts/OFL.txt` holds (Copyright 2012 Natanael Gama, Reserved Font Name Cinzel).

#### No credit needed

The sprites and art made with Pixellab are Alex's own work, made with that tool. Before the stores, read Pixellab's terms once to be sure of the commercial use of what it made.

#### Sounds with no known source

None left (19 Dec 2026). Twelve were replaced or traced by Alex (rows above), and the three old stone steps were deleted: only one was still heard, as the steps slider's preview, which now plays `step_player1`.

#### Alex's own work made with AI tools (19 Dec 2026)

- The opening video (`video/hornfall_intro.mp4`): made on OpenArt with the Seedance 2.5 model, Pro licence.
- The studio's sting (`video/wraithbound_sting.mp4`): made by Alex on OpenArt with the Seedance 2.5 model, Pro licence (29 Dec 2026). His own work, so it is not in the game's `CREDITS` list, which is for other people's.
- Every sprite: Pixellab, Pro licence.
- The music: made with AI on Suno, Pro licence; credited to Selphwraith (artist) and Wraithbound Sounds (producer).
- The splash picture (`splash.jpg`): OpenArt with Gemini, the subtitle added with Seedance.

#### Credits screen scrolls by touch (18 Dec 2026)
The page body is `touch-action:none`, so a screen that scrolls must say `touch-action:pan-y` itself and be named in the document `touchmove` guard. The Credits screen did neither, so on a phone it could not be swiped and BACK was out of reach. It now does both, and BACK is `position:sticky` at the bottom. Test `tests/credits_scroll.test.js`. A new scrolling screen needs both lines too.

---

## PART 5: SHIPPING

### SHIPPING

*HORNFALL, Shipping Guide (PC + Android)*

`labyrinth.html` stays the single source of truth. Both apps wrap the exact same
bundle, assembled by `node scripts/build-www.js <target>` (game → `index.html`
+ `sounds/` + `sprites/` + `splash.jpg`). **Always rebuild the bundle before
packaging**, the npm scripts below do it automatically.

---

#### PC (Electron): `desktop/`

| What | Where |
|---|---|
| Portable exe (itch.io upload) | `desktop/dist/Hornfall-portable-1.0.0.exe` |
| One-click installer | `desktop/dist/Hornfall-setup-1.0.0.exe` |

**Rebuild after a game change:**
```
cd desktop
npm run dist        # rebuilds www/ from labyrinth.html, then both artifacts
```
**Quick test without packaging:** `npm start` · automated check: set `LAB_SMOKE=1`
and run `npx electron .` → prints `SMOKE OK` and exits.

Notes:
- **Version bumps:** edit `version` in `desktop/package.json`: it names the artifacts.
- **SmartScreen:** unsigned indie exes trigger "Windows protected your PC" on first
  run (More info → Run anyway). Normal for itch.io. Removing it requires a paid
  code-signing certificate (~$100+/yr), skip until revenue justifies it.
- The window icon comes from `desktop/build/icon.ico` (regenerate with
  `npx electron make-icon.js` if the splash art changes).
- F11 or Alt with Enter toggles fullscreen, and SETTINGS has a switch. The window opens to fit the screen and remembers its size and place (`window-state.json` beside the saves). `desktop/preload.js` is the page's only bridge to the app. See chapter `PC_POLISH`.

---

#### Android (Capacitor): `mobile/`

| What | Where |
|---|---|
| Debug APK (sideload onto your phone) | `mobile/android/app/build/outputs/apk/debug/app-debug.apk` |
| **Signed release APK** (sideload/itch) | `mobile/android/app/build/outputs/apk/release/app-release.apk` |
| **Signed .aab** (what Google Play takes) | `mobile/android/app/build/outputs/bundle/release/app-release.aab` |

**Rebuild after a game change:**
```
cd mobile
npm.cmd run sync                   # rebuild www/ + copy into the native project + scripts/android-play.js (our own Java files)
cd android
$env:JAVA_HOME="E:\TheRoom\tools\jdk\jdk-21.0.13.1+2"
.\gradlew.bat assembleRelease bundleRelease
```
(The portable JDK in `tools/jdk/` is the only toolchain dependency; the Android
SDK at `%LOCALAPPDATA%\Android\Sdk` is yours from Android Studio.)

**Sideload to test:** copy `app-debug.apk` (or the release APK) to your phone and
open it; allow "install unknown apps" when prompted. Or with USB debugging:
`%LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe install -r app-release.apk`.

##### ⚠ Two decisions that become PERMANENT at first Play upload

1. **Application ID**, `com.hornfall.labyrinth` since 19 Dec 2026 (it was `com.theroom.labyrinth`; nothing had been uploaded). Google Play keys your
   app to this forever; change it NOW if you want something else (it appears in
   `mobile/capacitor.config.json` and `mobile/android/app/build.gradle`, `namespace` + `applicationId`, then `npx cap sync android` and rebuild).
2. **Signing keystore**, `mobile/keystore/release.keystore` (made 20 Dec 2026, alias `hornfall`) +
   `keystore.properties`. **Back both up off this machine.** Lose them and you
   can never update the app again. (Play's "app signing by Google" enrolls your
   upload key at first submission and softens this, but back it up anyway.)

##### Making the Android project on a PC that has none (done 20 Dec 2026)

Built and run on a real phone on 20 Dec 2026, from a fresh clone at `E:\TheRoom` (the old project on the Desktop was gone). The `mobile/android` folder, `mobile/keystore`, `tools/jdk` and every `node_modules` are not in the repo, so a fresh clone has none of them. Use `npm.cmd` and `npx.cmd` in PowerShell: plain `npm` is blocked by the default script policy ("running scripts is disabled"), and the `.cmd` form changes no setting.

Needs: Node 22 or higher (Alex had 22.20.0), Git, Android Studio with the "Android 16 (API 36)" platform (Quail 4 had `android-36` already), and a JDK 21 unzipped into `tools/jdk` (Temurin 21.0.13.1 from `https://api.adoptium.net/v3/binary/latest/21/ga/windows/x64/jdk/hotspot/normal/eclipse`). Android Studio's own Java is 25, too new for Gradle 8.14, so the build always sets `JAVA_HOME` to the Temurin 21 folder.

1. `git pull` in the repo folder. Then `cd mobile`, `npm.cmd install`, `npm.cmd run www` (makes `mobile/www`, which `cap add` needs first).
2. `npx.cmd cap add android`, then `npm.cmd run sync`. The new project already has `compileSdkVersion = 36`, `targetSdkVersion = 36`, application ID `com.hornfall.labyrinth`, Gradle 8.14.3, AGP 8.13.0.
3. **Signing key (once):** `$env:JAVA_HOME` set to the JDK, `mkdir keystore` in `mobile`, then `keytool -genkeypair -v -keystore keystore\release.keystore -alias hornfall -keyalg RSA -keysize 2048 -validity 10000` (name `Natural 20`, country `US`, same password for key and store). Make `mobile/keystore/keystore.properties` in Notepad (Save as type All files) with the lines `storePassword=...`, `keyPassword=...`, `keyAlias=hornfall`. A backslash in a password is typed twice there. The password is never put in chat or in the repo.
4. **Put the signing lines in:** copy `mobile/app-build.gradle.signed` over `mobile/android/app/build.gradle`. It is the Capacitor 8 template plus a `signingConfigs.release` block that reads `keystore.properties`, and `versionName "1.0.0"` (`versionCode 1`; raise it by one for every Play upload). If Capacitor is ever upgraded and its template changes, diff the two files before copying.
5. **Tell Gradle where the SDK is:** from `mobile`, `Set-Content -Encoding ASCII android\local.properties "sdk.dir=C:/Users/Alex/AppData/Local/Android/Sdk"`. Check `%LOCALAPPDATA%\Android\Sdk\platforms` holds `android-36`.
6. **Build:** `cd android`, set `$env:JAVA_HOME`, then `.\gradlew.bat assembleDebug` (first run downloads Gradle and the libraries, 55 seconds here) and `.\gradlew.bat assembleRelease bundleRelease`. Result: `app-release.apk` (59.8 MB) and `app-release.aab` (59.1 MB), both signed. If a build fails, read the first `What went wrong`, not the last lines.
7. **Icons:** `cd desktop`, `npm.cmd install`, `npx.cmd electron make-android-icons.js` (centre square of `splash.jpg`, every density), and `npx.cmd electron make-icon.js` for the PC icon. Then sync and build again. Without this the launcher shows Capacitor's white and blue placeholder.
8. **Phone:** copy `app-release.apk` over, allow installs from that source, choose Install anyway on the Play Protect warning. An APK signed with the same key installs over the old copy and keeps the save (tried: it did). The first run was checked by Alex: splash, opening video, profile screen, play, close and reopen all worked.

9. **Full screen (step 4b, written 20 Dec 2026, not yet run on the PC):** copy `mobile/MainActivity.java.template` over `mobile/android/app/src/main/java/com/hornfall/labyrinth/MainActivity.java`, then build as usual. See "Full screen on the phone" below.

Until step 9 is done the phone app shows the Android status bar and the navigation buttons around the game.

**Since 24 Dec 2026 `npm.cmd run sync` does step 9 by itself** (`scripts/android-play.js` copies `MainActivity` every time), and it puts the Play Games library line back into `app/build.gradle` if step 4 was done again after it. So: step 4 whenever needed, then a sync, then build. Chapter `PLAY_ACHIEVEMENTS_DESIGN`.

##### A joined screen shows and hears the match (20 Dec 2026)
- Groundwork, step R3b: a joined device now shows trap rooms working (doors, plates, pits), hears the sounds near its player, reads what its own actions say, sees other figures walk and swing, and moves its own figure the moment a key is pressed. Still no button reaches online play, and nobody has tried it over the real internet.

#### Two devices in step (20 Dec 2026)
- Groundwork, step R3: one game can host and others join. A joined game builds the same maze from the host's seed, sends only what its player does, and shows what the host tells its seat. It survives a bad line (lost and late messages). Tested with a pretend network and with three real browser pages. No button reaches it yet, and a joined screen does not yet show trap room parts, sounds or other figures' motions.

#### Bug and balance check (20 Dec 2026)
- Fixed: arrows were judged half a square off the Minotaur's body (they hit air to its right and below, and missed its top left). Fixed: a blade's reach was lopsided (too short from above and the left, too long from the right and below).
- Online groundwork made safer: a bot's seat takes no records. Whole matches with people in the seats were fed thousands of random records with no crash.
- Versus measured over 200 bot rounds: points are close (46% to 54%) but half the rounds end with nobody out. Numbers and suggestions are in `MULTIPLAYER_DESIGN`, "Check of 20 Dec 2026". Nothing was tuned.

#### Seats for online play (20 Dec 2026)
- Groundwork, step R2: any of the eight versus seats can be held by a person or a bot, people can take a bot's seat at the merchant stop and a bot takes over at once when one leaves. SIDES can swap or stay (stay is co-op). Each seat is only told what the rules let it see: a Minotaur is never told the exit. Nothing on the title menu's versus has changed, and there is no lobby screen yet.

#### The DEVOURED screen fixed (20 Dec 2026)
- ACHIEVEMENTS and LEADERBOARD on the DEVOURED screen now open. Two causes: their screens lay under the death screen, and on a phone no click reached the buttons. Closing either comes back to DEVOURED.
- At a death every sound of the maze fades out, the Minotaur's rumble included (it used to go on), and the dungeon music plays on instead of the menu music.

#### The command door (20 Dec 2026)
- Groundwork for online play, step R1: everything a person does (move, fire, interact, slots, weapons, the merchant) now goes through one door as a small record. Nothing looks or plays differently. A second person can already steer a Minotaur or shop at the merchant by records alone (tested, no network yet).
- Step R1b: a second person's adventurer can now shoot, strike, lay and hide mines, defuse, dig, open doors and sort his backpack by records too. Only the Seeing Stone waits (step R2).

#### Aim help (20 Dec 2026)
- New setting AIM HELP: OFF / LOW / HIGH (LOW by default on a phone). A plain press of FIRE turns to the nearest target you can see; a dragged shot is pulled a little onto a near miss. For your bow, the Scout's crossbow and a Minotaur's swing.
- The Scout you steer can now aim anywhere: drag from the fire button or tap the playfield.
- Fixed: the Scout's bolt was often blocked by a wall corner beside his own body. Not yet tried on a phone.

#### Opening video: no play button flash (20 Dec 2026)
- The big white and black play button that flashed before the opening video on the phone is hidden: the video stays invisible until it is really playing. Not yet seen on a phone.

#### Full screen on the phone (20 Dec 2026)

The app hides the status bar and the navigation bar (or gesture bar) so the game has the whole screen. `mobile/MainActivity.java.template` is a small `MainActivity` that calls the AndroidX insets controller: `hide(systemBars())` at start and again whenever the window regains focus (after the keyboard, a notification, or another app), with `BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE`, so a swipe from the edge shows the bars for a moment and they hide by themselves. The Back button or gesture still works as before. Like `app-build.gradle.signed`, the file is copied over the generated one after `npx cap add android`, because the `android` folder is not in the repo. No new plugin: Capacitor 8 ships a SystemBars plugin whose `hidden` setting hides the bars once, but does not bring them back after a keyboard or a swipe, so the activity does it.

- **The notch.** Capacitor's own insets handling pads the page by the notch, so the game is never drawn under a camera cut-out. With the bars hidden, a sideways phone may show a thin strip on the notch side. That is the safe choice; drawing under the notch would need the game to read `env(safe-area-inset-*)` everywhere.
- **No setting.** The phone app is always full screen; the old note in `EXPLOSIONS_DESIGN` about a window mode choice (windowed, borderless, fullscreen) is answered: there is none on the phone. The PC app keeps its own fullscreen switch.
- **Not run here.** There is no Android SDK in the working environment: the Java was compiled against stand-ins for its five imports, and the real build and the look on a phone are Alex's to confirm. Test: `tests/android_shell.test.js` (the template's package, behaviour and calls; the signed `build.gradle`'s app id).

##### Fonts (bundled 20 Dec 2026)

`fonts/` holds four woff2 files (Cinzel 400, 700 and 900, Cinzel Decorative 700, Latin subsets from the Fontsource packages, SIL OFL 1.1) and `OFL.txt` with the copyright lines. Four `@font-face` rules at the top of the `<style>` in `labyrinth.html` load them by relative path with `font-display:swap`, so text shows at once in a fallback and takes the real face a moment later. `scripts/build-www.js` copies `fonts/` into both apps, so a change to the folder needs no other step. The game makes no network request now (checked in a browser: no request leaves the machine). Characters outside Latin (the game's emoji and symbols) come from the device's own fonts, as before. Test: `tests/fonts.test.js`.

##### Google Play release steps (yours)

1. Create a Play Console developer account, $25 one-time, play.google.com/console.
2. Create app → upload `app-release.aab` to *Internal testing* first.
3. Store listing needs: short + full description, at least 2 screenshots
   (`tests/shots/` are real captures; take phone screenshots from the sideloaded
   build for portrait shots), a 512×512 icon and 1024×500 feature graphic
   (crop from `splash.jpg`), a privacy-policy URL (the game collects nothing and
   stores saves locally, a one-paragraph page hosted anywhere satisfies it),
   and the content-rating questionnaire (fantasy violence → likely Everyone 10+).
4. **Version bumps:** every upload needs `versionCode` +1 (and a human
   `versionName`) in `mobile/android/app/build.gradle`.

##### Platform notes

- **Saves** live in the WebView's localStorage inside app-private storage, durable across updates and reboots; wiped only by "Clear app data" or
  uninstall. (A backup can be made and restored by hand since 19 Dec 2026: chapter `SAVE_BACKUP`.)
- **Back button** closes the app from gameplay (Capacitor default). Acceptable
  v1; mapping it to the pause menu is a small follow-up.
- **Audio** unlocks on first touch (the game already gates WebAudio on a
  gesture, so this just works).
- Launcher icons were generated from the splash art into every `mipmap-*`
  density (`desktop/make-android-icons.js` regenerates them).

---

#### Deliberately skipped

- **iOS**, requires macOS/Xcode to build; per decision 2026-06-12, not shipping.
- **Save-bridge plugin**, was only needed for iOS's localStorage eviction;
  Android's WebView storage is durable, so the wrapper ships with zero game-code
  changes.

### PC_POLISH

*HORNFALL: PC polish (Steam plan, Step A)*

Status: built 13 Dec 2026 on branch `pc-polish`. Step B (Steam hooks) is design only, see chapter `STEAM_DESIGN`.

#### What it is and why
Hornfall was made for a phone first. A Steam player expects a settings screen with volume, a window that fits the screen, a controller that works, and words that fit a mouse. This build adds those and changes no rule of the game.

#### As built

##### Size on a big screen (15 Dec 2026, Alex: the UI on PC could be bigger)
On a PC the words, bars and menus grow with the window: `pcZoom()` is the window height over 720, in steps of 0.05, from 1 to 2 (1.5 at 1080). `html.pc` sets `zoom:var(--pcz)` on the title, status bar, chips, hotbar, toasts and every menu; `calcTile` leaves that much more room above the map. The cost: the map is a little smaller on a big screen (55 pixel tiles at 1080, it was 59). A touch device is untouched (it has UI SIZE). The versus merchant list no longer shows a sideways scroll bar. Checked in Chromium at 1280x720 and 1920x1080; not yet seen on Alex's PC, and there is no setting to change it.

##### Seen on the big screen, 15 Dec 2026 (branch `sprite-ghost-club`)
- **A faint second outline of the adventurer.** He is drawn twice, under the fog and over it (`drawPlayer`, `drawPlayerOnFog`). `PX.draw` rounds to a whole pixel, and the two calls rounded in different spaces (world, and screen), so the pictures could sit a pixel apart. The fog copy is now drawn in world space too (`drawPlayerOnFogAt` under a translate), so both land on the same pixel. Minotaurs are drawn once and never had it. Not checked during a screen shake, which moves only the picture under the fog.
- **The club facing west** is drawn as the east facing turned about (`PX.MIRROR`, read in `PX.draw`): the west rows of the sheet carry the club over the shoulder, which jumped against the idle. Only west; the two diagonal west facings are still their own rows. No art file changed.
- **QUIT TO TITLE after a run**: the last button on the DEVOURED and ESCAPED screens (`btnEndTitle`, `quitToTitleAfterRun`). The run is already over and counted there, so nothing is lost.

##### Settings screen
- Opened from the title menu (SETTINGS) and from the pause menu, which is Esc on a PC, the ☰ button on a phone and START on a controller. Esc, DONE, or B on a controller closes it. Opened from pause, it returns to pause.
- Four tabs.
  - **SOUND**: MASTER, MUSIC, EFFECTS and YOUR STEPS, each 0 to 100 in steps of 5. All start at 100, so nothing sounds different until a slider is moved. YOUR STEPS changes only what the player hears of his own footsteps; the Minotaur's steps follow EFFECTS, and what the Minotaur hears is never changed.
  - **Walking beat**: his footsteps come once per stride of ground really covered (`walkBeat`, one tile, lengthened by a speed boost so taps are never closer than 140 ms), not once per tile edge crossed. Before, diagonal walks and wobbling over a tile edge tapped in quick bunches. A step sound is a two part heel and toe recording about 0.4 s long, so a step sounds like two close taps by design.
  - **CONTROLS**: a touch list on a touch screen, then keys and controller side by side.
  - **GAME**: UI SIZE (phones), AIM LINE (moved here from the pause menu, same ids), a DIFFICULTY line (the SIGHT switch became the difficulty choice, see chapter `DIFFICULTY`), COLOURS (the colourblind modes, chapter `COLOURBLIND_DESIGN`), FULLSCREEN (shown on the PC app and in a phone browser that has the fullscreen call, hidden in the phone app and on an iPhone browser, see chapter `EXPLOSIONS_DESIGN`), TUTORIALS: ON or OFF, and START THE TUTORIALS OVER (chapter `TUTORIAL`, "The switch").
  - **INFO**: the name, the version (`GAME_VERSION`, kept equal to `desktop/package.json` by a test), where saves are kept, HOW TO PLAY, and DIAGNOSTICS (moved from the pause menu).
- Kept per machine in `labyrinth_settings`, not per profile.
- The pause menu is now CONTINUE, HOW TO PLAY, SETTINGS, QUIT TO TITLE.

##### Sound buses
`masterGain` is the only node wired to the speakers. `sfxGain` and `musicGain` feed it. Every effect, the Minotaur's proximity sound and the stand-in sounds go to `sfxOut()`. Music keeps its base level of 0.35 (`MUSIC_BASE_GAIN`), multiplied by the MUSIC slider.

##### Controller
A standard-layout pad is read once a frame (`gpFrame`, `gpStep`). It calls the same functions the keys and the touch buttons call.

| Button | In a run | In a menu |
|---|---|---|
| Left stick or d-pad | Walk | Move the gold ring |
| A | Interact, held like E | Press the ringed button |
| B | Cancel a hold | Back, close or cancel |
| X or right trigger | Use the weapon | |
| Right stick | Aim a ranged weapon | Scroll |
| LB and RB | Previous and next filled hotbar slot | |
| Y | Open the pack | |
| START | Pause | Resume, from the pause menu |

- The ring finds its buttons by looking at the page (`gpTargets`): every button and input, plus anything that sets a pointer cursor, that is on screen and has nothing in front of it. No screen had to be listed by hand, so a new screen works without extra code as long as its buttons are real buttons or set `cursor:pointer`.
- B looks for the BACK, CLOSE, DONE or CANCEL button of the screen on top, even when it is scrolled out of sight (`gpBackBtn`).
- On a slider, left and right change the value.
- While a controller is in use the HOLD prompts read HOLD Ⓐ and HOLD Ⓧ. Moving the mouse or pressing a key puts the key names back and hides the ring.
- Hunter Mode reads the stick too.

##### Window (PC app)
- Opens 1280 by 800 at most, sized to the screen, then maximised. It used to open 1000 by 1080, which is taller than a 1080p screen can show.
- Size, place, maximised and fullscreen are kept in `window-state.json` beside the saves and restored next launch, if that place is still on a connected screen.
- F11 and Alt with Enter toggle fullscreen.
- `desktop/preload.js` gives the page one object, `window.hornfallDesktop` (fullscreen and quit). The page is still sandboxed with no Node access.
- QUIT GAME on the title menu, last in the list (`quitGame`): the PC app closes; in a browser, where a page cannot close itself, it tries and then shows THANKS FOR PLAYING with BACK TO THE GAME. **Not in the phone apps** (`inPhoneApp`, Capacitor native): a phone app is left with the home gesture, Apple's guidelines say an app must not quit itself, and Capacitor's exit does nothing on iOS. The pause menu's QUIT TO TITLE is separate.

##### Wide screens
The board stays square. On a screen with a mouse that is 4 to 3 or wider, the splash art, blurred and dimmed, fills the sides. The sides are free for something else later.

##### Words
Where the phone says TAP, a PC says CLICK (contracts, stash, pack, level up, the tutorial skip). Any key leaves the splash screen.

#### Rules to remember
- Anything that plays a sound connects to `sfxOut()` or to a music slot, never to `audioCtx.destination`. A test checks that only `masterGain` does.
- A new menu button must be a `<button>` or set `cursor:pointer`, or a controller cannot reach it.
- A new way out of a screen should be a button labelled BACK, CLOSE, DONE or CANCEL so B finds it.
- Anything new that asks "is he moving" must count `GP.moving` beside `JOY.active` and the keys.
- A new HOLD prompt reads `holdKey` or `holdFire` when it is shown, not once at load.
- The game must run with no `window.hornfallDesktop`: the web page, the phone app and the tests have none.
- `SETTINGS_KEY` is per machine. Do not move volume into the profile.

#### Decisions
- Square view kept on wide screens (Alex, 13 Dec 2026).
- Windows only for 1.0 (Alex, 13 Dec 2026).
- Sight, aim line, UI size and diagnostics moved from the pause menu into SETTINGS (Alex asked for one settings menu, 13 Dec 2026).
- No key rebinding in 1.0.

#### Not built or open
- **The splash art has "tap to begin" painted into it.** Code cannot change that. A PC needs the art without those words, or with "press any key".
- Maximise could not be checked here (the test screen has no window manager). Fullscreen, the saved window state, the bridge and QUIT were checked in the real app on Linux, not on Windows.
- No real controller was used. The checks fed a made-up standard pad to Chromium. An Xbox pad should match; other pads may map differently. Steam Input can remap them once the game is on Steam.
- Steam Deck: it has a touch screen, so the phone's touch buttons may show beside the controller. Not checked.
- No rumble.
- Text entry (a profile name) needs a keyboard. On Steam Deck the Steam key and X opens one.
- The profile list has per-profile buttons that were not each tried with a controller.

### ACHIEVEMENTS_REWORK_DESIGN

*Achievements that mean more: ladders and sets in place of one-off pickups (design 24 Dec 2026; slices A1 to A3 built the same day)*

#### What it is and why
Alex, 24 Dec 2026: "Can we make the achievements more difficult to get to? Or mean more? Some are simple like equip this or that weapon." Today there are 62 (`ACH_DEFS`). Nineteen of them are given for doing a thing once that every player does in the first hour: seven for picking up each weapon, twelve for clearing each kind of trap room. Two upgrades (Gold Magnet, Endurance) have none, and nothing counts the Slayer, the powerups, gold, Hunter Mode, versus or the Daily.

This is done **before** the list goes to Google Play (chapter `PLAY_ACHIEVEMENTS_DESIGN`), because a published achievement cannot be deleted.

#### The three shapes
- **A ladder.** One thing counted for ever, with tiers: stun 1, 10, 50, 250, 1000. Each tier is its own achievement (its own row on Play and Steam). In the game's screen a ladder is one row that shows the tier reached and the bar to the next.
- **A set.** One of each: every weapon picked up, every kind of Minotaur stunned. The row opens to a checklist of what is still missing.
- **A feat.** One hard thing done once: every weapon carried in a single run, a Minotaur killed with the Slayer.

#### The list (about 130; today 62)

| Family | Achievements | Numbers | New counting needed |
| --- | --- | --- | --- |
| Escapes | ladder of 6 (as now) | 5, 10, 20, 30, 50, 100 runs | no |
| The Deep | ladder of 7 (as now) | 25 to 250 on one climb | no |
| Survival | ladder of 3 (as now) | 60, 180, 300 s moving in one run | no |
| Armed | ladder of 4 | pick up 1, 25, 100, 500 weapons | no (the sum of today's counters) |
| Collector | set (as now) | pick up one of each of the 7 kinds | no |
| Arsenal | feat (as now) | carry all 7 in a single run | no |
| Master of arms | set | land a stun with each of the 5 hand and bow weapons, set a mine, set a noisemaker | yes: uses by kind |
| Weapon mastery | 5, one a weapon | 25 stuns with the knife; the club; the torch; the bow; the crossbow | yes: uses by kind |
| Sapper | ladder of 3 | set 10, 50, 200 mines | yes |
| Piper | ladder of 3 | set 10, 50, 200 noisemakers | yes |
| Stuns | ladder of 5 | stun any Minotaur 1, 10, 50, 250, 1000 times | no (the sum of today's counters) |
| Stuns by kind | 5 ladders of 3 (as now, harder) | 5, 25, 100 of each kind (today 5, 15, 30 and 3, 10, 20) | no |
| Bestiary | set | stun one of each of the 5 kinds | no |
| Slayer | ladder of 3 | kill 1, 5, 25 Minotaurs with the Slayer | yes |
| Extinction | set | kill one of each kind with the Slayer | yes |
| Trap rooms | ladder of 4 | clear 1, 10, 50, 200 | no |
| Grave robber | set (as now) | clear one of each of the 12 kinds | no |
| Vaults | ladder of 3 | reach 1, 5, 25 vaults through the guard chamber | no |
| Shadow | ladder of 3 | 1, 10, 60 minutes under Shadow in all | yes |
| Haste | ladder of 3 | 1, 10, 60 minutes under Haste in all | yes |
| Ward | ladder of 3 | 5, 25, 100 blows taken on a Ward | yes |
| Blink | ladder of 3 | 5, 25, 100 Blinks | yes |
| Aegis | ladder of 2 | find 1, 10 | yes |
| Every blessing | feat | all four powerups in a single run | yes |
| Upgrades | 1 first, 1 set, 9 maxed, 1 all | buy one; one stack of each of the 9; max each; max all (ASCENDED) | no (two new rows: Gold Magnet, Endurance) |
| Gold | ladder of 3 | pick up 1,000, 10,000, 100,000 in all | yes |
| Hunter Mode | 3 + 3 + 1 | catch 1, 10, 50 prey; reach depth 3, 5, 10; catch with each of the 5 kinds | yes |
| Versus | 3 + 2 + 2 + 2 | win 1, 10, 50; MVP 1, 10; free 10, 50 teammates; capture 10, 100 | no (the versus record) |
| Daily | ladder of 3 | clear the Daily Gauntlet 1, 7, 30 times | yes |
| Unscathed (skill) | ladder of 3 | escape 1, 10, 50 times without being struck once | yes: blows taken in a run |
| Unseen (skill) | ladder of 3 | escape 1, 5, 25 times with no Minotaur ever giving chase to you | yes: whether one hunted you |
| Pacifist (skill) | ladder of 3 | escape 1, 10, 25 times without stunning a Minotaur | no (the run already knows) |
| Flawless rooms (skill) | ladder of 3 | clear 1, 10, 25 trap rooms without one mistake | no (the run already knows) |
| Contracts | ladder of 3 and a set | fulfil 5, 25, 100 contracts; fulfil each of the 7 kinds once | yes: a count of what the win screen already works out |

#### What happens to the nineteen easy ones
- The seven "pick up a Knife" and the twelve "clear a Pitfall room" achievements are **retired**: no longer on the list, never sent to a store. Their ids are never used again and their counters stay, because Collector, Armed, Grave robber and the trap ladder are counted from them.
- Their names are not lost: they become the lines of the checklists (ARROW DODGER beside the Arrow Wall in Grave robber's list).
- A save that had them unlocked loses nothing else. The game is not out, so only test saves are touched.

#### A save from before
Every ladder that says "no" above is counted from numbers the game already keeps, so a tester's save gets its tiers at the first start after the build, quietly (one line, not forty popups). The stun ladders by kind keep their ids (`stun_classic_5` now needs 5, `stun_classic_15` 25, `stun_classic_30` 100: the number in an id is only a name; ids never change). One already unlocked stays unlocked.
Counting that is new (uses by kind, powerups, the Slayer, gold, Hunter Mode, the Daily) starts at nothing: the game never kept it.

#### What counts
- **A use** is a stun landed with that weapon, or a mine or noisemaker set. A swing at the air is not one.
- Only the person's own doing, as now: nothing a bot does, nothing in practice.
- Versus and Hunter Mode count for their own families only. A stun as an adventurer in versus counts for the stun ladders (it is the same deed); a capture as a Minotaur counts for versus only.
- Time under a powerup is counted while a run is being played, not while paused.

#### In the game's screen
- A ladder is one row: name, tier (I to V), a bar to the next number. Tapping it lists the tiers.
- A set is one row with n of m, opening to its checklist.
- The popup says the tier: STUNS III.

#### For the stores
- Play: a ladder tier is an incremental achievement with its own steps; a set is incremental with one step for each member; a feat is standard. Gold is sent in hundreds (Play allows at most 10,000 steps).
- Points (1,000 in all on Play): 5 for a first tier, rising to 25 or 40 at the top of a long ladder.
- Whether Play has a limit on how many achievements a game may have was not found; to be checked in the console before the list is made. If there is one, the last tiers of the longest ladders go first.

#### Decisions (Alex, 24 Dec 2026)
1. The nineteen easy ones are retired as above: yes.
2. The stun ladders by kind go to 5, 25, 100: yes.
3. The families and numbers: "good so far". They stay first guesses until the list is published.
4. Feats of skill: yes, "that could be interesting and difficult". They are the five skill rows in the list.

#### The feats of skill, exactly
- **Unscathed:** the escape counts when the adventurer lost no hit point and no Ward in the whole run: not to a Minotaur, a trap, a mine or a bomb. A blow a Ward took still breaks it.
- **Unseen:** the escape counts when no Minotaur went into its hunt after you at any time in the run: not by sight, not by sound (the Blind One), not by a noisemaker of yours. A Minotaur that walks past without turning does not break it. The game has no such flag today; it is set where a Minotaur takes the person as its quarry, and tested on each kind.
- **Pacifist** and **Flawless rooms** read what the contracts PACIFIST and UNTOUCHED already read (`_runWarden.stuns`, `_runTrapClean`), whether or not the contract was taken.
- **Contracts** counts a contract that paid on the win screen.
- All of them count in a run of one's own only (not versus, not Hunter Mode, not practice, not the Daily), on any tier. If Tier I makes Unseen too cheap in play, it is moved to Tier II and up before the list is published.
- A run that was continued from a save counts as one run: the flags are saved with it.

#### Slices
- **A1 (Sonnet):** the shapes, the ladders and sets counted from what is already kept, the retired nineteen, the screen. No new counting.
- **A2 (Fable):** the new counting in the run (uses by kind, mines and noisemakers set, powerups, the Slayer, gold, contracts) and the two skill flags (blows taken, hunted), saved with a run in progress.
- **A3 (Sonnet):** Hunter Mode, versus and the Daily.
- Then `PLAY_ACHIEVEMENTS_DESIGN` slice P1 makes the list for Google from the finished `ACH_DEFS`.

#### Tests
Every id unique and none of the retired ids used; each ladder's tiers rise; a save from before gets its tiers once and one line; each new counter moves on its deed and not on a bot's; sets list what is missing; the Play list matches.

#### Rules to remember
- An id is never renamed and a retired id is never used again.
- A new achievement is added to its family here before it is added to a store.

#### As built: slice A1 (24 Dec 2026)
- `ACH_FAMS` (20 rows, each with a shape: ladder, set, feat, group) and `ACH_DEFS` (62 entries, one for each achievement). The 19 easy ones are in `ACH_RETIRED` with their old names, which show in Grave robber's checklist.
- `achValue(type)` works out the sums and sets (`armed`, `stunAll`, `bestiary`, `perkAny`, `perkSet`, the weapon and trap sets) from the counters already kept. `achSweep` marks what is met; `checkAchievements` shows a banner for each.
- `achCatchUp` runs at the end of the page's load: a save from before gets what it has earned with one banner.
- A ladder tier with no name of its own is called by its family and number (STUNS III). The banner of a ladder says the tier, with the tier's own name under it where it has one.
- Screen: one row for each family, tap to open its tiers or checklist (`achToggle`, `achRow`).
- Fixed with it: a count below the next tier was only written to storage when something unlocked, so it could be lost when the app closed. Every count is now saved as it is made.
- Test: `tests/achievements.test.js`. Checked in a real browser at phone size; not on a phone.

#### As built: slice A2 (24 Dec 2026)
50 more achievements (112 in all, 113 with PACK MULE from LEVEL_UP_DESIGN) in 19 new families, and three new tabs: POWERS, GOLD, SKILL. Nothing here was kept before, so every count starts at nothing.
- **Who counts.** `achOwn()`: the person's own adventurer, not in versus, Hunter Mode or practice. The stun by weapon follows the stun itself (so it counts as an adventurer in versus, like the stun ladders).
- **Weapons used.** `stunEnemy` takes the weapon's type as a fifth argument: `use_knife`, `use_club`, `use_torch`, `use_bow`, `use_xbow`. A stun bow and a mine's blast are not one of the five. `use_mine` and `use_noisemaker` count one set down. MASTER OF ARMS is the seven of them (`armsSet`).
- **The Slayer.** `applySlayerHit(E, by)`: the third mark counts `slayer` and `slayer_<kind>`; EXTINCTION is the five kinds (`slayerSet`).
- **Powerups.** `shadowSec` and `hasteSec` are whole seconds of play (not of a pause), shown as minutes on the screen (`fmt:'time'`). `blinks`, `aegisFound`. EVERY BLESSING is Haste, Ward, Shadow and Blink in one run (`_runBlessings`, `blessRunSet`); the Aegis is not one of the four.
- **A blow on a Ward.** A Ward is a hit point, so the game counts the points a Ward or an Aegis gave and still held (`_runWards`); a blow that costs a point takes one of those first and counts `wardBlows`.
- **Gold** (`goldFound`) is gold picked up from the floor of the maze, with the Gold Magnet, not contract pay or sales.
- **Contracts.** One that paid on the win screen counts `contracts` and `contract_<id>`; EVERY CONTRACT is the seven (`contractSet`).
- **Feats of skill**, counted on the escape of a normal run (the Daily, Ironman, the Siege and practice never reach that line): `unscathed` when `_runHurt` is false (set by any blow, a glancing one too), `unseen` when `_runHunted` is false, `pacifistRuns` when the run's stuns are 0. `trapFlawless` is counted when a room is cleared without a mistake (not in the Daily).
- **Hunted** is set in the Minotaur loop when `minoHasHim(E)` is true (scent for the sighted kinds and the Hound, a heard step for the Blind One, the chase for the Tactician), and when a Minotaur answers his bell. A blast that draws one to look does not set it. Checked: a fresh maze on Tiers I, III and V does not start hunted.
- **Saved with a suspended run** (`af` in the run save, `achRunSave`, `achRunLoad`): the two flags, the Wards held, the blessings and weapons taken, and also the run's stuns, mines, defuses and movement time. Those last four were not saved before, so pausing, quitting and continuing wiped them: PACIFIST and SPRINTER could be won that way. That is closed.
- The names of the five masteries (BLADE DANCER, SKULL CRACKER, FLAME BEARER, MARKSMAN, BOLT MASTER) are placeholders and Alex's to rename; the ids never change.
- Test: `tests/achievements_counting.test.js`. Checked in a real browser at phone size; not played on a phone.

#### As built: slice A3 (24 Dec 2026)
19 more (132 in all), 8 families, on a new MODES tab.
- **Hunter Mode.** `huntCatch` and `huntCatch_<kind>` on a catch; `huntDepth` is the depth he has reached as the screens number it, set when a deeper round starts. EVERY HUNTER is the five kinds (`huntSet`).
- **Versus.** `vsWins`, `vsMvp`, `vsFree`, `vsCap` are read from the versus record, added over every profile, **matches against people only** (Alex, 24 Dec 2026: "People only"), so a tester's past matches with people count at the first start. Swept when a match ends.
- **Daily.** `dailyWins`, counted once a date however many profiles clear it.
- Fixed with it: the achievement banner sat under the full screen overlay (z-index 700 under 999), so one earned on a win screen, a result screen or at startup could not be seen. It is now on top.
- Test: `tests/achievements_modes.test.js`.

#### Not built or open
- Rewards of their own for versus against bots (Alex, 24 Dec 2026: "Bot versus can have its own reward system"): not designed yet.
- Whether UNSEEN is too easy on Tier I is for play to tell (then it is limited to Tier II and up before the list is published).


### PLAY_ACHIEVEMENTS_DESIGN

*The game's achievements shown as Google Play achievements too (design 24 Dec 2026; slices P1 and P2 built the same day; P3 is Alex in the console)*

#### What it is and why
Alex, 24 Dec 2026: "Play first. Steam is a later build." The game has 62 achievements of its own (`ACH_DEFS`, saved in `labyrinth_achievements`, one set for the device). Google Play can show achievements on the store page and in the player's Play Games profile. This design mirrors ours onto Play. Ours stay the truth: Play is a second place they are shown.

**The list changes first.** Chapter `ACHIEVEMENTS_REWORK_DESIGN` (same day) replaces the 62 with about 115 in ladders and sets. Where this chapter says 62, 21 and 41, read the list as it stands when slice P1 is built.

Google's rules as read on 24 Dec 2026 (developer.android.com/games/pgs/achievements and integrate-achievements, the Android Developers Blog of 30 June 2025). Check them again on the day of the build:
- Play Games Services version 2 only. Version 1 cannot be published after May 2026.
- An achievement is standard (unlocked once) or incremental (2 to 10,000 steps, Play unlocks it when the steps are reached).
- Points are multiples of 5, at most 200 for one achievement. The total allowed is given as 1,000 in one place and 2,000 in another: plan for 1,000.
- A published achievement can never be deleted. Names must be unique, 100 characters at most; descriptions 500.
- The console takes all of them at once from a zip: `AchievementsMetadata.csv` (Name, Description, Incremental value, Steps Needed, Initial State, Points, List Order), an optional `AchievementsIconsMappings.csv`, and the icons (PNG or JPEG), no folders.
- Google asks for at least 10 to 15 spread over the life of the game, mostly incremental, with about 5 that can be earned in the first two hours. We have 62, of which 41 are counted.

#### The three slices

##### Slice P1: the list for the console (Sonnet, no app change)
- `scripts/make-play-achievements.js` reads `ACH_DEFS` from `labyrinth.html` and writes `store/play-achievements.zip` in Google's format, with a 512 pixel icon for each, and a table to read (`store/play-achievements.md`).
- **Kind.** `req` of 1: standard (21). `req` of 2 or more: incremental with `req` steps (41; the largest is well under 10,000).
- **Names and descriptions** are ours as they stand, in sentence case for the description. All 62 names are already different.
- **Initial state:** all revealed. We have no hidden ones.
- **Points.** 1,000 over 62, by how hard each is: 5 for a first step (first escape, first stun, one trap room), 10 for the middle of a ladder, 15 to 25 for the top of one, 40 for the three hardest (ASCENDED, GRAVE ROBBER, the 100 escapes one). The script holds the table and a test checks the sum is 1,000 or less, each a multiple of 5.
- **List order:** as in the game's own screen, by category.
- **Icons.** Made by the script from the game's own art: the gold ring of the achievement popup on the dark stone, with the achievement's symbol drawn in the game's pixel style. Not the phone's emoji picture, which belongs to whoever made the phone's font. To be looked at by Alex before upload.
- A test holds the script to `ACH_DEFS`: a new achievement in the game without a row fails it.

##### Slice P2: the app talks to Play (Fable, the risky one)
- **Our own small plugin, not someone else's.** The Android side is about 80 lines of Java against Google's own library (`play-services-games-v2`). A plugin from a stranger would be one more thing to break on each Capacitor version. `mobile/` already keeps `MainActivity.java.template`; this adds beside it:
  - `PlayGamesPlugin.java.template`: four calls for the page. `status` (is the player signed in to Play Games), `unlock(id)`, `setSteps(id, n)`, `show` (Google's own achievements screen).
  - `HornfallApp.java.template`: starts Play Games when the app starts.
  - `scripts/android-play.js`: after `npx cap add android` or a sync, copies those in and adds the three things the Android project needs (the library in `app/build.gradle`, the app class and the Play Games id in `AndroidManifest.xml`, the id in `strings.xml`). It changes nothing it has already changed. `npm run sync` in `mobile/` runs it.
- **The table.** `mobile/play-ids.json`: our id to Play's id (Play makes its own, like `CgkI...`, when the zip is imported). The script of P1 fills it from the console's export. Our ids never change, so the table is permanent. An achievement with no row is skipped, not an error.
- **In the game** (`PlayAch`, in `labyrinth.html`, doing nothing unless `inPhoneApp()` and the plugin is there, so the web page, the PC app and the tests are as they are):
  - When our own code unlocks one (`checkAchievements`, `checkCompositeAchievements`): `unlock` for a standard one, `setSteps(req)` for a counted one.
  - When a counter moves (`achProgress`, `achSet`): `setSteps` with the counter, at most once every few seconds for each achievement and once more when a run ends, so a counter that moves every frame (time spent moving) is not a call every frame.
  - `setSteps`, never `increment`: saying "you are at 37" twice does no harm; saying "one more" twice would count double.
  - **Catching up.** At each start of the app, once Play says the player is signed in, everything already unlocked is sent, and every counter. This is how a save from before this build, a restored backup, or a week played with no signal reaches Play.
- **Signing in** is Play Games' own: it happens by itself when the app opens, for a player who has a Play Games profile. We add no sign in screen and never ask twice. Not signed in: nothing is sent and nothing is said; the game's own achievements work as now.
- **One button.** On the game's achievements screen, in the phone app, when signed in: VIEW ON GOOGLE PLAY opens Google's screen.
- **Never taken away.** Play cannot remove an unlock and we never try. A profile reset or a new profile on the device does not touch Play.
- **Three profiles, one Play account.** Our achievements are already one set for the device, not one for each profile, so there is nothing to choose.
- **Practice does not count** (as now: `achProgress` returns in the tutorial).

##### Slice P3: Alex, in the Play Console (his; about an hour, the app must already be in the console)
1. Play Games Services: set up, "No, my game does not use Google APIs yet", create the project.
2. Credentials: one Android credential for `com.hornfall.labyrinth` with the SHA-1 of the upload key, and one with the SHA-1 of Google's app signing key (both are shown on the App integrity page). Missing the second is the usual reason it works on his phone and for nobody else.
3. Add himself (and the testers) as Play Games testers.
4. Achievements: import `store/play-achievements.zip`. Save as draft.
5. On the Play Games achievements page choose **Get resources**, copy the Android text into a file (any name, say `ids.txt`), then on the PC: `node scripts/play-ids.js ids.txt`. It writes `mobile/play-ids.json` (our id to Play's id, and the Play Games project number from `app_id`) and says which of ours got no id. If no number was found, type it into `mobile/play-ids.json` as `"projectId"` by hand: it is the long number under the game's name on the Play Games Configuration page. Push `mobile/play-ids.json` to GitHub: it is not a secret.
6. `cd mobile`, `npm.cmd run sync` (it says "Play Games achievements: wired in"), build as in chapter SHIPPING, install, play: unlock one on a tester account and see it in the Play Games app.
7. Publish the Play Games project (with the release). After that no achievement can be deleted, only changed.
8. Data safety form: the app now uses a Play Games account. Add the line Google's form asks for. The privacy page gets one sentence.

#### What Alex decides before "go"
1. **All 62, or fewer?** All 62 is the plan: they are spread over a long time and most are counted, which is what Google asks for. Once published none can be deleted.
2. **Points**: he can leave the table to me and change any he likes on the sheet.
3. **Versus achievements** (win a match, MVP, free ten teammates): not in the game yet. If wanted they are a small design of their own, added before the list is published, since the list is easier to grow than to prune.

#### Tests
The zip matches `ACH_DEFS` (kinds, steps, unique names, points sum); `PlayAch` with a pretend plugin: an unlock sends one call, a counter is held to a few seconds, catching up sends everything once, nothing is sent with no plugin or not signed in, an id with no row is skipped; `scripts/android-play.js` on a copy of a fresh Android project changes it once and not twice. The real thing (a phone, a tester account) can only be tried by Alex.

#### Rules to remember
- Our ids never change; `mobile/play-ids.json` is permanent.
- `setSteps`, never `increment`.
- Nothing is sent from the web page, the PC app or a test.

#### Decisions
- Play before Steam (Alex, 24 Dec 2026). Steam is chapter `STEAM_DESIGN`, Step B, and will use the same idea: our ids, a permanent table, catching up at start.
- Our own plugin over a third party one.

#### As built: slice P1 (24 Dec 2026)
- `node scripts/make-play-achievements.js` writes `store/play-achievements.zip` (upload this), `store/play-achievements.md` (the table) and `store/play-achievements.png` (all the icons on one sheet). No packages. Run it again whenever `ACH_DEFS` changes; a test fails until it is.
- **133 rows** (132 until 29 Dec 2026, when WELL TAUGHT was added for the three tutorials). Ladders and sets of 2 or more are incremental; feats and first tiers of 1 are standard. **Gold is sent in hundreds** (10, 100, 1,000 steps): P2 sends gold divided by 100.
- **Google's limits, read again on the day:** 2,000 points (one translated page still says 1,000), 400 achievements in a game's life, 2 to 10,000 steps, no commas in a name or description. **985 points used**, so it fits either figure and later ones have room.
- Store descriptions are the game's, without the thousands commas; two that listed things with commas are reworded in the script (`DESC`).
- **Icons:** the popup's gold ring on dark stone, the game's own weapon and Minotaur art where there is some and a 16 by 16 drawing where there is not, a pip for each tier of a ladder, a star over a weapon mastery. No two are the same. Not yet looked over by Alex.
- Not tried in the Play Console.
- Test: `tests/play_list.test.js`.

#### As built: slice P2 (24 Dec 2026)
- **In the game:** `PlayAch` in `labyrinth.html`. Off unless the page is in the phone app, the plugin is there, `play-ids.json` was read and Play Games says signed in. `wake()` runs at the start and each time the app comes back to the front; once signed in everything earned is sent (`flush`). An unlock is sent at once (`unlocked`); a count that moved is sent five seconds later at most (`touch`, from `saveAchievements`), and when a run ends or the app is left. `sent` remembers what Play was told since the app started, so nothing is said twice in one sitting.
- **One rule for both sides:** `playSteps(a)` and `PLAY_UNIT` in the game say which achievement is counted and in what unit; `scripts/make-play-achievements.js` now reads them from the game, so the list in the console and what the app sends cannot drift apart. The zip did not change.
- One unlocked under an older rule (a stun tier from before the numbers rose) is sent as complete.
- **The button** VIEW ON GOOGLE PLAY is on the achievements screen when `PlayAch.on`.
- **Android:** `mobile/PlayGamesPlugin.java.template` (status, unlock, setSteps, show), `mobile/HornfallApp.java.template` (starts Play Games), `scripts/android-play.js` (run by `npm run sync`; also `npm run play`). The library is `play-services-games-v2` 21.0.0 (the version Google's sign in page names; `LIB_VERSION` in the script).
- **No project number, no Play:** while `mobile/play-ids.json` has an empty `projectId` the script installs only the full screen `MainActivity`, so the app builds and runs exactly as before. With the number it adds the rest. A second run changes nothing.
- `scripts/build-www.js` copies `mobile/play-ids.json` beside the page (the PC app gets the file too and never reads it).
- `scripts/play-ids.js` reads the console's export. It matches by name however the console spells it (letters and digits only are compared) or by our own id, and keeps rows already in the table.
- **What has not been tried, and cannot be here:** the Java was compiled only against stand-in classes (it is valid Java; whether it builds against the real libraries is for the first Gradle build on Alex's PC), nothing has run on a phone, and the shape of the console's "Get resources" text is from memory, not seen. If the script cannot read it, any text with a name or our id and the Play id on one line will do.
- If a call to Play fails it is not tried again until the app is next started (the catch up sends it then).
- Tests: `tests/play_ach.test.js` (a pretend plugin), `tests/android_play.test.js` (the script on the three files of a fresh Capacitor 8.7.2 project, `tests/fixtures/android`). Also tried in a real browser with a pretend plugin: the catch up at the start, the five second hold and the button.

#### Not built or open
Slice P3 (Alex in the console, steps above) is not done. The privacy page has its Play Games section and chapter `STORE_LISTING` has the Data safety answers (25 Dec 2026): step 8 is only filling in the form. Not planned here: Play leaderboards, cloud saves through Play (the backup file is the way for now), sign in on the web page.


### STEAM_DESIGN

*HORNFALL: Steam release plan*

Status: Step A (PC polish) built 13 Dec 2026, see chapter `PC_POLISH`. Steps B and C are design only. Decided by Alex 13 Dec 2026: the name is Hornfall everywhere, the view stays square, Windows only for 1.0.

#### 1. What the PC check found

Checked in Chromium at 1280 by 720, 1920 by 1080, 2560 by 1440 and 3440 by 1440 (ultrawide).

Works:
- The title screen, profile creation, tutorial prompt and a live run all load and play at every size. No script errors.
- The playfield is a square that scales with the window (about 580 px at 720p, 948 px at 1080p, 1300 px at 1440p). The HUD and hotbar stay inside it.
- Keyboard play is complete: WASD or arrows, E, F or space, I, Esc, 1 to 5, mouse click to aim and fire.

Gaps (each one is covered in the plan below):
1. **No settings screen.** No volume sliders, no fullscreen button, no controls list. Steam players expect these.
2. **No controller support.** The game has no gamepad code at all.
3. **The desktop window opens 1000 by 1080.** That is taller than the usable height of a 1080p monitor, so the bottom is cut off until the player maximises it.
4. **Touch wording on PC.** The title screen says "tap to begin".
5. **Saves are browser storage inside the app.** Steam Cloud cannot see that, so a player who changes PC loses progress.
6. **No Steam hooks.** 62 achievements exist in the game but Steam does not know about them.
7. **The Windows build is an installer or a portable exe.** Steam wants the plain unpacked game folder instead.
8. **The square view leaves wide empty bars on widescreen.** This works, but looks plain on an ultrawide.

#### 2. The plan, in order

##### Step A: PC polish (one build, Fable)
- Window: open maximised, remember the size, F11 and Alt+Enter toggle fullscreen, plus a fullscreen switch in the new settings screen.
- Settings screen from the title screen and the pause menu: master, music and effects volume, fullscreen, a controls list, and a reset for the tutorial hints. Saved per machine, not per profile.
- Copy pass: "tap to begin" becomes "press any key" on PC. Touch only prompts stay on phone.
- Widescreen: keep the square view, and frame the empty sides with the splash art, darkened. A wider view would change how much of the maze a player sees, which is a design call for you (section 4).
- Gamepad support through the browser Gamepad API: left stick to move, a face button to interact (hold), a button to fire, right stick to aim, a button for the pack and one for pause, menus by d-pad and A. This also covers Steam Deck.
- Tests for each, at 1280 by 720 and 1920 by 1080.

##### Step B: Steam hooks (one build, Fable, after A)
- A Steam layer in the desktop shell using a Node Steamworks wrapper in the main process, with the game talking to it through a small safe bridge (the window keeps context isolation and the sandbox on). The game must still run with no Steam present, so the web version, the phone app and tests are unaffected.
- Achievements: each of the 62 ids maps to a Steam achievement name. Ids never change, so the table is permanent. Unlock calls are sent when the game's own achievement code fires.
- Steam Cloud: the main process mirrors each profile's save to a JSON file in a fixed folder, and loads it back at launch. Steam Auto-Cloud is then pointed at that folder. Rule for a clash between two machines: the profile with the higher total escapes wins, and the other is kept as a backup file rather than deleted.
- Overlay (Shift and Tab) turned on, and rich presence kept simple ("Escape 42, Depth 3").
- Packaging: add a build that outputs the unpacked Windows folder for Steam, and keep the installer and portable exe for itch.io.
- A `steam_appid.txt` only for local testing, never shipped.
- Candidate wrapper libraries exist for Electron, but their upkeep varies. I will test the current options when this is built and pick one that works with Electron 33.

##### Step C: Store work (you, with me drafting)
- Store page text: short and long description, tags, system requirements, the mature content questionnaire. I can draft all of it.
- Art: a set of capsule and header images in the sizes Valve lists, plus screenshots and ideally a short trailer. I will read the exact current list from the Steamworks checklist when we get there. The existing splash art is a good base.
- Privacy and support pages: one paragraph each, hosted on your GitHub Pages. The game collects nothing and keeps saves on the player's machine (and in Steam Cloud once Step B is built).
- Price and regional pricing: your call.

#### 3. Steam's own timeline

These come from Valve's Steamworks documentation (partner.steamgames.com), read on 13 Dec 2026.

- **Join Steam Direct:** identity, tax and bank details, and a **$100 fee per game** (not paid from Steam Wallet).
- **30 day wait** between paying the fee and being allowed to release.
- **Coming Soon page live for at least two weeks** before release.
- **Store page review:** typically 3 to 5 business days. Submit at least 7 days before you want it live.
- **Build review:** typically 3 to 5 business days. Plan for 7. The store page must be submitted before the build.
- Once the release date is within 14 days of a live Coming Soon page, it cannot be changed without contacting Valve.

Realistic earliest release if you pay the fee soon: about 5 to 6 weeks from the day you pay, mostly waiting rather than working. **The 30 day clock starts when you pay, so paying early costs nothing but the $100 and saves a month.** The app ID Valve gives you is permanent for that game, so settle the name first.

#### 4. Decisions for Alex

1. **Pay the $100 now?** Starts the 30 day clock. Needs your tax and bank details, which I cannot enter for you.
2. **Game name on Steam.** "The Labyrinth" is generic and may clash with other listings. A subtitle helps search.
3. **Widescreen:** keep the square view with framed sides (default), or show more of the maze on wide screens. More view makes the game easier and changes the fog tuning.
4. **Platforms:** Windows only for 1.0 (default). Mac needs an Apple machine to build, Linux could follow later.
5. **Price.**

#### 5. Order of work

1. Play-test and tune the pressures (yours, in progress).
2. Step A, then Step B. Each its own branch off `origin/main`, Fable jobs.
3. In parallel: I draft the store text and privacy page (Sonnet jobs), you pay the fee and start the store page.
4. Friends test: a Windows build through Steam's beta branch or a Steam key.
5. Coming Soon page up, then build and page review, then release.

#### 6. Not verified

- Gamepad, Steam, Cloud and the overlay are not built, so none of it has been tried.
- The PC check was in Chromium, not inside the Electron window or on a real 4K screen.
- Steam's rules can change. Re-read the Steamworks release checklist before paying.

### RELEASE_READINESS

*Hornfall: everything to have ready before paying anyone*

Written 19 Dec 2026 (Alex: "I want all the docs ready and waiting before I pay anyone anything"). This is the one list. The texts to paste are in chapter `STORE_LISTING`; the Steam build plan is in chapter `STEAM_DESIGN`; the build commands are in chapter `SHIPPING`. Store rules were read on 19 Dec 2026 and can change: read each store's own page again on the day.

#### 1. What costs money, and what starts a clock

| Step | Cost | Clock it starts | Source |
|---|---|---|---|
| Steam Direct fee, one per game | $100, not from Steam Wallet, recouped after $1,000 of sales | 30 days from payment before the game may release | partner.steamgames.com/steamdirect |
| Steam tax, bank and identity paperwork | free | several days of checks | Steamworks onboarding |
| Steam Coming Soon page | free | must be up at least 2 weeks before release | Steamworks, Release Options |
| Steam store page review, then build review | free | 3 to 5 business days each; submit 7 days ahead | Steamworks, Review Process |
| Google Play developer account | $25 once | identity check | play.google.com/console |
| Google Play closed test (new personal accounts) | free | 12 testers opted in for 14 days in a row, then apply for production | Play Console Help, app testing requirements |

Nothing else needs paying for 1.0. A code signing certificate for the Windows exe is optional (chapter `SHIPPING`).

#### 2. Must be settled before any payment (blockers)

1. **Sounds with no known source.** Chapter `CREDITS_ATTRIBUTIONS` had 15 sound files with no known source. All settled on 19 Dec 2026: twelve replaced or traced by Alex, and the three old stone steps deleted. **Done.**
2. **The opening video:** settled. Made by Alex with AI on OpenArt (the Seedance 2.5 model) under a Pro licence (Alex, 19 Dec 2026).
3. **Pixellab:** settled. Every sprite was made with Pixellab from Alex's direction under a Pro licence (Alex, 19 Dec 2026).
4. **AI disclosure:** the music, the opening video and the sprites are all AI created (Alex, 19 Dec 2026). The sentence for Steam's content survey and itch.io: "The sprites (Pixellab), the opening video and the title art (OpenArt) and the music (Suno) were made by the developer with AI tools before release. Nothing is generated while the game runs." The music is Alex's (Wraithbound Sounds), made with AI on Suno under a Pro licence. The splash picture is AI too: OpenArt with Gemini, then Seedance for the subtitle.
5. **Android target level:** settled and built on 20 Dec 2026. The project targets Android 16 (API level 36) with Capacitor 8, builds signed (`app-release.apk` and `app-release.aab`), and runs on a real phone (steps: chapter `SHIPPING`). **Still to do by Alex: back up `mobile/keystore` (the .keystore file and its password) off the PC.** Not yet seen: the home screen icon after the icon step on every launcher, a sideways play, sound levels in the app.
6. **Application ID:** settled. `com.hornfall.labyrinth` (Alex, 19 Dec 2026), in `mobile/capacitor.config.json` and `desktop/package.json`; the Android project on the PC carries it (built 20 Dec 2026).
7. **Fonts from Google:** settled 20 Dec 2026. Bundled in `fonts/`; the game makes no web request, and the privacy page has no Google paragraph.
8. **Contact email:** settled. `selphwraith@gmail.com`, on both pages.
9. **Web address for the two pages.** GitHub Pages already serves this repo, so they are at `https://selphwraith.github.io/TheRoom/docs/privacy-policy.html` and `.../docs/support.html` once merged. Open both once to be sure.
10. **Play-test** of the December builds (Alex). The audit is done: "Check of 25 Dec 2026" in chapter `MULTIPLAYER_DESIGN`.

#### 3. Ready now

| Thing | Where |
|---|---|
| Google Play short and full description, category, tags, content rating notes, Data safety answers | chapter `STORE_LISTING` section 2 |
| itch.io text | chapter `STORE_LISTING` section 3 |
| Steam short and long description, tags, system requirements, content survey answers | chapter `STORE_LISTING` section 6 |
| Privacy policy page | `docs/privacy-policy.html` |
| Support page | `docs/support.html` |
| Play icon 512 and feature graphic 1024 by 500 | `store/` |
| PC app: settings, fullscreen, controller, window | chapter `PC_POLISH` |
| Save backup and restore | in the game (Settings, Info) |
| Colourblind mode | chapter `COLOURBLIND_DESIGN` (built 20 Dec 2026; not yet seen by a colourblind person) |
| Google Play achievement list and the app's link to Play | `store/play-achievements.zip`, chapter `PLAY_ACHIEVEMENTS_DESIGN` slices P1 and P2 (never built with Gradle or run on a phone) |

#### 4. Not made yet

| Thing | Who | Notes |
|---|---|---|
| Steam pictures (list in `STORE_LISTING` section 6) | Alex's art, I can crop and size | 8 sizes, each needs the name readable |
| Screenshots: at least 5 for Steam (wide), 4 to 8 for Play (tall) | Alex on real devices, or I can take them in a browser | show a hunt, a trap, the merchant, a mode screen, versus |
| A trailer, 30 to 60 seconds | Alex | Steam shows it first; the fullscreen button was added for recordings |
| Steam build: achievements, cloud saves, unpacked Windows folder (Step B) | Fable job | needs a Steam app id to test fully, so it can be built before paying but only proved after |
| 12 Play testers with Google accounts | Alex | friends and family; ask for 15 in case one drops out, and do not upload new builds during the 14 days unless needed |
| Price on each store | Alex | |
| Google Play Games setup (slice P3) | Alex | console steps in `PLAY_ACHIEVEMENTS_DESIGN`; look over the icons first, published achievements cannot be deleted |
| A Gradle build and phone test of the newest code | Alex | the Play Games Java has only been compiled against stand-ins |
| A real low end phone | Alex, if one can be borrowed | section 5b was a slowed browser |

#### 5. The order

1. Clear section 2.
2. Finish section 4's pictures, screenshots and trailer while play-testing.
3. Build Step B (Fable).
4. Pay Google ($25): create the app, upload to Internal testing, then start the closed test with the 12 testers. The 14 days run while the Steam clock runs.
5. Pay Steam ($100) and do the paperwork the same day: the 30 days start.
6. Build the Steam store page from section 6, submit it for review, post Coming Soon.
7. Upload the Steam build, test with friends on a beta branch, submit the build for review.
8. Apply for Play production when the 14 days are done.
9. Release on both. Earliest: about 5 to 6 weeks after paying Steam.

#### 5b. Slow phone check (19 Dec 2026)

Measured in a phone sized browser (360 by 740) with the processor slowed 4 and 6 times, which is the usual stand-in for a cheap Android phone. Each frame has 16.7 ms to stay at 60 a second.

| Scene | Slowed 6 times: update, average and worst 1 in 20 | Draw, average and worst 1 in 20 | Frames a second |
|---|---|---|---|
| First run, 43 by 55 maze | 1.3 and 2.9 ms | 4.9 and 7.5 ms | 58 |
| Largest maze, 67 by 87 | 1.1 and 3.1 ms | 5.0 and 7.4 ms | 58 |
| Versus, 8 on the map, bots in every seat | 1.6 and 4.7 ms | 5.5 and 8.8 ms | 58 |
| Largest maze, 3 Minotaurs, an explosion twice a second | 1.2 and 3.5 ms | 5.6 and 9.0 ms | 58 |

The game's own work fits with room to spare. One hitch of a third of a second was seen once in the heavy scene at 4 times slower and not again. Not measured: the phone's graphics chip painting the picture, memory on a phone with little of it, sound, and heat over a long session. Only a real cheap phone shows those; a Galaxy S21 is too fast to stand for one.

#### 6. Names (Alex, 19 Dec 2026)

The name everywhere is **Hornfall: Lost in the Eternum** (29 characters, inside Google Play's 30). The words maze, labyrinth, Minotaur and roguelite are no longer in the title, so they must be in the short description and the tags, which is where the store searches read them.

The splash picture carries the name and the subtitle since 19 Dec 2026 (`splash.jpg`, 1920 by 1080, from Alex's 2304 by 1296 picture). The page keeps the top of the picture when a wide screen crops it (`object-position:50% 6%`), so the painted title is whole on a phone held sideways; upright on a phone the title just fits the width. `store/feature-graphic-1024x500.jpg` was made again from it. The PC icon is cut from the splash by `desktop/make-icon.js` on the PC: run it again if the icon should follow. The same lettering goes on the Steam capsules.

### STORE_LISTING

*Hornfall: Lost in the Eternum, store listing kit*

Everything to paste into Google Play Console and itch.io. Written December 2026 for the
rename from The Labyrinth to Hornfall. Items marked **TODO** need a decision or detail
only the owner has.

#### 1. Names

| Where | Value | Limit |
|---|---|---|
| Google Play title | `Hornfall: Lost in the Eternum` (29) | 30 characters |
| Play short description | see section 2 | 80 characters |
| App name under the icon (Android) | `Hornfall` (set in `mobile/capacitor.config.json`) | |
| Windows exe | `Hornfall-portable-<ver>.exe`, `Hornfall-setup-<ver>.exe` | |
| itch.io title | `Hornfall` | |
| itch.io short tagline | `A roguelite maze where the minotaurs hunt you by scent and sound.` | |

Pick the Play title before the first upload. Changing it later costs the search ranking
the listing has earned.

#### 2. Google Play

**Short description** (80 characters max)

```
Escape a maze ruled by hunting minotaurs. Set traps, stay quiet, outsmart them.
```

**Full description** (4,000 characters max)

```
Something is hunting you, and it is smarter than you think.

Hornfall is a roguelite maze game where every run drops you into a fresh labyrinth with
minotaurs on your trail. They follow your scent, listen for your footsteps, cut off your
route to the exit, and learn how you play. Find the way out before they find you.

HUNTERS THAT THINK
- Five kinds of hunter, each with its own way of tracking you: relentless Classics that
  work as a pack, Bruisers that smash through walls, fast crossbow Scouts, the Blind One
  that hears every step, and Tacticians that mine your escape routes.
- The Warden remembers: the maze studies your habits and sends hunters chosen to counter
  them. Trap too much and it sends trap-wise hunters. Hide too long and it comes looking.
- Fog and line of sight mean you only see what your torch and the walls allow.

YOUR TOOLKIT
- Lay mines and camouflage them, ring a noisemaker to lure the Blind One, blast walls
  with dynamite, or dig your own path with a pickaxe.
- Knife, club, torch, bow, crossbow and stun bows buy you seconds, never safety.
- Pick up power-ups: haste, shields, shadow to wipe your scent, and blink to teleport clear.
- Open sealed treasure vaults and trap rooms for rich loot, at a price.

A ROGUELITE THAT GROWS WITH YOU
- Keep escaping and the maze grows larger while the hunters get faster and sharper.
- Spend gold at the merchant on one-run perks, take on contracts, and level up permanent
  upgrades.
- Past the fifth tier, thirteen escalating pressures twist the maze: fading light, moving
  exits, shifting walls, lockdown gates, a hound on your trail, famine and more.

MODES
- Daily Gauntlet: one shared maze each day, one attempt.
- Ironman: one life, no resume.
- Endless Siege: no exit, waves of hunters, survive as long as you can.
- Hunter Mode: play as the Minotaur.
- Versus: adventurers against Minotaurs, four a side, with bots in empty seats.
- Online (beta): join friends by room code, together or against each other.
- Local leaderboards, achievements and up to three player profiles.

PLAYS ANYWHERE
- Play offline once installed. Online play is optional.
- No ads, no energy system.
- Touch controls with an analog joystick, or play with a keyboard on a larger screen.

Can you escape Hornfall?
```

**TODO:** the line "No ads, no energy system" is true today. Remove it if
you add ads or purchases later, and update the Data safety form at the same time.

**Category:** Games, then Action or Adventure. **Tags:** Roguelike, Maze, Offline, Single player, Multiplayer.

**Keyword placement:** Google Play ranks on the title and the description text. The
description above already carries maze, roguelite, minotaur, labyrinth, traps, escape and
offline. Keep them if you edit.

##### Graphics

| Asset | File | Notes |
|---|---|---|
| App icon 512x512 | `store/icon-512.png` | Centre crop of the new splash. |
| Feature graphic 1024x500 | `store/feature-graphic-1024x500.jpg` | Cropped from the splash with the "tap to begin" text removed. |
| Phone screenshots (2 minimum, 4 to 8 better) | **TODO** | Take them from the sideloaded build in portrait. Show: a hunt in progress, a trap going off, the merchant, a mode screen. |

Rerun the icon scripts on the PC before building, so the launcher icons show the new
title: from `desktop/`, `npx electron make-icon.js` and `npx electron make-android-icons.js`.
Those outputs are gitignored, so the repo cannot do it for you.

##### Content rating (IARC questionnaire)

Answer honestly. The game has fantasy violence against monsters, a player death screen,
no blood to speak of, no gambling and no real-money purchases. **Once a build with the online buttons ships (step R5):** answer yes to players meeting other players online. There is no chat, no voice and no pictures: the only thing one player can show another is a short name (letters and digits, word filtered) and preset pings.
Expect Everyone 10+. **TODO:** confirm what you see on screen at death before answering
the blood and gore question.

##### Data safety form

| Question | Answer |
|---|---|
| Does the app collect or share user data? | No. The developer receives nothing. |
| Is data encrypted in transit? | Not applicable, nothing is sent to the developer. |
| Can users request data deletion? | Nothing is stored off the device. Uninstalling or clearing app data deletes it. |
| Privacy policy URL | **TODO:** host `docs/privacy-policy.html` (see section 4). |

**Online play (steps R4 and R5, 20 Dec 2026).** The answers above are true of a build with no online button. The button exists since step R5 and shows only when `NET_RELAY` holds the relay's address: **the first build made after that address goes in is the first build with online play**, and the forms must be changed before it is uploaded. From the first build that has them (step R5) the form changes, and the privacy page already says so:

| Question | Answer with online play |
|---|---|
| Does the app collect or share user data? | Data passes through a relay only to run a match the player chose to host or join: the room code, the name typed for the match and the moves of the game. It is not stored, not used for anything else and not shared. Google's form calls this ephemeral processing; answer it as the form words it on the day. |
| Is data encrypted in transit? | Yes (`wss`). |
| Can users request data deletion? | Nothing is kept after the match, on the relay or anywhere off the device. |

**Google Play Games (25 Dec 2026).** A build with a Play Games project number in `mobile/play-ids.json` sends achievement progress to Google, so it changes the form again. Google lists what its library collects at developer.android.com/games/pgs/data-collection (read 25 Dec 2026: gamer name and picture, analytics, diagnostics, and the achievements the game reports; encrypted in transit; deleted by the player through their Play Games profile). The answers below are my reading of the form's headings: check them against that page on the day.

| Question | Answer with Play Games |
|---|---|
| Does the app collect or share user data? | Yes, collected, through Google's library. Not shared by the developer. |
| Data types | Personal info: user IDs. App activity: app interactions and other actions (achievements). App info and performance: diagnostics. |
| Purpose | App functionality and analytics. |
| Required or optional | Optional: only a player signed in to Play Games. |
| Is data encrypted in transit? | Yes. |
| Can users request data deletion? | Yes, through the Play Games profile or Google Account. |

**Fonts (done 20 Dec 2026):** the two display fonts are bundled in `fonts/` and the Google Fonts link is gone, so the game makes no web request at all unless the player hosts or joins an online match. The privacy page no longer has a Google paragraph.

#### 3. itch.io

**Title:** Hornfall
**Tagline:** A roguelite maze where the minotaurs hunt you by scent and sound.
**Kind of project:** HTML (play in browser) plus downloads for Windows and Android.
**Genre:** Action. **Tags:** roguelike, roguelite, maze, minotaur, procedural-generation,
stealth, fantasy, singleplayer, offline, pixel-art, traps, mythology.
**AI disclosure:** yes, tick the boxes for graphics and music. The sentence is in chapter
`RELEASE_READINESS` section 2.
**Pricing:** **TODO** your call. A paid or pay-what-you-want page works well for a
finished game. Free in the browser with a paid download is another common pattern.

**Description:** reuse the Play full description. Replace the last section with:

```
CONTROLS
Keyboard: WASD or arrows to move, E to interact (defuse, dig, camouflage), mouse or
number keys for weapons.
Touch: on-screen joystick and buttons.
```

**TODO:** check the key bindings against the in-game How To before publishing.

#### 4. Privacy policy

`docs/privacy-policy.html` is a complete single-page policy. Google Play needs a public URL.
Easiest options, pick one:

1. GitHub Pages on this repo, which already serves it:
   `https://selphwraith.github.io/TheRoom/docs/privacy-policy.html`.
2. Paste it into an itch.io devlog or page and use that link.
3. Any web host you already have.

The contact email in the policy and the support page is `selphwraith@gmail.com` (Alex, 19 Dec 2026).

#### 5. Release checklist

1. Pick the title (done: Hornfall) and run the name through Play search, Steam and the USPTO.
2. Bump `versionCode` and `versionName` in
   `mobile/android/app/build.gradle`, and bump `version` in `desktop/package.json`.
3. Rerun the icon scripts (section 2), then `npm run dist` in `desktop/` and
   `npm run sync` plus the Gradle release in `mobile/`.
4. Back up `mobile/keystore/` off the PC.
5. Play Console: create the app, upload the `.aab` to Internal testing first, fill in the
   listing, Data safety and content rating from this file.
6. itch.io: upload the portable exe and the signed APK.

#### 6. Steam

Written 19 Dec 2026. Sizes are from Steamworks, Graphical Assets (read 19 Dec 2026): check the current templates before exporting.

**Title:** `Hornfall: Lost in the Eternum`.

**Short description** (Steam allows about 300 characters; this is 238)

```
A roguelite maze where the Minotaurs hunt you by scent and sound. Every run is a new labyrinth. Lay traps, break walls, stay quiet and find the exit before they find you. The maze learns how you play and sends the hunters that counter it.
```

**About this game** (long description)

```
SOMETHING IS HUNTING YOU, AND IT IS SMARTER THAN YOU THINK

Hornfall drops you into a fresh labyrinth every run with Minotaurs on your trail. They follow your scent, listen for your footsteps, cut off your road to the exit and learn how you play. Killing one takes a rare relic. Mostly you slow them, fool them and get out.

HUNTERS THAT THINK
Five kinds of Minotaur, each tracking you its own way: Classics that work as a pack, Bruisers that charge through walls, crossbow Scouts, the Blind One that hears every step, and Tacticians that mine your escape routes. The Warden studies your habits and sends the hunters that counter them.

SOUND AND SIGHT
Walls block your view. A Minotaur behind one is hidden until it rounds the corner. Running is loud. Listen for hooves, and remember that they are listening for you.

YOUR TOOLKIT
Mines and camouflage, noisemakers, dynamite, a pickaxe to dig your own path, bows and stun bows that buy seconds and never safety. Power-ups for haste, shields, hiding your scent and blinking clear. Sealed vaults and trap rooms hold rich loot at a price.

A CLIMB WITHOUT A TOP
Each escape makes the maze larger and the hunters sharper. Spend gold at the merchant on perks that last one run, take contracts, and level up for good. Past the fifth tier, thirteen pressures twist the rules: fading light, moving exits, shifting walls, a hound on your trail, famine and more.

MODES
- Daily Gauntlet: one shared maze a day, one attempt.
- Ironman: one life, no resume.
- Endless Siege: no exit, waves of hunters.
- Hunter Mode: be the Minotaur and catch the prey.
- Versus: four adventurers against four Minotaurs, with bots in empty seats.
- Online (beta): join friends by room code, together or against each other.

PLAYS YOUR WAY
Keyboard and mouse or a controller. No ads, no purchases in the game, no account. Works offline.
```

**TODO before pasting:** read it against the game on the day. Every line must be true of the build that ships (Steam's review checks the page against the build). The online buttons are in the build now (step R5), so tick Online PvP and Online Co-op.

**Genre:** Action, Indie. **Tags to pick first** (the first five weigh most): Roguelite, Stealth, Maze, Top-Down, Singleplayer, then Action Roguelike, Procedural Generation, Pixel Graphics, Mythology, Difficult, Controller, Dark Fantasy, Survival, Traps.

**Features to tick:** Single-player, Online PvP, Online Co-op, Steam Achievements (after Step B), Steam Cloud (after Step B), Full controller support (only after a full controller play through), Family Sharing.

**Languages:** English: interface yes, full audio no (there is no speech), subtitles no.

**System requirements** (to confirm on a modest PC before pasting)

| | Minimum |
|---|---|
| OS | Windows 10, 64 bit |
| Processor | Dual core, 2 GHz |
| Memory | 4 GB RAM |
| Graphics | Any with hardware acceleration |
| Storage | 500 MB (check the size of the built folder) |

**Content survey.** Fantasy violence against monsters and the player, no blood to speak of (confirm the death screen), no nudity, no drugs, no gambling, no chat between players (online players see each other's short names). **AI content:** yes, pre-generated: the sprites, the opening video, the title art and the music. The sentence is in chapter `RELEASE_READINESS` section 2. No AI content is made while the game runs.

**Pictures** (all need the name readable; no review quotes or award text on them)

| Picture | Size |
|---|---|
| Header capsule | 920 by 430 |
| Small capsule | 462 by 174 |
| Main capsule | 1232 by 706 |
| Vertical capsule | 748 by 896 |
| Library capsule | 600 by 900 |
| Library header | 920 by 430 |
| Library hero | 3840 by 1240, no name on it |
| Library logo | 1280 by 1280 or less, the name alone on a clear background |
| Screenshots | at least 5, wide (1920 by 1080 is the usual) |
| Community and client icon | see Steamworks, Community and Client Icons |

**Support and privacy links:** `docs/support.html` and `docs/privacy-policy.html` (addresses in chapter `RELEASE_READINESS`).


---

## PART 6: IDEAS AND HISTORY

Older material. FEATURES and GAME_MODES are pitches (some are built, some are not). NEXT_STEPS and AUDIT were written in June 2026: their line numbers and bug lists are out of date, and are kept as a record.

### FEATURES

*HORNFALL, Feature Pitches*

Constraints honored: **no new art, no new audio**, game logic + DOM/canvas UI only.
Ranked by how much each changes the meta-loop relative to its balance risk.

---

#### 1. Daily Gauntlet (seeded runs + shareable results)
**Meta-loop impact: ★★★★★ · Balance risk: low · Effort: ~2 days**

**20 Dec 2026:** the maze's shuffles used a browser sort with a random comparator, which is not repeatable from one device to the next, so the Daily maze was not always the same for everyone. They use `shuf` now (chapter `MULTIPLAYER_DESIGN`, step R4). The Daily maze of a given date changed once because of it.

Replace `Math.random` with a seedable PRNG (the test harness already proves the entire game
runs deterministically under mulberry32, see `tests/env.js`). A "⚔ DAILY" button on the
title screen runs everyone on the same date-derived seed: same maze, same variant
composition, same item/vault placement, same powerup spawns. Score posts to a separate
daily leaderboard slice (localStorage now; the existing leaderboard schema `:1146-1165`
already carries `ts`, so a `daily:'2026-06-11'` field is additive). Show a 3-line result
card (run time, score, deaths) the player can screenshot/copy.

**Design note.** The current loop is *self-referential*, you compete against your own high
score, and after tier 5 the difficulty curve flattens into repetition. A daily seed converts
the same content into *comparison and ritual*: one attempt (or best-of-3), everyone on the
same board, reset at midnight. It's the cheapest known retention mechanic in roguelites
(Spelunky/Slay-the-Spire dailies) and it requires zero new content, the maze generator IS
the content. Balance: run dailies at a **fixed tier (III) with a loaner loadout** (a bow,
one stash-free pick), ignoring the player's perm perks, so a level-40 account and a fresh
install compete on the same terms; meta progression stays untouched in the normal mode.
Implementation anchors: seed injection wraps `ri()`/`Math.random` (`:954`); date seed at
`initGame()`; disable `pendingPerks`/`permPerks` multipliers behind one `dailyMode` flag
read at the ~10 call sites that apply them.

---

#### 2. Merchant Contracts (opt-in run modifiers for gold)
**Meta-loop impact: ★★★★ · Balance risk: medium, self-limiting · Effort: ~3 days**

At the shop, offer 2 of ~10 contracts alongside items. Each is a constraint or objective
checked with state the game already tracks, paying out gold (the bounded currency, `:1013`)
on the win screen:

| Contract | Checked with | Payout |
|---|---|---|
| "Pacifist", win without stunning | `achProgress('stun_*')` hook in `stunEnemy` | ×1.6 gold |
| "Bomb disposal", defuse 2 enemy mines | defuse completion (`:5377-5381`) | +60 |
| "Tomb raider", enter the vault, then escape | `vaultRect` containment test on cell change | +80 |
| "Sprinter", win under 90 s of `_runMoveTime` | existing counter (`:897`) | ×1.4 gold |
| "Darkness", fog radius −2 this run | negative `fogBonus()` term | ×1.5 gold |
| "Loud", carry no noisemaker, never stand still >3 s | `playerStillMs()` (`:2534`) | +50 |

**Design note.** The merchant is currently a *stat vendor*, optimal play is "buy Iron Skin
+ Fleet Foot, ignore the rest," and gold accumulates without decisions. Contracts make the
shop a **risk pricing screen**: you're selling difficulty back to the game at a rate you
choose. It deepens the meta-loop three ways: (1) gold income scales with skill rather than
grind, funding the expensive items (stunxbow at 1000) for mid-skill players; (2) it pulls
under-used systems, defuse, vault, stillness mechanics, into the optimal-play path;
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

#### 3. Ghost Replay (race your best run)
> **As built now:** the merchant's WATCH REPLAY shows the map you just escaped: your gold
> dot with a short trail, and the head of every Minotaur where it was at that moment
> (`replayTrackFoes()` samples each one about every 150 ms into `_runFoes`, saved as
> `foes:[{v,p:[[ms,r,c]…]}]` in the replay blob, capped at 8 Minotaurs and 1500 points each;
> a full storage drops the Minotaurs and keeps the route). The pace ghost dot and the
> best-time split are gone from the replay. An older replay with no `foes` still plays,
> without Minotaurs. The design note below is the original idea.

**Meta-loop impact: ★★★ · Balance risk: zero · Effort: ~1 day**

While playing, append `[t, r, c]` to a ring buffer on every cell change (the
`cellChanged` block in `movePlayer()` `:4288` already fires exactly once per tile, a
60-tile run is <1 KB of JSON). On a win, store it on the profile keyed by maze bracket. On
later runs *in the same bracket*, render the stored best run as a faint pulsing dot with a
fading 5-tile trail (pure `ctx.arc`, no art), interpolated with the same `lr()` lerp the
camera uses. Toggle in the pause menu.

**Design note.** This is a speedrun loop with zero balance surface: the ghost is
information, not power, it cannot fight, trigger mines, or be seen by enemies. Its meta
value is *self-comparison made visible*: the moment players can see "past me," win time
becomes a stat they care about, which the score system (+25/run flat) currently doesn't
reward. It also quietly teaches routing, new players watch their ghost take the corridor
they didn't know existed. Mazes differ per run, so the ghost is a pace-setter rather than a
line to trace (it shows *progress rate*, drawn at its own recorded position on its own
maze timeline, display its elapsed-time delta in the status bar rather than its literal
tile when the layouts diverge). Pairs multiplicatively with Feature 1: ghosts on a *daily
seed* ARE the same maze, making the daily a true time-trial race against yesterday's
winner. Storage cost is trivial; cap at one ghost per bracket per profile.

---

##### Recommendation
Ship **1 + 3 together** (the PRNG seam built for the Daily makes ghost-on-same-maze work,
and both are balance-neutral), then **2** as the following update once daily telemetry shows
which contracts players actually pick.

#### Stuns and timed power-ups stack (29 Dec 2026)
- Asked for by Alex: a bow after a mine was cutting the mine's long stun down to the bow's short one, and a second HASTE wiped what was left of the first.
- **A stun is added to what is left of the last** (`stunEnemy`): mine then bow with 4 seconds left is 7.2 seconds, not 3.2. Perks lengthen each stun as it is added. Ceiling `STACK.STUN_MAX` 20 seconds; `STACK.STUN_MAX_HUMAN` 10 seconds for a Minotaur a person is playing in versus, so a team cannot hold him for a whole round. A stun is never made shorter. One that has run out leaves nothing behind.
- **HASTE and SHADOW are added to what is left** (`buffAdd`, also the haste of the AEGIS), for the player and for any other adventurer. One bar, which shows full again. Ceiling `STACK.BUFF_MAX` 30 seconds. WARD already stacked (a hit point each); BLINK has no time.
- The toasts say the whole time now (STUNNED! 8s). How To Play says both rules, under WEAPONS and POWER-UPS.
- Not changed: the short stun a Bruiser gives itself when its charge ends (`RUN.CHARGE_STUN`) still sets its own time; a hit while it recovers adds to that.
- Test: `tests/stacking.test.js`.

#### Tips in real runs, and VERSUS in How To Play (28 Dec 2026)
- One-line tips the first time something new is in front of you: a new kind of Minotaur, a sealed exit, a Minotaur's mine, a trap room, a heavy door, running out of breath. Once a device, never two within 20 seconds, never in a lesson, the Daily, Hunter Mode or versus. Each has an OFF button that turns tutorials off. Chapter `TUTORIAL_LESSONS_DESIGN`. Test: `tests/tutorial_tips.test.js`.
- How To Play has a VERSUS tab: the match, both sides, points, cells, the key, the quick phrases, MUTE, hosting and joining.

#### Tutorial lesson 2: BETWEEN RUNS (29 Dec 2026)
- The second lesson in the TUTORIALS list, about two minutes: the real Merchant and the real level up with 300 practice gold and a practice stash. Buy one thing, take a contract, sell, keep and bring a weapon, choose an upgrade, ENTER HORNFALL. A gold ring marks the one thing to press; nothing else answers. SKIP on the bar, as in lesson 1.
- Nothing of it reaches the save: a practice profile stands in for the player's own in memory, and saving is refused while it does. Chapter `TUTORIAL_LESSONS_DESIGN`, "As built: slice T3". Test: `tests/tutorial_merchant.test.js`.

#### Endurance brings the breath back faster too (29 Dec 2026)
- Asked for by Alex, to make the upgrade worth taking: each stack of ENDURANCE now also fills the bar 6 percent faster (`RUN.UP_REFILL`, `stamRefillMs`), as well as adding three quarters of a second of running. An empty bar is back in 5 s with none and about 3.7 s with all six. The one second wait before it starts is unchanged, and so are the modes where upgrades do not count (the Daily, versus, Hunter).
- The level up card and How To Play say so. Test: `tests/run_charge.test.js`.

#### The run clock, and SPRINTER counts on its chip (29 Dec 2026)
- Asked by Alex: the 👻 number at the top "changes up or down and makes the challenge Sprinter difficult to manage". It was a guess at how far ahead of or behind his best clear he was, worked out from how near the exit he stood, so walking away from the exit (for the key, round a Minotaur) made it jump. It was also not what SPRINTER is judged by.
- **The pill is a plain clock now:** `⏱ 0:47`, the time since the run began, and beside it the best clear of this tier when there is one (`👻 1:12`). Green until the best has passed, red after. Nothing but time moves it.
- **SPRINTER is judged by seconds spent moving** (`_runMoveTime`, under `SPRINT_SECS` 90; standing still costs nothing), and that count was shown nowhere. Its chip above the map now reads `SPRINTER 34/90S`, amber for the last 15, red when it is lost, and the win screen says YOU MOVED FOR 93S, THE LIMIT IS 90.
- Test: `tests/run_clock.test.js`.

#### The pickaxe: each dig has its own rest (29 Dec 2026)
- Two digs, and each comes back 60 seconds after it was used, by itself (it used to be: nothing back until both were spent, then both together). The chip shows the digs in hand and the seconds until the next. Chapter `PICKAXE_DESIGN`. Test: `tests/pickaxe_limit.test.js`.

#### Tutorial lesson 3: VERSUS, the offers, and WELL TAUGHT (29 Dec 2026)
- The third lesson, about four minutes: a real versus round on a small map. As an adventurer: free a held teammate, send CELL HERE, fetch the key, call a teammate with OVER HERE, walk out. Then as a Minotaur: strike to catch, CHARGE down a hall, send CUT HIM OFF. No clock, nothing counts, nothing is sent.
- Lesson 2 is offered at the first visit to the Merchant and lesson 3 at the first press of VERSUS or PLAY ONLINE: PLAY IT, NOT NOW, TURN TUTORIALS OFF. Lesson 2 taken there ends back at the real Merchant.
- A 133rd achievement, WELL TAUGHT, for finishing all three. Chapter `TUTORIAL_LESSONS_DESIGN`, "As built: slice T4". Test: `tests/tutorial_versus.test.js`.

#### Tutorial

Lesson 1, THE BASICS (about five minutes, skippable): walk and run, the bow, pickups and changing weapon, setting, hiding
and defusing mines, then a loop: a sealed door, the key beyond a Classic Minotaur, the Hallway of Blades as the short way
and a long way round. Offered with a headphones card the first time the start button is pressed. TUTORIALS on the title
lists the lessons (two more are to come) and ticks what is done. Tutorials can be turned off in the offer, in the SKIP
box, in the pause box and in Settings. Isolated from progression; being caught or cut costs nothing. See chapter `TUTORIAL`.

#### Tutorial: the pickup room no longer breaks the picture (28 Dec 2026)
- After the target was hit, the walls and shadows came apart and nothing in the next room could be seen: its power-up was of a kind that does not exist, and drawing it stopped every frame. It is HASTE now, and the lesson's tests draw the frames they play. Test: `tests/tutorial.test.js`.

#### Which build is installed (1 Jan 2027)
- SETTINGS, INFO shows the build beside the version: `Version 1.1.0 · build 8b2ed0e · Dec 29, 2026`. The letters are the commit on GitHub and the date is that commit's. A `+` after them means the game's files were changed on that machine after the commit. `scripts/build-www.js` writes it (`BUILD_STAMP`) into the copy that goes in the phone and PC apps; `labyrinth.html` itself stays unstamped. A machine with no git gets the day it was built.
- The web page is not built, so there it shows the day the page was put up. The diagnostics report and each crash entry carry the stamp too.
- `GAME_VERSION` is still raised by hand, and Play still needs a higher `versionCode` for every upload. Test: `tests/build_stamp.test.js`.

#### The Wraithbound Studios sting (29 Dec 2026)
- A 7 second studio logo plays after the first tap, before the opening video: a Minotaur through a wall, a fist to the screen, WRAITHBOUND STUDIOS in the cracks. One tap skips it and the film begins; a second skips the film. The OPENING VIDEO setting covers both. Chapter `OPENING_VIDEO`. Test: `tests/opening_video.test.js`.

#### The Slayer is a crossbow in his hands, and the relic weapons glow (29 Dec 2026)
- Reported by Alex: the Slayer "still has a weird crossed swords icon". It had no sheet of its own, so the adventurer was drawn empty handed with the ⚔️ emoji beside him.
- **The Slayer is carried as the crossbow** (`wpnSheet('slayer')` is `xbow`: the walk, the idle and the shot), and **his hands glow red** (`drawHeldGlow`, `HELD_GLOW`). **The stun bow and the stun crossbow glow blue** the same way. The glow is light added at the hands on the side he faces, beating slowly, on both canvases he is drawn on (the map and the copy above the dark), for other adventurers too. Not while he digs or crouches over a mine.
- No new art and no new file: nothing for CREDITS. The Slayer's icon in the bar was already a red crossbow (`sprites/icons/slayer.png`); the emoji stays only as the fallback before the icons load and in two toasts.
- Test: `tests/held_glow.test.js`.

#### You choose what reaches the stash (29 Dec 2026)
- In the pack, a list shows every weapon you carry in the order it goes into the stash, how many fit, and LEFT BEHIND in red on the rest. ▲ and ▼ move one; BEST FIRST puts back the rule (kept, then most valuable). The bar on the map is red on a weapon that will be left, and picking one up that does not fit says which is pushed out.
- At the Merchant: a slot number on every tile, YOUR STASH 7 OF 10, a red warning at 10, and SORT BY VALUE or BY KIND. Chapter `STASH_ORDER_DESIGN`. Test: `tests/stash_order.test.js`.

#### A full stash says so, and keeps the best (29 Dec 2026)
- Reported by Alex: stun bows carried out of a run were not at the Merchant. The stash holds 10 (`STASH_MAX`), and what did not fit was left behind in the order it was picked up, with nothing said.
- Now the KEPT go in first, then the most valuable by what the Merchant pays (`stashBankOrder`), on an escape and on a death with a retry. The screen says STASH FULL (10): N LEFT BEHIND. Test: `tests/stash_full.test.js`.

#### The exit key shines (28 Dec 2026)
- The key glows and beats in the gold of the sealed door, so it stands out wherever it lies. Test: `tests/tutorial.test.js`.

#### UI size on phones
Pause menu, UI SIZE: Normal, Large (default on touch), Extra Large. Text, menus and thumb controls grow; the map and art do not. See chapter `UI_SCALE`.

#### Versus, 4 v 4 against bots
Title screen, VERSUS. Four adventurers against four Minotaurs, bots in every other seat, four rounds with the sides swapping, a merchant between rounds, captives held in cells and freed by teammates, a hint disc in place of the exit for the Minotaurs. See chapter `MULTIPLAYER_DESIGN`.

#### Bots that gather (step A of the smarter human)
The human you hunt in Hunter Mode and the bot adventurers in versus now explore ground they have not seen, and fetch and pick up coin, weapons, powerups and the pickaxe. In Hunter Mode a toast says what the prey took. They also fight: a blade or club when the Minotaur is in reach, a bow when it is near and in the open. If the Minotaur is yours you are warned first (a toast, and a red line for a bow) and held for a shorter time. They do not set traps yet. See chapter `PREY_AI_DESIGN`.

#### Bots play as a team (step E, 16 Dec 2026)
- Versus bots only. Minotaur bots search round the place where they lost an adventurer, keep apart when they wander, and while one has an adventurer the nearest free one goes to cut him off on his way to the exit. An adventurer bot rings a noisemaker to pull a Minotaur off a held teammate's cell. Measured with bots only: captures 87 to 125, escapes 52 to 39 of 128, so the pack is clearly stronger. chapter PREY_AI_DESIGN, step E.

#### Bots dig, blast and ring (step C, the rest)
A bot that holds a pickaxe digs through a wall when it spares him a long walk to the exit and no Minotaur is near, through two square walls too, walking into the hole. One that holds dynamite blasts a wall open the same way. One that holds a noisemaker rings it when a Blind One is hunting him. A bot now buys the Pickaxe at the versus merchant. See chapter `PREY_AI_DESIGN`.

#### Bots and the prey shop (step D of the smarter human)
Versus bots now buy by a plan: what a bot can use, in the order each seat wants it, Minotaur bots the abilities of their kind. The Armorer and the Stun Bow now really arm the other adventurers. In Hunter Mode the prey keeps the gold it gathers and spends it between depths on speed, a weapon and mines, and a toast says what it bought. See chapter `PREY_AI_DESIGN`.

#### Game pace
The whole world runs at 75 percent speed: you, every Minotaur, shots, stuns, powerups and the versus clock slow by the same amount, in every mode. No setting. See chapter `GAME_PACE`.

#### Nothing on the map (phone)
Title, status bar and the chips row sit at the top, the tutorial, stun, hold boxes and toasts show in a strip under the map, the controls take the rest, and the map shrinks on a short phone rather than let anything cover it. See chapter `UI_SCALE`.

#### Lazy loading
The title screen downloads about 1.4 MB instead of about 19 MB. Minotaur and weapon sheets, and each music track, are fetched when they first turn up. See chapter `LAZY_LOADING`.

#### Line of sight
Walls block sight: bright for 4 tiles, black at 8, soft shadows round corners. Minotaurs, items and mines behind a wall are hidden. Seen places stay as a dark grey plan (not in Ironman). Pause menu SIGHT switches back to the old round light. See chapter `LINE_OF_SIGHT`. Hunter Mode (you are the Minotaur) has no fog at all.

#### Level up screen
Tap an upgrade to select it, then CONFIRM. Confirming with nothing selected stays on the page and says "CHOOSE AN UPGRADE FIRST". A swipe to read never picks anything, and the whole screen scrolls at every UI size. There is no skip.

---

#### Aiming: 8-way shots, drag to aim, aim line (built)
Ranged shots follow the facing in 8 directions, the fire button can be dragged to aim anywhere,
and a dotted aim line shows where the shot goes and turns red on a Minotaur in sight. See chapter `AIMING`.

#### Minotaur heads instead of emoji
Hunter Mode screens (class select, Prey caught, boon pick, Devoured), the Hunt toasts, the menu Hunter button, the how-to text and the Stun achievements show the Minotaur head pictures (`sprites/icons/head_*.png`) instead of the bull, bison, eagle, monkey and bomb emoji. `showToastHead(kind,msg)` is a toast that leads with a head; `fillHowToHeads()` fills the `data-head` spans in the how-to. Test: `tests/hunter_head_icons.test.js`.

#### Gold and the end of a map
Gold piles are 5 to 150 (about 210 a map, was about 700) and the flat contract payouts are 60, 80 and 50. See chapter `GOLD`. Reaching the exit cuts every sound of the map at once (rumble, noisemaker ring, heartbeat, steps), then the menu music starts. See chapter `SOUNDS`.

**Milestones:** escapes 25, 50, 75, 100, 150, 200, 250 and every 50 after pay gold, unlock an achievement (THE DEEP tab) and give the profile a title (DELVER, DEEPWALKER, WALLREADER, MAZEBREAKER, UNCAUGHT, THREADLESS, MAZEBORN), kept through NEW GAME and shown on the profile card and the leaderboard, which now also shows Depth. See chapter `ENDLESS_CLIMB_DESIGN`, section 18 (`tests/milestones.test.js`).

**Pressures (the climb past Tier V):** from 25 escapes a new pressure switches on every 5 escapes, three at most, the oldest giving way, and each comes back stronger: Fading Light, Veiled Mines, Twin Wardens, Swift Death, Sealed Exit (the old Ascension rites, which used to rotate one a run for ever). Two more joined them: **Fog of Memory** (the map plan forgets a place 40 seconds after you saw it, fading first; look again to renew it) and **Quiet Feet** (a hunter is heard and felt from half as far; the DANGER warning does not move), see section 13 and `tests/pressures_fog_quiet.test.js`. Then **The Hound** (one hunter follows the trail you walk from the start of the run; it howls and stands before it comes, a stun holds it twice as long, the shadow wipes your trail) and **Famine** (less gold and fewer boons on the floor, richer vault gold), section 14 and `tests/pressures_famine_hounds.test.js`. The shop now shows the pressures of the run to come. Then **Moving Exit** (the exit is locked and moves far off when you take the key, and at strength II once more as you near it; an arrow shows where it went) and **The Warden's Memory** (hunters patrol the parts of the map you crossed on your last run, marked faintly on the floor), section 15 and `tests/pressures_exit_memory.test.js`. Last, **Shifting Walls** (a piece of wall slides open and later shut on a clock, glowing and grinding for 3 seconds first; every piece starts shut, so the maze can never be cut) and **Lockdown** (a bell, then gates fall across corridors and bar the player only; hold interact beside one to lift it), section 16 and `tests/pressures_walls_lockdown.test.js`. That is all thirteen; the whole-game check is section 17. A new one is named as the run starts with what answers it. `registerPressure` adds one; `?pressures=fading3,twin2` in the address shows them. See chapter `ENDLESS_CLIMB_DESIGN`, section 12 (`tests/pressures.test.js`).

**Speed ceiling:** nothing that quickens a hunter (the Swift Death rite, the Siege's quickens) takes it past 259 ms a tile, 92 percent of the player's base speed; a Scout that is already quicker is never quickened. In the Endless Siege every hunter now stays slower than the player however long it lasts. See chapter `ENDLESS_CLIMB_DESIGN`, sections 2 and 11 (`tests/speed_ceiling.test.js`).

Music has pools: the title and shop alternate between `music_menu` and the new Labyrinth track, a run between `music_game` and Labyrinth II, and the next track of the pool plays each time. When a Minotaur that is hunting you is within 12 tiles of walking, a trap goes off, or you are sealed in a puzzle room, an Escalation track fades in over the run music (from its start) and fades out about 6 s after the danger is over. At most two tracks stay decoded at once. See chapter `SOUNDS`, Music.

#### Trap rooms
The machinery for dungeon trap rooms is in (`registerTrapKind`, `stampTrapRooms`, `trapRooms`). First kind: the **Arrow Wall** (from 8 escapes, Tier II up): a treasure room of pressure plates that fire arrows along their row or column after a short tell, with a plate-free path always open. Prize is gold at 1.3 times a vault pile or a rare Aegis, never a weapon (the vault stays the only weapon room). `?trapdemo=1` or `?trapdemo=arrow_wall` in the address shows rooms at once. Second kind: the **Hallway of Blades** (from 12 escapes, Tier II up): a two door shortcut hallway, 2 wide, where blades slide across in a rhythm with a clack and a glowing slot first; the gaps between blades are always safe and the tell is never under half a second; it pays nothing, its prize is the distance saved. `?trapdemo=blades` shows it. Third: the **Pitfall** (from 16 escapes): a treasure room of cracked flagstones where dust marks the hollow ones; a hollow tile crumbles after a tell and becomes a hole, a fall costs a hit point and a 2 second climb out. Fourth: the **Rolling Stone** (from 20 escapes): a 2 wide shortcut hallway with a plate you cannot avoid; a loud rumble, then a boulder rolls at you and you step into a niche in the wall to let it pass. `?trapdemo=pitfall` and `?trapdemo=rolling_stone` show them. See chapter `TRAP_ROOMS_DESIGN` sections 13 and 15 to 18. Art: the Pixellab sword now draws in the blades hallway (`TrapArt`, `sprites/traps/`); the door and vent art is used by the spiked door and fire vents (section 19). Fifth: the **Spiked Hinge Door** (from 24 escapes): a 2 wide shortcut hallway with one or two heavy spiked doors on hinges that squeak, swing across, slam and swing back; slip through while one rests flat. Sixth: the **Fire Vents** (from 28 escapes): a treasure room whose floor is a grid of vents that glow, hiss and burst into flame in rolling waves; a staircase of bare islands leads to the prize, and burning vents light the dark. `?trapdemo=hinge_door` and `?trapdemo=fire_vents` show them (sections 19 and 20). Seventh, the first **puzzle room**: the **Statue Room** (from 32 escapes). Step past the plaque and the door seals and gas fills the room on a meter; press interact beside a statue to turn it, and make the two statues shown on the plaque face each other to open the door. Five piles of gold inside. Its walls cannot be dug, blasted or charged through and no Minotaur fits its door. `?trapdemo=statues` shows it (section 21, `tests/statues.test.js`). Three more puzzle rooms share the same sealing, meter and clue (the puzzle shell, section 22): the **Lever Room** (from 36 escapes): pull the levers in the carved order, a wrong pull resets them and costs gas time, and from Tier III one lever is a decoy. **Memory Tiles** (from 40 escapes): watch four pads light and ring in a tune, then stand on them in the same order; the press replays the tune for some gas. **Rune Wheels** (from 44 escapes): turn the wheels to the carved runes, but each wheel also turns its neighbours, and it is always solvable. `?trapdemo=levers`, `?trapdemo=memory` and `?trapdemo=runes` show them (`tests/levers.test.js`, `tests/memory_tiles.test.js`, `tests/rune_wheels.test.js`). **Glyph Hopscotch** (from 48 escapes): the floor is carved with glyphs and a row of glyphs is shown at the door; hop across on the row in order (next, same, or back one), and a wrong tile fires an arrow after a tell, always across the way you came so one step back escapes (`?trapdemo=glyphs`, section 23, `tests/glyph_hopscotch.test.js`). **Plates and Blocks** (from 52 escapes): walk into a stone block to push it a tile, seat a block on every plate and the door opens; a block cannot be pulled, so the interact press slides them all back for some of the meter. Every layout is checked by a search to be solvable in a few pushes (`?trapdemo=plates`, section 25, `tests/plates_blocks.test.js`). **Heavy doors:** half the treasure rooms have a shut front door (a wall to you and to every Minotaur) that opens when you hold interact beside it for a second; it makes a small creak, and once open it stays open for a Minotaur too (`?trapdemo=doors`, section 26, `tests/interaction_doors.test.js`). **Guarded vault:** from Tier III some vaults (a third, up to half on Tier V) sit behind a guard chamber, an arrow wall, pitfall or fire vents room whose far door is the vault's only way in; only a kind you have already met guards, the chamber pays nothing, and a guarded vault never holds the exit key (`?trapdemo=vault`, section 27, `tests/guarded_vault.test.js`). **Trap contracts and achievements:** Light Foot (+60, a room done unhurt) and Untouched (+90, an arrow, pitfall or puzzle room without one mistake) are offered once rooms can appear; a TRAPS tab holds 15 achievements, one a kind plus VAULT BREAKER, DUNGEONEER and GRAVE ROBBER (section 28, `tests/trap_contracts.test.js`). A whole-game check (section 29) fixed a vault that could not be walked to in about one maze in six, blinks landing in trap rooms, and the pitfall's climb out. The pitfall flagstones, the arrow wall and rolling stone plates, the boulder and the four statues now draw with imported Pixellab art (section 24). Tests: `tests/trap_rooms.test.js`, `tests/arrow_wall.test.js`, `tests/blades.test.js`, `tests/pitfall.test.js`, `tests/rolling_stone.test.js`, `tests/trap_art.test.js`, `tests/hinge_door.test.js`, `tests/fire_vents.test.js`.

#### Messages at the bottom
- PICKED UP and every other message box now shows low on the board, just above the hotbar, so it no longer covers the way ahead.
#### PC polish: settings, controller, window (built, chapter PC_POLISH)
- SETTINGS on the title menu and in the pause menu: MASTER, MUSIC and EFFECTS volume, FULLSCREEN, the controls list, TUTORIALS on or off, and START THE TUTORIALS OVER. Kept per machine.
- A controller plays the whole game: stick or d-pad to walk, A to interact, X or right trigger for the weapon, right stick to aim, LB and RB for the hotbar, Y for the pack, START to pause. In menus a gold ring moves over the buttons, A presses, B goes back.
- The PC window opens to fit the screen and remembers where it was. F11 or Alt with Enter for fullscreen. QUIT GAME on the title menu: closes the PC app; in a browser it shows a goodbye screen (a page cannot close itself); not shown in the phone apps.
- On a wide screen the dimmed splash art fills the sides of the square board. A PC is told to click where a phone is told to tap.

#### X-ray and the Seeing Stone (built, chapter XRAY_DESIGN)
- X-RAY, 250 gold for one run: faint grey shapes of Minotaurs, items, powerups and the exit show through walls inside your light. Not mines, not trap rooms, not the tunnels.
- SEEING STONE, found in about one maze in three: use it from the hotbar and for 10 seconds walls do not block your sight. What you saw stays as grey memory. An unused one is kept for later runs.

#### Difficulty (built, chapter DIFFICULTY)
- Chosen when a game begins: NORMAL (walls block sight) or EASY (the old round light). The SIGHT switch is gone from the menus. Ironman and the Daily are always NORMAL.

#### Room at the edge of the map
- The view runs up to 5 tiles past each edge of the maze, black there, so at an edge you are no longer pressed against the top or side of the screen under the tags.

#### Opening video (built, chapter OPENING_VIDEO)
- A 90 second cinematic plays after the first tap on the splash. Skip by tap, click, any key, a controller button or the SKIP box. SETTINGS, GAME tab: OPENING VIDEO is ALWAYS, FIRST TIME ONLY or OFF. The file is only fetched when it plays.

#### Pickaxe sound
- Digging with the pickaxe rings a tink about every 0.4 s (every second one higher). A stand-in plays until a recording named `sounds/pickaxe_tink.mp3` is dropped in (row in chapter SOUNDS).

#### Contract results explained
- The win screen says why a contract paid nothing (a noisemaker carried, how long he stood still, which trap room had a mistake, . The LOUD contract no longer counts a pause, the pack or the app in the background as standing still.
- UNTOUCHED now pays for any trap room cleared without a mistake, including the blades, hinge door, rolling stone and fire vents (unhurt is clean there).
- LIGHT FOOT is retired: UNTOUCHED covers every trap room, so unhurt alone no longer has its own contract.

#### Stealth (design only, chapter STEALTH_DESIGN)
- Planned: STEALTHY (level-up, notice range 1 tile shorter per stack), SOFT SHOES (bought each run, sneak for 8 s, halves the notice range, shows a ring), UNSEEN (contract: escape without any Minotaur noticing). Nothing built yet.

#### The Blind One's sonar screen and the noisemaker for every Minotaur (built 15 Dec 2026)
- Built: a person steering a Blind One (Hunter Mode, versus) plays on a black screen, sees walls by sonar pulses and adventurers as beating heart shaped dots; a ringing noisemaker blacks it out except a pointer to the bell, then 10 s of black. chapter BLIND_SIGHT_DESIGN.
- Built: the noisemaker calls every kind of Minotaur in every mode. One the game steers walks to it unless it already has an adventurer, stands 2 s when it stops, then goes back to work; a person's Minotaur gets an amber pointer. One bell at a time, 20 s before the same adventurer rings again. The Blind One hears nothing for 10 s after. Bots ring for any Minotaur that would come.

#### Stealth and the Blind One, Magic Mirror (design only)
- Decided: the Blind One hears within 14 tiles (7 while sneaking) instead of across the whole map. chapter STEALTH_DESIGN.
- Planned: MAGIC MIRROR (60 gold, one run) shows the next run's Minotaur lineup at the merchant. chapter MAGIC_MIRROR_DESIGN. Nothing built yet.
- Revised: the Blind One keeps whole map hearing but only as a blurred spot (20 tiles); it pinpoints within 14 (7 with the shoes). Planned: LISTENING HORN (200 gold, one run) lets you hear Minotaur steps as a faint muffled tail out to about 30 tiles (16 today), with optional edge dots. chapter STEALTH_DESIGN. Nothing built yet.

#### Listening Horn and Magic Mirror (built 14 Dec 2026)
- **LISTENING HORN** (200 gold, one run): Minotaur steps carry on past the usual 16 tiles as a faint, muffled tail out to 30, panned to their side; inside about 14 tiles nothing changes. Each far step lights a small dot on the screen edge for half a second (GAME setting SOUND DOTS).
- **MAGIC MIRROR** (60 gold, sold from 5 escapes): shows the next run's Minotaurs at the merchant, each kind with a count and its line. The lineup is rolled once when bought, stored on the profile and used by the next run.
- Tests: `tests/horn_mirror.test.js`. Docs: chapter `STEALTH_DESIGN` (LISTENING HORN), chapter `MAGIC_MIRROR_DESIGN`.

#### Free movement for the Minotaur a person steers (built 15 Dec 2026)
- Built: in Hunter Mode and versus the person's Minotaur moves as the adventurer does (any direction, stops and turns at once, slides along walls) with a body 1.6 tiles wide, so it has a little room in a hall. Its tile is worked out from its place, so the rest of the game is unchanged. Help at corners slides it into line with a side hall. The game's Minotaurs still step by tiles. chapter MINOTAUR_MOVE_DESIGN.

#### The game's Minotaurs: diagonal steps and soft turns (16 Dec 2026)
- A Minotaur the game steers cuts an open corner in one diagonal step (never near an adventurer, never over a trap or a door, no faster over ground), and its picture follows its place with a 45 ms lag that rounds its turns. In the two wide halls diagonals are rare (50 in 15,643 steps in the sim), so the tiers did not shift; the soft turns are what shows. chapter MINOTAUR_MOVE_DESIGN, part 2.

#### Loading veil (16 Dec 2026)
- Alex: every game mode gets a loading screen, black for now with a fade in, so anything that has to settle at the start (the tile size, an adventurer set back on floor) has done so before the map is seen. Every new maze opens under a black screen over the whole page (`#loadVeil`) that holds 350 ms and fades over 500 ms (`VEIL`, `veilAlpha`, `veilTick` in the frame loop). The game runs under it and touches pass through it. It starts when the grid is a new one, so every mode has it without asking: a run, the next maze, a continued run, Hunter Mode, a versus round, the daily and the tutorial. Not over menus, and not after a pause. A picture can replace the black later. Seen in a browser; not yet on a phone.
- **Pictures (16 Dec 2026, Alex's five paintings).** A load now shows one picture, the next of the list each time (`LOAD_ART`, files in `sprites/loading/`: `chase`, `vault`, `blades`, `bridge`, `overlook`, 1344 by 1008, about 0.3 MB each, fetched one ahead). It fades in over 0.3 s, is held 3 s and the screen fades out over 0.6 s (`VEIL.ART_IN_MS`, `ART_HOLD_MS`, `ART_OUT_MS`). The game stands still under it after its first 150 ms (`veilFrozen`, the frame loop skips `update`), so no Minotaur moves unseen. A tap or any key ends the hold (`veilSkip`, "TAP TO SKIP"). A thin gold loading bar near the bottom fills over the hold (`veilBar`); it shows time passing, not work being done, since the maze is already built. On a narrow screen the picture fills the height, keeps its `fx` point in the middle and drifts 10 percent across it. A picture that has not arrived yet gives the short black screen as before. To add one: put the file in `sprites/loading/` and add a line to `LOAD_ART`. Seen in a browser at phone and PC size; not yet on a phone.

#### Four tricks for a person's Minotaur (design only, 16 Dec 2026)
- Planned, for Hunter Mode and versus (bought at the merchant there), and for the main game's own Minotaurs from Tier III: a decoy (a false Minotaur that bots flee and people cannot tell apart), rubble (the hall ahead falls in for good, 3 a map, 60 s between, never shutting anyone in, dug by hand in 8 s a tile) and the two below. Each can be upgraded for uses and power. chapter MINOTAUR_TRICKS_DESIGN.
- **Built (step 5, 16 Dec 2026): the game's own Minotaurs use the tricks.** Main game: none in Tiers I and II; Tier III one Minotaur of the maze has one trick, Tier IV each has one, Tier V each has two at level 2, by chance. A line at the start names what is abroad and their pictures show over their heads. Versus bot Minotaurs buy and use them too. Measured with a bot adventurer over 28 mazes a tier: escapes did not fall (6 to 8, 3 to 4, 0 to 1), runs in Tiers III and IV end about 15 percent sooner.
- **Versus: a fair start and a sealed exit (16 Dec 2026).** The adventurers start 110 to 175 steps of walking from the exit, and every Minotaur starts as long a walk from it as they do (within 8 percent), no longer about the middle. A maze that cannot do this is drawn again. The exit is always sealed: one key lies a long walk from the start and from the exit, whoever takes it opens the exit for the whole team, and it stays open if he is caught. Bot adventurers no longer walk to a sealed exit, share the key once one has seen it, and send the nearest to fetch it. Bots only, 80 adventurers: 28 escapes and 73 captures (31 and 62 before). Not built: the key inside a trap room, because versus has no trap rooms. Not played by a person.
- **A person's Scout aims and shoots by button (16 Dec 2026).** A dotted aim line shows where the bolt will go; it turns red with a ring on an adventurer within 40 degrees of the way the Scout faces, in reach and in sight, and the bolt is turned onto him (aim assist). A Minotaur a person steers no longer shoots by itself in versus: in every mode every action is a button. Not played by a person.
- **Versus: the Minotaurs never find the exit (16 Dec 2026).** Walking over it no longer shows it to the pack; they keep the hint disc and nothing more. Not played by a person.
- **Versus: the key lies in a trap room (16 Dec 2026).** Every versus maze holds two trap rooms, now and then a third (Arrow Wall, Pitfall or Fire Vents only), each with one door a Minotaur cannot fit through. The key lies in one and gold in the others, and a person's Minotaur is not shown which. The rooms act on every adventurer. One bot at a time fetches the key by the room's safe way and makes the room's mistake about one time in seven. Bots only, 80 adventurers: 18 escapes and 87 captures (28 and 73 with the key in the open). Not played by a person.
- **Built (step 4, 16 Dec 2026): upgrades.** Each trick has three levels. Hunter Mode: the boon screen after a catch offers one trick upgrade beside the three boons. Versus: the same trick bought again (150 gold) is its next level. Level 2 and 3: stalk 8 s then twice a map; roar 8 tiles and 1.5 s then twice a map; rubble 4 a map then 5 with 45 s between; decoy 9 s then two at once every 18 s.
- **Built (step 3, 16 Dec 2026): decoy.** A false Minotaur of his kind steps out and walks the hall the way he faces for 6 s, with footsteps; 25 s between, no limit a map. Bots and the Hunter Mode prey take it for a real one and run from it. It can catch no one and sets off nothing; it fades at an adventurer's touch. Its sender sees it faint.
- **Built (step 2, 16 Dec 2026): rubble.** The two tiles in front of the Minotaur fall in for good, closing a hall two wide: 3 a map, 60 s apart. Refused (nothing spent) where there is no hall to close, within 2 tiles of an adventurer, on the exit, a trap room, the vault or anything lying there, and wherever it would cut an adventurer or a Minotaur off from the exit, the key or each other. An adventurer clears a fallen tile by hand in 8 s (a pickaxe in 2.5 s). Bots walk round it.
- **Built (step 1, 16 Dec 2026): stalk and roar.** Stalk: 5 s with no step, growl or horn dot, and no bot hears it (in Hunter Mode the prey notices it at 60 percent of its sight range); roar: adventurers within 6 tiles cannot move or run for 1 s and every bot hears it. Each once a map. Free in Hunter Mode (which now has a slot bar for the Minotaur), 150 gold each at the versus merchant. chapter MINOTAUR_TRICKS_DESIGN. All five steps are built; none is played by a person yet.

#### Buff and hold bars (18 Dec 2026)
- A haste or shadow chip no longer stays up after the buff runs out, and on a phone the chips sit in the strip under the map instead of over the run button. Every timed bar now clears itself when its job ends. Chapter `UI_SCALE`. Test: `tests/buff_bars.test.js`.

#### Explosions and phone fullscreen (18 Dec 2026)
- Mines and dynamite now show a fireball, drawn in code, using the Vecteezy sheet at `sprites/fx/explosion.png` (the code art is the fallback). The fullscreen button shows in a phone browser for screen recordings. Chapter `EXPLOSIONS_DESIGN`. Test: `tests/explosions_fullscreen.test.js`.

#### Pickaxe stamina and rest (18 Dec 2026)
- A pickaxe dig needs a full stamina bar and empties it. Two digs, then the pickaxe rests 60 s. The chip shows the charges and the countdown. Chapter `PICKAXE_DESIGN`. Test: `tests/pickaxe_limit.test.js`.

#### Online play: first real test fixes (21 Dec 2026)
- A person the host removed who asks to come back (a new line, the same name) is not let straight in: the host sees NAME ASKS TO COME BACK with LET IN and REFUSE on his board, and the asker waits ("waiting for the host"). No answer in 45 seconds counts as REFUSE. A new name is seated as before. Test: `tests/lobby.test.js`.
- A joined player whose page is hidden (another tab, a minimised window, the phone app in the background) keeps his seat for a minute instead of 8 seconds: he stands still meanwhile and a timer keeps his heartbeat going (branch `fix-hidden-tab`). Test: `tests/net.test.js`.
- One who leaves or goes silent in the middle of a round is taken off the map: no Minotaur targets him, no camera stays on him, and everyone sees NAME DISCONNECTED. His seat is a bot's again next round (branch `fix-leaver`). Test: `tests/lobby.test.js`.
- Ready: once the host has pressed START THE MATCH, the others have 45 seconds; the countdown is on every button, and then the round starts without the slow ones. The host's own START still waits for him as long as he likes. Test: `tests/lobby.test.js`.
- ENTER in the room code box joins; ENTER in the name box goes on to the code. Test: `tests/lobby.test.js`.
- A joined phone that draws few frames a second (just after it is turned, the bigger picture) walks its own figure in real time, not 30% slow and drawn back again and again: the host's world speed is read from his pictures. Test: `tests/net.test.js`.
- A joined phone's thumb stick no longer floods the line, which made its figure rubber band and walk old stick movements (`fix-stick-flood`). Test: `tests/net.test.js`.
- A page opened straight from the folder on a PC has no sound or music (the browser refuses to read the files); the game says so once. `scripts/play-on-pc.bat` shows the game from a small local server with all its sound. Test: `tests/pc_play.test.js`.
- Running (SHIFT) on a joined device over the internet no longer drags or pulls the figure back: the allowance for the line's delay is measured, not fixed (branch `fix-run-lag`). Test: `tests/net.test.js`.
- A joined device with a different screen size no longer has its own figure pulled back (places are sent in tiles, not pixels). The host's menu or pack no longer freezes a match others are in. A joined device walks at the host's game pace. Both devices need this build. Chapter `MULTIPLAYER_DESIGN`. Test: `tests/net.test.js`.
- Turning a phone or resizing a window in the middle of an online round no longer throws the figures to a wrong spot for a moment (branch `fix-turn-mid-round`). Test: `tests/net.test.js`.

#### Online play: the lobby (20 Dec 2026)
- Step R5: PLAY ONLINE (BETA) on the title (shown only once the relay's address is in the build). Type a name, host or join by code. The lobby is a seat board: tap any bot's seat, the host sets SIDES and can clear a seat, the match starts when everyone is ready, and the host can play again in the same room.
- In a round: eight quick phrases for each side, to your own team only (the button on the map, Q then 1 to 8, or a controller's View), and MUTE for a teammate. GOOD GAME at the end is for the whole room. When you are out you watch a teammate and FIRE moves to the next. No chat.
- Chapter `MULTIPLAYER_DESIGN`. Test: `tests/lobby.test.js`.

#### The relay and room codes (20 Dec 2026)
- Groundwork, step R4: a small relay (`relay/`) gives a host a code like HORN-4K7Q and passes messages between him and up to seven who join by it. It stores nothing. Names are cleaned. Still no button reaches online play: that is step R5, and the relay must first be put up on Alex's Cloudflare account. Chapter `MULTIPLAYER_DESIGN`. Test: `tests/relay.test.js`.
- Fixed on the way: the same seed now builds the same maze on every device (it did not always, the Daily included). Every seeded maze changed once.

#### Colourblind mode, part 2: shapes (20 Dec 2026)
- For everyone: the exit has a doorway round its tile, a Minotaur's mine has a cross and a player's a ring, and health is hearts (full, half, hollow). The Minotaurs get no badge (Alex: the kinds look different enough). Chapter `COLOURBLIND_DESIGN`. Test: `tests/colourblind.test.js`.

#### Colourblind mode, part 1 (20 Dec 2026)
- SETTINGS, GAME, COLOURS: NORMAL, RED-GREEN SAFE or BLUE-YELLOW SAFE. Every colour that means something (health, danger, the exit, mines, arrows, stamina, solved puzzle marks, each Minotaur kind) comes from one table with a value per mode; NORMAL is unchanged. The values are held apart by a sight simulation test. Shapes and badges are part 2. Chapter `COLOURBLIND_DESIGN`. Test: `tests/colourblind.test.js`.

#### New sounds with sources (19 Dec 2026)
- Eleven sounds replaced or traced, each with its row in CREDITS_ATTRIBUTIONS and on the CREDITS screen. The bow and the crossbow now sound different, and the knife has its own swing.

#### Versus: a match worth winning (22 Dec 2026)
- The end of a versus match is a finish: VICTORY or DEFEAT, the score counted up round by round, the turning round, six awards (MVP, FIRST OUT, THE LIBERATOR, THE JAILER, SO CLOSE, GHOST), and a record each device keeps in two books (with people, with bots). The lobby shows a run of wins, the room's score and a crown for the last winners. Chapter VERSUS_REWARDS_DESIGN. Test: `tests/versus_rewards.test.js`.
- Looks: cloaks for the adventurer and horn colours for the Classic, Scout and Tactician, opened by the versus record, chosen on the VERSUS RECORD AND LOOKS screen, worn in versus (everyone sees them) and in a run of one's own. Made in code from the Pixellab sheets. Test: `tests/looks.test.js`.

#### Hunter Mode: a fairer hunt (22 Dec 2026)
- The first prey is green and each depth's is sharper, whatever the person's high score; the Minotaur is about half as quick again. Chapter GAME_MODES (Hunter Mode). Test: `tests/hunter_balance.test.js`.

#### Hunter Mode: the exit is never found (19 Dec 2026)
- The person's Minotaur keeps the hint disc and never has the exit shown, the same as versus. Chapter GAME_MODES (Hunter Mode).

#### Full screen on the phone (20 Dec 2026)
- The phone app hides the status bar and the navigation bar. A swipe from the edge shows them for a moment; they hide again by themselves, and after the keyboard or another app. Needs one extra file copied in on the PC (`mobile/MainActivity.java.template`, chapter `SHIPPING`). Not yet run on a phone.

#### Fonts bundled (20 Dec 2026)
- Cinzel and Cinzel Decorative now come from `fonts/` inside the game, not from Google. The game makes no web request at all; the privacy page lost its Google paragraph (effective date 20 Dec 2026). Chapter `SHIPPING`, Fonts. Test: `tests/fonts.test.js`.

#### Android 16 build on a fresh PC (20 Dec 2026)
- Branch `android-build-notes`, docs only plus `mobile/app-build.gradle.signed`. The Android project was made again from a clean clone (Capacitor 8.7.1, API 36, new ID, new signing key) and run on Alex's phone. Steps: chapter `SHIPPING`. Blockers 5 and 6 in `RELEASE_READINESS` are settled; the keystore backup is Alex's to do.

#### Save backup (19 Dec 2026)
- SETTINGS, INFO, BACKUP SAVES: every profile and unlock in one file or one text to paste, and a restore with one undo. Chapter `SAVE_BACKUP`.

#### Credits scroll (18 Dec 2026)
- The Credits screen can be swiped on a phone and BACK stays on screen. Chapter CREDITS_ATTRIBUTIONS.

#### Player feet (18 Dec 2026)
- His feet now rest near the middle of his square (they were on its bottom edge), so he no longer stands a tile from a wall to his north. Chapter SPRITES_PIXELLAB (Player feet).

#### Sideways on a phone or tablet (18 Dec 2026)
- Turning a phone or tablet sideways now gives a big map (25 px tiles on a phone, 55 px on a tablet, was 10): the title goes, the bar is one slim row, the thumbs stay in the side columns, the hotbar sits under the map and the messages are in the left column. Chapter `UI_SCALE`. Test: `tests/landscape_layout.test.js`.

#### Escape pay (18 Dec 2026)
- Winning now pays gold: an escape fee of 70 at Tier I (up to 140 at Tier V), and the piles on the map pay 70 percent of what they did. A run past everything is paid the fee, and Sprinter scales it. Not in the Daily, Hunter, versus, the tutorial, Endless or Ironman. Chapter `GOLD`. Test: `tests/escape_pay.test.js`.

#### Footsteps on the feet (18 Dec 2026)
- Every step sound now lands on a foot in the walk art: the adventurer about every 350 ms (was 238), a Minotaur on each landing, and his legs run at his real ground speed so they stop skating. Speed is unchanged. Chapter `FOOTSTEPS_DESIGN`. Test: `tests/foot_sync.test.js`.

#### Minotaur footsteps (15 Dec 2026)
- The Minotaur walks on a giant's footsteps: four single steps cut from Alex's Pixabay recording (`step_mino1` to `step_mino4`, `MINO_STEP_KEYS`), played as recorded (`MINO_STEP_RATE` 1) in turn, near and through the Listening Horn. The older stone steps stay only as the preview of the steps slider. Not yet heard by a person in the game.

#### Phone: a bigger view when the screen is short (15 Dec 2026)
- Alex's phone in Chrome showed 12 to 15 px tiles: the view was a square of 16 tiles in the height left between the bars and the thumb controls, with a third of the width unused. On a phone the view may now be wider than tall (`phoneView`): always 16 tiles across, as many down as fit and never fewer than 12 (`PH_VIEW_ROWS`), tiles as big as that allows (16 to 20 px on his screen, a third bigger). He sees 6 tiles up and down instead of 8 on such a screen: all of the clear light (5 tiles) and one tile of the fade. With height to spare, and on a PC, it is the square as before. Seen in a browser at his screen size; not yet seen on his phone.

#### Never left in a wall (16 Dec 2026)
- Alex continued a run on his phone and stood in a wall. Cause: places are kept in pixels, and when the tile size changed in the middle of a run (the window, the phone turned, the bars above the map growing, which the phone view of 15 Dec made more likely) nothing moved them. `resizeCanvas` now calls `rescaleWorld(newT/oldT)`: the adventurers, the Minotaurs (also mid step), shots in flight and the camera move with the tile size.
- A guard as in versus, in every other mode: `soloUnstick()` runs every frame of play. Pixels inside stone put him back on the middle of his own tile; a tile that is stone puts him on the nearest floor ("MOVED OUT OF THE WALL").
- He then saw each Continue push him further off the map: the title screen has more room than play, so the tiles were bigger when the save was read and smaller in play, and each round trip multiplied his place (4,10 to 26,69 in four Continues in a test without the fix). `restoreRun` also brings a saved place that is off the maze back inside it, then to the nearest floor, so a save broken by this still loads.
- Not moved by a resize: the arrows of a trap room in flight. Not yet seen on his phone.

#### Minotaur voices (built 14 Dec 2026)
- Snorts and low growls while a Minotaur walks, a louder growl when it notices you, a roar 0.8 s later when it gives chase (also when a Bruiser starts a wall charge). Three snorts, three growls, two notice growls, two roars; stand-in sounds until you add recordings (rows in chapter SOUNDS).
- Snorts, growls and the notice growl carry no further than a step (16 tiles); the Listening Horn adds the faint far tail. The roar carries across the whole map and is never panned, so every player could hear it in a future multiplayer game.
- Tests: `tests/minotaur_voices.test.js`. Doc: chapter `MINOTAUR_VOICES_DESIGN`.

#### Credits screen and the voice recordings (14 Dec 2026)
- **CREDITS** button on the main menu (beside SETTINGS) and in SETTINGS, INFO: a screen listing every third party asset with author, source link, licence link, what it is used for and what was changed. The list is `CREDITS` in `labyrinth.html`; chapter `CREDITS_ATTRIBUTIONS` is the master list.
- The ten Minotaur voice files are now real recordings, cut from "Monster Growls and Grunt" by LaurenPonder (CC BY 4.0). Tests: `tests/credits.test.js`.
- The CREDITS screen now also credits the fonts (Cinzel and Cinzel Decorative, Natanael Gama, SIL OFL), under SOUND and FONT headings.

#### Quit to title between rounds (17 Dec 2026)
- **Where.** The merchant, the level up before it, and the Hunter boon pick each have a small **QUIT TO TITLE** button under the others, with a small note that says what is saved. The screens after a run (Escaped, Devoured) and Hunter's Prey caught screen already had one; Prey caught now carries the note too. Versus keeps LEAVE THE MATCH.
- **Merchant and level up.** Quitting parks the profile at the merchant (`atMerchant`), so CONTINUE comes back to it. A level up not yet taken is kept (`p.levelUpDue`, set when you quit from it, cleared when you confirm or a run starts), so CONTINUE shows it before the merchant. Before this, quitting after a win lost the level up.
- **What was bought is kept.** The gold spent was always saved, but the perks bought for the next run and the stash picks lived only in memory, so a quit or a closed page lost them. They are now on the profile (`p.shopPending`: `perks`, `loadout`), written each time the merchant draws and on quit, restored by `enterFromTitle` (unknown perk ids and stash picks that no longer exist are dropped) and cleared when a run starts or a new game wipes the save. Memory is emptied on quit, so they cannot leak into another profile. The two contracts on offer and the ones accepted are kept too (`offers`, `contracts`; `_resumeOffers` makes the next draw keep them), so quitting and continuing neither rolls a new pair nor clears a pick. That was an exploit: quit and continue re-rolled the contracts until a good pair came up. A fresh visit after a run still rolls a new pair, and quitting from the level up stores no offer, because the merchant has not been seen yet.
- **Hunter boon.** The hunt is not saved between depths. What is saved is the score, which went to the class board when the prey was caught, and the note says so: "SCORE SAVED TO THE CLASS BOARD. QUITTING ENDS THIS HUNT."
- Test: `tests/quit_title.test.js`.

#### Dying costs a fee, not everything (18 Dec 2026)
- A death in the normal game costs 50 gold times the tier when you try again, never more than you have. You keep the perks you bought, your accepted challenges and your stash picks until you win, and weapons you found go to the stash.
- The retry is a new maze, but its loot is only what you left lying on the last one, shuffled. What you took is gone, so each death leaves less to find.
- Chapter `RETRY_DESIGN`. Test: `tests/retry.test.js`.

#### Richer mazes at higher tiers (18 Dec 2026)
- Gold piles pay 25 percent more for each tier above the first (double at Tier V), better weapons turn up more often, and the vault holds a rare prize more often. Shop prices and sell values are the same. Chapter `GOLD`. Test: `tests/tier_gold.test.js`.

#### Achievements in ladders and sets (24 Dec 2026)
- The one-off pickup and trap room achievements are gone. Stuns, weapons picked up, trap rooms, vaults and upgrades are now ladders and sets, one row each on the screen, tap to see what is left. 62 today; chapter `ACHIEVEMENTS_REWORK_DESIGN`.
- 50 more (112): weapons used, mines and noisemakers set, the Slayer, time under Shadow and Haste, Wards, Blinks, the Aegis, gold, contracts, and the feats of skill (UNSCATHED, UNSEEN, PACIFIST, FLAWLESS ROOMS). A paused and continued run now keeps its stuns and its time.

#### Level ups, Quartermaster and the KEPT box (24 Dec 2026)
- A level up every 2 escapes; most upgrades have twice the stacks in smaller steps, and a new one, Quartermaster, lets 3 or 4 stash weapons be brought. Stash items can be KEPT so they are not sold. Chapter `LEVEL_UP_DESIGN`.

#### Achievements for Hunter Mode, versus and the Daily (24 Dec 2026)
- 19 more on a MODES tab (132 in all). The achievement banner now shows over result screens. Chapter `ACHIEVEMENTS_REWORK_DESIGN`, slice A3.

#### The Google Play achievement list (24 Dec 2026)
- `store/play-achievements.zip` for the Play Console, made from the game's own list. Versus achievements count matches against people only. Chapter `PLAY_ACHIEVEMENTS_DESIGN`, slice P1.

#### Achievements on Google Play, the app's side (24 Dec 2026)
- In the phone app, signed in to Play Games, the game's achievements and counts are also sent to Google Play, and the achievements screen has VIEW ON GOOGLE PLAY. Asleep until the Play Games project number is in `mobile/play-ids.json`. Chapter `PLAY_ACHIEVEMENTS_DESIGN`, slice P2.

### GAME_MODES

*HORNFALL, Game Mode Pitches*

Unlockable alternate modes gated behind run/tier milestones. Constraints honored:
**no new art, no new audio**, every mode below reuses existing variants, AI, weapons,
and the warden's player model. Ranked by impact-to-effort, easiest seam first.

The contract every mode inherits from the Daily Gauntlet (Gotcha G15): **a mode changes
NOTHING outside its own leaderboard slice and its own run.** Add a `modeFlag` gate
wherever `dailyMode` already branches (`getTier()`, the `perm*()` functions, `saveRunState`,
`showOverlay`, gold/stash). Each mode gets a leaderboard slice via the additive `daily:'…'`
trick the schema (`:1146-1165`) already proves.

---

#### 1. Ironman (one life, no resume)
**Meta-loop impact: ★★★ · Balance risk: low · Effort: ~2 days · Unlock: 10,000 highScore**

Death ends the run. No HP buffer beyond the run's natural pool, no mid-run resume.

**Design note.** Death already routes `killPlayer (:4744) → HP gate → phase='DEAD'`, so
Ironman is mostly a *subtraction* plus a gate. The point isn't harder numbers, it's a
**separate Ironman leaderboard slice** where every entry is a no-net run, which is its own
prestige. The single structural requirement: Ironman runs must be **non-resumable**, skip
`saveRunState()` entirely (pause-quit-resume would defeat the premise *and* hollow out the
slice). That's one early-return on the mode flag at the save site. Unlock is trivial:
`profile.highScore >= 10000` (changed 2026-06-14 from Tier 5, all unlockable modes now gate on highScore, not tier).

**Why it ships first.** It builds the reusable plumbing every later mode needs: the mode
flag, the gate check at unlock, and the leaderboard-slice pattern. Lowest risk, proves the
seam.

Implementation anchors: mode flag beside `dailyMode`; gate at the title-screen mode picker
(`buildTitleScreen`); `saveRunState()` early-return; new `ironman:true` field on the
leaderboard write in `showOverlay('win')` (`:4954`) and on the death-screen score path.

---

#### 2. Endless / Survival (no exit, escalating siege): ✅ SHIPPED 2026-07-02 as ENDLESS SIEGE
**Meta-loop impact: ★★★★ · Balance risk: medium · Effort: ~4 days · Unlock: 15,000 highScore**

> Shipped parameters: tier-III arena (totalRuns=10 maze bracket), first wave at 60s then
> `max(30s, 75s − waves×5s)`, hunter cap 7, quicken tick every 30s (`moveDur ×0.94`,
> floor 45% of spawn value, late arrivals inherit accumulated quickens), weapon drop /60s
> and powerup drop /90s with compass-direction hints, camping >3s fast-forwards every
> director clock 2.5× with a warning toast, score = seconds survived, own board
> (`labyrinth_leaderboard_endless`, waves recorded). Full G15 isolation.
> Tests: `tests/endless_test.js`.

No exit exists. Score is time survived. Enemies are added over time, weapons drop one at a
time on a 60 s timer, and every enemy accelerates as the clock runs.

| Mechanic | Reuses | How |
|---|---|---|
| No win tile | `movePlayer` cell-change exit check (`:4312`) | mode flag suppresses the exit; death → score = survival time |
| Enemies speed up | `moveDur` / `moveDurMult` (`VARIANTS :2958`) | a global time-scalar multiplies `moveDur` downward on a clock |
| Spawn waves | `makeEnemy()` (`:2640/3023`) + `pickWardenVariants(count)` (`:1664`) | timed spawns; the warden picks *which* variant escalates in |
| One weapon / 60 s | `WEAPONS` floor spawns | a single timed drop instead of seeded placement |

**Design note.** The risk isn't difficulty: it's that optimal play collapses to "find one
defensible corner and never move." Two counters, both using existing state: (1) roaming
powerup/weapon drops that *pull* the player around the maze; (2) a **stationary-penalty
ramp**, the longer you hold one area, the faster the escalation scalar climbs (reuse
`_runStillTime` / `playerStillMs()` `:2534`), forcing relocation. The wave composition can
tell a story for free: a Classic at 0:00, a Scout added at 3:00, a Bruiser starts breaking
toward you at 5:00, all `pickWardenVariants` already knows how to choose.

Implementation anchors: exit suppression behind the mode flag at `:4312`; escalation scalar
folded into `makeEnemy`'s `moveDur` line; spawn/weapon timers in `update(dt)` (`:5207`); a
survival end-screen path distinct from the win overlay (the whole tier/shop/level-up loop
hangs off the win screen, so Survival needs its own death→score route).

---

#### 3. Hunter Mode (BE the minotaur, hunt hyper-human prey)
**Meta-loop impact: ★★★★★ · Balance risk: HIGH (unproven) · Effort: ~2-3 wks · Unlock: highScore ladder (5k→25k)**

**Balance pass (22 Dec 2026, Alex: "far too punishing, next to impossible to catch the prey even with all the tricks"; branch `hunter-fair`). These numbers replace the pace numbers below.**
- **Why.** The prey's skill came from the person's high score, so for a good player the first prey was already perfect (it sees 12 tiles, bolts at 9, shoots). It walks 4.2 tiles a second and flees at 6.1; the Minotaur did 2.3. The first hunt was as hard as any later one.
- **Skill by depth.** In Hunter Mode the prey's skill is at most `PREY_START_SKILL` (0.15) at depth 0 and gains `PREY_DEPTH_SKILL` (0.09) a depth, full near depth 10. A low high score still gives a lower one.
- **Pace.** `HUNTER_START_MULT` 0.65 to 0.44 (a Classic 290 ms a tile, 3.4 tiles a second). 3 percent quicker a depth (`HUNTER_DEPTH_MULT`; was 7), SWIFT STRIDE 7 percent as before, floor 32 percent (`HUNTER_FLOOR_MULT`; was 45) and never under 180 ms (`HUNTER_FLOOR_MS`), so the boon is not wasted by depth 5.
- **Measured** with a simulated ordinary player (chases straight, slow to react, heads for the disc when the prey is off screen, uses STALK, ROAR and DECOY): 31 of 80 caught before, 53 of 80 after, on different mazes. Before, 23 of the 49 that escaped had been within 3 tiles; after, 14 of 27. Speed alone, skill alone and a better starting place were tried too: a better start changed nothing. The depth figures leave out what the prey buys and the larger mazes. His hand test decides.
- **Known, not changed.** While it flees the prey plans its way to the real exit even if it has not found it. Making it honest did not change the catches (30 of 50 against 29), so it was left.

**As built since (15 Dec 2026, Alex: "almost impossible to catch the prey", and "the exit hidden from the Minotaur just like versus"):**
- **Pace.** The person's Minotaur starts at 65 percent of the main game's step time for its kind (`HUNTER_START_MULT`; a Classic 429 ms a tile, about 2.3 tiles a second, was 660 ms and 1.5; the prey walks 4.2). It still quickens 7 percent a depth and a swift boon, and the floor is where it was (45 percent of the main game's time, reached near depth 5 now).
- **The exit is hidden,** as in versus: `drawExit` draws nothing while `hunterExitHidden()`. He has the same green dashed hint disc (`HUNT_EXIT.disc`, the exit is somewhere inside), which closes in to 65 percent at 30 s and again at 60 s ("THE SCENT OF THE GATE NARROWS"). **He never finds it** (`HUNT_EXIT.FINDS` is false; Alex, 19 Dec 2026: Hunter Mode should match versus). Until then standing within 3 tiles found it and it was drawn from then on; now not even standing on it shows it, and the disc is all he has. The versus disc and its two shrinks stay as they are (Alex, 19 Dec 2026: "call it done").
- **Measured:** a simulated chaser that always walks the shortest way to the prey caught it in 6 or 7 of 12 mazes at every speed tried (the old one, 0.7, 0.5, 0.45 and 0.35 of it), so the sim does not tell the speeds apart: the number is a judgement and Alex's hand test decides.
- **Retry (15 Dec 2026, Alex).** When the prey escapes, the screen has RETRY THIS HUNT beside RETURN TO TITLE. `hunterRetry(depth,boons,cls)` starts a new maze at the same depth with the same class and boons, and the points of this hunt go back to 0 (the screen says how many are lost; scores already on the class board stay). The prey keeps what it bought. Tests: `tests/hunter_retry.test.js`.


You play a minotaur. Pick a class (classic / scout / bruiser / tactician / blind one),
hunt AI-controlled prey across tiers. **Win:** catch all prey. **Lose:** any prey escapes
through the exit, or prey kills you with the slayer relic. You start slow (as minotaurs do)
and speed up per tier; the prey starts dumb and scales toward *hyper-human*.

##### What already exists (the reason this is even feasible)

The five classes are already built as the enemy AI variants (`VARIANTS :2958`,
`minotaurAI :3529`), with the exact mechanics the mode wants:

| Class | Built as | Already does |
|---|---|---|
| Classic minotaur | `classic` | club; intercept-predicts the target's A\* path |
| Scout | `scout` | fast (0.72× move), innate crossbow, half-dmg, longest sight |
| Bruiser | `bruiser` | slow (1.35×), breaks walls (`beginCharge :2848`) |
| Tactician | `tactician` | lays a mine every 10 s on the target's escape path |
| The Blind One | `blind` | infinite hearing of tile crossings, deaf to stillness, wall-phase |

- **Sixth sense / scent** = the existing scent lock: sight locks scent, then intercept-predict
  along the target's real A\* trajectory (`getScentTarget :2756`). "Scent activates once you
  spot them" is *already the rule*.
- **The slayer** already exists (`:828`): a 3-charge relic, 3 hits on one minotaur =
  permanent kill, with `_slayerHits` tracked through save/restore (`:1473/1564`). This IS
  the "prey can kill you" hook.
- **The asymmetry is a gift:** the minotaur is a 2×2 footprint and physically **cannot enter
  the 1-wide squeeze gaps / loop passages the prey escapes through** (Gotcha G6). The
  Bruiser's wall-break is the built-in counter, instant class identity.

##### The one system that does NOT exist: the entire cost center: **prey AI**

Today the prey is the human. Hunter Mode needs an AI prey that:

1. **Routes** key → exit. Nearly free: `astar` exists, and the engine *already* computes the
   player→exit path for the WARDEN role, so the escape route is sitting there.
2. **Flees** along an avoid-weighted path. Reuses `astar`'s `avoidSet` + a cost penalty on
   the minotaur's *predicted* intercept cells (the same `getScentTarget` math, inverted).
3. **Detours for powerups/weapons** by threat-distance valuation (speed when you're far,
   shadow when you're close). ← actual design work.
4. **Flips flee → hunt** on grabbing the slayer, risk-pricing the kill (stalk a slow
   Bruiser-you, run from a fast Scout-you). ← actual design work.

##### Hyper-human prey = tier-scaled competence × warden-flavored style

Per the design call: prey mirrors the Warden. **The Warden fingerprint sets the *flavor*;
the tier sets the *competence*.**

- The warden already stores how *this profile's human* plays (`profile.warden`, EMA-folded
  by `foldWardenStats()`, Gotcha G17). Inverted, the prey escapes the way you escape, a
  sprinter profile breeds bolting prey, a statue profile breeds prey that freezes to shake
  scent. You hunt a ghost of your own habits.
- **Competence scales with tier**, NOT flat:
  - *Early tiers:* greedy routing, ignores squeeze gaps, no scent-modeling, fumbles the slayer. Catchable.
  - *Late tiers:* juke-routes through the gaps you can't follow, deliberately breaks LOS to
    drop your scent, **stops moving against the Blind One** (the taught counter, howto `:724`),
    hunts you with the slayer. Plays the profile's human ghost.
- **You** scale the mirror way: start slow (`moveDurMult > 1`), faster per tier; multi-prey
  "several tiers down" via the spawning that already handles N actors.

##### The balance risk: read this before building anything

**A flawless hyper-human prey is uncatchable** (the squeeze-gap asymmetry guarantees escape).
So hyper-human must be the *ceiling*, reached late, never the floor. The *catch* against
smart prey has to come from: (a) your prediction camping the key/exit chokepoints, (b)
multi-prey forced to converge on shared chokepoints, (c) tier-scaled prey mistakes. **That
chokepoint-camping vs. gap-juking tension is the whole skill ceiling, and it's unproven.**

**De-risk first, render later.** Before any UI work, build a headless catch-rate sim in the
existing harness (`tests/env.js`, seeded RNG, virtual clock, stub canvas, built for exactly
this): smart-prey vs. tier, measure catch-rate, find the winnable-but-sweaty band. If it
can't be tuned winnable, the mode's premise changes before a pixel is drawn.

##### The Blind One as a *playable* class: defer to v1.1

All-fog + glowing wall-lines + a minimap (moving prey = outline, still prey = pulsing
circle) is a custom fog-canvas render mode. The fog canvas already hosts the compass and
mine-markers (`:5564`, Gotcha G13), so there's precedent, but it's the most expensive of
the five. **Ship Hunter v1 with classic / scout / bruiser, single prey.** Add Blind One +
Tactician + multi-prey in v1.1.

##### Unlock & scoring
- **Unlock: a per-profile `highScore` ladder, NOT a win-count.** `highScore` is the
  monotonic peak cumulative score (`:5358`, persisted per profile, shown as "BEST:");
  dailies don't count (they skip all progression, `:5615`). Per-win earning is
  `150 + priorWins×25`, so the cumulative curve makes these gates equivalent to roughly the
  win counts shown. **Hunter Mode itself opens at 25k; each +5k unlocks one more playable
  class**, accessible→advanced (this order also mirrors the build phases below, the Blind
  One is the most complex, so it's the rarest, last unlock):

  | highScore | Unlocks |
  |---|---|
  | 5,000 | Hunter Mode + **Classic Minotaur** |
  | 10,000 | **Scout** (also unlocks Ironman) |
  | 15,000 | **Bruiser** |
  | 20,000 | **Tactician** |
  | 25,000 | **Blind One** |

  (Lowered 2026-06-14 from the original 25k→45k ladder, the old gate was effectively
  unreachable. `preySkill` spans 5k→25k, so prey is dim at the 5k entry and razor-sharp
  by the full-roster 25k.)

  Implementation: a single `hunterClassesUnlocked(highScore)` helper returns the class list;
  the mode picker and class-select screen read it. Add the `dailyMode` no-op gate (G15) so a
  daily can never bump the ladder.
- **Scoring:** own leaderboard slice (`hunter:'…'`), prey-caught + tier reached.

Implementation anchors: new prey actor type (own update path, NOT `minotaurAI`); player-as-
minotaur driven by the existing input → reuse `VARIANTS` stats for the player's class;
win/lose inversion at the exit check (`:4312`) and `killPlayer` (`:4744`); prey routing via
`astar (:2480)` + inverted `getScentTarget (:2756)`; competence dial keyed off `getTier()`;
flavor keyed off `profile.warden`.

---

##### Recommended build order
1. **Ironman**, builds the mode-flag + leaderboard-slice seam every later mode reuses.
2. **Endless**, builds time-based escalation (the speed scalar Hunter's tier-ramp also wants).
3. **Hunter v1** (classic/scout/bruiser, single prey): gated behind a headless catch-rate
   prototype. Then **v1.1**: Blind One + Tactician + multi-prey.

This sequences the engineering as much as the content: each mode hands the next a tested seam.

### NEXT_STEPS

*HORNFALL, What To Touch Next*

Ordered by (player pain × fix cost). IDs reference chapter `AUDIT`. After each fix, run
`node tests/runner.js`, the five KNOWN-BUG tests flip to `FIXED?` automatically when their
bug is repaired, so the suite tells you when you're done.

#### P0: ✅ shipped 2026-06-11 (all six landed, suite green: 54 PASS / 2 KNOWN-BUG)

1. ✅ **A6: periodic autosave.** `saveRunState()` now called from `movePlayer()`'s
   `cellChanged` block (throttled internally to one write per 2.5 s).
   Test: `save_restore.test.js :: autosave`.
2. ✅ **B11: minotaur hit sound.** File renamed `minotaur_hit.mp3` → `hit_minotaur.mp3`.
   Test: `assets.test.js`.
3. ✅ **B1: defuse toast button.** `holdFire` → `holdKey`; stale "5 seconds / fire button"
   header comment also corrected. Test: `smoke.js :: defuse prompt`.
4. ✅ **B4: ARSENAL achievement.** New `ARSENAL_TYPES` const (the canonical 7; exotics
   excluded); pickup now does `achSet('weaponRunSet', held∩canonical)`. COLLECTOR composite
   reuses the same list. Test: `achievements.test.js :: ARSENAL`.
5. ✅ **B6: trap-type filter in `startEnemyMove`.** Footprint check now requires
   `t.def===WEAPONS.mine`. Test: `variants_test.js :: noisemaker`.
6. ✅ **B12: stun xbow copy.** Confirmed design is 10 shots; shop card no longer says
   "Infinite". Test: `core_unit.test.js :: stun xbow shop copy`.

#### P1: next sprint (a day-ish each)

7. ✅ **B5: scout half damage.** SHIPPED 2026-06-11: fractional accrual only, full HP
   deducted per whole unit; projectiles now carry the shooter's `dmg`, and `hpFrac`
   rides the run save. Tests: `variants_test.js` (two).
8. ✅ **B7: save all player traps + fuses.** SHIPPED 2026-06-11: all trap kinds
   round-trip with noisemaker ring time and dynamite fuse progress/direction.
   Test: `save_restore.test.js`.
9. ✅ **P3: A\* off the render path.** SHIPPED 2026-07-02: see session log below.
10. ✅ **P4: viewport culling.** SHIPPED 2026-06-11: `drawMaze` clamps to camera
    bounds (+1 tile shake pad); items, traps, powerups and enemies skip offscreen
    draws via `onScreen()`. ~18× overdraw cut at the 87×67 cap.
11. ✅ **B2, B3, B8, B9**, SHIPPED (B3 earlier; B2/B8/B9 + B13 on 2026-07-02): defuse
    ring shares `defuseNeededMs()`; `_runMoveTime += dt/1000`; achievement call below the
    alive guard in `stunEnemy`; `restoreRun` relocates an entombed player; names escaped
    at render. Tests: `audit_fixes.test.js`.

#### P2: design-level (plan before coding)

12. ✅ **P1 (audit): widen the enemy nav graph.** SHIPPED 2026-06-11: wide loop
    breaches in genMaze + `repairEnemyGraph()` healing vault-caused splits + doors
    scaling with maze size. Median detour ratio measured 26× → ≤6×. **Watch live
    difficulty:** hunters now arrive much faster; if tier feel spikes, soften
    `TIERS[n].moveDur` slightly.
13. ✅ **P2 (audit): reachability-aware `nearestValid2x2`.** SHIPPED 2026-06-11:
    `comp2x2` component map (enemy semantics), component-filtered anchor picks,
    camp-the-entrance fallback, dominant-component enemy spawns.
14. ✅ **Dead code sweep**, SHIPPED 2026-07-02: see session log below.
15. ✅ **T1: How-To/UI copy pass.** SHIPPED 2026-06-11: tier table corrected
    (T4=3/T5=4 + ASCENSION row), gold/score split documented, shop costs labeled 💰
    everywhere, slots 1 to 5, autosave copy, new "THE NEW RITES" section covering sealed
    doors / Warden / Daily / pace ghost, and the "COMING SOON" profile stub replaced
    with honest labels.

#### P3: features (see chapter FEATURES)

16. ✅ Daily Gauntlet, SHIPPED 2026-06-11 (date-seeded maze, tier III lock, loaner
    loadout, one attempt/day, zero progression impact). The `_rand` seam also makes
    bug repros deterministic.
17. ✅ Ghost replay, SHIPPED 2026-06-11 as the **pace ghost** (per-bracket best-time
    👻 split in the status bar) rather than a literal dot: mazes differ per run, so a
    drawn ghost would walk through walls. A literal replay dot remains a natural
    follow-up for dailies once multi-day daily history exists.
18. ✅ Merchant contracts, SHIPPED (2 of 5 offered at the shop, gold-only payouts,
    suspend/resume-safe; tests in `contracts_test.js`). This line was stale, the
    feature landed with the game-modes batch but the doc was never updated.
19. NEW (shipped beyond the original list): The Warden Remembers (adaptive enemy
    composition), keyed exits, run stats + share strings, Ascension modifiers (tier 6+).

#### Field fixes: ✅ shipped 2026-06-11 (playtest report, tests in roadmap.test.js)

- Viewport grows toward a square (21×21 cap) on tall/narrow screens, fog radius
  no longer clipped top/bottom with Lantern/Clarity/torch stacks.
- Quit-to-title left touch controls disabled for every subsequently started run
  (read as "the game froze", first noticed entering the Daily), `initGame` now
  re-enables; the render loop also survives thrown frames instead of dying.
- Blind One vs vault: component-aware targeting had silently disabled his
  wall-phase; restored with raw sound anchors + stalk-to-wall-then-attune, and
  vault-looting footsteps no longer reset his 5s charge.
- Minotaurs can no longer spawn inside the treasure vault (explicit exclusion
  on both spawn filters, on top of the dominant-component rule).

#### v1.0.1 hotfix: ✅ shipped 2026-06-12 (post-launch player reports)

- **Perpetual shake/static after a Slayer clear:** with every hunter dead,
  `nearestEnemy()` returns null and `update()` skipped the whole rumble/glitch
  block, including decay, freezing the dread effects at whatever intensity the
  final kill happened at. New else-branch decays both when no hunters live.
  Test: `roadmap.test.js :: LAUNCH FIX dread decays`.
- **Profile form "LEAVE BLANK FOR NOW":** leftover platform-login stub copy.
  Second field is now "PLAYER NAME (OPTIONAL, shown on the leaderboard)",
  placeholder "DEFAULTS TO HERO NAME" (which is what it always did).
  Test: `roadmap.test.js :: LAUNCH FIX profile form`.
- **Profile form simplified to a single name field:** the old form had HERO NAME
  + an optional PLAYER NAME (leftover from the abandoned platform-login plan,
  hence the "leave blank" placeholder). For a local single-player game two name
  fields is confusing, collapsed to one "NAME" field (16 chars) used as both
  profile and leaderboard identity. Leaderboard now hides the redundant second
  line for single-name profiles while still showing both for legacy two-name
  saves. Tests: `roadmap.test.js :: LAUNCH FIX` (form / identity / leaderboard).
- Versions: desktop 1.0.1, Android versionCode 2 / versionName 1.0.1 (artifacts
  rebuilt in place, 1.0.1 was never published, so no version bump needed).

#### 2026-07-02 session: ✅ shipped (repo re-audit + Endless)

- **Last four open AUDIT bugs fixed** (B2 defuse ring, B8 stun-ach guard, B9 restore
  entombment, B13 name escaping), regression tests in `tests/audit_fixes.test.js`.
- **Mode-isolation leaks fixed:** Ironman quit no longer writes the abandoned life as
  a resumable NORMAL run; Daily quit now resets `dailyMode` (previously every later
  run that session silently ran under daily rules); Ascension no longer fires in deep
  Hunter runs; prey 'shadow' gear (depth 6+) now actually suppresses scent; pause note
  is mode-aware.
- **ENDLESS SIEGE shipped**, the last mode from chapter GAME_MODES. Unlock 15k highScore.
  No exit (tile inert + not drawn), tier-III arena, waves via `pickWardenVariants` up
  to 7 hunters, 30s quicken ticks (moveDur ×0.94, floor 45%), 60s weapon / 90s powerup
  supply drops with compass hints, camping >3s fast-forwards all director clocks 2.5×,
  score = seconds survived on its own board (`labyrinth_leaderboard_endless`). Full
  isolation (G15 gates). Tests in `tests/endless_test.js`.

- **P3 (perf) shipped same day:** binary-heap A\* open set (~0.6ms/call on the 87×67
  max maze) + `playerExitPath()` cache shared by the status bar, WARDEN role, and
  pace ghost.
- **Dead-code sweep shipped same day:** A1 (aim mode; click-to-fire kept), A2 (legacy
  joystick tick), A3 (armed-minotaur AI; Blind One's live path kept), A4/A9 (stale
  comments / vestigial return), D1, D13 incl. D9 duplicate CSS and the D13 filter →
  `isPristineDefaultProfile()`. `tests/_debug3.js` scratch file also deleted.

- **T3/T4 shipped same day:** one-per-session toast when storage writes fail
  (quota/private mode); deleting a profile now purges its run save, daily record,
  replay, and every leaderboard row (`purgeProfileStorage`). ENDLESS SIEGE row
  added to the How-To's UNLOCKABLE MODES.

#### Still open

- A5 platform stubs (UNLOCK MORE PROFILES / 3-profile cap): ship-or-strip decision
  still with the owner.

#### Testing backlog (coverage gaps from AUDIT §6)

- Secret-door runtime cycle (open → blocked-close retry → reseal), headless-testable today.
- Slayer 3-hit kill; blink min-distance guarantee; vault loot distribution histogram.
- Browser-level smoke (Playwright): screenshot of first frame, joystick touch path,
  shop scroll-vs-tap guard, background-tab save trigger.
- Fuzz: 200 seeded idle runs watching heap and `traps/items/projectiles` array growth.

### AUDIT

*HORNFALL, Code Audit*

**File audited:** `labyrinth.html` (6,211 lines: ~790 CSS, ~290 HTML, ~5,120 JS)
**Date:** 2026-06-11
**Verification:** every finding below was confirmed either by grep/line inspection or by an
automated test in `tests/` (IDs like **B4** are referenced from the test suite's KNOWN-BUG
markers, run `node tests/runner.js`).
**Line numbers:** captured before the P0 fix batch (2026-06-11), which added a net +4 lines;
citations after `:1226` may be offset by up to 4 lines in the current file.

---

#### 1. Bugs (confirmed, ranked by player impact)

##### B1: Defuse prompt tells the player to hold the WRONG button, ✅ FIXED 2026-06-11
`labyrinth.html:4722`, `tryStartDefuse()` shows `holdFire` (**"HOLD F / 🔥"**), but the defuse
timer only advances while `KEYS['e'] || interactButtonHeld` is true (`:5364`). Defusing is
started by **E** and must be *held* on **E**; holding F instead does nothing (and tapping F
fires your weapon next to a mine). One-token fix: use `holdKey` instead of `holdFire`.

##### B5: Scout "half damage" deals *double* damage *(test: variants_test.js)*, ✅ FIXED 2026-06-11
`labyrinth.html:4744-4764`, the `dmg<1` branch in `killPlayer()` decrements a **full HP**
(`P.hp=Math.max(1,P.hp-1)`) *and* accrues `P.hpFrac+=dmg`, which removes **another** HP every
second hit. Measured: 3 HP → **0 HP after two glancing hits** (intended: 2 HP). The in-code
comment "Actually implement true half-hp: use a fractional hp tracker" shows the refactor was
abandoned mid-flight. Bonus inconsistency: the Scout's *ranged* shots bypass `dmg` entirely, `update()` calls `killPlayer('HIT BY PROJECTILE')` with default `dmg=1` (`:5446`), so the
advertised half damage (How-To `:707`) never applies to its primary attack.

##### B6: Noisemakers (and waiting dynamite) detonate as mines under enemies *(test: variants_test.js)*, ✅ FIXED 2026-06-11
`labyrinth.html:4437`, `startEnemyMove()`'s footprint check matches **any** trap with
`owner:'player'`, with no `def===WEAPONS.mine` filter. An enemy walking over your ringing
noisemaker silently consumes it with a 0 ms "stun", which also pollutes the
`stun_<variant>` achievement counters (see B8). Same for a placed dynamite still on its fuse.

##### B4: ARSENAL achievement is effectively impossible *(test: achievements.test.js)*, ✅ FIXED 2026-06-11
`labyrinth.html:4343`, on pickup, the code runs `achProgress('weaponRunSet', 1)` once per
pickup *after* the run already holds 7 distinct types. The achievement def
(`weapon_all_run`, `:1215`) requires the **counter** to reach 7: so you must repeat the
"all 7 in one run" feat ~7 times across your save's lifetime. Fix:
`achSet('weaponRunSet', _runWeaponsHeld.size)`. Related: `_runWeaponsHeld` counts *any*
type (dynamite/stunbow/slayer included), so 7 distinct exotics also trips the intended-canonical set.

##### B7: Mid-run save silently drops noisemakers, dynamite, and fuses *(test: save_restore.test.js)*, ✅ FIXED 2026-06-11
`labyrinth.html:1357`, `saveRunState()` filters traps to `t.def===WEAPONS.mine` only, and
never serializes `dynamiteFuses`. Suspend/resume during an active noisemaker or burning
dynamite deletes them; the weapon was already consumed, so the player just loses it.

##### B11: Minotaur hit sound has never played *(test: assets.test.js)*, ✅ FIXED 2026-06-11 (file renamed)
`labyrinth.html:1596`, `SOUND_FILES.hit_minotaur` requests `sounds/hit_minotaur.mp3`; the
shipped file is **`sounds/minotaur_hit.mp3`**. The loader's silent-failure design hid this.
Every other referenced asset (32 sprites, 17 other sounds) exists. Rename either side.

##### B3: Survival achievement clock assumes 60 fps, ✅ FIXED (uses dt/1000)
`labyrinth.html:4259`, `_runMoveTime += 0.016` per frame instead of `dt/1000`. On a 120 Hz
display the MARATHON timer runs 2× fast; on a throttled 30 fps phone, half speed. Use `dt`.

##### B2: Defuse progress ring ignores perk-modified time, ✅ FIXED 2026-07-02 (shared defuseNeededMs())
`labyrinth.html:5761`, the canvas ring is drawn from `defuseTimer/DEFUSE_TIME`, while the
actual completion uses `defuseNeeded` (Steady Hands ×0.5, Nimble Fingers ×0.85/stack,
`:5371`). With perks, the mine defuses when the ring shows ~50%.

##### B8: Stun achievements count before validity check, ✅ FIXED 2026-07-02 (guard moved above; also removed a null-deref)
`labyrinth.html:4666-4670`, `stunEnemy()` runs `achProgress('stun_'+vid)` *before*
`if(!E||!E.alive) return;`. Dead enemies (and B6's 0 ms noisemaker "stuns") inflate counters.
Move the achievement call below the guard.

##### B9: Restore can entomb the player inside a re-sealed secret door, ✅ FIXED 2026-07-02 (relocate to nearest floor)
`labyrinth.html:1383-1389`, `restoreRun()` force-seals all secret-door cells to WALL.
Doors stay open 2.2 s and the player *can* walk through them while open; if the run was
saved (pause / pagehide) at that moment, the restored player is inside solid wall and can
never move again, `wk()` fails on all sides. Enemies escape (the `_enemyPathing` flag treats
door cells as walkable); the player softlocks. Low probability, run-ending impact.
Fix: after re-sealing, if `!wk(P.r,P.c)`, relocate the player to the nearest floor tile.

##### B12: Premium shop item description lies, ✅ FIXED 2026-06-11 (copy now says 10 shots)
`labyrinth.html:1459` vs `:817`, STUN XBOW shop card says **"Infinite shots"** at 1000 gold;
`WEAPONS.stunxbow.maxShots` is **10**. The toast/HUD code paths even branch on
`maxShots===Infinity` (`:4514-4522`), which is never true. Decide which is the design and fix
the other.

##### B13: Profile/leaderboard names are injected into innerHTML unsanitized, ✅ FIXED 2026-07-02 (esc() at render)
`labyrinth.html:1790-1791, 1853`, names go straight into template strings. Today this is
only self-XSS on a local game, but the moment the planned platform login / shared leaderboard
(see A5) lands, it becomes stored XSS. Sanitize at render.

---

#### 2. Incomplete / abandoned features

##### A1: Mouse aim mode (abandoned, fully dead), ✅ DELETED 2026-07-02 (click-to-fire kept)
`aimMode` is **never set to `true` anywhere** (grep-verified). Dead with it: the `#aimCursor`
SVG element (`:160, 547-554`), the `mousemove` aim handlers (`:5080-5091`), the dashed
aim-line render in `drawAll()` (`:5580-5585`), and the `aimMode` branch in `playerFire()`
(`:4499`). Click-to-fire (`:5071`) works without it. Either finish (set `aimMode=true` on
weapon hover / right-click) or delete ~40 lines.

##### A2: Legacy step-movement joystick (superseded, still ticking), ✅ DELETED 2026-07-02
Two `tickJoystick` definitions: an empty one at `:4363` ("intentionally empty") and the real
one at `:5147` that wins via hoisting. It runs **every frame** (`update()` `:5214`), computes
repeat timers, and calls `startPlayerMove()`, which is a documented no-op (`:4357-4360`).
The entire path is vestigial since continuous `movePlayer()` reads `JOY` directly (`:4238`).
Delete both plus `joyMoveTimer`.

##### A3: The original "armed Minotaur" AI (unreachable), ✅ DELETED 2026-07-02 (Blind One's live sound logic kept)
The weapon-pickup / mine-laying / flanking state machine, `EQUIP` and `MINE_PLACE` states
(`:4038-4068`), `FLANK` (`:4017-4029`), `aiScore_weapon` (`:3503`),
`findMinePlacementTarget` (`:3510`), `countAlternatePaths` (`:2879`), is dead. Control flow:
mineLayer returns at `:3737`, wallBreaker at `:3832`, and the unified scent block
(`:3835-3973`) returns on every path for classic/scout. Only the Blind One reaches the legacy
block, and it can't equip (`canEquip` false) or carry mines, so only its HUNT branch runs.
Consequences:
- `VARIANTS.*.canPickupWeapons / canPickupRangedOnly` are dead config (Scout's xbow is innate).
- The "MINOTAUR ARMED" toast (`:4044`) and "MINE LAID" toast (`:4061`) can never fire, only
  the Tactician lays mines now.
- How-To still says "The Minotaur picks up mines and lays them strategically" (`:636`).
- `WEAPONS[].score` (`:809-824`) is only consumed by this dead scoring.

##### A4: 8-direction sprite sheets (plan abandoned, comments stale), ✅ comments corrected 2026-07-02
Comment block `:2180-2194` documents 8 sprite rows including diagonals; actual configs are
`cols:4, rows:4` and `DIR_ROW` (`:2246-2250`) maps diagonals onto cardinals. Harmless, but
the comment will mislead the next artist/integrator.

##### A5: Platform monetization stubs
"✦ UNLOCK MORE PROFILES, COMING SOON ✦" (`:1947`, splash variant `:6413`),
`MAX_FREE_PROFILES=3` (`:1036`), and the profile form's
"USERNAME (OPTIONAL, for future platform login)" (`:1999`). Intentional hooks for an
unbuilt platform; decide ship-or-strip before release polish.

##### A6: Periodic autosave was designed but never wired, ✅ FIXED 2026-06-11 (saveRunState on cell change)
`saveRunState(force)` has a 2.5 s throttle (`:1335-1339`) that only makes sense for per-frame
calls, but the only call sites are pause (`:3382`), quit (`:6576`), restore, and
pagehide/visibilitychange (`:6594-6595`). A hard process kill (mobile OOM, battery pull, exactly the audience for "close the app and come back") loses everything since the last
pause, while the pause menu promises "YOUR RUN IS SAVED AUTOMATICALLY" (`:767`).
**Fix is one line:** call `saveRunState()` in `movePlayer()`'s `cellChanged` block, the
throttle already rate-limits it.

##### A7: `WEAPONS[].key` hotbar keybinds (vestigial, self-conflicting)
`:809-824`, `key:'4'` on both bow and stunbow, `'5'` on xbow/stunxbow/slayer. Selection
actually uses hotbar slot indexes 1 to 5 (`:5056`). Dead data.

##### A8: Fractional HP system (`P.hpFrac`)
Root cause of B5; half-built, never initialized in `initGame()`, not saved by `saveRunState`.

##### A9: `genMaze()` vestigial return, ✅ DELETED 2026-07-02
`:2445` returns `{exitR:-1,exitC:-1}`; ignored by `initGame()` (`:2914`) since exit placement
moved out. Cosmetic.

---

#### 3. Dead code inventory (safe deletions): ✅ ALL SWEPT 2026-07-02 (D1, D13; D13 refactored into `isPristineDefaultProfile()`)

| ID | What | Where |
|----|------|-------|
| D1 | duplicate `variant:` key in `makeEnemy` object literal (first one dead) | `:2662-2663` |
| D2 | `E.chargeTargetR/C` written, never read | `:2851` |
| D3 | `hideGrace` written 3×, never read | `:1000, 2907, 4567, 4736` |
| D4 | `E.playerStuckTimer` never used | `:2659` |
| D5 | `E.turnsChasing` only used inside unreachable FLANK (A3) | `:2659, 4011-4019` |
| D6 | `E.mineTimer` field + misleading "lays immediately" comment (Tactician uses `_tacLastMine`, stamped at INIT, so first mine is at ~10 s, not 0) | `:2672-2673` |
| D7 | `fireButtonHeld` written, never read (relic of fire-button defuse; header comment `:4708-4710` still says "hold attack… 5 seconds", it's 2 s on E) | `:5169-5176` |
| D8 | global `stunTimer/stunMax` written in `stunEnemy` but HUD reads per-enemy values | `:994, 4680-4681` vs `:5304-5306` |
| D9 | duplicated CSS rule blocks: `.profile-add`, `.pc-form*`, `.profile-card`, `.pc-btn*` each defined twice (~60 dead lines) | `:297-336` vs `:325-354` |
| D10 | unused locals: `tierCfg` in `showOverlay` win path; `varLabels` in `initGame` | `:4955, 3273` |
| D11 | `drawSprite` `flipH` parameter never passed by any caller | `:2306` |
| D12 | `WEAPONS[].score` only feeds dead A3 AI | `:809-824` |
| D13 | default-profile filter expression duplicated 4× | `:1041, 1042, 1085, 2024` |

---

#### 4. Performance & AI-robustness opportunities

##### P1: Enemy nav graph is nearly loop-free → 200+ tile "detours" ⭐ biggest gameplay lever
The loop passages that give the maze "multiple routes" are carved **1 tile wide**
(`:2395-2402`), so they widen only the *player's* graph. The enemies' 2×2 graph
(`wk2x2`) stays the raw backtracker **tree**. Measured in the harness (seed 30): player and
classic Minotaur 9 manhattan tiles apart, optimal 2×2 path **234 nodes**, ~2.5 minutes of
walking. To the player this reads as "the AI gave up / ran away."
Options (cheapest first): (a) when punching loop passages, make ~25% of them 2×2 openings;
(b) post-process: find long 2×2-graph detours between adjacent corridors and punch one wide
shortcut per region; (c) let enemies path size-1 with corner-slide (bigger change).
Secret doors (`:2961-2991`) already mitigate exactly this, consider scaling `doors` with
maze size, not just tier.

##### P2: `nearestValid2x2` ignores reachability → null paths, stalls, frozen hunters
`:2858-2876` ring-searches by manhattan only. Anchors inside the **vault** (wk2x2 interior,
1-wide entrance) or squeeze pockets are 2×2-disconnected; downstream `astar(...,2)` returns
null and the AI burns the fallback chain (`bestReachablePathToPlayer` = up to **8 more A\***
calls, `:2721-2742`). Terminal case: every anchor near the player unreachable → fallback
direct-step picks a `wk()` tile (`:3921-3933`) that `startEnemyMove` then rejects via its
`wk2x2` validation (`:4428`) → hunter freezes in place until the player moves. Fix: have the
ring search validate with a cheap component-id map (computed once per maze change).

##### P3: A\* is O(V²) and runs on the render path, ✅ FIXED 2026-07-02 (binary heap + `playerExitPath()` cache)
The open set is a `Map` scanned linearly per pop (`:2491-2493`); V ≈ 5,829 at the 87×67 cap.
Worse: the status bar's `hasMineOnPath` (`:5539`) runs a **full player→exit A\* every frame**
whenever any enemy mine exists, i.e., precisely in late-game Tactician runs on the biggest
mazes. Fixes: binary-heap open set; cache the player→exit path and recompute only on player
cell change / grid change (the same cache serves `packTarget`'s WARDEN role `:2565` and
`getScentTarget`'s trajectory projection `:2775`).

##### P4: Full-maze redraw every frame, ✅ FIXED 2026-06-11 (camera-bounds culling)
`drawMaze()` (`:5600-5635`) paints all ROWS×COLS tiles (up to 5,829 × ~5 canvas ops) while
the viewport shows 21×15 = 315. Clamp the loops to
`[floor(camY/T) .. ceil((camY+vh)/T)]` × same for X: ~18× overdraw reduction at max maze
size, on every frame. Same culling applies to `drawItems`/`drawTraps`.

##### P5: Minor: `updateHUD`/backpack rebuild DOM per pickup (fine at scale), glitch grain up
to 320 fillRects/frame (acceptable), fog gradient is full-canvas per frame (acceptable).

---

#### 5. Tech debt & documentation drift

| ID | Issue | Where |
|----|-------|-------|
| T1 | How-To drift: tier table says T3=2/T5=3 minotaurs (code: T3=2, T4=3, **T5=4**); "Points = currency" predates the gold/score split (`:1013`); shop cards label costs "PTS" while the meta row says GOLD; weapon slots "1 to 9" vs code 1 to 5; defuse header comment "5 seconds" vs 2000 ms; `updateMazeSize` size-step comment stale | `:704-709` vs `:1022-1026`; `:696-699`; `:4856`; `:600` vs `:5056`; `:4709` vs `:997`; `:794-795` |
| T2 | Monolith: one 6.2k-line file, shared mutable globals. Acknowledged constraint (no build system), section banners help. The test harness already extracts the `<script>`, which is the seam a future bundler can use. | n/a |
| T3 | ✅ FIXED 2026-07-02, `warnStorageFail()` toasts once per session from the profile/run-save/achievement write catches. | `:1061, 1301, 1361…` |
| T4 | ✅ FIXED 2026-07-02, `purgeProfileStorage()` removes run save, daily, replay, and every board row on delete. | `:1877-1893` |
| T5 | ~40 hand-rolled click+touchend listener pairs; a `bindTap(el,fn)` helper removes ~150 lines and future drift | throughout UI code |
| T6 | Survival achievements only persist on WIN (`achSet('moveTime')` in the win branch only), a 5-minute run that ends in death counts nothing. If intended, document; if not, mirror the call in the death path. | `:4969` |
| T7 | No achievements for dynamite/stunbow/stunxbow/slayer, yet they count toward the ARSENAL set (B4-adjacent) | `:1208-1216` |
| T8 | `loadProgress` legacy single-save migration only fires when `profiles.length===1 && totalRuns===0`, fine, but delete it once the install base has rolled over | `:1311-1327` |

---

#### 6. Test coverage report

**Harness:** `tests/`: zero dependencies, Node ≥18. `node tests/runner.js` (≈3 s).
The game's inline script is evaluated in a `vm` context against stub DOM/canvas/storage with
a **virtual clock** and **seeded RNG**; tests drive the real `initGame/update/astar/...`.

**Important:** the brief referred to "existing smoke tests (smoke.js, variants_test.js)", **no test files existed in this project** before this audit. The names were honored:
`tests/smoke.js` and `tests/variants_test.js` now exist as described, built from scratch.

**Current results: 88 PASS · 0 FAIL · 0 KNOWN-BUG**, every audited bug is fixed; the former KNOWN-BUG tests now run as permanent regression guards.

Covered: boot & profile init · maze solvability (20 seeds) · idle sim with live AI ·
draw-path smoke · asset references · movement physics & wall containment · pause gate ·
A\* contracts (start-node inclusion, adjacency, 2×2 footprint, trap penalty) · economy math ·
perm-perk math · tier table · maze growth brackets · profile migration · hotbar/backpack ·
sell pro-rata · all 5 variant behaviors · mine trigger/stun · **full keyboard-driven
run-to-win** · 5-win meta progression (score curve, tier-up, maze growth) · death flow &
score floor · shop purchase lifecycle · exit detection · **mid-run save → process restart →
restore integrity** · corrupted-save fallback · meta save round-trip · clearProgress ·
per-profile run-save isolation · achievement thresholds/composites/persistence/popup.

**Gaps (not reachable headlessly, or not yet written):**
1. **Pixel correctness**, canvas is a no-op proxy; needs Playwright screenshot tests.
2. **Audio behavior**, crossfades, proximity gain, noisemaker loop (only *references* are tested).
3. **Touch input**, joystick math, multi-touch, fire/interact buttons, scroll-protection on shop cards.
4. **DOM UI flows**, shop/backpack/profile-form interactions (stubs don't parse innerHTML).
5. **Secret doors**, open/close cycle, blocked-close retry, Bruiser interplay (only incidentally exercised by idle sim).
6. **Slayer 3-hit kill, blink safety guarantee, vault loot distribution**, unit-testable, not yet written.
7. **Real-browser timing**, rAF throttling in background tabs, `visibilitychange` save trigger.
8. **Long-horizon fuzz**, hundreds of randomized runs watching for memory growth / state corruption.
