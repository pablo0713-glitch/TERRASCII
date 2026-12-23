# Variable-footprint editing

A tile occupies an explicit rectangle of regular grid cells. Width and height are
integer cell counts; neither Unicode code points nor fonts determine occupancy.

## Compact painting and larger symbols

**Paint all symbols at 1 × 1** is enabled by default in a new session or project.
The desktop Brush panel, mobile Tools sheet and generation dialogs share this
setting. It affects new brush/fill stamps, weighted/Perlin terrain, road/water route
pieces and generated POI connections. Turning it off restores saved symbol sizes
and configured route-piece dimensions. Colors, fonts and metadata are preserved.
Existing placements, saved dimensions, imports and clipboard geometry retain their
own sizes. Changing the setting invalidates a pending semantic generation preview.

For a larger tile, turn that option off, then either select a symbol with saved
larger dimensions or choose **Tile size & colors…**. Enter a complete glyph, width/
height, foreground and optional background, then **Use tile**. Try `林` at 2×1,
`█` at 2×2, or shaded `░` with a background. Font fitting can reduce drawing inside
the rectangle; glyph coverage and emoji appearance still depend on fonts.

Palette selection loads saved size/colors/font preferences. **Tile…** in the Palette
Builder edits those defaults; **Tile size & colors…** is a temporary next-stroke
override. Brush Mix uses one shared footprint/background for a stroke, rather than
individual mix-entry sizes. Its desktop controls are in Brush, not Symbols; mobile
mix controls remain in the symbol sheet.

## Editing and palette access

- Painting or erasing any covered cell replaces/removes its complete placement.
  New stamps in a single drag stroke do not overwrite each other.
- Rectangle, line and freehand selection target exact cells for metadata, including
  cells inside larger tiles. Add/remove/toggle combines disconnected selections
  across sectors; shapes can also be dragged across sector boundaries.
  **Inspect selected cell data…** sits above **Clear selection** in the selection
  controls on desktop and mobile.
  Rectangle copy/cut expands to complete intersecting tiles and labels within one
  sector; irregular or multi-sector copy/cut is refused. Paste preserves rich data and rejects map-edge overflow.
  Metadata replacement/erase targets exact cells on the selected tilemap layer,
  preserving other layers and the visual glyphs. See [metadata selection](semantic-generation.md#layers-and-metadata-on-cells).
- Fill captures the connected region, resolves covered cells to owners, and places
  only complete fitting footprints; remainders stay unchanged.
- Background-colored blank tiles occupy cells and cover lower layers. Composition
  clips individual covered portions when an upper layer partially covers a tile.
- **Edit placed tile…** moves, resizes, recolors, changes glyph/font, and preserves
  placement identity/semantics. Collisions reject unless replacement is enabled.
- Cell hover text shows the symbol's name; rich tiles also show dimensions and anchor
  coordinates. Covered cells identify the same owner. Linked palette renames update
  the hover name.
- **Edit palette…** appears at the bottom of desktop Symbols and the mobile symbol
  sheet. The builder retains type/paste input and provides **Library…** replacement
  and **Add from library…** category selection. See [the library guide](symbol-library.md).

## Saves, semantics and generation

JSON saves, autosave and history use v3 symbols/placements or semantic v4. v1/v2 maps migrate to
1×1 without changing the original file. Forest/biome semantics remain separate from
geometry, and linked defaults and placement overrides survive round-trips.
New projects reset session brush settings to compact painting; opening a project
keeps the session's current brush override.

Selected-map JSON rebases placements/labels to map 0 and includes the active layer.
HTML retains rectangular drawing, backgrounds, labels and local fonts. TXT and
system-clipboard text project anchor glyphs into rows; they cannot preserve all
rich layout. [ANSI export](ansi-interchange.md) checks terminal compatibility and
requires explicit replacement/label omission where necessary.

[Weighted/Perlin generation](terrain-generation.md) uses saved dimensions, colors,
identities and semantics. [Road/water routes](connected-routes.md) use connected
rectangular pieces; lake rings remain single-cell regions. All have whole-tile
protection/replacement rules.

## Checks

```sh
node scripts/check.mjs
# With a server on port 3000, Playwright and system Chromium:
python3 tests/compact_tiles_smoke.py
python3 tests/rich_editor_smoke.py
python3 tests/scene_tools_smoke.py
python3 tests/default_palette_smoke.py
```

These cover default compact mode/reset, opting into larger tiles, whole-tile editing,
clipboard, compositing, annotations, history and persistence. Named hover labels
were also verified through targeted browser checks; see the validation report.
For overall evidence and manual file-origin limits, see [validation](validation-4.0.0.md).

[Universal metadata and POI generation](semantic-generation.md) extends this model
with typed fields/templates, additional visual/data layers, cell/region assignments,
protected POIs, connection rules and resolved game exports. Existing projects still
load; using semantic features/additional layers saves v4, which older editors cannot
read. Normal projects without those features continue saving v3.
