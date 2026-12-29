"""Build only the independent, public ECS pages; keep personal and local builds intact."""
import base64, hashlib, json, re, subprocess, gzip
from pathlib import Path
here=Path(__file__).resolve().parent
root=here.parent
out=root/'dist'/'ecs'
assets=out/'assets'
assets.mkdir(exist_ok=True, parents=True)
urls={}
for page in ['m','pc']:
    doc=(root/'static'/page/'index.html').read_text()
    def to_asset(m):
        key=m[0]
        if key not in urls:
            raw=base64.b64decode(m[1],validate=True)
            name=hashlib.sha256(raw).hexdigest()[:20]+'.webp'
            target=assets/name
            if not target.exists():
                subprocess.run(['cwebp','-quiet','-q','82','-o',str(target),'--','-'],input=raw,check=True)
            urls[key]='/assets/'+name
        return urls[key]
    doc=re.sub(r'data:image/(?:jpeg|png);base64,([A-Za-z0-9+/=]+)',to_asset,doc)
    assert len(urls)==49
    def swap(old,new):
        global doc
        assert doc.count(old)==1,(old[:40],doc.count(old))
        doc=doc.replace(old,new)
    # The public ECS app has its own server-backed transport. Do not ship the sample generator.
    swap((root/'demo-ai.js').read_text(), (here/'client-ai.js').read_text())
    swap('</style>',(here/'ai.css').read_text()+'</style>')
    swap("btn('aiSettings','分析与建议'", "btn('aiSettings','DeepSeek AI'")
    swap("badge(names[s]+' · 待确认')","badge('DeepSeek · '+names[s]+' · 待确认')")
    swap('请核对下方内容，修改仅用于本次分析。','已尝试隐藏名单姓名。请移除能识别身份的细节，修改仅用于本次分析。')
    swap('建议由本地规则生成，采纳前请对照原始记录。','确认后会将所选材料发送至 DeepSeek，费用由站点承担。')
    swap('const evidence={aiQuestion:clean(r.question)}',
         'const evidence={aiQuestion:clean(r.question),aiDirection:clean(r.direction),aiTry:clean(r.experiment),aiWatch:clean(r.watch)}')
    swap("return fold('详细分析与原始记录'", "return guidance(v)+fold('详细分析与原始记录'")
    assert 'function sample(' not in doc and '由本地规则生成' not in doc
    swap('img-src data:',"img-src 'self' data:")
    swap('class="av" data-student=', 'class="av" decoding="async" loading="lazy" data-student=')
    swap("const endpoint='/v1/functions/yj-web?webfn=true'","const endpoint='/sync'")
    swap(",Authorization:'Bearer local'",'')
    swap('6000*Math.pow','3000*Math.pow')
    swap('每 6 秒','每 3 秒')
    swap(' async function connect(){', ''' function boot(){
  // The page carries a validated snapshot. Only the public shared class is cached.
  const cacheKey='yj.shared.ecs.v1'
  let initial
  try{
   initial=JSON.parse(document.getElementById('yj-init').textContent)
   check(initial)
  }catch{initial=null}
  if(!initial){
   try{const cached=JSON.parse(localStorage.getItem(cacheKey));check(cached);initial=cached}catch{}
  }
  if(!initial){
   // Render the application immediately even if the snapshot could not be decoded.
   D={...exampleClass(),notes:[],tasks:[],plans:{},verify:{}}
   names=D.names;snapshot=JSON.stringify(D)
  }else{
   D=initial.data;names=D.names;snapshot=JSON.stringify(D);revision=initial.revision
  }
  ready=!!initial
  active=true;mountPet();draw();status()
  if(ready)remember()
  refresh()
 }
 function remember(){
  try{localStorage.setItem('yj.shared.ecs.v1',JSON.stringify({revision,data:JSON.parse(snapshot)}))}catch{}
 }
 let ready=false,verified=false
 async function connect(){''')
    doc=doc[:doc.index(' async function connect(){')]+doc[doc.index(' function start(){',doc.index(' async function connect(){')):]
    swap('  connect()','  boot()')
    swap("dirty?'同步中…':'已同步'", "dirty?'同步中…':!verified?'更新中…':'已同步'")
    swap('revision=r.revision;dirty=sent!==snapshot;', 'revision=r.revision;verified=true;dirty=sent!==snapshot;if(!dirty)remember();')
    swap('revision=r.revision\n  if(changedClass)', 'revision=r.revision;ready=true;verified=true;remember()\n  if(changedClass)')
    swap("   failures=0;lastError=''","   verified=true;failures=0;lastError=''")
    swap('return {push,refresh,open,start,settings,send,status,','return {push,refresh,open,start,settings,send,status,ready:()=>ready,')
    swap('function writeLocal(data){',"""function writeLocal(data){
 if(!classSync.ready()){showError('正在读取班级，请稍后保存。');return false}""")
    swap('function dispatch(raw){',"""function dispatch(raw){
 if(!classSync.ready()&&!['sync','close','ok','today','students','tasks','search','reveal','privacy'].includes(raw))return toast('正在更新班级，请稍后再试')""")
    swap('if(!classSync.isActive()||dlg.open||e.isComposing)','if(!classSync.ready()||!classSync.isActive()||dlg.open||e.isComposing)')
    swap('<script>', '<script type="application/json" id="yj-init">__YJ_SEED__</script><script>')
    subprocess.run(['node','--check','-'],input=doc.split('<script>')[1].split('</script>')[0],text=True,check=True)
    (out/(page+'.html')).write_text(doc)
    print(page,len(doc.encode()),'gzip',len(gzip.compress(doc.encode())))
print('49 cached assets',sum(p.stat().st_size for p in assets.glob('*.webp')))
for src in (here/'server.cjs', root/'functions'/'yj-web'/'demo.js', root/'functions'/'yj-web'/'ai.js'):
    (out/src.name).write_bytes(src.read_bytes())
