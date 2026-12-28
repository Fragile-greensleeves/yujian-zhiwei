'use strict'
const {createCipheriv,createDecipheriv,randomBytes,createHmac}=require('node:crypto')
const derive=(token,label)=>createHmac('sha256',token).update('yj-1/'+label).digest()
function encrypt(token,label,input) {
 const iv=randomBytes(12)
 const cipher=createCipheriv('aes-256-gcm',derive(token,label),iv)
 const out=Buffer.concat([cipher.update(JSON.stringify(input),'utf8'),cipher.final()])
 return Buffer.concat([iv,cipher.getAuthTag(),out]).toString('base64')
}
function decrypt(token,label,stored) {
 const raw=Buffer.from(stored,'base64')
 const d=createDecipheriv('aes-256-gcm',derive(token,label),raw.subarray(0,12))
 d.setAuthTag(raw.subarray(12,28))
 return JSON.parse(Buffer.concat([d.update(raw.subarray(28)),d.final()]).toString('utf8'))
}
module.exports={derive,encrypt,decrypt}
