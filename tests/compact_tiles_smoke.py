"""Validate forced single-cell painting/filling; serve repository on port 3000."""
from playwright.sync_api import sync_playwright
import json
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
    passed=[]
    for path in ['/','/dist/TERRASCII.html']:
        context=browser.new_context(viewport={'width':1440,'height':1000})
        page=context.new_page();errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.goto('http://127.0.0.1:3000'+path+'?ui=desktop',wait_until='domcontentloaded')
        page.wait_for_selector('.cell')
        def ev(js): return page.evaluate(js)
        ev("""() => { const cat=categories[0];const symbol={id:'large-test',char:'林',name:'Grove',color:'#aaff88',background:'#23452d',width:3,height:2};cat.symbols.push(symbol);buildPalette();selectPaletteSymbol(symbol,cat); }""")
        assert ev('forceSingleCell')==True
        assert page.locator('[data-force-single-cell]').first.is_checked()
        page.locator('[data-force-single-cell]').first.check()
        assert ev('brushFootprint()')=={'width':1,'height':1}
        # Even the corner accepts a large symbol when forced to one cell.
        ev('pushUndo();paintPlacement(0,17,17,pickBrushSymbol());refreshMap(0)')
        assert ev('richTileAt(activeLayer(),0,17,17).width')==1
        assert ev("richTileAt(activeLayer(),0,17,17).style.background")=='#23452d'
        assert ev("selectedPaletteSymbol.width")==3
        assert ev('buildProjectJSON().layers[0].placements[0].width')==1
        # Selections do not turn the override off or overwrite saved defaults.
        page.locator('#symbol-panel .sym-btn[data-char="."]').first.click()
        page.locator('#symbol-panel .sym-btn[data-palette-id="large-test"]').click()
        assert ev('brushFootprint().width')==1 and ev('tileWidth')==3
        page.locator('[data-force-single-cell]').first.uncheck()
        page.locator('.cell[data-mi="0"][data-r="1"][data-c="1"]').click()
        assert ev('richTileAt(activeLayer(),0,2,3).width')==3
        assert ev('richTileAt(activeLayer(),0,2,3).height')==2
        # Force mode also controls brush spacing and fill tiling.
        page.locator('[data-force-single-cell]').first.check()
        ev("clearAll();brushSize=1;setMode('paint')")
        page.locator('.cell[data-mi="0"][data-r="2"][data-c="2"]').click()
        assert ev('Object.keys(activeLayer().richTiles).length')==9
        ev("clearAll();brushSize=0;setMode('fill')")
        page.locator('.cell[data-mi="0"][data-r="0"][data-c="0"]').click()
        assert ev('Object.keys(activeLayer().richTiles).length')==324
        assert ev('Object.values(activeLayer().richTiles).every(t=>t.width===1&&t.height===1)')
        ev('undo()')
        assert ev('Object.keys(activeLayer().richTiles).length')==0
        assert ev("categories.flatMap(c=>c.symbols).find(s=>s.id==='large-test').width")==3
        page.locator('#symbol-panel .palette-edit-link').click()
        assert page.locator('#modal-palette').is_visible()
        assert not errors,errors
        context.close();passed.append(path)
    context=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    page=context.new_page();page.goto('http://127.0.0.1:3000/?ui=mobile',wait_until='domcontentloaded')
    page.locator('#tb-tools-btn').tap()
    page.locator('#sheet-tools [data-force-single-cell]').check()
    assert page.evaluate('forceSingleCell')
    assert page.locator('[data-force-single-cell]').first.is_checked()
    page.evaluate('setForceSingleCell(false);initLayers()')
    assert page.evaluate('forceSingleCell')
    assert page.locator('#sheet-tools [data-force-single-cell]').is_checked()
    page.evaluate("closeSheet('sheet-tools');openSheet('sheet-palette')")
    page.locator('#sheet-palette .palette-edit-link').click()
    assert page.locator('#modal-palette').is_visible()
    assert not page.locator('#sheet-palette').is_visible()
    context.close();browser.close()
    print(json.dumps({'passed':passed+['mobile toggle'],'checks':'1x1 paint, edge placement, preserved defaults/colors, palette switching, restoring size, brush spacing, fill, undo, new-project reset','javascript_errors':[]}))
