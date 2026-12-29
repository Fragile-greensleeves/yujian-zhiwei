'use strict'
const fs=require('node:fs'),path=require('node:path')
const {createServer}=require('node:http')
const {DatabaseSync}=require('node:sqlite')
const {gzipSync}=require('node:zlib')
const {demoClass}=require('./demo.js')

const {createAI}=require('./ai.js')
function serve(dir,port,origin,env=process.env,provider=globalThis.fetch){
 const db=new DatabaseSync(path.join(dir,'class.sqlite'))
 db.exec('PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS history(rev INTEGER PRIMARY KEY, body TEXT NOT NULL, time INTEGER NOT NULL)')
 const head=db.prepare('SELECT rev,body FROM history ORDER BY rev DESC LIMIT 1')
 const insert=db.prepare('INSERT INTO history VALUES(?,?,unixepoch())')
 const latest=head.get()
 let state=latest?{revision:latest.rev,data:JSON.parse(latest.body)}:JSON.parse(fs.readFileSync(path.join(dir,'initial.json'),'utf8'))
 if(!demoClass(state.data)||!Number.isSafeInteger(state.revision)||state.revision<1)throw Error('Invalid shared snapshot')
 if(!latest)insert.run(state.revision,JSON.stringify(state.data))
 // Only timestamps are needed to protect the shared account budget across restarts.
 db.exec('CREATE TABLE IF NOT EXISTS ai_usage(at INTEGER NOT NULL)')
 const prune=db.prepare('DELETE FROM ai_usage WHERE at<=?')
 const used=db.prepare('SELECT COUNT(*) AS n FROM ai_usage')
 const charge=db.prepare('INSERT INTO ai_usage VALUES (?)')
 const identities=[...new Set([state.data.teacher,state.data.className,...state.data.names])].sort((a,b)=>b.length-a.length)
 const ai=createAI(env,provider,{coaching:true,
  redact(value){
   for(const name of identities)value=value.replaceAll(name,'该生')
   return value
  },
  reserve(now,daily){
   prune.run(now-86400000)
   if(used.get().n>=daily)return false
   charge.run(now)
   return true
  }
 })
 const templates=Object.fromEntries(['m','pc'].map(p=>[p,fs.readFileSync(path.join(__dirname,p+'.html'),'utf8')]))
 let cache={}
 function html(p){
  if(!cache[p]){
   const raw=JSON.stringify(state)
   const seed=Buffer.byteLength(raw)>65536?'null':raw.replaceAll('<','\\u003c')
   const text=Buffer.from(templates[p].replace('__YJ_SEED__',()=>seed))
   cache[p]={text,gzip:gzipSync(text,{level:5})}
  }
  return cache[p]
 }
 const server=createServer({requestTimeout:15000,headersTimeout:10000},async(req,res)=>{
  res.setHeader('Cache-Control','no-store')
  res.setHeader('X-Content-Type-Options','nosniff')
  const reply=(code,obj)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(obj))}
  const fail=(code,error)=>reply(code,{error})
  try{
   const route=req.url.split('?')[0]
   const match=/^\/(m|pc)\/?$/.exec(route)
   if(match&&['GET','HEAD'].includes(req.method)){
    const doc=html(match[1]),gz=/\bgzip\b/.test(req.headers['accept-encoding']||'')
    if(gz)res.setHeader('Content-Encoding','gzip')
    res.setHeader('Vary','Accept-Encoding')
    res.setHeader('Content-Type','text/html; charset=utf-8')
    return res.end(gz?doc.gzip:doc.text)
   }
   const stage=/^\/api\/ai\/(organize|clues|insights|plans|review|status)$/.exec(route)?.[1]
   if(!stage&&route!=='/sync')return fail(404,'未找到页面')
   if(stage==='status'&&req.method==='GET')return await ai(stage,null,res,reply)
   if(stage&&(!origin||req.headers.origin!==origin||stage==='status'))return fail(403,'仅支持从本站发起 AI 请求')
   if(req.method!=='POST')return fail(405,'请求方式错误')
   if(req.headers.origin&&req.headers.origin!==origin)return fail(403,'来源错误')
   if(!/^application\/json\b/i.test(req.headers['content-type']||''))return fail(415,'格式错误')
   let total=0
   const buffers=[]
   for await(const b of req){total+=b.length;if(total>(stage?65536:3000000))return fail(413,'内容太长');buffers.push(b)}
   let msg
   try{msg=JSON.parse(Buffer.concat(buffers).toString())}catch{return fail(400,'数据错误')}
   if(stage)return await ai(stage,msg,res,reply)
   const {action,demo,payload}=msg||{}
   if(demo!==true||!['read','save'].includes(action))return fail(403,'访问受限')
   const {revision,data}=payload||{}
   if(action==='read')return reply(200,revision===state.revision?{revision}:state)
   if(revision!==state.revision)return fail(409,'已在另一端更新，请先核对')
   if(!demoClass(data))return fail(400,'请核对班级数据')
   const next=revision+1
   db.exec('BEGIN IMMEDIATE')
   try{
    insert.run(next,JSON.stringify(data))
    db.prepare('DELETE FROM history WHERE rev <= ?').run(next-32)
    db.exec('COMMIT')
   }catch(e){db.exec('ROLLBACK');throw e}
   state={revision:next,data};cache={}
   reply(200,{revision:next})
  }catch(e){console.error(e.code||e.name);if(!res.headersSent)fail(503,'保存暂不可用，请稍后重试')}
 })
 server.on('close',()=>db.close())
 return server.listen(port,'127.0.0.1')
}
if(require.main===module){
 const server=serve(process.env.DATA_DIR||'/var/lib/yujian',Number(process.env.PORT||8790),process.env.PUBLIC_ORIGIN)
 process.on('SIGTERM',()=>server.close())
}
module.exports={serve}
