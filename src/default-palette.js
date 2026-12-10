/* Library-backed terrain defaults. Map meanings differ from Unicode character names. */
(function(root){
  const definitions = [
    ['land','Land','#82c860',[
      ['grassland','.','Grassland','#78c85a'],
      ['plains','·','Open plains','#c5bb75'],
      ['sand','░','Sand / dunes','#d8bc82'],
      ['gravel','▒','Gravel / stony ground','#aaa398'],
      ['soil','⠄','Bare soil','#bc966b'],
      ['rough-ground','⠿','Rough ground','#ba9b78'],
      ['badlands','∴','Badlands','#d38760'],
      ['farmland','▤','Cultivated fields','#b6c66d']
    ]],
    ['water','Water','#5aaee8',[
      ['shallow','~','Shallow water','#7bcdf2'],
      ['deep','≈','Deep water','#438fc7'],
      ['open-water','≋','Open water / waves','#56b8df'],
      ['stream','∿','Stream','#8bd5e8'],
      ['current','↝','Water current','#69bddd'],
      ['river-horizontal','═','River — east / west','#65b3df'],
      ['river-vertical','║','River — north / south','#65b3df'],
      ['spring','⊙','Spring / water source','#9edfe9'],
      ['hot-spring','♨','Hot springs','#80c9d5']
    ]],
    ['elevation','Elevation','#c8b898',[
      ['foothills','△','Foothills','#b9a57e'],
      ['peak','▲','Mountain peak','#e4dfd3'],
      ['mountain-range','⛰','Mountain range','#c3beb0'],
      ['ridge','∧','Ridge','#c0a383'],
      ['cliff','⊓','Cliff / escarpment','#a8927c'],
      ['basin','▼','Basin / depression','#a38d76'],
      ['boulder','●','Boulder','#b5b0a7'],
      ['scree','◌','Scree / scattered stone','#c3b9a8'],
      ['outcrop','⬢','Rock outcrop','#aaa69e'],
      ['solid-rock','█','Impassable rock','#867e73']
    ]],
    ['vegetation','Vegetation','#4ade78',[
      ['woodland','♣','Broadleaf woodland','#66b85b'],
      ['conifer-woodland','♠','Conifer woodland','#4da37a'],
      ['open-woodland','♧','Open woodland / brush','#9ace79'],
      ['deciduous-tree','🌳','Deciduous tree','#7bc85c'],
      ['evergreen-tree','🌲','Evergreen tree','#5ab78a'],
      ['palm','🌴','Palm / tropical grove','#7ccd78'],
      ['cactus','🌵','Cactus / desert vegetation','#9bc66d'],
      ['seedling','🌱','Seedling / new growth','#b4df7b'],
      ['groundcover','☘','Groundcover / clover','#86ce73'],
      ['flowers','⚘','Flowers / meadow','#d2b87c']
    ]],
    ['features','Features','#f0b858',[
      ['village','⌂','Village / dwelling','#e8b474'],
      ['town','▣','Town / settlement','#e5bd87'],
      ['fort','⛫','Castle / fort','#cdbda6'],
      ['tower','♜','Watchtower','#c8b69c'],
      ['camp','⛺','Campsite','#e5c484'],
      ['landmark','⚑','Landmark','#efcf75'],
      ['interest','◎','Point of interest','#8bd2e2'],
      ['hazard','⚠','Hazard / warning','#edaa70'],
      ['resource','◆','Resource deposit','#d7bd7b'],
      ['mine','⚒','Mine / quarry','#baa9a0'],
      ['grave','†','Grave / memorial','#c4bbd4']
    ]],
    ['empty','Empty','#505878', [['clear',' ','Clear','']]]
  ];
  function create(packs){
    const byGlyph=new Map();
    // Prefer the broad Unicode collections, retaining core packs for ASCII/braille.
    for(const pack of [...packs.filter(p=>p.group==='unicode'),...packs.filter(p=>p.group!=='unicode')])
      for(const symbol of pack.symbols)if(!byGlyph.has(symbol.glyph))byGlyph.set(symbol.glyph,symbol);
    return definitions.map(([key,name,color,entries])=>({id:'terrain-'+key,name,color,
      symbols:entries.map(([slug,char,label,foreground])=>{
        const library=byGlyph.get(char);if(!library)throw new Error('Default terrain symbol is absent from the library: '+label);
        return {id:'terrain-'+key+'-'+slug,libraryId:library.id,char,name:label,color:foreground,
          width:library.width,height:library.height,background:'',semantic:{mapCategory:key,mapFeature:slug}};
      })}));
  }
  const api={create};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TerrasciiDefaultPalette=api;
})(globalThis);
