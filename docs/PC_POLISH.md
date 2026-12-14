# HORNFALL: PC polish (Steam plan, Step A)

Status: built 13 Dec 2026 on branch `pc-polish`. Step B (Steam hooks) is design only, see `docs/STEAM_DESIGN.md`.

## What it is and why
Hornfall was made for a phone first. A Steam player expects a settings screen with volume, a window that fits the screen, a controller that works, and words that fit a mouse. This build adds those and changes no rule of the game.

## As built

### Settings screen
- Opened from the title menu (SETTINGS) and from the pause menu, which is Esc on a PC, the ☰ button on a phone and START on a controller. Esc, DONE, or B on a controller closes it. Opened from pause, it returns to pause.
- Four tabs.
  - **SOUND**: MASTER, MUSIC, EFFECTS and YOUR STEPS, each 0 to 100 in steps of 5. All start at 100, so nothing sounds different until a slider is moved. YOUR STEPS changes only what the player hears of his own footsteps; the Minotaur's steps follow EFFECTS, and what the Minotaur hears is never changed.
  - **Walking beat**: his footsteps come once per stride of ground really covered (`walkBeat`, one tile, lengthened by a speed boost so taps are never closer than 140 ms), not once per tile edge crossed. Before, diagonal walks and wobbling over a tile edge tapped in quick bunches. A step sound is a two part heel and toe recording about 0.4 s long, so a step sounds like two close taps by design.
  - **CONTROLS**: a touch list on a touch screen, then keys and controller side by side.
  - **GAME**: UI SIZE (phones), AIM LINE (moved here from the pause menu, same ids), a DIFFICULTY line (the SIGHT switch became the difficulty choice, see `docs/DIFFICULTY.md`), FULLSCREEN (hidden on a phone), and SHOW THE FIRST RUN TIPS AGAIN, which clears `labyrinth_tutorial_seen`.
  - **INFO**: the name, the version (`GAME_VERSION`, kept equal to `desktop/package.json` by a test), where saves are kept, HOW TO PLAY, and DIAGNOSTICS (moved from the pause menu).
- Kept per machine in `labyrinth_settings`, not per profile.
- The pause menu is now CONTINUE, HOW TO PLAY, SETTINGS, QUIT TO TITLE.

### Sound buses
`masterGain` is the only node wired to the speakers. `sfxGain` and `musicGain` feed it. Every effect, the Minotaur's proximity sound and the stand-in sounds go to `sfxOut()`. Music keeps its base level of 0.35 (`MUSIC_BASE_GAIN`), multiplied by the MUSIC slider.

### Controller
A standard-layout pad is read once a frame (`gpFrame`, `gpStep`). It calls the same functions the keys and the touch buttons call.

| Button | In a run | In a menu |
|---|---|---|
| Left stick or d-pad | Walk | Move the gold ring |
| A | Interact, held like E | Press the ringed button |
| B | Cancel a hold | Back, close or cancel |
| X or right trigger | Use the weapon | |
| Right stick | Aim a ranged weapon | Scroll |
| LB and RB | Previous and next filled hotbar slot | |
| Y | Open the pack | |
| START | Pause | Resume, from the pause menu |

- The ring finds its buttons by looking at the page (`gpTargets`): every button and input, plus anything that sets a pointer cursor, that is on screen and has nothing in front of it. No screen had to be listed by hand, so a new screen works without extra code as long as its buttons are real buttons or set `cursor:pointer`.
- B looks for the BACK, CLOSE, DONE or CANCEL button of the screen on top, even when it is scrolled out of sight (`gpBackBtn`).
- On a slider, left and right change the value.
- While a controller is in use the HOLD prompts read HOLD Ⓐ and HOLD Ⓧ. Moving the mouse or pressing a key puts the key names back and hides the ring.
- Hunter Mode reads the stick too.

### Window (PC app)
- Opens 1280 by 800 at most, sized to the screen, then maximised. It used to open 1000 by 1080, which is taller than a 1080p screen can show.
- Size, place, maximised and fullscreen are kept in `window-state.json` beside the saves and restored next launch, if that place is still on a connected screen.
- F11 and Alt with Enter toggle fullscreen.
- `desktop/preload.js` gives the page one object, `window.hornfallDesktop` (fullscreen and quit). The page is still sandboxed with no Node access.
- QUIT GAME on the title menu, last in the list (`quitGame`): the PC app closes; in a browser, where a page cannot close itself, it tries and then shows THANKS FOR PLAYING with BACK TO THE GAME. **Not in the phone apps** (`inPhoneApp`, Capacitor native): a phone app is left with the home gesture, Apple's guidelines say an app must not quit itself, and Capacitor's exit does nothing on iOS. The pause menu's QUIT TO TITLE is separate.

### Wide screens
The board stays square. On a screen with a mouse that is 4 to 3 or wider, the splash art, blurred and dimmed, fills the sides. The sides are free for something else later.

### Words
Where the phone says TAP, a PC says CLICK (contracts, stash, pack, level up, the tutorial skip). Any key leaves the splash screen.

## Rules to remember
- Anything that plays a sound connects to `sfxOut()` or to a music slot, never to `audioCtx.destination`. A test checks that only `masterGain` does.
- A new menu button must be a `<button>` or set `cursor:pointer`, or a controller cannot reach it.
- A new way out of a screen should be a button labelled BACK, CLOSE, DONE or CANCEL so B finds it.
- Anything new that asks "is he moving" must count `GP.moving` beside `JOY.active` and the keys.
- A new HOLD prompt reads `holdKey` or `holdFire` when it is shown, not once at load.
- The game must run with no `window.hornfallDesktop`: the web page, the phone app and the tests have none.
- `SETTINGS_KEY` is per machine. Do not move volume into the profile.

## Decisions
- Square view kept on wide screens (Alex, 13 Dec 2026).
- Windows only for 1.0 (Alex, 13 Dec 2026).
- Sight, aim line, UI size and diagnostics moved from the pause menu into SETTINGS (Alex asked for one settings menu, 13 Dec 2026).
- No key rebinding in 1.0.

## Not built or open
- **The splash art has "tap to begin" painted into it.** Code cannot change that. A PC needs the art without those words, or with "press any key".
- Maximise could not be checked here (the test screen has no window manager). Fullscreen, the saved window state, the bridge and QUIT were checked in the real app on Linux, not on Windows.
- No real controller was used. The checks fed a made-up standard pad to Chromium. An Xbox pad should match; other pads may map differently. Steam Input can remap them once the game is on Steam.
- Steam Deck: it has a touch screen, so the phone's touch buttons may show beside the controller. Not checked.
- No rumble.
- Text entry (a profile name) needs a keyboard. On Steam Deck the Steam key and X opens one.
- The profile list has per-profile buttons that were not each tried with a controller.
