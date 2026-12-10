# ANSI color interchange

Open **ANSI colors…** in the desktop Brush panel or mobile Tools sheet. The tool
works on the current map. Try [the UTF-8 color-art example](../examples/ansi-color-demo.ans).

ANSI files contain characters and color escape sequences. They cannot carry
TERRASCII fonts, biome metadata, arbitrary tile dimensions, or independent layers.
Use project JSON for complete fidelity, or HTML for a portable visual rendering.

## Import

Choose UTF-8 or CP437 explicitly, select an `.ans`, `.ansi`, or `.txt` file, and
review its preview, dimensions, and target offset. Nothing changes until
**Import to active map** is chosen. Artwork must fit completely inside the map.

Import replaces the rectangle on the active layer. Any existing placement touched
by that rectangle is removed whole. Short rows are padded with spaces using the
default foreground/background. Undo restores replaced tiles and their metadata.
File-defined one- or two-column footprints are preserved independently of brush
size or **Paint all symbols at 1 × 1**. Background-colored spaces remain actual occupied tiles.

Supported input:

- SGR reset, default foreground/background (`0`, `39`, `49`).
- Basic and bright foreground/background colors (`30–37`, `40–47`, `90–97`, `100–107`).
- Indexed colors (`38;5;n`, `48;5;n`) and RGB true color (`38;2;r;g;b`, `48;2;r;g;b`).
- SGR `1` / `22`, interpreted as bright/normal *basic foreground colors*. This is
  color conversion, not preservation of terminal bold font weight.
- LF or CRLF line breaks; tabs expand to eight-column stops. One final line
  terminator is omitted from the imported height.

Cursor positioning, erase-screen commands, OSC sequences, blinking, inverse,
underline, and other unsupported controls/styles reject the file. Sequences are
parsed as data, never executed. This is a color-art importer, not a terminal emulator.
Classic ANSI files containing cursor commands, DOS EOF markers, or appended SAUCE
metadata may therefore need conversion before import.

CP437 decodes printable high bytes 128–255 plus ASCII. Bytes below 32 retain
control meanings; they are not interpreted as DOS graphical control-position
symbols. DEL is unsupported. Those graphical characters can instead be imported
as Unicode with UTF-8. Encoding is never guessed, and invalid UTF-8 is rejected.

Files are limited to 2 MiB. The parser additionally limits artwork to 1,000 columns,
1,000 rows, and 100,000 cells; actual import is bounded by the current map dimensions.

## Export

Choose the active layer or the composite of visible layers. Export supports:

| Colors | Behavior |
| --- | --- |
| True color | Preserves RGB values |
| 256 colors | Converts to the nearest indexed palette color |
| 16 colors | Converts to the nearest basic/bright palette color |

Quantization uses RGB distance and reports how many distinct colors changed.
The first 16 palette colors are a conventional fixed palette; a terminal's
configured palette can differ. Colors must be opaque. The default-color inputs
supply values where the map or imported file has no explicit color.

UTF-8 preserves supported Unicode glyphs. CP437 export is limited to ASCII and
printable CP437 high-byte characters. Standard SGR sequences and a final reset
are emitted in either encoding.

A placement must occupy one row, match the glyph's conventional terminal width,
and be fully visible. A CJK symbol at 2 × 1 can be exported to UTF-8; the same
symbol forced to 1 × 1 cannot. A 2 × 2 landmark, a wide footprint assigned to a
narrow character, or a glyph partially covered by an upper layer is incompatible.
Emoji and other uncertain-width sequences are deliberately rejected. Combining
marks attached to a supported base remain intact. Ambiguous-width characters
assume narrow terminal settings; terminal/font behavior can still vary.

By default, incompatible output is blocked with a report. Enable **Replace
incompatible cells with ?** for an explicit projection that keeps cell colors and
replaces affected grid cells. This does not change the project. The preview shows
the actual quantized/replaced output before **Download ANSI**.

## Checks and review

```sh
node tests/ansi-codec.test.cjs
node scripts/build.mjs
# Serve the repository on port 3000:
python3 tests/ansi_tools_smoke.py
```

Checks cover supported SGR colors/resets, CP437 decoding/encoding, combining marks,
CJK widths, tabs/line breaks, limits, rejected commands, true-color round-trips,
16/256 quantization, actual downloads, pre-import validation, whole-tile undo,
strict and replacement exports, layer overlaps, mobile controls, and project reload.

For manual review, import the example, inspect its backgrounds and wide character,
export true-color UTF-8, try CP437 with replacement, and verify undo after import.
Also try exporting a 2 × 2 tile to see the incompatibility report. Both modular and
portable editions are tested over HTTP; direct `file://` automation remains unavailable.

Footprint-aware terrain/routes, text labels, and per-symbol fonts are included in
4.0. ANSI requires explicit omission of text labels; JSON/HTML preserve them.
Compact brush mode starts enabled, so CJK imported from the library can be painted
at 1×1 unless you turn it off; that compact projection is not terminal-width compatible.
ANSI import itself always preserves validated source dimensions.
ANSI cursor emulation remains outside the supported SGR color-art subset.

Semantic v4 fields, regions, POIs and connection rules require project/game JSON.
ANSI exports visible map glyphs/colors, not metadata/POI overlays. Road tiles
generated on additional visual layers can appear in a composite ANSI projection
when their footprints meet the existing terminal-width rules.
