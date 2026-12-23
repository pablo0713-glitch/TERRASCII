# Symbol Library and Palette Builder

Open **Symbols** to browse the new library viewer. Search by character, name,
Unicode code point (`U+2502`), or CP437 byte (`byte 179`). Filters and pagination
keep the collection manageable. Selection persists across searches and packs;
the selection count includes entries outside the current filter. Clear it when
starting a different group.

## Manually entering Unicode

Expand **Add custom Unicode…** in the library. Choose **Type or paste a character**
for a literal glyph or **Enter hexadecimal code points** for a Unicode value.
Accepted code forms include `U+1F332`, `0x1F332`, and `1F332`. Separate code points
with spaces or commas to create one complete grapheme, such as `U+0065 U+0301`
(combined e with acute) or `1F469 200D 1F33E` (farmer emoji sequence).

The live preview shows the glyph and code points before anything is saved. You can
set an optional name and explicit width/height. Known glyphs use the library name
when the name is blank; other glyphs use a Unicode code-point label. Dimensions
default to 1×1 and can be set from 1 through 64, just like imported pack defaults.

**Save to library** stores the entry in the project's **Manual Unicode** collection
and selects it. Then use **Add to palette**, **Add & paint**, or the Palette Builder's
**Use symbol / Add to category** action. Saving an existing glyph selects its saved
entry without creating a duplicate or overwriting its existing name/defaults.
The collection supports project save/load, undo/redo, and JSON pack export.

Private-use code points are supported for custom fonts. Valid scalar values are
required: surrogate halves, out-of-range values, control characters, standalone
format/combining characters, and inputs containing multiple separate symbols are
rejected. Enter those separate symbols one at a time, or use a text pack for bulk
imports. Spaces are accepted and previewed as ␠ while retaining their actual value.
Glyph availability still depends on the selected font.

## Choosing from the Palette Builder

The builder still accepts typed or pasted characters. Each existing symbol row now
has **Library…** to choose one replacement. Each category's add row also has
**Add from library…** to select several library entries for that category.

Search, pack filters, previews, and imported language packs work in both pickers.
Choose **Use symbol** for replacement or **Add to category** for additions. The
builder reopens after applying. Escape, the close button, or the library backdrop
cancels the picker and returns to the builder without clearing unfinished input.

Replacement keeps the palette entry's identity and uses the selected library name,
glyph, dimensions, and supplied colors/font/metadata. Existing custom metadata is
kept where the library supplies no replacement. Adding skips library entries already
in that category; the same library symbol can still be used in another category.
Both operations support undo/redo and project persistence. Normal library browsing
continues to offer **Add to palette** and **Add & paint**.

## Refreshed default terrain palette

New projects use library-linked land textures, water marks, elevation shapes, plant
glyphs, and site icons. See [the terrain palette guide](default-terrain-palette.md)
for the full legend and how to adopt it in existing projects.

## Bundled collections

The library now includes 34 additional Unicode categories, plus printable ASCII,
covering all 35 requested graphical groups. There are 15,474 entries and 11,693
distinct characters/graphemes across the full library. The Collection menu groups
Unicode categories, core map packs and imports and shows their entry counts.
See [Unicode coverage and category counts](unicode-collections.md) for the complete
list, spacing policy, width defaults and regeneration instructions.

The following core collections remain available with their existing IDs:

| Pack | Entries |
| --- | ---: |
| TERRASCII map examples | 79 |
| Printable ASCII | 95 |
| Classic DOS / CP437 | 255 |
| Map geometry & arrows | 368 |
| Braille patterns | 256 |
| Unicode map samples | 10 |
| Core subtotal, including glyphs repeated across packs | 1,063 |

CP437 contains every byte position from 1 through 255. Positions 1–31 and 127
use classic DOS graphical conventions rather than control characters. NUL
(byte 0) has no visible map glyph and is excluded. Byte 255 remains a nonbreaking
space. Entries store Unicode glyphs, not legacy encoded bytes.

Box drawing, block elements, shading, geometry, and arrows are available alongside
braille textures. Unicode samples include selected CJK characters with explicit
2 × 1 defaults, a combining sequence, and an emoji sequence. This is a starter
collection, not a claim to cover every writing system or every Unicode character.

