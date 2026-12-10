const {test}=require('node:test'),assert=require('node:assert/strict'),M=require('../src/metadata-model.js');
const area={width:18,height:18,maps:2};
test('typed user fields, generic shorthand and legacy weighted forests share a canonical model',()=>{
 const state=M.defaults();state.fields.push({key:'ownership.faction',type:'text'},{key:'quest.tags',type:'list',merge:'union',default:[]});const defs=M.fields(state.fields);
 assert.deepEqual(M.parse('North | ownership.faction="A; B"; movement.cost=2; ecology.trees={"oak":70,"pine":30}',defs).values,{'ownership.faction':'A; B','movement.cost':2,'ecology.trees':{oak:70,pine:30}});
 assert.deepEqual(M.parse('Forest | oak:70, pine',defs).values['ecology.trees'],{oak:70,pine:30});
 assert.throws(()=>M.parse('movement.cost="slow"',defs));assert.throws(()=>M.parse('typo.field=3',defs));assert.throws(()=>M.parse('ecology.trees={"oak":20}',defs));
});
test('resolution preserves provenance and supports explicit override, union, sum and conflicts',()=>{
 const state=M.defaults();state.fields.push({key:'owner',type:'text',merge:'error'},{key:'tags',type:'list',merge:'union',default:[]},{key:'score',type:'number',merge:'sum',default:1});state.fields=M.fields(state.fields);
 const result=M.resolve(state,[{name:'region',values:{'movement.cost':4,tags:['a'],score:2}},{name:'cell',values:{'movement.cost':2,tags:['a','b'],score:3}}]);
 assert.equal(result.values['movement.cost'],2);assert.deepEqual(result.values.tags,['a','b']);assert.equal(result.values.score,6);assert.equal(result.provenance['movement.cost'].at(-1).source,'cell');
 assert.throws(()=>M.resolve(state,[{name:'a',values:{owner:'north'}},{name:'b',values:{owner:'south'}}]),/conflict/);
 state.fields.push({key:'details',type:'object',merge:'error'});assert.deepEqual(M.resolve(state,[{name:'a',values:{details:{a:1,b:2}}},{name:'b',values:{details:{b:2,a:1}}}]).values.details,{b:2,a:1});
});
test('metadata layers and templates validate rectangles, reference integrity and weighted modes',()=>{
 const state=M.defaults();state.enabled=true;state.layers=[{id:'ownership',name:'Ownership',kind:'metadata',enabled:true,visible:false,color:'#112233',priority:2,regions:[{id:'forest',name:'Forest',map:0,x:1,y:1,width:2,height:2,templateIds:['rough'],values:{'encounter.table':{wolf:3,merchant:1}}}]}];
 const parsed=M.normalize(state,area);assert.equal(M.resolve(parsed,M.regionSources(parsed,0,1,1)).values['movement.cost'],4);assert.equal(M.regionSources(parsed,1,1,1).length,0);
 const invalid=M.copy(state);invalid.layers[0].regions[0].width=20;assert.throws(()=>M.normalize(invalid,area));invalid.layers[0].regions[0].width=2;invalid.layers[0].regions[0].templateIds=['missing'];assert.throws(()=>M.normalize(invalid,area));
});
test('metadata rejects prototype keys, non-finite values and incompatible merge policies',()=>{
 assert.throws(()=>M.key('owner.__proto__.x'));assert.throws(()=>M.values(JSON.parse('{"__proto__":{}}'),M.fields(M.defaults().fields)));
 assert.throws(()=>M.fieldValue({key:'x',type:'number'},Infinity));assert.throws(()=>M.fields([{key:'x',type:'weighted',merge:'sum'}]));
});
