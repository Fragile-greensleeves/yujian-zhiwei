const fs=require('node:fs'),{once}=require('node:events'),{promisify}=require('node:util')
const exec=promisify(require('node:child_process').execFile)
const {createServer}=require('../server/server')
const {results,respond}=require('./fixtures.cjs')
const token=require('node:crypto').randomBytes(32).toString('hex')
const server=createServer({token,env:{DEEPSEEK_API_KEY:'test',AI_REQUESTS_PER_USER_PER_MINUTE:50},request:async(url,{body})=>{
 const data=JSON.parse(body),text=data.messages[1].content
 if(/小禾|小城|王老师|七年级/.test(text))throw Error('privacy test')
 const example=JSON.parse(data.messages[0].content.split('勿照抄示例内容：')[1])
 const stage=Object.keys(results).find(k=>Object.keys(results[k]).sort().join()===Object.keys(example).sort().join())
 await new Promise(r=>setTimeout(r,25))
 return respond(results[stage])
}})
async function main(){
 server.listen(0,'127.0.0.1');await once(server,'listening')
 const js=fs.readFileSync(__dirname+'/ai-flow.js','utf8').replaceAll('TOKEN_HERE',token)
 await Promise.all([['desktop',1440,920],['mobile',390,844]].map(async([device,width,height])=>{
 const {stdout}=await exec(__dirname+'/render-ai',['http://127.0.0.1:'+server.address().port+'/'+device,__dirname+'/ai-'+device+'.png',String(width/2),js,String(width),String(height)])
 console.log(stdout);if(!stdout.includes('PASS '+device))process.exitCode=1
 }))
}
main().finally(()=>server.close())
