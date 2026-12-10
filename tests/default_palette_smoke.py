"""Library-backed terrain defaults and preservation of saved custom palettes."""
from playwright.sync_api import sync_playwright
import json
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
    for path,mobile in [('/',False),('/dist/TERRASCII.html',False),('/dist/TERRASCII.html',True)]:
        page=browser.new_page(viewport={'width':390 if mobile else 1440,'height':844 if mobile else 1000},is_mobile=mobile,has_touch=mobile);errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto('http://127.0.0.1:3000'+path+('?ui=mobile' if mobile else '?ui=desktop'));page.wait_for_selector('.cell')
        def ev(js):return page.evaluate(js)
        assert ev('categories.map(c=>c.name)')==['Land','Water','Elevation','Vegetation','Features','Empty']
        assert ev('categories.flatMap(c=>c.symbols).length')==49
        assert ev('genEligibleCats().every(c=>c.name!=="Water")')
        assert ev('genEligibleCats().some(c=>c.name==="Vegetation")')
        ev("""() => {selectMap(0);let i=0;for(const cat of categories)for(const symbol of cat.symbols){if(symbol.char===' ')continue;selectPaletteSymbol(symbol,cat);paintPlacement(0,Math.floor(i/12)+2,i%12+1,pickBrushSymbol());i++;}refreshMap(0);}""")
        assert ev('Object.values(richRecords(activeLayer())).length')==48
        assert ev('Object.values(richRecords(activeLayer())).every(t=>t.width===1&&t.height===1&&libraryById.get(t.symbol.libraryId).glyph===t.glyph&&t.symbol.semantic.mapFeature)')
        assert ev('TerrasciiTiles.validate(buildProjectJSON()).version')==3
        saved=ev('buildProjectJSON()');assert page.evaluate('(p)=>applyProjectJSON(p)',saved)
        assert ev('Object.values(richRecords(activeLayer())).length')==48
        # Loading a saved custom/legacy terrain palette must not append refreshed defaults.
        ev("categories=[{id:'custom',name:'Custom forest',color:'#778899',symbols:[{id:'old-tree',char:'T',name:'Old tree | oak:100',width:1,height:1}]}];activeLayer().categories=categories;buildPalette()")
        saved=ev('buildProjectJSON()');assert page.evaluate('(p)=>applyProjectJSON(p)',saved)
        assert ev('categories.length')==1;assert ev('categories[0].symbols.length')==1
        assert ev("categories[0].symbols[0].name")=='Old tree | oak:100'
        page.on('dialog',lambda d:d.accept())
        ev('resetActivePaletteToDefault()');assert ev('categories.flatMap(c=>c.symbols).length')==49
        ev('undo()');assert ev('categories[0].name')=='Custom forest'
        ev('redo()');assert ev('categories[0].name')=='Land'
        if not mobile and path=='/':page.screenshot(path='/tmp/terrascii-default-palette.png')
        assert not errors,errors
        print(json.dumps({'path':path,'mobile':mobile,'checks':'49 library-linked defaults, 1x1 painting, semantic metadata, water exclusion, project reload, custom palette preservation, reset/undo/redo','errors':errors}));page.close()
    browser.close()
