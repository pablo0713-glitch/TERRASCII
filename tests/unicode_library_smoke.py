"""Substantial Unicode category browsing, search, painting, export and persistence."""
from playwright.sync_api import sync_playwright
import json
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
    for path,mobile in [('/',False),('/dist/TERRASCII.html',False),('/dist/TERRASCII.html',True)]:
        context=browser.new_context(viewport={'width':390 if mobile else 1440,'height':844 if mobile else 1000},is_mobile=mobile,has_touch=mobile)
        page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto('http://127.0.0.1:3000'+path+('?ui=mobile' if mobile else '?ui=desktop'));page.wait_for_selector('.cell');page.evaluate('setForceSingleCell(false)')
        def ev(code):return page.evaluate(code)
        ev('selectMap(0);openSymbolReference()')
        assert page.locator('#library-pack optgroup[label="Unicode categories"] option').count()==34
        report=ev("""() => {
          const counts={};for(const pack of symbolLibraryPacks.filter(pack=>pack.group==='unicode')){
            document.getElementById('library-pack').value=pack.id;renderSymbolLibrary(true);
            if(document.querySelectorAll('.library-choice').length!==Math.min(96,pack.symbols.length))throw Error('Incorrect page '+pack.id);
            if(pack.symbols.length>96){changeLibraryPage(1);if(libraryPage!==1)throw Error('Pagination '+pack.id);}
            counts[pack.id]=pack.symbols.length;
          }
          return {counts,entries:librarySymbols.length,unique:new Set(librarySymbols.map(s=>s.glyph)).size};
        }""")
        assert report['entries']>15000;assert report['unique']>11000
        page.locator('#library-pack').select_option('unicode-music');page.locator('#library-search').fill('U+1D11E');assert page.locator('.library-choice').count()==1
        page.locator('.library-choice').click();assert 'G CLEF' in page.locator('#library-detail-text').inner_text()
        assert ev("TerrasciiPackIO.parseJSON(JSON.stringify(TerrasciiPackIO.toJSON(symbolLibraryPacks.find(p=>p.id==='unicode-music')))).pack.symbols.length")>=300
        page.locator('#library-pack').select_option('unicode-spaces');page.locator('#library-search').fill('U+2003');page.locator('.library-choice').click()
        assert page.locator('.library-choice-glyph').inner_text()=='␠';assert 'blank by design' in page.locator('#library-detail-text').inner_text()
        ev('clearLibrarySelection()');page.locator('#library-pack').select_option('unicode-cjk');page.locator('#library-search').fill('U+6797');page.locator('.library-choice').click()
        assert ev('libraryFocus.width')==2;page.locator('#library-paint').click()
        ev("paintPlacement(0,0,0,pickBrushSymbol());refreshMap(0)");assert ev('richTileAt(activeLayer(),0,0,1).width')==2
        saved=ev('buildProjectJSON()');assert page.evaluate('(project)=>applyProjectJSON(project)',saved)
        assert ev("richTileAt(activeLayer(),0,0,0).glyph")=='林'
        # Rebuilding catalogs after load/import keeps all built-in options and clears stale search caches.
        ev('openSymbolReference()');assert page.locator('#library-pack optgroup[label="Unicode categories"] option').count()==34
        page.locator('#library-search').fill('');page.locator('#library-pack').select_option('all');page.locator('#library-search').fill('alchemy');assert page.locator('.library-choice').count()>0
        ev("closeSymbolLibrary();openPaletteEditor()")
        page.locator('#palette-editor-body .cat-card').first.get_by_role('button',name='Add from library…',exact=True).click()
        page.locator('#library-search').fill('');page.locator('#library-pack').select_option('unicode-currency');page.locator('#library-search').fill('U+20BF');page.locator('.library-choice').click();page.locator('#library-add').click()
        assert ev("categories[0].symbols.some(s=>s.char==='₿'&&s.libraryId==='unicode-currency-U+20BF')")
        assert not errors,errors
        print(json.dumps({'path':path,'mobile':mobile,'entries':report['entries'],'unique':report['unique'],'checks':'34 new categories plus ASCII, paging, names/codepoint search, supplementary glyphs, spaces, CJK defaults, export, painting, reload, picker','errors':errors}))
        context.close()
    browser.close()
