# Sounds

Every sound the game plays, its file name, and whether a recording exists. All files are MP3
in `sounds/`, listed in `SOUND_FILES` in `labyrinth.html`.

## Stand-ins (made in code)

The twelve effects below have **no recording yet**. When a file is missing the loader plays a
stand-in made in code (`SOUND_STANDIN`, `synthBuf`). To replace one, drop an MP3 at the exact
file name: it loads on its own and wins, and nothing in the code changes. Keep each one short
and not louder than the existing effects (the game sets the volume).

| File name | When it plays | What it should sound like | Length |
|---|---|---|---|
| `cha_ching.mp3` | Buying a perk, selling a stash item | A cash register: drawer thunk, then a bright bell "ching" | about 0.8 s |
| `buy_denied.mp3` | Tapping a shop card you cannot afford | A low, soft double buzz ("nope") | about 0.3 s |
| `coin_pickup.mp3` | Gold picked up off the floor | A quick coin clink, two bright notes | about 0.3 s |
| `powerup_pickup.mp3` | Speed, shadow, shield, blink, aegis picked up | A rising magical shimmer | about 0.5 s |
| `equip_click.mp3` | Choosing or placing a hotbar slot, in the backpack too | A dry, small click | under 0.1 s |
| `level_up.mp3` | Confirming an upgrade at the level up screen | A short rising chime, four notes | about 1 s |
| `escape_win.mp3` | Reaching the exit (the Escaped screen) | A short triumphant fanfare | 1 to 2 s |
| `player_death.mp3` | Being caught (the death screen) | A heavy thud and a falling tone, sad | about 1.3 s |
| `achievement.mp3` | The achievement banner | Three soft rising bell notes | about 1 s |
| `heartbeat_low.mp3` | Repeats about once a second while you are on your last HP after being hurt (not for a player who only ever has 1 HP) | One "lub-dub" heartbeat, low and dull | about 0.5 s |
| `blink_whoosh.mp3` | The blink powerup teleports you | A fast airy whoosh rising, ending in a sparkle | about 0.6 s |
| `door_open.mp3` | A secret door opens (heard by distance and side), and the exit grinds open when you take the exit key | Heavy stone dragging, ending in a thud | about 1.2 s |
| `arrow_shot.mp3` | An arrow trap fires (heard by distance and side) | A bowstring snap, then a short hiss of the shaft | about 0.45 s |
| `plate_click.mp3` | You step on a trap plate | A low thunk and a small metal click | about 0.3 s |
| `blade_clack.mp3` | A blade trap's tell: its slot clacks just before it swings (heard by distance and side) | Two quick metal ticks, a small dry double click | about 0.2 s |
| `blade_swing.mp3` | A blade slides across the hallway (heard by distance and side) | A fast whoosh of steel with a short ring at its peak | about 0.4 s |
| `pit_crack.mp3` | A hollow floor tile starts to crumble under you (heard by distance and side) | Dry cracks and a trickle of grit | about 0.4 s |
| `pit_fall.mp3` | A crumbled tile gives way, or you drop into a pit (heard by distance and side) | Rubble sliding down, then a dull thud far below | about 0.8 s |
| `boulder_roll.mp3` | You press a rolling stone plate; the whole rumble from the press until the boulder is gone (heard from far away) | A very low, grinding rumble that swells for a second, then fades as it passes | about 2.4 s |
| `hinge_squeak.mp3` | A spiked door's tell: its hinge squeals just before it swings (heard by distance and side) | A rusty squeal that rises and falls, with a wobble | about 0.5 s |
| `door_slam.mp3` | A spiked door reaches the far wall (heard by distance and side) | A heavy wooden thud and a short rattle of iron | about 0.6 s |
| `door_creak.mp3` | You start to force a shut heavy door (the start of the hold) | A low wooden groan that rises a little, with a faint squeal of iron | about 0.9 s |
| `vent_hiss.mp3` | A fire vent's tell: gas hisses under the grate (heard by distance and side) | A hiss that builds and stops short | about 0.7 s |
| `fire_roar.mp3` | A fire vent bursts into flame (heard by distance and side) | A sudden low roar with a few crackles, tailing off | about 1 s |
| `statue_turn.mp3` | You turn a statue a quarter turn in a puzzle room | Stone grinding on stone, ending in a knock as it seats | about 0.4 s |
| `gas_hiss.mp3` | A puzzle room seals and gas pours in; again as a warning when the meter is low | A valve opening and a long hiss that tails away | about 1.3 s |
| `puzzle_solved.mp3` | A puzzle room is solved and its door opens | Four bright bell notes rising | about 1.2 s |
| `lever_pull.mp3` | You throw a lever in the lever room | A scrape of the handle, then a heavy clunk | about 0.5 s |
| `puzzle_wrong.mp3` | A wrong lever or a wrong memory pad | A low flat buzz | about 0.4 s |
| `pad_note.mp3` | A memory pad rings, in the tune and when you step on it (played at four pitches) | One clear bell | about 0.9 s |
| `rune_turn.mp3` | You turn a rune wheel to its next rune | A short stone click with a small ring | about 0.3 s |
| `glyph_step.mp3` | You hop onto a right glyph tile in the hopscotch room | A soft stone tick and a faint chime | about 0.25 s |
| `hound_howl.mp3` | The Hound (a pressure past Tier V) has found the trail you walked: it howls, stands a moment, then comes | A long wolf howl that climbs, holds and sinks, heard from far off | about 1.5 s |
| `xray_on.mp3` | A Seeing Stone is used: walls stop blocking sight for 10 seconds | A rising glassy tone, like a wet finger on a glass rim sliding up | about 0.7 s |
| `xray_off.mp3` | The Seeing Stone runs out and the walls close in again | The same glassy tone sliding down and fading | about 0.6 s |
| `pickaxe_tink.mp3` | Each swing while he digs a wall with the pickaxe: one tink about every 0.4 s, played twice at slightly different pitch (the game raises every second one) | Steel striking stone: one short bright metallic ping with a tiny click at the start, gone at once, no ring | about 0.2 s |
| `block_push.mp3` | A stone block slides one tile in the plates and blocks room (played lower when the blocks slide back) | A short heavy scrape of stone on stone, ending in a dull stop | about 0.3 s |

