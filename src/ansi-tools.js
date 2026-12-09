/* ANSI color art is staged before import; incompatible exports require an explicit fallback. */
let ansiImportSource = null, ansiImportArt = null, ansiExportResult = null, ansiReadVersion = 0;
function openAnsiTools() {
  if (!requireActiveMap()) return;
  ansiReadVersion++; ansiImportSource = null; ansiImportArt = null;
  document.getElementById('ansi-file').value = '';
  document.getElementById('ansi-offset-x').value = 0; document.getElementById('ansi-offset-y').value = 0;
  document.getElementById('ansi-import-report').textContent = 'Choose ANSI color art to preview before importing.';
  document.getElementById('ansi-import-preview').replaceChildren(); document.getElementById('ansi-import-confirm').disabled = true;
  prepareAnsiExport(); openModal('modal-ansi-tools');
}
function ansiDefaults() { return { foreground: document.getElementById('ansi-default-fg').value, background: document.getElementById('ansi-default-bg').value }; }
function displayAnsiPreview(hostId, art) {
  const host = document.getElementById(hostId); host.replaceChildren();
  for (const row of art.rows) {
    const element = document.createElement('div'); element.className = 'ansi-preview-row';
    element.style.gridTemplateColumns = `repeat(${art.width},${CELL_PX}px)`; element.style.height = `${CELL_PX}px`;
    for (const cell of row) {
      const span = document.createElement('span'); span.textContent = cell.glyph;
      span.style.gridColumn = `${cell.x+1} / span ${cell.width}`;
      span.style.color = cell.foreground; span.style.backgroundColor = cell.background;
      span.style.fontSize = `${mapGlyphFontSize(cell.glyph,cell.width,1)}px`; element.appendChild(span);
    }
    host.appendChild(element);
  }
}
async function readAnsiFile(event) {
  const file = event.target.files[0], version = ++ansiReadVersion;
  ansiImportSource = null; ansiImportArt = null; document.getElementById('ansi-import-confirm').disabled = true;
  if (!file) return;
  try {
    if (file.size > TerrasciiAnsi.MAX_BYTES) throw new Error('ANSI files must be at most 2 MiB');
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (version !== ansiReadVersion) return;
    ansiImportSource = bytes; previewAnsiImport();
  } catch (error) { if (version === ansiReadVersion) document.getElementById('ansi-import-report').textContent = error.message; }
}
function previewAnsiImport() {
  ansiImportArt = null; document.getElementById('ansi-import-confirm').disabled = true;
  document.getElementById('ansi-import-preview').replaceChildren();
  if (!ansiImportSource) return;
  try {
    const source = TerrasciiAnsi.decode(ansiImportSource,document.getElementById('ansi-encoding').value);
    const art = TerrasciiAnsi.parse(source,ansiDefaults());
    const x = Number(document.getElementById('ansi-offset-x').value), y = Number(document.getElementById('ansi-offset-y').value);
    if (!placementFits(activeMap,y,x,art.width,art.height)) throw new Error(`${art.width} × ${art.height} artwork does not fit at this offset inside ${TILE_W} × ${TILE_H}. No cells will be clipped.`);
    displayAnsiPreview('ansi-import-preview',art);
    ansiImportArt = art;
    document.getElementById('ansi-import-report').textContent = `${art.width} × ${art.height} · target: ${activeLayer().name}${art.boldUsed ? ' · bold interpreted as bright basic colors' : ''}`;
    document.getElementById('ansi-import-confirm').disabled = false;
  } catch (error) { document.getElementById('ansi-import-report').textContent = error.message; }
}
function confirmAnsiImport() {
  previewAnsiImport(); if (!ansiImportArt) return false;
  const art = ansiImportArt, layer = activeLayer(), mi = activeMap;
  const x = Number(document.getElementById('ansi-offset-x').value), y = Number(document.getElementById('ansi-offset-y').value);
  pushUndo();
  for (let r=0;r<art.height;r++) for (let c=0;c<art.width;c++) setEditorCell(mi,y+r,x+c,' ');
  art.rows.forEach((row,r) => row.forEach(cell => insertRichTile(layer,{
    id: 'ansi-' + uid(), map: mi, x: x+cell.x, y: y+r, width: cell.width, height: 1, glyph: cell.glyph,
    style: { foreground: cell.foreground, background: cell.background }, semantic: {},
    symbol: { name: 'ANSI ' + cell.glyph, width: cell.width, height: 1, paletteLinked: false, semantic: {} },
  })));
  refreshMap(mi); buildLayerPanel(); scheduleAutosave(); closeModal('modal-ansi-tools');
  toast(`Imported ANSI color art${layer.visible ? '' : ' into a hidden layer'}`); return true;
}
function ansiColor(value, fallback, cache) {
  const input = value || fallback;
  if (cache.has(input)) return cache.get(input);
  if (!CSS.supports('color',input)) throw new Error('A cell has an invalid color');
  const probe = document.createElement('span'); probe.style.color = input; probe.style.display = 'none'; document.body.appendChild(probe);
  const resolved = getComputedStyle(probe).color; probe.remove();
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 1;
  const ctx = canvas.getContext('2d'); ctx.fillStyle = resolved; ctx.fillRect(0,0,1,1);
  const data = ctx.getImageData(0,0,1,1).data;
  if (data[3] !== 255) throw new Error('ANSI requires opaque cell colors');
  const result = '#' + Array.from(data.slice(0,3),n=>n.toString(16).padStart(2,'0')).join(''); cache.set(input,result); return result;
}
function prepareAnsiExport() {
  ansiExportResult = null; document.getElementById('ansi-download').disabled = true;
  document.getElementById('ansi-export-preview').replaceChildren();
  if (activeMap < 0) return;
  try {
    const composite = document.getElementById('ansi-scope').value === 'composite';
    const encoding = document.getElementById('ansi-encoding').value;
    const defaults = ansiDefaults(), replace = document.getElementById('ansi-replace').checked;
    const grid = Array.from({length:TILE_H},(_,r)=>Array.from({length:TILE_W},(_,c)=>composite ? getCompositeCell(activeMap,r,c) : getLayerCell(activeLayer(),activeMap,r,c)));
    const rows = [], issues = new Map(), colors = new Map(); let incompatible = 0;
    for (let r=0;r<TILE_H;r++) {
      const row = [];
      for (let c=0;c<TILE_W;) {
        const value = grid[r][c], tile = value.tile;
        let glyph = tile?.glyph ?? value.ch, width = TerrasciiAnsi.terminalWidth(glyph), reason = '';
        if (!width || !TerrasciiAnsi.canEncode(glyph,encoding)) reason = 'Glyph width or encoding';
        else if (tile) {
          if (tile.x !== c || tile.y !== r || tile.height !== 1 || tile.width !== width || c+width>TILE_W ||
              Array.from({length:width},(_,dx)=>grid[r][c+dx]?.tile).some(owner=>owner!==tile)) reason = 'Footprint or partial layer overlap';
        } else if (width !== 1) reason = 'Glyph needs a wider footprint';
        if (reason) { incompatible++; issues.set(reason,(issues.get(reason)||0)+1); glyph = '?'; width = 1; }
        row.push({ x:c, glyph, width, foreground:ansiColor(value.color,defaults.foreground,colors), background:ansiColor(value.background,defaults.background,colors) });
        c += width;
      }
      rows.push(row);
    }
    const issueText = Array.from(issues,([reason,count])=>`${reason}: ${count}`).join(' · ');
    if (incompatible && !replace) throw new Error(`${incompatible} incompatible cells. ${issueText}. Enable replacement to export a projection, or use JSON/HTML.`);
    const result = TerrasciiAnsi.encode(rows,{mode:document.getElementById('ansi-color-mode').value,encoding});
    ansiExportResult = result;
    displayAnsiPreview('ansi-export-preview',TerrasciiAnsi.parse(result.output,defaults));
    document.getElementById('ansi-export-report').textContent = `${TILE_W} × ${TILE_H} · ${result.bytes.length} bytes · ${result.approximated} colors approximated${incompatible ? ` · ${incompatible} cells replaced with ?` : ''}`;
    document.getElementById('ansi-download').disabled = false;
  } catch (error) { document.getElementById('ansi-export-report').textContent = error.message; }
}
function refreshAnsiTools() { previewAnsiImport(); prepareAnsiExport(); }
function downloadAnsiExport() {
  prepareAnsiExport(); if (!ansiExportResult) return;
  const blob = new Blob([ansiExportResult.bytes],{type:'application/octet-stream'}), url = URL.createObjectURL(blob);
  const anchor = document.createElement('a'); anchor.href = url; anchor.download = projectSlug() + '_map_' + activeMap + '.ans'; anchor.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
document.addEventListener('keydown',event=>{
  if (event.key === 'Escape' && document.getElementById('modal-ansi-tools').classList.contains('open')) {
    event.preventDefault(); event.stopImmediatePropagation(); ansiReadVersion++; closeModal('modal-ansi-tools');
  }
},true);
