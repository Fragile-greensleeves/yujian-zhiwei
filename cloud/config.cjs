'use strict'
const crypto = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')
const {derive} = require('./functions/yj-web/secure')
function schema(key, shared) {
  const secret = derive(key, 'proof').toString('hex')
  const hash = crypto.createHash('sha256').update(secret).digest('hex')
  let sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8').replace('__HASH__', hash)
  if (shared) sql = sql.replaceAll('yj_space_v1','yj_demo_v1').replaceAll('yj_sync_v1','yj_demo_sync_v1')
  return sql
}
function readOrCreate(file) {
  if (!fs.existsSync(file)) {
    fs.writeFileSync(file, crypto.randomBytes(32).toString('base64url')+'\n', {mode:0o600, flag:'wx'})
  }
  const key=fs.readFileSync(file,'utf8').trim()
  if(key.length<24) throw Error('Invalid key file')
  return key
}
module.exports = {schema,readOrCreate}
