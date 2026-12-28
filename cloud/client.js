// Cloud edition. Keep the classroom in this authenticated page, not shared origin storage.
const classSync=(()=>{
 const endpoint='__ENDPOINT__'
 let active=false,revision=0,uploading=false,reading=false,dirty=false,conflict=false,lastError='',timer=0,failures=0
 const indicator=()=>document.getElementById('cloudStatus')
 function status(){
  const el=indicator()
  if(!el)return
  el.textContent=conflict?'同步冲突 · 查看':lastError?'同步中断 · 查看':uploading||dirty?'同步中…':'已同步'
  el.classList.toggle('warning',!!lastError||conflict)
 }
 function problem(err){
  if(err.code===409)conflict=true
  const prev=lastError
  lastError=conflict?'另一端也有改动，已保留当前页面，未覆盖云端。':err.message||'网络不可用，稍后重试。'
  if(prev!==lastError)toast(lastError,'sync','查看')
  status()
 }
 async function send(action,payload={},signal){
  const abort=new AbortController(),timeout=setTimeout(()=>abort.abort(),24000)
  const cancel=()=>abort.abort()
  signal?.addEventListener('abort',cancel,{once:true})
  try{
   const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer __PUBLIC__'},body:JSON.stringify({action,demo:true,payload}),cache:'no-store',credentials:'omit',redirect:'error',signal:abort.signal})
   const data=await response.json()
   if(!response.ok||data.error)throw Object.assign(new Error(data.error||'云服务连接失败，请重试。'),{code:response.status})
   return data
  }catch(e){
   if(e.code&&e.name==='Error')throw e
   throw new Error('暂时无法连接云端，请检查网络。')
  }finally{clearTimeout(timeout);signal?.removeEventListener('abort',cancel)}
 }
 function schedule(){
  clearTimeout(timer)
  if(active&&!conflict)timer=setTimeout(refresh,Math.min(60000,6000*Math.pow(2,failures)))
 }
 function push(){
  if(!active)return
  dirty=true;status();flush()
 }
 async function flush(){
  if(!dirty||uploading||conflict||!active)return
  uploading=true
  try{
   while(dirty){
    const sent=snapshot
    const r=await send('save',{revision,data:JSON.parse(sent)})
    if(r.revision!==revision+1)throw Error('版本校验未通过，请重新核对。')
    revision=r.revision;dirty=sent!==snapshot;lastError='';failures=0
   }
  }catch(e){failures++;problem(e)}
  finally{uploading=false;status();schedule()}
 }
 const canApply=()=>!dirty&&!uploading&&!edit&&!dlg.open&&!$('.private')&&!document.hidden
 function check(r){
  if(!Number.isSafeInteger(r.revision)||r.revision<0||!validClass(r.data))throw Error('云端数据格式有误，已停止替换。')
 }
 function apply(r){
  check(r)
  const changedClass=r.data.className!==D.className||JSON.stringify(r.data.names)!==JSON.stringify(names)
  const el=$('.phoneScroll,.work'),top=el?.scrollTop||0
  D=r.data;names=D.names;snapshot=JSON.stringify(D);revision=r.revision
  if(changedClass){historySeats=[];filter='';who=0;page='today';tab='archive'}
  draw()
  const next=$('.phoneScroll,.work')
  if(next&&!changedClass)next.scrollTop=top
 }
 async function refresh(){
  if(!active||conflict||reading)return
  if(dirty)return flush()
  if(!canApply())return schedule()
  reading=true
  try{
   const seen=revision,r=await send('read',{revision:seen})
   if(seen!==revision||!canApply())return
   if(r.revision>revision){apply(r);toast('已同步另一端的更新')}
   else if(r.revision!==revision)throw Error('云端版本异常，请导出备份后核对。')
   failures=0;lastError=''
  }catch(e){failures++;problem(e)}
  finally{reading=false;status();schedule()}
 }
 function open(){
  const warning=dirty?'本页有改动尚未上传，请保留页面或导出备份。':'持有链接的人可查看和编辑班级记录。另一端空闲时每 6 秒检查一次更新。'
  modal('班级同步','<b>'+esc(D.className)+' · 版本 '+revision+'</b><p>'+esc(lastError)+'</p><p>'+warning+'</p>'+btn('export','导出当前备份','soft','down'),conflict?'查看云端版本':dirty?'重试上传':'立即同步',async()=>{
    if(!conflict){closeBox();return refresh()}
    try{
     const r=await send('read')
     check(r)
     if(!dlg.open||!conflict)return
     modal('接收云端版本？','<p>'+esc(r.data.className)+' · '+r.data.notes.length+' 条记录 · 版本 '+r.revision+'</p><p>将覆盖本页尚未上传的修改。请先导出当前备份，保留两端内容。</p>'+btn('export','导出当前备份','soft','down'),'接收并替换',()=>{
       closeBox();apply(r);dirty=conflict=false;lastError='';status();schedule()
     })
    }catch(e){showError(e.message)}
   })
 }
 async function connect(){
  root.innerHTML='<div id="classLoad" role="status"><div>'+leafArt+'<h2>育见 · 知微</h2><p>正在同步班级记录…</p></div></div>'
  try{
   let r=await send('read')
   if(r.revision===0&&r.data===null){
    const data=exampleClass()
    try{r={...await send('save',{revision:0,data}),data}}catch(e){if(e.code!==409)throw e;r=await send('read')}
   }
   check(r)
   active=true;mountPet();apply(r);status();schedule()
  }catch(e){
   active=false
   root.innerHTML='<div id="classLoad"><div><h2>暂时无法打开班级</h2><p>'+esc(e.message)+'</p><button type="button" class="action">重新连接</button></div></div>'
   $('#classLoad button').onclick=connect
  }
 }
 function start(){
  connect()
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&active)refresh()})
  window.addEventListener('online',refresh)
  window.addEventListener('beforeunload',e=>{if(dirty||uploading||edit){e.preventDefault();e.returnValue=''}})
  window.addEventListener('pageshow',e=>{if(e.persisted&&!dirty)location.reload()})
 }
 function settings(){return btn('sync','班级同步','txt','devices')}
 return {push,refresh,open,start,settings,send,status,isActive:()=>!!active,disconnect:()=>location.reload()}
})()
