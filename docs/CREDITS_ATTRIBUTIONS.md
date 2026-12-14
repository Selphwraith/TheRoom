# HORNFALL: Credits and attributions

The one list of every third party asset (sound, music, image, font, code) that needs credit. When one goes into the game, add its row here the same day, add it to `CREDITS` in `labyrinth.html` (it shows on the CREDITS screen: main menu, and SETTINGS, INFO), and name the same source in `docs/SOUNDS.md` for a sound. A NonCommercial licence needs Alex's word first: Hornfall is meant for a store.

## On the CREDITS screen
| Title | Author | Source | Licence | What it became | Changed? |
|---|---|---|---|---|---|
| Monster Growls and Grunt | LaurenPonder | https://freesound.org/s/638897/ | Attribution 4.0 (CC BY 4.0, https://creativecommons.org/licenses/by/4.0/) | The ten Minotaur voice files: `mino_snort1..3`, `mino_growl1..3`, `mino_notice1..2`, `mino_roar1..2` | Yes: cut into ten short sounds, faded in and out, levelled to one loudness, saved as mono mp3. `scripts/cut_minotaur_voices.py` lists each cut by time. |

The licence asks for the author's name, a link to the source, a link to the licence and a note of any changes. The CREDITS screen shows all four. It must stay in every build (web, PC app, phone apps).

## To check before the stores (not yet listed)
These are in the game and I could not tell their source from the repo. If any of them is from somebody else and needs credit, give Alex the row to fill in:
- The older sound files in `sounds/` (steps, hits, mines, wall smash, the rumble loop, the stun and pickup sounds).
- The six music tracks (`music_*`).
- The sprites: the Pixellab art is made with the Pixellab tool (`docs/SPRITES_PIXELLAB.md`); check its terms for credit before the stores.
- The fonts Cinzel and Cinzel Decorative, loaded from Google Fonts (SIL Open Font Licence). Credit is not required by that licence; `docs/STORE_LISTING.md` already notes bundling them before launch.
- The opening video.
