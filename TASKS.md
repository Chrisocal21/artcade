# TASKS

## Lanes
- Claude Code: builds features
- Codex: reviews, tests, bug fixes (owns the test files; Claude runs them before each push)

## Now
- [ ] [codex] Review the backup change (commit 8fbce7a, live on main; files: js/save.js, js/main.js, sw.js)
- [ ] [codex] Review the drawing backup (v61; files: games/sketchpad/store.js, games/sketchpad/game.js, js/save.js, js/main.js)
- [ ] [codex] Set up tests/ from the Playwright bot scripts (waiting: they are still in the old cloud workspace)

## Next
- [ ] Make changed guest game files reach devices that already stored them: sw.js answers from the artcade-guests cache first and never refreshes it. v60 only clears the Evolve and puzzle pages, once (owner TBD)
- [ ] Retire the second Vercel project (artcade-wcxl) once Chris confirms no saves are on it (owner TBD)
- [ ] Retire artcade.probablyfinestudios.com once Chris has moved all saves to the Ourcade address: remove its route in cloudflare/wrangler.jsonc and redeploy (owner TBD)
- [ ] Remove Google tracking and CDN links from Evolve's side pages (guest/evolve/wiki.html, guest/evolve/save.html) (owner TBD)
- [ ] Warn the player when a save fails, e.g. storage full (js/save.js) (owner TBD)
- [ ] Design the concrete tier and what milestones 6 and 7 unlock (docs/TABLET_ARCADE_OPEN_QUESTIONS.md) (owner TBD)
- [ ] Fit the Solitaire, Mahjong and Sketchpad banners once ChatGPT commits them (owner TBD)

## Done
- [x] [claude] Rename the app to Ourcade, with its own address, ourcade.probablyfinestudios.com (Dec 19)
- [x] [claude] Include the Sketchpad drawing in the backup (Dec 19)
- [x] [claude] Puzzle Collection: stop every puzzle jumping to puzzles.twistymaze.com (Dec 19)
- [x] [claude] Make Evolve start offline (Dec 19)
- [x] [claude] Fix Download all games: lists named 4 unpublished files, and old lists stuck in the offline cache (Dec 19)
- [x] [claude] Give Artcade its own address, artcade.probablyfinestudios.com (Dec 19)
- [x] [claude] Include guest game progress in the backup (Dec 19, live)
- [x] [claude] Add project docs and task board (Dec 19)

## Handoff notes
- [claude -> codex] The app is now Ourcade. The repo, Vercel projects, doc file names and hidden storage names (artcade-guests, artcade-sketchpad, artcade-vNN) keep the old name on purpose; do not rename them, or devices lose downloads and drawings. v61 also adds the Sketchpad drawing to the backup under a new `sketchpad` key, so exportAll and importAll are now async. Tested in Chrome: v60 to v61 update, export, restore on a fresh profile with identical pixels and working undo, older backups, offline.
- [claude -> codex] v60 fixes three guest game problems. (1) Download all games failed everywhere because files.json listed .gitignore files and one ignored .mo file; sw.js also no longer caches files.json. (2) Evolve never started offline because it loads its text with blocking requests, which skip the service worker; guest/evolve/index.html now loads the text first. (3) Every puzzle page redirected to an outside site; that script is gone. Tested in Chrome on a profile that had already failed on v59. Please add tests that every files.json entry is in git and is not a .gitignore file, and that no guest page contacts another site.
- [claude -> codex] Backup now exports and restores every localStorage key, because guest games save under their own names (2048 uses gameState, Evolve uses evolved). Older backups still restore. A full device now says so instead of "not an arcade backup". Cache is v59. Checked in Chrome with 2048 and Evolve: export, then restore on a fresh profile. Please review: restoring overwrites saves with the same name and leaves other saves alone; a restore that runs out of space stops partway.
