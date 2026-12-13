# Hornfall: Maze Roguelite, store listing kit

Everything to paste into Google Play Console and itch.io. Written December 2026 for the
rename from The Labyrinth to Hornfall. Items marked **TODO** need a decision or detail
only the owner has.

## 1. Names

| Where | Value | Limit |
|---|---|---|
| Google Play title | `Hornfall: Maze Roguelite` (24) | 30 characters |
| Play short description | see section 2 | 80 characters |
| App name under the icon (Android) | `Hornfall` (set in `mobile/capacitor.config.json`) | |
| Windows exe | `Hornfall-portable-<ver>.exe`, `Hornfall-setup-<ver>.exe` | |
| itch.io title | `Hornfall` | |
| itch.io short tagline | `A roguelite maze where the minotaurs hunt you by scent and sound.` | |

Pick the Play title before the first upload. Changing it later costs the search ranking
the listing has earned.

## 2. Google Play

**Short description** (80 characters max)

```
Escape a maze ruled by hunting minotaurs. Set traps, stay quiet, outsmart them.
```

**Full description** (4,000 characters max)

```
Something is hunting you, and it is smarter than you think.

Hornfall is a roguelite maze game where every run drops you into a fresh labyrinth with
minotaurs on your trail. They follow your scent, listen for your footsteps, cut off your
route to the exit, and learn how you play. Find the way out before they find you.

HUNTERS THAT THINK
- Five kinds of hunter, each with its own way of tracking you: relentless Classics that
  work as a pack, Bruisers that smash through walls, fast crossbow Scouts, the Blind One
  that hears every step, and Tacticians that mine your escape routes.
- The Warden remembers: the maze studies your habits and sends hunters chosen to counter
  them. Trap too much and it sends trap-wise hunters. Hide too long and it comes looking.
- Fog and line of sight mean you only see what your torch and the walls allow.

YOUR TOOLKIT
- Lay mines and camouflage them, ring a noisemaker to lure the Blind One, blast walls
  with dynamite, or dig your own path with a pickaxe.
- Knife, club, torch, bow, crossbow and stun bows buy you seconds, never safety.
- Pick up power-ups: haste, shields, shadow to wipe your scent, and blink to teleport clear.
- Open sealed treasure vaults and trap rooms for rich loot, at a price.

A ROGUELITE THAT GROWS WITH YOU
- Keep escaping and the maze grows larger while the hunters get faster and sharper.
- Spend gold at the merchant on one-run perks, take on contracts, and level up permanent
  upgrades.
- Past the fifth tier, thirteen escalating pressures twist the maze: fading light, moving
  exits, shifting walls, lockdown gates, a hound on your trail, famine and more.

MODES
- Daily Gauntlet: one shared maze each day, one attempt.
- Ironman: one life, no resume.
- Endless Siege: no exit, waves of hunters, survive as long as you can.
- Hunter Mode: play as the Minotaur.
- Local leaderboards, achievements and up to three player profiles.

PLAYS ANYWHERE
- Works fully offline once installed.
- No ads, no timers, no energy system.
- Touch controls with an analog joystick, or play with a keyboard on a larger screen.

Can you escape Hornfall?
```

**TODO:** the line "No ads, no timers, no energy system" is true today. Remove it if
you add ads or purchases later, and update the Data safety form at the same time.

**Category:** Games, then Action or Adventure. **Tags:** Roguelike, Maze, Offline, Single player.

**Keyword placement:** Google Play ranks on the title and the description text. The
description above already carries maze, roguelite, minotaur, labyrinth, traps, escape and
offline. Keep them if you edit.

### Graphics

| Asset | File | Notes |
|---|---|---|
| App icon 512x512 | `store/icon-512.png` | Centre crop of the new splash. |
| Feature graphic 1024x500 | `store/feature-graphic-1024x500.jpg` | Cropped from the splash with the "tap to begin" text removed. |
| Phone screenshots (2 minimum, 4 to 8 better) | **TODO** | Take them from the sideloaded build in portrait. Show: a hunt in progress, a trap going off, the merchant, a mode screen. |

Rerun the icon scripts on the PC before building, so the launcher icons show the new
title: from `desktop/`, `npx electron make-icon.js` and `npx electron make-android-icons.js`.
Those outputs are gitignored, so the repo cannot do it for you.

### Content rating (IARC questionnaire)

Answer honestly. The game has fantasy violence against monsters, a player death screen,
no blood to speak of, no gambling, no user-to-user contact and no real-money purchases.
Expect Everyone 10+. **TODO:** confirm what you see on screen at death before answering
the blood and gore question.

### Data safety form

| Question | Answer |
|---|---|
| Does the app collect or share user data? | No. The developer receives nothing. |
| Is data encrypted in transit? | Not applicable, nothing is sent to the developer. |
| Can users request data deletion? | Nothing is stored off the device. Uninstalling or clearing app data deletes it. |
| Privacy policy URL | **TODO:** host `docs/privacy-policy.html` (see section 4). |

**Pre-launch fix to consider:** `labyrinth.html` loads its two display fonts from Google
Fonts when the device is online. The developer still receives nothing, but Google receives
the device's IP address with the request, and the game is not truly offline-clean until the
fonts are bundled. The privacy policy discloses it. Bundling the Cinzel and Cinzel
Decorative files into the app and dropping the `<link>` on line 7 removes the request and
makes the Data safety answer unambiguous. It is a small change; ask for it as its own branch.

## 3. itch.io

**Title:** Hornfall
**Tagline:** A roguelite maze where the minotaurs hunt you by scent and sound.
**Kind of project:** HTML (play in browser) plus downloads for Windows and Android.
**Genre:** Action. **Tags:** roguelike, roguelite, maze, minotaur, procedural-generation,
stealth, fantasy, singleplayer, offline, pixel-art, traps, mythology.
**AI disclosure:** the sprites are made with Pixel Lab, an AI pixel-art tool, so itch.io's
AI disclosure applies. **TODO:** say whether the splash illustration, music and sounds were
AI-made too and tick the matching boxes. Steam asks the same question.
**Pricing:** **TODO** your call. A paid or pay-what-you-want page works well for a
finished game. Free in the browser with a paid download is another common pattern.

**Description:** reuse the Play full description. Replace the last section with:

```
CONTROLS
Keyboard: WASD or arrows to move, E to interact (defuse, dig, camouflage), mouse or
number keys for weapons.
Touch: on-screen joystick and buttons.
```

**TODO:** check the key bindings against the in-game How To before publishing.

## 4. Privacy policy

`docs/privacy-policy.html` is a complete single-page policy. Google Play needs a public URL.
Easiest options, pick one:

1. GitHub Pages on this repo (Settings, Pages, deploy from `main` and `/docs`), giving
   `https://selphwraith.github.io/TheRoom/privacy-policy.html`.
2. Paste it into an itch.io devlog or page and use that link.
3. Any web host you already have.

**TODO:** put a real contact email in the policy where it says `YOUR CONTACT EMAIL`.

## 5. Release checklist

1. Pick the title (done: Hornfall) and run the name through Play search, Steam and the USPTO.
2. Merge the rename branch, bump `versionCode` and `versionName` in
   `mobile/android/app/build.gradle`, and bump `version` in `desktop/package.json`.
3. Rerun the icon scripts (section 2), then `npm run dist` in `desktop/` and
   `npm run sync` plus the Gradle release in `mobile/`.
4. Back up `mobile/keystore/` off the PC.
5. Play Console: create the app, upload the `.aab` to Internal testing first, fill in the
   listing, Data safety and content rating from this file.
6. itch.io: upload the portable exe and the signed APK.
