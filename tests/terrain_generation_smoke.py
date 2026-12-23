"""Footprint-aware terrain checks; serve repository on port 3000."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import json
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
    passed=[]
    for path in ['/','/dist/TERRASCII.html']:
        context=browser.new_context(viewport={'width':1440,'height':1000})
        page=context.new_page();errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto('http://127.0.0.1:3000'+path+'?ui=desktop',wait_until='domcontentloaded');page.wait_for_selector('.cell')
        def ev(js):return page.evaluate(js)
        ev("""() => {
          categories.push({id:'forests',name:'Forest variants',color:'#44aa44',symbols:[
            {id:'oak-large',char:'T',name:'Oak',width:2,height:1,color:'#88ff88',background:'#23452d',semantic:{biomeData:{oak:100}}},
            {id:'pine-small',char:'T',name:'Pine',width:1,height:1,color:'#88aaff',background:'#123456',semantic:{biomeData:{pine:100}}}
          ]});buildPalette();openGenModal();genCats=new Set(['forests']);genTiles=new Set([0]);buildGenCatList();buildGenSymList();
        }""")
        oak='gen:terrain:oak-large';pine='gen:terrain:pine-small'
        row_oak=page.locator(f'#gen-sym-list-w .gen-sym-row[data-gen-key="{oak}"]')
        row_pine=page.locator(f'#gen-sym-list-w .gen-sym-row[data-gen-key="{pine}"]')
        row_oak.locator('input[type=number]').fill('100');row_pine.locator('input[type=number]').fill('0')
        assert ev("terrainWeight(categories.find(c=>c.id==='forests').symbols[0])")==100
        assert ev("terrainWeight(categories.find(c=>c.id==='forests').symbols[1])")==0
        page.locator('#gen-seed-weighted').fill('123')
        assert page.locator('#gen-seed').input_value()=='123'
        ev("setForceSingleCell(false);runGeneration()")
        assert ev("Object.values(activeLayer().richTiles).filter(t=>t.map===0).length")==162
        assert ev("Object.values(activeLayer().richTiles).every(t=>t.width===2&&t.height===1&&t.symbol.paletteId==='oak-large'&&t.style.background==='#23452d'&&t.symbol.semantic.biomeData.oak===100)")
        assert ev("TerrasciiTiles.validate(buildProjectJSON()).version")==3
        def signature():return ev("JSON.stringify(Object.values(activeLayer().richTiles).map(t=>[t.map,t.x,t.y,t.width,t.height,t.glyph,t.style,t.symbol.paletteId]))")
        first=signature()
        ev('runGeneration()');assert signature()==first
        ev('undo()');assert signature()==first
        # Skip mode, including coherence, cannot split or recolor an occupied tile.
        ev("genFill='skip';genCoherence=3;runGeneration()")
        assert signature()==first
        assert '324 protected' in page.locator('#terrain-generation-report').inner_text()
        ev("setEditorCell(0,0,1,' ');runGeneration()")
        assert ev('richTileAt(activeLayer(),0,0,1).width')==2
        # An odd small map demonstrates Perlin region packing and smaller compatible border fills.
        ev("""() => {
          GRID_COLS=2;GRID_ROWS=1;TILE_W=5;TILE_H=3;initMaps();buildGrid();
          categories.find(c=>c.id==='forests').symbols[0].height=2;
          genCats=new Set(['forests']);genTiles=new Set([0]);genTab='perlin';genFill='overwrite';genCoherence=1;
          genPerlinState={};getActiveSyms().forEach(({sym})=>genPerlinState[genSymbolKey(sym)]={lo:0,hi:100,disabled:false});
          paintPlacement(1,0,0,{char:'#',color:'#abcdef'},1,1,'#111111');runGeneration();
        }""")
        assert ev("Object.values(activeLayer().richTiles).filter(t=>t.map===0&&t.symbol.paletteId==='oak-large').length")==2
        assert ev("Object.values(activeLayer().richTiles).filter(t=>t.map===0&&t.symbol.paletteId==='pine-small').length")==7
        assert ev("richTileAt(activeLayer(),1,0,0).glyph")=='#'
        assert ev('TerrasciiTiles.validate(buildProjectJSON()).version')==3
        # Bad settings do not alter any map or palette, or add a history entry.
        before=ev('JSON.stringify(buildProjectJSON().layers)');history=ev('undoStack.length')
        ev("genTab='weighted';genWeightState={};getActiveSyms().forEach(({sym})=>genWeightState[genSymbolKey(sym)]={weight:0});runGeneration()")
        assert ev('JSON.stringify(buildProjectJSON().layers)')==before and ev('undoStack.length')==history
        # Independent settings and seed survive presets, reloads, and stable-ID remapping.
        ev("""() => {
          genWeightState['gen:terrain:oak-large']={weight:25};genWeightState['gen:terrain:pine-small']={weight:75};
          genPerlinState['gen:terrain:oak-large']={lo:0,hi:40,disabled:false};genPerlinState['gen:terrain:pine-small']={lo:40,hi:100,disabled:false};
          setTerrainSeed(987);window.savedTerrainPreset=capturePreset('Mixed forest');
          genWeightState['gen:terrain:oak-large']={weight:0};applyPreset(savedTerrainPreset);
        }""")
        assert ev('savedTerrainPreset.terrainSymbols.length')==2
        assert ev("genWeightState['gen:terrain:oak-large'].weight")==25
        ev("""() => {
          const cat=categories.find(c=>c.id==='forests');cat.id='renamed-forest-id';cat.symbols[0].id='new-oak-id';cat.symbols[1].id='new-pine-id';
          applyPreset(savedTerrainPreset);
        }""")
        assert ev("genWeightState['gen:terrain:new-oak-id'].weight")==25
        assert ev("genWeightState['gen:terrain:new-pine-id'].weight")==75
        assert ev("genPerlinState['gen:terrain:new-pine-id'].lo")==40
        assert ev("genCats.has('renamed-forest-id')")
        ev("applyPreset({weighted:{weights:{T:80}},perlin:{bands:{T:{lo:0,hi:100}}}})")
        assert ev("genWeightState['gen:terrain:new-oak-id'].weight")==80
        assert ev("genWeightState['gen:terrain:new-pine-id'].weight")==80
        saved_preset=ev('savedTerrainPreset')
        ev('persistAutosave(false)');page.reload(wait_until='domcontentloaded');page.wait_for_selector('.cell')
        page.evaluate('p=>window.savedTerrainPreset=p',saved_preset)
        assert ev('genSeed')==987
        assert ev("genWeightState['gen:terrain:new-pine-id'].weight")==80
        assert ev("genPerlinState['gen:terrain:new-pine-id'].disabled")==False
        # Invalid serialized generation settings reject the project atomically.
        before=ev('JSON.stringify(buildProjectJSON())')
        assert ev("""() => {const p=buildProjectJSON();p.terrainGeneration.coherence=99;return applyProjectJSON(p);} """)==False
        assert ev('JSON.stringify(buildProjectJSON())')==before
        # Paging a large library initializes fractional weights without zeroing all entries.
        ev("""() => {
          const cat={id:'many',name:'Many symbols',color:'#ffffff',symbols:Array.from({length:250},(_,i)=>({id:'many-'+i,char:'.',name:'Variant '+i,width:1,height:1}))};
          categories.push(cat);genCats=new Set(['many']);genWeightState={};genPerlinState={};buildPalette();openGenModal();
        }""")
        assert page.locator('#gen-sym-list-w .gen-sym-row').count()==100
        assert ev('getActiveSyms().every(({sym})=>terrainWeight(sym)>0)')
        page.locator('#gen-sym-list-w .terrain-list-pages').get_by_role('button',name='Next',exact=True).click()
        assert page.locator('#gen-sym-list-w .gen-sym-row').count()==100
        page.locator('#gen-sym-list-w .terrain-list-pages').get_by_role('button',name='Next',exact=True).click()
        assert page.locator('#gen-sym-list-w .gen-sym-row').count()==50
        assert ev('getActiveSyms().every(({sym})=>terrainBand(sym).hi>terrainBand(sym).lo)')
        ev("setGenTab('perlin')")
        page.locator('#gen-sym-list-p .dual-range-val').first.click()
        page.locator('#terrain-band-lo').fill('80.125');page.locator('#terrain-band-hi').fill('80.375')
        page.get_by_role('button',name='Apply bounds',exact=True).click()
        assert ev("genPerlinState['gen:terrain:many-200'].lo")==80.125
        ev('persistAutosave(false)');page.reload(wait_until='domcontentloaded');page.wait_for_selector('.cell')
        assert ev('genTab')=='perlin'
        assert ev("genPerlinState['gen:terrain:many-200'].lo")==80.125
        page.evaluate('p=>window.savedTerrainPreset=p',saved_preset)
        ev('openGenModal()')
        # Applying a portable preset to another layer must not alter the originating layer's weights.
        ev('''() => {
          const other=layers[2];other.categories=[{id:'other-forest',name:'Forest variants',color:'#ffffff',symbols:[{id:'new-oak-id',char:'T',name:'Oak',width:2,height:2},{id:'new-pine-id',char:'T',name:'Pine',width:1,height:1}]}];
          genWeightState['gen:terrain:new-oak-id']={weight:61};setActiveLayer(2);applyPreset(savedTerrainPreset);
        }''')
        assert ev("genWeightState['gen:terrain:new-oak-id'].weight")==61
        assert ev("genWeightState['gen:structures:new-oak-id'].weight")==25
        assert not errors,errors
        if path=='/':page.screenshot(path='/tmp/terrascii-terrain-generation-desktop.png')
        context.close();passed.append(path)
    context=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    page=context.new_page();page.goto('http://127.0.0.1:3000/?ui=mobile',wait_until='domcontentloaded')
    page.locator('#tb-tools-btn').tap();page.locator('#sheet-tools').get_by_role('button',name='⚙ Gen',exact=True).tap()
    page.locator('#gen-seed-weighted').fill('22')
    assert page.evaluate('genSeed')==22
    page.evaluate("genCats=new Set([categories.find(c=>c.symbols.some(s=>s.char==='.')).id]);buildGenSymList();genWeightState={};getActiveSyms().forEach(({sym})=>genWeightState[genSymbolKey(sym)]={weight:sym.char==='.'?100:0});runGeneration()")
    assert page.evaluate("maps[0].every(row=>row.every(c=>c==='.'))")
    # The supplied palette/preset files work through the actual import controls.
    page.locator('#palette-import-input').set_input_files(str(Path(__file__).resolve().parents[1]/'examples/forest-footprints.palette.json'))
    page.wait_for_function("categories.some(c=>c.id==='forest-footprints')")
    page.evaluate('openGenModal();setGenTab("presets")')
    page.locator('#preset-import-input').set_input_files(str(Path(__file__).resolve().parents[1]/'examples/forest-footprints.presets.json'))
    page.wait_for_function('genPresets.length===1')
    page.evaluate('loadPreset(0);setForceSingleCell(false);setGenTab("weighted");runGeneration()')
    assert page.evaluate("Object.values(activeLayer().richTiles).some(t=>t.width===2&&t.height===2)")
    assert page.evaluate("TerrasciiTiles.validate(buildProjectJSON()).version") == 3
    context.close();browser.close()
    print(json.dumps({'passed':passed+['mobile generation'],'checks':'whole footprints/colors/biomes, duplicate-glyph identities, repeatable seed, protected skip/coherence, Perlin border variants, selected maps, no-op validation, portable/legacy presets, settings reload, paging','javascript_errors':[]}))
