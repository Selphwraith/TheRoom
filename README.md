# Hornfall

A maze roguelite where a Minotaur that thinks hunts you. One HTML5 canvas file: open `labyrinth.html` in a browser. Live at selphwraith.github.io/TheRoom/labyrinth.html. Also a PC app and an Android app.

**The whole design is in one file: [`docs/HORNFALL_MASTER.md`](docs/HORNFALL_MASTER.md).** Search it for a system's `### NAME` heading and read only that chapter.

## Where things go

| Folder | Drop here |
|---|---|
| `sounds/` | sound effects and music (mp3) |
| `sprites/` | art (png, webp) |
| `pixellab/` | Pixellab spritesheet zips, then `node scripts/import-pixellab.js` |
| `video/` | the opening video |
| `store/` | store pictures |

`labyrinth.html` and `splash.jpg` stay at the root (the web address and the page need them there). `desktop/` is the PC app, `mobile/` the Android app, `scripts/` the tools, `tests/` the test suite.

## Tests

```
node tests/runner.js          # everything, about five minutes
node tests/runner.js sound    # only test files with "sound" in the name
```

Node 18 or newer, nothing to install.
