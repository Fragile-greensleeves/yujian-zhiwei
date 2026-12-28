// Local keyword matches link back to two observations. They never stand in for a student's words.
const growth = (() => {
  const topics = [
    [/路线|路标|地图|导览|图示|草图|示意图|画图/, '用图说明', '画图时，哪一步最有意思？', '可能是对这道题或这条路线很熟悉。', '画一张小导览图', '用图标出一条熟悉的路线，自己走一遍，再看看哪里需要修改。', '用三个小图标说明一个步骤', '画出一件熟悉的小事，自己按图试一次。', '哪些地方会主动补充标记？'],
    [/听写|拼写|单词/, '听写和拼写', '从听到写，哪一步最需要时间？', '词语的熟悉程度也会影响书写速度。', '试试自己掌握听写节奏', '选三个熟悉的词，自己决定每次停顿多久，写完再核对。', '做一张单词提示卡', '选一个难记的词，写下有用的拼写提示。', '哪种提示或停顿能让书写更从容？'],
    [/阅读|读书|故事|绘本|小说|章节/, '阅读', '最近读到的哪个片段让你想多停一会儿？', '吸引学生的也可能是某个特定的故事。', '做一张阅读书签', '找出喜欢的片段，在书签上写下一句感受，留给自己。', '为故事画一幅插图', '选一个印象深的场景，画下最想保留的细节。', '会选哪个片段？愿意继续读下去吗？'],
    [/跳绳|篮球|运动|跑步|体育|足球/, '运动', '活动中，你最想再试试哪个环节？', '场地、同伴或当天的精力都可能有影响。', '写下运动小目标', '从熟悉的体育活动里选一项，给自己定一个可调整的小目标。', '画一张动作提示卡', '用自己的话或图画记录一个动作要领。', '什么样的目标更愿意坚持？'],
    [/绘画|画画|画了|色彩|美术|插图|手工/, '绘画和创作', '创作时，你最想多试几种做法的是哪一步？', '也许只是对这次的材料或主题感兴趣。', '给熟悉的物品换个配色', '找一件身边的小物品，试两种配色，自己选喜欢的一种。', '做一张创意小卡', '用手边的材料表达今天印象最深的一件事。', '会主动尝试哪些变化？'],
    [/讨论|分享|小组|合作|帮同|同桌/, '同伴交流', '与同学一起做事时，你觉得哪一步比较自在？', '也可能是这次的同伴或分工比较合适。', '写一张合作提示卡', '选一次熟悉的合作经历，写下希望保留或改变的一个做法。', '整理自己的分工清单', '列出愿意尝试的分工和希望获得的支持。', '希望自己完成哪些事，哪些事愿意一起做？'],
    [/解法|解题|数学|几何|算式|题目/, '解题过程', '碰到新题时，你通常从哪一步开始？', '题目的熟悉程度可能影响这次的表现。', '给一道题写提示', '挑一道熟悉的题，只写第一步提示，再看看能否帮自己想起后面的过程。', '用图表示一道题', '选一道题，把已知条件和问题画在同一张纸上。', '更愿意写步骤还是先画图？']
  ]
  const fallback = [null, '两次经历', '这两件事里，哪一部分让你印象最深？', '两次记录也可能只是碰巧有相似的情境。', '试一次自己选的小任务', '从学生提到的事情里选一小步，留出十分钟按自己的方式尝试。', '做一张想法卡', '画下或写下想再试的一件事，留给自己。', '哪一步想再试？哪里需要支持？']
  const wishes = ['未征询','愿意参与','还想了解','暂不参加']
  const observations = s => list(s).filter(r => r.s === s && r.text.trim() && !/家长|转述|跟进反馈|活动反馈/.test(r.type))
  const sameText = (a,b) => a.text.replace(/[\s，。！？、]/g,'') === b.text.replace(/[\s，。！？、]/g,'')
  const distinct = (a,b) => a && b && a.id !== b.id && a.date !== b.date && !sameText(a,b)

  function clue(s){
    const all = observations(s), saved = D.verify[s] || {}
    const chosen = Array.isArray(saved.refs) ? saved.refs.map(id => all.find(r => r.id === id)) : []
    const stale = chosen.length > 0 && (chosen.length !== 2 || !distinct(...chosen))
    let pair = stale ? [] : chosen
    let theme = fallback
    if (!stale) {
      const candidates = []
      for (const topic of topics) {
        const hits = (pair.length ? pair : all).filter(r => topic[0].test(r.text))
        const match = hits.find(r => distinct(hits[0], r))
        if (match) candidates.push({topic, first:hits[0], second:match})
      }
      const best = candidates.sort((a,b) => all.indexOf(a.first)-all.indexOf(b.first))[0]
      if (best) {
        pair = [best.first, best.second]
        theme = best.topic
      } else if (!pair.length && all.length) theme = topics.find(t => t[0].test(all[0].text)) || fallback
    }
    const ready = pair.length === 2
    const hidden = !!saved.hidden
    const verified = ready && !hidden && !!(chosen.length && saved.words && saved.note)
    const question = ready && saved.aiQuestion || theme[2]
    const title = stale ? '记录有变动，请重新核对' : !all.length ? '还没有直接观察'
      : hidden ? '已收起这条发现' : !ready ? '再听听学生的想法'
      : saved.aiHeadline || assistantAI.brief(saved.aiHypothesis || saved.aiClue) || (theme === fallback ? '这两次经历有关联吗？' : '两次都提到'+theme[1])
    return {all, pair, refs:pair.map(r=>r.id), title, question, ready, verified, hidden, stale, theme}
  }
  function banner(kind,meta,title,subtitle,act=''){
    const iconName = {archive:'book', insight:'spark', plan:'sprout'}[kind]
    return '<div class="hero sky"><div class="copy"><div class="meta">'+I(iconName)+esc(meta)+'</div><h2 title="'+esc(title)+'">'+esc(title)+'</h2>'+
      (act ? btn(act,esc(subtitle),'txt','','right') : '<p>'+esc(subtitle)+'</p>')+'</div>'+cover(kind)+'</div>'
  }
  function evidence(r){
    return '<article class="paper gEvidence"><div class="between"><small>'+esc(date(r.date))+'　'+esc(r.at)+'</small>'+btn('record:'+esc(r.id),'原文','txt','','right')+'</div><b>'+esc(r.type)+'</b><p class="evtext">'+esc(r.text)+'</p></article>'
  }
  function eventCard(r){
    const id = esc(r.id)
    return '<article class="event" id="evt-'+id+'"><div class="between wrap"><small>'+esc(date(r.date))+'　'+esc(r.at)+'</small><small>'+esc(r.type)+'</small></div>'+
      '<div class="paper'+(r.id===focusId?' focusEvent':'')+'"><p class="evtext">'+esc(r.text)+'</p><div class="between wrap gRecordActions">'+
      btn('appoint:'+id,'约下次','txt','cal')+'<div class="row">'+btn('editRecord:'+id,'编辑','txt')+btn('deleteRecord:'+id,'删除','txt gDelete')+'</div></div></div></article>'
  }
  function archive(){
    const records = list(who), next = D.tasks.filter(t => t.s===who && !t.done)
      .sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))[0]
    const top = next ? banner('archive','下一项约定',next.title,date(next.date)+'　'+next.time,'task:'+esc(next.id))
      : records.length ? banner('archive','成长档案','已记下 '+records.length+' 件事','最近一次在'+date(records[0].date)+' '+records[0].at)
      : banner('archive','成长档案','从一件小事开始','记下学生的做法或原话')
    return top+'<div class="heading"><h2>成长记录</h2>'+assistantAI.discover(who)+'</div>'+
      (records.length ? '<div class="timeline">'+records.map(eventCard).join('')+'</div>' : '<div class="paper empty">还没有记录</div>')
  }
  function insights(){
    const c = clue(who), v = D.verify[who] || {}
    const lead = c.verified ? '教师已核对' : c.hidden ? '已收起' : c.ready ? (v.aiClue||v.aiHypothesis?'AI 建议 · 待核实':v.refs ? '教师选取 · 待核实' : '关键词匹配 · 待核实') : '观察提示'
    const summary = c.hidden ? '档案中的原始记录仍会保留' : c.ready ? '来自两个不同日期的记录' :
      !c.all.length ? '先记下一件亲历的事' : '从不同日期里选两件相关的事'
    const refs = c.ready ? c.pair : c.all.slice(0,2)
    const selectable = new Set(c.all.map(r=>r.date)).size>1
    const evidenceBlock = '<section><div class="between wrap"><h2>'+(c.ready?'引用依据':'近期观察')+'</h2>'+
      (selectable ? btn('gPick','选择依据','txt','pencil') : '')+'</div><div class="stack gSources">'+refs.map(evidence).join('')+'</div></section>'
    const hasAI=c.ready&&!c.hidden&&(v.aiHypothesis||v.aiClue)
    let detail
    if (c.hidden) detail = '<h2>已收起这条发现</h2><p>恢复后可以重新核对。</p>'+btn('gRestore','恢复查看','soft')
    else if (!c.ready) detail = '<h2>'+(c.all.length?'可以这样问':'补充观察')+'</h2><p>'+esc(c.all.length?c.question:'可以记下课间、课堂里的具体做法，或一段学生原话。')+'</p>'+
      btn('writeKid',c.all.length?'补记谈话':'写下第一条','action','pencil')
    else if (c.verified) detail = '<h2>核对结果</h2><div><small>学生说</small><p class="evtext">'+esc(v.words)+'</p></div><div><small>我的理解</small><p class="evtext">'+esc(v.note)+'</p></div>'+
      btn('sub:plan','查看培养方案','action','sprout','right')+'<div class="between wrap">'+btn('gVerify','修改核对','txt','pencil')+btn('gHide','暂时收起','txt')+'</div>'
    else if(hasAI)detail='<h2>听听学生怎么说</h2><p>'+esc(c.question)+'</p><div class="row wrap">'+btn('gVerify','核对学生说法','action','chat')+btn('gHide','暂时收起','txt')+'</div>'
    else detail = '<h2>另一种解释</h2><p>'+esc(v.aiAlternative||c.theme[3])+'</p><div class="gQuestion"><small>可以这样问</small><p>'+esc(c.question)+'</p></div>'+
      '<div class="row wrap">'+btn('gVerify','核对学生说法','action','chat')+btn('gHide','暂时收起','txt')+'</div>'
    const controls = c.hidden?'':'<div class="aiStrip">'+assistantAI.discover(who)+(c.ready&&!hasAI?btn('aiInsights:'+who,'AI 深入分析','soft','spark'):'')+'</div>'
    if(hasAI){
      const source=assistantAI.details(v,c.pair)
      return '<div class="aiSaved">'+banner('insight',lead,c.title,summary)+
        '<div class="gGrid section"><section class="stack">'+source+'<div class="between wrap">'+btn('gPick','更换依据','txt','pencil')+btn('aiInsights:'+who,v.aiHypothesis?'重新分析':'AI 深入分析','soft','spark')+'</div></section>'+
        '<section class="panel stack gReview">'+detail+'</section></div>'+controls+'</div>'
    }
    return banner('insight',lead,c.title,summary)+controls+'<div class="gGrid section">'+(refs.length?evidenceBlock:'')+'<section class="panel stack gReview">'+detail+'</section></div>'
  }
  function offer(c,alt=false){
    const t = c.theme
    return {name:t[alt?6:4],activity:t[alt?7:5],goal:'了解学生想怎样尝试这件事。',observe:t[8],will:wishes[0],alt}
  }
  function planFor(c){
    const p = D.plans[who] || {}
    return {...offer(c,!!p.alt),...p}
  }
  function currentTask(){
    const rows = D.tasks.filter(t=> t.s===who && t.plan)
    const pending = rows.find(t=>!t.done)
    if (pending) return pending
    const past = D.plans[who]?.past || []
    return rows.filter(t=>t.done && !past.includes(t.id)).sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time))[0]
  }
  function plans(){
    const c = clue(who), t = currentTask()
    if (!c.verified && !t) return banner('plan','培养方案','先核对学生的想法','确认学生的表达后，再安排活动')+
      '<section class="paper stack section gReview"><h2>从原始记录出发</h2><p>选两次相关经历，问问学生当时的感受。</p>'+btn('sub:insight','查看特质洞察','action','spark','right')+'</section>'
    const p = planFor(c)
    const top = banner('plan',t?(t.done?'已完成':'已安排'):'活动草稿',t?t.title:p.name,t?date(t.date)+'　'+t.time:'按学生的意愿调整活动')
    const rows = [['目标',p.goal],['具体做法',p.activity],['观察点',p.observe]]
    if(p.invite)rows.push(['征询意愿',p.invite],['备选做法',p.fallback])
    if(p.followUp)rows.push(['建议复看时间',p.followUp])
    const activity = t && !D.plans[who] ? '' : '<section class="paper"><div class="between"><h2>'+(p.invite?(t?'AI 辅助活动':'AI 活动草稿'):'活动安排')+'</h2>'+
      (t?'':btn('gEdit','编辑','txt','pencil'))+'</div><ol class="steps">'+rows.map(([k,v],i)=>'<li><i>'+(i+1)+'</i><div><b>'+k+'</b><p class="evtext">'+esc(v)+'</p></div></li>').join('')+
      '</ol><div class="between wrap">'+btn('sub:insight','查看依据','txt','spark')+(t?'':btn('gAlt','换个方式','txt','shuffle'))+'</div></section>'
    let decision
    if (t) decision = '<h2>'+(t.done?'活动回顾':'已加入跟进')+'</h2>'+(t.aiReview?'':'<p class="evtext">'+esc(t.result || date(t.date)+'　'+t.time)+'</p>')+
      (t.done&&t.result?assistantAI.reviewLink(t):'')+btn('task:'+esc(t.id),t.done?'查看约定':'查看并填写结果','action','cal')+(t.done && c.verified ? btn('gNext','拟定下一次活动','txt','plus') : '')
    else {
      const help = p.will==='愿意参与' ? btn('gBook','确认时间并安排','action','cal') : '<small role="status">'+
        (p.will==='暂不参加'?'已记录学生的选择，暂不安排活动。':p.will==='还想了解'?'先聊聊活动内容，暂不安排时间。':'听取学生的选择后，再安排时间。')+'</small>'
      decision = '<h2>学生的意愿</h2><div class="options">'+wishes.map((w,i)=>btn('gWill:'+i,w,'choice'+(p.will===w?' on':''),'',p.will===w?'check':'')).join('')+'</div>'+help
    }
    return top+(!t?'<div class="aiStrip">'+btn('aiPlans:'+who,'AI 生成活动','soft','spark')+'</div>':'')+'<div class="gGrid section">'+activity+'<section class="panel stack gReview" id="gWill">'+decision+'</section></div>'
  }
  function view(){
    const back = '<button type="button" class="row gPerson" data-act="students" aria-label="返回学生列表">'+I('left')+avatar(who)+
      '<div class="personName"><h1>'+esc(names[who])+'</h1><small>学号 '+esc(code(who))+'</small></div></button>'
    const nav = '<nav class="seg" aria-label="学生资料">'+[['archive','学生档案'],['insight','特质洞察'],['plan','培养方案']].map(([key,title])=>btn('sub:'+key,title,tab===key?'selected':'')).join('')+'</nav>'
    return '<div class="growth"><header class="between headStudent">'+back+nav+btn('writeKid','记一条','pill','pencil')+
      '</header>'+(tab==='insight'?insights():tab==='plan'?plans():archive())+'</div>'
  }

  function update(verification,plan,notice=''){
    const oldReview = D.verify[who], oldPlan = D.plans[who]
    const place = $('.growth')?.closest('.work,.phoneScroll')
    const offset = place?.scrollTop ?? window.scrollY
    function assign(obj,data){if (data) obj[who]=data; else delete obj[who]}
    assign(D.verify,verification)
    assign(D.plans,plan)
    if (persist()===false) {
      assign(D.verify,oldReview)
      assign(D.plans,oldPlan)
      if ($('#err')) $('#err').textContent='保存失败，请检查本地存储。'
      return
    }
    closeBox()
    draw()
    const panel = $('.growth')?.closest('.work,.phoneScroll')
    if (panel) panel.scrollTop = offset
    else window.scrollTo(0,offset)
    if (notice) toast(notice)
  }
  function pick(c){
    const selected = new Set(c.refs)
    const choices = c.all.map((r,i)=>'<label class="gSource"><input type="checkbox" value="'+i+'" '+(selected.has(r.id)?'checked':'')+'><span><small>'+esc(date(r.date))+'　'+esc(r.type)+'</small><span class="evtext">'+esc(r.text)+'</span></span></label>').join('')
    modal('选择引用依据','<small>勾选不同日期的两次相关经历。更换依据后需要重新核对。</small><div class="scroll">'+choices+'</div>','使用这两条',()=>{
      const rows = $$('.gSource input:checked').map(input=>c.all[+input.value])
      if (rows.length!==2 || !distinct(...rows)) {
        $('#err').textContent='请选择两条日期不同、内容不同的记录。'
        return
      }
      if (rows.every(r=>selected.has(r.id))) return closeBox()
      update({refs:rows.map(r=>r.id)},currentTask() ? D.plans[who] : {past:D.plans[who]?.past || []},'已更新依据')
    })
  }
  function verify(c,v){
    const area = (id,val,hint)=>'<textarea id="'+id+'" rows="3" maxlength="450" placeholder="'+esc(hint)+'">'+esc(val||'')+'</textarea>'
    modal('核对学生说法','<div class="plainNote">'+esc(c.question)+'</div>'+label('学生自己的表达',area('words',v.words,'保留学生的原意，包括不同看法'))+
      label('我的理解',area('judgement',v.note,'写下这次谈话带来的新理解')),'确认核对',()=>{
        const words=$('#words').value.trim(), note=$('#judgement').value.trim()
        if (!words || !note) {$('#err').textContent='请补全学生的表达和你的理解。';return}
        const next = currentTask() ? D.plans[who] : {...planFor(c),will:wishes[0]}
        const checked={...v,refs:c.refs,words,note,hidden:false}
        if(v.words&&(v.words!==words||v.note!==note)){
          assistantAI.clearAnalysis(checked)
        }
        update(checked,next,'已保存核对结果')
      })
  }
  function edit(p){
    const input = (key)=>'<textarea id="g-'+key+'" rows="2" maxlength="300">'+esc(p[key])+'</textarea>'
    modal('编辑活动',label('活动名称',field('g-name',p.name,'text','maxlength="40"'))+
      label('目标',input('goal'))+label('具体做法',input('activity'))+label('观察点',input('observe'))+
      '<small>调整活动后，需要再次征询学生的意愿。</small>','保存草稿',()=>{
        const draft={...p}
        for (const key of ['name','goal','activity','observe']) {
          draft[key]=$('#g-'+key).value.trim()
          if (!draft[key]) {$('#err').textContent='请填写完整的活动安排。';return}
        }
        if (['name','goal','activity','observe'].every(k=>p[k]===draft[k])) return closeBox()
        update(D.verify[who],{...draft,will:wishes[0]},'已更新活动')
      })
  }
  function act(action,arg){
    const c = clue(who), v = D.verify[who] || {}, p = planFor(c), t = currentTask()
    if (action==='gPick') return pick(c)
    if (action==='gHide') return update({...v,refs:c.refs,hidden:true},t?D.plans[who]:{...p,will:wishes[0]})
    if (action==='gRestore') return update({...v,hidden:false},D.plans[who])
    if (action==='gVerify' && c.ready && !c.hidden) return verify(c,v)
    if (!c.verified) return
    if (action==='gNext' && t?.done) return update(v,{...offer(c),past:D.tasks.filter(row=>row.plan && row.s===who && row.done).map(row=>row.id)})
    if (t) return
    if (action==='gEdit') return edit(p)
    if (action==='gAlt') return update(v,{...offer(c,!p.alt),past:p.past || []},'已更换活动，请重新征询意愿')
    if (action==='gWill' && wishes[+arg]) return update(v,{...p,will:wishes[+arg]})
    if (action==='gBook' && p.will===wishes[1]) {
      agenda(who,'',true,'',undefined,p.name)
    }
  }
  return {clue,view,act}
})()
function growthClue(s){ return growth.clue(s) }
function growthView(){ return growth.view() }
function growthAction(action,arg){ return growth.act(action,arg) }
