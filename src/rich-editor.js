/* Bridge for the v3 placement model and the existing 1×1 generators.
 * Character maps remain a working projection. Every writer must remove whole
 * intersecting placements through setEditorCell; persisted projects are v3.
 */
const legacyEditor = {
  buildProjectJSON, applyProjectJSON, buildGrid, initLayers, initLayerMaps,
  renderSelection, pushUndo,
};
let tileWidth = 1, tileHeight = 1, tileBackground = '';
let forceSingleCell = true;
function generationFootprint(width,height) { return forceSingleCell ? { width: 1, height: 1 } : { width,height }; }
function brushFootprint() { return generationFootprint(tileWidth,tileHeight); }
function setForceSingleCell(enabled) {
  const changed=forceSingleCell!==!!enabled;
  forceSingleCell = !!enabled;
  document.querySelectorAll('[data-force-single-cell]').forEach(input => { input.checked = forceSingleCell; });
  refreshTileStyleSummary();
  if(changed&&typeof invalidateSemanticPreview==='function'){invalidateSemanticPreview();refreshSemanticOverlays();}
}
const richIndexes = new WeakMap();
const paletteIndexes = new WeakMap();
function indexedPalette(layer){
 const size=layer.categories.reduce((n,cat)=>n+cat.symbols.length,0);let index=paletteIndexes.get(layer);
 if(!index||index.categories!==layer.categories||index.size!==size){
  const byId=new Map(),byGlyph=new Map();for(const cat of layer.categories)for(const entry of cat.symbols){if(entry.id)byId.set(entry.id,entry);if(!byGlyph.has(entry.char))byGlyph.set(entry.char,entry);}
  index={categories:layer.categories,size,byId,byGlyph};paletteIndexes.set(layer,index);
 }return index;
}
function paletteEntry(layer,glyph,id){const index=indexedPalette(layer),entry=id?index.byId.get(id):index.byGlyph.get(glyph);return entry?.char===glyph&&(!id||entry.id===id)?entry:null;}

