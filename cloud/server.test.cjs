const {test}=require('node:test')
const assert=require('node:assert/strict')
const {mkdtempSync,rmSync}=require('node:fs')
const {tmpdir}=require('node:os')
const {join}=require('node:path')
const {start}=require('./local.cjs')
const {exampleClass}=require('./functions/yj-web/demo')
test('both pages, offline sync, persistent restart, no private or paid routes',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'yj-test-'))
  let s
  try{
    s=await start(0,dir)
    for(const p of ['m','pc']){
      const page=await fetch(s.origin+'/'+p+'/')
      assert.equal(page.status,200)
      const body=await page.text()
      assert.equal(body.includes('class="handset"'),p==='m')
      assert.ok(body.includes("const endpoint='/v1/functions/yj-web?webfn=true'"))
      assert.doesNotMatch(body,/tcloudbasegateway|公开演示|示例班级|cloudCode/)
    }
    assert.equal((await fetch(s.origin+'/.env')).status,404)
    const rpc=(action,payload={},demo=true,origin=s.origin)=>fetch(s.origin+'/v1/functions/yj-web?webfn=true',{method:'POST',headers:{'Content-Type':'application/json',origin},body:JSON.stringify({action,payload,demo})})
    assert.equal((await rpc('read',{},true,'https://invalid.example')).status,403)
    assert.equal((await rpc('read',{},false)).status,401)
    assert.equal((await rpc('ai/status')).status,403)
    const data=exampleClass()
    assert.deepEqual(await (await rpc('read')).json(),{revision:0,data:null})
    assert.equal((await rpc('save',{revision:0,data})).status,200)
    assert.equal((await rpc('save',{revision:0,data})).status,409)
    await s.close();s=null
    s=await start(0,dir)
    assert.deepEqual(await (await rpc('read')).json(),{revision:1,data})
  }finally{if(s)await s.close();rmSync(dir,{recursive:true,force:true})}
})
