
(()=>{
 const log=[],issues=[]
 const ok=(v,s)=>{if(v)log.push(s);else issues.push(s)}
 const el=$('#companion'),handle=$('#leafHandle')
 const state=()=>el.dataset.state,rect=()=>el.getBoundingClientRect()
 const fire=(type,x,y)=>handle.dispatchEvent(new PointerEvent(type,{pointerId:23,isPrimary:true,button:0,clientX:x,clientY:y,bubbles:true,cancelable:true}))
 const move=(x,y)=>{const start=rect();fire('pointerdown',start.x+20,start.y+20);fire('pointermove',x+20,y+20);ok(state()==='dragging','拖动状态');fire('pointerup',x+20,y+20)}
 try{
  ok(innerWidth-rect().right<35&&innerHeight-rect().bottom<110,'默认右下角')
  move(141,211);ok(Math.abs(rect().x-141)<2&&Math.abs(rect().y-211)<2,'拖到指定坐标')
  dispatch('students');dispatch('kid:6');dispatch('sub:insight');ok(rect().x===141&&state()==='thinking','页面跳转保留坐标并进入思考')
  dispatch('writeKid');ok(state()==='writing'&&!!$('.leafPencil'),'随手记录动作')
  dispatch('cancel');dispatch('tasks');ok(state()==='reminder','日程动作')
  const tasks=D.tasks;D.tasks=[{date:stamp(),done:true}];updateState();ok(state()==='done','当天完成')
  D.tasks=tasks
  move(-500,3000);ok(rect().x>=0&&rect().bottom<=innerHeight,'拖动不越界')
  const stored=JSON.parse(localStorage.getItem('yj.leaf.layout.v1'))
  ok(stored.position.x===0&&stored.position.y===1,'位置已持久化')
  handle.dispatchEvent(new KeyboardEvent('keydown',{key:'Home',bubbles:true}))
  ok(innerWidth-rect().right<35,'键盘归位')
  handle.click();ok(!$('#leafMenu').hidden,'点击展开菜单')
  $('[data-leaf="hide"]').click();ok(el.hidden,'隐藏')
  dispatch('petHome');ok(!el.hidden,'设置恢复')
  dispatch('privacy');ok(getComputedStyle(el).display==='none','隐私遮挡')
  dispatch('reveal');dispatch('today');dispatch('write');dispatch('choose:8')
  $('#memo').value='小城今天举手回答问题。';parseNote();dispatch('save')
  ok(state()==='success','保存后庆祝')
 }catch(e){issues.push(String(e))}
 return JSON.stringify({log,issues})
})()

