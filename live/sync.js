// A connection lives only in this tab. The standalone files never contact a server.
const classSync = (() => {
  const allowed = location.protocol==='https:' ||
    (location.protocol==='http:' && ['localhost','127.0.0.1','[::1]'].includes(location.hostname))
  let current=null,reviewing=null
  const messages={
    401:'同步口令无效，请重新连接。',403:'请从班级服务的正式地址打开页面。',
    404:'本站尚未配置班级同步。',409:'另一端已有更新。已暂停上传，保留本地内容。请先导出本地备份，再查看远端。',
    413:'班级资料超过服务容量，上传已暂停。',invalid:'班级资料格式不匹配，未替换本地内容。'
  }
  const explain=err=>messages[err]||'未能确认同步结果，请检查网络后查看远端。本地内容已保留。'
  function forget(client){
    if(client){client.token='';client.next=null;client.controller?.abort()}
  }
  function disconnect(){
    forget(reviewing);forget(current)
    reviewing=current=null
  }
  $('#dlg').addEventListener('close',()=>{
    if(!$('#dlg').open){forget(reviewing);reviewing=null}
  })
  window.addEventListener('pagehide',()=>{
    if(reviewing||$('#syncToken')||$('#syncStatus'))closeBox()
    disconnect()
  })
  function settings(){
    if(!allowed)return ''
    const status=!current?'':current.error?' · 已暂停':current.busy?' · 上传中':' · 已连接'
    return btn('sync','班级同步'+status,'txt','devices')
  }
  async function request(s,snapshot){
    const ctrl=new AbortController(), timer=setTimeout(()=>ctrl.abort(),15000)
    s.controller=ctrl
    try{
      const headers={Authorization:'Bearer '+s.token,Accept:'application/json'}
      const init={headers,signal:ctrl.signal,mode:'same-origin',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'same-origin'}
      if(snapshot!==undefined){
        headers['Content-Type']='application/json'
        init.method='PUT'
        init.body=JSON.stringify({revision:s.revision,data:JSON.parse(snapshot)})
      }
      const r=await fetch(location.origin+'/api/class',init)
      if(!r.ok)throw r.status
      const info=await r.json()
      if(!Number.isSafeInteger(info?.revision)||info.revision<0)throw 'invalid'
      if(snapshot===undefined){
        if(info.data!==null && !validClass(info.data))throw 'invalid'
      }else if(info.revision<=s.revision)throw 'invalid'
      return info
    }finally{clearTimeout(timer);if(s.controller===ctrl)s.controller=null}
  }
  // One version in flight. Newer saves replace only the waiting snapshot.
  async function push(){
    const s=current
    if(!s || s.error)return
    s.next=JSON.stringify(D)
    if(s.busy)return
    s.busy=true
    try{
      while(s===current && s.next){
        const data=s.next
        s.next=null
        const result=await request(s,data)
        s.revision=result.revision
      }
    }catch(err){
      if(s!==current)return
      s.error=explain(err)
      toast(s.error,'sync','查看')
    }finally{
      s.busy=false
      if(s===current && $('#syncStatus'))open()
    }
  }
  function describe(c){
    return esc(c.className)+' · '+c.names.length+' 人 · '+c.notes.length+' 条记录 · '+c.tasks.length+' 项约定'
  }
  function open(){
    if(!allowed)return
    const s=current
    const intro=s?
      '<div id="syncStatus" class="plainNote">'+describe(D)+'<br>远端版本 '+s.revision+(s.busy?' · 正在上传':'')+'</div>'+
      (s.error?'<p class="error">'+esc(s.error)+'</p>':'<p>本页保存修改后会自动上传。要接收另一端的更新，请先查看远端。</p>')+
      '<button type="button" class="txt" id="syncStop">断开连接</button>':
      label('同步口令',field('syncToken','','password','autocomplete="off" spellcheck="false" autocapitalize="none" placeholder="输入班级服务口令"'))+
      '<p class="small">只向 '+esc(location.host)+' 发送口令。先查看班级信息，确认后才会传送本机资料或替换本地内容。刷新或关闭页面后须重新连接。</p>'
    present('班级同步',intro,'查看远端',async active=>{
      const input=$('#syncToken'),token=s?s.token:input.value.trim()
      if(!token||/\s/.test(token)){$('#err').textContent='请输入有效的同步口令。';return}
      if(input)input.value=''
      forget(reviewing)
      const client=reviewing={token}
      const data=await request(client)
      if(client===reviewing && s===current && !s?.busy && active())preview(client,data)
    },s?.busy)
    if(s)$('#syncStop').onclick=()=>{disconnect();closeBox();toast('已断开同步，本地内容已保留')}
  }
  // Keep late responses out of any dialog the teacher opens in the meantime.
  function present(heading,body,go,job,busy=false){
    const active=()=>ok.isConnected && $('#dlg').open
    modal(heading,body,go,async()=>{
      if(!active()||ok.disabled)return
      ok.disabled=true
      ok.textContent='正在连接…'
      $('#err').textContent=''
      try{await job(active)}
      catch(err){if(active())$('#err').textContent=explain(err)}
      finally{if(active()){ok.disabled=false;ok.textContent=go}}
    })
    const ok=$('#dlg [data-act="ok"]')
    ok.disabled=!!busy
  }
  function preview(client,remote){
    const start=current,local=JSON.stringify(D),empty=remote.data===null
    client.revision=remote.revision
    const details='<div class="plainNote"><b>本机</b><p>'+describe(D)+'</p></div>'+
      '<div class="plainNote"><b>远端 · 版本 '+remote.revision+'</b><p>'+(empty?'尚无班级资料':describe(remote.data))+'</p></div>'
    const warning=empty?'将把本机完整班级资料上传到当前服务。':'接收后，远端资料将替换本机整个班级，未上传的修改会丢失。建议先导出本地备份。'
    present('核对班级资料',details+'<p>'+warning+'</p><small>连接期间，本页保存的修改会自动上传。另一端的更新需手动接收。</small>',empty?'首次上传并连接':'接收并连接',async active=>{
      if(client!==reviewing || start!==current || start?.busy || local!==JSON.stringify(D))return open()
      if(empty){
        if(!validClass(D))throw 'invalid'
        const result=await request(client,local)
        client.revision=result.revision
      }else{
        const fresh=await request(client)
        if(!active()||client!==reviewing||start!==current)return
        if(fresh.revision!==remote.revision || JSON.stringify(fresh.data)!==JSON.stringify(remote.data))return preview(client,fresh)
        if(local!==JSON.stringify(D)||start?.busy)return open()
        if(!adoptClass(remote.data)){
          if(!$('#err').textContent)throw 'invalid'
          return
        }
      }
      if(client!==reviewing || start!==current || (empty&&(!active()||local!==JSON.stringify(D))))return
      reviewing=null
      forget(current)
      current=client
      closeBox()
      toast(empty?'已上传并连接班级':'已接收并连接班级')
    })
  }
  return {settings,open,push,isActive:()=>!!current,disconnect}
})();
