# Tutorial

A guided first play on a small hand-built map. Five lessons, one room each, ending with one
Classic Minotaur at Tier I. Code: the `TUTORIAL` block above `initGame()` in `labyrinth.html`.
Tests: `tests/tutorial.test.js` (played with the real movement, pickup, fire and defuse code).

## How a player gets in

- The first time the start button is pressed on a device, `showTutorialOffer()` shows a card:
  wear headphones, then PLAY THE TUTORIAL or SKIP, START PLAYING. Either answer sets
  `labyrinth_tutorial_seen` in localStorage, so the card shows once.
- The title screen always has a TUTORIAL button (`tutorialBtnHTML()`).
- The banner has a SKIP button (two taps). Quit in the pause menu also leaves.

## The lessons (`TUT_MAP`, `tutorialTick()`)

| Step | Room | The player must | Then |
|---|---|---|---|
| 1 | Start | walk to the glowing ring | gate 1 opens, a bow appears |
| 2 | Bow | pick up the bow, face the target, shoot it | a miss gives the bow back; a hit opens gate 2 |
| 3 | Mines | pick up the mine and set it, then defuse the practice mine in the one-wide passage | the key appears |
| 4 | Key | pick up the key | gate 4 opens |
| 5 | Minotaur | walk in (the door shuts behind), stun the Classic or slip past it, reach the exit | the end card |

In step 5 the banner follows what the Minotaur knows: not noticed, has the scent, stunned, up
again. The first two of those lessons freeze the world (`_tutHold`, `tutorialFrozen()`): the player
and the Minotaur stand still until he taps CONTINUE or presses Enter, once per lesson. A dotted line shows its path (yellow while it wanders, red once it has the scent). A
bow and a mine are laid out, and come back if the player has nothing left.

The end card names the four other kinds in one line each (Scout, Bruiser, Tactician, Blind One).

## Rules

- **Isolated mode** (`tutorialMode`), like the Endless Siege: `startTutorial()` snapshots score,
  tier, runs and gold, and `_tutRestore()` puts them back. Nothing is written to the profile,
  the run cannot be suspended, achievements do not count, and there is no reward.
- **Nobody dies.** `killPlayer()` hands over to `tutorialCaught()`: back to the start of the
  room, the Minotaur back in its corner with no scent, the practice mine back in place.
- The map is carved over a normal `initGame()` world, so the grid keeps its usual size. A new
  mode gate that lists `endlessMode` should list `tutorialMode` too.
- Banner text uses touch wording on a touch device and key names otherwise (`isTouchDevice`).

## Not built

- First-time tips inside real runs (first danger label, first locked exit, first enemy mine).
- Sound captions for players who cannot hear the game.

## Sight
The tutorial uses the line of sight like a normal run. The room 2 toast now reads "WALLS HIDE WHAT IS BEHIND THEM. LISTEN FOR WHAT YOU CANNOT SEE." (the old line shows with the old round light).
