# TERRASCII architecture

The source is a dependency-free browser application using classic scripts in
`index.html`. Scripts share the existing editor globals to preserve inline handlers
and the desktop/mobile UI. `styles/editor.css` contains the presentation rules.
`scripts/build.mjs` embeds the same scripts and CSS into `dist/TERRASCII.html`, escaping
HTML script terminators inside JS strings. Source and portable distributions run
the same browser suites.

## Data and geometry

The pure `tile-model.js` defines v3 placements and the extended v4 semantic project format: shared symbol definitions and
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
| `symbol-reference.js`, `symbol-packs.js` | Curated names and generated Unicode 15.0 display collections |
| `default-palette.js` | Pure library-backed terrain starter factory, stable palette IDs and map-role semantics |
| `symbol-library.js` | Grouped/paginated viewer, cached search, palette identity/defaults and category-aware builder pickers |
| `pack-io.js`, `pack-imports.js` | Validated UTF-8/JSON packs, manual scalar/grapheme input, previews and embedded project catalogs |
| `font-settings.js`, `font-tools.js` | Font validation, bounded embedded assets, activation, metrics and fallback preferences |
| `ansi-codec.js`, `ansi-tools.js` | SGR parsing/encoding, CP437 interchange, previews, strict/lossy projections |
| `terrain-planner.js`, `terrain-generation.js` | Seeded whole-footprint packing, regions, protected cells and portable presets |
| `route-planner.js`, `route-tools.js` | Pure lattice A* routes, topology merge, connected pieces and staged lake transactions |
| `metadata-model.js` | Typed fields/templates, cell-owner validation, strict single assignments, rectangle subtraction/replacement, safe shorthand and resolution |
| `progression-model.js` | Monotonic key/visit reachability, conditional POI masks and physical prerequisite cut checks |
| `semantic-planner.js` | Pure bounded POI placement, cost-aware connections, shortest-path constraints and network topology |
| `selection-model.js`, `selection-tools.js` | World-coordinate cell masks, cross-sector interpolated gestures, set operations and sector-local rectangle compression for metadata; transient selection state |
| `semantic-tools.js` | Layer/rule UI, protection, staged terrain, atomic preview/apply, v4 persistence and resolved game exports |
| `scene-model.js`, `scene-tools.js` | Annotation validation/rendering/clipboard/export, font preferences, placement inspector |

Browser adapters wrap project construction/loading and initialization in script
order. New settings validate before delegating so failed loads preserve existing
state. History records complete v3/v4 snapshots; undo/redo follows the same loader.
Local font decoding is asynchronous and uses an activation generation to avoid stale
completion. Autosave catches storage failures; embedded assets can exceed quota.

Each rendered cell clips a positioned glyph surface so rich footprints remain
visible under partial layer overlap. An absolute annotation host overlays the grid
for shaped text. HTML exports reproduce these surfaces and embed font assets.
Plain text projects anchor glyphs and provides annotation summaries. ANSI export
requires representable terminal widths; incompatible projections and label omission
require explicit selection. JSON carries the complete model.

## Library, defaults and interface state

The bundled catalog has 15,474 entries / 11,693 distinct characters across 40
collections. `scripts/unicode-categories.py` defines the 34 new graphical categories;
`scripts/generate-symbol-packs.py` uses Unicode 15.0 names/properties and the CP437
codec to regenerate stable data. Printable ASCII supplies the 35th requested category.
Collection selectors group core, Unicode and custom packs and show entry counts.
Search caches immutable catalog-entry text in a WeakMap; results render 96 per page.

`default-palette.js` selects 48 glyphs plus Clear from the catalog and creates
independent terrain palettes with stable IDs, `libraryId`, colors, library dimensions
and map-role semantics. New projects use it. Terrain palettes loaded from projects
are preserved, while existing Underground/Structures starter augmentation continues.
An explicit palette reset records history and retains painted data.

The builder keeps type/paste fields and uses the library with a destination category
and optional replacement target. Cancellation restores the builder without rerendering
unfinished inputs; replacement keeps palette identity. Manual input validates Unicode
scalars/one grapheme through `pack-io.js`, then stores entries in the project-owned
Manual Unicode pack. Custom/manual packs share project limits and undo/load paths.

