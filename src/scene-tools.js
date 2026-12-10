/* Text annotations and direct placement transforms. Labels overlay the symbol grid. */
const sceneOriginal={buildProjectJSON,applyProjectJSON,initLayers,initMaps,refreshMapComposite,buildGrid,buildPalette,renderPalEd,clearActiveMap,clearAll,captureRegion,selectionCut,execPaste,buildSelectedMapJSON,mapToHtmlLayer,mapToHtmlComposite,buildProjectTextExport,buildSelectedMapTextExport,expandedRegion,openTileStyle,openSymbolDefaults,applyTileStyle,selectPaletteSymbol,pickBrushSymbol,refreshFontRendering,prepareAnsiExport,layerTileHasData};
let editedLabelId=null,editingTile=null,brushFontOverride=null;
let textLabelsVisible=true;
try{textLabelsVisible=localStorage.getItem('terrascii-text-labels-visible')!=='false';}catch(_){}
function syncTextLabelVisibility(){
 document.body.classList.toggle('hide-text-labels',!textLabelsVisible);
 for(const button of document.querySelectorAll('[data-toggle-text-labels]')){
  button.textContent=textLabelsVisible?'Hide text labels':'Show text labels';
  button.setAttribute('aria-pressed',String(!textLabelsVisible));
 }
}
function toggleTextLabels(){
 textLabelsVisible=!textLabelsVisible;syncTextLabelVisibility();
 try{localStorage.setItem('terrascii-text-labels-visible',String(textLabelsVisible));}catch(_){}
}

