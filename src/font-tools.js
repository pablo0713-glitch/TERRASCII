/* Font activation is asynchronous; maps retain explicit footprints throughout. */
let mapFontSettings = TerrasciiFonts.defaults(), draftFontSettings = null;
let fontReadyPromise = Promise.resolve(), fontActivation = 0, fontUploadVersion = 0;
const localFontFaces = new Map(), glyphMetrics = new Map();
const glyphCanvas = document.createElement('canvas').getContext('2d');
const fontToolOriginal = { buildProjectJSON, applyProjectJSON, initLayers, buildProjectHtmlExport, buildSelectedMapHtmlExport };
function copyFontSettings(settings) { return { ...settings, localFonts: settings.localFonts.map(font => ({ ...font })) }; }
function activeMapFontStack() {
  if (mapFontSettings.selected.startsWith('local-') && !localFontFaces.get(mapFontSettings.selected)?.loaded) return 'monospace';
  return TerrasciiFonts.stack(mapFontSettings);
}
async function loadLocalFont(record) {
  const existing = localFontFaces.get(record.id);
  if (existing?.data === record.data) return existing.promise;
  if (existing?.face) document.fonts.delete(existing.face);
  const face = new FontFace('Terrascii-' + record.id, TerrasciiFonts.bytes(record.data), { weight: '600', style: 'normal' });
  const state = { face, data: record.data, loaded: false };
  state.promise = face.load().then(() => { if (localFontFaces.get(record.id) === state) document.fonts.add(face); state.loaded = true; return face; });
  localFontFaces.set(record.id, state);
  try { return await state.promise; } catch (error) { if (localFontFaces.get(record.id) === state) localFontFaces.delete(record.id); throw new Error(`Cannot load font “${record.name}”`); }
}
function refreshFontRendering() {
  document.documentElement.style.setProperty('--map-font', activeMapFontStack());
  glyphMetrics.clear();
  if (layers.length) for (let mi = 0; mi < GRID_COLS * GRID_ROWS; mi++) refreshMap(mi);
  if (libraryFocus) renderLibraryPreview();
}
function activateProjectFonts() {
  const activation = ++fontActivation;
  discardUnusedFonts();
  refreshFontRendering();
  fontReadyPromise = Promise.allSettled(mapFontSettings.localFonts.map(loadLocalFont)).then(results => {
    if (activation !== fontActivation) return;
    refreshFontRendering();
    const failed = results.filter(result => result.status === 'rejected');
    document.querySelectorAll('[data-map-font-status]').forEach(el => {
      el.textContent = failed.length ? (mapFontSettings.selected.startsWith('local-') && !localFontFaces.get(mapFontSettings.selected)?.loaded ? 'Selected font could not load; using fallback.' : 'An unused local font could not load.') : `Map font: ${mapFontSettings.localFonts.find(font => font.id === mapFontSettings.selected)?.name || (mapFontSettings.selected === 'system' ? mapFontSettings.systemFamily : mapFontSettings.selected)}`;
    });
  });
  return fontReadyPromise;
}
function mapGlyphFontSize(glyph, width = 1, height = 1, settings = mapFontSettings, preference = '') {
  const base = Math.min(width, height) * CELL_PX * 0.68;
  if (!settings.fitGlyphs || !glyphCanvas) return base;
  const family = resolveFontPreference(preference,settings), key = `${family}|${glyph}|${width}|${height}|${CELL_PX}`;
  if (!glyphMetrics.has(key)) {
    glyphCanvas.font = `600 ${base}px ${family}`;
    const metrics = glyphCanvas.measureText(glyph);
    const measuredWidth = Math.max(metrics.width, metrics.width + 2 * (metrics.actualBoundingBoxLeft || 0), 2 * (metrics.actualBoundingBoxRight || 0) - metrics.width);
    const measuredHeight = (metrics.actualBoundingBoxAscent || 0) + (metrics.actualBoundingBoxDescent || 0);
    glyphMetrics.set(key, base * Math.min(1, width * CELL_PX / Math.max(1, measuredWidth), height * CELL_PX / Math.max(1, measuredHeight)));
  }
  return glyphMetrics.get(key);
}
buildProjectJSON = function () { return { ...fontToolOriginal.buildProjectJSON(), fontSettings: copyFontSettings(mapFontSettings) }; };
applyProjectJSON = function (input, preserveHistory = false) {
  let settings;
  try { settings = TerrasciiFonts.validate(input?.fontSettings); } catch (_) { return false; }
  if (!fontToolOriginal.applyProjectJSON(input, preserveHistory)) return false;
  mapFontSettings = settings; activateProjectFonts(); return true;
};
initLayers = function () { fontToolOriginal.initLayers(); mapFontSettings = TerrasciiFonts.defaults(); activateProjectFonts(); };
function populateFontChoices() {
  const select = document.getElementById('font-choice'); select.replaceChildren();
  for (const [value, label] of [['default','Default mono'],['monospace','System monospace'],['serif','System serif'],['sans-serif','System sans-serif'],['system','Named system font'], ...draftFontSettings.localFonts.map(font => [font.id,font.name])]) {
    const option = document.createElement('option'); option.value = value; option.textContent = label; select.appendChild(option);
  }
  select.value = draftFontSettings.selected;
}
function openFontTools() {
  fontUploadVersion++; draftFontSettings = copyFontSettings(mapFontSettings);
  populateFontChoices(); document.getElementById('font-system-family').value = draftFontSettings.systemFamily;
  document.getElementById('font-fit').checked = draftFontSettings.fitGlyphs;
  document.getElementById('font-symbol-preferences').checked = draftFontSettings.symbolFonts;
  document.getElementById('font-file').value = ''; document.getElementById('font-tool-report').textContent = '';
  document.getElementById('font-apply').disabled = false; renderFontPreview(); openModal('modal-font-tools');
}
function renderFontPreview() {
  if (!draftFontSettings) return;
  draftFontSettings.selected = document.getElementById('font-choice').value;
  draftFontSettings.systemFamily = document.getElementById('font-system-family').value;
  draftFontSettings.fitGlyphs = document.getElementById('font-fit').checked;
  draftFontSettings.symbolFonts = document.getElementById('font-symbol-preferences').checked;
  const preview = document.getElementById('font-sample'); preview.style.fontFamily = TerrasciiFonts.stack(draftFontSettings);
  const text = document.getElementById('font-sample-text').value;
  preview.replaceChildren();
  const glyphs = TerrasciiTiles.graphemes(text).slice(0, 32);
  for (const glyph of glyphs) {
    const cell = document.createElement('span'); cell.className = 'font-test-cell'; cell.textContent = glyph; cell.style.fontSize = `${mapGlyphFontSize(glyph,1,1,draftFontSettings)}px`; preview.appendChild(cell);
  }
  document.getElementById('font-remove').disabled = !draftFontSettings.selected.startsWith('local-');
}
async function readMapFont(event) {
  const file = event.target.files[0], version = ++fontUploadVersion;
  if (!file || !draftFontSettings) return;
  document.getElementById('font-apply').disabled = true;
  document.getElementById('font-tool-report').textContent = 'Checking font…';
  try {
    if (file.size > TerrasciiFonts.MAX_FONT_BYTES) throw new Error('Each font must be at most 2 MiB');
    const bytes = new Uint8Array(await file.arrayBuffer());
    const format = TerrasciiFonts.format(bytes);
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    const id = 'local-' + Array.from(digest.slice(0,12), byte => byte.toString(16).padStart(2,'0')).join('');
    let raw = ''; for (let start = 0; start < bytes.length; start += 8192) raw += String.fromCharCode(...bytes.subarray(start,start+8192));
    const record = { id, name: file.name.slice(0,120), data: btoa(raw), format };
    const existing = draftFontSettings.localFonts.find(font => font.id === id);
    const candidate = TerrasciiFonts.validate({ ...draftFontSettings, selected: id, localFonts: existing ? draftFontSettings.localFonts : [...draftFontSettings.localFonts,record] });
    const face = await loadLocalFont(record);
    if (version !== fontUploadVersion || !draftFontSettings) {
      if (!mapFontSettings.localFonts.some(font => font.id === record.id)) document.fonts.delete(face);
      return;
    }
    document.fonts.add(face);
    draftFontSettings = candidate; populateFontChoices(); renderFontPreview();
    document.getElementById('font-tool-report').textContent = 'Font loaded. Apply to embed it in this project.';
  } catch (error) { if (version === fontUploadVersion) document.getElementById('font-tool-report').textContent = error.message; }
  finally { if (version === fontUploadVersion) document.getElementById('font-apply').disabled = false; }
}
function removeDraftFont() {
  const id = draftFontSettings.selected;
  draftFontSettings.localFonts = draftFontSettings.localFonts.filter(font => font.id !== id);
  draftFontSettings.selected = 'default'; populateFontChoices(); renderFontPreview();
}
function discardUnusedFonts() {
  const retained = new Set(mapFontSettings.localFonts.map(font => font.id));
  for (const [id,state] of localFontFaces) if (!retained.has(id)) { document.fonts.delete(state.face); localFontFaces.delete(id); }
}
function cancelFontTools() { fontUploadVersion++; draftFontSettings = null; discardUnusedFonts(); closeModal('modal-font-tools'); }
function applyFontTools() {
  try {
    renderFontPreview(); const settings = TerrasciiFonts.validate(draftFontSettings);
    pushUndo(); mapFontSettings = settings; draftFontSettings = null; fontUploadVersion++;
    discardUnusedFonts(); activateProjectFonts(); closeModal('modal-font-tools');
    toast(persistAutosave(false) ? 'Map font saved' : 'Font applied; autosave failed. Save the project file.');
    return true;
  } catch (error) { document.getElementById('font-tool-report').textContent = error.message; return false; }
}
function fontExportStyles() {
  return mapFontSettings.localFonts.map(selected=>{
    const mime={woff:'font/woff',woff2:'font/woff2',truetype:'font/ttf',opentype:'font/otf'}[selected.format];
    return `<style>@font-face{font-family:"Terrascii-${selected.id}";src:url(data:${mime};base64,${selected.data}) format('${selected.format}');font-weight:600;font-style:normal}</style>`;
  }).join('');
}
function resolveFontPreference(preference='',settings=mapFontSettings){
  const fallback=settings===mapFontSettings?activeMapFontStack():TerrasciiFonts.stack(settings);
  if(!preference||settings.symbolFonts===false)return fallback;
  try{TerrasciiScene.font(preference);}catch(_){return fallback;}
  const local=settings.localFonts.find(font=>font.id===preference||font.name.toLowerCase()===preference.toLowerCase()||font.name.replace(/\.[^.]+$/,'').toLowerCase()===preference.toLowerCase());
  if(local)return JSON.stringify('Terrascii-'+local.id)+', '+fallback;
  if(preference.startsWith('local-'))return fallback;
  if(['monospace','serif','sans-serif','cursive','fantasy','system-ui'].includes(preference))return preference+', '+fallback;
  return JSON.stringify(preference)+', '+fallback;
}

buildProjectHtmlExport = function () { return fontToolOriginal.buildProjectHtmlExport().replace('</head>', fontExportStyles() + '</head>'); };
buildSelectedMapHtmlExport = function () { return fontToolOriginal.buildSelectedMapHtmlExport().replace('</head>', fontExportStyles() + '</head>'); };
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && document.getElementById('modal-font-tools').classList.contains('open')) {
    event.preventDefault(); event.stopImmediatePropagation(); cancelFontTools();
  }
}, true);

document.fonts.addEventListener('loadingdone', () => { if (layers.length) refreshFontRendering(); });
