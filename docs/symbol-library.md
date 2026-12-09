# Symbol-library review checkpoint

Open **Symbols** to browse the new library viewer. Search by character, name,
Unicode code point (`U+2502`), or CP437 byte (`byte 179`). Filters and pagination
keep the collection manageable. Selection persists across searches and packs;
the selection count includes entries outside the current filter. Clear it when
starting a different group.

## Bundled collections

| Pack | Entries |
| --- | ---: |
| TERRASCII map examples | 79 |
| Printable ASCII | 95 |
| Classic DOS / CP437 | 255 |
| Map geometry & arrows | 368 |
| Braille patterns | 256 |
| Unicode map samples | 10 |
| Total, including glyphs repeated across packs | 1,063 |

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
and cell size. Choose foreground and optional background colors, then:

- **Add to palette** adds the selection to the active layer without changing the brush.
- **Add & paint** also selects the last-focused selected entry and enters paint mode.

Repeatedly adding the same library entry to the same layer keeps its existing
palette defaults. Different packs may supply the same glyph as independent entries.
Their identity, names, and defaults stay separate. Library additions can be undone.

The viewer does not guarantee font coverage. A missing or differently rendered
glyph depends on the browser's available fonts. Project-wide font selection and local loading are available through
[Map font…](font-tools.md); per-symbol font activation remains later work. Preview colors apply when adding new entries; they do
not overwrite existing palette entries on a repeated add.

## Saved defaults versus stroke overrides

Selecting a palette symbol now loads its saved width, height, foreground, and
background. Existing symbols default to 1 × 1 with no background. In **Palette**,
choose the symbol row's **Tile…** button to edit those defaults. Saving defaults
selects that symbol for painting and is undoable. Changes affect future placements;
existing placements keep their explicit footprints and styles.

**Force 1 × 1** in the desktop Brush panel or mobile Tools sheet shrinks new
paint/fill placements to one cell, retaining colors. It stays enabled across palette
selections; turning it off restores configured footprints. It does not resize
existing tiles or change saved symbol defaults. This session brush override starts
off and resets for a new project.

**Tile size & colors…** remains a temporary override for the next stroke. Selecting
another palette entry loads that entry's defaults. Brush Mix continues to use one
shared footprint and background for the stroke; heterogeneous mix sizes are not
implemented.

Pasting Unicode into a manually edited or new palette symbol preserves the full
visible grapheme. It does not infer a footprint: set its saved defaults explicitly.
Library sample defaults are curated suggestions, not automatic width measurements.

Defaults and library provenance survive project JSON, autosave, and palette
JSON/TXT/HTML round-trips. The subsequent [terrain-generation milestone](terrain-generation.md) applies
saved footprints and distinct palette identities to Weighted/Perlin output.
Water/route generation still produces 1 × 1 cells.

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
```

Pack data can be regenerated with `python3 scripts/generate-symbol-packs.py`.
It uses Python's CP437 codec and Unicode character names; no downloads are needed.

For manual review, add a CP437 box or shading character, add `林` from Unicode
samples, select a 1 × 1 symbol and switch back, edit the saved defaults, and save/reopen.
Try adding a combined glyph manually and setting its footprint. A portable build
is generated at `dist/TERRASCII.html`; direct local-file browser validation remains
unavailable under this environment's browser policy.

The subsequent [pack-import milestone](symbol-pack-imports.md) adds UTF-8 text and
JSON library imports. Font tools, ANSI interchange, text labels, placement editing,
and footprint-aware generation are now included; see the [release guide](release-4.0.0.md).
