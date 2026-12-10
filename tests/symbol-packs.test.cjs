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
test('all requested graphical categories have substantial assigned Unicode coverage',()=>{
  const examples={arrows:'⟶',math:'⨌',numbers:'⑳',currency:'₿',stars:'✦',check:'✓',punctuation:'…',shapes:'⬟',technical:'⌘',greek:'Ω',music:'𝄞',zodiac:'♑',brackets:'⟦',misc:'☯',weather:'☔',hands:'☞',letters:'🄰',signs:'⚠',boxdrawing:'╬',games:'🂡','arrows-more':'➜',hearts:'♥',faces:'😀',time:'🕛',keyboard:'⌫',units:'℃',superscripts:'₉',spaces:'\u2003',religion:'☸',alchemy:'🜁',ornaments:'❦',objects:'✂',cjk:'林',latin:'Ǽ'};
  assert.equal(packs.filter(p=>p.group==='unicode').length,34);
  for(const [category,glyph]of Object.entries(examples)){
    const pack=packs.find(p=>p.id==='unicode-'+category);assert(pack,category);
    assert(pack.symbols.length>=30,category);assert(pack.symbols.some(s=>s.glyph===glyph),`${category} missing ${glyph}`);
    for(const symbol of pack.symbols){assert(!/[\p{C}\p{M}]/u.test(symbol.glyph),symbol.name);assert(symbol.name&&!symbol.name.startsWith('Unnamed'));}
  }
  assert(new Set(packs.flatMap(p=>p.symbols.map(s=>s.glyph))).size>11000);
});
test('new collection footprints account for wide glyphs without changing existing pack defaults',()=>{
  assert.equal(packs.find(p=>p.id==='unicode-cjk').symbols.find(s=>s.glyph==='林').width,2);
  assert.equal(packs.find(p=>p.id==='unicode-faces').symbols.find(s=>s.glyph==='😀').width,2);
  assert.equal(packs.find(p=>p.id==='unicode-greek').symbols.find(s=>s.glyph==='Ω').width,1);
  assert.equal(packs.find(p=>p.id==='geometry').symbols.find(s=>s.glyph==='─').width,1);
  assert.equal(packs.find(p=>p.id==='cp437').symbols.find(s=>s.byte===179).id,'cp437-179');
});
test('spacing collection separates real spacing from control pictures and excludes standalone format controls',()=>{
  const glyphs=new Set(packs.find(p=>p.id==='unicode-spaces').symbols.map(s=>s.glyph));
  for(const glyph of [' ','\u00a0','\u2003','\u202f','\u3000','␀','␠'])assert(glyphs.has(glyph));
  for(const glyph of ['\u0000','\n','\u200b','\u200d','\u202e','\u2066','\u0301'])assert(!glyphs.has(glyph));
});
