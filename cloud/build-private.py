from pathlib import Path
import subprocess,os,re,json
os.chdir(Path(__file__).resolve().parent)
base=Path('../live')
import argparse
args=argparse.ArgumentParser()
args.add_argument('--cloud',action='store_true')
opts=args.parse_args()
if not opts.cloud: args.error('Use --cloud for the private build')
out=Path('dist' if opts.cloud else 'static')
gateway=''
public='local'
if opts.cloud:
 config=json.loads(Path('generated/web.json').read_text())
 gateway=config['gateway']
 public=config['publicKey']
api=gateway+'/v1/functions/yj-web?webfn=true'
for name,slug in [('手机端','m'),('电脑端','pc')]:
 doc=(base/'release'/('育见知微-'+name+'.html')).read_text()
 def replace(a,b):
  global doc
  assert doc.count(a)==1,(a[:42],doc.count(a))
  doc=doc.replace(a,b)
 def splice(a,b,s):
  global doc
  begin=doc.index(a);end=doc.index(b,begin)
  doc=doc[:begin]+s+'\n'+doc[end:]
 replace('</style>',Path('private/client.css').read_text()+'</style>')
 replace('<title>',"""<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src __GATEWAY__; form-action 'none'; base-uri 'none'"><title>""")
 replace((base/'sync.js').read_text(),Path('private/client.js').read_text().replace('__ENDPOINT__',api).replace('__PUBLIC__',public))
 splice('function loadLocal()', 'const namesList=', 'D=exampleClass();names=D.names;snapshot=JSON.stringify(D)')
 splice('function writeLocal(data)', 'function persist()',"""function writeLocal(data){
 if(!validClass(data)){showError('请核对修改，未能保存。');return false}
 const next=JSON.stringify(data)
 if(new Blob([next]).size>2900000){showError('班级资料超过云端大小限制，请先备份。');return false}
 snapshot=next;return true
}""")
 replace("||localStorage.getItem(dataKey)!==job.version","")
 splice("   const response=await fetch('/api/ai/'","   if(op!==pendingRequest)return","   const payload=await classSync.send('ai/'+stage,body,op.signal)")
 splice('   if(response.status===401)',"   if(status&&!payload.enabled)",'')
 splice(' function connect(next=settings){',' function settings(){',""" function connect(next=settings){
  if(model)return next()
  call('status',null,next,()=>connect(next))
 }""")
 replace("btn('aiDisconnect','断开 AI','ghost')","btn('close','返回','ghost')")
 splice("addEventListener('storage',","function tick(){",'')
 replace(' if(edit||dlg.open||', ' if(!classSync.isActive()||edit||dlg.open||')
 replace(" case 'sync':"," case 'cloudExit':location.reload();break\n case 'sync':")
 replace("function dispatch(raw){","function dispatch(raw){\n if(!classSync.isActive())return")
 replace(" if(dlg.open||e.isComposing)return"," if(!classSync.isActive()||dlg.open||e.isComposing)return")
 replace("mountPet();draw()","classSync.start()")
 replace(" root.innerHTML=frame("," root.innerHTML=frame(")
 replace(" if($('.directory'))$('.directory').scrollTop=y"," classSync.status()\n if($('.directory'))$('.directory').scrollTop=y")
 replace("if(adoptClass(data))toast('已切换班级')","if(adoptClass(data)){classSync.push();toast('已切换班级')}")
 splice(" if(classSync.isActive())return modal('请先断开同步'"," modal('确认'+action","")
 replace("将替换当前浏览器中的","将同步替换手机和电脑上的")
 replace('班级同步已连接。','修改会同步到云端，另一端空闲时自动接收。')
 badge="""<button type="button" id="cloudStatus" data-act="sync">同步中</button>"""
 if slug=='m':replace("""homeDate">'+dateLine()+'</div>""","""homeDate">'+dateLine()+'"""+badge+'</div>')
 else:replace("""+esc(D.className)+'</small></div><div class="row">""","""+esc(D.className)+'"""+badge+'</small></div><div class="row">')
 assert 'DEEPSEEK_API_KEY=' not in doc and '/api/class' not in doc
 js=doc.split('<script>')[1].split('</script>')[0]
 subprocess.run(['node','--check','-'],input=js,text=True,check=True)
 doc=doc.replace('__GATEWAY__',gateway or "'self'")
 target=out/'private'/slug/'index.html'
 target.parent.mkdir(parents=True,exist_ok=True)
 target.write_text(doc)
 print(target,len(doc))