const strokePlacements = new Set();
pushUndo = function () { strokePlacements.clear(); legacyEditor.pushUndo(); };
function isMapGlyph(glyph) {
  try { TerrasciiTiles.symbol({ id: 'check', glyph }); return true; } catch (_) { return false; }
}
function richRecords(layer) { return layer.richTiles || (layer.richTiles = Object.create(null)); }
function richIndex(layer) {
  if (!richIndexes.has(layer)) {
    const index = new Map();
    for (const tile of Object.values(richRecords(layer))) {
      for (let r = tile.y; r < tile.y + tile.height; r++) for (let c = tile.x; c < tile.x + tile.width; c++) {
        index.set(`${tile.map},${r},${c}`, tile);
      }
    }
    richIndexes.set(layer, index);
  }
  return richIndexes.get(layer);
}
function richTileAt(layer, mi, r, c) { return layer ? richIndex(layer).get(`${mi},${r},${c}`) : undefined; }
function removeRichTile(layer, tile) {
  delete richRecords(layer)[tile.id];
  const index = richIndex(layer);
  for (let r = tile.y; r < tile.y + tile.height; r++) for (let c = tile.x; c < tile.x + tile.width; c++) {
    layer.maps[tile.map][r][c] = ' ';
    delete layer.cellColors[`${tile.map},${r},${c}`];
    index.delete(`${tile.map},${r},${c}`);
  }
}
function setEditorCell(mi, r, c, glyph, color = '', layer = activeLayer()) {
  const tile = richTileAt(layer, mi, r, c);
  if (tile) removeRichTile(layer, tile);
  layer.maps[mi][r][c] = glyph;
  const key = `${mi},${r},${c}`;
  if (color) layer.cellColors[key] = color; else delete layer.cellColors[key];
}
function clearMapPlacements(layer, mi) {
  for (const tile of Object.values(richRecords(layer))) if (tile.map === mi) removeRichTile(layer, tile);
}
function insertRichTile(layer, tile) {
  richRecords(layer)[tile.id] = tile;
  const index = richIndex(layer);
  for (let r = tile.y; r < tile.y + tile.height; r++) for (let c = tile.x; c < tile.x + tile.width; c++) {
    layer.maps[tile.map][r][c] = ' ';
    delete layer.cellColors[`${tile.map},${r},${c}`];
    index.set(`${tile.map},${r},${c}`, tile);
  }
  layer.maps[tile.map][tile.y][tile.x] = tile.glyph;
  if (tile.style?.foreground) layer.cellColors[`${tile.map},${tile.y},${tile.x}`] = tile.style.foreground;
}
function placementFits(mi, r, c, width, height) {
  return Number.isInteger(mi) && mi >= 0 && mi < GRID_COLS * GRID_ROWS &&
    Number.isInteger(r) && Number.isInteger(c) && Number.isInteger(width) && Number.isInteger(height) &&
    r >= 0 && c >= 0 && width > 0 && height > 0 && c + width <= TILE_W && r + height <= TILE_H;
}
function paintPlacement(mi, r, c, picked, width = brushFootprint().width, height = brushFootprint().height, background = tileBackground) {
  if (!isMapGlyph(picked.char) || !placementFits(mi, r, c, width, height)) return false;
  const layer = activeLayer();
  if (isPainting) {
    for (let y = r; y < r + height; y++) for (let x = c; x < c + width; x++) {
      if (strokePlacements.has(richTileAt(layer, mi, y, x)?.id)) return true;
    }
  }
  for (let y = r; y < r + height; y++) for (let x = c; x < c + width; x++) setEditorCell(mi, y, x, ' ');
  const entry = picked.symbol || categories.flatMap(cat => cat.symbols).find(sym => sym.char === picked.char);
  const parsed = parseSymbolBiomeName(entry?.name || picked.char);
  const biomeData = parsed.biomeData || entry?.biomeData || entry?.semantic?.biomeData;
  const id = `tile-${uid()}`;
  insertRichTile(layer, { id, map: mi, x: c, y: r, width, height, glyph: picked.char,
    style: { foreground: picked.color || '', background, ...(picked.fontFamily !== undefined ? {fontFamily:picked.fontFamily} : {}) }, semantic: {},
    symbol: { name: entry?.name || picked.char, paletteLinked: !!entry, ...(entry?.id ? { paletteId: entry.id } : {}), ...(entry?.libraryId ? { libraryId: entry.libraryId } : {}),
      ...(entry?.fontFamily ? { fontFamily: entry.fontFamily } : {}),
      width: entry?.width || 1, height: entry?.height || 1, background: entry?.background || '', semantic: { ...(entry?.semantic || {}), ...(biomeData ? { biomeData } : {}) } } });
  if (isPainting) strokePlacements.add(id);
  return true;
}

// The dialog edits the next stroke, never silently resizes existing placements.
function openTileStyle() {
  document.getElementById('tile-glyph').value = currentChar;
  document.getElementById('tile-width').value = tileWidth;
  document.getElementById('tile-height').value = tileHeight;
  document.getElementById('tile-foreground').value = /^#[0-9a-f]{6}$/i.test(currentColor) ? currentColor : '#ffffff';
  document.getElementById('tile-background-enabled').checked = !!tileBackground;
  document.getElementById('tile-background').value = tileBackground || '#23452d';
  document.getElementById('tile-style-error').textContent = '';
  openModal('modal-tile-style');
}
function resetTileStyle() {
  document.getElementById('tile-width').value = 1;
  document.getElementById('tile-height').value = 1;
  document.getElementById('tile-background-enabled').checked = false;
}
function applyTileStyle() {
  const glyph = document.getElementById('tile-glyph').value;
  const width = Number(document.getElementById('tile-width').value), height = Number(document.getElementById('tile-height').value);
  if (!isMapGlyph(glyph) || !Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 || width > TILE_W || height > TILE_H) {
    document.getElementById('tile-style-error').textContent = `Use one printable symbol and a footprint within ${TILE_W} × ${TILE_H}.`;
    return false;
  }
  currentChar = glyph; currentColor = document.getElementById('tile-foreground').value;
  tileWidth = width; tileHeight = height;
  tileBackground = document.getElementById('tile-background-enabled').checked ? document.getElementById('tile-background').value : '';
  brushMixEnabled = false; brushMix = [];
  refreshTileStyleSummary();
  refreshActiveBtns(); setMode('paint'); closeModal('modal-tile-style');
  toast(`Next tile: ${width} × ${height}`);
  return true;
}

