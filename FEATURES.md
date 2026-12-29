# TERRASCII 4.0 — Feature inventory

This describes the current implementation, including the session updates on
`work`. See [the documentation index](docs/README.md) for workflows and
[ARCHITECTURE.md](ARCHITECTURE.md) for implementation details.

## Application and interfaces

- Modular, dependency-free browser source in `index.html`, `src/`, and `styles/`.
- Generated single-file editor at `dist/TERRASCII.html`; source and portable builds
  support desktop and mobile interfaces. A server is convenient for source use;
  no backend is required. Portable file-origin behavior depends on the browser.
- Automatic viewport mode plus URL/header overrides, remembered interface preference,
  browser autosave, JSON project files, screenshot mode, and undo/redo.
- Desktop: layer/tool sidebar, map canvas, and Symbols panel. Brush Mix controls are
  in the Brush panel; the duplicate controls were removed from the Symbols panel.
- Symbols panel: selected-symbol indicator, active-layer palette, and a bottom
  **Edit palette…** link. The mobile symbol sheet also has an edit-palette link.
- Mobile: bottom toolbar, symbol/tools sheets, larger touch targets, pan/paint intent,
  single-finger interaction, pinch zoom, and Brush Mix controls in the symbol sheet.
- Coordinate status, Ctrl/Command + wheel zoom, and Shift + left-drag panning.

## Grid, layers, and editing

- Grid opens with focus on the column count. Tab and Shift+Tab cycle through
  the dialog. Escape cancels and returns focus to the opening control.
- Reset clears undo and redo history, selection and hover coordinates.
  Save a project copy before resetting, even when keeping the same dimensions.

- Configurable map columns/rows, map dimensions in cells, and cell pixel size.
- Terrain, Underground, and Structures starter layers, plus user-created visual
  layers (up to 64), with independent palettes, visibility,
  names, placements, annotations, colors, and semantic metadata. Composition is
  Underground → Terrain → Structures by default, with configurable stacking; Terrain starts visible, the others hidden.
- Paint, erase, four/eight-connected fill, selection, and brush footprints of
  1×1, 3×3, 5×5, or 7×7 stamps.
- Unicode graphemes preserve combining and emoji sequences. Placements have explicit
  rectangular occupancy, foreground/background colors, fonts, and semantic metadata.
- **Paint all symbols at 1 × 1** is enabled for new sessions/projects. Turn it off
  to use configured dimensions: palette sizes for terrain, route-piece sizes for
  connections, and saved/temporary next-tile sizes for manual stamps.
  It controls brush painting/fill, weighted/Perlin terrain and generated road/water/POI
  route pieces. Saved dimensions, ANSI import and existing tiles retain their sizes.
- Painting/erasing a covered cell replaces/removes the complete tile. Exact rectangle,
  line and freehand selections support disconnected add/remove/toggle gestures
  across sectors.
  Metadata applies only to selected cells. Rectangle copy/cut includes complete tiles
  and labels within one sector; irregular or multi-sector copy/cut is refused.
  Paste preserves rich data and rejects selections that would cross a map boundary.
- Paste at top-left, cursor, original offset, or custom map/offset. System clipboard
  text is a projection; JSON/HTML preserve richer layout and styles.
- **Edit placed tile…** moves, resizes, changes glyph/color/font, and preserves
  identity/semantics. Collisions reject unless complete-tile replacement is enabled.
- Hover labels show symbol names, with dimensions/anchor coordinates for rich tiles.
- Show/hide text annotations beside Text labels on desktop/mobile; browser view
  preference leaves saved/exported labels and layer visibility intact.

## Default palettes and Palette Builder

- Terrain: 48 library-linked map symbols plus Clear, organized as Land, Water,
  Elevation, Vegetation, Features, and Empty. Textures, waves/channels, peaks/basins,
  plant glyphs and site icons replace much of the earlier letter-based shorthand.
- Stable default IDs, map-specific names/colors, library dimensions/provenance, and
  `mapCategory` / `mapFeature` semantics. No forest composition is invented.
- Underground retains Walls/Floors/Features; Structures retains Buildings/Floors/
  Roads/Features. Existing saved terrain palettes remain intact on load. Existing
  Underground/Structures starter-upgrade behavior is retained.
- **Reset to Default** adopts the active layer's starter palette, preserves map
  data, and supports undo/redo. New projects use the refreshed terrain palette.
- Add/delete/reorder categories and symbols; type/paste glyphs; edit names, colors,
  dimensions, backgrounds and fonts; category color fallback and color clipboard.
- **Library…** replaces a symbol; **Add from library…** adds selected library entries
  to a chosen category. Picker cancellation preserves unfinished builder input.
  Replacement preserves palette identity and custom metadata not supplied by the
  library; additions skip duplicate library IDs within the destination category.
