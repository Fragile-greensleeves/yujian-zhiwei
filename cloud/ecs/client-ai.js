 function connect(next=settings){next()}
 function settings(){
  call('status',null,()=>modal('DeepSeek AI',badge('已连接 · '+model)+
   '<p>整理记录、发现成长亮点、深入分析、生成活动和跟进复盘都通过服务器调用 DeepSeek。</p><small>只在确认后发送本次所选材料。共享班级请使用虚构内容，采纳前请与孩子核对。</small>','知道了',closeBox,' '),settings)
 }
 async function call(stage,body,success,retry){
  if(pendingRequest)return
  const op=pendingRequest=new AbortController(),status=stage==='status'
  const [,message,motion]=stages[stage]||['','正在检查服务配置','aiThink']
  set(motion)
  modal('DeepSeek AI','<div class="aiBusy" role="status">'+I('spark')+'<h3>'+message+'</h3><small>可取消等待，原内容会保留。</small></div>'+btn('close','取消等待','ghost'))
  const timer=setTimeout(()=>op.abort(),52000)
  try{
   const response=await fetch('/api/ai/'+stage,{method:status?'GET':'POST',cache:'no-store',credentials:'omit',redirect:'error',signal:op.signal,
    headers:status?{}:{'Content-Type':'application/json'},body:status?undefined:JSON.stringify(body)})
   const payload=await response.json().catch(()=>({}))
   if(op!==pendingRequest)return
   if(response.status===429)throw Error(payload.error||'调用较多，请稍后再试。')
   if(!response.ok||!payload.model||!(status?payload.enabled:payload.result))throw Error(payload.error||'DeepSeek 服务暂不可用，请稍后再试。')
   model=payload.model
   pendingRequest=null
   set(status?'aiConfirm':stage==='clues'&&payload.result.found?'aiFound':'aiConfirm')
   success(payload.result)
  }catch(e){
   if(pendingRequest!==op)return
   pendingRequest=null;set('aiError')
   const text=op.signal.aborted?'等待超时，请稍后再试。':e.name==='Error'?e.message:'未能连接 AI 服务，请检查网络。'
   modal('本次请求未完成',badge('未更改档案')+'<p>'+esc(text)+'</p>',status?'重新检查':'返回材料',retry)
  }finally{clearTimeout(timer)}
 }
 function guidance(v){
  if(!v.aiDirection||!v.aiTry||!v.aiWatch)return ''
  return '<section class="aiGuide">'+box('值得探索的方向',v.aiDirection)+box('下次可以试试',v.aiTry)+box('留意孩子的选择',v.aiWatch)+'</section>'
 }
