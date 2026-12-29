'use strict'
const fs=require('node:fs'),path=require('node:path')
const {parseEnv}=require('node:util')
const {spawn}=require('node:child_process')
const root=path.resolve(__dirname,'..')
const dist=path.join(root,'cloud/dist/ecs')
const {serve}=require('../cloud/dist/ecs/server.cjs')
const {init}=require('./seed.cjs')

function start(port=8790,dir=path.join(root,'.local','ecs'),file=path.join(root,'ai.env')){
 if(!Number.isInteger(port)||port<1||port>65535)throw Error('端口必须为 1 到 65535 之间的整数。')
 const host='127.0.0.1:'+port,origin='http://'+host
 const env=fs.existsSync(file)?parseEnv(fs.readFileSync(file,'utf8')):{}
 const server=serve(init(dir),port,origin,env)
 // Match production's Nginx asset route without exposing arbitrary local files.
 const [handle]=server.listeners('request')
 server.removeListener('request',handle)
 server.on('request',(req,res)=>{
  const stop=code=>{res.writeHead(code);res.end()}
  if(req.headers.host!==host)return stop(403)
  const route=req.url.split('?')[0]
  if(route==='/'){res.writeHead(302,{location:'/pc'});return res.end()}
  if(!/^\/assets\/[a-f0-9]{20}\.webp$/.test(route))return handle(req,res)
  if(req.method!=='GET'&&req.method!=='HEAD')return stop(405)
  fs.readFile(path.join(dist,route),(err,b)=>{
   if(err)return stop(404)
   res.writeHead(200,{'Content-Type':'image/webp','Content-Length':b.length,'Cache-Control':'public,max-age=31536000,immutable','X-Content-Type-Options':'nosniff'})
   res.end(req.method==='HEAD'?undefined:b)
  })
 })
 return {server,origin,configured:!!env.DEEPSEEK_API_KEY?.trim()&&!/^(0|false|off)$/i.test(env.AI_ENABLED)}
}
module.exports={start}
if(require.main===module){
 const {server,origin,configured}=start(Number(process.env.PORT||8790))
 server.on('error',e=>{
  console.error(e.code==='EADDRINUSE'?'端口被占用，请关闭此前的启动窗口或换用 PORT=8791 npm start。':'服务启动失败 '+e.code)
  process.exitCode=1
 })
 server.on('listening',()=>{
  console.log('育见 · 知微  |  本机独立班级\n手机端 '+origin+'/m\n电脑端 '+origin+'/pc')
  console.log(configured?'已加载本地 DeepSeek 配置。提交分析会使用该密钥的额度。':'未启用 DeepSeek。可使用记录和同步。请按 README.md 配置 ai.env 后重启。')
  console.log('保持此窗口开启，按 Control + C 停止。')
  if(process.argv.includes('--open')&&process.platform==='darwin'){
   spawn('/usr/bin/open',[origin+'/pc',origin+'/m'],{stdio:'ignore'}).on('error',()=>console.log('请手动打开上面的地址。'))
  }
 })
 for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>server.close())
}
