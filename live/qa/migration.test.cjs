const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict')
const {test}=require('node:test')
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8')
test('precise migration with a synthetic record and disposable storage',()=>{
 const testSource=read('cleanup-test.js')
 const subject=testSource.match(/const text='([^']+)'/)[1]
 const key=Array.from(subject.normalize('NFKC').replace(/[\s\p{P}]/gu,''),c=>c.codePointAt(0))
 const checksum=key.reduce((h,c)=>Math.imul(h^c,16777619)>>>0,2166136261)
 const replace=src=>src.replace('===1414325246','==='+checksum)
 const script=replace(read('../cleanup.js'))
 const checks=JSON.parse(vm.runInNewContext(script+';'+testSource))
 assert.deepEqual(checks.failures,[])
 assert.equal(checks.passed,12)
 for(const name of ['手机端','电脑端']){
   const old={notes:[{id:'n1',date:25,at:'16:50',text:subject,s:8,type:'教师观察'},{id:'n2',date:25,at:'16:50',text:'记录保留',s:8,type:'教师观察'}],tasks:[{ref:'n1'}]}
   const storage={'yj-proto-2.2':JSON.stringify(old)}
   const ctx={localStorage:{getItem(k){return storage[k]??null},setItem(k,v){storage[k]=String(v)}}}
   const doc=read('../release/育见知微-'+name+'.html')
   vm.runInNewContext(replace(doc.slice(doc.indexOf('function cleanLegacy('),doc.indexOf('const classSync ='))),ctx)
   const legacy=JSON.parse(storage['yj-proto-2.2']),current=JSON.parse(storage['yj.class.local.v1'])
   assert.equal(legacy.notes.length,1)
   assert.equal(legacy.tasks[0].ref,undefined)
   assert(current.notes.some(r=>r.id==='n2'))
   assert(!JSON.stringify(storage).includes(subject))
 }
})
