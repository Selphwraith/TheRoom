# HORNFALL: Credits and attributions

The one list of every third party asset (sound, music, image, font, code) that needs credit. When one goes into the game, add its row here the same day, add it to `CREDITS` in `labyrinth.html` (it shows on the CREDITS screen: main menu, and SETTINGS, INFO), and name the same source in `docs/SOUNDS.md` for a sound. A NonCommercial licence needs Alex's word first: Hornfall is meant for a store.

## On the CREDITS screen
| Title | Author | Source | Licence | What it became | Changed? |
|---|---|---|---|---|---|
| Monster Growls and Grunt | LaurenPonder | https://freesound.org/s/638897/ | Attribution 4.0 (CC BY 4.0, https://creativecommons.org/licenses/by/4.0/) | The ten Minotaur voice files: `mino_snort1..3`, `mino_growl1..3`, `mino_notice1..2`, `mino_roar1..2` | Yes: cut into ten short sounds, faded in and out, levelled to one loudness, saved as mono mp3. `scripts/cut_minotaur_voices.py` lists each cut by time. |

| Cinzel and Cinzel Decorative | Natanael Gama | https://fonts.google.com/specimen/Cinzel | SIL Open Font License 1.1 (https://openfontlicense.org/) | All the lettering in the game, loaded from Google Fonts | No |

The sound licence asks for the author's name, a link to the source, a link to the licence and a note of any changes. The CREDITS screen shows all four. It must stay in every build (web, PC app, phone apps).

The fonts: the OFL does not require a credit in the game, but they are another person's work, so they are listed anyway. Before the stores, bundle the font files in the app instead of loading them from Google Fonts (`docs/STORE_LISTING.md`); an OFL font may be bundled and sold with software if each copy carries the licence and the copyright line (Copyright 2012 Natanael Gama, Reserved Font Name Cinzel).

## No credit needed
- **The sprites and art made with Pixellab** are Alex's own work, made with that tool. No credit row. Before the stores, read Pixellab's terms once to be sure of the commercial use of what it made.

## To check before the stores (not yet listed)
These are in the game and I could not tell their source from the repo. If any of them is from somebody else and needs credit, give Alex the row to fill in:
- The older sound files in `sounds/` (steps, hits, mines, wall smash, the rumble loop, the stun and pickup sounds).
- The six music tracks (`music_*`).
- The opening video.
