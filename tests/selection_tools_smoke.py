"""Precise gestures and exact metadata targeting on desktop and touch."""
from playwright.sync_api import sync_playwright
import json
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
 for path,mobile in [('/',False),('/dist/TERRASCII.html',False),('/dist/TERRASCII.html',True)]:
  page=browser.new_page(viewport={'width':390 if mobile else 1440,'height':844 if mobile else 1000},is_mobile=mobile,has_touch=mobile);errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)));page.goto('http://127.0.0.1:3000'+path+('?ui=mobile' if mobile else '?ui=desktop'));page.wait_for_selector('.cell')
  def ev(code):return page.evaluate(code)
  def cell(r,c):return page.locator(f'.cell[data-mi="0"][data-r="{r}"][data-c="{c}"]')
  ev("selectMap(0);setMode('select');setInteractionMode('paint')")
  def click(r,c,modifier=None):
   if modifier:page.keyboard.down(modifier)
   if mobile:
    box=cell(r,c).bounding_box();page.touchscreen.tap(box['x']+box['width']/2,box['y']+box['height']/2)
   else:cell(r,c).click()
   if modifier:page.keyboard.up(modifier)
  click(0,0)
  if mobile:ev("setSelectionOperation('add')");click(3,3)
  else:click(3,3,'Shift')
  assert set(ev('selectedCellKeys()'))=={'0,0','3,3'}
  assert page.locator('.cell.selected').count()==2
  if mobile:ev("setSelectionOperation('remove')");click(0,0)
  else:click(0,0,'Alt')
  assert ev('selectedCellKeys()')==['3,3']
  if mobile:ev("setSelectionOperation('toggle')");click(3,3);click(1,1)
  else:click(3,3,'Control');click(1,1,'Meta')
  assert ev('selectedCellKeys()')==['1,1']
  # The inspector must inspect a selected cell, even if the bounds corner is a gap.
  ev("sel=TerrasciiSelection.bounds(['0,3','3,0'],0);renderSelection();openSemanticWorkbench('generate');inspectSemanticSelection()")
  inspection=json.loads(page.locator('#sem-inspection').inner_text());assert (inspection['x'],inspection['y'])==(3,0);assert inspection['selectedCellCount']==2
  ev('closeSemanticWorkbench()')
  # Exact selection inside a larger tile must not expand to its footprint.
  ev("paintPlacement(0,5,5,{char:'X',color:'#ffffff'},3,2);clearSelection();setSelectionOperation('replace')")
  click(5,5);assert ev('selectedCellKeys().length')==1
  # Line interpolation through skipped enter events; same shared handlers serve touch.
  ev("setSelectionShape('line')")
  cell(0,0).dispatch_event('mousedown',{'button':0});cell(4,4).dispatch_event('mouseenter');page.mouse.up()
  assert ev('selectedCellKeys().length')==5
  assert '0,1' not in ev('selectedCellKeys()')
  ev("selectionCopy()");assert ev('clipboard') is None
  # Freehand accumulates connected segments instead of a bounding rectangle.
  ev("setSelectionShape('freehand')")
  cell(0,0).dispatch_event('mousedown',{'button':0});cell(0,3).dispatch_event('mouseenter');cell(3,3).dispatch_event('mouseenter');page.mouse.up()
  assert ev('selectedCellKeys().length')==7
  assert '1,1' not in ev('selectedCellKeys()')
  ev("setSelectionOperation('add')");click(5,5);assert ev('selectedCellKeys().length')==8
  # Apply a template to the precise mask, preserving holes and the rest of the rich tile.
  ev("openSemanticWorkbench('layers')");page.locator('#sem-layer-name').fill('Precise data');assert ev('saveSemanticLayer()')
  ev("setSemanticTab('regions');useSemanticSelection('sem-region')")
  assert '8 exact cells' in page.locator('#sem-region-selection-status').inner_text()
  page.locator('#sem-region-templates').select_option('rough');before=ev('JSON.stringify(buildProjectJSON())');assert ev('saveSemanticRegion()')
  assert ev('resolvedSemanticCell(0,0,1).values["movement.cost"]')>1
  assert ev('resolvedSemanticCell(0,1,1).values["movement.cost"]')==1
  assert ev('resolvedSemanticCell(0,5,5).values["movement.cost"]')>1
  assert ev('resolvedSemanticCell(0,5,6).values["movement.cost"]')==1
  saved=ev('buildProjectJSON()');ev('undo()');assert ev('JSON.stringify(buildProjectJSON())')==before;ev('redo()');assert page.evaluate('(p)=>applyProjectJSON(p)',saved)
  assert ev('resolvedSemanticCell(0,1,1).values["movement.cost"]')==1
  assert ev('resolvedSemanticCell(0,5,5).values["movement.cost"]')>1
  ev("closeSemanticWorkbench();selectMap(0);setMode('select');setSelectionShape('rectangle');setSelectionOperation('replace')")
  click(0,0);ev("openSemanticWorkbench('regions');useSemanticSelection('sem-region')");page.locator('#sem-region-width').fill('2');assert ev('semanticRegionSelection') is None
  ev('closeSemanticWorkbench();document.activeElement.blur()');page.keyboard.press('Escape');assert ev('sel') is None
  assert not errors,errors
  if mobile:assert ev('document.documentElement.scrollWidth<=innerWidth')
  print(json.dumps({'path':path,'mobile':mobile,'checks':'disconnected add/remove/toggle, exact wide-tile cells, line/freehand, template application without gap fill, history and reload','errors':errors}));page.close()
 browser.close()
