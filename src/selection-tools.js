/* Shared desktop/touch selection gestures and exact metadata targeting. */
let selectionShape='rectangle',selectionOperation='replace',selectionGesture=null;
function selectedCellKeys(){return !sel?[]:sel.cells||TerrasciiSelection.rectangle({r:sel.r0,c:sel.c0},{r:sel.r1,c:sel.c1});}
function selectedSectorGroups(){return !sel?[]:sel.sectors||[{map:sel.mi,cells:selectedCellKeys()}];}
function selectedCellCount(){return selectedSectorGroups().reduce((n,g)=>n+g.cells.length,0);}
function selectionWorldArea(){return {cols:GRID_COLS,rows:GRID_ROWS,mapWidth:TILE_W,mapHeight:TILE_H};}
function updateSelectionControls(){for(const input of document.querySelectorAll('[data-selection-shape]'))input.value=selectionShape;for(const input of document.querySelectorAll('[data-selection-operation]'))input.value=selectionOperation;const groups=selectedSectorGroups();for(const el of document.querySelectorAll('[data-selection-count]'))el.textContent=selectedCellCount()+' cells selected'+(groups.length?' · sectors: '+groups.map(g=>g.map).join(', '):'');}
function setSelectionShape(value){selectionShape=value;updateSelectionControls();}
function setSelectionOperation(value){selectionOperation=value;updateSelectionControls();}
function activateSelectionMap(mi){activeMap=mi;document.querySelectorAll('.map-tile').forEach(tile=>tile.classList.toggle('active-map',Number(tile.dataset.mi)===mi));}
function beginCellSelection(e,mi,r,c){
 const area=selectionWorldArea(),base=TerrasciiSelection.worldCells(selectedSectorGroups(),area);
 const operation=e.altKey?'remove':e.ctrlKey||e.metaKey?'toggle':e.shiftKey?'add':selectionOperation;
 activateSelectionMap(mi);const [wr,wc]=TerrasciiSelection.worldKey(mi,r,c,area).split(',').map(Number);
 selectionGesture={start:{r:wr,c:wc},last:{r:wr,c:wc},base,stroke:[],operation,shape:selectionShape};isSelecting=true;selStart={mi,r,c};continueCellSelection(mi,r,c);
}
function continueCellSelection(mi,r,c){const g=selectionGesture;if(!g)return;const area=selectionWorldArea(),[wr,wc]=TerrasciiSelection.worldKey(mi,r,c,area).split(',').map(Number);
 const point={r:wr,c:wc};if(g.shape==='freehand')g.stroke=[...new Set([...g.stroke,...TerrasciiSelection.line(g.last,point)])];else g.stroke=g.shape==='line'?TerrasciiSelection.line(g.start,point):TerrasciiSelection.rectangle(g.start,point);
 g.last=point;activateSelectionMap(mi);sel=TerrasciiSelection.sectorSelection(TerrasciiSelection.combine(g.base,g.stroke,g.operation),area);renderSelection();
}
const exactSelectionOriginal={renderSelection,clearSelection,selectionCopy,selectionCut};
renderSelection=function(){if(!sel?.cells){exactSelectionOriginal.renderSelection();updateSelectionControls();return;}document.querySelectorAll('.cell.selected').forEach(el=>el.classList.remove('selected'));const groups=new Map(selectedSectorGroups().map(g=>[g.map,new Set(g.cells)]));for(const el of document.querySelectorAll('.cell'))if(groups.get(Number(el.dataset.mi))?.has(el.dataset.r+','+el.dataset.c))el.classList.add('selected');updateSelectionControls();};
clearSelection=function(){exactSelectionOriginal.clearSelection();selectionGesture=null;isSelecting=false;updateSelectionControls();};
function irregularSelection(){return !!sel?.sectors||sel?.cells&&sel.cells.length!==(sel.r1-sel.r0+1)*(sel.c1-sel.c0+1);}
// Existing visual clipboard operations preserve complete rich tiles and labels.
// Refuse irregular bounds rather than cutting/copying unselected cells.
selectionCopy=function(){if(sel?.sectors){toast('Multi-sector selections apply metadata. Copy requires a rectangle within one sector.');return;}if(irregularSelection()){toast('Irregular selections apply metadata. Use a rectangle to copy complete tiles.');return;}return exactSelectionOriginal.selectionCopy();};
selectionCut=function(){if(sel?.sectors){toast('Multi-sector selections apply metadata. Cut requires a rectangle within one sector.');return;}if(irregularSelection()){toast('Irregular selections apply metadata. Use a rectangle to cut complete tiles.');return;}return exactSelectionOriginal.selectionCut();};
updateSelectionControls();
