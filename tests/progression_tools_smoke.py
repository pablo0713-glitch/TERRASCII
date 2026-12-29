"""Keys, locked POIs, physical bypass rejection and persisted progression reports."""
from playwright.sync_api import sync_playwright
import json
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
    for path,mobile in [('/',False),('/dist/TERRASCII.html',False),('/dist/TERRASCII.html',True)]:
        page=browser.new_page(viewport={'width':390 if mobile else 1440,'height':844 if mobile else 1000},is_mobile=mobile,has_touch=mobile);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto('http://127.0.0.1:3000'+path+('?ui=mobile' if mobile else '?ui=desktop'));page.wait_for_selector('.cell')
        def ev(js):return page.evaluate(js)
        ev('selectMap(0);openSemanticWorkbench("generate")');assert ev('loadSemanticProgressionDemo()');ev('setSemanticTab("generate")')
        assert ev('semanticState.version')==3
        assert page.locator('#sem-progression-enabled').is_checked()
        ev('setSemanticTab("pois")');page.locator('#sem-poi-choice').select_option('demo-gate');page.locator('#sem-poi-port-x').fill('0');page.locator('#sem-poi-port-y').fill('0')
        # Commit the focused input before preview, as a real Save click does.
        page.get_by_role('button',name='Save POI',exact=True).click()
        assert ev("semanticState.pois.find(p=>p.id==='demo-gate').port.y===0")
        ev('setSemanticTab("generate")')
        before=ev('JSON.stringify(buildProjectJSON())');assert ev('previewSemanticGeneration()');assert ev('JSON.stringify(buildProjectJSON())')==before
        proof=ev('semanticPreview.result.progression');assert proof['validated'];assert len(proof['physicalChecks'])==1
        events={e['poiId']:e for e in proof['events']};assert events['demo-key']['wave']<events['demo-gate']['wave']<events['demo-boss']['wave']
        assert ev('applySemanticGeneration()');assert ev('semanticState.lastGeneration.progression.validated')
        game=ev('buildSemanticGameExport()');assert game['generation']['progression']['current'];assert game['progression']['enabled'];assert game['version']==3
        assert next(p for p in game['pois'] if p['id']=='demo-gate')['requiresKeys']==['silver-key'];assert next(p for p in game['pois'] if p['id']=='demo-gate')['port']=={'x':0,'y':0}
        ev('undo()');assert ev('semanticState.lastGeneration===undefined');ev('redo()');assert ev('semanticState.lastGeneration.progression.validated')
        saved=ev('buildProjectExportJSON()');assert page.evaluate('(p)=>applyProjectJSON(p)',saved)
        assert ev('buildSemanticGameExport().generation.progression.validated')
        # User edits a key so it is locked by itself: no generation mutation can follow.
        ev('openSemanticWorkbench("pois")');page.locator('#sem-poi-choice').select_option('demo-key');page.locator('#sem-poi-requires').fill('silver-key');assert ev('saveSemanticPOI()')
        ev('setSemanticTab("generate")');before=ev('JSON.stringify(buildProjectJSON())');history=ev('undoStack.length')
        assert ev("JSON.parse(sem('sem-plan-report').textContent).progression.validated===false")
        assert not ev('previewSemanticGeneration()');assert ev('JSON.stringify(buildProjectJSON())')==before;assert ev('undoStack.length')==history
        assert 'Unreachable progression goals' in page.locator('#sem-plan-report').inner_text()
        assert not ev('buildSemanticGameExport().generation.progression.validated')
        ev('setSemanticTab("pois")');page.locator('#sem-poi-choice').select_option('demo-key');page.locator('#sem-poi-requires').fill('');assert ev('saveSemanticPOI()')
        ev('setSemanticTab("generate")')
        assert ev('previewSemanticGeneration() && applySemanticGeneration()')
        assert ev('applyProjectJSON(buildProjectJSON())')
        proof = ev('buildSemanticGameExport().generation.progression')
        assert proof['current'] and proof['validated']
        # A passable cell in the partition permits a physical route around the gate.
        ev('semanticState.layers[0].regions[0].y=1;semanticState.layers[0].regions[0].height-=1;setSemanticTab("generate")')
        before=ev('JSON.stringify(buildProjectJSON())');assert not ev('previewSemanticGeneration()');assert ev('JSON.stringify(buildProjectJSON())')==before
        assert 'shortcut' in page.locator('#sem-plan-report').inner_text()
        # A logical visit condition can deliberately allow physical bypasses.
        ev('setSemanticTab("pois")');page.locator('#sem-poi-choice').select_option('demo-boss');page.locator('#sem-poi-physical').uncheck();assert ev('saveSemanticPOI()')
        ev('setSemanticTab("generate")');assert ev('previewSemanticGeneration()')
        ev("semanticState.pois.find(p=>p.id==='demo-key').map=1;selectMap(0)")
        assert ev("(()=>{try{buildSelectedMapJSON();return false;}catch(e){return e.message.includes('key source');}})()")
        ev('closeSemanticWorkbench();openGridConfig();applyGridConfig()')
        assert ev('!semanticState.progression && !semanticState.pois.length && applyProjectJSON(buildProjectJSON())')
        assert not errors,errors
        if mobile:assert ev('document.documentElement.scrollWidth<=innerWidth')
        print(json.dumps({'path':path,'mobile':mobile,'checks':'key-before-lock, physical prerequisites, config-v3/export, save/load/history, deadlock/bypass rejection and atomic failure','errors':errors}));page.close()
    browser.close()
