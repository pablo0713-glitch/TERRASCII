"""Serve repo on port 3000 after node scripts/build.mjs."""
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
        page.wait_for_selector('.cell');page.evaluate('setForceSingleCell(false)')
        def ev(js):return page.evaluate(js)
        ev('openSymbolReference()')
        page.locator('#library-pack').select_option('cp437')
        assert page.locator('.library-choice').count()==96
        assert '255 entries' in page.locator('#library-count').inner_text()
        page.locator('#library-next').click()
        assert '2 / 3' in page.locator('#library-page').inner_text()
        page.locator('#library-search').fill('byte 179')
        assert page.locator('.library-choice').count()==1
        page.locator('.library-choice').click()
        assert 'U+2502' in page.locator('#library-detail-text').inner_text()
        page.locator('#library-search').fill('U+2588')
        assert page.locator('.library-choice').count()==1
        page.locator('.library-choice').click()
        page.locator('#library-add').click()
        assert ev("categories.flatMap(c=>c.symbols).filter(s=>s.libraryId?.startsWith('cp437-')).length")==2
        ev('undo()')
        assert ev("categories.flatMap(c=>c.symbols).filter(s=>s.libraryId?.startsWith('cp437-')).length")==0
        ev('redo()')
        page.locator('#library-add').click()
        assert ev("categories.flatMap(c=>c.symbols).filter(s=>s.libraryId?.startsWith('cp437-')).length")==2
        page.get_by_role('dialog',name='Symbol library',exact=True).get_by_role('button',name='Clear selection',exact=True).click()
        page.locator('#library-pack').select_option('samples');page.locator('#library-search').fill('林')
        page.locator('.library-choice').click()
        assert page.locator('#library-preview').evaluate('e=>e.getBoundingClientRect().width')==44
        page.locator('#library-background-enabled').check();page.locator('#library-background').fill('#23452d')
        page.locator('#library-paint').click()
        assert ev('tileWidth')==2 and ev('tileHeight')==1 and ev('tileBackground')=='#23452d'
        symbol_id=ev('selectedPaletteSymbol.id')
        # Selecting an ordinary symbol loads its defaults; selecting the library tile restores 2×1.
        page.locator('#symbol-panel .sym-btn[data-char="."]').first.click()
        assert ev('tileWidth')==1 and ev('tileBackground')==''
        page.locator(f'#symbol-panel .sym-btn[data-palette-id="{symbol_id}"]').click()
        assert ev('tileWidth')==2 and ev('tileBackground')=='#23452d'
        # Change this symbol's persistent defaults through the actual palette editor.
        ev('openPaletteEditor()')
        row=page.locator(f'.sym-edit-row[data-symbol-id="{symbol_id}"]')
        row.get_by_role('button',name='Tile…',exact=True).click()
        page.locator('#tile-width').fill('3');page.locator('#tile-height').fill('2')
        page.locator('#tile-background').fill('#445566')
        page.get_by_role('button',name='Save symbol defaults',exact=True).click()
        ev('closePaletteEditor()')
        assert ev('tileWidth')==3 and ev('tileHeight')==2 and ev('tileBackground')=='#445566'
        page.locator('.cell[data-mi="0"][data-r="1"][data-c="1"]').click()
        assert ev('richTileAt(activeLayer(),0,2,3).width')==3
        assert ev("richTileAt(activeLayer(),0,2,3).style.background")=='#445566'
        # A temporary override is distinct from the palette's stored defaults.
        ev('openTileStyle()');page.locator('#tile-width').fill('1');page.locator('#tile-height').fill('1')
        page.locator('#tile-background-enabled').uncheck();page.get_by_role('button',name='Use tile',exact=True).click()
        page.locator('.cell[data-mi="0"][data-r="5"][data-c="5"]').click()
        assert ev("getLayerCell(activeLayer(),0,5,5).background")==''
        page.locator(f'#symbol-panel .sym-btn[data-palette-id="{symbol_id}"]').click()
        assert ev('tileWidth')==3 and ev('tileBackground')=='#445566'
        ev('persistAutosave(false)');page.reload(wait_until='domcontentloaded');page.wait_for_selector('.cell');page.evaluate('setForceSingleCell(false)')
        page.locator(f'#symbol-panel .sym-btn[data-palette-id="{symbol_id}"]').click()
        assert ev('tileWidth')==3 and ev('tileBackground')=='#445566'
        # Palette JSON round-trip keeps default sizes, backgrounds and library provenance.
        assert ev("""() => { const p=buildPalettePayload();const clean=sanitizePaletteCategories(p.categories);const s=clean.flatMap(c=>c.symbols).find(s=>s.char==='林');return s.width===3&&s.height===2&&s.background==='#445566'&&!!s.libraryId; }""")
        ev('applyImportedPalette(JSON.parse(JSON.stringify(buildPalettePayload())).categories)')
        page.locator(f'#symbol-panel .sym-btn[data-palette-id="{symbol_id}"]').click()
        assert ev('tileWidth')==3 and ev('tileBackground')=='#445566'
        # Adding a combined grapheme through the manual editor does not truncate it.
        ev('openPaletteEditor()')
        card=page.locator('.cat-card').first
        add_row=card.locator('.sym-edit-row').last
        add_row.locator('input[type=text]').first.fill('e\u0301')
        add_row.get_by_role('button',name='+ Add',exact=True).click()
        assert ev("categories[0].symbols.at(-1).char")=='e\u0301'
        assert ev("categories[0].symbols.at(-1).width")==1
        ev('closePaletteEditor()')
        # Duplicate glyphs from different packs keep their own defaults/selection.
        ev("""() => { categories[0].symbols.push({id:'duplicate',char:'林',name:'Tiny grove',width:1,height:1,color:'#ff0000',background:''});buildPalette(); }""")
        page.locator('#symbol-panel .sym-btn[data-palette-id="duplicate"]').click()
        assert ev('tileWidth')==1
        assert page.locator('#symbol-panel .sym-btn.active').count()==1
        page.locator('.cell[data-mi="0"][data-r="8"][data-c="8"]').click()
        assert ev("richTileAt(activeLayer(),0,8,8).symbol.paletteId")=='duplicate'
        assert ev("richTileAt(activeLayer(),0,8,8).symbol.name")=='Tiny grove'
        assert not errors,errors
        ev('openSymbolReference();clearLibrarySelection()')
        page.locator('#library-pack').select_option('geometry');page.locator('#library-search').fill('box drawings')
        assert '128 entries' in page.locator('#library-count').inner_text()
        page.keyboard.press('Escape')
        assert not page.locator('#modal-symbol-ref').evaluate("e=>e.classList.contains('open')")
        ev('openSymbolReference()')
        if path=='/':page.screenshot(path='/tmp/terrascii-symbol-library-desktop.png')
        context.close();passed.append(path)
    context=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    page=context.new_page();page.goto('http://127.0.0.1:3000/?ui=mobile',wait_until='domcontentloaded')
    page.locator('#tb-tools-btn').tap()
    page.get_by_role('button',name='Symbol library',exact=True).tap()
    page.locator('#library-pack').select_option('samples');page.locator('#library-search').fill('林')
    page.locator('.library-choice').tap();page.locator('#library-paint').tap()
    assert page.evaluate('tileWidth')==2
    page.locator('#tb-sym-btn').tap()
    page.locator('.sheet-sym-btn[data-char="."]').first.tap()
    assert page.evaluate('tileWidth')==1
    page.locator('#tb-sym-btn').tap()
    page.locator('.sheet-sym-btn[data-char="林"]').tap()
    assert page.evaluate('tileWidth')==2
    page.evaluate('openSymbolReference()')
    page.screenshot(path='/tmp/terrascii-symbol-library-mobile.png')
    context.close();browser.close()
    print(json.dumps({'passed':passed+['mobile library and palette defaults'],'checks':'CP437 search/pagination, multiselect, duplicate prevention, previews, saved footprint/background defaults, temporary overrides, reload, palette round-trip, combined glyph input, duplicate-glyph identity','javascript_errors':[]}))
