// One legacy observation. Match the class index, date, time and normalized sentence.
// Compare a compact non-security checksum, without shipping the deleted text.
function cleanLegacy(raw){
  let data
  try{data=JSON.parse(raw)}catch{return raw}
  if(!Array.isArray(data?.notes))return raw
  const ids=new Set()
  const keep=data.notes.filter(r=>{
    if(r?.s!==8 || r.date!==25 || r.at!=='16:50' || typeof r.text!=='string')return true
    const key=Array.from(r.text.normalize('NFKC').replace(/[\s\p{P}]/gu,''),c=>c.codePointAt(0))
    const match=key.length===14 && key.reduce((h,c)=>Math.imul(h^c,16777619)>>>0,2166136261)===1414325246
    if(match && r.id!=null)ids.add(r.id)
    return !match
  })
  if(data.notes.length===keep.length)return raw
  data.notes=keep
  if(Array.isArray(data.tasks))for(const task of data.tasks)if(ids.has(task?.ref))delete task.ref
  return JSON.stringify(data)
}
function upgradeOldClass(){
  const key='yj-proto-2.2',raw=localStorage.getItem(key),next=cleanLegacy(raw)
  if(raw!==next)localStorage.setItem(key,next)
  return next
}
