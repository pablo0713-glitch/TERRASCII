# TERRASCII 4.0.0

The initial local packaging checkpoint was December 9, 2026. This guide also
covers the subsequent session changes on `work`. Application version remains
4.0.0; ordinary projects use v3 and semantic projects use v4; no additional public release is implied.

## Included

- Modular source and a generated portable HTML editor with desktop/mobile controls.
- A searchable, paginated symbol-library viewer replacing the static reference.
  There are 15,474 entries / 11,693 distinct characters in 40 collections, covering
  all 35 requested graphical categories. Grouped filters show counts; search supports
  Unicode names/code points and CP437 byte positions.
- Custom Unicode entry by pasted grapheme or hexadecimal code-point sequence,
  live preview, optional name/dimensions, private-use scalars, duplicate reuse and
  a persistent Manual Unicode collection.
- Custom UTF-8 text and JSON symbol packs, language metadata, font preferences,
  saved per-symbol dimensions, colors, and biome semantics.
- Grapheme-safe symbols, rectangular occupancy, whole-tile selection and clipboard,
  collision-aware editing, preserved layer composition and default-on compact
  painting/generation sizing labeled **Paint all symbols at 1 × 1**.
- Foreground/background shading, local and per-symbol fonts, whole text annotations
  for connected scripts, and a direct placement inspector.
- ANSI SGR import/export in 16, 256, and RGB color, UTF-8 and CP437 interchange,
  strict compatibility checks and explicit lossy export options.
- Footprint-aware weighted/Perlin generation, identity-aware presets, and connected
  rectangular road/water pieces with transactional lake generation.

## Session follow-ups

- **Library…** replacement and **Add from library…** category selection integrate
  the Palette Builder with the library while retaining type/paste input. Picker
  cancellation preserves unfinished inputs; replacements keep palette identity.
- Cell hover labels show symbol names, with size/anchor information for rich tiles.
- Desktop Brush Mix controls now live only in Brush. Mobile retains its mix controls
  in the symbol sheet. Both Symbols views have a bottom **Edit palette…** link.
- New terrain palettes use 48 library-linked map glyphs plus Clear across Land,
  Water, Elevation, Vegetation, Features and Empty. They retain library dimensions,
  stable IDs, map-specific colors/names and map-role semantics.
- Existing terrain palettes stay intact on load. **Reset to Default** adopts the
  refreshed starter and supports undo while preserving map data. Underground and
  Structures retain their starter palettes/upgrade behavior.
- Compact brush mode starts enabled for new sessions/projects. Turning it off uses
  configured dimensions; generation and ANSI import keep their own footprints.

See the [default palette legend](default-terrain-palette.md),
[Unicode coverage](unicode-collections.md), and [library guide](symbol-library.md).

## Semantic-generation extension

The work branch now includes **Metadata & POIs…**: universal typed fields and
weighted distributions, reusable templates/shorthand, additional visual and
metadata/height layers, cell/region assignments with provenance, fixed/required/
optional POIs, and pair/ordered/network road/path connections. Metadata defines
blocked cells, costs and protection; rules validate footprint placement, boundary
access, reachability and shortest-path distance.

Optional weighted/Perlin terrain staging, POI placement and route drawing share a
preview/apply transaction with one undo action. Failed/stale plans leave the map
unchanged. Resolved game JSON distinguishes placed/unresolved POIs and current/stale
generation results. Search is bounded; this initial vocabulary does not implement
automatic bridges, 3D transitions or destructive/consumable puzzle mechanics.
[Progression validation](progression.md) now supports reusable keys/locks, visit
prerequisites and physical shortcut detection.

See [the guide](semantic-generation.md) and
[the worked project](../examples/semantic-poi-world.project.json). Existing v1/v2/v3
projects still load. Activating semantic data/additional layers saves v4; older
editors cannot read that format. Normal projects remain v3.

## Run and reproduce

Unzip the release and open `TERRASCII.html` in a current browser. Or serve its folder
with `python3 -m http.server 3000 --bind 127.0.0.1` and visit localhost:3000.
The source editor is `source/index.html`; it needs its adjacent src/styles folders.
The portable HTML has those files embedded. Optional remote UI fonts fall back to
system fonts when unavailable; user-imported fonts are embedded in project exports.

From the repository/source folder:

```
node scripts/check.mjs
# With a local server on port 3000 and Python Playwright + Chromium installed:
node scripts/check.mjs --browser
python3 scripts/release.py
```

