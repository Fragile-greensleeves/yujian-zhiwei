'use strict'
const fs = require('node:fs')
const {parseEnv} = require('node:util')
const {derive, encrypt} = require('./functions/yj-web/secure')
const {schema, readOrCreate} = require('./config.cjs')
process.chdir(__dirname)
process.umask(0o077)
if(!fs.existsSync('.env'))throw Error('Copy cloud/.env.example to cloud/.env and configure CloudBase first')
const env=parseEnv(fs.readFileSync('.env','utf8'))
const {YJ_ORIGIN:origin,YJ_GATEWAY:gateway,YJ_PUBLISHABLE_KEY:publicKey,YJ_ENV_ID:envId}=env
function https(s){
  if(!s||!s.startsWith('https://')||new URL(s).origin!==s)throw Error('Use an HTTPS origin without trailing slash')
}
https(origin);https(gateway)
if(!/^[a-z0-9-]+$/i.test(envId||'')||!gateway.startsWith('https://'+envId+'.')||!gateway.endsWith('.tcloudbasegateway.com'))throw Error('Check env ID and gateway domain')
if(!publicKey||!/^[\w.-]+$/.test(publicKey)||publicKey.startsWith('sk-'))throw Error('Provide the frontend Publishable Key only')
let claims
try{claims=JSON.parse(Buffer.from(publicKey.split('.')[1],'base64url').toString())}catch{}
if(!claims||claims.role!=='anon'||claims.is_system_admin===true)throw Error('Use a CloudBase publishable key only')
const ai=Object.fromEntries(Object.entries(env).filter(([k])=>/^AI_|^DEEPSEEK_/.test(k)))
if(ai.AI_ENABLED==='true'&&!ai.DEEPSEEK_API_KEY)throw Error('Missing DeepSeek configuration')
const folder='generated'
fs.mkdirSync(folder,{recursive:true,mode:0o700})
const write=(file,v)=>fs.writeFileSync(file,typeof v==='string'?v:JSON.stringify(v,null,2)+'\n',{mode:0o600})
if(fs.existsSync('functions/yj-web/sealed.json')&&(!fs.existsSync('generated/private.key')||!fs.existsSync('generated/shared.key')))throw Error('Restore the matching generated keys before rebuilding')
const key=readOrCreate('generated/private.key')
const demoKey=readOrCreate('generated/shared.key')
write('generated/web.json',{publicKey,gateway})
write('generated/private.sql',schema(key,false))
write('generated/shared.sql',schema(demoKey,true))
write('functions/yj-web/sealed.json',{origin,rpc:gateway+'/v1/rdb/rest/rpc/yj_sync_v1',check:derive(key,'login').toString('hex'),sealed:encrypt(key,'ai',ai),demoKey,publicKey})
write('cloudbaserc.json',{...require('./cloudbaserc.example.json'),envId})
console.log('Prepared local deployment files. No cloud API called.')

