# Aiming

How a ranged weapon (bow, crossbow, stun bow, stun crossbow, Slayer) is aimed, and the aim line.
Test: `tests/aiming.test.js`.

## Where a shot goes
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

## The aim line
`drawAimLine()` (called before the player is drawn, under the fog) draws a dotted line along
`aimAngle()`. `aimTrace(angle, def)` flies the shot without firing it, with the same step
(`T*0.32`) and the same tests as a real projectile (`projBlocked`, `projEnemyAt`), so what the
line says is what the arrow does.
- It ends in a dot at the first wall, or an open ring at the weapon's range.
- It turns **red**, with a ring on the Minotaur, when the shot would hit one he can **see**
  (`aimSeesEnemy`). One he cannot see is passed over, so the line never tells what the dark holds.
- It is dimmer while the weapon reloads. Not drawn in Hunter Mode.
- Pause menu: `AIM LINE: ON / OFF` (`#pbAim`, stored in `labyrinth_aim_line`).

## Rules that changed, and those that did not
- A player's shot can now fly at any angle, so it may not slip diagonally between two walls that
  touch at a corner (`projBlocked`). One open side lets it pass.
- Range, stun time, reloads, shot counts and damage are as they were. The Minotaur's own shots
  are untouched (no corner rule for them). The Daily Gauntlet uses the same aiming for everyone.

## Rules to remember
- Anything that fires a player's ranged weapon calls `playerFire(angle)`, never `fireProjectileAngle` directly.
- A change to how a projectile flies or hits goes in `projBlocked` / `projEnemyAt`, so the line stays true.
