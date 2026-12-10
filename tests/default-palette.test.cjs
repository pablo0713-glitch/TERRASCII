const {test}=require('node:test'),assert=require('node:assert/strict');
const packs=require('../src/symbol-packs.js'),defaults=require('../src/default-palette.js'),model=require('../src/tile-model.js');
test('terrain defaults use library identities, complete graphemes and distinct symbols and saved library footprints',()=>{
  const categories=defaults.create(packs),library=new Map(packs.flatMap(p=>p.symbols.map(s=>[s.id,s]))),ids=new Set(),glyphs=new Set();
  assert.deepEqual(categories.map(c=>c.name),['Land','Water','Elevation','Vegetation','Features','Empty']);
  for(const cat of categories)for(const sym of cat.symbols){assert(!ids.has(sym.id));ids.add(sym.id);assert(!glyphs.has(sym.char));glyphs.add(sym.char);assert.equal(library.get(sym.libraryId).glyph,sym.char);assert.equal(model.symbol({...sym,glyph:sym.char}).glyph,sym.char);assert.equal(sym.width,library.get(sym.libraryId).width);assert.equal(sym.height,library.get(sym.libraryId).height);assert.equal(sym.semantic.mapCategory,cat.name.toLowerCase());}
  assert.equal(glyphs.size,49);
});
test('defaults are repeatable independent copies and include recognizable terrain landmarks',()=>{
  const a=defaults.create(packs),b=defaults.create(packs);assert.deepEqual(a,b);a[0].symbols[0].name='Edited';assert.equal(b[0].symbols[0].name,'Grassland');
  const glyphs=new Set(b.flatMap(c=>c.symbols.map(s=>s.char)));for(const glyph of ['.','░','≈','═','║','▲','⛰','🌳','🌲','🌵','⚑','⚠','⌂','⛺'])assert(glyphs.has(glyph));
});
