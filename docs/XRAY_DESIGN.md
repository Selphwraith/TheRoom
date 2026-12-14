# HORNFALL: X-ray sight

Status: built 13 Dec 2026 on branch `xray`. Alex's answers: X-RAY shows Minotaurs; the stone is a carried item; no unlock (a perk lasts one run and 250 gold is the gate); the names stand.

## What it is and why
Two ways to see past walls, which until now always blocked sight completely.
- A **bought upgrade** that shows faint shapes of what is behind walls.
- A **found item** that, for 10 seconds, removes the walls from his sight altogether.

Walls blocking sight is what makes the maze frightening, so both are kept dear: the upgrade is the most expensive perk in the shop, and the item is rare and brief.

## The bought upgrade: X-RAY (250 gold)
- A permanent perk like LANTERN, bought once. The dearest perk (ARMORER is 160 now).
- Inside his normal light radius, things behind walls show as faint grey shapes: **Minotaurs and items** (weapons, gold, key, the exit).
- The maze itself is not shown. Tunnels behind a wall stay as they are now: dark if never seen, dim memory if seen. He sees a grey horned shape moving, not the path it is on.
- Shapes are about 35 percent strength, grey, no colour, no detail. A Minotaur's kind cannot be told apart. Anything in true line of sight draws as normal.
- Reach is his light radius, so LANTERN and a torch extend it, and FADING LIGHT shrinks it.
- It does **not** show mines (that stays SIXTH SENSE, 150), hidden traps, or what is inside a sealed trap room.

## The found item: SEEING STONE (placeholder name)
- A one-use item that goes in the hotbar like a noisemaker. He chooses when to use it.
- For 10 seconds, sight ignores walls: everything inside his light radius draws fully lit, tunnels, items and Minotaurs, as if no walls stood between.
- This is the old round light the game already has, switched on for a moment, so it is cheap to build.
- Everything seen in those 10 seconds is added to his memory. When it ends, those tunnels turn to the usual dim grey memory, and sight goes back to normal, or to X-RAY shapes if he owns the perk.
- A thin bar counts the 10 seconds down. The last 2 seconds flicker so the end is not a surprise.
- Rare: at most one in a maze, in about 1 maze in 3. It counts as an item for FAMINE. In the Daily its place comes from the day's seed.
- Carried out of the maze unused, it is kept like any other device.

## How it meets the other systems
- **Ironman:** has no memory, so after the 10 seconds the tunnels go black again. The perk works the same there.
- **FOG OF MEMORY:** tunnels learned by the stone fade on the same clock as any other memory.
- **VEILED MINES, SIXTH SENSE:** unchanged. Neither X-ray shows mines.
- **Hunter Mode:** not offered. The Minotaur has no fog there.
- **The Blind One, sound:** nothing changes. X-ray is sight only and makes no noise for a Minotaur to hear.
- **Old round light setting (pause, SIGHT):** with that setting walls never block sight, so both do nothing. The shop says so and the stone does not spawn.
- **Save:** the 10 second clock is saved with the run.

## Sounds (stand-ins made in code until recorded)
- `xray_on`: a rising glassy tone when the stone is used.
- `xray_off`: the same falling, at the end.

## Decisions
- X-RAY shows Minotaurs as faint grey horned shapes (Alex, 13 Dec 2026).
- The stone is picked up, sits in the hotbar, is used when he chooses, and an unused one is banked in the stash like any item and can be brought into a later run (Alex).
- No unlock. Every shop perk lasts one run, so 250 gold each run is the cost (Alex).
- Names X-RAY and SEEING STONE kept (Alex).
- With the round light (EASY, see `docs/DIFFICULTY.md`) neither exists: X-RAY is not in the shop and no stone is laid.

## As built
- `xrayList()` works out what shows; `drawXray()` paints it on the fog layer, with the stone's countdown bar under the player. Strength `XRAY_ALPHA` 0.38, falling to about a third of that at the edge of the light.
- The stone: `WEAPONS.seeingstone` (`isSeeing`), used through `playerFire`. `_seeingMs` counts down in `seeingTick`; `seeingThrough()` tells `losCast` to let rays pass walls and remember them. It sells for 90 gold.
- It is laid by `seeingStonePlace`, which uses a hash of the finished maze and never the maze's own dice, so no existing maze or Daily changed. About one maze in three, never two, never in the tutorial.
- Run save key `sg`. Icon `sprites/icons/seeingstone.png` (drawn in code, replace at will). Sounds `xray_on`, `xray_off` are stand-ins.

## Rules to remember
- Anything new that should stay hidden from X-RAY must be left out of `xrayList()`. Mines and trap rooms are.
- A new way for sight to pass walls goes through `_losThrough` in `losUpdate`, not a second ray caster.
- Do not put `seeingstone` in `ITEM_TYPES`: that pool is rolled with the maze's dice.

## Build notes (from the design)
- One Fable job: it touches the sight drawing, the shop, item spawning and the run save.
- Tests: shapes only behind walls and only in radius; nothing for mines or sealed rooms; the stone's 10 seconds, the memory it leaves, Ironman, save and restore mid-use, FAMINE count, Daily seed.
- Rows to add to `docs/SOUNDS.md`, `FEATURES.md` and `docs/SYSTEMS_CHECKLIST.md` when built.

## Not built or open
- Not played by a person. Checked by tests and by pictures at phone size.
- FAMINE does not thin stones (it only thins gold and powerups, like every other item).
- The grey Minotaur shape is one drawn head with horns. A better silhouette could come from the sprite sheets.
- No real recordings for the two sounds.