// Build a canonical v3 document from the live projections and placement metadata.
buildProjectJSON = function () {
  const base = legacyEditor.buildProjectJSON();
  const symbols = Object.create(null), signatures = new Map();
  function define(glyph, metadata = {}) {
    const data = { ...metadata, glyph, width: metadata.width || 1, height: metadata.height || 1 };
    delete data.id;
    const signature = stableSymbolKey(data);
    if (!signatures.has(signature)) {
      const preferred = metadata.id || symbolContentId(signature);
      let id = preferred, suffix = 0;
      while (Object.hasOwn(symbols, id)) id = `${preferred}-${++suffix}`;
      symbols[id] = TerrasciiTiles.symbol({ ...data, id });
      signatures.set(signature, id);
    }
    return signatures.get(signature);
  }
  base.version = 3;
  base.layers = layers.map((layer, li) => {
    const { maps: ignoredMaps, cellColors: ignoredColors, ...metadata } = base.layers[li];
    const placements = [], index = richIndex(layer);
    const entries=layer.categories.flatMap(cat=>cat.symbols),byId=new Map(entries.filter(entry=>entry.id).map(entry=>[entry.id,entry])),byGlyph=new Map();
    for(const entry of entries)if(!byGlyph.has(entry.char))byGlyph.set(entry.char,entry);
    for (const tile of Object.values(richRecords(layer))) {
      const { glyph, symbol, ...placement } = deepClone(tile);
      if (symbol?.paletteLinked) {
        const candidate=symbol.paletteId?byId.get(symbol.paletteId):byGlyph.get(glyph);
        const entry=candidate?.char===glyph?candidate:null;
        if (entry) {
          symbol.name = entry.name;
          symbol.width = entry.width || 1; symbol.height = entry.height || 1;
          symbol.background = entry.background || '';
          if (entry.id) symbol.paletteId = entry.id;
          if (entry.libraryId) symbol.libraryId = entry.libraryId;
          symbol.fontFamily = entry.fontFamily || '';
          const biomeData = parseSymbolBiomeName(entry.name).biomeData || entry.biomeData || entry.semantic?.biomeData;
          symbol.semantic = { ...symbol.semantic, ...entry.semantic };
          if (biomeData) symbol.semantic.biomeData = biomeData;
          else delete symbol.semantic.biomeData;
        }
      }
      placement.symbolId = define(glyph, symbol);
      placements.push(placement);
    }
    layer.maps.forEach((map, mi) => map.forEach((row, r) => row.forEach((glyph, c) => {
      if (index.has(`${mi},${r},${c}`)) return;
      const foreground = layer.cellColors[`${mi},${r},${c}`] || '';
      if (glyph === ' ' && !foreground) return;
      const entry = byGlyph.get(glyph);
      const parsed = parseSymbolBiomeName(entry?.name || glyph);
      const semantic = parsed.biomeData || entry?.biomeData || entry?.semantic?.biomeData;
      placements.push({ id: `cell-${li}-${mi}-${r}-${c}`, symbolId: define(glyph, {
        name: entry?.name || glyph, paletteLinked: !!entry, ...(entry?.id ? { paletteId: entry.id } : {}), ...(entry?.libraryId ? { libraryId: entry.libraryId } : {}),
        ...(entry?.fontFamily ? { fontFamily: entry.fontFamily } : {}),
        width: entry?.width || 1, height: entry?.height || 1, background: entry?.background || '', semantic: { ...(entry?.semantic || {}), ...(semantic ? { biomeData: semantic } : {}) },
      }), map: mi, x: c, y: r, width: 1, height: 1, style: { foreground, background: '' }, semantic: {} });
    })));
    return { ...metadata, placements };
  });
  base.symbols = symbols;
  return base;
};
function clearEditorHistory() {
  undoStack.length = 0;
  redoStack.length = 0;
  updateUndoRedoBtns();
}
applyProjectJSON = function (input, preserveHistory = false) {
  // Check dimensions before allocating maps, including legacy projects.
  for (const [key, limit] of Object.entries({gridCols:10,gridRows:10,tileW:64,tileH:64})) {
    const value = input?.[key];
    if (!Number.isInteger(value) || value < 1 || value > limit) return false;
  }
  if (input.cellPx !== undefined && (!Number.isInteger(input.cellPx) || input.cellPx < 1 || input.cellPx > 40)) return false;
  const palettes = input.version === 1 ? [input] : input.layers;
  if (!Array.isArray(palettes) || palettes.some(layer => !layer ||
      (layer.categories !== undefined && (!Array.isArray(layer.categories) ||
       layer.categories.some(cat => !Array.isArray(cat?.symbols) || cat.symbols.some(sym => !sym || typeof sym.char !== 'string')))))) return false;
  let prepared, rich;
  const previous = { layers, activeLayerIdx, GRID_COLS, GRID_ROWS, TILE_W, TILE_H, CELL_PX, activeMap, projectName, genPresets, riverPairs, roadPairs };
  try {
    if ([3,4].includes(input?.version)) {
      const project = TerrasciiTiles.deserialize(JSON.stringify(input));
      if (project.gridCols > 10 || project.gridRows > 10 || project.tileW > 64 || project.tileH > 64 || project.layers.length > 64 || !project.layers.length) return false;
      prepared = { ...project, version: 2, layers: project.layers.map(layer => ({ ...layer,
        maps: Array.from({ length: project.gridCols * project.gridRows }, () => Array.from({ length: project.tileH }, () => ' '.repeat(project.tileW))), cellColors: {} })) };
      rich = project.layers.map(layer => layer.placements.map(tile => ({ ...tile,
        glyph: project.symbols[tile.symbolId].glyph, symbol: project.symbols[tile.symbolId] })));
    } else {
      prepared = input;
    }
    if (!legacyEditor.applyProjectJSON(prepared, !!rich)) return false;
    layers.forEach((layer, li) => {
      layer.richTiles = Object.create(null);
      richIndexes.delete(layer);
      for (const tile of rich?.[li] || []) insertRichTile(layer, tile);
    });
    if (!preserveHistory) { clearEditorHistory(); }
    return true;
  } catch (_) {
    ({ layers, activeLayerIdx, GRID_COLS, GRID_ROWS, TILE_W, TILE_H, CELL_PX, activeMap, projectName, genPresets, riverPairs, roadPairs } = previous);
    syncLayerRefs();
    return false;
  }
};
makeSnapshot = function () { return buildProjectJSON(); };
applySnapshot = function (snapshot) {
  if (!applyProjectJSON(snapshot, true)) throw new Error('Cannot restore history');
  buildGrid(); buildPalette(); buildLayerPanel(); setProjectNameUI();
};
initLayers = function () {
  legacyEditor.initLayers(); tileWidth = 1; tileHeight = 1; tileBackground = '';
  setForceSingleCell(true);
  refreshTileStyleSummary();
  clearEditorHistory();
};
initMaps = function () {
  legacyEditor.initLayerMaps(); syncLayerRefs(); activeMap = 0;
  for (const layer of layers) { layer.richTiles = Object.create(null); richIndexes.delete(layer); }
  clearEditorHistory();
};

