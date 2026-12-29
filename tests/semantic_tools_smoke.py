"""Universal metadata, custom layers, POIs, roads, transactions and v4 round-trip."""
from playwright.sync_api import sync_playwright
import json
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
    for path,mobile in [('/',False),('/dist/TERRASCII.html',False),('/dist/TERRASCII.html',True)]:
        page=browser.new_page(viewport={'width':390 if mobile else 1440,'height':844 if mobile else 1000},is_mobile=mobile,has_touch=mobile);errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto('http://127.0.0.1:3000'+path+('?ui=mobile' if mobile else '?ui=desktop'));page.wait_for_selector('.cell')
        def ev(code):return page.evaluate(code)
        assert ev('buildProjectJSON().version')==3
        ev('selectMap(0);openSemanticWorkbench("fields")')
        page.locator('#sem-field-key').fill('ownership.faction');page.locator('#sem-field-name').fill('Faction');page.locator('#sem-field-default').fill('"Unclaimed"');assert ev('saveSemanticField()')
        assert ev('buildProjectJSON().version')==4
        ev('setSemanticTab("layers")');page.locator('#sem-layer-name').fill('Ownership');assert ev('saveSemanticLayer()')
        ev('setSemanticTab("regions")');page.locator('#sem-region-name').fill('North country');page.locator('#sem-region-width').fill('4');page.locator('#sem-region-height').fill('4')
        page.locator('#sem-region-syntax').fill('North country | ownership.faction="North"; movement.cost=3');ev('parseSemanticForm("sem-region")');assert ev('saveSemanticRegion()')
        assert ev('resolvedSemanticCell(0,1,1).values["ownership.faction"]')=='North'
        assert ev('resolvedSemanticCell(0,5,5).values["ownership.faction"]')=='Unclaimed'
        ev('setSemanticTab("fields")');page.locator('#sem-template-name').fill('Mixed forest')
        weighted=page.locator('#sem-template-values [data-field="ecology.trees"]')
        weighted.get_by_role('button',name='Add weighted item',exact=True).click();weighted.get_by_role('button',name='Add weighted item',exact=True).click()
        rows=weighted.locator('.semantic-weight-row');rows.nth(0).locator('input').nth(0).fill('oak');rows.nth(0).locator('input').nth(1).fill('70');rows.nth(1).locator('input').nth(0).fill('pine');rows.nth(1).locator('input').nth(1).fill('30')
        assert ev('saveSemanticTemplate()');template_id=ev('semanticState.templates.at(-1).id')
        ev('setSemanticTab("regions")');region_id=ev('semanticState.layers[0].regions[0].id');page.locator('#sem-region-choice').select_option(region_id);page.locator('#sem-region-templates').select_option(template_id);assert ev('saveSemanticRegion()')
        assert ev('resolvedSemanticCell(0,1,1).values["ecology.trees"]')=={'oak':70,'pine':30}

        assert 'North country' in ev('resolvedSemanticCell(0,1,1).provenance["ownership.faction"].at(-1).source')
        ev('setSemanticTab("layers")');page.locator('#sem-visual-name').fill('Canopy');page.locator('#sem-copy-palette').uncheck();assert ev('addSemanticVisualLayer()');assert ev('layers.length')==4
        ev("paintPlacement(0,7,7,{char:'T',color:'#88ff88'},1,1);refreshMap(0)")
        assert ev('getCompositeCell(0,7,7).ch')=='T'
        saved=ev('buildProjectJSON()');assert page.evaluate('(project)=>applyProjectJSON(project)',saved);assert ev('layers.length')==4;assert ev('layers[3].categories.length')==0
        assert ev('TerrasciiTiles.validate(buildProjectJSON()).version')==4
        before=ev('JSON.stringify(buildProjectJSON())');assert not ev("(()=>{const p=buildProjectJSON();p.semantic.layers[0].regions[0].width=100;return applyProjectJSON(p);})()")
        assert ev('JSON.stringify(buildProjectJSON())')==before
        ev('setActiveLayer(0);openSemanticWorkbench("generate")');assert ev('loadSemanticDemo()');assert ev('semanticState.fields.some(f=>f.key==="ownership.faction")');ev('setSemanticTab("generate")')
        before=ev('JSON.stringify(buildProjectJSON())');assert ev('previewSemanticGeneration()')
        assert ev('JSON.stringify(buildProjectJSON())')==before
        assert page.locator('.semantic-route-preview').count()>0
        assert ev('applySemanticGeneration()');assert ev('layers.length')==5
        assert ev('semanticState.lastGeneration.reports.length')==2
        assert ev('Object.values(layers.find(l=>l.semanticGenerated).richTiles).length')>0
        assert ev('semanticState.pois.filter(p=>p.position).length')==3
        assert ev('TerrasciiTiles.validate(buildProjectJSON()).version')==4
        ev('undo()');assert ev('layers.length')==4
        ev('redo()');assert ev('layers.length')==5
        saved=ev('buildProjectJSON()');assert page.evaluate('(project)=>applyProjectJSON(project)',saved)
        game=ev('buildSemanticGameExport()');assert len(game['cells'])==2916;assert len(game['pois'])==3;assert game['generation']['status']=='validated';assert all(p['status']=='placed' for p in game['pois']);assert any(any(p.get('semantic',{}).get('generatedBy')=='semantic' for p in l['placements']) for l in game['visualLayers'])
        ev('selectMap(0)');assert ev('TerrasciiTiles.validate(buildSelectedMapJSON()).version')==4
        # A fixed POI protects the whole owner tile in overwrite generation.
        ev("setActiveLayer(0);paintPlacement(0,0,0,{char:'X',color:'#aabbcc'},2,2);genCats=new Set([categories[0].id]);genTiles=new Set([0]);genTab='weighted';lastTerrainTab='weighted';genFill='overwrite';ensureTerrainStates();for(const {sym}of getActiveSyms())genWeightState[genSymbolKey(sym)]={weight:sym.char==='.'?100:0};runGeneration()")
        assert ev('richTileAt(activeLayer(),0,0,0).glyph')=='X';assert ev('richTileAt(activeLayer(),0,1,1).width')==2
        # Contradictory constraints reject preview without changing map/history.
        ev('openSemanticWorkbench("generate")');ev('semanticState.connections[0].minDistance=10000');page.locator('#sem-stage-terrain').check();before=ev('JSON.stringify(buildProjectJSON())');history=ev('undoStack.length')
        assert not ev('previewSemanticGeneration()');assert ev('JSON.stringify(buildProjectJSON())')==before;assert ev('undoStack.length')==history
        assert 'No solution' in page.locator('#sem-plan-report').inner_text()
        assert 'search limit' in page.locator('#sem-plan-report').inner_text()
        assert page.locator('#sem-apply-plan').is_disabled()
        ev('semanticState.connections[0].minDistance=0;renderSemanticEditor();setSemanticTab("generate")')
        page.locator('#sem-stage-terrain').check();before=ev('JSON.stringify(buildProjectJSON())')
        assert ev('previewSemanticGeneration()');assert ev('JSON.stringify(buildProjectJSON())')==before
        assert ev('!!semanticPreview.stagedLayers');ev('showSemanticPreviewOnMap();openSemanticWorkbench("generate")');assert page.locator('#sem-stage-terrain').is_checked();assert ev('applySemanticGeneration()')
        ev('undo()');assert ev('JSON.stringify(buildProjectJSON())')==before
        # Metadata overrides on symbols use the same generic shorthand.
        ev("categories[0].symbols[0].name='Grass | movement.cost  = 2';paintPlacement(0,8,8,{char:categories[0].symbols[0].char,symbol:categories[0].symbols[0]},1,1)")
        assert ev('resolvedSemanticCell(0,8,8).values["movement.cost"]')==2
        exported=ev('buildProjectExportJSON()');assert page.evaluate('(project)=>applyProjectJSON(project)',exported)
        assert ev('resolvedSemanticCell(0,8,8).values["movement.cost"]')==2
        assert ev('buildPalettePayload().categories[0].symbols[0].semantic.values["movement.cost"]')==2
        assert ev('buildSemanticGameExport().generation.status')=='stale'
        ev("setActiveLayer(layers.findIndex(l=>l.semanticGenerated));paintPlacement(0,17,0,{char:'W',symbol:{char:'W',name:'Manual wall',semantic:{values:{'navigation.blocked':true}}}},1,1)")
        assert ev('resolvedSemanticCell(0,17,0).values["navigation.blocked"]')


        # Arrows follow the topmost-first list and actual compositing order.
        ev("closeSemanticWorkbench();for(let i=0;i<layers.length;i++){for(const t of Object.values(richRecords(layers[i])))if(t.map===0&&t.x<=16&&t.y<=16&&t.x+t.width>16&&t.y+t.height>16)removeRichTile(layers[i],t);layers[i].maps[0][16][16]=' ';}for(const [i,ch]of [[0,'T'],[1,'U'],[2,'S']]){layers[i].visible=true;setActiveLayer(i);paintPlacement(0,16,16,{char:ch,color:'#ffffff'},1,1);}refreshMap(0);openSemanticWorkbench('layers')")
        assert ev('getCompositeCell(0,16,16).ch')=='S'
        initial=ev('Array.from(document.querySelectorAll("#semantic-visual-list .semantic-layer-row")).map(r=>r.dataset.layerId)')
        row=page.locator('#semantic-visual-list [data-layer-id="structures"]')
        row.locator('[title="Move lower in visual stack"]').click()
        lowered=ev('Array.from(document.querySelectorAll("#semantic-visual-list .semantic-layer-row")).map(r=>r.dataset.layerId)')
        assert lowered.index('structures')==initial.index('structures')+1
        assert ev('getCompositeCell(0,16,16).ch')=='T'
        row.locator('[title="Move higher in visual stack"]').click();assert ev('getCompositeCell(0,16,16).ch')=='S'
        ev('undo()');assert ev('getCompositeCell(0,16,16).ch')=='T';ev('redo()');assert ev('getCompositeCell(0,16,16).ch')=='S'
        ordered=ev('buildProjectJSON()');assert page.evaluate('(p)=>applyProjectJSON(p)',ordered);assert ev('getCompositeCell(0,16,16).ch')=='S'
        ev("openSemanticWorkbench('layers')")
        assert page.locator('#semantic-visual-list .semantic-layer-row').first.locator('[title="Move higher in visual stack"]').is_disabled()
        assert page.locator('#semantic-visual-list .semantic-layer-row').last.locator('[title="Move lower in visual stack"]').is_disabled()
        assert not errors,errors
        if mobile:assert ev('document.documentElement.scrollWidth<=innerWidth')
        print(json.dumps({'path':path,'mobile':mobile,'checks':'typed fields/regions/provenance, extra visual layers, POI itinerary/road preview/apply, v4 migration/save/load, atomic rejection, undo/redo, resolved export, protected terrain generation and visual stack arrows/compositing/history','errors':errors}));page.close()
    browser.close()
