# HORNFALL: Magic Mirror

Status: **built 14 Dec 2026** (branch horn-mirror, `tests/horn_mirror.test.js`). See As built below; where it differs from the design the As built section wins. Alex's idea: a gold purchase that shows which Minotaurs will be in the next map, so he can plan. Name: MAGIC MIRROR. Its info button says that buying it lets him see his next lineup of enemies.

## What it is and why
Today the Minotaurs of the next maze are a surprise until he is in it, so the merchant's choices (a pickaxe, Soft Shoes, mines, a noisemaker) are guesses. The Mirror turns the merchant visit into planning: it shows the kinds and the number that will hunt him next run.

## What it shows
- A row at the merchant, after buying: one small portrait per Minotaur, in the order they will be placed, with the kind's name and its one line from the variant card (for example BLIND ONE: hears you across the map, pinpoints you within 14 tiles). A repeated kind shows once with a count (CLASSIC x2).
- Only the **lineup**. Not where they start, not the maze, not the items.
- Also shown, because it is known at the same moment: any **extra Minotaur** from a pressure (the Twin) as "+1", and the run's pressure names, if the pressure for that depth is already fixed. (Open: show the pressures too, or keep the Mirror to Minotaurs only. My pick: Minotaurs only at first, so the item stays what it says.)

## Why it can be built honestly (checked in the code)
- The lineup comes from one call at the start of a run: `pickWardenVariants(minoCount)` in `initGame`. The count is `getTier().minos` plus the Twin extra. The kinds are a weighted pick from `wardenWeights()`, which reads his own recent play (mines laid, defuses, speed, stillness, stuns) and the variants open at his tier. None of that changes between the win screen and the next run.
- Today the pick uses the ordinary random numbers when the run starts, so it cannot be shown early. The fix: **roll the lineup when the run is won and store it** (a profile field, `nextLineup`), and have `initGame` use it when present and still valid. The Mirror just reads it. Skipping the merchant, closing the app and coming back, and buying other things all leave it the same.
- The roll is stored as a seed plus the result, never re-rolled by opening the merchant twice.
- If something changes the count in between (a Twin pressure that was not known at the win), the extra is rolled when the run starts and the Mirror says "+1 TWIN" in advance only if the pressure is known.
- The Daily has no merchant and its lineup is already fixed by the date; it never shows the Mirror. Hunter Mode, Endless and the tutorial are unaffected.

## Price and rules
- A one-run purchase like the other shop items, gold, proposed **60 gold**. It is information, not power, so it sits well below X-RAY (250). Tune after a few runs of use.
- It lasts for the next run only (the lineup it shows). Bought again next time.
- The info button (the (i) the other perks have) reads: "MAGIC MIRROR: See which Minotaurs will hunt you next run, so you can plan what to buy."
- Not offered on the first run or in the tutorial.

## Rules to remember (for the build)
- Do not read the lineup from the random numbers later; always from `nextLineup`. A test: the Mirror's list equals the Minotaurs `initGame` places, for tiers I to V, with and without the Twin.
- A new Minotaur kind needs its portrait and card line for the Mirror (the same ones its first-meet card uses).
- The stored lineup goes in the profile, so it survives a reload at the merchant.

## As built (14 Dec 2026)
- Shop item `mirror`, MAGIC MIRROR, 60 gold. Card text: "See which Minotaurs will hunt you next run, so you can plan what to buy". There is no separate info button on shop cards; the card's own line is the info.
- **Rolled when bought, not at the win.** `mirrorRoll()` picks the lineup once, stores `nextLineup={runs,tier,ids}` on the profile and saves. `initGame` asks `lineupTake(count)` first and falls back to the usual pick. The player sees the same thing either way, and a run with no Mirror is untouched.
- The lineup is used once. After the run starts it is gone, so a retry after a death rolls afresh. One stored for another escape count or tier is ignored.
- The Twin's extra and the Hound rule are worked out ahead from the escape count (`nextRunPressure`), so the count and kinds match. If the count still differs, extra kinds are rolled at the start.
- It is not a carried perk (nothing in `P.perks`), so LEAVE WITHOUT BUYING keeps the lineup he paid to see.
- The row (`#shopMirror`, under the pressure lines): "NEXT RUN: 3 MINOTAURS", then each kind once with a count, a dot in the kind's colour and its card line. **No portraits yet**, a coloured dot stands in.
- Sold from **5 escapes** (`MIRROR_FROM`): before the Tactician can turn up every lineup is Classic and there is nothing to learn. Not in the Daily, Hunter Mode, Endless or the tutorial.
- Pressures are not shown by the Mirror; the merchant already lists them above it.

## Not built or open
- Portraits in the Mirror row.
- Whether the Mirror should also show on the pause screen during the run (a reminder). Left out.
- A bigger Mirror (a second, dearer rank) that also shows start positions. Not now.
- Fable or Sonnet: Sonnet. It reads and stores a value and draws a row; the AI is not touched.

## Tests planned
- Lineup equals what `initGame` places, tiers I to V, Twin on and off, 200 seeds.
- Stored across a save and reload at the merchant; unchanged by SKIP and by other purchases.
- Not shown without buying; gone after the run; not in the Daily, Hunter or the tutorial.
- Gold price taken once; the info button text; a portrait for every kind.
