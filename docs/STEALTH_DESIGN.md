# HORNFALL: Stealth (Stealthy, Soft Shoes, Unseen)

Status: design only, 14 Dec 2026, **except the LISTENING HORN, which is built**. No other code changes until Alex says "go". Alex's answers (14 Dec): the notice ring shows only while the shoes are on; Soft Shoes cost gold each run; Stealthy is the level-up unlock; a stealthy Hard mode is welcome later. Light Foot was retired the same day (Unseen takes its place as the "do not be spotted" contract).

## What it is and why
A way to play the maze by not being found, not only by outrunning or stunning what finds you. Today a Minotaur notices him from 12 tiles away (14 for the Bruiser and Scout) through walls, and once it has noticed him it keeps his scent for the rest of the run, until the Shadow powerup clears it. So the only moment stealth can act is **before the first notice**. This design is three small pieces that work together:

- **STEALTHY**: a level-up. Minotaurs notice him from 1 tile closer per stack.
- **SOFT SHOES**: a bought upgrade with a button. For a few seconds he sneaks and the notice range halves.
- **UNSEEN**: a merchant contract for escaping without any Minotaur noticing.

## As the game works now (so the numbers make sense)
- A hunting Minotaur notices him when the tile distance is at most `vDef.visionRadius` (`dToPlayer<=vr`, in the standard AI step). Classic 12, Bruiser 14, Scout 14, Tactician 12 (plus its own `TAC_REACT` of 5 tiles). Walls do not block it.
- Noticing sets `E.scentR/scentC`. That latch is never cleared by distance or time. Shadow (the powerup) stops new sightings and ignores the scent while it lasts.
- Pressure THE HOUND finds his trail without seeing him (`houndSmells`). Stealth does not stop that.
- The **Blind One** does not see at all. Today it hears every change of tile anywhere on the map, exactly, and standing still is silent. **This design changes that** (below).
- Walking itself makes no noise a Minotaur reacts to. The noises that do are `loudNoise` events (mine 16, dynamite 20, dig 10, trap 14), which pull a Minotaur to a place, not to him.

## STEALTHY (level-up, permanent)
- Card: STEALTHY, "Minotaurs notice you 1 tile later", up to 4 stacks (12 down to 8). It joins `PERM_PERKS` like SWIFTNESS. In the Daily it is ignored, like every permanent perk.
- It lowers the notice range only. It does nothing about scent, the Hound or the Blind One's hearing.

## SOFT SHOES (bought each run, gold)
- A one-run perk in the shop like X-RAY. Proposed price 140 gold (X-RAY is the dearest at 250). A shoe button joins the action buttons while owned; a key and a controller button are added to CONTROLS (keys to be chosen at build time, listed in the tutorial text).
- Press: **sneak** for 8 seconds. While on:
  - he moves at 60 percent speed;
  - the notice range is halved, after STEALTHY is taken off: `range = max(3, (base - stealthyStacks) / 2)`. Classic with 4 stacks: 8 down to 4. Never below 3 tiles, so a Minotaur next to him still notices;
  - the Blind One's pinpoint range is cut by the same rule as everyone's, and its general hearing stays on (see THE BLIND ONE below);
  - a faint ring on the floor around him shows the current notice range (Alex: only while the shoes are on). The ring is the point: without it nobody can read stealth.
- After the 8 seconds it recharges for 25 seconds (a thin bar on the button). Both numbers are first guesses to tune.
- The shoes do not mask noise events (a mine or a trap still pulls Minotaurs) and do not clear scent. If a Minotaur has already noticed him, pressing the shoes only slows him down; the button says so (a small "SEEN" mark on it once any Minotaur has his scent).
- A Minotaur that notices him anyway shows a clear cue (a brief red flash on its edge of the screen and a sound), so the player learns what the ring means.

## THE BLIND ONE (decided 14 Dec 2026, revised the same morning)
Problem (Alex): it hears every step anywhere on the map, so it is always on his trail and a stealth run or the Unseen contract is lost at once. His answer: let it keep a **general sense of where he is** across the whole map, but only **pinpoint** him when he comes close.

