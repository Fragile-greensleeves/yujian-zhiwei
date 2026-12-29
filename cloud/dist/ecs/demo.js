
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
function exampleClass(){
const names='小雨 小林 小周 小陈 小吴 小桐 小禾 小野 小城 小溪 小满 小竹 小星 小凡 小舟 安安 小乐 小然 小岚 小言 小雅 小树 小桃 小北 小青 小川 小秋 小初 小朵 小洋 小沐 小新 小宇 小米 小安 小圆 小颖 小夏 小书 小鸣 小飞 小嘉 小蓝 小阳 小红 小可 林晨 林晨'.split(' ')
const base=[
 {id:'cheng',s:8,date:25,at:'15:20',type:'课堂观察',text:'小城画了一张草图，帮同桌看懂了题意。'},
 {id:'a',s:6,date:24,at:'09:20',type:'课堂观察',text:'英语听写后，小禾主动留下来问了两个词的拼写。'},
 {id:'b',s:9,date:25,at:'14:45',type:'个别谈话',text:'小溪想先听完一个词，再开始写。'},
 {id:'c',s:0,date:24,at:'10:10',type:'课堂观察',text:'小雨主动到讲台上，给同学讲了一道几何题。'},
 {id:'d',s:6,date:23,at:'11:40',type:'个别谈话',text:'小禾说，听到熟悉的单词，有时来不及写完。'},
 {id:'e',s:7,date:9,at:'16:20',type:'个别谈话',text:'小野提到最近开始练习跳绳，想找到合适的节奏。'},
 {id:'f',s:1,date:7,at:'13:10',type:'课堂观察',text:'小组讨论时，小林主动给大家画了一张路线图。'},
 {id:'g',s:2,date:11,at:'12:50',type:'个别谈话',text:'小周想尝试给班级图书做分类。'}
]
const generic=['课后主动留下来，和同桌核对了这次练习的解法。','小组讨论时，提出先把大家不同的想法写在一起。','提到最近在读一本新书，想把其中一章讲给同学听。','整理完本周的作业，主动问起下一次实践课。']
names.forEach((n,s)=>{if(!base.some(r=>r.s===s))base.push({s,id:'r'+s,date:13+s%11,at:'09:40',type:'日常观察',text:generic[s%4]})})

const now=new Date(), last=now.getHours()>=16?0:-1
for(const r of base)r.date=shiftDay(r.date-25+last)
const tasks=[
  {id:'a1',s:0,date:shiftDay(-1),time:'08:45',title:'回顾几何题分享',done:true},
  {id:'a2',s:9,date:shiftDay(-1),time:'14:45',title:'聊聊听写时的节奏',done:true},
  {id:'a3',s:6,date:shiftDay(now.getHours()<17?0:1),time:'17:00',title:'与小禾家长通话',done:false},
  {id:'a4',s:1,date:shiftDay(1),time:'10:20',title:'听小林讲讲路线图',done:false}
]
return {...emptyClass('七年级（3）班','王老师',names),example:true,notes:base,tasks}
}


const sample=exampleClass()
function demoClass(d){
 try{
 if(!d||d.example!==true||d.className!==sample.className||d.teacher!==sample.teacher||JSON.stringify(d.names)!==JSON.stringify(sample.names))return false
 if(!validClass(d))return false
 for(const n of d.notes)if(typeof n.id!=='string'||typeof n.date!=='string'||typeof n.at!=='string')return false
 for(const t of d.tasks)if(typeof t.id!=='string'||typeof t.date!=='string'||typeof t.time!=='string'||['result','aiReview','ref','resultId'].some(k=>k in t&&typeof t[k]!=='string'))return false
 for(const bucket of [d.verify,d.plans])for(const entry of Object.values(bucket)){
  for(const [key,value] of Object.entries(entry)){
    if(!/^[a-zA-Z][a-zA-Z0-9_]{0,40}$/.test(key)||key in Object.prototype)return false
    if(['refs','past'].includes(key)){if(value.some(x=>typeof x!=='string')||(key==='refs'&&value.length>2))return false}
    else if(['hidden','alt','aiEdited1','aiEdited2'].includes(key)?typeof value!=='boolean':typeof value!=='string')return false
  }
 }
 return true
 }catch{return false}
}
module.exports={demoClass,exampleClass}
