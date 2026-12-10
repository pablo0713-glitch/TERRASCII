"""Visible metadata save errors/success and rediscovery after closing the form."""
from playwright.sync_api import sync_playwright
import json
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
 for path,mobile in [('/',False),('/dist/TERRASCII.html',False),('/dist/TERRASCII.html',True)]:
  page=b.new_page(viewport={'width':390 if mobile else 1440,'height':844 if mobile else 1000},is_mobile=mobile,has_touch=mobile);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto('http://127.0.0.1:3000'+path+('?ui=mobile' if mobile else '?ui=desktop'));page.wait_for_selector('.cell')
  def ev(s):return page.evaluate(s)
  ev("selectMap(0);sel=TerrasciiSelection.bounds(['0,0','2,2','2,3'],0);renderSelection();openSemanticWorkbench('regions');useSemanticSelection('sem-region')")
  page.get_by_role('button',name='Save cell / region data',exact=True).click()
  assert 'Choose a metadata layer first' in page.locator('[data-sem-feedback]').inner_text();assert ev('semanticState.layers.length')==0
  page.wait_for_function("()=>{const r=document.querySelector('[data-sem-feedback]').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight+1}")
  ev("setSemanticTab('layers')");page.locator('#sem-layer-name').fill('Movement data');assert ev('saveSemanticLayer()')
  ev("setSemanticTab('regions');useSemanticSelection('sem-region')");page.locator('#sem-region-templates').select_option('rough')
  # A pending shorthand is saved directly; checked typed overrides win.
  page.locator('#sem-region-syntax').fill('Winding marsh | movement.cost=3')
  row=page.locator('#sem-region-values [data-field="movement.cost"]');row.locator('[data-override]').check();row.locator('input:not([type=checkbox])').fill('2')
  page.get_by_role('button',name='Save cell / region data',exact=True).click()
  assert 'Saved 3 selected cells as 2 regions' in page.locator('[data-sem-feedback]').inner_text()
  assert ev('resolvedSemanticCell(0,2,2).values["movement.cost"]')==2;assert ev('resolvedSemanticCell(0,1,1).values["movement.cost"]')==1
  assert ev('semanticState.layers[0].regions.every(r=>r.name==="Winding marsh")')
  assert ev('!!document.getElementById("sem-region-choice").value')
  before=ev('JSON.stringify(buildProjectJSON())');ev('closeSemanticWorkbench();clearSelection()')
  assert page.locator('.semantic-region').count()==2
  cell=page.locator('.cell[data-mi="0"][data-r="2"][data-c="2"]');cell.dispatch_event('mouseover');assert 'Difficult terrain' in cell.get_attribute('title');assert 'Winding marsh' in cell.get_attribute('title')
  if mobile:ev("openSheet('sheet-tools')")
  scope=page.locator('#sheet-tools' if mobile else '#sidebar');assert 'Movement data' in scope.locator('[data-sem-overlay-legend]').inner_text()
  scope.locator('[data-sem-overlay-toggle]').click();assert 'hidden' in scope.locator('[data-sem-overlay-legend]').inner_text();assert page.locator('.semantic-region').count()==0
  scope.locator('[data-sem-overlay-toggle]').click();assert page.locator('.semantic-region').count()==2
  assert ev('JSON.stringify(buildProjectJSON())')==before
  # Invalid shorthand must fail visibly without partial mutation or history entries.
  if mobile:ev("closeSheet('sheet-tools')")
  ev("openSemanticWorkbench('regions')");page.locator('#sem-region-syntax').fill('Broken | movement.cost=oops');history=ev('undoStack.length')
  page.get_by_role('button',name='Save cell / region data',exact=True).click()
  assert page.locator('[data-sem-feedback]').evaluate('e=>e.classList.contains("error")');assert ev('JSON.stringify(buildProjectJSON())')==before;assert ev('undoStack.length')==history
  assert not errors,errors
  if mobile:assert ev('document.documentElement.scrollWidth<=innerWidth')
  print(json.dumps({'path':path,'mobile':mobile,'checks':'visible save feedback, missing-layer and invalid-shorthand atomic errors, direct shorthand save, typed override precedence, exact regions, legend and hover identification, overlay state','errors':errors}));page.close()
 b.close()
