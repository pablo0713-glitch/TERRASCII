"""A local font remains usable per symbol while the global font stays different."""
from playwright.sync_api import sync_playwright
import json,os
font=os.environ.get('TERRASCII_TEST_FONT','/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf')
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
    for path in ['/','/dist/TERRASCII.html']:
        context=browser.new_context();page=context.new_page();errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto('http://127.0.0.1:3000'+path+'?ui=desktop');page.wait_for_selector('.cell')
        def ev(code):return page.evaluate(code)
        ev('selectMap(0);openFontTools()');page.locator('#font-file').set_input_files(font)
        page.wait_for_function("document.getElementById('font-tool-report').textContent.includes('Font loaded')")
        font_id=ev('draftFontSettings.localFonts[0].id')
        page.locator('#font-choice').select_option('serif');assert ev('applyFontTools()');ev('fontReadyPromise')
        ev('openSymbolDefaults(categories[0].symbols[0],categories[0])');page.locator('#tile-pref-font').select_option(font_id);assert ev('applyTileStyle()')
        ev("paintPlacement(0,0,0,pickBrushSymbol());refreshMap(0)")
        assert font_id in page.locator('.cell[data-mi="0"][data-r="0"][data-c="0"]').evaluate('e=>getComputedStyle(e).fontFamily')
        assert ev('mapFontSettings.selected')=='serif'
        saved=ev('buildProjectJSON()');assert page.evaluate('(p)=>applyProjectJSON(p)',saved);ev('fontReadyPromise');ev('buildGrid()')
        assert ev("resolveFontPreference(categories[0].symbols[0].fontFamily).includes('Terrascii-')")
        html=ev('buildSelectedMapHtmlExport()');assert font_id in html and '@font-face' in html
        fresh=browser.new_context();ep=fresh.new_page();ep.set_content(html);ep.evaluate('document.fonts.ready')
        assert ep.evaluate("id=>Array.from(document.fonts).some(f=>f.family==='Terrascii-'+id&&f.status==='loaded')",font_id)
        fresh.close()
        ev('openFontTools()');page.locator('#font-symbol-preferences').uncheck();assert ev('applyFontTools()')
        assert ev("resolveFontPreference(categories[0].symbols[0].fontFamily)")=='serif'
        assert not errors,errors
        print(json.dumps({'path':path,'checks':'per-symbol local font decoding, saved defaults, global fallback override, project reload and independent HTML export','errors':errors}))
        context.close()
    browser.close()
