const { test } = require('node:test');
const assert = require('node:assert/strict');
const m = require('../src/tile-model.js');
const bounds = { width: 4, height: 3, maps: 1 };
const symbols = { tree: m.symbol({ id: 'tree', glyph: '林', width: 2 }) };
const tile = { id: 'a', symbolId: 'tree', map: 0, x: 1, y: 1, width: 2, height: 1,
  style: { foreground: '#fff', background: '#123' }, semantic: { forest: 'oak' } };
const legacy = () => ({ version: 2, name: 'Forest', gridCols: 1, gridRows: 1, tileW: 4, tileH: 3, cellPx: 22,
  activeLayerIdx: 0, genPresets: [{name:'saved'}], generationState: {riverPairs:[],roadPairs:[]},
  layers: [{id:'terrain',name:'Terrain',visible:true,categories:[{name:'Trees',color:'#080',symbols:[{char:'T',name:'Oak | oak:70, hickory',color:'#090'}]}],
    maps:[['T ↑ ',' ∴≡ ','    ']],cellColors:{'0,0,0':'#123456'}}] });
test('graphemes keep combining marks, emoji sequences and flags intact', () => {
  for (const glyph of ['e\u0301','👩‍🌾','🇯🇵','林']) assert.equal(m.symbol({id:'x',glyph}).glyph,glyph);
  assert.throws(()=>m.symbol({id:'x',glyph:'ab'}));
  assert.throws(()=>m.symbol({id:'x',glyph:'\n'}));
});
test('wide placements own every covered cell and preserve source', () => {
  const source={placements:[]};
  const result=m.place(source,tile,bounds,symbols);
  assert.equal(source.placements.length,0);
  const occupied=m.occupancy(result,bounds,symbols);
  assert.equal(occupied.get('0,1,1'),'a'); assert.equal(occupied.get('0,2,1'),'a');
  assert.equal(occupied.size,2);
  assert.equal(m.removeAt(result,0,2,1,bounds,symbols).placements.length,0);
  assert.equal(result.placements.length,1);
});
test('collisions, boundaries, unknown symbols and duplicate IDs reject atomically', () => {
  const layer=m.place({placements:[]},tile,bounds,symbols);
  for(const edit of [{...tile,id:'b',x:2},{...tile,id:'b',x:3},{...tile,id:'b',map:1},
    {...tile,id:'b',width:0},{...tile,id:'b',symbolId:'missing'}, {...tile,x:0,y:0}]) {
    assert.throws(()=>m.place(layer,edit,bounds,symbols));
    assert.deepEqual(layer.placements,[tile]);
  }
});
test('rectangular footprints own all cells without crossing map boundaries', () => {
  const layer=m.place({placements:[]},{...tile,width:2,height:2},bounds,symbols);
  assert.equal(m.occupancy(layer,bounds,symbols).size,4);
  assert.throws(()=>m.place({placements:[]},{...tile,height:3},bounds,symbols));
});
test('v2 migration round-trips maps, colors, biome names, presets and routes', () => {
  const old=legacy(), before=JSON.stringify(old), project=m.fromLegacy(old);
  assert.equal(JSON.stringify(old),before);
  assert.deepEqual(m.toLegacy(m.deserialize(m.serialize(project))),old);
  assert.equal(project.layers[0].placements.length,4);
});
test('v1 maps migrate into a terrain layer', () => {
  const old=legacy(), layer=old.layers[0];
  const project=m.fromLegacy({...old,version:1,layers:undefined,...layer});
  assert.equal(project.layers[0].id,'terrain');
  assert.deepEqual(m.toLegacy(project).layers[0].maps,layer.maps);
});
test('rich styles, footprints and semantics survive v3 round-trip and reject lossy legacy export', () => {
  const project={version:3,gridCols:1,gridRows:1,tileW:4,tileH:3,symbols,layers:[{id:'terrain',placements:[tile]}]};
  assert.deepEqual(m.deserialize(m.serialize(project)),project);
  assert.throws(()=>m.toLegacy(project),/v3 format/);
  const invalid=structuredClone(project); invalid.layers[0].placements[0].symbolId='absent';
  assert.throws(()=>m.deserialize(JSON.stringify(invalid)));
});
test('migration refuses malformed rows rather than truncating user data', () => {
  const old=legacy(); old.layers[0].maps[0][0]='12345';
  assert.throws(()=>m.fromLegacy(old),/width/);
});

test('invalid rich metadata cannot enter persisted placements', () => {
  const project={version:3,gridCols:1,gridRows:1,tileW:4,tileH:3,symbols,layers:[{placements:[tile]}]};
  for (const invalid of [{...tile,style:[]},{...tile,style:{background:123}},{...tile,semantic:'forest'}]) {
    assert.throws(()=>m.serialize({...project,layers:[{placements:[invalid]}]}));
  }
  assert.throws(()=>m.symbol({id:'bad',glyph:'T',semantic:[]}));
});
test('annotations survive project round-trip and cannot be silently lost to legacy export',()=>{
  const project=m.fromLegacy(legacy());project.layers[0].labels=[{id:'label',map:0,x:0,y:0,width:4,height:1,text:'वन',foreground:'#ffffff',background:'',fontFamily:'serif',fontSize:18}];
  assert.equal(m.deserialize(m.serialize(project)).layers[0].labels[0].text,'वन');assert.throws(()=>m.toLegacy(project),/label|annotation/i);
});
test('font preferences reject malformed placement metadata',()=>{
  const project=m.fromLegacy(legacy());project.layers[0].placements[0].style.fontFamily=12;assert.throws(()=>m.validate(project));
});
