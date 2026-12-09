"""SGR interchange browser checks; serve repository on port 3000."""
from playwright.sync_api import sync_playwright
import json
source='\x1b[38;2;170;255;136;48;2;35;69;45m林█\r\n\x1b[94mA \x1b[0m'
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
    passed=[]
    for path in ['/','/dist/TERRASCII.html']:
        context=browser.new_context(viewport={'width':1440,'height':1000},accept_downloads=True)
        page=context.new_page();errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto('http://127.0.0.1:3000'+path+'?ui=desktop',wait_until='domcontentloaded');page.wait_for_selector('.cell')
        def ev(js):return page.evaluate(js)
        def file(data):page.locator('#ansi-file').set_input_files({'name':'map.ans','mimeType':'application/octet-stream','buffer':data})
        ev("paintPlacement(0,0,0,{char:'T',color:'#22aa22'},2,2,'#112233');refreshMap(0)")
        original=ev('JSON.stringify(buildProjectJSON())')
        page.get_by_role('button',name='ANSI colors…',exact=True).first.click()
        assert page.locator('#ansi-download').is_disabled()
        assert 'incompatible' in page.locator('#ansi-export-report').inner_text()
        file(source.encode())
        page.wait_for_function("!document.getElementById('ansi-import-confirm').disabled")
        assert ev('JSON.stringify(buildProjectJSON())')==original
        page.locator('#ansi-offset-x').fill('1');page.locator('#ansi-offset-y').fill('1')
        page.get_by_role('button',name='Import to active map',exact=True).click()
        assert ev("maps[0][0][0]")==' '
        assert ev("richTileAt(activeLayer(),0,1,2).glyph")=='林'
        assert ev("richTileAt(activeLayer(),0,1,2).width")==2
        assert ev("richTileAt(activeLayer(),0,1,3).style.background")=='#23452d'
        assert ev("richTileAt(activeLayer(),0,2,1).style.foreground")=='#0000ff'
        ev('undo()');assert ev('JSON.stringify(buildProjectJSON())')==original
        ev('redo()')
        # Compatible UTF-8 export preserves CJK widths, foregrounds and backgrounds.
        ev('openAnsiTools()')
        assert not page.locator('#ansi-download').is_disabled()
        with page.expect_download() as info:page.locator('#ansi-download').click()
        data=open(info.value.path(),'rb').read()
        art=page.evaluate('data=>TerrasciiAnsi.parse(TerrasciiAnsi.decode(new Uint8Array(data)))',list(data))
        assert art['width']==18 and art['height']==18
        cell=next(c for c in art['rows'][1] if c['x']==1)
        assert cell['glyph']=='林' and cell['width']==2 and cell['background']=='#23452d'
        # CP437 can't represent CJK; replacement is explicit and never changes the source.
        before=ev('JSON.stringify(buildProjectJSON())')
        page.locator('#ansi-encoding').select_option('cp437')
        assert page.locator('#ansi-download').is_disabled()
        page.locator('#ansi-replace').check()
        with page.expect_download() as info:page.locator('#ansi-download').click()
        cp=open(info.value.path(),'rb').read();assert 0xdb in cp
        art=page.evaluate("data=>TerrasciiAnsi.parse(TerrasciiAnsi.decode(new Uint8Array(data),'cp437'))",list(cp))
        assert next(c for c in art['rows'][1] if c['x']==1)['glyph']=='?'
        assert ev('JSON.stringify(buildProjectJSON())')==before
        # Palette modes run through actual export and round-trip the generated controls.
        for mode in ['16','256']:
            page.locator('#ansi-color-mode').select_option(mode)
            with page.expect_download() as info:page.locator('#ansi-download').click()
            quantized=open(info.value.path(),'rb').read()
            assert page.evaluate("data=>TerrasciiAnsi.parse(TerrasciiAnsi.decode(new Uint8Array(data),'cp437')).width",list(quantized))==18
        # CP437 input is decoded deliberately, rather than guessed.
        file(bytes([0x1b,0x5b,0x33,0x31,0x6d,0xdb]))
        page.wait_for_function("!document.getElementById('ansi-import-confirm').disabled")
        assert ev("ansiImportArt.rows[0][0].glyph")=='█'
        # Cursor commands and oversized input fail before mutation.
        file(b'\x1b[2JX')
        page.wait_for_function("document.getElementById('ansi-import-report').textContent.includes('Only SGR')")
        assert page.locator('#ansi-import-confirm').is_disabled()
        assert ev('JSON.stringify(buildProjectJSON())')==before
        page.locator('#ansi-encoding').select_option('utf8')
        file(b'A'*19)
        page.wait_for_function("document.getElementById('ansi-import-report').textContent.includes('does not fit')")
        assert page.locator('#ansi-import-confirm').is_disabled()
        assert ev('JSON.stringify(buildProjectJSON())')==before
        # Unsupported glyphs and partial layer overlaps are reported in composite exports.
        page.keyboard.press('Escape')
        ev("clearAll();paintPlacement(0,1,1,{char:'林',color:'#ffffff'},2,1,'#223344');setActiveLayer(2);activeLayer().visible=true;setEditorCell(0,1,2,'X');refreshMap(0);openAnsiTools()")
        page.locator('#ansi-replace').uncheck();page.locator('#ansi-scope').select_option('composite')
        assert page.locator('#ansi-download').is_disabled()
        assert 'overlap' in page.locator('#ansi-export-report').inner_text()
        page.locator('#ansi-replace').check();assert not page.locator('#ansi-download').is_disabled()
        page.keyboard.press('Escape')
        ev("setActiveLayer(0);clearAll();paintPlacement(0,1,1,{char:'👩‍🌾',color:'#ffffff'},2,1,'');openAnsiTools()")
        page.locator('#ansi-replace').uncheck();assert page.locator('#ansi-download').is_disabled()
        assert 'Glyph width' in page.locator('#ansi-export-report').inner_text()
        # Importing ignores brush overrides and preserves its own file-defined widths.
        ev("setForceSingleCell(true)")
        file(source.encode());page.wait_for_function("!document.getElementById('ansi-import-confirm').disabled")
        page.get_by_role('button',name='Import to active map',exact=True).click()
        assert ev("richTileAt(activeLayer(),0,0,1).width")==2
        ev('persistAutosave(false)');page.reload(wait_until='domcontentloaded');page.wait_for_selector('.cell')
        assert ev("richTileAt(activeLayer(),0,0,1).style.background")=='#23452d'
        assert not errors,errors
        if path=='/':ev('openAnsiTools()');page.screenshot(path='/tmp/terrascii-ansi-desktop.png')
        context.close();passed.append(path)
    context=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    page=context.new_page();page.goto('http://127.0.0.1:3000/?ui=mobile',wait_until='domcontentloaded')
    page.locator('#tb-tools-btn').tap();page.get_by_role('button',name='ANSI colors…',exact=True).last.tap()
    page.locator('#ansi-file').set_input_files({'name':'color.ans','mimeType':'application/octet-stream','buffer':b'\x1b[31;44mA\x1b[0m'})
    page.wait_for_function("!document.getElementById('ansi-import-confirm').disabled")
    page.get_by_role('button',name='Import to active map',exact=True).tap()
    assert page.evaluate("richTileAt(activeLayer(),0,0,0).style.background")=='#000080'
    page.evaluate('openAnsiTools()');page.screenshot(path='/tmp/terrascii-ansi-mobile.png')
    context.close();browser.close()
    print(json.dumps({'passed':passed+['mobile ANSI import'],'checks':'preview without mutation, colors/wide footprints, whole-tile replacement/undo, UTF-8 and CP437 downloads, 16/256 quantization, strict/fallback export, unsupported commands, boundaries, overlap, emoji, brush independence, reload','javascript_errors':[]}))
