const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const assert=require('node:assert/strict'),{once}=require('node:events'),crypto=require('node:crypto')
const {test}=require('node:test')
const {PGlite}=require('@electric-sql/pglite')
const {derive,encrypt}=require('./functions/yj-web/secure')
const {service}=require('./functions/yj-web')
const secret=crypto.randomBytes(18).toString('base64url')
function client(origin,slug){
 const els={'#cloudStatus':{classList:{toggle(){}}}}
 const c={window:{addEventListener(){}},document:{getElementById:id=>els['#'+id],addEventListener(){},hidden:false},location:new URL(origin),root:{},leafArt:'',fetch,Blob,AbortController,setTimeout:(fn,ms)=>setTimeout(fn,ms).unref(),clearTimeout,
  $:s=>els[s]||null,showError:e=>{throw Error(e)},mountPet(){},draw(){},toast(){},dlg:{open:false},edit:null}
 vm.createContext(c)
 const doc=fs.readFileSync(path.join(__dirname,'static',slug,'index.html'),'utf8')
 const code=doc.split('<script>')[1].split('</script>')[0]
 const slice=(a,b)=>code.slice(code.indexOf(a),code.indexOf(b,code.indexOf(a)))
 vm.runInContext(slice('function exampleClass()', 'function withEarlierNotes(')+slice('const pad=', 'const assistantAI=').replace('/v1/functions/yj-web?webfn=true',origin)+
 '\n;let page,who,tab,historySeats,filter; this.api=classSync; this.data=()=>D; this.change=text=>commit(()=>D.notes[0].text=text); this.active=x=>edit=x;classSync.start()',c)
 return {login:async()=>{for(let i=0;i<80&&!els['#cloudStatus'].textContent;i++)await new Promise(r=>setTimeout(r,20));assert.ok(c.api.isActive())},
  c,info:els['#cloudStatus'],wait:async()=>{for(let i=0;i<80&&els['#cloudStatus'].textContent.includes('同步中…');i++)await new Promise(r=>setTimeout(r,20))}}
}
test('isolated PostgreSQL, two clients, atomic saves and conflict handling',async t=>{
 const db=new PGlite()
 t.after(()=>db.close())
 await db.exec('create role anon; create role authenticated;')
 const hash=crypto.createHash('sha256').update(derive(secret,'proof').toString('hex')).digest('hex')
 await db.exec(fs.readFileSync(path.join(__dirname,'schema.sql'),'utf8').replace('__HASH__',hash))
 await db.exec('set role anon')
 await assert.rejects(db.query('select * from public.yj_space_v1'))
 const sql='select public.yj_sync_v1($1,$2,$3) as result'
 await assert.rejects(db.query(sql,['invalid',0,null]))
 const transport=async(url,opts)=>{
  const {p_proof,p_seen,p_body}=JSON.parse(opts.body)
  assert.equal(url,'https://example.invalid/yj_demo_sync_v1');const r=await db.query(sql,[p_proof,p_seen,p_body])
  return Response.json(r.rows[0].result)
 }
 const config={rpc:'https://example.invalid/yj_sync_v1',demoKey:secret,origin:'https://example.invalid',check:derive(secret,'login').toString('hex'),sealed:encrypt(secret,'ai',{DEEPSEEK_API_KEY:'dummy'})}
 const server=service(config,transport,async()=>{throw Error('test never calls external provider')})
 server.listen(0,'127.0.0.1');await once(server,'listening')
 t.after(()=>server.close())
 const origin='http://127.0.0.1:'+server.address().port
 const deny=await fetch(origin,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({token:'wrong',action:'read'})})
 assert.equal(deny.status,401)
 const a=client(origin,'pc'),b=client(origin,'m')
 await a.login();await b.login()
 await assert.rejects(a.c.api.send('ai/status'), e=>e.code===403)
 await assert.rejects(a.c.api.send('save',{revision:1,data:{...a.c.data(),teacher:'改名'}}), e=>e.code===400)
 a.c.change('虚构甲');await a.wait();await b.c.api.refresh();assert.equal(b.c.data().notes[0].text,'虚构甲')
 b.c.change('虚构乙');await b.wait();a.c.active({});await a.c.api.refresh();assert.equal(a.c.data().notes[0].text,'虚构甲')
 a.c.active(null);await a.c.api.refresh();assert.equal(a.c.data().notes[0].text,'虚构乙')
 a.c.change('未被覆盖');await a.wait();b.c.change('冲突草稿');await b.wait()
 assert.match(b.info.textContent,/冲突/)
 assert.equal(b.c.data().notes[0].text,'冲突草稿')
 assert.equal((await a.c.api.send('read')).data.notes[0].text,'未被覆盖')
 await db.exec('reset role')
 const stored=(await db.query('select * from public.yj_space_v1')).rows[0]
 assert.ok(!stored.content.includes('未被覆盖'))
 assert.equal(stored.revision,4)
})
