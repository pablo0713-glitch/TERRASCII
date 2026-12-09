const {test}=require('node:test');
const assert=require('node:assert/strict');
const packs=require('../src/symbol-packs.js');
const model=require('../src/tile-model.js');
test('CP437 includes every non-NUL display position, with graphical control conventions',()=>{
  const cp=packs.find(p=>p.id==='cp437').symbols;
  assert.equal(cp.length,255);
  assert.deepEqual(cp.map(s=>s.byte),Array.from({length:255},(_,i)=>i+1));
  for(const [byte,glyph] of [[1,'☺'],[31,'▼'],[65,'A'],[127,'⌂'],[176,'░'],[179,'│'],[196,'─'],[219,'█'],[255,'\u00a0']])assert.equal(cp.find(s=>s.byte===byte).glyph,glyph);
});
test('packs contain printable graphemes and unique stable IDs with explicit footprints',()=>{
  const ids=new Set();
  for(const pack of packs) for(const symbol of pack.symbols){
    assert(!ids.has(symbol.id));ids.add(symbol.id);
    assert.equal(model.symbol(symbol).glyph,symbol.glyph);
  }
  assert.equal(packs.find(p=>p.id==='ascii').symbols.length,95);
  assert.equal(packs.find(p=>p.id==='braille').symbols.length,256);
  assert.equal(packs.find(p=>p.id==='samples').symbols.find(s=>s.glyph==='林').width,2);
});
test('geometry pack covers box-drawing, blocks, shading and arrows',()=>{
  const glyphs=new Set(packs.find(p=>p.id==='geometry').symbols.map(s=>s.glyph));
  for(const glyph of ['─','│','┌','╬','░','▒','▓','█','▀','▄','↑','↔','◆'])assert(glyphs.has(glyph));
});
