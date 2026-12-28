'use strict'
const fs=require('node:fs')
const path=require('node:path')
const crypto=require('node:crypto')
const {spawn}=require('node:child_process')
const {createServer}=require('./server')
const file=path.join(__dirname,'.env')
try{
  if(process.argv[2]==='--configure'){
    const key=fs.readFileSync(0,'utf8').trim()
    if(!/^[\w.-]{16,512}$/.test(key))throw Error('请输入有效的 DeepSeek API Key，原配置未改动。')
    const old=fs.existsSync(file)?fs.readFileSync(file,'utf8'):fs.readFileSync(file+'.example','utf8')
    const token=old.match(/^YJ_TOKEN=(.+)$/m)?.[1]?.trim()||crypto.randomBytes(32).toString('hex')
    const values={YJ_TOKEN:token,DEEPSEEK_API_KEY:key,AI_ENABLED:'true'}
    let text=old
    for(const [k,v] of Object.entries(values)){
      const pattern=new RegExp('^'+k+'=.*$','m')
      text=pattern.test(text)?text.replace(pattern,k+'='+v):text+'\n'+k+'='+v+'\n'
    }
    const tmp=file+'.'+crypto.randomUUID()+'.tmp'
    fs.writeFileSync(tmp,text,{mode:0o600,flag:'wx'})
    fs.renameSync(tmp,file)
  }else{
    process.loadEnvFile(file)
    const {YJ_TOKEN:token,YJ_PORT:port='8787',YJ_DATA_DIR:dataDir,YJ_ORIGIN:origin}=process.env
    if(origin)throw Error('自定义 HTTPS 站点请直接运行 node server/server.js。')
    if(!Number.isInteger(+port)||+port<1||+port>65535)throw Error('端口配置无效。')
    const server=createServer({token,dataDir:dataDir||undefined})
    server.once('error',()=>{console.error('启动失败，请检查端口是否已被占用。');process.exitCode=1})
    server.listen(+port,'127.0.0.1',()=>{
      const url='http://127.0.0.1:'+port+'/desktop'
      console.log('育见知微已启动 '+url+'\n进入「设置 → DeepSeek AI」，粘贴下一行服务口令。请勿分享，此口令也可访问同步数据。')
      console.log(token)
      console.log('保持此窗口开启。按 Control + C 停止服务。')
      if(process.platform==='darwin'&&process.stdout.isTTY)spawn('/usr/bin/open',[url],{stdio:'ignore'}).on('error',()=>{})
    })
  }
}catch(e){
  console.error(e.code?'配置读写失败，请检查 server 目录权限。':e.message)
  process.exitCode=1
}
