"""Designer feedback regression checks for inspection, grid reset and history."""
import json
from playwright.sync_api import sync_playwright

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    for path, mobile in [('/', False), ('/dist/TERRASCII.html', True)]:
        page = browser.new_page(viewport={'width': 390 if mobile else 1360, 'height': 900},
                                is_mobile=mobile, has_touch=mobile)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto('http://127.0.0.1:3000' + path + ('?ui=mobile' if mobile else '?ui=desktop'))
        page.wait_for_selector('.cell')
        ev = page.evaluate
        ev("""selectMap(0); lastHover={mi:0,c:11,r:3};
          sel={mi:0,r0:3,r1:3,c0:11,c1:11,cells:['3,11']};
          openSemanticWorkbench('regions');useSemanticSelection('sem-region');closeSemanticWorkbench();
          openGridConfig();sem('cfg-cols').value=sem('cfg-rows').value=1;sem('cfg-tw').value=sem('cfg-th').value=8;applyGridConfig();
          openSemanticWorkbench('regions')""")
        assert ev('!sel && !semanticRegionSelection && !lastHover')
        assert ev("readSemanticRect('sem-region').x") == 0
        assert ev('saveSemanticLayer()')
        before = ev('JSON.stringify(buildProjectJSON())')
        assert not ev("sem('sem-region-x').value=11;saveSemanticRegion()")
        assert '7 or less' in ev("sem('semantic-report').textContent")
        assert ev('JSON.stringify(buildProjectJSON())') == before
        assert ev("""semanticChange(state=>{
          state.fields.push({key:'cost',type:'number',min:0,default:0,merge:'sum'},
            {key:'tags',type:'list',default:[],merge:'union'},
            {key:'owner',type:'text',default:'none',merge:'override'});
          for(const [tilemapLayerId,owner,cost,tag] of [['terrain','North',2,'river'],['structures','South',3,'forest']]){
            state.layers[0].regions.push({id:'region-'+owner,name:owner,map:0,x:2,y:2,width:1,height:1,
              tilemapLayerId,templateIds:cost===2?['rough']:[],values:{owner,cost,tags:[tag,'shared']}});
          }
        },'Saved')""")
        ev("""sem('sem-region-x').value=0;
          const costInput=sem('sem-region-values').querySelector('[data-field="cost"] [data-value]');
          costInput.value=-1;costInput.dispatchEvent(new Event('input',{bubbles:true}))""")
        before = ev('JSON.stringify(buildProjectJSON())')
        assert not ev('saveSemanticRegion()')
        assert '0 or greater. Entered -1' in ev("sem('semantic-report').textContent")
        assert ev('JSON.stringify(buildProjectJSON())') == before
        ev("""applyProjectJSON(buildProjectJSON());lastHover={mi:0,c:2,r:2};
              setSemanticTab('generate');sem('sem-export-provenance').checked=true""")

        def check(owner, tags):
            report = ev("inspectSemanticSelection('all')")
            assert report == json.loads(page.locator('#sem-inspection').text_content())
            cell = ev('buildSemanticGameExport().cells.find(c=>c.map===0&&c.x===2&&c.y===2)')
            assert cell['values'] == report['values'] and cell['provenance'] == report['provenance']
            for key, rule, value in [('cost', 'Add numbers', 5 if tags else 0),
                                     ('tags', 'Combine lists', tags), ('owner', 'Override', owner)]:
                field = page.locator(f'#sem-inspect-values [data-field="{key}"]')
                assert report['values'][key] == value and rule in field.text_content()
                lines = field.locator('li').all_text_contents()
                inputs = report['provenance'][key]
                assert len(lines) == len(inputs)
                for line, item in zip(lines, inputs):
                    assert item['source'] in line and json.dumps(item['value'], separators=(',', ':')) in line
            if tags:
                assert 'Overridden' in page.locator('#sem-inspect-values [data-field="owner"]').text_content()
                assert 'Template rough' in page.locator('#sem-inspect-values').text_content()

        check('South', ['river', 'shared', 'forest'])
        ev("""document.querySelector('[data-layer-id="structures"] [title="Move lower in visual stack"]').click()""")
        check('North', ['forest', 'shared', 'river'])
        ev('semanticState.layers[0].visible=false')
        check('North', ['forest', 'shared', 'river'])
        ev('semanticState.layers[0].enabled=false')
        check('none', [])
        assert not ev("""semanticState.layers[0].enabled=true;
          semanticState.fields.find(f=>f.key==='owner').merge='error';inspectSemanticSelection('all')""")
        warning = page.locator('#sem-inspect-values [role=alert]').text_content()
        assert all(word in warning for word in ['North', 'South', 'Structures', 'Terrain'])
        assert not page.locator('#sem-inspect-values section').count()
        ev("semanticState.fields.find(f=>f.key==='owner').merge='override';loadSemanticDemo()")
        assert ev('previewSemanticGeneration() && applySemanticGeneration()')
        assert 'Applied' in ev("sem('semantic-report').textContent")
        ev('undo()')
        assert not ev("sem('semantic-report').textContent || sem('sem-plan-report').textContent")
        ev('redo()')
        assert ev("JSON.parse(sem('sem-plan-report').textContent).status") == 'validated'
        ev("""semanticReport('Applied');applyProjectJSON(buildProjectJSON())""")
        assert not ev("sem('semantic-report').textContent")
        assert ev("JSON.parse(sem('sem-plan-report').textContent).status") == 'validated'
        ev("""closeSemanticWorkbench();pushUndo();paintPlacement(0,7,7,{char:'~',color:'#8899ff'},1,1);openSemanticWorkbench('generate')""")
        assert ev("JSON.parse(sem('sem-plan-report').textContent).status") == 'stale'
        # Move the shop and boss onto an open row, then make the direct route costly.
        assert ev('loadSemanticDemo()')
        assert ev("""semanticChange(s=>{
          Object.assign(s.pois[1],{mode:'fixed',x:6,y:0});
          Object.assign(s.pois[2],{mode:'fixed',x:6,y:6});
        },'Moved POIs')""")
        assert ev('previewSemanticGeneration()')
        assert ev('semanticPreview.result.reports[0].path.every(point=>point.y===0)')
        assert ev('saveSemanticLayer()')
        assert ev("""semanticChange(s=>s.layers[0].regions.push({
          id:'toll',name:'Expensive strip',tilemapLayerId:'terrain',map:0,
          x:2,y:0,width:3,height:1,values:{'movement.cost':100}
        }),'Cost added')""")
        assert ev('previewSemanticGeneration()')
        assert ev('semanticPreview.result.reports[0].path.some(point=>point.y>0)')
        assert ev('semanticPreview.result.reports[0].path.every(p=>p.y>0 || p.x<2 || p.x>4)')
        assert ev("""semanticChange(s=>Object.assign(s.layers[0].regions[0],{
          height:8,values:{'navigation.blocked':true}
        }),'Crossings blocked')""")
        before = ev('JSON.stringify(buildProjectJSON())')
        history = ev('undoStack.length')
        assert not ev('previewSemanticGeneration()')
        assert 'Unreachable POI' in ev("sem('sem-plan-report').textContent")
        assert ev("sem('sem-apply-plan').disabled && !semanticPreview")
        assert ev('JSON.stringify(buildProjectJSON())') == before
        assert ev('undoStack.length') == history
        assert not errors, errors
        print(path, 'resolution, bounds and history feedback passed')
        page.close()
    browser.close()
