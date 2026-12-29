/* Identity-aware terrain settings and an adapter from pure plans to rich placements. */
const terrainOriginal={runGeneration,buildProjectJSON,applyProjectJSON,initLayers,buildGenSymList,buildWeightedList,buildPerlinList,applyPreset,capturePreset,openGenModal,setGenTab};
let terrainListPage=0,lastTerrainTab='weighted';
const TERRAIN_PAGE_SIZE=100;
function genSymbolKey(symbol) {
  const id=symbol.id||'legacy-'+symbolContentId(stableSymbolKey({glyph:symbol.char,name:symbol.name,width:symbol.width||1,height:symbol.height||1,index:categories.flatMap(cat=>cat.symbols).indexOf(symbol)}));
  return `gen:${activeLayer().id}:${id}`;
}
function terrainWeight(symbol){return genWeightState[genSymbolKey(symbol)]?.weight??genWeightState[symbol.char]?.weight??0;}
function terrainBand(symbol){return genPerlinState[genSymbolKey(symbol)]??genPerlinState[symbol.char]??{lo:0,hi:0,disabled:false};}
function setTerrainSeed(value){genSeed=Number.isFinite(Number(value))?Math.trunc(Number(value))|0:42;for(const id of ['gen-seed','gen-seed-weighted'])document.getElementById(id).value=genSeed;}
function ensureTerrainStates(){
  const entries=getActiveSyms(),n=entries.length;
  entries.forEach(({sym},index)=>{
    const key=genSymbolKey(sym);
    if(!Object.hasOwn(genWeightState,key))genWeightState[key]={weight:genWeightState[sym.char]?.weight??(n?100/n:0)};
    if(!Object.hasOwn(genPerlinState,key))genPerlinState[key]=deepClone(genPerlinState[sym.char]??{lo:index/n*100,hi:(index+1)/n*100,disabled:false});
  });
  return entries;
}
buildGenSymList=function(){ensureTerrainStates();terrainOriginal.buildGenSymList();};
function terrainPageHeader(list,count){
  const pages=Math.max(1,Math.ceil(count/TERRAIN_PAGE_SIZE));terrainListPage=clamp(terrainListPage,0,pages-1);
  const controls=document.createElement('div');controls.className='terrain-list-pages';
  const previous=document.createElement('button');previous.className='sbtn';previous.textContent='Previous';previous.disabled=terrainListPage===0;
  previous.onclick=()=>{terrainListPage--;buildGenSymList();};
  const next=document.createElement('button');next.className='sbtn';next.textContent='Next';next.disabled=terrainListPage===pages-1;next.onclick=()=>{terrainListPage++;buildGenSymList();};
  const label=document.createElement('span');label.textContent=`${count} symbols · ${terrainListPage+1} / ${pages}`;
  controls.append(previous,label,next);list.appendChild(controls);
}
buildWeightedList=function(list,entries){terrainPageHeader(list,entries.length);terrainOriginal.buildWeightedList(list,entries.slice(terrainListPage*TERRAIN_PAGE_SIZE,(terrainListPage+1)*TERRAIN_PAGE_SIZE));};
buildPerlinList=function(list,entries){terrainPageHeader(list,entries.length);terrainOriginal.buildPerlinList(list,entries.slice(terrainListPage*TERRAIN_PAGE_SIZE,(terrainListPage+1)*TERRAIN_PAGE_SIZE));};
updateWeightBars=function(){
  const entries=getActiveSyms(),total=entries.reduce((sum,{sym})=>sum+terrainWeight(sym),0);
  const label=document.getElementById('gen-weight-total');if(label)label.textContent=Number(total.toFixed(3))+' total weight';
  document.querySelectorAll('.gen-weight-fill').forEach(fill=>{const weight=genWeightState[fill.dataset.symbolKey]?.weight||0;fill.style.width=(total?weight/total*100:0)+'%';});
};
// The generator populates empty controls on open. Keep those display defaults
// out of project snapshots, autosaves and proof signatures until settings change.
let terrainDialogDefaults=null;
function projectTerrainSettings(){
  const current=currentTerrainSettings();
  if(terrainDialogDefaults && JSON.stringify(current)===terrainDialogDefaults.display)
    return terrainDialogDefaults.saved;
  return current;
}
function finishTerrainDialog(){
  if(!terrainDialogDefaults)return;
  const settings=projectTerrainSettings();
  if(settings===terrainDialogDefaults.saved)restoreTerrainSettings(settings);
  terrainDialogDefaults=null;
}
openGenModal=function(){
  const saved=projectTerrainSettings();
  if(!genTiles.size&&activeMap<0)genTiles=new Set([0]);
  const valid=new Set(genEligibleCats().map(cat=>cat.id));if(![...genCats].some(id=>valid.has(id)))genCats=new Set(valid);
  terrainListPage=0;terrainOriginal.openGenModal();setTerrainSeed(genSeed);
  terrainDialogDefaults={saved,display:JSON.stringify(currentTerrainSettings())};
};
setGenTab=function(tab){if(['weighted','perlin'].includes(tab))lastTerrainTab=tab;terrainOriginal.setGenTab(tab);setTerrainSeed(genSeed);};
function terrainDefaults(){return {version:1,mode:'weighted',weights:{},bands:{},seed:42,scale:5,octaves:3,coherence:0,fill:'overwrite',tiles:[],categories:[]};}
function validateTerrainSettings(input=terrainDefaults()){
  if(!input||!['weighted','perlin'].includes(input.mode??'weighted')||input.version!==1||!['skip','overwrite'].includes(input.fill)||!Number.isInteger(input.seed)||input.seed<-2147483648||input.seed>2147483647)throw new Error('Invalid terrain settings');
  if(!Number.isFinite(input.scale)||input.scale<1||input.scale>100||!Number.isInteger(input.octaves)||input.octaves<1||input.octaves>10||!Number.isInteger(input.coherence)||input.coherence<0||input.coherence>10)throw new Error('Invalid noise settings');
  if(!input.weights||typeof input.weights!=='object'||Array.isArray(input.weights)||!input.bands||typeof input.bands!=='object'||Array.isArray(input.bands))throw new Error('Invalid symbol settings');
  for(const [key,value]of Object.entries(input.weights))if(key.length>512||!Number.isFinite(value)||value<0||value>100)throw new Error('Invalid weight');
  for(const [key,band]of Object.entries(input.bands))if(key.length>512||!band||![band.lo,band.hi].every(n=>Number.isFinite(n)&&n>=0&&n<=100)||band.lo>band.hi||typeof band.disabled!=='boolean')throw new Error('Invalid Perlin band');
  if(!Array.isArray(input.tiles)||input.tiles.some(n=>!Number.isInteger(n)||n<0||n>=100)||!Array.isArray(input.categories)||input.categories.some(id=>typeof id!=='string'))throw new Error('Invalid generation selection');
  return {...deepClone(input),mode:input.mode||'weighted'};
}
function currentTerrainSettings(){return {version:1,mode:lastTerrainTab,weights:Object.fromEntries(Object.entries(genWeightState).map(([key,state])=>[key,state.weight])),bands:Object.fromEntries(Object.entries(genPerlinState).map(([key,band])=>[key,{...band,disabled:!!band.disabled}])),seed:genSeed|0,scale:genScale,octaves:genOctaves,coherence:genCoherence,fill:genFill,tiles:[...genTiles],categories:[...genCats]};}
function restoreTerrainSettings(settings){
  genWeightState=Object.fromEntries(Object.entries(settings.weights).map(([key,weight])=>[key,{weight}]));genPerlinState=deepClone(settings.bands);
  genTab=settings.mode||'weighted';genMode=genTab;lastTerrainTab=genTab;
  genSeed=settings.seed;genScale=settings.scale;genOctaves=settings.octaves;genCoherence=settings.coherence;genFill=settings.fill;
  genTiles=new Set(settings.tiles.filter(i=>i<GRID_COLS*GRID_ROWS));genCats=new Set(settings.categories);terrainListPage=0;
}
buildProjectJSON=function(){return {...terrainOriginal.buildProjectJSON(),terrainGeneration:validateTerrainSettings(projectTerrainSettings())};};
applyProjectJSON=function(input,preserveHistory=false){
  let settings;try{settings=validateTerrainSettings(input?.terrainGeneration);}catch(_){return false;}
  if(!terrainOriginal.applyProjectJSON(input,preserveHistory))return false;
  terrainDialogDefaults=null;restoreTerrainSettings(settings);return true;
};
initLayers=function(){terrainOriginal.initLayers();terrainDialogDefaults=null;restoreTerrainSettings(terrainDefaults());};
capturePreset=function(name){
  ensureTerrainStates();const preset=terrainOriginal.capturePreset(name);
  const selected=getActiveSyms();
  preset.weighted.weights=Object.fromEntries(selected.map(({sym})=>[genSymbolKey(sym),terrainWeight(sym)]));
  preset.perlin.bands=Object.fromEntries(selected.map(({sym})=>[genSymbolKey(sym),deepClone(terrainBand(sym))]));
  preset.terrainSymbols=selected.map(({sym,cat})=>({key:genSymbolKey(sym),symbolId:sym.id,libraryId:sym.libraryId||'',glyph:sym.char,name:sym.name,category:cat.name,width:sym.width||1,height:sym.height||1,weight:terrainWeight(sym),band:deepClone(terrainBand(sym))}));
  return preset;
};
applyPreset=function(preset){
  if(!preset)return;
  try{validateTerrainPreset(preset);}catch(error){reportTerrainGeneration('Preset rejected: '+error.message);return false;}
  const base=Array.isArray(preset.terrainSymbols)?{...preset,weighted:{...preset.weighted,weights:{}},perlin:{...preset.perlin,bands:{}}}:preset;
  terrainOriginal.applyPreset(base);
  const all=genEligibleCats().flatMap(cat=>cat.symbols.map(sym=>({sym,cat})));
  let mapped=0,unmatched=0;
  if(Array.isArray(preset?.terrainSymbols)){
    const matchedCategories=new Set();
    for(const saved of preset.terrainSymbols){
      let matches=all.filter(({sym})=>sym.id===saved.symbolId);
      if(!matches.length&&saved.libraryId)matches=all.filter(({sym})=>sym.libraryId===saved.libraryId);
      if(!matches.length)matches=all.filter(({sym,cat})=>sym.char===saved.glyph&&sym.name===saved.name&&cat.name===saved.category&&(sym.width||1)===saved.width&&(sym.height||1)===saved.height);
      if(matches.length!==1){unmatched++;continue;}
      mapped++;
      const {sym,cat}=matches[0],key=genSymbolKey(sym);matchedCategories.add(cat.id);
      if(Number.isFinite(saved.weight)&&saved.weight>=0&&saved.weight<=100)genWeightState[key]={weight:saved.weight};
      if(saved.band&&[saved.band.lo,saved.band.hi].every(n=>Number.isFinite(n)&&n>=0&&n<=100)&&saved.band.lo<=saved.band.hi)genPerlinState[key]={...saved.band,disabled:!!saved.band.disabled};
    }
    if(matchedCategories.size)genCats=matchedCategories;
  }else{
    // Legacy presets share a glyph setting across every matching palette symbol.
    for(const {sym}of all){const key=genSymbolKey(sym),weight=preset?.weighted?.weights?.[sym.char],band=preset?.perlin?.bands?.[sym.char];
      if(Number.isFinite(weight))genWeightState[key]={weight:clamp(weight,0,100)};
      if(band)genPerlinState[key]=deepClone(band);
    }
  }
  buildGenCatList();buildGenSymList();setTerrainSeed(genSeed);scheduleAutosave();
  reportTerrainGeneration(Array.isArray(preset?.terrainSymbols)?`Preset: ${mapped} symbols matched · ${unmatched} unmatched or ambiguous`:'Legacy preset applied by glyph');
};
function reportTerrainGeneration(message){document.getElementById('terrain-generation-report').textContent=message;toast(message);}
runGeneration=function(){
  if(genTab==='water')return runWaterGen();
  if(genTab==='roads')return runRoadsGen();
  try{
    const selected=[...genTiles].sort((a,b)=>a-b);
    if(!selected.length||selected.some(i=>!Number.isInteger(i)||i<0||i>=GRID_COLS*GRID_ROWS))throw new Error('Select valid maps to generate');
    if(!['weighted','perlin'].includes(genTab))throw new Error('Choose Weighted or Perlin terrain generation');
    const candidates=getActiveSyms();if(!candidates.length)throw new Error('Choose generation categories');
    const entries=candidates.map(({sym,cat})=>{
      const defaults=normalizePaletteDefaults(sym);
      if((sym.width!==undefined&&sym.width!==defaults.width)||(sym.height!==undefined&&sym.height!==defaults.height))throw new Error('A symbol has an invalid saved footprint');
      for(const color of [sym.color,cat.color,sym.background])if(color&&!CSS.supports('color',color))throw new Error('A symbol has an invalid color');
      TerrasciiTiles.symbol({id:genSymbolKey(sym),glyph:sym.char,width:defaults.width,height:defaults.height,semantic:sym.semantic||{}});
      if(!isMapGlyph(sym.char))throw new Error('A selected symbol is not one printable grapheme');
      const band=terrainBand(sym);
      return {id:genSymbolKey(sym),...generationFootprint(defaults.width,defaults.height),weight:terrainWeight(sym),lo:band.lo,hi:band.hi,disabled:band.disabled,sym,cat};
    });
    validateTerrainSettings(currentTerrainSettings());
    const noiseFn=makePerlin(genSeed),worldW=GRID_COLS*TILE_W,worldH=GRID_ROWS*TILE_H;
    const jobs=selected.map(mi=>{
      const blocked=Array.from({length:TILE_W*TILE_H},(_,i)=>typeof isSemanticProtected==='function'&&isSemanticProtected(mi,Math.floor(i/TILE_W),i%TILE_W)||genFill==='skip'&&!!(richTileAt(activeLayer(),mi,Math.floor(i/TILE_W),i%TILE_W)||maps[mi][Math.floor(i/TILE_W)][i%TILE_W]!==' '||cellColors[`${mi},${Math.floor(i/TILE_W)},${i%TILE_W}`]));
      const noise=genTab==='perlin'?Array.from({length:TILE_W*TILE_H},(_,i)=>clamp(octaveNoise(noiseFn,((mi%GRID_COLS)*TILE_W+i%TILE_W)/worldW*genScale,(Math.floor(mi/GRID_COLS)*TILE_H+Math.floor(i/TILE_W))/worldH*genScale,genOctaves,0.5)*100,0,100)):[];
      const plan=TerrasciiTerrain.plan({width:TILE_W,height:TILE_H,entries,blocked,mode:genTab,seed:genSeed^Math.imul(mi+1,0x9e3779b1),noise,coherence:genCoherence,allowGaps:entries.some(entry=>entry.sym.char===' '&&!entry.sym.background&&!entry.disabled&&entry.hi>entry.lo)});
      const clears=genFill==='overwrite'?plan.clears.filter(({x,y})=>richTileAt(activeLayer(),mi,y,x)||maps[mi][y][x]!==' '||cellColors[`${mi},${y},${x}`]):[];
      return {mi,plan,clears};
    });
    const placed=jobs.reduce((n,job)=>n+job.plan.placements.length,0),cleared=jobs.reduce((n,job)=>n+job.clears.length,0),unfilled=jobs.reduce((n,job)=>n+job.plan.unfilled,0),protectedCells=jobs.reduce((n,job)=>n+job.plan.protectedCells,0);
    if(!placed&&!cleared){reportTerrainGeneration(`No changes · ${unfilled} cells without a fitting symbol · ${protectedCells} protected`);return;}
    pushUndo();terrainDialogDefaults=null;isPainting=false;
    const byId=new Map(entries.map(entry=>[entry.id,entry]));
    for(const {mi,plan,clears}of jobs){
      for(const {x,y}of clears)setEditorCell(mi,y,x,' ');
      for(const placement of plan.placements){const entry=byId.get(placement.id);paintPlacement(mi,placement.y,placement.x,{char:entry.sym.char,color:entry.sym.color||entry.cat.color||'',symbol:entry.sym},placement.width,placement.height,entry.sym.background||'');}
      refreshMap(mi);
    }
    scheduleAutosave();closeModal('modal-gen');reportTerrainGeneration(`${placed} tiles placed · ${cleared} cells cleared · ${unfilled} unfilled · ${protectedCells} protected`);
  }catch(error){reportTerrainGeneration(error.message);}
};
document.getElementById('modal-gen').addEventListener('input',()=>scheduleAutosave());
document.getElementById('modal-gen').addEventListener('change',()=>scheduleAutosave());
document.getElementById('modal-gen').addEventListener('click',()=>scheduleAutosave());

