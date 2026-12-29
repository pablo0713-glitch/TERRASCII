# TERRASCII 4.0

TERRASCII is a free symbol-based map editor for game designers, writers, tabletop
creators, and worldbuilders. Build forests, rivers, roads, caves, towns, and layered
worlds with ASCII, CP437 display symbols, and Unicode. Symbols retain biome and
other semantic metadata for downstream games and narrative tools.

Use the desktop interface or mobile tools. Terrain, underground, and structures
start as three independently editable visual layers. Add visual layers and
cell metadata through **Metadata & POIs…**. Each tilemap-layer cell has one
assignment; different cells can use different metadata types.

**4.0.0 QA3 is awaiting a Windows Edge retest.** See the
[QA3 checklist](docs/skydive-qa.md) and [validation record](docs/validation-4.0.0.md).
The release candidate decision is pending.

## Run

Serve this folder locally:

```
python3 -m http.server 3000 --bind 127.0.0.1
```

Visit `http://127.0.0.1:3000`. No dependencies or backend are required by the editor.
To create a portable single-file version:

```
node scripts/build.mjs
```

The result is `dist/TERRASCII.html`. Its scripts and styles are embedded. Optional
web fonts fall back to system fonts; project fonts can be imported and embedded.

## Character and map tools

- Browse the **Symbol library** from Symbols. Search ASCII, CP437 display positions,
  box drawing, blocks, shading, and 35 substantial Unicode graphical categories by
  name or code point, with over 15,000 entries and 11,000 distinct characters.
  Import language-specific UTF-8 text or JSON symbol packs, or add custom Unicode
  by pasting a glyph or entering code points such as `U+1F332`.
- Save symbol dimensions, foreground/background colors, fonts, and biome metadata.
  Symbols occupy explicit rectangular cells. **Paint all symbols at 1 × 1** is
  enabled by default for painting and generation; turn it off to use saved symbol
  sizes and configured route dimensions.
- New terrain palettes contain 48 library-linked symbols plus Clear across Land,
  Water, Elevation, Vegetation, Features, and Empty. Existing saved terrain palettes
  stay intact; **Edit palette… → Reset to Default** adopts the refreshed defaults
  and supports undo. Cell hover labels show symbol names.
- **Edit palette…** is at the bottom of desktop Symbols and the mobile symbol sheet.
  The builder supports type/paste input, **Library…** replacement, and category-level
  **Add from library…** selection. Manual Unicode entries persist in their own collection.
- Paint, erase, fill, mix weighted brushes, and copy/cut/paste complete tiles.
  **Edit placed tile…** moves, resizes, recolors, or changes fonts with collision checks.
  Desktop Brush Mix controls are in Brush; mobile mix controls are in the symbol sheet.
- Add **Text labels…** for names and connected scripts such as Arabic or Indic text.
  Labels have direction, language, fonts, colors, dimensions, and fitting controls.
- Import local fonts and choose a map fallback or individual symbol preferences.
- Generate weighted/Perlin terrain and connected rectangular road/water pieces.
  Presets preserve symbol identities; forest semantics survive geometric edits.
- Import/export ANSI SGR color art with 16, 256, or true color and UTF-8/CP437 encoding.
- Save full-fidelity project JSON, share visual HTML, or export textual projections.
  Existing v1/v2/v3 projects still load; semantic features save the extended v4 format.

Unicode glyph availability depends on fonts. Use text labels for connected words;
individual grid symbols remain independent tiles. Save JSON files regularly because
browser storage is limited. See release notes for interchange limits and migration.

## Metadata and constrained generation

Open **Metadata & POIs… → Inspect & generate** and load the entrance → shop → boss
example. Preview, inspect the proposed locations/roads, then apply as one undoable
operation. Optional weighted/Perlin terrain staging joins the same transaction.

Define typed fields, weighted distributions and templates, attach data to cells or
regions on the selected tilemap layer, and set fixed/required/optional POIs.
Assigning another metadata type replaces existing data on those cells after confirmation.
Other tilemap layers remain independent. Inspect and edit assignments by selecting
their tilemap layer. **Resolved all tilemap layers** shows each source and value
in order. Higher layers win overrides, then POIs apply. Reordering can change game
exports. See the [designer test plan](docs/designer-validation.md). Connections
can be pairs, ordered itineraries or networks. Metadata defines blocked cells and
travel costs; rules check reachability, footprint clearance and shortest-path distance.
Generic shorthand such as `Owner | ownership.faction="North"; movement.cost=2`
works alongside the original forest syntax. Fields must be declared first.

