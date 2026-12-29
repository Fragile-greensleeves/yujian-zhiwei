const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const {test}=require('node:test'),{once}=require('node:events')
const {serve}=require('../dist/ecs/server.cjs')
const {exampleClass}=require('../functions/yj-web/demo')
function browser(html,request){
 const els={'#cloudStatus':{classList:{toggle(){}}},'#yj-init':{textContent:html.split('id="yj-init">')[1].split('</script>')[0]}}
 const c={window:{addEventListener(){}},document:{getElementById:id=>els['#'+id],addEventListener(){},hidden:false},fetch:request,Blob,AbortController,setTimeout:(fn,ms)=>setTimeout(fn,ms).unref(),clearTimeout,
  $:s=>els[s]||null,showError:e=>{throw Error(e)},mountPet(){},draw(){c.drawn=true;c.api.status()},toast(){},dlg:{open:false},edit:null}
 vm.createContext(c)
 const code=html.split('<script>')[1].split('</script>')[0]
 const slice=(a,b)=>code.slice(code.indexOf(a),code.indexOf(b,code.indexOf(a)))
 vm.runInContext(slice('function exampleClass()', 'function withEarlierNotes(')+slice('const pad=', 'const assistantAI=')+
 '\n;let page,who,tab,historySeats,filter; this.api=classSync; this.data=()=>D; this.change=text=>commit(()=>D.notes[0].text=text); this.active=x=>edit=x;classSync.start()',c)
 c.status=()=>els['#cloudStatus'].textContent
 c.synced=async()=>{for(let i=0;i<200&&c.status()!=='已同步';i++)await new Promise(r=>setTimeout(r,15));assert.equal(c.status(),'已同步')}
 return c
}
module.exports={browser}
if(require.main===module)test('instant render, delayed fetch, bidirectional sync, edit protection, conflict, restart and safe embed',async t=>{
 const dir=fs.mkdtempSync(require('node:os').tmpdir()+'/yj-ecs-')
 const data=exampleClass()
 data.notes[0].text='untrusted </script><b> $&'
 fs.writeFileSync(dir+'/initial.json',JSON.stringify({revision:10,data}))
 let s=serve(dir,0,'http://localhost')
 t.after(async()=>{await new Promise(r=>s.close(r));fs.rmSync(dir,{recursive:true,force:true})})
 await once(s,'listening')
 const link=p=>'http://127.0.0.1:'+s.address().port+p
 const html=async p=>(await fetch(link(p))).text()
 const request=(p,o)=>fetch(link(p),o)
 let release
 const gate=new Promise(r=>release=r)
 const a=browser(await html('/m'),async(p,o)=>{await gate;return request(p,o)})
 const b=browser(await html('/pc'),request)
 assert.ok(a.drawn&&b.drawn)
 assert.equal(a.status(),'更新中…');assert.equal(a.data().notes[0].text,data.notes[0].text)
 release();await Promise.all([a.synced(),b.synced()])
 a.change('mobile');await a.synced();b.active({});await b.api.refresh();assert.notEqual(b.data().notes[0].text,'mobile')
 b.active(null);await b.api.refresh();assert.equal(b.data().notes[0].text,'mobile')
 b.change('desktop');await b.synced();await a.api.refresh();assert.equal(a.data().notes[0].text,'desktop')
 a.change('latest');await a.synced();b.change('conflict');await new Promise(r=>setTimeout(r,100))
 assert.match(b.status(),/冲突/);assert.equal(b.data().notes[0].text,'conflict')
 await new Promise(r=>s.close(r));s=serve(dir,0,'http://localhost');await once(s,'listening')
 assert.equal((await a.api.send('read')).data.notes[0].text,'latest')
 assert.equal((await fetch(link('/initial.json'))).status,404)
})

if(require.main===module)test('ECS has five real endpoints, masks names and protects quota and evidence across restarts',async t=>{
 const {results,respond}=require('../../live/qa/fixtures.cjs')
 const dir=fs.mkdtempSync(require('node:os').tmpdir()+'/yj-ai-')
 const data=exampleClass(),origin='https://school.invalid'
 fs.writeFileSync(dir+'/initial.json',JSON.stringify({revision:14,data}))
 const observations=[{day:1,text:'小城主动问拼写'},{day:2,text:'有时来不及写完'}]
 const inputs={organize:{text:'小城练习拼写 13800000000',source:'教师观察'},clues:{observations},insights:{observations},plans:{observations,words:'想试',judgment:'需要时间',constraints:'五分钟'},review:{activity:'练习拼写',feedback:'主动要求再试'}}
 const env={DEEPSEEK_API_KEY:'fake-server-key',AI_REQUESTS_PER_SPACE_PER_DAY:'7',AI_REQUESTS_PER_USER_PER_MINUTE:'8'}
 let current,calls=0
 const provider=async(url,o)=>{
  calls++
  assert.equal(url,'https://api.deepseek.com/chat/completions')
  assert.equal(o.headers.Authorization,'Bearer '+env.DEEPSEEK_API_KEY)
  assert.doesNotMatch(o.body,/小城|13800000000/)
  return respond(current)
 }
 const start=()=>serve(dir,0,origin,env,provider)
 let s=start()
 t.after(async()=>{await new Promise(r=>s.close(r));fs.rmSync(dir,{recursive:true,force:true})})
 await once(s,'listening')
 const link=p=>'http://127.0.0.1:'+s.address().port+p
 const post=(stage,source=origin)=>fetch(link('/api/ai/'+stage),{method:'POST',headers:{'Content-Type':'application/json',Origin:source},body:JSON.stringify(inputs[stage]||{})})
 for(const p of ['/m','/pc']){
  const h=await (await fetch(link(p))).text()
  assert.ok(h.includes("fetch('/api/ai/'+stage"))
  assert.match(h,/值得探索的方向/)
  assert.doesNotMatch(h,/fake-server-key|function sample\(|本地规则生成|DEEPSEEK_API_KEY/)
 }
 assert.equal((await post('organize','https://another.invalid')).status,403)
 assert.equal((await post('anything')).status,404)
 assert.equal(calls,0)
 const guidance={direction:'可以观察怎样适应听写节奏。',experiment:'让孩子选择两个词，按自己的节奏写。',watch:'是否会主动留出核对时间。'}
 for(const stage of Object.keys(inputs)){
  current={...results[stage],...(['clues','insights'].includes(stage)?guidance:{})}
  const r=await post(stage)
  assert.equal(r.status,200,stage);assert.deepEqual((await r.json()).result,current)
 }
 observations[0].text='想先听完整个词再核对拼写'
 current={...results.clues,...guidance,clue:'两次都先听完才开始写',support1:'想先听完整个词'}
 assert.equal((await post('clues')).status,502)
 current={...results.clues,...guidance,support1:'捏造的引文'}
 assert.equal((await post('clues')).status,502)
 await new Promise(r=>s.close(r));s=start();await once(s,'listening')
 assert.equal((await post('review')).status,429)
 assert.equal(calls,7)
})
