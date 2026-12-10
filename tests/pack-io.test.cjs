const {test}=require('node:test'), assert=require('node:assert/strict');
const io=require('../src/pack-io.js');
const packs=require('../src/symbol-packs.js');
const fixture=()=>({format:'terrascii-symbol-pack',version:1,id:'japanese-map',name:'Japanese map',language:'ja',fontFamily:'Example Font',symbols:[{id:'grove',glyph:'林',name:'Grove',width:2,height:1,foreground:'#99dd88',background:'#23452d',tags:['forest','trees'],semantic:{biomeData:{oak:70,pine:30}}}]});
test('text import segments graphemes, deduplicates, and reports skipped material',()=>{
 const {pack,report}=io.parseText('日本日 e\u0301 👩‍🌾\n\0',{name:'Examples',width:2});
 assert.deepEqual(pack.symbols.map(s=>s.glyph),['日','本','e\u0301','👩‍🌾']);
 assert.equal(report.duplicates,1);assert.equal(report.invalid,1);assert.equal(report.accepted,4);
 assert(pack.symbols.every(s=>s.width===2));
});
test('JSON round-trip preserves IDs, language, dimensions, colors and semantic/font metadata',()=>{
 const pack=io.normalize(fixture());
 assert.deepEqual(io.normalize(io.toJSON(pack)),pack);
 assert.equal(pack.symbols[0].id,'custom-japanese-map:grove');
 assert.equal(pack.language,'ja');
 assert.equal(pack.symbols[0].semantic.biomeData.oak,70);
});
test('all bundled packs export as valid independent custom packs',()=>{
 for(const pack of packs){const imported=io.normalize(io.toJSON(pack));assert.equal(imported.symbols.length,pack.symbols.length);}
});
test('invalid metadata, graphemes, IDs, footprints and duplicate identities reject the whole pack',()=>{
 for(const patch of [{glyph:'ab'},{glyph:'\n'},{glyph:'\u200b'},{glyph:'\u0301'},{width:0},{height:1.5},{background:'url(bad)'},{semantic:[]},{tags:[123]},{id:'bad id'}]){
   const input=fixture();input.symbols.push({...input.symbols[0],id:'second',...patch});assert.throws(()=>io.normalize(input));
 }
 const duplicate=fixture();duplicate.symbols.push({...duplicate.symbols[0]});assert.throws(()=>io.normalize(duplicate),/Duplicate/);
 assert.throws(()=>io.parseJSON('{no}'),/JSON/);
 assert.throws(()=>io.parseText(' \n\t\0'),/No usable/);
});
test('invalid UTF-8 is rejected and BOM is decoded normally',()=>{
 assert.throws(()=>io.decodeUTF8(new Uint8Array([0xff,0xfe])),/UTF-8/);
 assert.equal(io.decodeUTF8(new Uint8Array([0xef,0xbb,0xbf,0x41])),'A');
 assert.throws(()=>io.decodeUTF8(new Uint8Array(io.MAX_BYTES+1)),/5 MiB/);
});
test('same glyph with distinct IDs preserves intentional JSON variants',()=>{
 const input=fixture();input.symbols.push({...input.symbols[0],id:'other',name:'Other grove'});
 assert.equal(io.normalize(input).symbols.length,2);
});

test('large text imports stop at the documented symbol limit',()=>{
 const source=Array.from({length:io.MAX_SYMBOLS+1},(_,i)=>String.fromCodePoint(0x4e00+i)).join('');
 assert.throws(()=>io.parseText(source),/10,000/);
});

test('pack font preference is inherited unless a symbol selects its own font',()=>{
  const pack=io.normalize({format:'terrascii-symbol-pack',version:1,id:'fonts',name:'Fonts',fontFamily:'serif',symbols:[{id:'a',glyph:'A'},{id:'b',glyph:'B',fontFamily:'monospace'}]});
  assert.equal(pack.symbols[0].fontFamily,'serif');assert.equal(pack.symbols[1].fontFamily,'monospace');
});
test('manual Unicode accepts pasted graphemes and hexadecimal scalar sequences',()=>{
  for(const value of ['U+1F332','0x1f332','1F332'])assert.equal(io.parseUnicode(value,'codepoints'),'🌲');
  assert.equal(io.parseUnicode('U+0065, U+0301','codepoints'),'é');
  assert.equal(io.parseUnicode('1F469 200D 1F33E','codepoints'),'👩‍🌾');
  assert.equal(io.parseUnicode('👩‍🌾'),'👩‍🌾');assert.equal(io.parseUnicode('E000','codepoints'),'\ue000');
  assert.equal(io.parseUnicode('0020','codepoints'),' ');
});
test('manual Unicode rejects malformed scalars, controls, invisible formats and multiple graphemes',()=>{
  for(const value of ['U+110000','U+D800','U+ZZZZ','-1','65 66','U+000A','U+200D','U+202E','U+0301',''])assert.throws(()=>io.parseUnicode(value,'codepoints'),value);
  for(const value of ['\ud800','two','\n','\u200b'])assert.throws(()=>io.parseUnicode(value),value);
  assert.throws(()=>io.parseUnicode('A','unknown'));
});
