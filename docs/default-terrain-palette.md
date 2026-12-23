# Default terrain palette

The starter terrain palette contains 48 map symbols plus Clear. Each entry links
to a bundled Symbol Library character and keeps a map-specific name, color, stable
palette ID, suggested library dimensions, and `semantic.mapCategory` / `mapFeature`.

| Category | Selection and purpose |
|---|---|
| Land | `.` grassland, `·` plains, `░` sand, `▒` gravel, `⠄` bare soil, `⠿` rough ground, `∴` badlands, `▤` cultivated fields |
| Water | `~` shallow water, `≈` deep water, `≋` waves, `∿` streams, `↝` currents, `═` / `║` river channels, `⊙` springs, `♨` hot springs |
| Elevation | `△` foothills, `▲` peaks, `⛰` mountain ranges, `∧` ridges, `⊓` cliffs, `▼` basins, `●` boulders, `◌` scree, `⬢` rock outcrops, `█` impassable rock |
| Vegetation | `♣` broadleaf woodland, `♠` conifer woodland, `♧` open woodland, `🌳` deciduous trees, `🌲` evergreens, `🌴` palms, `🌵` cacti, `🌱` seedlings, `☘` groundcover, `⚘` flowers |
| Features | `⌂` villages, `▣` towns, `⛫` forts, `♜` towers, `⛺` camps, `⚑` landmarks, `◎` points of interest, `⚠` hazards, `◆` resources, `⚒` mines, `†` memorials |

Land textures keep filled regions quiet. Elevation marks distinguish peaks, ridges,
and depressions by silhouette. Plant and site glyphs offer more recognizable visual
shorthand than arbitrary letters. River channel symbols remain compatible with the
existing Water generator. Water is excluded from weighted/Perlin terrain selection.
These are map conventions; their meanings need not match the original Unicode names.

**Paint all symbols at 1 × 1** is enabled by default, so painted and generated symbols stay compact.
Turn it off to use each entry's saved library dimensions, or customize them using
Palette → Tile…. Some plants and sites use emoji; their appearance and tintability
vary by font/browser. Woodland card-suit markers offer simple monochrome alternatives.

New projects use this palette. To adopt it in an existing terrain layer, choose
**Edit palette… → Reset to Default**. Reset preserves painted map data and supports
undo/redo. Loading saved projects does not append the new terrain defaults to their
existing palettes. Underground and Structures keep their existing starter palettes.
Existing forest/biome metadata remains editable; map-feature tags do not invent a
forest composition or replace custom biome definitions.

Desktop Brush Mix controls are in Brush, leaving the Symbols panel focused on the
palette and its bottom **Edit palette…** link. Cell hover labels use map-specific
symbol names rather than showing only a glyph. **Library…** / **Add from library…**
in the builder can replace or extend these defaults. Custom Unicode entry and
imported packs are available through the same library picker.

The pure factory is `src/default-palette.js`; its tests verify unique glyphs/IDs,
exact library provenance, suggested sizes and independent palette copies.
`tests/default_palette_smoke.py` checks painting, water-category exclusion, saved
palette preservation, reset/history and source/portable desktop/mobile behavior.

Default map-role tags do not automatically make a glyph passable or blocked. Define
user navigation fields on symbols or regions through
[Metadata & POIs…](semantic-generation.md) to constrain generation. Starter visual
layers can be extended/reordered, and additional data/height layers remain separate
from the palette and physical rendering order.
