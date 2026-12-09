/* Symbol library viewer and per-palette-symbol brush defaults. */
const symbolLibraryPacks = [
  { id: 'curated', name: 'TERRASCII map examples', description: 'Existing terrain, vegetation, water, structures, and markers.',
    symbols: Array.from(CURATED_SYMBOL_LABELS, ([glyph, labels]) => ({
      id: 'curated-' + Array.from(glyph, ch => ch.codePointAt(0).toString(16)).join('-'),
      glyph, name: labels.join(' / '), width: 1, height: 1,
    })) },
  ...TerrasciiSymbolPacks,
];
const librarySymbols = symbolLibraryPacks.flatMap(pack => pack.symbols.map(symbol => ({ ...symbol, packId: pack.id, packName: pack.name })));
const libraryById = new Map(librarySymbols.map(symbol => [symbol.id, symbol]));
const librarySelection = new Set();
let libraryPage = 0, libraryFocus = null;
const LIBRARY_PAGE_SIZE = 96;
let selectedPaletteSymbol = null, paletteStyleTarget = null;
const libraryOriginal = { openTileStyle, applyTileStyle, pickBrushSymbol, refreshActiveBtns };

function normalizePaletteDefaults(symbol) {
  const span = value => Number.isInteger(value) && value >= 1 && value <= 64 ? value : 1;
  return {
    id: typeof symbol?.id === 'string' && symbol.id ? symbol.id : 'palette-' + uid(),
    ...(typeof symbol?.libraryId === 'string' ? { libraryId: symbol.libraryId } : {}),
    width: span(symbol?.width), height: span(symbol?.height),
    background: /^#[0-9a-f]{6}$/i.test(symbol?.background || '') ? symbol.background : '',
  };
}
function selectPaletteSymbol(symbol, category) {
  Object.assign(symbol, normalizePaletteDefaults(symbol));
  selectedPaletteSymbol = symbol;
  currentChar = symbol.char; currentColor = symbol.color || category.color || '';
  tileWidth = symbol.width; tileHeight = symbol.height; tileBackground = symbol.background;
  refreshTileStyleSummary(); refreshActiveBtns();
}
pickBrushSymbol = function () {
  const picked = libraryOriginal.pickBrushSymbol();
  if (!brushMixEnabled && selectedPaletteSymbol?.char === picked.char && categories.some(cat => cat.symbols.includes(selectedPaletteSymbol))) {
    picked.symbol = selectedPaletteSymbol;
  }
  return picked;
};
openTileStyle = function () {
  paletteStyleTarget = null;
  libraryOriginal.openTileStyle();
  document.getElementById('tile-style-title').textContent = 'Next tile size & colors';
  document.getElementById('tile-style-apply').textContent = 'Use tile';
};
function openSymbolDefaults(symbol, category) {
  openTileStyle(); paletteStyleTarget = { symbol, category };
  const defaults = normalizePaletteDefaults(symbol);
  document.getElementById('tile-style-title').textContent = 'Saved symbol defaults';
  document.getElementById('tile-style-apply').textContent = 'Save symbol defaults';
  document.getElementById('tile-glyph').value = symbol.char;
  document.getElementById('tile-width').value = defaults.width;
  document.getElementById('tile-height').value = defaults.height;
  document.getElementById('tile-foreground').value = symbol.color || category.color || '#ffffff';
  document.getElementById('tile-background-enabled').checked = !!defaults.background;
  document.getElementById('tile-background').value = defaults.background || '#23452d';
}
applyTileStyle = function () {
  const target = paletteStyleTarget;
  if (!libraryOriginal.applyTileStyle()) return false;
  if (target) {
    pushUndo();
    Object.assign(target.symbol, normalizePaletteDefaults(target.symbol), {
      char: currentChar, color: currentColor, width: tileWidth, height: tileHeight, background: tileBackground,
    });
    selectPaletteSymbol(target.symbol, target.category);
    renderPalEd(); buildPalette(); scheduleAutosave();
    toast('Symbol defaults saved');
  }
  paletteStyleTarget = null;
  return true;
};