// Rendering each covered cell clips the same glyph surface at its own offset.
// This keeps hit-testing and per-cell layer compositing accurate across spans.
getLayerCell = function (layer, mi, r, c) {
  const tile = richTileAt(layer, mi, r, c);
  const linked = tile?.symbol?.paletteId ? paletteEntry(layer,tile.glyph,tile.symbol.paletteId) : null;
  if (tile) return { name: (tile.symbol?.paletteLinked ? paletteEntry(layer,tile.glyph,tile.symbol.paletteId)?.name : '') || tile.symbol?.name || 'Unnamed symbol', fontFamily: tile.style?.fontFamily ?? linked?.fontFamily ?? tile.symbol?.fontFamily ?? '', ch: tile.x === c && tile.y === r ? tile.glyph : ' ', tile,
    color: tile.style?.foreground || tile.symbol?.foreground || colorForChar(tile.glyph, layer.categories) || '',
    background: tile.style?.background ?? tile.symbol?.background ?? '',
    occupied: tile.glyph !== ' ' || !!(tile.style?.background ?? tile.symbol?.background) };
  const ch = layer.maps[mi]?.[r]?.[c] ?? ' ';
  return { name: paletteEntry(layer,ch)?.name || 'Unnamed symbol', fontFamily: paletteEntry(layer,ch)?.fontFamily || '', ch, color: layer.cellColors[`${mi},${r},${c}`] || colorForChar(ch, layer.categories) || '', background: '', occupied: ch !== ' ' };
};
getCompositeCell = function (mi, r, c) {
  let result = { ch: ' ', color: '', background: '', occupied: false };
  for (const layer of compositingLayers()) {
    if (!layer?.visible) continue;
    const value = getLayerCell(layer, mi, r, c);
    if (value.occupied) result = value;
  }
  return result;
};
function renderPlacementCell(cell, value, r, c) {
  cell.textContent = '';
  cell.style.color = value.color || 'var(--text)';
  cell.style.fontFamily = resolveFontPreference(value.fontFamily);
  cell.style.fontSize = `${mapGlyphFontSize(value.ch,1,1,mapFontSettings,value.fontFamily)}px`;
  cell.style.backgroundColor = value.background || '';
  cell.classList.toggle('rich-cell', !!value.tile);
  if (value.tile) {
    const tile = value.tile, glyph = document.createElement('span');
    glyph.className = 'tile-glyph-surface'; glyph.style.fontFamily = resolveFontPreference(value.fontFamily); glyph.textContent = tile.glyph;
    glyph.style.width = `${tile.width * CELL_PX}px`; glyph.style.height = `${tile.height * CELL_PX}px`;
    glyph.style.left = `${(tile.x - c) * CELL_PX}px`; glyph.style.top = `${(tile.y - r) * CELL_PX}px`;
    glyph.style.fontSize = `${mapGlyphFontSize(tile.glyph, tile.width, tile.height,mapFontSettings,value.fontFamily)}px`;
    cell.appendChild(glyph);
    cell.title = `${value.name} · ${tile.width} × ${tile.height} · anchor (${tile.x}, ${tile.y})`;
  } else {
    cell.textContent = value.ch === ' ' ? '' : value.ch;
    if (value.occupied) cell.title = value.name; else cell.removeAttribute('title');
  }
}
refreshMapComposite = function (mi) {
  document.querySelectorAll(`.cell[data-mi="${mi}"]`).forEach(cell => {
    const r = Number(cell.dataset.r), c = Number(cell.dataset.c);
    renderPlacementCell(cell, getCompositeCell(mi, r, c), r, c);
  });
};
refreshMap = refreshMapComposite;
buildGrid = function () {
  legacyEditor.buildGrid();
  for (let mi = 0; mi < GRID_COLS * GRID_ROWS; mi++) refreshMapComposite(mi);
};

