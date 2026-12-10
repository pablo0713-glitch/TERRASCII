/* Exact cell selections; stored metadata remains ordinary rectangular regions. */
(function(root){
 'use strict';
 const key=(r,c)=>r+','+c;
 function line(a,b){let x=a.c,y=a.r,dx=Math.abs(b.c-x),sx=x<b.c?1:-1,dy=-Math.abs(b.r-y),sy=y<b.r?1:-1,error=dx+dy;const out=[];while(true){out.push(key(y,x));if(x===b.c&&y===b.r)return out;const e=2*error;if(e>=dy){error+=dy;x+=sx;}if(e<=dx){error+=dx;y+=sy;}}}
 function rectangle(a,b){const out=[];for(let r=Math.min(a.r,b.r);r<=Math.max(a.r,b.r);r++)for(let c=Math.min(a.c,b.c);c<=Math.max(a.c,b.c);c++)out.push(key(r,c));return out;}
 function combine(base,stroke,operation){const out=new Set(operation==='replace'?[]:base);for(const cell of new Set(stroke)){if(operation==='remove')out.delete(cell);else if(operation==='toggle'&&out.has(cell))out.delete(cell);else out.add(cell);}return [...out];}
 function bounds(cells,mi){if(!cells.length)return null;const points=cells.map(k=>k.split(',').map(Number));return {mi,r0:Math.min(...points.map(p=>p[0])),c0:Math.min(...points.map(p=>p[1])),r1:Math.max(...points.map(p=>p[0])),c1:Math.max(...points.map(p=>p[1])),cells:[...cells]};}
 function regions(cells,map){const rows=new Map();for(const cell of new Set(cells)){const [r,c]=cell.split(',').map(Number);if(!rows.has(r))rows.set(r,[]);rows.get(r).push(c);}const out=[],previous=new Map();for(const r of [...rows.keys()].sort((a,b)=>a-b)){const cols=rows.get(r).sort((a,b)=>a-b);for(let i=0;i<cols.length;){const x=cols[i];let end=x;while(++i<cols.length&&cols[i]===end+1)end=cols[i];const k=x+','+(end-x+1),old=previous.get(k);if(old&&old.y+old.height===r)old.height++;else{const rect={map,x,y:r,width:end-x+1,height:1};out.push(rect);previous.set(k,rect);}}}return out;}
 const api={line,rectangle,combine,bounds,regions};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TerrasciiSelection=api;
})(globalThis);