function symbolCodepoints(symbol) {
  return Array.from(symbol.glyph, ch => 'U+' + ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')).join(' ');
}
function filteredLibrarySymbols() {
  const pack = document.getElementById('library-pack').value;
  const words = document.getElementById('library-search').value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return librarySymbols.filter(symbol => {
    if (pack !== 'all' && symbol.packId !== pack) return false;
    const bytes = symbol.byte === undefined ? '' : `byte ${symbol.byte} 0x${symbol.byte.toString(16)}`;
    const search = `${symbol.glyph} ${symbol.name} ${(symbol.tags || []).join(" ")} ${symbol.category || ""} ${symbol.packName} ${symbolCodepoints(symbol)} ${bytes}`.toLowerCase();
    return words.every(word => search.includes(word));
  });
}
openSymbolReference = function () {
  const select = document.getElementById('library-pack');
  if (!select.options.length) {
    for (const [value, label] of [['all', 'All packs'], ...symbolLibraryPacks.map(pack => [pack.id, pack.name])]) {
      const option = document.createElement('option'); option.value = value; option.textContent = label; select.appendChild(option);
    }
  }
  renderSymbolLibrary(); openModal('modal-symbol-ref');
};
// Compatibility hooks for existing callers; the old reference is now a library view.
setSymbolReferenceTab = function (tab) {
  openSymbolReference();
  document.getElementById('library-pack').value = tab === 'list' ? 'ascii' : 'curated';
  renderSymbolLibrary(true);
};
renderSymbolReference = function () { renderSymbolLibrary(); };
function renderSymbolLibrary(resetPage = false) {
  if (resetPage) libraryPage = 0;
  const filtered = filteredLibrarySymbols();
  libraryPage = Math.max(0, Math.min(libraryPage, Math.ceil(filtered.length / LIBRARY_PAGE_SIZE) - 1));
  const start = libraryPage * LIBRARY_PAGE_SIZE;
  const grid = document.getElementById('library-grid'); grid.replaceChildren();
  for (const symbol of filtered.slice(start, start + LIBRARY_PAGE_SIZE)) {
    const button = document.createElement('button'); button.className = 'library-choice'; button.type = 'button';
    button.dataset.libraryId = symbol.id;
    button.setAttribute('aria-pressed', String(librarySelection.has(symbol.id)));
    button.setAttribute('aria-label', `${symbol.name}, ${symbolCodepoints(symbol)}, ${symbol.width} by ${symbol.height}`);
    const glyph = document.createElement('span'); glyph.className = 'library-choice-glyph'; glyph.style.fontFamily = resolveFontPreference(symbol.fontFamily);
    glyph.textContent = /^\s+$/u.test(symbol.glyph) || symbol.glyph === '\u2800' ? '␠' : symbol.glyph;
    const label = document.createElement('span'); label.textContent = symbol.name;
    button.append(glyph, label);
    button.title = `${symbol.packName} · ${symbolCodepoints(symbol)}${symbol.byte === undefined ? '' : ' · byte ' + symbol.byte}`;
    button.onclick = () => {
      if (librarySelection.has(symbol.id)) librarySelection.delete(symbol.id); else librarySelection.add(symbol.id);
      libraryFocus = symbol; button.setAttribute('aria-pressed', String(librarySelection.has(symbol.id)));
      updateLibrarySelection(); renderLibraryPreview();
    };
    grid.appendChild(button);
  }
  document.getElementById('library-count').textContent = `${filtered.length} entries${filtered.length ? ` · showing ${start + 1}–${Math.min(start + LIBRARY_PAGE_SIZE, filtered.length)}` : ' · no matches'}`;
  document.getElementById('library-page').textContent = `${libraryPage + 1} / ${Math.max(1, Math.ceil(filtered.length / LIBRARY_PAGE_SIZE))}`;
  document.getElementById('library-prev').disabled = libraryPage === 0;
  document.getElementById('library-next').disabled = start + LIBRARY_PAGE_SIZE >= filtered.length;
  const pack = symbolLibraryPacks.find(pack => pack.id === document.getElementById('library-pack').value);
  document.getElementById('library-description').textContent = pack?.description || 'Browse display symbols across packs. The same glyph may appear in multiple packs.';
  updateLibrarySelection(); renderLibraryPreview();
}
function changeLibraryPage(delta) { libraryPage += delta; renderSymbolLibrary(); }
function updateLibrarySelection() {
  document.getElementById('library-selection-count').textContent = `${librarySelection.size} selected · ${activeLayer()?.name || 'active layer'}`;
  document.getElementById('library-add').disabled = !librarySelection.size;
  document.getElementById('library-paint').disabled = !librarySelection.size;
}
function clearLibrarySelection() { librarySelection.clear(); libraryFocus = null; renderSymbolLibrary(); }
function renderLibraryPreview() {
  const preview = document.getElementById('library-preview');
  preview.replaceChildren();
  const symbol = libraryFocus;
  preview.style.display = symbol ? 'flex' : 'none';
  if (!symbol) { document.getElementById('library-detail-text').textContent = 'Select symbols to preview and add them.'; return; }
  const previewScale = Math.min(1, 188 / (symbol.width * CELL_PX), 144 / (symbol.height * CELL_PX));
  preview.style.width = `${symbol.width * CELL_PX * previewScale}px`; preview.style.height = `${symbol.height * CELL_PX * previewScale}px`;
  preview.style.color = symbol.foreground || document.getElementById('library-foreground').value;
  preview.style.backgroundColor = (symbol.background ?? (document.getElementById('library-background-enabled').checked ? document.getElementById('library-background').value : '')) || '#090b10';
  preview.style.fontSize = `${mapGlyphFontSize(symbol.glyph, symbol.width, symbol.height,mapFontSettings,symbol.fontFamily) * previewScale}px`;
  preview.style.fontFamily = resolveFontPreference(symbol.fontFamily);
  preview.textContent = symbol.glyph;
  document.getElementById('library-detail-text').textContent = `${symbol.name} · ${symbolCodepoints(symbol)} · ${symbol.width} × ${symbol.height}${previewScale < 1 ? ' · preview scaled to fit' : ''}${symbol.byte === undefined ? '' : ' · CP437 byte ' + symbol.byte}`;
}
function addLibrarySelection(paint = false) {
  if (!librarySelection.size) return;
  const selected = Array.from(librarySelection, id => libraryById.get(id));
  const foreground = document.getElementById('library-foreground').value;
  const background = document.getElementById('library-background-enabled').checked ? document.getElementById('library-background').value : '';
  let added = 0, existing = 0, chosen, historySaved = false;
  for (const symbol of selected) {
    let category = categories.find(cat => cat.symbols.some(entry => entry.libraryId === symbol.id));
    let entry = category?.symbols.find(entry => entry.libraryId === symbol.id);
    if (entry) existing++;
    else {
      if (!historySaved) { pushUndo(); historySaved = true; }
      const categoryName = 'Library · ' + symbol.packName + (symbol.category ? ' · ' + symbol.category : '');
      category = categories.find(cat => cat.name === categoryName);
      if (!category) { category = { id: uid(), name: categoryName, color: foreground, symbols: [] }; categories.push(category); }
      entry = { id: 'palette-' + uid(), libraryId: symbol.id, char: symbol.glyph, name: symbol.name,
        color: symbol.foreground || foreground, background: symbol.background ?? background, width: symbol.width, height: symbol.height,
        ...(symbol.tags ? { tags: [...symbol.tags] } : {}),
        ...(symbol.semantic ? { semantic: deepClone(symbol.semantic) } : {}),
        ...(symbol.semantic?.biomeData ? { biomeData: deepClone(symbol.semantic.biomeData) } : {}),
        ...(symbol.fontFamily ? { fontFamily: symbol.fontFamily } : {}) };
      category.symbols.push(entry); added++;
    }
    if (!chosen || symbol.id === libraryFocus?.id) chosen = { entry, category };
  }
  buildPalette(); scheduleAutosave();
  if (paint && chosen) {
    brushMixEnabled = false; brushMix = [];
    selectPaletteSymbol(chosen.entry, chosen.category); setMode('paint');
    if (_currentUIMode === 'mobile') setInteractionMode('paint');
    closeModal('modal-symbol-ref');
  }
  toast(`${added} added${existing ? ` · ${existing} already in palette (defaults kept)` : ''}`);
}

refreshActiveBtns = function () {
  libraryOriginal.refreshActiveBtns();
  if (!brushMixEnabled && selectedPaletteSymbol?.char === currentChar && categories.some(cat => cat.symbols.includes(selectedPaletteSymbol))) {
    document.querySelectorAll('.sym-btn, .sheet-sym-btn').forEach(button => {
      button.classList.toggle('active', button.dataset.paletteId === selectedPaletteSymbol.id);
    });
  }
};

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !document.getElementById('modal-pack-import').classList.contains('open') && !document.getElementById('modal-font-tools').classList.contains('open') && document.getElementById('modal-symbol-ref').classList.contains('open')) {
    event.preventDefault(); event.stopImmediatePropagation(); closeModal('modal-symbol-ref');
  }
}, true);