applyToCell = function (cell) {
  if (!cell?.dataset.mi) return;
  const mi = Number(cell.dataset.mi), r = Number(cell.dataset.r), c = Number(cell.dataset.c);
  if (mode === 'fill') {
    floodFill(mi, r, c); refreshMap(mi); scheduleAutosave(); return;
  }
  const radius = brushRadii[brushSize] || 0;
  let rejected = false;
  // A multi-cell stroke stamps at footprint intervals, avoiding self-overlap.
  const footprint = brushFootprint();
  const stepX = mode === 'erase' ? 1 : footprint.width, stepY = mode === 'erase' ? 1 : footprint.height;
  for (let y = Math.max(0, r - radius); y <= Math.min(TILE_H - 1, r + radius); y += stepY) {
    for (let x = Math.max(0, c - radius); x <= Math.min(TILE_W - 1, c + radius); x += stepX) {
      if (mode === 'erase') setEditorCell(mi, y, x, ' ');
      else if (!paintPlacement(mi, y, x, pickBrushSymbol())) rejected = true;
    }
  }
  if (rejected) toast('Tile does not fit inside this map');
  refreshMap(mi); scheduleAutosave();
};
floodFill = function (mi, r, c) {
  // Capture connectivity before any mutation. Continuations resolve to their
  // owner, so fill never treats the blank half of a wide tile as empty terrain.
  const source = Array.from({ length: TILE_H }, (_, y) => Array.from({ length: TILE_W }, (_, x) => {
    const value = getLayerCell(activeLayer(), mi, y, x);
    return value.tile?.glyph ?? value.ch;
  }));
  const target = source[r][c], region = new Set(), stack = [[r, c]];
  const dirs = [[-1,0],[1,0],[0,-1],[0,1], ...(fillConn === 8 ? [[-1,-1],[-1,1],[1,-1],[1,1]] : [])];
  while (stack.length) {
    const [y, x] = stack.pop(), key = `${y},${x}`;
    if (y < 0 || x < 0 || y >= TILE_H || x >= TILE_W || region.has(key) || source[y][x] !== target) continue;
    region.add(key);
    dirs.forEach(([dy, dx]) => stack.push([y + dy, x + dx]));
  }
  const painted = new Set();
  const { width, height } = brushFootprint();
  for (let y = 0; y < TILE_H; y++) for (let x = 0; x < TILE_W; x++) {
    if (!region.has(`${y},${x}`) || painted.has(`${y},${x}`) || !placementFits(mi, y, x, width, height)) continue;
    const cells = [];
    for (let dy = 0; dy < height; dy++) for (let dx = 0; dx < width; dx++) cells.push(`${y + dy},${x + dx}`);
    if (cells.every(key => region.has(key) && !painted.has(key))) {
      paintPlacement(mi, y, x, pickBrushSymbol()); cells.forEach(key => painted.add(key));
    }
  }
};

