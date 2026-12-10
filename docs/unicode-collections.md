# Unicode graphical collections

The library includes **15,474 entries** and **11,693 distinct characters/graphemes** across 40 collections, including the curated map palette. Characters can appear in more than one relevant collection. All 35 requested graphical categories are covered: 34 new collections plus the existing printable ASCII collection.

Choose **Symbols → Collection**, or use **Library…** / **Add from library…** in the Palette Builder. Categories are grouped separately from core map packs and imported packs; each option shows its entry count. Search by official name, character, or code point (including supplementary forms such as `U+1D11E`). Search results remain paginated at 96 entries.

## Coverage

| Collection | Entries |
|---|---:|
| Printable ASCII | 95 |
| Arrows | 256 |
| Math | 2,114 |
| Numbers | 1,831 |
| Currency | 63 |
| Stars & Sparkles | 103 |
| Checks & Crosses | 61 |
| Punctuation | 581 |
| Shapes | 556 |
| Technical & UI | 630 |
| Greek Letters | 347 |
| Music | 301 |
| Zodiac & Astronomy | 86 |
| Brackets | 173 |
| Misc & Symbols | 509 |
| Weather & Nature | 159 |
| Hands & Pointers | 83 |
| Circled & Boxed Letters | 226 |
| Signs & Warnings | 583 |
| Box Drawing & Blocks | 372 |
| Games & Dice | 359 |
| Arrows: Heavy & Decorative | 319 |
| Hearts & Love | 44 |
| Faces & Emoticons | 199 |
| Time & Clocks | 36 |
| Keyboard Keys | 69 |
| Units & Measurements | 357 |
| Superscript & Subscript | 144 |
| Invisible & Spacing | 56 |
| Religion & Belief | 136 |
| Alchemy & Esoteric | 238 |
| Ornaments & Dingbats | 252 |
| Office & Objects | 193 |
| Japanese & CJK Symbols | 1,766 |
| Latin Letters & Accents | 1,209 |

## Character selection and widths

Names and properties come from the installed Python **Unicode 15.0.0** database. These are assigned-character selections from relevant Unicode blocks and name/property filters, rather than a scrape or exact replica of the linked category website. Unassigned, private-use, surrogate, control, format, and standalone combining characters are excluded from the new collections.

CJK covers kana, Bopomofo, punctuation, enclosed/compatibility forms, and selected map-related Han characters. It does not include every Han ideograph. Latin includes extended precomposed letters and accents; connected text and decomposed sequences remain supported through labels and custom packs. Currency, numeric and mathematical selections include supplementary-plane symbols.

New symbols default to two cells when Unicode East Asian Width is Wide or Fullwidth, and one otherwise. This is an editable occupancy default, not a guarantee of font metrics or terminal width. Existing ASCII, CP437, geometry, braille and sample IDs/defaults remain unchanged. Use saved tile settings or Paint all symbols at 1 × 1 to adjust occupancy.

The spacing collection includes real Unicode space characters and **visible control pictures** such as ␀. A control picture is a printable symbol, not its corresponding control byte. Space thumbnails use ␠ to make selection possible; painting/export retains the actual chosen space. Preview details identify blank-by-design spacing characters. Zero-width joiners, bidi controls, line separators and standalone combining marks are excluded as individual tiles. Text labels can contain shaping sequences where those characters have meaning.

Glyph coverage depends on the selected font. Use local or per-symbol fonts when your fallback does not contain a symbol. Emoji appearance varies by browser and font.

## Reproduce and validate

`scripts/unicode-categories.py` defines category ranges and filters. `scripts/generate-symbol-packs.py` combines these with stable core packs to generate `src/symbol-packs.js`. The resulting data is bundled offline into the source and portable editor; it is not duplicated into each saved project unless entries are added to a palette or imported as a custom pack.

Regenerate using Python with Unicode 15.0.0 for the documented counts:

```
python3 scripts/generate-symbol-packs.py
node scripts/check.mjs
```

A newer Python Unicode database may add assigned characters; the generator embeds its database version in the data header and collection descriptions. IDs are derived from collection and code point to preserve existing references.

Model tests verify category coverage, assigned printable graphemes, stable IDs, widths, spacing policy, and independent JSON pack export. Browser checks cover every new category, pagination, supplementary-character search, spacing previews, CJK painting, project reload, and Palette Builder integration on desktop/mobile.

See [current validation](validation-4.0.0.md) for the latest test inventory and
measured workload results rather than the earlier category-expansion checkpoint.

For characters outside these bundled selections, **Add custom Unicode…** accepts
pasted glyphs or hexadecimal scalar sequences and saves them to Manual Unicode.
That project-owned collection supports names, dimensions, history and pack export;
private-use scalars can be used with a suitable custom font. See
[manual entry](symbol-library.md#manually-entering-unicode).

The [refreshed terrain defaults](default-terrain-palette.md) select 48 library glyphs
plus Clear, retaining map names, colors, stable palette IDs and suggested dimensions.
**Paint all symbols at 1 × 1** starts enabled for brush use, while generation uses
saved sizes. Existing saved terrain palettes are preserved unless reset explicitly.

These catalog counts are unchanged by the semantic-generation extension. Library
entries can supply visual glyphs while user-defined fields/templates independently
define navigation, ownership, encounters or elevation. See
[semantic generation](semantic-generation.md).
