# ARTCADE INDUSTRIAL KIT — STYLE BIBLE

> **Superseded Dec 14, 2026. Do not follow the rules below.** Pocket Factory art is now straight top-down, 256x256, with 102px belts. The current standard is in `docs/ARTCADE_INDUSTRIAL_KIT.md`.

A reusable art library for Pocket Factory and future games. Every piece must match the approved Smelter.

## STYLE

- Camera: high three-quarter view, about 60 degrees from above, the same in every image.
- Light: warm, coming from the upper left.
- Scale: 1 grid tile = about 1 meter.
- Materials: real-world only. Weathered steel, cast iron, brick, copper, brass, concrete, rubber, wood pallets, yellow-and-black safety paint, molten orange glow.
- Quality: detailed miniature diorama.
- Shadows: soft contact shadow under the base only.
- Backgrounds: transparent, except floors. No text, labels or frames.

## PORTS

Every machine's inputs and outputs sit at the exact center of a tile edge. Input = an intake hopper or opening. Output = a chute or opening.

## CONVEYOR STANDARD (everything must hook up to belts)

- The belt is the reference piece. Belt width = 40% of a tile, centered. The belt surface sits just above the floor.
- Every port on every machine or station is a chute, opening or roller lip at EXACTLY belt width and belt height, centered on a tile edge, reaching the very edge of the tile, so a belt placed next to it lines up seamlessly.
- Outputs look like a chute or roller pushing items out. Inputs look like an open mouth or hopper receiving them. A player must see at a glance where belts connect.
- Stations that send items out (like the ore input) have ONE output and come as 4-facing sheets.

## FORMATS

- Machines and directional pieces: 1024x1024 sheet, 2x2 grid of 512x512 cells, facing right, down, left, up (in reading order).
- Single props and non-directional stations: 512x512.
- Items: 256x256.
- Floors: 1024x1024, seamless, opaque.
- The footprint fills the bottom 70% of each cell; taller parts rise into the top.
- Commit masters to `/art/kit/<group>/<name>.png` (groups: machines, belts, stations, props, items, floors).

## ASSET LIST

- machines: smelter-sheet (done), splitter-sheet, merger-sheet, assembler-sheet
- belts: belt-straight, belt-corner, belt-t, belt-cross, belt-end, bridge-sheet
- stations: ore-input (redo after belt-straight as a four-facing sheet with one visible output), delivery-dock
- props: pillar, crate-stack, pallet, barrels, pipe-run
- items: ore, ingot, plate, gear
- floors: concrete (done)
