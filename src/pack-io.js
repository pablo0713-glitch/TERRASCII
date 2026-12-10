/* Portable pack interchange. No DOM, font loading, or executable imports. */
(function(root) {
  const model = typeof module !== 'undefined' && module.exports ? require('./tile-model.js') : root.TerrasciiTiles;
  const MAX_BYTES = 5 * 1024 * 1024, MAX_SYMBOLS = 10000;
  const clone = value => JSON.parse(JSON.stringify(value));
  function object(value, label) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(`Invalid ${label}`);
    return value;
  }
  function text(value, label, limit = 200) {
    if (typeof value !== 'string' || !value.trim() || value.length > limit) throw new Error(`Invalid ${label}`);
    return value;
  }
  function identifier(value) {
    if (typeof value !== 'string' || !/^[a-zA-Z0-9._-]{1,64}$/.test(value)) throw new Error('IDs must use 1–64 letters, digits, dots, hyphens, or underscores');
    return value;
  }
  function span(value = 1) {
    if (!Number.isInteger(value) || value < 1 || value > 64) throw new Error('Footprints must use integers from 1 to 64');
    return value;
  }
  function color(value) {
    if (value !== '' && (typeof value !== 'string' || !/^#[0-9a-f]{6}$/i.test(value))) throw new Error('Colors must be #RRGGBB or empty');
    return value;
  }
  function printable(glyph) {
    if (typeof glyph !== 'string' || glyph.length > 128 || /^[\p{M}\p{Cf}]+$/u.test(glyph) || /[\u202a-\u202e\u2066-\u2069\u200e\u200f]/u.test(glyph)) throw new Error('Expected a visible grapheme');
    model.symbol({ id: 'check', glyph });
    return glyph;
  }
  function parseUnicode(value, mode = 'character') {
    if (typeof value !== 'string' || value.length > 512) throw new Error('Use one symbol or a short code-point sequence');
    let glyph = value;
    if (mode === 'codepoints') {
      const tokens = value.trim().split(/[\s,]+/u);
      if (!value.trim() || tokens.length > 32) throw new Error('Enter code points such as U+1F332 or U+0065 U+0301');
      const points = tokens.map(token => {
        const match = /^(?:U\+|0x)?([0-9a-f]{1,6})$/i.exec(token);
        if (!match) throw new Error('Use hexadecimal code points, separated by spaces or commas');
        const point = parseInt(match[1],16);
        if (point > 0x10ffff || point >= 0xd800 && point <= 0xdfff) throw new Error('Code points must be Unicode scalars (not surrogates)');
        return point;
      });
      glyph = String.fromCodePoint(...points);
    } else if (mode !== 'character') throw new Error('Unknown Unicode input mode');
    if (/\p{Cs}/u.test(glyph)) throw new Error('Use a complete Unicode character, not an isolated surrogate');
    return printable(glyph);
  }
  function decodeUTF8(bytes) {
    if (bytes.byteLength > MAX_BYTES) throw new Error('Pack files must be at most 5 MiB');
    try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
    catch (_) { throw new Error('File is not valid UTF-8. Convert it to UTF-8 before importing.'); }
  }
  function normalize(input) {
    object(input, 'pack');
    if (input.format !== 'terrascii-symbol-pack' || input.version !== 1) throw new Error('Expected terrascii-symbol-pack version 1');
    const localId = identifier(input.id), id = 'custom-' + localId;
    const name = text(input.name, 'pack name', 120);
    if (!Array.isArray(input.symbols) || !input.symbols.length || input.symbols.length > MAX_SYMBOLS) throw new Error('A pack needs 1–10,000 symbols');
    const ids = new Set();
    const symbols = input.symbols.map((raw, index) => {
      try {
        object(raw, 'symbol');
        const entryId = identifier(raw.id === undefined ? `entry-${index}` : raw.id);
        if (ids.has(entryId)) throw new Error('Duplicate symbol ID');
        ids.add(entryId);
        const glyph = printable(raw.glyph);
        const symbol = { id: `${id}:${entryId}`, localId: entryId, glyph, name: raw.name === undefined ? glyph : text(raw.name, 'symbol name'), width: span(raw.width), height: span(raw.height) };
        for (const field of ['foreground','background']) if (raw[field] !== undefined) symbol[field] = color(raw[field]);
        if (raw.semantic !== undefined) symbol.semantic = clone(object(raw.semantic, 'semantic metadata'));
        if (raw.category !== undefined) symbol.category = text(raw.category, 'category', 120);
        if (raw.fontFamily !== undefined || input.fontFamily !== undefined) symbol.fontFamily = text(raw.fontFamily ?? input.fontFamily, 'font preference',120);
        if (raw.tags !== undefined) {
          if (!Array.isArray(raw.tags) || raw.tags.length > 32) throw new Error('Invalid tags');
          symbol.tags = raw.tags.map(tag => text(tag, 'tag', 64));
        }
        if (raw.byte !== undefined) {
          if (!Number.isInteger(raw.byte) || raw.byte < 0 || raw.byte > 255) throw new Error('Invalid byte position');
          symbol.byte = raw.byte;
        }
        return symbol;
      } catch (error) { throw new Error(`Symbol ${index + 1}: ${error.message}`); }
    });
    const pack = { id, localId, name, description: input.description === undefined ? 'Imported symbol pack' : text(input.description, 'description', 1000), symbols, imported: true };
    if (input.language !== undefined) pack.language = text(input.language, 'language', 80);
    if (input.fontFamily !== undefined) pack.fontFamily = text(input.fontFamily, 'font preference');
    return pack;
  }
  function parseJSON(source) {
    let input;
    try { input = JSON.parse(source); } catch (_) { throw new Error('Invalid JSON'); }
    return { pack: normalize(input), report: { accepted: input.symbols.length, duplicates: 0, separators: 0, invalid: 0 } };
  }
  function hash(text) {
    let value = 2166136261;
    for (let i = 0; i < text.length; i++) value = Math.imul(value ^ text.charCodeAt(i), 16777619);
    return (value >>> 0).toString(16);
  }
  function parseText(source, options = {}) {
    const width = span(options.width), height = span(options.height);
    const name = options.name || 'Imported text';
    const id = options.id || 'text-' + hash(name);
    const report = { accepted: 0, duplicates: 0, separators: 0, invalid: 0 };
    const seen = new Set(), symbols = [];
    for (const { segment: glyph } of new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(source)) {
      if (/^\s+$/u.test(glyph)) { report.separators++; continue; }
      try { printable(glyph); } catch (_) { report.invalid++; continue; }
      if (seen.has(glyph)) { report.duplicates++; continue; }
      seen.add(glyph);
      symbols.push({ glyph, name: glyph, width, height });
      if (symbols.length > MAX_SYMBOLS) throw new Error('A pack can contain at most 10,000 symbols');
    }
    report.accepted = symbols.length;
    if (!symbols.length) throw new Error('No usable symbols found');
    return { pack: normalize({ format: 'terrascii-symbol-pack', version: 1, id, name, symbols }), report };
  }
  function toJSON(pack) {
    return { format: 'terrascii-symbol-pack', version: 1, id: pack.localId || pack.id,
      name: pack.name, description: pack.description || 'Symbol pack', ...(pack.language ? { language: pack.language } : {}), ...(pack.fontFamily ? { fontFamily: pack.fontFamily } : {}),
      symbols: pack.symbols.map((symbol, index) => {
        const result = { id: symbol.localId || `entry-${index}`, glyph: symbol.glyph, name: symbol.name, width: symbol.width, height: symbol.height };
        for (const field of ['foreground','background','semantic','fontFamily','tags','category','byte']) if (symbol[field] !== undefined) result[field] = clone(symbol[field]);
        return result;
      }) };
  }
  const api = Object.freeze({ MAX_BYTES, MAX_SYMBOLS, parseUnicode, decodeUTF8, normalize, parseJSON, parseText, toJSON });
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.TerrasciiPackIO = api;
})(globalThis);
