// Explicit, per-request previews. Only ephemeral references leave this page.
const assistantAI=(()=>{
 const discoverName='AI 发现成长亮点'
 // A young shoot and a glint of light, shared across the two home pages and student views.
 icons.growthLight='<path stroke="none" fill="currentColor" d="M11.3 21.4C11 15 4.1 17.1 2.4 10.1c5-.6 9.3 1.5 9.6 7.3.6-4.9 3.9-7.4 9.5-7.3-.5 5.2-3.5 7-7.8 8.5-.7.4-.9 1.8-1 2.8z"/><path stroke="none" fill="var(--glint,#b38433)" d="M11.4.8C12.4 5.4 13 6 17 6.9c-4 1-4.7 1.7-5.6 5.9C10.6 8.6 9.8 7.9 5.9 7c4-.9 4.8-1.7 5.5-6.2ZM19 1q.5 2.3 2.8 2.8Q19.5 4.4 19 6.6q-.5-2.2-2.8-2.8Q18.5 3.3 19 1Z"/>'
 function discover(s){
  return btn(s===undefined?'aiClues':'aiClues:'+s,discoverName,'discover','growthLight')
 }
 const stages={
  organize:['整理记录','正在整理事实和原话','aiWrite'],
  clues:[discoverName,'正在对照不同日期的观察','aiSearch'],
  insights:['深入分析','正在核对依据和其他解释','aiThink'],
  plans:['生成活动','正在设计合适的活动','aiPlan'],
  review:['跟进复盘','正在对照目标与实际反馈','aiReview']
 }
 const labels={text:'记录内容',source:'记录来源',words:'学生的表达',judgment:'我的理解',constraints:'时间、材料和参与条件',previous:'上次复盘',activity:'活动或约定',goal:'目标',observe:'观察点',feedback:'实际反馈'}
 const online=location.protocol==='https:'||(location.protocol==='http:'&&['127.0.0.1','localhost','[::1]'].includes(location.hostname))
 let token='',model='',state='',pendingRequest=null,foundTimer
 function set(value){
  clearTimeout(foundTimer);state=value;updateState()
  if(value==='aiFound')foundTimer=setTimeout(()=>set('aiConfirm'),2800)
 }
 function reset(){if(pendingRequest)pendingRequest.abort();pendingRequest=null;if(state)set('')}
 window.addEventListener('pagehide',()=>{token='';if(state||$('#aiToken'))closeBox()})
 function badge(text){return '<div class="aiBadge">'+I('spark')+'<span>'+esc(text)+'</span></div>'}
 function box(title,value){return '<div class="aiBlock"><small>'+esc(title)+'</small><p class="evtext">'+esc(value)+'</p></div>'}
 function area(id,value,rows=2,max=4000){return '<textarea id="'+id+'" rows="'+rows+'" maxlength="'+max+'" spellcheck="false">'+esc(value)+'</textarea>'}
 const row=(id,title,value,n,max)=>label(esc(title),area('ai-'+id,value,n,max))
 function mask(text,s){
  let value=String(text||'')
  const entities=[...new Set([...names,D.teacher,D.className])].sort((a,b)=>b.length-a.length)
  for(const n of entities)if(n)value=value.split(n).join(n===names[s]?'该生':n===D.teacher?'老师':n===D.className?'本班':'同学')
  return value.replace(/[\w.+-]+@[\w.-]+\.\w+|(?:\d[ +()-]*){7,}[\dXx]?|sk-[\w-]{12,}/gi,'[已隐藏]')
 }
 async function call(stage,body,success,retry){
  if(pendingRequest)return
  const op=pendingRequest=new AbortController()
  const status=stage==='status'
  const [,message,motion]=stages[stage]||['','正在检查服务配置','aiThink']
  set(motion)
  modal('DeepSeek AI','<div class="aiBusy" role="status">'+I('spark')+'<h3>'+message+'</h3><small>可随时取消，原内容会保留。</small></div>'+btn('close','取消等待','ghost'))
  const timer=setTimeout(()=>op.abort(),65000)
  try{
   const response=await fetch('/api/ai/'+stage,{method:status?'GET':'POST',cache:'no-store',redirect:'error',signal:op.signal,
    headers:{Authorization:'Bearer '+token,...(status?{}:{'Content-Type':'application/json'})},body:status?undefined:JSON.stringify(body)})
   const payload=await response.json()
   if(op!==pendingRequest)return
   if(response.status===401)token=''
   if(!response.ok)throw new Error(payload.error||'服务暂不可用。')
   if(status&&!payload.enabled){token='';throw new Error(payload.configured?'服务端关闭了 AI，请开启 AI_ENABLED 后重启。':'请在 Mac 上运行「启动育见知微.command」配置 DeepSeek API Key。')}
   model=payload.model
   pendingRequest=null
   set(status?'aiConfirm':stage==='clues'&&payload.result.found?'aiFound':'aiConfirm')
   success(payload.result)
  }catch(e){
   if(pendingRequest!==op)return
   pendingRequest=null;set('aiError')
   const text=e.name==='Error'?e.message:op.signal.aborted?'等待超时，请稍后再试。':'未能连接 AI 服务，请检查服务地址和网络。'
   modal('连接未完成',badge('未更改档案')+'<p>'+esc(text)+'</p>','返回检查',()=>token?retry():connect(retry))
  }finally{clearTimeout(timer)}
 }
 function connect(next=settings){
  if(!online)return modal('DeepSeek AI',badge('当前为离线页面')+'<p>在 Mac 上运行完整版里的「启动育见知微.command」，按提示配置密钥，从服务打开页面。iPhone 请使用同一私有 HTTPS 站点的 /mobile。</p><small>单独打开 HTML 可以手动记录。更换地址前请导出班级备份。</small>','知道了',closeBox,' ')
  if(token)return next()
  modal('连接 DeepSeek AI',badge('仅检查服务配置')+label('育见知微服务口令',field('aiToken','','password','autocomplete="off" placeholder="粘贴启动窗口中的服务口令"'))+
   '<small>这里填 YJ_TOKEN，与班级同步共用。DeepSeek API Key 只在 Mac 的 server/.env 中配置。口令仅保留在当前页面，不会自动同步班级。</small>','连接',()=>{
    const t=$('#aiToken').value.trim()
    if(!/^[\w.~+/-]{32,512}={0,2}$/.test(t)||/^sk-/i.test(t))return showError('请输入启动窗口里的服务口令，请勿填写 API Key。')
    token=t;call('status',null,next,()=>{token='';connect(next)})
   })
 }
 function settings(){
  modal('DeepSeek AI',badge('服务已配置 · '+model)+'<p>可在随手记、学生档案、特质洞察、培养方案和已完成的跟进中使用。</p><small>测试将调用一次模型，可能产生费用。仅发送虚构句子“课间，学生主动把书放回书架。”</small>',
   '测试连接',()=>call('organize',{source:'教师观察',text:'课间，学生主动把书放回书架。'},r=>modal('DeepSeek 调用成功',badge(model)+box('测试返回',r.draft),'完成',closeBox,' '),settings),
   btn('aiDisconnect','断开 AI','ghost'))
 }
 function choose(){
  const eligible=names.map((n,s)=>({s,rows:growthClue(s).all})).filter(x=>new Set(x.rows.map(r=>r.date)).size>=2)
  if(!eligible.length)return modal(discoverName,'<p>同一位学生需要至少两天的直接观察。家长转述和跟进反馈不计入。</p>','记一条',()=>note())
  modal(discoverName,'<small>选一位学生，挑几条不同日期的记录，让 AI 帮你看见孩子的兴趣、努力和长处。</small><div class="scroll">'+eligible.map(({s,rows})=>btn('aiClues:'+s,avatar(s)+'<span class="grow">'+namesList(s)+'</span><small>'+rows.length+' 条</small>','item','','right')).join('')+'</div>')
 }
 function preview(job){
  const {stage,s,fields,rows}=job
  set('aiConfirm')
  const selectable=stage==='clues'
  const title=stages[stage][0]
  const slice=rows.map((r,i)=>'<div class="aiEntry">'+
   (selectable?'<label class="aiCheck"><input type="checkbox" id="aiPick'+i+'" '+(r.selected?'checked':'')+'><span>'+esc(when(r))+' · '+esc(r.type)+'</span></label>':'<small>'+esc(when(r))+' · '+esc(r.type)+'</small>')+
   area('aiRow'+i,r.text)+' </div>').join('')
  const form=Object.entries(fields).map(([k,v])=>row(k,labels[k],v,k==='text'?4:2)).join('')
  modal(title,badge(names[s]+' · 发送前核对')+'<small>只发下方选中的文字和距今天数。已尝试替换名单姓名，请再移除能识别身份的细节。编辑仅影响本次分析。</small>'+
    (selectable?'<b>选 2 至 8 条跨日观察</b><div class="aiRows">'+slice+'</div>':slice)+form+'<small>确认后将通过私有服务调用 '+esc(model)+'，可能产生费用。</small>',
    '发送给 DeepSeek',()=>{
     for(const k of Object.keys(fields))fields[k]=mask($('#ai-'+k).value,s).trim()
     rows.forEach((r,i)=>{r.text=mask($('#aiRow'+i).value,s).trim();if(selectable)r.selected=$('#aiPick'+i).checked})
     const picked=rows.filter(r=>r.selected)
     if(rows.length&&(picked.length<2||picked.length>8||new Set(picked.map(r=>r.date)).size<2))return showError('请勾选不同日期的 2 至 8 条观察。')
     if(picked.some(r=>!r.text)||Object.values(fields).some(x=>!x))return showError('请补全选中材料，或取消勾选空白记录。')
     const body={...fields}
     if(picked.length)body.observations=picked.map(r=>({day:dayAge(r.date),text:r.text}))
     call(stage,body,out=>result(job,out,picked),()=>preview(job))
    })
 }
 function begin(stage,s,t){
  const c=growthClue(s),v=D.verify[s]||{},p=D.plans[s]||{}
  let fields={},records=[]
  if(stage==='organize')fields={text:$('#memo').value,source:$('#kind').value}
  if(stage==='clues'){
   if(new Set(c.all.map(r=>r.date)).size<2)return modal('还缺跨日观察','<p>为'+namesList(s)+'补充另一天的直接观察后，就可以请 AI 对照。</p>','补记观察',()=>note(s))
   records=c.all
  }
  if(stage==='insights'||stage==='plans'){
   if(!c.ready||c.hidden||stage==='plans'&&!c.verified)return showError('请先核对观察依据和学生表达。')
   records=c.pair
   if(c.verified)fields={words:v.words,judgment:v.note}
   if(stage==='plans'){
    fields.constraints='课间 10 分钟，使用手边材料，可独立完成，允许随时退出。'
    const last=D.tasks.filter(a=>a.s===s&&a.done&&a.plan&&a.aiReview).sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time))[0]
    if(last)fields.previous=last.aiReview
   }
  }
  if(stage==='review'){
   if(!t?.done||!t.result)return
   fields={activity:t.title,feedback:t.result}
   if(t.plan&&!(p.past||[]).includes(t.id)){
    if(c.verified)Object.assign(fields,{judgment:v.note,words:v.words})
    if(p.goal)Object.assign(fields,{goal:p.goal,observe:p.observe,activity:p.activity||t.title})
   }else if(t.ref){
    const r=list(s).find(r=>r.id===t.ref)
    if(r)fields.activity+='。此前记录：'+r.text
   }
  }
  for(const k of Object.keys(fields))fields[k]=mask(fields[k],s)
  const rows=records.map((r,i)=>({id:r.id,date:r.date,at:r.at,type:r.type,text:mask(r.text,s),selected:i<8}))
  if(rows.length>8&&rows.slice(0,8).every(r=>r.date===rows[0].date)){
   const earlier=rows.find(r=>r.date!==rows[0].date)
   if(earlier){rows[7].selected=false;earlier.selected=true}
  }
  const job={stage,s,t,fields,rows,version:snapshot}
  connect(()=>preview(job))
 }
 // Resolve citations against this student's local originals, never against the edited preview.
 const when=r=>absoluteDate(r.date)+' · '+r.at
 const byId=(s,id)=>D.notes.find(r=>r.s===s&&r.id===id)
 const brief=value=>{
  const text=String(value||'').trim()
  if(text.length<=44)return text
  const first=text.split(/[。！？；\n]/)[0]
  if(first.length<=44)return first
  const part=first.slice(0,42),cut=part.lastIndexOf('，')
  return (cut>=15?part.slice(0,cut):part)+'…'
 }
 function readable(value,records){
  return String(value||'').replace(/[\[【]?\s*\bE([1-8])\b\s*[\]】]?/gi,(_,n)=>records[n-1]?absoluteDate(records[n-1].date)+'的记录':'该记录')
 }
 function fold(title,body,meta=''){
  return '<details class="aiFold"><summary>'+I('book')+'<span>'+esc(title)+(meta?'<small>'+esc(meta)+'</small>':'')+'</span>'+I('down')+'</summary><div class="aiInside">'+body+'</div></details>'
 }
 function focusLine(value,label='核心发现'){
  return '<div class="aiFocus"><small>'+esc(label)+'</small><h3>'+esc(value)+'</h3></div>'
 }
 function original(record,reason='',quote='',edited=false,link=false){
  if(!record)return '<small>对应记录已变更，请重新选择依据。</small>'
  const pos=quote?record.text.indexOf(quote):-1
  const text=pos<0?esc(record.text):esc(record.text.slice(0,pos))+'<mark>'+esc(quote)+'</mark>'+esc(record.text.slice(pos+quote.length))
  return '<article class="aiSource"><div class="between wrap"><b>'+esc(when(record))+'</b>'+
   (link?btn('record:'+record.id,'去档案','txt','','right'):'')+'</div><small>'+esc(record.type)+' · 原始记录</small>'+
   '<p class="aiVerbatim">'+text+'</p>'+(edited?'<small>本次发送前调整过材料，请以原文核对。</small>':'')+
   (reason?'<div class="aiReason"><b>分析</b>'+esc(reason)+'</div>':'')+'</article>'
 }
 function evidenceView(v,pair,saved=false){
  const clean=value=>readable(value,pair)
  const old=String(v.aiReasons||'').split(/\n(?=\d{4}-\d\d-\d\d · )/)
  const explain=v.aiHypothesis?box('可能的理解',clean(v.aiHypothesis)):''
  const rows=pair.map((r,i)=>{
   const legacy=old.find(line=>line.startsWith(r.date+' · '))?.slice(13)
   return original(r,clean(v['aiReason'+(i+1)]||legacy),v['aiSupport'+(i+1)],v['aiEdited'+(i+1)],saved)
  }).join('')
  const counter=v.aiAlternativeQuote&&pair.find(r=>r.text.includes(v.aiAlternativeQuote))
  const alt=counter&&v.aiAlternative?box('另一种理解 · '+absoluteDate(counter.date),clean(v.aiAlternative)):''
  const uncertainty=v.aiUncertainty?box('还不能确定',clean(v.aiUncertainty)):''
  const question=v.aiQuestion&&!saved?box('可以这样问',clean(v.aiQuestion)):''
  const more=v.aiClue&&!v.aiHypothesis&&brief(v.aiClue)!==v.aiClue?box('完整发现',clean(v.aiClue)):''
  return fold('详细分析与原始记录',more+explain+rows+alt+uncertainty+question,pair.map(r=>absoluteDate(r.date)).join('  ·  '))
 }
 function details(v,pair){
  return evidenceView(v,pair,true)
 }
 function reviewSource(t){
  const result=byId(t.s,t.resultId),prior=byId(t.s,t.ref)
  return (result?original(result):box('实际反馈',t.result))+(prior?original(prior):'')
 }
 function reviewLink(t){
  const summary=(t.aiReview||'').replace(/^实际变化 · /,'').split('\n')[0]
  return (t.aiReview?badge('AI 复盘 · 已采纳')+focusLine(brief(summary),'本次重点')+
   fold('详细复盘与原始记录',box('完整复盘',t.aiReview)+reviewSource(t)):'')+
   btn('aiReview:'+t.id,t.aiReview?'重新复盘':'AI 复盘','soft','spark')
 }
 function clearAnalysis(v){
  for(const key of Object.keys(v))if(key.startsWith('ai')&&key!=='aiClue')delete v[key]
 }
 function inputs(rows,s){
  return rows.map(a=>original(byId(s,a.id))).join('')
 }
 function result(job,r,rows){
  const {s,t,stage}=job,v=D.verify[s]||{},p=D.plans[s]||{}
  let content=badge('DeepSeek · '+names[s]+' · 待确认'),ok='采纳建议',apply
  const back=()=>preview(job)
  const val=k=>$('#ai-'+k).value.trim()
  if(stage==='organize'){
   content+=row('draft','事实记录',r.draft,4)+fold('核对原文和整理依据',box('原始输入',$('#memo').value)+(r.quote?box('原话摘录',r.quote):'')+(r.timeHint?box('原文中的时间 · 请手动核对日期',r.timeHint):'')+box('建议来源',r.source)+box('保存前再看一眼',r.check))
   ok='带回编辑'
   apply=()=>{
    if(!val('draft'))return showError('请保留记录内容。')
    const kind=$('#kind')
    edit.undo={text:$('#memo').value,kind:kind.value}
    $('#memo').value=val('draft')
    if(!/反馈|转述/.test(kind.value))kind.value=r.source
    edit.manual=edit.touched=true;$('#undoAI').hidden=false
    closeBox();parseNote();$('#memo').focus()
   }
  }else if(stage==='clues'||stage==='insights'){
   const clue=stage==='clues'
   if(clue&&!r.found)return modal('还需要更多观察',badge('依据不足')+focusLine(readable(r.clue,rows),'还需观察')+fold('查看提问与原始记录',box('可以这样问',readable(r.question,rows))+inputs(rows,s)),'重选材料',back)
   const pair=clue?r.refs.map(ref=>rows[Number(ref.slice(1))-1]):rows
   const refs=pair.map(a=>a.id)
   const changed=!!v.refs&&!refs.every(id=>v.refs.includes(id))
   const locked=changed&&D.tasks.some(a=>a.plan&&!a.done&&a.s===s)
   const records=refs.map(id=>byId(s,id))
   if(records.some(x=>!x))return modal('记录有变动','<p>请重新选择要分析的记录。</p>','关闭',closeBox,' ')
   const clean=value=>readable(value,rows)
   const evidence={aiQuestion:clean(r.question)}
   if(clue)evidence.aiClue=clean(r.clue)
   else Object.assign(evidence,{aiHeadline:clean(r.headline),aiHypothesis:clean(r.hypothesis),
    aiAlternative:clean(r.alternative),aiAlternativeQuote:r.alternativeQuote||'',aiUncertainty:clean(r.uncertainty)})
   pair.forEach((a,i)=>{
    evidence['aiEdited'+(i+1)]=mask(records[i].text,s).trim()!==a.text
    evidence['aiSupport'+(i+1)]=r['support'+(i+1)]||''
    if(!clue)evidence['aiReason'+(i+1)]=clean(r['reason'+(i+1)])
   })
   const point=evidence.aiHeadline||brief(evidence.aiClue||evidence.aiHypothesis)
   content+=focusLine(point,clue?'成长发现':'观察重点')+evidenceView(evidence,records)
   if(locked)return modal('请先完成已有活动',content+'<small>更换依据会影响当前活动。本次仅供参考。</small>','关闭',closeBox,' ')
   if(changed)content+='<small>更换依据会清除原核对结果与活动草稿，需重新核对。</small>'
   ok=clue?'采纳发现':'保存分析'
   apply=()=>{
    const next=changed?{}:{...v}
    clearAnalysis(next)
    if(!commit(()=>{
     D.verify[s]={...next,...evidence,refs,hidden:false}
     if(changed)D.plans[s]={past:p.past||[]}
    }))return
    go('student',s,'insight');toast(clue?'已关联两条依据，可继续深入分析':'已保存分析，请结合学生说法核对')
   }
  }else if(stage==='plans'){
   const fields={name:'活动名称',goal:'活动目标',activity:'具体做法',observe:'观察点',invite:'征询意愿',fallback:'备选做法',followUp:'建议复看时间'}
   const editable=Object.entries(fields).map(([k,title])=>row(k,title,r[k],k==='name'?1:3,k==='name'?40:300)).join('')
   content+=focusLine(r.name,'建议活动')+box('具体做法',r.activity)+fold('完整方案与原始记录',editable+inputs(rows,s))
   content+='<small>将替换当前草稿。请重新询问学生意愿，确认后才能安排。</small>'
   ok='使用草稿'
   apply=()=>{
    const draft=Object.fromEntries(Object.keys(fields).map(k=>[k,val(k)]))
    if(Object.values(draft).some(x=>!x)){$('#dlg .aiFold').open=true;return showError('请填写完整的活动草稿。')}
    if(commit(()=>{D.plans[s]={...draft,past:p.past||[],will:'未征询'}}))go('student',s,'plan')
   }
  }else{
   const summary=['实际变化 · '+r.change,'修正理解 · '+r.revision,'仍需确认 · '+r.uncertainty,'下一步 · '+r.next].join('\n\n')
   content+=focusLine(brief(r.change),'本次重点')+box('下一步',brief(r.next))+fold('详细复盘与原始记录',row('summary','复盘草稿',summary,9)+reviewSource(t))+'<small>保存到本次跟进，原判断保留。拟定下次活动时可参考复盘。</small>'
   ok='保存复盘'
   apply=()=>{
    const text=val('summary')
    if(!text){$('#dlg .aiFold').open=true;return showError('请填写复盘内容。')}
    if(!commit(()=>{D.tasks.find(a=>a.id===t.id).aiReview=text}))return
    closeBox();draw();taskInfo(t.id)
    if(r.progress)celebrate()
   }
  }
  modal(stages[stage][0],content,ok,()=>{
   if(storageError||snapshot!==job.version||localStorage.getItem(dataKey)!==job.version)return showError('班级资料已变更，请刷新后重新分析。')
   apply()
  },btn('aiBack','检查材料','ghost'))
  $('#dlg [data-act="aiBack"]').onclick=back
  if(stage==='plans'||stage==='review'){
   const sync=()=>{
    const review=stage==='review',text=review?val('summary'):''
    $('#dlg .aiFocus h3').textContent=review?brief(text.replace(/^实际变化 · /,'').split('\n')[0]):val('name')
    $('#dlg .aiBlock p').textContent=review?brief(text.split('下一步 · ')[1]||'详见复盘草稿'):val('activity')
   }
   $('#dlg .aiInside').addEventListener('input',sync)
  }
 }
 function action(a,arg){
  if(a==='aiSettings')return connect()
  if(a==='aiDisconnect'){token='';closeBox();toast('已断开 AI 服务');return}
  if(a==='aiUndo'&&edit?.undo){
   $('#memo').value=edit.undo.text;$('#kind').value=edit.undo.kind;edit.undo=null;$('#undoAI').hidden=true;parseNote();return
  }
  if(a==='aiOrganize'&&edit){
   if(edit.op||!$('#memo').value.trim()||edit.s<0)return showError('请先完成输入，并关联一位学生。')
   return begin('organize',edit.s)
  }
  if(a==='aiClues'&&arg===undefined)return choose()
  if(a==='aiReview'||a==='aiFeedback'){
   const t=D.tasks.find(x=>x.id===arg&&x.done)
   if(t)return a==='aiReview'?begin('review',t.s,t):finish(t)
  }
  if(names[+arg]&&['aiClues','aiInsights','aiPlans'].includes(a))begin(a.slice(2).toLowerCase(),+arg)
 }
 return {discover,discoverName,action,reset,reviewLink,details,clearAnalysis,brief,fold,get state(){return state}}
})()
