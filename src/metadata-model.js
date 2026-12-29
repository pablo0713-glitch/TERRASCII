/* Typed, user-defined metadata. No DOM or executable expressions. */
(function(root){
  'use strict';
  const copy=v=>JSON.parse(JSON.stringify(v));
  const bad=new Set(['__proto__','prototype','constructor']);
  function fail(message){throw new Error(message);}
  function object(value,label='object'){if(!value||typeof value!=='object'||Array.isArray(value))fail('Invalid '+label);return value;}
  function text(value,label,max=200){if(typeof value!=='string'||!value.trim()||value.length>max||/[\u0000-\u001f\u007f]/u.test(value))fail('Invalid '+label);return value;}
  function key(value){text(value,'field key',120);if(!/^[\p{L}_][\p{L}\p{N}_-]*(\.[\p{L}_][\p{L}\p{N}_-]*)*$/u.test(value)||value.split('.').some(k=>bad.has(k)))fail('Invalid field key: '+value);return value;}
  function safe(value,depth=0,maxDepth=12){if(depth>maxDepth)fail('Metadata nesting exceeds the supported limit');if(typeof value==='number'&&!Number.isFinite(value))fail('Metadata numbers must be finite');if(value===undefined||typeof value==='function'||typeof value==='symbol')fail('Metadata must be JSON data');if(value&&typeof value==='object')for(const [k,v]of Object.entries(value)){if(bad.has(k))fail('Reserved metadata key');safe(v,depth+1,maxDepth);}return value;}
  function number(value,min,max,label){if(!Number.isFinite(value))fail('Invalid '+label+'. Enter a finite number.');
    if(value<min||value>max)fail('Invalid '+label+'. Enter '+(value<min?min+' or greater':max+' or less')+'. Entered '+value+'.');return value;}
  function integer(value,min,max,label){number(value,min,max,label);if(!Number.isSafeInteger(value))fail('Invalid '+label);return value;}
  function rect(value,area){object(value,'rectangle');integer(value.map,0,area.maps-1,'map');for(const k of ['x','y'])integer(value[k],0,area[k==='x'?'width':'height']-1,k);integer(value.width,1,area.width,'width');integer(value.height,1,area.height,'height');if(value.x+value.width>area.width||value.y+value.height>area.height)fail('Rectangle must fit inside one map');return value;}
  function fieldValue(field,value){
    safe(value);const type=field.type;
    if(type==='text'&&(typeof value!=='string'||value.length>4000))fail(field.key+' requires text');
    if(type==='number')number(value,field.min??-1e12,field.max??1e12,field.key);
    if(type==='boolean'&&typeof value!=='boolean')fail(field.key+' requires true or false');
    if(type==='choice'&&!field.choices.includes(value))fail(field.key+' requires a listed choice');
    if(type==='list'&&(!Array.isArray(value)||value.length>1000))fail(field.key+' requires a list of at most 1000 items');
    if(type==='object')object(value,field.key);
    if(type==='weighted'){
      object(value,field.key);let total=0;for(const [name,weight]of Object.entries(value)){text(name,'weighted item');number(weight,0,1e12,'weight');total+=weight;}
      if(Object.keys(value).length>1000)fail('Too many weighted items');
      if(field.weightMode==='percent'&&Object.keys(value).length&&Math.abs(total-100)>1e-6)fail(field.key+' percentages must total 100');
      if(field.weightMode==='relative'&&Object.keys(value).length&&total<=0)fail(field.key+' needs a positive total weight');
    }
    if(JSON.stringify(value).length>65536)fail('Metadata value is too large');return copy(value);
  }
  function fields(input){
    if(!Array.isArray(input)||input.length>256)fail('Use at most 256 metadata fields');const seen=new Set();
    return input.map(raw=>{object(raw,'field');key(raw.key);if(seen.has(raw.key))fail('Duplicate field '+raw.key);seen.add(raw.key);
      if(!['text','number','boolean','choice','list','object','weighted'].includes(raw.type))fail('Invalid field type');
      const field={...copy(raw),name:raw.name||raw.key,merge:raw.merge||'override'};text(field.name,'field name');
      if(!['override','sum','union','error'].includes(field.merge)||field.merge==='sum'&&field.type!=='number'||field.merge==='union'&&field.type!=='list')fail('Invalid merge rule for '+field.key);
      if(field.unit!==undefined&&typeof field.unit!=='string')fail('Invalid unit');
      for(const k of ['min','max'])if(field[k]!==undefined)number(field[k],-1e12,1e12,k);if(field.min>field.max)fail('Field minimum exceeds maximum');
      if(field.type==='choice'&&(!Array.isArray(field.choices)||!field.choices.length||field.choices.some(v=>typeof v!=='string')))fail('A choice field needs text choices');
      if(field.type==='weighted'){field.weightMode=field.weightMode||'relative';if(!['relative','percent'].includes(field.weightMode)||!['override','error'].includes(field.merge))fail('Weighted fields use explicit override/error and relative/percent weights');}
      if(Object.hasOwn(field,'default'))field.default=fieldValue(field,field.default);return field;
    });
  }
  function values(input={},definitions){object(input,'metadata values');const index=new Map(definitions.map(f=>[f.key,f])),out={};for(const [k,v]of Object.entries(input)){if(!index.has(k))fail('Define metadata field '+k+' first');out[k]=fieldValue(index.get(k),v);}return out;}
  function parts(text,delimiter){const out=[];let start=0,depth=0,quoted=false,escape=false;for(let i=0;i<text.length;i++){const c=text[i];if(escape){escape=false;continue;}if(quoted&&c==='\\'){escape=true;continue;}if(c==='"'){quoted=!quoted;continue;}if(!quoted){if('{['.includes(c))depth++;if('}]'.includes(c))depth--;if(depth<0)fail('Unbalanced metadata brackets');if(c===delimiter&&!depth){out.push(text.slice(start,i));start=i+1;}}}if(quoted||depth)fail('Unclosed metadata string or brackets');out.push(text.slice(start));return out;}
  function parse(source,definitions,legacyField='ecology.trees'){
    if(typeof source!=='string'||source.length>20000)fail('Metadata expression is too long');
    const split=parts(source,'|');if(split.length>2)fail('Use one label separator');const label=split.length===2?split[0].trim():'',body=(split.length===2?split[1]:split[0]).trim();
    if(!body)return {label,values:{}};
    const firstKey=body.split('=')[0].trim();
    const legacyEquals=!definitions.some(f=>f.key===firstKey)&&body.split(',').every(s=>/^\s*[^:=;]+(?:\s*[:=]\s*-?\d+(?:\.\d+)?)?\s*$/.test(s));
    if(!body.includes('=')||legacyEquals){
      const weights={},missing=[];let total=0;
      for(const chunk of body.split(',')){const match=/^\s*([^:=]+?)(?:\s*[:=]\s*(-?\d+(?:\.\d+)?))?\s*$/.exec(chunk);if(!match)fail('Use field=JSON assignments');const name=match[1].trim();text(name,'weighted item');if(bad.has(name))fail('Reserved weighted item');if(match[2]===undefined)missing.push(name);else{const n=Number(match[2]);number(n,0,100,'legacy percentage');weights[name]=(weights[name]||0)+n;total+=n;}}
      if(total>100)fail('Legacy percentages exceed 100');const share=missing.length?(100-total)/missing.length:0;for(const name of missing)weights[name]=(weights[name]||0)+share;
      return {label,values:values({[legacyField]:weights},definitions),legacy:true};
    }
    const out={};for(const assignment of parts(body,';')){if(!assignment.trim())continue;const i=assignment.indexOf('=');if(i<1)fail('Use field=JSON assignments separated by semicolons');const k=key(assignment.slice(0,i).trim());if(Object.hasOwn(out,k))fail('Duplicate assignment '+k);let value;try{value=JSON.parse(assignment.slice(i+1));}catch(_){fail('Invalid JSON value for '+k);}out[k]=value;}
    return {label,values:values(out,definitions)};
  }
  function defaults(){return {version:1,enabled:false,fields:[
    {key:'navigation.blocked',name:'Blocked',type:'boolean',default:false},
    {key:'movement.cost',name:'Traversal cost',type:'number',min:1,max:1000000,default:1},
    {key:'generation.protected',name:'Protect from generation',type:'boolean',default:false},
    {key:'terrain.elevation',name:'Elevation',type:'number',unit:'m',default:0},
    {key:'poi.kind',name:'POI kind',type:'text',default:''},
    {key:'ecology.trees',name:'Forest composition',type:'weighted',weightMode:'percent',default:{}},
    {key:'encounter.table',name:'Encounter weights',type:'weighted',weightMode:'relative',default:{}}
  ],templates:[
    {id:'entrance',name:'Entrance',values:{'poi.kind':'entrance','navigation.blocked':false}},
    {id:'shop',name:'Shop',values:{'poi.kind':'shop','navigation.blocked':false}},
    {id:'boss',name:'Boss',values:{'poi.kind':'boss','navigation.blocked':false}},
    {id:'blocked',name:'Blocked terrain',values:{'navigation.blocked':true}},
    {id:'protected',name:'Protected area',values:{'generation.protected':true}},
    {id:'rough',name:'Difficult terrain',values:{'movement.cost':4}}
  ],layers:[],pois:[],connections:[],settings:{seed:42,attempts:20,blockedField:'navigation.blocked',costField:'movement.cost',protectedField:'generation.protected',elevationField:'terrain.elevation',legacyField:'ecology.trees'}};}
  function normalize(input=defaults(),area){
    safe(input,0,24);const state=copy(object(input,'semantic project'));if(![1,2,3].includes(state.version)||typeof state.enabled!=='boolean')fail('Invalid semantic project version');state.fields=fields(state.fields);const ids=new Set();
    const identity=(item,kind)=>{text(item.id,kind+' ID',120);if(ids.has(kind+':'+item.id))fail('Duplicate '+kind+' ID');ids.add(kind+':'+item.id);item.name=item.name||item.id;text(item.name,kind+' name');};
    for(const [name,max]of [['templates',256],['layers',64],['pois',256],['connections',256]])if(!Array.isArray(state[name])||state[name].length>max)fail('Too many or invalid '+name);
    for(const template of state.templates){identity(template,'template');template.values=values(template.values,state.fields);}
    const tids=new Set(state.templates.map(t=>t.id));
    const payload=item=>{item.values=values(item.values||{},state.fields);if(!Array.isArray(item.templateIds||[])||(item.templateIds||[]).some(id=>!tids.has(id)))fail('Unknown metadata template');item.templateIds=item.templateIds||[];};
    let regions=0;for(const layer of state.layers){identity(layer,'metadata layer');if(!['metadata','height'].includes(layer.kind)||typeof layer.enabled!=='boolean'||typeof layer.visible!=='boolean')fail('Invalid metadata layer');integer(layer.priority,-100000,100000,'layer priority');if(!Array.isArray(layer.regions)||(regions+=layer.regions.length)>10000)fail('Too many metadata regions');if(!/^#[\da-f]{6}$/i.test(layer.color||''))fail('Invalid layer color');
      for(const region of layer.regions){identity(region,'region');rect(region,area);payload(region);if(region.templateIds.length>1)fail('Use one template preset per cell metadata assignment');region.tilemapLayerId=region.tilemapLayerId||'terrain';text(region.tilemapLayerId,'tilemap layer ID',120);if(area.tilemapLayerIds&&!area.tilemapLayerIds.includes(region.tilemapLayerId))fail('Unknown tilemap layer '+region.tilemapLayerId);}
    }
    validateAssignments(state);if(regions)state.version=3;
    for(const poi of state.pois){identity(poi,'POI');rect(poi,area);if(!['fixed','required','optional'].includes(poi.mode))fail('Invalid POI placement mode');if(!['any','north','south','east','west'].includes(poi.edge||'any'))fail('Invalid boundary constraint');poi.edge=poi.edge||'any';payload(poi);
      if(poi.allowed)rect(poi.allowed,area);if(poi.position)rect({...poi,...poi.position},area);
      if(poi.port){integer(poi.port.x,0,poi.width-1,'port column');integer(poi.port.y,0,poi.height-1,'port row');if(poi.port.x!==0&&poi.port.y!==0&&poi.port.x!==poi.width-1&&poi.port.y!==poi.height-1)fail('POI port must be a boundary cell');}
      if(typeof poi.glyph!=='string'||!poi.glyph||poi.glyph.length>32||[...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(poi.glyph)].length!==1||/[\u0000-\u001f\u007f-\u009f]/u.test(poi.glyph))fail('Invalid POI marker');
    }
    const pids=new Set(state.pois.map(p=>p.id));for(const link of state.connections){identity(link,'connection');if(!['pair','ordered','network'].includes(link.mode)||!['road','path'].includes(link.style)||typeof link.draw!=='boolean')fail('Invalid connection');if(!Array.isArray(link.poiIds)||link.poiIds.length<2||link.poiIds.length>256||new Set(link.poiIds).size!==link.poiIds.length||link.poiIds.some(id=>!pids.has(id))||link.mode==='pair'&&link.poiIds.length!==2)fail('Connection needs known, distinct POIs');for(const k of ['width','height'])integer(link[k],1,8,'route '+k);number(link.minDistance??0,0,1000000,'minimum distance');if(link.maxDistance!==undefined)number(link.maxDistance,link.minDistance||0,1000000,'maximum distance');integer(link.loops||0,0,100,'network loops');if(link.foreground&&!/^#[\da-f]{6}$/i.test(link.foreground)||link.background&&!/^#[\da-f]{6}$/i.test(link.background))fail('Invalid route color');}
    const tokens=(items,label,maxLength=80)=>{if(!Array.isArray(items)||items.length>64||new Set(items).size!==items.length)fail('Invalid '+label);for(const item of items)text(item,label,maxLength);};
    let gated=false;const allKeys=new Set();
    for(const poi of state.pois){for(const k of ['grantsKeys','requiresKeys'])if(poi[k]!==undefined){tokens(poi[k],k);poi[k].forEach(key=>allKeys.add(key));if(poi[k].length)gated=true;}
      if(poi.requiresVisited!==undefined){tokens(poi.requiresVisited,'visit prerequisites',120);if(poi.requiresVisited.some(id=>!pids.has(id)||id===poi.id))fail('POI visit prerequisites must reference other known POIs');if(poi.requiresVisited.length)gated=true;}
      if(poi.physicalPrerequisites!==undefined&&typeof poi.physicalPrerequisites!=='boolean')fail('Invalid physical prerequisite option');
    }
    if(state.progression!==undefined){const config=object(state.progression,'progression rules');if(typeof config.enabled!=='boolean'||!['cardinal','diagonal'].includes(config.movement))fail('Invalid progression rules');tokens(config.goalPoiIds,'progression goals',120);tokens(config.initialKeys,'starting keys');config.initialKeys.forEach(k=>allKeys.add(k));
      if(config.enabled&&(!pids.has(config.startPoiId)||!config.goalPoiIds.length||config.goalPoiIds.some(id=>!pids.has(id))))fail('Progression requires a placed start and known goals');if(config.enabled||config.initialKeys.length)gated=true;
    }
    if(allKeys.size>64)fail('Use at most 64 distinct progression keys');if(gated)state.version=Math.max(state.version,2);
    object(state.settings,'semantic settings');integer(state.settings.seed,-2147483648,2147483647,'seed');integer(state.settings.attempts,1,100,'attempts');
    for(const [setting,type]of [['blockedField','boolean'],['costField','number'],['protectedField','boolean'],['elevationField','number'],['legacyField','weighted']])if(!state.fields.some(f=>f.key===state.settings[setting]&&f.type===type))fail('Select a '+type+' field for '+setting);
    if(!state.enabled&&(state.layers.length||state.pois.length||state.connections.length))fail('Enable semantic data before adding layers, POIs or connections');
    if(JSON.stringify(state).length>5*1024*1024)fail('Semantic project data exceeds 5 MiB');
    return state;
  }
  function sourcesFor(item,state){return [...(item.templateIds||[]).map(id=>({name:'Template '+id,values:state.templates.find(t=>t.id===id).values})),{name:item.name||item.id||'Values',values:item.values||{}}];}
  function canonical(value){if(Array.isArray(value))return '['+value.map(canonical).join(',')+']';if(value&&typeof value==='object')return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonical(value[k])).join(',')+'}';return JSON.stringify(value);}
  function resolve(state,sources=[],includeDefaults=true){
    const result={},provenance={},index=new Map(state.fields.map(f=>[f.key,f]));
    if(includeDefaults)for(const field of state.fields)if(Object.hasOwn(field,'default')){result[field.key]=copy(field.default);provenance[field.key]=[{source:'Field default',value:copy(field.default)}];}
    const explicit=new Set();for(const source of sources)for(const [k,value]of Object.entries(values(source.values||{},state.fields))){const field=index.get(k),before=result[k];
      if(field.merge==='error'&&explicit.has(k)&&canonical(before)!==canonical(value)){
        const previous=provenance[k].at(-1);
        fail('Metadata conflict for '+k+'. Explicit values must agree. '+previous.source+' = '+JSON.stringify(previous.value)+' conflicts with '+source.name+' = '+JSON.stringify(value));
      }
      if(field.merge==='sum'&&before!==undefined)result[k]=fieldValue(field,before+value);
      else if(field.merge==='union'&&before!==undefined)result[k]=[...new Map(before.concat(value).map(v=>[canonical(v),v])).values()];else result[k]=copy(value);
      (provenance[k]||(provenance[k]=[])).push({source:source.name,value:copy(value)});explicit.add(k);
    }
    return {values:result,provenance};
  }
  function overlap(a,b){return a.map===b.map&&a.x<b.x+b.width&&b.x<a.x+a.width&&a.y<b.y+b.height&&b.y<a.y+a.height;}
  function covers(region,map,x,y){return region.map===map&&x>=region.x&&y>=region.y&&x<region.x+region.width&&y<region.y+region.height;}
  function regionSources(state,map,x,y,tilemapLayerId){return state.layers.filter(l=>l.enabled).sort((a,b)=>a.priority-b.priority).flatMap(layer=>layer.regions.filter(r=>covers(r,map,x,y)&&(!tilemapLayerId||(r.tilemapLayerId||'terrain')===tilemapLayerId)).flatMap(r=>sourcesFor(r,state).map(s=>({...s,name:layer.name+' / '+s.name}))));}
  function validateAssignments(state){const groups=new Map();for(const layer of state.layers)for(const region of layer.regions){const key=(region.tilemapLayerId||'terrain')+':'+region.map;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(region);}for(const records of groups.values()){let active=[];for(const region of records.sort((a,b)=>a.x-b.x)){active=active.filter(r=>r.x+r.width>region.x);if(active.some(r=>overlap(r,region)))fail('A cell can have only one metadata assignment per tilemap layer: '+(region.tilemapLayerId||'terrain')+', sector '+region.map);active.push(region);}}}
  function subtractRect(region,cut){if(!overlap(region,cut))return [region];const x=Math.max(region.x,cut.x),y=Math.max(region.y,cut.y),right=Math.min(region.x+region.width,cut.x+cut.width),bottom=Math.min(region.y+region.height,cut.y+cut.height),out=[];
    const add=(x,y,width,height)=>{if(width>0&&height>0)out.push({...region,x,y,width,height});};
    add(region.x,region.y,region.width,y-region.y);add(region.x,bottom,region.width,region.y+region.height-bottom);add(region.x,y,x-region.x,bottom-y);add(right,y,region.x+region.width-right,bottom-y);return out;
  }
  function assignmentConflicts(state,tilemapLayerId,metadataLayerId,rectangles){let cells=0;const types=new Set();for(const type of state.layers)if(type.id!==metadataLayerId)for(const region of type.regions)if((region.tilemapLayerId||'terrain')===tilemapLayerId)for(const rect of rectangles)if(overlap(region,rect)){cells+=(Math.min(region.x+region.width,rect.x+rect.width)-Math.max(region.x,rect.x))*(Math.min(region.y+region.height,rect.y+rect.height)-Math.max(region.y,rect.y));types.add(type.name);}return {cells,types:[...types]};}
  function replaceAssignments(input,tilemapLayerId,metadataLayerId,newRegions,eraseRects=[]){
    const state=copy(input),target=state.layers.find(l=>l.id===metadataLayerId);if(newRegions.length&&!target)fail('Choose a metadata type first');
    const cuts=[...newRegions,...eraseRects],byMap=new Map();for(const rect of cuts){if(!byMap.has(rect.map))byMap.set(rect.map,[]);byMap.get(rect.map).push(rect);}
    const replacingIds=new Set(newRegions.map(r=>r.id)),used=new Set(state.layers.flatMap(l=>l.regions.map(r=>r.id)).concat([...replacingIds]));let serial=0,budget=0;
    const fresh=base=>{let id;do{id=base.slice(0,85)+'-part-'+(++serial);}while(used.has(id));used.add(id);return id;};
    for(const layer of state.layers){const out=[];for(const region of layer.regions){if((region.tilemapLayerId||'terrain')!==tilemapLayerId){out.push(region);continue;}if(replacingIds.has(region.id))continue;let pieces=[region];for(const cut of byMap.get(region.map)||[]){const remaining=[];for(const piece of pieces){if(++budget>2000000)fail('Metadata replacement search budget exhausted');remaining.push(...subtractRect(piece,cut));}pieces=remaining;}pieces.forEach((piece,index)=>out.push({...piece,id:index?fresh(region.id):region.id}));}layer.regions=out;}
    if(target)target.regions.push(...newRegions.map(r=>({...copy(r),tilemapLayerId})));validateAssignments(state);return state;
  }

  const api={copy,key,fields,fieldValue,values,parse,defaults,normalize,sourcesFor,resolve,rect,overlap,covers,regionSources,subtractRect,replaceAssignments,validateAssignments,assignmentConflicts};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TerrasciiMetadata=api;
})(globalThis);
