# HORNFALL: Steam release plan

Status: Step A (PC polish) built 13 Dec 2026, see `docs/PC_POLISH.md`. Steps B and C are design only. Decided by Alex 13 Dec 2026: the name is Hornfall everywhere, the view stays square, Windows only for 1.0.

## 1. What the PC check found

Checked in Chromium at 1280 by 720, 1920 by 1080, 2560 by 1440 and 3440 by 1440 (ultrawide).

Works:
- The title screen, profile creation, tutorial prompt and a live run all load and play at every size. No script errors.
- The playfield is a square that scales with the window (about 580 px at 720p, 948 px at 1080p, 1300 px at 1440p). The HUD and hotbar stay inside it.
- Keyboard play is complete: WASD or arrows, E, F or space, I, Esc, 1 to 5, mouse click to aim and fire.

Gaps (each one is covered in the plan below):
1. **No settings screen.** No volume sliders, no fullscreen button, no controls list. Steam players expect these.
2. **No controller support.** The game has no gamepad code at all.
3. **The desktop window opens 1000 by 1080.** That is taller than the usable height of a 1080p monitor, so the bottom is cut off until the player maximises it.
4. **Touch wording on PC.** The title screen says "tap to begin".
5. **Saves are browser storage inside the app.** Steam Cloud cannot see that, so a player who changes PC loses progress.
6. **No Steam hooks.** 62 achievements exist in the game but Steam does not know about them.
7. **The Windows build is an installer or a portable exe.** Steam wants the plain unpacked game folder instead.
8. **The square view leaves wide empty bars on widescreen.** This works, but looks plain on an ultrawide.

## 2. The plan, in order

### Step A: PC polish (one build, Fable)
- Window: open maximised, remember the size, F11 and Alt+Enter toggle fullscreen, plus a fullscreen switch in the new settings screen.
- Settings screen from the title screen and the pause menu: master, music and effects volume, fullscreen, a controls list, and a reset for the tutorial hints. Saved per machine, not per profile.
- Copy pass: "tap to begin" becomes "press any key" on PC. Touch only prompts stay on phone.
- Widescreen: keep the square view, and frame the empty sides with the splash art, darkened. A wider view would change how much of the maze a player sees, which is a design call for you (section 4).
- Gamepad support through the browser Gamepad API: left stick to move, a face button to interact (hold), a button to fire, right stick to aim, a button for the pack and one for pause, menus by d-pad and A. This also covers Steam Deck.
- Tests for each, at 1280 by 720 and 1920 by 1080.

### Step B: Steam hooks (one build, Fable, after A)
- A Steam layer in the desktop shell using a Node Steamworks wrapper in the main process, with the game talking to it through a small safe bridge (the window keeps context isolation and the sandbox on). The game must still run with no Steam present, so the web version, the phone app and tests are unaffected.
- Achievements: each of the 62 ids maps to a Steam achievement name. Ids never change, so the table is permanent. Unlock calls are sent when the game's own achievement code fires.
- Steam Cloud: the main process mirrors each profile's save to a JSON file in a fixed folder, and loads it back at launch. Steam Auto-Cloud is then pointed at that folder. Rule for a clash between two machines: the profile with the higher total escapes wins, and the other is kept as a backup file rather than deleted.
- Overlay (Shift and Tab) turned on, and rich presence kept simple ("Escape 42, Depth 3").
- Packaging: add a build that outputs the unpacked Windows folder for Steam, and keep the installer and portable exe for itch.io.
- A `steam_appid.txt` only for local testing, never shipped.
- Candidate wrapper libraries exist for Electron, but their upkeep varies. I will test the current options when this is built and pick one that works with Electron 33.

### Step C: Store work (you, with me drafting)
- Store page text: short and long description, tags, system requirements, the mature content questionnaire. I can draft all of it.
- Art: a set of capsule and header images in the sizes Valve lists, plus screenshots and ideally a short trailer. I will read the exact current list from the Steamworks checklist when we get there. The existing splash art is a good base.
- Privacy and support pages: one paragraph each, hosted on your GitHub Pages. The game collects nothing and keeps saves on the player's machine (and in Steam Cloud once Step B is built).
- Price and regional pricing: your call.

## 3. Steam's own timeline

These come from Valve's Steamworks documentation (partner.steamgames.com), read on 13 Dec 2026.

- **Join Steam Direct:** identity, tax and bank details, and a **$100 fee per game** (not paid from Steam Wallet).
- **30 day wait** between paying the fee and being allowed to release.
- **Coming Soon page live for at least two weeks** before release.
- **Store page review:** typically 3 to 5 business days. Submit at least 7 days before you want it live.
- **Build review:** typically 3 to 5 business days. Plan for 7. The store page must be submitted before the build.
- Once the release date is within 14 days of a live Coming Soon page, it cannot be changed without contacting Valve.

Realistic earliest release if you pay the fee soon: about 5 to 6 weeks from the day you pay, mostly waiting rather than working. **The 30 day clock starts when you pay, so paying early costs nothing but the $100 and saves a month.** The app ID Valve gives you is permanent for that game, so settle the name first.

## 4. Decisions for Alex

1. **Pay the $100 now?** Starts the 30 day clock. Needs your tax and bank details, which I cannot enter for you.
2. **Game name on Steam.** "The Labyrinth" is generic and may clash with other listings. A subtitle helps search.
3. **Widescreen:** keep the square view with framed sides (default), or show more of the maze on wide screens. More view makes the game easier and changes the fog tuning.
4. **Platforms:** Windows only for 1.0 (default). Mac needs an Apple machine to build, Linux could follow later.
5. **Price.**

## 5. Order of work

1. Play-test and tune the pressures (yours, in progress).
2. Step A, then Step B. Each its own branch off `origin/main`, Fable jobs.
3. In parallel: I draft the store text and privacy page (Sonnet jobs), you pay the fee and start the store page.
4. Friends test: a Windows build through Steam's beta branch or a Steam key.
5. Coming Soon page up, then build and page review, then release.

## 6. Not verified

- Gamepad, Steam, Cloud and the overlay are not built, so none of it has been tried.
- The PC check was in Chromium, not inside the Electron window or on a real 4K screen.
- Steam's rules can change. Re-read the Steamworks release checklist before paying.
