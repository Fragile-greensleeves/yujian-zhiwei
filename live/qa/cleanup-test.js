// Evaluate after cleanLegacy is loaded. All inputs are synthetic and local to this IIFE.
(()=>{
  const log=[],failures=[]
  function run(name,test){
    try{test();log.push(name)}
    catch(error){failures.push({name,error:String(error.message||error)})}
  }
  function assert(ok,message){if(!ok)throw Error(message)}
  const stable=value=>JSON.stringify(value,(_,v)=>{
    if(!v||Array.isArray(v)||typeof v!=='object')return v
    return Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]]))
  })
  const text='设计一幅《秋日校园》，色彩非常明亮。'
  const target={id:'test-note-8',s:8,date:25,at:'16:50',type:'教师观察',text}
  const note=(id,patch)=>({...target,id,...patch})
  const keep=[
    note('different-last-word',{text:text.replace('亮','媚')}),
    note('another-student',{s:6}),
    note('another-date',{date:24}),
    note('another-time',{at:'16:51'}),
    note('cheng',{at:'15:20',text:'小城画了一张草图，帮同桌看懂了题意。'}),
    note('test-note-81',{text:'课间主动整理了图书角。'}),
    note('song-only',{text:'设计一幅《秋日校园》。'}),
    note('another-ending',{text:'设计一幅《秋日校园》，天空有白云。'}),
    note('longer-ending',{text:'设计一幅《秋日校园》，色彩非常有层次。'}),
    note('another-song',{text:'设计一幅《春日校园》，色彩非常明亮。'}),
    note('with-context',{text:'课后回忆：'+text}),
    note('with-followup',{text:text+'之后主动邀请同学作画。'})
  ]
  function data(notes){
    const task={s:8,date:27,time:'12:30',title:'回看课堂活动',done:false,plan:false}
    return {
      notes,tasks:[
        {...task,id:1,ref:target.id,extra:{ref:target.id}},
        {...task,id:2,ref:'test-note-81'},
        {...task,id:3,ref:'cheng'},
        {...task,id:4,done:true,result:text,ref:target.id},
        {...task,id:5,ref:''},
        {...task,id:6}
      ],
      dismiss:[1,8],span:14,ai:false,verify:{8:{note:text}},
      plan:{8:{name:'课堂分享'}},extra:{ref:target.id,notes:[target]}
    }
  }
  function verify(message){
    const raw=JSON.stringify(data([...keep.slice(0,3),{...target,text:message},...keep.slice(3)]))
    const out=cleanLegacy(raw)
    assert(typeof out==='string','返回值应为 JSON 字符串')
    const actual=JSON.parse(out),expected=data(keep)
    assert(stable(actual.notes)===stable(keep),'未精确删除目标，或改动了其他记录及顺序')
    for(const i of [0,3]){
      const task=actual.tasks?.[i]
      assert(task&&(task.ref==null||task.ref===''),'任务 '+(i+1)+' 应保留并解除关联')
      delete task.ref
      delete expected.tasks[i].ref
    }
    assert(stable(actual)===stable(expected),'其他任务、引用或字段被修改')
    assert(cleanLegacy(out)===out,'重复调用未保持结果原样')
  }
  run('原句及两条精确绑定的任务',()=>verify(text))
  run('标点不同',()=>verify(text.replace('。','！')))
  run('全角空白、换行和半角标点',()=>verify('　设计一幅 《秋日校园》,\n色彩非常明亮!  '))
  run('省略标点',()=>verify('设计一幅秋日校园色彩非常明亮'))
  for(const [name,raw] of [
    ['无匹配时逐字保留，含孤立引用',' \n'+JSON.stringify(data(keep),null,2)+'\n'],
    ['空记录列表','{ "notes": [], "tasks": [] }'],
    ['无记录字段','{ "ai": true }'],
    ['记录字段类型无效','{ "notes": "invalid" }'],
    ['JSON 对象不完整','{"notes":['],
    ['空字符串',''],
    ['JSON 空值',' null '],
    ['非对象 JSON',' [1,2,3] ']
  ])run(name,()=>assert(cleanLegacy(raw)===raw,'原字符串发生变化'))
  return JSON.stringify({passed:log.length,failed:failures.length,log,failures})
})()
