// Inject into an isolated file-backed WKWebView with its own non-persistent data store.
// All changes use the application's controls and are rolled back after the run.
(()=>{
  const log=[],issues=[], q=(selector)=>document.querySelector(selector)
  const all=(selector)=>[...document.querySelectorAll(selector)]
  const check=(ok,name)=>{if(!ok)throw Error(name);log.push(name)}
  const act=name=>dispatch(name)
  const has=name=>!!q('#root [data-act="'+name+'"]')
  const click=name=>{
    const el=q((q('#dlg')?.open?'#dlg ':'#root ')+'[data-act="'+name+'"]')
    if(!el || el.disabled)throw Error('无法操作 '+name)
    el.click()
  }
  const input=(selector,text)=>{
    const el=q(selector)
    if(!el)throw Error('缺少 '+selector)
    el.value=text
    el.dispatchEvent(new Event('input',{bubbles:true}))
    el.dispatchEvent(new Event('change',{bubbles:true}))
    if(el.value!==text)throw Error('未能输入 '+selector)
  }
  const saved=()=>JSON.parse(localStorage.getItem(dataKey))
  const day=n=>{
    const d=new Date()
    d.setHours(12,0,0,0)
    d.setDate(d.getDate()+n)
    return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
  }
  const fit=key=>{
    for(const el of all('#root,.phoneScroll,.work,.hero,.growth,.headStudent,.gGrid,.timeline,.event,.sheet,#dlg[open]')){
      if(el.clientWidth>0&&el.scrollWidth>el.clientWidth+3)issues.push(key+' · '+(el.id||el.className)+' 横向溢出 '+(el.scrollWidth-el.clientWidth))
    }
    if(q('#switch,.topNav,.deviceStage,[data-act^="view:"],[data-act="goPhone"]'))issues.push(key+' · 残留原型导航')
  }
  const commitNote=()=>{
    const btn=q('#saveBtn')
    if(!btn||btn.disabled)throw Error('记录不可保存')
    btn.click()
  }
  let initial,stage='初始化'
  try{
    if(!D.example||location.protocol!=='file:'||D.names[1]!=='小林'||D.names[6]!=='小禾'||!D.notes.some(r=>r.id==='cheng')){
      throw Error('仅限本地独立测试会话中的初始示例班')
    }
    initial=JSON.stringify(D)
    const original=JSON.parse(initial)
    const originalNotesIntact=()=>original.notes.every(r=>JSON.stringify(D.notes.find(x=>x.id===r.id))===JSON.stringify(r))
    const count=D.notes.length,taskCount=D.tasks.length
    act('today')
    check(!q('#switch,.topNav,.deviceStage,[data-act^="view:"],[data-act="goPhone"]') && !/交互原型|重置演示|手机预览/.test(q('#root').innerText),(mobile?'手机':'电脑')+'独立首页')
    check(has('record:cheng')&&list(8).some(r=>r.id==='cheng'&&r.text.includes('草图')),'保留小城原有观察')
    check(q('#root .hero.lake')&&!q('#root .hero.lake .cover .sun'),'湖畔封面')
    check(mobile ? q('.phoneScroll .hero .pet')&&!q('.appShell,#companion') :
      q('.appShell')&&q('#companion #leafHandle')&&!q('.hero .pet,.phoneScroll'),'仅渲染本端布局和对应小叶')
    fit('首页')
    stage='学生列表'
    act('students')
    const seats=new Set(all('#root [data-act^="kid:"]').map(b=>+b.dataset.act.split(':')[1]))
    check(seats.size===names.length&&seats.has(6)&&seats.has(47),'学生列表按唯一编号展示')
    fit('学生')
    input('#filter','林晨')
    check(all('#roster [data-act^="kid:"]').length===2&&q('#roster [data-act="kid:46"]')&&q('#roster [data-act="kid:47"]'),'同名学生按编号分开')
    input('#filter','')
    act('kid:6')
    check(who===6&&!!q('#root .growth')&&list(6).every(r=>document.getElementById('evt-'+r.id)),'打开小禾档案')
    fit('档案')
    stage='新建记录'
    act('today');act('write')
    check(!!q('#memo')&&q('#saveBtn').disabled,'空记录不可保存')
    const memo='小禾把三个单词分开练习。', changed='小禾比较了三个词的拼写，再按自己的节奏写了一遍。'
    input('#memo',memo)
    act('choose:6')
    input('#recordDay',day(-4))
    fit('随手记')
    commitNote()
    const row=list(6).find(r=>r.text===memo)
    check(row&&row.date===day(-4)&&D.notes.length===count+1&&saved().notes.some(r=>r.id===row.id&&r.s===6),'指定学生、补记日期并写入本机')
    const id=row.id
    stage='编辑记录'
    act('record:'+id)
    check(who===6&&!!document.getElementById('evt-'+id)&&has('editRecord:'+id),'定位已保存原文')
    click('editRecord:'+id)
    check(q('#memo')?.value===memo&&q('#recordDay')?.value===day(-4),'编辑时保留原文和日期')
    input('#memo',changed);commitNote()
    check(D.notes.length===count+1&&list(6).some(r=>r.id===id&&r.text===changed)&&!saved().notes.some(r=>r.text===memo),'编辑原条目且不产生副本')
    stage='逐条删除'
    act('record:'+id)
    click('deleteRecord:'+id)
    check(q('#dlg').open&&q('#dlg').textContent.includes(changed),'删除前核对原文')
    act('close')
    check(list(6).some(r=>r.id===id),'取消后仍保留条目')
    click('deleteRecord:'+id);click('ok')
    check(!list(6).some(r=>r.id===id)&&!document.getElementById('evt-'+id)&&!JSON.stringify(saved()).includes(changed),'删除后档案及本机均无该条目')
    check(D.notes.length===count&&originalNotesIntact(),'其他学生和同一学生的其余记录完整')
    stage='跨日观察'
    act('kid:1');click('sub:insight')
    check(!growthClue(1).ready&&!has('gVerify'),'单次观察不推断兴趣')
    click('writeKid')
    input('#memo','小林说自己愿意再画一次路线图，让别人一看就明白。')
    check(q('#recordDay')?.value===day(0),'默认使用本地真实日期')
    commitNote()
    act('kid:1');click('sub:insight')
    const clue=growthClue(1)
    check(clue.ready&&!clue.verified&&clue.refs.length===2&&new Set(clue.pair.map(r=>r.date)).size===2&&clue.pair.every(r=>r.s===1&&has('record:'+r.id)),'两次不同日期的原文均可追溯')
    fit('洞察')
    stage='核对学生说法'
    click('gVerify')
    input('#words','我想让看图的人自己找到路。')
    input('#judgement','再观察图示能否帮助同伴理解。')
    click('ok')
    check(growthClue(1).verified&&!growthClue(6).verified&&saved().verify[1].refs.length===2,'核对结果只写入当前学生')
    click('sub:plan')
    stage='征询意愿'
    check(!has('gBook')&&D.tasks.length===taskCount,'草稿不创建约定')
    click('gWill:3')
    check(D.plans[1].will==='暂不参加'&&!has('gBook')&&D.tasks.length===taskCount,'拒绝参与不排期')
    click('gWill:1')
    check(has('gBook')&&D.tasks.length===taskCount,'学生同意后仍需教师确认')
    fit('培养方案')
    stage='活动排期'
    click('gBook')
    check(q('#dlg').open&&q('#subject')?.value===D.plans[1].name,'约定沿用活动内容')
    input('#apptDay',day(3));input('#at','14:35')
    click('ok')
    const created=D.tasks.find(t=>t.plan&&t.s===1)
    check(created&&!created.done&&created.date===day(3)&&created.time==='14:35'&&D.tasks.length===taskCount+1,'确认后仅新增一条活动')
    act('tasks')
    check(has('task:'+created.id),'跟进页显示新约定')
    fit('跟进')
    stage='改期'
    act('reschedule:'+created.id)
    input('#apptDay',day(4));input('#at','15:40');click('ok')
    check(saved().tasks.some(t=>t.id===created.id&&t.date===day(4)&&t.time==='15:40')&&D.tasks.length===taskCount+1,'跨日改期不重复创建')
    stage='完成并归档'
    act('task:'+created.id)
    if(!q('#result'))click('ok')
    const feedback='同伴按图找到了图书馆，学生想补充楼层标记。'
    input('#result',feedback);click('ok')
    check(D.tasks.find(t=>t.id===created.id)?.done&&list(1).some(r=>r.text.includes(feedback)),'活动结果回到同一学生档案')
    check(originalNotesIntact()&&JSON.stringify(saved())===JSON.stringify(D),'原始记录完整，本机状态一致')
    stage='回收引用'
    const source=clue.pair.find(r=>r.id!=='f')
    act('record:'+source.id)
    click('deleteRecord:'+source.id);click('ok')
    check(!D.verify[1]&&!D.plans[1]&&!growthClue(1).verified&&D.tasks.some(t=>t.id===created.id&&t.done),'删除依据清除派生判断并保留历史约定')
  } catch(e) {
    issues.push(stage+' · '+String(e.message||e)+' · '+(q('#err')?.textContent||q('#noteError')?.textContent||q('#toast')?.textContent||''))
  } finally {
    if(initial){
      try{
        if(q('#dlg').open)act('close')
        D=JSON.parse(initial);names=D.names
        if(!writeLocal(D))issues.push('未能还原隔离测试数据')
        act('today')
      }catch(e){issues.push('还原测试环境 · '+String(e.message||e))}
    }
  }
  return JSON.stringify({log,issues})
})()
