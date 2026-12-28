'use strict'
const {test}=require('node:test'),assert=require('node:assert/strict')
const {randomBytes}=require('node:crypto')
const {once}=require('node:events')
const {createServer}=require('./server')
const {results,respond}=require('../qa/fixtures.cjs')
const observations=[{day:1,text:'主动问拼写',id:'private-id'},{day:2,text:'有时来不及写完'}]
const inputs={organize:{text:'该生练习拼写 13800000000',source:'教师观察'},clues:{observations},insights:{observations},plans:{observations,words:'我想自己调整',judgment:'时间可能不够',constraints:'五分钟'},review:{activity:'练习拼写',feedback:'主动要求再试'}}
async function fixture(t,env={}){
 const token=randomBytes(32).toString('hex'),key=randomBytes(32).toString('hex')
 const calls=[]
 const state={calls,reply:()=>respond(results.organize)}
 const server=createServer({token,env:{DEEPSEEK_API_KEY:key,...env},request:async(url,opts)=>{
  assert.equal(url,'https://api.deepseek.com/chat/completions')
  assert.equal(opts.headers.Authorization,'Bearer '+key)
  const data=JSON.parse(opts.body)
  assert.equal(data.model,'deepseek-flash')
  assert.equal(data.response_format.type,'json_object')
  assert.match(data.messages[0].content,/JSON/)
  assert.doesNotMatch(opts.body,/private-id|13800000000|private-roster/)
  calls.push(JSON.parse(data.messages[1].content))
  return state.reply(opts)
 }})
 server.listen(0,'127.0.0.1');await once(server,'listening')
 t.after(()=>new Promise(resolve=>server.close(resolve)))
 state.send=async(stage,body=inputs[stage],headers={})=>{
   const res=await fetch('http://127.0.0.1:'+server.address().port+'/api/ai/'+stage,{
    method:stage==='status'?'GET':'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json',...headers},
    body:body?JSON.stringify(body):undefined})
   const text=await res.text()
   assert.ok(!text.includes(token)&&!text.includes(key))
   return {status:res.status,...JSON.parse(text)}
 }
 return state
}
test('five authenticated AI routes use structured messages, transient IDs and allowlisted output',async t=>{
 const f=await fixture(t)
 assert.equal((await f.send('status')).enabled,true)
 for(const [stage,result] of Object.entries(results)){
  f.reply=()=>respond({...result,unused:'drop'})
  const res=await f.send(stage,{...inputs[stage],names:['private-roster']})
  assert.equal(res.status,200,stage+JSON.stringify(res));assert.deepEqual(res.result,result)
 }
 assert.equal(f.calls.length,5)
 assert.equal(f.calls[1].observations[0].ref,'E1')
 assert.equal(f.calls[0].text.includes('已隐藏'),true)
})
test('no API key, invalid service auth, cross-origin, oversized or invalid inputs never reach provider',async t=>{
 const f=await fixture(t,{DEEPSEEK_API_KEY:''})
 assert.equal((await f.send('status')).enabled,false)
 assert.equal((await f.send('organize')).status,503)
 const g=await fixture(t)
 assert.equal((await g.send('clues',undefined,{Authorization:'Bearer wrong'})).status,401)
 assert.equal((await g.send('plans',undefined,{Origin:'https://other.invalid'})).status,403)
 assert.equal((await g.send('clues',{observations:observations.map(a=>({...a,day:1}))})).status,400)
 assert.equal((await g.send('organize',{text:'x'.repeat(70000)})).status,413)
 assert.equal((await g.send('plans',{observations})).status,400)
 assert.equal((await g.send('review',{activity:'test'})).status,400)
 assert.equal(g.calls.length+f.calls.length,0)
})
test('reject fabricated evidence and quotes, blank or truncated output, and limit spending',async t=>{
 const f=await fixture(t,{AI_REQUESTS_PER_USER_PER_MINUTE:'5'})
 f.reply=()=>respond({...results.clues,refs:['E1','E5']})
 assert.equal((await f.send('clues')).status,502)
 f.reply=()=>respond({...results.organize,quote:'捏造'})
 assert.equal((await f.send('organize')).status,502)
 f.reply=()=>new Response('')
 assert.equal((await f.send('review')).status,502)
 f.reply=()=>new Response(JSON.stringify({choices:[{finish_reason:'length'}]}))
 assert.equal((await f.send('organize')).status,502)
 f.reply=()=>respond({...results.clues,found:false,refs:[],support1:'',support2:''})
 assert.equal((await f.send('clues')).result.found,false)
 assert.equal((await f.send('clues')).status,429)
})
test('timeout and upstream auth or balance errors are recoverable and sanitized',async t=>{
 const f=await fixture(t,{AI_TIMEOUT_MS:'40'})
 f.reply=opts=>new Promise((_,reject)=>opts.signal.addEventListener('abort',()=>reject(Error('internal'))))
 assert.equal((await f.send('organize')).status,504)
 for(const code of [401,402,429]){
  f.reply=()=>new Response('private information',{status:code})
  const res=await f.send('insights');assert.equal(res.status,502);assert.doesNotMatch(res.error,/private/)
 }
})
test('require verbatim support from each matching observation, drop unsupported alternative explanations',async t=>{
 const f=await fixture(t)
 for(const support1 of ['不存在的行为','来不及写完','']){
  f.reply=()=>respond({...results.insights,support1})
  assert.equal((await f.send('insights')).status,502)
 }
 f.reply=()=>respond({...results.insights,alternative:'也许只是认识同伴。',alternativeQuote:'两人很熟悉'})
 const r=await f.send('insights')
 assert.equal(r.status,200);assert.equal(r.result.alternative,'')
 f.reply=()=>respond({...results.insights,alternative:'还可能与书写时间有关。',alternativeQuote:'来不及写完'})
 assert.ok((await f.send('insights')).result.alternative)
})
test('clue evidence follows selected refs across skipped and reversed observations',async t=>{
 const f=await fixture(t)
 const body={observations:[observations[0],{day:3,text:'未选入的图书记录'},observations[1]]}
 f.reply=()=>respond({...results.clues,refs:['E3','E1']})
 assert.equal((await f.send('clues',body)).status,502)
 f.reply=()=>respond({...results.clues,refs:['E3','E1'],support1:'来不及写完',support2:'拼写'})
 assert.equal((await f.send('clues',body)).status,200)
})
test('a second action restricted to one day stays in that observation',async t=>{
 const f=await fixture(t)
 const body={observations:[{day:1,text:'写上顺序，安排大家轮换'},{day:3,text:'提议轮换，负责看表并提醒换人'}]}
 f.reply=()=>respond({...results.insights,headline:'两次都提出轮换安排并提醒按顺序进行',support1:'安排大家轮换',support2:'负责看表并提醒换人',reason2:'提醒同伴换人。'})
 const r=await f.send('insights',body)
 assert.equal(r.result.headline,'两次都提出轮换安排')
 assert.equal(r.result.reason2,'提醒同伴换人。')
})
