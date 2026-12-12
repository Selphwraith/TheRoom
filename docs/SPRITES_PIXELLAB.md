# Sprites from Pixellab

The game reads Pixellab's **spritesheet export** directly. Any frame count, any
canvas size, 4 or 8 facings. A character with no Pixellab sheet keeps drawing its
old 4×4 sheet (`sprites/player.png`, `sprites/minotaur.png`, ...), so sheets can
move over one at a time.

## Adding or replacing a character

1. In Pixellab, make the character (8 directions, low top-down) and its
   animations. Name the rows plainly: `Walk`, `Idle`, later `Attack`, `Death`...
2. Export the **spritesheet** (a ZIP with one PNG and one JSON).
3. Put the ZIP in `pixellab/`. Pixellab's own file name is fine.
4. Run `node scripts/import-pixellab.js` and commit what it changed.

The importer writes `sprites/px/<id>.png` and `sprites/px/sheets.js` (generated,
never edit by hand). Delete a ZIP and re-run to go back to the old sheet.

## File name → game id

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

## What the game plays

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

## `pixellab/config.json` (all optional)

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

## The code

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

## Not done yet

- No hurt row for the player and no stunned row for the Minotaurs (a stunned
  Minotaur idles under the yellow flash). The Tactician's dynamite and a
  Minotaur defusing a mine have no animation.
- Minotaurs path along tile edges, so diagonal facings show on corners, on the
  Bruiser's charge and in Hunter Mode, not on straight runs.

## Trap art
Trap pieces (the sword, the spiked hinge door, the vent, the boulder, flagstones, plates and statues) are not characters. Their zips go in `pixellab/traps/`, and `python3 scripts/import_trap_art.py` copies each 8 view strip to `sprites/traps/` (no WebP step). See `docs/TRAP_ROOMS_DESIGN.md` sections 19 and 24.

## Item icons (hotbar, backpack, stash, merchant, floor items)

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

## Minotaur heads

`sprites/icons/head_minotaur.png` (the classic), `head_bruiser`, `head_scout`, `head_blind`,
`head_tactician`: 32x32, the head of each kind, cut from its own front-facing idle frame by
`python3 scripts/make_head_icons.py` (run it again after an import, then `scripts/make_webp.py`
is not needed for these). `headHTML(kind,px)` gives the `<img>` (pixelated, emoji in `alt`);
`HEADS[kind]` holds the loaded image for canvas drawing. They stand in for the old emoji in
the top bar roster, the Hunter class cards and the replay.

## After an import: WebP
Run `python3 scripts/make_webp.py` after `import-pixellab.js`. It writes a lossless `.webp` beside each sheet (a third of the size); the game loads that first and the sheets are fetched lazily (`docs/LAZY_LOADING.md`). A test fails if a WebP is older than its PNG.
