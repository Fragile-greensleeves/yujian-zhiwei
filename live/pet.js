// The companion survives view changes. It stores only its own display preferences.
const companion = (() => {
  const key = 'yj.leaf.layout.v1'
  const titles = {
    aiWrite:'整理记录中',aiSearch:'对照观察中',aiThink:'正在思考',aiPlan:'正在拟定活动',aiReview:'对照反馈中',aiConfirm:'等你确认',aiFound:'有新的成长发现',aiError:'需要检查连接',
    idle:'小叶在这里', writing:'正在记录', thinking:'查看成长资料', reminder:'待跟进',
    success:'已保存', done:'今天的安排已完成', resting:'休息一下', dragging:'移动小叶'
  }
  const art = `<svg class="leafMarks" viewBox="0 0 34 34" shape-rendering="crispEdges" aria-hidden="true">
    <g class="leafLens" fill="#25483b"><path d="M1 3h2V1h6v2h2v6h-2v2H3V9H1zM9 9h3v2h2v2h-3v-2H9z"/><path fill="#d4ecd8" d="M3 4h1V3h4v1h1v4H8v1H4V8H3z"/><path fill="#fff" d="M4 4h3v1H5v2H4z"/></g>
    <g class="leafBook" fill="#234539"><path d="M6 22h9v1h4v-1h9v9h-8v1h-6v-1H6z"/><path fill="#fff3c6" d="M7 21h7v1h2v8h-2v-1H7zm11 1h2v-1h7v8h-7v1h-2z"/><path fill="#cfb473" d="M9 24h5v1H9zm11 0h5v1h-5z"/><path class="leafPage" fill="#fffbeb" d="M17 22l8-3v8l-8 3z"/></g>
    <g class="leafBulb"><path fill="#bf7d27" d="M3 2h6v2h2v5H9v2H3V9H1V4h2z"/><path fill="#ffe974" d="M4 3h4v2h2v3H8v2H4V8H2V5h2zM0 0h2v2H0zm11 0h2v2h-2z"/><path fill="#234539" d="M4 11h4v2H4z"/></g>
    <g class="leafHand" fill="#174635"><path d="M1 15h6v8H2v-2H0v-5h1z"/><path fill="#a2cb53" d="M2 16h4v6H3v-2H1v-3h1z"/></g>
    <g class="leafError" fill="#b05438"><path d="M4 1h3v7H4zm0 9h3v3H4z"/></g>
    <g class="leafPencil">
      <path fill="#224137" d="M0 28v-4l8-8h2l2 2v2l-8 8z"/>
      <path fill="#ead59a" d="M1 27v-3l3 3z"/>
      <path fill="#efb345" d="M2 24l5-5 2 2-5 5z"/>
      <path fill="#fff3bb" d="M2 24l5-5 1 1-5 5z"/>
      <path fill="#d57557" d="M8 18l1-1 2 2-1 1z"/>
    </g>
    <g class="leafThought" fill="#355f4a">
      <path d="M1 4h2v2H1z"/><path d="M5 4h2v2H5z"/><path d="M9 4h2v2H9z"/>
    </g>
    <g class="leafBell">
      <path fill="#234538" d="M4 0h3v2h2v2h1v4h1v3H7v1H4v-1H0V8h1V4h1V2h2z"/>
      <path fill="#efb343" d="M4 3h3v1h1v1h1v4h1v1H1V9h1V5h1V4h1z"/>
      <path fill="#fff3bd" d="M3 5h1v3H3zM4 4h2v1H4z"/>
      <path fill="#9e592a" d="M4 10h3v1H4z"/>
    </g>
    <g class="leafDone">
      <path fill="#355f4a" d="M3 0h6v1h2v2h1v6h-1v2H9v1H3v-1H1V9H0V3h1V1h2z"/>
      <path fill="#fff6c6" d="M2 6l1-1 2 2 4-4 1 1-5 5z"/>
    </g>
    <g class="leafDream" fill="#526e62">
      <path d="M5 8h4v1H8v1H7v1h2v1H5v-1h1v-1h1V9H5z"/>
      <path d="M0 0h6v2H5v1H4v1H3v1h3v2H0V5h1V4h1V3h1V2H0z"/>
    </g>
    <g class="leafConfetti">
      <path fill="#e79e2c" d="M4 0h2v2h2v2H6v2H4V4H2V2h2zM30 7h2v2h2v2h-2v2h-2v-2h-2V9h2z"/>
      <path fill="#53966b" d="M1 12h2v2H1zM17 1h2v2h-2zM31 19h2v2h-2z"/>
    </g>
  </svg>`
  const defaults = () => ({position:null, shown:true})
  function read() {
    try {
      const {position:p, shown} = JSON.parse(localStorage.getItem(key)) || {}
      return {position:p && Number.isFinite(p.x) && Number.isFinite(p.y) ? {x:p.x,y:p.y} : null, shown:shown!==false}
    } catch { return defaults() }
  }
  let layout=read(), host, button, menu, hint, drag=null, skipClick=false, resting=false
  let work='idle', celebrating=false, celebrateTimer, napTimer
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
  function save() {
    try {localStorage.setItem(key,JSON.stringify(layout))} catch {}
  }
  function bounds() {
    const gap=8, bottom=innerWidth<760?86:gap
    return {x:Math.max(gap,innerWidth-host.offsetWidth-gap),y:Math.max(gap,innerHeight-host.offsetHeight-bottom),gap}
  }
  function move(x,y,remember=false) {
    const b=bounds()
    x=clamp(Math.round(x),b.gap,b.x); y=clamp(Math.round(y),b.gap,b.y)
    host.style.left=x+'px';host.style.top=y+'px'
    host.classList.toggle('leafAtTop', y<52)
    host.classList.toggle('leafAtLeft', x<110)
    if(remember){
      layout.position={x:(x-b.gap)/Math.max(1,b.x-b.gap),y:(y-b.gap)/Math.max(1,b.y-b.gap)}
      save()
    }
  }
  function place() {
    if(!host || host.hidden)return
    const b=bounds(),p=layout.position
    if(p)move(b.gap+(b.x-b.gap)*p.x,b.gap+(b.y-b.gap)*p.y)
    else move(b.x-10,b.y-8)
    if(!menu.hidden)placeMenu()
  }
  function placeMenu(){
    const r=button.getBoundingClientRect(),w=menu.offsetWidth,h=menu.offsetHeight
    const x=r.right>w+10?r.right-w:r.left
    const y=r.top>h+16?r.top-h-8:r.bottom+8
    menu.style.left=clamp(x,8,innerWidth-w-8)+'px'
    menu.style.top=clamp(y,8,innerHeight-h-8)+'px'
  }
  function paint() {
    if(!host)return
    const k=drag?.moved?'dragging':celebrating?'success':resting?'resting':work
    if(host.dataset.state===k)return
    host.dataset.state=k
    hint.textContent=titles[k]
    menu.querySelector('small').textContent=titles[k]
    button.setAttribute('aria-label','小叶，'+titles[k]+'。打开快捷操作')
  }
  function wake() {
    if(resting){resting=false;paint()}
    clearTimeout(napTimer)
    if(host && layout.shown && (work==='idle'||work==='done')){
      napTimer=setTimeout(()=>{
        if(!drag && menu.hidden && document.activeElement!==button){resting=true;paint()}
      },90000)
    }
  }
  function state(next) {
    if(next==='success'){
      clearTimeout(celebrateTimer)
      celebrating=true
      celebrateTimer=setTimeout(()=>{celebrating=false;paint()},2000)
    }else if(next.startsWith('ai')&&Object.hasOwn(titles,next)){
      clearTimeout(celebrateTimer);celebrating=false;work=next
    }else if(['idle','writing','thinking','reminder','done'].includes(next)){
      if(work===next)return
      work=next
    }else return
    wake();paint()
  }
  function close(focus=false) {
    if(!menu||menu.hidden)return
    menu.hidden=true
    button.setAttribute('aria-expanded','false')
    if(focus)button.focus({preventScroll:true})
    wake()
  }
  function open(){
    wake();menu.hidden=false
    button.setAttribute('aria-expanded','true')
    placeMenu()
    menu.querySelector('button').focus({preventScroll:true})
  }
  function visible(flag) {
    if(typeof flag!=='boolean')return layout.shown
    layout.shown=flag
    if(host){
      close()
      host.hidden=!flag
      if(flag)place()
      wake()
    }
    save()
  }
  function reset(){layout=defaults();visible(true)}
  function start(e) {
    if(e.button!==0 || e.isPrimary===false || drag)return
    close();wake();skipClick=false
    const r=host.getBoundingClientRect()
    drag={pointer:e.pointerId,startX:e.clientX,startY:e.clientY,x:r.left,y:r.top,moved:false}
    try {button.setPointerCapture(e.pointerId)}catch{}
  }
  function pull(e) {
    if(!drag||drag.pointer!==e.pointerId)return
    const x=e.clientX-drag.startX,y=e.clientY-drag.startY
    if(!drag.moved&&Math.hypot(x,y)<4)return
    drag.moved=true
    move(drag.x+x,drag.y+y)
    host.style.setProperty('--leaf-lean',clamp(x*.13,-12,12)+'deg')
    paint()
  }
  function end(e) {
    if(!drag || drag.pointer!==e.pointerId)return
    if(drag.moved){
      skipClick=true
      move(host.offsetLeft,host.offsetTop,true)
    }
    drag=null
    paint();wake()
  }
  function keyboard(e) {
    if(e.key==='Escape'){close(true);e.preventDefault();e.stopPropagation();return}
    if(e.target===button){
      const d=e.shiftKey?36:10
      const step={ArrowUp:[0,-d],ArrowDown:[0,d],ArrowLeft:[-d,0],ArrowRight:[d,0]}[e.key]
      if(e.key==='Home'){e.preventDefault();reset()}
      if(!step)return
      e.preventDefault();e.stopPropagation()
      close();move(host.offsetLeft+step[0],host.offsetTop+step[1],true)
    }else if(!menu.hidden){
      const items=Array.from(menu.querySelectorAll('button'))
      const i=items.indexOf(e.target)
      const cursor={ArrowUp:(i+items.length-1)%items.length,ArrowDown:(i+1)%items.length,Home:0,End:items.length-1}[e.key]
      if(cursor!==undefined){e.preventDefault();items[cursor].focus()}
    }
  }
  function mount() {
    if(host)return
    host=document.createElement('div')
    host.id='companion'
    host.hidden=!layout.shown
    const actions=[['write','pencil','记一条'],['aiClues','growthLight',assistantAI.discoverName],['tasks','cal','查看跟进'],['privacy','eyeoff','隐私遮挡'],['home','home','回到右下角'],['hide','down','隐藏小叶']]
    host.innerHTML=`<button type="button" id="leafHandle" aria-controls="leafMenu" aria-expanded="false" aria-haspopup="menu" aria-describedby="leafHelp" aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight Home" draggable="false">
      ${leafArt}${art}<span class="leafHint" aria-hidden="true"></span>
    </button>
    <span id="leafHelp" hidden>拖动或按方向键移动，Home 键归位。可在设置中重新显示小叶。</span>
    <div id="leafMenu" role="menu" aria-label="小叶快捷操作" hidden>
      <header><b>小叶</b><small></small></header>
      ${actions.map(([action,i,t])=>'<button type="button" role="menuitem" data-leaf="'+action+'">'+icon(i)+t+'</button>').join('')}
    </div>`
    document.body.append(host)
    menu=host.querySelector('#leafMenu')
    button=host.querySelector('#leafHandle')
    hint=host.querySelector('.leafHint')
    button.addEventListener('pointerdown',start)
    button.addEventListener('pointermove',pull)
    for(const ev of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(ev,end)
    button.addEventListener('click',e=>{
      if(skipClick && e.detail){skipClick=false;return}
      skipClick=false
      menu.hidden?open():close(true)
    })
    button.addEventListener('dragstart',e=>e.preventDefault())
    menu.addEventListener('click',e=>{
      const action=e.target.closest('[data-leaf]')?.dataset.leaf
      if(!action)return
      close(true)
      if(action==='home')reset()
      else if(action==='hide')visible(false)
      else dispatch(action)
    })
    host.addEventListener('keydown',keyboard)
    document.addEventListener('focusin',e=>{if(!host.contains(e.target))close()})
    document.addEventListener('pointerdown',e=>{wake();if(!host.contains(e.target))close()},true)
    document.addEventListener('keydown',wake,true)
    button.addEventListener('pointerenter',wake)
    window.addEventListener('resize',place)
    window.addEventListener('focus',wake)
    window.addEventListener('blur',()=>close())
    place();paint();wake()
  }
  return {mount,state,visible,reset,isVisible:()=>layout.shown}
})();
