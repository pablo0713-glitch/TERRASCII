"""Behavior checks for placement-aware editing; serve repository on port 3000."""
from playwright.sync_api import sync_playwright
import json

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
    outcomes=[]
    for path in ['/', '/dist/TERRASCII.html']:
        context=browser.new_context(viewport={'width':1440,'height':1000})
        page=context.new_page()
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.goto('http://127.0.0.1:3000'+path+'?ui=desktop',wait_until='domcontentloaded')
        page.wait_for_selector('.cell');page.evaluate('setForceSingleCell(false)')
        def ev(js): return page.evaluate(js)
        def click(r,c):
            page.locator(f'.cell[data-mi="0"][data-r="{r}"][data-c="{c}"]').click()
        def count(): return ev('Object.keys(activeLayer().richTiles || {}).length')
        # Use the actual controls to choose a wide tile with a background.
        page.get_by_role('button',name='Tile size & colors…',exact=True).first.click()
        page.locator('#tile-glyph').fill('林')
        page.locator('#tile-width').fill('2')
        page.locator('#tile-height').fill('1')
        page.locator('#tile-background-enabled').check()
        page.locator('#tile-background').fill('#23452d')
        page.get_by_role('button',name='Use tile',exact=True).click()
        click(1,1)
        assert count()==1
        assert ev("richTileAt(activeLayer(),0,1,2).x")==1
        page.wait_for_function("getComputedStyle(document.querySelector('.cell[data-mi=\"0\"][data-r=\"1\"][data-c=\"2\"]')).backgroundColor==='rgb(35, 69, 45)'")
        assert page.locator('.cell[data-mi="0"][data-r="1"][data-c="2"] .tile-glyph-surface').inner_text()=='林'
        # Erase through the continuation and restore the entire footprint.
        ev("setMode('erase')"); click(1,2)
        assert count()==0 and ev("maps[0][1][1]")==' '
        ev('undo()'); assert count()==1
        ev('redo()'); assert count()==0
        ev('undo()')
        # Partial selection expands and clipboard owns the full placement.
        ev("sel={mi:0,r0:1,c0:2,r1:1,c1:2};renderSelection();selectionCopy()")
        assert ev('sel.c0')==1 and ev('clipboard.rows[0].length')==2
        ev('selectionCut()'); assert count()==0
        ev("lastHover={mi:0,r:3,c:4};execPaste('cursor')")
        assert ev("richTileAt(activeLayer(),0,3,5).x")==4
        assert ev("richTileAt(activeLayer(),0,3,5).style.background")=='#23452d'
        # Rejected paste cannot clip or mutate existing placements.
        before=ev('JSON.stringify(buildProjectJSON())')
        assert ev("lastHover={mi:0,r:3,c:17};execPaste('cursor')")==False
        assert ev('JSON.stringify(buildProjectJSON())')==before
        ev('undo()'); assert count()==0
        ev('undo()'); assert count()==1
        # Per-placement metadata survives save/reload and a rectangular footprint.
        ev("richTileAt(activeLayer(),0,1,1).semantic={forest:'oak-hickory'};persistAutosave(false)")
        page.reload(wait_until='domcontentloaded');page.wait_for_selector('.cell');page.evaluate('setForceSingleCell(false)')
        assert ev("richTileAt(activeLayer(),0,1,2).semantic.forest")=='oak-hickory'
        assert ev('buildProjectJSON().version')==3
        # Save/load through the actual project-file input path.
        saved=ev('buildProjectJSON()')
        file_id=ev("document.querySelector('input[onchange*=loadProjectFile]').id")
        page.locator('#'+file_id).set_input_files({'name':'wide.json','mimeType':'application/json','buffer':json.dumps(saved).encode()})
        page.wait_for_function("richTileAt(activeLayer(),0,1,2)?.semantic.forest==='oak-hickory'")
        # Foreground/background and sizing survive HTML and selected-map JSON.
        assert 'background:#23452d' in ev('mapToHtmlComposite(0)')
        assert 'width:44px' in ev('mapToHtmlComposite(0)')
        exported=context.new_page()
        exported.set_content(ev('buildSelectedMapHtmlExport()'))
        assert exported.locator('.ascii-map').evaluate("e=>getComputedStyle(e).display")=='grid'
        assert exported.locator('.ascii-map > span').count()==324
        exported.close()
        assert ev('TerrasciiTiles.validate(buildSelectedMapJSON()).gridCols')==1
        # Placing on a covered cell removes the previous owner completely.
        ev("tileWidth=1;tileHeight=1;tileBackground='';currentChar='X';setMode('paint')")
        click(1,2)
        assert ev("maps[0][1][1]")==' ' and ev("maps[0][1][2]")=='X'
        ev('undo()')
        # Generation in skip mode preserves both halves, including with smoothing.
        ev("""() => {
          openGenModal();genTab='weighted';genTiles=new Set([0]);genCats=new Set(genEligibleCats().map(c=>c.id));
          genWeightState={};genEligibleCats().forEach(c=>c.symbols.forEach(s=>genWeightState[s.char]={weight:s.char==='.'?100:0}));
          genFill='skip';genCoherence=1;runGeneration();
        }""")
        assert ev("richTileAt(activeLayer(),0,1,2).glyph")=='林'
        ev("genFill='overwrite';genCoherence=0;runGeneration()")
        assert ev("maps[0].every(row=>row.every(c=>c==='.'))")
        assert ev("richTileAt(activeLayer(),0,1,2).width")==1
        ev('undo()'); assert ev("richTileAt(activeLayer(),0,1,2).glyph")=='林'
        # Fill a 2x2 region and retain background; edge remainder remains intact.
        ev("clearAll();tileWidth=2;tileHeight=2;tileBackground='#112233';currentChar='█';setMode('fill')")
        click(0,0)
        assert count()==81
        assert ev("richTileAt(activeLayer(),0,1,1).width")==2
        ev('undo()'); assert count()==0
        # Dragging over a continuation in the same stroke must not eat its owner.
        ev("tileWidth=2;tileHeight=1;currentChar='林';setMode('paint')")
        box=page.locator('.cell[data-mi="0"][data-r="0"][data-c="0"]').bounding_box()
        page.mouse.move(box['x']+box['width']/2,box['y']+box['height']/2)
        page.mouse.down()
        for c in [1,2,3,4]:
            box=page.locator(f'.cell[data-mi="0"][data-r="0"][data-c="{c}"]').bounding_box()
            page.mouse.move(box['x']+box['width']/2,box['y']+box['height']/2)
        page.mouse.up()
        assert count()==3, ev("({count:Object.keys(activeLayer().richTiles||{}).length,tiles:Object.values(activeLayer().richTiles||{}).map(t=>[t.x,t.y]),isPainting,mode,interactionMode,stroke:[...strokePlacements]})")
        assert [ev(f"richTileAt(activeLayer(),0,0,{c}).x") for c in range(6)]==[0,0,2,2,4,4]
        ev('undo()');assert count()==0
        # Complex graphemes stay whole through actual project serialization.
        ev("tileWidth=1;tileHeight=1;currentChar='👩‍🌾';setMode('paint')"); click(0,0)
        ev('persistAutosave(false)');page.reload(wait_until='domcontentloaded');page.wait_for_selector('.cell');page.evaluate('setForceSingleCell(false)')
        assert ev("maps[0][0][0]")=='👩‍🌾'
        # Different layers do not lose the lower tile when a top cell covers it.
        ev("clearAll();tileWidth=2;tileHeight=1;currentChar='林';paintPlacement(0,1,1,{char:'林',color:'#ffffff'});setActiveLayer(2);activeLayer().visible=true;setEditorCell(0,1,2,'X');refreshMap(0)")
        assert ev("getCompositeCell(0,1,2).ch")=='X'
        assert ev("richTileAt(layers[0],0,1,2).glyph")=='林'
        assert ev("getCompositeCell(0,1,1).tile.glyph")=='林'
        # Transparent spaces leave lower layers visible; colored spaces cover them.
        ev("paintPlacement(0,1,1,{char:' ',color:''},1,1,'')")
        assert ev("getCompositeCell(0,1,1).tile.glyph")=='林'
        ev("paintPlacement(0,1,1,{char:' ',color:''},1,1,'#445566')")
        assert ev("getCompositeCell(0,1,1).background")=='#445566'
        ev("setEditorCell(0,1,1,' ')")
        # Full history records the edited layer, even after switching layers.
        ev("setActiveLayer(0);pushUndo();setEditorCell(0,1,2,'!');setActiveLayer(2);undo()")
        assert ev("richTileAt(layers[0],0,1,2).glyph")=='林'
        # Symbol identities survive unrelated additions and invalid loads are atomic.
        ev("persistAutosave(false)")
        stable_id=ev("buildProjectJSON().layers[0].placements.find(t=>t.x===1&&t.y===1&&t.map===0).symbolId")
        ev("setEditorCell(0,0,0,'A')")
        assert ev("buildProjectJSON().layers[0].placements.find(t=>t.x===1&&t.y===1&&t.map===0).symbolId")==stable_id
        before=ev('JSON.stringify(buildProjectJSON())')
        assert ev("applyProjectJSON({version:2,gridCols:1,gridRows:1,tileW:2,tileH:1,layers:[{maps:[['too long']]}]})")==False
        assert ev('JSON.stringify(buildProjectJSON())')==before
        assert ev('''() => { const bad=buildProjectJSON();bad.layers[0].placements[0].style={background:123};return applyProjectJSON(bad); }''')==False
        assert ev('JSON.stringify(buildProjectJSON())')==before
        # v2 migration preserves forest defaults in structured symbol metadata.
        assert ev("""() => {
          const old=legacyEditor.buildProjectJSON();
          old.layers[0].categories=[{id:'custom',name:'Forest',color:'#228822',symbols:[{char:'T',name:'Oak | oak:70, hickory'}]}];
          old.layers[0].maps[0]=['T'.padEnd(18,' '),...Array(17).fill(' '.repeat(18))];
          if(!applyProjectJSON(old))return false;
          const saved=buildProjectJSON(),tile=saved.layers[0].placements.find(t=>t.x===0&&t.y===0&&t.map===0);
          return saved.symbols[tile.symbolId].semantic.biomeData.hickory===30;
        }""")
        # Editing palette forest defaults must still update linked symbols after v3 reload.
        assert ev('''() => {
          applyProjectJSON(buildProjectExportJSON());
          categories.flatMap(c=>c.symbols).find(s=>s.char==='T').name='Birch | birch:100';
          const saved=buildProjectJSON(),tile=saved.layers[0].placements.find(t=>t.x===0&&t.y===0&&t.map===0);
          return saved.symbols[tile.symbolId].semantic.biomeData.birch===100;
        }''')
        assert not errors,errors
        if path=='/':
            ev("buildGrid();setActiveLayer(0);tileWidth=2;tileHeight=2;tileBackground='#23452d';paintPlacement(0,2,2,{char:'林',color:'#aaff88'});refreshMap(0)")
            page.screenshot(path='/tmp/terrascii-wide-desktop.png')
        context.close();outcomes.append(path)
    # Mobile controls and placement through a touch-configured browser.
    context=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    page=context.new_page();page.goto('http://127.0.0.1:3000/?ui=mobile',wait_until='domcontentloaded');page.evaluate('setForceSingleCell(false)')
    page.locator('#tb-tools-btn').tap()
    page.get_by_role('button',name='Tile size & colors…',exact=True).last.tap()
    page.locator('#tile-glyph').fill('林');page.locator('#tile-width').fill('2')
    page.get_by_role('button',name='Use tile',exact=True).tap()
    page.evaluate("setInteractionMode('paint')")
    # Choose a visible central cell, dispatch touch to exercise the real handler.
    cell=page.locator('.cell[data-mi="0"][data-r="2"][data-c="2"]');cell.scroll_into_view_if_needed()
    cell.tap()
    assert page.evaluate("richTileAt(activeLayer(),0,2,3)?.glyph")=='林'
    page.screenshot(path='/tmp/terrascii-wide-mobile.png')
    context.close();browser.close()
    print(json.dumps({'passed':outcomes+['mobile touch controls'],'checks':'wide/rectangular placement, covered-cell erase/replace, whole-tile selection, cut/paste move, boundary rejection, undo/redo across layers, autosave, file load, HTML/JSON exports, skip/overwrite generation, fill, emoji, compositing, biome migration','javascript_errors':[]}))