function sceneBounds(){return {width:TILE_W,height:TILE_H,maps:GRID_COLS*GRID_ROWS};}
function labelList(layer=activeLayer()){return layer.labels||(layer.labels=[]);}
function fontPreferenceControls(prefix,value=''){
 const select=document.getElementById(prefix+'-font');select.replaceChildren();
 const options=[['','Map font'],['monospace','System monospace'],['serif','System serif'],['sans-serif','System sans-serif'],...mapFontSettings.localFonts.map(font=>[font.id,font.name]),['__named__','Named system font…']];
 for(const [id,name]of options){const option=document.createElement('option');option.value=id;option.textContent=name;select.appendChild(option);}
 const known=options.some(([id])=>id===value);select.value=known?value:'__named__';document.getElementById(prefix+'-font-name').value=known?'':value;updateFontPreferenceField(prefix);
}
function updateFontPreferenceField(prefix){document.getElementById(prefix+'-font-name').hidden=document.getElementById(prefix+'-font').value!=='__named__';}
function readFontPreference(prefix){const value=document.getElementById(prefix+'-font').value;if(value!=='__named__')return TerrasciiScene.font(value);const name=document.getElementById(prefix+'-font-name').value.trim();if(!name)throw new Error('Enter a system font family');return TerrasciiScene.font(name);}
selectPaletteSymbol=function(symbol,category){brushFontOverride=null;sceneOriginal.selectPaletteSymbol(symbol,category);};
pickBrushSymbol=function(){const picked=sceneOriginal.pickBrushSymbol();if(brushFontOverride!==null)picked.fontFamily=brushFontOverride;return picked;};
openTileStyle=function(){sceneOriginal.openTileStyle();fontPreferenceControls('tile-pref',brushFontOverride??selectedPaletteSymbol?.fontFamily??'');};
openSymbolDefaults=function(symbol,category){sceneOriginal.openSymbolDefaults(symbol,category);fontPreferenceControls('tile-pref',symbol.fontFamily||'');};
applyTileStyle=function(){let preference;try{preference=readFontPreference('tile-pref');}catch(error){document.getElementById('tile-style-error').textContent=error.message;return false;}
 const target=paletteStyleTarget;if(!sceneOriginal.applyTileStyle())return false;
 if(target){target.symbol.fontFamily=preference;selectPaletteSymbol(target.symbol,target.category);renderPalEd();buildPalette();scheduleAutosave();}else brushFontOverride=preference;
 return true;
};
buildPalette=function(){for(const layer of layers)paletteIndexes.delete(layer);sceneOriginal.buildPalette();};
renderPalEd=function(){if(activeLayer())paletteIndexes.delete(activeLayer());sceneOriginal.renderPalEd();};
refreshFontRendering=function(){sceneOriginal.refreshFontRendering();const entries=new Map(categories.flatMap(cat=>cat.symbols).map(entry=>[entry.id,entry]));
 document.querySelectorAll('.sym-btn,.sheet-sym-btn').forEach(button=>{const entry=entries.get(button.dataset.paletteId);if(!entry)return;button.style.fontFamily=resolveFontPreference(entry.fontFamily);const glyph=button.querySelector('span:first-child');if(button.classList.contains('sheet-sym-btn')&&glyph)glyph.style.fontFamily=resolveFontPreference(entry.fontFamily);});
 document.querySelectorAll('.library-choice').forEach(button=>{const symbol=libraryById.get(button.dataset.libraryId);if(symbol)button.querySelector('.library-choice-glyph').style.fontFamily=resolveFontPreference(symbol.fontFamily);});
};
buildProjectJSON=function(){const project=sceneOriginal.buildProjectJSON();project.layers.forEach((layer,i)=>layer.labels=deepClone(labelList(layers[i])));return project;};
applyProjectJSON=function(input,preserveHistory=false){let lists;try{const area={width:input?.tileW||18,height:input?.tileH||18,maps:(input?.gridCols||3)*(input?.gridRows||3)};lists=(input?.layers||[]).map(layer=>TerrasciiScene.labels(layer.labels,area));}catch(_){return false;}
 if(!sceneOriginal.applyProjectJSON(input,preserveHistory))return false;layers.forEach((layer,i)=>layer.labels=lists[i]||[]);for(let mi=0;mi<GRID_COLS*GRID_ROWS;mi++)renderMapLabels(mi);return true;
};
initLayers=function(){sceneOriginal.initLayers();layers.forEach(layer=>layer.labels=[]);brushFontOverride=null;};
initMaps=function(){sceneOriginal.initMaps();layers.forEach(layer=>layer.labels=[]);};
function labelElement(label){
 const node=document.createElement('div');node.className='map-text-label';node.dataset.labelId=label.id;node.textContent=label.text;node.dir=label.direction;if(label.language)node.lang=label.language;
 Object.assign(node.style,{left:label.x*CELL_PX+'px',top:label.y*CELL_PX+'px',width:label.width*CELL_PX+'px',height:label.height*CELL_PX+'px',fontSize:label.fontSize+'px',fontFamily:resolveFontPreference(label.fontFamily),color:label.foreground,backgroundColor:label.background||'transparent'});return node;
}
function fitTextLabel(node,label){if(!label.fit)return;let size=label.fontSize;for(let i=0;i<12&&size>6&&(node.scrollWidth>node.clientWidth+1||node.scrollHeight>node.clientHeight+1);i++){size=Math.max(6,size*Math.min(.9,node.clientHeight/Math.max(1,node.scrollHeight),node.clientWidth/Math.max(1,node.scrollWidth)));node.style.fontSize=size+'px';}}
function renderMapLabels(mi){const tile=document.querySelector(`.map-tile[data-mi="${mi}"]`);if(!tile)return;tile.querySelectorAll('.map-label-host').forEach(node=>node.remove());const host=document.createElement('div');host.className='map-label-host';const fitting=[];
 for(const layer of compositingLayers())if(layer?.visible)for(const label of labelList(layer))if(label.map===mi){const node=labelElement(label);host.appendChild(node);fitting.push([node,label]);}
 tile.appendChild(host);for(const [node,label]of fitting)fitTextLabel(node,label);
}
refreshMapComposite=function(mi){sceneOriginal.refreshMapComposite(mi);renderMapLabels(mi);};refreshMap=refreshMapComposite;
buildGrid=function(){sceneOriginal.buildGrid();for(let mi=0;mi<GRID_COLS*GRID_ROWS;mi++)renderMapLabels(mi);};
clearActiveMap=function(){const mi=activeMap;sceneOriginal.clearActiveMap();if(mi>=0){activeLayer().labels=labelList().filter(label=>label.map!==mi);renderMapLabels(mi);}};
clearAll=function(){sceneOriginal.clearAll();activeLayer().labels=[];for(let mi=0;mi<GRID_COLS*GRID_ROWS;mi++)renderMapLabels(mi);};
expandedRegion=function(mi,r0,c0,r1,c1){let region=sceneOriginal.expandedRegion(mi,r0,c0,r1,c1),changed=true;while(changed){changed=false;for(const label of labelList()){if(label.map!==mi||label.x>region.c1||label.y>region.r1||label.x+label.width<=region.c0||label.y+label.height<=region.r0)continue;const next=sceneOriginal.expandedRegion(mi,Math.min(region.r0,label.y),Math.min(region.c0,label.x),Math.max(region.r1,label.y+label.height-1),Math.max(region.c1,label.x+label.width-1));if(JSON.stringify(next)!==JSON.stringify(region)){region=next;changed=true;}}}return region;};
captureRegion=function(...args){const cb=sceneOriginal.captureRegion(...args),area={map:cb.srcMi,x:cb.srcC0,y:cb.srcR0,width:cb.rows[0].length,height:cb.rows.length};cb.labels=labelList().filter(label=>TerrasciiScene.overlaps(label,area)).map(label=>({...deepClone(label),map:0,x:label.x-area.x,y:label.y-area.y}));return cb;};
selectionCut=function(){if(activeMap<0)return;sceneOriginal.selectionCut();const cb=clipboard,area={map:cb.srcMi,x:cb.srcC0,y:cb.srcR0,width:cb.rows[0].length,height:cb.rows.length};activeLayer().labels=labelList().filter(label=>!TerrasciiScene.overlaps(label,area));renderMapLabels(cb.srcMi);};
function applyClipboardLabels(mi,r,c,cb){const area={map:mi,x:c,y:r,width:cb.rows[0].length,height:cb.rows.length};activeLayer().labels=labelList().filter(label=>!TerrasciiScene.overlaps(label,area));for(const label of cb.labels||[])activeLayer().labels.push({...deepClone(label),id:'label-'+uid(),map:mi,x:c+label.x,y:r+label.y});}
execPaste=function(mode){if(clipboard?.labels?.length+labelList().length>1000){toast('Too many text labels');return false;}return sceneOriginal.execPaste(mode);};
buildSelectedMapJSON=function(){const project=sceneOriginal.buildSelectedMapJSON();project.layers[0].labels=labelList().filter(label=>label.map===activeMap).map(label=>({...deepClone(label),map:0}));return project;};
function labelsHtml(mi,layer){return (layer?[layer]:compositingLayers().filter(item=>item?.visible)).flatMap(item=>labelList(item).filter(label=>label.map===mi).map(label=>{
 const node=labelElement(label);Object.assign(node.style,{position:'absolute',overflow:'hidden',whiteSpace:'pre-wrap',overflowWrap:'anywhere',unicodeBidi:'plaintext',fontWeight:'600',lineHeight:'1.2',boxSizing:'border-box'});
 if(label.fit){node.style.visibility='hidden';document.body.appendChild(node);fitTextLabel(node,label);node.remove();node.style.removeProperty('visibility');}return node.outerHTML;
})).join('');}
function addLabelHtml(html,mi,layer){return html.replace('display:grid;','position:relative;display:grid;').slice(0,-6)+labelsHtml(mi,layer)+'</div>';}
mapToHtmlLayer=function(layer,mi){return addLabelHtml(sceneOriginal.mapToHtmlLayer(layer,mi),mi,layer);};
mapToHtmlComposite=function(mi){return addLabelHtml(sceneOriginal.mapToHtmlComposite(mi),mi);};
layerTileHasData=function(layer,mi){return sceneOriginal.layerTileHasData(layer,mi)||labelList(layer).some(label=>label.map===mi);};
function labelTextSummary(mi,onlyLayer){const records=(onlyLayer?[onlyLayer]:layers).flatMap(layer=>labelList(layer).filter(label=>mi===undefined||label.map===mi).map(label=>`${layer.name} / map ${label.map} (${label.x},${label.y}): ${label.text}`));return records.length?'\n\nTEXT LABELS\n'+records.join('\n'):'';}
buildProjectTextExport=function(){return sceneOriginal.buildProjectTextExport()+labelTextSummary();};
buildSelectedMapTextExport=function(mi){return sceneOriginal.buildSelectedMapTextExport(mi)+labelTextSummary(mi,activeLayer());};
prepareAnsiExport=function(){const relevant=document.getElementById('ansi-scope').value==='composite'?layers.filter(layer=>layer.visible):[activeLayer()];const count=relevant.reduce((n,layer)=>n+labelList(layer).filter(label=>label.map===activeMap).length,0);
 if(count&&!document.getElementById('ansi-omit-labels').checked){ansiExportResult=null;document.getElementById('ansi-download').disabled=true;document.getElementById('ansi-export-preview').replaceChildren();document.getElementById('ansi-export-report').textContent='Text labels need JSON/HTML. Enable omission to export symbols only.';return;}
 sceneOriginal.prepareAnsiExport();if(count&&ansiExportResult)document.getElementById('ansi-export-report').textContent+=` · ${count} text labels omitted`;
};

