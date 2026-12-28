
function agenda(seat=who,id='',plan=false,ref='',day=undefined,subject=''){
 const t=D.tasks.find(x=>x.id===id)
 if(id&&!t)return
 const start=new Date(Date.now()+60*60000)
 const when=t?.date||day||stamp(start),at=t?.time||(when===stamp()?clockTime(start):'10:00')
 const fixed=!!(t||ref||plan)
 const opts=names.map((n,i)=>'<option value="'+i+'" '+(i===(t?.s??seat)?'selected':'')+'>'+esc(n)+' · '+code(i)+'</option>').join('')
 modal(t?'改期':plan?'确认培养活动':'添加约定',label('关联学生','<select id="apptKid" '+(fixed?'disabled':'')+'>'+opts+'</select>')+
  label('约定内容',field('subject',t?.title||subject||(ref?'回看上次的交流':''),'text','maxlength="120" placeholder="准备和学生聊些什么？" '+(plan||t?.plan?'readonly':'')))+
  label('日期',field('apptDay',when,'date','min="'+stamp()+'"'))+label('时间',field('at',at,'time')),
  t?'保存改期':'确认安排',()=>{
   const date=$('#apptDay').value,time=$('#at').value,title=$('#subject').value.trim(),s=+$('#apptKid').value
   if(!title||!time||!date)return showError('请填写约定内容、日期和时间。')
   if(date+time<stamp()+clockTime())return showError('请选择当前或未来的时间。')
   if(D.tasks.some(x=>x.id!==id&&!x.done&&x.date===date&&x.time===time))return showError('这个时间已有安排，请换一个时间。')
   if(plan&&(D.plans[s]?.will!=='愿意参与'||D.tasks.some(x=>x.plan&&x.s===s&&!x.done)))return showError('请先核对学生意愿和现有活动。')
   if(!commit(()=>{if(t)Object.assign(t,{date,time,title});else D.tasks.push({s,id:uid(),date,time,title,plan,ref,done:false})}))return
   closeBox();draw();toast(t?'已改期':'已加入跟进','tasks','查看');celebrate()
 })
}
function taskInfo(id){
 const t=D.tasks.find(x=>x.id===id);if(!t)return
 const r=D.notes.find(x=>x.id===t.ref)
 const body='<div class="row">'+avatar(t.s)+'<div><b>'+namesList(t.s)+'</b><p class="small">'+date(t.date)+'　'+t.time+'</p></div></div><h3 class="evtext">'+esc(t.title)+'</h3>'+
 (t.aiReview?'':t.result?'<p class="evtext">'+esc(t.result)+'</p>':r?'<p class="evtext mutedBg">'+esc(r.text)+'</p>':'')+
 '<div class="between">'+btn(r?'record:'+r.id:'kid:'+t.s,r?'查看关联记录':'查看学生档案','txt','book')+(!t.done?btn('discardTask:'+t.id,'取消约定','txt dangerText'):'')+'</div>'
 const review=t.done?(t.result?assistantAI.reviewLink(t):btn('aiFeedback:'+t.id,'补记实际反馈','soft','pencil')):''
 modal(t.done?'已完成的约定':'约定详情',body+review,t.done?'关闭':'填写结果',()=>t.done?closeBox():finish(t),t.done?' ':btn('reschedule:'+t.id,'改期','ghost'))
}
function finish(t){
 modal('记录结果',label('实际反馈','<textarea id="result" maxlength="4000" rows="4" placeholder="写下本次交流或活动的情况"></textarea>'),'完成并归档',()=>{
  const text=$('#result').value.trim();if(!text)return showError('请先填写结果。')
  if(!commit(()=>{
   t.done=true;t.result=text;t.resultId=uid()
   D.notes.unshift({s:t.s,type:t.plan?'活动反馈':'跟进反馈',date:stamp(),at:clockTime(),id:t.resultId,text})
  }))return
  closeBox();draw();toast('已完成并归档','aiReview:'+t.id,'AI 复盘');celebrate()
 })
}
function discardTask(id){
 const t=D.tasks.find(x=>x.id===id&&!x.done);if(!t)return
 modal('取消这项约定？','<p class="evtext">'+esc(t.title)+'</p><small>学生档案里的记录将保留。</small>','取消约定',()=>{
  if(!commit(()=>{D.tasks=D.tasks.filter(x=>x.id!==id)}))return
  closeBox();draw();toast('约定已取消')
 },btn('close','保留','ghost'))
}
function dayDetails(day){
 const entries=D.tasks.filter(t=>t.date===day).sort((a,b)=>a.time.localeCompare(b.time))
 modal(absoluteDate(day),entries.map(taskRow).join('')||'<p>当天没有安排。</p>',day>=stamp()?'添加约定':'关闭',()=>day>=stamp()?agenda(who,'',false,'',day):closeBox())
}