function expandedRegion(mi, r0, c0, r1, c1) {
  let changed = true;
  while (changed) {
    changed = false;
    for (const tile of Object.values(richRecords(activeLayer()))) {
      if (tile.map !== mi || tile.x > c1 || tile.y > r1 || tile.x + tile.width <= c0 || tile.y + tile.height <= r0) continue;
      const next = [Math.min(r0, tile.y), Math.min(c0, tile.x), Math.max(r1, tile.y + tile.height - 1), Math.max(c1, tile.x + tile.width - 1)];
      if (next.some((v, i) => v !== [r0, c0, r1, c1][i])) { [r0, c0, r1, c1] = next; changed = true; }
    }
  }
  return { mi, r0, c0, r1, c1 };
}
renderSelection = function () {
  if (sel) sel = expandedRegion(sel.mi, sel.r0, sel.c0, sel.r1, sel.c1);
  legacyEditor.renderSelection();
};
captureRegion = function (mi, r0, c0, r1, c1) {
  const bounds = expandedRegion(mi, r0, c0, r1, c1);
  ({ r0, c0, r1, c1 } = bounds);
  const rows = [], colors = [];
  for (let r = r0; r <= r1; r++) {
    rows.push(maps[mi][r].slice(c0, c1 + 1));
    colors.push(Array.from({ length: c1 - c0 + 1 }, (_, x) => cellColors[`${mi},${r},${c0 + x}`] || ''));
  }
  const tiles = Object.values(richRecords(activeLayer())).filter(tile => tile.map === mi && tile.x >= c0 && tile.x <= c1 && tile.y >= r0 && tile.y <= r1)
    .map(tile => ({ ...deepClone(tile), x: tile.x - c0, y: tile.y - r0, map: 0 }));
  return { rows, colors, tiles, srcMi: mi, srcR0: r0, srcC0: c0 };
};
selectionCopy = function () {
  if (!requireActiveMap()) return;
  clipboard = sel ? captureRegion(sel.mi, sel.r0, sel.c0, sel.r1, sel.c1) : captureRegion(activeMap, 0, 0, TILE_H - 1, TILE_W - 1);
  navigator.clipboard?.writeText(clipText(clipboard)).catch(() => {});
  toast(`Copied ${clipboard.rows[0].length} × ${clipboard.rows.length} cells, including complete tiles`);
};
selectionCut = function () {
  if (!requireActiveMap()) return;
  selectionCopy(); pushUndo();
  const { srcMi: mi, srcR0: r, srcC0: c, rows } = clipboard;
  for (let dy = 0; dy < rows.length; dy++) for (let dx = 0; dx < rows[dy].length; dx++) setEditorCell(mi, r + dy, c + dx, ' ');
  clearSelection(); refreshMap(mi); scheduleAutosave(); toast('Cut complete tiles');
};
execPaste = function (pmode) {
  if (!clipboard || !requireActiveMap()) return false;
  let mi = activeMap, r = 0, c = 0;
  if (pmode === 'cursor') {
    if (!lastHover) return false;
    ({ mi, r, c } = lastHover);
  } else if (pmode === 'samepos') { r = clipboard.srcR0; c = clipboard.srcC0; }
  else if (pmode === 'custom') {
    const mc = Number(document.getElementById('paste-mc').value), mr = Number(document.getElementById('paste-mr').value);
    if (!Number.isInteger(mc) || !Number.isInteger(mr) || mc < 0 || mr < 0 || mc >= GRID_COLS || mr >= GRID_ROWS) return false;
    mi = mr * GRID_COLS + mc;
    r = Number(document.getElementById('paste-or').value); c = Number(document.getElementById('paste-oc').value);
  }
  const h = clipboard.rows.length, w = clipboard.rows[0].length;
  if (!placementFits(mi, r, c, w, h)) { toast('Paste rejected: complete selection must fit inside the map'); return false; }
  pushUndo();
  for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) setEditorCell(mi, r + dy, c + dx, clipboard.rows[dy][dx], clipboard.colors[dy][dx]);
  for (const tile of clipboard.tiles || []) insertRichTile(activeLayer(), { ...deepClone(tile), id: `tile-${uid()}`, map: mi, x: c + tile.x, y: r + tile.y });
  applyClipboardLabels(mi,r,c,clipboard);
  closeModal('modal-paste'); selectMap(mi); setMode('select');
  sel = { mi, r0: r, c0: c, r1: r + h - 1, c1: c + w - 1 };
  refreshMap(mi); renderSelection(); scheduleAutosave(); toast('Pasted complete tiles');
  return true;
};
clearActiveMap = function () {
  if (!requireActiveMap()) return;
  pushUndo(); clearMapPlacements(activeLayer(), activeMap);
  maps[activeMap] = Array.from({ length: TILE_H }, () => Array(TILE_W).fill(' '));
  for (const key of Object.keys(cellColors)) if (key.startsWith(`${activeMap},`)) delete cellColors[key];
  refreshMap(activeMap); scheduleAutosave();
};
clearAll = function () {
  pushUndo();
  const layer = activeLayer(); layer.richTiles = Object.create(null); richIndexes.delete(layer);
  layer.maps = Array.from({ length: GRID_COLS * GRID_ROWS }, () => Array.from({ length: TILE_H }, () => Array(TILE_W).fill(' ')));
  layer.cellColors = {}; syncLayerRefs();
  for (let mi = 0; mi < GRID_COLS * GRID_ROWS; mi++) refreshMap(mi);
  scheduleAutosave();
};
pasteActiveMap = async function () {
  if (!requireActiveMap()) return;
  let text;
  try { text = await navigator.clipboard.readText(); } catch (_) { toast('Clipboard read failed'); return; }
  const rows = text.replace(/\r\n/g, '\n').split('\n').map(line => TerrasciiTiles.graphemes(line));
  if (rows.length > TILE_H || rows.some(row => row.length > TILE_W || row.some(glyph => !isMapGlyph(glyph)))) {
    toast('Text does not fit or contains unsupported controls'); return;
  }
  pushUndo();
  rows.forEach((row, r) => row.forEach((glyph, c) => setEditorCell(activeMap, r, c, glyph)));
  refreshMap(activeMap); scheduleAutosave();
};
buildSelectedMapJSON = function () {
  const project = buildProjectJSON(), mi = activeMap;
  const layer = project.layers[activeLayerIdx];
  layer.placements = layer.placements.filter(tile => tile.map === mi).map(tile => ({ ...tile, map: 0 }));
  project.layers = [layer]; project.gridCols = 1; project.gridRows = 1; project.activeLayerIdx = 0;
  const used = new Set(layer.placements.map(tile => tile.symbolId));
  project.symbols = Object.fromEntries(Object.entries(project.symbols).filter(([id]) => used.has(id)));
  return project;
};

