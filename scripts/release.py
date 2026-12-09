"""Reproducible, dependency-free release packaging. Run after scripts/check.mjs."""
from pathlib import Path
from zipfile import ZipFile,ZipInfo,ZIP_DEFLATED
import subprocess,hashlib,json,re
root=Path(__file__).resolve().parent.parent
version=(root/'VERSION').read_text().strip()
if not re.fullmatch(r'\d+\.\d+\.\d+',version):raise ValueError('Invalid release version')
subprocess.run(['node','scripts/build.mjs'],cwd=root,check=True)
dist=root/'dist';prefix='TERRASCII-'+version
# Archive includes the runnable portable editor, sources, checks, documentation and examples.
paths=[root/n for n in ['VERSION','README.md','ARCHITECTURE.md','FEATURES.md','LICENSE','index.html']]
for folder in ['src','styles','scripts','docs','examples','tests']:
    paths.extend(p for p in (root/folder).rglob('*') if p.is_file() and '__pycache__' not in p.parts)
entries={'TERRASCII.html':(dist/'TERRASCII.html').read_bytes()}
for path in paths:entries['source/'+path.relative_to(root).as_posix()]=path.read_bytes()
entries['README.txt']=('TERRASCII '+version+'\nOpen TERRASCII.html in a current browser, or serve this folder locally.\nNo build tools are needed for the portable editor. Source and docs are in source/.\nRead source/docs/release-4.0.0.md for supported behavior, migration and validation.\nSave project JSON regularly; browser storage is limited.\n').encode()
manifest={name:hashlib.sha256(data).hexdigest() for name,data in sorted(entries.items())}
entries['MANIFEST.sha256.json']=(json.dumps(manifest,indent=2,sort_keys=True)+'\n').encode()
archive=dist/(prefix+'.zip')
with ZipFile(archive,'w',compression=ZIP_DEFLATED,compresslevel=9) as out:
    for name,data in sorted(entries.items()):
        info=ZipInfo(prefix+'/'+name,(2026,12,9,0,0,0));info.compress_type=ZIP_DEFLATED;info.external_attr=0o100644<<16
        out.writestr(info,data,compress_type=ZIP_DEFLATED,compresslevel=9)
with ZipFile(archive) as check:
    assert check.testzip() is None
    for name,digest in manifest.items():assert hashlib.sha256(check.read(prefix+'/'+name)).hexdigest()==digest
(dist/(prefix+'.sha256')).write_text(hashlib.sha256(archive.read_bytes()).hexdigest()+'  '+archive.name+'\n')
print(f'Packaged and verified {archive.relative_to(root)} ({archive.stat().st_size:,} bytes; {len(entries)} entries)')
