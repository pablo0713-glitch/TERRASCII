# Unicode and placement data model

The original foundation is now integrated with editing, the library, fonts, labels,
generation and persistence. Source is modular; `scripts/build.mjs` embeds it into
one portable HTML editor. See [architecture](../ARCHITECTURE.md) for the module map.

## Symbols and placements

- A shared symbol definition has a stable ID, one printable grapheme, suggested
  dimensions, and semantic/provenance metadata. A grapheme can include combining
  marks, variation selectors, flags or an emoji joiner sequence.
- Each layer has placements with an ID, symbol ID, map index, anchor x/y, explicit
  width/height, foreground/background/font overrides and independent semantics.
- Occupancy maps covered cells to placement anchors. It is derived in memory rather
  than persisted as a second editable metalayer. One rectangle stays inside one map;
  same-layer overlap is rejected or handled by explicit whole-tile replacement.
- Fonts affect drawing, not saved geometry. **Paint all symbols at 1 × 1** defaults
  on for brush stamps/fill and generated terrain/routes; turn it off to use saved
  symbol/configured route dimensions. Imports retain their validated footprints.
- Whole-text labels live separately in `layers[].labels`. Their rectangles overlay
  symbols, follow layer visibility and let the browser shape complete text runs.

## Semantics and library provenance

Forest composition stays separate from layout. Legacy names such as
`Forest | oak:70, pine:30` remain editable and produce structured biome defaults
for linked symbols. Placement overrides survive history, clipboard and persistence.
The refreshed terrain defaults add `mapCategory` / `mapFeature` without inventing
forest composition. They retain stable palette IDs and a `libraryId` for their glyph.

The bundled Unicode 15.0 collections have stable collection/code-point IDs. Custom
UTF-8/JSON packs and manual scalar/sequence input create project-owned definitions.
Manual Unicode permits private-use scalars for custom fonts while rejecting invalid
scalars and unsupported standalone controls. See [library entry](symbol-library.md).

## Persistence and migration

Project saves, autosave and undo snapshots use **v3 or semantic v4**, including shared
symbols, placements, palettes, labels, embedded fonts, custom packs, semantic data,
generation presets/settings and route topology. Legacy character arrays remain an
internal working projection for older UI/generator code; they are not the v3 layout
source of truth.

v1/v2 character maps migrate to 1×1 placements without guessing dimensions from
Unicode or fonts. Existing saved terrain palettes are preserved; the refreshed
palette is adopted with **Edit palette… → Reset to Default**. Existing starter
upgrades for Underground/Structures remain. Older editors cannot fully read v3.

The legacy export API rejects rich data it cannot preserve instead of silently
flattening it. TXT/system clipboard are explicit anchor projections; HTML preserves
visual layout; ANSI has terminal-width/encoding limits and explicit lossy options.
See [migration notes](release-4.0.0.md) and [ANSI interchange](ansi-interchange.md).

## Verification

`node tests/tile-model.test.cjs` covers grapheme/metadata validation, occupancy,
collisions/boundaries, legacy migration, rich round-trips and annotation preservation.
`node scripts/check.mjs` runs all current model/codec tests and the portable build.
With a local server and browser dependencies, `--browser` also exercises both
builds on desktop/mobile. See [current validation](validation-4.0.0.md), including
the environment's remaining direct file-origin browser check.

[Universal metadata and POI generation](semantic-generation.md) extends this model
with typed fields/templates, additional visual/data layers, cell/region assignments,
protected POIs, connection rules and resolved game exports. Existing projects still
load; using semantic features/additional layers saves v4, which older editors cannot
read. Normal projects without those features continue saving v3.