The archive contains source, docs, examples, tests, a portable build, and a SHA-256
manifest. Packaging uses sorted entries and fixed timestamps. A companion checksum
covers the archive. The release script rebuilds and verifies every archived entry.
Packaging does not publish a GitHub release or push a branch. `dist/` is ignored
by Git, and previously generated ZIPs/HTML do not gain later edits automatically.
Rebuild after checking out current source. If a chat-client artifact download fails,
get the [work branch source](https://github.com/pablo0713-glitch/TERRASCII/tree/work)
and run the build/package commands locally.

## Migration and data safety

Save a backup JSON from the previous editor first. Open v1/v2 projects normally;
old cells become 1×1 placements and existing palettes, colors, routes, presets,
layers and biome data remain available. Saved terrain palettes are not augmented
with the refreshed defaults; adopting them is an explicit palette reset. Existing v3 projects default to no annotations,
1×1 route settings, and honoring specific font preferences. Ordinary saves use v3;
semantic projects use v4. Cell assignments use root semantic configuration v3
with explicit tilemap-layer ownership; basic/progression-only rules can use v1/v2.
The legacy export API rejects data it cannot preserve, including labels and rich
placements. Older editors cannot fully read these projects.

Occupancy is derived from placement anchors and rectangles. It is not stored as a
second forest/biome metalayer. Existing semantic metadata remains separate from
geometry and survives edits. Labels add a separate per-layer annotation collection.
The optional new project fields are `fontSettings.symbolFonts`, `routePieces`, and
`layers[].labels`; each placement can carry `style.fontFamily` and route semantics.

Use JSON for full fidelity and HTML for visual sharing. Plain text projects symbol
anchors onto rows and lists text labels separately; it cannot preserve wide/tall
geometry, backgrounds, or font choice. ANSI exports omit annotations only when
explicitly allowed and replace incompatible cell projections only when selected.

## Validation and practical limits

QA3 is pending a Windows Edge retest. Opening and dismissing Generate Terrain
without edits preserves the saved progression status. Grid now supports keyboard
focus containment, Escape and focus return. QA3 passed **91 model/codec tests
and six targeted browser suites**. See the [QA3 retest](skydive-qa.md).

The QA1 baseline passed **91 model/codec tests and 24 browser suites**
using source/portable builds and desktop/mobile cases. Coverage includes the new
Unicode/manual-entry and palette workflows alongside migration, fonts, labels,
generation, universal metadata, additional layers, POI constraints, keys/locks,
physical prerequisite validation and interchange. The initial package checkpoint had 49 tests/12 suites;
see [validation](validation-4.0.0.md) for current evidence and historical results.
The release script verifies ZIP integrity and hashes whenever packaging is run.

The performance suite measures 4,096 placements, 1,000 added palette symbols and
32 labels, recording observations in `dist/performance.json`. The
[validation report](validation-4.0.0.md) has the latest timings; these describe a
bounded workload, not maximum-size performance guarantees.
The editor still uses DOM cells and full-project undo snapshots; very large projects
and embedded fonts increase memory and save costs. Browser storage has a finite
quota: save JSON files regularly, especially after importing fonts or large packs.

Unicode support means printable graphemes and shaping with available font coverage;
it does not guarantee every Unicode code point has a visible glyph. Text labels
support whole-run browser shaping; grid symbols remain independent tiles. This is
not a terminal emulator: ANSI support covers SGR color art, not cursor movement,
animation, arbitrary terminal control sequences, or terminal font portability.

Direct `file://` automation was blocked by this environment's browser policy, so
portable behavior was verified over localhost with external requests blocked as
well as normal local serving. Direct file opening still needs a manual check in
the target browser; browser storage/download behavior varies by file-origin policy.

## Precise metadata selection update

Rectangle, line and freehand tools now build exact cell selections. Add/remove/toggle
actions and Shift/Ctrl-or-Cmd/Alt modifiers combine disconnected cells, with shared
controls for touch. Metadata template/value assignment preserves holes and individual
cells inside larger tiles, compresses cells into ordinary regions, and applies as one
undoable change. No project schema change is needed. Coordinate fields still support
explicit rectangles. See [selection workflow](semantic-generation.md#layers-and-metadata-on-cells).
Irregular visual copy/cut is explicitly refused; rectangle clipboard behavior retains
complete tiles and labels.

## Cross-sector selection update

Rectangle, line and freehand selections now operate across the world grid. Additive
strokes retain disconnected cells in other sectors. Metadata forms show sector
index lists, split the exact selection into sector-local regions, and apply the batch
as one undoable edit. The inspector lists every selected sector. POIs and visual
clipboard operations retain single-sector constraints. See the
[selection workflow](semantic-generation.md#layers-and-metadata-on-cells).

## Per-cell metadata ownership update

A cell has at most one metadata assignment per tilemap layer. Different cells on
one tilemap layer may use different metadata types. Applying a different type
requires confirmation and replaces the complete prior assignment only on targeted
cells. Other tilemap layers and neighboring cells remain intact. Selected-layer
inspection, direct cell editing and targeted metadata erase replace same-layer
priority stacking. Combined resolution is explicitly available as a separate view.
Project schema remains v4; cell metadata configuration and game exports use v3.

## Shared compact generation sizing

**Paint all symbols at 1 × 1** now applies to generated weighted/Perlin terrain,
roads, paths, rivers, streams and semantic POI route tiles, including staged terrain.
The generation dialogs expose the shared checkbox. Disabling it restores saved
symbol dimensions and configured route-piece dimensions; defaults and presets are
preserved. A sizing change invalidates pending semantic previews. Existing tiles
and imported geometry retain their dimensions.
