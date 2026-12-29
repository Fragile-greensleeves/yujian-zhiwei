const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{once}=require('node:events')
const {start}=require('./start.cjs')
test('portable app: both pages, all assets, cross-date samples, sync, restart and secret isolation',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'yj-app-'))
 const cfg=path.join(dir,'ai.env')
 const sock=require('node:net').createServer().listen(0,'127.0.0.1')
 await once(sock,'listening')
 const port=sock.address().port
 await new Promise(r=>sock.close(r))
 let app=start(port,dir,cfg)
 const close=()=>new Promise(r=>app.server.close(r))
 t.after(async()=>{if(app.server.listening)await close();fs.rmSync(dir,{recursive:true,force:true})})
 await once(app.server,'listening')
 // Avoid reusing the previous process's sockets when restarting on the same port.
 const request=(url,opts={})=>fetch(app.origin+url,{...opts,headers:{...opts.headers,Connection:'close'}})
 const sync=async(action,payload={})=>{
  const r=await request('/sync',{method:'POST',headers:{'Content-Type':'application/json',Origin:app.origin},body:JSON.stringify({action,demo:true,payload})})
  assert.equal(r.status,200)
  return r.json()
 }
 const first=await sync('read')
 assert.equal(first.data.names.length,48);assert.equal(first.data.notes.length,55);assert.equal(first.data.tasks.length,4)
 const d=first.data
 for(const n of ['小城','小溪','小雨'])assert.equal(new Set(d.notes.filter(r=>d.names[r.s]===n).map(r=>r.date)).size,3)
 const assets=new Set()
 for(const route of ['/pc','/m']){
  const doc=await (await request(route)).text()
  assert.ok(doc.includes('DeepSeek')&&doc.includes('值得探索的方向'))
  for(const match of doc.matchAll(/\/assets\/[a-f0-9]{20}\.webp/g))assets.add(match[0])
 }
 assert.equal(assets.size,49)
 for(const url of assets){
  const r=await request(url)
  assert.equal(r.status,200);assert.equal(r.headers.get('content-type'),'image/webp')
  assert.equal(Buffer.from(await r.arrayBuffer()).subarray(8,12).toString(),'WEBP')
 }
 assert.equal((await (await request('/api/ai/status')).json()).enabled,false)
 first.data.notes[0].text='在临时测试班级保存'
 await sync('save',first)
 await close()
 fs.writeFileSync(cfg,'DEEPSEEK_API_KEY=fake-local-value\nAI_ENABLED=true\n')
 app=start(port,dir,cfg);await once(app.server,'listening')
 assert.equal((await sync('read')).data.notes[0].text,'在临时测试班级保存')
 assert.equal((await (await request('/api/ai/status')).json()).enabled,true)
 for(const p of ['/ai.env','/initial.json','/class.sqlite','/server.cjs','/assets/../ai.env'])assert.equal((await request(p)).status,404)
 for(const p of ['/pc','/m','/api/ai/status'])assert.ok(!(await (await request(p)).text()).includes('fake-local-value'))
})