function scenePosition(){return {map:activeMap,x:sel?.mi===activeMap?sel.c0:0,y:sel?.mi===activeMap?sel.r0:0};}
function openTextLabels(id=null){if(!requireActiveMap())return;editedLabelId=id;const list=document.getElementById('text-label-list');list.replaceChildren();for(const label of labelList()){const option=document.createElement('option');option.value=label.id;option.textContent=`Map ${label.map} (${label.x},${label.y}) · ${label.text.slice(0,50)}`;list.appendChild(option);}
 const position=scenePosition(),existing=labelList().find(label=>label.id===id);
 const label=existing||{id:'',...position,width:Math.min(8,TILE_W-position.x),height:Math.min(2,TILE_H-position.y),text:'',foreground:'#ffffff',background:'',fontFamily:'',fontSize:18,direction:'auto',language:'',fit:true};
 list.value=existing?.id||'';for(const key of ['map','x','y','width','height','text','foreground','fontSize','direction','language'])document.getElementById('label-'+key).value=label[key];
 document.getElementById('label-background-enabled').checked=!!label.background;document.getElementById('label-background').value=label.background||'#23452d';document.getElementById('label-fit').checked=label.fit;
 fontPreferenceControls('label',label.fontFamily||'');document.getElementById('label-delete').disabled=!existing;document.getElementById('label-error').textContent='';openModal('modal-text-labels');previewTextLabel();
}
function readLabelForm(){const previous=labelList().find(label=>label.id===editedLabelId);const item={...previous,id:previous?.id||'label-'+uid(),text:document.getElementById('label-text').value,foreground:document.getElementById('label-foreground').value,background:document.getElementById('label-background-enabled').checked?document.getElementById('label-background').value:'',fontFamily:readFontPreference('label'),fontSize:Number(document.getElementById('label-fontSize').value),direction:document.getElementById('label-direction').value,language:document.getElementById('label-language').value,fit:document.getElementById('label-fit').checked};for(const key of ['map','x','y','width','height']){const value=document.getElementById('label-'+key).value;item[key]=value.trim()?Number(value):NaN;}return TerrasciiScene.label(item,sceneBounds());}
function previewTextLabel(){const preview=document.getElementById('label-preview');preview.replaceChildren();try{const label=readLabelForm(),node=labelElement({...label,x:0,y:0});preview.style.width=label.width*CELL_PX+'px';preview.style.height=label.height*CELL_PX+'px';preview.appendChild(node);fitTextLabel(node,label);document.getElementById('label-error').textContent='';}catch(error){document.getElementById('label-error').textContent=error.message;}}
function applyTextLabel(){try{const label=readLabelForm();if(!editedLabelId&&labelList().length>=1000)throw new Error('Label limit reached');pushUndo();const index=labelList().findIndex(item=>item.id===editedLabelId);if(index<0)labelList().push(label);else labelList()[index]=label;for(let mi=0;mi<GRID_COLS*GRID_ROWS;mi++)renderMapLabels(mi);scheduleAutosave();closeModal('modal-text-labels');return true;}catch(error){document.getElementById('label-error').textContent=error.message;return false;}}
function deleteTextLabel(){if(!labelList().some(label=>label.id===editedLabelId))return;pushUndo();activeLayer().labels=labelList().filter(label=>label.id!==editedLabelId);for(let mi=0;mi<GRID_COLS*GRID_ROWS;mi++)renderMapLabels(mi);scheduleAutosave();openTextLabels();}
function inspectableTiles(){const result=Object.values(richRecords(activeLayer()));for(let mi=0;mi<GRID_COLS*GRID_ROWS;mi++)for(let r=0;r<TILE_H;r++)for(let c=0;c<TILE_W;c++){const glyph=maps[mi]?.[r]?.[c];if(!richTileAt(activeLayer(),mi,r,c)&&(glyph!==' '||cellColors[`${mi},${r},${c}`])){const entry=paletteEntry(activeLayer(),glyph);result.push({id:`raw-${mi}-${r}-${c}`,raw:true,map:mi,x:c,y:r,width:1,height:1,glyph,style:{foreground:cellColors[`${mi},${r},${c}`]||'',background:''},semantic:{},symbol:{name:entry?.name||glyph,paletteLinked:!!entry,...(entry?.id?{paletteId:entry.id}:{}),semantic:entry?.semantic||{}}});}}return result;}
function openPlacementInspector(id=null){if(!requireActiveMap())return;const choices=inspectableTiles().filter(tile=>tile.map===activeMap);if(!choices.length){toast('Select a map containing a placed symbol');return;}const point=scenePosition();editingTile=choices.find(tile=>tile.id===id)||choices.find(tile=>point.x>=tile.x&&point.y>=tile.y&&point.x<tile.x+tile.width&&point.y<tile.y+tile.height)||choices[0];const select=document.getElementById('placement-choice');select.replaceChildren();for(const tile of choices){const option=document.createElement('option');option.value=tile.id;option.textContent=`${tile.glyph} · ${tile.symbol?.name||'Symbol'} (${tile.x},${tile.y}) ${tile.width} × ${tile.height}`;select.appendChild(option);}select.value=editingTile.id;
 for(const key of ['map','x','y','width','height','glyph'])document.getElementById('placement-'+key).value=editingTile[key];document.getElementById('placement-foreground').value=editingTile.style.foreground||'';document.getElementById('placement-background-enabled').checked=!!editingTile.style.background;document.getElementById('placement-background').value=editingTile.style.background||'#23452d';document.getElementById('placement-replace').checked=false;fontPreferenceControls('placement',editingTile.style.fontFamily??editingTile.symbol?.fontFamily??'');document.getElementById('placement-error').textContent='';openModal('modal-placement-inspector');}