Two layers of hearing. Both hear tile changes only; standing still is silent in both. It still has no sight and no scent latch.
- **Pinpoint zone: 14 tiles** (the same as the Bruiser and Scout), put through `noticeRadius(E)`. STEALTHY takes 1 off per stack; the shoes halve it, floor 3. With the shoes and no STEALTHY: 14 down to 7 (Alex first said 8; 7 keeps one halving rule for every kind, and 8 is a one number change). Inside the zone it hears his exact tile and heads for it. **This is the only place it counts as noticing him** (`_runNoticed`).
- **General zone: the whole map.** Outside the pinpoint zone, when he changes tile it hears only the area. Its target is his real tile moved by a random shift of up to **20 tiles** (kept on floor and inside the map). It walks toward that blurred spot. The shift is re-rolled every few seconds, not every step, so it walks with purpose instead of twitching.
- The shoes shrink the pinpoint zone only. The general layer stays on with the shoes (Alex: it still hears the general area), so a Blind One is always loosely drifting his way and never locks on until he walks into the pinpoint zone.
- Without the shoes the rule is the same, with the full 14 tile pinpoint zone.
- This **changes the Blind One for every run**. Today's exact whole-map hearing becomes a blurred one, so it is easier to shake all round. The build measures, over generated mazes, how often it reaches him with and without the shoes, and may offset it (a little more speed) before shipping.
- Other ways weighed and not chosen: a 14 tile hearing range with nothing beyond it (it then wanders blind and is nearly harmless); 14 tiles with the shoes irrelevant to it (the shoes would do nothing against one kind and Unseen becomes a coin toss).
- Its card text changes from "Hears movement across the entire map" to "Hears you moving across the map, but only pinpoints you within 14 tiles. Stand still and it loses you." (How To Play and the variant description.)

## LISTENING HORN (gold purchase, one run)
Alex's idea (14 Dec): a purchase that improves **your** hearing, beside the shoes and the X-ray, so he can hear Minotaurs beyond the usual range and know when to sneak. Price he set: **200 gold**. Revised: it is **about sound, not arrows**.

What the code does today (`playMinoStep`, `playSoundAt`): every Minotaur step is heard only within **16 tiles**, fading in a straight line and panned left or right. Past 16 tiles it is silent. The Hunter's Eye (110 gold) already gives a red arrow to the nearest Minotaur, so the Horn does not add another arrow.
- Name: LISTENING HORN (the name is one string). Info button: "LISTENING HORN: Hear Minotaurs walking far beyond your normal range, so you know when to sneak."
- **What it does:** Minotaur steps stay exactly as loud as today inside 16 tiles (nothing gets louder up close), and past 16 tiles they carry on as a **faint tail out to about 30 tiles** (tune to the map), still panned to the side they come from. The tail starts at about a fifth of the volume at 16 tiles and fades to nothing at 30, and is **muffled** (a low pass filter, a little more at each tile) so far steps sound distant instead of just quiet.
- It only hears what a Minotaur makes: a Minotaur that stands still is silent, and so is the Blind One when it hears nothing. Wall smashes already carry across the whole map and are unchanged.
- **The cue for sneaking:** the pinpoint range of the Minotaurs is 12 to 14 tiles, so steps that are faint but audible mean it is out past that range. When the steps get as loud as today's, it is close. The sound is the whole signal.
- **Edge dots (optional, small):** each far step it hears also lights one small dot on the screen edge toward it, which fades in half a second. Dots only come from steps beyond 16 tiles, so they never show anything he could not hear, and they are not arrows and do not point at the nearest one. A setting, SOUND DOTS, turns them off (and a player with the sound off keeps them). Alex said "maybe": built in the same job, cut if it looks busy.
- The dots and the faint steps never count as noticing and change nothing about the Minotaurs.
- **Against X-ray (250 gold):** X-ray shows shapes only on the screen; the Horn hears about twice as far as the screen reaches. They do different jobs, so both can be bought. (The first draft greyed the Horn out when X-ray was owned; dropped at the build, because that claim was wrong.)
- Pairs with the Magic Mirror: the Mirror says what is coming, the Horn lets him hear it coming, the Shoes are the answer.
- **How it is built:** `playMinoStep` passes a range of 16 today; with the Horn it passes a second, longer range and the tail shape above. Nothing else in `playSoundAt` changes, so every other sound is unaffected. Needs no new recording: it is the same step files, quieter and filtered.
- **Built 14 Dec 2026** (branch horn-mirror, `tests/horn_mirror.test.js`), ahead of the rest of this doc. As built:
  - Shop item `horn`, 200 gold, one run. `hornOn()`, `minoStepVol(dist,horn)`, `playMinoStepFar`, `hornDotPos`, `_hornDots`.
  - The step volume is the louder of today's curve (silent at 16 tiles) and the tail (0.22 of full at the Minotaur, fading in a line to nothing at `HORN_RANGE` 30). The two cross at about 14 tiles, so **inside 14 tiles nothing changes at all**, and from 14 out the tail carries it. It never gets louder with distance.
  - The tail is low passed: about 1500 Hz at 14 tiles down to 450 Hz at 30.
  - Each far step lights a dot on the screen edge for half a second. Setting GAME, SOUND DOTS: ON or OFF (`SETTINGS.hornDots`). The dots show with the sound muted.
  - Not in Hunter Mode. No new recording. Not yet tuned by ear.

