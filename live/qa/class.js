
(()=>{
 const log=[],issues=[]
 const check=(v,n)=>{if(!v)throw Error(n);log.push(n)}
 const act=dispatch
 try{
   act('settings');check(!!$('#span'),'班级设置')
   act('newClass');$('#className').value='新班级';$('#teacher').value='陈老师';$('#classNames').value='小林\n小禾\n林晨\n林晨'
   act('ok');check($('#dlg').open&&D.example,'二次确认')
   act('ok');check(!D.example&&D.notes.length===0&&D.tasks.length===0&&names.length===4,'新班级无示例记录')
   act('write');$('#memo').value='林晨分享了一幅画';parseNote();check($('#saveBtn').disabled,'同名学生要确认')
   act('choose:3');act('save');check(list(3).length===1&&!list(2).length,'同名准确入档')
   act('tasks');act('newTask');$('#subject').value='回访';$('#apptKid').value='2';$('#apptDay').value=shiftDay(2);act('ok')
   check(D.tasks.length===1&&D.tasks[0].s===2,'新建约定')
   act('discardTask:'+D.tasks[0].id);act('ok');check(!D.tasks.length,'取消约定')
   act('settings');act('profile');$('#classNames').value='小林\n小禾\n林晨\n林晨\n小叶';act('ok')
   check(names.length===5&&list(3).length===1,'增补学生时原档案保留')
   check(validClass(JSON.parse(localStorage.getItem(dataKey)))&&!validClass({...D,notes:[{s:0,date:stamp(),at:'12:00',text:'a',type:'b',id:'a" onclick=x'}]}),'备份数据校验')
   const copy=JSON.parse(JSON.stringify(D))
   act('record:'+D.notes[0].id);act('deleteRecord:'+D.notes[0].id);act('ok')
   check(!D.notes.length,'完整删除')
   confirmReplace(copy,'恢复备份');act('ok');check(D.notes.length===1&&list(3).length===1,'备份恢复')
   check(!classSync.settings(),'本地文件不连接网络')
 }catch(e){issues.push(String(e))}
 return JSON.stringify({log,issues})
})()