A file of the same name must be an MP3 that the browser can decode. `tests/shop_sounds.test.js`
holds the table above to the code, and `tests/assets.test.js` allows a missing file only when
there is a stand-in for it.

## Loudness

Quiet recordings are brought to a set average level when they load (`SOUND_LEVEL`, `levelSound`),
with a soft limiter, because a sound's `volume` cannot go above 1 and the footsteps were recorded
about 10 dB under everything else with no headroom. Today only the three `step_stone` files are
listed (target -21 dB average, about 7 dB louder than the files as they sit on disk). To make
another sound louder or quieter, add it to `SOUND_LEVEL`; it applies to whatever file is at that
name, so a replacement recording is levelled the same way. Player steps play at volume 0.8
(`playStep`), Minotaur steps at 0.95 (`playMinoStep`), both fading out over 16 tiles.

## Recordings in the game

`step_stone`, `step_stone2`, `step_stone3`, `minotaur_rumble`, `pickup`, `stun_hit`,
`mine_place`, `mine_explode`, `noisemaker_ring`, `stone_break`, `wall_smash`, `bow_fire`,
`melee_swing`, `hit_player`, `hit_minotaur`, and the six music tracks (see Music below).

## Not made yet (suggested next)

- `ui_tap.mp3`: menu buttons. (Not wired: many menu buttons act on touchend and stop the click.)

Left out on purpose: a Minotaur alert. The game should not tell you it has been noticed;
the Minotaur's own sounds are enough.

## Ending a map cuts its sounds
When the player reaches the exit (`phase='WIN'`), `silenceRunSounds(true)` runs before the menu music starts: the Minotaur rumble loop fades to 0, a ringing noisemaker is stopped, the heartbeat timer is cleared, and every one-shot still playing (steps, thuds, a far wall smash) fades out in about 0.1 s. One-shots are remembered in `_liveSrc` by `trackSrc(src,gain)`; **a new place that plays a one-shot by hand should call `trackSrc`**. Music is not tracked, so it is not cut here.
Death, quitting to the menu and any other end of PLAY cut the loops (not the one-shots, so a death sound or an explosion still plays): the main loop calls `silenceRunSounds(false)` on the first frame that is not PLAY (`_runSilenced`). The win jingle plays after the cut. Test: `tests/sound_cutoff.test.js`.


## Music

Six tracks, three slots (`MUSIC_POOLS` in `labyrinth.html`). Each scene moves its slot on to the next track of its pool every time it is entered (the first time: any), so the music changes from run to run.

| Slot | Plays | Pool |
|---|---|---|
| `menu` | title screen, shop, between runs | `music_menu`, `music_labyrinth` |
| `game` | a run, while it is quiet | `music_game`, `music_labyrinth2` |
| `danger` | a run, while something hunts you | `music_escalation1`, `music_escalation2` |

**To change where a track plays, edit `MUSIC_POOLS`.** To replace an old track outright, take it out of its pool.

### Danger music
Escalation builds from quiet to loud over its length, so it always **starts from its beginning** when danger begins and the run music is ducked (1 s) while it plays. When danger ends it fades out over 2.5 s and the run music comes back where it would have been. One danger track is used for the whole run (the next run uses the other).

