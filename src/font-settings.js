/* Project font settings and bounded, embedded local font assets. */
(function(root) {
  const MAX_FONT_BYTES = 2 * 1024 * 1024, MAX_TOTAL_BYTES = 4 * 1024 * 1024;
  const defaults = () => ({ selected: 'default', systemFamily: '', fitGlyphs: true, symbolFonts: true, localFonts: [] });
  function bytes(data) {
    if (typeof data !== 'string' || data.length > Math.ceil(MAX_FONT_BYTES / 3) * 4 || (data.length % 4 !== 0 || !/^[A-Za-z0-9+/]*={0,2}$/.test(data))) throw new Error('Invalid embedded font data');
    const raw = atob(data); if (!raw.length || raw.length > MAX_FONT_BYTES) throw new Error('Each font must be at most 2 MiB');
    return Uint8Array.from(raw, ch => ch.charCodeAt(0));
  }
  function format(data) {
    const header = String.fromCharCode(...data.slice(0,4));
    if (header === 'wOFF') return 'woff';
    if (header === 'wOF2') return 'woff2';
    if (header === 'OTTO') return 'opentype';
    if (header === '\0\1\0\0' || header === 'true') return 'truetype';
    throw new Error('Choose a WOFF, WOFF2, TTF, or OTF font');
  }
  function validate(input = defaults()) {
    if (!input || typeof input !== 'object' || !Array.isArray(input.localFonts) || input.localFonts.length > 4) throw new Error('Use at most four local fonts');
    const family = input.systemFamily ?? '';
    if (typeof family !== 'string' || family.length > 120 || /[\u0000-\u001f<>;{}]/.test(family)) throw new Error('Invalid system font family');
    const ids = new Set(); let total = 0;
    const localFonts = input.localFonts.map(record => {
      if (!record || !/^local-[a-f0-9]{24}$/.test(record.id) || ids.has(record.id)) throw new Error('Invalid or duplicate font ID');
      ids.add(record.id);
      if (typeof record.name !== 'string' || !record.name.trim() || record.name.length > 120) throw new Error('Invalid font name');
      const decoded = bytes(record.data); total += decoded.length;
      return { id: record.id, name: record.name, data: record.data, format: format(decoded) };
    });
    if (total > MAX_TOTAL_BYTES) throw new Error('Embedded fonts must total at most 4 MiB');
    const selected = input.selected ?? 'default';
    if (!['default','monospace','serif','sans-serif','system', ...localFonts.map(font => font.id)].includes(selected)) throw new Error('Unknown font selection');
    if (selected === 'system' && !family.trim()) throw new Error('Enter a system font family');
    if (input.fitGlyphs !== undefined && typeof input.fitGlyphs !== 'boolean') throw new Error('Invalid glyph fitting option');
    if (input.symbolFonts !== undefined && typeof input.symbolFonts !== 'boolean') throw new Error('Invalid symbol font option');
    return { selected, systemFamily: family, fitGlyphs: input.fitGlyphs ?? true, symbolFonts: input.symbolFonts ?? true, localFonts };
  }
  function stack(settings) {
    if (settings.selected === 'default') return "'JetBrains Mono', monospace";
    if (settings.selected === 'system') return JSON.stringify(settings.systemFamily) + ', monospace';
    if (settings.selected.startsWith('local-')) return JSON.stringify('Terrascii-' + settings.selected) + ', monospace';
    return settings.selected;
  }
  const api = Object.freeze({ MAX_FONT_BYTES, MAX_TOTAL_BYTES, defaults, bytes, format, validate, stack });
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.TerrasciiFonts = api;
})(globalThis);
