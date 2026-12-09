/* Deterministic connected routes on a rectangular placement lattice. */
(function(root){
 function plan({width,height,pieceWidth=1,pieceHeight=1,mapWidth=width,mapHeight=height,pairs=[],blocked=[],seed=99,meander=0}){
  for(const n of [width,height,pieceWidth,pieceHeight,mapWidth,mapHeight])if(!Number.isSafeInteger(n)||n<1)throw Error('Invalid route dimensions');
  if(width*height>1000000||width%mapWidth||height%mapHeight||mapWidth%pieceWidth||mapHeight%pieceHeight)throw Error('Route piece dimensions must divide each map width and height');
  if(!Array.isArray(pairs)||pairs.length>100||!Array.isArray(blocked)||blocked.length&&blocked.length!==width*height||!Number.isFinite(meander)||meander<0||meander>20||!Number.isInteger(seed))throw Error('Invalid route settings');
  const w=width/pieceWidth,h=height/pieceHeight,mask=new Uint8Array(w*h),nodes=new Map();
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)for(let dy=0;dy<pieceHeight;dy++)for(let dx=0;dx<pieceWidth;dx++)if(blocked[(y*pieceHeight+dy)*width+x*pieceWidth+dx])mask[y*w+x]=1;
  const jitter=i=>{let n=(i^seed)>>>0;n=Math.imul(n^(n>>>16),0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967296;};
  for(const pair of pairs){
   const point=p=>{if(!p||!Number.isInteger(p.wx)||!Number.isInteger(p.wy)||p.wx<0||p.wy<0||p.wx>=width||p.wy>=height)throw Error('Route endpoint is outside the world');return Math.floor(p.wy/pieceHeight)*w+Math.floor(p.wx/pieceWidth);};
   const start=point(pair.src),goal=point(pair.dst);if(mask[start]||mask[goal])throw Error('Route endpoint is occupied in Skip mode');
   const diagonal=['path','stream'].includes(pair.type),steps=diagonal?[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]:[[1,0],[-1,0],[0,1],[0,-1]];
   const heuristic=i=>{const dx=Math.abs(i%w-goal%w),dy=Math.abs(Math.floor(i/w)-Math.floor(goal/w));return diagonal?Math.max(dx,dy)+(Math.SQRT2-1)*Math.min(dx,dy):dx+dy;};
   const heap=[],distance=new Float64Array(w*h).fill(Infinity),parent=new Int32Array(w*h).fill(-1);
   const push=item=>{let i=heap.length;heap.push(item);while(i){let p=(i-1)>>1;if(heap[p].f<=item.f)break;heap[i]=heap[p];i=p;}heap[i]=item;};
   const pop=()=>{const first=heap[0],last=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let c=i*2+1;if(c+1<heap.length&&heap[c+1].f<heap[c].f)c++;if(heap[c].f>=last.f)break;heap[i]=heap[c];i=c;}heap[i]=last;}return first;};
   distance[start]=0;push({i:start,g:0,f:heuristic(start)});
   while(heap.length){const current=pop(),i=current.i;if(current.g!==distance[i])continue;if(i===goal)break;const x=i%w,y=Math.floor(i/w);
    for(const [dx,dy]of steps){const nx=x+dx,ny=y+dy,j=ny*w+nx;if(nx<0||ny<0||nx>=w||ny>=h||mask[j]||dx&&dy&&(mask[y*w+nx]||mask[ny*w+x]))continue;
     const cost=current.g+(dx&&dy?Math.SQRT2:1)+jitter(j)*meander*.15;if(cost<distance[j]){distance[j]=cost;parent[j]=i;push({i:j,g:cost,f:cost+heuristic(j)});}
    }
   }
   if(!Number.isFinite(distance[goal]))throw Error('No connected route can reach the destination');
   const path=[];for(let i=goal;i!==-1;i=parent[i]){path.push(i);if(i===start)break;}path.reverse();
   const ensure=i=>{if(!nodes.has(i))nodes.set(i,{x:i%w*pieceWidth,y:Math.floor(i/w)*pieceHeight,width:pieceWidth,height:pieceHeight,kind:pair.type,connections:new Set()});const node=nodes.get(i);node.kind=pair.type;return node;};
   for(const i of path)ensure(i);for(let k=1;k<path.length;k++){const a=path[k-1],b=path[k],dx=b%w-a%w,dy=Math.floor(b/w)-Math.floor(a/w);ensure(a).connections.add(`${dx},${dy}`);ensure(b).connections.add(`${-dx},${-dy}`);}
  }
  return [...nodes.values()].map(node=>({...node,connections:[...node.connections].sort()}));
 }
 const api={plan};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TerrasciiRoutes=api;
})(globalThis);
