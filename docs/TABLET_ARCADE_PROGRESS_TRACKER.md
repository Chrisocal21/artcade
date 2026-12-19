# Artcade — Progress Tracker

## Status: Pocket Factory has iron, steel and copper tiers with the full ChatGPT skin (Dec 19, 2026)
Repo: Chrisocal21/artcade (main, up to date, commit 4c26474). Vercel auto-deploys. Cache version artcade-v58.

| Piece | Status |
|---|---|
| Shell (Home, pause, settings, backup, offline, Download all games) | Live |
| Pocket Factory world (main game): storage, build costs, milestones from storage, fog of war, full saves | Live |
| HUB placement, supply drops, landing site | Live |
| Iron tier: Miner, Smelter, Press, Splitter, Merger | Live |
| Coal and steel tier: coal deposits, Foundry (back and both sides) | Live Dec 17 |
| Copper and wire tier: copper deposits, Smelter takes iron or copper, Wire mill (costs steel) | Live Dec 18 |
| 7 milestones, Heavy industry is the finish line | Live, bot-tested end to end |
| World HUD and build menu skin (bronze frames from ChatGPT's mockups, drawn as SVG) | Live Dec 17, fits tablet, iPad, PC |
| All Pocket Factory art from ChatGPT (HUB, supply drop, coal, steel, Foundry, copper set, Wire mill) | Live, no placeholders left |
| Quick wins: storage +N/min, storage shows what matters (tap for all), starved Foundry badge, silver iron ingot | Live Dec 18 |
| Challenges 1-1 to 1-8 (order sheets, bonus stars) | Live, side mode, all bot-tested |
| Concrete tier | Next |
| Something for milestones 6 and 7 to unlock | Next |
| Power, research, alternate recipes | Later |
| 2x2 HUB with 8 ports | Idea, not confirmed |
| Solitaire (Klondike) | Live, placeholder banner |
| Mahjong (turtle layout, always solvable) | Live, placeholder banner |
| Sketchpad (S Pen pressure, palm rejection) | Live, placeholder banner, needs a real-pen test on the tablet |
| House banners for Solitaire, Mahjong, Sketchpad | Asked of ChatGPT Dec 18 (ARTCADE_GUEST_BANNERS.md items 14 to 16) |
| 13 guest games, cleaned for offline, ChatGPT banners | Live |
| 3D Pocket Factory | Parked on local branch 3d-prototype (Chris chose 2D) |
| Transit, Farm Loop, Dispatch, Flip Shop | Later |
| SimCity (Micropolis), Klecks, Piskel | Skipped: need install scripts from unknown repos |

## Guest games
Puzzle Collection, 2048, Hextris, A Dark Room, Paint, Mini Paint, Evolve, Block Drop, Gem Swap, Bubble Pop, Breakout, Clumsy Bird, Chess. Licenses in guest/README.md.
Skipped for license: Kittens Game, Sandboxels.

## Pocket Factory rules (current)
- Machines and splitters take input only from the back. The Foundry is the exception: back and both sides.
- The Smelter takes iron or copper ore and switches to whatever arrives.
- The Wire mill makes two wire per copper ingot and sends them out one per tick.
- Splitters deal items in turn to front and both sides, skipping any output that is full or not connected.
- Machines can feed straight into the next machine or splitter.
- Belts never join on their own; use a Merger.

## Bot tests (Playwright, headless)
New world and first milestones; supply drop; steel line to Heavy industry; copper and wire line through Wired up; challenges 1-1 to 1-8; old saves (v2, v3, v4) load; hotbar and HUD at tablet, iPad and PC sizes. All passing Dec 18. The scripts currently live in the cloud workspace, not the repo.
