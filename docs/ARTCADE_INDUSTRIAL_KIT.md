# Ourcade Industrial Kit — Style Bible and Asset List
Updated Dec 19, 2026. Reusable art library for Pocket Factory and future games (Supplyline, Dispatch, Flip Shop). Made by ChatGPT, wired in by the Forge.

The original Dec 13 standard (60-degree three-quarter view, 4-facing 1024 sprite sheets) was replaced when Pocket Factory settled on 2D top-down on Dec 14. The rules below are the ones in use.

## Style rules
- Camera: straight top-down, identical in every image.
- Light: soft and even, warm highlights; no cast shadow off the tile.
- Materials: real-world only (weathered steel, cast iron, brick, copper, brass, concrete, rubber, wood pallets, safety yellow-and-black paint, molten orange glow).
- Quality: detailed miniature, warm, never flat or icon-like.
- Backgrounds: transparent. No text, labels or frames.

## Ports
- Belts are exactly 102px wide on a 256px tile, centred.
- Every machine input and output sits at the exact centre of a tile edge, the same 102px wide.
- Machines face right: input on the left (the Foundry also takes the top and bottom), output on the right.

## Formats
- Tiles, machines, deposits, items: 256x256 transparent PNG.
- Items sit about 80px across in the middle of the tile; all ingots share one shape and position.
- Banners: 1280x576 PNG.
- Masters go to art/kit/pf-<name>.png. The Forge copies or fits them into games/pocket-factory/art/<name>.png.

## Asset list (Pocket Factory)
| Group | Files (art/kit) | Status |
|---|---|---|
| logistics | belt, belt corner, Splitter hub, Merger hub | Live |
| buildings | pf-hub, pf-miner | Live |
| machines | smelter, assembler (Press), pf-foundry, pf-wire-mill | Live |
| deposits | pf-deposit-ore, pf-deposit-coal, pf-deposit-copper | Live |
| items | ore, ingot (recoloured silver Dec 18, pf-iron-ingot), gear, pf-coal, pf-steel, pf-copper-ore, pf-copper-ingot, pf-wire | Live |
| world | pf-supply-drop, floor | Live |
| UI | HUD and build menu mockups (art/notes), frames drawn in code as SVG | Live |
| concrete tier | to be listed when the tier is designed | Next |
