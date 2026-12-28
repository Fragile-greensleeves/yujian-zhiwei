from pathlib import Path
import subprocess,os,re,json
os.chdir(Path(__file__).resolve().parent)
base=Path('../live')
import argparse
args=argparse.ArgumentParser()
args.add_argument('--cloud',action='store_true')
opts=args.parse_args()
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
 replace('</style>',Path('client.css').read_text()+'</style>')
 if slug=='m':
  replace('</style>',Path('handset.css').read_text()+'</style>')
  replace('<body>', '<body>'+Path('handset.html').read_text())
  replace('<script>', '''</div></div><script>
function fitDevice(){
 const w=document.documentElement.clientWidth,h=document.body.clientHeight
 const gap=w<500?10:Math.min(42,Math.round(h*.033))
 const scale=Math.min((w-2*gap-8)/426,(h-2*gap)/884.6,1.25)
 document.documentElement.style.setProperty('--fit',String(scale))
}
fitDevice()
new ResizeObserver(fitDevice).observe(document.body)
function showDeviceTime(){
 document.getElementById('deviceTime').textContent=new Date().toTimeString().slice(0,5)
}
showDeviceTime()
setInterval(showDeviceTime,15000)
document.addEventListener('visibilitychange',showDeviceTime)
''')
 replace('<title>',"""<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src __GATEWAY__; form-action 'none'; base-uri 'none'"><title>""")
 replace((base/'sync.js').read_text(),Path('client.js').read_text().replace('__ENDPOINT__',api).replace('__PUBLIC__',public))
 splice('function loadLocal()', 'const namesList=', 'D=exampleClass();names=D.names;snapshot=JSON.stringify(D)')
 splice('function writeLocal(data)', 'function persist()',"""function writeLocal(data){
 if(!validClass(data)){showError('请核对修改，未能保存。');return false}
 const next=JSON.stringify(data)
 if(new Blob([next]).size>2900000){showError('班级资料超过云端大小限制，请先备份。');return false}
 snapshot=next;return true
}""")
 replace("||localStorage.getItem(dataKey)!==job.version","")
 splice(' async function call(stage,',' function choose()',Path('demo-ai.js').read_text())
 replace("  return {clue,view,act}", "  return {clue,view,act,topics,fallback}")
 replace("发送前核对","核对材料")
 replace("只发下方选中的文字和距今天数。已尝试替换名单姓名，请再移除能识别身份的细节。编辑仅影响本次分析。","请核对下方内容，修改仅用于本次分析。")
 replace("确认后将通过私有服务调用 '+esc(model)+'，可能产生费用。","建议由本地规则生成，采纳前请对照原始记录。")
 replace("'发送给 DeepSeek',","({organize:'整理记录',clues:'发现亮点',insights:'分析记录',plans:'生成活动',review:'生成复盘'})[stage],")
 replace("badge('DeepSeek · '+names[s]","badge(names[s]")
 replace("btn('aiSettings','DeepSeek AI'","btn('aiSettings','分析与建议'")
 replace("+(D.example?' · 示例班级':'')","")
 replace("btn('profile','编辑','txt','pencil')","''")
 replace("btn('newClass','建立自己的班级','txt','users','right')+","")
 replace("btn('import','从备份恢复','txt','file')+","")
 replace('placeholder="写下本次交流或活动的情况"','placeholder="写下本次交流或活动的情况，请勿填写个人隐私"')
 replace('<div class="paper fieldPad"><textarea id="memo"','<div class="paper fieldPad"><p class="recordHelp">持有链接的人可查看和编辑记录，请勿填写真实学生信息。</p><textarea id="memo"')
 splice("addEventListener('storage',","function tick(){",'')
 replace(' if(edit||dlg.open||', ' if(!classSync.isActive()||edit||dlg.open||')
 replace("function dispatch(raw){","function dispatch(raw){\n if(!classSync.isActive()||['profile','import','newClass'].includes(raw))return")
 replace(" if(dlg.open||e.isComposing)return"," if(!classSync.isActive()||dlg.open||e.isComposing)return")
 replace("mountPet();draw()","classSync.start()")
 replace(" if($('.directory'))$('.directory').scrollTop=y"," classSync.status()\n if($('.directory'))$('.directory').scrollTop=y")
 replace("if(adoptClass(data))toast('已切换班级')","if(adoptClass(data)){classSync.push();toast('已切换班级')}")
 splice(" if(classSync.isActive())return modal('请先断开同步'"," modal('确认'+action","")
 replace("将替换当前浏览器中的","将同步替换手机和电脑上的")
 replace('班级同步已连接。','修改会同步到云端，另一端空闲时自动接收。')
 badge="""<button type="button" id="cloudStatus" data-act="sync">同步中</button>"""
 if slug=='m':replace("""homeDate">'+dateLine()+'</div>""","""homeDate">'+dateLine()+'"""+badge+'</div>')
 else:replace("""+esc(D.className)+'</small></div><div class="row">""","""+esc(D.className)+'"""+badge+'</small></div><div class="row">')
 assert not any(t in doc for t in ('演示','示例','demoStrip','虚构','is.gd/'))
 assert 'cloudCode' not in doc and 'cloudForm' not in doc and '登录口令' not in doc and 'classSync.send(' not in doc
 assert 'DEEPSEEK_API_KEY=' not in doc and '/api/class' not in doc
 js=doc.split('<script>')[1].split('</script>')[0]
 subprocess.run(['node','--check','-'],input=js,text=True,check=True)
 doc=doc.replace('__GATEWAY__',gateway or "'self'")
 target=out/slug/'index.html'
 target.parent.mkdir(parents=True,exist_ok=True)
 target.write_text(doc)
 print(target,len(doc))

