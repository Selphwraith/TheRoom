# UI size on phones

Pause menu, **UI SIZE**: Normal, Large (the default on a touch device), Extra Large. Kept per device (`labyrinth_ui_size` in localStorage). A PC is never changed.

## What scales

- **Text, chips, menus** by the chosen size (`--uiz`: 1, 1.25, 1.4): toasts, the tutorial bar, pause, merchant, achievements, profiles, leaderboard, level up, end screens. The status bar and the chips over the map stop at 1.25 so they do not eat the map.
- **Thumb controls** (`--ui`): joystick, fire, interact, hotbar slots. `uiFit(want, W, free)` picks the biggest size that fits in the height left once the title, status bar and map are on screen. It tries two arrangements (hotbar across the full width above the controls, or beside the fire column as before) and steps down by 0.05 until one fits.
- **The map, the fog and the art never scale.** The title, status bar and map centre in the space above the controls (`--ctl`), so the thumbs no longer sit on the bottom of the map when there is room.

## What Normal is

Exactly the old layout: the `html.uiS` class is off and none of the rules apply.

## Limits

- On a short screen (about 640 px tall) the controls cannot grow: text still does, and the map moves up as far as it can.
- The backpack panel keeps its slot size (48 px already); only its small text grows.

## Code

CSS block "UI SIZE on phones" at the end of the style sheet; `uiSizePref`, `uiFit`, `applyUiScale` (called from `resizeCanvas`), `cycleUiSize`; `JMAX` (joystick travel) follows `--ui`. Tests: `tests/lazy_assets.test.js`.

## Item names under the hotbar
The name of each item hangs under its hotbar slot (`#weaponHUD .wslot .wlabel`, absolute,
sized from the slot's own font size so it follows every UI size). A long name is drawn a little
smaller (`hotbarNameScale`, floor 55%) and `NOISEMAKER` is shortened to `NOISE` on the bar only
(`HOTBAR_SHORT`); the full name stays in the backpack, the merchant stash and the status bar.
Backpack and merchant slot names shrink a little for the longest names (`--lf`) so they stay inside the slot.
Test: `tests/replay_heads_names.test.js`.
