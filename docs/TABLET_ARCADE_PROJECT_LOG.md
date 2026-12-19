# Ourcade (Tablet Arcade) — Project Log

## 2026-12-13 — Project opened
- Idea: single-player offline arcade for the tablet, for Chris to play on flights. Audience of one.
- Decided: installable offline web app (PWA), no server, no accounts.
- Decided: modular shell where each game is a plug-in.
- Decided: Pocket Factory is the first game.
- Lineup picked around Chris's taste for systems games: transit puzzle, farm tycoon, truck dispatch, plus Solitaire/Minesweeper fillers.
- Flight rules set: autosave, instant pause and resume, sound off by default.
- Clarified: Pocket Factory is not a Satisfactory clone. The idea is a puzzle factory builder: hand-made levels on small grids, each with a delivery goal, grouped in chapters that each teach one new piece.
- Decided: stars for efficiency. Three per level: clear, piece par, beat the rate. Stars never gate progress.
- Decided: plain JavaScript, no build step.
- Decided: the arcade holds offline solo games only. Continental Drift stays a separate game.
- Decided: one repo (Chrisocal21/artcade), one folder per game.
- Built shell v1, then Home v2 (game-store look).
- Decided: ChatGPT makes all the art. Art brief and handoff written.
- Decided: grow into a huge library with guest open-source games. No ads, ever; every game feels native.
- Named the app **Artcade** (art plus arcade). Scope widened to S Pen art ("Create").
- Created repo artcade; shell pushed. Hosting on Vercel.
- Decided: TABLET_BUILD_WORKFLOW.md for every tablet project: Forge builds, Chris approves screenshots, Forge pushes, Vercel deploys. No copy and paste.
- Built and pushed the Pocket Factory engine with levels 1-1 to 1-3 (play-tested, 3 stars each).
- ChatGPT pushed a Home redesign directly to code (featured game slot). Lanes set: ChatGPT commits images only to /art; the Forge owns all code.
- Art iterations: flat Smelter rejected (looked like an app icon); 60-degree detailed industrial Smelter sheet approved; concrete floor texture added; Industrial Kit style bible and conveyor/port standard created; belt redone twice (first read as train track).
- Chris: pieces must connect seamlessly; ChatGPT produced a full top-down factory mockup (target look: warm, worn industrial).

## 2026-12-13 (late) — Pocket Factory goes 3D
- Chris: the camera must turn and tilt (like Supplyline), and splitters and conveyor connectors must be real pieces.
- Forge decision: Pocket Factory switches to 3D with Three.js and Kenney kits (CC0).
- 2D sprite work paused.

## 2026-12-14 — Back to 2D, the library grows
- Chris chose 2D after the 3D prototype. The prototype is parked on the local branch 3d-prototype.
- 2D art standard set: top-down 256x256 tiles, belts exactly 102px wide, every port centred on a tile edge, machines output to the right and the game rotates them.
- Guest library added: 13 open-source games cleaned for offline, each with a ChatGPT banner. Licenses in guest/README.md.
- House games added: Solitaire (Klondike), Mahjong (turtle layout, always solvable), Sketchpad (S Pen pressure, palm rejection). Placeholder banners.
- Shell: Download all games button.

## 2026-12-15 — Build everything, order sheets, Open Factory
- Splitter (2-way and 3-way art), Press (2 ingots to 1 gear), Merger, Undo, 1x/2x/4x speed.
- Chris: players should build every level themselves, like Satisfactory in puzzle-sized levels. Maps now give only deposits; players place Miners and everything else.
- Levels became order sheets (rate lines plus totals) with three stars each, including a bonus unique to the level. Levels 1-1 to 1-8 all bot-tested.
- Open Factory v1: generated world with milestones, at your own pace.

## 2026-12-16 — The world IS the game
- Chris: make it like Satisfactory, one top-down world, not levels. Camera, not a character (Forge recommendation, Chris agreed).
- Levels became the "Challenges" side mode.
- World: HUB storage, build costs, milestones paid from storage, fog of war, supply drops, world sizes and seeds, full saves.
- Chris: full screen, only deposits and special items on the map, everything built from a build menu, and a UI that fits the game. Built: full-screen HUD, Satisfactory-style build menu, player-placed HUB, PC keys.
- ChatGPT's new chat could not commit images, so Chris downloaded and attached them for the Forge to commit.

## 2026-12-17 — Skin and steel
- ChatGPT art built in: HUB (drawn 18% larger so its ports meet the belts), supply drop.
- HUD and build menu reskinned from ChatGPT's two mockups: bronze chamfered frames drawn as 9-slice SVGs, hazard stripes, amber Build button, glowing selected slot.
- Coal and steel tier: coal deposits on their own random stream (old worlds keep everything), Foundry with inputs on the back and both sides, milestones Steel age and Heavy industry.
- ChatGPT art for coal, steel and Foundry built in (Foundry art stretched 9% so all four ports meet the belts).

## 2026-12-18 — Copper and wire, quick wins
- Copper and wire tier: copper deposits, the Smelter switches between iron and copper by itself, Wire mill (1 copper ingot to 2 wire, costs steel so steel finally has a use). Steel age unlocks the Wire mill; new milestone Wired up; Heavy industry also needs wire. 7 milestones.
- ChatGPT can commit to GitHub again: copper ore, copper ingot, wire, copper deposit and Wire mill all landed in art/kit/ and went live.
- Iron ingot recoloured silver so it reads apart from copper and steel.
- Quick wins: storage chips show +N/min; storage panel shows only what matters now (tap for everything) so it stays on one row; a starved Foundry shows a badge of what it's missing.
- Asked ChatGPT for Solitaire, Mahjong and Sketchpad banners.

## 2026-12-19 — Docs refreshed for the move to desktop
- All Artcade docs updated and copied to Chris's Desktop. New ARTCADE_DESKTOP_HANDOFF.md for picking up the work on the PC.

## 2026-12-19 — Renamed to Ourcade
- The app is now **Ourcade** at ourcade.probablyfinestudios.com. Artcade stays as the name of the repo, the Vercel projects, the doc files and the hidden storage.
- artcade.probablyfinestudios.com keeps working until all saves are moved.
- The backup now includes guest game progress and the Sketchpad drawing.
