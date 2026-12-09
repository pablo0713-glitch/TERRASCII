"""Run against a server started with python3 -m http.server 3000.
Requires Python Playwright and system Chromium; no app dependencies are installed.
"""
from playwright.sync_api import sync_playwright
import json

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium', headless=True, args=['--no-sandbox'])
    checked = []
    urls = ['http://127.0.0.1:3000/', 'http://127.0.0.1:3000/dist/TERRASCII.html']
    for url in urls:
        context = browser.new_context(viewport={'width':1440,'height':1000})
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(url + '?ui=desktop', wait_until='domcontentloaded')
        page.wait_for_selector('.cell')
        assert page.locator('body').evaluate("e=>e.classList.contains('ui-desktop')")
        assert page.locator('#world-grid').evaluate("e=>getComputedStyle(e).display") == 'grid'
        page.evaluate("currentChar='@';currentColor='#ffffff';setMode('paint')")
        cell = page.locator('.cell[data-mi="0"][data-r="0"][data-c="0"]')
        initial = page.evaluate('maps[0][0][0]')
        cell.dispatch_event('mousedown', {'button':0})
        page.mouse.up()
        assert page.evaluate('maps[0][0][0]') == '@'
        page.evaluate('undo()')
        assert page.evaluate('maps[0][0][0]') == initial
        page.evaluate('redo()')
        assert page.evaluate('maps[0][0][0]') == '@'
        assert page.evaluate("mapToText(0).split('\\n')[0][0]") == '@'
        assert page.evaluate('''() => {
          const original=buildProjectJSON();
          const restored=TerrasciiTiles.deserialize(TerrasciiTiles.serialize(original));
          return JSON.stringify(restored)===JSON.stringify(original);
        }''')
        assert page.evaluate('applyProjectJSON(JSON.parse(JSON.stringify(buildProjectJSON())))')
        assert page.evaluate("parseSymbolBiomeName('Mixed | pine:70, oak').biomeData.oak") == 30
        page.evaluate('openSymbolReference();setSymbolReferenceTab("list")')
        assert page.locator('.library-choice').count() == 95
        page.evaluate('setSymbolReferenceTab("examples")')
        for glyph in ['∴','≡','↑']:
            assert glyph in page.locator('#library-grid').inner_text()
        page.evaluate('closeModal("modal-symbol-ref");persistAutosave(false)')
        page.reload(wait_until='domcontentloaded')
        page.wait_for_selector('.cell')
        assert page.evaluate('maps[0][0][0]') == '@'
        page.evaluate('setActiveLayer(2)')
        assert page.evaluate('activeLayerIdx') == 2
        page.evaluate('''() => {
          setActiveLayer(0);openGenModal();genTab='weighted';genTiles=new Set([0]);
          genCats=new Set(genEligibleCats().map(c=>c.id));
          genWeightState={};genEligibleCats().forEach(c=>c.symbols.forEach(s=>genWeightState[s.char]={weight:s.char==='.'?100:0}));
          genFill='overwrite';genCoherence=0;runGeneration();
        }''')
        assert page.evaluate("maps[0].every(row=>row.every(ch=>ch==='.'))")
        assert not errors, errors
        mobile = browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
        mp = mobile.new_page()
        mp.on('pageerror',lambda e: errors.append(str(e)))
        mp.goto(url+'?ui=mobile',wait_until='domcontentloaded')
        mp.wait_for_selector('.cell',state='attached')
        assert mp.locator('body').evaluate("e=>e.classList.contains('ui-mobile')")
        assert not errors,errors
        mobile.close()
        context.close()
        checked.append(url)
    browser.close()
    print(json.dumps({'passed':checked,'checks':'desktop/mobile, CSS, paint, undo/redo, text, live v2/v3 round-trip, biome parsing, reference, autosave, layers, weighted generation','javascript_errors':[]}))
