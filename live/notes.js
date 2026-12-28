
let edit=null
const canSpeak=()=>!!(window.SpeechRecognition||window.webkitSpeechRecognition)
function note(seat=-1,record=null){
 if(edit)return
 closeBox()
 const types=[...new Set([record?.type,'教师观察','课堂观察','个别谈话','学生原话','家长转述'].filter(Boolean))]
 edit={s:seat,record,manual:seat>=0,initial:record?.text||'',touched:false,op:null}
 const layer=$('#editor')
 layer.innerHTML='<section class="sheet" aria-label="随手记"><div class="between sheetTop">'+btn('cancel','取消','txt')+'<h2>'+(record?'编辑记录':'随手记')+'</h2><button id="saveBtn" class="action save" data-act="save">保存</button></div>'+
  '<div class="paper fieldPad"><textarea id="memo" aria-label="记录内容" rows="5" maxlength="4000" placeholder="今天留意到了什么？写下一句话…">'+esc(edit.initial)+'</textarea><div class="between"><small id="count"></small>'+btn('aiOrganize','AI 整理','txt','spark')+(canSpeak()?'<span id="voiceSlot">'+btn('voice','语音输入','txt','mic')+'</span>':'<small>可用系统键盘听写</small>')+'</div></div>'+
  '<div class="heading"><h3>关联学生</h3>'+btn('pick','查找学生','txt','search')+'</div><div class="row avatarRow" id="picks"></div><div class="small" id="candidate"></div>'+
  '<div class="noteOptions">'+label('发生日期',field('recordDay',record?.date||stamp(),'date','max="'+stamp()+'"'))+label('记录来源','<select id="kind">'+types.map(t=>'<option>'+esc(t)+'</option>').join('')+'</select>')+'</div>'+
  '<div id="undoAI" hidden>'+btn('aiUndo','恢复整理前的原文','txt','back')+'</div><div id="noteError"  role="alert" class="error"></div></section>'
 layer.hidden=false;root.inert=true
 parseNote();updateState();$('#memo').focus({preventScroll:true})
}
function parseNote(){
 if(!edit)return
 const text=$('#memo').value
 const mentioned=names.flatMap((n,i)=>text.includes(n)?[i]:[])
 if(!edit.manual)edit.s=mentioned.length===1?mentioned[0]:-1
 const a=edit.s,seat=names[a],recentSeats=D.notes.slice().sort(byTime).map(r=>r.s)
 const seats=[...new Set([a,...mentioned,...recentSeats,...names.keys()])].filter(i=>i>=0).slice(0,4)
 $('#picks').innerHTML=seats.map(s=>'<button class="'+(s===a?'active':'')+'" data-act="choose:'+s+'" aria-pressed="'+(s===a)+'">'+avatar(s)+'<span>'+namesList(s)+'</span></button>').join('')
 $('#candidate').textContent=seat?'记入 '+names[a]+' · '+code(a)+' 的档案'+(mentioned.length&&!mentioned.includes(a)?'，请确认姓名':''):mentioned.length>1?'有同名或多位学生，请按学号选择。':'选择要记入档案的学生'
 $('#count').textContent=Array.from(text).length+' 字'
 $('#saveBtn').disabled=!seat||!text.trim()||!!edit.op
}
function endSpeech(){
 const op=edit?.op
 if(op){edit.op=null;op.abort()}
 if($('#voiceSlot'))$('#voiceSlot').innerHTML=btn('voice','语音输入','txt','mic')
 if(edit){$('#memo').readOnly=false;parseNote()}
}
function listen(){
 if(!canSpeak()||!edit||edit.op)return
 modal('语音输入','<p>浏览器可能把语音发送到其听写服务。请勿口述学生姓名或其他隐私信息，也可以直接输入文字。</p>','开始听写',()=>{
  closeBox()
  const state=edit,old=$('#memo').value
  try{
   const Engine=window.SpeechRecognition||window.webkitSpeechRecognition
   const op=state.op=new Engine()
   op.lang='zh-CN';op.interimResults=false;op.continuous=false
   op.onresult=e=>{if(edit?.op===op){$('#memo').value=(old+(old?'\n':'')+Array.from(e.results,r=>r[0].transcript).join('')).slice(0,4000);parseNote()}}
   op.onerror=()=>{if(edit?.op===op)$('#noteError').textContent='听写未完成，可使用键盘输入或系统听写。'}
   op.onend=()=>{if(edit?.op===op)endSpeech()}
   $('#memo').readOnly=true;$('#voiceSlot').innerHTML=btn('stop','结束听写','txt','stop')
   $('#noteError').textContent='';parseNote();op.start()
  }catch{endSpeech();showError('本机暂不支持听写，请直接输入。')}
 })
}
function leaveNote(){
 endSpeech();edit=null;closeBox();$('#editor').hidden=true;$('#editor').innerHTML=''
 root.inert=false;updateState()
}
function cancelNote(){
 if(!edit)return
 if(edit.op||edit.touched||$('#memo').value!==edit.initial)
  return modal('放弃未保存的内容？','<p>已保存的记录不会改变。</p>','放弃修改',leaveNote,btn('close','继续编辑','ghost'))
 leaveNote()
}
function saveRecord(){
 if(!edit||$('#saveBtn').disabled)return
 const {s,record}=edit,text=$('#memo').value.trim(),d=$('#recordDay').value,type=$('#kind').value
 if(!d||d>stamp())return showError('请选择今天或更早的日期。')
 const id=record?.id||uid()
 const r={id,s,text,date:d,type,at:record?.at||clockTime()}
 if(!commit(()=>{
  if(!record)D.notes.unshift(r)
  else{
   if(s!==record.s||record.text!==text||d!==record.date||record.type!==type){
    if(s!==record.s)detach(id)
    else{
     for(const t of D.tasks)if(t.resultId===id){t.result=text;delete t.aiReview}
     if(D.verify[s]?.refs?.includes(id)){delete D.verify[s];delete D.plans[s]}
    }
    D.notes[D.notes.findIndex(x=>x.id===id)]=r
   }
  }
 }))return
 leaveNote()
 if(page==='student')go('student',s,'archive',id);else draw()
 toast('已记入'+names[s]+'的档案','record:'+id,'查看');celebrate()
}
function searchStudent(pick=false){
 modal(pick?'选择学生':'查找学生',field('q','','search','placeholder="姓名或学号" aria-label="查找学生"')+'<div id="choices" class="scroll">'+roster('',pick?'choose':'kid')+'</div>')
 $('#q').dataset.mode=pick?'choose':'kid';$('#q').focus()
}