## UNSEEN (merchant contract)
- "Escape without any Minotaur noticing you." Pays a flat +120 gold, the highest contract.
- Judged by one flag, `_runNoticed`, set the first time any Minotaur gets his scent from sight (and when the Blind One first hears him inside its range and heads to him, and when the Hound howls). It goes in the run save beside the other contract trackers.
- Without stealth tools it is close to impossible, because the range is 12 through walls. So it is **offered only once he owns at least 1 stack of STEALTHY**, which also gives the level-up a purpose. (Open: also offer it when Soft Shoes are in the shop basket.)
- Name check: GHOST REPLAY already exists, so this one is UNSEEN, not Ghost.
- The win screen's "why a contract failed" line (`contractWhy`) says which Minotaur noticed him and roughly where.

## Rules to remember (for the build)
- One function, `noticeRadius(E)`, replaces the bare `vDef.visionRadius` in the notice test, so STEALTHY, the shoes and the Tactician's close notice all go through it.
- Every place that first sets `E.scentR` from the player calls one helper (`minoNotices(E)`), which also sets `_runNoticed`. A new Minotaur kind must call it.
- A sneak does not change the Minotaurs' own speed or the Minotaur AI's tile steps; only the player's speed and the radius.
- Tests that read `P.speed` or time movement must not meet the shoes: the perk is off unless bought.
- The tutorial gets one line at the first Minotaur if the shoes are owned.

## Works with the Magic Mirror
`docs/MAGIC_MIRROR_DESIGN.md` shows the next run's lineup at the merchant. Seeing a Blind One or a Tactician coming is the moment to buy Soft Shoes; the two designs are meant to be sold together.

## Not built or open
- Whether the ring should also show faintly for a moment after a Minotaur notices him (helps learning). Left out for now.
- Tuning needs real numbers: how often is a run never noticed, with and without the tools? The build should first measure it over a few hundred generated mazes (Minotaur count and spawn by tier) before fixing 140 gold, 8 s, 25 s and +120.
- Hard mode (tunnel sight, docs/DIFFICULTY.md) pairs well: a narrow view and a visible notice ring. Not decided.
- A model note: this is a **Fable** job (it changes the Minotaur AI's core notice test and adds a button, a ring and a contract); the design chat is Sonnet.

## Tests planned
- `noticeRadius` for each variant, with 0 to 4 STEALTHY stacks, shoes on and off, floor of 3.
- The shoes: 8 s of effect, 60 percent speed, 25 s recharge, no effect on scent, the SEEN mark.
- The Blind One: pinpoint range 14 (7 with the shoes, floor 3); beyond it only a blurred target within 20 tiles; nothing heard while he stands still; `_runNoticed` set only on a pinpoint.
- LISTENING HORN: Minotaur steps at 16 tiles or closer are exactly as before; between 16 and 30 a faint muffled tail, panned; none past 30; none for a still Minotaur; edge dots only for far steps and off with SOUND DOTS.
- `_runNoticed` set by sight, by the Hound, by the Blind One; kept in the save; UNSEEN pays only when it is false at the win, and is offered only with STEALTHY.
- Controls list, How To Play rows, and the stand-in sounds (noticed cue, shoe press) in `docs/SOUNDS.md`.
