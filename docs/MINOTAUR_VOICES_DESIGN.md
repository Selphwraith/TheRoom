# HORNFALL: Minotaur voices

Status: **built 14 Dec 2026** (branch minotaur-voices-design, `tests/minotaur_voices.test.js`). The As built section at the end wins where it differs from the design above. Alex's ask: a snort and a low growl now and then while it moves; a louder growl when it notices him; a roar when it gives chase; a couple of different low growls and snorts so it does not repeat.

## What exists today (checked in the code)
A Minotaur has no voice of its own. It has a heavy step (`playMinoStep`), one looping rumble that follows the nearest one (`minotaur_rumble`), a grunt when hit (`hit_minotaur`), the Bruiser's wall smash, the Scout's bow and the Hound's howl. Nothing marks the moment it notices him or starts the chase.

## The four voices
| Voice | When | Loudness | Files (new) |
|---|---|---|---|
| SNORT | Ambient, while it walks (wandering or hunting) | quiet, short | `mino_snort1.mp3`, `mino_snort2.mp3`, `mino_snort3.mp3` |
| LOW GROWL | Ambient, while it walks | quiet to middle, long and low | `mino_growl1.mp3`, `mino_growl2.mp3`, `mino_growl3.mp3` |
| NOTICE GROWL | The moment it first notices him | louder, one deep rising growl | `mino_notice1.mp3`, `mino_notice2.mp3` |
| ROAR | When it gives chase | loudest, a full roar | `mino_roar1.mp3`, `mino_roar2.mp3` |

Alex said "a couple" of choices, so three of each ambient sound and two of each of the loud ones. Alex records or finds them; until then each has a stand-in made in code (a `standin/` folder, as for the other sounds), and a recording dropped in at the path wins by itself. Each gets its row in `docs/SOUNDS.md` and `docs/CREDITS_ATTRIBUTIONS.md` when a file goes in.

## When each one plays
- **Ambient.** Only while it is walking, not stunned and not standing still. A snort or a growl (never both together) at a random gap of **6 to 14 seconds** per Minotaur, so several Minotaurs do not sound in step. The choice is random but never the same file twice in a row for one Minotaur. Slightly more often while it hunts (4 to 10 s) than while it wanders.
- **Notice growl.** The moment a Minotaur first has his scent (`scentR` goes from none to set: the AI already sets this in one place for each kind). Once. It will not growl again until it has lost him and 10 seconds have passed, so a flicker of sight does not stutter.
- **Roar.** About **0.8 seconds after** the notice growl, if it is still hunting him: the growl is the head turning, the roar is the charge. It roars once per notice. The Bruiser roars as it starts a wall charge as well.
- A Minotaur that stands still, is stunned or is dead makes no voice. A stun cuts a voice in progress and cancels a roar that was coming.
- The Blind One has no sight, so its notice growl plays when it first hears him and heads for him (the same moment UNSEEN counts as noticed).

## How it sounds to him
- All of it goes through `playSoundAt` like the steps: quieter with distance, panned to its side, so he hears which side it is on.
- **Range rule (Alex, 14 Dec): the snorts, the growls and the notice growl carry no further than a step does without the Horn, 16 tiles.** If he could hear them from further off without the Horn, the Horn would have nothing left to sell. They are louder up close, not further away.
- **Listening Horn:** those voices get the Horn's faint, muffled far tail, the same shape as the steps, out to 30 tiles, using the same `minoStepVol` curve so the two cannot drift apart.
- **The ROAR is the exception (Alex, 14 Dec): it carries across the whole map and from no direction (no panning).** The reason is multiplayer: if players ever share a maze, every one of them must hear the roar when another is spotted. So it is global: quieter and duller the further away it is (full at the Minotaur, half volume at 60 tiles and beyond, never silent), and the Horn changes nothing for it.
- No new edge dots: only far steps light a dot, and the voices do not.
- Pitch: each variant sits a little differently on the same files, as the steps do: Bruiser lower (0.85), Scout higher (1.1), Tactician slightly lower than Classic (0.95), Blind One a touch up (1.05) and given to snorts more than growls (it smells and listens).
- A pressure's Hound keeps its howl; the Hound's roar is its howl.

