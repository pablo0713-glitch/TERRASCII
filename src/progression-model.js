/* Monotonic key/visit progression and physical prerequisite validation. */
(function(root){
  'use strict';
  const cardinal=[[1,0],[-1,0],[0,1],[0,-1]],diagonal=[[1,1],[1,-1],[-1,1],[-1,-1]];
  function defaults(){return {enabled:false,startPoiId:'',goalPoiIds:[],initialKeys:[],movement:'cardinal'};}
  function validate(state,world,blocked,pois,budget={expansions:0}){
    const config=state.progression||defaults(),hasGates=pois.some(p=>p.requiresKeys?.length||p.requiresVisited?.length);
    if(!config.enabled){if(hasGates)throw Error('Enable progression validation and choose a start/goal before generating locked POIs');return null;}
    const byId=new Map(pois.map(p=>[p.id,p])),start=byId.get(config.startPoiId);
    if(!start)throw Error('Progression start POI was not placed');
    for(const id of config.goalPoiIds)if(!byId.has(id))throw Error('Progression goal was not placed: '+id);
    const steps=config.movement==='diagonal'?cardinal.concat(diagonal):cardinal;
    const indices=poi=>{const out=[];for(let y=poi.y;y<poi.y+poi.height;y++)for(let x=poi.x;x<poi.x+poi.width;x++)if(!poi.port||x===poi.x+poi.port.x&&y===poi.y+poi.port.y)out.push(y*world.width+x);return out;};
    const footprints=new Map();for(const poi of pois)for(let y=poi.y;y<poi.y+poi.height;y++)for(let x=poi.x;x<poi.x+poi.width;x++)footprints.set(y*world.width+x,poi);
    function flood(mask){const seen=new Uint8Array(blocked.length),queue=[];for(const i of indices(start))if(!mask[i]){seen[i]=1;queue.push(i);}
      for(let n=0;n<queue.length;n++){if(++budget.expansions>2000000)throw Error('Progression search budget exhausted (2,000,000 nodes)');const i=queue[n],x=i%world.width,y=Math.floor(i/world.width);
        for(const [dx,dy]of steps){const nx=x+dx,ny=y+dy,j=ny*world.width+nx;if(nx<0||ny<0||nx>=world.width||ny>=world.height||seen[j]||mask[j]||dx&&dy&&(mask[y*world.width+nx]||mask[ny*world.width+x]))continue;seen[j]=1;queue.push(j);}}
      return seen;
    }
    const keys=new Set(config.initialKeys),visited=new Set(),events=[];
    const allowed=poi=>(poi.requiresKeys||[]).every(k=>keys.has(k))&&(poi.requiresVisited||[]).every(id=>visited.has(id));
    let reached;
    for(let round=0;round<=pois.length;round++){
      const mask=blocked.map((value,i)=>value||footprints.has(i)&&!allowed(footprints.get(i)));
      if(round===0&&!indices(start).some(i=>!mask[i]))throw Error('Progression start is blocked or requires an unavailable key/visit');
      reached=flood(mask);let changed=false;
      // Process only events reachable with the inventory at the start of this wave.
      const unlocked=pois.filter(p=>allowed(p)&&indices(p).some(i=>reached[i]));
      for(const poi of unlocked){if(visited.has(poi.id))continue;visited.add(poi.id);const granted=[];for(const key of poi.grantsKeys||[])if(!keys.has(key)){keys.add(key);granted.push(key);}events.push({wave:round,poiId:poi.id,name:poi.name,grantedKeys:granted});changed=true;}
      if(!changed)break;
    }
    const missing=config.goalPoiIds.filter(id=>!visited.has(id));if(missing.length){const gates=pois.filter(p=>!visited.has(p.id)&&(p.requiresKeys?.length||p.requiresVisited?.length)).map(p=>`${p.name} needs keys [${(p.requiresKeys||[]).filter(k=>!keys.has(k)).join(', ')}] and visits [${(p.requiresVisited||[]).filter(id=>!visited.has(id)).map(id=>byId.get(id)?.name||id).join(', ')}]`);throw Error('Unreachable progression goals: '+missing.map(id=>byId.get(id).name).join(', ')+(gates.length?'. '+gates.join('; '):''));}
    const physicalChecks=[];
    for(const target of pois.filter(p=>p.physicalPrerequisites)){if(!visited.has(target.id))throw Error('Required progression POI is unreachable: '+target.name);for(const id of target.requiresVisited||[]){const prerequisite=byId.get(id);if(!prerequisite)throw Error('Physical prerequisite was not placed: '+id);const mask=blocked.slice();for(let y=prerequisite.y;y<prerequisite.y+prerequisite.height;y++)for(let x=prerequisite.x;x<prerequisite.x+prerequisite.width;x++)mask[y*world.width+x]=true;
      const without=flood(mask);if(indices(target).some(i=>without[i]))throw Error('Progression shortcut: '+target.name+' is reachable without passing through '+prerequisite.name);physicalChecks.push({targetPoiId:target.id,requiredPoiId:id,unavoidable:true});}}
    return {startPoiId:start.id,goalPoiIds:[...config.goalPoiIds],movement:config.movement,initialKeys:[...config.initialKeys],acquiredKeys:[...keys],visitedPoiIds:[...visited],unreachablePoiIds:pois.filter(p=>!visited.has(p.id)).map(p=>p.id),events,physicalChecks,validated:true};
  }
  const api={defaults,validate};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TerrasciiProgression=api;
})(globalThis);
