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

// V2.2 used November 2026 day numbers. Copy valid user notes only once and
// retain the old store for anyone still using the earlier file.
function withEarlierNotes(data,raw){
 let old
 try{old=JSON.parse(raw)}catch{return data}
 if(!Array.isArray(old?.notes))return data
 const ids=new Set(data.notes.map(n=>n.id))
 for(const r of old.notes){
   if(!r||!Number.isInteger(r.date)||r.date<1||r.date>30||ids.has(r.id))continue
   const row={id:r.id,s:r.s,date:'2026-11-'+pad(r.date),at:r.at,text:r.text,type:r.type}
   if(!validClass({...data,notes:[row]}))continue
   ids.add(r.id);data.notes.push(row)
 }
 return data
}