function generationPresetSymbolLabel(preset,key){
  const symbol=preset.terrainSymbols?.find(saved=>saved.key===key);
  return symbol?`${symbol.glyph===' '?'(space)':symbol.glyph} ${symbol.name} (${symbol.width} × ${symbol.height})`:key===' '?'(space)':key;
}

let terrainBandTarget=null;
function openTerrainBandEditor(symbol){
  terrainBandTarget=symbol;const band=terrainBand(symbol);
  document.getElementById('terrain-band-lo').value=band.lo;document.getElementById('terrain-band-hi').value=band.hi;
  document.getElementById('terrain-band-error').textContent='';openModal('modal-terrain-band');
}
function applyTerrainBandEditor(){
  const low=document.getElementById('terrain-band-lo').value,high=document.getElementById('terrain-band-hi').value;
  const lo=low.trim()?Number(low):NaN,hi=high.trim()?Number(high):NaN;
  if(!terrainBandTarget||!categories.some(cat=>cat.symbols.includes(terrainBandTarget))||![lo,hi].every(n=>Number.isFinite(n)&&n>=0&&n<=100)||lo>hi){document.getElementById('terrain-band-error').textContent='Use bounds from 0 to 100, with low no greater than high.';return false;}
  const key=genSymbolKey(terrainBandTarget);genPerlinState[key]={lo,hi,disabled:!!terrainBand(terrainBandTarget).disabled};
  closeModal('modal-terrain-band');buildGenSymList();scheduleAutosave();return true;
}
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&document.getElementById('modal-terrain-band').classList.contains('open')){event.preventDefault();event.stopImmediatePropagation();closeModal('modal-terrain-band');}},true);

