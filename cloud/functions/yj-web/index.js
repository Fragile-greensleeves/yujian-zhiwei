'use strict'
const {createServer}=require('node:http')
const {timingSafeEqual}=require('node:crypto')
const {derive,encrypt,decrypt}=require('./secure')
const {createAI}=require('./ai')
const {demoClass}=require('./demo')
function service(config,request=fetch,provider=fetch){
 let ai
 return createServer({requestTimeout:28000,headersTimeout:12000},async(req,res)=>{
  const send=(status,payload)=>{
   if(res.destroyed||res.writableEnded)return
   res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'})
   res.end(JSON.stringify(payload))
  }
  const fail=(code,error)=>send(code,{error})
  if(req.headers.origin&&req.headers.origin!==config.origin)return fail(403,'访问来源不符。')
  if(req.method==='OPTIONS'){res.writeHead(204);return res.end()}
  if(req.method!=='POST')return fail(405,'请使用 POST。')
  if(!/^application\/json\b/i.test(req.headers['content-type']||''))return fail(415,'数据格式错误。')
  try{
   const chunks=[];let len=0
   for await(const c of req){len+=c.length;if(len>3000000)return fail(413,'内容过长，请先备份。');chunks.push(c)}
   let body
   try{body=JSON.parse(Buffer.concat(chunks).toString())}catch{return fail(400,'数据格式错误。')}
   const {action,payload={}}=body||{}
   const demo=body?.demo===true
   const token=demo?config.demoKey:body?.token
   if(!token||typeof token!=='string'||token.length>128||(!demo&&!timingSafeEqual(derive(token,'login'),Buffer.from(config.check,'hex'))))return fail(401,'无法访问这个班级。')
   if(demo&&action!=='read'&&action!=='save')return fail(403,'当前班级未启用此服务。')
   if(typeof action==='string'&&/^ai\/(status|organize|clues|insights|plans|review)$/.test(action)){
    if(len>65536)return fail(413,'材料太长，请精简。')
    if(!ai)ai=createAI(decrypt(token,'ai',config.sealed),provider)
    return await ai(action.slice(3),payload,res,send)
   }
   if(!['save','read'].includes(action))return fail(400,'操作无效。')
   const {revision=-1,data}=payload
   const save=action==='save'
   if(!Number.isSafeInteger(revision)||revision<(save?0:-1))return fail(400,'请重新读取云端版本。')
   if(save&&(!data||data.version!==1||!Array.isArray(data.names)||!Array.isArray(data.notes)||!Array.isArray(data.tasks)||!data.verify||!data.plans))return fail(400,'无法识别班级。')
   if(demo&&save&&!demoClass(data))return fail(400,'班级名单或记录格式有误，请核对后重试。')
   const proof=derive(token,'proof').toString('hex')
   const result=await request(demo?config.rpc.replace('/yj_sync_v1','/yj_demo_sync_v1'):config.rpc,{method:'POST',redirect:'error',headers:{'Content-Type':'application/json',Authorization:'Bearer '+config.publicKey},signal:AbortSignal.timeout(12000),
    body:JSON.stringify({p_proof:proof,p_seen:revision,p_body:save?encrypt(token,'class/'+(revision+1),data):null})})
   if(!result.ok)return fail(503,'班级存储服务暂不可用。')
   const row=await result.json()
   if(row?.conflict)return fail(409,'版本冲突，请核对。')
   if(!Number.isSafeInteger(row?.revision)||row.revision<0)throw Error()
   const out={revision:row.revision}
   if(!save&&row.revision!==revision)out.data=row.revision?decrypt(token,'class/'+row.revision,row.content):null
   return send(200,out)
  }catch{return fail(503,'云端请求未完成，请稍后核对。')}
 })
}
module.exports={service}
if(require.main===module)service(require('./sealed.json')).listen(9000,'0.0.0.0')