Use project JSON for authoring and **Export resolved game JSON** for effective cell
values/POIs, optionally with provenance. Ordinary projects continue to save v3;
semantic projects/additional layers use v4, which older editors cannot read. See
[the semantic generation guide](docs/semantic-generation.md) for the complete
workflow and bounded-search limits. [Progression tools](docs/progression.md) add
reusable keys, locked POIs, visit prerequisites and physical shortcut detection.
Automatic bridges, 3D transitions and consumable/destructive puzzle mechanics
remain outside the current rule vocabulary.

## Guides

[Documentation index](docs/README.md) · [Feature inventory](FEATURES.md) ·
[Current validation](docs/validation-4.0.0.md)

- [Release, migration, validation and limits](docs/release-4.0.0.md)
- [Unicode collections and character coverage](docs/unicode-collections.md)
- [Keys, locks and physical progression](docs/progression.md)
- [Universal metadata, layers and POI connections](docs/semantic-generation.md)
- [Default terrain palette](docs/default-terrain-palette.md)
- [Symbol library and saved defaults](docs/symbol-library.md)
- [Importing language-specific packs](docs/symbol-pack-imports.md)
- [Labels, fonts, and placement editing](docs/scene-editing.md)
- [Variable footprints and compact tiles](docs/variable-footprints.md)
- [ANSI colors and shading](docs/ansi-interchange.md)
- [Terrain generation](docs/terrain-generation.md)
- [Connected route pieces](docs/connected-routes.md)
- [Source architecture](ARCHITECTURE.md)

Open `examples/key-gate-boss.project.json` for a complete key/lock progression
example with a physically unavoidable gate and a validated boss prerequisite.
Open `examples/semantic-poi-world.project.json` for a complete metadata/POI road
example with blocked cliffs, woodland weights, ownership and elevation.
Open `examples/unicode-scene.project.json` for a complete map demonstrating shaped
labels, shading, forest semantics, and connected rectangular routes. Other examples
demonstrate multilingual packs, ANSI art, and reusable generation settings.

Exact cell selections now support rectangle, line and freehand shapes, with
add/remove/toggle controls for disconnected regions across map sectors. Use them to assign templates
without filling gaps or expanding to whole tiles; see
[metadata selection](docs/semantic-generation.md#layers-and-metadata-on-cells).

## Validate and package

Node 18+ is needed for build/model checks (Node 24 used for release verification).
Python browser checks require Playwright and Chromium; tests default to
`/usr/bin/chromium` and a server on port 3000. Font tests use system DejaVu Sans Mono,
or `TERRASCII_TEST_FONT` pointing to a suitable local TTF.

```
node scripts/check.mjs
node scripts/check.mjs --browser
python3 scripts/release.py
```

Release packaging produces `dist/TERRASCII-4.0.0.zip` and its SHA-256 checksum.
The archive includes the portable editor, source, examples, documentation and tests.
Generated files in `dist/` are ignored by Git; rebuild them after checking out newer
source. Packaging creates local files and does not publish a GitHub release.

Free to use, share, and adapt under [LICENSE](LICENSE).

### 4.0 QA build

For local acceptance testing, run `node scripts/build.mjs`, serve this checkout
on port 3000, and run `python3 scripts/qa-build.py` from the repository root with
Python Playwright and system Chromium installed. The script creates a separate
QA ZIP at `dist/TERRASCII-4.0.0-QA3.zip` with a root-level portable `index.html`, verifies archive contents,
then exercises loading and saving the extracted editor over localhost. Use the
[Skydive checklist](docs/skydive-qa.md) for manual checks, including direct file opening.

Open warns before replacing the session. Grid reset clears all layers' map data,
cell assignments, POIs and history. Save a project copy first. Clear Map on Layer
and Clear Layer affect artwork and labels on the active layer. Use the metadata
editor to erase assignments. Palette imports can be undone.
