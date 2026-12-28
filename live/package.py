"""Package only distributable files. Never recurse into configuration or class data."""
from pathlib import Path
import os, shutil, zipfile
os.chdir(Path(__file__).resolve().parent)
paths = [Path(s) for s in ['README.md','build.py','package.py','启动育见知微.command','lakeside.png','server/README.md','server/.env.example','server/.gitignore','qa/render-ai.swift']]
for pattern in ['*.js','*.css','portraits/*.jpg','release/*.html','server/*.js','qa/*.cjs','qa/*.js']:
    paths.extend(sorted(Path().glob(pattern)))
archive=Path('育见知微-双端源码与部署.zip')
with zipfile.ZipFile(archive,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=8) as bundle:
    for file in paths:
        assert not file.is_symlink() and file.name!='.env' and 'data' not in file.parts
        bundle.write(file,'育见知微/'+str(file))
with zipfile.ZipFile(archive) as bundle:
    assert bundle.testzip() is None
    assert bundle.getinfo('育见知微/启动育见知微.command').external_attr>>16 & 0o111
    assert '育见知微/server/.env' not in bundle.namelist()
    print(len(paths),archive,archive.stat().st_size)
