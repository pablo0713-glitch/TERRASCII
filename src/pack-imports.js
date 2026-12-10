/* Imported libraries belong to the project, including its history and autosave. */
let customLibraryPacks = [], stagedPack = null, stagedPackSource = null;
let packImportReadVersion = 0;
const builtInLibraryPacks = [...symbolLibraryPacks];
const packImportOriginal = { buildProjectJSON, applyProjectJSON, initLayers };
function rebuildLibraryCatalog(preferredPack) {
  symbolLibraryPacks.splice(0, symbolLibraryPacks.length, ...builtInLibraryPacks, ...customLibraryPacks);
  librarySymbols.splice(0, librarySymbols.length, ...symbolLibraryPacks.flatMap(pack => pack.symbols.map(symbol => ({ ...symbol, packId: pack.id, packName: pack.name, ...(pack.fontFamily && !symbol.fontFamily ? { fontFamily: pack.fontFamily } : {}) }))));
  libraryById.clear(); librarySymbols.forEach(symbol => libraryById.set(symbol.id, symbol));
  for (const id of librarySelection) if (!libraryById.has(id)) librarySelection.delete(id);
  if (libraryFocus) libraryFocus = libraryById.get(libraryFocus.id) || null;
  const select = document.getElementById('library-pack'), previous = preferredPack || select.value;
  populateLibraryPacks(select);
  select.value = symbolLibraryPacks.some(pack => pack.id === previous) ? previous : 'all';
  if (document.getElementById('modal-symbol-ref').classList.contains('open')) renderSymbolLibrary(true);
  updatePackActions();
}
function validateProjectPacks(input = []) {
  if (!Array.isArray(input) || input.length > 32) throw new Error('A project can contain at most 32 imported packs');
  const packs = input.map(pack => TerrasciiPackIO.normalize(pack));
  if (new Set(packs.map(pack => pack.id)).size !== packs.length) throw new Error('Duplicate imported pack ID');
  if (packs.reduce((sum, pack) => sum + pack.symbols.length, 0) > 50000) throw new Error('A project can contain at most 50,000 imported symbols');
  return packs;
}
buildProjectJSON = function () {
  return { ...packImportOriginal.buildProjectJSON(), customLibraryPacks: customLibraryPacks.map(pack => TerrasciiPackIO.toJSON(pack)) };
};
applyProjectJSON = function (input, preserveHistory = false) {
  let packs;
  try { packs = validateProjectPacks(input?.customLibraryPacks); } catch (_) { return false; }
  if (!packImportOriginal.applyProjectJSON(input, preserveHistory)) return false;
  customLibraryPacks = packs; rebuildLibraryCatalog();
  return true;
};
initLayers = function () {
  packImportOriginal.initLayers(); customLibraryPacks = []; rebuildLibraryCatalog();
};
const packOriginalRender = renderSymbolLibrary;
renderSymbolLibrary = function (resetPage = false) { packOriginalRender(resetPage); updatePackActions(); };
function updatePackActions() {
  const selected = document.getElementById('library-pack').value;
  document.getElementById('library-export-pack').disabled = selected === 'all' || !selected;
  document.getElementById('library-remove-pack').disabled = !customLibraryPacks.some(pack => pack.id === selected);
}
function openPackImport() {
  packImportReadVersion++;
  stagedPack = null; stagedPackSource = null;
  document.getElementById('pack-import-file').value = '';
  document.getElementById('pack-import-name').value = '';
  document.getElementById('pack-import-width').value = 1;
  document.getElementById('pack-import-height').value = 1;
  document.getElementById('pack-import-width').disabled = false;
  document.getElementById('pack-import-height').disabled = false;
  document.getElementById('pack-import-report').textContent = 'Choose a UTF-8 text file or a TERRASCII JSON pack.';
  document.getElementById('pack-import-preview').replaceChildren();
  document.getElementById('pack-import-confirm').disabled = true;
  openModal('modal-pack-import');
}
async function readPackImport(event) {
  const readVersion = ++packImportReadVersion;
  const file = event.target.files[0];
  if (!file) return;
  stagedPack = null; stagedPackSource = null;
  document.getElementById('pack-import-confirm').disabled = true;
  try {
    if (file.size > TerrasciiPackIO.MAX_BYTES) throw new Error('Pack files must be at most 5 MiB');
    const source = TerrasciiPackIO.decodeUTF8(new Uint8Array(await file.arrayBuffer()));
    if (readVersion !== packImportReadVersion) return;
    const json = /\.json$/i.test(file.name);
    stagedPackSource = { source, json, name: file.name.replace(/\.[^.]+$/, '') || 'Imported text' };
    document.getElementById('pack-import-name').value = json ? TerrasciiPackIO.parseJSON(source).pack.name : stagedPackSource.name;
    document.getElementById('pack-import-width').disabled = json;
    document.getElementById('pack-import-height').disabled = json;
    previewPackImport();
  } catch (error) {
    if (readVersion !== packImportReadVersion) return;
    document.getElementById('pack-import-report').textContent = error.message;
    document.getElementById('pack-import-preview').replaceChildren();
  }
}
function previewPackImport() {
  stagedPack = null;
  const confirm = document.getElementById('pack-import-confirm'); confirm.disabled = true;
  const preview = document.getElementById('pack-import-preview'); preview.replaceChildren();
  if (!stagedPackSource) return;
  try {
    const parsed = stagedPackSource.json ? TerrasciiPackIO.parseJSON(stagedPackSource.source) : TerrasciiPackIO.parseText(stagedPackSource.source, {
      name: stagedPackSource.name, width: Number(document.getElementById('pack-import-width').value), height: Number(document.getElementById('pack-import-height').value),
    });
    const name = document.getElementById('pack-import-name').value;
    if (!name.trim() || name.length > 120) throw new Error('Use a pack name from 1 to 120 characters');
    parsed.pack.name = name;
    if (customLibraryPacks.some(pack => pack.id === parsed.pack.id)) throw new Error('This pack ID already exists. Remove that imported pack first, or change the JSON pack ID.');
    validateProjectPacks([...customLibraryPacks, parsed.pack].map(pack => TerrasciiPackIO.toJSON(pack)));
    stagedPack = parsed.pack;
    const report = parsed.report;
    document.getElementById('pack-import-report').textContent = `${report.accepted} accepted · ${report.duplicates} duplicates removed · ${report.separators} separators skipped · ${report.invalid} unusable characters skipped`;
    for (const symbol of stagedPack.symbols.slice(0, 24)) {
      const entry = document.createElement('span'); entry.className = 'import-symbol-preview';
      entry.textContent = `${symbol.glyph} · ${symbol.width} × ${symbol.height}`; preview.appendChild(entry);
    }
    confirm.disabled = false;
  } catch (error) { document.getElementById('pack-import-report').textContent = error.message; }
}
function confirmPackImport() {
  // Revalidate after edits or project changes before recording history/mutating state.
  previewPackImport();
  if (!stagedPack) return false;
  const pack = stagedPack;
  pushUndo(); customLibraryPacks.push(pack);
  clearLibrarySelection(); rebuildLibraryCatalog(pack.id);
  document.getElementById('library-search').value = ''; renderSymbolLibrary(true);
  closeModal('modal-pack-import'); stagedPack = null; stagedPackSource = null;
  const saved = persistAutosave(false);
  toast(saved ? `Imported ${pack.symbols.length} symbols` : 'Imported pack; autosave failed. Save the project to retain it.');
  return true;
}
function exportLibraryPack() {
  const pack = symbolLibraryPacks.find(pack => pack.id === document.getElementById('library-pack').value);
  if (!pack) return;
  dlFile(`${pack.localId || pack.id}.symbols.json`, JSON.stringify(TerrasciiPackIO.toJSON(pack), null, 2), 'application/json;charset=utf-8');
}
function removeLibraryPack() {
  const id = document.getElementById('library-pack').value;
  if (!customLibraryPacks.some(pack => pack.id === id)) return;
  pushUndo(); customLibraryPacks = customLibraryPacks.filter(pack => pack.id !== id);
  rebuildLibraryCatalog(); scheduleAutosave();
  toast('Pack removed from library; palette entries and placed tiles kept. Undo to restore.');
}
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && document.getElementById('modal-pack-import').classList.contains('open')) {
    event.preventDefault(); event.stopImmediatePropagation(); closeModal('modal-pack-import');
  }
}, true);