The shared compact sizing override starts enabled and resets enabled for new projects.
It is session state rather than a project geometry rewrite. `generationFootprint()`
selects 1×1 for new brush/fill stamps, weighted/Perlin entries and route lattices.
Semantic planning uses a detached copy of connection dimensions; configured sizes
remain in saved settings and presets. Sizing changes invalidate semantic previews,
and apply verifies the captured mode. ANSI import keeps its own geometry. Glyph
fitting separately adjusts drawing inside a footprint.

Desktop Brush Mix controls live only in Brush; Symbols still supplies selectable
mix entries. Mobile retains mix controls in its symbol sheet. Both symbol views
have bottom edit-palette access. Cell tooltips resolve palette-linked names by
symbol identity, preserving distinctions between entries with the same glyph.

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

## Semantic rules and generation

Normal projects remain v3. Activating semantic data or additional visual layers
emits v4. Root semantic configuration v3 stores cell assignments with explicit
`tilemapLayerId` ownership; basic/progression-only configurations retain versions 1/2. Legacy v1/v2/v3 inputs still
load; v4 retains typed fields/templates, data layers/regions, POIs, connections,
settings and generation summaries. Missing/invalid references and structured values
reject before loading. Selected-map export filters/rebases semantic targets.

Visual composition uses `compositingLayers()` rather than fixed array indices.
Starter array positions remain compatible; added layers have stable IDs/order and
are not augmented with starter symbols on load. Every cell has one metadata
assignment per tilemap layer across all metadata types, including disabled types.
Assignments carry `tilemapLayerId`. Replacement subtracts targeted rectangles from
old records, inserts the new assignment and validates the detached result before
mutation. Type changes require explicit inline confirmation; cancellation has no
history/data effect. Imports reject overlapping assignments and unknown owner IDs.
Selected-layer inspection is separate from combined tilemap-order resolution.
Overlay visibility remains independent of data inclusion. Height is numeric metadata.

Symbol and placement values, enabled regions and POIs feed a typed resolver with
provenance. The inspector renders that ordered provenance directly. Combined
inspection and export process visible symbol data and enabled assignments in
bottom-to-top tilemap order, then POIs. The generation report and export share
the same signature check and mark stale progression proofs as unverified.
Shorthand parses JSON values as data. Legacy weights map through a
configurable field binding. Cleaned-name exports retain parsed structured values.
Regions and POIs provide protected generation masks, expanded to complete owner tiles.

The semantic planner validates fixed footprints, seeds required/optional placement,
resolves blocked/cost fields, checks shortest traversable distances and plans visible
roads or reachability-only links. Pair/ordered/network modes have explicit semantics;
network edges use POI proximity, not global network optimization. Search has bounded
attempt/candidate/node budgets and reports failures without claiming exhaustive proof.

Optional terrain staging runs the existing weighted/Perlin adapter on detached
layers with rendering/history/storage suppressed. Only a complete validated preview
is committed with POI positions/roads as one undo action. Output collisions and a
project fingerprint protect manual edits and reject stale previews. Resolved game
exports include effective per-cell values and explicit POI/generation status.

Progression uses monotonic acquisition waves with reusable keys and persistent
visits. Conditional POI footprints remain blocked until prerequisites hold. Physical
checks remove a prerequisite footprint and reject a target reachable without it.
The solver shares the path-search budget, reports unreachable/deadlocked goals and
keeps the existing atomic preview/apply semantics. Game exports with progression
use format version 3 when cell assignments are present, with metadata type/owner
records, conditions, ports, movement and current proof status;
static navigation fields alone do not implement runtime locks. See
[progression](docs/progression.md).

## Verification and release

`node scripts/check.mjs` checks JS syntax, pure model/codec tests and portable
embedding. `--browser` additionally runs source/portable, desktop/mobile regression
suites on localhost:3000. The performance suite records a bounded larger workload.
`python3 scripts/release.py` creates a deterministic archive with source, portable
HTML, docs, examples, tests and a verified per-entry SHA-256 manifest.

Application version remains 4.0.0; ordinary projects use v3 and semantic projects use v4. Optional new fields default for
older projects. [Release notes](docs/release-4.0.0.md) describe migration and supported
limits. [The documentation index](docs/README.md) links all current workflows;
[current validation](docs/validation-4.0.0.md) distinguishes session checks from
the original packaged checkpoint. Generated artifacts are ignored and must be rebuilt.
