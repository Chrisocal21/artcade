# Ourcade — Feature Map
(Called Artcade until Dec 19, 2026. The doc file names, the GitHub repo, the Vercel projects and some hidden storage names keep the old name.)
Updated Dec 19, 2026.

## What it is
**Ourcade**: a single-player games-and-art app built for flights. Works fully with no wifi. Audience of one.
- Main device: Galaxy Tab S10 FE (S Pen), landscape. Must also work on iPad and PC.
- Goal: a huge library so Chris is never bored. Our own house games, free open-source guest games, and S Pen art tools.

## Project rules
- Modular: one shell, each game is a plug-in module. Adding a game never touches another game.
- Offline-first: installable web app (PWA). Everything runs in airplane mode.
- Flight rules: autosave every few seconds, instant pause, resume where you left off, sound off by default.
- No accounts, no server, no network calls. Saves live on the device.
- **No ads, ever.** Any ad, tracking or "rate us" code is removed before a guest game goes in.
- **Every game must feel like part of Ourcade.** No outside portals, store links, sign-ins or other branding screens.

## Workflow and lanes
- Repo: Chrisocal21/artcade (main). Vercel deploys automatically on push.
- Claude (the Forge) writes all code, tests in a headless browser, and pushes.
- ChatGPT makes images only. Since Dec 18 it commits them straight to art/kit/ (or art/banners/); the Forge then fits each one into the game and refreshes the offline cache.
- Desktop: see ARTCADE_DESKTOP_HANDOFF.md and PC_DUAL_AGENT_WORKFLOW.md.

## Repo structure
- One repo, every game inside it (offline caching only works for files on the app's own address).
- House games: /games/<name>. Guest games: /guest/<name>, each with its LICENSE kept.
- Art: /art (banners, kit masters, notes and mockups). Game-sized copies live in each game's own art folder.

## The shell (live)
- Home in a game-store look: featured slot, left rail, category chips (All, Puzzle, Builder, Tycoon, Quick play, Story, Create), shelves of banner cards, Continue playing.
- Pause menu, settings (sound, haptics), export/import backup, offline badge, Download all games.
- Shared services for house games: save/load, autosave every 3 seconds, pause.

## Library (live)
- House: Pocket Factory, Solitaire (Klondike), Mahjong (turtle layout, always solvable), Sketchpad (S Pen pressure, palm rejection).
- Guest (13): Puzzle Collection, 2048, Hextris, A Dark Room, Paint, Mini Paint, Evolve, Block Drop, Gem Swap, Bubble Pop, Breakout, Clumsy Bird, Chess. All cleaned for offline, all with ChatGPT banners. Licenses in guest/README.md.
- Skipped: Kittens Game, Sandboxels (license); SimCity (Micropolis), Klecks, Piskel (need install scripts from unknown repos).

## Guest game rules (every one must pass)
1. Open-source or explicitly free license, LICENSE kept. Personal use, so GPL is fine.
2. Runs from plain static files (no build step needed in the repo).
3. Zero network calls after download: fonts, analytics, ads and CDNs stripped or bundled.
4. No ads, tracking, store links, sign-in or portal screens.
5. Playable by touch or pen.
6. No clones of famous branded games.

## Game 1: Pocket Factory (main house game)
A Satisfactory-style factory game seen from above. One persistent world, no levels. You build as a camera (no character); exploring comes from fog of war.

**World**
- Sizes: Small 64x40, Medium 96x60, Huge 128x80. Seed per world. Settings: richness, deposit count, goal pace.
- The map holds only deposits (iron ore, coal, copper) and supply drops. Everything else is built by the player.
- Deposits get richer further from the landing site (normal, rich, very rich). One coal and one copper deposit always sit a short trip past the lit area.
- Fog of war: a lit circle around the landing; every piece you build uncovers the tiles around it, so dragging belts into the dark is how you explore.
- Supply drops: crashed crates of ingots (and gears further out). Tap one once your factory has uncovered it.
- You place your own HUB first (free). Nothing else can be built until it exists. Everything the HUB receives goes into storage.

**Building**
- Every piece costs materials from storage; dismantling refunds in full. Start kit: 60 iron ingots.
- Costs: belt 1 ingot, Miner 8, Smelter 10, Splitter 4, Merger 4, Press 15, Foundry 20 ingots + 10 gears, Wire mill 10 steel + 10 ingots.
- Belts never join on their own; joining lines takes a Merger. Splitters deal items in turn to every connected output.
- Machines take input from the back only. The Foundry is the exception: back and both sides, so ore and coal can arrive on separate lines.
- The Smelter takes iron ore or copper ore and switches to whatever arrives. A different ore waits until the current batch is in.

**Production chain**
- Iron ore -> Smelter -> iron ingot -> Press (2 ingots) -> gear
- Iron ore + coal -> Foundry -> steel
- Copper ore -> Smelter -> copper ingot -> Wire mill -> 2 wire

**Milestones (paid from storage with the Complete button, scaled by pace)**
1. Get digging: 40 iron ore. Unlocks Smelter.
2. First metal: 60 iron ingots. Unlocks Splitter, Merger.
3. Scale up: 200 iron ingots. Unlocks Press.
4. Gear works: 60 gears + 100 ingots. Unlocks Foundry.
5. Steel age: 60 steel. Unlocks Wire mill.
6. Wired up: 40 copper ingots + 120 wire. Unlocks nothing yet.
7. Heavy industry: 150 steel + 200 wire + 80 gears. The current finish line.

**HUD (ChatGPT's mockups, built in code)**
- Full screen map with the HUD floating on top, in bronze riveted frames.
- Top left: menu and milestone panel (progress bars, Complete button). Top right: HUB storage.
- Storage chips show +N/min arriving. By default the panel shows what matters now (iron ingots, anything arriving, milestone needs, gears and steel on hand); tap it to show everything.
- Bottom: Undo, Dismantle, the hotbar (shrinks to fit as tools unlock), the amber Build button, speed (1x/2x/4x), recenter, full screen.
- Build menu: tabs (Production, Logistics, Special), cards with art, cost, and which milestone unlocks locked items.
- A Foundry starved of one ingredient for 3 seconds shows a pulsing badge of what it's missing.
- PC: Q build menu, F dismantle, 1-9 hotbar, Esc closes, wheel zoom, right or middle drag pans. Tablet: two fingers pan and pinch zoom.

**Saves**
- Everything persists: pieces, items on belts, machines mid-job, fog, camera.
- World version 5. Older worlds upgrade in place: coal (v4) and copper (v5) deposits appear on their own random stream, never under something already built.

**Challenges (side mode, no further work planned)**
- Hand-made levels 1-1 to 1-8 as order sheets: rate lines plus totals, three stars each (fill the order, piece par, a bonus unique to the level). Stars are kept separately.

**Next**
- Concrete tier. Give milestones 6 and 7 something to unlock.
- Then power (machines only run if generators keep up), then research and alternate recipes.
- Idea, not confirmed: a 2x2 HUB with 8 ports.

## Other house games (later)
Transit, Dispatch, Farm Loop, Flip Shop. Castle Builder (touch voxel builder) still undecided.

## Tech
- Plain JavaScript ES modules, no build step.
- Service worker (sw.js) caches every file for offline play; bump its VERSION whenever a cached file changes.
- Saves in localStorage (key arcade:v1:game:<id>), with export/import backup.
- Game contract: createGame({root, meta, settings, buzz}) returns {start, pause, resume, getState, getSummary, destroy}.
- S Pen through standard pointer events (pressure, tilt).
