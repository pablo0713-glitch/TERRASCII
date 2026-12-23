# Labels, fonts, and placed tiles

Choose a map first. The desktop Brush panel and mobile Tools sheet both offer
**Text labels…** and **Edit placed tile…**. Coordinates start at zero.

## Whole text labels

Use a label for names, sentences, Arabic, Indic scripts, and other text requiring
shaping across characters. The browser shapes the complete text run. Set its map,
column, row, rectangular size, text direction, language tag, colors, font, and size.
Auto fit shrinks text down to 6 px; longer text can still clip, so preview it and
increase the rectangle when needed. A label must fit entirely inside one map.

Labels form a separate annotation collection on each existing layer. They overlay
that layer's symbols without reserving symbol cells. Labels follow the configurable visual stack (Underground → Terrain → Structures
by default) and layer visibility. Use the label list to edit
or delete an existing label. Grid selection expands to include intersected labels
and complete tiles. Internal copy/cut/paste preserves both; copying as plain text
cannot carry label geometry. Clearing a map/layer clears its labels too.

JSON preserves full annotation data. HTML preserves layout, shaping, colors,
direction and embedded fonts. TXT includes a separate label summary. ANSI export
requires explicit permission to omit labels, since a terminal grid cannot preserve
their layout. Label and tile edits participate in undo/redo and autosave.

## Symbol and label fonts

**Map font…** selects the project fallback font and imports local TTF, OTF, WOFF,
or WOFF2 assets (up to four fonts, 2 MiB each, 4 MiB total). **Honor symbol and label
font preferences** can turn all specific preferences off temporarily.

**Saved symbol defaults** has a Font selector. Choose the map font, a system font,
an imported asset, or a named installed family. Imported packs inherit their
`fontFamily` unless a symbol has its own preference. Local assets can be referenced
by their selected asset ID or matching filename/family hint. The placement inspector
can give an existing tile its own font. Labels also have a Font selector.

All local font assets are embedded in project JSON and HTML exports, including
assets used only by individual symbols. Missing fonts fall back to the map font and
browser glyph fallback. A font never changes saved occupancy. Font coverage and
emoji appearance depend on the browser and installed fonts. Only distribute fonts
you are entitled to share with a project.

## Placement inspector

Choose a placed symbol from the active map. Edit its glyph, map index, column,
row, width, height, foreground, background, or font, then apply. Selection helps
choose the initial tile; the list also works without selection. Blank foreground
inherits palette color. This edits a placement, not the palette defaults.

Transforms preserve placement identity and biome/semantic metadata. Occupied target
cells reject the edit unless **Replace complete overlapping tiles** is enabled.
Replacement removes every touched tile in full. Boundaries always reject; a tile
cannot straddle maps. Undo restores the original tile and any replacements.

Variable size means rectangular occupancy in integer grid cells. Copy/pasting a
new glyph does not infer size from its Unicode code point. Set saved dimensions,
use the temporary next-tile controls, or use **Paint all symbols at 1 × 1**. This
shared override starts enabled for new sessions/projects. It also controls generated
terrain and route pieces. Turn it off to use saved/configured dimensions. Existing
placements and imported geometry retain their sizes.

Hover labels identify symbols by name and show rich-tile dimensions/anchor positions.
To edit saved defaults, use the bottom **Edit palette…** link in desktop Symbols or
the mobile symbol sheet. The builder also offers library selection and manual Unicode
entry through its picker; see [the Symbol Library guide](symbol-library.md).

Use **Metadata & POIs…** for typed data on cells/regions and semantic POI markers.
Those overlays are independent of text labels and visual order; physical elevation
is an explicit field. See [semantic generation](semantic-generation.md).

## Show or hide text labels

Use **Hide text labels / Show text labels** beside **Text labels…** in the desktop
Brush panel or mobile Tools sheet. This toggles text annotations across all maps
and remembers the view preference in this browser. Hidden labels remain editable,
saved in project JSON and included in HTML/text exports under their existing rules.
The toggle does not change layer visibility, metadata/POI overlays or undo history.
Canvas screenshots follow the displayed view.
