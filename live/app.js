
function dispatch(raw){
 const [a,arg]=raw.split(':'),s=Number(arg)
 if($('.private')&&a!=='reveal')return
 if(a.startsWith('ai'))return assistantAI.action(a,arg)
 if(edit&&!['cancel','pick','choose','stop','voice','save','close','ok'].includes(a)){toast('请先保存或取消当前记录');return}
 if(a[0]==='g')return growthAction(a,arg)
 switch(a){
 case 'today': case 'tasks': case 'students':weekPage=0;go(a);break
 case 'kid':go('student',s);break
 case 'record':{const r=D.notes.find(r=>r.id===arg);if(r)go('student',r.s,'archive',r.id);break}
 case 'clue':go('student',s,'insight');break
 case 'sub':go('student',who,arg);break
 case 'search':case 'pick':searchStudent(a==='pick');break
 case 'choose':if(edit){edit.s=s;edit.touched=edit.manual=true;closeBox();parseNote()}break
 case 'write':note();break
 case 'writeKid':note(who);break
 case 'editRecord':{const r=D.notes.find(r=>r.id===arg);if(r)note(r.s,r);break}
 case 'deleteRecord':removeRecord(arg);break
 case 'voice':if(!edit)note();listen();break
 case 'stop':edit?.op?.stop();break
 case 'cancel':cancelNote();break
 case 'save':saveRecord();break
 case 'tasksAll':go('tasks');taskFilter='all';draw();break
 case 'filterTasks':taskFilter=arg;draw();break
 case 'newTask':agenda();break
 case 'task':taskInfo(arg);break
 case 'reschedule':agenda(who,arg);break
 case 'discardTask':discardTask(arg);break
 case 'appoint':agenda(who,'',false,arg);break
 case 'day':dayDetails(arg);break
 case 'week':{weekPage=s?weekPage+s:0;const cal=$('.calendar');if(cal)cal.outerHTML=calendar();break}
 case 'coverage':modal('近期记录较少的学生','<p>近 '+D.span+' 天内没有个别记录的学生</p><div class="scroll">'+(missing().map(careRow).join('')||'<p class="empty">每位学生都有近期记录</p>')+'</div>');break
 case 'allNotes':modal('全部记录','<div class="scroll">'+feed(Infinity)+'</div>');break
 case 'notices':modal('待跟进','<div class="scroll">'+(pending().map(t=>btn('task:'+t.id,avatar(t.s)+'<span class="grow"><b>'+esc(t.title)+'</b><span class="sub">'+date(t.date)+'　'+t.time+'</span></span>','item','','right')).join('')||'<p>当前没有待办</p>')+'</div>'+btn('coverage','近期记录较少的学生','txt','users','right'));break
 case 'settings':settings();break
 case 'newClass':profileForm(true);break
 case 'profile':profileForm();break
 case 'export':backup();break
 case 'import':$('#importFile').click();break
 case 'sync':classSync.open();break
 case 'privacy':privacy();break
 case 'reveal':$('.private')?.remove();root.inert=false;break
 case 'petToggle':case 'petHome':petAction(a);break
 case 'close':closeBox();break
 case 'ok':modalJob?.();break
 }
}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-act]')
 if(!el||el.disabled)return
 $('#toast').className='';dispatch(el.dataset.act)
})
document.addEventListener('input',e=>{
 const el=e.target
 if(el.id==='memo')parseNote()
 if(el.id==='filter'){filter=el.value;$('#roster').innerHTML=roster(filter)}
 if(el.id==='q')$('#choices').innerHTML=roster(el.value,el.dataset.mode)
 if(edit&&['recordDay','kind'].includes(el.id))edit.touched=true
})
document.addEventListener('keydown',e=>{
 if(dlg.open||e.isComposing)return
 if($('.private')){if(e.key==='Escape')dispatch('reveal');return}
 if(edit){
  if(e.key==='Escape')dispatch('cancel')
  if((e.metaKey||e.ctrlKey)&&e.key==='Enter')saveRecord()
  return
 }
 if((e.metaKey||e.ctrlKey)&&e.key==='k'){e.preventDefault();dispatch('search')}
 if(e.altKey&&e.code==='KeyJ'){e.preventDefault();note()}
})
$('#importFile').addEventListener('change',e=>restore(e.target))
dlg.addEventListener('cancel',e=>{e.preventDefault();closeBox()})
dlg.addEventListener('click',e=>{
 if(e.target!==dlg)return
 const b=dlg.getBoundingClientRect()
 if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closeBox()
})
addEventListener('storage',e=>{
 if(e.key!==dataKey||e.newValue===snapshot)return
 if(classSync.isActive())classSync.disconnect()
 if(edit||dlg.open){showError('另一个页面更新了班级，当前内容未覆盖。请保留输入并刷新。');return}
 try{
  const fresh=JSON.parse(e.newValue)
  if(!validClass(fresh))throw Error()
  snapshot=e.newValue;D=fresh;names=D.names;historySeats=[]
  if(who>=names.length)go('today',0);else draw()
 }catch{toast('班级数据有变化，请刷新页面')}
})
function tick(){
 if(edit||dlg.open||$('.private'))return
 if(lastSeen!==stamp()){lastSeen=stamp();weekPage=0;draw()}
 else if(page==='today'){
  const card=$('.hero.lake')
  if(card&&!card.contains(document.activeElement))card.outerHTML=hero()
  updateState()
 }
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()})
setInterval(tick,60000)
mountPet();draw()

