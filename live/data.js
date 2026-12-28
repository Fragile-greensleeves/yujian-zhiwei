
const pad=n=>String(n).padStart(2,'0'), code=s=>String(s+1).padStart(3,'0')
const stamp=(d=new Date())=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())
const clockTime=(d=new Date())=>pad(d.getHours())+':'+pad(d.getMinutes())
const atNoon=iso=>new Date(iso+'T12:00:00')
function shiftDay(n,iso=stamp()){const d=atNoon(iso);d.setDate(d.getDate()+n);return stamp(d)}
function dayAge(iso){return Math.round((atNoon(stamp())-atNoon(iso))/86400000)}
function absoluteDate(iso=stamp()){
 const d=atNoon(iso)
 return (iso.slice(0,4)===stamp().slice(0,4)?'':d.getFullYear()+' 年 ')+(d.getMonth()+1)+' 月 '+d.getDate()+' 日'
}
function date(iso){return ({0:'今天',1:'昨天','-1':'明天'})[dayAge(iso)]||absoluteDate(iso)}
const dateLine=()=>absoluteDate()+'　星期'+'日一二三四五六'[new Date().getDay()]
function uid(){return Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9)}
function emptyClass(className,teacher,names){
 return {version:1,className,teacher,names,example:false,span:14,verify:{},plans:{},notes:[],tasks:[]}
}
function validClass(d){
 const obj=a=>!!a&&typeof a==='object'&&!Array.isArray(a)
 const str=(s,n=100)=>typeof s==='string'&&s.length<=n&&s.trim().length>0
 const dateOK=s=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&stamp(atNoon(s))===s
 const timeOK=s=>/^([01]\d|2[0-3]):[0-5]\d$/.test(s)
 const idOK=s=>typeof s==='string'&&/^[a-zA-Z0-9_-]{1,70}$/.test(s)
 const validSeat=s=>Number.isInteger(s)&&s>=0&&s<d.names.length
 const checkRows=(arr,more)=>Array.isArray(arr)&&arr.every(r=>obj(r)&&validSeat(r.s)&&idOK(r.id)&&dateOK(r.date)&&more(r))&&new Set(arr.map(r=>r.id)).size===arr.length
 if(!obj(d)||d.version!==1||!str(d.className,32)||!str(d.teacher,20)||typeof d.example!=='boolean'||![7,14,21,30].includes(d.span)||!Array.isArray(d.names)||!d.names.length||d.names.length>250||!d.names.every(n=>str(n,24)))return false
 if(!checkRows(d.notes,r=>str(r.text,4000)&&str(r.type,60)&&timeOK(r.at))||
    !checkRows(d.tasks,t=>str(t.title,120)&&timeOK(t.time)&&typeof t.done==='boolean'&&(!t.result||str(t.result,4000))&&(!t.ref||idOK(t.ref))&&(!t.aiReview||str(t.aiReview,4000))&&(!t.resultId||idOK(t.resultId))))return false
 for(const bucket of [d.verify,d.plans]){
   if(!obj(bucket)||!Object.entries(bucket).every(([key,v])=>String(+key)===key&&validSeat(+key)&&obj(v)&&Object.entries(v).every(([k,x])=>(k==='refs'||k==='past') ? Array.isArray(x)&&x.every(idOK) : typeof x==='boolean'||typeof x==='string'&&x.length<=4000)))return false
 }
 return true
}
const dataKey='yj.class.local.v1'
let storageError='',snapshot=null,lastSeen=stamp(),D,names
function loadLocal(){
 try{
  const earlier=upgradeOldClass()
  const raw=localStorage.getItem(dataKey)
  if(raw){
   const d=JSON.parse(raw)
   if(!validClass(d))throw Error()
   snapshot=raw;return d
  }
  const d=withEarlierNotes(exampleClass(),earlier)
  localStorage.setItem(dataKey,JSON.stringify(d))
  snapshot=JSON.stringify(d);return d
 }catch{storageError='本地数据暂时无法读取。为保护原有数据，已暂停保存。';return exampleClass()}
}
D=loadLocal();names=D.names
const namesList=s=>esc(names[s])+(names.indexOf(names[s])!==names.lastIndexOf(names[s])?' · '+code(s):'')
const avatar=s=>D.example&&pictures[s]?'<img class="av" data-student="'+s+'" alt="" draggable="false" width="48" height="48" src="'+pictures[s]+'">':'<span class="av monogram" data-student="'+s+'">'+esc(Array.from(names[s]||'生')[0])+'</span>'
const byTime=(a,b)=>(b.date+b.at).localeCompare(a.date+a.at)
const list=s=>D.notes.filter(r=>r.s===s).sort(byTime)
const pending=()=>D.tasks.filter(t=>!t.done).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))
const recent=s=>list(s).find(r=>r.type!=='家长转述')
const old=s=>recent(s)?dayAge(recent(s).date):Infinity
function missing(){
 const last=new Map()
 for(const r of D.notes)if(r.type!=='家长转述'&&r.date>(last.get(r.s)||''))last.set(r.s,r.date)
 return names.map((_,i)=>i).filter(i=>!last.has(i)||dayAge(last.get(i))>=D.span).sort((a,b)=>(last.get(a)||'').localeCompare(last.get(b)||''))
}
function showError(msg){const el=$('#err');if(dlg.open&&el)el.textContent=msg;else if($('#noteError'))$('#noteError').textContent=msg;else toast(msg)}
function writeLocal(data){
 try{
   if(storageError)throw Error(storageError)
   if(!validClass(data))throw Error('请核对本次修改，数据没有保存。')
   if(localStorage.getItem(dataKey)!==snapshot)throw Error('其他页面已更新班级，请保留当前输入，刷新后再试。')
   const next=JSON.stringify(data)
   localStorage.setItem(dataKey,next);snapshot=next;return true
 }catch(e){showError(e.name==='Error'?e.message:'未能写入本机，请检查浏览器存储空间。');return false}
}
function persist(){
 if(!writeLocal(D))return false
 classSync.push()
 return true
}
function commit(fn){
 const prev=JSON.stringify(D)
 fn()
 if(persist())return true
 D=JSON.parse(prev);names=D.names;return false
}
function adoptClass(d){
 if(!validClass(d)||!writeLocal(d))return false
 D=d;names=d.names;who=0;filter='';historySeats=[];go('today');return true
}
function detach(id){
 for(const t of D.tasks){
  if(t.ref===id)delete t.ref
  if(t.resultId===id){delete t.aiReview;delete t.resultId;delete t.result}
 }
 for(const [s,v] of Object.entries(D.verify)){
   if(v.refs?.includes(id)){delete D.verify[s];delete D.plans[s]}
 }
}
function removeRecord(id){
 const r=D.notes.find(r=>r.id===id);if(!r)return
 modal('删除这条记录？','<p class="evtext">'+esc(r.text)+'</p><small>将从最近记录和'+esc(names[r.s])+'的档案中删除。引用它的核对结果与方案会一并清除，已排定的约定保留。</small>','确认删除',()=>{
  if(!commit(()=>{D.notes=D.notes.filter(r=>r.id!==id);detach(id)}))return
  closeBox();focusId='';draw();toast('记录已删除')
 })
 $('#dlg [data-act="ok"]').classList.add('danger')
}

