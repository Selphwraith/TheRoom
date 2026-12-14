# Lazy loading

The game downloads what it needs when it needs it, so the title screen is light on a weak signal.

## What loads when (measured in a phone sized Chromium, fresh cache)

| Moment | Before | Now |
|---|---|---|
| Title screen, before any tap | about 18.8 MB (6.8 MB splash, every sprite sheet) | about 1.4 MB |
| First tap (sound starts) | 8.3 MB (all 18 sounds at once) | 1.4 MB of effects, then the menu music (2.7 or 3.4 MB, whichever is next in its pool) |
| A run starts | nothing new | the game music (3.4 or 4.4 MB), then the danger music (3.5 or 3.6 MB) once that is in, the sheets of the weapons in that maze (about 0.4 MB) |
| A new Minotaur kind turns up | nothing new | its sheet, 0.4 to 0.6 MB, once |

## How

- **Title picture.** `splash.jpg`, 1920 wide, 0.41 MB (art updated 13 Dec 2026). The 6.8 MB `splash.png` is in git history.
- **Sprite sheets (`PX` in `labyrinth.html`).** `PX.register` only records a layout. `PX.want(id)` downloads the picture, once. `PX.ready(id)` asks for it too, so anything that is about to be drawn is fetched even if nothing warmed it.
  - Boot (`loadSprites`) asks for `player` and `minotaur` only.
  - `pxWarmRun()` runs about once a second during play (`pxWarmTick` in `update`) and asks for the sheets of what is in the maze: each Minotaur kind there (plus `bruiser_charge`, `tactician_bomb`), the weapons he carries and the weapons lying on the floor (plus their `_set` sheets and `player_dig`).
  - Until a sheet lands the drawn shape shows, as it always did for a missing file.
- **WebP.** `scripts/make_webp.py` writes a lossless `.webp` beside every `sprites/px/*.png` (a third of the bytes, every pixel the same). The game tries the `.webp`, then the `.png`. `sprites/px/webp.json` records which PNG each WebP came from and `tests/lazy_assets.test.js` fails if one is out of date. **After every `import-pixellab.js` run: `python3 scripts/make_webp.py`.**
- **Old 4x4 sheets (`sprites/*.png`).** Only a stand-in. `askOldSheet` fetches one only if its id has no Pixellab sheet or that download failed.
- **Sounds.** `loadSound(name)` fetches and decodes one file, once. `initAudio` loads the small effects first, then the music track that is wanted now. The other tracks are fetched the first time they are played (`startMusicTrack`), and the track that was playing fades out straight away. The music has pools and a cap of two decoded tracks at once: see `docs/SOUNDS.md`, Music.
- **Item icons** (`sprites/icons`, about 60 KB in all) still load at boot.

## Rules

- A new sheet needs nothing extra: register it through the importer and it is lazy. If something must show the instant it appears, call `PX.want(id)` a moment earlier.
- A new sound goes in `SOUND_FILES`. If it is music or over about 1 MB, add its key to `SOUND_MUSIC` so it waits its turn.
- To remake the title picture: put the full size art at `splash_source.png`, run `python3 scripts/make_webp.py`, delete the source.

## Known limits

- On a very weak signal the first sight of a new Minotaur kind can be the drawn shape for a moment.
- The game music starts a few seconds into the first run on a slow connection (silence until then, not the menu track).
- The first mp3s are not re-encoded; the four newer ones are about 135 kbps.
- Back at the title after a run, the title track is decoded again (the cap of two), so it can start a moment late.

## The opening video
`video/hornfall_intro.mp4` (15.7 MB) is not fetched by the page: the `<video>` has no `src` and `preload="none"`, and the file is asked for only when the intro plays after the first tap. `tests/opening_video.test.js` holds this.
