
const mobile=false
function coverPet(){return ''}
function side(){
 const seats=[...new Set([...historySeats,...D.notes.slice().sort(byTime).map(r=>r.s)])].slice(0,3)
 const recent=seats.map(s=>btn('kid:'+s,avatar(s)+'<span class="cut">'+namesList(s)+'</span>','personLink')).join('')
 return '<aside><div class="brand">'+brandArt+'<b>育见·知微</b></div>'+navigation('activeNav')+
   (recent?'<div class="sidebarHead">'+(historySeats.length>=3?'最近查看':'近期关注')+'</div>'+recent:'')+
   '<div class="push"></div>'+btn('privacy','<span>隐私遮挡</span>','','eyeoff')+btn('settings','<span>设置</span>','','settings')+
   btn('settings','<span class="av">'+esc(Array.from(D.teacher)[0])+'</span><span class="grow cut"><b>'+esc(D.teacher)+'</b><small>班主任</small></span>'+I('more'),'profile')+'</aside>'
}
function home(){
 const others=D.tasks.filter(t=>t.date===stamp()&&t.id!==pending()[0]?.id).sort((a,b)=>a.time.localeCompare(b.time)),m=missing()
 const hour=new Date().getHours(),greet=hour<6?'夜深了':hour<12?'上午好':hour<14?'中午好':hour<18?'下午好':'晚上好'
 const head='<div class="toolbar"><div class="grow"><h1>'+greet+'，'+esc(D.teacher)+'</h1><small>'+dateLine()+'　 ·　'+esc(D.className)+'</small></div><div class="row">'+assistantAI.discover()+btn('write','<span>记一条</span>','pill','pencil')+ib('search','search','查找学生')+ib('notices','bell','提醒','round largeOnly')+ib('settings','settings','设置','round smallOnly')+'</div></div>'
 const lead=[...new Set(D.notes.slice().sort(byTime).map(r=>r.s))].map(s=>({s,c:growthClue(s)})).find(x=>x.c.ready&&!x.c.hidden&&!x.c.verified)
 const clue=lead?'<section class="panel"><div class="row">'+tile('spark','gold')+'<div><h3>'+(D.verify[lead.s]?.aiClue?'成长发现':'观察提示')+'</h3><small>'+namesList(lead.s)+' · 待核实</small></div></div><p>'+esc(lead.c.title)+'。'+esc(lead.c.question)+'</p>'+btn('clue:'+lead.s,'查看依据','txt','','right')+'</section>':''
 return head+'<div class="two"><section>'+hero()+title('今日安排','tasksAll','全部跟进')+'<div class="todayTasks">'+(others.map(taskRow).join('')||'<p class="hint">今天没有其他安排</p>')+'</div><div class="divider"></div>'+title('近期记录较少的学生','coverage','查看全部')+'<p class="hint">过去 '+D.span+' 天，'+m.length+' 位学生没有新的个别记录</p>'+m.slice(0,3).map(careRow).join('')+(!m.length?'<div class="empty">每位学生都有近期记录</div>':'')+'</section><div class="rail stack">'+calendar()+clue+'<section class="panel compact"><div class="between"><h3>最近记录</h3>'+btn('allNotes','全部','txt','','right')+'</div>'+feed(3)+'</section></div></div>'
}
function detail(){
 return '<div class="split"><div class="directory panel">'+findStudents()+'</div>'+growthView()+'</div>'
}
function frame(content){
 return '<div class="appShell">'+side()+'<main class="work">'+content+'</main><nav class="phoneTabs mobileNav" aria-label="主导航">'+navigation('here')+'</nav></div>'
}
function updateState(){
 const due=pending()[0]
 const soon=due&&new Date(due.date+'T'+due.time+':00')-Date.now()<30*60000
 const finished=!D.tasks.some(t=>!t.done&&t.date<=stamp())&&D.tasks.some(t=>t.done&&t.date===stamp())
 const state=edit?'writing':page==='student'&&tab!=='archive'?'thinking':(page==='tasks'&&due)||soon?'reminder':finished?'done':'idle'
 companion.state(assistantAI.state||state)
}
function celebrate(){companion.state('success')}
function petSettings(){
 return '<div class="between wrap"><b>桌宠小叶</b><div class="row">'+btn('petToggle',companion.isVisible()?'隐藏':'显示','txt')+btn('petHome','回到右下角','txt')+'</div></div>'
}
function petAction(a){
 if(a==='petHome')companion.reset()
 else companion.visible(!companion.isVisible())
 closeBox()
}
function mountPet(){companion.mount()}

