"""One metadata assignment per cell per tilemap layer, replacement and scoped editing."""
from playwright.sync_api import sync_playwright
import json
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
 for path,mobile in [('/',False),('/dist/TERRASCII.html',False),('/dist/TERRASCII.html',True)]:
  page=b.new_page(viewport={'width':390 if mobile else 1440,'height':844 if mobile else 1000},is_mobile=mobile,has_touch=mobile);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.goto('http://127.0.0.1:3000'+path+('?ui=mobile' if mobile else '?ui=desktop'));page.wait_for_selector('.cell')
  def ev(code):return page.evaluate(code)
  def add_type(name):
   ev("setSemanticTab('layers')");page.locator('#sem-layer-choice').select_option('');page.locator('#sem-layer-name').fill(name);assert ev('saveSemanticLayer()');return ev('semanticState.layers.at(-1).id')
  def assign(type_id,name,syntax,x=1,y=1,width=1,height=1):
   ev("setSemanticTab('regions')");page.locator('#sem-region-choice').select_option('');ev('loadSemanticRegion()');page.locator('#sem-region-layer').select_option(type_id);page.locator('#sem-region-name').fill(name)
   for k,v in [('map',0),('x',x),('y',y),('width',width),('height',height)]:page.locator('#sem-region-'+k).fill(str(v))
   page.locator('#sem-region-syntax').fill(syntax)
   before=ev('JSON.stringify(buildProjectJSON())');history=ev('undoStack.length');saved=ev('saveSemanticRegion()')
   if not saved:
    assert page.locator('#sem-replacement-confirm').is_visible();assert ev('JSON.stringify(buildProjectJSON())')==before;assert ev('undoStack.length')==history
    page.get_by_role('button',name='Cancel replacement',exact=True).click();assert ev('JSON.stringify(buildProjectJSON())')==before
    assert not ev('saveSemanticRegion()');page.get_by_role('button',name='Replace metadata',exact=True).click()
   assert ev('JSON.stringify(buildProjectJSON())')!=before
  ev("selectMap(0);openSemanticWorkbench('layers')");forest=add_type('Forest');assign(forest,'Forest','ecology.trees={"oak":100};movement.cost=4',0,0,4,4)
  swamp=add_type('Swamp');assign(swamp,'Swamp','movement.cost=2')
  assert ev('semanticState.version')==3
  assert ev("TerrasciiMetadata.regionSources(semanticState,0,1,1,'terrain').length")==1
  assert ev("resolvedSemanticCell(0,1,1).values['ecology.trees']")=={}
  assert ev("resolvedSemanticCell(0,0,0).values['ecology.trees']")=={'oak':100}
  ev("sel=TerrasciiSelection.bounds(['1,1'],0);renderSelection();setSemanticTab('generate');inspectSemanticSelection()")
  page.wait_for_function("()=>{const r=document.getElementById('sem-cell-inspector').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight+1}")
  report=json.loads(page.locator('#sem-inspection').inner_text());assert report['view']=='selected-tilemap-layer';assert len(report['assignments'])==1;assert report['assignments'][0]['metadataType']=='Swamp';assert report['values']['movement.cost']==2
  page.locator('[data-sem-pane="generate"]').get_by_role('button',name='Edit this cell',exact=True).click();page.locator('#sem-region-syntax').fill('movement.cost=3')
  # Clear existing cost override to let new shorthand supply the new value.
  page.locator('#sem-region-values [data-field="movement.cost"] [data-override]').uncheck();assert ev('saveSemanticRegion()');assert ev("resolvedSemanticCell(0,1,1).values['movement.cost']")==3
  assert ev("resolvedSemanticCell(0,1,2).values['movement.cost']")==4
  ev('undo()');assert ev("resolvedSemanticCell(0,1,1).values['movement.cost']")==2;ev('redo()')
  page.locator('#semantic-tilemap-layer').select_option('structures');assert ev('activeLayer().id')=='structures'
  town=add_type('Town');assign(town,'Town','movement.cost=8;generation.protected=true')
  ev("setSemanticTab('generate');inspectSemanticSelection()")
  report=json.loads(page.locator('#sem-inspection').inner_text());assert report['assignments'][0]['metadataType']=='Town';assert report['values']['movement.cost']==8
  page.locator('#semantic-tilemap-layer').select_option('terrain')
  report=json.loads(page.locator('#sem-inspection').inner_text());assert report['values']['movement.cost']==3;assert len(report['assignments'])==1
  ev("inspectSemanticSelection('all')");report=json.loads(page.locator('#sem-inspection').inner_text());assert len(report['assignments'])==2;assert report['values']['movement.cost']==8
  page.locator('#semantic-tilemap-layer').select_option('structures');ev("setSemanticTab('regions');useSemanticSelection('sem-region')");assert ev('eraseSemanticCellData()')
  assert ev("semanticAssignmentsAt({map:0,x:1,y:1},'structures').length")==0
  assert ev("semanticAssignmentsAt({map:0,x:1,y:1},'terrain').length")==1
  ev('undo()');saved=ev('buildProjectJSON()');assert page.evaluate('(p)=>applyProjectJSON(p)',saved)
  ev("setActiveLayer(layers.findIndex(l=>l.id==='structures'))");game=ev('buildSemanticGameExport()');assert game['version']==3;assert any(r['tilemapLayerId']=='structures' for t in game['metadataTypes'] for r in t['regions'])
  assert ev('TerrasciiTiles.validate(buildSelectedMapJSON()).version')==4
  assert ev("buildSelectedMapJSON().semantic.layers.every(t=>t.regions.every(r=>r.tilemapLayerId==='structures'))")
  before=ev('JSON.stringify(buildProjectJSON())');assert not ev("(()=>{const p=buildProjectJSON(),t=p.semantic.layers.find(t=>t.regions.some(r=>r.tilemapLayerId==='terrain'));const r=t.regions.find(r=>r.tilemapLayerId==='terrain');t.regions.push({...r,id:'invalid-overlap'});return applyProjectJSON(p);})()")
  assert ev('JSON.stringify(buildProjectJSON())')==before
  # Changing fields after reviewing a replacement cancels that pending confirmation.
  ev("setActiveLayer(0);sel=TerrasciiSelection.bounds(['1,1'],0);renderSelection();setSemanticTab('regions');editSemanticAssignment(semanticAssignmentsAt({map:0,x:1,y:1},'terrain')[0].id,true)")
  page.locator('#sem-region-layer').select_option(forest);before_replace=ev('JSON.stringify(buildProjectJSON())');assert not ev('saveSemanticRegion()')
  assert '1 cell' in page.locator('#sem-replacement-message').inner_text();page.locator('#sem-region-name').fill('Changed after review')
  assert not ev('confirmSemanticReplacement()');assert ev('JSON.stringify(buildProjectJSON())')==before_replace
  assert not errors,errors
  if mobile:assert ev('document.documentElement.scrollWidth<=innerWidth')
  print(json.dumps({'path':path,'mobile':mobile,'checks':'confirmed/cancelled replacement, pending edit invalidation, per-cell ownership, selected-layer editing, erase/history, scoped/combined inspection and exports','errors':errors}));page.close()
 b.close()
