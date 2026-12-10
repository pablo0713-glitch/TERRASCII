# Variable-footprint editing: review checkpoint

## Try the workflow

Serve the source folder, or build `dist/TERRASCII.html` with `node scripts/build.mjs`.
In the desktop Brush panel or mobile Tools sheet, choose **Tile size & colors…**.
Enter one visible Unicode grapheme, set its footprint in grid cells, choose the
foreground and optional background, and click **Use tile**. Paint on the map.

Try `林` at 2 × 1, `█` at 2 × 2, or `░` over a colored background. Combining
characters and emoji sequences remain a single stored symbol. Rendering still
depends on installed fonts; the library/font compatibility viewer is a later milestone.

## Editing rules

- The underlying grid and coordinates stay regular. Footprints are explicit
  positive integer widths/heights; font changes never resize occupancy.
- Painting over any part of another placement removes that whole placement.
  During one drag stroke, new stamps do not overwrite each other.
- Erasing a covered cell removes the complete placement, including its background.
- Selection expands to include complete intersecting placements. Copy/cut/paste
  retain their dimensions, colors, symbol metadata, and placement semantics.
- Move a tile using Cut and Paste, or use **Edit placed tile…** to move, resize,
  recolor, and change its font with collision checks. See [scene editing](scene-editing.md).
- Placement and paste cannot cross map boundaries. A paste that does not fit is
  rejected as a whole. An individual stamp that does not fit leaves the map intact.
- Fill captures the connected region first, resolving covered cells to their owner.
  It lays out complete footprints that fit; any remainder stays unchanged.
- Background-only space tiles occupy their footprint and cover lower layers.
- Layer compositing clips each covered portion of a larger glyph independently,
  allowing an upper-layer tile to cover part without modifying the lower placement.

Tile controls affect the next stroke. Palette selection now loads each symbol’s saved footprint and colors; see the
[subsequent library milestone](symbol-library.md). Brush Mix samples its
symbols with the same footprint/background. Opening a project retains these
session brush settings; a new project resets them.

## Saves and metadata

Project JSON, manual saves, autosave, undo, and redo now store v3 symbol definitions
and placements. Opening v1/v2 projects migrates their character maps without
changing the original file. New saves require this editor; older TERRASCII builds
cannot read v3 files. Keep original files when reviewing migration.

Symbol IDs remain stable when unrelated symbols are added. Every placement has
an anchor and an explicit footprint; occupancy is derived, rather than persisted
as another editable layer. Existing character arrays are an internal projection
used by the 1 × 1 generators, not the saved format.

Forest composition is kept separately from layout. Existing palette biome names
remain editable; new symbol definitions carry parsed `semantic.biomeData` defaults.
Symbols linked to the palette follow later forest-default edits, including after
saving and reopening. Per-placement semantic overrides survive copy/paste, saving,
and history.
There is no new semantic-metadata editing UI in this milestone.

Selected-map JSON contains one map and the active layer, with coordinates rebased
to map 0. HTML map exports preserve footprints and backgrounds. Plain text and
system-clipboard text are an anchor-and-space projection: arbitrary rectangular
layouts and colors require JSON or HTML for faithful preservation. The subsequent [ANSI interchange milestone](ansi-interchange.md) adds color-art
export with explicit compatibility checks and fallback.

## Generators

The subsequent [terrain-generation milestone](terrain-generation.md) makes Weighted
and Perlin output footprint-aware, including colors, biome defaults, and independent
settings for same-glyph variants. Water and road generation still use 1 × 1 output
and remove complete intersecting placements.

## Validation and review

Run:

```sh
node tests/tile-model.test.cjs
node scripts/build.mjs
# With the repository served on port 3000:
python3 tests/browser_smoke.py
python3 tests/rich_editor_smoke.py
```

The model checks include malformed metadata, grapheme boundaries, occupancy,
collisions, boundaries, and legacy conversion. Browser checks cover both modular
and portable HTTP editions, plus touch controls on mobile. They exercise editing,
autosave, actual project-file loading, HTML export rendering, whole-tile selection,
cut/paste movement, rejected pastes, layer compositing, generation, emoji sequences,
biome migration, stable symbol IDs, and rollback after invalid loads.

For manual review, try an existing project, the example footprints above, a cut/paste
move, erase/undo, saving and reopening, and a colored HTML export. Direct `file://`
validation remains unavailable under this environment's browser policy.

The subsequent [symbol-library milestone](symbol-library.md) replaces the reference
modal and adds bundled CP437 and geometry packs. Broader pack imports, font tooling,
and ANSI interoperability follow.

**Paint all symbols at 1 × 1** is enabled by default for new editor sessions and
new projects. Turn it off to paint each symbol at its saved width and height.
The toggle affects brush painting/fill, not saved defaults or existing placements.
The Symbols panel and mobile symbol sheet have an **Edit palette…** link at the
bottom for opening the Palette Builder.
