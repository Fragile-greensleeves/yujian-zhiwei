
let page='today',tab='archive',who=0,focusId='',filter='',historySeats=[],taskFilter='open',weekPage=0
const navItems=[['today','今天','home'],['students','学生','users'],['tasks','跟进','cal']]
function navigation(mode){
 return navItems.map(([key,name,i])=>btn(key,'<span>'+name+'</span>',key===(page==='student'?'students':page)?mode:'',i)).join('')
}
function roster(q='',action='kid'){
 const query=q.trim().toLocaleLowerCase()
 return names.map((n,i)=>i).filter(i=>(names[i]+code(i)).toLocaleLowerCase().includes(query)).map(s=>{
   const r=recent(s)
   const line=action==='choose'?'学号 '+code(s):r?date(r.date)+'有记录':'暂无个别记录'
   return btn(action+':'+s,avatar(s)+'<span class="grow"><b>'+namesList(s)+'</b><span class="sub">'+line+'</span></span>', 'item '+(s===who&&page==='student'?'mark':''),'',action==='kid'?'right':'')
 }).join('')||'<p class="empty">没有匹配的学生</p>'
}
const findStudents=()=>field('filter',filter,'search','placeholder="搜索姓名或学号" aria-label="查找学生"')+'<div id="roster">'+roster(filter)+'</div>'
function students(){
 return '<div class="between"><div><h1>学生</h1><small>'+esc(D.className)+' · '+names.length+' 人</small></div>'+btn('coverage','少记录','pill','users')+'</div><div class="classList section">'+findStudents()+'</div>'
}
function careRow(s){
 const r=recent(s)
 return btn('kid:'+s,avatar(s)+'<span class="grow"><b>'+namesList(s)+'</b><span class="sub cut">'+(r?esc(r.text):'暂无个别记录')+'</span></span>'+(r?'<span class="arrowBtn">'+old(s)+' 天前</span>':''),'item','','right')
}
function feed(n=3){
 return D.notes.slice().sort(byTime).slice(0,n).map(r=>btn('record:'+r.id,avatar(r.s)+'<span class="grow"><span class="between"><b>'+namesList(r.s)+'</b><small class="fine">'+(r.date===stamp()?r.at:date(r.date))+'</small></span><span class="sub cut">'+esc(r.text)+'</span></span>','item')).join('')||'<div class="empty">还没有记录，记下今天的第一件小事吧。</div>'
}
function taskRow(t){
 return btn('task:'+t.id,'<span class="when">'+t.time+'</span><span class="done">'+I(t.done?'check':'clock')+'</span><b>'+namesList(t.s)+'</b><span class="grow">'+esc(t.title)+'</span><small class="wideTable">'+(t.done?'已完成':overdue(t)?'已过约定时间':'待跟进')+'</small>','item task'+(t.done?' completed':''))
}
const overdue=t=>!t.done&&(t.date+t.time<stamp()+clockTime())
function hero(){
 const t=pending()[0]
 let meta,title,action
 if(t){
  const minutes=Math.ceil((new Date(t.date+'T'+t.time+':00')-Date.now())/60000)
  const relative=minutes>0&&minutes<=60?minutes+' 分钟后':minutes===0?'现在':date(t.date)
  meta=I('clock')+relative+'　<span>'+t.time+'</span>'
  title=t.title
  action=btn('task:'+t.id,/家长|通话/.test(title)?'准备沟通':'查看约定',mobile?'txt':'action','','right')+(mobile?'':btn('reschedule:'+t.id,'改期','ghost'))
 }else{
  const done=D.tasks.some(t=>t.done&&t.date===stamp())
  meta=I(done?'check':'cal')+(done?'今天的安排已完成':'暂无待办')
  title=done?'辛苦了，'+D.teacher:'安排下一次交流'
  action=btn('newTask','添加约定',mobile?'txt':'soft','plus')
 }
 return '<section class="hero lake">'+cover('call')+'<div class="copy"><div class="meta">'+meta+'</div><h2 title="'+esc(title)+'">'+esc(title)+'</h2><div class="row">'+action+'</div></div>'+coverPet()+'</section>'
}
function calendar(){
 const d=new Date(),start=shiftDay(-((d.getDay()+6)%7)+7*weekPage)
 const today=D.tasks.filter(t=>t.date===stamp()),done=today.filter(t=>t.done).length
 const middle=atNoon(shiftDay(3,start))
 return '<section class="panel calendar"><div class="between"><h3>'+middle.getFullYear()+' 年 '+(middle.getMonth()+1)+' 月</h3><div class="row">'+ib('week:-1','left','上一周','calArrow')+btn('week:0','今天','txt')+ib('week:1','right','下一周','calArrow')+'</div></div><div class="days">'+Array.from({length:7},(_,i)=>{
  const day=shiftDay(i,start)
  return btn('day:'+day,'<span>'+'一二三四五六日'[i]+'</span><b>'+Number(day.slice(-2))+'</b>',(day===stamp()?'now ':'')+(D.tasks.some(t=>t.date===day&&!t.done)?'planned':''))
 }).join('')+'</div><div class="divider"></div>'+btn('tasks','<span class="ring" style="--angle:'+done/(today.length||1)*360+'deg"><div><b>'+done+'</b><small> / '+today.length+'</small></div></span><span class="grow"><b>今日进度</b><small>'+(!today.length?'今天暂无安排':done===today.length?'今日安排已完成':'还剩 '+(today.length-done)+' 项安排')+'</small></span>','progress full','','right')+'</section>'
}
function schedule(){
 const all=D.tasks.slice().sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))
 const rows=taskFilter==='done'?all.filter(t=>t.done).reverse():taskFilter==='all'?all:all.filter(t=>!t.done)
 const choose='<div class="seg taskSeg">'+[['open','待跟进'],['done','已完成'],['all','全部']].map(([k,l])=>btn('filterTasks:'+k,l,k===taskFilter?'selected':'')).join('')+'</div>'
 const groups=Array.from(new Set(rows.map(t=>t.date))).map(d=>'<section class="taskGroup"><h3>'+date(d)+(Math.abs(dayAge(d))<=1?'　<small>'+absoluteDate(d)+'</small>':'')+'</h3>'+rows.filter(t=>t.date===d).map(taskRow).join('')+'</section>').join('')||'<p class="empty">暂无'+(taskFilter==='done'?'已完成的':'')+'约定</p>'
 const header='<div class="between toolbar"><h1>跟进</h1>'+btn('newTask','添加约定','action','plus')+'</div>'
 return header+'<div class="'+(mobile?'agendaList':'two')+'"><section>'+choose+groups+'</section>'+(mobile?'':'<div class="rail stack">'+calendar()+'</div>')+'</div>'
}
function draw(){
 const panel=$('.directory'),y=panel?.scrollTop||0
 const content=page==='student'?detail():page==='students'?students():page==='tasks'?schedule():home()
 root.innerHTML=frame((storageError?'<p class="storeWarning" role="alert">'+esc(storageError)+'</p>':'')+content)
 if($('.directory'))$('.directory').scrollTop=y
 for(const el of $$('aside button,.toolbar .pill')){
  const text=el.textContent.trim()
  if(text){el.setAttribute('aria-label',text);el.title=text}
 }
 for(const el of $$('.activeNav,.here,.selected'))el.setAttribute('aria-current','page')
 for(const el of $$('.choice'))el.setAttribute('aria-pressed',el.classList.contains('on')?'true':'false')
 if(focusId)document.getElementById('evt-'+focusId)?.scrollIntoView({block:'nearest'})
 updateState()
}
function go(target,seat=who,sub='archive',record=''){
 if(edit)return
 closeBox();page=target;tab=sub;focusId=record
 if(target==='student'){
   who=seat;historySeats=[seat,...historySeats.filter(s=>s!==seat)].slice(0,3)
 }else filter=''
 if(target==='tasks')taskFilter='open'
 draw()
}

