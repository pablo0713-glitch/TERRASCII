# TERRASCII 4.0.0

December 9, 2026. Completes the character-system roadmap. Project schema remains
version 3; the application release version is 4.0.0.

## Included

- Modular source and a generated portable HTML editor with desktop/mobile controls.
- A searchable, paginated symbol-library viewer replacing the static reference.
  ASCII, CP437 display conventions, box drawing, blocks, shading, arrows, and
  Unicode samples are included. Search shows code points and byte positions.
- Custom UTF-8 text and JSON symbol packs, language metadata, font preferences,
  saved per-symbol dimensions, colors, and biome semantics.
- Grapheme-safe symbols, rectangular occupancy, whole-tile selection and clipboard,
  collision-aware editing, a compact 1×1 override, and preserved layer composition.
- Foreground/background shading, local and per-symbol fonts, whole text annotations
  for connected scripts, and a direct placement inspector.
- ANSI SGR import/export in 16, 256, and RGB color, UTF-8 and CP437 interchange,
  strict compatibility checks and explicit lossy export options.
- Footprint-aware weighted/Perlin generation, identity-aware presets, and connected
  rectangular road/water pieces with transactional lake generation.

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
No release has been published or pushed by this packaging process.

## Migration and data safety

Save a backup JSON from the previous editor first. Open v1/v2 projects normally;
old cells become 1×1 placements and existing palette, colors, routes, presets, layers,
and biome data remain available. Existing v3 projects default to no annotations,
1×1 route settings, and honoring specific font preferences. Saving writes v3 JSON.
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

Release verification covers 49 Node model/codec tests and 12 browser suites using
source and portable builds, with desktop/mobile interactions, font decoding, JSON
migration, save/load, undo/redo, generated routes, labels, imports and exports.
The archive is separately checked for dependency embedding, corruption and hashes.

A measured workload of 4,096 placed tiles, 1,000 palette symbols, and 32 labels took
about 0.3 seconds to render and 1.0–1.1 seconds to reload here; saving plus validation
took about 0.1 seconds. `tests/performance_smoke.py` records fresh observations in
`dist/performance.json`. These are workload measurements, not maximum-size promises.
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
