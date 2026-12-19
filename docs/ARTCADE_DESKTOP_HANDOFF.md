# Ourcade — Desktop Handoff
Dec 19, 2026. Everything needed to pick up Ourcade on the PC (Claude Code in VS Code, with Codex as checker per PC_DUAL_AGENT_WORKFLOW.md).

## Where things stand
- Repo: github.com/Chrisocal21/artcade, branch main, commit 4c26474. Vercel deploys every push to main.
- Offline cache version: artcade-v61 (in sw.js).
- Name: the app was called Artcade until Dec 19, 2026. The repo, Vercel projects, doc file names and hidden storage names (artcade-guests, artcade-sketchpad, artcade-v61) keep the old name on purpose. Renaming the storage would lose downloads and drawings.
- Address: https://ourcade.probablyfinestudios.com. The first address, artcade.probablyfinestudios.com, still works until Chris has moved all saves. A small Cloudflare Worker (cloudflare/) passes requests to the Vercel project `artcade` (artcade-kappa.vercel.app). Pushing to main updates it; redeploy the Worker only if cloudflare/ changes. Saves belong to the address, so always play there.
- Pocket Factory has three tiers (iron, coal and steel, copper and wire), 7 milestones and every piece of ChatGPT art built in. No placeholders left in Pocket Factory.
- Waiting on ChatGPT: Solitaire, Mahjong and Sketchpad banners (ARTCADE_GUEST_BANNERS.md items 14 to 16).
- Next build: the concrete tier, and giving milestones 6 and 7 something to unlock. See TABLET_ARCADE_OPEN_QUESTIONS.md.

## Get it running on the PC
1. git clone https://github.com/Chrisocal21/artcade.git
2. In the repo folder: python -m http.server 8765
3. Open http://localhost:8765 in Chrome. No build step, no npm install.
4. The service worker caches hard. After changing a file, bump VERSION in sw.js, or use DevTools > Application > "Update on reload" while working.

## Repo map
- index.html, manifest.webmanifest, sw.js: the app shell, install info, offline cache (VERSION plus the FILES list).
- js/main.js (Home, pause, game loading), js/save.js (localStorage saves, backup including the Sketchpad drawing), js/settings.js, js/icons.js. css/arcade.css.
- games/registry.js: every game's card (name, tags, banner, path). Guest games point at games/guest-frame.js.
- games/pocket-factory/: game.js (engine, HUD, drawing), open.js (world rules: milestones, build catalog, costs, world generator), levels.js (items, machines, Challenge levels), style.css, art/ (game-sized sprites).
- games/solitaire, games/mahjong, games/sketchpad: the other house games.
- guest/<name>: the 13 open-source games, licenses in guest/README.md.
- art/kit: ChatGPT's masters (pf-*.png). art/banners: game banners (PNG master plus the JPG the app uses). art/notes: mockups and reference screens.
- Local branch 3d-prototype (parked 3D version, only in the old cloud workspace, not on GitHub).

## Game contract (every house game)
createGame({root, meta, settings, buzz}) returns {start(state), pause(), resume(), getState(), getSummary(), destroy()}. The shell autosaves getState() every 3 seconds to localStorage key arcade:v1:game:<id> as {state, summary, updatedAt}.

## Pocket Factory engine notes
- 4 ticks per second at 1x (TICK_MS 250); rates use a 60-tick window.
- pushTo(x, y, d, type) hands an item out of a tile's side to whatever is there: HUB, belt, Merger, Splitter or machine.
- Belts take items from one side only (feedSide). Machines take from the back only, except recipes with "in" (the Foundry: back and both sides).
- MACHINES in levels.js: input/need/output/time; "recipes" lets one machine switch by input (Smelter); "in" is a multi-ingredient recipe (Foundry); "make" outputs more than one per job (Wire mill).
- World saves: save.open holds settings, seed, phase, storage, lifetime, hub, fog (base64 bitset), camera; save.layouts.open holds pieces.
- WORLD_VERSION is 5. Each new deposit type is generated on its own random stream and marked late, so older worlds keep every existing deposit and drop; late deposits under an existing piece are dropped on load. Add a migration line in start() when bumping the version.
- To add a tier: items in ITEMS and NAMES, a machine in MACHINES, a BUILD entry and COSTS in open.js, milestones in PHASES, deposits in generateWorld (new stream), sprites in the SPRITES list, ART map for the hotbar, storage item list, and every new file in sw.js FILES.

## Art pipeline
- ChatGPT commits masters to art/kit/ (and banners to art/banners/). It never touches code.
- Standard: 256x256 transparent PNG, top-down, belts exactly 102px wide, every port centred on a tile edge, machines output to the right (the game rotates them). Items sit at about 80px in the middle of the tile.
- To go live: copy or fit the master into games/pocket-factory/art/<name>.png, add it to SPRITES and sw.js FILES if new, bump sw.js VERSION, test, push.

## Testing
- The Playwright bot tests (Python, headless Chromium against localhost:8765) cover a new world, supply drops, the steel line, the copper and wire line, all Challenges, old saves and HUD sizes at tablet (1280x800), iPad (1024x768) and PC (1920x1080).
- They currently live in the cloud workspace, not in the repo. Open question: commit them to a tests/ folder so desktop sessions can run them (pip install playwright, then python -m playwright install chromium).

## Lanes
- Claude: all code, tests, pushes. Codex (on PC): reviews, tests, bug fixes, per PC_DUAL_AGENT_WORKFLOW.md and a TASKS.md in the repo root.
- ChatGPT: images only, committed to art/.
- Chris: approves and referees.
