// Cloud edition. Keep the classroom in this authenticated page, not shared origin storage.
const classSync=(()=>{
 const endpoint='__ENDPOINT__'
 let token='',revision=0,uploading=false,reading=false,dirty=false,conflict=false,lastError='',timer=0,failures=0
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
   const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer __PUBLIC__'},body:JSON.stringify({action,token,payload}),cache:'no-store',credentials:'omit',redirect:'error',signal:abort.signal})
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
  if(token&&!conflict)timer=setTimeout(refresh,Math.min(60000,6000*Math.pow(2,failures)))
 }
 function push(){
  if(!token)return
  dirty=true;status();flush()
 }
 async function flush(){
  if(!dirty||uploading||conflict||!token)return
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
  if(!token||conflict||reading)return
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
  const warning=dirty?'本页有改动尚未上传，请保留页面或导出备份。':'两端共用同一班级，保存后自动上传。另一端空闲时每 6 秒检查一次更新。'
  modal('班级同步','<b>'+esc(D.className)+' · 版本 '+revision+'</b><p>'+esc(lastError)+'</p><p>'+warning+'</p>'+btn('export','导出当前备份','soft','down')+
   (dirty||uploading?'':btn('cloudExit','退出登录','ghost')),conflict?'查看云端版本':dirty?'重试上传':'立即同步',async()=>{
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
 async function login(){
  const el=$('#cloudCode'),ok=$('#cloudEnter'),err=$('#cloudMsg')
  if(ok.disabled)return
  const value=el.value.trim()
  if(!value||/^sk-/i.test(value)){err.textContent='请输入育见知微专用口令。';return}
  token=value;ok.disabled=true;ok.textContent='正在连接…';err.textContent=''
  try{
   let r=await send('read')
   if(r.revision===0&&r.data===null){
    const data=exampleClass()
    try{r={...await send('save',{revision:0,data}),data}}catch(e){if(e.code!==409)throw e;r=await send('read')}
   }
   check(r)
   el.value='';$('#loginGate').remove()
   mountPet();apply(r);status();schedule()
  }catch(e){token='';err.textContent=e.message;ok.disabled=false;ok.textContent='进入班级'}
 }
 function start(){
  root.innerHTML='<div id="loginGate"><form id="cloudForm"><div class="sproutLogo">'+leafArt+'</div><h1>育见 · 知微</h1><p>同一个班级，手机和电脑同步更新</p><label><span>班级口令</span><input type="password" autocomplete="current-password" autocapitalize="none" spellcheck="false" id="cloudCode" required placeholder="输入私人口令"></label><button id="cloudEnter" class="action full" type="submit">进入班级</button><div role="alert" class="error" id="cloudMsg"></div><small>仅向授权教师开放。公用设备使用后请退出登录。</small></form></div>'
  $('#cloudForm').onsubmit=e=>{e.preventDefault();login()}
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&token)refresh()})
  window.addEventListener('online',refresh)
  window.addEventListener('beforeunload',e=>{if(dirty||uploading||edit){e.preventDefault();e.returnValue=''}})
  window.addEventListener('pageshow',e=>{if(e.persisted&&!dirty)location.reload()})
 }
 function settings(){return btn('sync','班级同步','txt','devices')}
 return {push,refresh,open,start,settings,send,status,isActive:()=>!!token,disconnect:()=>location.reload()}
})()
