# HORNFALL: difficulty

Status: EASY and NORMAL built 13 Dec 2026 on branch `xray`. HARD is an idea only.

## What it is and why
The pause menu used to have a SIGHT switch between the new sight (walls block it) and the old round light. Alex asked for that switch to go and become a choice made when a game begins.

## As built
- **NORMAL** (recommended, shown first): walls block sight. The game as designed.
- **EASY**: the old round light. Walls hide nothing inside it.
- Asked once, the first time the title's start button is pressed on a profile that has not chosen, before the headphones card and the tutorial offer. NEW GAME clears it and asks again.
- Kept on the profile as `difficulty` (`easy` or `normal`). `losOn()` reads it.
- **Ironman and the Daily are always NORMAL**, whatever the profile says, so their boards are fair.
- A game that began before this existed is not asked: it gets EASY if that machine had the old round light switched on, else NORMAL.
- SETTINGS, GAME tab shows a line: DIFFICULTY: NORMAL, CHOSEN AT NEW GAME. It is not a button.
- The leaderboard marks a score made on EASY with the word EASY.
- On EASY the shop does not sell X-RAY and no SEEING STONE is laid (walls hide nothing, so both would do nothing).

## Rules to remember
- Ask `losOn()` whether walls block sight. Never read the old `labyrinth_sight` key: it is read once, in `difficultyChosen`, to place an old game.
- A test that wants the round light sets `_losOn=false`; `_losOn=null` goes back to the profile's choice.
- A new mode with its own leaderboard should force NORMAL in `losOn()` the way Ironman and the Daily do.

## Decisions
- The switch is removed from the menus (Alex, 13 Dec 2026).
- Default NORMAL, EASY is the old sight (Alex).
- EASY keeps full gold, score and achievements. Only the leaderboard is marked.

## Not built or open: HARD
Three candidates, in the order I would pick them.
1. **Tunnel sight.** He sees only the way he faces: a cone ahead of about 120 degrees, plus one tile all round. What is behind him is dark until he turns. It makes sound matter more, which is the direction asked for, and nothing else in the game does this. Cheap to build on the ray caster.
2. **No memory.** Seen tunnels do not stay as a grey plan. This is Ironman's rule, so it would make HARD feel like Ironman with saves.
3. **A shorter light.** Bright for 3 tiles and black at 6 instead of 4 and 8. Simple, but it is FADING LIGHT again.

Also open: whether HARD should pay more gold or score, and whether EASY should pay less.