- Palette JSON/TXT/HTML import/export; TXT/HTML embed round-trip JSON payloads.

## Symbol Library and custom Unicode

- 15,474 entries / 11,693 distinct characters or graphemes in 40 collections.
  All 35 requested graphical categories are represented: 34 new collections plus
  printable ASCII. Existing CP437, geometry, braille, samples and curated maps remain.
- Unicode 15.0 assigned-character selections, official names, stable IDs, counts,
  grouped collection filters, cached name/glyph/code-point search, CP437 byte search,
  96-entry pages, multiselection, and font/color/size previews.
- CP437 has 255 non-NUL display positions, including DOS graphical conventions for
  control positions. These are stored as Unicode; ANSI byte controls remain controls.
- Bundled wide/fullwidth characters have editable two-cell defaults. Spacing entries
  use visible thumbnails; control pictures are printable symbols, not control bytes.
- **Add custom Unicode…** accepts pasted/typed graphemes or hexadecimal codes such
  as `U+1F332`, `0x1F332`, and `1F332`; sequences can form one combining/emoji glyph.
- Live preview, optional name, dimensions, private-use scalars for custom fonts,
  duplicate reuse, and a persistent **Manual Unicode** collection. Save to library,
  then add to a palette/category or paint. Invalid scalar/standalone control inputs
  reject without changing the project.
- UTF-8 text and JSON language packs, previews before import, deduplication, category/
  language/tag/font/semantic metadata, pack export/removal and project embedding.
  Limits: 5 MiB per file, 10,000 entries per pack, 32 custom packs / 50,000 custom
  entries per project. Manual Unicode uses this custom-pack storage and limits.

## Brush Mix and biome metadata

- Enable Brush Mix in the desktop Brush panel or mobile symbol sheet. Palette
  clicks add/remove symbols; per-symbol weights control random selection. Zero
  total weight uses a uniform fallback. The stroke has shared dimensions/background.
- Layer/project/palette changes clear or disable the mix where applicable.
- Forest composition may be entered as `Name | oak:30, pine:70`; `=` also works,
  unspecified entries share the remainder, and duplicate keys combine.
- Editable names remain lossless in projects; engine-facing exports parse clean
  names and biome data. Geometry and semantic/biome metalayers remain independent.

## Fonts and whole-text labels

- Map font fallback; per-symbol, pack-inherited, per-placement and label preferences;
  named system families and imported TTF/OTF/WOFF/WOFF2 files. Up to four local fonts,
  2 MiB each / 4 MiB total. Fonts decode before application and embed in JSON/HTML.
- Optional global override of specific preferences, asynchronous loading/fallback,
  and glyph fitting that reduces oversized drawing without changing occupancy.
- **Text labels…** shapes whole words/runs for Arabic, Indic and other connected
  text. Per-layer annotations have direction/language, fonts, colors, dimensions,
  fitting, selection/clipboard, save/load, deletion and history support.
- Font availability and emoji appearance vary. Fonts do not make independently
  placed script tiles join; use text labels for connected words.

## Universal metadata, layers and POIs

- User-defined text, number/unit, boolean, choice, list, object and weighted fields.
  Reusable templates, typed inputs/weighted rows, optional `field=JSON` shorthand,
  and legacy forest syntax. No executable expressions.
- Reusable metadata/height types (up to 64), with enabled/overlay controls. Each cell
  has one assignment per tilemap layer; different cells can use different types.
  Reassignment replaces the old type/values, preserves neighboring cells and other
  tilemap layers, and is undoable. Type changes require explicit confirmation.
- Selected-layer overlays, assignment cards, Edit this cell / Edit entire region,
  targeted metadata erase, and separate selected-layer/combined inspection.
- The inspector lists field defaults, templates and explicit inputs with their
  values, merge rule and outcome. Conflict messages identify both sources.
- Override, numeric sum, list union, and explicit conflict policies. Weighted fields
  use relative or percentage modes with override/error rather than implicit merging.
- Fixed, required and optional POIs with footprints, allowed rectangles, boundary
  constraints and optional entrances. Generation protects fixed/applied POI footprints
  and complete existing tiles touched by protection.
- Pair, ordered or spanning-network road/path connections, optional extra network
  links, visible or reachability-only modes, traversal costs, distance constraints,
  configurable piece sizes/colors and junction topology.
- Seeded bounded search, staged terrain, preview/report, stale-preview checking,
  detached-layer application and one-action undo. Failed plans leave map/history intact.
- v4 authoring projects and resolved `terrascii-game-map` JSON with placed/unresolved
  POIs, expanded visual placements/route topology and validated/stale/not-generated status. Ordinary projects stay v3.
- Progression rules validate reusable keys/locks, prior POI visits, required goals
  and physical prerequisite cuts that reject shortcuts. Acquisition waves and
  stale/current proof status are exported. Configuration/game export v3 carry cell-owner identities and prevent
  older builds from silently ignoring the rules.
