# Line of sight

Status: **built** on 10 Dec 2026 (branch `line-of-sight`), from the decisions below. "Hardcore" is Ironman.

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

## As built

All in `labyrinth.html`, block "LINE OF SIGHT" above `drawFog`.

- **Rays.** `losUpdate()` runs at the top of `drawAll()`. It casts 720 rays from where he stands (`losCast`, a walk over the tile grid) and 360 from each of four points 0.2 tiles around him. Five lit shapes at one fifth strength each give a shadow a soft edge that widens with distance. A point that would be inside a wall falls back to his centre.
- **Lit shape.** Each cast is the sight polygon plus every wall tile a ray stopped on (so the wall in front of him is lit, whole). It is drawn at 6 pixels per tile on a small canvas, multiplied by the distance fade (full to 4 tiles, then 0.74, 0.48, 0.22, 0 at 8), and scaled up onto the fog canvas, which is what makes the edges smooth. Light bonuses (`fogBonus`) add to both radii as before, and the zoom is unchanged.
- **Hidden things.** The fog canvas is opaque wherever he cannot see, so items, mines and projectiles need no code of their own. A Minotaur's sprite is taller than its tile, so `drawAll` asks `losSeesBody(E.rx,E.ry,0.85 tiles)` and skips one with no floor in sight (its horns would show over a lit wall otherwise).
- **Memory.** `_seen` (one byte a tile: 0 never, 1 floor, 2 wall, as it was when he saw it) is filled by the centre rays, painted on the fog as a dark grey plan (`LOS_MEM_FLOOR`, `LOS_MEM_WALL`, a dim amber square for a seen exit), reset by `initGame` and saved with the run (`seen` in the run save). A wall broken out of sight stays a wall in the plan until he sees it again. `losMemoryOn()` is false in Ironman.
- **Old light.** It is now the EASY difficulty, chosen when a game begins (`docs/DIFFICULTY.md`). The SIGHT switch and `toggleSight` are gone. The old round light is untouched code (clear to 5, black at 8, nothing hidden).
- **Unchanged on purpose.** Sixth Sense still shows enemy mines through the dark, Hunter's Eye still points, the danger warnings and sound are by walking distance. In Hunter Mode the sight is cast from the Minotaur he controls.
- **Cost** on a phone sized Chromium: about 0.13 ms for the rays and 0.3 ms for the fog per frame.
- **Tests.** `tests/line_of_sight.test.js` (7).

## Tuning knobs

`LOS_INNER_TILES` (4), `FOG_OUTER_TILES` (8, also the zoom), the fade stops in `_losRenderMask`, `LOS_SOFT_OFFSET` (shadow softness), `LOS_MASK_PX` (edge blur: lower is softer), the two memory greys.

## Not built

- Daily and Endless use the new sight like everything else. **Hunter Mode has no fog at all**: the Minotaur is the hunter, so `drawFog` paints nothing and `losSees`/`losSeesBody` answer true while `hunterMode` is on (test `tests/hunter_no_fog.test.js`).
- A Minotaur half round a corner is drawn whole; the fog hides the part over dark floor.
- The fade and the greys have only been judged in a desktop browser at phone size.
