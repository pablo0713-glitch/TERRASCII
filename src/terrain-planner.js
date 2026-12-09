/* Pure, deterministic planning. The editor applies a complete plan only after validation. */
(function(root) {
  function random(seed) { let value=seed|0; return () => {value=(Math.imul(value,1664525)+1013904223)|0;return (value>>>0)/4294967296;}; }
  function plan({width,height,entries,blocked=[],mode='weighted',seed=42,noise=[],coherence=0,allowGaps=false}) {
    if (!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>64||height>64) throw new Error('Invalid map dimensions');
    if (!['weighted','perlin'].includes(mode)||!Number.isFinite(seed)||!Number.isInteger(coherence)||coherence<0||coherence>10) throw new Error('Invalid generation parameters');
    if (!Array.isArray(entries)||!entries.length) throw new Error('Choose generation symbols');
    const ids=new Set();
    entries.forEach(entry=>{
      if (typeof entry.id!=='string'||!entry.id||ids.has(entry.id)) throw new Error('Missing or duplicate symbol identity');
      ids.add(entry.id);
      if (![entry.width,entry.height].every(n=>Number.isInteger(n)&&n>=1&&n<=64)) throw new Error('Invalid symbol footprint');
      if (mode==='weighted' && (!Number.isFinite(entry.weight)||entry.weight<0)) throw new Error('Invalid symbol weight');
      if (mode==='perlin' && (![entry.lo,entry.hi].every(n=>Number.isFinite(n)&&n>=0&&n<=100)||entry.lo>entry.hi)) throw new Error('Invalid Perlin band');
    });
    const active=entries.map((entry,index)=>({...entry,index})).filter(entry=>mode==='weighted'?entry.weight>0:!entry.disabled&&entry.hi>entry.lo);
    if (!active.length) throw new Error(mode==='weighted'?'All symbol weights are zero':'No enabled Perlin bands');
    if (mode==='perlin' && (noise.length!==width*height||Array.from(noise).some(n=>!Number.isFinite(n)||n<0||n>100))) throw new Error('Invalid noise field');
    const rng=random(seed), field=new Int32Array(width*height);field.fill(-1);
    const bands=[...active].sort((a,b)=>a.lo-b.lo||a.index-b.index);
    let total=0;const cdf=active.map(entry=>({entry,limit:(total+=entry.weight||0)}));
    if(mode==='weighted'&&!Number.isFinite(total))throw new Error('Total weight is too large');
    function weighted(pool) {
      if(pool===active){const n=rng()*total;let lo=0,hi=cdf.length-1;while(lo<hi){const mid=(lo+hi)>>1;if(n<cdf[mid].limit)hi=mid;else lo=mid+1;}return cdf[lo].entry;}
      const sum=pool.reduce((n,entry)=>n+entry.weight,0),n=rng()*sum;let cursor=0;
      return pool.find(entry=>(cursor+=entry.weight)>n)||pool.at(-1);
    }
    for(let i=0;i<field.length;i++) {
      if(blocked[i])continue;
      if(mode==='weighted')field[i]=weighted(active).index;
      else {
        const n=noise[i];let match=bands.find(entry=>n>=entry.lo&&n<=entry.hi);
        if(!match&&!allowGaps)match=bands.reduce((best,entry)=>Math.min(Math.abs(n-entry.lo),Math.abs(n-entry.hi))<Math.min(Math.abs(n-best.lo),Math.abs(n-best.hi))?entry:best);
        if(match)field[i]=match.index;
      }
    }
    // Smooth symbol intentions before packing; never rewrite part of a placed tile.
    for(let pass=0;pass<coherence;pass++){
      const next=field.slice();
      for(let y=0;y<height;y++)for(let x=0;x<width;x++){
        const i=y*width+x;if(blocked[i])continue;
        const counts=new Map();
        for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
          const nx=x+dx,ny=y+dy;if((!dx&&!dy)||nx<0||ny<0||nx>=width||ny>=height||blocked[ny*width+nx])continue;
          const id=field[ny*width+nx];counts.set(id,(counts.get(id)||0)+1);
        }
        for(const [id,count]of counts)if(count>=5){next[i]=id;break;}
      }
      field.set(next);
    }
    const claimed=Uint8Array.from({length:field.length},(_,i)=>blocked[i]?1:0);
    const placements=[],clears=[];let covered=0,protectedCells=0;
    for(const cell of claimed)protectedCells+=cell;
    function fits(entry,x,y,intent){
      if(x+entry.width>width||y+entry.height>height)return false;
      for(let dy=0;dy<entry.height;dy++)for(let dx=0;dx<entry.width;dx++){
        const i=(y+dy)*width+x+dx;if(claimed[i] || mode==='perlin'&&field[i]!==intent)return false;
      }
      return true;
    }
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const i=y*width+x;if(claimed[i])continue;
      const intent=field[i];
      if(intent<0){claimed[i]=1;clears.push({x,y});covered++;continue;}
      const preferred=entries[intent];let chosen=preferred;
      if(!fits(preferred,x,y,intent)){
        const pool=active.filter(entry=>fits(entry,x,y,intent)&&(mode==='weighted'||entry.lo<=preferred.lo&&entry.hi>=preferred.hi));
        chosen=pool.length?(mode==='weighted'?weighted(pool):pool.sort((a,b)=>a.lo-b.lo||a.index-b.index)[0]):null;
      }
      if(!chosen)continue;
      placements.push({id:chosen.id,x,y,width:chosen.width,height:chosen.height});
      for(let dy=0;dy<chosen.height;dy++)for(let dx=0;dx<chosen.width;dx++)claimed[(y+dy)*width+x+dx]=1;
      covered+=chosen.width*chosen.height;
    }
    return {placements,clears,covered,protectedCells,unfilled:width*height-protectedCells-covered};
  }
  const api=Object.freeze({random,plan});
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TerrasciiTerrain=api;
})(globalThis);
