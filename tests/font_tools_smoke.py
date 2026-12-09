"""Font browser checks; requires system DejaVu Sans Mono and a server on port 3000."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json, os
font_path=os.environ.get('TERRASCII_TEST_FONT','/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf')
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
    outcomes=[]
    for path in ['/','/dist/TERRASCII.html']:
        context=browser.new_context(viewport={'width':1440,'height':1000},accept_downloads=True)
        page=context.new_page();errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto('http://127.0.0.1:3000'+path+'?ui=desktop',wait_until='domcontentloaded')
        page.wait_for_selector('.cell')
        def ev(js):return page.evaluate(js)
        ev("paintPlacement(0,1,1,{char:'林',color:'#aaff88'},2,1,'#23452d');refreshMap(0)")
        before=ev('JSON.stringify(buildProjectJSON().layers)')
        page.get_by_role('button',name='Map font…',exact=True).first.click()
        page.locator('#font-choice').select_option('serif')
        page.get_by_role('button',name='Apply font',exact=True).click()
        ev('fontReadyPromise')
        assert ev('mapFontSettings.selected')=='serif'
        assert page.locator('.cell').first.evaluate('e=>getComputedStyle(e).fontFamily')=='serif'
        assert ev('JSON.stringify(buildProjectJSON().layers)')==before
        ev('undo()');ev('fontReadyPromise');assert ev('mapFontSettings.selected')=='default'
        ev('redo()');ev('fontReadyPromise');assert ev('mapFontSettings.selected')=='serif'
        # The actual font decoder loads the file before it is committed.
        ev('openFontTools()')
        page.locator('#font-file').set_input_files(font_path)
        page.wait_for_function("document.getElementById('font-tool-report').textContent.includes('Font loaded')")
        assert ev('mapFontSettings.localFonts.length')==0
        page.get_by_role('button',name='Cancel',exact=True).last.click()
        assert ev('mapFontSettings.localFonts.length')==0
        ev('openFontTools()');page.locator('#font-file').set_input_files(font_path)
        page.wait_for_function("document.getElementById('font-tool-report').textContent.includes('Font loaded')")
        page.get_by_role('button',name='Apply font',exact=True).click();ev('fontReadyPromise')
        font_id=ev('mapFontSettings.selected')
        assert font_id.startswith('local-')
        assert ev('localFontFaces.get(mapFontSettings.selected).loaded')
        assert font_id in page.locator('.cell .tile-glyph-surface').first.evaluate('e=>getComputedStyle(e).fontFamily')
        assert ev('JSON.stringify(buildProjectJSON().layers)')==before
        # Font choice and actual bytes survive project saves and autosave restoration.
        saved=ev('buildProjectJSON()')
        assert len(saved['fontSettings']['localFonts'][0]['data'])>1000
        ev('persistAutosave(false)');page.reload(wait_until='domcontentloaded');page.wait_for_selector('.cell');ev('fontReadyPromise')
        assert ev('mapFontSettings.selected')==font_id
        assert ev('localFontFaces.get(mapFontSettings.selected).loaded')
        assert ev('JSON.stringify(buildProjectJSON().layers)')==before
        # Library preview uses the selected font as well.
        ev('openSymbolReference()')
        page.locator('#library-pack').select_option('samples');page.locator('#library-search').fill('林');page.locator('.library-choice').click()
        assert font_id in page.locator('#library-preview').evaluate('e=>getComputedStyle(e).fontFamily')
        page.keyboard.press('Escape')
        # A fresh browser context decodes the embedded HTML export, independently of app state.
        exported=ev('buildSelectedMapHtmlExport()')
        assert '@font-face' in exported and 'data:font/ttf;base64,' in exported
        fresh=browser.new_context();ep=fresh.new_page();ep.set_content(exported)
        ep.evaluate('document.fonts.ready')
        assert ep.evaluate("document.fonts.check('600 15px '+JSON.stringify('Terrascii-'+"+json.dumps(font_id)+"))")
        assert font_id in ep.locator('.ascii-map').evaluate('e=>getComputedStyle(e).fontFamily')
        assert ep.locator('.ascii-map').evaluate('e=>getComputedStyle(e).fontWeight')=='600'
        assert ep.evaluate("id=>Array.from(document.fonts).some(f=>f.family==='Terrascii-'+id && f.status==='loaded')",font_id)
        fresh.close()
        # Both a bad container and an invalid font with a valid header leave project settings unchanged.
        before_font=ev('JSON.stringify(mapFontSettings)')
        for bad in [b'not a font',bytes([0,1,0,0,0,0,0,0])]:
            ev('openFontTools()')
            page.locator('#font-file').set_input_files({'name':'broken.ttf','mimeType':'font/ttf','buffer':bad})
            page.wait_for_function("document.getElementById('font-tool-report').textContent!=='Checking font…'")
            assert 'Font loaded' not in page.locator('#font-tool-report').inner_text()
            assert ev('JSON.stringify(mapFontSettings)')==before_font
            page.keyboard.press('Escape')
        # Fit reduces overly wide glyphs while preserving the stored footprint.
        ev("mapFontSettings.fitGlyphs=true")
        fitted=ev("mapGlyphFontSize('W'+'\\u0301'.repeat(8),1,1)")
        ev("mapFontSettings.fitGlyphs=false")
        natural=ev("mapGlyphFontSize('W'+'\\u0301'.repeat(8),1,1)")
        assert fitted<natural
        ev('mapFontSettings.fitGlyphs=true')
        # Invalid font metadata rejects project loading atomically.
        original=ev('JSON.stringify(buildProjectJSON())')
        assert ev("""() => {const p=buildProjectJSON();p.fontSettings.selected='missing';return applyProjectJSON(p);} """)==False
        assert ev('JSON.stringify(buildProjectJSON())')==original
        # A named system family is a preference, without changing layout or requesting URLs.
        ev('openFontTools()');page.locator('#font-choice').select_option('system');page.locator('#font-system-family').fill('DejaVu Sans Mono')
        page.get_by_role('button',name='Apply font',exact=True).click();ev('fontReadyPromise')
        assert 'DejaVu Sans Mono' in ev('activeMapFontStack()')
        # Uploaded fonts can be removed and restored with undo.
        ev('openFontTools()');page.locator('#font-choice').select_option(font_id);page.locator('#font-remove').click()
        page.get_by_role('button',name='Apply font',exact=True).click();ev('fontReadyPromise')
        assert ev('mapFontSettings.localFonts.length')==0
        ev('undo()');ev('fontReadyPromise');assert ev('mapFontSettings.localFonts.length')==1
        # New projects reset fonts; opening the saved project restores them.
        ev('initLayers()');assert ev('mapFontSettings.selected')=='default'
        assert page.evaluate('p=>applyProjectJSON(p)',saved);ev('fontReadyPromise')
        assert ev('mapFontSettings.selected')==font_id
        ev('buildGrid();openFontTools()')
        if path=='/':page.screenshot(path='/tmp/terrascii-font-tools-desktop.png')
        assert not errors,errors
        context.close();outcomes.append(path)
    context=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    page=context.new_page();page.goto('http://127.0.0.1:3000/?ui=mobile',wait_until='domcontentloaded')
    page.locator('#tb-tools-btn').tap();page.locator('#sheet-tools').get_by_role('button',name='Map font…',exact=True).tap()
    page.locator('#font-choice').select_option('sans-serif');page.get_by_role('button',name='Apply font',exact=True).tap()
    page.evaluate('fontReadyPromise');assert page.evaluate('mapFontSettings.selected')=='sans-serif'
    page.evaluate('openFontTools()');page.screenshot(path='/tmp/terrascii-font-tools-mobile.png')
    context.close();browser.close()
    print(json.dumps({'passed':outcomes+['mobile font controls'],'checks':'presets, actual local font decoding, embedded project reload, independent HTML font restoration, previews, invalid uploads, fit, atomic metadata validation, undo/remove/new project','javascript_errors':[]}))
