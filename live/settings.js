
function settings(){
 modal('班级与设置',
   '<div class="between wrap"><div class="grow"><h3>'+esc(D.className)+'</h3><small>'+names.length+' 位学生 · '+esc(D.teacher)+(D.example?' · 示例班级':'')+'</small></div>'+btn('profile','编辑','txt','pencil')+'</div>'+
   label('少记录提醒','<select id="span">'+[7,14,21,30].map(n=>'<option value="'+n+'" '+(D.span===n?'selected':'')+'>近 '+n+' 天</option>').join('')+'</select>')+petSettings()+
   '<div class="stack tools">'+btn('newClass','建立自己的班级','txt','users','right')+btn('export','导出班级备份','txt','down')+btn('import','从备份恢复','txt','file')+btn('aiSettings','DeepSeek AI','txt','spark','right')+classSync.settings()+btn('privacy','隐私遮挡','txt','eyeoff')+'</div>'+
   '<small>'+(classSync.isActive()?'班级同步已连接。':'数据保存在当前浏览器。更换设备前请导出备份。')+'备份含班级原文，请妥善保管。</small>','完成',()=>{
    const span=+$('#span').value
    if(span!==D.span&&!commit(()=>D.span=span))return
    closeBox();draw()
   })
}
function profileForm(fresh=false){
 const fields=label('班级名称',field('className',fresh?'':D.className,'text','maxlength="32" placeholder="例如 七年级（1）班"'))+
 label('老师称呼',field('teacher',D.teacher,'text','maxlength="20"'))+label('学生名单，每行一人','<textarea id="classNames" rows="6" placeholder="按学号顺序填写">'+(fresh?'':esc(names.join('\n')))+'</textarea>')
 modal(fresh?'建立班级':'编辑班级',fields+'<small>'+(fresh?'确认后将用空白档案替换当前班级。需要保留当前记录，请先导出备份。':'按行号保留原有档案。请勿调换顺序，可在末尾添加学生。')+'</small>',fresh?'核对名单':'保存',()=>{
   const cls=$('#className').value.trim(),teacher=$('#teacher').value.trim(),rows=$('#classNames').value.trim().split(/\r?\n/).map(s=>s.trim())
   if(!cls||!teacher||rows.some(s=>!s||s.length>24)||rows.length>250)return showError('请填写班级、老师与 1 至 250 位学生，每行一个姓名，最多 24 字。')
   if(fresh){
     const data=emptyClass(cls,teacher,rows)
     return confirmReplace(data,'建立班级')
   }
   if(rows.length<names.length)return showError('请保留原有学号对应的行，避免档案错位。')
   if(!commit(()=>{D.className=cls;D.teacher=teacher;D.names=rows}))return
   names=D.names;closeBox();draw();toast('已更新班级')
 })
}
function confirmReplace(data,action){
 if(classSync.isActive())return modal('请先断开同步','<p>在班级同步里断开连接后，再更换本地班级。</p>','管理同步',()=>classSync.open())
 modal('确认'+action+'？','<p>'+esc(data.className)+' · '+data.names.length+' 位学生 · '+data.notes.length+' 条记录</p><p>将替换当前浏览器中的「'+esc(D.className)+'」。现有记录不会自动转入。</p>'+btn('export','先导出当前备份','txt','down'),'确认替换',()=>{
  if(adoptClass(data))toast('已切换班级')
 })
}
function backup(){
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(D)],{type:'application/json'}))
 a.href=url;a.download='育见知微-班级备份-'+stamp()+'.json';document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
}
async function restore(input){
 const file=input.files[0];input.value=''
 if(!file)return
 try{
  if(file.size>4194304)throw Error()
  const data=JSON.parse(await file.text())
  if(!validClass(data))throw Error()
  confirmReplace(data,'恢复备份')
 }catch{showError('无法读取文件。请选用本产品导出的班级备份，大小不超过 4 MB。')}
}
function privacy(){
 if(edit)return
 closeBox();$('#toast').className=''
 if($('.private'))return
 document.body.insertAdjacentHTML('beforeend','<div class="private"><div class="paper stack">'+I('eyeoff')+'<h2>隐私遮挡已开启</h2>'+btn('reveal','回到工作台','action')+'</div></div>')
 root.inert=true;$('.private button').focus()
}

