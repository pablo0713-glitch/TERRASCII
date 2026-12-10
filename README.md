# TERRASCII 4.0

TERRASCII is a free symbol-based map editor for game designers, writers, tabletop
creators, and worldbuilders. Build forests, rivers, roads, caves, towns, and layered
worlds with ASCII, CP437 display symbols, and Unicode. Symbols retain biome and
other semantic metadata for downstream games and narrative tools.

Use the desktop interface or mobile tools. Terrain, underground, and structures
compose as three independently editable layers.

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
  Symbols occupy explicit rectangular cells; **Paint all symbols at 1 × 1** temporarily compacts them.
- Paint, erase, fill, mix weighted brushes, and copy/cut/paste complete tiles.
  **Edit placed tile…** moves, resizes, recolors, or changes fonts with collision checks.
- Add **Text labels…** for names and connected scripts such as Arabic or Indic text.
  Labels have direction, language, fonts, colors, dimensions, and fitting controls.
- Import local fonts and choose a map fallback or individual symbol preferences.
- Generate weighted/Perlin terrain and connected rectangular road/water pieces.
  Presets preserve symbol identities; forest semantics survive geometric edits.
- Import/export ANSI SGR color art with 16, 256, or true color and UTF-8/CP437 encoding.
- Save full-fidelity project JSON, share visual HTML, or export textual projections.
  Existing v1/v2 projects migrate into the v3 placement format.

Unicode glyph availability depends on fonts. Use text labels for connected words;
individual grid symbols remain independent tiles. Save JSON files regularly because
browser storage is limited. See release notes for interchange limits and migration.

## Guides

- [Release, migration, validation and limits](docs/release-4.0.0.md)
- [Unicode collections and character coverage](docs/unicode-collections.md)
- [Default terrain palette](docs/default-terrain-palette.md)
- [Symbol library and saved defaults](docs/symbol-library.md)
- [Importing language-specific packs](docs/symbol-pack-imports.md)
- [Labels, fonts, and placement editing](docs/scene-editing.md)
- [Variable footprints and compact tiles](docs/variable-footprints.md)
- [ANSI colors and shading](docs/ansi-interchange.md)
- [Terrain generation](docs/terrain-generation.md)
- [Connected route pieces](docs/connected-routes.md)
- [Source architecture](ARCHITECTURE.md)

Open `examples/unicode-scene.project.json` for a complete map demonstrating shaped
labels, shading, forest semantics, and connected rectangular routes. Other examples
demonstrate multilingual packs, ANSI art, and reusable generation settings.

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

Free to use, share, and adapt under [LICENSE](LICENSE).
