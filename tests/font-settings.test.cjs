const {test}=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs');
const fonts=require('../src/font-settings.js');
const fixture=()=>({selected:'local-0123456789abcdef01234567',systemFamily:'',fitGlyphs:true,localFonts:[{id:'local-0123456789abcdef01234567',name:'Fixture.ttf',data:Buffer.from([0,1,0,0,0,0,0,0]).toString('base64')}]});
test('old projects default to the standard map font',()=>{
 assert.deepEqual(fonts.validate(),fonts.defaults());assert.equal(fonts.stack(fonts.defaults()),"'JetBrains Mono', monospace");
});
test('embedded font settings round-trip without changing data or the selected identity',()=>{
 const input=fixture(),saved=fonts.validate(input);assert.equal(saved.localFonts[0].format,'truetype');
 assert.deepEqual(fonts.validate(JSON.parse(JSON.stringify(saved))),saved);
 assert.match(fonts.stack(saved),/Terrascii-local-/);
});
test('invalid selections, CSS-like system names, data and duplicate assets reject',()=>{
 for(const patch of [{selected:'missing'},{selected:'system',systemFamily:''},{systemFamily:'x;url(bad)'},{fitGlyphs:'yes'},{localFonts:null}])assert.throws(()=>fonts.validate({...fixture(),...patch}));
 for(const data of ['bad!',Buffer.from('not a font').toString('base64')]){
  const input=fixture();input.localFonts[0].data=data;assert.throws(()=>fonts.validate(input));
 }
 const input=fixture();input.localFonts.push({...input.localFonts[0]});assert.throws(()=>fonts.validate(input),/duplicate/);
});
const path='/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf';
test('real system font data passes the bounded container validation',{skip:!fs.existsSync(path)},()=>{
 const input=fixture();input.localFonts[0].data=fs.readFileSync(path).toString('base64');
 assert.equal(fonts.validate(input).localFonts[0].format,'truetype');
});

test('font size and asset count limits are enforced',()=>{
 assert.throws(()=>fonts.bytes(Buffer.alloc(fonts.MAX_FONT_BYTES+1).toString('base64')));
 const input=fixture();input.localFonts=Array.from({length:5},(_,i)=>({...input.localFonts[0],id:'local-'+String(i).padStart(24,'0')}));
 assert.throws(()=>fonts.validate(input),/four/);
});
