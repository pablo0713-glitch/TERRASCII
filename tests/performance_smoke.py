"""Bounded release workload; timings are observations, not universal guarantees."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import json
results=[]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
    for path in ['/','/dist/TERRASCII.html']:
        context=browser.new_context();page=context.new_page();errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto('http://127.0.0.1:3000'+path+'?ui=desktop');page.wait_for_selector('.cell')
        result=page.evaluate("""() => {
          GRID_COLS=2;GRID_ROWS=2;TILE_W=32;TILE_H=32;initMaps();
          categories.push({id:'perf',name:'Performance palette',color:'#44aa44',symbols:Array.from({length:1000},(_,i)=>({id:'perf-'+i,char:'T',name:'Tree '+i,width:1,height:1}))});
          const start=performance.now();buildPalette();const paletteMs=performance.now()-start;
          for(let mi=0;mi<4;mi++)for(let y=0;y<32;y++)for(let x=0;x<32;x++)paintPlacement(mi,y,x,{char:'T',color:'#44aa44',symbol:categories.at(-1).symbols[(y*32+x)%1000]},1,1,'');
          activeLayer().labels=Array.from({length:32},(_,i)=>TerrasciiScene.label({id:'perf-label-'+i,map:i%4,x:i%16,y:i%24,width:8,height:2,text:'غابة Forest '+i,foreground:'#ffffff',background:'',fontFamily:'',fontSize:18},sceneBounds()));
          const renderStart=performance.now();buildGrid();const renderMs=performance.now()-renderStart;
          const saveStart=performance.now(),project=buildProjectJSON(),json=JSON.stringify(project);TerrasciiTiles.validate(project);const saveMs=performance.now()-saveStart;
          const loadStart=performance.now();if(!applyProjectJSON(JSON.parse(json)))throw Error('Performance reload rejected');buildGrid();const loadMs=performance.now()-loadStart;
          return {cells:4096,paletteSymbols:1000,labels:32,paletteMs,renderMs,saveAndValidateMs:saveMs,loadAndRenderMs:loadMs,jsonBytes:new TextEncoder().encode(json).length};
        }""")
        assert all(result[k]<15000 for k in ['paletteMs','renderMs','saveAndValidateMs','loadAndRenderMs']),result
        assert not errors,errors
        result['path']=path;results.append(result);print(json.dumps(result));context.close()
    browser.close()
Path('dist/performance.json').write_text(json.dumps(results,indent=2)+'\n')
