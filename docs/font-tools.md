# Map and per-symbol font tools

Choose **Map font…** in the desktop Brush panel, the mobile Tools sheet, or the
symbol library. The setting applies to the map and glyph previews, while interface
labels keep their normal font.

## Choosing a font

The chooser offers the original mono stack, generic monospace/serif/sans-serif,
a named system font family, and uploaded local fonts. A system family is a browser
preference: if it is not installed or lacks a character, the browser may use a
fallback. TERRASCII does not claim to detect complete glyph coverage.

The preview uses the selected draft font and actual grid-cell size. Paste sample
characters into it to compare box drawing, shading, CJK, combining sequences, or
emoji. **Apply font** changes the project; **Cancel** discards the draft. Changing
fonts never changes the explicit footprint or metadata of existing tiles.

Imported pack and per-symbol `fontFamily` preferences are now active. Choose a
font in saved symbol defaults, text labels, or the placement inspector. Map font
controls can disable specific preferences. See [scene editing](scene-editing.md).

## Local font files and persistence

Use a WOFF, WOFF2, TTF, or OTF file. The browser must successfully decode it before
it can be applied. Local files are not uploaded to a server. Up to four fonts may
be embedded, with a 2 MiB limit per font and a 4 MiB total binary limit. Larger
families require a smaller font/subset or an installed system font for now.

Applied fonts are embedded in project JSON and autosave. Their bytes travel with
the project and are restored asynchronously when it opens. All local font assets, including those used only by specific symbols or labels,
are also embedded in standalone HTML map exports. System fonts and fonts used only
as browser fallbacks are not embedded. Share embedded font files only where their
license permits redistribution.

Embedded assets increase project size. If browser autosave fails, the editor says
so; download a project file to retain the data. No new remote font URL is fetched
by these controls. The application's pre-existing optional Google Fonts stylesheet
remains part of its default styling.

Font changes and local-font removal can be undone. Removing a font in the dialog
only commits when you apply. A new project resets font settings. Font metadata is
validated before project state changes; a font that passes container validation
but fails the browser's decoder uses a fallback and is reported in the font status.

## Glyph fitting and layout

**Reduce glyphs that exceed their footprint** is enabled by default. It measures
width and ink bounds using the selected font and reduces oversized glyphs to fit
their existing footprint. It does not enlarge glyphs or change occupancy. Turning
it off uses the normal editor font size and can cause clipping.

This complements **Paint all symbols at 1 × 1**: that shared option changes the footprint of newly painted
and generated placements; font fitting adjusts drawing size within a placement. Combining marks
and emoji sequences are still stored as whole graphemes. Font choice does not
solve contextual joining across separate script tiles; use [whole-text labels](scene-editing.md)
for browser shaping across a word or sentence. The compact brush option starts
enabled for new sessions/projects; font fitting and occupancy remain separate.

## Validate and review

```sh
node tests/font-settings.test.cjs
node scripts/build.mjs
# Serve repository on port 3000:
python3 tests/font_tools_smoke.py
python3 tests/symbol_fonts_smoke.py
```

The browser font test uses the installed DejaVu Sans Mono TTF by default. Set
`TERRASCII_TEST_FONT` to another local TTF file when running it elsewhere. It also
requires Python Playwright and system Chromium, like the other browser checks.

Checks cover preset changes, local decoding, cancellation, embedded reloads,
independent HTML font loading, unchanged map placements, malformed uploads,
fitting of an oversized grapheme, invalid metadata rollback, undo/removal, new
projects, and mobile controls. A pure container test skips its optional system-font
fixture when that file is absent; actual decoding is checked in Chromium.

For manual review, try a system preset, then a local font file; compare glyphs in
the preview, paint with both 1 × 1 and larger footprints, save and reopen, and view
an exported HTML map. Direct `file://` automation remains blocked by this cloud
browser policy; both modular and portable editions are checked over HTTP.

[ANSI interchange](ansi-interchange.md) supports color art but does not carry font
assets. Named system fonts and missing local asset references use browser/map fallback;
JSON/HTML are the formats for retaining embedded fonts and rich placement layout.

Additional visual layers use the same font system. Metadata/POI overlays are
inspection markers; font choice does not define blocked cells, traversal cost or
elevation. Those come from [semantic fields and rules](semantic-generation.md).