function readManualUnicode() {
  const glyph = TerrasciiPackIO.parseUnicode(document.getElementById('manual-unicode-input').value, document.getElementById('manual-unicode-mode').value);
  const supplied = document.getElementById('manual-unicode-name').value.trim();
  const known = librarySymbols.find(symbol => symbol.glyph === glyph);
  const name = supplied || known?.name || 'Unicode ' + symbolCodepoints({glyph});
  const symbol = {id:'u-'+Array.from(glyph,c=>c.codePointAt(0).toString(16)).join('-'),glyph,name,
    width:Number(document.getElementById('manual-unicode-width').value),height:Number(document.getElementById('manual-unicode-height').value)};
  TerrasciiPackIO.normalize({format:'terrascii-symbol-pack',version:1,id:'manual-unicode',name:'Manual Unicode',symbols:[symbol]});
  return symbol;
}
function previewManualUnicode() {
  const host=document.getElementById('manual-unicode-preview'),report=document.getElementById('manual-unicode-report'),save=document.getElementById('manual-unicode-save');
  host.replaceChildren();save.disabled=true;
  try {
    const symbol=readManualUnicode();host.textContent=/^\s+$/u.test(symbol.glyph)?'␠':symbol.glyph;
    host.style.fontFamily=activeMapFontStack();host.style.color=document.getElementById('library-foreground').value;
    report.textContent=`${symbol.name} · ${symbolCodepoints(symbol)} · ${symbol.width} × ${symbol.height}${/^\s+$/u.test(symbol.glyph)?' · spacing character (blank by design)':''}`;
    save.disabled=false;
  } catch(error) {report.textContent=error.message;}
}
function saveManualUnicode() {
  try {
    const symbol=readManualUnicode(),id='custom-manual-unicode';
    const existing=customLibraryPacks.find(pack=>pack.id===id);
    const data=existing?TerrasciiPackIO.toJSON(existing):{format:'terrascii-symbol-pack',version:1,id:'manual-unicode',name:'Manual Unicode',description:'Characters entered directly by typing, pasting, or Unicode code points.',symbols:[]};
    const duplicate=data.symbols.find(entry=>entry.glyph===symbol.glyph);
    if(!duplicate)data.symbols.push(symbol);
    const prepared=TerrasciiPackIO.normalize(data);
    const next=customLibraryPacks.filter(pack=>pack.id!==id).concat(prepared);
    validateProjectPacks(next.map(pack=>TerrasciiPackIO.toJSON(pack)));
    if(!duplicate){pushUndo();customLibraryPacks=next;rebuildLibraryCatalog(id);scheduleAutosave();}
    else {document.getElementById('library-pack').value=id;}
    const chosen=(duplicate?existing:prepared).symbols.find(entry=>entry.glyph===symbol.glyph);
    librarySelection.clear();librarySelection.add(chosen.id);libraryFocus=libraryById.get(chosen.id);
    document.getElementById('library-search').value='';renderSymbolLibrary(true);
    document.getElementById('manual-unicode-report').textContent=(duplicate?'Already saved; selected existing entry.':'Saved and selected in Manual Unicode.')+' Use the library action below to add it.';
    return true;
  }catch(error){document.getElementById('manual-unicode-report').textContent=error.message;return false;}
}
