# Line of sight (design, not built)

Status: decided with Alex on 10 Dec 2026. **No code until he says "go".** A Fable job (rendering, enemy visibility and balance).

## What it is

Walls block sight. You see well close by, the light fades steadily to black, and a wall hides everything behind it. Looking around a corner, the light spills round it with a soft edge. It should feel scary: you hear the Minotaur long before you see it.

Today the light is a flat circle (clear to 5 tiles, black at 8, `drawFog`, `FOG_INNER_TILES` and `FOG_OUTER_TILES`) and you see through walls inside it.

## Decisions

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

## How it would be built (outline)

1. **Visibility.** Rays from the player over the tile grid (a grid walk, so cheap), stopped by walls. Done at low resolution, then scaled up with smoothing and a slight blur for the soft edge. The wall that stops a ray is lit, so you see the wall in front of you, not a black hole.
2. **Fade.** The distance gradient (4 clear to 8 black) multiplies the visibility, so it is smooth in both directions.
3. **Memory.** A per run grid of seen tiles, drawn dark grey under the fog. It is cleared at the start of a run, saved and restored with the run, and not used in Ironman.
4. **Entities.** Minotaurs, items, mines and projectiles are drawn only where the visibility is above a small threshold, fading in and out with it rather than popping.
5. **Toggle.** A setting while it is tuned (new sight or the old circle), so the two can be compared on a phone. Alex decides later whether it stays.

## Things to watch when building

- The danger warnings and sound range are by walking distance and are separate from sight: do not change them. Retune the numbers only after playing.
- The Scout fires on a clear shot, so it already uses line of sight: the new sight should agree with it.
- Daily, Endless and Hunter modes: default to the new sight unless Alex says otherwise.
- Phone cost: the ray pass and the blur must stay well inside a frame on a mid range Android.
- `docs/ARCHITECTURE.md`, `FEATURES.md` and `docs/TUTORIAL.md` change in the same commit.

## Open

- Which existing mode is "hardcore": Ironman is assumed here.
- The exact steepness of the 4 to 8 fade (to tune by eye on the phone).
