# HORNFALL: Stealth (Stealthy, Soft Shoes, Unseen)

Status: design only, 14 Dec 2026. No code changes until Alex says "go". Alex's answers (14 Dec): the notice ring shows only while the shoes are on; Soft Shoes cost gold each run; Stealthy is the level-up unlock; a stealthy Hard mode is welcome later. Light Foot was retired the same day (Unseen takes its place as the "do not be spotted" contract).

## What it is and why
A way to play the maze by not being found, not only by outrunning or stunning what finds you. Today a Minotaur notices him from 12 tiles away (14 for the Bruiser and Scout) through walls, and once it has noticed him it keeps his scent for the rest of the run, until the Shadow powerup clears it. So the only moment stealth can act is **before the first notice**. This design is three small pieces that work together:

- **STEALTHY**: a level-up. Minotaurs notice him from 1 tile closer per stack.
- **SOFT SHOES**: a bought upgrade with a button. For a few seconds he sneaks and the notice range halves.
- **UNSEEN**: a merchant contract for escaping without any Minotaur noticing.

## As the game works now (so the numbers make sense)
- A hunting Minotaur notices him when the tile distance is at most `vDef.visionRadius` (`dToPlayer<=vr`, in the standard AI step). Classic 12, Bruiser 14, Scout 14, Tactician 12 (plus its own `TAC_REACT` of 5 tiles). Walls do not block it.
- Noticing sets `E.scentR/scentC`. That latch is never cleared by distance or time. Shadow (the powerup) stops new sightings and ignores the scent while it lasts.
- Pressure THE HOUND finds his trail without seeing him (`houndSmells`). Stealth does not stop that.
- The **Blind One** does not see at all. Today it hears every change of tile anywhere on the map, and standing still is silent. **This design changes that** (below).
- Walking itself makes no noise a Minotaur reacts to. The noises that do are `loudNoise` events (mine 16, dynamite 20, dig 10, trap 14), which pull a Minotaur to a place, not to him.

## STEALTHY (level-up, permanent)
- Card: STEALTHY, "Minotaurs notice you 1 tile later", up to 4 stacks (12 down to 8). It joins `PERM_PERKS` like SWIFTNESS. In the Daily it is ignored, like every permanent perk.
- It lowers the notice range only. It does nothing about scent, the Hound or the Blind One's hearing.

## SOFT SHOES (bought each run, gold)
- A one-run perk in the shop like X-RAY. Proposed price 140 gold (X-RAY is the dearest at 250). A shoe button joins the action buttons while owned; a key and a controller button are added to CONTROLS (keys to be chosen at build time, listed in the tutorial text).
- Press: **sneak** for 8 seconds. While on:
  - he moves at 60 percent speed;
  - the notice range is halved, after STEALTHY is taken off: `range = max(3, (base - stealthyStacks) / 2)`. Classic with 4 stacks: 8 down to 4. Never below 3 tiles, so a Minotaur next to him still notices;
  - the Blind One's hearing range is cut by the same rule as everyone's (see THE BLIND ONE below);
  - a faint ring on the floor around him shows the current notice range (Alex: only while the shoes are on). The ring is the point: without it nobody can read stealth.
- After the 8 seconds it recharges for 25 seconds (a thin bar on the button). Both numbers are first guesses to tune.
- The shoes do not mask noise events (a mine or a trap still pulls Minotaurs) and do not clear scent. If a Minotaur has already noticed him, pressing the shoes only slows him down; the button says so (a small "SEEN" mark on it once any Minotaur has his scent).
- A Minotaur that notices him anyway shows a clear cue (a brief red flash on its edge of the screen and a sound), so the player learns what the ring means.

## THE BLIND ONE (decided 14 Dec 2026)
Problem (Alex): it hears every step anywhere on the map, so it is always on his trail and a stealth run or the Unseen contract is lost at once.

Two ways were weighed. **Chosen: a hearing range that sneaking shortens.**
- It still hears only tile changes, and standing still is still silent. It still has no sight and no scent latch.
- Its range is now a number like everyone's: **14 tiles** (the same as the Bruiser and Scout), put through `noticeRadius(E)`. STEALTHY takes 1 off per stack; the shoes halve it, floor 3. With the shoes and no STEALTHY: 14 down to 7 (Alex asked for 8; one halving rule for every kind keeps the item card to one sentence. 8 is a one number change if 7 feels harsh).
- Outside the range it wanders, as it does when it has heard nothing.
- This is a **change for every run, shoes or not**: today's whole-map hearing becomes 14 tiles. That makes the Blind One easier all round, so the build re-checks it over generated mazes (how often it finds him) and may offset it, for example a little more speed, before shipping.
- The other way weighed: 14 tiles always and the shoes irrelevant to it. Not chosen, because then the shoes do nothing against one of the five kinds and the Unseen contract becomes a coin toss whenever one is in the lineup.
- Its card text changes from "Hears movement across the entire map" to "Hears you moving within 14 tiles. Stand still and it loses you." (How To Play and the variant description.)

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
- The Blind One: range 14, 7 while sneaking, 3 at the floor, nothing heard while he stands still, no whole-map hearing left.
- `_runNoticed` set by sight, by the Hound, by the Blind One; kept in the save; UNSEEN pays only when it is false at the win, and is offered only with STEALTHY.
- Controls list, How To Play rows, and the stand-in sounds (noticed cue, shoe press) in `docs/SOUNDS.md`.