## Add, preview, and paint

Select one or more entries. The last clicked entry is previewed using the map font
and cell size, honoring symbol font preferences when enabled. Choose foreground and optional background colors, then:

- **Add to palette** adds the selection to the active layer without changing the brush.
- **Add & paint** also selects the last-focused selected entry and enters paint mode.

Repeatedly adding the same library entry to the same layer keeps its existing
palette defaults. Different packs may supply the same glyph as independent entries.
Their identity, names, and defaults stay separate. Library additions can be undone.

The viewer does not guarantee font coverage. A missing or differently rendered
glyph depends on available fonts. [Map font…](font-tools.md) provides fallback/local
fonts, and saved symbol defaults support specific preferences. Preview colors fill
missing defaults when adding new entries; repeated adds keep existing defaults.

## Saved defaults versus stroke overrides

Selecting a palette symbol now loads its saved width, height, foreground, and
background and font preferences. Legacy entries without saved dimensions default
to 1 × 1 with no background; library-linked starters retain library dimensions. In **Palette**,
choose the symbol row's **Tile…** button to edit those defaults. Saving defaults
selects that symbol for painting and is undoable. Changes affect future placements;
existing placements keep their explicit footprints and styles.

**Paint all symbols at 1 × 1** in the desktop Brush panel, mobile Tools sheet or
generation dialogs shrinks new paint/fill placements and generated terrain/routes
to one cell, retaining colors. It stays enabled across palette
selections; turning it off restores configured footprints. It does not resize
existing tiles or change saved symbol defaults. This shared session override starts
enabled and resets enabled for a new project.

**Tile size & colors…** remains a temporary override for the next stroke. Selecting
another palette entry loads that entry's defaults. Brush Mix continues to use one
shared footprint and background for the stroke; heterogeneous mix sizes are not
implemented.

Pasting Unicode into a manually edited or new palette symbol preserves the full
visible grapheme. It does not infer a footprint: set its saved defaults explicitly.
Library sample defaults are curated suggestions, not automatic width measurements.

Defaults and library provenance survive project JSON, autosave, and palette
JSON/TXT/HTML round-trips. [Terrain generation](terrain-generation.md) uses saved
footprints and distinct identities. [Route generation](connected-routes.md) supports
rectangular connected pieces; lake rings remain single-cell regions.

Layout occupancy stays separate from biome metadata;
forest-default editing continues to apply to linked symbols.

## Validate and review

```sh
node tests/tile-model.test.cjs
node tests/symbol-packs.test.cjs
node scripts/build.mjs
# Serve repository on port 3000, then:
python3 tests/browser_smoke.py
python3 tests/rich_editor_smoke.py
python3 tests/symbol_library_smoke.py
python3 tests/compact_tiles_smoke.py
python3 tests/palette_library_smoke.py
python3 tests/unicode_library_smoke.py
python3 tests/manual_unicode_smoke.py
python3 tests/default_palette_smoke.py
```

Pack data can be regenerated with `python3 scripts/generate-symbol-packs.py`.
It uses Python's CP437 codec and Unicode character names; no downloads are needed.

For manual review, add a CP437 box or shading character, add `林` from Unicode
samples, select a 1 × 1 symbol and switch back, edit the saved defaults, and save/reopen.
Try adding a combined glyph manually and setting its footprint. A portable build
is generated at `dist/TERRASCII.html`; direct local-file browser validation remains
unavailable under this environment's browser policy.

Related guides cover [pack imports](symbol-pack-imports.md), [fonts](font-tools.md),
[labels and placement editing](scene-editing.md), and [ANSI](ansi-interchange.md).
The Symbols panel and mobile symbol sheet have **Edit palette…** at the bottom.
Desktop Brush Mix controls remain in Brush; mobile mix controls remain in the
symbol sheet. Hovering a map cell shows its symbol name, plus rich-tile size/anchor.

## Universal symbol metadata

Declare fields in **Metadata & POIs…** and use typed shorthand in a symbol name,
for example `Woodland | ecology.trees={"oak":70,"pine":30}; movement.cost=3`.
Structured values survive cleaned-name JSON exports. Existing forest syntax remains
compatible; templates, cell/region data, extra layers and POI constraints are
described in [semantic generation](semantic-generation.md).
