
const {test}=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm'), fs=require('node:fs'), path=require('node:path'), os=require('node:os')
const {createServer}=require('../server/server.js')
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8')
function client(origin,token){
  const state={dlg:{open:false,addEventListener(){}},ok:null,messages:[],label:''}
  const context={
    document:{},window:{addEventListener(){}},location:new URL(origin),AbortController,fetch,setTimeout,clearTimeout,
    $(q){return q==='#dlg'?state.dlg:q==='#dlg [data-act="ok"]'?state.ok:q==='#syncToken'?{value:token}:q==='#err'?state.err:q==='#syncStop'?{}:null},
    esc:t=>t,field:()=>'',label:()=>'',btn:()=>'',toast:(...t)=>state.messages.push(t.join(' ')),
    modal(title,body,go,job){if(state.ok)state.ok.isConnected=false;state.ok={isConnected:true,disabled:false};state.label=go;state.job=job;state.dlg.open=true;state.err={textContent:''}},
    closeBox(){state.ok.isConnected=false;state.dlg.open=false},
    localStorage:{getItem(k){return this[k]??null},setItem(k,v){this[k]=String(v)}}
  }
  vm.createContext(context)
  vm.runInContext(['cleanup.js','class.js','data.js','sync.js'].map(read).join('\n;\n')+
    '\n;function go(){closeBox()} let who,filter,historySeats;this.api=classSync; this.get=()=>D;this.change=(v)=>D.teacher=v',context)
  return {data:context.get, change:context.change,api:context.api,state,connect:async()=>{
    context.api.open();await state.job();assert.equal(state.err.textContent,'');await state.job();assert.equal(state.err.textContent,'');assert.equal(context.api.isActive(),true)
  }}
}
test('two independent clients use the actual versioned data service',async()=>{
 const token=require('node:crypto').randomBytes(32).toString('hex')
 const dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'yj-class-'))
 const server=createServer({token,dataDir})
 await new Promise((ok,fail)=>server.once('error',fail).listen(0,'127.0.0.1',ok))
 try{
   const origin='http://127.0.0.1:'+server.address().port
   for(const [route,client] of [['mobile','手机端'],['desktop','电脑端']]){
     const r=await fetch(origin+'/'+route)
     assert.equal(r.status,200)
     assert.equal(await r.text(),read('release/育见知微-'+client+'.html'))
   }
   const a=client(origin,token),b=client(origin,token)
   a.change('甲老师');await a.connect();await b.connect();assert.equal(b.data().teacher,'甲老师')
   b.change('乙老师');await b.api.push()
   a.change('丙老师');await a.api.push()
   assert.match(a.state.messages.join(','),/另一端已有更新/)
   assert.equal(a.data().teacher,'丙老师')
   await a.connect();assert.equal(a.data().teacher,'乙老师')
   b.api.disconnect();a.api.disconnect()
 }finally{
   await new Promise(ok=>server.close(ok))
   fs.rmSync(dataDir,{recursive:true,force:true})
 }
})