function validateTerrainPreset(preset){
  if(!preset||typeof preset!=='object'||Array.isArray(preset))throw new Error('Invalid preset');
    const checkedBand=band=>{if(!band||typeof band!=='object'||Array.isArray(band)||band.disabled!==undefined&&typeof band.disabled!=='boolean')throw new Error('Invalid Perlin band');return {...band,disabled:band.disabled??false};};
    const test={...terrainDefaults(),weights:preset.weighted?.weights||{},bands:Object.fromEntries(Object.entries(preset.perlin?.bands||{}).map(([key,band])=>[key,checkedBand(band)])),scale:preset.perlin?.scale??5,octaves:preset.perlin?.octaves??3,coherence:preset.perlin?.coherence??0};
    validateTerrainSettings(test);
    if(preset.perlin?.seed!==undefined&&!Number.isFinite(preset.perlin.seed))throw new Error('Invalid seed');
    if(preset.genFill!==undefined&&!['skip','overwrite'].includes(preset.genFill))throw new Error('Invalid fill mode');
    if(preset.terrainSymbols!==undefined&&!Array.isArray(preset.terrainSymbols))throw new Error('Invalid symbol mappings');
    for(const saved of preset.terrainSymbols||[])validateTerrainSettings({...terrainDefaults(),weights:{entry:saved.weight},bands:{entry:checkedBand(saved.band)}});
  return preset;
}

importPresets=async function(event){
  const file=event.target.files[0];if(!file)return;event.target.value='';
  try{
    const data=JSON.parse(await file.text()),incoming=Array.isArray(data?.presets)?data.presets:Array.isArray(data)?data:null;
    if(!incoming?.length)throw new Error('No presets found');
    incoming.forEach(validateTerrainPreset);
    const prepared=incoming.map((preset,index)=>({...preset,name:typeof preset.name==='string'&&preset.name.trim()?preset.name:`Imported preset ${index+1}`}));
    genPresets.push(...prepared);buildPresetList();scheduleAutosave();toast(`Imported ${prepared.length} presets`);
  }catch(error){reportTerrainGeneration('Preset import rejected: '+error.message);}
};
