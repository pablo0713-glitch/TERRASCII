const {test}=require('node:test'),assert=require('node:assert/strict');
const terrain=require('../src/terrain-planner.js');
const entry=(id,width=1,height=1,extra={})=>({id,width,height,weight:1,lo:0,hi:100,disabled:false,...extra});
function check(plan,width,height,blocked=[]){
 const occupied=new Set();
 for(const p of plan.placements){assert(p.x>=0&&p.y>=0&&p.x+p.width<=width&&p.y+p.height<=height);for(let y=p.y;y<p.y+p.height;y++)for(let x=p.x;x<p.x+p.width;x++){const i=y*width+x;assert(!blocked[i]);assert(!occupied.has(i));occupied.add(i);}}
 return occupied;
}
test('seeded weighted generation repeats and retains distinct symbol identities',()=>{
 const options={width:8,height:8,entries:[entry('oak'),entry('pine')],seed:123};
 const a=terrain.plan(options),b=terrain.plan(options);assert.deepEqual(a,b);assert.notDeepEqual(a,terrain.plan({...options,seed:124}));
 assert.deepEqual(new Set(a.placements.map(p=>p.id)),new Set(['oak','pine']));assert.equal(check(a,8,8).size,64);
});
test('large weighted footprints never overlap and leave explicit boundary remainders',()=>{
 const plan=terrain.plan({width:5,height:3,entries:[entry('wide',2,1)]});
 assert.equal(plan.placements.length,6);assert.equal(plan.unfilled,3);assert.equal(check(plan,5,3).size,12);
});
test('skip protects every occupied cell, including against a larger footprint',()=>{
 const blocked=Array(25).fill(false);blocked[12]=true;
 const plan=terrain.plan({width:5,height:5,entries:[entry('large',2,2),entry('small')],blocked,coherence:3});
 assert.equal(plan.protectedCells,1);assert.equal(check(plan,5,5,blocked).size,24);assert.equal(plan.unfilled,0);
});
test('Perlin uses compatible smaller variants to fill borders without clipping',()=>{
 const plan=terrain.plan({width:5,height:3,mode:'perlin',entries:[entry('large',2,2),entry('small')],noise:Array(15).fill(50)});
 assert(plan.placements.some(p=>p.id==='large'));assert(plan.placements.some(p=>p.id==='small'));
 assert.equal(check(plan,5,3).size,15);assert.equal(plan.unfilled,0);
});
test('Perlin footprints stay inside their region and uncovered bands remain explicit clears',()=>{
 const entries=[entry('low',2,1,{lo:0,hi:40}),entry('high',1,1,{lo:60,hi:100})];
 const plan=terrain.plan({width:5,height:1,mode:'perlin',entries,noise:[20,20,50,80,80],allowGaps:true});
 assert.deepEqual(plan.placements.map(p=>[p.id,p.x]),[['low',0],['high',3],['high',4]]);assert.deepEqual(plan.clears,[{x:2,y:0}]);
});
test('coherence smooths intent before packing and cannot change protected cells',()=>{
 const blocked=Array(36).fill(false);blocked[14]=true;
 const plan=terrain.plan({width:6,height:6,entries:[entry('a',2,2),entry('b')],blocked,coherence:10});
 check(plan,6,6,blocked);assert.equal(plan.protectedCells,1);
});
test('invalid and disabled settings reject without touching inputs',()=>{
 const options={width:4,height:4,entries:[entry('a',2,2,{weight:0})]};const before=JSON.stringify(options);
 assert.throws(()=>terrain.plan(options),/zero/);assert.equal(JSON.stringify(options),before);
 assert.throws(()=>terrain.plan({...options,entries:[entry('a',0,1)]}),/footprint/);
 assert.throws(()=>terrain.plan({...options,entries:[entry('a'),entry('a')]}),/identity/);
 assert.throws(()=>terrain.plan({width:2,height:2,mode:'perlin',entries:[entry('a',1,1,{disabled:true})],noise:[0,0,0,0]}),/bands/);
});
test('large symbol collections support small positive relative weights',()=>{
 const plan=terrain.plan({width:8,height:8,entries:Array.from({length:1000},(_,i)=>entry('s'+i,1,1,{weight:0.1}))});
 assert.equal(plan.placements.length,64);check(plan,8,8);
});
