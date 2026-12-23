"""Labels, symbol fonts, placement edits and route transactions in both distributions."""
from playwright.sync_api import sync_playwright
import json
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
    for path in ['/','/dist/TERRASCII.html']:
        page=browser.new_page(viewport={'width':1440,'height':1000});errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto('http://127.0.0.1:3000'+path+'?ui=desktop');page.wait_for_selector('.cell')
        def ev(code):return page.evaluate(code)
        ev("selectMap(0);openTextLabels()")
        page.locator('#label-text').fill('غابة वन forest');page.locator('#label-direction').select_option('rtl');page.locator('#label-language').fill('ar')
        assert ev('applyTextLabel()')
        assert page.locator('.map-label-host .map-text-label').first.inner_text()=='غابة वन forest'
        assert page.locator('.map-label-host .map-text-label').first.get_attribute('dir')=='rtl'
        ev('undo()');assert ev('labelList().length')==0
        ev('redo()');assert ev('labelList().length')==1
        assert ev("TerrasciiTiles.validate(buildProjectJSON()).layers[0].labels.length")==1
        saved=ev('buildProjectJSON()')
        assert page.evaluate('(p)=>applyProjectJSON(p)',saved)
        ev('buildGrid()');assert page.locator('.map-label-host .map-text-label').count()==1
        assert ev("mapToHtmlComposite(0).includes('غابة वन forest')")
        ev("sel={mi:0,r0:0,c0:0,r1:1,c1:7};selectionCopy();selectionCut()")
        assert ev('clipboard.labels.length')==1;assert ev('labelList().length')==0
        ev("pmode='samepos'");assert ev('execPaste()');assert ev('labelList().length')==1
        ev("paintPlacement(0,4,0,{char:'🌳',color:'#aabbcc',fontFamily:'serif'},2,2,'#123456');refreshMap(0);openPlacementInspector(richTileAt(activeLayer(),0,4,0).id)")
        page.locator('#placement-x').fill('5');page.locator('#placement-width').fill('3');page.locator('#placement-foreground').fill('#ff0000')
        assert ev('applyPlacementTransform()');assert ev("richTileAt(activeLayer(),0,4,5).width")==3
        assert ev("richTileAt(activeLayer(),0,4,5).style.foreground")=='#ff0000'
        assert 'serif' in ev("getComputedStyle(document.querySelector('.cell[data-mi=\"0\"][data-r=\"4\"][data-c=\"5\"]')).fontFamily")
        ev("setEditorCell(1,4,5,'X');openPlacementInspector(richTileAt(activeLayer(),0,4,5).id)")
        page.locator('#placement-map').fill('1');assert not ev('applyPlacementTransform()')
        page.locator('#placement-replace').check();assert ev('applyPlacementTransform()')
        assert ev('richTileAt(activeLayer(),1,4,5).width')==3
        ev('undo()');assert ev("maps[1][4][5]")=='X'
        ev("closeModal('modal-placement-inspector');openAnsiTools();prepareAnsiExport()")
        assert 'Text labels' in page.locator('#ansi-export-report').inner_text()
        page.locator('#ansi-omit-labels').check();page.locator('#ansi-replace').check();ev('prepareAnsiExport()');assert ev('!!ansiExportResult')
        # Per-symbol font defaults have history and a global override switch.
        ev("closeModal('modal-ansi-tools');selectMap(0);openSymbolDefaults(categories[0].symbols[0],categories[0])")
        page.locator('#tile-pref-font').select_option('serif');assert ev('applyTileStyle()')
        assert ev("categories[0].symbols[0].fontFamily")=='serif'
        ev('undo()');assert ev("categories[0].symbols[0].fontFamily||''")!='serif'
        ev('redo()');assert ev("categories[0].symbols[0].fontFamily")=='serif'
        ev('openFontTools()');page.locator('#font-symbol-preferences').uncheck();assert ev('applyFontTools()')
        assert ev("resolveFontPreference('serif')===activeMapFontStack()")
        ev('undo()');assert not ev("resolveFontPreference('serif')===activeMapFontStack()")
        # Label-only HTML output must retain the map section.
        ev("initMaps();buildGrid();selectMap(0);openTextLabels();document.getElementById('label-text').value='Labels only';applyTextLabel()")
        assert ev("buildProjectHtmlExport().includes('Labels only')")
        assert ev("buildProjectTextExport().includes('Labels only')")
        # Start routes on a fresh world, preserving user-layer snapshots until full validation.
        ev("closeModal('modal-ansi-tools');initMaps();buildGrid();selectMap(0);setForceSingleCell(false);openGenModal();genFill='overwrite';roadPairs=[{type:'road',src:{wx:0,wy:0},dst:{wx:35,wy:17}}];document.getElementById('route-piece-width').value=2;document.getElementById('route-piece-height').value=3")
        assert ev('runRoadsGen()')
        assert ev("Object.values(richRecords(activeLayer())).every(t=>t.width===2&&t.height===3&&t.semantic.route.connections.length>0)")
        assert ev('TerrasciiTiles.validate(buildProjectJSON()).version')==3
        routes=ev('Object.keys(richRecords(activeLayer())).length');assert routes>0
        ev('undo()');assert ev('Object.keys(richRecords(activeLayer())).length')==0
        ev('redo()');assert ev('Object.keys(richRecords(activeLayer())).length')==routes
        ev("genFill='skip';roadPairs=[{type:'road',src:{wx:0,wy:0},dst:{wx:35,wy:17}}]")
        before=ev('JSON.stringify(buildProjectJSON().layers)');assert not ev('runRoadsGen()');assert ev('JSON.stringify(buildProjectJSON().layers)')==before
        ev("genFill='overwrite';document.getElementById('route-piece-width').value=4")
        assert not ev('runRoadsGen()');assert ev('JSON.stringify(buildProjectJSON().layers)')==before
        assert not errors,errors
        print(json.dumps({'path':path,'checks':'labels, shaping, clipboard, persistence, fonts, transforms, collision replacement, ANSI, route footprints, boundaries, undo, atomic rejection','errors':errors}))
        page.close()
    offline=browser.new_context(viewport={'width':1200,'height':900})
    offline.route('**/*',lambda route:route.continue_() if route.request.url.startswith('http://127.0.0.1:3000/') else route.abort())
    page=offline.new_page();page.goto('http://127.0.0.1:3000/dist/TERRASCII.html?ui=desktop');page.wait_for_selector('.cell')
    page.evaluate("selectMap(0);paintPlacement(0,4,1,{char:'🌳',color:'#88cc44'},2,2,'#123456');refreshMap(0);openTextLabels();document.getElementById('label-text').value='غابة Forest';applyTextLabel()")
    assert page.locator('.map-label-host .map-text-label').count()==1
    page.screenshot(path='dist/release-review.png',full_page=False)
    print(json.dumps({'checks':'portable build with external requests blocked'}))
    offline.close()
    browser.close()
