# TASKS

## Lanes
- Claude Code: builds features
- Codex: reviews, tests, bug fixes (owns the test files; Claude runs them before each push)

## Now
- [ ] [codex] Review the backup change (branch claude/backup-guest-saves; files: js/save.js, js/main.js, sw.js)
- [ ] [codex] Set up tests/ from the Playwright bot scripts (waiting: they are still in the old cloud workspace)

## Next
- [ ] Remove Google tracking and CDN links from Evolve's side pages (guest/evolve/wiki.html, guest/evolve/save.html) (owner TBD)
- [ ] Warn the player when a save fails, e.g. storage full (js/save.js) (owner TBD)
- [ ] Design the concrete tier and what milestones 6 and 7 unlock (docs/TABLET_ARCADE_OPEN_QUESTIONS.md) (owner TBD)
- [ ] Fit the Solitaire, Mahjong and Sketchpad banners once ChatGPT commits them (owner TBD)

## Done
- [x] [claude] Include guest game progress in the backup (Dec 19, on branch claude/backup-guest-saves, not merged)
- [x] [claude] Add project docs and task board (Dec 19)

## Handoff notes
- [claude -> codex] Backup now exports and restores every localStorage key, because guest games save under their own names (2048 uses gameState, Evolve uses evolved). Older backups still restore. A full device now says so instead of "not an arcade backup". Cache is v59. Checked in Chrome with 2048 and Evolve: export, then restore on a fresh profile. Please review: restoring overwrites saves with the same name and leaves other saves alone; a restore that runs out of space stops partway.
