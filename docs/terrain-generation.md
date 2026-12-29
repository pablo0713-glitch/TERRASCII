# Footprint-aware terrain generation

Weighted and Perlin terrain generation preserve symbol identity, foreground/background,
fonts and semantic defaults. **Paint all symbols at 1 × 1** applies to generation as
well as manual painting and defaults on. With it enabled, generated symbols occupy
one cell; with it disabled, generation uses each symbol's saved width and height.
Saved palette dimensions are preserved. Brush radius and temporary next-tile overrides
still apply to manual painting only. The shared checkbox is available in Generate,
the Brush panel and mobile Tools.

Opening Generate Terrain and dismissing it without edits preserves the saved
configuration and any current progression proof. The editor can display suggested
sectors, categories, weights and bands without writing them into the project.
Changing settings or applying generation can affect validation. Check the status
in **Inspect & generate** before exporting.

## Try the forest example

1. In a test project, use **Palette → Load Palette** with
   [forest-footprints.palette.json](../examples/forest-footprints.palette.json).
2. Open **Generate → Presets → Import Presets** with
   [forest-footprints.presets.json](../examples/forest-footprints.presets.json), then load it.
3. Turn off **Paint all symbols at 1 × 1**, then choose Weighted or Perlin and generate a map. Large oak canopies use 2 × 2;
   smaller pine canopies use 1 × 1. Both display `T`, with distinct colors/biome defaults.
4. Try **Skip occupied**, change the seed, undo, and save/reopen the project.

Loading a palette replaces the active layer's palette, so use a test project or
keep a saved copy of the original palette. This is a palette example, not a library-pack file.

## Placement rules

Generation plans all selected maps before editing them. A footprint cannot cross a
map boundary, overlap another new placement, or intersect a protected cell.

- **Overwrite** replaces whole existing placements that intersect new output.
- **Skip occupied** protects every cell of existing placements, including styled
  or explicitly placed blank symbols. Legacy non-space characters/color overrides
  are also protected. Coherence does not alter these protected cells.
- Weighted generation chooses by relative weight, then falls back to a fitting
  enabled symbol if needed. A zero-weight symbol is never used as a fallback.
- Perlin packs within contiguous regions of the chosen symbol intention. A smaller
  fallback must have a band covering the preferred symbol's band. It cannot cross
  a different region to complete a footprint.
- If nothing compatible fits, that area is reported as unfilled. Existing content
  stays unless its owning placement was removed whole by neighboring output.
- Perlin gaps snap to the nearest enabled band unless an enabled plain-space symbol
  allows gaps. Intentional gaps clear existing cells in Overwrite mode.

Weights describe placement choices, not exact percentages of covered area. A larger
symbol naturally covers more cells. Fractional weights/bands are retained, so
large collections do not silently round every default weight or band to zero.

## Seeds and coherence

Weighted and Perlin share an integer seed. Same seed, palette order/defaults,
parameters, selected-map geometry, and protected content reproduce the same layout.
Placement IDs can differ between runs; they are not part of the visual seed result.
Each map's random stream is independent, so adding another selected map does not
change a previously selected map's weighted result.

Perlin samples world coordinates. Coherence smooths symbol intentions before
packing instead of changing individual cells of completed tiles. This can change
old generator results; it prevents smoothing from splitting footprints or detaching
colors and biome metadata.

## Controls, presets, and persistence

Generator rows show symbol dimensions and saved colors. Collections are paged in
100-symbol groups; all selected symbols participate, including those off the current
page. Click a Perlin bounds label to edit exact fractional values numerically.

Generation settings, selected maps/categories, the last terrain mode, and the seed
are saved with projects and autosave. Invalid generation metadata rejects a load
without changing the current project. Legacy projects without this optional data
start with standard generator defaults.

New presets record symbol identities and portable descriptors. Applying them prefers
stable palette IDs, then library identity, then an unambiguous glyph/name/category/
footprint match. Unmatched or ambiguous entries are reported instead of assigned to
the wrong forest type. Applying a preset affects the current layer's settings.
Older glyph-keyed presets apply their value to every matching glyph, preserving
the old shared-character behavior. Preset imports validate terrain settings before
adding the batch. Plain-text preset exports show readable symbol names/dimensions.

The last-run report includes placements, clear targets, unfilled cells, and protected
cells. A zero-weight, disabled-band, invalid, or non-fitting run does not partially
edit the map. Undo restores the previous map and metadata.

## Scope and checks

Roads, paths, rivers and streams now use [connected rectangular route pieces](connected-routes.md).
Lake depth rings remain single-cell regions, staged transactionally with water
routes. [Per-symbol fonts and shaped text labels](scene-editing.md) are also available.

New projects use the [library-backed terrain palette](default-terrain-palette.md),
including saved dimensions and map-role semantics. Compact brush mode starts enabled
but generation still uses saved sizes. Existing saved terrain palettes remain intact;
adopt the refreshed palette using **Edit palette… → Reset to Default**. Water flow
categories are excluded from weighted/Perlin candidates, while Land, Elevation,
Vegetation and Features remain eligible.

```sh
node tests/terrain-planner.test.cjs
node scripts/build.mjs
# Serve repository on port 3000:
python3 tests/terrain_generation_smoke.py
```

Checks cover seeded layouts, collisions/bounds, protected cells, smoothing,
compatible border variants, duplicate-glyph identity, colors/biomes, selected maps,
invalid/no-op runs, legacy/portable presets, settings reload, paging, exact band
editing, and mobile generation. The modular and portable editions are checked over
HTTP; direct `file://` automation remains unavailable.

## Generate around protected POIs

Fixed/applied POIs and `generation.protected` values protect their cells during
Overwrite as well as Skip. Protection expands to an entire existing tile when any
covered cell is protected. A blocked-navigation value alone describes movement;
use generation protection too when the painted obstacle must be retained.

**Metadata & POIs… → Inspect & generate** can stage current weighted/Perlin settings
on a selected visual layer, then place required POIs and plan constrained roads.
Only the combined valid preview is committed, as one undo action. Failure leaves
terrain and history unchanged. See [semantic generation](semantic-generation.md).
