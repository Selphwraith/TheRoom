# Opening video

Built. The 90 second Hornfall cinematic plays before the profile screen and can be skipped at any time.

## When it plays
- After the first tap, click or key on the splash, before the profile screen and the title menu.
- Setting **OPENING VIDEO** (SETTINGS, GAME tab, kept on this machine): ALWAYS (the default), FIRST TIME ONLY, or OFF. The cycle button is `setIntro`; the value is `SETTINGS.intro`, and `SETTINGS.introSeen` remembers it has played once.
- Once per visit: after it plays (or is skipped) it does not play again until the page or app is reopened.
- Ironman, the Daily and every other mode are untouched: the video is part of starting the game, not of a run.

## How it is skipped
- A tap anywhere (phone), a click, any key except a modifier, an F key or Alt with Enter (so F11 and fullscreen still work), any controller button, or the SKIP box at the bottom right. The words say TAP TO SKIP on a touch device, SKIP, CLICK OR ANY KEY elsewhere.
- Nothing skips it for the first 0.6 s, so the tap that began it cannot also end it.
- If the file is missing, cannot play, errors, or has not started within 15 s (no network), the game carries on to the profile screen by itself. A video that is playing is never cut off.
- It pauses when the page is hidden and resumes when it is shown again.

## Sound
- The video carries its own sound at the MASTER volume. The menu music does not start until the video ends or is skipped, then starts as it always did.

## The file
- `video/hornfall_intro.mp4`: 1280 by 720, H.264 and AAC, 24 fps, 15.7 MB, header first (`faststart`) so it starts before it has all arrived. The original export was 64 MB and is not in the repo. Re-encode with: `ffmpeg -i ORIGINAL.mp4 -c:v libx264 -preset medium -crf 27 -maxrate 2200k -bufsize 4400k -profile:v high -pix_fmt yuv420p -c:a aac -b:a 96k -ac 2 -movflags +faststart video/hornfall_intro.mp4`.
- The page names no source for it and does not preload it (`preload="none"`, `src` set only when it plays), so the splash and menu load exactly as before. `scripts/build-www.js` copies `video/` into both app bundles (PC and phone); the phone package grows by the file's size.
- Each new version of the file stays in git history, so replace it sparingly.

## Checked
- Real PC app on a virtual screen: it plays at 1280 wide, the menu music stays quiet, Space skips, the profile form follows. Not checked by a person: a phone, a controller, Windows, the sound mix.

## Not done
- Subtitles and a chapter or "watch again" entry in INFO. Say if wanted.