// HTML exports preserve footprints and backgrounds; text is an anchor-and-space
// projection, since terminals cannot represent arbitrary rectangular spans.
function placementHtml(mi, layer) {
  const fragments = [];
  for (let r = 0; r < TILE_H; r++) for (let c = 0; c < TILE_W; c++) {
    const value = layer ? getLayerCell(layer, mi, r, c) : getCompositeCell(mi, r, c);
    const foreground = escapeHtml(value.color || '#dddddd'), background = escapeHtml(value.background || '#090b10');
    let content = escapeHtml(value.ch);
    if (value.tile) {
      const t = value.tile;
      content = `<span style="position:absolute;display:flex;align-items:center;justify-content:center;left:${(t.x-c)*CELL_PX}px;top:${(t.y-r)*CELL_PX}px;width:${t.width*CELL_PX}px;height:${t.height*CELL_PX}px;font-size:${mapGlyphFontSize(t.glyph,t.width,t.height,mapFontSettings,value.fontFamily)}px;line-height:1">${escapeHtml(t.glyph)}</span>`;
    }
    fragments.push(`<span style="position:relative;overflow:hidden;display:flex;align-items:center;justify-content:center;width:${CELL_PX}px;height:${CELL_PX}px;font-family:${escapeHtml(resolveFontPreference(value.fontFamily))};font-size:${mapGlyphFontSize(value.ch,1,1,mapFontSettings,value.fontFamily)}px;color:${foreground};background:${background}">${content}</span>`);
  }
  return `<div class="ascii-map" style="display:grid;grid-template-columns:repeat(${TILE_W},${CELL_PX}px);grid-auto-rows:${CELL_PX}px;width:${TILE_W*CELL_PX}px;font-family:${escapeHtml(activeMapFontStack())};font-weight:600;font-size:${CELL_PX*0.68}px;line-height:1;white-space:pre;padding:0">${fragments.join('')}</div>`;
}
mapToHtmlComposite = function (mi) { return placementHtml(mi); };
mapToHtmlLayer = function (layer, mi) { return placementHtml(mi, layer); };

