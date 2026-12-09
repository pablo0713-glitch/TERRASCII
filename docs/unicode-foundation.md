# Unicode revamp: foundation review checkpoint

This document records the first checkpoint. The subsequent
[variable-footprint milestone](variable-footprints.md) integrates v3 with live editing.

## Scope delivered

The source is separated from its portable distribution. Existing editing still
uses the v2 character maps and color lookup; saving and autosave remain compatible.
The two missing-symbol reference additions from the earlier task are preserved.

`src/tile-model.js` introduces an independent v3 model. It is available in the
browser as `TerrasciiTiles` and in Node via `require`. No UI edits v3 placements yet.

- Symbols have stable IDs, one grapheme, explicit default width/height, and semantic metadata.
- Placements have an ID, symbol ID, map index, anchor x/y, explicit footprint,
  foreground/background style, and independent semantic metadata.
- Occupancy is derived from placements and maps every covered cell to its anchor ID.
  It is not saved separately, avoiding stale duplicate state.
- Footprints are positive integer grid spans, not font measurements. Collision and
  boundary validation prohibit overlapping placements within a layer and spanning map boundaries.
- Placement and removal return a new layer; rejected edits leave the source unchanged.
- Version 3 serialization validates symbols, occupancy, and boundaries. Legacy
  conversion preserves maps, palettes (including original biome names), foreground
  overrides, layer metadata, generation presets, and routes.
- Legacy export rejects multi-cell placements, backgrounds, complex graphemes,
  per-placement semantics, and other rich styles instead of silently flattening them.

Biome names stay intact during migration. Parsing those names into structured
semantic defaults is a later integration step; existing engine-facing biome exports
continue to use the current parser. Layout occupancy and semantic metadata are
separate concerns.

## Validation

`node tests/tile-model.test.cjs` runs eight behavioral tests, including migration,
complex graphemes, rich-data round-trips, collisions, boundaries, and covered-cell removal.
`python3 tests/browser_smoke.py` checks the source and portable HTTP editions with
real Chromium, including desktop/mobile startup, CSS, painting, undo/redo,
project conversion, biome parsing, references, autosave, layers, and generation.

Direct `file://` browser validation is blocked by this environment's browser policy;
portable-file behavior was checked over HTTP. A downloaded local-file check remains
part of user review.

## Completed integration

The subsequent milestones integrated the model with painting, whole-tile selection,
clipboard, history, rendering, persistence, the library viewer, CP437/geometry packs,
custom imports, local fonts, ANSI interchange, generation, shaped labels and direct
placement editing. See the [4.0 release guide](release-4.0.0.md) for current behavior.
