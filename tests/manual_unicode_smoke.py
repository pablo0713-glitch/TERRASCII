"""Manual Unicode entry via paste/code points, library persistence and builder use."""
from playwright.sync_api import sync_playwright
import json
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
    for path,mobile in [('/',False),('/dist/TERRASCII.html',False),('/dist/TERRASCII.html',True)]:
        context=browser.new_context(viewport={'width':390 if mobile else 1440,'height':844 if mobile else 1000},is_mobile=mobile,has_touch=mobile)
        page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto('http://127.0.0.1:3000'+path+('?ui=mobile' if mobile else '?ui=desktop'));page.wait_for_selector('.cell');page.evaluate('setForceSingleCell(false)')
        def ev(js):return page.evaluate(js)
        ev('selectMap(0);openSymbolReference()');page.locator('#manual-unicode summary').click()
        page.locator('#manual-unicode-mode').select_option('codepoints');page.locator('#manual-unicode-input').fill('U+1F332');page.locator('#manual-unicode-name').fill('My evergreen');page.locator('#manual-unicode-width').fill('2')
        assert ev('customLibraryPacks.length')==0
        assert page.locator('#manual-unicode-preview').inner_text()=='🌲'
        assert page.locator('#manual-unicode-input').evaluate('e=>e.getBoundingClientRect().right<=innerWidth')
        page.locator('#manual-unicode-save').click()
        assert ev('customLibraryPacks.length')==1;assert ev('libraryFocus.glyph')=='🌲';assert ev('libraryFocus.width')==2
        page.locator('#manual-unicode-save').click();assert ev('customLibraryPacks[0].symbols.length')==1
        page.locator('#library-paint').click();ev('paintPlacement(0,0,0,pickBrushSymbol());refreshMap(0)')
        assert ev('richTileAt(activeLayer(),0,0,1).glyph')=='🌲'
        ev('openSymbolReference()');page.locator('#manual-unicode-mode').select_option('character');page.locator('#manual-unicode-input').fill('👩‍🌾');page.locator('#manual-unicode-name').fill('Farmer');page.locator('#manual-unicode-save').click()
        assert ev('customLibraryPacks[0].symbols.length')==2
        ev('closeSymbolLibrary();undo()');assert ev('customLibraryPacks[0].symbols.length')==1
        ev('redo()');assert ev('customLibraryPacks[0].symbols.length')==2
        saved=ev('buildProjectJSON()');assert page.evaluate('(project)=>applyProjectJSON(project)',saved)
        assert ev('customLibraryPacks[0].symbols[1].glyph')=='👩‍🌾'
        ev('openSymbolReference()');page.locator('#manual-unicode-mode').select_option('codepoints')
        before=ev('JSON.stringify(buildProjectJSON())')
        for invalid in ['U+110000','U+D800','U+200D','65 66','U+ZZZZ']:
            page.locator('#manual-unicode-input').fill(invalid);assert page.locator('#manual-unicode-save').is_disabled()
            assert not ev('saveManualUnicode()');assert ev('JSON.stringify(buildProjectJSON())')==before
        page.locator('#manual-unicode-input').fill('U+0065 U+0301');page.locator('#manual-unicode-name').fill('Combined e');page.locator('#manual-unicode-save').click();assert ev('libraryFocus.glyph')=='é'
        # Custom Unicode can be created while choosing for a particular builder category.
        ev('closeSymbolLibrary();openPaletteEditor()');page.locator('#palette-editor-body .cat-card').first.get_by_role('button',name='Add from library…',exact=True).click()
        page.locator('#manual-unicode-input').fill('U+E000');page.locator('#manual-unicode-name').fill('Private-use map glyph');page.locator('#manual-unicode-save').click();page.locator('#library-add').click()
        assert ev("categories[0].symbols.some(s=>s.char==='\ue000'&&s.name==='Private-use map glyph')")
        assert ev('TerrasciiTiles.validate(buildProjectJSON()).version')==3
        if mobile:assert ev('document.documentElement.scrollWidth<=innerWidth')
        assert ev('TerrasciiPackIO.normalize(TerrasciiPackIO.toJSON(customLibraryPacks[0])).symbols.length')==4
        assert not errors,errors
        print(json.dumps({'path':path,'mobile':mobile,'checks':'paste/scalars/sequences, preview without mutation, names/dimensions, duplicates, paint, undo/redo, project persistence, invalid input atomicity, builder and private-use symbols','errors':errors}))
        context.close()
    browser.close()