- The solver does not implement automatic room carving, bridges, elevation
  transitions, consumable keys or destructive puzzle mechanics. Ordered roads alone
  do not prevent shortcuts. See [the guide](docs/semantic-generation.md).

## Generation

- Seeded weighted and Perlin terrain generation with saved symbol dimensions,
  colors/semantics, independent same-glyph identities, skip/overwrite, and coherence
  smoothing before packing. Complete footprints fit selected maps/regions.
- Water categories are excluded from weighted/Perlin selection. Fractional weights,
  enabled bands, exact band editing and 100-row paging support larger palettes.
- Reports cover placements, clearing, unfilled cells, protected cells and validation.
- Roads/rivers use cardinal A* connections; paths/streams allow diagonals without
  cutting blocked corners. Seeds and meander costs give deterministic routes.
- Route pieces have 1–8-cell width/height dividing each map. Endpoints snap to the
  lattice, pieces stay inside maps, and connections cross map boundaries. Intersections
  merge; the later route pair controls the style of shared pieces.
- Skip blocks occupied footprints and rejects unreachable routes atomically;
  overwrite replaces touched tiles whole. Manual edits do not reroute neighbors.
- Lakes retain single-cell depth rings and organic placement. Lake/route generation
  is staged together and committed as one undo action after complete validation.
- Presets persist terrain settings, portable symbol descriptors, route styles,
  endpoints and piece settings. Matching prefers stable IDs, library identity,
  then unambiguous content. Projects/autosave also retain live generation state.

## Interchange and persistence

| Format | Preserved behavior |
|---|---|
| Project JSON v3 / semantic v4 | Shared symbols, placements, styles, semantics, labels, palettes, fonts, custom packs, generation settings/presets and grid/layers; v4 adds typed metadata, data layers, POIs and constraints |
| Legacy JSON input | v1/v2 maps migrate to 1×1 placements; existing palettes/biome names remain available |
| Selected-map JSON | Active layer/map only, rebased placement/label coordinates, used symbol definitions |
| HTML | Standalone visual layout, rectangular cells, foreground/background, labels and embedded local fonts |
| TXT / system clipboard | Anchor-and-space map projection, symbol summaries and separate label summary where applicable |
| ANSI | SGR color art in UTF-8/CP437 with 16, 256 or true color; compatible terminal-width symbols |

ANSI import previews/validates before whole-rectangle replacement. Unsupported
terminal commands reject; this is not cursor/animation emulation. ANSI export
reports incompatible widths/overlap, requires explicit `?` replacement for lossy
projections, and explicit label omission. JSON/HTML retain full rich data.

Browser autosave uses bounded localStorage and can fail when projects/fonts/packs
exceed quota. Save JSON files regularly. History uses full-project snapshots.

## Shortcuts, builds and checks

| Shortcut | Action |
|---|---|
| Ctrl/Command + Z / Y | Undo / redo |
| Ctrl/Command + C / X | Copy / cut selection |
| Ctrl/Command + V | Paste dialog |
| Ctrl/Command + S | Save project |
| Ctrl/Command + wheel | Zoom |
| Shift + left drag | Add to selection in Select mode; pan in other modes |
| Ctrl/Command + click/drag in Select mode | Toggle cells |
| Alt + click/drag in Select mode | Remove cells |
| Escape | Close supported dialogs, cancel coordinate pick, exit screenshot, or clear selection |

Source editing needs no package manager. `node scripts/build.mjs` makes the portable
HTML; `node scripts/check.mjs` checks syntax/models/build; `--browser` adds source/
portable desktop/mobile suites with a localhost:3000 server. `python3 scripts/release.py`
creates a deterministic ZIP with source, portable HTML, examples, docs, tests and
checksums. See [current validation](docs/validation-4.0.0.md) for results and limits.

### Metadata save feedback and discovery

- Region saves read pending shorthand, with checked typed overrides taking precedence.
- Save confirmations/errors remain visible beside the button and above the scrollable form.
- Desktop/mobile overlay controls show their state; a color legend lists layers, templates
  and saved-region counts. Cell hover and inspection identify saved assignments.
- Region fills/outlines remain visible after the selection is cleared. Hidden overlays
  and disabled data layers are distinguished from failed saves.

- Cell/region fields display inherited template values immediately; editing enables
  overrides, and unchecking restores inheritance without freezing template defaults.
- Inspect selected cell data is grouped with selection controls above Clear selection.

- Cross-sector selections display sector-index lists, split metadata into sector-local
  regions, and save as one undo action. The inspector reports all selected sectors.

- The visual stack editor lists topmost layers first. Down moves a layer behind the
  next row; up brings it forward. Ordering is undoable and survives project reload.