## Fairness and noise
- The voices are heard only. They change nothing about what a Minotaur knows or does, and do not count as noise events for the AI.
- The notice growl and roar are a **tell**: they warn him that it has him. That is meant. They cannot be turned off (they are the game talking), but SFX volume governs them.
- UNSEEN (stealth design): the notice growl is the sound of failing it, so it is also a clear signal that the contract is lost.
- Hunter Mode: the human plays a Minotaur, so the human has no voice and the prey (AI) none either. No change.

## Rules to remember (for the build)
- One function, `minoVoice(E, kind)`, picks the file, pitch and range; every caller goes through it. A new Minotaur kind needs a pitch row.
- The hook for noticing is one helper, called wherever the AI sets `scentR` from none to a tile (three or four places), never a copy of the test.
- A per Minotaur timer for ambient voice, reset on respawn; none stored in the save.
- `minotaur_rumble` stays as it is (the proximity drone); the voices sit on top of it.
- Sound rows and credits in the same commit as the file.

## Tests planned
- Notice growl fires once per notice, not twice on the same sighting, and again only after losing him and 10 s.
- The roar follows the growl by about 0.8 s and only if it is still hunting.
- Ambient: only while moving, never while stunned or standing, gaps between 4 and 14 s, never the same file twice in a row.
- Range: **snort, growl and notice growl are silent past 16 tiles without the Horn** (a test walks each out to 16.5 and 40 tiles); with the Horn each is faint out to 30 and silent past it; inside 14 tiles the Horn changes nothing. The roar is heard at every distance, never panned. No voice in Hunter Mode.
- A stand-in exists for every file; a real recording wins.

## Not built or open
- Whether the Bruiser and Tactician should each have their own recording of a notice growl (pitch only for now).
- Whether a death or victory should have a Minotaur voice (a satisfied snort when it catches him). Left out.
- **Sonnet** job: one function, a timer, four hooks, stand-ins.

## As built (14 Dec 2026)
- Ten sound files named in `SOUND_FILES`: `mino_snort1..3`, `mino_growl1..3`, `mino_notice1..2`, `mino_roar1..2`. **Now real recordings** (update at the end): cut from one freesound recording. The code stand-ins (a buzzing throat with breath noise) remain only as the fallback if a file is missing.
- `minoVoiceTick(E,dt)` runs once per Minotaur per frame (game time, so a pause does not run its clocks). `minoVoice(E,kind)` picks the file; `minoVoiceFire` is the one door every voice passes (tests watch it); `minoVoiceVol(kind,dist,horn)` is the range rule; `minoHasHim(E)` says whether it has him.
- "Has him" is the facts the AI already keeps: a scent for the Classic, Scout and Bruiser; a heard sound (not a noisemaker lure) for the Blind One; the Tactician's "has seen you" chase window.
- Ambient gaps: 6 to 14 s wandering, 4 to 10 s once it has him; the first one 2 to 8 s after it starts. Snort or growl by chance (the Blind One snorts 65 percent of the time, the rest 45), never the same file twice in a row for one Minotaur. After a notice growl or a roar the ambient voice is quiet for 1.5 and 1.8 s.
- Notice growl: once when it gets him; again only after it has lost him and 10 s have passed. The roar follows 0.8 s later if it still has him and is not stunned. A Bruiser also roars at the start of a wall charge, but never twice inside 3 s. The Hound's howl counts as its notice, so it does not growl on top.
- Volumes (of the file's level): snort 0.4, growl 0.55, notice growl 0.95, roar 1.0. Pitch: Classic 1.0, Tactician 0.95, Bruiser 0.85, Scout 1.1, Blind One 1.05, with 5 percent of random wobble.
- **Not done:** the real recordings; tuning the volumes and the gaps by ear; the Bruiser and Tactician having their own notice growl files.
- **Recordings in (14 Dec 2026):** the ten files are cut from "Monster Growls and Grunt" by LaurenPonder (CC BY 4.0) with `scripts/cut_minotaur_voices.py`; the cut times are in `docs/SOUNDS.md`. Credited on the new CREDITS screen (main menu and SETTINGS, INFO) and in `docs/CREDITS_ATTRIBUTIONS.md`. Chosen by waveform, not by ear: the snorts are the least certain, because the source has only a few short grunt pulses.
