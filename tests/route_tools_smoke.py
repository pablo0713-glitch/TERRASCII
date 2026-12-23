"""Mixed lake/route atomic staging, metadata, presets and mobile controls."""
from playwright.sync_api import sync_playwright
import json
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
    for path in ['/','/dist/TERRASCII.html']:
        page=browser.new_page(viewport={'width':1440,'height':1000});errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto('http://127.0.0.1:3000'+path+'?ui=desktop');page.wait_for_selector('.cell')
        def ev(code):return page.evaluate(code)
        ev("""() => {setForceSingleCell(false);selectMap(0);openGenModal();genTiles=new Set([0]);genFill='overwrite';document.getElementById('wtr-lakes').value=1;document.getElementById('wtr-rad-min').value=3;document.getElementById('wtr-rad-max').value=4;document.getElementById('wtr-lake-seed').value=1;document.getElementById('route-piece-width').value=2;document.getElementById('route-piece-height').value=2;document.getElementById('route-piece-fill').checked=true;waterRings=[{sym:'~',width:1}];riverPairs=[{type:'river',src:{wx:0,wy:0},dst:{wx:17,wy:17}}];} """)
        assert ev('runWaterGen()')
        assert ev("Object.values(richRecords(activeLayer())).every(t=>t.width===2&&t.height===2&&t.style.background==='#234567'&&t.semantic.route.kind==='river')")
        assert ev('TerrasciiTiles.validate(buildProjectJSON()).version')==3
        state=ev('buildProjectJSON()');assert page.evaluate('(p)=>applyProjectJSON(p)',state);ev('setForceSingleCell(false)')
        assert ev('routeSettings.width')==2
        preset=ev("capturePreset('Route example')");assert preset['routePieces']['width']==2
        ev("routeSettings.width=1;showRouteSettings()");page.evaluate('(p)=>applyPreset(p)',preset);assert ev('routeSettings.width')==2
        # Failed route planning after lakes have been staged must leave every layer unchanged.
        ev("genFill='skip';riverPairs=[{type:'river',src:{wx:0,wy:0},dst:{wx:17,wy:17}}]")
        before=ev('JSON.stringify(buildProjectJSON().layers)');history=ev('undoStack.length')
        assert not ev('runWaterGen()');assert ev('JSON.stringify(buildProjectJSON().layers)')==before;assert ev('undoStack.length')==history
        ev("openGenModal();setGenTab('water');runGeneration()");assert page.locator('#modal-gen').is_visible();assert ev('JSON.stringify(buildProjectJSON().layers)')==before
        # Lake writes protect arbitrary occupied symbols in Skip mode.
        ev("initMaps();buildGrid();genTiles=new Set([0]);for(let r=0;r<TILE_H;r++)for(let c=0;c<TILE_W;c++)setEditorCell(0,r,c,'X');riverPairs=[]")
        before=ev('JSON.stringify(buildProjectJSON().layers)');assert ev('runWaterGen()');assert ev('JSON.stringify(buildProjectJSON().layers)')==before
        # Combining sequences must remain one route glyph rather than being truncated.
        ev("initMaps();buildGrid();genFill='overwrite';document.getElementById('route-piece-width').value=1;document.getElementById('route-piece-height').value=1;document.getElementById('route-road-h').value='é';roadPairs=[{type:'road',src:{wx:0,wy:0},dst:{wx:5,wy:0}}]")
        assert ev('runRoadsGen()');assert ev("Object.values(richRecords(activeLayer())).every(t=>t.glyph==='é')")
        assert not errors,errors
        print(json.dumps({'path':path,'checks':'lake/route transactions, route metadata and backgrounds, save/load, presets, arbitrary-symbol skip protection, grapheme route styles','errors':errors}))
        page.close()
    context=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    page=context.new_page();page.goto('http://127.0.0.1:3000/?ui=mobile');page.wait_for_selector('.cell')
    page.evaluate("selectMap(0);openSheet('sheet-tools')")
    page.get_by_role('button',name='Text labels…',exact=True).last.click();assert page.locator('#modal-text-labels').is_visible()
    page.locator('#label-text').fill('वन');assert page.evaluate('applyTextLabel()')
    page.evaluate("paintPlacement(0,4,0,{char:'林',color:'#abcdef'},2,1);openSheet('sheet-tools')")
    page.get_by_role('button',name='Edit placed tile…',exact=True).last.click();assert page.locator('#modal-placement-inspector').is_visible()
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    print(json.dumps({'checks':'mobile label and placement controls, viewport fit'}))
    browser.close()
