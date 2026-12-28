"""Build the two independent HTML entry points. No network or external packages."""
import json, base64, subprocess
from pathlib import Path
import os
os.chdir(Path(__file__).resolve().parent)
out = Path('release')
out.mkdir(exist_ok=True)
def read(p):
    return Path(p).read_text(encoding='utf8')
def embed(file,mime):
    return 'data:image/'+mime+';base64,'+base64.b64encode(Path(file).read_bytes()).decode()
pics = [embed(p,'jpeg') for p in sorted(Path('portraits').glob('*.jpg'))]
assert len(set(pics))==48
for client,title in [('mobile','手机端'),('desktop','电脑端')]:
    desktop = client=='desktop'
    styles = ['base','live','growth',client] + (['pet'] if desktop else [])
    styles += ['ai']
    scripts = ['base','leaf','art','cleanup','class','data','sync','ai','growth','views','notes','agenda','settings']+(['pet'] if desktop else [])+[client,'app']
    css = '\n'.join(read(f+'.css') for f in styles).replace('url("lakeside.png")','url("'+embed('lakeside.png','png')+'")')
    js = "const pictures="+json.dumps(pics)+";\n"+'\n;\n'.join(read(f+'.js') for f in scripts)
    subprocess.run(['node','--check','-'],input=js,text=True,check=True)
    assert '</script' not in js
    doc = f'''<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#fbf8ed">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="育见·知微">
<meta name="referrer" content="no-referrer">
<title>育见 · 知微 ｜ {title}</title>
<style>{css}</style></head>
<body><div id="root"><noscript>请用启用 JavaScript 的浏览器打开育见·知微。</noscript></div>
<div id="editor" role="region" aria-label="编辑记录" hidden></div><dialog id="dlg"></dialog>
<input id="importFile" type="file" accept=".json,application/json" hidden><div id="toast" role="status" aria-live="polite"></div>
<script>{js}</script></body></html>'''
    path=out/('育见知微-'+title+'.html')
    path.write_text(doc,encoding='utf8')
    print(path,path.stat().st_size)

