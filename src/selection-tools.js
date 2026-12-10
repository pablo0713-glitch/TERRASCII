/* Shared desktop/touch selection gestures and exact metadata targeting. */
let selectionShape='rectangle',selectionOperation='replace',selectionGesture=null;
function selectedCellKeys(){return !sel?[]:sel.cells||TerrasciiSelection.rectangle({r:sel.r0,c:sel.c0},{r:sel.r1,c:sel.c1});}
function updateSelectionControls(){for(const input of document.querySelectorAll('[data-selection-shape]'))input.value=selectionShape;for(const input of document.querySelectorAll('[data-selection-operation]'))input.value=selectionOperation;for(const el of document.querySelectorAll('[data-selection-count]'))el.textContent=selectedCellKeys().length+' cells selected';}
function setSelectionShape(value){selectionShape=value;updateSelectionControls();}
function setSelectionOperation(value){selectionOperation=value;updateSelectionControls();}
function beginCellSelection(e,mi,r,c){
 const base=sel?.mi===mi?selectedCellKeys():[];
 const operation=e.altKey?'remove':e.ctrlKey||e.metaKey?'toggle':e.shiftKey?'add':selectionOperation;
 if(mi!==activeMap)selectMap(mi);
 selectionGesture={mi,start:{r,c},last:{r,c},base,stroke:[],operation,shape:selectionShape};isSelecting=true;selStart={r,c};continueCellSelection(mi,r,c);
}
function continueCellSelection(mi,r,c){const g=selectionGesture;if(!g||mi!==g.mi)return;
 const point={r,c};if(g.shape==='freehand')g.stroke=[...new Set([...g.stroke,...TerrasciiSelection.line(g.last,point)])];else g.stroke=g.shape==='line'?TerrasciiSelection.line(g.start,point):TerrasciiSelection.rectangle(g.start,point);
 g.last=point;sel=TerrasciiSelection.bounds(TerrasciiSelection.combine(g.base,g.stroke,g.operation),mi);renderSelection();
}
const exactSelectionOriginal={renderSelection,clearSelection,selectionCopy,selectionCut};
renderSelection=function(){if(!sel?.cells){exactSelectionOriginal.renderSelection();updateSelectionControls();return;}document.querySelectorAll('.cell.selected').forEach(el=>el.classList.remove('selected'));const cells=new Set(sel.cells);for(const el of document.querySelectorAll(`.cell[data-mi="${sel.mi}"]`))if(cells.has(el.dataset.r+','+el.dataset.c))el.classList.add('selected');updateSelectionControls();};
clearSelection=function(){exactSelectionOriginal.clearSelection();selectionGesture=null;isSelecting=false;updateSelectionControls();};
function irregularSelection(){return sel?.cells&&sel.cells.length!==(sel.r1-sel.r0+1)*(sel.c1-sel.c0+1);}
// Existing visual clipboard operations preserve complete rich tiles and labels.
// Refuse irregular bounds rather than cutting/copying unselected cells.
selectionCopy=function(){if(irregularSelection()){toast('Irregular selections apply metadata. Use a rectangle to copy complete tiles.');return;}return exactSelectionOriginal.selectionCopy();};
selectionCut=function(){if(irregularSelection()){toast('Irregular selections apply metadata. Use a rectangle to cut complete tiles.');return;}return exactSelectionOriginal.selectionCut();};
updateSelectionControls();
