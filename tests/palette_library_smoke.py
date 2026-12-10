"""Choose library symbols from existing and new palette builder rows."""
from playwright.sync_api import sync_playwright
import json
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
    for path,mobile in [('/',False),('/dist/TERRASCII.html',False),('/',True)]:
        context=browser.new_context(viewport={'width':390 if mobile else 1440,'height':844 if mobile else 1000},is_mobile=mobile,has_touch=mobile)
        page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto('http://127.0.0.1:3000'+path+('?ui=mobile' if mobile else '?ui=desktop'));page.wait_for_selector('.cell')
        def ev(js):return page.evaluate(js)
        ev("selectMap(0);categories.push({id:'picker-test',name:'My forest',color:'#55aa33',symbols:[{id:'custom-tree',char:'T',name:'Custom tree',semantic:{biomeData:{oak:100}}}]});buildPalette();openPaletteEditor()")
        card=page.locator('#palette-editor-body .cat-card').last
        card.get_by_role('button',name='Library…',exact=True).click()
        assert page.locator('#modal-symbol-ref').is_visible();assert not page.locator('#modal-palette').is_visible()
        assert page.locator('#library-add').inner_text()=='Use symbol'
        page.locator('#library-pack').select_option('samples');page.locator('#library-search').fill('林');page.locator('.library-choice').first.click()
        chosen=ev('libraryFocus');assert ev('librarySelection.size')==1
        page.locator('#library-add').click();assert page.locator('#modal-palette').is_visible()
        result=ev("categories.find(cat=>cat.id==='picker-test').symbols[0]")
        assert result['id']=='custom-tree';assert result['char']==chosen['glyph'];assert result['name']==chosen['name'];assert result['width']==chosen['width'];assert result['libraryId']==chosen['id'];assert result['semantic']['biomeData']['oak']==100
        # Add several symbols directly to the selected category, not a generated library category.
        card.get_by_role('button',name='Add from library…',exact=True).click();page.locator('#library-search').fill('');page.locator('#library-pack').select_option('cp437')
        page.locator('.library-choice').nth(1).click();page.locator('.library-choice').nth(2).click();assert ev('librarySelection.size')==2
        ids=ev('[...librarySelection]');page.locator('#library-add').click()
        assert ev("categories.find(c=>c.id==='picker-test').symbols.length")==3
        assert ev("categories.filter(c=>c.name.startsWith('Library ·')).length")==0
        # Cancel preserves unsaved type/paste input, and normal browsing restores standard actions.
        card.locator('.sym-edit-row').last.locator('input[type=text]').first.fill('🌲')
        card.get_by_role('button',name='Add from library…',exact=True).click();page.keyboard.press('Escape')
        assert page.locator('#modal-palette').is_visible();assert card.locator('.sym-edit-row').last.locator('input[type=text]').first.input_value()=='🌲'
        card.get_by_role('button',name='Add from library…',exact=True).click();page.get_by_role('button',name='Close symbol library',exact=True).click();assert page.locator('#modal-palette').is_visible()
        # Same library identity cannot be added twice within the category.
        card.get_by_role('button',name='Add from library…',exact=True).click()
        page.evaluate('(ids)=>{ids.forEach(id=>librarySelection.add(id));updateLibrarySelection()}',ids)
        page.locator('#library-add').click();assert ev("categories.find(c=>c.id==='picker-test').symbols.length")==3
        ev('closePaletteEditor();undo()');assert ev("categories.find(c=>c.id==='picker-test').symbols.length")==1
        ev('redo()');assert ev("categories.find(c=>c.id==='picker-test').symbols.length")==3
        saved=ev('buildProjectJSON()');assert page.evaluate('(project)=>applyProjectJSON(project)',saved)
        assert ev("categories.find(c=>c.id==='picker-test').symbols[0].libraryId")==chosen['id']
        ev('openSymbolReference()');assert page.locator('#library-add').inner_text()=='Add to palette';assert page.locator('#library-paint').is_visible()
        assert not errors,errors
        print(json.dumps({'path':path,'mobile':mobile,'checks':'replacement identity/defaults/metadata, category multiselect, duplicate prevention, type/paste preservation, cancel/escape, undo/redo, save/load and normal library actions','errors':errors}))
        context.close()
    browser.close()
