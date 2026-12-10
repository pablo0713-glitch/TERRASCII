"""Exercise local pack files and project persistence; serve repository on port 3000."""
from playwright.sync_api import sync_playwright
import json

pack={'format':'terrascii-symbol-pack','version':1,'id':'japanese-forest','name':'Japanese forest','language':'ja','fontFamily':'Example Font','symbols':[{'id':'grove','glyph':'林','name':'Grove','category':'Trees','width':2,'height':1,'foreground':'#aaff88','background':'#23452d','tags':['grove-tag'],'semantic':{'biomeData':{'oak':70,'pine':30},'language':'ja'}}]}
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
    passed=[]
    for path in ['/','/dist/TERRASCII.html']:
        context=browser.new_context(viewport={'width':1440,'height':1000},accept_downloads=True)
        page=context.new_page();errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto('http://127.0.0.1:3000'+path+'?ui=desktop',wait_until='domcontentloaded')
        page.wait_for_selector('.cell');page.evaluate('setForceSingleCell(false)')
        def ev(js):return page.evaluate(js)
        def upload(name,content):
            page.get_by_role('button',name='Import pack…',exact=True).click()
            page.locator('#pack-import-file').set_input_files({'name':name,'mimeType':'application/json' if name.endswith('.json') else 'text/plain','buffer':content})
        ev('openSymbolReference()')
        before=ev('JSON.stringify(buildProjectJSON())')
        upload('japanese.txt','日本日 e\u0301 👩‍🌾\n\0'.encode())
        page.wait_for_function("!document.getElementById('pack-import-confirm').disabled")
        assert '4 accepted' in page.locator('#pack-import-report').inner_text()
        assert '1 duplicates' in page.locator('#pack-import-report').inner_text()
        assert ev('JSON.stringify(buildProjectJSON())')==before
        page.locator('#pack-import-width').fill('2')
        page.get_by_role('button',name='Import pack',exact=True).click()
        assert ev('customLibraryPacks.length')==1
        assert ev('customLibraryPacks[0].symbols.every(s=>s.width===2)')
        ev('undo()');assert ev('customLibraryPacks.length')==0
        ev('redo()');assert ev('customLibraryPacks.length')==1
        # JSON preserves dimensions, colors, categories, tags, and semantic/font metadata.
        upload('japanese.json',json.dumps(pack,ensure_ascii=False).encode())
        page.wait_for_function("!document.getElementById('pack-import-confirm').disabled")
        page.get_by_role('button',name='Import pack',exact=True).click()
        assert page.locator('#library-pack').input_value()=='custom-japanese-forest'
        page.locator('#library-search').fill('grove-tag')
        assert page.locator('.library-choice').count()==1
        page.locator('.library-choice').click();page.locator('#library-paint').click()
        assert ev('tileWidth')==2 and ev('tileBackground')=='#23452d'
        assert ev('currentColor')=='#aaff88'
        page.locator('.cell[data-mi="0"][data-r="1"][data-c="1"]').click()
        assert ev("richTileAt(activeLayer(),0,1,2).symbol.semantic.language")=='ja'
        assert ev("richTileAt(activeLayer(),0,1,2).symbol.fontFamily")=='Example Font'
        # Export a real file, parse it, and preserve the schema and semantic data.
        ev('openSymbolReference()')
        with page.expect_download() as info:page.locator('#library-export-pack').click()
        exported=json.loads(open(info.value.path(),encoding='utf8').read())
        assert exported['symbols'][0]['semantic']['biomeData']['oak']==70
        assert exported['language']=='ja'
        # Reimporting the same ID is rejected with no project mutation.
        before=ev('JSON.stringify(buildProjectJSON())')
        upload('again.json',json.dumps(exported).encode())
        page.wait_for_function("document.getElementById('pack-import-report').textContent.includes('already exists')")
        assert page.locator('#pack-import-confirm').is_disabled()
        assert ev('JSON.stringify(buildProjectJSON())')==before
        page.keyboard.press('Escape')
        assert page.locator('#modal-symbol-ref').evaluate("e=>e.classList.contains('open')")
        # Invalid UTF-8 and malformed records cannot add anything.
        upload('invalid.txt',bytes([0xff,0xfe]))
        page.wait_for_function("document.getElementById('pack-import-report').textContent.includes('UTF-8')")
        assert page.locator('#pack-import-confirm').is_disabled()
        page.keyboard.press('Escape')
        invalid={**pack,'id':'invalid','symbols':[pack['symbols'][0],{'glyph':'ab'}]}
        upload('invalid.json',json.dumps(invalid).encode())
        page.wait_for_function("document.getElementById('pack-import-report').textContent.includes('Symbol 2')")
        assert ev('JSON.stringify(buildProjectJSON())')==before
        page.keyboard.press('Escape')
        # Autosave reload restores packs, palette entries and placed data.
        ev('persistAutosave(false)');page.reload(wait_until='domcontentloaded');page.wait_for_selector('.cell');page.evaluate('setForceSingleCell(false)')
        assert ev('customLibraryPacks.length')==2
        assert ev("richTileAt(activeLayer(),0,1,2).glyph")=='林'
        ev('openSymbolReference()');page.locator('#library-pack').select_option('custom-japanese-forest')
        page.locator('#library-remove-pack').click()
        assert ev('customLibraryPacks.length')==1
        assert ev("categories.flatMap(c=>c.symbols).some(s=>s.char==='林')")
        assert ev("richTileAt(activeLayer(),0,1,2).glyph")=='林'
        ev('undo()');assert ev('customLibraryPacks.length')==2
        # A saved project embeds pack files; invalid embedded packs reject atomically.
        before=ev('JSON.stringify(buildProjectJSON())')
        assert ev("""() => {const p=buildProjectJSON();p.customLibraryPacks[0].symbols[0].width=0;return applyProjectJSON(p);} """)==False
        assert ev('JSON.stringify(buildProjectJSON())')==before
        saved=ev('buildProjectExportJSON()')
        ev('initLayers()');assert ev('customLibraryPacks.length')==0
        assert page.evaluate('p=>applyProjectJSON(p)',saved)
        assert ev('customLibraryPacks.length')==2
        assert ev("richTileAt(activeLayer(),0,1,2).symbol.semantic.language")=='ja'
        # Untrusted names are displayed literally rather than interpreted as HTML.
        ev('openSymbolReference()')
        literal={**pack,'id':'literal-names','name':'Literal names','symbols':[{**pack['symbols'][0],'name':'<img src=x onerror=window.packInjected=true>'}]}
        upload('literal.json',json.dumps(literal).encode())
        page.wait_for_function("!document.getElementById('pack-import-confirm').disabled")
        page.get_by_role('button',name='Import pack',exact=True).click()
        assert page.locator('#library-grid img').count()==0
        assert ev('window.packInjected === undefined')
        page.locator('#library-pack').select_option('custom-japanese-forest')
        assert not errors,errors
        if path=='/':page.screenshot(path='/tmp/terrascii-pack-import-desktop.png')
        context.close();passed.append(path)
    context=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    page=context.new_page();page.goto('http://127.0.0.1:3000/?ui=mobile',wait_until='domcontentloaded')
    page.locator('#tb-tools-btn').tap();page.get_by_role('button',name='Symbol library',exact=True).tap()
    page.get_by_role('button',name='Import pack…',exact=True).tap()
    page.locator('#pack-import-file').set_input_files({'name':'arabic.txt','mimeType':'text/plain','buffer':'شَجَر'.encode()})
    page.wait_for_function("!document.getElementById('pack-import-confirm').disabled")
    page.get_by_role('button',name='Import pack',exact=True).tap()
    assert page.evaluate('customLibraryPacks.length')==1
    assert page.evaluate("customLibraryPacks[0].symbols.some(s=>s.glyph==='شَ')")
    page.screenshot(path='/tmp/terrascii-pack-import-mobile.png')
    context.close();browser.close()
    print(json.dumps({'passed':passed+['mobile Arabic text import'],'checks':'preview before mutation, graphemes, deduplication, JSON metadata/colors, export download, duplicate rejection, UTF-8 errors, atomic validation, undo/remove, palette and tile preservation, project embedding, reload','javascript_errors':[]}))
