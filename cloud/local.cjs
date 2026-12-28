'use strict'
// Serve only the two published views and one same-origin endpoint on loopback.
const fs = require('node:fs')
const path = require('node:path')
const {once} = require('node:events')
const {PGlite} = require('@electric-sql/pglite')
const {service} = require('./functions/yj-web')
const {schema,readOrCreate} = require('./config.cjs')

async function start(port=8790, storage=path.join(__dirname,'.local')) {
  fs.mkdirSync(storage,{recursive:true,mode:0o700})
  const dbPath=path.join(storage,'pg'), keyFile=path.join(storage,'shared.key')
  if(fs.existsSync(dbPath)&&!fs.existsSync(keyFile)) throw Error('Restore .local/shared.key from the matching backup')
  const key=readOrCreate(keyFile)
  const db=new PGlite(dbPath)
  try {
    const exists=await db.query("select to_regclass('public.yj_demo_v1') is not null as ready")
    if(!exists.rows[0].ready) {
      await db.exec(schema(key,true).replace('BEGIN;',`BEGIN;
        DO $init$ BEGIN
          IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='anon') THEN CREATE ROLE anon; END IF;
          IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN CREATE ROLE authenticated; END IF;
        END $init$;`))
    }
    const config={rpc:'/yj_sync_v1',demoKey:key,check:'00'.repeat(32),origin:''}
    const server=service(config,async (url,opts)=>{
      if(url!=='/yj_demo_sync_v1') throw Error('Unsupported request')
      const {p_proof,p_seen,p_body}=JSON.parse(opts.body)
      const result=await db.query('select public.yj_demo_sync_v1($1,$2,$3) as result',[p_proof,p_seen,p_body])
      return Response.json(result.rows[0].result)
    })
    const handle=server.listeners('request')[0]
    server.removeListener('request',handle)
    server.on('request',(req,res)=>{
      const end=code=>{res.writeHead(code);res.end()}
      if(req.headers.host!==new URL(config.origin).host) return end(403)
      const route=req.url.split('?')[0]
      if(route==='/v1/functions/yj-web') return handle(req,res)
      if(req.method!=='GET'&&req.method!=='HEAD') return end(405)
      if(route==='/'){res.writeHead(302,{location:'/pc/'});return res.end()}
      const match=/^\/(m|pc)\/?$/.exec(route)
      if(!match) return end(404)
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'})
      res.end(fs.readFileSync(path.join(__dirname,'static',match[1],'index.html')))
    })
    server.listen(port,'127.0.0.1')
    await once(server,'listening')
    config.origin='http://127.0.0.1:'+server.address().port
    return {origin:config.origin,close:async()=>{
      await new Promise(resolve=>server.close(resolve))
      await db.close()
    }}
  } catch(error){await db.close();throw error}
}
module.exports={start}
if(require.main===module) start(Number(process.env.PORT||8790)).then(app=>{
  console.log('手机端 '+app.origin+'/m/\n电脑端 '+app.origin+'/pc/\n按 Ctrl+C 停止')
  if(process.platform==='darwin' && process.env.OPEN_YJ==='1') {
    require('node:child_process').spawn('/usr/bin/open',[app.origin+'/pc/',app.origin+'/m/'],{stdio:'ignore'}).on('error',()=>console.warn('请使用上面的地址打开两个页面。'))
  }
  for(const signal of ['SIGINT','SIGTERM']) process.once(signal,()=>app.close().then(()=>process.exit(0)))
}).catch(err=>{console.error(err.message);process.exitCode=1})

