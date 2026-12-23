/* Route plans are validated in a detached layer, then committed as one undo action. */
const routeOriginal={buildProjectJSON,applyProjectJSON,initLayers,capturePreset,applyPreset,runWaterGen,validateTerrainPreset};
let routeSettings={width:1,height:1,background:'',fontFamily:''};
function validateRouteSettings(input={width:1,height:1,background:'',fontFamily:''}){if(!input||![input.width,input.height].every(n=>Number.isInteger(n)&&n>=1&&n<=8)||input.background!==''&&!/^#[0-9a-f]{6}$/i.test(input.background||''))throw Error('Invalid route piece settings');return {width:input.width,height:input.height,background:input.background,fontFamily:TerrasciiScene.font(input.fontFamily)};}
function showRouteSettings(){for(const key of ['width','height'])document.getElementById('route-piece-'+key).value=routeSettings[key];document.getElementById('route-piece-background').value=routeSettings.background||'#234567';document.getElementById('route-piece-fill').checked=!!routeSettings.background;}
function readRouteSettings(){return validateRouteSettings({width:Number(document.getElementById('route-piece-width').value),height:Number(document.getElementById('route-piece-height').value),background:document.getElementById('route-piece-fill').checked?document.getElementById('route-piece-background').value:'',fontFamily:routeSettings.fontFamily});}
buildProjectJSON=function(){return {...routeOriginal.buildProjectJSON(),routePieces:validateRouteSettings(routeSettings)};};
applyProjectJSON=function(input,preserveHistory=false){let settings;try{settings=validateRouteSettings(input?.routePieces);}catch(_){return false;}if(!routeOriginal.applyProjectJSON(input,preserveHistory))return false;routeSettings=settings;showRouteSettings();return true;};
initLayers=function(){routeOriginal.initLayers();routeSettings=validateRouteSettings();showRouteSettings();};
capturePreset=function(name){return {...routeOriginal.capturePreset(name),routePieces:readRouteSettings()};};
applyPreset=function(preset){let settings;try{settings=validateRouteSettings(preset?.routePieces);}catch(error){reportTerrainGeneration(error.message);return false;}const result=routeOriginal.applyPreset(preset);if(result===false)return false;routeSettings=settings;showRouteSettings();return result;};
function stageLakes(layer){
 const saved={pushUndo,refreshMap,refreshMapComposite,persistAutosave,scheduleAutosave,toast,riverPairs,worldSet};
 const previous=layers[activeLayerIdx];layers[activeLayerIdx]=layer;syncLayerRefs();
 try{pushUndo=refreshMap=refreshMapComposite=persistAutosave=scheduleAutosave=toast=()=>{};riverPairs=[];
  worldSet=function(wx,wy,glyph){if(!isMapGlyph(glyph))throw Error('Lake rings require one printable grapheme');const info=worldGet(wx,wy);if(!info||!genTiles.has(info.mi))return;if(typeof isSemanticProtected==='function'&&isSemanticProtected(info.mi,info.r,info.c))return;if(genFill==='skip'&&(richTileAt(layer,info.mi,info.r,info.c)||info.ch!==' '||cellColors[`${info.mi},${info.r},${info.c}`]))return;setEditorCell(info.mi,info.r,info.c,glyph);};
  routeOriginal.runWaterGen();
 }finally{({pushUndo,refreshMap,refreshMapComposite,persistAutosave,scheduleAutosave,toast,riverPairs,worldSet}=saved);layers[activeLayerIdx]=previous;syncLayerRefs();}
}
function runConnectedRoutes(water=false){try{
 const settings=readRouteSettings(),pairs=(water?riverPairs:roadPairs).filter(pair=>pair.src&&pair.dst),layer=activeLayer(),shadow=deepClone(layer);
 shadow.richTiles=deepClone(richRecords(layer));if(!pairs.length&&(!water||Number(document.getElementById('wtr-lakes').value)<=0))throw Error('Define a route or a lake');
 const worldW=GRID_COLS*TILE_W,worldH=GRID_ROWS*TILE_H;
 // Validate lattice and endpoints before even staging lakes.
 const footprint=generationFootprint(settings.width,settings.height);
 const args={width:worldW,height:worldH,mapWidth:TILE_W,mapHeight:TILE_H,pieceWidth:footprint.width,pieceHeight:footprint.height,pairs,seed:Number(document.getElementById(water?'wtr-seed':'roads-seed').value),meander:Number(document.getElementById(water?'wtr-meander':'roads-meander').value)};
 TerrasciiRoutes.plan(args);
 if(water)stageLakes(shadow);
 const blocked=Array.from({length:worldW*worldH},(_,i)=>{const x=i%worldW,y=Math.floor(i/worldW),mi=Math.floor(y/TILE_H)*GRID_COLS+Math.floor(x/TILE_W),r=y%TILE_H,c=x%TILE_W;return (typeof isSemanticProtected==='function'&&isSemanticProtected(mi,r,c))||genFill==='skip'&&!!(richTileAt(shadow,mi,r,c)||shadow.maps[mi][r][c]!==' '||shadow.cellColors[`${mi},${r},${c}`]);});
 const plan=TerrasciiRoutes.plan({...args,blocked}),styles={};for(const node of plan){const kind=node.kind;if(!['road','path','river','stream'].includes(kind))throw Error('Invalid route type');if(!styles[kind]){styles[kind]=readRouteStyle(kind);for(const glyph of Object.values(styles[kind].symbols))if(!isMapGlyph(glyph))throw Error('Each route symbol must be one printable grapheme');}}
 pushUndo();isPainting=false;routeSettings=settings;layers[activeLayerIdx]=shadow;syncLayerRefs();
 for(const node of plan){const mi=Math.floor(node.y/TILE_H)*GRID_COLS+Math.floor(node.x/TILE_W),x=node.x%TILE_W,y=node.y%TILE_H,style=styles[node.kind],glyph=routeSymbolFromDirs(style,new Set(node.connections));
  paintPlacement(mi,y,x,{char:glyph,color:style.color,fontFamily:settings.fontFamily},node.width,node.height,settings.background);const tile=richTileAt(shadow,mi,y,x);tile.semantic={...tile.semantic,route:{kind:node.kind,connections:node.connections}};
 }
 for(let mi=0;mi<GRID_COLS*GRID_ROWS;mi++)refreshMap(mi);scheduleAutosave();closeModal('modal-gen');reportTerrainGeneration(`${plan.length} connected route pieces placed${water?' · lakes staged in the same undo action':''}`);
 }catch(error){reportTerrainGeneration(error.message);return false;}return true;
}
runRoadsGen=function(){return runConnectedRoutes(false);};runWaterGen=function(){return runConnectedRoutes(true);};
for(const id of ['route-piece-width','route-piece-height','route-piece-background','route-piece-fill'])document.getElementById(id).addEventListener('change',()=>{try{routeSettings=readRouteSettings();scheduleAutosave();}catch(error){reportTerrainGeneration(error.message);}});

validateTerrainPreset=function(preset){routeOriginal.validateTerrainPreset(preset);validateRouteSettings(preset.routePieces);return preset;};
