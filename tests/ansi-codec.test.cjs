const {test}=require('node:test'),assert=require('node:assert/strict');
const ansi=require('../src/ansi-codec.js'),esc='\x1b[';
test('SGR true color, indexed color, basic brightness and reset are parsed',()=>{
 const art=ansi.parse(esc+'38;2;12;34;56;48;5;59mA'+esc+'0mB');
 assert.equal(art.rows[0][0].foreground,'#0c2238');assert.equal(art.rows[0][0].background,'#5f5f5f');
 assert.equal(art.rows[0][1].foreground,'#dddddd');
 const bright=ansi.parse(esc+'1;31mA'+esc+'22mB'+esc+'94mC');
 assert.equal(bright.rows[0][0].foreground,'#ff0000');assert.equal(bright.rows[0][1].foreground,'#800000');assert.equal(bright.rows[0][2].foreground,'#0000ff');assert(bright.boldUsed);
});
test('width accounting preserves combining marks, CJK and tab stops',()=>{
 assert.equal(ansi.terminalWidth('e\u0301'),1);assert.equal(ansi.terminalWidth('林'),2);
 for(const glyph of ['👩‍🌾','\ud800','\u0301','\u200b'])assert.equal(ansi.terminalWidth(glyph),null);
 const art=ansi.parse('林\tA\r\nB\r\n');assert.equal(art.width,9);assert.equal(art.height,2);
 assert.equal(art.rows[0].at(-1).x,8);assert.equal(art.rows[1].at(-1).x,8);
});
test('unsupported terminal commands, controls and malformed colors reject',()=>{
 for(const source of [esc+'2Jx',esc+'4mx',esc+'7mx','A\rB','A\x07',esc+'38;5;256mx',esc+'38;2;1;2mx',esc+'38;2;256;0;0mx','\x1b]0;title\x07'])assert.throws(()=>ansi.parse(source));
});
test('CP437 high bytes round-trip while controls remain controls',()=>{
 const source=ansi.decode(new Uint8Array([0x1b,0x5b,0x33,0x31,0x6d,0xdb]),'cp437');
 const parsed=ansi.parse(source);assert.equal(parsed.rows[0][0].glyph,'█');
 const encoded=ansi.encode(parsed.rows,{encoding:'cp437',mode:'16'});assert(encoded.bytes.includes(0xdb));
 assert.equal(ansi.parse(ansi.decode(encoded.bytes,'cp437')).rows[0][0].glyph,'█');
 assert.throws(()=>ansi.decode(new Uint8Array([0xdb]),'utf8'));
 assert.throws(()=>ansi.parse(ansi.decode(new Uint8Array([1]),'cp437')));
});
test('true-color export round-trips RGB, shading, and wide placements',()=>{
 const rows=[[{glyph:'林',width:2,foreground:'#aaff88',background:'#23452d'},{glyph:'░',width:1,foreground:'#123456',background:'#abcdef'}]];
 const encoded=ansi.encode(rows);assert(encoded.output.endsWith(esc+'0m'));
 const art=ansi.parse(ansi.decode(encoded.bytes));assert.equal(art.width,3);
 assert.equal(art.rows[0][0].width,2);assert.equal(art.rows[0][1].foreground,'#123456');assert.equal(art.rows[0][1].background,'#abcdef');
});
test('16/256 output quantizes explicitly and incompatible encodings reject',()=>{
 const row=[[{glyph:'A',width:1,foreground:'#123456',background:'#234567'}]];
 for(const mode of ['16','256']){const out=ansi.encode(row,{mode});assert(out.approximated>0);assert.equal(ansi.parse(out.output).width,1);}
 assert.throws(()=>ansi.encode([[{...row[0][0],glyph:'林',width:2}]],{encoding:'cp437'}));
 assert.throws(()=>ansi.encode([[{...row[0][0],width:2}]]));
});

test('ragged rows pad with explicit defaults and input limits reject oversized art',()=>{
 const art=ansi.parse('AB\nC',{foreground:'#112233',background:'#445566'});
 assert.equal(art.rows[1][1].glyph,' ');assert.equal(art.rows[1][1].background,'#445566');
 assert.throws(()=>ansi.parse('A'.repeat(1001)),/size limit/);
 assert.throws(()=>ansi.decode(new Uint8Array(ansi.MAX_BYTES+1)),/2 MiB/);
});
