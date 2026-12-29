/* Bounded deterministic POI placement and metadata-aware connections. No mutation. */
(function(root){
  'use strict';
  const M=typeof module!=='undefined'&&module.exports?require('./metadata-model.js'):root.TerrasciiMetadata;
  const Progression=typeof module!=='undefined'&&module.exports?require('./progression-model.js'):root.TerrasciiProgression;
  const dirs=[[1,0],[-1,0],[0,1],[0,-1]],diagonals=[[1,1],[1,-1],[-1,1],[-1,-1]];
  function random(seed){let n=seed|0;n=Math.imul(n^(n>>>16),0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);n^=n>>>16;return ()=>{n=(Math.imul(n,1664525)+1013904223)|0;return (n>>>0)/4294967296;};}
  function worldRect(p,world){return {...p,x:(p.map%world.cols)*world.mapWidth+p.x,y:Math.floor(p.map/world.cols)*world.mapHeight+p.y};}
  function inside(p,x,y){return x>=p.x&&y>=p.y&&x<p.x+p.width&&y<p.y+p.height;}
  function intersects(a,b){return a.x<b.x+b.width&&b.x<a.x+a.width&&a.y<b.y+b.height&&b.y<a.y+a.height;}
  function poiCells(p,world){const cells=[];for(let y=p.y;y<p.y+p.height;y++)for(let x=p.x;x<p.x+p.width;x++)if(!p.port||x===p.x+p.port.x&&y===p.y+p.port.y)cells.push(y*world.width+x);return cells;}
  function shortest(world,blocked,a,b,diagonal,budget){
    const goals=new Set(poiCells(b,world).filter(i=>!blocked[i])),distance=new Int32Array(world.width*world.height).fill(-1),queue=[];
    for(const i of poiCells(a,world))if(!blocked[i]){distance[i]=0;queue.push(i);}
    for(let q=0;q<queue.length;q++){if(budget&&++budget.expansions>2000000)throw Error('Semantic path-search budget exhausted (2,000,000 nodes)');const i=queue[q];if(goals.has(i))return distance[i];const x=i%world.width,y=Math.floor(i/world.width);
      for(const [dx,dy]of diagonal?dirs.concat(diagonals):dirs){const nx=x+dx,ny=y+dy,j=ny*world.width+nx;if(nx<0||ny<0||nx>=world.width||ny>=world.height||blocked[j]||distance[j]>=0||dx&&dy&&(blocked[y*world.width+nx]||blocked[ny*world.width+x]))continue;distance[j]=distance[i]+1;queue.push(j);}
    }return Infinity;
  }
  function route(world,blocked,costs,a,b,link,seed,budget){
    const pw=link.width,ph=link.height;if(world.mapWidth%pw||world.mapHeight%ph)throw Error('Route dimensions must divide each map');const w=world.width/pw,h=world.height/ph,mask=new Uint8Array(w*h),weight=new Float64Array(w*h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){let sum=0;for(let dy=0;dy<ph;dy++)for(let dx=0;dx<pw;dx++){const i=(y*ph+dy)*world.width+x*pw+dx;if(blocked[i])mask[y*w+x]=1;sum+=costs[i];}weight[y*w+x]=sum/(pw*ph);}
    function endpoints(p){const set=new Set();for(const i of poiCells(p,world)){const x=i%world.width,y=Math.floor(i/world.width);for(const [dx,dy]of dirs){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=world.width||ny>=world.height||inside(p,nx,ny))continue;const cx=Math.floor(nx/pw),cy=Math.floor(ny/ph),j=cy*w+cx,box={x:cx*pw,y:cy*ph,width:pw,height:ph};if(!mask[j]&&!intersects(box,p))set.add(j);}}return [...set];}
    const starts=endpoints(a),targets=endpoints(b),goals=new Set(targets);if(!starts.length||!targets.length)throw Error('No clear boundary port for '+(!starts.length?a.name:b.name)+'. Align its boundary with the route lattice or use 1×1 pieces.');
    const heap=[],distance=new Float64Array(w*h).fill(Infinity),parent=new Int32Array(w*h).fill(-1);
    const minx=Math.min(...targets.map(i=>i%w)),maxx=Math.max(...targets.map(i=>i%w)),miny=Math.min(...targets.map(i=>Math.floor(i/w))),maxy=Math.max(...targets.map(i=>Math.floor(i/w)));
    const heuristic=i=>{const dx=Math.max(0,minx-i%w,i%w-maxx),dy=Math.max(0,miny-Math.floor(i/w),Math.floor(i/w)-maxy);return link.style==='path'?Math.max(dx,dy):dx+dy;};
    const push=item=>{let i=heap.length;heap.push(item);while(i){const p=(i-1)>>1;if(heap[p].f<=item.f)break;heap[i]=heap[p];i=p;}heap[i]=item;};
    const pop=()=>{const first=heap[0],last=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let c=i*2+1;if(c+1<heap.length&&heap[c+1].f<heap[c].f)c++;if(heap[c].f>=last.f)break;heap[i]=heap[c];i=c;}heap[i]=last;}return first;};
    for(const i of starts){distance[i]=0;push({i,g:0,f:heuristic(i)});}let end=-1;
    while(heap.length){if(++budget.expansions>2000000)throw Error('Semantic path-search budget exhausted (2,000,000 nodes)');const current=pop(),i=current.i;if(current.g!==distance[i])continue;if(goals.has(i)){end=i;break;}const x=i%w,y=Math.floor(i/w);
      for(const [dx,dy]of link.style==='path'?dirs.concat(diagonals):dirs){const nx=x+dx,ny=y+dy,j=ny*w+nx;if(nx<0||ny<0||nx>=w||ny>=h||mask[j]||dx&&dy&&(mask[y*w+nx]||mask[ny*w+x]))continue;
        const tie=((Math.imul(j+1,1664525)^(seed|0))>>>0)/4294967296*1e-5,cost=current.g+(dx&&dy?Math.SQRT2:1)*weight[j]+tie;
        if(cost<distance[j]){distance[j]=cost;parent[j]=i;push({i:j,g:cost,f:cost+heuristic(j)});}
      }
    }
    if(end<0)throw Error('No traversable route between '+a.name+' and '+b.name);
    const path=[];for(let i=end;i>=0;i=parent[i])path.push({x:i%w*pw,y:Math.floor(i/w)*ph});path.reverse();return {path,cost:distance[end]};
  }
  function edges(link,pois){
    const ids=link.poiIds;if(link.mode!=='network')return ids.slice(1).map((id,i)=>[ids[i],id]);
    const connected=new Set([ids[0]]),used=new Set(),out=[],all=[];
    for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){const a=pois.get(ids[i]),b=pois.get(ids[j]);if(a&&b)all.push({a:a.id,b:b.id,d:Math.abs(a.x-b.x)+Math.abs(a.y-b.y)});}
    all.sort((a,b)=>a.d-b.d||a.a.localeCompare(b.a)||a.b.localeCompare(b.b));
    while(connected.size<ids.length){const edge=all.find(e=>connected.has(e.a)!==connected.has(e.b));if(!edge)throw Error('A network POI has no placement');connected.add(edge.a);connected.add(edge.b);used.add(edge);out.push([edge.a,edge.b]);}
    for(const edge of all.filter(e=>!used.has(e)).slice(0,link.loops||0))out.push([edge.a,edge.b]);return out;
  }
  function plan(input,world){
    if(![world.mapWidth,world.mapHeight,world.cols].every(n=>Number.isSafeInteger(n)&&n>0)||!Number.isInteger(world.width)||!Number.isInteger(world.height)||world.width*world.height>100000||world.width<1||world.height<1||world.width%world.mapWidth||world.height%world.mapHeight||world.cols!==world.width/world.mapWidth||!Array.isArray(world.cells)||world.cells.length!==world.width*world.height)throw Error('Invalid world or semantic planning limit (100,000 cells)');
    const area={width:world.mapWidth,height:world.mapHeight,maps:world.cols*(world.height/world.mapHeight)},state=M.normalize(input,area),settings=state.settings;
    const base=world.cells.map(cell=>M.resolve(state,cell.sources||[{name:'Cell',values:cell.values||{}}]).values),baseBlocked=base.map(v=>!!v[settings.blockedField]),baseProtected=base.map(v=>!!v[settings.protectedField]);
    let last='No valid placement';const budget={expansions:0,candidates:0};const fixed=state.pois.filter(p=>p.mode==='fixed');
    for(const poi of fixed)if(poi.edge==='north'&&poi.y!==0||poi.edge==='south'&&poi.y+poi.height!==area.height||poi.edge==='west'&&poi.x!==0||poi.edge==='east'&&poi.x+poi.width!==area.width)throw Error('Fixed POI does not satisfy its boundary constraint: '+poi.name);
    for(let i=0;i<fixed.length;i++)for(let j=i+1;j<fixed.length;j++)if(M.overlap(fixed[i],fixed[j]))throw Error('Fixed POI footprints overlap: '+fixed[i].name+' / '+fixed[j].name);
    for(let attempt=0;attempt<settings.attempts;attempt++){
      const rng=random(settings.seed+Math.imul(attempt,0x9e3779b1)),placed=fixed.map(M.copy),omitted=[];
      try{
        for(const poi of state.pois.filter(p=>p.mode!=='fixed')){
          const allowed=poi.allowed||{map:poi.map,x:0,y:0,width:area.width,height:area.height},candidates=[];
          if(allowed.map!==poi.map)throw Error('Allowed region must use the POI map');
          for(let y=allowed.y;y<=allowed.y+allowed.height-poi.height;y++)for(let x=allowed.x;x<=allowed.x+allowed.width-poi.width;x++){
            if(poi.edge==='north'&&y!==0||poi.edge==='south'&&y+poi.height!==area.height||poi.edge==='west'&&x!==0||poi.edge==='east'&&x+poi.width!==area.width)continue;
            if(++budget.candidates>100000)throw Error('Semantic placement-search budget exhausted (100,000 candidates)');const candidate={...poi,x,y};if(placed.some(p=>M.overlap(candidate,p)))continue;
            const wr=worldRect(candidate,world);let clear=true;for(let dy=0;dy<poi.height;dy++)for(let dx=0;dx<poi.width;dx++){const i=(wr.y+dy)*world.width+wr.x+dx;if(baseBlocked[i]||baseProtected[i])clear=false;}if(clear)candidates.push(candidate);
          }
          if(!candidates.length){if(poi.mode==='optional'){omitted.push(poi.id);continue;}throw Error('No unblocked placement fits '+poi.name);}
          placed.push(candidates[Math.floor(rng()*candidates.length)]);
        }
        const cells=base.slice();for(const poi of placed){const wr=worldRect(poi,world);for(let y=wr.y;y<wr.y+wr.height;y++)for(let x=wr.x;x<wr.x+wr.width;x++){const i=y*world.width+x;cells[i]=M.resolve(state,[...(world.cells[i].sources||[{name:'Cell',values:world.cells[i].values||{}}]),...M.sourcesFor(poi,state)]).values;}}
        const blocked=cells.map(v=>!!v[settings.blockedField]),costs=cells.map(v=>{const n=v[settings.costField];if(!Number.isFinite(n)||n<1)throw Error('Traversal costs must be at least 1');return n;}),byId=new Map(placed.map(p=>[p.id,worldRect(p,world)])),reserved=new Uint8Array(cells.length);
        for(const poi of byId.values())for(let y=poi.y;y<poi.y+poi.height;y++)for(let x=poi.x;x<poi.x+poi.width;x++)reserved[y*world.width+x]=1;
        const progression=Progression.validate(state,world,blocked,[...byId.values()],budget);
        const nodes=new Map(),reports=[];
        for(const link of state.connections){
          if(link.poiIds.some(id=>!byId.has(id))){if(link.optional){reports.push({id:link.id,omitted:true});continue;}throw Error('Required connection '+link.name+' references an omitted optional POI');}
          for(const [from,to]of edges(link,byId)){
            const a=byId.get(from),b=byId.get(to),distance=shortest(world,blocked,a,b,state.progression?.enabled?state.progression.movement==='diagonal':link.style==='path',budget);
            if(!Number.isFinite(distance))throw Error('Unreachable POI: '+a.name+' → '+b.name);
            if(distance<(link.minDistance||0)||link.maxDistance!==undefined&&distance>link.maxDistance)throw Error(link.name+': shortest path is '+distance+' steps; required '+(link.minDistance||0)+'–'+(link.maxDistance??'unbounded'));
            if(!link.draw){reports.push({id:link.id,from,to,distance,cost:null,path:[]});continue;}
            const routeBlocked=blocked.map((v,i)=>v||!!reserved[i]||link.draw&&!!cells[i][settings.protectedField]);
            const result=route(world,routeBlocked,costs,a,b,link,settings.seed,budget);
            reports.push({id:link.id,from,to,distance,cost:result.cost,path:result.path});
            if(!link.draw)continue;
            const ensure=point=>{const id=point.x+','+point.y+','+link.width+','+link.height;if(!nodes.has(id))nodes.set(id,{...point,width:link.width,height:link.height,kind:link.style,foreground:link.foreground||'#d0b868',background:link.background||'',connectionIds:[],connections:new Set()});const n=nodes.get(id);n.kind=link.style;n.foreground=link.foreground||'#d0b868';n.background=link.background||'';if(!n.connectionIds.includes(link.id))n.connectionIds.push(link.id);return n;};
            result.path.forEach(ensure);for(let i=1;i<result.path.length;i++){const a=result.path[i-1],b=result.path[i],dx=Math.sign(b.x-a.x),dy=Math.sign(b.y-a.y);ensure(a).connections.add(`${dx},${dy}`);ensure(b).connections.add(`${-dx},${-dy}`);}
          }
        }
        const tiles=[...nodes.values()].map(n=>({...n,connections:[...n.connections].sort()}));
        // Different route lattices must not silently replace each other's pieces.
        const occupied=new Map();for(const tile of tiles)for(let y=tile.y;y<tile.y+tile.height;y++)for(let x=tile.x;x<tile.x+tile.width;x++){const key=y*world.width+x;if(occupied.has(key)&&occupied.get(key)!==tile)throw Error('Overlapping connections need matching route piece dimensions');occupied.set(key,tile);}
        return {pois:placed,tiles,reports,omitted,attempts:attempt+1,seed:settings.seed,progression};
      }catch(error){last=error.message;if(last.includes('budget exhausted'))throw error;if(state.pois.every(p=>p.mode==='fixed'))throw error;}
    }
    throw Error('No solution found within '+settings.attempts+' placement attempts. This search limit does not prove impossibility. Review constraints or increase attempts for variable placements. Last constraint: '+last);
  }
  const api={plan,shortest,worldRect};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TerrasciiSemanticPlanner=api;
})(globalThis);