Danger is on while any of these holds, checked five times a second (`dangerWantedNow`):
- a Minotaur that is hunting you is within 12 tiles of walking (`DANGER_MUSIC_ON`). Hunting means it has your scent, or for the Blind One a sound it is following. It stays on until he is beyond 16 tiles (`DANGER_MUSIC_OFF`), or he loses you, is stunned or dies;
- a trap has just gone off (`trapNoise` calls `musicDangerTrap`), for 12 s;
- you are sealed in a trap room with the gas running (`DANGER_MUSIC_SEALED`).

It goes off only after none of that has held for 6 s (`DANGER_MUSIC_CALM_MS`). Never in the title or shop, the tutorial or Hunter Mode.

### Files
Made from Labyrinth.wav, Labyrinth_II.wav, Escalation_I.wav and Escalation_II.wav (Alex's own tracks). Each was crossfaded end into start over 5 s so it loops without a seam (the originals fade out and fade in), levelled (the Labyrinth and run tracks to -13.2 LUFS like the first two, the Escalation tracks to -12.5 so the switch is a step up), limited to -1 dBFS and encoded as stereo mp3, 44.1 kHz, VBR about 135 kbps (3.4 to 3.7 MB each, 193 to 213 s). The full recordings are not in the repo.

### Memory
A decoded track is about 75 MB, so the game keeps **at most two decoded** (`MUSIC_MAX_DECODED`): a run needs its own and the danger one. Going back to the title drops the one used longest ago, and the title track is fetched again from the browser's cache (a moment of silence at most). The danger track is fetched as soon as the run's own track is in, so the first danger does not wait for a download.

### When a track does not load
A music download that fails (a weak signal) is written to the Crash Log (kind `music`, "load failed ...") and asked for again after 3 s, up to 6 times (`soundLoadFailed`). Before this a failed download was never retried, so one bad fetch meant no music until the page was reloaded. `musicWatch` runs every 2 s: it wakes a suspended audio context (also woken on any touch), asks again for a track the scene wants that is not playing, and fetches the danger track if the run music is in and it is not. Room is made before a track is decoded (`musicEvict(MUSIC_MAX_DECODED-1)`), so a phone never holds three at once.

Tests: `tests/music_pools.test.js` (fake audio context).

Listening Horn (14 Dec 2026): no file of its own. A Minotaur step heard past about 14 tiles with the Horn is the same `step_stone` recordings, pitched down as ever, played quietly through a low pass filter (`playMinoStepFar`).

## Minotaur voices (14 Dec 2026, docs/MINOTAUR_VOICES_DESIGN.md)
The ten files are cut from one recording: "Monster Growls and Grunt" by LaurenPonder, https://freesound.org/s/638897/ , Attribution 4.0 (credited on the CREDITS screen and in `docs/CREDITS_ATTRIBUTIONS.md`). `scripts/cut_minotaur_voices.py <source.wav>` re-cuts them; every cut is a time range at the top of that script. All ten are levelled to the same loudness; the game sets the volume per kind. Pitched per Minotaur kind in code, so one file serves all five. If a file is deleted the game plays a stand-in made in code, and a different recording dropped in at the same path wins.

The cuts were chosen from the waveform and spectrogram (the cutter could not listen). They are worth a listen: change a range in the script, or swap a file, if one sounds wrong.

| File | Cut from the source | When it plays | What it sounds like |
|---|---|---|---|
| `mino_snort1.mp3` | 15.47 to 15.80 s | Ambient while it walks (6 to 14 s apart, 4 to 10 s once it has him), heard to 16 tiles | the second short grunt pulse |
| `mino_snort2.mp3` | 15.29 to 15.49 s | same | the first, shorter grunt pulse |
| `mino_snort3.mp3` | 0.10 to 0.45 s | same | the short rough burst at the very start of the recording |
| `mino_growl1.mp3` | 12.45 to 14.15 s | same ambient timer | the lowest, longest growl |
| `mino_growl2.mp3` | 3.34 to 4.84 s | same | a mid growl with a rough edge |
| `mino_growl3.mp3` | 8.26 to 9.36 s | same | a quiet, higher growl |
| `mino_notice1.mp3` | 17.57 to 18.84 s | The moment a Minotaur notices him, heard to 16 tiles, louder up close | a growl that builds to a sharp peak |
| `mino_notice2.mp3` | 6.35 to 7.55 s | same | a growl with a hard bark at the start |
| `mino_roar1.mp3` | 19.75 to 21.90 s | 0.8 s after the notice growl while it still has him, and as a Bruiser starts a wall charge. Across the whole map, from no direction | the big roar with the long tail |
| `mino_roar2.mp3` | 26.19 to 27.95 s | same | the loudest roar |

Not used (spare cuts in the source): 0.10 to 2.36 s (a low growl), 10.34 to 11.86 s (a rough, raspy growl), 23.03 to 24.47 s (a third roar).
