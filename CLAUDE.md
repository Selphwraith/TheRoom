# Working on Hornfall

Read `docs/HORNFALL_MASTER.md` Part 1 (START HERE) first. The design lives in that one file (about 320 KB, never open it whole): `grep -n "^### NAME"` for a chapter, read only that. Part 2 says where each kind of file goes.

- A design turn writes a chapter and changes **no code** until Alex says "go". Small fixes he reports are built straight away.
- Each build is its own branch from `origin/main`, with tests (`node tests/runner.js`), pushed, with the compare link `https://github.com/Selphwraith/TheRoom/compare/main...<branch>`. He merges it. Never open the PR.
- Replies: short, phone friendly, lead with the answer. What it does, what is missing, the link, one next step. Say whether the job is a Sonnet job (design, small fixes) or a Fable job (large or risky).
- When a feature changes, change its chapter in the same commit; add a line to FEATURES and SYSTEMS_CHECKLIST. A new sound goes in SOUNDS; a third party asset in CREDITS_ATTRIBUTIONS and the `CREDITS` list in `labyrinth.html`.
- **No em or en dashes** in anything written. Check: `git diff --cached -U0 | grep '^+' | grep -v '^+++' | grep -c "—\|–"` must print 0.
- Never rename an id that saves use. A new test file is added to the list in `tests/runner.js`.
- After a doc change, mirror the master to the claude.ai Project as `claude/HORNFALL_MASTER.md`.
- `labyrinth.html`, `sounds/`, `sprites/`, `video/` and `splash.jpg` stay at the root: the web address and the page's relative paths depend on it.
