from pathlib import Path
from playwright.sync_api import sync_playwright
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
from hashlib import sha256
import json, tempfile
# Run after node scripts/build.mjs with this checkout served at 127.0.0.1:3000.
root=Path(__file__).resolve().parents[1]
dist=root/'dist'
entries={'index.html':(dist/'TERRASCII.html').read_bytes(),'LICENSE':Path('LICENSE').read_bytes()}
for f in Path('examples').glob('*.project.json'):
    entries[str(f)]=f.read_bytes()
for f in ['skydive-qa.md','designer-validation.md']:
    entries['docs/'+f]=Path('docs',f).read_bytes()
entries['START-HERE.txt']=b'TERRASCII 4.0.0 QA 3\nExtract all files. Open index.html in a fresh browser profile.\nFollow docs/skydive-qa.md. Save copies before resetting the grid.\nThis is a test build. Use project.json files for editing. The game.json file is a reference export.\n'
def game_download(page):
    # Keep the browser's exact JSON serialization, including omitted optional keys.
    page.evaluate("openSemanticWorkbench('generate')")
    page.locator('#sem-export-provenance').check()
    with page.expect_download() as event:
        page.get_by_role('button', name='Export resolved game JSON', exact=True).click()
    data = event.value.path().read_bytes()
    page.evaluate('closeSemanticWorkbench()')
    return data

with sync_playwright() as api:
    browser=api.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=browser.new_page()
    response=page.goto('http://127.0.0.1:3000/dist/TERRASCII.html')
    assert response.body()==entries['index.html'], 'Serve the current checkout on port 3000'
    page.wait_for_selector('.cell')
    project=json.loads(entries['examples/key-gate-boss.project.json'])
    assert page.evaluate('p=>applyProjectJSON(p)',project)
    reference=game_download(page)
    game=json.loads(reference)
    assert game['generation']['status']=='validated' and game['cells'][0]['provenance']
    entries['examples/key-gate-boss.game.json']=reference
    entries['SHA256.txt']=''.join(sha256(data).hexdigest()+'  '+name+'\n' for name,data in sorted(entries.items())).encode()
    archive=dist/'TERRASCII-4.0.0-QA3.zip'
    with ZipFile(archive,'w') as z:
        for name,data in sorted(entries.items()):
            info=ZipInfo(name,(2026,12,29,0,0,0))
            info.external_attr=0o100644<<16
            z.writestr(info,data,compress_type=ZIP_DEFLATED,compresslevel=9)
    with tempfile.TemporaryDirectory(dir=dist) as folder, ZipFile(archive) as z:
        assert z.testzip() is None
        z.extractall(folder)
        for name,data in entries.items():assert Path(folder,name).read_bytes()==data
        context=browser.new_context()
        url='http://127.0.0.1:3000/'+Path(folder,'index.html').relative_to(root).as_posix()
        context.route('**/*',lambda route: route.continue_() if route.request.url==url else route.abort())
        page=context.new_page()
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(url)
        page.wait_for_selector('.cell')
        page.locator('button.hbtn.project',has_text='Open').first.click()
        page.locator('#modal-open-project button',has_text='Cancel').click()
        page.locator('button.hbtn.project',has_text='Open').first.click()
        with page.expect_file_chooser() as picker:
            page.locator('#modal-open-project button',has_text='Choose project').click()
        picker.value.set_files(Path(folder,'examples/key-gate-boss.project.json'))
        page.wait_for_function('semanticState.progression?.enabled')
        assert game_download(page)==reference
        with page.expect_download() as event:page.evaluate('saveProject()')
        assert page.evaluate('p=>applyProjectJSON(p)',json.loads(event.value.path().read_text()))
        assert page.evaluate('buildSemanticGameExport().generation.progression.current')
        assert not errors,errors
        context.close()
    browser.close()
    print(archive,archive.stat().st_size,sha256(archive.read_bytes()).hexdigest())