function applyPlacementTransform(){try{
 const original=editingTile;if(!original||!inspectableTiles().some(tile=>tile.id===original.id))throw new Error('Select an existing tile');const patch={};for(const key of ['map','x','y','width','height']){const value=document.getElementById('placement-'+key).value;patch[key]=value.trim()?Number(value):NaN;}
 patch.glyph=document.getElementById('placement-glyph').value;if(!isMapGlyph(patch.glyph))throw new Error('Use one visible symbol');const foreground=document.getElementById('placement-foreground').value,background=document.getElementById('placement-background-enabled').checked?document.getElementById('placement-background').value:'';for(const value of [foreground,background])if(value&&!CSS.supports('color',value))throw new Error('Invalid color');
 patch.style={...original.style,foreground,background,fontFamily:readFontPreference('placement')};const result=TerrasciiScene.transform(original,patch,sceneBounds(),inspectableTiles(),document.getElementById('placement-replace').checked);const updated=result.tile;delete updated.raw;if(original.raw)updated.id='tile-'+uid();
 pushUndo();if(original.raw)setEditorCell(original.map,original.y,original.x,' ');else removeRichTile(activeLayer(),original);for(let y=updated.y;y<updated.y+updated.height;y++)for(let x=updated.x;x<updated.x+updated.width;x++)setEditorCell(updated.map,y,x,' ');insertRichTile(activeLayer(),updated);selectMap(updated.map);for(let mi=0;mi<GRID_COLS*GRID_ROWS;mi++)refreshMap(mi);scheduleAutosave();closeModal('modal-placement-inspector');return true;
 }catch(error){document.getElementById('placement-error').textContent=error.message;return false;}}
document.addEventListener('keydown',event=>{if(event.key!=='Escape')return;for(const id of ['modal-text-labels','modal-placement-inspector'])if(document.getElementById(id).classList.contains('open')){event.preventDefault();event.stopImmediatePropagation();closeModal(id);return;}},true);

syncTextLabelVisibility();
