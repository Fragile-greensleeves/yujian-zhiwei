(()=>{
 let checks=[]
 function rect(s){return document.querySelector(s).getBoundingClientRect()}
 function verify(s,base='.glassScreen'){
  const a=rect(s),b=rect(base),el=document.querySelector(s)
  if(a.left<b.left-1||a.right>b.right+1||a.top<b.top-1||a.bottom>b.bottom+1||(s!=='.handset'&&el.scrollWidth>el.clientWidth+1))checks.push([s,a.left,a.right,a.top,a.bottom,el.scrollWidth,el.clientWidth])
 }
 verify('.handset','body')
 verify('.deviceBar');verify('.phoneScroll');verify('.phoneTabs')
 verify('.writeRow');verify('.writeRow .round')
 dispatch('students');verify('.phoneScroll')
 dispatch('kid:6');verify('.phoneScroll')
 dispatch('tasks');verify('.phoneScroll')
 dispatch('today')
 dispatch('settings');verify('#dlg');closeBox()
 dispatch('aiClues:6');verify('#dlg');closeBox()
 dispatch('write');verify('#editor .sheet');verify('#memo');verify('#saveBtn');verify('#editor .sheetTop')
 dispatch('cancel')
 return JSON.stringify({width:innerWidth,checks})
})()
