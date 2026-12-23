"""The shared 1x1 option applies to terrain, routes and staged semantic generation."""
from playwright.sync_api import sync_playwright
import json
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
 for path,mobile in [('/',False),('/dist/TERRASCII.html',False),('/dist/TERRASCII.html',True)]:
  page=b.new_page(viewport={'width':390 if mobile else 1440,'height':844 if mobile else 1000},is_mobile=mobile,has_touch=mobile);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.goto('http://127.0.0.1:3000'+path+('?ui=mobile' if mobile else '?ui=desktop'));page.wait_for_selector('.cell')
  def ev(s):return page.evaluate(s)
  ev("selectMap(0);categories.push({id:'big-terrain',name:'Big terrain',color:'#88cc88',symbols:[{id:'big-tree',char:'林',name:'Grove',width:3,height:2,background:'#123456'}]});buildPalette();genCats=new Set(['big-terrain']);genTiles=new Set([0]);genFill='overwrite';ensureTerrainStates();genWeightState[genSymbolKey(categories.at(-1).symbols[0])]={weight:100};genPerlinState[genSymbolKey(categories.at(-1).symbols[0])]={lo:0,hi:100,disabled:false};paintPlacement(1,0,0,{char:'W'},2,2)")
  for mode in ['weighted','perlin']:
   for compact,count in [(True,324),(False,54)]:
    ev(f"setForceSingleCell({str(compact).lower()});genTab='{mode}';lastTerrainTab='{mode}';runGeneration()")
    tiles=ev('Object.values(richRecords(activeLayer())).filter(t=>t.map===0)');assert len(tiles)==count
    assert all(t['width']==(1 if compact else 3) and t['height']==(1 if compact else 2) for t in tiles)
    assert all(t['style']['background']=='#123456' for t in tiles)
    assert ev('categories.at(-1).symbols[0].width')==3;assert ev('richTileAt(activeLayer(),1,0,0).width')==2
  ev('undo()');ev('redo()');assert ev('TerrasciiTiles.validate(buildProjectJSON()).version')==3
  for water in [False,True]:
   for compact in [True,False]:
    ev(f"clearAll();setForceSingleCell({str(compact).lower()});document.getElementById('route-piece-width').value=3;document.getElementById('route-piece-height').value=2;document.getElementById('wtr-lakes').value=0;{'riverPairs' if water else 'roadPairs'}=[{{type:'{'river' if water else 'road'}',src:{{wx:0,wy:0}},dst:{{wx:8,wy:0}}}}]")
    assert ev('runWaterGen()' if water else 'runRoadsGen()')
    tiles=ev('Object.values(richRecords(activeLayer()))');assert tiles
    assert all(t['width']==(1 if compact else 3) and t['height']==(1 if compact else 2) for t in tiles)
    assert ev('routeSettings.width')==3;assert ev('Array.from(document.querySelectorAll("[data-force-single-cell]")).every(c=>c.checked===forceSingleCell)');assert ev("capturePreset('Saved dimensions').routePieces.height")==2
  ev("clearAll();setForceSingleCell(true);openSemanticWorkbench('generate');loadSemanticDemo();semanticState.pois.forEach((p,i)=>Object.assign(p,{mode:'fixed',map:0,x:[0,8,14][i],y:0,width:2,height:2}));semanticState.connections.forEach(l=>Object.assign(l,{width:2,height:2,minDistance:0}));renderSemanticEditor();setSemanticTab('generate')")
  before=ev('JSON.stringify(buildProjectJSON())');assert ev('previewSemanticGeneration()');assert ev('JSON.stringify(buildProjectJSON())')==before
  assert ev('semanticPreview.result.tiles.length>0&&semanticPreview.result.tiles.every(t=>t.width===1&&t.height===1)')
  assert ev('semanticPreview.state.connections.every(c=>c.width===2&&c.height===2)')
  page.locator('#modal-semantics [data-force-single-cell]').uncheck();assert ev('semanticPreview') is None;assert page.locator('#sem-apply-plan').is_disabled()
  assert ev('previewSemanticGeneration()');assert ev('semanticPreview.result.tiles.every(t=>t.width===2&&t.height===2)');assert ev('applySemanticGeneration()')
  ev("setForceSingleCell(true);openSemanticWorkbench('generate')");page.locator('#sem-stage-terrain').check();page.locator('#sem-terrain-layer').select_option('terrain')
  assert ev('previewSemanticGeneration()')
  assert ev("Object.values(semanticPreview.stagedLayers.find(l=>l.id==='terrain').richTiles).every(t=>t.width===1&&t.height===1)")
  assert ev('semanticPreview.result.tiles.every(t=>t.width===1&&t.height===1)');assert ev('applySemanticGeneration()')
  assert ev('semanticState.connections.every(c=>c.width===2&&c.height===2)');assert ev('semanticState.lastGeneration.forceSingleCell') is True
  assert ev('layers.filter(l=>l.semanticGenerated).flatMap(l=>Object.values(l.richTiles)).every(t=>t.width===1&&t.height===1)')
  assert ev('TerrasciiTiles.validate(buildProjectJSON()).version')==4
  assert not errors,errors
  print(json.dumps({'path':path,'mobile':mobile,'checks':'weighted/Perlin and road/water sizing on/off, saved defaults/styles, staged terrain, POI routes and preview invalidation','errors':errors}));page.close()
 b.close()
