"""Release checks for real project downloads, legacy data and selected-layer imports."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
with sync_playwright() as api:
    browser = api.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    for path in ['/', '/dist/TERRASCII.html']:
        page = browser.new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto('http://127.0.0.1:3000' + path)
        page.wait_for_selector('.cell')
        ev = page.evaluate
        # Both shrinking and same-size resets clear history and the displayed hover.
        for col in (14, 2):
            ev("selectMap(0);pushUndo();setEditorCell(0,2,2,'A');undo();setInteractionMode('paint')")
            assert page.locator('#btn-redo').is_enabled()
            page.locator(f'.cell[data-mi="0"][data-r="0"][data-c="{col}"]').dispatch_event('mouseenter')
            assert f'cell({col},0)' in page.locator('#coord-bar').text_content()
            ev("""openGridConfig();sem('cfg-cols').value=sem('cfg-rows').value=1;
                  sem('cfg-tw').value=sem('cfg-th').value=8;applyGridConfig()""")
            assert ev('!undoStack.length && !redoStack.length && !lastHover')
            assert page.locator('#btn-undo').is_disabled() and page.locator('#btn-redo').is_disabled()
            assert page.locator('#coord-bar').text_content() == '—'
            assert ev("redo();getCompositeCell(0,2,2).ch===' '")
        for version in (1, 2):
            data = {'maps': [['A.']]}
            project = dict(version=version, gridCols=1, gridRows=1, tileW=2, tileH=1)
            project.update(data if version == 1 else {'layers': [data]})
            assert page.evaluate('p=>applyProjectJSON(p)', project)
            assert ev('getCompositeCell(0,0,0).ch') == 'A'
        for sample in sorted((root/'examples').glob('*.project.json')):
            source = json.loads(sample.read_text())
            page.locator('#open-file-input').set_input_files(sample)
            page.wait_for_function('name=>projectName===name', arg=source['name'])
            snapshot = ev('buildProjectJSON()')
            if sample.name == 'key-gate-boss.project.json':
                trigger = page.locator('.hbtn[onclick="openGridConfig()"]')
                trigger.focus()
                page.keyboard.press('Enter')
                assert ev('document.activeElement.id==="cfg-cols"')
                for key in ['Tab']*10 + ['Shift+Tab']*12:
                    page.keyboard.press(key)
                    assert ev('sem("modal-grid").contains(document.activeElement)')
                page.keyboard.press('Escape')
                assert trigger.evaluate('el=>el===document.activeElement')
                page.keyboard.press('Enter')
                page.locator('#modal-grid').get_by_text('Cancel', exact=True).click()
                assert trigger.evaluate('el=>el===document.activeElement')
                for selector in ['.modal-x', '.modal-foot button:has-text("Cancel")', None]:
                    page.locator('.hbtn[onclick="openGenModal()"]').click()
                    assert ev('buildProjectJSON()') == snapshot
                    if selector:
                        page.locator('#modal-gen '+selector).first.click()
                    else:
                        page.locator('#modal-gen').click(position={'x':1,'y':1})
                    assert not page.locator('#modal-gen').is_visible()
                    assert ev('buildProjectJSON()') == snapshot
                    assert ev('semanticGenerationReport().progression.current')
            if sample.name == 'semantic-poi-world.project.json':
                ev("openSemanticWorkbench('generate');sem('sem-seed').value=42")
                assert ev('previewSemanticGeneration()')
                first = ev('semanticPreview.result')
                assert first['seed'] == 42 and first['tiles']
                assert ev('previewSemanticGeneration()')
                assert ev('semanticPreview.result') == first
                assert ev('buildProjectJSON()') == snapshot
                # Compare every saved field except freshly allocated road IDs
                # and the signature computed over those IDs.
                runs = []
                for _ in range(2):
                    assert ev('previewSemanticGeneration() && applySemanticGeneration()')
                    assert ev('semanticGenerationReport().status') == 'validated'
                    saved = ev('buildProjectExportJSON()')
                    roads = [tile for layer in saved['layers'] for tile in layer['placements']
                             if tile.get('semantic', {}).get('generatedBy') == 'semantic']
                    assert len(roads) == len(first['tiles']) == 44
                    for tile in roads:
                        del tile['id']
                    del saved['semantic']['lastGeneration']['signature']
                    runs.append(saved)
                    ev('undo()')
                    assert ev('buildProjectJSON()') == snapshot
                assert runs[0] == runs[1]
                ev('closeSemanticWorkbench()')
            with page.expect_download() as download:
                ev('saveProject()')
            exported = json.loads(download.value.path().read_text())
            assert page.evaluate('p=>applyProjectJSON(p)', exported)
            assert ev('buildProjectJSON().layers.map(l=>l.placements.length)') == [
                len(layer['placements']) for layer in snapshot['layers']]
            if source['version'] == 4:
                assert ev('buildSemanticGameExport().generation.status') == 'validated'
            assert ev('persistAutosave(false)')
            page.reload()
            page.wait_for_selector('.cell')
            assert ev('buildProjectJSON()') == exported
        ev('openGridConfig();sem("cfg-cols").value="";applyGridConfig()')
        assert ev('sem("modal-grid").classList.contains("open")')
        ev('closeModal("modal-grid")')
        for bad in [{'version': 1}, {'version': 2, 'layers': []},
                    dict(project, gridCols=2), dict(project, tileW=-1),
                    dict(project, layers=[{'maps': [['A.']], 'categories': [None]}])]:
            assert not page.evaluate('p=>applyProjectJSON(p)', bad)
            assert ev('buildProjectJSON()') == exported
        ev('layers[2].visible=true;setActiveLayer(2);selectMap(0)')
        original = ev('activeLayer().categories')
        assert ev("""applyImportedPalette([{id:'qa',name:'QA',symbols:[{char:'Q',name:'Quarry'}]}])""")
        ev('undo()')
        assert ev('activeLayer().categories') == original
        ev('redo()')
        assert ev('activeLayer().categories.length') == 1
        assert ev('applyProjectJSON(buildSelectedMapJSON())')
        assert ev('new Set(layers.map(l=>l.id)).size===layers.length')
        assert ev('layers.find(l=>l.id==="structures").categories.length') == 1
        assert not errors, errors
        print(path, 'recovery checks passed')
        page.close()
    browser.close()