function stableSymbolKey(value) {
  if (value && typeof value === 'object') {
    if (Array.isArray(value)) return '[' + value.map(stableSymbolKey).join(',') + ']';
    return '{' + Object.keys(value).sort().map(key => JSON.stringify(key) + ':' + stableSymbolKey(value[key])).join(',') + '}';
  }
  return JSON.stringify(value);
}
function symbolContentId(signature) {
  let hash = 2166136261;
  for (let i = 0; i < signature.length; i++) hash = Math.imul(hash ^ signature.charCodeAt(i), 16777619);
  return 'symbol-' + (hash >>> 0).toString(16);
}
function decodeLegacyRow(row) {
  if (typeof row !== 'string') throw new Error('Invalid map row');
  const glyphs = Array.from(row);
  if (glyphs.some(glyph => !isMapGlyph(glyph))) throw new Error('Unsupported map character');
  if (glyphs.length > TILE_W) throw new Error('Map row exceeds its width');
  return Array.from({ length: TILE_W }, (_, c) => glyphs[c] || ' ');
}

function refreshTileStyleSummary() {
  document.querySelectorAll('[data-tile-style-summary]').forEach(el => {
    const size = brushFootprint();
    el.textContent = `Next tile: ${size.width} × ${size.height}${forceSingleCell ? ` (forced; configured ${tileWidth} × ${tileHeight})` : ''}${tileBackground ? ' · background' : ''}`;
  });
}

function decodeLegacyMap(saved) {
  if (!Array.isArray(saved) || saved.length > TILE_H) throw new Error('Invalid map rows');
  return Array.from({ length: TILE_H }, (_, r) => decodeLegacyRow(saved[r] ?? ''));
}
