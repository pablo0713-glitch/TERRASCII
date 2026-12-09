# TERRASCII architecture

The source is a dependency-free browser application using classic scripts in
`index.html`. Scripts share the existing editor globals to preserve inline handlers
and the desktop/mobile UI. `styles/editor.css` contains the presentation rules.
`scripts/build.mjs` embeds the same scripts and CSS into `dist/TERRASCII.html`, escaping
HTML script terminators inside JS strings. Source and portable distributions run
the same browser suites.

## Data and geometry

The pure `tile-model.js` defines project schema v3: shared symbol definitions and
per-layer placements. A placement owns an explicit map-local rectangular footprint,
style overrides, and semantic metadata. An occupancy index derives covered cells
from anchors, detects overlaps, and preserves one source of truth for geometry.
Map-cell projections remain available to legacy editor code; they are rebuilt on
load. Old v1/v2 maps migrate to 1×1 placements without inferring character widths.

Graphemes are segmented with Intl.Segmenter; glyphs can include combining characters,
variation selectors, flags or ZWJ sequences. One glyph does not imply one code point
or an automatically measured footprint. Foreground/background styling and font choice
remain independent of occupancy. Forest/biome semantic metadata remains independent
of geometry and survives transforms, clipboard operations and generation.

`scene-model.js` validates whole-text annotations and placement transforms. Labels
are a separate `layers[].labels` collection. Their rectangles fit inside a map but
do not reserve symbol cells. Complete runs render through browser text shaping with
language/direction/font controls. Layer visibility controls both symbols and labels.

## Modules

| Module | Responsibility |
|---|---|
| `editor.js` | Original UI, layer/grid state, maps, palettes, dialogs, history, imports/exports |
| `tile-model.js`, `rich-editor.js` | Pure placement model, migrations, runtime occupancy, whole-tile editing, clipped rendering and HTML |
| `symbol-reference.js`, `symbol-packs.js` | Curated names and bundled display-symbol data |
| `symbol-library.js` | Paginated viewer, previews, palette identity, saved symbol defaults |
| `pack-io.js`, `pack-imports.js` | Validated UTF-8/JSON language packs, preview and embedded project catalogs |
| `font-settings.js`, `font-tools.js` | Font validation, bounded embedded assets, activation, metrics and fallback preferences |
| `ansi-codec.js`, `ansi-tools.js` | SGR parsing/encoding, CP437 interchange, previews, strict/lossy projections |
| `terrain-planner.js`, `terrain-generation.js` | Seeded whole-footprint packing, regions, protected cells and portable presets |
| `route-planner.js`, `route-tools.js` | Pure lattice A* routes, topology merge, connected pieces and staged lake transactions |
| `scene-model.js`, `scene-tools.js` | Annotation validation/rendering/clipboard/export, font preferences, placement inspector |

Browser adapters wrap project construction/loading and initialization in script
order. New settings validate before delegating so failed loads preserve existing
state. History records complete v3 snapshots; undo/redo follows the same loader.
Local font decoding is asynchronous and uses an activation generation to avoid stale
completion. Autosave catches storage failures; embedded assets can exceed quota.

Each rendered cell clips a positioned glyph surface so rich footprints remain
visible under partial layer overlap. An absolute annotation host overlays the grid
for shaped text. HTML exports reproduce these surfaces and embed font assets.
Plain text projects anchor glyphs and provides annotation summaries. ANSI export
requires representable terminal widths; incompatible projections and label omission
require explicit selection. JSON carries the complete model.

## Generation and transactions

Terrain uses pure plans before mutation. Weighted/Perlin candidates retain symbol
IDs, dimensions, colors and semantic defaults. Skip masks protect entire footprints.
Preset symbol mappings prefer stable identity, then unambiguous content matches.

Routes use rectangular lattices whose dimensions divide each map. A* finds complete
paths, merges signed connections at intersections and rejects unreachable routes.
Lake generation runs against a detached working layer with rendering/history/storage
suppressed. Only a complete lake/route plan replaces the original layer and creates
one undo action. Routes persist topology as semantic data; manual edits do not
recompute neighbors automatically.

## Verification and release

`node scripts/check.mjs` checks JS syntax, pure model/codec tests and portable
embedding. `--browser` additionally runs source/portable, desktop/mobile regression
suites on localhost:3000. The performance suite records a bounded larger workload.
`python3 scripts/release.py` creates a deterministic archive with source, portable
HTML, docs, examples, tests and a verified per-entry SHA-256 manifest.

Application release 4.0.0 retains project schema 3. Optional new fields default for
older projects. [Release notes](docs/release-4.0.0.md) describe migration and supported
limits. Historical milestone docs explain the earlier stages; the release and
scene/route guides describe the complete behavior.
