 function connect(next=settings){next()}
 function settings(){
  modal('分析与建议',badge('本地分析')+'<p>根据所选记录中的关键词整理事实、对照观察，并提供活动和复盘建议。</p><small>使用本地规则和模板，不调用 DeepSeek。请结合原始记录核对建议。</small>','知道了',closeBox,' ')
 }
 function sample(stage,b){
  if(stage==='organize')return {draft:b.text.trim().replace(/[ \t]+/g,' '),source:b.source,quote:b.text.match(/“([^”]+)”/)?.[1]||'',timeHint:b.text.match(/课间|课后|午休|上课时|放学后/)?.[0]||'',check:'请核对发生时间，分清亲眼所见和他人转述。'}
  if(stage==='review')return {progress:false,change:b.feedback.slice(0,46),revision:'先记录这次选择，不推断长期偏好。',uncertainty:'换一种情境，学生还会作出相同的选择吗？',next:'下次征求意愿后，再尝试一次并比较反馈。'}
  const rows=b.observations
  for(const topic of growth.topics){
   const i=rows.findIndex(r=>topic[0].test(r.text))
   if(i<0)continue
   const j=rows.findIndex(r=>r.day!==rows[i].day&&r.text!==rows[i].text&&topic[0].test(r.text))
   if(j<0)continue
   if(stage==='plans')return plan(topic)
   const excerpt=r=>{const start=Math.max(0,r.text.search(topic[0])-7);return r.text.slice(start,start+20)}
   const title='两次记录都涉及'+topic[1]
   return {found:true,refs:['E'+(i+1),'E'+(j+1)],clue:title,headline:title,question:topic[2],support1:excerpt(rows[i]),support2:excerpt(rows[j]),reason1:'先看这次行为发生的场景。',reason2:'对照另一天的行为，留意有哪些不同。',hypothesis:'可以从「'+topic[1]+'」这个话题开始，听听学生的解释。',alternative:'',alternativeQuote:'',uncertainty:topic[3]}
  }
  if(stage==='plans')return plan(growth.fallback)
  return {found:false,clue:'目前还看不出两次记录的共同点，试试补充另一天的观察。',headline:'暂时没有发现共同主题',hypothesis:'可以补充同类情境中的具体行为。',support1:rows[0].text.slice(0,20),support2:rows[1].text.slice(0,20),reason1:'先保留原始观察。',reason2:'暂不合并解读。',question:'这两次经历中，哪一件印象最深？',uncertainty:'还需要更多观察。',alternative:'',alternativeQuote:''}
  function plan(t){return {name:t[4],activity:t[5],goal:'让学生尝试自己选择的做法。',observe:t[8],invite:'想花五分钟试试吗？也可以以后再说。',fallback:'先听听想法，暂不安排。',followUp:'一周后再问问这次体验。'}}
 }
 async function call(stage,body,success){
  if(pendingRequest)return
  const op=pendingRequest=new AbortController()
  set(stages[stage][2])
  modal(stages[stage][0],'<p>'+stages[stage][1]+'</p>','取消',closeBox,' ')
  await new Promise(ok=>setTimeout(ok,470))
  if(op!==pendingRequest)return
  pendingRequest=null
  const out=sample(stage,body)
  set(stage==='clues'&&out.found?'aiFound':'aiConfirm')
  success(out)
 }
