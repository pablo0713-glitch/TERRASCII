/* Placement model foundation. Independent of the legacy editor state and DOM.
 * Footprints are explicit grid units, never inferred from fonts or code points.
 * Occupancy is derived from anchors; it is not a second persisted source of truth.
 */
(function (root) {
  'use strict';
  const scene = typeof module !== 'undefined' && module.exports ? require('./scene-model.js') : root.TerrasciiScene;
  const metadata = typeof module !== 'undefined' && module.exports ? require('./metadata-model.js') : root.TerrasciiMetadata;
  const clone = value => JSON.parse(JSON.stringify(value));
  function integer(value, minimum, name) {
    if (!Number.isSafeInteger(value) || value < minimum) throw new Error(`Invalid ${name}`);
    return value;
  }
  function graphemes(text) {
    if (typeof text !== 'string') throw new Error('Expected text');
    return Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text), s => s.segment);
  }
  function symbol({ id, glyph, width = 1, height = 1, semantic = {}, ...metadata }) {
    if (typeof id !== 'string' || !id) throw new Error('Symbol ID is required');
    if (graphemes(glyph).length !== 1 || /[\u0000-\u001f\u007f-\u009f]/u.test(glyph)) {
      throw new Error('A symbol must contain one printable grapheme');
    }
    metadataObject(semantic, 'symbol semantics');
    if(metadata.fontFamily!==undefined)scene.font(metadata.fontFamily);
    integer(width, 1, 'symbol width'); integer(height, 1, 'symbol height');
    return clone({ ...metadata, id, glyph, width, height, semantic });
  }
  function metadataObject(value, name) {
    if (value !== undefined && (value === null || typeof value !== 'object' || Array.isArray(value))) throw new Error(`Invalid ${name}`);
  }
  const key = (map, x, y) => `${map},${x},${y}`;
  function occupancy(layer, bounds, symbols) {
    integer(bounds.width, 1, 'map width'); integer(bounds.height, 1, 'map height');
    integer(bounds.maps, 1, 'map count');
    if (!Array.isArray(layer.placements)) throw new Error('Missing placements');
    const occupied = new Map(), ids = new Set();
    for (const tile of layer.placements) {
      if (typeof tile.id !== 'string' || !tile.id || ids.has(tile.id)) throw new Error('Duplicate or missing placement ID');
      ids.add(tile.id);
      metadataObject(tile.semantic, 'placement semantics');
      metadataObject(tile.style, 'placement style');
      if(tile.style?.fontFamily!==undefined)scene.font(tile.style.fontFamily);
      for (const field of ['foreground', 'background']) {
        if (tile.style?.[field] !== undefined && typeof tile.style[field] !== 'string') throw new Error(`Invalid ${field}`);
      }
      if (!Object.hasOwn(symbols, tile.symbolId)) throw new Error('Unknown symbol');
      integer(tile.map, 0, 'map'); integer(tile.x, 0, 'x'); integer(tile.y, 0, 'y');
      integer(tile.width, 1, 'width'); integer(tile.height, 1, 'height');
      if (tile.map >= bounds.maps || tile.x + tile.width > bounds.width || tile.y + tile.height > bounds.height) {
        throw new Error('Placement exceeds map boundary');
      }
      for (let y = tile.y; y < tile.y + tile.height; y++) {
        for (let x = tile.x; x < tile.x + tile.width; x++) {
          const cell = key(tile.map, x, y);
          if (occupied.has(cell)) throw new Error('Overlapping placements');
          occupied.set(cell, tile.id);
        }
      }
    }
    return occupied;
  }
  // Pure edits: validate the complete candidate before returning it. Failed edits
  // cannot partially remove or overwrite a user's existing placements.
  function place(layer, tile, bounds, symbols) {
    const candidate = { ...layer, placements: [...layer.placements, clone(tile)] };
    occupancy(candidate, bounds, symbols);
    return candidate;
  }
  function removeAt(layer, map, x, y, bounds, symbols) {
    const id = occupancy(layer, bounds, symbols).get(key(map, x, y));
    return { ...layer, placements: layer.placements.filter(tile => tile.id !== id) };
  }
  function boundsOf(project) {
    return { width: project.tileW, height: project.tileH, maps: project.gridCols * project.gridRows };
  }
  // v2 row strings cannot represent every grapheme unambiguously. Migration uses
  // their historical code-point interpretation, and refuses over-wide rows.
  function fromLegacy(input) {
    if (![1, 2].includes(input?.version)) throw new Error('Expected a v1 or v2 project');
    const source = clone(input);
    for (const field of ['gridCols', 'gridRows', 'tileW', 'tileH']) integer(source[field], 1, field);
    const bounds = boundsOf(source), symbols = Object.create(null);
    const legacyLayers = source.version === 1
      ? [{ id: 'terrain', name: 'Terrain', visible: true, categories: source.categories || [], maps: source.maps || [], cellColors: source.cellColors || {} }]
      : source.layers;
    if (!Array.isArray(legacyLayers) || !legacyLayers.length) throw new Error('Missing layers');
    const layers = legacyLayers.map((data, li) => {
      const definitions = new Map();
      const define = (glyph, metadata = {}) => {
        if (!definitions.has(glyph)) {
          const id = `legacy-${li}-${definitions.size}`;
          symbols[id] = symbol({ ...metadata, id, glyph });
          definitions.set(glyph, id);
        }
        return definitions.get(glyph);
      };
      for (const category of data.categories || []) {
        for (const entry of category.symbols || []) {
          define(entry.char, { name: entry.name, foreground: entry.color || category.color || '',
            semantic: entry.biomeData ? { biomeData: entry.biomeData } : {},
            legacyName: entry.name });
        }
      }
      const placements = [];
      for (let map = 0; map < bounds.maps; map++) {
        const rows = data.maps?.[map] || [];
        if (rows.length > bounds.height) throw new Error('Too many legacy rows');
        rows.forEach((row, y) => {
          if (typeof row !== 'string') throw new Error('Invalid legacy row');
          const chars = Array.from(row);
          if (chars.length > bounds.width) throw new Error('Legacy row exceeds map width');
          chars.forEach((glyph, x) => {
            const foreground = data.cellColors?.[`${map},${y},${x}`] || '';
            if (glyph === ' ' && !foreground) return;
            placements.push({ id: `legacy-${li}-${map}-${x}-${y}`, symbolId: define(glyph),
              map, x, y, width: 1, height: 1, style: { foreground, background: '' }, semantic: {} });
          });
        });
      }
      const { maps, cellColors, ...metadata } = data;
      const layer = { ...metadata, placements };
      occupancy(layer, bounds, symbols);
      return layer;
    });
    const { maps, cellColors, categories, ...metadata } = source;
    return { ...metadata, version: 3, symbols, layers };
  }
  function validate(project) {
    if (![3,4].includes(project?.version) || !Array.isArray(project.layers) || !project.symbols) throw new Error('Expected a v3/v4 project');
    if (!project.layers.length) throw new Error('Missing layers');
    integer(project.gridCols, 1, 'grid columns'); integer(project.gridRows, 1, 'grid rows');
    for (const [id, data] of Object.entries(project.symbols)) {
      if (id !== data.id) throw new Error('Symbol key and ID differ');
      symbol(data);
    }
    for (const layer of project.layers) { occupancy(layer, boundsOf(project), project.symbols); scene.labels(layer.labels, boundsOf(project)); }
    if(project.version===4&&!project.semantic)throw new Error('Missing semantic project');
    if(project.version===4){const ids=new Set();for(const layer of project.layers){if(typeof layer.id!=='string'||!layer.id||ids.has(layer.id))throw new Error('Invalid or duplicate visual layer ID');ids.add(layer.id);if(layer.order!==undefined&&(!Number.isInteger(layer.order)||Math.abs(layer.order)>100000))throw new Error('Invalid visual layer order');}}
    if(project.version===4||project.semantic){const state=metadata.normalize(project.semantic,{...boundsOf(project),tilemapLayerIds:project.layers.map(l=>l.id)});for(const def of Object.values(project.symbols))if(def.semantic?.values)metadata.values(def.semantic.values,state.fields);for(const layer of project.layers)for(const tile of layer.placements)if(tile.semantic?.values)metadata.values(tile.semantic.values,state.fields);}
    return project;
  }
  function serialize(project) { return JSON.stringify(validate(project)); }
  function deserialize(text) { return validate(JSON.parse(text)); }
  // Explicit compatibility export. Never flatten spans, backgrounds, or complex
  // graphemes silently into a format incapable of preserving them.
  function toLegacy(project) {
    validate(project);
    if(project.version===4||project.semantic?.enabled)throw new Error('Semantic projects cannot be exported as legacy maps');
    const bounds = boundsOf(project);
    const layers = project.layers.map(layer => {
      if (layer.labels?.length) throw new Error('Labels require the v3 format');
      const maps = Array.from({ length: bounds.maps }, () => Array.from({ length: bounds.height }, () => Array(bounds.width).fill(' ')));
      const cellColors = {};
      for (const tile of layer.placements) {
        const glyph = project.symbols[tile.symbolId].glyph;
        if (tile.width !== 1 || tile.height !== 1 || Array.from(glyph).length !== 1 || tile.style?.background ||
            Object.keys(tile.semantic || {}).length || Object.keys(project.symbols[tile.symbolId].semantic || {}).length ||
            Object.keys(tile.style || {}).some(k => k !== 'foreground' && k !== 'background')) {
          throw new Error('Placement requires the v3 format');
        }
        maps[tile.map][tile.y][tile.x] = glyph;
        if (tile.style?.foreground) cellColors[`${tile.map},${tile.y},${tile.x}`] = tile.style.foreground;
      }
      const { placements, ...metadata } = layer;
      return { ...metadata, maps: maps.map(map => map.map(row => row.join(''))), cellColors };
    });
    const { symbols, ...metadata } = project;
    return { ...metadata, version: 2, layers };
  }
  const api = Object.freeze({ graphemes, symbol, occupancy, place, removeAt, fromLegacy, toLegacy, validate, serialize, deserialize, boundsOf });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TerrasciiTiles = api;
})(globalThis);
